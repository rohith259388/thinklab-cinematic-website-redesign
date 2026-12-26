'use client';

import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";

/**
 * The "our process" section of a /services/[slug] page: the stages stand side by side as
 * a staircase, each one a step higher than the last. One stage at a time opens wide to
 * show its copy; the open stage moves on by itself, and hovering, focusing or tapping a
 * stage opens that one instead. Nothing here depends on scrolling.
 */

export type ProcessStage = { label: string; content: ReactNode };

const HOLD_MS = 4500;
const REDUCE = "(prefers-reduced-motion: reduce)";
const DROP = 170; // how much lower the first step stands than the last, in px
const MIN_DROP = 56; // ...when the screen is short on room

const pad = (n: number) => String(n + 1).padStart(2, "0");

function watchMotion(cb: () => void) {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

export default function ProcessStairs({ head, stages }: { head: ReactNode; stages: ProcessStage[] }) {
  const n = stages.length;
  const rowRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const reduce = useSyncExternalStore(watchMotion, () => window.matchMedia(REDUCE).matches, () => false);
  const playing = seen && !held && !reduce;

  // Only move on while the stairs are on screen.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(row);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), HOLD_MS);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  // On desktop the section fills one screen: the stairs take whatever height the heading
  // leaves, but never less than the longest stage's copy needs on the lowest step.
  useEffect(() => {
    const row = rowRef.current;
    const section = row?.closest("section");
    if (!row || !section) return;
    const copy = Array.from(row.querySelectorAll<HTMLElement>(".ps-full"));
    const fit = () => {
      const copyNeed = Math.max(0, ...copy.map((el) => el.scrollHeight + 150));
      const above = row.getBoundingClientRect().top - section.getBoundingClientRect().top;
      const below = section.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom;
      const room = window.innerHeight - above - below;
      const h = Math.round(Math.max(420, copyNeed + MIN_DROP, room));
      row.style.setProperty("--ps-h", `${h}px`);
      row.style.setProperty("--ps-drop", `${Math.min(DROP, h - copyNeed)}px`);
    };
    fit();
    // Re-measure when the copy or the heading reflows: late fonts, a resize, a layout change.
    const ro = new ResizeObserver(fit);
    copy.forEach((el) => ro.observe(el));
    if (row.parentElement?.firstElementChild) ro.observe(row.parentElement.firstElementChild);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [n]);

  return (
    <div className="ps-root">
      {head}

      <div className="ps-meta" aria-hidden="true">
        <span>
          Stage <b key={active} className="ps-count">{pad(active)}</b> of {String(n).padStart(2, "0")}
        </span>
        <span className="ps-hint">Hover a stage to open it</span>
      </div>

      <div
        ref={rowRef}
        className="ps-row"
        style={{ "--n": n } as CSSProperties}
        onMouseLeave={() => setHeld(false)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
        }}
      >
        {stages.map((s, k) => {
          const on = k === active;
          const open = () => {
            setActive(k);
            setHeld(true);
          };
          return (
            <div
              key={k}
              className="ps-step"
              data-on={on || undefined}
              style={{ "--k": k, "--rise": n > 1 ? k / (n - 1) : 1 } as CSSProperties}
              tabIndex={0}
              aria-expanded={on}
              onMouseEnter={open}
              onFocus={open}
              onClick={open}
            >
              <div className="ps-card">
                <span className="ps-bar" aria-hidden="true">
                  {on && playing && <i key={active} />}
                </span>
                <span className="ps-num" aria-hidden="true">{pad(k)}</span>
                <p className="ps-vert" aria-hidden="true">{s.label}</p>
                <div className="ps-full">{s.content}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="ps-base" aria-hidden="true">
        <span>Start</span>
        <span className="ps-base-line" />
        <span>Growth <ArrowUpRight size="1em" style={{ display: "inline", verticalAlign: "-.12em" }} /></span>
      </div>
    </div>
  );
}
