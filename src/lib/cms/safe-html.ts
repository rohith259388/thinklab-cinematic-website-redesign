import { sanitizeArticleHtml } from './sanitize';

/**
 * An entry with its article HTML sanitized, for passing to the client DetailPage.
 * Sanitizing here (on the server, once per page render; pages are cached) keeps
 * sanitize-html and its PostCSS/Node polyfills, ~68 KB gzipped, out of every visitor's
 * JavaScript. Admin Studio's live preview, whose HTML arrives in the browser, loads the
 * sanitizer on demand instead (see DetailPage).
 */
export function withSafeHtml<T extends object>(entry: T): T {
  const html = (entry as { html?: unknown }).html;
  return typeof html === 'string' && html.trim() ? { ...entry, html: sanitizeArticleHtml(html) } : entry;
}
