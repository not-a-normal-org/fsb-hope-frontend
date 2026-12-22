import type { Metadata } from 'next';

import NavBar from '@/components/site/NavBar';
import Footer from '@/components/site/Footer';
import PageHero from '@/components/site/PageHero';
import type { BlogCard } from '@/lib/blog';
import { absoluteUrl, breadcrumbJsonLd, pageMeta } from '@/lib/seo';
import { getMessages, resolveLocale, type LangParams } from '@/i18n/get-messages';
import { localizePath, type Locale } from '@/i18n/config';
import { SITE_NAME } from '@/lib/constants';
import BlogIndex from './BlogIndex';
import { getPublishedCards } from '@/lib/blog-data.server';

/**
 * /blog — index of published posts (docs/plans/02, 06). Dynamic: queries the
 * CMS at request time so the build doesn't need the database. The server maps
 * each post to a small card shape and hands it to the client grid, which owns
 * search + category filtering.
 *
 * Lists published posts only. Editors preview a draft from the post's Preview
 * button in /cms, which opens the post page in draft mode (src/lib/preview.server.ts).
 */
// Prebuilt and regenerated every five minutes (ISR), and refreshed at once when
// a post or category is saved in /cms (lib/revalidate-blog.ts). Rendered per
// request, every view pulled the posts from Supabase and blew through the Free
// plan's egress.
export const revalidate = 300;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { metaTitle: title, description } = getMessages(locale).blog;
  const meta = pageMeta(locale, '/blog', { title, description, robots: { index: true, follow: true } });
  return {
    ...meta,
    alternates: {
      ...meta.alternates,
      types: { 'application/rss+xml': absoluteUrl(localizePath(locale, '/blog/feed.xml')) },
    },
  };
}

// A DB hiccup or an unmigrated `posts` table degrades to an empty grid (the
// grid's own "just getting started" empty state) instead of a 500.
async function getPosts(locale: Locale): Promise<BlogCard[]> {
  try {
    return await getPublishedCards(locale);
  } catch {
    return [];
  }
}

export default async function BlogIndexPage({ params }: { params: LangParams }) {
  const locale = await resolveLocale(params);
  const posts = await getPosts(locale);
  const m = getMessages(locale).blog;

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `${SITE_NAME} — Blog`,
    url: absoluteUrl(localizePath(locale, '/blog')),
    description: m.description,
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: absoluteUrl(localizePath(locale, `/blog/${p.slug}`)),
      datePublished: p.publishedAt || undefined,
    })),
  };
  const crumbs = [
    { name: m.home, url: absoluteUrl(localizePath(locale, '/')) },
    { name: m.title, url: absoluteUrl(localizePath(locale, '/blog')) },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }} />
      <NavBar />
      <PageHero compact {...m.hero} />
      <BlogIndex posts={posts} m={m.index} />
      <Footer />
    </>
  );
}
