import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkCallouts from './src/plugins/remark-callouts.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://jaehyuk-jay.github.io',
  integrations: [
    sitemap({
      filter: (page) => !/\/(search-index\.json|rss\.xml|404)\/?$/.test(page),
    }),
  ],
  markdown: {
    remarkPlugins: [remarkCallouts],
    shikiConfig: {
      // 듀얼 테마: 라이트/다크 모두에서 문법 색이 바뀌도록 CSS 변수(--shiki-light, --shiki-dark)로 출력
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: false,
    },
  },
  build: {
    inlineStylesheets: 'auto',
  },
  devToolbar: { enabled: false },
});
