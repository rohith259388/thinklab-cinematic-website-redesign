import type { ProjectCard } from '@/components/home/ProjectGallery';
import { isProjectCover } from '@/components/transition/cardShader';
import { CLIENTS } from '@/components/services/clients';

/** The client logo behind a project. Clarins is listed under a longer address on the live site. */
export const clientOf = (slug: string) => CLIENTS.find((c) => c.id === (slug.startsWith('clarins') ? 'clarins' : slug));

/** Who speaks first when the page opens: Clarins, then the clients overseas, in this order. */
const FIRST = [
  'clarins', 'all-aces-australia', 's-b-legal-australia', 'ray-white', 'lcmb-electricals',
  'solarplus', 'local-valuers',
];

/** Overseas clients with a review on the site but no project page: they open the reviews. */
const REVIEWERS: ProjectCard[] = [
  { slug: 'ray-white', title: 'Ray White', image: '', href: '/reviews', tags: 'Real estate · Client review', archive: false },
  { slug: 'solarplus', title: 'SolarPlus', image: '', href: '/reviews', tags: 'Solar energy · Client review', archive: false },
  { slug: 'local-valuers', title: 'Local Valuers', image: '', href: '/reviews', tags: 'Property valuation · Client review', archive: false },
];

/** Logos that lose a letter in one colour (the orange E sits on the globe): shown on their card only. */
const UNSPOKEN = new Set(['just-in-time-electricals']);

const speaks = (p: ProjectCard) => Boolean(clientOf(p.slug) || (p.image && !isProjectCover(p.image, p.slug) && !UNSPOKEN.has(p.slug)));

/**
 * Everyone the wave speaks for: each client whose logo we hold, or can cut from the project's
 * picture. It starts at its centre and moves right, so the first clients go in the middle and
 * the last ones to its left.
 */
export function speakers(projects: ProjectCard[]): ProjectCard[] {
  const rank = (p: ProjectCard) => { const i = FIRST.indexOf(clientOf(p.slug)?.id ?? p.slug); return i < 0 ? FIRST.length : i; };
  const queue = [...projects.filter(speaks), ...REVIEWERS].sort((a, b) => rank(a) - rank(b));
  const right = queue.length - Math.floor(queue.length / 2);
  return [...queue.slice(right), ...queue.slice(0, right)];
}

/** A steady number from 0 to 1 for a project and a position: the same project always sounds the same. */
function grain(slug: string, i: number) {
  let h = 2166136261 ^ i;
  for (let k = 0; k < slug.length; k++) h = Math.imul(h ^ slug.charCodeAt(k), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
}

/** How loud a project's voice is at bar `i`, from about 0.2 to 1. Neighbours blend, as in real speech. */
export function voice(slug: string, i: number) {
  return 0.2 + 0.8 * (grain(slug, i) * 0.6 + (grain(slug, i - 1) + grain(slug, i + 1)) * 0.2);
}
