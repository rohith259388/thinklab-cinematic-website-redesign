'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SERVICES } from '@/lib/content';
import { createStudioEnvironment } from '@/components/experience/StudioEnvironment';
import { road } from './store';
import { STEPS, BEAT_METERS, computeLayout } from './layout';
import { walked, wrap, rng, damp } from './walk';

/**
 * A night-time "digital marketing" city for the services road, built in code
 * (no texture or model downloads):
 *
 * - Deep violet sky and haze in the site's palette, a wet-looking dark street
 *   with cool lamp pools and a violet LED line along the curb.
 * - Three parallax bands synced to the distance walked: street furniture
 *   (1.0x), dark low-rise blocks (0.85x) and a hazy skyline (0.35x).
 * - Lit windows, violet rooftop LED lines and animated billboards showing
 *   marketing visuals (traffic growth, social engagement, search ranking,
 *   email, ads, video, reviews, leads) that crossfade every few seconds.
 * - A digital screen per service along the curb, lit when that service is
 *   active or hovered.
 *
 * Buildings are InstancedMeshes per archetype with a procedural facade
 * injected into MeshStandardMaterial; the whole city is about 20 draw calls.
 */

/* ------------------------------------------------------------------ */
/* Shared spans, positions and palette                                 */
/* ------------------------------------------------------------------ */
/** Street furniture repeats every PROP_PERIOD; the ground shader draws lamp pools on the same rhythm. */
const PROP_PERIOD = 14;
const SPAN_A = PROP_PERIOD * 8;
const SPAN_B = 104;
const SPAN_C = 190;
const SPEED_B = 0.85;
const SPEED_C = 0.35;
const WALK_Y = 0.14; // sidewalk height above the road
const LAMP_Z = -2.5;
const SIGN_Z = -3.9;
const SKY_RADIUS = 130;
const VIOLET = '#8f6bff';
const FOG_DENSITY = 0.021;

const _srgb = { r: 0, g: 0, b: 0 };
/** Raw sRGB components: the sky writes them straight out, and fog is mixed after the colour-space conversion (as three.js does). */
function rawSrgb(hex: string) {
  new THREE.Color(hex).getRGB(_srgb, THREE.SRGBColorSpace);
  return new THREE.Color().setRGB(_srgb.r, _srgb.g, _srgb.b, THREE.LinearSRGBColorSpace);
}

/** Uniforms shared by the custom materials. */
const night = {
  uZenithSrgb: { value: rawSrgb('#050409') },
  uHorizonSrgb: { value: rawSrgb('#2a1d55') },
  uFogSrgb: { value: rawSrgb('#140f26') },
  uFogDensity: { value: FOG_DENSITY },
  uLight: { value: new THREE.Color('#6a5f99').multiplyScalar(0.55) }, // linear "moonlight" for the unlit ground
  uLampColor: { value: new THREE.Color('#e4dcff') },
  uGlow: { value: new THREE.Color(VIOLET) },
  uSky: { value: new THREE.Color('#2a1d55') }, // what glass reflects
  uLit: { value: new THREE.Vector2(0.38, 0.6) }, // share of windows lit, interior strength
  uWarm: { value: new THREE.Color('#ffd7a6') },
  uCool: { value: new THREE.Color('#b7a6ff') },
  uTime: { value: 0 },
};

/** Metres the street moves on from the intro to the closing CTA (one block per service). */
const totalWalk = () => BEAT_METERS * STEPS;
/** Zebra crossings: one just ahead of the character at the intro, the next at the CTA. */
const crossing = (charX: number) => ({ period: Math.max(9, totalWalk()), phase: charX + 2.6 });

/* ------------------------------------------------------------------ */
/* Atmosphere: reflections, fog, clock                                  */
/* ------------------------------------------------------------------ */
function NightAtmosphere() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const env = createStudioEnvironment(gl);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    scene.fog = new THREE.FogExp2('#140f26', FOG_DENSITY);
    return () => {
      scene.environment = null;
      scene.fog = null;
      env.dispose();
    };
  }, [gl, scene]);
  useFrame((_, dt) => {
    night.uTime.value += Math.min(dt, 0.1);
  });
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
        uniforms: { uZenith: night.uZenithSrgb, uHorizon: night.uHorizonSrgb },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main(){
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        // Raw sRGB out (no tone mapping/conversion) so the horizon matches the fog exactly.
        fragmentShader: /* glsl */ `
          uniform vec3 uZenith; uniform vec3 uHorizon;
          varying vec3 vWorld;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main(){
            vec3 d = normalize(vWorld - cameraPosition);
            float e = max(d.y, 0.0);
            vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.32, e), 0.7));
            // A few faint stars high up.
            vec2 g = vec2(atan(d.x, -d.z), e) * vec2(180.0, 260.0);
            float star = step(0.9965, hash(floor(g))) * smoothstep(0.12, 0.3, e);
            col += star * 0.35;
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
uniform vec3 uLampColor;
uniform vec3 uGlow;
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
  float wet = 0.0;

  if (z > -1.5) {
    float grain = hash(floor(p * 48.0)) - 0.5;
    float mottle = noise(p * 0.7) * 0.6 + noise(p * 3.1) * 0.4;
    col = uAsphalt * (0.85 + mottle * 0.25 + grain * 0.12);
    wet = smoothstep(0.45, 0.75, noise(p * 0.22 + 3.0)); // damp patches catch more of the glow

    float dc = abs(nearest(s - uCross.y, uCross.x));
    float inCross = 1.0 - smoothstep(1.5, 1.5 + aas, dc);
    float dash = (1.0 - smoothstep(0.5 - aas / 6.0, 0.5, fract(s / 6.0))) * (1.0 - smoothstep(0.055, 0.055 + aaz, abs(z)));
    float edge = 1.0 - smoothstep(0.05, 0.05 + aaz, abs(abs(z) - 1.3));
    float sz = abs(fract(z / 0.9) - 0.5);
    float zebra = inCross * (1.0 - smoothstep(0.25 - aaz, 0.25 + aaz, sz)) * (1.0 - smoothstep(1.2, 1.2 + aaz, abs(z)));
    float paint = max(max(dash * (1.0 - inCross), edge * (1.0 - inCross)), zebra);
    paint *= 0.75 + 0.25 * noise(p * 5.0);
    col = mix(col, uPaint, paint);
  } else {
    float back = step(z, -8.0);
    float slabSize = mix(1.5, 3.0, back);
    vec2 slab = vec2(s, z + 1.56) / slabSize;
    vec2 sf = abs(fract(slab) - 0.5);
    vec2 sw = fwidth(slab) * 1.2 + 1e-4;
    float joint = max(smoothstep(0.49 - sw.x, 0.49, sf.x), smoothstep(0.49 - sw.y, 0.49, sf.y));
    col = uConcrete * (0.9 + hash(floor(slab)) * 0.08 + noise(p * 2.3) * 0.06) * mix(1.0, 0.75, back);
    col *= 1.0 - joint * 0.35;
    float ldx = nearest(s, uPeriod);
    col *= 1.0 - 0.3 * exp(-(ldx * ldx + pow(z - (${LAMP_Z.toFixed(2)}), 2.0)) / 0.08);
    wet = 0.25;
  }

  // Cool pools under the street lamps.
  float lx = nearest(s, uPeriod);
  float pool = exp(-(lx * lx) / 5.0 - pow(z + 1.5, 2.0) / 4.5);
  vec3 lit = col * uLight + col * uLampColor * pool * 2.4;

  // Wet sheen: the violet city glow reflected toward the horizon, strongest on damp patches.
  vec3 v = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - clamp(v.y, 0.0, 1.0), 5.0);
  lit += uGlow * fres * (0.05 + 0.12 * wet);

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
          uLight: night.uLight,
          uFog: night.uFogSrgb,
          uFogDensity: night.uFogDensity,
          uLampColor: night.uLampColor,
          uGlow: night.uGlow,
          uCross: { value: new THREE.Vector2(16, 3) },
          uPeriod: { value: PROP_PERIOD },
          uAsphalt: { value: new THREE.Color('#1a1920') },
          uConcrete: { value: new THREE.Color('#3a3844') },
          uPaint: { value: new THREE.Color('#bdb8cf') },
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
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 3.25]} material={mat}>
        <planeGeometry args={[260, 9.5]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, WALK_Y, -1.56 - 55]} material={mat}>
        <planeGeometry args={[320, 110]} />
      </mesh>
      <mesh position={[0, WALK_Y / 2, -1.5]}>
        <boxGeometry args={[320, WALK_Y, 0.12]} />
        <meshStandardMaterial color="#4a4856" roughness={0.6} />
      </mesh>
      {/* Violet LED line along the curb face. */}
      <mesh position={[0, WALK_Y - 0.03, -1.436]}>
        <boxGeometry args={[320, 0.018, 0.004]} />
        <meshBasicMaterial color={new THREE.Color(VIOLET).multiplyScalar(1.6)} toneMapped={false} />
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
  color?: THREE.ColorRepresentation;
  seed?: number;
  cell?: number; // billboard slide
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
    q.setFromEuler(e.set(it.rx ?? 0, it.ry ?? 0, 0));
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
  bay: number;
  floor: number;
  win: [number, number];
  ground: number;
  frame: string;
  glass: string;
  tintGlass: boolean;
  wallRough: number;
  glassRough: number;
  glassMetal: number;
}

const FACADES = {
  brick: { bay: 1.9, floor: 3.3, win: [0.46, 0.5], ground: 4.2, frame: '#15131a', glass: '#141826', tintGlass: false, wallRough: 0.85, glassRough: 0.12, glassMetal: 0.4 },
  concrete: { bay: 3.2, floor: 3.6, win: [0.86, 0.42], ground: 4.6, frame: '#15131a', glass: '#171b2b', tintGlass: false, wallRough: 0.8, glassRough: 0.1, glassMetal: 0.45 },
  glass: { bay: 1.5, floor: 3.7, win: [0.94, 0.78], ground: 5.0, frame: '#121018', glass: '#232a52', tintGlass: true, wallRough: 0.45, glassRough: 0.08, glassMetal: 0.6 },
  skyline: { bay: 2.2, floor: 3.8, win: [0.85, 0.7], ground: 0, frame: '#16141d', glass: '#262b4d', tintGlass: true, wallRough: 0.6, glassRough: 0.15, glassMetal: 0.5 },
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
uniform vec3 uCool;
uniform vec2 uLit;
varying vec3 vFac;
varying vec3 vFacN;
varying vec3 vSize;
flat varying float vSeed;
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

float fOn = mix(step(facHash(fCell + vSeed * 13.7), uLit.x), step(facHash(vec2(fCell.x, 91.0) + vSeed * 7.3), 0.4), fShop);
// Rooms vary in brightness and fall off toward the bottom of each window (a lamp, not a lightbox).
float fBright = (0.25 + 0.75 * pow(facHash(fCell.yx + vSeed), 2.0)) * mix(0.55, 1.0, clamp(fF.y + 0.5, 0.0, 1.0));
// Mostly cool office light, some warm rooms; shopfronts glow dimmer than offices.
vec3 fInterior = mix(uWarm, uCool, step(0.3, facHash(fCell * 3.1 + vSeed))) * mix(1.0, 0.45, fShop);

vec3 fGlass = mix(uGlass, fInst, uFacB.y);
float fHigh = clamp(fY / max(fH, 1.0), 0.0, 1.0);
fGlass = mix(fGlass, uSky, 0.15 + 0.3 * fHigh * uFacB.y);
fGlass *= 0.9 + 0.2 * facHash(fCell * 1.7 + vSeed);

vec3 fWall = mix(fInst, uFrame, uFacB.y);
fWall *= 0.95 + 0.07 * facHash(vec2(fCell.y, vSeed));
fWall *= 1.0 + 0.2 * step(fH - 1.0, fY) * step(fY, fH - 0.75); // cornice band
fWall = mix(fWall, fInst * 0.6, fRoof);

diffuseColor.rgb = mix(fWall, mix(fGlass, fInterior * 0.12, fOn), fMask);
float fGlow = fMask * mix(uLit.x * 0.6, fOn * fBright, fDetail);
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
      uSky: night.uSky,
      uWarm: night.uWarm,
      uCool: night.uCool,
      uLit: night.uLit,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FACADE_VERT_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FACADE_VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FACADE_FRAG_HEAD}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FACADE_FRAG_BODY}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uFacB.z, fMask);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uFacB.w, fMask);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fInterior * fGlow * uLit.y;');
  };
  mat.customProgramCacheKey = () => 'thinklab-facade-night-v3';
  return mat;
}

const WALL_COLORS: Record<Kind, string[]> = {
  brick: ['#2b2733', '#332d3b', '#26232e', '#3a3340'],
  concrete: ['#2f3038', '#383944', '#2a2b33', '#34323d'],
  glass: ['#1c2140', '#232a52', '#1a1f3a', '#2b2550'],
  skyline: ['#1d2038', '#24254a', '#1f1c35', '#2a2647'],
};

/* ------------------------------------------------------------------ */
/* Marketing billboards                                                */
/* ------------------------------------------------------------------ */
const SLIDES = 8;
const CELL_W = 512;
const CELL_H = 288;

function siteFontFamily() {
  if (typeof window === 'undefined') return 'sans-serif';
  return getComputedStyle(document.body).fontFamily || 'sans-serif';
}

/** Eight 16:9 marketing visuals in the site palette, drawn once into one texture. */
function billboardAtlas() {
  const c = document.createElement('canvas');
  c.width = CELL_W * 4;
  c.height = CELL_H * 2;
  const g = c.getContext('2d')!;
  const family = siteFontFamily();
  const font = (w: number, px: number) => `${w} ${px}px ${family}`;
  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  };

  const draw: ((x: number, y: number) => void)[] = [
    // 1 Organic traffic, line chart
    (x, y) => {
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('ORGANIC TRAFFIC', x + 32, y + 52);
      g.fillStyle = '#ffffff';
      g.font = font(700, 64);
      g.fillText('+38%', x + 32, y + 120);
      g.strokeStyle = '#a280ff';
      g.lineWidth = 6;
      g.lineJoin = 'round';
      g.beginPath();
      const pts = [0.05, 0.12, 0.1, 0.25, 0.22, 0.4, 0.36, 0.55, 0.7, 0.92];
      pts.forEach((v, i) => {
        const px = x + 32 + (i / (pts.length - 1)) * (CELL_W - 64);
        const py = y + CELL_H - 34 - v * 110;
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      });
      g.stroke();
    },
    // 2 Social post with engagement
    (x, y) => {
      round(x + 150, y + 22, 212, CELL_H - 44, 18);
      g.fillStyle = '#ffffff';
      g.fill();
      g.fillStyle = '#a280ff';
      g.beginPath();
      g.arc(x + 182, y + 54, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#d9d2f3';
      g.fillRect(x + 206, y + 46, 100, 14);
      const grd = g.createLinearGradient(0, y + 82, 0, y + 196);
      grd.addColorStop(0, '#5b3fe3');
      grd.addColorStop(1, '#c9b8ff');
      g.fillStyle = grd;
      g.fillRect(x + 166, y + 82, 180, 114);
      g.fillStyle = '#e0245e';
      g.font = font(700, 26);
      g.fillText('♥', x + 168, y + 236);
      g.fillStyle = '#13111c';
      g.font = font(700, 24);
      g.fillText('2.4k', x + 196, y + 236);
      g.fillStyle = '#5b3fe3';
      g.fillText('+186', x + 270, y + 236);
    },
    // 3 Search ranking
    (x, y) => {
      round(x + 36, y + 50, CELL_W - 72, 58, 29);
      g.fillStyle = '#ffffff';
      g.fill();
      g.strokeStyle = '#5b3fe3';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x + 74, y + 77, 12, 0, Math.PI * 2);
      g.moveTo(x + 83, y + 86);
      g.lineTo(x + 94, y + 97);
      g.stroke();
      g.fillStyle = '#4a4560';
      g.font = font(500, 24);
      g.fillText('digital agency near me', x + 110, y + 86);
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('RANK', x + 36, y + 170);
      g.fillStyle = '#ffffff';
      g.font = font(700, 84);
      g.fillText('#1', x + 36, y + 250);
      g.fillStyle = '#a280ff';
      g.font = font(600, 24);
      g.fillText('on page one', x + 160, y + 240);
    },
    // 4 Email open rate, ring
    (x, y) => {
      const cx = x + 140;
      const cy = y + CELL_H / 2;
      g.lineWidth = 26;
      g.strokeStyle = 'rgba(201,184,255,0.22)';
      g.beginPath();
      g.arc(cx, cy, 86, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#a280ff';
      g.beginPath();
      g.arc(cx, cy, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.42);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = font(700, 44);
      g.textAlign = 'center';
      g.fillText('42%', cx, cy + 16);
      g.textAlign = 'left';
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('EMAIL', x + 270, y + 120);
      g.fillText('OPEN RATE', x + 270, y + 150);
      g.fillStyle = '#ffffff';
      g.font = font(600, 22);
      g.fillText('2x industry avg', x + 270, y + 196);
    },
    // 5 Ad CTR, bars
    (x, y) => {
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('AD CLICK-THROUGH', x + 32, y + 52);
      g.fillStyle = '#ffffff';
      g.font = font(700, 60);
      g.fillText('4.8%', x + 32, y + 116);
      [0.3, 0.45, 0.4, 0.62, 0.7, 0.95].forEach((v, i) => {
        const bw = 44;
        const bx = x + 220 + i * 46;
        const bh = v * 170;
        g.fillStyle = i === 5 ? '#a280ff' : 'rgba(162,128,255,0.45)';
        round(bx, y + CELL_H - 30 - bh, bw - 10, bh, 6);
        g.fill();
      });
    },
    // 6 Video views
    (x, y) => {
      const grd = g.createLinearGradient(x, y, x + CELL_W, y + CELL_H);
      grd.addColorStop(0, '#2a1d55');
      grd.addColorStop(1, '#5b3fe3');
      round(x + 24, y + 24, CELL_W - 48, CELL_H - 48, 18);
      g.fillStyle = grd;
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(x + CELL_W / 2, y + 118, 44, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5b3fe3';
      g.beginPath();
      g.moveTo(x + CELL_W / 2 - 14, y + 96);
      g.lineTo(x + CELL_W / 2 + 22, y + 118);
      g.lineTo(x + CELL_W / 2 - 14, y + 140);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = font(700, 40);
      g.textAlign = 'center';
      g.fillText('1.2M views', x + CELL_W / 2, y + 222);
      g.textAlign = 'left';
    },
    // 7 Reviews
    (x, y) => {
      g.fillStyle = '#ffffff';
      g.font = font(700, 92);
      g.fillText('4.9', x + 32, y + 140);
      g.fillStyle = '#ffc94d';
      g.font = font(700, 40);
      g.fillText('★★★★★', x + 200, y + 118);
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('CLIENT REVIEWS', x + 32, y + 200);
      g.fillStyle = '#ffffff';
      g.font = font(500, 24);
      g.fillText('“They grew our leads 3x”', x + 32, y + 240);
    },
    // 8 Leads funnel
    (x, y) => {
      g.fillStyle = '#c9b8ff';
      g.font = font(600, 22);
      g.fillText('LEADS THIS MONTH', x + 32, y + 52);
      g.fillStyle = '#ffffff';
      g.font = font(700, 64);
      g.fillText('1,284', x + 32, y + 122);
      [1, 0.72, 0.46].forEach((v, i) => {
        const w = 230 * v;
        g.fillStyle = ['#5b3fe3', '#7d5cf0', '#a280ff'][i];
        round(x + 360 - w / 2, y + 60 + i * 64, w, 52, 10);
        g.fill();
      });
    },
  ];

  draw.forEach((fn, i) => {
    const x = (i % 4) * CELL_W;
    const y = Math.floor(i / 4) * CELL_H;
    const bg = g.createLinearGradient(x, y, x + CELL_W, y + CELL_H);
    bg.addColorStop(0, '#2e2163');
    bg.addColorStop(1, '#140f2e');
    g.fillStyle = bg;
    g.fillRect(x, y, CELL_W, CELL_H);
    g.strokeStyle = 'rgba(162,128,255,0.55)';
    g.lineWidth = 6;
    g.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
    g.save();
    g.beginPath();
    g.rect(x, y, CELL_W, CELL_H);
    g.clip();
    fn(x, y);
    g.restore();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

/** Emissive screen material: each instance shows a slide and crossfades to the next every few seconds. */
function makeBillboardMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: {
      uMap: { value: tex },
      uTime: night.uTime,
      uFog: night.uFogSrgb,
      uFogDensity: night.uFogDensity,
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      varying vec2 vUv;
      flat varying float vSeed;
      varying vec3 vWorld;
      void main(){
        vUv = uv;
        vSeed = aSeed;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uTime; uniform vec3 uFog; uniform float uFogDensity;
      varying vec2 vUv; flat varying float vSeed; varying vec3 vWorld;
      vec3 slide(float i, vec2 uv){
        i = mod(i, ${SLIDES.toFixed(1)});
        vec2 cell = vec2(mod(i, 4.0), floor(i / 4.0));
        vec2 at = (cell + uv) / vec2(4.0, 2.0);
        at.y = 1.0 - ((cell.y + (1.0 - uv.y)) / 2.0);
        return texture2D(uMap, at).rgb;
      }
      void main(){
        float t = uTime / 6.5 + fract(vSeed * 0.618) * 6.0;
        float idx = floor(t) + floor(vSeed);
        float f = smoothstep(0.86, 1.0, fract(t));
        vec3 col = mix(slide(idx, vUv), slide(idx + 1.0, vUv), f);
        col *= 1.1;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
        float d = distance(vWorld, cameraPosition);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFog, 1.0 - exp(-uFogDensity * uFogDensity * d * d));
      }`,
  });
}

/* ------------------------------------------------------------------ */
/* Band B — dark city blocks across the street (0.85x)                 */
/* ------------------------------------------------------------------ */
function buildMidground(atlas: THREE.Texture): Layer {
  const r = rng(11);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const blocks: Record<'brick' | 'concrete' | 'glass', Item[]> = { brick: [], concrete: [], glass: [] };
  const details: Item[] = [];
  const neon: Item[] = [];
  const boards: Item[] = [];

  let x = -SPAN_B / 2;
  let board = 0;
  while (true) {
    const roll = r();
    const kind = roll < 0.42 ? 'brick' : roll < 0.82 ? 'concrete' : 'glass';
    const f = FACADES[kind];
    const w = kind === 'brick' ? 6 + r() * 4 : kind === 'concrete' ? 8 + r() * 5 : 7 + r() * 4;
    if (x + w > SPAN_B / 2 - 1) break; // keep the loop seamless where it wraps
    // Low-rise: the camera looks dead level through a 30° lens, so taller blocks this close would hide the sky.
    const floors = kind === 'glass' ? 3 + Math.floor(r() * 2) : r() < 0.65 ? 1 : 2;
    const h = f.ground + floors * f.floor + 0.9;
    const d = 7 + r() * 3;
    const front = kind === 'glass' ? -27 - r() * 4 : -18 - r() * 5;
    const s = x + w / 2;
    blocks[kind].push({ s, y: h / 2, z: front - d / 2, sx: w, sy: h, sz: d, color: pick(WALL_COLORS[kind]), seed: r() * 10 });

    // Violet LED line along the parapet of most blocks; corner strips on the towers.
    if (r() < 0.7) neon.push({ s, y: h - 0.05, z: front + 0.03, sx: w, sy: 0.06, sz: 0.04 });
    if (kind === 'glass') {
      neon.push({ s: s - w / 2 + 0.04, y: h / 2, z: front + 0.03, sx: 0.05, sy: h, sz: 0.04 });
      neon.push({ s: s + w / 2 - 0.04, y: h / 2, z: front + 0.03, sx: 0.05, sy: h, sz: 0.04 });
      details.push({ s, y: h + 0.9, z: front - d / 2, sx: w * 0.62, sy: 1.8, sz: d * 0.62, color: '#141219' });
    } else if (kind === 'concrete') {
      details.push({ s: s - w * 0.18, y: h + 1.2, z: front - d * 0.55, sx: w * 0.36, sy: 2.4, sz: d * 0.4, color: '#24222b' });
    }

    // Marketing billboard on the upper facade (most blocks), in a dark frame.
    if (r() < 0.78) {
      const bw = Math.min(w * 0.6, kind === 'glass' ? 5.2 : 4.4); // whole screen fits in frame
      const bh = bw * (CELL_H / CELL_W);
      const by = kind === 'glass' ? h - 0.9 - bh / 2 - 1.2 : Math.max(f.ground + bh / 2 + 0.2, h - 0.9 - bh / 2 - 0.3);
      boards.push({ s, y: by, z: front + 0.09, sx: bw, sy: bh, sz: 1, seed: board++ + r() * 0.99 });
      details.push({ s, y: by, z: front + 0.02, sx: bw + 0.24, sy: bh + 0.24, sz: 0.06, color: '#0d0b13' }); // front face 4 cm behind the screen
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

  const boxGeo = new THREE.BoxGeometry();
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const detailMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.2 });
  const neonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(VIOLET).multiplyScalar(1.5), toneMapped: false });
  const boardMat = makeBillboardMaterial(atlas);
  geos.push(boxGeo, planeGeo);
  mats.push(detailMat, neonMat, boardMat);
  meshes.push({ mesh: makeInstances(boxGeo, detailMat, details), items: details });
  meshes.push({ mesh: makeInstances(boxGeo, neonMat, neon), items: neon });
  meshes.push({ mesh: makeInstances(planeGeo, boardMat, boards, true), items: boards });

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
function buildSkyline(lite: boolean, atlas: THREE.Texture): Layer {
  const r = rng(29);
  const items: Item[] = [];
  const neon: Item[] = [];
  const boards: Item[] = [];
  const count = lite ? 18 : 30;
  for (let i = 0; i < count; i++) {
    const w = 6 + r() * 9;
    const h = 10 + r() * r() * 36;
    const d = 6 + r() * 8;
    const s = -SPAN_C / 2 + (i + r() * 0.7) * (SPAN_C / count);
    const z = -55 - r() * 30;
    items.push({ s, y: h / 2, z, sx: w, sy: h, sz: d, color: WALL_COLORS.skyline[Math.floor(r() * WALL_COLORS.skyline.length)], seed: r() * 10 });
    if (r() < 0.5) neon.push({ s, y: h, z: z + d / 2 + 0.05, sx: w, sy: 0.12, sz: 0.06 });
    if (h > 24 && r() < 0.6) {
      const bw = Math.min(w * 0.8, 9);
      boards.push({ s, y: h - bw * 0.4, z: z + d / 2 + 0.08, sx: bw, sy: bw * (CELL_H / CELL_W), sz: 1, seed: i + r() * 0.99 });
    }
  }
  const geo = new THREE.BoxGeometry();
  const boxGeo = new THREE.BoxGeometry();
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const mat = makeFacadeMaterial(FACADES.skyline);
  const neonMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(VIOLET).multiplyScalar(1.2), toneMapped: false });
  const boardMat = makeBillboardMaterial(atlas);
  return {
    meshes: [
      { mesh: makeInstances(geo, mat, items, true), items },
      { mesh: makeInstances(boxGeo, neonMat, neon), items: neon },
      { mesh: makeInstances(planeGeo, boardMat, boards, true), items: boards },
    ],
    dispose: () => {
      [geo, boxGeo, planeGeo].forEach((g) => g.dispose());
      [mat, neonMat, boardMat].forEach((m) => m.dispose());
    },
  };
}

/* ------------------------------------------------------------------ */
/* Band A — street furniture on the sidewalk (1.0x)                     */
/* ------------------------------------------------------------------ */
const STEEL = '#22212a';

function buildStreet(): Layer {
  const cyl: Item[] = [];
  const box: Item[] = [];
  const glow: Item[] = [];
  const y0 = WALK_Y;
  const lampTop = 4.1;

  for (let n = 0; n < SPAN_A / PROP_PERIOD; n++) {
    const s = n * PROP_PERIOD;
    // Slim modern lamp: post, arm over the curb, LED bar.
    cyl.push({ s, y: y0 + lampTop / 2, z: LAMP_Z, sx: 0.12, sy: lampTop, sz: 0.12, color: STEEL });
    box.push({ s, y: y0 + lampTop - 0.05, z: LAMP_Z + 0.55, sx: 0.06, sy: 0.06, sz: 1.1, color: STEEL });
    box.push({ s, y: y0 + lampTop - 0.1, z: LAMP_Z + 1.05, sx: 0.18, sy: 0.07, sz: 0.6, color: STEEL });
    glow.push({ s, y: y0 + lampTop - 0.14, z: LAMP_Z + 1.05, sx: 0.12, sy: 0.015, sz: 0.52, color: '#ffffff' });

    // Bollards with a violet light ring by the curb.
    for (let b = 0; b < 3; b++) {
      const bs = s + 10.6 + b * 0.9;
      cyl.push({ s: bs, y: y0 + 0.45, z: -1.85, sx: 0.14, sy: 0.9, sz: 0.14, color: STEEL });
      glow.push({ s: bs, y: y0 + 0.78, z: -1.85, sx: 0.15, sy: 0.04, sz: 0.15, color: VIOLET });
    }
  }

  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const boxGeo = new THREE.BoxGeometry();
  const metal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.7 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const lenses = makeInstances(boxGeo, glowMat, glow);
  // Brighten the lights past 1.0 so they read as emitters (colours are set once; nothing animates them).
  const c = new THREE.Color();
  glow.forEach((g, i) => lenses.setColorAt(i, c.set(g.color!).multiplyScalar(g.color === VIOLET ? 1.6 : 2.2)));
  return {
    meshes: [
      { mesh: makeInstances(cylGeo, metal, cyl), items: cyl },
      { mesh: makeInstances(boxGeo, metal, box), items: box },
      { mesh: lenses, items: glow },
    ],
    dispose: () => {
      cylGeo.dispose();
      boxGeo.dispose();
      metal.dispose();
      glowMat.dispose();
    },
  };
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
    for (let i = 0; i < 2; i++) {
      lights.current.setColorAt(i * 2, c.set('#ff5a3c').multiplyScalar(1.4));
      lights.current.setColorAt(i * 2 + 1, c.set('#f4f7f2').multiplyScalar(0.5));
    }
    if (lights.current.instanceColor) lights.current.instanceColor.needsUpdate = true;
  }, [c]);

  useFrame(() => {
    const off = walked.current;
    const { period, phase } = crossing(charX);
    for (let i = 0; i < 2; i++) {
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
        <meshStandardMaterial color={STEEL} roughness={0.45} metalness={0.7} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, 2]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#141219" roughness={0.6} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[undefined, undefined, 4]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Service screens — one digital panel per service, along the curb      */
/* ------------------------------------------------------------------ */
function signAtlas() {
  const cw = 256;
  const ch = 400;
  const n = SERVICES.length;
  const c = document.createElement('canvas');
  c.width = cw * n;
  c.height = ch;
  const g = c.getContext('2d')!;
  const family = siteFontFamily();
  SERVICES.forEach((svc, i) => {
    const x0 = i * cw;
    const grd = g.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, '#1a1430');
    grd.addColorStop(1, '#0c0a16');
    g.fillStyle = grd;
    g.fillRect(x0, 0, cw, ch);
    const band = g.createLinearGradient(x0, 0, x0 + cw, 0);
    band.addColorStop(0, '#5b3fe3');
    band.addColorStop(1, '#a280ff');
    g.fillStyle = band;
    g.fillRect(x0, 0, cw, 8);
    g.fillStyle = '#c9b8ff';
    g.font = `600 18px ${family}`;
    g.fillText('SERVICE', x0 + 22, 46);
    g.fillStyle = '#ffffff';
    g.font = `700 128px ${family}`;
    g.fillText(svc.index, x0 + 16, 190);
    g.font = `600 29px ${family}`;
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
    g.fillStyle = '#a280ff';
    g.fillRect(x0 + 20, ch - 30, 56, 4);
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
          uGlow: night.uGlow,
          uFog: night.uFogSrgb,
          uFogDensity: night.uFogDensity,
        },
        vertexShader: /* glsl */ `
          attribute float aIndex;
          attribute float aOn;
          uniform float uCount;
          varying vec2 vUv;
          varying vec2 vLocal;
          varying float vOn;
          varying vec3 vWorld;
          void main(){
            vUv = vec2((aIndex + uv.x) / uCount, uv.y);
            vLocal = uv;
            vOn = aOn;
            vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vWorld = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; uniform vec3 uGlow; uniform vec3 uFog; uniform float uFogDensity;
          varying vec2 vUv; varying vec2 vLocal; varying float vOn; varying vec3 vWorld;
          void main(){
            vec3 col = texture2D(uMap, vUv).rgb * (0.7 + 0.55 * vOn);
            // Active screen: a violet edge glow.
            vec2 e = min(vLocal, 1.0 - vLocal);
            float edge = 1.0 - smoothstep(0.0, 0.05, min(e.x, e.y * 0.64));
            col += uGlow * edge * vOn * 1.2;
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
    const at = road.beat;
    const k = Math.round(at);
    const active = Math.abs(at - k) < 0.3 ? k - 1 : -1;
    const off = walked.current;
    for (let i = 0; i < n; i++) {
      // Screen i stands just behind the character when he stops for service i.
      const x = charX - 1.4 + (i + 1) * step - off;
      const yC = WALK_Y + 0.5 + h / 2;
      faces.current.setMatrixAt(i, m.compose(v.set(x, yC, SIGN_Z + 0.07), q, sc.set(w, h, 1)));
      frames.current.setMatrixAt(i * 3, m.compose(v.set(x, yC, SIGN_Z), q, sc.set(w + 0.08, h + 0.08, 0.12)));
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
        <meshStandardMaterial color="#17151d" roughness={0.4} metalness={0.7} />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
export default function CityEnvironment() {
  const size = useThree((s) => s.size);
  const l = computeLayout(size.width, size.height);
  const lite = l.portrait;

  const atlas = useMemo(() => billboardAtlas(), []);
  useEffect(() => () => atlas.dispose(), [atlas]);
  const mid = useMemo(() => buildMidground(atlas), [atlas]);
  const skyline = useMemo(() => buildSkyline(lite, atlas), [lite, atlas]);
  const street = useMemo(() => buildStreet(), []);

  return (
    <>
      <NightAtmosphere />
      <hemisphereLight args={['#9d8cff', '#0a0910', 0.6]} />
      {/* Key light from the camera side for the character, violet rim from behind (the site's look). */}
      <directionalLight position={[3, 5, 6]} intensity={1.9} color="#fff6ec" />
      <directionalLight position={[-4, 3, -5]} intensity={2.6} color={VIOLET} />
      <Sky />
      <Ground charX={l.charX} />
      <ScrollLayer layer={skyline} span={SPAN_C} speed={SPEED_C} />
      <ScrollLayer layer={mid} span={SPAN_B} speed={SPEED_B} />
      <ScrollLayer layer={street} span={SPAN_A} speed={1} />
      <CrossingSignals charX={l.charX} />
      <ServiceSigns charX={l.charX} />
    </>
  );
}
