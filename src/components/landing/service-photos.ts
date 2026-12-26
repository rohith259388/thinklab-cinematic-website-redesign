/** The photo that fills each service page's first screen. */
export type ServicePhoto = {
  src: string;
  alt: string;
  /** object-position on wide screens and on phones: keeps the subject clear of the text. */
  at: string;
  phoneAt: string;
  /** Squarer, lighter crop for phones, where the photo fills only the top of the screen. */
  phoneSrc?: string;
  /** Tall portrait: on wide screens it fills the right side and fades into the dark, so the title never crosses a face. */
  side?: boolean;
};

const photo = (name: string, alt: string, at: string, phoneAt = "50% 50%", side = false, phoneCrop?: string): ServicePhoto => ({
  src: `/images/services/${name}.webp`,
  alt,
  at,
  phoneAt,
  side,
  phoneSrc: phoneCrop && `/images/services/${phoneCrop}-card.webp`,
});

export const SERVICE_PHOTOS: Record<string, ServicePhoto> = {
  "digital-marketing": photo("digital-marketing-photo", "Marketing team reviewing campaign designs on screens in a studio at dusk", "50% 42%", "50% 50%", false, "digital-marketing"),
  "website-development": photo("website-development-panoramic", "Developer and designer building an online store together at a studio desk", "50% 50%", "48% 50%"),
  "brand-strategy": photo("brand-strategy-hero", "Hands arranging brand colour swatches, stationery and layout grids", "50% 40%", "50% 50%", false, "brand-strategy"),
  "workflow-automation": photo("workflow-automation-panoramic", "Engineer building automated workflows across several screens", "50% 50%", "50% 50%", false, "workflow-automation"),
  "crm-services": photo("crm-services-panoramic", "Account director and client talking through a customer pipeline on a laptop", "50% 30%", "24% 50%"),
  "strategic-planning": photo("strategic-planning-panoramic", "Two strategists planning the year on a studio wall board", "50% 50%", "46% 50%"),
  "pr-events": photo("pr-events-hero", "Audience watching a brand launch on a lit stage inside an arched venue", "50% 58%", "50% 50%", false, "pr-events"),
  "seo-company-vijayawada": photo("crm-services-hero", "Consultant reviewing search results on a laptop in an evening office", "50% 100%", "50% 50%", true, "crm-services"),
  "google-ads-agency-vijayawada": photo("strategic-planning-hero", "Two campaign managers going over an advertising plan at a table", "50% 100%", "50% 50%", true, "strategic-planning"),
  "social-media-marketing-agency-vijayawada": photo("social-media-photo", "Content creator checking a phone beside a camera on set", "50% 58%", "50% 42%", true),
  "real-estate-digital-marketing-vijayawada": photo("property-film-photo", "Camera operator filming a property video on a lit set", "50% 40%", "72% 50%"),
  "web-development-company-vijayawada": photo("website-development-hero", "Web developer working on a business website across a monitor and laptop", "50% 62%", "50% 50%", false, "website-development"),
};
