import * as THREE from 'three';
import { createStage } from '@/components/hero3d/stage';
import { BRANDS, SCREENS, type Tile } from './wallTiles';

const RAD = Math.PI / 180;
/** How wide the visitor sees, top to bottom; the wider, the more the rows curve. */
const VIEW = 70 * RAD;
/** Turning speed on its own, in radians a second. */
const DRIFT = 0.05;
/** The tiles' own distance from the visitor, before each is set a little nearer or further. */
const FAR = 10;
const MOST = 200;

export type DomeEvents = {
  /** The tile under the pointer, and where its name goes (in the hero's pixels); null when there is none. */
  onPoint(tile: Tile | null, x: number, y: number): void;
  onOpen(tile: Tile): void;
  /** Whether a tile leads somewhere. */
  opens(tile: Tile): boolean;
};

/** One tile on the dome. Angles are from the visitor's eye: `lon` across, `lat` up. */
type Spot = {
  tile: Tile; row: number; lon: number; half: number; radius: number; delay: number;
  // As last drawn.
  x: number; y: number; w: number; h: number; r: number; lift: number;
};
type Row = { lat: number; tall: number; way: number; side: boolean; list: Tile[] };

const vertex = /* glsl */ `
  attribute vec4 aPlace; // lon, lat, half width, half height
  attribute vec4 aRect;
  attribute vec3 aMore; // distance, lift, seed
  uniform float uMargin, uSpin;
  varying vec2 vAt, vHalf;
  varying vec4 vRect;
  varying float vLon, vLift;
  void main() {
    vHalf = aPlace.zw;
    vAt = position.xy * 2.0 * (vHalf + uMargin * min(1.0, vHalf.y * 20.0));
    vRect = aRect;
    vLift = aMore.y;
    // Spun fast, a tile's middle runs on ahead of its top and bottom.
    float bow = vAt.y / max(vHalf.y, 0.0001);
    float lon = aPlace.x + vAt.x / cos(aPlace.y) + uSpin * vHalf.y * (1.0 - bow * bow);
    float lat = aPlace.y + vAt.y;
    vLon = lon;
    vec3 p = aMore.x * vec3(cos(lat) * sin(lon), sin(lat), -cos(lat) * cos(lon));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const shape = /* glsl */ `
  uniform float uCorner;
  varying vec2 vAt, vHalf;
  varying vec4 vRect;
  varying float vLon, vLift;
  float edge(vec2 p, vec2 half_, float r) {
    r = min(r, min(half_.x, half_.y));
    vec2 q = abs(p) - half_ + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
`;
const face = /* glsl */ `
  ${shape}
  uniform sampler2D uMap;
  uniform float uGlare;
  void main() {
    float d = edge(vAt, vHalf, uCorner), soft = fwidth(d);
    float a = 1.0 - smoothstep(-soft, soft * 0.5, d);
    if (a < 0.01) discard;
    vec2 k = clamp(vAt / vHalf * 0.5 + 0.5, 0.0, 1.0);
    vec3 c = texture2D(uMap, mix(vRect.xy, vRect.zw, k)).rgb;
    // A fine edge, so white pages hold their shape on the paper, and light sliding across the dome.
    c = mix(c, vec3(0.16, 0.11, 0.3), 0.16 * smoothstep(-soft * 2.4, -soft, d));
    float band = (vLon - uGlare) * 3.2 + k.y * 0.5;
    c += (1.0 - c) * (0.2 * exp(-band * band) + 0.05 * vLift);
    gl_FragColor = vec4(c, a);
  }
`;
const shade = /* glsl */ `
  ${shape}
  uniform float uMargin;
  void main() {
    float d = edge(vAt + vec2(0.0, uMargin * (0.28 + 0.2 * vLift)), vHalf, uCorner);
    float a = 1.0 - smoothstep(-uMargin * 0.7, uMargin * 0.62, d);
    gl_FragColor = vec4(0.13, 0.07, 0.36, a * a * (0.3 + 0.16 * vLift));
  }
`;

const ease = (t: number) => 1 - (1 - t) ** 4;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** An angle brought back to between -180° and 180°. */
const around = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;
/** The list from a later start, so no two rows line up. */
const from = <T,>(list: T[], n: number) => [...list.slice(n), ...list.slice(0, n)];

/** Two website screens, then a brand mark, and so on. */
function mix(screens: Tile[], brands: Tile[]) {
  const out: Tile[] = [];
  let b = 0;
  screens.forEach((s, i) => { out.push(s); if (i % 2) out.push(brands[b++ % brands.length]); });
  return out;
}

/**
 * About hero: the visitor stands inside a dome of the studio's client work, with the headline in the middle.
 * One row runs above the words and one below; at the sides, where there is room, two more fill the gap, and
 * their tiles shrink away before they reach the words. The rows turn against each other; dragging spins them,
 * scrolling pushes them, and the tile under the pointer comes forward.
 *
 * `words` is the block the rows leave clear. Everything is placed by angle, so it fits any screen.
 */
export default async function workDome(host: HTMLElement, hero: HTMLElement, words: HTMLElement, events: DomeEvents) {
  const stage = createStage(host, hero, false);
  if (!stage) return;
  const { scene, camera, renderer, pointer, still } = stage;
  let gone = false;
  const clear: (() => void)[] = [];
  const stop = () => { gone = true; clear.forEach((f) => f()); stage.dispose(); };

  let map: THREE.Texture;
  try {
    map = await new THREE.TextureLoader().loadAsync(`/images/about/work-wall${window.innerWidth < 701 ? '-small' : ''}.webp`);
  } catch {
    stage.dispose();
    return;
  }
  if (!host.isConnected) { map.dispose(); stage.dispose(); return; }
  // The picture's colours go to the screen untouched.
  map.colorSpace = THREE.NoColorSpace;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const geometry = new THREE.InstancedBufferGeometry();
  const sheet = new THREE.PlaneGeometry(1, 1, 20, 10);
  geometry.index = sheet.index;
  geometry.setAttribute('position', sheet.getAttribute('position'));
  const place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const rect = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const more = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aPlace', place);
  geometry.setAttribute('aRect', rect);
  geometry.setAttribute('aMore', more);
  const common = { uCorner: { value: 0 }, uSpin: { value: 0 }, uGlare: { value: 0 }, uMap: { value: map } };
  const gap = { value: 0 };
  const flat = { transparent: true, depthTest: false, depthWrite: false, vertexShader: vertex, side: THREE.DoubleSide };
  const shadows = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...flat, fragmentShader: shade, uniforms: { ...common, uMargin: gap } }));
  const faces = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...flat, fragmentShader: face, uniforms: { ...common, uMargin: { value: 0 } } }));
  faces.renderOrder = 1;
  shadows.frustumCulled = faces.frustumCulled = false;
  scene.add(shadows, faces);
  clear.push(() => map.dispose());

  const spun = [0, 0, 0, 0];
  let rows: Row[] = [], spots: Spot[] = [], focal = 1, middle = 0, width = 1, keep = 0;
  let time = still ? 99 : 0, push = 0, sway = 0, lastScroll = window.scrollY;
  let held = false, moved = 0, lastX = 0, lastT = 0;
  const mouse = { x: 0, y: 0, on: false };
  let over: Spot | null = null;

  const layout = (w: number, h: number) => {
    const box = hero.getBoundingClientRect(), text = words.getBoundingClientRect();
    width = w;
    focal = h / 2 / Math.tan(VIEW / 2);
    middle = (text.top + text.bottom) / 2 - box.top;
    camera.fov = VIEW / RAD;
    camera.setViewOffset(w, h, 0, h / 2 - middle, w, h);

    const narrow = w < 701, air = narrow ? 20 : 30, half = text.height / 2 + air;
    const angle = (px: number) => Math.atan(px / focal);
    // The rows above and below run from the words to just past the hero's edges.
    const nav = narrow ? 84 : 70, up = Math.max(middle - nav, half + 90), down = Math.max(h - middle + (narrow ? 0 : 34), half + 90);
    const inner = angle(half), space = 1.5 * RAD * (narrow ? 0.8 : 1);
    const ring = (edge: number) => Math.min(angle(edge) - inner, 19 * RAD);
    const upper = ring(up), lower = ring(down), side = inner - space;
    const all = mix(SCREENS, BRANDS);
    rows = [
      { lat: inner + upper / 2, tall: upper, way: 1, side: false, list: all },
      { lat: -inner - lower / 2, tall: lower, way: -1, side: false, list: from(all, 9) },
      { lat: (side + space * 0.4) / 2, tall: side - space * 0.4, way: -1, side: true, list: from(all, 4) },
      { lat: -(side + space * 0.4) / 2, tall: side - space * 0.4, way: 1, side: true, list: from(all, 13) },
    ];
    // Sideways, the words are cleared as far as the widest line.
    const line = Math.max(...[...words.querySelectorAll<HTMLElement>('[data-line]')].map((el) => el.offsetWidth), 0);
    keep = Math.atan((line / 2 + air) / focal);
    if (Math.atan(w / 2 / focal) < keep + 4 * RAD) rows.length = 2;

    spots = [];
    rows.forEach((row, r) => {
      const stretch = Math.cos(row.lat), got: Spot[] = [];
      let lon = 0;
      for (let i = 0; lon < Math.PI * 2 && spots.length + got.length < MOST; i++) {
        const tile = row.list[i % row.list.length], full = (row.tall * tile.ratio) / stretch;
        // Shrunk or stretched a little at the end, so the ring closes without a gap.
        if (lon + full / 2 > Math.PI * 2) break;
        const seed = ((i * 37 + r * 53) % 17) / 17;
        got.push({ tile, row: r, lon: lon + full / 2, half: (row.tall * tile.ratio) / 2, radius: FAR * (0.84 + seed * 0.36), delay: seed * 0.45, x: 0, y: 0, w: 0, h: 0, r: FAR, lift: 0 });
        lon += full + space / stretch;
      }
      const fit = (Math.PI * 2) / lon;
      got.forEach((s) => { s.lon *= fit; s.half *= Math.min(fit, 1.04); });
      spots.push(...got);
    });
    spots.forEach((s, i) => rect.setXYZW(i, ...s.tile.uv));
    rect.needsUpdate = true;
    geometry.instanceCount = spots.length;
    common.uCorner.value = angle(narrow ? 12 : 18);
    gap.value = angle(narrow ? 22 : 40);
  };

  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  /** The tile at a point of the hero, in pixels. */
  const find = (px: number, py: number) => {
    look.set((px - width / 2) / focal, (middle - py) / focal, -1).normalize();
    for (let i = spots.length - 1; i >= 0; i--) {
      const s = spots[i], b = eye.dot(look), t = -b + Math.sqrt(Math.max(0, b * b - eye.lengthSq() + s.r * s.r));
      const x = eye.x + look.x * t, y = eye.y + look.y * t, z = eye.z + look.z * t;
      const lat = Math.asin(clamp(y / s.r, -1, 1)), lon = Math.atan2(x, -z);
      if (Math.abs(lat - s.y) < s.h && Math.abs(around(lon - s.x)) * Math.cos(s.y) < s.w) return s;
    }
    return null;
  };

  const point = new THREE.Vector3();
  const frame = (dt: number) => {
    time += dt;
    push *= Math.exp(-dt * (held ? 9 : 1.5));
    sway += (push - sway) * Math.min(1, dt * 8);
    common.uSpin.value = clamp(sway * 0.12, -0.5, 0.5);
    common.uGlare.value = pointer.x * 0.9 + Math.sin(time * 0.35) * 0.25;
    // A small step to the side shows how far apart the tiles are.
    eye.set(pointer.x * 0.5, pointer.y * 0.22, 0);
    camera.position.copy(eye);
    const calm = over && !held ? 0.25 : 1;
    rows.forEach((row, r) => { spun[r] = around(spun[r] + (row.way * DRIFT * calm + push) * dt); });

    spots.forEach((s, i) => {
      const row = rows[s.row], e = ease(clamp((time - s.delay) / 2, 0, 1));
      s.lift += ((s === over ? 1 : 0) - s.lift) * (1 - Math.exp(-dt * 9));
      // The dome whirls up: tiles grow as they race along their rows, which never cross the words.
      const lon = around(s.lon + spun[s.row] - row.way * (1 - e) * 2.4);
      // At the sides, a tile is only as large as the room between it and the words.
      const room = row.side ? clamp((Math.abs(lon) - keep) / s.half, 0, 1) : 1;
      const size = e * room * (1 + s.lift * 0.07);
      s.x = lon;
      s.y = row.lat * (1.35 - 0.35 * e);
      s.w = s.half * size;
      s.h = (row.tall / 2) * size;
      s.r = s.radius * (1 - s.lift * 0.08) ;
      place.setXYZW(i, s.x, s.y, s.w, s.h);
      more.setXYZ(i, s.r, s.lift, s.delay);
    });
    place.needsUpdate = more.needsUpdate = true;

    over = mouse.on && !held && time > 1.2 ? find(mouse.x, mouse.y) : null;
    hero.style.cursor = held ? 'grabbing' : over && events.opens(over.tile) ? 'pointer' : 'grab';
    if (over) {
      point.set(Math.cos(over.y - over.h) * Math.sin(over.x), Math.sin(over.y - over.h), -Math.cos(over.y - over.h) * Math.cos(over.x)).multiplyScalar(over.r).sub(eye);
      events.onPoint(over.tile, width / 2 + (point.x / -point.z) * focal, middle - (point.y / -point.z) * focal);
    } else events.onPoint(null, 0, 0);
  };

  const at = (e: PointerEvent) => { const b = hero.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; };
  const onLink = (e: Event) => e.target instanceof Element && !!e.target.closest('a, button');
  const down = (e: PointerEvent) => {
    if (e.button || onLink(e)) return;
    at(e);
    held = true;
    moved = 0;
    lastX = e.clientX;
    lastT = e.timeStamp;
  };
  const move = (e: PointerEvent) => {
    at(e);
    mouse.on = e.pointerType === 'mouse' && !onLink(e);
    if (!held) return;
    const dx = e.clientX - lastX, dt = Math.max(8, e.timeStamp - lastT) / 1000;
    moved += Math.abs(dx);
    if (moved > 6 && !hero.hasPointerCapture(e.pointerId)) hero.setPointerCapture(e.pointerId);
    // The dome follows the hand, and keeps its speed when let go.
    const turn = dx / focal;
    rows.forEach((_, r) => { spun[r] = around(spun[r] + turn); });
    push = clamp(push * 0.6 + (turn / dt) * 0.4, -5, 5) * (moved > 6 ? 1 : 0);
    lastX = e.clientX;
    lastT = e.timeStamp;
  };
  const up = (e: PointerEvent) => {
    if (!held) return;
    held = false;
    if (e.type === 'pointerup' && moved <= 6) {
      at(e);
      const hit = find(mouse.x, mouse.y);
      if (hit && events.opens(hit.tile)) events.onOpen(hit.tile);
    }
  };
  const leave = () => { mouse.on = false; };
  const scrolled = () => {
    const by = window.scrollY - lastScroll;
    lastScroll = window.scrollY;
    if (Math.abs(by) < 400) push = clamp(push + by * 0.0012, -2.2, 2.2);
  };
  if (!still) {
    const on = <K extends keyof HTMLElementEventMap>(type: K, f: (e: HTMLElementEventMap[K]) => void) => {
      hero.addEventListener(type, f);
      clear.push(() => hero.removeEventListener(type, f));
    };
    on('pointerdown', down);
    on('pointermove', move);
    on('pointerup', up);
    on('pointercancel', up);
    on('pointerleave', leave);
    window.addEventListener('scroll', scrolled, { passive: true });
    clear.push(() => window.removeEventListener('scroll', scrolled));
  }
  // The words change size when the font arrives.
  const sized = new ResizeObserver(() => { if (!gone && host.clientWidth) layout(host.clientWidth, host.clientHeight); });
  sized.observe(words);
  clear.push(() => sized.disconnect());

  stage.start(layout, frame);
  return stop;
}
