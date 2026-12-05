'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { road } from './store';
import { walked, damp } from './walk';
import CityEnvironment from './CityEnvironment';
import {
  FOV,
  STEPS,
  METERS_PER_SCROLL_PX,
  WALK_SPEED,
  RUN_SPEED,
  RUN_THRESHOLD,
  computeLayout,
} from './layout';

let draco: DRACOLoader | null = null;
function getDraco() {
  if (!draco) {
    draco = new DRACOLoader();
    draco.setDecoderPath('/draco/'); // wasm decoder (the default when WebAssembly exists)
    draco.setWorkerLimit(1);
  }
  return draco;
}

/** Samples the distance first each frame (registered before everything that reads it). */
function Walker() {
  useLayoutEffect(() => {
    walked.initialised = false; // a fresh visit starts where the scroll is, not with a sprint
  }, []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    walked.target = road.scrollPx * METERS_PER_SCROLL_PX;
    if (!walked.initialised) {
      walked.current = walked.prev = walked.target;
      walked.initialised = true;
    }
    walked.current += (walked.target - walked.current) * (1 - Math.exp(-dt * 9));
    walked.delta = walked.current - walked.prev;
    walked.prev = walked.current;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Camera — framed from the shared layout so it matches the poster.    */
/* A mouse moves it a little (±0.22 m, ±0.08 m) while it keeps looking  */
/* at the character's plane, so the street, blocks and skyline shift in */
/* depth while the character stays put.                                 */
/* ------------------------------------------------------------------ */
const PARALLAX = { x: 0.22, y: 0.08 };

function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const base = useRef({ y: 1.6, z: 8, portrait: false });
  const shift = useRef({ x: 0, y: 0 });
  useLayoutEffect(() => {
    const l = computeLayout(size.width, size.height);
    base.current = { y: l.camY, z: l.camZ, portrait: l.portrait };
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 170; // the sky dome sits at 130 m
    camera.position.set(shift.current.x, l.camY + shift.current.y, l.camZ);
    camera.lookAt(0, l.camY, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const b = base.current;
    const on = !b.portrait && road.pointer.at > 0;
    const sh = shift.current;
    const tx = on ? THREE.MathUtils.clamp(road.pointer.x, -1, 1) * PARALLAX.x : 0;
    const ty = on ? THREE.MathUtils.clamp(road.pointer.y, -1, 1) * PARALLAX.y : 0;
    if (Math.abs(tx - sh.x) < 1e-4 && Math.abs(ty - sh.y) < 1e-4) return;
    sh.x = damp(sh.x, tx, 2.5, dt);
    sh.y = damp(sh.y, ty, 2.5, dt);
    camera.position.set(sh.x, b.y + sh.y, b.z);
    camera.lookAt(0, b.y, 0);
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Ground + road: one plane, one shader, scrolled by the distance.     */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* The character and his behaviour.                                     */
/* ------------------------------------------------------------------ */
type Clip = 'idle' | 'walk' | 'run' | 'point' | 'wave';
const ONE_SHOTS: Clip[] = ['point', 'wave'];

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.85)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function Character({ url, onReady }: { url: string; onReady: () => void }) {
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    (loader as GLTFLoader).setDRACOLoader(getDraco());
  }) as GLTF;
  const size = useThree((s) => s.size);
  const group = useRef<THREE.Group>(null!);
  const shadowTex = useMemo(() => shadowTexture(), []);

  const rig = useMemo(() => {
    const scene = gltf.scene;
    scene.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (mesh.isSkinnedMesh) {
        mesh.frustumCulled = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.envMapIntensity = 0.75;
      }
    });
    const mixer = new THREE.AnimationMixer(scene);
    const actions = {} as Record<Clip, THREE.AnimationAction>;
    for (const clip of gltf.animations) {
      const a = mixer.clipAction(clip);
      const name = clip.name as Clip;
      if (ONE_SHOTS.includes(name)) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      // Walk/run are scrubbed by distance, not by the clock.
      if (name === 'walk' || name === 'run') a.timeScale = 0;
      actions[name] = a;
    }
    return { scene, mixer, actions };
  }, [gltf]);

  const state = useRef({
    clip: 'idle' as Clip,
    weights: { idle: 1, walk: 0, run: 0, point: 0, wave: 0 } as Record<Clip, number>,
    speed: 0,
    dir: 1,
    still: 10,
    yaw: 0,
    ptrX: 0,
    gestureStep: -1,
    waveSeen: 0,
    moving: false,
    /** Seconds the current clip has been playing; gait changes wait for a minimum hold. */
    held: 0,
    blendRate: 11,
  });

  useLayoutEffect(() => {
    group.current.rotation.y = state.current.yaw;
    state.current.waveSeen = road.waveRequests;
  }, [rig]);

  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(onReady);
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [onReady]);

  // Activate all actions on mount and re-activate cleanly after React StrictMode
  // simulated unmounts (stopAllAction disables actions, so mount must re-enable them).
  useEffect(() => {
    const s = state.current;
    (Object.keys(rig.actions) as Clip[]).forEach((name) => {
      const a = rig.actions[name];
      if (!a) return;
      a.enabled = true;
      a.paused = false;
      if (name === 'walk' || name === 'run') a.timeScale = 0;
      a.setEffectiveWeight(s.weights[name] ?? (name === 'idle' ? 1 : 0));
      a.play();
    });
    return () => {
      rig.mixer.stopAllAction();
    };
  }, [rig]);

  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  const charX = computeLayout(size.width, size.height).charX;

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = state.current;
    if (!Number.isFinite(s.speed)) s.speed = 0;
    if (!Number.isFinite(s.yaw)) s.yaw = 0;
    if (!Number.isFinite(s.ptrX)) s.ptrX = 0;

    const { actions, mixer } = rig;
    const dD = walked.delta;

    // --- locomotion speed & direction
    s.speed = damp(s.speed, Math.abs(dD) / Math.max(dt, 1e-4), 8, dt);
    // Hysteresis everywhere, so a speed hovering near a threshold never flips clips back and forth.
    s.moving = s.moving ? s.speed > 0.05 : s.speed > 0.14;
    if (s.moving && Math.abs(dD) > 2e-4) s.dir = Math.sign(dD);
    const moving = s.moving;
    s.still = moving ? 0 : s.still + dt;
    s.held += dt;

    // Walk and run advance with the scroll distance covered, keeping feet synced to the road.
    const step = Math.abs(dD);
    if (actions.walk) {
      const dur = actions.walk.getClip().duration || 1;
      actions.walk.time = (actions.walk.time + step / WALK_SPEED) % dur;
    }
    if (actions.run) {
      const dur = actions.run.getClip().duration || 1;
      actions.run.time = (actions.run.time + step / RUN_SPEED) % dur;
    }

    // --- choose the clip
    const at = road.progress * STEPS;
    const nearest = Math.round(at);
    const offBy = Math.abs(at - nearest);
    if (s.gestureStep !== -1 && Math.abs(at - s.gestureStep) > 0.4) s.gestureStep = -1;

    const start = (clip: Clip) => {
      const a = actions[clip];
      if (!a) return;
      a.enabled = true;
      a.paused = false;
      // Walk <-> run: start the new gait at the same point of the stride so the feet don't pop.
      const from = actions[s.clip];
      const gait = (c: Clip) => c === 'walk' || c === 'run';
      if (gait(clip) && gait(s.clip) && from) {
        a.time = (from.time / (from.getClip().duration || 1)) * (a.getClip().duration || 1);
      }
      if (ONE_SHOTS.includes(clip)) a.reset().play();
      else a.play();
      s.blendRate = gait(clip) && gait(s.clip) ? 6 : 9; // gait changes blend over ~0.4 s
      s.clip = clip;
      s.held = 0;
    };

    if (moving) {
      let want: Clip;
      if (s.clip === 'run') want = s.speed < RUN_THRESHOLD * 0.7 && s.held > 0.45 ? 'walk' : 'run';
      else if (s.clip === 'walk') want = s.speed > RUN_THRESHOLD && s.held > 0.3 ? 'run' : 'walk';
      else want = s.speed > RUN_THRESHOLD * 1.15 ? 'run' : 'walk';
      if (s.clip !== want) start(want);
      s.waveSeen = road.waveRequests; // clicks while scrolling are ignored
    } else if (s.still > 0.28) {
      const activeAction = actions[s.clip];
      const oneShotPlaying =
        ONE_SHOTS.includes(s.clip) &&
        activeAction &&
        activeAction.time < activeAction.getClip().duration - 0.35;
      if (road.waveRequests !== s.waveSeen && !(s.clip === 'wave' && oneShotPlaying)) {
        s.waveSeen = road.waveRequests;
        start('wave');
      } else if (!oneShotPlaying && offBy < 0.22 && s.gestureStep !== nearest) {
        s.gestureStep = nearest;
        start(nearest === 0 || nearest === STEPS ? 'wave' : 'point');
      } else if (!oneShotPlaying && s.clip !== 'idle') {
        start('idle');
      }
    }

    // --- blend weights (~0.25s crossfades)
    (Object.keys(s.weights) as Clip[]).forEach((k) => {
      const a = actions[k];
      if (!a) return;
      s.weights[k] = damp(s.weights[k], k === s.clip ? 1 : 0, s.blendRate, dt);
      const w = s.weights[k] < 0.002 ? 0 : s.weights[k];
      if (w > 0 && !a.enabled) a.enabled = true;
      a.setEffectiveWeight(w);
    });
    mixer.update(dt);

    // --- character body orientation: straight (0) at rest, faces cloud when pointing, turns smoothly toward pointer side in idle
    const l = road.layout;
    const target = road.lookTarget ?? (!l.portrait && performance.now() - road.pointer.at < 2500 ? road.pointer : null);
    let targetYaw: number;
    if (moving) {
      targetYaw = s.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else if (s.clip === 'point') {
      // Turn left toward the active service cloud so he looks & points straight at it.
      targetYaw = l.portrait ? 0 : -0.78;
    } else if (s.clip === 'wave') {
      targetYaw = 0;
    } else if (target && s.clip === 'idle') {
      s.ptrX = damp(s.ptrX, THREE.MathUtils.clamp(target.x, -1, 1), 8, dt);
      // Compare pointer X against character's screen X (-1..1 NDC) so moving left/right turns smoothly that way.
      const charNdcX = (l.charScreenX / Math.max(1, l.width)) * 2 - 1;
      const offsetX = THREE.MathUtils.clamp(s.ptrX - charNdcX, -1, 1);
      targetYaw = THREE.MathUtils.clamp(offsetX * 0.6, -0.65, 0.55);
    } else {
      targetYaw = 0;
    }
    s.yaw = damp(s.yaw, targetYaw, moving ? 8 : 5, dt);
    group.current.rotation.y = s.yaw;
    group.current.position.x = charX;
  });

  return (
    <group ref={group} position={[charX, 0, 0]}>
      <primitive object={rig.scene} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, 0]} scale={[1.1, 0.7, 1]} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.7} />
      </mesh>
      {/* Generous invisible hit box: clicking the character makes him wave. */}
      <mesh
        position={[0, 0.9, 0]}
        onClick={(e) => {
          e.stopPropagation();
          road.waveRequests++;
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <boxGeometry args={[0.7, 1.85, 0.7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** Drop to 1x pixel ratio once if the device can't hold ~45fps. */
function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ time: 0, frames: 0, done: false });
  useFrame((_, dt) => {
    const a = acc.current;
    if (a.done) return;
    a.time += Math.min(dt, 0.25);
    a.frames++;
    if (a.time < 2) return;
    if (a.frames / a.time < 45) {
      setDpr(1);
      a.done = true;
    }
    a.time = 0;
    a.frames = 0;
  });
  return null;
}

export default function RoadScene({
  active,
  modelUrl,
  onReady,
  onSceneReady,
}: {
  active: boolean;
  modelUrl: string;
  /** The character has loaded and rendered. */
  onReady: () => void;
  /** The city has rendered its first frames (shown while the character is still loading). */
  onSceneReady?: () => void;
}) {
  return (
    <Canvas
      className="service-road-canvas"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.1, far: 170, position: [0, 1.6, 8] }}
      aria-hidden="true"
      onCreated={() => {
        // Two frames: the first compiles shaders, the second is a clean picture to fade in.
        requestAnimationFrame(() => requestAnimationFrame(() => onSceneReady?.()));
      }}
    >
      <Walker />
      <CameraRig />
      <AdaptiveDpr />
      <CityEnvironment />
      <Suspense fallback={null}>
        <Character url={modelUrl} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
