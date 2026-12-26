import type { Metadata } from 'next';
import NotFoundView from '@/components/ui/NotFoundView';

export const metadata: Metadata = {
  // Replaces the root layout's "index, follow" so this page only carries the single
  // noindex tag Next.js already injects automatically for a notFound() response.
  title: { absolute: 'Page not found | Thinklab Digital Solutions' },
  robots: { index: false, follow: false },
};

export default function GlobalNotFound() {
  return <NotFoundView standalone />;
}
