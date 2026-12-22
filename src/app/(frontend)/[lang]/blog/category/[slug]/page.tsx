import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import NavBar from '@/components/site/NavBar';
import Footer from '@/components/site/Footer';
import PageHero from '@/components/site/PageHero';
import { getPayloadClient } from '@/lib/payload';
import type { BlogCard } from '@/lib/blog';
import { absoluteUrl, breadcrumbJsonLd, pageMeta } from '@/lib/seo';
import { getMessages, resolveLocale } from '@/i18n/get-messages';
import { fmt } from '@/i18n/format';
import { localizePath, type Locale } from '@/i18n/config';
import { SITE_URL } from '@/lib/constants';
import BlogIndex from '../../BlogIndex';
import { getPublishedCards } from '@/lib/blog-data.server';

/**
 * /blog/category/[slug] — published posts filed under one category, reusing the
 * blog grid (search on, category pills off). Generic: works for any category.
 * "Guides" and "Deals" are the two surfaced in the nav. Dynamic so the build
 * doesn't need the database.
 *
 * The nav links here must never dead-end: a slug we have tailored copy for
 * (guides/deals) renders its hero + a graceful empty state even when the CMS has
 * no such category yet. Only a slug with neither a category doc nor tailored copy 404s.
 */
// Prebuilt and regenerated every five minutes (ISR), and refreshed at once when
// a post or category is saved in /cms (lib/revalidate-blog.ts). Rendered per
// request, every view pulled the posts from Supabase and blew through the Free
// plan's egress.
export const revalidate = 300;

/** No category is built at deploy (the build stays DB-independent); each is
 *  built on its first visit and then served from the cache. */
export async function generateStaticParams() {
  return [];
}

/** Tailored hero copy (`blog.category` in the dictionaries) for the marquee
 *  categories; others fall back to the CMS name. */
const TAILORED = ['guides', 'deals'] as const;

function tailoredCopy(
  locale: Locale,
  slug: string,
): { title: string; metaTitle: string; intro: string } | undefined {
  const m = getMessages(locale).blog.category;
  return (TAILORED as readonly string[]).includes(slug)
    ? m[slug as (typeof TAILORED)[number]]
    : undefined;
}

type CategoryDoc = { id: string | number; name: string; slug: string };

// A DB hiccup or an unmigrated table degrades to "no such category" rather than
// throwing a 500 — the page then decides 404 (unknown slug) vs empty state.
async function getCategory(slug: string, locale: Locale): Promise<CategoryDoc | null> {
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: 'categories',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      locale,
    });
    return (docs[0] as CategoryDoc | undefined) ?? null;
  } catch {
    return null;
  }
}

async function getPosts(categorySlug: string, locale: Locale): Promise<BlogCard[]> {
  try {
    return (await getPublishedCards(locale)).filter((c) => c.category?.slug === categorySlug);
  } catch {
    return [];
  }
}

type Params = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const [locale, { slug }] = await Promise.all([resolveLocale(params), params]);
  const category = await getCategory(slug, locale);
  const { blog } = getMessages(locale);
  const copy = tailoredCopy(locale, slug);
  const title = copy?.metaTitle ?? category?.name ?? blog.title;
  const description =
    copy?.intro ?? (category ? fmt(blog.category.filedUnder, { name: category.name }) : undefined);
  const path = `/blog/category/${slug}`;
  return pageMeta(locale, path, { title, description, robots: { index: true, follow: true } });
}

export default async function CategoryPage({ params }: Params) {
  const [locale, { slug }] = await Promise.all([resolveLocale(params), params]);
  const category = await getCategory(slug, locale);
  const { blog } = getMessages(locale);
  const copy = tailoredCopy(locale, slug);

  // Only a slug with neither a real category nor tailored copy is a true 404.
  // Guides/Deals (tailored copy) always render, empty state and all, so the nav links live.
  if (!category && !copy) notFound();

  const posts = category ? await getPosts(category.slug, locale) : [];

  const crumbs = [
    { name: blog.home, url: locale === 'en' ? SITE_URL : absoluteUrl(localizePath(locale, '/')) },
    { name: blog.title, url: absoluteUrl(localizePath(locale, '/blog')) },
    {
      name: copy?.title ?? category?.name ?? slug,
      url: absoluteUrl(localizePath(locale, `/blog/category/${slug}`)),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd(crumbs)) }}
      />
      <NavBar />
      <PageHero
        compact
        eyebrow={blog.hero.eyebrow}
        title={copy?.title ?? category?.name ?? slug}
        intro={
          copy?.intro ?? (category ? fmt(blog.category.filedUnder, { name: category.name }) : '')
        }
      />
      <BlogIndex posts={posts} m={blog.index} hideFilters />
      <Footer />
    </>
  );
}
