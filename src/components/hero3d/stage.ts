import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** The site's colours, for the 3D heroes. */
export const INK = 0x1c1826;
export const VIOLET = 0x644be2;
export const LILAC = 0xc5b0ff;
export const PAPER = 0xfcfcf7;
export const CHAMPAGNE = 0xe4c390;

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  light: THREE.DirectionalLight;
  /** Visitor prefers no motion: the scene is drawn once, finished. */
  still: boolean;
  /** Pointer over the hero, -1 to 1 each way; eased back to 0 when it leaves. */
  pointer: THREE.Vector2;
  start(onSize: (width: number, height: number) => void, onFrame: (dt: number) => void): void;
  dispose(): void;
}

/**
 * What the About and Careers heroes share: a see-through canvas over the page's own paper colour,
 * studio light with soft shadows, and a loop that rests off screen and softens on slow machines.
 * `lit` false leaves out the studio, for scenes with shading of their own.
 * Returns null without WebGL; the hero's text never depends on it.
 */
export function createStage(host: HTMLElement, hero: HTMLElement, lit = true): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = lit;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  let env: THREE.WebGLRenderTarget | undefined;
  if (lit) {
    const room = new RoomEnvironment();
    const maker = new THREE.PMREMGenerator(renderer);
    env = maker.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.75;
    room.dispose();
    maker.dispose();
  }

  const camera = new THREE.PerspectiveCamera(24, 1, 1, 200);
  const light = new THREE.DirectionalLight(0xffffff, 2.1);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.radius = 3;
  light.shadow.normalBias = 0.03;
  if (lit) scene.add(light, light.target);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = new THREE.Vector2();
  const aim = new THREE.Vector2();
  let scale = Math.min(devicePixelRatio || 1, 1.75);
  let raf = 0, last = 0, slow = 0, visible = false, gone = false, odd = false;
  let sized: (w: number, h: number) => void = () => {};
  let framed: (dt: number) => void = () => {};

  const loop = (now: number) => {
    const passed = now - last;
    last = now;
    // A machine that can't keep up gets a softer picture instead of a slower one.
    slow = passed > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && scale > 1) {
      scale = Math.max(1, scale * 0.8);
      renderer.setPixelRatio(scale);
      slow = 0;
    }
    const dt = Math.min(0.05, passed / 1000);
    pointer.lerp(aim, 1 - Math.exp(-dt * 4));
    framed(dt);
    // Shadows move softly enough to be redrawn every other frame.
    odd = !odd;
    renderer.shadowMap.needsUpdate = odd;
    renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(loop) : 0;
  };

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(scale);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    sized(w, h);
    camera.updateProjectionMatrix();
    if (still) framed(0);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  });
  const seen = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible || raf || still) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  });
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    aim.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
  };
  const leave = () => aim.set(0, 0);

  return {
    renderer, scene, camera, light, still, pointer,
    start(onSize, onFrame) {
      if (gone) return;
      sized = onSize;
      framed = onFrame;
      resize.observe(host);
      seen.observe(hero);
      if (still) return;
      hero.addEventListener('pointermove', move, { passive: true });
      hero.addEventListener('pointerleave', leave);
    },
    dispose() {
      gone = true;
      visible = false;
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
      env?.dispose();
      light.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/** A floor that shows nothing but the shadows falling on it. */
export function shadowFloor(y: number, opacity: number, width: number, depth: number, z = 0) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.ShadowMaterial({ color: 0x2a1170, opacity }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, y, z);
  floor.receiveShadow = true;
  return floor;
}

/** Glossy coloured solid, like a lacquered toy. */
export const lacquer = (color: number, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.2, ...more });
