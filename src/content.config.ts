import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      // A full URL or a path under public/ is used as is. A relative path to src/assets is optimized.
      heroImage: z.union([z.string().regex(/^(https?:\/\/|\/)/), image()]).optional(),
      categories: z.array(z.string()).default(['others']),
      tags: z.array(z.string()).default(['others']),
    }),
});

export const collections = { blog };
