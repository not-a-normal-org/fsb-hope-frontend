import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

import { CMS_CONTENT_ROLES, hasRole } from '@/lib/access';
import { getCurrentUser } from '@/lib/auth';
import { PREVIEW_SLUG_RE, isPreviewLocale } from '@/lib/preview-url';
import { localizePath } from '@/i18n/config';

export const dynamic = 'force-dynamic';

/**
 * GET /api/preview?slug=<slug>&locale=<en|de>: the target of the CMS Preview
 * button (see src/lib/preview.server.ts). Signed-in content editors get draft mode and a
 * redirect to the post; anyone else gets an error code and no cookie.
 */
export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('slug') ?? '';
  const locale = req.nextUrl.searchParams.get('locale') ?? 'en';
  if (!PREVIEW_SLUG_RE.test(slug) || !isPreviewLocale(locale)) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user || user.status !== 'active' || !hasRole(user, CMS_CONTENT_ROLES)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  (await draftMode()).enable();
  const res = NextResponse.redirect(new URL(localizePath(locale, `/blog/${slug}`), req.url));
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
