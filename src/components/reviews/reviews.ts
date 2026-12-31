import { TESTIMONIALS } from '@/lib/content';

type More = {
  id: string;
  /** What they say they gained: it finishes the heading "They gained …". */
  word: string;
  /** Their case study or, where there is none, the service their words are about. */
  href: string;
  link: string;
};

const MORE: Record<string, More> = {
  Clarins: { id: 'clarins', word: 'loyalty.', href: '/projects/clarins-australia-seo-ads', link: 'Read case study' },
  SolarPlus: { id: 'solarplus', word: 'orders.', href: '/services/digital-marketing', link: 'Explore service' },
  'Local Valuers': { id: 'local-valuers', word: 'conversions.', href: '/services/crm-services', link: 'Explore service' },
  'Ray White': { id: 'ray-white', word: 'time.', href: '/services/workflow-automation', link: 'Explore service' },
};

export const REVIEWS = TESTIMONIALS.map((t) => ({ ...t, ...MORE[t.company] }));
