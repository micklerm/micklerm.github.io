import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://micklerm.github.io',
  integrations: [mdx()],
});
