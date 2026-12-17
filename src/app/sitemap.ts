import type { MetadataRoute } from 'next';
import { projects,articles,careers,serviceDetails } from '@/lib/live';
import { LANDING_PAGES } from '@/lib/landing-pages';
import { publicDocuments } from '@/lib/cms/public';
import { documentPath } from '@/lib/cms/schema';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const origin='https://www.thinklabdigitalsolutions.com';
 // Static fallback has no reliable "last modified" source, so lastmod stays unset for it.
 let routes:{path:string;lastmod?:string}[]=[{path:'/'},{path:'/about'},{path:'/services'},{path:'/projects'},{path:'/reviews'},{path:'/blog'},{path:'/careers'},{path:'/contact'},
  ...LANDING_PAGES.map(p=>({path:p.href})),
  ...projects.filter(p=>!p.archive).map(p=>({path:`/projects/${p.slug}`})),
  ...articles.map(p=>({path:`/blog/${p.slug}`})),
  ...careers.map(p=>({path:`/careers/${p.slug}`})),
 ];
 if(process.env.MONGODB_URI || process.env.DATABASE_URL){const lists=await Promise.all(['page','projects','blog','careers'].map(k=>publicDocuments(k as 'page'|'projects'|'blog'|'careers')));
  // Database configured but not answering: fail instead of publishing the built-in list. That
  // list is months old, and Google was reading it (renamed pages in, new pages missing). The
  // worker (cloudflare-worker.mjs) retries, then serves the last good sitemap.
  if(!lists.every(Boolean)) throw new Error('Sitemap: content temporarily unavailable');
  const fromCms=lists.flatMap(list=>list!.filter(d=>!d.published?.archive).map(d=>({path:documentPath(d),lastmod:d.updated||undefined})));
  // The service landing pages live in code, not in the CMS, so they must be added here too.
  const known=new Set(fromCms.map(r=>r.path));
  routes=[...fromCms,...LANDING_PAGES.filter(p=>!known.has(p.href)).map(p=>({path:p.href}))];}
 return [...routes,...serviceDetails.map(p=>({path:`/services/${p.slug}`,lastmod:undefined as string|undefined}))].map(({path,lastmod})=>({url:origin+path,lastModified:lastmod,changeFrequency:'monthly' as const,priority:path==='/'?1:.7}));
}
