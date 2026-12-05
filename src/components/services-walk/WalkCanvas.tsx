'use client';
/* eslint-disable react-hooks/immutability -- three.js objects (camera, scene, materials, buffers) are mutated in effects and the render loop by design */

import { Suspense, useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FOV, computeLayout } from '@/components/services-road/layout';
import { createStudioEnvironment } from '@/components/experience/StudioEnvironment';
import { walk } from './director';
import { fx } from './fx';
import Character from './Character';
import { Footprints, Dust, Spark } from './Effects';
import AdaptiveDpr from './AdaptiveDpr';

/** Same framing as the services city (computeLayout), so he stands on its sidewalk. */
function StageCamera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const base = useRef({ y: 1.6, z: 8 });
  useLayoutEffect(() => {
    const l = computeLayout(size.width, size.height);
    base.current = { y: l.camY, z: l.camZ };
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 60;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useFrame(() => {
    const b = base.current;
    camera.position.set(walk.cam.x, b.y + walk.cam.y, b.z);
    camera.lookAt(0, b.y, 0);
  }, -1);
  return null;
}

/** The services city's light, so he looks the same on every part of the page. */
function Lighting() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const env = createStudioEnvironment(gl);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  return (
    <>
      <hemisphereLight args={['#9d8cff', '#0a0910', 0.6]} />
      <directionalLight position={[3, 5, 6]} intensity={1.9} color="#fff6ec" />
      <directionalLight position={[-4, 3, -5]} intensity={2.6} color="#8f6bff" />
    </>
  );
}

/** Everything on stage follows the active chapter's floor as its section scrolls. */
function Root({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    fx.now += Math.min(dt, 0.1);
    const pose = walk.active?.pose;
    if (pose) group.current.position.y = pose.y;
  }, -2);
  return <group ref={group}>{children}</group>;
}

export default function WalkCanvas({ active, modelUrl, onReady }: { active: boolean; modelUrl: string; onReady: () => void }) {
  return (
    <Canvas
      className="walk-canvas"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, stencil: false, powerPreference: 'high-performance' }}
      camera={{ fov: FOV, near: 0.1, far: 60, position: [0, 1.6, 8] }}
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
    >
      <StageCamera />
      <Lighting />
      <AdaptiveDpr />
      <Root>
        <Footprints />
        <Dust />
        <Suspense fallback={null}>
          <Character url={modelUrl} onReady={onReady} />
        </Suspense>
        <Spark />
      </Root>
    </Canvas>
  );
}
