// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { remarkAnimatedEmoji } from './src/utils/remark-animated-emoji.mjs';

// https://astro.build/config
export default defineConfig({
  site: "https://pixelog.net",
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    remarkPlugins: [remarkAnimatedEmoji],
  },
});
