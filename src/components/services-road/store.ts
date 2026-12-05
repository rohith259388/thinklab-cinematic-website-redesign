import { computeLayout, type RoadLayout } from './layout';

/**
 * Mutable state shared by the services section (DOM) and its city scene.
 * Written from the services chapter's frame callback and read inside the
 * city's render loop, so nothing re-renders React while the visitor scrolls.
 * The character himself lives in services-walk (one stage for the whole page).
 */
export const road = {
  /** The services chapter's eased beat: 0 = intro, 1–7 = services, 8 = closing CTA. */
  beat: 0,
  /** Share of a beat spent walking out (the rest is walking in): see services-walk/choreo.ts. */
  split: 0.5,
  /** Half-width (in beats) of the moment he is off screen between services: the street moves then. */
  hidden: 0.05,
  layout: computeLayout(1440, 900) as RoadLayout,
  /** Service (0-based) whose cloud is under the pointer, or -1. */
  hover: -1,
};
