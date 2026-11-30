import type { Metadata } from 'next';

/** Shared page metadata: keeps canonical and og:url in sync (they were drifting apart). */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path },
  };
}
