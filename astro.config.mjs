import { satteri } from '@astrojs/markdown-satteri';
import { defineConfig } from 'astro/config';

// Set `site` to the real workers.dev address once known (used for canonical URLs/sitemap).
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  markdown: {
    processor: satteri({
      features: { gfm: { footnotes: { label: 'الحواشي', backLabel: 'العودة إلى موضع الحاشية {reference}' } } },
    }),
  },
  build: { format: 'directory' },
});
