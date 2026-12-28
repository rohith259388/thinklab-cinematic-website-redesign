'use client';

import { useMemo } from 'react';
import { faqJsonLd, structureEntry } from './RichContent';
import type { LiveEntry } from '@/lib/live';
import type { ArticleFaqData } from '@/lib/cms/schema';

type Block = LiveEntry['blocks'][number] & { i: number };

/**
 * Shared document logic for the article and job templates (same rules as DetailPage): drops
 * the summary repeated in the body and structures the copy for RichContent.
 *
 * `omit` removes extra blocks from the body (e.g. job facts shown in the header).
 */
export function useDetailDoc(entry: LiveEntry, omit?: (b: Block) => boolean) {
  const html = 'html' in entry ? ((entry as { html?: string }).html ?? undefined) : undefined;

  const blocks = useMemo(
    () =>
      entry.blocks
        .map((b, i) => ({ ...b, i }))
        .filter((b) => !['p', 'h2', 'h3', 'h4', 'h5'].includes(b.type) || (b.text !== entry.summary && b.text !== 'Visit our events page'))
        .filter((b) => !omit?.(b)),
    // `omit` is a pure function of the block; callers define it at module scope.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entry.blocks, entry.summary],
  );

  const doc = useMemo(() => structureEntry(blocks, html), [blocks, html]);

  const faq = 'faq' in entry ? ((entry as { faq?: ArticleFaqData }).faq ?? undefined) : undefined;
  const faqItems = (faq?.items ?? []).filter((it) => it.title.trim() && it.body.trim());
  const faqData = faqJsonLd(faqItems.length ? [...blocks, { type: 'faqs', text: faq!.heading, items: faqItems }] : blocks);
  const altText = 'alt' in entry && typeof (entry as { alt?: unknown }).alt === 'string' ? (entry as { alt: string }).alt : entry.title;

  // Reading time from the words actually on the page (~200 words a minute).
  const words = entry.blocks.reduce((n, b) => n + (b.text ? b.text.split(/\s+/).length : 0), 0) + (html ? html.replace(/<[^>]+>/g, ' ').split(/\s+/).length : 0);
  const minutes = Math.max(2, Math.round(words / 200));

  return { entry, html, blocks, doc, toc: doc.toc.length >= 3 ? doc.toc : [], faq, faqData, altText, minutes };
}

/** Reveal the structured blocks as they scroll in. */
export const REVEAL_SELECTOR =
  '.rx-cards > *, .rx-prose-card, .rx-stats > *, .rx-steps > li, .rx-quotes > *, .rx-checklist, .rx-facts, .rx-note, .rx-callout, .rx-heading--num';
