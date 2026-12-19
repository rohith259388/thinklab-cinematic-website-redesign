'use client';

import Link from 'next/link';
import { useMemo, useRef } from 'react';
import { ArrowLeft, ArrowUpRight, Mail } from 'lucide-react';
import StageSetter from '@/components/experience/StageSetter';
import { GalleryBackLink } from '@/components/transition/ProjectTransition';
import { PrimaryButton, SecondaryButton } from '@/components/ui/SiteButton';
import CareerApplyForm from '@/components/ui/CareerApplyForm';
import { BRAND, CAREERS_OPEN } from '@/lib/content';
import type { LiveEntry } from '@/lib/live';
import RichContent from './RichContent';
import { useDetailDoc } from './useDetailDoc';
import { ReadingProgress, ShareRow, useBlockReveal } from './ReadKit';

export type OtherRole = { title: string; href: string; meta?: string };

/** "Job Type: Full Time", "Location: Hyderabad, …", "Salary: …" lines become the role's key facts. */
const FACT = /^([A-Z][A-Za-z /&-]{1,28}):\s*(.{1,90})$/;
const isFact = (b: { type: string; text: string }) => (b.type === 'p' || b.type === 'li') && FACT.test(b.text.trim());
/** A short first line without a full stop is the team / department ("Marketing and Outreach"). */
const isDepartment = (b: { type: string; text: string; i: number }) =>
  b.i === 0 && b.type === 'p' && b.text.trim().length > 0 && b.text.trim().length <= 40 && !/[.!?]$/.test(b.text.trim());
const omit = (b: { type: string; text: string; i: number }) => isFact(b) || isDepartment(b);

/**
 * Careers role, in the homepage theme: a dark header with the role, its key facts and
 * the apply call; on the paper panel the description beside a sticky "Role at a glance"
 * card; then the application form on a dark panel, and other open roles.
 */
export default function JobTemplate({ entry: original, others = [] }: { entry: LiveEntry; others?: OtherRole[] }) {
  const { entry, editing, html, doc } = useDetailDoc(original, omit);
  const paper = useRef<HTMLDivElement>(null);
  useBlockReveal(paper, [entry.slug, doc], editing);

  const { facts, department } = useMemo(() => {
    const facts = entry.blocks
      .map((b) => b.text.trim().match(FACT))
      .filter((m): m is RegExpMatchArray => Boolean(m))
      .slice(0, 6)
      .map((m) => ({ label: m[1].trim(), value: m[2].trim() }));
    const first = entry.blocks[0];
    const department = first && isDepartment({ ...first, i: 0 }) ? first.text.trim() : '';
    return { facts, department };
  }, [entry.blocks]);

  return (
    <>
      <StageSetter page="about" />
      <ReadingProgress target={paper} />

      <header className="art-hero job-hero">
        <GalleryBackLink href="/careers" className="art-back">
          <ArrowLeft size={15} /> Careers
        </GalleryBackLink>
        <div className="art-meta">
          <span className={`art-chip job-chip${CAREERS_OPEN ? '' : ' is-closed'}`}>
            <span className="status-dot" /> {CAREERS_OPEN ? 'We’re hiring' : 'Applications closed'}
          </span>
          {department && <span>{department}</span>}
          {entry.date && <span>Posted {entry.date}</span>}
        </div>
        <h1 data-cms-entry="title">{entry.title}</h1>
        <p data-cms-entry="summary" className="art-deck">
          {entry.summary}
        </p>

        {facts.length > 0 && (
          <dl className="job-facts">
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="job-actions">
          {CAREERS_OPEN ? (
            <PrimaryButton href="#apply">
              Apply for this role
            </PrimaryButton>
          ) : (
            <PrimaryButton type="button" disabled>
              Applications closed
            </PrimaryButton>
          )}
          <ShareRow title={`${entry.title} at ${BRAND.name}`} />
        </div>
      </header>

      <div ref={paper} className="studio-content read-paper job-paper">
        <div className="job-layout">
          <article className="art-body job-body">
            <RichContent doc={doc} editable={editing} html={html} />
          </article>

          <aside className="job-aside">
            <div className="job-card">
              <span className="micro-label">Role at a glance</span>
              <strong className="job-card-title">{entry.title}</strong>
              {facts.length > 0 && (
                <dl>
                  {facts.map((f) => (
                    <div key={f.label}>
                      <dt>{f.label}</dt>
                      <dd>{f.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {CAREERS_OPEN ? (
                <SecondaryButton href="#apply" className="mt-4 w-full">
                  Apply now
                </SecondaryButton>
              ) : (
                <SecondaryButton type="button" disabled className="mt-4 w-full">
                  Applications closed
                </SecondaryButton>
              )}
              <a href={`mailto:${BRAND.email}?subject=${encodeURIComponent(`Question about: ${entry.title}`)}`} className="job-card-mail">
                <Mail size={14} /> Questions? Email us
              </a>
            </div>
          </aside>
        </div>

        <section id={CAREERS_OPEN ? undefined : 'apply'} className="job-apply" aria-label={CAREERS_OPEN ? 'Apply for this role' : 'Applications closed'}>
          <div className="job-apply-intro">
            <span className="micro-label">{CAREERS_OPEN ? 'Application' : 'Status'}</span>
            {CAREERS_OPEN ? (
              <>
                <h2>
                  Apply for
                  <br />
                  <span>{entry.title}.</span>
                </h2>
                <p>Share a few details and your CV. The team will get back to you about next steps.</p>
              </>
            ) : (
              <>
                <h2>
                  Applications
                  <br />
                  <span>are closed.</span>
                </h2>
                <p>This role is currently inactive and we are not accepting applications right now.</p>
              </>
            )}
          </div>
          <div className="job-apply-form">
            {CAREERS_OPEN ? (
              <CareerApplyForm role={entry.title} roleSlug={entry.slug} />
            ) : (
              <div className="job-closed-box glass">
                <span className="micro-label">Inactive role</span>
                <h3>{entry.title}</h3>
                <p>We are not reviewing new applications for this position at the moment. Please check back later for future openings.</p>
              </div>
            )}
          </div>
        </section>

        {others.length > 0 && (
          <nav className="art-more" aria-label={CAREERS_OPEN ? 'Other open roles' : 'Other roles'}>
            <div className="art-more-head">
              <h2>
                {CAREERS_OPEN ? (
                  <>Other open <span className="muted">roles.</span></>
                ) : (
                  <>Other <span className="muted">roles.</span></>
                )}
              </h2>
              <SecondaryButton href="/careers">
                All roles
              </SecondaryButton>
            </div>
            <ul>
              {others.map((r, n) => (
                <li key={r.href}>
                  <Link href={r.href}>
                    <span className="art-more-num">{String(n + 1).padStart(2, '0')}</span>
                    <span className="art-more-title">
                      {r.title}
                      {r.meta && <small>{r.meta}</small>}
                    </span>
                    <ArrowUpRight size={22} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </>
  );
}
