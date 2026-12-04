'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SERVICES } from '@/lib/content';
import { road } from './store';
import { STEPS, METERS_PER_SCROLL_PX, computeLayout } from './layout';
import { walked, wrap, rng, damp } from './walk';

/**
 * A daylight city street for the services road, built entirely in code (no
 * texture or model downloads):
 *
 * - Sky dome + exponential haze that track a scroll-driven day: clear midday
 *   at the intro, golden hour around the last services, early dusk at the CTA.
 * - Asphalt road, painted markings, a raised concrete sidewalk and curb.
 * - Three parallax bands synced to the distance walked: street furniture
 *   (1.0x), city blocks (0.85x) and a hazy skyline (0.35x).
 * - Street-side city-light panels, one per service, lit when that service is
 *   active or hovered.
 *
 * Buildings are InstancedMeshes per archetype with a procedural facade
 * (windows, storefronts, lit interiors) injected into MeshStandardMaterial,
 * so the whole city is under 20 draw calls.
 */

/* ------------------------------------------------------------------ */
/* Shared spans and positions (metres)                                  */
/* ------------------------------------------------------------------ */
/** Street furniture repeats every PROP_PERIOD; the ground shader draws lamp pools and tree pits on the same rhythm. */
const PROP_PERIOD = 14;
const SPAN_A = PROP_PERIOD * 8;
const SPAN_B = 104;
const SPAN_C = 190;
const SPEED_B = 0.85;
const SPEED_C = 0.35;
const WALK_Y = 0.14; // sidewalk height above the road
const LAMP_Z = -2.5;
const TREE_Z = -3.2;
const SIGN_Z = -3.9;
const SKY_RADIUS = 130;

/* ------------------------------------------------------------------ */
/* Day cycle — palette keyed on road.progress                          */
/* ------------------------------------------------------------------ */
interface DayKey {
  p: number;
  zenith: string;
  horizon: string;
  sun: string;
  sunI: number;
  el: number; // sun elevation, degrees
  az: number; // sun azimuth from +z (behind the camera) toward +x, degrees
  hemiSky: string;
  hemiGround: string;
  hemiI: number;
  lamp: number; // street lamps 0..1
  lit: number; // share of windows lit
  litI: number; // interior light strength
  env: number; // reflection strength
}

const KEYS: DayKey[] = [
  { p: 0, zenith: '#6ea8dc', horizon: '#c7e0f4', sun: '#fff4e2', sunI: 2.7, el: 58, az: 28, hemiSky: '#d4e6fb', hemiGround: '#8b857a', hemiI: 1.15, lamp: 0, lit: 0.06, litI: 0.35, env: 1 },
  { p: 0.5, zenith: '#71a5d6', horizon: '#d3e0e8', sun: '#fff0d6', sunI: 2.6, el: 44, az: 34, hemiSky: '#d8e3ee', hemiGround: '#8a8175', hemiI: 1.1, lamp: 0, lit: 0.08, litI: 0.4, env: 0.95 },
  { p: 0.8, zenith: '#6a8fbf', horizon: '#f2c58d', sun: '#ffcf94', sunI: 2.2, el: 20, az: 46, hemiSky: '#e9cfae', hemiGround: '#7d6a56', hemiI: 0.95, lamp: 0.2, lit: 0.25, litI: 0.9, env: 0.75 },
  { p: 1, zenith: '#1d2a3d', horizon: '#e9a77c', sun: '#ff9e66', sunI: 1.1, el: 7, az: 58, hemiSky: '#56637f', hemiGround: '#2e2a26', hemiI: 0.6, lamp: 1, lit: 0.6, litI: 1.7, env: 0.4 },
];

const KEY_COLORS = KEYS.map((k) => ({
  zenith: new THREE.Color(k.zenith),
  horizon: new THREE.Color(k.horizon),
  sun: new THREE.Color(k.sun),
  hemiSky: new THREE.Color(k.hemiSky),
  hemiGround: new THREE.Color(k.hemiGround),
}));

/**
 * Uniforms shared by every custom material. Colours named *Srgb hold raw sRGB
 * components: the sky writes them straight out, and fog is mixed after the
 * colour-space conversion (as three.js does for its own fog).
 */
const day = {
  uZenithSrgb: { value: new THREE.Color() },
  uHorizonSrgb: { value: new THREE.Color() },
  uFogSrgb: { value: new THREE.Color() },
  uFogDensity: { value: 0.018 },
  uSky: { value: new THREE.Color() }, // linear horizon, for fake glass reflections
  uLight: { value: new THREE.Color(1, 1, 1) }, // linear irradiance for the unlit ground
  uLamp: { value: 0 },
  uLit: { value: new THREE.Vector2(0.06, 0.35) },
  uWarm: { value: new THREE.Color('#ffe5b4') },
  uLampColor: { value: new THREE.Color('#fff3d6') },
};

const _srgb = { r: 0, g: 0, b: 0 };
function setRawSrgb(dst: THREE.Color, src: THREE.Color) {
  src.getRGB(_srgb, THREE.SRGBColorSpace);
  dst.setRGB(_srgb.r, _srgb.g, _srgb.b, THREE.LinearSRGBColorSpace); // stored as-is, no conversion
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Metres walked over the whole section (read per frame: the section is re-measured on resize). */
const totalWalk = () => Math.max(1, road.scrollLen * METERS_PER_SCROLL_PX);
/** Zebra crossings: one just ahead of the character at the intro, the next at the CTA. */
const crossing = (charX: number) => ({ period: Math.max(9, totalWalk()), phase: charX + 2.6 });

function DayCycle({ hemi, sun }: { hemi: RefObject<THREE.HemisphereLight>; sun: RefObject<THREE.DirectionalLight> }) {
  const scene = useThree((s) => s.scene);
  const tmp = useMemo(
    () => ({ zenith: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), light: new THREE.Color() }),
    [],
  );
  const p = useRef(-1);

  useLayoutEffect(() => {
    const fog = new THREE.FogExp2('#c7e0f4', day.uFogDensity.value);
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    p.current = p.current < 0 ? road.progress : damp(p.current, road.progress, 4, dt);
    const pr = THREE.MathUtils.clamp(p.current, 0, 1);
    let i = 0;
    while (i < KEYS.length - 2 && pr > KEYS[i + 1].p) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const t = smooth(THREE.MathUtils.clamp((pr - a.p) / (b.p - a.p), 0, 1));
    const ca = KEY_COLORS[i];
    const cb = KEY_COLORS[i + 1];
    const mix = (x: number, y: number) => x + (y - x) * t;

    tmp.zenith.lerpColors(ca.zenith, cb.zenith, t);
    tmp.horizon.lerpColors(ca.horizon, cb.horizon, t);
    tmp.sun.lerpColors(ca.sun, cb.sun, t);
    tmp.sky.lerpColors(ca.hemiSky, cb.hemiSky, t);
    tmp.ground.lerpColors(ca.hemiGround, cb.hemiGround, t);

    const el = THREE.MathUtils.degToRad(mix(a.el, b.el));
    const az = THREE.MathUtils.degToRad(mix(a.az, b.az));
    const sunI = mix(a.sunI, b.sunI);
    const hemiI = mix(a.hemiI, b.hemiI);

    if (sun.current) {
      sun.current.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(40);
      sun.current.color.copy(tmp.sun);
      sun.current.intensity = sunI;
    }
    if (hemi.current) {
      hemi.current.color.copy(tmp.sky);
      hemi.current.groundColor.copy(tmp.ground);
      hemi.current.intensity = hemiI;
    }
    (scene.fog as THREE.FogExp2 | null)?.color.copy(tmp.horizon);
    scene.environmentIntensity = mix(a.env, b.env);

    setRawSrgb(day.uZenithSrgb.value, tmp.zenith);
    setRawSrgb(day.uHorizonSrgb.value, tmp.horizon);
    setRawSrgb(day.uFogSrgb.value, tmp.horizon);
    day.uSky.value.copy(tmp.horizon);
    tmp.light
      .copy(tmp.sun)
      .multiplyScalar(sunI * Math.max(Math.sin(el), 0) * 0.42)
      .add(tmp.ground.copy(tmp.sky).multiplyScalar(hemiI * 0.55));
    day.uLight.value.copy(tmp.light);
    day.uLamp.value = mix(a.lamp, b.lamp);
    day.uLit.value.set(mix(a.lit, b.lit), mix(a.litI, b.litI));
  });
  return null;
}

/** Reflections: a soft daylight sky (blue overhead, bright horizon, warm ground bounce, a sun) prefiltered once. */
function SkyEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const envScene = new THREE.Scene();
    const geo = new THREE.SphereGeometry(10, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main(){
          float e = vDir.y;
          vec3 zenith = vec3(0.20, 0.42, 0.78);
          vec3 horizon = vec3(0.85, 0.92, 1.0);
          vec3 ground = vec3(0.22, 0.20, 0.17);
          vec3 col = e > 0.0 ? mix(horizon, zenith, pow(e, 0.6)) : mix(horizon * 0.7, ground, pow(-e, 0.5));
          vec3 sunDir = normalize(vec3(0.45, 0.7, 0.55));
          col += vec3(6.0, 5.4, 4.6) * pow(max(dot(vDir, sunDir), 0.0), 220.0);
          gl_FragColor = vec4(col * 1.25, 1.0);
        }`,
    });
    envScene.add(new THREE.Mesh(geo, mat));
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(envScene, 0.02, 0.1, 50);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
      geo.dispose();
      mat.dispose();
    };
  }, [gl, scene]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Sky dome                                                            */
/* ------------------------------------------------------------------ */
function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uZenith: day.uZenithSrgb,
          uHorizon: day.uHorizonSrgb,
          uGlowDir: { value: new THREE.Vector3(-0.55, 0.05, -1).normalize() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main(){
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        // Colours are raw sRGB: written out without tone mapping or conversion so the horizon matches the fog exactly.
        fragmentShader: /* glsl */ `
          uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGlowDir;
          varying vec3 vWorld;
          void main(){
            vec3 d = normalize(vWorld - cameraPosition);
            float e = max(d.y, 0.0);
            vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.42, e), 0.8));
            float g = pow(max(dot(d, uGlowDir), 0.0), 5.0);
            col += (vec3(1.0) - col) * g * 0.22;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );
  const camera = useThree((s) => s.camera);
  const mesh = useRef<THREE.Mesh>(null!);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    mesh.current.position.copy(camera.position);
  });
  return (
    <mesh ref={mesh} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[SKY_RADIUS, 32, 16]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Ground — road, markings, curb, sidewalk: one shader, two planes.     */
/* ------------------------------------------------------------------ */
const groundVert = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const groundFrag = /* glsl */ `
uniform float uOffset;
uniform vec3 uLight;
uniform vec3 uFog;
uniform float uFogDensity;
uniform float uLamp;
uniform vec3 uLampColor;
uniform vec2 uCross;   // zebra crossings: period, phase (in road coordinates)
uniform float uPeriod; // street furniture rhythm
uniform vec3 uAsphalt;
uniform vec3 uConcrete;
uniform vec3 uPaint;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float nearest(float v, float period) { return v - period * floor(v / period + 0.5); }

void main() {
  float s = vWorld.x + uOffset;
  float z = vWorld.z;
  vec2 p = vec2(s, z);
  float aaz = fwidth(z) * 1.2 + 1e-4;
  float aas = fwidth(s) * 1.2 + 1e-4;
  vec3 col;

  if (z > -1.5) {
    // Weathered asphalt: fine grain, mottling, polished tyre tracks, damp patches.
    float grain = hash(floor(p * 48.0)) - 0.5;
    float mottle = noise(p * 0.7) * 0.6 + noise(p * 3.1) * 0.4;
    col = uAsphalt * (0.84 + mottle * 0.26 + grain * 0.12);
    float track = exp(-pow((abs(abs(z) - 0.72) - 0.38) / 0.13, 2.0));
    col *= 1.0 + track * 0.07;
    float wet = smoothstep(0.62, 0.8, noise(p * 0.16 + 3.0));
    col *= 1.0 - wet * 0.2;
    col *= mix(1.0, 0.82, smoothstep(1.3, 1.46, -z)); // gutter by the curb

    // Painted markings: white centre dashes, solid edge lines, zebra crossings.
    float dc = abs(nearest(s - uCross.y, uCross.x));
    float inCross = 1.0 - smoothstep(1.5, 1.5 + aas, dc);
    float dash = (1.0 - smoothstep(0.5 - aas / 6.0, 0.5, fract(s / 6.0))) * (1.0 - smoothstep(0.055, 0.055 + aaz, abs(z)));
    float edge = 1.0 - smoothstep(0.05, 0.05 + aaz, abs(abs(z) - 1.3));
    float sz = abs(fract(z / 0.9) - 0.5);
    float zebra = inCross * (1.0 - smoothstep(0.25 - aaz, 0.25 + aaz, sz)) * (1.0 - smoothstep(1.2, 1.2 + aaz, abs(z)));
    float paint = max(max(dash * (1.0 - inCross), edge * (1.0 - inCross)), zebra);
    paint *= 0.72 + 0.28 * noise(p * 5.0);
    col = mix(col, uPaint, paint);
  } else {
    // Raised concrete: 1.5 m slabs with joints, per-slab tone; coarser paving behind the sidewalk.
    float back = step(z, -8.0);
    float slabSize = mix(1.5, 3.0, back);
    vec2 slab = vec2(s, z + 1.56) / slabSize;
    vec2 sf = abs(fract(slab) - 0.5);
    vec2 sw = fwidth(slab) * 1.2 + 1e-4;
    float joint = max(smoothstep(0.49 - sw.x, 0.49, sf.x), smoothstep(0.49 - sw.y, 0.49, sf.y));
    float tone = hash(floor(slab)) * 0.07;
    col = uConcrete * (0.88 + tone + noise(p * 2.3) * 0.08) * mix(1.0, 0.8, back);
    col *= 1.0 - joint * 0.32;
    col *= 1.0 - smoothstep(0.7, 0.9, noise(p * 0.5 + 9.0)) * 0.12; // stains

    // Tree pits with a cast-iron grate, on the furniture rhythm.
    float tdx = abs(nearest(s - uPeriod * 0.5, uPeriod));
    float tdz = abs(z - (${TREE_Z.toFixed(2)}));
    float pit = 1.0 - smoothstep(0.62, 0.62 + aas, max(tdx, tdz));
    float grate = smoothstep(0.42, 0.45, abs(fract(max(tdx, tdz) * 7.0) - 0.5));
    col = mix(col, mix(vec3(0.035, 0.03, 0.026), vec3(0.06, 0.06, 0.065), grate), pit);
    // Soft contact shade under trees and lamps.
    col *= 1.0 - 0.28 * exp(-(tdx * tdx + tdz * tdz) / 2.2) * (1.0 - pit);
    float ldx = nearest(s, uPeriod);
    col *= 1.0 - 0.25 * exp(-(ldx * ldx + pow(z - (${LAMP_Z.toFixed(2)}), 2.0)) / 0.08);
  }

  // Warm pools under the street lamps as dusk falls.
  float lx = nearest(s, uPeriod);
  float pool = exp(-(lx * lx) / 5.0 - pow(z + 1.5, 2.0) / 4.5);
  vec3 lit = col * uLight + col * uLampColor * pool * uLamp * 2.6;

  gl_FragColor = vec4(lit, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float d = distance(vWorld, cameraPosition);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, 1.0 - exp(-uFogDensity * uFogDensity * d * d));
}`;

function Ground({ charX }: { charX: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVert,
        fragmentShader: groundFrag,
        uniforms: {
          uOffset: { value: 0 },
          uLight: day.uLight,
          uFog: day.uFogSrgb,
          uFogDensity: day.uFogDensity,
          uLamp: day.uLamp,
          uLampColor: day.uLampColor,
          uCross: { value: new THREE.Vector2(16, 3) },
          uPeriod: { value: PROP_PERIOD },
          uAsphalt: { value: new THREE.Color('#2e3136') },
          uConcrete: { value: new THREE.Color('#a9adb2') },
          uPaint: { value: new THREE.Color('#ecebe4') },
        },
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    const c = crossing(charX);
    mat.uniforms.uCross.value.set(c.period, c.phase);
    mat.uniforms.uOffset.value = walked.current;
  });
  return (
    <group>
      {/* Road: from the curb to beyond the bottom of the frame. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 3.25]} material={mat}>
        <planeGeometry args={[260, 9.5]} />
      </mesh>
      {/* Sidewalk and the ground behind it, raised to curb height, running out into the haze. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, WALK_Y, -1.56 - 55]} material={mat}>
        <planeGeometry args={[320, 110]} />
      </mesh>
      <mesh position={[0, WALK_Y / 2, -1.5]}>
        <boxGeometry args={[320, WALK_Y, 0.12]} />
        <meshStandardMaterial color="#b9bcc0" roughness={0.85} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Instancing helpers                                                   */
/* ------------------------------------------------------------------ */
interface Item {
  s: number; // position along the street, metres
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rx?: number;
  ry?: number;
  rz?: number;
  color?: THREE.ColorRepresentation;
  seed?: number;
}

function makeInstances(geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], withSeed = false) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  mesh.count = items.length;
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const c = new THREE.Color();
  const seeds = new Float32Array(Math.max(1, items.length));
  const colored = items.some((it) => it.color !== undefined);
  items.forEach((it, i) => {
    q.setFromEuler(e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0));
    mesh.setMatrixAt(i, m.compose(p.set(0, it.y, it.z), q, sc.set(it.sx, it.sy, it.sz)));
    if (colored) mesh.setColorAt(i, c.set(it.color ?? '#ffffff'));
    seeds[i] = it.seed ?? i * 0.137;
  });
  if (withSeed) geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  return mesh;
}

/** Slides every instance along x: only the translation x of each matrix changes. */
function scrollInstances(mesh: THREE.InstancedMesh, items: Item[], off: number, span: number) {
  const a = mesh.instanceMatrix.array as Float32Array;
  for (let i = 0; i < items.length; i++) a[i * 16 + 12] = wrap(items[i].s - off, span);
  mesh.instanceMatrix.needsUpdate = true;
}

interface Layer {
  meshes: { mesh: THREE.InstancedMesh; items: Item[] }[];
  dispose: () => void;
}

/** Mounts a parallax layer and keeps it scrolled with the walk at `speed`. */
function ScrollLayer({ layer, span, speed }: { layer: Layer; span: number; speed: number }) {
  const last = useRef(NaN);
  useLayoutEffect(() => {
    last.current = NaN; // a rebuilt layer starts unscrolled
  }, [layer]);
  useEffect(() => () => layer.dispose(), [layer]);
  useFrame(() => {
    const off = walked.current * speed;
    if (off === last.current) return;
    last.current = off;
    for (const { mesh, items } of layer.meshes) scrollInstances(mesh, items, off, span);
  });
  return (
    <group>
      {layer.meshes.map(({ mesh }) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Procedural facades                                                  */
/* ------------------------------------------------------------------ */
interface Facade {
  bay: number; // target bay width, m
  floor: number; // floor height, m
  win: [number, number]; // window size as a share of the bay / floor
  ground: number; // ground-floor (storefront / lobby) height, 0 = none
  frame: string; // mullions (glass towers) — otherwise walls take the instance colour
  glass: string;
  tintGlass: boolean; // instance colour tints the glass instead of the wall
  wallRough: number;
  glassRough: number;
  glassMetal: number;
}

const FACADES = {
  brick: { bay: 1.9, floor: 3.3, win: [0.46, 0.5], ground: 4.2, frame: '#2a2522', glass: '#33414d', tintGlass: false, wallRough: 0.88, glassRough: 0.12, glassMetal: 0.3 },
  concrete: { bay: 3.2, floor: 3.6, win: [0.86, 0.42], ground: 4.6, frame: '#2b2d30', glass: '#46596a', tintGlass: false, wallRough: 0.82, glassRough: 0.1, glassMetal: 0.35 },
  glass: { bay: 1.5, floor: 3.7, win: [0.94, 0.78], ground: 5.0, frame: '#3a3631', glass: '#5b7a99', tintGlass: true, wallRough: 0.5, glassRough: 0.08, glassMetal: 0.55 },
  skyline: { bay: 2.2, floor: 3.8, win: [0.85, 0.7], ground: 0, frame: '#4a4d52', glass: '#7f97ad', tintGlass: true, wallRough: 0.6, glassRough: 0.15, glassMetal: 0.45 },
} satisfies Record<string, Facade>;

type Kind = keyof typeof FACADES;

const FACADE_VERT_HEAD = /* glsl */ `
attribute float aSeed;
varying vec3 vFac;
varying vec3 vFacN;
varying vec3 vSize;
flat varying float vSeed; // flat: an interpolated seed jitters per pixel and scrambles the hashes
`;
const FACADE_VERT_BODY = /* glsl */ `
vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vFac = (position + 0.5) * vSize; // metres from the block's corner
vFacN = normal;
vSeed = aSeed;
`;
const FACADE_FRAG_HEAD = /* glsl */ `
uniform vec4 uFacA; // bay, floor, window w, window h
uniform vec4 uFacB; // ground floor height, tint glass, glass roughness, glass metalness
uniform vec3 uFrame;
uniform vec3 uGlass;
uniform vec3 uSky;
uniform vec3 uWarm;
uniform vec2 uLit;  // share of windows lit, interior strength
varying vec3 vFac;
varying vec3 vFacN;
varying vec3 vSize;
flat varying float vSeed; // flat: an interpolated seed jitters per pixel and scrambles the hashes
float facHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
// Runs right after <color_fragment>: diffuseColor.rgb is the instance colour (material colour is white).
const FACADE_FRAG_BODY = /* glsl */ `
vec3 fInst = diffuseColor.rgb;
float fRoof = step(0.5, abs(vFacN.y));
float fSide = step(0.5, abs(vFacN.x));
float fAlong = mix(vFac.x, vFac.z, fSide);
float fW = mix(vSize.x, vSize.z, fSide);
float fH = vSize.y;
float fY = vFac.y;
float fGy = uFacB.x;
float fBays = max(1.0, floor(fW / uFacA.x + 0.5));
vec2 fC = vec2(fAlong * fBays / fW, (fY - fGy) / uFacA.y);
vec2 fCell = floor(fC);
vec2 fF = fract(fC) - 0.5;
vec2 fAA = fwidth(fC) * 0.8 + 1e-4;
vec2 fHW = uFacA.zw * 0.5;
vec2 fM = 1.0 - smoothstep(fHW - fAA, fHW + fAA, abs(fF));
float fWin = fM.x * fM.y * step(fGy, fY) * step((fCell.y + 1.0) * uFacA.y + fGy, fH - 0.7);
float fShop = step(0.45, fY) * step(fY, fGy - 0.75) * step(0.1, fGy) * (1.0 - smoothstep(0.47 - fAA.x, 0.47 + fAA.x, abs(fF.x)));
// Where the grid gets finer than a few pixels (distance, grazing side walls) fade to its average to avoid moire.
float fDetail = 1.0 - smoothstep(0.06, 0.2, max(fAA.x, fAA.y));
float fMask = mix(uFacA.z * uFacA.w * step(fGy, fY) * 0.9, max(fWin, fShop), fDetail) * (1.0 - fRoof);

float fOn = mix(step(facHash(fCell + vSeed * 13.7), uLit.x), step(facHash(vec2(fCell.x, 91.0) + vSeed * 7.3), uLit.x * 1.6 + 0.12), fShop);
float fBright = 0.55 + 0.45 * facHash(fCell.yx + vSeed);

vec3 fGlass = mix(uGlass, fInst, uFacB.y);
float fHigh = clamp(fY / max(fH, 1.0), 0.0, 1.0);
fGlass = mix(fGlass, uSky, 0.18 + 0.3 * fHigh * uFacB.y);
fGlass *= 0.9 + 0.2 * facHash(fCell * 1.7 + vSeed);

vec3 fWall = mix(fInst, uFrame, uFacB.y);
fWall *= 0.95 + 0.07 * facHash(vec2(fCell.y, vSeed));
fWall *= 1.0 + 0.15 * step(fH - 1.0, fY) * step(fY, fH - 0.75); // cornice band
fWall *= mix(1.0, 0.72, step(fY, 0.45));                        // plinth
fWall = mix(fWall, fInst * 0.5, fRoof);

diffuseColor.rgb = mix(fWall, mix(fGlass, uWarm * 0.35, fOn), fMask);
float fGlow = fMask * mix(uLit.x, fOn * fBright, fDetail);
`;

function makeFacadeMaterial(f: Facade) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: f.wallRough, metalness: 0 });
  const facA = new THREE.Vector4(f.bay, f.floor, f.win[0], f.win[1]);
  const facB = new THREE.Vector4(f.ground, f.tintGlass ? 1 : 0, f.glassRough, f.glassMetal);
  const frame = new THREE.Color(f.frame);
  const glass = new THREE.Color(f.glass);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uFacA: { value: facA },
      uFacB: { value: facB },
      uFrame: { value: frame },
      uGlass: { value: glass },
      uSky: day.uSky,
      uWarm: day.uWarm,
      uLit: day.uLit,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FACADE_VERT_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FACADE_VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACADE_FRAG_HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FACADE_FRAG_BODY}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uFacB.z, fMask);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uFacB.w, fMask);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uWarm * fGlow * uLit.y;');
  };
  mat.customProgramCacheKey = () => 'thinklab-facade-v4';
  return mat;
}

const WALL_COLORS: Record<Kind, string[]> = {
  brick: ['#9b5c47', '#a8674f', '#8a4f3d', '#c9b48f', '#bfa57e', '#d1bb94'],
  concrete: ['#8c9096', '#9a9ea3', '#a3a39c', '#7f8388', '#b0aa9e'],
  glass: ['#5b7a99', '#6d8fb0', '#4f6c88', '#7896ae', '#5f7f8f'],
  skyline: ['#8aa0b4', '#9aa7b3', '#a9b0b6', '#7f95aa', '#b4b6b2'],
};
const AWNINGS = ['#2f5d50', '#7a2e2e', '#27405e', '#d8cfb8', '#b5652f'];

/* ------------------------------------------------------------------ */
/* Band B — city blocks across the street (0.85x)                      */
/* ------------------------------------------------------------------ */
function buildMidground(): Layer {
  const r = rng(11);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const blocks: Record<'brick' | 'concrete' | 'glass', Item[]> = { brick: [], concrete: [], glass: [] };
  const details: Item[] = [];
  const awnings: Item[] = [];
  const trunks: Item[] = [];
  const crowns: Item[] = [];
  // A planted strip between the street and the blocks.
  for (let t = -SPAN_B / 2 + 2; t < SPAN_B / 2 - 2; t += 8 + r() * 3) {
    const k = 0.9 + r() * 0.35;
    const z = -12.5 - r() * 2;
    trunks.push({ s: t, y: WALK_Y + 1.3 * k, z, sx: 0.26, sy: 2.6 * k, sz: 0.26, color: '#6e543e' });
    for (let b = 0; b < 3; b++) {
      const size = (b === 0 ? 1.7 : 1.2) * k;
      crowns.push({ s: t + (b - 1) * 0.8 * k, y: WALK_Y + (b === 0 ? 3.8 : 3.2) * k, z: z + (b - 1) * 0.3, sx: size, sy: size * 0.85, sz: size, color: ['#4f7d43', '#5a8a4a', '#46703c', '#5f8c4c'][Math.floor(r() * 4)] });
    }
  }

  let x = -SPAN_B / 2;
  while (true) {
    const roll = r();
    const kind = roll < 0.48 ? 'brick' : roll < 0.9 ? 'concrete' : 'glass';
    const f = FACADES[kind];
    const w = kind === 'brick' ? 6 + r() * 4 : kind === 'concrete' ? 8 + r() * 5 : 7 + r() * 4;
    if (x + w > SPAN_B / 2 - 1) break; // keep the loop seamless where it wraps
    // Low-rise: the camera looks dead level through a 30° lens, so taller blocks this close would hide the sky.
    const floors = kind === 'glass' ? 3 + Math.floor(r() * 2) : r() < 0.7 ? 1 : 2;
    const h = f.ground + floors * f.floor + 0.9;
    const d = 7 + r() * 3;
    const front = kind === 'glass' ? -27 - r() * 4 : -18 - r() * 5;
    const s = x + w / 2;
    const color = pick(WALL_COLORS[kind]);
    blocks[kind].push({ s, y: h / 2, z: front - d / 2, sx: w, sy: h, sz: d, color, seed: r() * 10 });

    if (kind === 'brick') {
      details.push({ s, y: h - 0.2, z: front - d / 2, sx: w + 0.35, sy: 0.4, sz: d + 0.35, color: '#d9d2c3' }); // stone cornice
      awnings.push({ s, y: f.ground - 0.5, z: front + 0.5, sx: w * 0.82, sy: 0.05, sz: 1.1, rx: 0.38, color: pick(AWNINGS) });
    } else if (kind === 'concrete') {
      details.push({ s: s - w * 0.18, y: h + 1.2, z: front - d * 0.55, sx: w * 0.36, sy: 2.4, sz: d * 0.4, color: '#9a9b97' }); // penthouse
      details.push({ s: s + w * 0.22, y: h + 0.45, z: front - 1.6, sx: 1.4, sy: 0.9, sz: 1.1, color: '#c4c6c4' }); // AC units
      details.push({ s: s + w * 0.36, y: h + 0.45, z: front - 1.6, sx: 1.4, sy: 0.9, sz: 1.1, color: '#c4c6c4' });
    } else {
      details.push({ s, y: h + 0.9, z: front - d / 2, sx: w * 0.62, sy: 1.8, sz: d * 0.62, color: '#3a3631' }); // mechanical crown
    }
    // Side streets and plazas, so the skyline and the sky show through.
    x += w + (r() < 0.45 ? 4 + r() * 7 : 0.2 + r() * 0.8);
  }

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const meshes = (Object.keys(blocks) as (keyof typeof blocks)[]).map((kind) => {
    const geo = new THREE.BoxGeometry();
    const mat = makeFacadeMaterial(FACADES[kind]);
    geos.push(geo);
    mats.push(mat);
    return { mesh: makeInstances(geo, mat, blocks[kind], true), items: blocks[kind] };
  });

  const detailGeo = new THREE.BoxGeometry();
  const detailMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
  const awningMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  geos.push(detailGeo);
  mats.push(detailMat, awningMat);
  meshes.push({ mesh: makeInstances(detailGeo, detailMat, details), items: details });
  meshes.push({ mesh: makeInstances(detailGeo, awningMat, awnings), items: awnings });
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 1, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1, 2);
  const bark = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  const foliage = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  geos.push(trunkGeo, crownGeo);
  mats.push(bark, foliage);
  meshes.push({ mesh: makeInstances(trunkGeo, bark, trunks), items: trunks });
  meshes.push({ mesh: makeInstances(crownGeo, foliage, crowns), items: crowns });

  return {
    meshes,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/* ------------------------------------------------------------------ */
/* Band C — distant skyline (0.35x), lost in the haze                   */
/* ------------------------------------------------------------------ */
function buildSkyline(lite: boolean): Layer {
  const r = rng(29);
  const items: Item[] = [];
  const count = lite ? 18 : 30;
  for (let i = 0; i < count; i++) {
    const w = 6 + r() * 9;
    const h = 10 + r() * r() * 36;
    const d = 6 + r() * 8;
    items.push({
      s: -SPAN_C / 2 + (i + r() * 0.7) * (SPAN_C / count),
      y: h / 2,
      z: -55 - r() * 30,
      sx: w,
      sy: h,
      sz: d,
      color: WALL_COLORS.skyline[Math.floor(r() * WALL_COLORS.skyline.length)],
      seed: r() * 10,
    });
  }
  const geo = new THREE.BoxGeometry();
  const mat = makeFacadeMaterial(FACADES.skyline);
  return {
    meshes: [{ mesh: makeInstances(geo, mat, items, true), items }],
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ------------------------------------------------------------------ */
/* Band A — street furniture on the sidewalk (1.0x)                     */
/* ------------------------------------------------------------------ */
const STEEL = '#2b2f33';
const GALVANISED = '#8d949a';

function buildStreet(lite: boolean): Layer & { lenses: THREE.InstancedMesh; lensCount: number } {
  const r = rng(5);
  const cyl: Item[] = [];
  const box: Item[] = [];
  const glow: Item[] = [];
  const glass: Item[] = [];
  const trunks: Item[] = [];
  const crowns: Item[] = [];
  const y0 = WALK_Y;
  const lampTop = 4.1;

  for (let n = 0; n < SPAN_A / PROP_PERIOD; n++) {
    const s = n * PROP_PERIOD;
    // Cast-iron street lamp: base, post, arm reaching over the curb, head with a warm lens.
    cyl.push({ s, y: y0 + 0.3, z: LAMP_Z, sx: 0.32, sy: 0.6, sz: 0.32, color: STEEL });
    cyl.push({ s, y: y0 + lampTop / 2, z: LAMP_Z, sx: 0.14, sy: lampTop, sz: 0.14, color: STEEL });
    box.push({ s, y: y0 + lampTop - 0.05, z: LAMP_Z + 0.5, sx: 0.07, sy: 0.07, sz: 1.0, color: STEEL });
    box.push({ s, y: y0 + lampTop - 0.12, z: LAMP_Z + 1.0, sx: 0.28, sy: 0.12, sz: 0.5, color: STEEL });
    glow.push({ s, y: y0 + lampTop - 0.19, z: LAMP_Z + 1.0, sx: 0.22, sy: 0.02, sz: 0.42 });

    // Street tree in its grate: trunk and a few overlapping crowns.
    const ts = s + PROP_PERIOD / 2;
    const k = 0.85 + r() * 0.3;
    trunks.push({ s: ts, y: y0 + 1.25 * k, z: TREE_Z, sx: 0.24, sy: 2.5 * k, sz: 0.24, color: '#6e543e' });
    const blobs = lite ? 3 : 6;
    for (let b = 0; b < blobs; b++) {
      const a = (b / blobs) * Math.PI * 2 + r();
      const rad = b === 0 ? 0 : 0.7 * k;
      const size = (b === 0 ? 1.55 : 1.05 + r() * 0.3) * k;
      crowns.push({
        s: ts + Math.cos(a) * rad,
        y: y0 + (b === 0 ? 3.5 : 3.0 + r() * 1.1) * k,
        z: TREE_Z + Math.sin(a) * rad * 0.6,
        sx: size,
        sy: size * 0.85,
        sz: size,
        ry: r() * Math.PI,
        color: ['#4f7d43', '#5a8a4a', '#46703c', '#5f8c4c'][Math.floor(r() * 4)],
      });
    }

    // Steel bollards by the curb.
    for (let b = 0; b < 3; b++) {
      cyl.push({ s: s + 10.6 + b * 0.9, y: y0 + 0.45, z: -1.85, sx: 0.14, sy: 0.9, sz: 0.14, color: STEEL });
      cyl.push({ s: s + 10.6 + b * 0.9, y: y0 + 0.92, z: -1.85, sx: 0.15, sy: 0.04, sz: 0.15, color: GALVANISED });
    }
    // Litter bin.
    cyl.push({ s: s + 4.6, y: y0 + 0.45, z: -2.3, sx: 0.5, sy: 0.9, sz: 0.5, color: '#3d4a3f' });
  }

  // Glass-and-steel bus shelter (between the first tree and the next lamp, so it is seen on the walk).
  {
    const s = 10.2;
    const zc = -5.7;
    for (const dx of [-1.6, 1.6]) {
      for (const dz of [-0.7, 0.7]) cyl.push({ s: s + dx, y: y0 + 1.25, z: zc + dz, sx: 0.08, sy: 2.5, sz: 0.08, color: GALVANISED });
    }
    box.push({ s, y: y0 + 2.52, z: zc, sx: 3.5, sy: 0.08, sz: 1.7, color: '#4a5056' }); // roof
    box.push({ s, y: y0 + 0.48, z: zc - 0.35, sx: 2.4, sy: 0.06, sz: 0.4, color: '#6b5a48' }); // bench
    glass.push({ s, y: y0 + 1.35, z: zc - 0.7, sx: 3.2, sy: 2.1, sz: 0.03 }); // back panel
    glass.push({ s: s - 1.6, y: y0 + 1.35, z: zc, sx: 0.03, sy: 2.1, sz: 1.4 }); // side panels
    glass.push({ s: s + 1.6, y: y0 + 1.35, z: zc, sx: 0.03, sy: 2.1, sz: 1.4 });
  }

  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const boxGeo = new THREE.BoxGeometry();
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 1, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1, 3);
  const metal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.6 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe3ee', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false });
  const bark = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  const foliage = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });

  glow.forEach((g) => (g.color = '#ffffff'));
  const lenses = makeInstances(boxGeo, glowMat, glow);
  const meshes = [
    { mesh: makeInstances(cylGeo, metal, cyl), items: cyl },
    { mesh: makeInstances(boxGeo, metal, box), items: box },
    { mesh: lenses, items: glow },
    { mesh: makeInstances(boxGeo, glassMat, glass), items: glass },
    { mesh: makeInstances(trunkGeo, bark, trunks), items: trunks },
    { mesh: makeInstances(crownGeo, foliage, crowns), items: crowns },
  ];
  return {
    meshes,
    lenses,
    lensCount: glow.length,
    dispose: () => {
      [cylGeo, boxGeo, trunkGeo, crownGeo].forEach((g) => g.dispose());
      [metal, glowMat, glassMat, bark, foliage].forEach((m) => m.dispose());
    },
  };
}

/** Lamp lenses: pale by day, warm white as dusk falls. */
function LampLenses({ lenses, count }: { lenses: THREE.InstancedMesh; count: number }) {
  const off = useMemo(() => new THREE.Color('#d6d2c8').multiplyScalar(0.55), []);
  const on = useMemo(() => new THREE.Color('#fff3d6').multiplyScalar(2.2), []);
  const c = useMemo(() => new THREE.Color(), []);
  const last = useRef(-1);
  useFrame(() => {
    const v = day.uLamp.value;
    if (Math.abs(v - last.current) < 0.002) return;
    last.current = v;
    c.lerpColors(off, on, v);
    for (let i = 0; i < count; i++) lenses.setColorAt(i, c);
    if (lenses.instanceColor) lenses.instanceColor.needsUpdate = true;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Pedestrian signals at the crossings (positions follow the layout)    */
/* ------------------------------------------------------------------ */
function CrossingSignals({ charX }: { charX: number }) {
  const poles = useRef<THREE.InstancedMesh>(null!);
  const heads = useRef<THREE.InstancedMesh>(null!);
  const lights = useRef<THREE.InstancedMesh>(null!);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    // Upper lamp red (don't walk), lower white walking figure lamp.
    for (let i = 0; i < 2; i++) {
      lights.current.setColorAt(i * 2, c.set('#ff5a3c').multiplyScalar(1.4));
      lights.current.setColorAt(i * 2 + 1, c.set('#f4f7f2').multiplyScalar(0.6));
    }
    if (lights.current.instanceColor) lights.current.instanceColor.needsUpdate = true;
  }, [c]);

  useFrame(() => {
    const off = walked.current;
    const { period, phase } = crossing(charX);
    for (let i = 0; i < 2; i++) {
      // Crossings at the intro and at the CTA; the signal stands on the far curb at the crossing's near edge.
      const x = phase + i * period - 1.7 - off;
      poles.current.setMatrixAt(i, m.compose(v.set(x, WALK_Y + 1.45, -1.9), q, sc.set(0.09, 2.9, 0.09)));
      heads.current.setMatrixAt(i, m.compose(v.set(x, WALK_Y + 2.55, -1.84), q, sc.set(0.3, 0.62, 0.2)));
      lights.current.setMatrixAt(i * 2, m.compose(v.set(x, WALK_Y + 2.7, -1.735), q, sc.set(0.2, 0.2, 0.01)));
      lights.current.setMatrixAt(i * 2 + 1, m.compose(v.set(x, WALK_Y + 2.42, -1.735), q, sc.set(0.2, 0.2, 0.01)));
    }
    poles.current.instanceMatrix.needsUpdate = true;
    heads.current.instanceMatrix.needsUpdate = true;
    lights.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={poles} args={[undefined, undefined, 2]} frustumCulled={false}>
        <cylinderGeometry args={[0.5, 0.5, 1, 8]} />
        <meshStandardMaterial color={STEEL} roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, 2]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#1f2326" roughness={0.6} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, 4]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Service signage — one city-light panel per service, along the curb   */
/* ------------------------------------------------------------------ */
function signAtlas() {
  const cw = 256;
  const ch = 400;
  const n = SERVICES.length;
  const c = document.createElement('canvas');
  c.width = cw * n;
  c.height = ch;
  const g = c.getContext('2d')!;
  SERVICES.forEach((svc, i) => {
    const x0 = i * cw;
    const grd = g.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, '#fbfaf6');
    grd.addColorStop(1, '#e9ecef');
    g.fillStyle = grd;
    g.fillRect(x0, 0, cw, ch);
    g.fillStyle = '#1f2933';
    g.fillRect(x0, 0, cw, 46);
    g.fillStyle = '#f4f2ec';
    g.font = '600 20px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('SERVICE', x0 + 22, 24);
    g.fillStyle = '#1f2933';
    g.font = '700 132px system-ui, sans-serif';
    g.textBaseline = 'alphabetic';
    g.fillText(svc.index, x0 + 18, 196);
    g.font = '600 30px system-ui, sans-serif';
    // Word-wrap the title into the panel.
    const words = svc.title.split(/\s+/);
    let line = '';
    let y = 248;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > cw - 40 && line) {
        g.fillText(line, x0 + 20, y);
        line = w;
        y += 36;
      } else line = test;
    }
    if (line) g.fillText(line, x0 + 20, y);
    g.fillStyle = '#c9a46a';
    g.fillRect(x0 + 20, ch - 30, 56, 5);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function ServiceSigns({ charX }: { charX: number }) {
  const n = SERVICES.length;
  const faces = useRef<THREE.InstancedMesh>(null!);
  const frames = useRef<THREE.InstancedMesh>(null!);
  const tex = useMemo(() => signAtlas(), []);
  const onAttr = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(n), 1), [n]);
  const idxAttr = useMemo(() => new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1), [n]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        toneMapped: false,
        uniforms: {
          uMap: { value: tex },
          uCount: { value: n },
          uLight: day.uLight,
          uLamp: day.uLamp,
          uFog: day.uFogSrgb,
          uFogDensity: day.uFogDensity,
        },
        vertexShader: /* glsl */ `
          attribute float aIndex;
          attribute float aOn;
          uniform float uCount;
          varying vec2 vUv;
          varying float vOn;
          varying vec3 vWorld;
          void main(){
            vUv = vec2((aIndex + uv.x) / uCount, uv.y);
            vOn = aOn;
            vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; uniform vec3 uLight; uniform float uLamp; uniform vec3 uFog; uniform float uFogDensity;
          varying vec2 vUv; varying float vOn; varying vec3 vWorld;
          void main(){
            vec3 tex = texture2D(uMap, vUv).rgb;
            // Backlit poster: lit a little by daylight, its own backlight rising when active and at dusk.
            float back = 0.5 + 0.25 * uLamp + 0.55 * vOn;
            vec3 col = tex * (uLight * 0.45 + back);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
            float d = distance(vWorld, cameraPosition);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, 1.0 - exp(-uFogDensity * uFogDensity * d * d));
          }`,
      }),
    [tex, n],
  );
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aIndex', idxAttr);
    g.setAttribute('aOn', onAttr);
    return g;
  }, [idxAttr, onAttr]);
  useEffect(
    () => () => {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
    [tex, mat, geo],
  );

  const level = useRef(new Float32Array(n));
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const step = totalWalk() / STEPS;
    const w = Math.min(0.7, step * 0.45);
    const h = w * (400 / 256);
    const at = road.progress * STEPS;
    const k = Math.round(at);
    const active = Math.abs(at - k) < 0.3 ? k - 1 : -1;
    const off = walked.current;
    for (let i = 0; i < n; i++) {
      // Panel i stands just behind the character when he stops for service i.
      const x = charX - 1.4 + (i + 1) * step - off;
      const yC = WALK_Y + 0.5 + h / 2;
      faces.current.setMatrixAt(i, m.compose(v.set(x, yC, SIGN_Z + 0.07), q, sc.set(w, h, 1)));
      frames.current.setMatrixAt(i * 3, m.compose(v.set(x, yC, SIGN_Z), q, sc.set(w + 0.1, h + 0.1, 0.12)));
      frames.current.setMatrixAt(i * 3 + 1, m.compose(v.set(x - w * 0.36, WALK_Y + 0.25, SIGN_Z), q, sc.set(0.05, 0.5, 0.05)));
      frames.current.setMatrixAt(i * 3 + 2, m.compose(v.set(x + w * 0.36, WALK_Y + 0.25, SIGN_Z), q, sc.set(0.05, 0.5, 0.05)));
      const want = i === active ? 1 : i === road.hover ? 0.75 : 0;
      level.current[i] = damp(level.current[i], want, 6, dt);
      onAttr.array[i] = level.current[i];
    }
    onAttr.needsUpdate = true;
    faces.current.instanceMatrix.needsUpdate = true;
    frames.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={faces} args={[geo, mat, n]} frustumCulled={false} />
      <instancedMesh ref={frames} args={[undefined, undefined, n * 3]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#30353a" roughness={0.5} metalness={0.55} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
export default function CityEnvironment() {
  const size = useThree((s) => s.size);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const l = computeLayout(size.width, size.height);
  const lite = l.portrait;

  const mid = useMemo(() => buildMidground(), []);
  const skyline = useMemo(() => buildSkyline(lite), [lite]);
  const street = useMemo(() => buildStreet(lite), [lite]);

  return (
    <>
      <SkyEnvironment />
      <DayCycle hemi={hemi} sun={sun} />
      <hemisphereLight ref={hemi} args={['#d4e6fb', '#8b857a', 1.15]} />
      <directionalLight ref={sun} position={[12, 30, 20]} intensity={2.7} color="#fff4e2" />
      <Sky />
      <Ground charX={l.charX} />
      <ScrollLayer layer={skyline} span={SPAN_C} speed={SPEED_C} />
      <ScrollLayer layer={mid} span={SPAN_B} speed={SPEED_B} />
      <ScrollLayer layer={street} span={SPAN_A} speed={1} />
      <LampLenses lenses={street.lenses} count={street.lensCount} />
      <CrossingSignals charX={l.charX} />
      <ServiceSigns charX={l.charX} />
    </>
  );
}
