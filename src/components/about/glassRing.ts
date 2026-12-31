import * as THREE from 'three';
import { createStage } from '@/components/hero3d/stage';

/** The far side of the glass: which way it faces and how deep it is, for the light's way out. */
const BACK_FRAGMENT = `
varying vec3 vN, vP;
void main() { gl_FragColor = vec4(-normalize(vN), vP.z); }`;

const VERTEX = `
varying vec3 vN, vP;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.);
  vN = normalMatrix * normal;
  vP = p.xyz;
  gl_Position = projectionMatrix * p;
}`;

/** Clear glass: the page behind it, bent and split into colours, plus the studio's reflections. */
const FRAGMENT = `
uniform sampler2D page, back;
uniform vec2 size;
varying vec3 vN, vP;

vec3 studio(vec3 d) {
  vec3 c = mix(vec3(.24, .15, .62), vec3(.99, .98, 1.), smoothstep(-.55, .45, d.y + .25 * d.x));
  c += smoothstep(.62, .9, d.y) * .9;
  c += smoothstep(.13, .05, abs(d.x + .58)) * smoothstep(-.55, .1, d.y) * 1.1;
  c += smoothstep(.07, .02, abs(d.x - .7)) * smoothstep(-.7, 0., d.y) * .8;
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec3 n = normalize(vN), v = normalize(vP);
  vec4 far = texture2D(back, uv);
  float thick = clamp(vP.z - far.w, 0., 2.4);
  float facing = max(dot(n, -v), 0.);
  float edge = pow(1. - facing, 3.);

  // The light bends going in and again coming out; each colour by a little more than the last.
  vec3 bend = normalize(n * .8 + far.xyz * .35);
  vec3 sum = vec3(0.), weight = vec3(0.);
  for (int i = 0; i < 12; i++) {
    float t = float(i) / 11.;
    vec3 r = refract(v, bend, 1. / (1.15 + .2 * t));
    vec2 at = uv + (r.xy - v.xy) * (.2 + .22 * thick) * vec2(size.y / size.x, 1.);
    vec3 w = clamp(1. - abs(t - vec3(.12, .5, .88)) * vec3(2.6), 0., 1.);
    sum += texture2D(page, at).rgb * w;
    weight += w;
  }
  vec3 c = sum / weight;

  // Deeper glass is more violet; the rim gathers it.
  c *= mix(vec3(1.), vec3(.84, .78, 1.), smoothstep(.1, 2.2, thick));
  c = mix(c, c * vec3(.6, .5, .93), edge);

  // Reflections, with a trace of soap-film colour, and a second glint from inside.
  float shine = .09 + .8 * pow(1. - facing, 4.);
  vec3 film = .5 + .5 * cos(6.283 * (facing * 1.3 + vec3(0., .22, .5)));
  c = mix(c, studio(reflect(v, n)) * mix(vec3(1.), film, .22), shine);
  c += pow(max(dot(reflect(v, n), normalize(vec3(-.45, .75, .5))), 0.), 90.) * 1.1;
  c += pow(max(dot(refract(v, -far.xyz, .9), normalize(vec3(.4, -.65, -.6))), 0.), 24.) * vec3(1., .86, .62) * .35;
  // The very rim melts into the page, so the outline stays smooth.
  gl_FragColor = vec4(c, smoothstep(0., .16, facing));
}`;

/** A ring of rounded-square section that makes three quarter turns on its way round. */
function twistedRing() {
  const around = 320, section = 88, R = 1.72;
  const point = (i: number, j: number) => {
    const a = (i / around) * Math.PI * 2, b = (j / section) * Math.PI * 2;
    const c = Math.cos(b), s = Math.sin(b), p = 4.6;
    const half = 0.5 + 0.1 * Math.sin(a + 0.6);
    const r = half / Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, 1 / p);
    const twist = b + a * 0.75;
    const out = R + r * Math.cos(twist);
    return new THREE.Vector3(out * Math.cos(a), out * Math.sin(a), r * Math.sin(twist));
  };
  const position: number[] = [], normal: number[] = [], index: number[] = [];
  const du = new THREE.Vector3(), dv = new THREE.Vector3();
  for (let i = 0; i <= around; i++) {
    for (let j = 0; j <= section; j++) {
      position.push(...point(i, j).toArray());
      du.subVectors(point(i + 0.5, j), point(i - 0.5, j));
      dv.subVectors(point(i, j + 0.5), point(i, j - 0.5));
      normal.push(...du.cross(dv).normalize().negate().toArray());
      if (i === around || j === section) continue;
      const k = i * (section + 1) + j, l = k + section + 1;
      index.push(k, k + 1, l, l, k + 1, l + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/**
 * The hero as seen through the glass: the same words in the same places, over pools of the site's
 * colours that only the glass reveals.
 */
function drawPage(canvas: HTMLCanvasElement, hero: HTMLElement) {
  const W = hero.clientWidth, H = hero.clientHeight, ratio = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * ratio);
  canvas.height = Math.round(H * ratio);
  const pen = canvas.getContext('2d')!;
  pen.scale(ratio, ratio);
  pen.fillStyle = '#f0f0e9';
  pen.fillRect(0, 0, W, H);
  const far = Math.max(W, H);
  for (const [x, y, r, colour] of [
    [0.3, 0.3, 0.3, '197,176,255'], [0.62, 0.2, 0.26, '247,173,133'], [0.5, 0.62, 0.3, '126,111,240'],
    [0.76, 0.6, 0.28, '197,176,255'], [0.36, 0.78, 0.22, '228,195,144'], [0.56, 0.95, 0.24, '100,75,226'],
  ] as const) {
    const pool = pen.createRadialGradient(W * x, H * y, 0, W * x, H * y, far * r);
    pool.addColorStop(0, `rgba(${colour},.62)`);
    pool.addColorStop(1, `rgba(${colour},0)`);
    pen.fillStyle = pool;
    pen.fillRect(0, 0, W, H);
  }
  // Letter by letter, exactly where the browser put each one.
  const box = hero.getBoundingClientRect();
  const range = document.createRange();
  for (const block of hero.querySelectorAll('h1, p')) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const css = getComputedStyle(node.parentElement as Element);
      pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      pen.fillStyle = css.color;
      const ascent = pen.measureText('x').fontBoundingBoxAscent;
      for (let i = 0; i < node.data.length; i++) {
        if (!node.data[i].trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        pen.fillText(node.data[i], r.left - box.left, r.top - box.top + ascent);
      }
    }
  }
}

/**
 * "Curious minds. Real ambition.": one glass sculpture between the words. It turns slowly and
 * drifts after the pointer, bending the headline as it passes over.
 */
export default function glassRing(host: HTMLElement, hero: HTMLElement): (() => void) | undefined {
  const stage = createStage(host, hero, false);
  if (!stage) return;
  const { renderer, scene, camera, still, pointer } = stage;

  const behind = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter });
  const sheet = document.createElement('canvas');
  const page = new THREE.CanvasTexture(sheet);
  page.generateMipmaps = false;
  page.minFilter = THREE.LinearFilter;
  const size2 = new THREE.Vector2();
  const glass = new THREE.ShaderMaterial({ transparent: true, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { page: { value: page }, back: { value: behind.texture }, size: { value: size2 } } });
  const back = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: BACK_FRAGMENT, side: THREE.BackSide });
  const ring = new THREE.Mesh(twistedRing(), glass);
  scene.add(ring);

  // Light gathered through the glass onto the page below: a violet shade with a warm heart.
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 64 });
  const pen = c.getContext('2d')!;
  pen.scale(1, 0.25);
  const pool = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  pool.addColorStop(0, 'rgba(214,178,190,.6)');
  pool.addColorStop(0.35, 'rgba(150,130,232,.36)');
  pool.addColorStop(1, 'rgba(126,111,240,0)');
  pen.fillStyle = pool;
  pen.fillRect(0, 0, 256, 256);
  const cast = new THREE.CanvasTexture(c);
  cast.colorSpace = THREE.SRGBColorSpace;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.9), new THREE.MeshBasicMaterial({ map: cast, transparent: true, depthWrite: false, toneMapped: false }));
  shade.renderOrder = -1;
  scene.add(shade);

  let time = still ? 3 : 0, reachX = 1, reachY = 1, homeX = 0, homeY = 0, big = 1, gone = false;
  const redraw = () => {
    if (gone) return;
    drawPage(sheet, hero);
    page.dispose(); // its size may have changed
    page.needsUpdate = true;
  };

  const size = (w: number, h: number) => {
    const aspect = w / h, narrow = aspect < 1, tall = 10;
    camera.position.set(0, 0, tall / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const wide = tall * aspect;
    big = narrow ? Math.min(0.82, wide / 5.6) : Math.min(1.12, wide / 14.5);
    homeX = narrow ? 0 : -0.02 * wide;
    homeY = narrow ? -2.05 : -0.1;
    reachX = narrow ? 0 : wide * 0.3;
    reachY = narrow ? 0 : 2.3;
    redraw();
  };

  const frame = (dt: number) => {
    time += dt;
    // Arrives turning, then settles into a slow drift.
    const come = still ? 1 : 1 - Math.pow(1 - Math.min(1, time / 1.8), 4);
    ring.scale.setScalar(big * (0.35 + 0.65 * come));
    ring.position.set(
      homeX + pointer.x * reachX + Math.sin(time * 0.4) * 0.16,
      homeY + pointer.y * reachY + Math.sin(time * 0.65) * 0.14 - (1 - come) * 1.5, 0);
    // Never edge-on: the opening is what makes it a ring.
    ring.rotation.set(-0.38 + Math.sin(time * 0.33) * 0.14 - pointer.y * 0.2, 0.36 + Math.sin(time * 0.27) * 0.2 + pointer.x * 0.2, time * 0.2 - (1 - come) * 2.4);
    shade.position.set(ring.position.x, homeY - 3.35 * big, -1.2);
    shade.scale.setScalar(big * come);
    // It would dull the words, so it fades as the glass moves over them.
    shade.material.opacity = 1 - THREE.MathUtils.smoothstep(Math.abs(ring.position.x - homeX), 0.5, 2);

    renderer.getDrawingBufferSize(size2);
    if (behind.width !== size2.x || behind.height !== size2.y) behind.setSize(size2.x, size2.y);
    ring.material = back;
    shade.visible = false;
    renderer.setRenderTarget(behind);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    ring.material = glass;
    shade.visible = true;
  };

  // The words are copied into the glass, so their font has to be there first.
  document.fonts.ready.then(() => { if (!gone) stage.start(size, frame); });
  return () => {
    gone = true;
    behind.dispose();
    page.dispose();
    back.dispose();
    stage.dispose();
  };
}
