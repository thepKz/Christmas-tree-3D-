import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rmdir, unlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRoomServer, invite } from '../server/room.mjs';
import { giftGrant, invitation } from '../src/net/sync.ts';
import { smoke } from './smoke.mjs';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const files = new Set((await readdir(root, { recursive: true })).map(path => path.replaceAll('\\', '/')));
const types = { html: 'text/html', js: 'application/javascript', json: 'application/json', glb: 'model/gltf-binary',
  vrm: 'application/octet-stream', ktx2: 'image/ktx2', webp: 'image/webp' };
const directory = await mkdtemp(join(tmpdir(), 'ct-deploy-'));
const origin = 'http://localhost';
const room = createRoomServer({ directory, origin });
const site = createServer(async (request, response) => {
  let path = new URL(request.url, origin).pathname.slice(1) || 'index.html';
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Vary', 'Accept-Encoding');
  response.setHeader('Cache-Control', 'no-cache');
  try {
    if (path.startsWith('gift/')) {
      response.setHeader('Cache-Control', 'private, no-cache');
      const proof = request.headers.cookie?.match(/(?:^|;\s*)ct_gift=([^;]+)/)?.[1] ?? '';
      const auth = await fetch(`http://127.0.0.1:${room.address().port}/verify-gift`, { headers: { 'X-Gift-Grant': proof } });
      if (auth.status !== 204) return response.writeHead(403).end();
    }
    if (!files.has(path) && /^[^./]+$/.test(path) && !/^(_gift_access|verify-gift|ws|gift|api)$/.test(path) &&
        request.headers.accept?.includes('text/html')) path = 'index.html';
    const type = types[path.split('.').pop()];
    if (!type || !files.has(path)) return response.writeHead(404).end();
    if (/^assets\/[^/]+-[\w-]{8}\.\w+$/.test(path)) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (/^(models|textures|sound|characters|wardrobe)\//.test(path)) response.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    if (['index.html', 'sw.js'].includes(path)) response.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.setHeader('Content-Type', type);
    for (const [encoding, suffix] of [['br', '.br'], ['gzip', '.gz']]) {
      if (request.headers['accept-encoding']?.split(/,\s*/).includes(encoding) && files.has(path + suffix)) {
        response.setHeader('Content-Encoding', encoding);
        path += suffix;
        break;
      }
    }
    response.end(await readFile(join(root, path)));
  } catch { response.writeHead(500).end(); }
});

const link = invitation(new URL(await invite(directory, origin)));
try {
  for (const server of [room, site]) await once(server.listen(0, '127.0.0.1'), 'listening');
  await smoke(`http://127.0.0.1:${site.address().port}`, await giftGrant(link));
} finally {
  site.close();
  room.close();
  await unlink(join(directory, link.room));
  await rmdir(directory);
}
