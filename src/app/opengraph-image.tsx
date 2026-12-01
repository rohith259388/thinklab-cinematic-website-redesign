import { ImageResponse } from 'next/og';
import { BRAND } from '@/lib/content';

export const alt = BRAND.name;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24,
          background: '#050505',
          color: '#fcfcf7',
          fontFamily: 'sans-serif',
          padding: 80,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 600, letterSpacing: -1 }}>Thinklab Digital Solutions</div>
        <div style={{ fontSize: 32, opacity: 0.7, maxWidth: 900 }}>
          SEO, Google Ads, websites, branding and automation for growing brands.
        </div>
      </div>
    ),
    { ...size },
  );
}
