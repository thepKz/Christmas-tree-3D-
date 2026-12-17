import { readFileSync } from 'node:fs';
import { defineConfig, mergeConfig } from 'vite';
import base from '../../vite.config.ts';
import { visitKey } from '../../src/story/visit.ts';

export default mergeConfig(base, defineConfig({
  plugins: [{
    name: 'story-postcard',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const parcel = readFileSync('src/story/parcel.webp');
        const snow = readFileSync('lanes/G-story/dusk.webp');
        const card = readFileSync('lanes/G-story/postcard.html', 'utf8')
          .replace('%PARCEL%', parcel.toString('base64'))
          .replace('%SNOW%', snow.toString('base64'))
          .replace('%VISIT_KEY%', () => visitKey.toString());
        return html
          .replace(/<link [^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/g, '')
          .replace(/<link rel="stylesheet" crossorigin/g,
            '<link rel="stylesheet" crossorigin media="print" fetchpriority="high" onload="this.media=\'all\'"')
          .replace('<body>', () => '<body>' + card);
      },
    },
  }],
}));
