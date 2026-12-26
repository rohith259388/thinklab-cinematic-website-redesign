import type { Metadata } from 'next';
import NotFoundView from '@/components/ui/NotFoundView';

export const metadata: Metadata = {
  title: { absolute: 'Page not found | Thinklab Digital Solutions' },
  robots: { index: false, follow: false },
};

export default function SiteNotFound() {
  return <NotFoundView />;
}
