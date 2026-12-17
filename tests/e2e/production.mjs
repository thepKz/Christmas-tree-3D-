import { execFileSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rmdir, unlink } from 'node:fs/promises';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { createRoomServer, invite } from '../../server/room.mjs';

const mime = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'application/javascript',
  webmanifest: 'application/manifest+json', json: 'application/json', jpg: 'image/jpeg', png: 'image/png',
  webp: 'image/webp', mp3: 'audio/mpeg', mp4: 'video/mp4', glb: 'model/gltf-binary', vrm: 'application/octet-stream',
  ktx2: 'image/ktx2', bin: 'application/octet-stream', woff2: 'font/woff2', txt: 'text/plain' };

export async function production(test) {
  const files = new Set((await readdir('dist', { recursive: true })).map(name => name.replaceAll('\\', '/')));
  if (!files.has('index.html.br')) throw Error('Run npm run build and node deploy/prepare.mjs first');
  const pem = execFileSync(process.env.QA_OPENSSL || 'openssl', ['req', '-x509', '-newkey', 'ec',
    '-pkeyopt', 'ec_paramgen_curve:P-256', '-nodes', '-days', '1', '-subj', '/CN=localhost',
    '-addext', 'subjectAltName=DNS:localhost', '-keyout', '-', '-out', '-'], { windowsHide: true });
  const spki = new X509Certificate(pem).publicKey.export({ type: 'spki', format: 'der' });
  const pin = createHash('sha256').update(spki).digest('base64');
  const directory = await mkdtemp(join(tmpdir(), 'ct-v7-'));
  let room, link;
  const stats = { sockets: 0, gift: 0, ranges: 0, br: 0 };
  const site = createServer({ key: pem, cert: pem }, async (request, response) => {
    const file = new URL(request.url, 'https://localhost').pathname.slice(1) || 'index.html';
    const type = mime[extname(file).slice(1)];
    if (!type || !files.has(file)) return response.writeHead(404).end();
    const gift = file.startsWith('gift/');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Vary', 'Accept-Encoding');
    response.setHeader('Cache-Control', gift ? 'private, no-cache' :
      ['index.html', 'sw.js'].includes(file) ? 'no-cache, no-store, must-revalidate' :
      /^assets\/[^/]+-[\w-]{8}\.\w+$/.test(file) ? 'public, max-age=31536000, immutable' :
      /^(models|textures|sound|characters|wardrobe)\//.test(file) ? 'public, max-age=604800, stale-while-revalidate=86400' : 'no-cache');
    try {
      if (gift) {
        const proof = request.headers.cookie?.match(/(?:^|;\s*)ct_gift=([^;]+)/)?.[1] ?? '';
        const auth = await fetch('http://127.0.0.1:' + room.address().port + '/verify-gift', { headers: { 'X-Gift-Grant': proof } });
        if (auth.status !== 204) return response.writeHead(403).end();
        stats.gift++;
      }
      const br = !gift && files.has(file + '.br') && request.headers['accept-encoding']?.includes('br');
      const bytes = await readFile(join('dist', file + (br ? '.br' : '')));
      response.setHeader('Content-Type', type);
      if (br) { response.setHeader('Content-Encoding', 'br'); stats.br++; }
      const range = request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if (!br) response.setHeader('Accept-Ranges', 'bytes');
      if (!br && range) {
        const start = Number(range[1]), end = Math.min(Number(range[2] || Infinity), bytes.length - 1);
        if (start > end) return response.writeHead(416).end();
        stats.ranges++;
        response.writeHead(206, { 'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.length,
          'Content-Length': end - start + 1 });
        return response.end(bytes.subarray(start, end + 1));
      }
      response.setHeader('Content-Length', bytes.length);
      response.end(bytes);
    } catch { response.writeHead(500).end(); }
  });
  try {
    await once(site.listen(0, '127.0.0.1'), 'listening');
    const origin = 'https://localhost:' + site.address().port;
    room = createRoomServer({ directory, origin });
    await once(room.listen(0, '127.0.0.1'), 'listening');
    site.on('upgrade', (...args) => { stats.sockets++; room.emit('upgrade', ...args); });
    link = new URL(await invite(directory, origin));
    link.searchParams.set('debug', 'qa');
    await test(link.href, ['--ignore-certificate-errors-spki-list=' + pin], stats);
  } finally {
    site.close();
    room?.close();
    if (link) await unlink(join(directory, link.searchParams.get('r')));
    await rmdir(directory);
  }
}
