'use client';
/* eslint-disable react-hooks/immutability -- three.js objects (camera, scene, materials, buffers) are mutated in effects and the render loop by design */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { WALK_SPEED, RUN_SPEED, RUN_THRESHOLD } from '@/components/services-road/layout';
import { damp } from '@/components/services-road/walk';
import { walk, emitGesture, type Chapter, type Gesture } from './director';
import { addDust, addPrint, sparkAt, clearFx } from './fx';

let draco: DRACOLoader | null = null;
function getDraco() {
  if (!draco) {
    draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    draco.setWorkerLimit(1);
  }
  return draco;
}

type Clip = 'idle' | 'walk' | 'run' | 'point' | 'wave';
const ONE_SHOTS: Clip[] = ['point', 'wave'];
const clipFor = (g: Gesture): Clip => (g === 'wave' ? 'wave' : 'point');

/** The finger snap is the point clip played this much faster, peaking this far in. */
const SNAP_SPEED = 1.7;
const SNAP_PEAK = 0.32;

/** Idle this long (s) at his mark and he checks his watch; then again every WATCH_EVERY. */
const WATCH_AFTER = 7;
const WATCH_EVERY = 14;
const WATCH_LEN = 2.6;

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

const bone = (root: THREE.Object3D, name: string) => {
  let found: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (!found && o.name.replace(/[^A-Za-z0-9]/g, '').endsWith(name)) found = o;
  });
  return found as THREE.Object3D | null;
};

// Scratch objects for the procedural watch pose.
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _wq = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _lq = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _left = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const _hp = new THREE.Vector3();
const _qy = new THREE.Quaternion();
const _qp = new THREE.Quaternion();
const _qLook = new THREE.Quaternion();
const _qPart = new THREE.Quaternion();
const _qId = new THREE.Quaternion();

/** Head look: how far in front of him (m) the pointer is imagined, its limits, and the neck's share. */
const LOOK_DEPTH = 1.6;
const LOOK_YAW = 0.75;
const LOOK_UP = 0.3;
const LOOK_DOWN = 0.32;
const NECK_SHARE = 0.35;
/** The pointer counts as "live" this long after it last moved (ms); then the head eases back to centre. */
const LOOK_HOLD = 3500;
/** Critically damped spring stiffness (ω²): smooth start and stop, no overshoot, no jitter. */
const LOOK_K = 38;

function spring(x: number, v: number, target: number, k: number, dt: number): [number, number] {
  const w = Math.sqrt(k);
  v += ((target - x) * k - 2 * w * v) * dt;
  return [x + v * dt, v];
}

/** Turns `b` (in world space) so its child points at `target`, blended by `w`. */
function aim(b: THREE.Object3D, child: THREE.Object3D, target: THREE.Vector3, w: number) {
  b.getWorldPosition(_a);
  child.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize();
  const want = _c.copy(target).sub(_a).normalize();
  _q.setFromUnitVectors(cur, want);
  rotateWorld(b, _q, w);
}

/** Applies a world-space rotation `q` on top of bone `b`'s current pose, blended by `w`. */
function rotateWorld(b: THREE.Object3D, q: THREE.Quaternion, w: number) {
  b.getWorldQuaternion(_wq);
  _wq.premultiply(q);
  b.parent!.getWorldQuaternion(_pq).invert();
  _lq.copy(_pq).multiply(_wq);
  b.quaternion.slerp(_lq, w);
  b.updateMatrixWorld(true);
}

export default function Character({ url, onReady }: { url: string; onReady: () => void }) {
  const gltf = useLoader(GLTFLoader, url, (loader) => {
    (loader as GLTFLoader).setDRACOLoader(getDraco());
  }) as GLTF;
  const camera = useThree((s) => s.camera);
  const outer = useRef<THREE.Group>(null!); // position + skid lean
  const inner = useRef<THREE.Group>(null!); // facing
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
      if (name === 'walk' || name === 'run') a.timeScale = 0; // scrubbed by distance
      actions[name] = a;
    }
    const bones = {
      lArm: bone(scene, 'LeftArm'),
      lFore: bone(scene, 'LeftForeArm'),
      lHand: bone(scene, 'LeftHand'),
      head: bone(scene, 'Head'),
      neck: bone(scene, 'Neck'),
      lToe: bone(scene, 'LeftToeBase'),
      rToe: bone(scene, 'RightToeBase'),
      tip: bone(scene, 'RightHandIndex4') ?? bone(scene, 'RightHand'),
    };
    return { scene, mixer, actions, bones };
  }, [gltf]);

  const state = useRef({
    clip: 'idle' as Clip,
    weights: { idle: 1, walk: 0, run: 0, point: 0, wave: 0 } as Record<Clip, number>,
    speed: 0,
    dir: 1,
    still: 10,
    yaw: 0,
    /** Head look (rad), its spring velocities, and how much of it is applied (0 while busy). */
    headYaw: 0,
    headYawV: 0,
    headPitch: 0,
    headPitchV: 0,
    lookW: 0,
    held: 0,
    blendRate: 11,
    moving: false,
    prevX: NaN,
    prevCh: null as Chapter | null,
    waveSeen: 0,
    /** Gesture queue for the beat he is presenting, and which beat it was for. */
    gestureKey: '',
    queue: [] as Gesture[],
    current: null as Gesture | null,
    peaked: false,
    /** Fast-stop lean (1 → 0) and the speed he was carrying. */
    skid: 0,
    fast: 0,
    idleFor: 0,
    watch: 0,
    watchW: 0,
    feet: [false, false],
    footMin: [Infinity, Infinity],
  });

  useLayoutEffect(() => {
    state.current.waveSeen = walk.waveRequests;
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

  const hitV = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = state.current;
    const ch = walk.active;
    const pose = ch?.pose;
    const hit = document.getElementById('walk-hit');
    if (!ch || !pose) {
      outer.current.visible = false;
      if (hit) hit.style.visibility = 'hidden';
      s.prevCh = null;
      return;
    }
    outer.current.visible = true;
    const l = walk.layout;
    const { actions, mixer, bones } = rig;

    // --- travel since last frame (0 across a chapter switch or the jump from the right edge to the left)
    let dx = pose.x - s.prevX;
    if (ch !== s.prevCh || !Number.isFinite(dx) || Math.abs(dx) > l.visW * 0.35) {
      dx = 0;
      if (ch !== s.prevCh) {
        s.gestureKey = '';
        s.queue = [];
        s.speed = 0;
        s.feet = [false, false];
        clearFx();
      }
    }
    s.prevX = pose.x;
    s.prevCh = ch;
    if (!Number.isFinite(s.speed)) s.speed = 0;

    s.speed = damp(s.speed, Math.abs(dx) / Math.max(dt, 1e-4), 8, dt);
    const wasMoving = s.moving;
    s.moving = s.moving ? s.speed > 0.05 : s.speed > 0.14;
    if (s.moving && Math.abs(dx) > 2e-4) s.dir = Math.sign(dx);
    const moving = s.moving;
    s.still = moving ? 0 : s.still + dt;
    s.held += dt;
    s.fast = moving ? Math.max(s.fast * Math.exp(-dt * 1.5), s.speed) : s.fast;

    // Skid: coming to a stop from a run leans him back and kicks up a little dust.
    if (wasMoving && !moving && (s.clip === 'run' || s.fast > RUN_THRESHOLD)) {
      s.skid = 1;
      addDust(pose.x + s.dir * 0.15, s.dir);
    }
    if (!moving) s.fast = 0;
    s.skid = Math.max(0, s.skid - dt / 0.55);

    // Strides advance with the ground actually covered: no foot sliding.
    const step = Math.abs(dx);
    if (actions.walk) actions.walk.time = (actions.walk.time + step / WALK_SPEED) % (actions.walk.getClip().duration || 1);
    if (actions.run) actions.run.time = (actions.run.time + step / RUN_SPEED) % (actions.run.getClip().duration || 1);

    const start = (clip: Clip) => {
      const a = actions[clip];
      if (!a) return;
      a.enabled = true;
      a.paused = false;
      const from = actions[s.clip];
      const gait = (c: Clip) => c === 'walk' || c === 'run';
      if (gait(clip) && gait(s.clip) && from) {
        a.time = (from.time / (from.getClip().duration || 1)) * (a.getClip().duration || 1);
      }
      if (ONE_SHOTS.includes(clip)) a.reset().play();
      else a.play();
      s.blendRate = gait(clip) && gait(s.clip) ? 6 : 9;
      s.clip = clip;
      s.held = 0;
    };

    const atMark = pose.off < 0.03;
    const key = `${ch.id}:${pose.beat}`;
    if (!atMark && pose.off > 0.25) s.gestureKey = ''; // left the beat: present it again on return

    const oneShot = actions[s.clip];
    const oneShotPlaying =
      ONE_SHOTS.includes(s.clip) && !!oneShot && oneShot.time < oneShot.getClip().duration - 0.35;

    // Gesture peak → tell the page (light the accent, the card, pulse the button…).
    if (s.current && ONE_SHOTS.includes(s.clip) && oneShot && !s.peaked) {
      if (oneShot.time > oneShot.getClip().duration * (s.current === 'snap' ? SNAP_PEAK : 0.42)) {
        s.peaked = true;
        emitGesture({ chapter: ch.id, beat: pose.beat, gesture: s.current });
        if (s.current === 'snap' && bones.tip) {
          bones.tip.getWorldPosition(_a);
          sparkAt(_a.x, _a.y - outer.current.parent!.position.y);
        }
      }
    }

    if (moving) {
      let want: Clip;
      if (ch.id === 'hero') want = 'walk'; // the hero entrance is a clean, brisk walk
      else if (s.clip === 'run') want = s.speed < RUN_THRESHOLD * 0.7 && s.held > 0.45 ? 'walk' : 'run';
      else if (s.clip === 'walk') want = s.speed > RUN_THRESHOLD && s.held > 0.3 ? 'run' : 'walk';
      else want = s.speed > RUN_THRESHOLD * 1.15 ? 'run' : 'walk';
      if (s.clip !== want) start(want);
      s.current = null;
      s.queue = [];
      s.waveSeen = walk.waveRequests;
      s.idleFor = 0;
    } else if (s.still > (ch.id === 'hero' ? 0.12 : 0.28)) {
      if (walk.waveRequests !== s.waveSeen && !(s.clip === 'wave' && oneShotPlaying)) {
        s.waveSeen = walk.waveRequests;
        s.current = 'wave';
        s.peaked = true; // a click-wave is just for the visitor
        s.watch = 0;
        if (actions.wave) actions.wave.timeScale = 1;
        start('wave');
      } else if (!oneShotPlaying && atMark && s.gestureKey !== key) {
        s.gestureKey = key;
        s.queue = [...ch.gestures(pose.beat)];
      }
      if (!oneShotPlaying && s.queue.length) {
        const g = s.queue.shift()!;
        s.current = g;
        s.peaked = false;
        const clip = clipFor(g);
        if (actions[clip]) actions[clip].timeScale = g === 'snap' ? SNAP_SPEED : 1;
        start(clip);
      } else if (!oneShotPlaying && s.clip !== 'idle') {
        s.current = null;
        start('idle');
      }
    }

    // Idle long enough at his mark → check the watch (procedural, on top of the idle clip).
    if (!moving && s.clip === 'idle' && atMark) s.idleFor += dt;
    else s.idleFor = 0;
    if (s.watch <= 0 && s.idleFor > WATCH_AFTER) {
      s.watch = WATCH_LEN;
      s.idleFor = WATCH_AFTER - WATCH_EVERY;
    }
    if (s.watch > 0 && (moving || s.clip !== 'idle')) s.watch = 0;
    s.watch = Math.max(0, s.watch - dt);
    s.watchW = damp(s.watchW, s.watch > 0.45 ? 1 : 0, 6, dt);

    (Object.keys(s.weights) as Clip[]).forEach((k) => {
      const a = actions[k];
      if (!a) return;
      s.weights[k] = damp(s.weights[k], k === s.clip ? 1 : 0, s.blendRate, dt);
      const w = s.weights[k] < 0.002 ? 0 : s.weights[k];
      if (w > 0 && !a.enabled) a.enabled = true;
      a.setEffectiveWeight(w);
    });
    mixer.update(dt);

    // --- facing: the body only turns to walk or to present; the pointer is followed by the head alone
    let targetYaw: number;
    if (moving) targetYaw = s.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    else if (s.clip === 'point') targetYaw = l.portrait ? 0 : -0.78; // the panels sit to his left
    else if (s.watchW > 0.05) targetYaw = 0.18;
    else targetYaw = 0;
    if (!Number.isFinite(s.yaw)) s.yaw = 0;
    s.yaw = damp(s.yaw, targetYaw, moving ? 8 : 5, dt);
    inner.current.rotation.y = s.yaw;

    // --- place him; lean back while skidding (top tips away from the direction of travel)
    const env = s.skid > 0 ? Math.sin(Math.PI * Math.min(1, (1 - s.skid) * 1.6 + 0.05)) * s.skid ** 0.3 : 0;
    outer.current.position.x = pose.x;
    outer.current.rotation.z = s.dir * 0.2 * env;
    outer.current.updateMatrixWorld(true);

    // --- head look: neck and head turn (and tilt) toward the pointer or a hovered cloud
    if (bones.head && bones.neck) {
      const now = performance.now();
      const target =
        walk.lookTarget ?? (!l.portrait && walk.pointer.at > 0 && now - walk.pointer.at < LOOK_HOLD ? walk.pointer : null);
      const free = !moving && s.clip === 'idle' && s.watchW < 0.05 && s.skid <= 0;
      s.lookW = damp(s.lookW, free ? 1 : 0, free ? 3 : 7, dt);

      let yawT = 0;
      let pitchT = 0;
      if (target) {
        bones.head.getWorldPosition(_hp).project(camera);
        const dxM = (THREE.MathUtils.clamp(target.x, -1.2, 1.2) - _hp.x) * (l.visW / 2);
        const dyM = (THREE.MathUtils.clamp(target.y, -1.2, 1.2) - _hp.y) * (l.visH / 2);
        yawT = THREE.MathUtils.clamp(Math.atan2(dxM, LOOK_DEPTH), -LOOK_YAW, LOOK_YAW);
        pitchT = THREE.MathUtils.clamp(Math.atan2(dyM, LOOK_DEPTH + Math.abs(dxM) * 0.5), -LOOK_DOWN, LOOK_UP);
      }
      [s.headYaw, s.headYawV] = spring(s.headYaw, s.headYawV, yawT, LOOK_K, dt);
      [s.headPitch, s.headPitchV] = spring(s.headPitch, s.headPitchV, pitchT, LOOK_K, dt);
      if (!Number.isFinite(s.headYaw) || !Number.isFinite(s.headPitch)) {
        s.headYaw = s.headPitch = s.headYawV = s.headPitchV = 0;
      }

      const w = s.lookW;
      if (w > 0.002) {
        inner.current.getWorldQuaternion(_q);
        _left.set(1, 0, 0).applyQuaternion(_q);
        // Pitch about his left axis (negative looks up), then yaw about the vertical.
        _qp.setFromAxisAngle(_left, -s.headPitch * w);
        _qy.setFromAxisAngle(UP, s.headYaw * w);
        _qLook.copy(_qy).multiply(_qp);
        _qPart.copy(_qId).slerp(_qLook, NECK_SHARE);
        rotateWorld(bones.neck, _qPart, 1);
        _qPart.copy(_qId).slerp(_qLook, 1 - NECK_SHARE);
        rotateWorld(bones.head, _qPart, 1);
      }
    }

    // --- watch check: left forearm up across the chest, head tipped down to it
    if (s.watchW > 0.01 && bones.lArm && bones.lFore && bones.lHand && bones.head) {
      const w = s.watchW;
      inner.current.getWorldQuaternion(_q);
      _fwd.set(0, 0, 1).applyQuaternion(_q);
      _left.set(1, 0, 0).applyQuaternion(_q);
      const sh = bones.lArm.getWorldPosition(new THREE.Vector3());
      const elbow = sh.clone().addScaledVector(UP, -0.25).addScaledVector(_fwd, 0.1).addScaledVector(_left, 0.07);
      aim(bones.lArm, bones.lFore, elbow, w);
      const el = bones.lFore.getWorldPosition(new THREE.Vector3());
      const hand = el.addScaledVector(_left, -0.2).addScaledVector(UP, 0.1).addScaledVector(_fwd, 0.16);
      aim(bones.lFore, bones.lHand, hand, w);
      const look = new THREE.Quaternion().setFromAxisAngle(_left, 0.42).multiply(new THREE.Quaternion().setFromAxisAngle(UP, 0.32));
      rotateWorld(bones.head, look, w);
    }

    // --- footprints (Why Choose Us): a print each time a toe plants
    if (ch.prints && moving) {
      const rootY = outer.current.parent!.position.y;
      [bones.lToe, bones.rToe].forEach((t, i) => {
        if (!t) return;
        t.getWorldPosition(_b);
        const y = _b.y - rootY;
        s.footMin[i] = Math.min(s.footMin[i], y);
        const low = y < s.footMin[i] + 0.035;
        if (low && !s.feet[i]) addPrint(_b.x, _b.z, i);
        if (low) s.feet[i] = true;
        else if (y > s.footMin[i] + 0.07) s.feet[i] = false;
      });
    }

    // --- clickable proxy over him (the canvas itself ignores the pointer)
    if (hit) {
      const pxPerM = l.height / l.visH;
      hitV.set(pose.x, 0.95 + outer.current.parent!.position.y, 0).project(camera);
      const cx = (hitV.x * 0.5 + 0.5) * l.width;
      const cy = (-hitV.y * 0.5 + 0.5) * l.height;
      const w = 0.7 * pxPerM;
      const h = 1.85 * pxPerM;
      const visible = Math.abs(pose.x) < l.visW / 2 - 0.2;
      hit.style.visibility = visible ? 'visible' : 'hidden';
      hit.style.transform = `translate3d(${(cx - w / 2).toFixed(1)}px,${(cy - h / 2).toFixed(1)}px,0)`;
      hit.style.width = `${w.toFixed(0)}px`;
      hit.style.height = `${h.toFixed(0)}px`;
    }
  });

  return (
    <group ref={outer}>
      <group ref={inner}>
        <primitive object={rig.scene} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, 0]} scale={[1.1, 0.7, 1]} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.7} />
      </mesh>
    </group>
  );
}
