'use client';
/* eslint-disable react-hooks/immutability -- three.js objects (camera, scene, materials, buffers) are mutated in effects and the render loop by design */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { walk } from './director';
import { fx, PRINT_LIFE, PUFF_LIFE } from './fx';

const VIOLET = new THREE.Color('#8f6bff');

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------------------ */
/* Footprints — soft violet prints that fade, linking one card to the  */
/* next. Flat on the floor, so they are stretched in depth to read at   */
/* this low camera angle.                                               */
/* ------------------------------------------------------------------ */
function printTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.filter = 'blur(3px)';
  g.fillStyle = '#fff';
  g.beginPath();
  g.ellipse(32, 44, 16, 30, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(32, 98, 13, 18, 0, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}

const MAX_PRINTS = 48;

export function Footprints() {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const tex = useMemo(() => printTexture(), []);
  const fade = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(MAX_PRINTS), 1), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color('#a98bff').multiplyScalar(1.6),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <opaque_fragment>', 'diffuseColor.a *= vFade;\n#include <opaque_fragment>');
    };
    return m;
  }, [tex]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aFade', fade);
    return g;
  }, [fade]);
  useEffect(
    () => () => {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
    [tex, mat, geo],
  );
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -Math.PI / 2, 'XYZ')), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const ch = walk.active;
    const show = !!ch?.prints;
    mesh.current.visible = show && fx.prints.length > 0;
    if (!mesh.current.visible) return;
    const list = fx.prints;
    let n = 0;
    for (let i = 0; i < list.length && n < MAX_PRINTS; i++) {
      const p = list[i];
      const age = fx.now - p.born;
      if (age > PRINT_LIFE) continue;
      // Pop in bright, settle, then fade out over the last third.
      const f = Math.min(1, age / 0.12) * (1 - THREE.MathUtils.smoothstep(age, PRINT_LIFE * 0.55, PRINT_LIFE));
      // Local y (the print's length) runs along the street, local x across it in depth:
      // stretched ×3 in depth so the flat print still reads from a near-horizontal camera.
      m4.compose(v.set(p.x, 0.006, p.z), q, sc.set(0.45, 0.3, 1));
      mesh.current.setMatrixAt(n, m4);
      fade.array[n] = f * 0.85;
      n++;
    }
    mesh.current.count = n;
    mesh.current.instanceMatrix.needsUpdate = true;
    fade.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geo, mat, MAX_PRINTS]} frustumCulled={false} renderOrder={2} />;
}

/* ------------------------------------------------------------------ */
/* Skid dust and the finger-snap spark.                                 */
/* ------------------------------------------------------------------ */
const MAX_PUFFS = 36;

export function Dust() {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const tex = useMemo(() => glowTexture(), []);
  const fade = useMemo(() => new THREE.InstancedBufferAttribute(new Float32Array(MAX_PUFFS), 1), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ map: tex, color: '#b9aed6', transparent: true, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <opaque_fragment>', 'diffuseColor.a *= vFade;\n#include <opaque_fragment>');
    };
    return m;
  }, [tex]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1);
    g.setAttribute('aFade', fade);
    return g;
  }, [fade]);
  useEffect(
    () => () => {
      tex.dispose();
      mat.dispose();
      geo.dispose();
    },
    [tex, mat, geo],
  );
  const m4 = useMemo(() => new THREE.Matrix4(), []);

  useFrame(() => {
    let n = 0;
    for (const p of fx.puffs) {
      const age = fx.now - p.born;
      if (age < 0 || age > PUFF_LIFE || n >= MAX_PUFFS) continue;
      const t = age / PUFF_LIFE;
      const ease = 1 - (1 - t) * (1 - t);
      const s = p.size * (0.5 + ease);
      m4.makeScale(s, s * 0.7, 1).setPosition(p.x + p.vx * ease * 0.5, p.y + p.vy * ease * 0.5, 0.05);
      mesh.current.setMatrixAt(n, m4);
      fade.array[n] = 0.45 * (1 - t) * Math.min(1, age / 0.06);
      n++;
    }
    mesh.current.count = n;
    mesh.current.visible = n > 0;
    if (!n) return;
    mesh.current.instanceMatrix.needsUpdate = true;
    fade.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geo, mat, MAX_PUFFS]} frustumCulled={false} renderOrder={3} />;
}

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(64, 64);
    g.rotate((i * Math.PI) / 2);
    g.beginPath();
    g.moveTo(0, -62);
    g.lineTo(5, 0);
    g.lineTo(-5, 0);
    g.closePath();
    g.fill();
    g.restore();
  }
  return new THREE.CanvasTexture(c);
}

export function Spark() {
  const mesh = useRef<THREE.Mesh>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  const tex = useMemo(() => sparkTexture(), []);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(
    () => () => {
      tex.dispose();
      glow.dispose();
    },
    [tex, glow],
  );
  useFrame(() => {
    const age = fx.now - fx.spark.born;
    const on = age >= 0 && age < 0.7;
    mesh.current.visible = ring.current.visible = on;
    if (!on) return;
    const t = age / 0.7;
    const s = 0.12 + Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5) * 0.38;
    mesh.current.position.set(fx.spark.x, fx.spark.y, 0.25);
    mesh.current.scale.setScalar(s * (1 - t * 0.4));
    mesh.current.rotation.z = t * 1.6;
    (mesh.current.material as THREE.MeshBasicMaterial).opacity = 1 - t * t;
    ring.current.position.copy(mesh.current.position);
    ring.current.scale.setScalar(0.2 + t * 1.1);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t);
  });
  return (
    <>
      <mesh ref={ring} visible={false} renderOrder={5}>
        <planeGeometry />
        <meshBasicMaterial map={glow} color={VIOLET} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={mesh} visible={false} renderOrder={6}>
        <planeGeometry />
        <meshBasicMaterial map={tex} color="#efe8ff" transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </>
  );
}
