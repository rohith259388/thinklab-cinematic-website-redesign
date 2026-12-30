/**
 * The Living Idea — global motion state.
 * A single mutable store read by the WebGL organism every frame.
 * React never re-renders for animation; everything flows through here.
 */

export type PageKey = 'home' | 'about' | 'services' | 'projects' | 'blog' | 'contact';

export interface SceneState {
  /** Particle formation stage 0..4 (bulb → rise → scatter → blueprint → ecosystem) */
  stage: number;
  /** Bulb melt amount 0..1 */
  melt: number;
  /** Bulb visibility 0..1 */
  bulb: number;
  /** Architectural lattice edges opacity 0..1 */
  lattice: number;
  /** Energy flow / pulse intensity 0..1 */
  flow: number;
  /** Lighting warmth: 0 = near black, 1 = warm architectural illumination */
  warmth: number;
  /** Dimming applied while content scrolls over the scene */
  dim: number;
  camZ: number;
  camY: number;
  /** Structure rotation speed */
  spin: number;
}

const base: SceneState = {
  stage: 0,
  melt: 0.04,
  bulb: 1,
  lattice: 0,
  flow: 0.12,
  warmth: 0.04,
  dim: 0,
  camZ: 6.4,
  camY: 0.05,
  spin: 0.06,
};

export const motion = {
  page: 'home' as PageKey,
  current: { ...base } as SceneState,
  target: { ...base } as SceneState,
  /** raw pointer -1..1 (immediate) and eased values written by the canvas */
  pointer: { tx: 0, ty: 0, x: 0, y: 0 },
  /** pointer kinetic energy 0..1 — drives glow intensification */
  energy: 0,
  scroll: 0,
  /** true once the preloader has ignited the scene */
  ready: false,
  /** 0..1 through the preloader reveal */
  intro: 0,
  reduced: false,
};

/* ------------------------------------------------------------------ */
/* Per-page scene identities — one continuous organism, many states.  */
/* ------------------------------------------------------------------ */

export const PAGE_SCENES: Record<PageKey, SceneState> = {
  // Home — a single breathing bulb in the dark.
  home: base,
  // About — molten glass as translucent architectural material; the lab is being built.
  about: { stage: 2.85, melt: 1, bulb: 0, lattice: 0.9, flow: 0.35, warmth: 0.26, dim: 0.78, camZ: 8.0, camY: 0.15, spin: 0.1 },
  // Services — mechanical, precision-engineered chambers.
  services: { stage: 3.75, melt: 1, bulb: 0, lattice: 1, flow: 0.85, warmth: 0.38, dim: 0.82, camZ: 8.2, camY: 0, spin: 0.34 },
  // Projects — completed work illuminates pathways through the structure.
  projects: { stage: 4.0, melt: 1, bulb: 0, lattice: 1, flow: 1, warmth: 0.5, dim: 0.62, camZ: 8.6, camY: -0.1, spin: 0.18 },
  // Blog — particles become knowledge; glowing connections.
  blog: { stage: 2.35, melt: 1, bulb: 0, lattice: 0.4, flow: 0.55, warmth: 0.32, dim: 0.8, camZ: 7.4, camY: 0.1, spin: 0.08 },
  // Contact — energy returns to the centre; a new bulb slowly reforms. Warm light.
  contact: { stage: 0.28, melt: 0.14, bulb: 1, lattice: 0, flow: 0.25, warmth: 1, dim: 0.74, camZ: 6.2, camY: 0.0, spin: 0.05 },
};

export const PAGE_META: Record<PageKey, { chapter: string; caption: string }> = {
  home: { chapter: 'I — Genesis', caption: 'The Living Idea' },
  about: { chapter: 'II — Construction', caption: 'The laboratory is being built' },
  services: { chapter: 'III — Mechanism', caption: 'Six chambers, one engine' },
  projects: { chapter: 'IV — Illumination', caption: 'Energy flows through completed work' },
  blog: { chapter: 'V — Knowledge', caption: 'The organism becomes wiser' },
  contact: { chapter: 'VI — Rebirth', caption: 'The cycle begins again' },
};
