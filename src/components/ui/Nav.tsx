'use client';

import { CmsText, CmsLink, useCanvasContent } from '@/components/cms/Canvas';
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, ChevronDown, Plus, X } from 'lucide-react';
import { NAV, BRAND, SERVICES } from '@/lib/content';
import LiquidGlass from '@/components/ui/LiquidGlass';

/** Relative luminance (0–1) of an `rgb()/rgba()` colour, or null if mostly transparent. */
function luminance(color: string): number | null {
  const m = color.match(/[\d.]+/g);
  if (!m || m.length < 3) return null;
  const [r, g, b, a = '1'] = m;
  if (parseFloat(a) < 0.5) return null;
  const lin = (v: string) => {
    const c = parseFloat(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Is the page surface directly behind the header light? Samples the element
 * stack at three points along the header and reads the first opaque
 * background colour (sections marked [data-light-surface] always count as light).
 */
function isLightBehind(header: HTMLElement | null): boolean {
  if (!header) return false;
  const box = header.getBoundingClientRect();
  const y = Math.max(1, box.top + box.height / 2);
  // Logo, centre and action buttons; the majority decides.
  const points = [box.left + 60, box.left + box.width / 2, box.right - 60];
  let votes = 0;
  for (const x of points) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (header.contains(el)) continue;
      if (el.closest('[data-light-surface]')) { votes++; break; }
      const lum = luminance(getComputedStyle(el).backgroundColor);
      if (lum === null) continue;
      if (lum > 0.45) votes++;
      break;
    }
  }
  return votes >= 2;
}

export default function Nav() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [light, setLight] = useState(false);
  const { menu, global } = useCanvasContent();
  const [open, setOpen] = useState(false);
  // Phone menu: the services list is a dropdown under "Services", closed by default.
  const [subOpen, setSubOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const barLinks = useRef<HTMLDivElement>(null);
  const underline = useRef<HTMLSpanElement>(null);
  // Services dropdown on the desktop bar. Remembering the page it was opened on closes it
  // on any navigation (link, back button) without an effect.
  const [dropAt, setDropAt] = useState<string | null>(null);
  const drop = dropAt === pathname;
  const [dropSeen, setDropSeen] = useState(false);
  const setDrop = (open: boolean) => {
    setDropAt(open ? pathname : null);
    if (open) setDropSeen(true);
  };

  // Desktop bar: Home is the logo and Contact is "Let's talk", so the bar
  // carries the rest plus any pages added to the menu from the CMS.
  const desktopLinks = [
    ...NAV.map((item, i) => ({
      href: item.href,
      label: global?.fields[`nav.${i}.label`] ?? item.label,
      field: `nav.${i}` as string | null,
    })).filter((l) => l.href !== '/' && l.href !== '/contact'),
    ...(menu ?? []).map((item) => ({ href: item.href, label: item.title, field: null as string | null })),
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  /** Glide the underline to `el`, else back to the current page's link (or fade out). */
  const moveUnderline = useCallback((el?: HTMLElement | null) => {
    const line = underline.current;
    const wrap = barLinks.current;
    if (!line || !wrap) return;
    const target = el ?? wrap.querySelector<HTMLElement>('a.bar-link[aria-current="page"]');
    if (!target || !wrap.offsetWidth) {
      line.style.opacity = '0';
      return;
    }
    const label = target.querySelector<HTMLElement>('.bar-link-text') ?? target;
    line.style.opacity = '1';
    line.style.width = `${label.offsetWidth}px`;
    // Measured from the boxes, not offsetLeft: the Services link sits inside its dropdown wrapper.
    const x = label.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
    line.style.transform = `translate3d(${x}px, 0, 0)`;
  }, []);

  useLayoutEffect(() => {
    moveUnderline();
    const onResize = () => moveUnderline();
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pathname, moveUnderline]);


  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      // Hide while scrolling down, reveal on any scroll back up (ignore tiny jitter).
      if (y < 80) setHidden(false);
      else if (delta > 4) setHidden(true);
      else if (delta < -4) setHidden(false);
      if (Math.abs(delta) > 4 || y < 80) lastY = y;
      setLight(isLightBehind(header.current));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    // Re-check the moment the page content changes (route streamed in, loader
    // swapped for the page, lazy sections mounted) instead of waiting for a scroll.
    const main = document.getElementById('main');
    const observer = new MutationObserver(onScroll);
    if (main) observer.observe(main, { childList: true, subtree: true });
    // Safety net for late layout shifts (fonts, images) that don't touch the DOM tree.
    const settle = window.setTimeout(onScroll, 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.clearTimeout(settle);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const el = dialog.current;
    el?.showModal();
    const returnFocus = toggle.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el?.close();
      document.body.style.overflow = previous;
      returnFocus?.focus();
    };
  }, [open]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <LiquidGlass target={header} />
      <header ref={header} className={`site-header${hidden && !open ? ' is-hidden' : ''}${light ? ' header-light' : ''}`}>
        <Link href="/" className="wordmark flex items-center" aria-label="Thinklab — Home">
          {/* Thinklab Digital Solutions Brand Logo (adaptive dark/light) */}
          <div className="relative h-9 sm:h-10 w-auto flex items-center">
            {/* Black logo on light backgrounds — only shown once client JS detects a
                light section behind the header, so it isn't the LCP candidate. */}
            <Image
              src="/images/thinklab-logo-black.png"
              alt="Thinklab Digital Solutions"
              width={1000}
              height={311}
              sizes="120px"
              className="h-8 sm:h-9 w-auto object-contain hidden [.header-light_&]:block"
            />
            {/* White logo on dark backgrounds — the server-rendered default (light
                state starts false), so this is what's visible at first paint on dark pages.
                Loaded eagerly but not preloaded: on light pages (reviews, services, contact)
                it's hidden at once, and a preload there is wasted (Chrome warns about it). */}
            <Image
              src="/images/thinklab-logo-white.png"
              alt="Thinklab Digital Solutions"
              width={913}
              height={292}
              loading="eager"
              sizes="120px"
              className="h-8 sm:h-9 w-auto object-contain block [.header-light_&]:hidden"
            />
          </div>
        </Link>
        <nav className="bar-links" aria-label="Main navigation">
          <div ref={barLinks} className="bar-links-inner" onMouseLeave={() => moveUnderline()}>
            {desktopLinks.map((l) => {
              const shared = {
                className: 'bar-link',
                'aria-current': isActive(l.href) ? ('page' as const) : undefined,
                onMouseEnter: (e: React.MouseEvent<HTMLAnchorElement>) => moveUnderline(e.currentTarget),
                onFocus: (e: React.FocusEvent<HTMLAnchorElement>) => moveUnderline(e.currentTarget),
                onBlur: () => moveUnderline(),
              };
              const text = (
                <span className="bar-link-text">
                  {l.field ? <CmsText global field={`${l.field}.label`}>{l.label}</CmsText> : l.label}
                </span>
              );
              const services = l.href === '/services';
              const link = l.field ? (
                <CmsLink key={l.href} global field={l.field} href={l.href} {...shared}>{text}{services && <ChevronDown size={14} className="bar-link-caret" aria-hidden="true" />}</CmsLink>
              ) : (
                <Link key={l.href} href={l.href} {...shared}>{text}</Link>
              );
              if (!services) return link;
              return (
                <div
                  key={l.href}
                  className={`bar-drop${drop ? ' is-open' : ''}`}
                  onMouseEnter={() => setDrop(true)}
                  onMouseLeave={() => setDrop(false)}
                  onFocus={() => setDrop(true)}
                  onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrop(false); }}
                  onKeyDown={(e) => { if (e.key === 'Escape') setDrop(false); }}
                >
                  {link}
                  <div className="bar-drop-panel" aria-label="Services">
                    <div className="bar-drop-cards">
                      {SERVICES.map((s) => (
                        <Link
                          key={s.id}
                          href={`/services/${s.id}`}
                          className="bar-drop-card"
                          aria-current={pathname === `/services/${s.id}` ? 'page' : undefined}
                          onClick={() => setDrop(false)}
                        >
                          <span className="bar-drop-thumb">
                            {/* Loaded when the menu is first opened, so a closed menu costs nothing. */}
                            {dropSeen && <Image src={s.image} alt="" width={1600} height={1200} sizes="128px" />}
                          </span>
                          <span>
                            <strong>{s.title}</strong>
                            <small>{s.tagline}</small>
                          </span>
                        </Link>
                      ))}
                      <Link href="/contact" className="bar-drop-card bar-drop-card--help" onClick={() => setDrop(false)}>
                        <span className="bar-drop-thumb"><ArrowUpRight size={24} aria-hidden="true" /></span>
                        <span>
                          <strong>Book a strategy call</strong>
                          <small>Not sure where to start?</small>
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
            <span ref={underline} className="bar-underline" aria-hidden="true" />
          </div>
        </nav>
        <div className="nav-actions">
          <CmsLink global field="header.cta" href="/contact" className="nav-contact">
            <CmsText global field="header.cta">Let’s talk</CmsText> <ArrowUpRight size={16} />
          </CmsLink>
          <button ref={toggle} onClick={() => setOpen(true)} className="menu-toggle" aria-label="Open menu" aria-expanded={open} aria-controls="site-menu">Menu <span className="menu-dots"><i /><i /></span></button>
        </div>
      </header>
      <dialog ref={dialog} id="site-menu" aria-label="Site navigation" className="menu-dialog" style={{ '--menu-count': NAV.length + (menu?.length ?? 0) } as CSSProperties} onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
        <div className="menu-top">
          <Link href="/" className="wordmark flex items-center" onClick={() => setOpen(false)} aria-label="Thinklab — Home">
            <Image
              src="/images/thinklab-logo-black.png"
              alt="Thinklab Digital Solutions"
              width={1000}
              height={311}
              sizes="120px"
              className="h-8 sm:h-9 w-auto object-contain"
            />
          </Link>
          <button className="menu-toggle" onClick={() => setOpen(false)} aria-label="Close menu">Close <X size={19} /></button>
        </div>
        <div className="menu-body">
          <div className="menu-note">
            <Plus size={32} />
            <p>
              <CmsText global field="menu.note">
                A little curiosity.<br />A whole new possibility.
              </CmsText>
            </p>
          </div>
          <nav aria-label="Main navigation">{NAV.map((item, i) => <Fragment key={item.href}><div className="menu-row"><CmsLink global field={`nav.${i}`} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} onClick={() => setOpen(false)} style={{ animationDelay: `${i * 45}ms` }}><span className="micro-label">0{i + 1}</span><span><CmsText global field={`nav.${i}.label`}>{item.label}</CmsText></span><ArrowUpRight /></CmsLink>{item.href === '/services' && <button type="button" className="menu-sub-toggle" aria-expanded={subOpen} aria-controls="menu-sub-services" aria-label={subOpen ? 'Hide services' : 'Show services'} onClick={() => setSubOpen((v) => !v)} style={{ animationDelay: `${i * 45}ms` }}><ChevronDown size={18} aria-hidden="true" /></button>}</div>{item.href === '/services' && <div id="menu-sub-services" className={`menu-sub${subOpen ? ' is-open' : ''}`} style={{ animationDelay: `${i * 45 + 20}ms` }}><div className="menu-sub-inner">{SERVICES.map((s) => <Link key={s.id} href={`/services/${s.id}`} className="menu-sub-link" aria-current={pathname === `/services/${s.id}` ? 'page' : undefined} tabIndex={subOpen ? undefined : -1} onClick={() => setOpen(false)}>{s.title}</Link>)}</div></div>}</Fragment>)}{(menu ?? []).map((item, j) => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} onClick={() => setOpen(false)} style={{ animationDelay: `${(NAV.length + j) * 45}ms` }}><span className="micro-label">{String(NAV.length + j + 1).padStart(2, '0')}</span><span>{item.title}</span><ArrowUpRight /></Link>)}</nav>
        </div>
        <div className="menu-bottom">
          <span><CmsText global field="menu.bottom">GOOD THINGS BEGIN WITH A CONVERSATION.</CmsText></span>
          {BRAND.phones.map(p => <a key={p.href} href={p.href}>{p.label} <span>{p.region}</span></a>)}
        </div>
      </dialog>
    </>
  );
}
