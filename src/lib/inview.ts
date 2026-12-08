/**
 * One shared IntersectionObserver per trigger line, instead of a GSAP tween plus a
 * ScrollTrigger per element. Observing is nearly free: no layout reads at hydration,
 * no per-scroll work, and the browser does the geometry off the main thread.
 *
 * `bottomInset` mirrors ScrollTrigger's "top 88%" etc.: the element counts as in view
 * once its top passes that far down the viewport (12 → "top 88%").
 */
type Handler = (entry: IntersectionObserverEntry) => void;

const observers = new Map<number, IntersectionObserver>();
const handlers = new WeakMap<Element, Handler>();

function observer(bottomInset: number) {
  let io = observers.get(bottomInset);
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) handlers.get(e.target)?.(e);
      },
      { rootMargin: `0px 0px -${bottomInset}% 0px` },
    );
    observers.set(bottomInset, io);
  }
  return io;
}

/**
 * Calls `onEnter` once the element reaches the trigger line (or immediately if the page
 * is already scrolled past it), and `onLeave` when it drops back below the line.
 * Returns a function that stops watching.
 */
export function watchInView(el: Element, bottomInset: number, onEnter: () => void, onLeave?: () => void) {
  const io = observer(bottomInset);
  handlers.set(el, (e) => {
    // Already above the viewport (deep link, restored scroll): play, like ScrollTrigger does.
    if (e.isIntersecting || e.boundingClientRect.bottom < 0) onEnter();
    else onLeave?.();
  });
  io.observe(el);
  return () => {
    io.unobserve(el);
    handlers.delete(el);
  };
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
