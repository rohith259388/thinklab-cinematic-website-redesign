'use client';

import Image from 'next/image';
import { coverProps } from '@/lib/dims';
import Link from 'next/link';
import { ArrowUpRight, Clock } from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';
import { CmsText } from '@/components/cms/Canvas';

export interface HomeInsightItem {
  title: string;
  summary?: string;
  /** Longer preview (summary + opening paragraphs), used where a card has room. */
  excerpt?: string;
  date: string;
  tag: string;
  slug: string;
  image?: string;
  imageSize?: [number, number];
  readTime?: string;
}

const LEGACY_BOILERPLATE_PREFIX = 'We help businesses increase online visibility, attract qualified customers';

function getVisibleIntro(summary?: string): string | null {
  if (!summary) return null;
  const clean = summary.trim();
  if (!clean || clean.startsWith(LEGACY_BOILERPLATE_PREFIX)) return null;
  return clean;
}

function CardImage({
  src,
  size,
  alt,
  className = '',
  sizes,
}: {
  src?: string;
  size?: [number, number];
  alt: string;
  className?: string;
  sizes: string;
}) {
  if (!src) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#2a1170] via-[#180a40] to-[#0b0a12] ${className}`}
        aria-hidden="true"
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      {...coverProps(size)}
      unoptimized={src.startsWith('/api/cms-media/') || src.startsWith('http')}
      sizes={sizes}
      loading="lazy"
      className={`object-contain ${className}`}
    />
  );
}

/**
 * Homepage insights set like a magazine spread: a lead story and a smaller second one
 * (stacked on phones). Styles live in home-sections.css (.hx-post*).
 */
export default function InsightsBento({ insights }: { insights: HomeInsightItem[] }) {
  return (
    <div className="hx-posts">
      {insights.map((post, i) => {
        const intro = getVisibleIntro(post.summary) && (post.excerpt || post.summary);
        return (
          <Reveal key={post.slug || post.title} delay={0.04 + i * 0.08}>
            <Link href={post.slug ? `/blog/${post.slug}` : '/blog'} className="hx-post group">
              <div className="hx-post-cover">
                <CardImage
                  src={post.image}
                  size={post.imageSize}
                  alt={post.title}
                  sizes={i ? "(max-width: 900px) 100vw, 34vw" : "(max-width: 900px) 100vw, 60vw"}
                  className="transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </div>
              <div className="hx-post-body">
                <div className="hx-post-meta">
                  <span className="hx-post-tag">{post.tag}</span>
                  {post.date && <span>{post.date}</span>}
                  {post.readTime && (
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} />
                      {post.readTime}
                    </span>
                  )}
                </div>
                <h3>
                  <CmsText field={`home.blog.${i}.title`}>{post.title}</CmsText>
                </h3>
                {intro && <p>{intro}</p>}
                <span className="hx-post-go" aria-hidden="true">
                  <ArrowUpRight size={18} />
                </span>
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
