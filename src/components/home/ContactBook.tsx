'use client';

import dynamic from 'next/dynamic';
import { Suspense, type ReactNode } from 'react';
import { Loader } from '@/components/ui/Loader';

const LeadForm = dynamic(() => import('@/components/ui/LeadForm'), {
  loading: () => (
    <div className="lf-sheet">
      <Loader minHeight={420} />
    </div>
  ),
});

/**
 * Clean two-column home page enquiry section: editorial details on the left and the
 * LeadForm paper sheet directly beside it on the right (no book flip).
 */
export default function ContactBook({ children, source = 'home', service }: { children: ReactNode; source?: string; service?: string }) {
  return (
    <div className="home-contact-grid">
      <div className="home-contact-intro">{children}</div>
      <div className="home-contact-form">
        <Suspense
          fallback={
            <div className="lf-sheet">
              <Loader minHeight={420} />
            </div>
          }
        >
          <LeadForm source={source} service={service} />
        </Suspense>
      </div>
    </div>
  );
}
