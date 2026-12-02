import { LOCALES, type Locale } from '@/i18n/config';

/**
 * Pure helpers for post preview, safe to import from the Payload config
 * (Posts `admin.preview`). The session check lives in preview.server.ts, which
 * the config must not import: it pulls in the Payload client and next/headers.
 */
export const PREVIEW_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isPreviewLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** The URL the CMS Preview button opens. Relative, so it stays on the CMS's own host. */
export function previewUrl(slug: string, locale: string): string {
  return `/api/preview?slug=${encodeURIComponent(slug)}&locale=${encodeURIComponent(locale)}`;
}
