import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { phonePlaza } from './lanes/PF-perf/plaza.mjs';
import { visitKey } from './src/story/visit.ts';

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5174 },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [phonePlaza(), {
    name: 'story-postcard',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const story = new URL('./src/story/', import.meta.url);
        const card = readFileSync(new URL('postcard.html', story), 'utf8')
          .replace('%PARCEL%', readFileSync(new URL('parcel.webp', story), 'base64'))
          .replace('%SNOW%', readFileSync(new URL('dusk.webp', story), 'base64'))
          .replace('%VISIT_KEY%', () => visitKey.toString());
        return html
          .replace(/<link\b[^>]*href=["']https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/gi, '')
          .replace(/<link rel="stylesheet" crossorigin/g,
            '<link rel="stylesheet" crossorigin media="print" fetchpriority="high" onload="this.media=\'all\'"')
          .replace('<body>', () => '<body>' + card);
      },
    },
  }],
});
