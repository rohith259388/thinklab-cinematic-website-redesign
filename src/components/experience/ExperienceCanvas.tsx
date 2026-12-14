'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { motion } from '@/lib/motion';
import { U } from './uniforms';
import Bulb from './Bulb';
import Particles from './Particles';
import Lattice from './Lattice';
import { createStudioEnvironment } from './StudioEnvironment';
import { isCovered, scrollIdle, subscribeCovered } from './occlusion';
import { refreshHz } from './refresh';

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type Quality = 'low' | 'mid' | 'high';

const isTouchDevice = () =>
  /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;

export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const cores = navigator.hardwareConcurrency ?? 8;
  const mobile = isTouchDevice();
  if (cores <= 4) return 'low';
  if (mobile || cores <= 6) return 'mid';
  return 'high';
}

const COLD_BG = new THREE.Color('#06050a');
const WARM_BG = new THREE.Color('#181007');
const COLD_FOG = new THREE.Color('#07060c');
const WARM_FOG = new THREE.Color('#221609');

/** Reads the global motion store and conducts the whole organism. */
function Rig({ fx }: { fx: boolean }) {
  const organism = useRef<THREE.Group>(null!);
  const amb = useRef<THREE.AmbientLight>(null!);
  const keyViolet = useRef<THREE.PointLight>(null!);
  const keyWarm = useRef<THREE.PointLight>(null!);
  const rimWhite = useRef<THREE.PointLight>(null!);
  const rot = useRef(0);
  const bg = useRef(new THREE.Color('#06050a'));
  const fog = useRef(new THREE.Color('#07060c'));
  const { camera, gl, scene } = useThree();
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));

  useEffect(() => {
    scene.background = bg.current;
    scene.fog = new THREE.FogExp2(fog.current.getHex(), 0.045);

    // Real captured-light reflections for the glass and metal.
    const env = createStudioEnvironment(gl);
    scene.environment = env.texture;
    scene.environmentIntensity = 1.05;
    gl.transmissionResolutionScale = 0.6;

    return () => {
      scene.fog = null;
      scene.environment = null;
      env.dispose();
    };
  }, [scene, gl]);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    U.uTime.value = t;

    // Ease the entire state toward its target — page changes become transformations.
    const c = motion.current;
    const tg = motion.target;
    const damp = 1 - Math.exp(-dt * 2.6);
    (Object.keys(c) as (keyof typeof c)[]).forEach((k) => {
      c[k] += (tg[k] - c[k]) * damp;
    });

    // Pointer easing + kinetic energy.
    const p = motion.pointer;
    const px = p.x;
    const py = p.y;
    p.x += (p.tx - p.x) * (1 - Math.exp(-dt * 4.2));
    p.y += (p.ty - p.y) * (1 - Math.exp(-dt * 4.2));
    const inst = Math.abs(p.x - px) + Math.abs(p.y - py);
    motion.energy = Math.max(motion.energy * Math.exp(-dt * 1.8), Math.min(1, inst * 22));

    // Intro ramp after the preloader ignite.
    U.uIntro.value += ((motion.ready ? 1 : 0) - U.uIntro.value) * (1 - Math.exp(-dt * 1.6));

    U.uStage.value = c.stage;
    U.uMelt.value = c.melt;
    U.uBulb.value = c.bulb;
    U.uLattice.value = c.lattice;
    U.uFlow.value = c.flow;
    U.uWarm.value = c.warmth;
    U.uDim.value = c.dim;
    U.uEnergy.value = motion.energy;
    U.uPointer.value.set(p.x, p.y);
    U.uPixelRatio.value = gl.getPixelRatio();

    // The structure slowly revolves once the idea has architecture.
    const spinMask = smooth(0.6, 1.8, c.stage);
    rot.current += dt * (c.spin * spinMask + 0.008);
    organism.current.rotation.y = rot.current;
    organism.current.rotation.x = 0.05 + p.y * 0.05 * (1 - c.bulb);

    // Cinematic camera drift — never cuts, always floats.
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.x = Math.sin(t * 0.04) * 0.14 + p.x * 0.22;
    cam.position.y = c.camY + Math.sin(t * 0.035) * 0.08 - p.y * 0.18;
    // Portrait screens (phones) see a much narrower slice horizontally at the same
    // vertical field of view, so step back until the organism fits the width again.
    cam.position.z = c.camZ * Math.min(1.55, Math.max(1, Math.pow(1 / aspect, 0.55)));
    cam.lookAt(0, 0.02, 0);

    // Evolving light: near black → glass reflections → warm architecture.
    const w = c.warmth * (1 - c.dim * 0.35);
    bg.current.lerpColors(COLD_BG, WARM_BG, w);
    fog.current.lerpColors(COLD_FOG, WARM_FOG, w);
    if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(fog.current);

    const vis = (1 - c.dim * 0.55) * U.uIntro.value;
    amb.current.intensity = (0.05 + w * 0.16) * vis + 0.03;
    keyViolet.current.intensity = (2.6 + c.stage * 1.1 + motion.energy * 3.4) * vis;
    keyWarm.current.intensity = w * 9 * vis;
    rimWhite.current.intensity = (1.8 + c.flow * 1.6) * vis;

    // Bulb breathes light from inside when alive.
    keyViolet.current.position.set(2.6 + p.x * 0.6, 2.4, 2.8);
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.1} color={new THREE.Color('#e9e3dc')} />
      <pointLight ref={keyViolet} intensity={7} distance={24} decay={2} color={new THREE.Color('#7e6ff0')} position={[2.6, 2.4, 2.8]} />
      <pointLight ref={keyWarm} intensity={0} distance={26} decay={2} color={new THREE.Color('#e4c390')} position={[-3.4, -2.4, -2.6]} />
      <pointLight ref={rimWhite} intensity={4.5} distance={26} decay={2} color={new THREE.Color('#fcfcf7')} position={[0, 4.2, 4.6]} />
      <group ref={organism}>
        <Particles count={fx ? 7600 : 3400} />
        <Lattice />
      </group>
      <Bulb />
    </>
  );
}

// True while a project card ↔ hero transition covers the screen (html[data-pt]).
const subscribePt = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pt', 'data-road', 'data-noglobe'] });
  return () => mo.disconnect();
};
// Also paused while the services road's opaque stage covers the screen (data-road), and on
// phones once the home hero is past (data-noglobe): phones show no globe.
const ptActive = () => {
  const d = document.documentElement.dataset;
  return Boolean(d.pt || d.road || d.noglobe);
};

// True while the tab is in the background — no point spending GPU/CPU on an invisible frame.
const subscribeVisibility = (cb: () => void) => {
  document.addEventListener('visibilitychange', cb);
  return () => document.removeEventListener('visibilitychange', cb);
};
const isHidden = () => document.hidden;

/**
 * Quality governor: watches the real frame rate while the scene is drawing and steps
 * quality down until the device holds ~50fps, so scrolling stays smooth on weak GPUs.
 *   level 1 → pixel ratio 1
 *   level 2 → pixel ratio 0.75, bloom off
 *   level 3 → pixel ratio 0.6, bloom off, scene drawn at 30fps (page scroll stays 60)
 * It only ever steps down: oscillating quality is more visible than a slightly softer scene.
 */
/*   level 4 → "still": the scene keeps its last frame and stops drawing (last resort). */
const MAX_LEVEL = 4;
function QualityGovernor({
  level,
  warm,
  onDrop,
  onSettle,
}: {
  level: number;
  warm: boolean;
  onDrop: (steps: number) => void;
  onSettle: () => void;
}) {
  const acc = useRef({ time: 0, frames: 0, settle: 0, verdicts: 0 });
  useEffect(() => {
    // Give each new level a moment to settle before judging it.
    acc.current = { ...acc.current, time: 0, frames: 0, settle: 0.4 };
  }, [level]);
  useFrame((_, dt) => {
    const a = acc.current;
    if (level >= MAX_LEVEL) return;
    if (a.settle > 0) {
      a.settle -= Math.min(dt, 0.25);
      return;
    }
    a.time += Math.min(dt, 0.25);
    a.frames++;
    // Quick verdicts during the warm-up (before anyone scrolls), calmer ones afterwards.
    if (a.time < (warm ? 0.8 : 1.5)) return;
    const fps = a.frames / a.time;
    a.time = 0;
    a.frames = 0;
    a.verdicts++;
    // Judged against what the screen can show: a 30fps battery-saver cap is "smooth" too.
    const hz = refreshHz();
    const target = Math.min(50, hz * 0.85);
    const floor = Math.min(24, hz * 0.7);
    if (fps >= target) {
      if (warm) onSettle();
      return;
    }
    // Never change quality mid-gesture: switching rebuilds buffers and would itself stutter.
    if (!warm && !scrollIdle()) return;
    // Even the lightest scene can't keep up: hold the last frame instead of dragging the page.
    if (level >= 3) {
      if (fps < floor) onDrop(1);
      if (warm) onSettle();
      return;
    }
    onDrop(fps < floor ? 2 : 1);
    if (warm && a.verdicts >= 4) onSettle();
  });
  return null;
}

/**
 * Compile every shader up front, so the first visible frame never stalls on it.
 * compileAsync uses the driver's parallel compile (KHR_parallel_shader_compile) where
 * available, so it doesn't block the main thread while the page is loading.
 */
function Precompile() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.compileAsync(scene, camera).catch(() => {
      /* the first frame will compile instead */
    });
  }, [gl, scene, camera]);
  return null;
}

/** Draws the scene at ~30fps (level 3) without touching the page's own 60fps scrolling. */
function HalfRate({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!active) return;
    let id = 0;
    let odd = false;
    const tick = () => {
      odd = !odd;
      if (odd) invalidate();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [active, invalidate]);
  return null;
}

export default function ExperienceCanvas() {
  const isCmsPreview =
    typeof window !== 'undefined' &&
    window.self !== window.top &&
    window.location.search.includes('__cms_preview=');
  const quality = useMemo<Quality>(() => detectQuality(), []);
  // Freeze the organism (and its bloom pass) during transitions so the main thread and GPU
  // are free for the panel morph — matters most on low-power Windows/Android devices.
  const transitioning = useSyncExternalStore(subscribePt, ptActive, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, isHidden, () => false);
  // Fully behind opaque content (paper panels, page body, footer): nothing to draw.
  const covered = useSyncExternalStore(subscribeCovered, isCovered, () => false);
  // Warm-up: draw even when covered until the quality level has settled (judged on frames
  // actually drawn, so one slow first frame can't cut it short), so shaders compile and
  // quality is decided at load, not in the middle of the reader's first scroll.
  const [warm, setWarm] = useState(true);
  const settle = useCallback(() => setWarm(false), []);
  useEffect(() => {
    const t = window.setTimeout(settle, 12000);
    return () => window.clearTimeout(t);
  }, [settle]);

  // Start lower on modest hardware; the governor refines it from the real frame rate.
  // Phones and tablets start at pixel ratio 1: their screens are 2–3× dense, so native
  // resolution would mean 4–9× the pixels of a laptop for a soft, glowing scene.
  const [level, setLevel] = useState(() => (quality === 'low' ? 2 : isTouchDevice() ? 1 : 0));
  const still = level >= MAX_LEVEL;
  const paused = transitioning || hidden || still || (covered && !warm);
  const drop = useCallback((steps: number) => setLevel((l) => Math.min(MAX_LEVEL, l + steps)), []);
  const bloom = quality !== 'low' && level < 2;
  const dprCap = level >= 3 ? 0.6 : level >= 2 ? 0.75 : level >= 1 ? 1 : null;

  // Exposed for diagnostics (and CSS hooks): current quality level and whether drawing is paused.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.glLevel = String(level);
    root.dataset.glPaused = paused ? '1' : '0';
  }, [level, paused]);

  useEffect(() => {
    motion.reduced = quality === 'low';
  }, [quality]);

  const effectiveMultisampling = isCmsPreview || level > 0 ? 0 : quality === 'high' ? 2 : 0;

  return (
    <div className="experience-canvas pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        frameloop={paused ? 'never' : level >= 3 && refreshHz() > 45 ? 'demand' : 'always'}
        // Capped lower than before (1.8 / 1.5): this full-screen canvas redraws every frame
        // behind the page, and pixel count is what decides whether scrolling stays smooth.
        // Inside the scaled CMS preview iframe, lock DPR to 1 to avoid WebGL resize flashes.
        dpr={isCmsPreview ? 1 : dprCap ?? (quality === 'high' ? [1, 1.5] : quality === 'mid' ? [1, 1.25] : 1)}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0.05, 6.4] }}
        // With the EffectComposer active the scene renders into the composer's own target,
        // so canvas-level antialiasing would be wasted work; only 'low' (no composer) uses it.
        gl={{ antialias: quality === 'low', alpha: false, stencil: false, powerPreference: 'high-performance' }}
        style={{ pointerEvents: 'none' }}
      >
        <Precompile />
        {!isCmsPreview && !paused && <QualityGovernor level={level} warm={warm} onDrop={drop} onSettle={settle} />}
        <HalfRate active={!paused && level >= 3 && refreshHz() > 45} />
        <Rig fx={quality !== 'low'} />
        {bloom && (
          <EffectComposer multisampling={effectiveMultisampling}>
            <Bloom mipmapBlur intensity={0.52} luminanceThreshold={0.55} luminanceSmoothing={0.28} radius={0.5} />
            <Vignette offset={0.24} darkness={0.72} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
