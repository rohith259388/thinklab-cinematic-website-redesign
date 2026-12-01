import type { Metadata } from 'next';
import NotFoundView from '@/components/ui/NotFoundView';

export const metadata: Metadata = {
  title: '404 — Page Not Found',
  description: 'The requested page could not be found on Thinklab Digital Solutions.',
};

export default function GlobalNotFound() {
  return <NotFoundView standalone />;
}
