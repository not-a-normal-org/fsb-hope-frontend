import 'server-only';

import { unstable_cache } from 'next/cache';

import type { Locale } from '@/i18n/config';
import { toBlogCard, type BlogCard } from './blog';
import { getPayloadClient } from './payload';
import { POSTS_TAG } from './revalidate-blog';

/**
 * Every published post as a card (newest first), in `locale` with English
 * fallback: the blog index, the category pages and each post's related list and
 * pager all read this one list.
 *
 * Cached in Next's data cache, shared across those pages and across deploys,
 * and refreshed when a post is saved in /cms (tag `posts`) or after an hour. The
 * query returns every post's full body in both languages (~1.4 MB), only to
 * count reading minutes; running it once per page view is what exhausted the
 * Supabase Free plan's egress. The cached cards are a few KB.
 *
 * Throws on a database error (nothing is cached then); callers degrade to [].
 */
export const getPublishedCards = unstable_cache(
  async (locale: Locale): Promise<BlogCard[]> => {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: 'posts',
      where: { _status: { equals: 'published' } },
      sort: '-publishedAt',
      limit: 100,
      depth: 1, // populate coverImage + category
      locale, // untranslated posts fall back to English
    });
    return docs.map(toBlogCard);
  },
  ['published-post-cards'],
  { tags: [POSTS_TAG], revalidate: 3600 },
);
