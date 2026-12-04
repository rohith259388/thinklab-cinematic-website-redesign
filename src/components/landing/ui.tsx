'use client';

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import Link from "next/link";
import { TESTIMONIALS } from "@/lib/content";
import { LANDING_PAGES, type LandingKey } from "@/lib/landing-pages";
import "./landing.css";

function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "article" | "li" | "span";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const style: CSSProperties = { transitionDelay: `${delay}ms` };
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} style={style} className={cn("lp-reveal", inView && "is-in", className)}>
      {children}
    </Tag>
  );
}

export function Eyebrow({ children, className, dot = true }: { children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <p className={cn("inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.28em]", className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-lp-lav" />}
      {children}
    </p>
  );
}

export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn("h-4 w-4", className)} aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type BtnVariant = "lav" | "dark" | "light" | "ghost-light" | "ghost-dark";

export function Btn({
  children,
  href = "#contact",
  variant = "lav",
  className,
  arrow = true,
}: {
  children: ReactNode;
  href?: string;
  variant?: BtnVariant;
  className?: string;
  arrow?: boolean;
}) {
  const styles: Record<BtnVariant, string> = {
    lav: "bg-lp-lav text-lp-ink hover:bg-white",
    dark: "bg-lp-ink text-lp-cream hover:bg-lp-ink-3",
    light: "bg-lp-cream text-lp-ink hover:bg-lp-lav",
    "ghost-light": "border border-lp-cream/25 text-lp-cream hover:border-lp-lav hover:text-lp-lav",
    "ghost-dark": "border border-lp-ink/20 text-lp-ink hover:border-lp-ink hover:bg-lp-ink hover:text-lp-cream",
  };
  const cls = cn(
    "group inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-bold tracking-wide transition-all duration-300",
    styles[variant],
    className
  );
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={cls}>
        {children}
        {arrow && <Arrow className="transition-transform duration-300 group-hover:translate-x-1" />}
      </Link>
    );
  }
  return (
    <a href={href} className={cls}>
      {children}
      {arrow && <Arrow className="transition-transform duration-300 group-hover:translate-x-1" />}
    </a>
  );
}

export type QA = { q: string; a: string };

export function FAQ({
  items,
  tone = "light",
  icons = false,
}: {
  items: QA[];
  tone?: "light" | "dark";
  icons?: boolean;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const dark = tone === "dark";
  return (
    <div className={cn("border-t", dark ? "border-lp-cream/15" : "border-lp-ink/15")}>
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={it.q} className={cn("border-b", dark ? "border-lp-cream/15" : "border-lp-ink/15")}>
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center gap-6 py-7 text-left md:py-8"
              aria-expanded={isOpen}
            >
              {icons && (
                <span
                  className={cn(
                    "hidden h-10 w-10 shrink-0 place-items-center rounded-full border text-xs font-bold sm:grid",
                    dark ? "border-lp-cream/20 text-lp-lav" : "border-lp-ink/20 text-lp-ink"
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}
              <span className={cn("flex-1 text-lg font-bold tracking-tight md:text-2xl", dark ? "text-lp-cream" : "text-lp-ink")}>
                {it.q}
              </span>
              <span
                className={cn(
                  "relative grid h-10 w-10 shrink-0 place-items-center rounded-full transition-all duration-300",
                  isOpen ? "bg-lp-lav text-lp-ink" : dark ? "bg-lp-cream/10 text-lp-cream" : "bg-lp-ink/5 text-lp-ink"
                )}
              >
                <span className="absolute h-[1.5px] w-3.5 bg-current" />
                <span
                  className={cn("absolute h-3.5 w-[1.5px] bg-current transition-transform duration-300", isOpen && "rotate-90 opacity-0")}
                />
              </span>
            </button>
            <div
              className={cn(
                "grid transition-all duration-500 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p
                  className={cn(
                    "max-w-2xl pb-8 text-base leading-relaxed md:text-lg",
                    icons && "sm:pl-16",
                    dark ? "text-lp-cream/65" : "text-lp-ink/65"
                  )}
                >
                  {it.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function landingTestimonial(index = 0) {
  const item = TESTIMONIALS[index % TESTIMONIALS.length];
  return {
    quote: item.quote,
    name: item.name,
    role: `${item.role}, ${item.company}`,
    initials: initialsOf(item.name),
    note: "Verified client review",
  };
}

export const TESTIMONIAL = landingTestimonial(0);

export function PlaceholderTag({ className, children = "Sample project · replace with client work" }: { className?: string; children?: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]", className)}>
      <span className="h-1 w-1 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function NextService({ current }: { current: LandingKey }) {
  const idx = LANDING_PAGES.findIndex((r) => r.key === current);
  const next = LANDING_PAGES[(idx + 1) % LANDING_PAGES.length];
  return (
    <Link href={next.href} className="lp-next-service group block border-t border-lp-cream/10 bg-lp-ink">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between md:px-10 md:py-20">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-lp-cream/40">
            Next service — 0{((idx + 1) % LANDING_PAGES.length) + 1}
          </p>
          <p className="mt-4 text-5xl font-black tracking-[-0.04em] text-lp-cream transition-colors duration-500 group-hover:text-lp-lav md:text-7xl">
            {next.label}
          </p>
        </div>
        <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-lp-cream/20 text-lp-cream transition-all duration-500 group-hover:-rotate-45 group-hover:border-lp-lav group-hover:bg-lp-lav group-hover:text-lp-ink">
          <Arrow className="h-6 w-6" />
        </span>
      </div>
    </Link>
  );
}
