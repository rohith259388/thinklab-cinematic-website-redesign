'use client';

import dynamic from 'next/dynamic';
import { Suspense, type ReactNode } from 'react';
import { Loader } from '@/components/ui/Loader';

const LeadForm = dynamic(() => import('@/components/ui/LeadForm'), {
  loading: () => <Loader minHeight={300} />,
});

/**
 * The enquiry section. Without children it is the short form (HomeContact). With children (the
 * Projects page) those are the details on the left and the form sits beside them.
 */
export default function ContactBook({ children, source = 'home', service }: { children?: ReactNode; source?: string; service?: string }) {
  const form = (
    <Suspense
      fallback={children ? <div className="lf-sheet"><Loader minHeight={420} /></div> : <Loader minHeight={300} />}
    >
      <LeadForm source={source} service={service} />
    </Suspense>
  );
  if (!children) return form;
  return (
    <div className="home-contact-grid">
      <div className="home-contact-intro">{children}</div>
      <div className="home-contact-form">{form}</div>
    </div>
  );
}
