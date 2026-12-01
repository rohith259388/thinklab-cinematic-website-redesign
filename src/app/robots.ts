import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: ['/', '/api/cms-media/'], disallow: ['/api/', '/admin', '/*?__cms_preview='] }, sitemap: 'https://www.thinklabdigitalsolutions.com/sitemap.xml' }; }
