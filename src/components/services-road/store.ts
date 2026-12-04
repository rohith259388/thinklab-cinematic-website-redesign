import { computeLayout, type RoadLayout } from './layout';

/**
 * Mutable state shared by the DOM side (ServiceRoad) and the 3D scene.
 * Written from scroll/pointer handlers and read inside the render loop, so
 * nothing re-renders React while the visitor scrolls.
 */
export const road = {
  /** 0..1 through the pinned section. */
  progress: 0,
  /** Pixels scrolled inside the section (drives the distance walked). */
  scrollPx: 0,
  /** Total scrollable pixels of the section (scrollPx at progress 1). */
  scrollLen: 1,
  layout: computeLayout(1440, 900) as RoadLayout,
  /** Where the head should look, in stage NDC (-1..1); null = follow the pointer. */
  lookTarget: null as { x: number; y: number } | null,
  /** Pointer in stage NDC and when it last moved (ms), for head tracking; at = 0 when outside the stage. */
  pointer: { x: 0, y: 0, at: 0 },
  /** Service (0-based) whose cloud is under the pointer, or -1. */
  hover: -1,
  /** Bumped when the visitor clicks the character. */
  waveRequests: 0,
};
