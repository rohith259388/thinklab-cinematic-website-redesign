/**
 * Choreography maths for the services-page walk: plain functions, no three.js,
 * shared by the 3D stage and the DOM (panel reveals, progress map).
 *
 * A chapter is a run of "beats" (the hero is 1, the services road 9, Why Choose
 * Us 7). The eased beat value `a` places the character:
 *
 *   a = k        he stands at his mark, presenting beat k
 *   k → k+split  he walks from his mark off the right edge of the screen
 *   k+split → k+1  he walks in from off the left edge to his mark
 *
 * `split` is the share of a beat spent walking out, proportional to the
 * distances, so his pace is the same leaving and arriving.
 * A chapter spans a ∈ [split - 1, beats - 1 + split]: he starts hidden on the
 * left and ends hidden on the right.
 */
import type { RoadLayout } from '@/components/services-road/layout';
import { BEAT_METERS } from '@/components/services-road/layout';

export interface ChapterShape {
  beats: number;
  /** Where he stands, as a share of the screen width. */
  stand: (l: RoadLayout) => number;
}

export interface Pose {
  /** World x on the z = 0 plane (0 = screen centre). */
  x: number;
  /** World y of the floor: follows the chapter's element as it scrolls. */
  y: number;
  /** Screen x in px (ignoring the small pointer parallax). */
  screenX: number;
  standX: number;
  /** Beat he is at or heading to, and how far he is from standing at it (0 = at his mark). */
  beat: number;
  off: number;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Where he is out of sight: well past the screen edge, so there is a moment
 * (while the street moves on, see cityOffset) when he is off screen on both sides.
 */
const OUT_MARGIN = 1.2;
function outX(l: RoadLayout) {
  return l.visW / 2 + OUT_MARGIN;
}

/** Share of a beat around `split` during which he is fully off screen. */
export function hiddenWindow(ch: ChapterShape, l: RoadLayout) {
  const { split, stand, out } = chapterRange(ch, l);
  const edge = l.visW / 2 + 0.45; // half his width plus arm swing
  return Math.max(0.01, ((out - edge) / (out - stand)) * split * 0.9);
}

export function chapterRange(ch: ChapterShape, l: RoadLayout) {
  const stand = (ch.stand(l) - 0.5) * l.visW;
  const out = outX(l);
  const split = (out - stand) / (2 * out);
  return { split, min: split - 1, max: ch.beats - 1 + split, stand, out };
}

export function poseFor(ch: ChapterShape, a: number, l: RoadLayout, top: number): Pose {
  const { split, min, max, stand, out } = chapterRange(ch, l);
  const aa = Math.min(max - 1e-5, Math.max(min, a));
  const k = Math.floor(aa);
  const f = aa - k;
  let x: number;
  let beat: number;
  let off: number;
  if (f < split) {
    x = stand + (out - stand) * (f / split);
    beat = k;
    off = f;
  } else {
    const u = (f - split) / (1 - split);
    x = -out + (stand + out) * u;
    beat = k + 1;
    off = 1 - f;
  }
  const pxPerM = l.height / l.visH;
  return {
    x,
    y: -top / pxPerM,
    screenX: l.width / 2 + x * pxPerM,
    standX: stand,
    beat,
    off,
  };
}

/**
 * Street offset (m) for the services city: it holds still while he presents and
 * moves on one block in the moment he is off screen between two services.
 */
export function cityOffset(a: number, split: number, hidden: number, beats: number) {
  const k = Math.floor(a);
  const f = a - k;
  const v = k + smoothstep(split - hidden, split + hidden, f);
  return BEAT_METERS * Math.min(beats - 1, Math.max(0, v));
}
