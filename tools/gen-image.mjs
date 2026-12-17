// Usage: node tools/gen-image.mjs <out.png> "<prompt>" [background=auto|transparent|opaque] [size=auto]
import fs from 'node:fs';
import path from 'node:path';

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env', import.meta.url), 'utf8')
    .split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);

const [out, prompt, background = 'auto', size = 'auto'] = process.argv.slice(2);
if (!out || !prompt) { console.error('usage: gen-image.mjs out.png "prompt" [background] [size]'); process.exit(1); }

const res = await fetch(`${env.NINEROUTER_BASE}/images/generations`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${env.NINEROUTER_KEY}`,
    Accept: 'text/event-stream',
  },
  body: JSON.stringify({
    model: env.NINEROUTER_IMAGE_MODEL, prompt, n: 1, size, quality: 'auto', background,
    image_detail: 'high', output_format: 'png', watermark: false, prompt_extend: true,
  }),
});
const text = await res.text();
if (!res.ok) { console.error(res.status, text.slice(0, 2000)); process.exit(1); }

// Accept either plain JSON or an SSE stream; take the last payload that carries image data.
const payloads = [];
for (const line of text.split(/\r?\n/)) {
  const s = line.startsWith('data:') ? line.slice(5).trim() : line.trim();
  if (!s || s === '[DONE]' || !s.startsWith('{')) continue;
  try { payloads.push(JSON.parse(s)); } catch {}
}
let b64, url;
for (const p of payloads) {
  const d = p.data?.[0] ?? p;
  b64 = d.b64_json ?? p.b64_json ?? b64;
  url = d.url ?? url;
}
if (!b64 && !url) { console.error('no image in response:', text.slice(0, 1500)); process.exit(1); }
const buf = b64 ? Buffer.from(b64, 'base64') : Buffer.from(await (await fetch(url)).arrayBuffer());
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, buf);
console.log('saved', out, buf.length, 'bytes');
