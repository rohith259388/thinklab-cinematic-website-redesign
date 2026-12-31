import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHAMPAGNE, createStage, INK, lacquer, LILAC, PAPER, shadowFloor, VIOLET } from '@/components/hero3d/stage';

/** The Soma cube: seven pieces, no two alike, that make one 3×3×3 cube. Where each one drifts when apart. */
const PIECES: { cells: number[][]; color: number; away: [number, number, number] }[] = [
  { cells: [[0, 0, 1], [0, 1, 1], [1, 0, 1]], color: PAPER, away: [-5.3, -1, -0.6] },
  { cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]], color: VIOLET, away: [0.5, -2.6, 0.2] },
  { cells: [[2, 0, 2], [1, 0, 2], [0, 0, 2], [1, 1, 2]], color: INK, away: [0.1, 0.1, 0.8] },
  { cells: [[2, 2, 0], [2, 1, 0], [2, 1, 1], [2, 0, 1]], color: LILAC, away: [5.3, 1.1, -0.8] },
  { cells: [[1, 2, 0], [0, 2, 0], [1, 1, 0], [1, 1, 1]], color: 0x2a1170, away: [-2.2, -1.1, -1.4] },
  { cells: [[2, 2, 1], [2, 2, 2], [1, 2, 1], [2, 1, 2]], color: 0x9f92ff, away: [2.7, 1.7, -0.6] },
  { cells: [[0, 2, 2], [0, 1, 2], [0, 2, 1], [1, 2, 2]], color: CHAMPAGNE, away: [-1.8, 1.9, -0.6] },
];
const APART_S = 1.5, JOIN_S = 1.5, LAG_S = 0.17, HOLD_S = 4.2, BURST_S = 1.1;

/**
 * "Good minds. Great together." as a puzzle: seven different pieces float about, then fit into one
 * perfect cube. The pointer turns it; a click takes it apart or puts it together.
 */
export default function puzzleCube(host: HTMLElement, hero: HTMLElement): (() => void) | undefined {
  const stage = createStage(host, hero);
  if (!stage) return;
  const { scene, camera, light, still, pointer } = stage;

  light.position.set(-5, 12, 9);
  Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 });
  scene.add(shadowFloor(-3.3, 0.16, 18, 12, -3));

  const cube = new THREE.Group();
  scene.add(cube);
  const pieces = PIECES.map(({ cells, color, away }, i) => {
    const middle = cells.reduce((sum, [x, y, z]) => sum.add(new THREE.Vector3(x, y, z)), new THREE.Vector3()).divideScalar(cells.length);
    // One rounded bar for every pair of touching cells: together they read as one solid piece.
    const bars: THREE.BufferGeometry[] = [];
    cells.forEach((a, n) => cells.slice(n + 1).forEach((b) => {
      const d = a.map((v, k) => Math.abs(v - b[k]));
      if (d[0] + d[1] + d[2] !== 1) return;
      const fit = 0.975;
      const bar = new RoundedBoxGeometry(d[0] + fit, d[1] + fit, d[2] + fit, 3, 0.13);
      bar.translate(...(a.map((v, k) => (v + b[k]) / 2 - middle.getComponent(k)) as [number, number, number]));
      bars.push(bar);
    }));
    const mesh = new THREE.Mesh(mergeGeometries(bars), lacquer(color));
    bars.forEach((b) => b.dispose());
    mesh.castShadow = mesh.receiveShadow = true;
    cube.add(mesh);
    const home = middle.subScalar(1);
    return {
      mesh, home, i,
      away: new THREE.Vector3(...away),
      axis: new THREE.Vector3(Math.sin(i * 2.4), Math.cos(i * 1.7), Math.sin(i * 0.9 + 1)).normalize(),
      from: 0, // how far together it was when the last change began
      now: still ? 1 : 0,
    };
  });

  let time = 0, since = 0, together = still, landed = still, beat = 0, speed = 0, spin = 0, wide = 1, deep = 1;
  const goal = new THREE.Vector3(), turned = new THREE.Quaternion(), square = new THREE.Quaternion();

  const change = () => {
    together = !together;
    landed = false;
    since = 0;
    pieces.forEach((p) => { p.from = p.now; });
  };

  const size = (w: number, h: number) => {
    const aspect = w / h, narrow = aspect < 1;
    const tall = narrow ? 15 : Math.max(9.3, 13 / aspect);
    camera.position.set(0, 2.4, tall / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    // On upright screens the words are above, so the cube sits in the lower part, clear of them.
    camera.lookAt(narrow ? 0 : 0.25, narrow ? 2.7 : -0.25, 0);
    // Less room sideways, so they keep apart in depth instead.
    deep = narrow ? 2.4 : 1;
    wide = narrow ? Math.min(0.72, (tall * aspect) / 13.5) : Math.min(1.25, (tall * aspect) / 14.9);
  };

  const frame = (dt: number) => {
    time += dt;
    since += dt;
    const joined = JOIN_S + LAG_S * (pieces.length - 1);
    if (!still && since > (together ? joined + HOLD_S : BURST_S + APART_S)) change();

    for (const p of pieces) {
      if (!still) {
        const k = THREE.MathUtils.clamp(together ? (since - p.i * LAG_S) / JOIN_S : since / BURST_S, 0, 1);
        // Drawn in like magnets; thrown out fast and slowing down.
        const e = together ? (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) : 1 - Math.pow(1 - k, 4);
        p.now = THREE.MathUtils.lerp(p.from, together ? 1 : 0, e);
      }
      const loose = 1 - p.now;
      goal.set(p.away.x * wide, p.away.y, p.away.z * deep);
      goal.x += Math.sin(time * 0.7 + p.i * 1.9) * 0.16;
      goal.y += Math.cos(time * 0.8 + p.i * 2.3) * 0.2;
      p.mesh.position.lerpVectors(p.home, goal, loose);
      // Square to the cube before it touches the others.
      turned.setFromAxisAngle(p.axis, 0.9 + p.i + time * 0.35);
      p.mesh.quaternion.slerpQuaternions(square, turned, THREE.MathUtils.smoothstep(loose, 0.12, 0.9));
    }

    if (together && !landed && since > joined - 0.12) {
      landed = true;
      speed = 2.6; // the click of the last piece
    }
    speed += (-beat * 170 - speed * 10) * dt;
    beat += speed * dt;
    cube.scale.setScalar(1 + beat * 0.55);

    // Turning is for the finished cube; the loose pieces keep to the space between the words.
    const whole = pieces.reduce((sum, p) => sum + p.now, 0) / pieces.length;
    spin += dt * (0.12 + 0.42 * whole);
    const near = Math.PI * 2;
    if (whole < 0.02) spin = THREE.MathUtils.euclideanModulo(spin + Math.PI, near) - Math.PI;
    cube.rotation.set(0.42 * whole - pointer.y * 0.35, (spin + 0.7) * whole + pointer.x * 0.6, 0);
    cube.position.y = Math.sin(time * 0.9) * 0.09;
  };

  const tap = (e: MouseEvent) => {
    if (!(e.target as Element).closest('a, button')) change();
  };
  if (!still) hero.addEventListener('click', tap);
  stage.start(size, frame);
  return () => {
    hero.removeEventListener('click', tap);
    stage.dispose();
  };
}
