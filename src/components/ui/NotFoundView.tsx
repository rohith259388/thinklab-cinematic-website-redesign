import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Compass } from 'lucide-react';

export default function NotFoundView({ standalone = false }: { standalone?: boolean }) {
  return (
    <section className="relative min-h-[88vh] w-full overflow-hidden bg-[#050505] text-[#fcfcf7] flex items-center justify-center px-6 py-28">
      {/* Blueprint grid backdrop matching ThinkLab design language */}
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-75" aria-hidden="true" />

      {/* Ambient violet glow */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(78vw,680px)] h-[min(78vw,680px)] rounded-full blur-[110px] opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(126,111,240,0.65) 0%, rgba(42,17,112,0.35) 55%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      {standalone && (
        <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-6 md:px-12 py-6">
          <Link href="/" aria-label="Thinklab — Home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/thinklab-logo-white.png"
              alt="Thinklab Digital Solutions"
              width={913}
              height={292}
              // This view is pre-rendered as every page's not-found fallback; a non-lazy <img>
              // in a server component makes React preload it on every page (49 KB, high priority).
              loading="lazy"
              decoding="async"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full bg-white text-[#12101a] px-4 py-2 text-xs font-mono uppercase tracking-[0.12em] font-medium hover:bg-[#c5b0ff] transition-colors"
          >
            Let’s talk <ArrowUpRight size={14} />
          </Link>
        </header>
      )}

      <div className="relative z-10 max-w-3xl w-full text-center flex flex-col items-center">
        {/* Hanging Thinklab Bulb Motif */}
        <div className="mb-6 flex flex-col items-center" aria-hidden="true">
          <span className="block w-px h-12 bg-gradient-to-b from-transparent via-white/40 to-[#a280ff]" />
          <span className="mt-1 inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#a280ff]/45 bg-[#16102b] shadow-[0_0_32px_rgba(126,111,240,0.45)]">
            <Compass size={20} className="text-[#c5b0ff]" />
          </span>
        </div>

        <p className="font-mono text-[length:max(var(--fs-floor),11px)] uppercase tracking-[0.28em] text-[#c5b0ff] mb-4">
          404 · Page Not Found
        </p>

        <h1 className="text-[clamp(64px,14vw,150px)] font-light leading-[0.88] tracking-[-0.06em] text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/30 select-none">
          404
        </h1>

        <h2 className="mt-5 text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-white">
          This URL wandered off the grid.
        </h2>

        <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#a8a4b8]">
          The page you are looking for may have been moved, renamed, or no longer exists.
          Explore our latest projects and insights below, or head back to the studio home.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-full bg-[#7e6ff0] hover:bg-[#9587ff] text-white px-6 py-3 text-xs font-mono uppercase tracking-[0.14em] font-medium shadow-[0_12px_32px_-8px_rgba(126,111,240,0.65)] transition-all"
          >
            <ArrowLeft size={15} />
            Back to Home
          </Link>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#c5b0ff]/60 text-white px-5 py-3 text-xs font-mono uppercase tracking-[0.14em] transition-all"
          >
            Projects <ArrowUpRight size={14} />
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#c5b0ff]/60 text-white px-5 py-3 text-xs font-mono uppercase tracking-[0.14em] transition-all"
          >
            Insights <ArrowUpRight size={14} />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#c5b0ff]/60 text-white px-5 py-3 text-xs font-mono uppercase tracking-[0.14em] transition-all"
          >
            Contact Us <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
