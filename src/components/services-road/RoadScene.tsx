'use client';

import { useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { road } from './store';
import { walked } from './walk';
import CityEnvironment from './CityEnvironment';
import { FOV, STEPS, computeLayout } from './layout';
import { walk } from '@/components/services-walk/director';
import { cityOffset } from '@/components/services-walk/choreo';
import AdaptiveDpr from '@/components/services-walk/AdaptiveDpr';

/**
 * Street position, first thing each frame: it follows the services chapter's
 * eased beat and moves on one block while the character is off screen.
 */
function Street() {
  useLayoutEffect(() => {
    walked.initialised = false;
  }, []);
  useFrame(() => {
    walked.target = cityOffset(road.beat, road.split, road.hidden, STEPS + 1);
    if (!walked.initialised) {
      walked.prev = walked.target;
      walked.initialised = true;
    }
    walked.current = walked.target; // already eased by the director
    walked.delta = walked.current - walked.prev;
    walked.prev = walked.current;
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Camera — the same framing and pointer parallax as the walk stage     */
/* drawn above it, so the character stays on this sidewalk.            */
/* ------------------------------------------------------------------ */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const base = useRef({ y: 1.6, z: 8 });
  useLayoutEffect(() => {
    const l = computeLayout(size.width, size.height);
    base.current = { y: l.camY, z: l.camZ };
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 170; // the sky dome sits at 130 m
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useFrame(() => {
    const b = base.current;
    camera.position.set(walk.cam.x, b.y + walk.cam.y, b.z);
    camera.lookAt(0, b.y, 0);
  });
  return null;
}

export default function RoadScene({
  active,
  onSceneReady,
}: {
  active: boolean;
  /** The city has rendered its first frames. */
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
      <Street />
      <CameraRig />
      <AdaptiveDpr />
      <CityEnvironment />
    </Canvas>
  );
}
