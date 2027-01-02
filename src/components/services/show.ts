/** `word` finishes the heading "We do …"; `at` keeps the subject in the frame; `photo` is its file, where that isn't the service's own id. */
export const SHOW: Record<string, { word: string; body: string; alt: string; at: string; photo?: string }> = {
  'digital-marketing': { word: 'marketing.', body: 'Search, ads and social that reach people when they’re ready to buy.', alt: 'Two people filming a product in a daylight studio', at: '36% 50%' },
  'website-development': { word: 'websites.', body: 'Fast, beautiful websites that turn visits into enquiries and sales.', alt: 'Web developer at a desk by the window, checking a furniture shop’s new website on the monitor beside the code', at: '64% 50%', photo: 'web-developer' },
  'brand-strategy': { word: 'branding.', body: 'A clear position, look and voice that people remember and trust.', alt: 'Hands choosing colour samples beside packaging boxes', at: '36% 50%' },
  'workflow-automation': { word: 'automation.', body: 'Replies, reminders and routine work that take care of themselves.', alt: 'Man at a desk checking an automation flow on a large monitor', at: '70% 50%', photo: 'automation-desk' },
  'crm-services': { word: 'CRM.', body: 'Every lead and conversation in one place, so no one is forgotten.', alt: 'Business owner holding a phone with a customer’s profile and history on it, taking notes beside a laptop', at: '52% 50%', photo: 'crm-phone' },
  'strategic-planning': { word: 'planning.', body: 'Know what to do first, what it costs and what it should bring back.', alt: 'Strategist pinning notes to a planning wall', at: '90% 50%' },
  'pr-events': { word: 'events.', body: 'Launches and stories that get people in the room, and talking after.', alt: 'Guests laughing together at a daytime launch event', at: '25% 50%' },
  // Not a service: the photo of a page below.
  'customer-call': { word: '', body: '', alt: 'Account manager on a customer call, writing notes', at: '75% 50%', photo: 'crm-services' },
};

/** The two sizes of a studio photo, ready to spread on an <img>. */
export function studioPhoto(id: string) {
  const file = `/images/services/studio/${SHOW[id]?.photo ?? id}`;
  return { src: `${file}-640.webp`, srcSet: `${file}-640.webp 640w, ${file}-full.webp 896w` };
}

/** The Vijayawada pages: the main service each belongs to (its photo, and the form's choice) and their own word. */
export const LOCAL_SHOW: Record<string, { word: string; photo: string; service: string }> = {
  'seo-company-vijayawada': { word: 'SEO.', photo: 'strategic-planning', service: 'digital-marketing' },
  'google-ads-agency-vijayawada': { word: 'Google Ads.', photo: 'customer-call', service: 'digital-marketing' },
  'social-media-marketing-agency-vijayawada': { word: 'social media.', photo: 'digital-marketing', service: 'digital-marketing' },
  'real-estate-digital-marketing-vijayawada': { word: 'real estate.', photo: 'team', service: 'digital-marketing' },
  'web-development-company-vijayawada': { word: 'websites.', photo: 'website-development', service: 'website-development' },
};
