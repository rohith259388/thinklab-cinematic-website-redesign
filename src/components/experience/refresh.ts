/**
 * The display's real frame rate, measured once from the median requestAnimationFrame
 * interval. Phones in battery-saver mode (iOS Low Power Mode, many Android skins) cap
 * the page at 30fps; judging the 3D scene against a fixed 60fps there would wrongly
 * step it all the way down to a frozen frame.
 */
let hz = 60;
let started = false;

export function measureRefresh() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const gaps: number[] = [];
  let last = 0;
  const tick = (t: number) => {
    if (last) gaps.push(t - last);
    last = t;
    if (gaps.length < 40) {
      requestAnimationFrame(tick);
      return;
    }
    // A low percentile, not the mean: busy load-time frames only ever make gaps longer,
    // while a 30fps cap makes even the shortest ones ~33ms.
    gaps.sort((a, b) => a - b);
    const typical = gaps[Math.floor(gaps.length * 0.2)];
    if (typical > 0) hz = Math.min(120, Math.max(24, 1000 / typical));
  };
  requestAnimationFrame(tick);
}

/** Frames per second the display can show (60 until measured). */
export const refreshHz = () => hz;
