'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { coverProps } from '@/lib/dims';
import { BLOG_CATEGORIES } from '@/lib/blog-categories';
type Article = { slug: string; title: string; summary?: string; image: string; imageSize?: [number, number]; alt?: string; category: string; date: string };
export default function ArticleLibrary({ articles }: { articles: Article[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  // Phones list the articles 12 at a time (see .is-later); every link stays in the page for search engines.
  const [limit, setLimit] = useState(12);
  // Fixed order, topics with no posts hidden; any other category typed in Studio goes last.
  const used = new Set(articles.map(a => a.category).filter(Boolean));
  const categories = ['All', ...new Set([...BLOG_CATEGORIES.filter(c => used.has(c)), ...used])];
  const shown = articles.filter(a => (category === 'All' || a.category === category) && `${a.title} ${a.category} ${a.summary || ''}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="editorial-wrap">
      <div className="editorial-toolbar">
        <input type="search" aria-label="Search articles" placeholder="Find an idea…" value={query} onChange={e => setQuery(e.target.value)} />
        {categories.map(c => (
          <button key={c} className="filter-button" aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
        ))}
        <p className="article-count" role="status">{shown.length} {shown.length === 1 ? 'article' : 'articles'}</p>
      </div>
      <div className="article-grid">
        {shown.map((a, i) => (
          <Link key={a.slug} className={`article-card${i >= limit ? ' is-later' : ''}`} href={`/blog/${a.slug}`}>
            {a.image && (
              <div className="article-image">
                <Image
                  unoptimized={a.image.startsWith('/api/cms-media/') || a.image.startsWith('http')}
                  src={a.image}
                  alt={a.alt || a.title}
                  {...coverProps(a.imageSize)}
                  sizes="(max-width: 700px) 90vw, (max-width: 900px) 45vw, 30vw"
                  loading="lazy"
                />
              </div>
            )}
            <span className="micro-label">{a.category}</span>
            <h2>{a.title}</h2>
            {a.summary && <p className="article-summary line-clamp-2">{a.summary}</p>}
            <span className="article-read">
              {a.date}
              <span>Read article <ArrowUpRight className="inline ml-2" size={15} /></span>
            </span>
          </Link>
        ))}
      </div>
      {shown.length > limit && (
        <button type="button" className="filter-button article-more" onClick={() => setLimit(n => n + 12)}>
          Show more articles
        </button>
      )}
      {!shown.length && <p className="py-20 text-center">No articles found. Try another topic or city.</p>}
    </div>
  );
}
