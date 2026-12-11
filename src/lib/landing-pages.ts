export type LandingKey =
  | "digital-marketing-agency"
  | "social-media-marketing"
  | "content-marketing"
  | "social-media-agency"
  | "reels-shorts"
  | "video-editing";

export interface LandingRoute {
  key: LandingKey;
  href: string;
  label: string;
  short: string;
  description: string;
}

export const LANDING_PAGES: LandingRoute[] = [
  {
    key: "digital-marketing-agency",
    href: "/digital-marketing-agency",
    label: "Digital Marketing Agency",
    short: "Digital Marketing",
    description:
      "Turn your digital presence into your next advantage with strategy, content, social media and video connected into one growth direction.",
  },
  {
    key: "social-media-marketing",
    href: "/social-media-marketing",
    label: "Social Media Marketing",
    short: "Social Media",
    description:
      "Strategies and creative that make your brand impossible to scroll past across Instagram, Facebook, LinkedIn, TikTok and YouTube.",
  },
  {
    key: "content-marketing",
    href: "/content-marketing",
    label: "Content Marketing",
    short: "Content",
    description:
      "Meaningful content strategies: SEO blog writing, website copy, brand storytelling and campaign copywriting that build lasting trust.",
  },
  {
    key: "social-media-agency",
    href: "/social-media-agency",
    label: "Social Media Agency",
    short: "Social Agency",
    description:
      "Your social media growth partner: brand discovery, strategic direction, creative execution and ongoing channel management.",
  },
  {
    key: "reels-shorts",
    href: "/reels-shorts",
    label: "Reels & Shorts Marketing",
    short: "Reels & Shorts",
    description:
      "Short-form vertical video built to capture attention through ideation, hooks, scripts, production and platform optimisation.",
  },
  {
    key: "video-editing",
    href: "/video-editing",
    label: "Professional Video Editing",
    short: "Video Editing",
    description:
      "Raw footage turned into polished, platform-ready stories through editing, colour grading, sound design and motion graphics.",
  },
];

export const landingPathFor = (k: LandingKey) =>
  LANDING_PAGES.find((r) => r.key === k)!.href;

const px = (id: number, w = 1600) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const LANDING_IMG = {
  social: {
    hero: "/images/landing/social-hero.jpg",
    intro: px(7481393, 1400),
    strategy: px(6592358, 800),
    planning: px(7583440, 800),
    design: px(29940157, 800),
    captions: px(9052143, 800),
    management: px(13929353, 800),
    engagement: px(7676400, 800),
    work1: px(9218709, 1400),
    work2: px(19132436, 1400),
    work3: px(12811301, 1400),
  },
  content: {
    hero: px(9040555, 1400),
    workspace: px(8085942, 2200),
    svc1: px(4271613, 700),
    svc2: px(4271611, 700),
    feature: px(4271615, 1800),
    article2: px(2385555, 1000),
    article3: px(4271624, 1000),
    article4: px(13198553, 1000),
    article5: px(1766604, 1000),
  },
  agency: {
    hero: px(6883801, 2400),
    intro: px(39204845, 1400),
    cap1: px(39219951, 900),
    cap2: px(15141512, 900),
    cap3: px(30464445, 900),
    cap4: px(8301225, 900),
    p1: px(38967907, 1200),
    p2: px(4253315, 1200),
    p3: px(31720886, 1200),
    p4: px(18190257, 1400),
    p5: px(7670683, 1200),
  },
  reels: {
    hero: "/images/landing/reels-hero.jpg",
    phone: px(13250851, 900),
    ideation: px(39219855, 900),
    script: px(6593719, 900),
    creation: px(20818645, 900),
    optimise: px(14879064, 900),
    product1: px(12053219, 900),
    product2: px(6915111, 900),
    lifestyle1: px(37925052, 900),
    lifestyle2: px(35225431, 900),
    story1: px(4253319, 900),
    story2: px(9001206, 900),
    edu1: px(6954178, 900),
    edu2: px(27357322, 900),
    cta: px(4243663, 1600),
  },
  editing: {
    hero: px(8100060, 1600),
    intro: px(8100067, 2400),
    cut: px(1188751, 1000),
    colour: px(8100065, 1000),
    sound: px(34538640, 1000),
    motion: px(28820810, 1000),
    captions: px(31718971, 1000),
    format: px(10421361, 1000),
    showcase: px(2510430, 2000),
    still1: px(3062533, 1000),
    still2: px(36287813, 1000),
    still3: px(3379937, 1000),
    cta: px(39694481, 2200),
  },
  digital: {
    hero: "/images/landing/digital-hero.jpg",
    intro: px(6803525, 2400),
    smm: px(6333757, 1200),
    cm: px(6392984, 1200),
    mgmt: px(7731372, 1200),
    reels: px(13250814, 1000),
    video: px(8102680, 1400),
    w1: px(39190716, 1400),
    w2: px(9900796, 1200),
    w3: px(16297727, 1000),
    w4: px(4253312, 1000),
    w5: px(27008322, 1200),
  },
};

/** Photos for the /services/[slug] pages, keyed by service slug (see ServiceLanding). */
export const SERVICE_IMG: Record<string, { hero: string; heroAlt: string; band: string; bandAlt: string }> = {
  "digital-marketing": {
    hero: "/images/landing/digital-hero.jpg",
    heroAlt: "Creative agency team planning a campaign in a modern studio",
    band: px(15141512, 2000),
    bandAlt: "Team presenting campaign ideas on a screen in a meeting room",
  },
  "website-development": {
    hero: px(6803525, 2400),
    heroAlt: "Web team working at computers in a modern office",
    band: px(29940157, 2000),
    bandAlt: "Designer sketching an interface with a stylus on a tablet",
  },
  "brand-strategy": {
    hero: px(39204845, 1400),
    heroAlt: "Team mapping brand ideas with sticky notes on a glass wall",
    band: px(8085942, 2000),
    bandAlt: "Workspace covered with printed layouts, notes and a laptop",
  },
  "workflow-automation": {
    hero: px(39219855, 2400),
    heroAlt: "Two colleagues mapping a workflow with sticky notes on a wall",
    band: px(6592358, 2000),
    bandAlt: "Hand placing a sticky note on a planning board",
  },
  "crm-services": {
    hero: px(7731372, 1400),
    heroAlt: "Two colleagues reviewing work together on a laptop",
    band: px(8301225, 2000),
    bandAlt: "Team meeting around a table in a bright office",
  },
  "strategic-planning": {
    hero: px(39219951, 2400),
    heroAlt: "Strategist reviewing a wall of planning notes",
    band: px(7583440, 2000),
    bandAlt: "Desk with a laptop, notebooks and planning tabs",
  },
  "pr-events": {
    hero: px(2510430, 1400),
    heroAlt: "Crew filming guests at a live event venue",
    band: px(6883801, 2000),
    bandAlt: "Event team reviewing footage together on a monitor",
  },
};

/**
 * Completed projects shown in the scrolling strip on each /services/[slug] page, keyed by
 * service slug and in display order. Matched from each project's own case study (what
 * Thinklab delivered). Slugs missing from the CMS are skipped (Clarins is listed under
 * both its CMS slug and its original one). A service with no projects here shows every
 * client under a "Brands that trust Thinklab" heading instead.
 */
export const SERVICE_PROJECTS: Record<string, string[]> = {
  "digital-marketing": [
    "clarins-australia-seo-ads",
    "clarins",
    "sandhatri-amaraone",
    "urbanfit-gym",
    "all-aces-australia",
    "s-b-legal-australia",
    "lcmb-electricals",
    "just-in-time-electricals",
    "avocado-brownies",
    "bliss-valley",
    "bhaskara-homes-by-pvr-group",
    "reform-studios",
    "elevex-rentals",
  ],
  "website-development": [
    "geeta-home-appliances",
    "forge-arc-shopify-website-development",
    "elevex-rentals",
    "lcmb-electricals",
    "just-in-time-electricals",
    "hreemkarpapers",
    "impactgrad",
    "sandhatri-amaraone",
  ],
  "brand-strategy": [
    "udyaan-projects",
    "clarins-australia-seo-ads",
    "clarins",
    "urbanfit-gym",
    "avocado-brownies",
    "reform-studios",
    "bliss-valley",
    "bhaskara-homes-by-pvr-group",
  ],
  "workflow-automation": ["amigo-ai"],
  "strategic-planning": ["udyaan-projects", "bliss-valley", "bhaskara-homes-by-pvr-group", "reform-studios", "avocado-brownies"],
};

/**
 * How a client shows in the strip. Default: `/images/live/<slug>_logo.webp`, a copy of the
 * logo cropped to the mark; `dark` for light-on-dark artwork; `cover` fills the card with the
 * project's own image; `null` shows the name (no logo on file, only a site screenshot).
 * Projects not listed here use their own image if it looks like a logo, else their name.
 */
export const PROJECT_LOGO: Record<string, { dark?: boolean; cover?: boolean; logo?: string } | null> = {
  hreemkarpapers: { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970631/9OzCOU8OyDs8HtnP9x5VLyaFopo_transparent.webp" },
  "elevex-rentals": {},
  "geeta-home-appliances": { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970708/328V6xErk5LhjNrztZYCgjvA.jpg" },
  "sandhatri-amaraone": { dark: true, logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970770/channels4_profile.jpg" },
  "udyaan-projects": { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796969455/uday_2_1_ycre1f.png" },
  "forge-arc-shopify-website-development": { dark: true },
  "avocado-brownies": { dark: true, logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796969496/e2ca9a27-40c8-41c6-aa0c-a6074e8e7a95.png" },
  "bliss-valley": {},
  "bhaskara-homes-by-pvr-group": { dark: true },
  "reform-studios": {},
  impactgrad: {},
  "just-in-time-electricals": {},
  "lcmb-electricals": { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970238/images.jpg" },
  "urbanfit-gym": { dark: true, logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796969284/a662e665-f0e3-4959-9d5d-d1eaf1736671.png" },
  "amigo-ai": { cover: true },
  clarins: { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796969258/3d3d55ce-f531-4eb3-aaca-3cde8fc90ee7.png" },
  "clarins-australia-seo-ads": { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796969258/3d3d55ce-f531-4eb3-aaca-3cde8fc90ee7.png" },
  "all-aces-australia": { logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970508/Mediamodifier-Design.svg" },
  "s-b-legal-australia": { dark: true, logo: "https://res.cloudinary.com/qpzb8qxx/image/upload/v1796970580/ffaccafc-c04b-42c1-9ee1-56d05f0c40fa.png" },
};

export type ServiceProject = {
  slug: string;
  title: string;
  href: string;
  tags: string;
  logo?: string;
  dark?: boolean;
  cover?: boolean;
};
