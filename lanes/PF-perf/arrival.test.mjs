import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { phonePlaza } from './plaza.mjs';
import { payload } from '../../src/story/load.ts';
import { playOpening } from '../../src/story/opening.ts';

test('PF9: handset at 150 ms needs the pack even on 4G, not fast, desktop or forced full quality', () => {
  const invitation = fileURLToPath(new URL('../../src/net/invitation.ts', import.meta.url)).replaceAll('\\', '/');
  const bundle = {
    pack: { type:'asset', names:['plaza.json'], fileName:'pack.json' },
    entry: { type:'chunk', moduleIds:[invitation], fileName:'early.js' },
  };
  const html = phonePlaza().transformIndexHtml.handler('<head><script type="module" src="app.js"></script></head>', { bundle });
  const script = html.split('<script>')[1].split('</script>')[0];
  function loaded(latency, coarse = true, search = '', effectiveType = '4g') {
    const links = [];
    runInNewContext(script, {
      performance: { getEntriesByType: () => [{ responseStart:latency + 20, requestStart:20 }] },
      navigator: { connection:{ effectiveType } }, location: { search }, URLSearchParams,
      document: { createElement: () => ({}), head:{ append: link => links.push(link.id) }, documentElement:{ dataset:{} } },
      matchMedia: () => ({ matches:coarse }), addEventListener() {},
    });
    return links;
  }
  assert.deepEqual(loaded(150), ['plaza-pack']);
  assert.deepEqual(loaded(10), []);
  assert.deepEqual(loaded(150, false), []);
  assert.deepEqual(loaded(10, true, '', '3g'), ['plaza-pack']);
  for (const tier of [1, 2]) assert.deepEqual(loaded(150, true, '?tier=' + tier), []);
});

test('PF9: meter counts completed compressed downloads, not inlined, failed or blob previews', () => {
  assert.equal(payload([
    { name:'https://localhost/assets/index.js', encodedBodySize:350, decodedBodySize:900 },
    { name:'https://localhost/assets/plaza.json', encodedBodySize:220 },
    { name:'https://localhost/gift/config.json', encodedBodySize:31, responseStatus:403 },
    { name:'blob:https://localhost/icon', encodedBodySize:50 },
    { name:'data:image/webp;base64,AAAA', encodedBodySize:3 },
  ], 'download'), 570);
});

test('PF9: an already open letter launches on the first render tick and docks once', () => {
  const events = [];
  const opening = playOpening(10, {
    launch: () => events.push('fly'),
    fly: (progress, light) => events.push([progress, light]),
    dock: () => events.push('dock'),
  }, true);
  opening.update(10);
  opening.update(12.85);
  opening.finish();
  assert.deepEqual(events, ['fly', [0, 0], [1, 1], 'dock']);
});
