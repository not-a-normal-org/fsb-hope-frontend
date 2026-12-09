'use client';

import Image, { type ImageLoader, type ImageProps } from 'next/image';

import type { Rendition } from '@/lib/blog';

/**
 * next/image for a CMS upload, served from the copies Payload already made
 * (400 / 768 / 1600px wide, plus the original) instead of Vercel's image
 * optimizer. Every optimizer resize counts against the plan's monthly image
 * transformations, and cover images alone were exhausting it: up to ten widths
 * each, times AVIF and WebP, re-made whenever the cache expired.
 *
 * The loader maps each width in the srcset to the smallest rendition that
 * covers it, so the page stays responsive (`sizes` still decides what a phone
 * downloads) and nothing is transformed. A client component because a loader is
 * a function, which can't be passed from a server component.
 */
type CmsImageProps = Omit<ImageProps, 'src' | 'loader'> & { renditions: Rendition[] };

export default function CmsImage({ renditions, alt, ...props }: CmsImageProps) {
  const sorted = [...renditions].sort((a, b) => a.width - b.width);
  const largest = sorted[sorted.length - 1];
  const loader: ImageLoader = ({ width }) => (sorted.find((r) => r.width >= width) ?? largest).url;
  // `src` is only a key here: every URL in the markup comes from the loader. It
  // must not equal a URL the loader returns, or next/image (dev) warns that the
  // loader "does not implement width" whenever the full-size copy is the answer.
  return <Image {...props} alt={alt} src={`cms:${largest.url}`} loader={loader} />;
}
