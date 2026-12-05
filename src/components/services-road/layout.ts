/**
 * Services road — framing shared by the 3D scene and the DOM (poster, boards).
 * Plain maths, no three.js import, so the poster can sit exactly where the
 * character will appear before the WebGL chunk has even downloaded.
 *
 * The camera looks straight down -Z with no tilt, so the plane z = 0 (where the
 * character walks) maps linearly onto the screen.
 */

export const FOV = 30; // vertical, degrees
export const CHARACTER_HEIGHT = 1.8; // metres (the GLB is built at this height)

/** Items on the track: intro, the services, then the closing CTA. */
export const STEPS = 8; // intro (0) … services (1–7) … CTA (8)

/**
 * How far the city slides between two services. The character no longer walks the city past
 * himself: he crosses the screen, and the street moves on one block while he is off
 * screen between two services (see cityOffset in services-walk/choreo.ts).
 */
export const BEAT_METERS = 9;

/** Mixamo stride speeds, measured from the clips' original root motion. */
export const WALK_SPEED = 1.5; // m/s (1.6 m per 1.07 s loop)
export const RUN_SPEED = 3.9; // m/s (2.88 m per 0.73 s loop)
/** Above this ground speed the character breaks into a run (a snapped walk between services stays below it). */
export const RUN_THRESHOLD = 3.6;

/** Poster render (public/images/services-road/character-poster.webp): ortho, 1.95 m tall, from y = -0.045. */
const POSTER = { worldHeight: 1.95, worldBottom: -0.045, aspect: 480 / 720 };

export interface RoadLayout {
  portrait: boolean;
  width: number;
  height: number;
  /** World units visible vertically/horizontally on the z = 0 plane. */
  visH: number;
  visW: number;
  camY: number;
  camZ: number;
  /** Character position on z = 0 (world) and on screen (px from the left). */
  charX: number;
  charScreenX: number;
  /** Poster box in px, relative to the stage. */
  poster: { left: number; bottom: number; width: number; height: number };
}

export function computeLayout(width: number, height: number): RoadLayout {
  // Keep in step with the `(max-width: 860px), (max-aspect-ratio: 9/10)` block in globals.css.
  const portrait = width <= 860 || width / height < 0.9;
  // Share of the stage height the character fills, and where his feet sit.
  const fill = portrait ? 0.4 : 0.46;
  const feet = portrait ? 0.07 : 0.08;
  const xFrac = portrait ? 0.5 : 0.66;

  const visH = CHARACTER_HEIGHT / fill;
  const visW = visH * (width / height);
  const camZ = visH / (2 * Math.tan((FOV * Math.PI) / 360));
  // Feet (y = 0) land `feet` up from the bottom edge.
  const camY = visH * (0.5 - feet);
  const charX = (xFrac - 0.5) * visW;
  const charScreenX = xFrac * width;

  const pxPerM = height / visH;
  const pHeight = POSTER.worldHeight * pxPerM;
  const pWidth = pHeight * POSTER.aspect;
  const bottomWorld = camY - visH / 2;
  return {
    portrait,
    width,
    height,
    visH,
    visW,
    camY,
    camZ,
    charX,
    charScreenX,
    poster: {
      left: charScreenX - pWidth / 2,
      bottom: (POSTER.worldBottom - bottomWorld) * pxPerM,
      width: pWidth,
      height: pHeight,
    },
  };
}
