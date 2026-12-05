/**
 * Short-lived effects the character spawns and the stage draws: footprints,
 * skid dust and the finger-snap spark. Plain arrays (no React state), in the
 * stage's root-group space (x along the street, y up, z toward the camera).
 */
export interface Print {
  x: number;
  z: number;
  born: number;
  side: number;
}
export interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  size: number;
}

export const PRINT_LIFE = 9; // s
export const PUFF_LIFE = 0.7; // s

export const fx = {
  prints: [] as Print[],
  puffs: [] as Puff[],
  spark: { x: 0, y: 0, born: -10 },
  /** Seconds on the stage clock (set by the stage every frame). */
  now: 0,
};

export function addPrint(x: number, z: number, side: number) {
  fx.prints.push({ x, z, side, born: fx.now });
  if (fx.prints.length > 48) fx.prints.shift();
}

export function addDust(x: number, dir: number) {
  for (let i = 0; i < 9; i++) {
    const r = Math.sin(i * 12.9898) * 0.5 + 0.5;
    fx.puffs.push({
      x: x + dir * 0.1 * (r - 0.3),
      y: 0.04 + r * 0.05,
      vx: dir * (0.5 + r * 0.9),
      vy: 0.12 + ((i * 7) % 5) * 0.06,
      born: fx.now - r * 0.08,
      size: 0.16 + r * 0.18,
    });
  }
  if (fx.puffs.length > 36) fx.puffs.splice(0, fx.puffs.length - 36);
}

export function sparkAt(x: number, y: number) {
  fx.spark.x = x;
  fx.spark.y = y;
  fx.spark.born = fx.now;
}

export function clearFx() {
  fx.prints.length = 0;
  fx.puffs.length = 0;
}
