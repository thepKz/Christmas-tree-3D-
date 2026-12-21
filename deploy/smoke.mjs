import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export async function smoke(base, grant) {
  const site = new URL(base);
  assert(['https:', 'http:'].includes(site.protocol) && site.href === `${site.origin}/`, 'Use a bare origin, not an invitation');
  const html = { Accept: 'text/html' };
  const revalidate = /\bno-cache\b/;
  const week = /\bmax-age=604800\b/;
  const immutable = /\bmax-age=31536000\b.*\bimmutable\b/;
  async function get(path, status, type, policy, headers = {}) {
    const response = await fetch(new URL(path, site), {
      headers: { 'accept-encoding': 'identity', ...headers }, redirect: 'error', signal: AbortSignal.timeout(15000),
    });
    const header = key => response.headers.get(key) ?? '';
    assert.equal(response.status, status, `${path}: expected ${status}, got ${response.status}`);
    assert.equal(header('x-content-type-options'), 'nosniff', path);
    assert.equal(header('referrer-policy'), 'no-referrer', path);
    const cache = header('cache-control');
    assert.match(cache, policy, `${path}: ${cache}`);
    if (policy !== immutable) assert.doesNotMatch(cache, /immutable/, path);
    if (path.startsWith('/gift/')) assert.match(cache, /\bprivate\b/, path);
    // text/javascript is the current standard JS type (RFC 9239); nginx sends application/javascript, Caddy text/javascript
    const same = (got, want) => got === want || (want === 'application/javascript' && got === 'text/javascript');
    if (type) assert.ok(same(header('content-type').split(';')[0], type), `${path}: ${header('content-type')}`);
    const encoding = headers['accept-encoding'];
    if (encoding) {
      assert.equal(header('content-encoding'), encoding, path);
      assert.match(header('vary'), /accept-encoding/i, path);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  const index = await get('/index.html', 200, 'text/html', revalidate, html);
  assert(index.equals(await get('/', 200, 'text/html', revalidate, html)));
  const entry = index.toString().match(/src="(?:\.\/|\/)(assets\/[^"/]+-[\w-]{8}\.js)"/)?.[1];
  assert(entry, 'Missing hashed JS entry');
  const worker = await get('/sw.js', 200, 'application/javascript', revalidate);
  const release = JSON.parse(worker.toString().match(/^const release = (.+);/)?.[1] ?? 'null');
  assert(release?.paths.includes(entry) && !release.paths.some(path => /\.(?:br|gz)$/.test(path)), 'Run deploy/prepare.mjs');
  console.log(`OK / /index.html /sw.js 200 no-cache, release ${release.id}`);

  const bundle = await get('/' + entry, 200, 'application/javascript', immutable);
  for (const encoding of ['br', 'gzip']) {
    const decoded = await get('/' + entry, 200, 'application/javascript', immutable, { 'accept-encoding': encoding });
    assert(bundle.equals(decoded), `Wrong ${encoding} payload`);
  }
  console.log(`OK /${entry} immutable, br = gzip = identity (${bundle.length} bytes)`);

  await get('/gift/config.json', 403, null, revalidate);
  if (grant) {
    const response = await get('/gift/config.json', 200, 'application/json', revalidate, { Cookie: `ct_gift=${grant}` });
    let gift;
    try { gift = JSON.parse(response); } catch { throw new Error('Invalid gift response'); }
    assert(Array.isArray(gift.letter) && gift.letter.length && typeof gift.fromName === 'string');
  }
  console.log(`OK /gift/config.json private, no-cache: anonymous 403${grant ? ', invited 200 JSON' : ''}`);

  const model = release.paths.find(path => /^models\/[\w./-]+\.glb$/i.test(path));
  assert(model, 'Missing GLB in the offline manifest');
  const glb = await get('/' + model, 200, 'model/gltf-binary', week);
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  const webp = await get('/textures/DEP-deploy/noel.webp', 200, 'image/webp', week);
  assert.equal(createHash('sha256').update(webp).digest('hex'), '2509853d8742039e0b87178300c2a38b963a6c0b0e9b705a37f0fc13b46493ae');
  console.log(`OK /${model} glTF 2 (${glb.length} bytes), WebP SHA-256, max-age=604800`);

  for (const path of ['/models/dep-missing.glb', '/textures/dep-missing.webp', '/missing.glb', '/_gift_access', '/verify-gift']) {
    await get(path, 404, null, revalidate, html);
  }
  await get('/noel', 404, null, revalidate, { Accept: 'application/json' });
  assert(index.equals(await get('/noel', 200, 'text/html', revalidate, html)));
  console.log('OK missing GLB/WebP and internal URLs 404, /noel HTML 200 JSON 404');
}

if (import.meta.main) {
  if (!process.argv[2]) throw new Error('Usage: node deploy/smoke.mjs https://example.com');
  await smoke(process.argv[2]);
}
