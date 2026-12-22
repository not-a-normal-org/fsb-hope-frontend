import type { CollectionConfig } from 'payload';

import { revalidateBlog } from '@/lib/revalidate-blog';

import { contentAccess } from './access';

export const Categories: CollectionConfig = {
  slug: 'categories',
  access: contentAccess,
  admin: { useAsTitle: 'name' },
  // Category names appear on the prebuilt blog pages (see revalidate-blog.ts).
  hooks: {
    afterChange: [({ doc }) => (revalidateBlog(), doc)],
    afterDelete: [({ doc }) => (revalidateBlog(), doc)],
  },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'slug', type: 'text', required: true, unique: true },
  ],
};
