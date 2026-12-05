/**
 * The services-page walk director: one character, one fixed 3D stage, several
 * "chapters" (hero, services road, Why Choose Us) that each own him while they
 * are on screen.
 *
 * Chapters register here and set a target beat (from scroll or a timed entrance).
 * Once per frame, on GSAP's ticker (which also drives Lenis), the director eases
 * every chapter's beat, picks the chapter on stage and works out his pose. The
 * 3D stage and each chapter's DOM read the same numbers, so the character and
 * the panels he reveals never drift apart.
 */
import { computeLayout, type RoadLayout } from '@/components/services-road/layout';
import { damp } from '@/components/services-road/walk';
import { ensureGsap } from '@/lib/gsap';
import { hasWebGL } from '@/components/experience/WebGLGate';
import { chapterRange, poseFor, type ChapterShape, type Pose } from './choreo';

export type ChapterId = 'hero' | 'services' | 'why';
/** 'snap' plays the point clip and lights something up at its peak. */
export type Gesture = 'point' | 'snap' | 'wave';

export interface Chapter extends ChapterShape {
  id: ChapterId;
  /** Leaves glowing footprints. */
  prints: boolean;
  gestures: (beat: number) => Gesture[];
  /** The element his floor follows: feet on the layout's floor line when its top is at the viewport top. */
  el: HTMLElement;
  /** Called every frame before easing: set `target` here. */
  update: (ch: Chapter, l: RoadLayout) => void;
  target: number;
  a: number;
  eased: boolean;
  top: number;
  visible: boolean;
  pose: Pose | null;
}

export interface GestureEvent {
  chapter: ChapterId;
  beat: number;
  gesture: Gesture;
}

export const walk = {
  chapters: new Map<ChapterId, Chapter>(),
  /** Chapter that owns the character this frame, or null (he is off stage). */
  active: null as Chapter | null,
  layout: computeLayout(1440, 900) as RoadLayout,
  /** Any chapter on screen (the stage renders only then). */
  anyVisible: false,
  modelReady: false,
  /** Bumped when the visitor clicks him. */
  waveRequests: 0,
  /** Pointer in viewport NDC and when it last moved (ms; 0 = outside the window). */
  pointer: { x: 0, y: 0, at: 0 },
  /** Where the head should look in viewport NDC (hovered panel), or null. */
  lookTarget: null as { x: number; y: number } | null,
  /** Camera parallax shift (m), shared by the stage and the services city. */
  cam: { x: 0, y: 0 },
};

/** Reduced motion or no WebGL: every chapter keeps its static layout. */
export function walkEnabled() {
  if (typeof window === 'undefined') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && hasWebGL();
}

const gestureListeners = new Set<(e: GestureEvent) => void>();
export function onGesture(fn: (e: GestureEvent) => void) {
  gestureListeners.add(fn);
  return () => void gestureListeners.delete(fn);
}
export function emitGesture(e: GestureEvent) {
  gestureListeners.forEach((fn) => fn(e));
}

const frameListeners = new Set<(dt: number) => void>();
/** Runs after the director's tick, every frame while any chapter is registered. */
export function onWalkFrame(fn: (dt: number) => void) {
  frameListeners.add(fn);
  return () => void frameListeners.delete(fn);
}

const visibilityListeners = new Set<(v: boolean) => void>();
export function onVisibility(fn: (v: boolean) => void) {
  visibilityListeners.add(fn);
  fn(walk.anyVisible);
  return () => void visibilityListeners.delete(fn);
}

const PARALLAX = { x: 0.22, y: 0.08 };

function tick(_time: number, deltaMs: number) {
  const dt = Math.min(Math.max(deltaMs, 0) / 1000, 1 / 20);
  const l = walk.layout;
  const vh = l.height;
  let best: Chapter | null = null;
  let anyVisible = false;

  walk.chapters.forEach((ch) => {
    const r = ch.el.getBoundingClientRect();
    ch.top = r.top;
    ch.visible = r.bottom > 0 && r.top < window.innerHeight;
    ch.update(ch, l);
    const { min, max } = chapterRange(ch, l);
    ch.target = Math.min(max, Math.max(min, ch.target));
    if (!ch.eased) {
      // A fresh visit (or a reload mid-page) starts where the scroll is, not with a sprint.
      ch.a = ch.target;
      ch.eased = true;
    } else {
      ch.a = damp(ch.a, ch.target, 9, dt);
      if (Math.abs(ch.a - ch.target) < 1e-4) ch.a = ch.target;
    }
    ch.pose = poseFor(ch, ch.a, l, ch.top);
    if (ch.visible) anyVisible = true;
    // On stage: mostly on screen. When two chapters overlap mid-handoff, the one nearer the top wins
    // (he is out of sight in both at that moment, so the switch is never seen).
    if (ch.visible && Math.abs(ch.top) < vh * 0.62 && (!best || Math.abs(ch.top) < Math.abs(best.top))) best = ch;
  });

  walk.active = best;
  if (anyVisible !== walk.anyVisible) {
    walk.anyVisible = anyVisible;
    visibilityListeners.forEach((fn) => fn(anyVisible));
  }

  // Camera parallax from a mouse (wide layouts only).
  const on = !l.portrait && walk.pointer.at > 0;
  const tx = on ? Math.max(-1, Math.min(1, walk.pointer.x)) * PARALLAX.x : 0;
  const ty = on ? Math.max(-1, Math.min(1, walk.pointer.y)) * PARALLAX.y : 0;
  walk.cam.x = damp(walk.cam.x, tx, 2.5, dt);
  walk.cam.y = damp(walk.cam.y, ty, 2.5, dt);

  frameListeners.forEach((fn) => fn(dt));
}

let running = false;
let pointerOff: (() => void) | null = null;

function start() {
  if (running) return;
  running = true;
  ensureGsap().gsap.ticker.add(tick);
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    walk.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    walk.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    walk.pointer.at = performance.now();
  };
  const leave = () => (walk.pointer.at = 0);
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  pointerOff = () => {
    window.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
  };
}

function stop() {
  if (!running) return;
  running = false;
  ensureGsap().gsap.ticker.remove(tick);
  pointerOff?.();
  pointerOff = null;
  walk.active = null;
  walk.anyVisible = false;
  visibilityListeners.forEach((fn) => fn(false));
}

export type ChapterInit = Omit<Chapter, 'target' | 'a' | 'eased' | 'top' | 'visible' | 'pose'>;

export function registerChapter(init: ChapterInit) {
  const ch: Chapter = { ...init, target: 0, a: 0, eased: false, top: 0, visible: false, pose: null };
  walk.chapters.set(ch.id, ch);
  start();
  return {
    chapter: ch,
    unregister: () => {
      if (walk.chapters.get(ch.id) === ch) walk.chapters.delete(ch.id);
      if (walk.active === ch) walk.active = null;
      if (walk.chapters.size === 0) stop();
    },
  };
}

/** Called by the stage when it is resized. */
export function setWalkLayout(width: number, height: number) {
  walk.layout = computeLayout(width, height);
}
