import { revalidatePath, revalidateTag } from 'next/cache';

/** Cache tag of the shared post-card list (blog-data.server.ts). Defined here, not
 *  there: Payload collections import this file, and seed scripts load them
 *  outside Next, where that module's 'server-only' import throws. */
export const POSTS_TAG = 'posts';

/**
 * Refresh every prebuilt page that shows posts, after a post or category is
 * saved, published, unpublished or deleted in /cms.
 *
 * The blog pages are ISR (regenerated every five minutes) rather than rendered
 * per request: rendered per request, each view of any blog page pulled every
 * post's full text in both languages from Supabase (~1.4 MB), which is what put
 * the Free plan's database egress at 280%. This keeps edits instant anyway.
 *
 * Outside a Next request (seed scripts under `payload run`) revalidatePath
 * throws; the pages then refresh on their own timer.
 */
export function revalidateBlog(): void {
  try {
    // The shared card list (blog-data.server.ts), expired now so the pages
    // below rebuild from fresh data.
    revalidateTag(POSTS_TAG, { expire: 0 });
    revalidatePath('/[lang]/blog', 'page');
    revalidatePath('/[lang]/blog/[slug]', 'page');
    revalidatePath('/[lang]/blog/category/[slug]', 'page');
    revalidatePath('/[lang]/blog/feed.xml');
    revalidatePath('/[lang]/blog/[slug]/og');
    revalidatePath('/llms.txt');
    revalidatePath('/sitemap.xml');
  } catch {
    /* not in a Next request context */
  }
}
