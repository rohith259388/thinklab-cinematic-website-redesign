/**
 * Is the fixed full-screen WebGL canvas completely hidden behind opaque page content?
 * When it is, rendering it is pure waste: the scene pauses (keeping its last frame)
 * and resumes the moment any part of it can be seen again.
 *
 * Opaque surfaces: the studio paper panels, the white case-study body, the footer, and
 * the dark page body (.ink-surface), which only turns fully opaque ~540px below its top.
 * A page can mark any other solid block with data-occlude (optionally data-occlude="<px>"
 * for "opaque from this far down").
 */
const SELECTOR = '.studio-content, .project-detail-body, .site-footer, .ink-surface, [data-occlude]';
const INK_OPAQUE_FROM = 540;

let covered = false;
const listeners = new Set<() => void>();
let raf = 0;
let started = false;

function measure() {
  raf = 0;
  const vh = window.innerHeight;
  // clientWidth excludes a classic (Windows) scrollbar; innerWidth would include it.
  const vw = document.documentElement.clientWidth;
  let next = false;
  for (const el of document.querySelectorAll<HTMLElement>(SELECTOR)) {
    const r = el.getBoundingClientRect();
    if (r.bottom < vh || r.top > 0 || r.width < vw - 2) continue;
    const from = el.dataset.occlude ? Number(el.dataset.occlude) || 0 : el.classList.contains('ink-surface') ? INK_OPAQUE_FROM : 0;
    if (r.top + from <= 0) {
      next = true;
      break;
    }
  }
  if (next !== covered) {
    covered = next;
    listeners.forEach((fn) => fn());
  }
}

const schedule = () => {
  if (!raf) raf = requestAnimationFrame(measure);
};

function start() {
  if (started) return;
  started = true;
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // Route changes, lazy sections and late layout shifts: re-check whenever the DOM settles.
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
}

export function subscribeCovered(cb: () => void) {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export const isCovered = () => covered;

/** Time of the last scroll, so quality changes can wait for the reader to stop. */
let lastScroll = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  window.addEventListener('wheel', () => { lastScroll = performance.now(); }, { passive: true });
  window.addEventListener('touchmove', () => { lastScroll = performance.now(); }, { passive: true });
}
export const scrollIdle = (ms = 450) => performance.now() - lastScroll > ms;
