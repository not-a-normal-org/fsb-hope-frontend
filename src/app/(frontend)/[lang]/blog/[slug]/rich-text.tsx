import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react';

import CmsImage from '@/components/site/CmsImage';
import { mediaRenditions } from '@/lib/blog';

/**
 * JSX converters for a post body. Only `upload` (an in-article image) is
 * overridden; everything else keeps the package defaults.
 *
 * The stock upload converter can't be used here: it points at Payload's own
 * `/cms-api/media/...` route, which the construction wall gates and which skips
 * next/image entirely. Covers already go straight to the public Supabase bucket
 * (see mediaPublicUrl), and body images do the same, through CmsImage so they
 * use Payload's stored sizes rather than Vercel's image optimizer.
 */
type MediaValue = {
  filename?: string | null;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  sizes?: Record<string, { filename?: string | null; width?: number | null } | undefined> | null;
};

export const articleConverters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  upload: ({ node }) => {
    // `value` is a bare id until Payload populates it (depth >= 1 on the query).
    const doc = typeof node.value === 'object' && node.value ? (node.value as MediaValue) : null;
    const renditions = mediaRenditions(doc);
    if (renditions.length === 0) return null;
    if (doc?.mimeType && !doc.mimeType.startsWith('image')) return null;

    const caption = (node.fields as { caption?: unknown } | undefined)?.caption;
    const captionText = typeof caption === 'string' ? caption.trim() : '';

    return (
      <figure>
        <CmsImage
          renditions={renditions}
          // Media alt is required in the CMS; the caption covers a blank one, so a
          // body image never ships with an empty alt.
          alt={doc?.alt?.trim() || captionText}
          width={doc?.width ?? 1600}
          height={doc?.height ?? 900}
          sizes="(min-width: 720px) 672px, 100vw"
          className="h-auto w-full"
        />
        {captionText ? <figcaption>{captionText}</figcaption> : null}
      </figure>
    );
  },
});
