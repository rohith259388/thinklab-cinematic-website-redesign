/**
 * Client logos arrive as they were exported: some fill their file, some sit tiny in the middle of
 * it, some on a coloured square. This finds the mark inside each file, sizes all of them to look
 * equally large on their cards, and gives a card the colour of its logo's own backdrop.
 */

/** The mark's edges as fractions of the file, the file's shape, and its backdrop if it has one. */
type Mark = { left: number; top: number; right: number; bottom: number; shape: number; backdrop?: string };

const known = new Map<string, Mark>();

async function read(src: string): Promise<Mark> {
  return known.get(src) ?? (await inspect(src)).mark;
}

async function inspect(src: string) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1, k = Math.min(1, 360 / Math.max(iw, ih));
  const board = document.createElement('canvas');
  const w = (board.width = Math.max(1, Math.round(iw * k))), h = (board.height = Math.max(1, Math.round(ih * k)));
  const ink = board.getContext('2d', { willReadFrequently: true })!;
  ink.drawImage(img, 0, 0, w, h);
  const px = ink.getImageData(0, 0, w, h).data;
  const from = (Math.min(1, h - 1) * w + Math.min(1, w - 1)) * 4, [r, g, b, a] = px.slice(from, from + 4);
  const clear = a < 20;
  let left = w, top = h, right = 0, bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const seen = clear || px[o + 3] < 20 ? px[o + 3] : Math.max(Math.abs(px[o] - r), Math.abs(px[o + 1] - g), Math.abs(px[o + 2] - b));
      if (seen <= 34) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (right <= left || bottom <= top) throw new Error('Empty logo');
  const mark = { left: left / w, top: top / h, right: right / w, bottom: bottom / h, shape: iw / ih, backdrop: a > 250 ? `rgb(${r} ${g} ${b})` : undefined };
  known.set(src, mark);
  return { img, mark };
}

/** A logo as a one-colour stamp, cut from its own file: whatever is not its backdrop becomes ink. */
export async function stamp(src: string, colour: [number, number, number]): Promise<HTMLCanvasElement> {
  const { img, mark } = await inspect(src);
  const iw = img.naturalWidth, ih = img.naturalHeight, mw = (mark.right - mark.left) * iw, mh = (mark.bottom - mark.top) * ih;
  const sheet = document.createElement('canvas');
  sheet.width = 900;
  sheet.height = Math.round((900 * mh) / mw);
  const ink = sheet.getContext('2d', { willReadFrequently: true })!;
  ink.imageSmoothingQuality = 'high';
  ink.drawImage(img, mark.left * iw, mark.top * ih, mw, mh, 0, 0, sheet.width, sheet.height);
  const data = ink.getImageData(0, 0, sheet.width, sheet.height), px = data.data;
  const back = mark.backdrop?.match(/\d+/g)?.map(Number);
  for (let o = 0; o < px.length; o += 4) {
    const away = back ? Math.max(Math.abs(px[o] - back[0]), Math.abs(px[o + 1] - back[1]), Math.abs(px[o + 2] - back[2])) : 255;
    px[o + 3] = Math.round(px[o + 3] * Math.min(1, Math.max(0, (away - 24) / 90)));
    [px[o], px[o + 1], px[o + 2]] = colour;
  }
  ink.putImageData(data, 0, 0);
  return sheet;
}

/** Lays the file over the card so that its mark is centred and as large as its neighbours. */
function place(logo: HTMLElement, mark: Mark) {
  const face = logo.parentElement!, W = face.clientWidth, H = face.clientHeight;
  if (!W || !H) return;
  const mw = mark.right - mark.left, mh = mark.bottom - mark.top, shape = (mark.shape * mw) / mh;
  // Equal area, so a long name and a square badge carry the same weight; never too near an edge.
  const wide = Math.min(Math.sqrt(W * H * 0.2 * shape), W * (W > H * 1.3 ? 0.62 : 0.78), H * 0.62 * shape);
  const w = wide / mw, h = w / mark.shape;
  const x = W / 2 - w * (mark.left + mw / 2), y = H / 2 - h * (mark.top + mh / 2);
  logo.style.inset = `${(y / H) * 100}% auto auto ${(x / W) * 100}%`;
  logo.style.width = `${(w / W) * 100}%`;
  logo.style.height = `${(h / H) * 100}%`;
  // Only the mark is drawn: specks and faint edges elsewhere in the file never reach the card.
  const cut = (v: number) => `${Math.max(0, v - 0.015) * 100}%`;
  logo.querySelector('img')!.style.clipPath = `inset(${cut(mark.top)} ${cut(1 - mark.right)} ${cut(1 - mark.bottom)} ${cut(mark.left)})`;
  if (mark.backdrop) face.style.background = mark.backdrop;
}

export function fitLogos(grid: HTMLElement): () => void {
  const logos = [...grid.querySelectorAll<HTMLElement>('.pv-logo')];
  const srcOf = (logo: HTMLElement) => logo.querySelector('img')!.src;
  const again = () => logos.forEach((logo) => { const mark = known.get(srcOf(logo)); if (mark) place(logo, mark); });

  const view = new IntersectionObserver((seen) => seen.forEach(async ({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    view.unobserve(target);
    const logo = target.querySelector<HTMLElement>('.pv-logo')!;
    try { place(logo, await read(srcOf(logo))); } catch { /* can't be read: shown as it was exported */ }
    delete logo.dataset.wait;
  }), { rootMargin: '1200px 0px' });

  for (const logo of logos) {
    if (known.has(srcOf(logo))) continue;
    logo.dataset.wait = '';
    view.observe(logo.closest('li')!);
  }
  again();
  const size = new ResizeObserver(again);
  size.observe(grid);
  return () => { view.disconnect(); size.disconnect(); };
}
