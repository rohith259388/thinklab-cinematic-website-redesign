/**
 * Where each client's logo sits inside its image file. Many files are mostly empty space, or have
 * a coloured square of their own; with this a logo can be shown at a proper size on its own colour.
 * [left, top, right, bottom] as fractions of the file, its width and height, and its backdrop.
 * A logo not listed here is shown as it was exported.
 */
export type LogoMark = { box: [number, number, number, number]; w: number; h: number; bg?: string };

const MARKS: Record<string, LogoMark> = {
  '3d3d55ce-f531-4eb3-aaca-3cde8fc90ee7': { box: [0.016, 0.399, 0.982, 0.601], w: 738, h: 414 }, // Clarins
  'ffaccafc-c04b-42c1-9ee1-56d05f0c40fa': { box: [0.136, 0.358, 0.837, 0.667], w: 447, h: 447, bg: '#1a3857' }, // S & B Legal
  'Mediamodifier-Design': { box: [0.013, 0.118, 0.987, 0.885], w: 1200, h: 628 }, // All Aces
  images: { box: [0.108, 0.12, 0.888, 0.88], w: 250, h: 250 }, // LCMB Electricals
  'a662e665-f0e3-4959-9d5d-d1eaf1736671': { box: [0.179, 0.1, 0.807, 0.898], w: 420, h: 420, bg: '#000' }, // UrbanFit Gym
  'just-in-time-electricals': { box: [0.061, 0.239, 0.925, 0.768], w: 1000, h: 419 },
  'amigo-ai-banner': { box: [0, 0, 1, 1], w: 1024, h: 537, bg: '#120d21' }, // a picture, not a logo
  '9OzCOU8OyDs8HtnP9x5VLyaFopo': { box: [0.011, 0.371, 0.977, 0.629], w: 1600, h: 1600 }, // Hreemkar Papers
  ewcP7w7D3ycl68M42to9DgFlN0: { box: [0.071, 0.301, 0.955, 0.656], w: 1254, h: 1254 }, // ELEVEX Rentals
  '328V6xErk5LhjNrztZYCgjvA': { box: [0.231, 0.317, 0.785, 0.646], w: 1280, h: 1280 }, // Geeta Home Appliances
  channels4_profile: { box: [0.17, 0.043, 0.784, 0.9], w: 900, h: 900, bg: '#24190d' }, // Sandhatri Group
  'uday_2_1_ycre1f': { box: [0.091, 0.082, 0.957, 0.917], w: 1000, h: 1351 }, // Udyaan
  rnydTu9E5y37pKM8sMn5pdM4ySM: { box: [0.233, 0.163, 0.768, 0.777], w: 1024, h: 1024, bg: '#000' }, // Forge Arc
  'e2ca9a27-40c8-41c6-aa0c-a6074e8e7a95': { box: [0.018, 0.309, 0.965, 0.639], w: 1200, h: 628, bg: '#000' }, // Avocado & Brownies
  WmUr7TsdPeDWQD8Go4WJGgFn8: { box: [0.027, 0.3, 0.97, 0.701], w: 810, h: 810 }, // Bliss Valley
  'bhaskara-homes-pvr': { box: [0.291, 0.47, 0.714, 0.522], w: 1080, h: 1350, bg: '#000' }, // PVR Group
  '4tN2bDaF0vRtWCZkXePYRZSazQ': { box: [0.124, 0.367, 0.876, 0.633], w: 1080, h: 1350 }, // Reform Studios
  gyMrnR9VgHNihg73zukewEUCM5o: { box: [0.229, 0.209, 0.767, 0.795], w: 1600, h: 1600 }, // Impact Grad
};

export const logoMark = (src?: string): LogoMark | undefined =>
  MARKS[(src ?? '').split('/').pop()!.replace(/\.\w+$/, '').replace(/_transparent$/, '')];

/** Width over height of the logo itself. */
export const markShape = ({ box: [l, t, r, b], w, h }: LogoMark) => ((r - l) * w) / ((b - t) * h);
