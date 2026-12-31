import { CLIENTS } from '@/components/services/clients';
import { logoMark, markShape } from '@/lib/logo-marks';

const CLOUD = 'https://res.cloudinary.com/qpzb8qxx/image/upload/f_auto,q_auto,c_limit,w_800';

export type Mark = {
  src: string;
  /** Width over height of the logo itself. */
  shape: number;
  /** The logo's own backdrop. */
  bg?: string;
  /** Where the logo sits in its file, when the file has empty space round it (logo-marks.ts). */
  box?: [number, number, number, number];
  /** A picture that fills its tile, not a logo. */
  fill?: boolean;
};

/** A client's logo: a trimmed one by its id in clients.ts, or any file listed in logo-marks.ts. */
const logo = (id: string): Mark => {
  const c = CLIENTS.find((x) => x.id === id);
  if (c) return { src: `/images/clients/${id}.webp`, shape: c.w / c.h, bg: c.bg };
  const m = logoMark(id)!;
  return { src: id, shape: markShape(m), bg: m.bg, box: m.box };
};

/**
 * What each client says, exactly as supplied. `work` is what was done for them. `size` is the largest
 * lettering with which the review still fits its card on a phone, in --u (reviews.css): measured, and
 * the same at every phone width. A longer text needs a smaller one; if it is too large the card grows.
 */
export const WORDS: { company: string; work: string; title: string; body: string; size: number; mark: Mark }[] = [
  {
    company: 'Clarins',
    work: 'Branding & Digital Experience',
    title: 'A team that understood our brand and brought our vision to life.',
    body: 'Working with ThinkLab was a great experience. The team understood our brand requirements and paid attention to even the smallest details. They delivered a polished digital experience that reflects the quality and identity of our brand. Communication was smooth, and the overall process was professional.',
    size: 16.8,
    mark: logo('clarins'),
  },
  {
    company: 'SolarPlus',
    work: 'Website & Digital Solutions',
    title: 'They made the entire process simple and straightforward.',
    body: 'We approached ThinkLab to improve our digital presence, and the team did a great job understanding our business needs. From the initial discussions to the final delivery, they were supportive, responsive and focused on getting things right. We are happy with the overall experience and the quality of their work.',
    size: 18,
    mark: logo('solarplus'),
  },
  {
    company: 'Local Valuers',
    work: 'Website Development',
    title: 'A professional website that makes it easier to connect with our customers.',
    body: 'ThinkLab did a wonderful job understanding our requirements and translating them into a clean, professional website. The layout, navigation and overall presentation make it easier for visitors to understand our services. The team was approachable throughout the project and made the development process hassle-free.',
    size: 16.5,
    mark: logo('local-valuers'),
  },
  {
    company: 'Ray White',
    work: 'Real Estate · Digital Solutions',
    title: 'They understood what a professional real estate brand needs online.',
    body: 'Working with ThinkLab was a positive experience. They understood the importance of presenting our brand professionally and created a digital experience that was clean, modern and easy to navigate. The team was attentive to our requirements and handled the project with great professionalism.',
    size: 16.8,
    mark: logo('ray-white'),
  },
  {
    company: 'Geeta Home Appliances',
    work: 'E-commerce · Shopify Development',
    title: 'Our online store now has a much more professional look and feel.',
    body: 'We wanted an online store that would make it easier for customers to explore our products, and ThinkLab helped us bring that vision to life. The website looks organised, the product presentation is clear, and the shopping experience is much smoother. We appreciate the team’s efforts and support throughout the project.',
    size: 16.8,
    mark: logo('geeta-home-appliances'),
  },
  {
    company: 'Forge Arc',
    work: 'Website Design & Development',
    title: 'A great experience from the initial idea to the final website.',
    body: 'ThinkLab did a great job understanding our expectations and turning them into a well-designed website. We particularly liked the attention given to the visual details and overall user experience. The team was cooperative, open to feedback and committed to delivering a quality result.',
    size: 18,
    mark: logo('forge-arc-shopify-website-development'),
  },
  {
    company: 'ELEVEX Rentals',
    work: 'Website Development',
    title: 'They gave our business a stronger and more professional online presence.',
    body: 'ThinkLab understood what we wanted to achieve and delivered a website that presents our business in a clear and professional way. We appreciated their approach to design, attention to detail and willingness to make improvements based on our feedback. Overall, it was a smooth and satisfying experience.',
    size: 17.4,
    mark: logo('elevex-rentals'),
  },
  {
    company: 'Just in Time Electricals',
    work: 'Website · SEO · Digital Marketing',
    title: 'A reliable team that understands the importance of online visibility.',
    body: 'We had a good experience working with ThinkLab. They helped us improve how our electrical services are presented online and worked on making our business easier for potential customers to discover. The team was responsive, professional and took the time to understand our requirements.',
    size: 17.3,
    mark: logo('/images/live/just-in-time-electricals_transparent.png'),
  },
  {
    company: 'LCMB Electricals',
    work: 'Digital Presence · Website Development',
    title: 'Professional work with a clear understanding of our business needs.',
    body: 'The ThinkLab team made the website development process easy for us. They listened to our ideas, understood the kind of presentation we wanted and delivered a clean, user-friendly website. We really appreciated their communication and the effort they put into getting the details right.',
    size: 18,
    mark: { src: '/images/live/lcmb-electricals_transparent.png', shape: 743 / 309 },
  },
  {
    company: 'Hreemkar Papers',
    work: 'Corporate Website Development',
    title: 'They brought a professional touch to our online presence.',
    body: 'We wanted a website that represented our business professionally and made our services easier to understand. ThinkLab did a good job translating our requirements into a clean and organised website. The team was cooperative, understood our feedback and worked towards delivering exactly what we needed.',
    size: 17.8,
    mark: logo('hreemkarpapers'),
  },
  {
    company: 'Sandhatri Group',
    work: 'Real Estate · Website Development',
    title: 'A modern digital presence that reflects our company’s vision.',
    body: 'The ThinkLab team understood our expectations and helped us create a website that presents our company and projects in a more engaging way. We liked the overall design approach and the attention given to the user experience. Their communication and support throughout the project made the collaboration easy.',
    size: 18,
    mark: logo('sandhatri-amaraone'),
  },
  {
    company: 'UrbanFit Gym',
    work: 'Digital Marketing · Social Media',
    title: 'They understood how to present our fitness brand online.',
    body: 'Working with ThinkLab was a good experience. The team understood the kind of image we wanted to build for our fitness brand and helped us improve our digital presentation. Their creative approach and willingness to understand our ideas made the entire collaboration enjoyable.',
    size: 18,
    mark: logo(`${CLOUD}/v1796969284/a662e665-f0e3-4959-9d5d-d1eaf1736671.png`),
  },
  {
    company: 'Impact Grad',
    work: 'Education · Website Development',
    title: 'They made our digital presence more engaging and professional.',
    body: 'We wanted a website that would communicate our services clearly and create a better experience for students exploring their opportunities. ThinkLab understood our vision and helped us achieve a clean, modern design. The team was supportive throughout the process and paid attention to our feedback.',
    size: 16.8,
    mark: logo('impactgrad'),
  },
  {
    company: 'Amigo AI',
    work: 'AI · Digital Product Development',
    title: 'A team that understands modern technology and user experience.',
    body: 'Working with ThinkLab was a great experience. They understood our product vision and helped us create a digital experience that feels modern, intuitive and well-structured. We appreciated their creative thinking, technical approach and commitment to understanding the finer details of the project.',
    size: 16.8,
    mark: { src: '/images/live/amigo-ai-banner.webp', shape: 1.9, bg: '#120d21', fill: true },
  },
  {
    company: 'S & B Legal',
    work: 'Legal · Website Development',
    title: 'A professional website that reflects the credibility of our practice.',
    body: 'ThinkLab understood the importance of having a professional online presence for a legal practice. They helped us create a website with a clean layout, clear information and easy navigation. The team was approachable, responsive to our suggestions and professional throughout the engagement.',
    size: 17.1,
    mark: logo(`${CLOUD}/v1796970580/ffaccafc-c04b-42c1-9ee1-56d05f0c40fa.png`),
  },
  {
    company: 'All Aces',
    work: 'Website Design & Development',
    title: 'A smooth collaboration with a team that pays attention to detail.',
    body: 'We had a positive experience working with ThinkLab. They took the time to understand our requirements and came up with a website that looks professional and is easy to navigate. The team was open to suggestions, communicated clearly and made sure the final result aligned with our expectations.',
    size: 16.9,
    mark: logo(`${CLOUD}/v1796970508/Mediamodifier-Design.svg`),
  },
  {
    company: 'Udyaan Projects',
    work: 'Real Estate · Digital Solutions',
    title: 'They helped us present our projects in a much better way.',
    body: 'ThinkLab understood our vision and helped us build a digital presence that showcases our projects more effectively. The website has a clean design, well-organised information and a professional look. We appreciated the team’s dedication and the way they handled our feedback throughout the project.',
    size: 18,
    mark: logo('udyaan-projects'),
  },
  {
    company: 'Avocado & Brownies',
    work: 'Food Brand · Digital Presence',
    title: 'They brought a fresh and appealing look to our brand online.',
    body: 'We wanted our online presence to reflect the personality of our brand, and ThinkLab understood exactly what we were looking for. The team brought creative ideas to the table and helped us achieve a more attractive and organised digital presentation. It was a pleasant experience working with them.',
    size: 17.2,
    mark: logo('avocado-brownies'),
  },
  {
    company: 'Bliss Valley',
    work: 'Real Estate · Digital Presence',
    title: 'They helped us showcase our vision with a clean and modern website.',
    body: 'Working with ThinkLab was a positive experience for our team. They understood the importance of presenting our project in an appealing and informative way. The website design is clean, the information is well organised, and the overall presentation gives visitors a better understanding of what we offer. We appreciated their support and attention to detail.',
    size: 15.6,
    mark: logo('bliss-valley'),
  },
  {
    company: 'Bhaskara Homes',
    work: 'Real Estate · Website Development',
    title: 'A professional approach and a website that represents our projects well.',
    body: 'The ThinkLab team understood our requirements and worked towards creating a website that showcases our residential projects professionally. We liked the overall design, the way project information was presented and the team’s willingness to incorporate our suggestions. It was a smooth collaboration from start to finish.',
    size: 16.8,
    mark: logo('bhaskara-homes-by-pvr-group'),
  },
  {
    company: 'Reform Studios',
    work: 'Creative · Digital Solutions',
    title: 'Creative thinking combined with a professional approach.',
    body: 'We had a great experience working with ThinkLab. The team understood our creative direction and helped translate our ideas into a polished digital experience. Their attention to visual presentation, communication and willingness to refine the work based on feedback made the collaboration enjoyable.',
    size: 18,
    mark: logo('reform-studios'),
  },
];
