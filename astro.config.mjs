import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://mustafakmelli.me',
  prefetch: { prefetchAll: true },
  integrations: [sitemap()],
  // The blog used to be paginated. It now fits on one page.
  redirects: { '/blog/2': '/blog/' },
  markdown: { shikiConfig: { theme: 'vitesse-dark' } },
  vite: { plugins: [tailwindcss()] },
});
