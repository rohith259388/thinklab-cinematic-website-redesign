import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#050505] px-6 text-center text-[#fcfcf7]">
      <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#fcfcf7]/50">404</p>
      <h1 className="text-2xl font-medium">Page not found</h1>
      <p className="max-w-sm text-[#fcfcf7]/70">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <Link href="/" className="mt-2 underline underline-offset-4">
        Back to home
      </Link>
    </div>
  );
}
