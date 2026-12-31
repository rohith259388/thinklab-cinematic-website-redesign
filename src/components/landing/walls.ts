import { LANDING_IMG } from "@/lib/landing-pages";

/** One card on the wall: a labelled photo, a few words on colour, or the page's illustration. */
export type WallCard =
  | { kind: "photo"; src: string; label: string }
  | { kind: "words"; text: string; tone: "violet" | "ink" }
  | { kind: "art"; src: string };

export type WallKey =
  | "digital-marketing"
  | "digital-marketing-agency"
  | "social-media-marketing"
  | "social-media-agency"
  | "content-marketing"
  | "reels-shorts"
  | "video-editing"
  | "seo-company-vijayawada"
  | "google-ads-agency-vijayawada"
  | "social-media-marketing-agency-vijayawada"
  | "real-estate-digital-marketing-vijayawada"
  | "web-development-company-vijayawada";

const photo = (name: string, label: string): WallCard => ({ kind: "photo", src: `/images/landing/wall/${name}.webp`, label });
const words = (text: string, tone: "violet" | "ink"): WallCard => ({ kind: "words", text, tone });
const art = (src: string): WallCard => ({ kind: "art", src });

/** Seven cards per page; the wall shows them twice to close the circle. */
export const WALLS: Record<WallKey, WallCard[]> = {
  "digital-marketing": [
    art("/images/services/digital-marketing.webp"),
    photo("strategy", "Strategy"),
    words("Be found.\nBe chosen.", "violet"),
    photo("chef", "Local business"),
    photo("edit", "Video"),
    words("Clicks that become customers.", "ink"),
    photo("portrait", "Campaigns"),
  ],
  "digital-marketing-agency": [
    art(LANDING_IMG.digital.hero),
    photo("studio", "One team"),
    words("Search. Social. Content. Video.", "violet"),
    photo("denim", "Campaigns"),
    photo("podcast", "Content"),
    words("One clear direction.", "ink"),
    photo("sneaker", "E-commerce"),
  ],
  "social-media-marketing": [
    art(LANDING_IMG.social.hero),
    photo("creator", "Creators"),
    words("Stop. Scroll. Remember.", "violet"),
    photo("product", "Product posts"),
    photo("reel", "Reels"),
    words("Recognise. Engage. Grow.", "ink"),
    photo("pour", "Stories"),
  ],
  "social-media-agency": [
    art(LANDING_IMG.agency.hero),
    photo("shoot", "Production"),
    words("More than just another post.", "violet"),
    photo("coffee", "Community"),
    photo("board", "Planning"),
    words("Planned. Approved. Published.", "ink"),
    photo("fashion", "Creative direction"),
  ],
  "content-marketing": [
    art(LANDING_IMG.content.hero),
    photo("writing", "Writing"),
    words("Create a reason to remember.", "violet"),
    photo("magazine", "Brand stories"),
    photo("notes", "Blogs"),
    words("Words with direction.", "ink"),
    photo("desk", "Strategy"),
  ],
  "reels-shorts": [
    art(LANDING_IMG.reels.hero),
    photo("reel-field", "Production"),
    words("Hook.\nStory.\nPayoff.", "violet"),
    photo("script", "Scripts"),
    photo("reel", "Creators"),
    words("Seconds to stop the scroll.", "ink"),
    photo("chef", "Brand stories"),
  ],
  "video-editing": [
    art(LANDING_IMG.editing.hero),
    photo("timeline", "Editing"),
    words("Cut.\nGrade.\nMix.", "violet"),
    photo("mixer", "Sound design"),
    photo("edit", "Colour grading"),
    words("Raw footage. Polished finish.", "ink"),
    photo("motion", "Motion graphics"),
  ],
  "seo-company-vijayawada": [
    art("/images/services/seo-company-vijayawada.webp"),
    photo("strategy", "Local SEO"),
    words("Get found.\nGet noticed.", "violet"),
    photo("notes", "SEO Audits"),
    photo("writing", "Content Strategy"),
    words("Search that brings customers.", "ink"),
    photo("desk", "Technical SEO"),
  ],
  "google-ads-agency-vijayawada": [
    art("/images/services/google-ads-agency-vijayawada.webp"),
    photo("studio", "Search Ads"),
    words("Be seen.\nWhen it counts.", "violet"),
    photo("sneaker", "Performance Max"),
    photo("edit", "YouTube Ads"),
    words("Clicks turned into enquiries.", "ink"),
    photo("portrait", "Remarketing"),
  ],
  "social-media-marketing-agency-vijayawada": [
    art("/images/services/social-media-marketing-agency-vijayawada.webp"),
    photo("creator", "Content Planning"),
    words("Impossible to\nscroll past.", "violet"),
    photo("reel", "Reels & Video"),
    photo("shoot", "Creative Design"),
    words("Strategy. Creative. Growth.", "ink"),
    photo("coffee", "Social Management"),
  ],
  "real-estate-digital-marketing-vijayawada": [
    art("/images/services/real-estate-digital-marketing-vijayawada.webp"),
    photo("strategy", "Project planning"),
    words("Every project.\nIts own buyers.", "violet"),
    photo("magazine", "Project branding"),
    photo("edit", "Walkthrough videos"),
    words("Enquiries, not just views.", "ink"),
    photo("creator", "Social media"),
  ],
  "web-development-company-vijayawada": [
    art("/images/services/web-development-company-vijayawada.webp"),
    photo("studio", "Design & build"),
    words("Built around\nyour business.", "violet"),
    photo("board", "Site planning"),
    photo("desk", "Layouts"),
    words("Fast. Responsive. Easy to use.", "ink"),
    photo("product", "E-commerce"),
  ],
};
