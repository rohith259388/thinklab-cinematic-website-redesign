'use client';

import { useEffect, useState } from 'react';

/** The empty place's name tag: one role at a time, changing every couple of seconds. */
export default function RoleRoll({ roles }: { roles: string[] }) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (roles.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setAt((i) => (i + 1) % roles.length), 2200);
    return () => clearInterval(timer);
  }, [roles.length]);

  return <span key={at} className="crh-role">{roles[at] ?? 'You'}</span>;
}
