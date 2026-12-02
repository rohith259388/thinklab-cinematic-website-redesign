import * as THREE from 'three';

/**
 * Shared shader uniforms — imported directly by materials.
 *
 * Kept out of '@/lib/motion' on purpose: motion.ts is imported by always-loaded UI
 * (IntroLoader, ExperienceShell, StageSetter, HomeJourney), and importing three.js
 * there pulled the whole library into every page's initial bundle. Only the
 * lazily-loaded WebGL scene imports this file.
 */
export const U = {
  uTime: { value: 0 },
  uStage: { value: 0 },
  uMelt: { value: 0 },
  uBulb: { value: 1 },
  uLattice: { value: 0 },
  uFlow: { value: 0 },
  uWarm: { value: 0 },
  uDim: { value: 0 },
  uIntro: { value: 0 },
  uEnergy: { value: 0 },
  uPointer: { value: new THREE.Vector2(0, 0) },
  uBulbOffset: { value: new THREE.Vector3(0, 0, 0) },
  uBulbScale: { value: 1 },
  uPixelRatio: { value: 1 },
};
