'use client';

/**
 * A script that runs as the HTML is parsed, before the first paint. When React builds the page in
 * the browser instead (a "not found" page, for one) it could not run anyway, so it is marked as
 * plain text there, which also stops React's console warning.
 * From node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md
 */
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
