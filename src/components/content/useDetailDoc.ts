'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCanvasContent } from '@/components/cms/Canvas';
import { faqJsonLd, structureEntry } from './RichContent';
import type { LiveEntry } from '@/lib/live';
import type { ArticleFaqData } from '@/lib/cms/schema';

type Block = LiveEntry['blocks'][number] & { i: number };

/**
 * Shared document logic for the article and job templates (same rules as DetailPage):
 * merges the CMS live preview, drops the summary repeated in the body, structures the
 * copy for RichContent, and loads the HTML sanitizer only while editing.
 *
 * `omit` removes extra blocks from the body (e.g. job facts shown in the header);
 * each block keeps its original index `i`, so CMS click-to-edit paths still match.
 */
export function useDetailDoc(original: LiveEntry, omit?: (b: Block) => boolean) {
  const canvas = useCanvasContent();
  const entry: LiveEntry = canvas.previewId && canvas.page ? { ...original, ...(canvas.page as Partial<LiveEntry>) } : original;
  const editing = Boolean(canvas.previewId);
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

  const [sanitize, setSanitize] = useState<((h: string) => string) | null>(null);
  useEffect(() => {
    if (!editing) return;
    let live = true;
    import('@/lib/cms/sanitize').then((m) => live && setSanitize(() => m.sanitizeArticleHtml));
    return () => {
      live = false;
    };
  }, [editing]);

  const doc = useMemo(
    () => (editing ? structureEntry(blocks, sanitize ? html : undefined, sanitize ?? undefined) : structureEntry(blocks, html)),
    [blocks, html, editing, sanitize],
  );

  const faq = 'faq' in entry ? ((entry as { faq?: ArticleFaqData }).faq ?? undefined) : undefined;
  const faqItems = (faq?.items ?? []).filter((it) => it.title.trim() && it.body.trim());
  const faqData = faqJsonLd(faqItems.length ? [...blocks, { type: 'faqs', text: faq!.heading, items: faqItems }] : blocks);
  const altText = 'alt' in entry && typeof (entry as { alt?: unknown }).alt === 'string' ? (entry as { alt: string }).alt : entry.title;

  // Reading time from the words actually on the page (~200 words a minute).
  const words = entry.blocks.reduce((n, b) => n + (b.text ? b.text.split(/\s+/).length : 0), 0) + (html ? html.replace(/<[^>]+>/g, ' ').split(/\s+/).length : 0);
  const minutes = Math.max(2, Math.round(words / 200));

  return { entry, editing, html, blocks, doc, toc: doc.toc.length >= 3 ? doc.toc : [], faq, faqData, altText, minutes };
}

/** Reveal the structured blocks as they scroll in (skipped while editing or with reduced motion). */
export const REVEAL_SELECTOR =
  '.rx-cards > *, .rx-prose-card, .rx-stats > *, .rx-steps > li, .rx-quotes > *, .rx-checklist, .rx-facts, .rx-note, .rx-callout, .rx-heading--num';
