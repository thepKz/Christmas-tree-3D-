const release = null;
const scope = new URL(self.registration.scope);
const prefix = `giang-sinh:${scope.pathname}:`;
const version = release?.id || new URL(self.location.href).searchParams.get('build') || 'local';
const name = prefix + version;
const absolute = path => new URL(path, scope).href;
const index = absolute('index.html');
const configPath = 'gift/config.json';
const resource = /^(?:(assets|models|textures|sound|characters|wardrobe|gift|icons|ui)\/|manifest\.webmanifest$)/;
const saveData = () => self.navigator?.connection?.saveData === true;
const avatar = /^characters\/vrm\/(her|him)\.vrm$/;

function relative(url) {
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return null;
  return url.pathname.slice(scope.pathname.length);
}

async function store(cache, key, response) {
  if (response.status !== 200 || response.redirected || response.type === 'opaque') return;
  if (key !== index && (/no-store/i.test(response.headers.get('Cache-Control')) ||
      response.headers.get('Content-Type')?.includes('text/html'))) return;
  try { await cache.put(key, response.clone()); } catch {}
}

async function fetchConfig(request, cache) {
  const response = await fetch(request, { cache, priority: 'high', signal: AbortSignal.timeout(8000) });
  if (response.ok) {
    const gift = await response.clone().json();
    if (!Array.isArray(gift?.letter) || !gift.letter.length || !gift.letter.every(line => typeof line === 'string') ||
        typeof gift.fromName !== 'string' || (gift.passcode !== undefined && typeof gift.passcode !== 'string')) {
      throw new Error('Invalid letter');
    }
  }
  return response;
}

async function precache() {
  const cache = await caches.open(name);
  const page = await fetch(index, { cache: 'no-cache', signal: AbortSignal.timeout(15000) });
  if (!page.ok) throw new Error('index.html');
  const html = await page.clone().text();
  const paths = [...html.matchAll(/(?:href|src)=["'](?:\.\/|\/)?(assets\/[^"']+)["']/g)].map(match => absolute(match[1]));
  if (!paths.length) throw new Error('assets');
  await cache.addAll([...new Set(paths)].map(url => new Request(url, { signal: AbortSignal.timeout(30000) })));
  await cache.put(index, page);
  const defer = !self.registration.active && new URL(self.location.href).searchParams.get('warm') === 'page';
  if (release && !saveData() && !defer) await warm(release.paths);
}

let warming;
async function warm(paths) {
  const cache = await caches.open(name);
  const pending = [...new Set(paths.includes(configPath) ? [configPath, ...paths] : paths)];
  async function download() {
    while (pending.length) {
      const path = pending.shift();
      if (typeof path !== 'string' || !resource.test(path)) continue;
      const url = new URL(path, scope);
      if (!resource.test(relative(url) ?? '')) continue;
      try {
        if (await cache.match(url.href)) continue;
        const response = path === configPath ? await fetchConfig(url.href, 'no-cache')
          : await fetch(url.href, {
            cache: path.startsWith('assets/') ? 'default' : 'no-cache', priority: 'low', signal: AbortSignal.timeout(30000),
          });
        await store(cache, url.href, response);
      } catch {}
    }
  }
  await Promise.all([download(), download(), download()]);
}

self.addEventListener('install', event => event.waitUntil(precache()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const stale = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== name);
    await Promise.all(stale.map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'vrm') {
    const { who, bytes } = event.data;
    if ((who !== 'her' && who !== 'him') || !(bytes instanceof ArrayBuffer) || bytes.byteLength < 24) return;
    const header = new DataView(bytes);
    if (header.getUint32(0,true) !== 0x46546c67 || header.getUint32(4,true) !== 2 || header.getUint32(8,true) !== bytes.byteLength) return;
    const key = absolute(`characters/vrm/${who}.vrm`);
    event.waitUntil(caches.open(name).then(cache => store(cache,key,new Response(bytes,{
      headers:{'Content-Type':'application/octet-stream','Content-Length':String(bytes.byteLength)},
    }))));
    return;
  }
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.paths) || saveData()) return;
  warming ??= warm(release?.paths ?? event.data.paths).finally(() => { warming = undefined; });
  event.waitUntil(warming);
});

async function slice(response, range) {
  if (!range || response.status !== 200) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || !(match[1] || match[2])) return response;
  const body = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, body.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(body.size - 1, Number(match[2])) : body.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.size}` } });
  const headers = new Headers(response.headers);
  headers.delete('Content-Encoding');
  headers.set('Content-Range', `bytes ${start}-${end}/${body.size}`);
  headers.set('Content-Length', String(end - start + 1));
  headers.set('Accept-Ranges', 'bytes');
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

async function respond(event, path, page) {
  const { request } = event;
  const fresh = page || /^(gift\/|icons\/|ui\/|manifest\.webmanifest$)/.test(path);
  const cache = await caches.open(name).catch(() => null);
  const key = page ? index : request.url;
  const range = request.headers.get('Range');
  if (!fresh) {
    const saved = avatar.test(path) && request.cache === 'reload' ? undefined : await cache?.match(key);
    if (request.method === 'HEAD') {
      return saved ? new Response(null, { status: saved.status, headers: saved.headers }) : fetch(request);
    }
    if (saved) return slice(saved, range);
  }
  try {
    const response = path === configPath ? await fetchConfig(request, request.cache)
      : await fetch(request, fresh ? { signal: AbortSignal.timeout(4500) } : undefined);
    if (response.status < 500) {
      if (cache && !range && (!page || response.headers.get('Content-Type')?.includes('text/html'))) {
        event.waitUntil(store(cache, key, response));
      }
      return response;
    }
  } catch {}
  const backup = await cache?.match(key);
  return backup ? slice(backup, range) : new Response(null, { status: 503 });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const path = relative(new URL(request.url));
  if (path === null || path === 'ws' || path.startsWith('ws/')) return;
  if (request.method !== 'GET' && !(request.method === 'HEAD' && /^(models|characters|wardrobe)\/.*\.glb$/i.test(path))) return;
  const page = path === '' || path === 'index.html';
  if (!page && !resource.test(path)) return;
  event.respondWith(respond(event, path, page));
});
