'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { Loader } from '@/components/ui/Loader';

const LeadForm = dynamic(() => import('@/components/ui/LeadForm'), {
  loading: () => <Loader minHeight={300} />,
});

/** The home page enquiry: the short version of LeadForm. */
export default function ContactBook() {
  return (
    <Suspense fallback={<Loader minHeight={300} />}>
      <LeadForm source="home" />
    </Suspense>
  );
}
