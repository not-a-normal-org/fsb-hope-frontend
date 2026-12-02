import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/preview/exit?to=<path>: turn draft mode off and go back to the page.
 * `to` must be a same-site path (leading "/", not "//"), so this can't be used
 * as an open redirect.
 */
export async function GET(req: NextRequest) {
  (await draftMode()).disable();
  const to = req.nextUrl.searchParams.get('to') ?? '';
  const safe = /^\/(?![/\\])[^\s]*$/.test(to) ? to : '/blog';
  const res = NextResponse.redirect(new URL(safe, req.url));
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
