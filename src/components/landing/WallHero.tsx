"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { Btn } from "./ui";
import { WALLS, type WallCard, type WallKey } from "./walls";

/** How far the wall turns, in degrees, for each pixel dragged. */
const DEG_PER_PX = 0.09;

function Card({ card }: { card: WallCard }) {
  if (card.kind === "words") return <p className={`wall-words wall-${card.tone}`}>{card.text}</p>;
  return (
    <>
      <img src={card.src} alt="" draggable={false} decoding="async" />
      {card.kind === "photo" && <span className="wall-label">{card.label}</span>}
    </>
  );
}

/**
 * The hero of the five marketing pages: service name centred over a curved wall of work that
 * turns slowly around the visitor and can be dragged. Same template everywhere, own cards per page.
 */
export default function WallHero({
  wall,
  title,
  accent,
  lead,
  cta,
  ctaHref = "#contact",
  cms = false,
}: {
  wall: WallKey;
  title: string;
  accent?: string;
  lead: string;
  cta: string;
  ctaHref?: string;
  /** Title and lead come from a CMS entry, so Admin Studio can edit them in place. */
  cms?: boolean;
}) {
  const ring = useRef<HTMLDivElement>(null);
  const spin = useRef<{ anim: Animation; ms: number; raf: number; x: number; at: number; speed: number; held: boolean } | null>(null);
  const cards = [...WALLS[wall], ...WALLS[wall]];

  /** Ease from the given speed (1 = resting drift) back to the drift. */
  const settle = (from: number) => {
    const s = spin.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    let rate = from;
    const step = () => {
      rate += (1 - rate) * 0.045;
      const done = Math.abs(rate - 1) < 0.02;
      s.anim.playbackRate = done ? 1 : rate;
      if (!done) s.raf = requestAnimationFrame(step);
    };
    step();
  };

  useEffect(() => {
    // The turn itself is a CSS animation (off with reduced motion), so it stays smooth on its own.
    const anim = ring.current?.getAnimations()[0];
    if (!anim) return;
    const ms = Number(anim.effect!.getComputedTiming().duration);
    anim.currentTime = ms * 1000; // room to be dragged backwards
    const s = { anim, ms, raf: 0, x: 0, at: 0, speed: 0, held: false };
    spin.current = s;
    settle(22);
    return () => {
      cancelAnimationFrame(s.raf);
      spin.current = null;
    };
  }, []);

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s || e.button !== 0) return;
    cancelAnimationFrame(s.raf);
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(s, { x: e.clientX, at: e.timeStamp, speed: 0, held: true });
    s.anim.playbackRate = 0;
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s?.held) return;
    const moved = ((s.x - e.clientX) * DEG_PER_PX * s.ms) / 360;
    s.anim.currentTime = Number(s.anim.currentTime) + moved;
    s.speed = moved / Math.max(8, e.timeStamp - s.at);
    s.x = e.clientX;
    s.at = e.timeStamp;
  };
  const release = (e: PointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s?.held) return;
    s.held = false;
    // Held still before letting go: no throw.
    const speed = e.timeStamp - s.at > 80 ? 0 : s.speed;
    settle(Math.max(-40, Math.min(40, speed)));
  };

  const isLongTitle = `${title}${accent ? ` ${accent}` : ""}`.length > 28;

  return (
    <section className="wall-hero">
      <div className={`wall-copy animate-lp-rise${isLongTitle ? " wall-copy-long" : ""}`}>
        <h1 data-cms-entry={cms ? "title" : undefined}>
          {title}
          {accent && <> <span>{accent}</span></>}
        </h1>
        <p data-cms-entry={cms ? "summary" : undefined}>{lead}</p>
        <Btn href={ctaHref} className="w-fit">{cta}</Btn>
      </div>
      <div
        className="wall-stage"
        aria-hidden="true"
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className="wall-ring" ref={ring}>
          {cards.map((card, i) => (
            <div key={i} className="wall-card" style={{ "--i": i } as CSSProperties}>
              <Card card={card} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
