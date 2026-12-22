import type { CollectionConfig } from 'payload';

import { notifyIndexNow } from '@/lib/indexnow';
import { withPublishedAt } from '@/lib/post-published-at';
import { previewUrl } from '@/lib/preview-url';
import { revalidateBlog } from '@/lib/revalidate-blog';

import { contentAccess, publishedOrEditor } from './access';

/** Slugify a title: lowercase, strip punctuation, hyphenate. */
const formatSlug = (val: string): string =>
  val
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * Blog posts (docs/plans/06).
 * - Drafts enabled (autosave): authors write privately and publish explicitly;
 *   only `_status: published` renders publicly (see the /blog queries), and the
 *   read rule keeps drafts out of the public REST API as well.
 * - `slug` auto-generates from the title when left blank.
 * - Byline is a fixed constant — NEVER a real-name author field
 *   (non-negotiable in docs/plans/00).
 * - Per-post SEO (meta title/description/image) is added by the SEO plugin in
 *   payload.config.ts as a "Meta" tab.
 */
export const Posts: CollectionConfig = {
  slug: 'posts',
  access: { ...contentAccess, read: publishedOrEditor },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'publishedAt'],
    // The editor's Preview button: opens the post with its latest saved draft
    // (src/lib/preview.server.ts). Hidden until the post has a slug.
    preview: (doc, { locale }) =>
      typeof doc.slug === 'string' && doc.slug ? previewUrl(doc.slug, locale) : null,
  },
  versions: {
    drafts: { autosave: true },
    maxPerDoc: 20,
  },
  // Tell IndexNow engines (Bing → ChatGPT search, Copilot) the moment a post goes
  // live or changes, in every language (src/lib/indexnow.ts). Draft autosaves
  // don't touch the public page, so only published saves ping; a renamed slug
  // pings the old URL too, so engines drop it.
  hooks: {
    // A published post always has a date; see src/lib/post-published-at.ts.
    beforeChange: [({ data, originalDoc }) => withPublishedAt(data, originalDoc)],
    afterChange: [
      async ({ doc, previousDoc }) => {
        // Any save can change what the prebuilt blog pages show (a publish, an
        // unpublish, an edit to a live post); drafts of unpublished posts don't,
        // but refreshing for them is harmless.
        revalidateBlog();
        if (doc._status === 'published' && doc.slug) {
          const paths = [`/blog/${doc.slug}`];
          if (previousDoc?.slug && previousDoc.slug !== doc.slug) paths.push(`/blog/${previousDoc.slug}`);
          await notifyIndexNow(paths, `post ${doc.slug}`);
        }
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        revalidateBlog();
        if (doc._status === 'published' && doc.slug) {
          await notifyIndexNow([`/blog/${doc.slug}`], `deleted post ${doc.slug}`);
        }
        return doc;
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Auto-generated from the title if left blank.',
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => value || (data?.title ? formatSlug(String(data.title)) : value),
        ],
      },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      localized: true,
      admin: { description: 'Short summary — used for previews and the meta description.' },
    },
    { name: 'content', type: 'richText', localized: true },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        description: 'Set automatically the first time the post is published. Fill it in yourself only to backdate.',
      },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Upload at 1600 px wide, 16:9 (1600×893). The blog grid crops to 16:10 and the ' +
          '“Latest” featured card crops tighter, so keep the subject in the middle 60% ' +
          'and no text in frame. See docs/blog-guide/images.md.',
      },
    },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      name: 'author',
      type: 'text',
      defaultValue: 'Saver Miles Team',
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
};
