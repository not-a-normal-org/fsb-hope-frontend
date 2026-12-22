import { ImageResponse } from 'next/og';

import { hasLocale } from '@/i18n/config';
import { getMessages } from '@/i18n/get-messages';
import { getPayloadClient } from '@/lib/payload';

/**
 * Auto-generated, branded Open Graph image for a post — 1200×630, the post
 * title on the Saver Miles dark-blue look. Used as the default social preview;
 * a per-post `meta.image` override (SEO plugin) takes precedence in the page's
 * metadata. Built on first request and cached for a day, refreshed at once
 * when a post is saved (lib/revalidate-blog.ts).
 */
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}
const SIZE = { width: 1200, height: 630 };

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
) {
  const { lang, slug } = await params;
  const { tagline } = getMessages(hasLocale(lang) ? lang : 'en').blog.og;

  let title = 'Saver Miles';
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: 'posts',
      where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      limit: 1,
      depth: 0,
      locale: hasLocale(lang) ? lang : 'en', // falls back to the English title
      select: { title: true },
    });
    if (docs[0]?.title) title = String(docs[0].title);
  } catch {
    /* fall back to the brand title */
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px',
          background: 'linear-gradient(135deg, #0F2038 0%, #060B14 72%)',
          color: '#EAF1FB',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-0.01em' }}>Saver Miles</div>
          <div style={{ width: 120, height: 4, borderRadius: 4, background: '#0E7C50' }} />
        </div>

        <div style={{ display: 'flex', fontSize: 68, fontWeight: 700, lineHeight: 1.1, maxWidth: 1000 }}>
          {title}
        </div>

        <div style={{ display: 'flex', fontSize: 26, color: '#6FA8DC', letterSpacing: '0.04em' }}>
          {tagline}
        </div>
      </div>
    ),
    SIZE,
  );
}
