/**
 * Distance walked (metres), eased so native (non-Lenis) touch scrolling never
 * jerks the walk. Sampled once per frame by <Walker> in RoadScene and read by
 * the character and every scrolling layer of the city.
 */
export const walked = { target: 0, current: 0, prev: 0, delta: 0, initialised: false };

export const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

/** Wraps v into [-span/2, span/2). */
export const wrap = (v: number, span: number) => ((((v + span / 2) % span) + span) % span) - span / 2;

/** Small deterministic PRNG so the city is the same on every visit. */
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
