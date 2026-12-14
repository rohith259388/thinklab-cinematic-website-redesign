/**
 * Markdown as AI writing tools copy it ("**bold**", "[text](link)", "## Heading", "- item"),
 * turned into the HTML the article editor works with. Dependency-free: it also runs when an
 * article is rendered, to repair posts saved with the raw symbols in them.
 */

const BLOCK = 'p|li|ul|ol|h[1-6]|div|blockquote|figure';
const SAFE_LINK = /^(?:https?:\/\/|mailto:|tel:|\/(?!\/))/i;

/** A web address a link can go to, tidied up; '' for placeholders such as "#". */
export function linkTarget(raw: string): string {
  let href = raw.trim();
  if (/^www\./i.test(href)) href = `https://${href}`;
  // Google Docs wraps links in a redirect.
  const wrapped = href.match(/^https?:\/\/(?:www\.)?google\.com\/url\?(?:.*&(?:amp;)?)?q=([^&]+)/i);
  if (wrapped) {
    try {
      href = decodeURIComponent(wrapped[1]);
    } catch {
      /* keep the redirect */
    }
  }
  return SAFE_LINK.test(href) ? href : '';
}

/**
 * Bold and links written as Markdown inside (already safe) HTML. Links without an address keep
 * their words; `onLost` hears about each one.
 */
export function inlineMarkdown(html: string, onLost?: (text: string) => void): string {
  return html
    .replace(
      // The address may already have been auto-linked: [text](<a href="…">…</a>)
      /\[([^\]\n]+)\]\(\s*(?:<a\b[^>]*?\bhref="([^"]*)"[^>]*>[^<]*<\/a>|([^)\s"<>]*))(?:\s+(?:"|&quot;)[^)]*)?\s*\)/g,
      (_, label: string, linked?: string, bare?: string) => {
        const href = linkTarget(linked ?? bare ?? '');
        if (href) return `<a href="${href}">${label}</a>`;
        onLost?.(label.replace(/<[^>]+>|\*\*/g, ''));
        return label;
      },
    )
    .replace(new RegExp(`\\*\\*(?=\\S)((?:(?!\\*\\*|</?(?:${BLOCK})\\b)[\\s\\S])+?)\\*\\*`, 'g'), '<strong>$1</strong>');
}

const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Does plain text use Markdown (rather than just containing a stray symbol)? */
export const hasMarkdown = (text: string) =>
  /^#{1,6}\s+\S/m.test(text) || /\*\*[^*\n]+\*\*/.test(text) || /\[[^\]\n]+\]\([^)\n]*\)/.test(text) || /^\s*[-*+•]\s+\S/m.test(text);

const BULLET = /^\s*[-*+•]\s+(.*)$/;
const NUMBER = /^\s*\d{1,3}[.)]\s+(.*)$/;

export function markdownToHtml(text: string, onLost?: (text: string) => void): string {
  const lines = text.replace(/\r\n?/g, '\n').trim().split('\n');
  // Without any blank lines, every line is its own paragraph (how Word copies plain text).
  const spaced = lines.some((l) => !l.trim());
  const inline = (s: string) =>
    inlineMarkdown(escapeText(s.trim()), onLost).replace(/(^|[^*\w])\*([^\s*](?:[^*<\n]*[^\s*])?)\*(?![*\w])/g, '$1<em>$2</em>');
  const out: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push(spaced ? `<p>${para.map(inline).join('<br>')}</p>` : para.map((l) => `<p>${inline(l)}</p>`).join(''));
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      flush();
      continue;
    }
    const head = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (head) {
      flush();
      out.push(`<h${head[1].length}>${inline(head[2])}</h${head[1].length}>`);
      continue;
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      flush();
      out.push('<hr>');
      continue;
    }
    if (/^\s*>/.test(line)) {
      flush();
      const quote = [line];
      while (/^\s*>/.test(lines[i + 1] ?? '')) quote.push(lines[++i]);
      out.push(`<blockquote><p>${quote.map((q) => inline(q.replace(/^\s*>\s?/, ''))).join('<br>')}</p></blockquote>`);
      continue;
    }
    const marker = BULLET.test(line) ? BULLET : NUMBER.test(line) ? NUMBER : null;
    if (marker) {
      const items = [line.match(marker)![1]];
      let j = i;
      for (;;) {
        let k = j + 1;
        while (k < lines.length && !lines[k].trim()) k++; // blank lines between items are fine
        const item = lines[k]?.match(marker);
        if (!item) break;
        items.push(item[1]);
        j = k;
      }
      // A lone "1. Title" is a numbered heading or sentence, not a list.
      if (marker === BULLET || items.length > 1) {
        flush();
        const tag = marker === BULLET ? 'ul' : 'ol';
        out.push(`<${tag}>${items.map((t) => `<li><p>${inline(t)}</p></li>`).join('')}</${tag}>`);
        i = j;
        continue;
      }
    }
    para.push(line);
  }
  flush();
  return out.join('');
}
