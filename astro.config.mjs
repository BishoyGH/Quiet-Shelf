import { defineConfig } from 'astro/config';

// Set `site` to the real workers.dev address once known (used for canonical URLs/sitemap).
export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
