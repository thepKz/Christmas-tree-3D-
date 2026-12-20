// Serve dist/ and the room server on one port, for testing two players through a tunnel (ngrok).
// Usage: ROOM_ORIGIN=https://xxx.ngrok-free.app node tools/tunnel-serve.mjs [--port 4180] [--new]
// --new prints a fresh private invite link (?r=…#k=…) and keeps serving.
import { once } from 'node:events';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRoomServer, invite } from '../server/room.mjs';

const origin = new URL(process.env.ROOM_ORIGIN || 'http://localhost').origin;
const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || 4180;
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const directory = process.env.ROOM_DIR || join(homedir(), '.giang-sinh', 'rooms-tunnel');
await mkdir(directory, { recursive: true, mode: 0o700 });
const types = { html: 'text/html; charset=utf-8', js: 'application/javascript', css: 'text/css', json: 'application/json',
  glb: 'model/gltf-binary', vrm: 'application/octet-stream', ktx2: 'image/ktx2', webp: 'image/webp', png: 'image/png',
  jpg: 'image/jpeg', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', woff2: 'font/woff2',
  webmanifest: 'application/manifest+json', ico: 'image/x-icon', bin: 'application/octet-stream', wasm: 'application/wasm' };

let files = new Set();
async function scan() { files = new Set((await readdir(root, { recursive: true })).map(path => path.replaceAll('\\', '/'))); }
await scan();

const room = createRoomServer({ directory, origin });
await once(room.listen(0, '127.0.0.1'), 'listening');

const site = createServer(async (request, response) => {
  let path = decodeURIComponent(new URL(request.url, origin).pathname.slice(1)) || 'index.html';
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  try {
    if (path.startsWith('gift/')) {
      response.setHeader('Cache-Control', 'private, no-cache');
      const proof = request.headers.cookie?.match(/(?:^|;\s*)ct_gift=([^;]+)/)?.[1] ?? '';
      const auth = await fetch(`http://127.0.0.1:${room.address().port}/verify-gift`, { headers: { 'X-Gift-Grant': proof } });
      if (auth.status !== 204) return response.writeHead(403).end();
    }
    if (!files.has(path)) await scan();
    if (!files.has(path) && !path.includes('.') && request.headers.accept?.includes('text/html')) path = 'index.html';
    const type = types[path.split('.').pop()];
    if (!type || !files.has(path) || path.includes('..')) return response.writeHead(404).end();
    response.setHeader('Cache-Control', ['index.html', 'sw.js'].includes(path) ? 'no-cache, no-store, must-revalidate'
      : /^assets\//.test(path) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    response.setHeader('Content-Type', type);
    for (const [encoding, suffix] of [['br', '.br'], ['gzip', '.gz']]) {
      if (request.headers['accept-encoding']?.split(/,\s*/).includes(encoding) && files.has(path + suffix)) {
        response.setHeader('Content-Encoding', encoding);
        path += suffix;
        break;
      }
    }
    response.end(await readFile(join(root, path)));
  } catch { if (!response.headersSent) response.writeHead(500); response.end(); }
});
site.on('upgrade', (request, socket, head) => room.emit('upgrade', request, socket, head));
await once(site.listen(port, '127.0.0.1'), 'listening');
console.log(`serving dist + room on http://127.0.0.1:${port} for ${origin}`);
if (process.argv.includes('--new')) console.log('INVITE ' + await invite(directory, origin));
