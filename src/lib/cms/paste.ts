import { hasMarkdown, inlineMarkdown, linkTarget, markdownToHtml } from './markdown';

/**
 * Turns whatever is on the clipboard (Word, Google Docs, a web page, an AI tool's Markdown)
 * into clean article HTML, keeping headings, paragraphs, lists, bold and links. Browser only;
 * the result still goes through sanitizeArticleHtml.
 */
export function cleanPaste(html: string, text: string): { html: string; lostLinks: string[] } {
  const lostLinks: string[] = [];
  const lost = (t: string) => {
    if (t.trim()) lostLinks.push(t.trim());
  };
  if (!html.trim()) return { html: markdownToHtml(text, lost), lostLinks };

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const { body } = doc;
  const all = <T extends HTMLElement = HTMLElement>(sel: string) => Array.from(body.querySelectorAll<T>(sel));
  const unwrap = (el: Element) => el.replaceWith(...Array.from(el.childNodes));
  const rename = (el: Element, tag: string) => {
    const next = doc.createElement(tag);
    next.append(...Array.from(el.childNodes));
    el.replaceWith(next);
    return next;
  };

  all('style, script, meta, link, title').forEach((el) => el.remove());

  // Markdown pasted from a code editor or chat box: the HTML only carries colours and fonts.
  if (hasMarkdown(text) && !body.querySelector('h1, h2, h3, h4, h5, h6, ul, ol, a[href], strong, table, p[class^="Mso"]')) {
    return { html: markdownToHtml(text, lost), lostLinks };
  }

  // Word writes list items as paragraphs with a typed bullet or number in front.
  const ordered = new Map<Element, boolean>();
  for (const p of all('p')) {
    const style = p.getAttribute('style') ?? '';
    if (!/mso-list:\s*l\d/i.test(style)) continue;
    const mark = Array.from(p.querySelectorAll('span')).find((s) => /mso-list:\s*ignore/i.test(s.getAttribute('style') ?? ''));
    ordered.set(p, /^\s*[\da-z]{1,4}[.)]/i.test(mark?.textContent ?? ''));
    mark?.remove();
  }
  for (const [p, isOrdered] of ordered) {
    const tag = isOrdered ? 'OL' : 'UL';
    const prev = p.previousElementSibling;
    const list = prev?.tagName === tag && prev.hasAttribute('data-word') ? prev : doc.createElement(tag);
    if (list !== prev) {
      list.setAttribute('data-word', '');
      p.before(list);
    }
    const li = doc.createElement('li');
    li.append(p);
    list.append(li);
  }
  all('p.MsoTitle').forEach((p) => rename(p, 'h1'));

  // Bold and italic written as styles (Google Docs), and its "not bold" wrapper round everything.
  all('b, strong').forEach((b) => /font-weight:\s*(normal|[1-4]00)/i.test(b.getAttribute('style') ?? '') && unwrap(b));
  for (const span of all('span')) {
    const style = span.getAttribute('style') ?? '';
    const inHeading = span.closest('h1, h2, h3, h4, h5, h6');
    if (/font-style:\s*italic/i.test(style)) {
      const em = doc.createElement('em');
      em.append(...Array.from(span.childNodes));
      span.append(em);
    }
    if (!inHeading && /font-weight:\s*(bold|[6-9]00)/i.test(style)) rename(span, 'strong');
  }

  // Tables have no place in the article layout: each row becomes a "Label: value" line.
  for (const table of all<HTMLTableElement>('table')) {
    const rows = Array.from(table.rows).map((r) => {
      const p = doc.createElement('p');
      Array.from(r.cells).forEach((c, i) => {
        if (i) p.append(r.cells.length === 2 ? ': ' : ' · ');
        c.querySelectorAll('p, div').forEach(unwrap);
        p.append(...Array.from(c.childNodes));
      });
      return p;
    });
    table.replaceWith(...rows);
  }

  for (const a of all<HTMLAnchorElement>('a')) {
    const raw = a.getAttribute('href');
    const href = linkTarget(raw ?? '');
    if (href) a.setAttribute('href', href);
    else {
      if (raw !== null) lost(a.textContent ?? ''); // a bookmark has no href at all: nothing was lost
      unwrap(a);
    }
  }

  // "Para<br><br>Para" inside one element is two paragraphs.
  const BLOCKS = 'p, div, ul, ol, h1, h2, h3, h4, h5, h6, blockquote, hr, figure';
  for (const el of [body, ...all('p, div')]) {
    if (el.querySelector(BLOCKS)) {
      Array.from(el.children).forEach((c) => c.tagName === 'BR' && c.remove()); // spacing between blocks
      continue;
    }
    const parts: Node[][] = [[]];
    let breaks = 0;
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeName === 'BR') breaks++;
      else if (n.nodeType === Node.TEXT_NODE && !n.textContent!.trim() && breaks) continue;
      else {
        if (breaks > 1) parts.push([]);
        else if (breaks) parts[parts.length - 1].push(doc.createElement('br'));
        breaks = 0;
        parts[parts.length - 1].push(n);
      }
    }
    if (parts.length < 2) continue;
    const paras = parts.map((nodes) => {
      const p = doc.createElement('p');
      p.append(...nodes);
      return p;
    });
    if (el === body || el.tagName === 'DIV') el.replaceChildren(...paras);
    else el.replaceWith(...paras);
  }

  // Blank lines used as spacing.
  all('p, h1, h2, h3, h4, h5, h6, li').forEach((el) => {
    if (!el.textContent!.trim() && !el.querySelector('img, iframe, video')) el.remove();
  });

  const clean = body.innerHTML;
  return { html: hasMarkdown(body.textContent ?? '') ? inlineMarkdown(clean, lost) : clean, lostLinks };
}
