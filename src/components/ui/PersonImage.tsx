'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

/** A decorative cut-out photo that disappears if its file is missing, instead of showing a broken picture. */
export default function PersonImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [missing, setMissing] = useState(false);
  // It may have failed before the page became interactive.
  useEffect(() => {
    const el = ref.current;
    if (el?.complete && el.currentSrc && !el.naturalWidth) setMissing(true);
  }, []);
  return missing ? null : <img {...props} ref={ref} alt="" onError={() => setMissing(true)} />;
}
