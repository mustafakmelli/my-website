import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;
export type TaxonomyName = 'categories' | 'tags';

export const getPosts = async (): Promise<Post[]> =>
  (await getCollection('blog')).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

export const postUrl = (post: Post) => `/blog/${post.id}/`;

export const slugify = (text: string) => text.trim().replace(/\s+/g, '-');

export const readingMinutes = (post: Post) => Math.max(1, Math.round((post.body ?? '').split(/\s+/).length / 220));

export interface Term {
  name: string;
  slug: string;
  posts: Post[];
}

/** Every category or tag with its posts, most used first. */
export const getTerms = async (taxonomy: TaxonomyName): Promise<Term[]> => {
  const terms = new Map<string, Term>();
  for (const post of await getPosts()) {
    for (const name of new Set(post.data[taxonomy])) {
      const slug = slugify(name);
      const term = terms.get(slug) ?? { name, slug, posts: [] };
      term.posts.push(post);
      terms.set(slug, term);
    }
  }
  return [...terms.values()].sort((a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name));
};
