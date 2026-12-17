import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { build } from 'vite';

async function builtHtml() {
  if (process.env.VERIFY_DIST) return readFile(new URL('../../dist/index.html', import.meta.url), 'utf8');
  const { output } = await build({ logLevel: 'error', build: { write: false } });
  return output.find(file => file.fileName === 'index.html').source;
}

test('built index.html embeds one self-contained postcard without Google Fonts', async () => {
  const html = await builtHtml();
  assert.equal(html.match(/id="gs-postcard"/g)?.length ?? 0, 1, 'expected one opening card');
  for (const name of ['parcel.webp', 'dusk.webp']) {
    const data = await readFile(new URL(name, import.meta.url), 'base64');
    assert.ok(html.includes(`data:image/webp;base64,${data}`), `missing inline ${name}`);
  }
  assert.match(html, /<link rel="stylesheet"[^>]*media="print"[^>]*onload="this.media='all'"/);
  assert.doesNotMatch(html, /%(?:PARCEL|SNOW|VISIT_KEY)%/);
  assert.doesNotMatch(html, /fonts\.(?:googleapis|gstatic)\.com/i);
});
