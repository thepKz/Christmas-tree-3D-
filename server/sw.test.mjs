import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const scope = 'https://example.test/';
const code = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8');
const entry = '<script type="module" src="./assets/main.js"></script><link href="./assets/theme.css">';

async function worker(source = code, fromDisk) {
  const handlers = {}, records = new Map(), fetched = [], deleted = [];
  let offline = false;
  async function fetch(input) {
    const url = new URL(input.url ?? input);
    if (offline) throw new TypeError('offline');
    fetched.push(url.href);
    const page = ['/', '/index.html'].includes(url.pathname);
    const response = fromDisk ? await fromDisk(url) : page ? entry : url.pathname;
    return new Response(response, { headers: { 'Content-Type': page ? 'text/html' : 'application/octet-stream' } });
  }
  const cache = {
    match: async key => records.get(key)?.clone(),
    put: async (key, value) => records.set(key, value),
    addAll: async requests => {
      for (const request of requests) records.set(request.url, await fetch(request));
    },
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['giang-sinh:/:old', 'giang-sinh:/:build-2', 'unrelated'],
    delete: async key => deleted.push(key),
  };
  const self = {
    registration: { scope }, location: new URL('sw.js?build=build-2', scope),
    clients: { claim: async () => {} }, addEventListener(type, handler) { handlers[type] = handler; },
  };
  runInNewContext(source, { self, caches, fetch, URL, AbortSignal, Request, Response, Headers });
  function dispatch(type, extra) {
    let result;
    const capture = promise => { result = promise; };
    handlers[type]({ ...extra, waitUntil: capture, respondWith: capture });
    return result;
  }
  await dispatch('install');
  await dispatch('activate');
  return {
    records, fetched, deleted,
    warm: paths => dispatch('message', { data: { type: 'warm', paths } }),
    off: () => { offline = true; },
    request: (path, options) => dispatch('fetch', { request: new Request(new URL(path, scope), options) }),
  };
}

test('SW: shell install, version cleanup, no room or external requests cached', async () => {
  const run = await worker();
  assert.deepEqual(run.deleted, ['giang-sinh:/:old']);
  assert.equal(run.records.size, 3);
  assert.equal(run.request('/ws?x'), undefined);
  assert.equal(run.request('/ws/other'), undefined);
  assert.equal(run.request('https://other.test/assets/main.js'), undefined);
  assert.equal(run.request('/gift/x', { method: 'POST' }), undefined);
  await run.warm(['models/../ws', 'ws', 'https://other.test']);
  assert.equal(run.records.size, 3);
});

test('SW: cache-first media, network-first invite + gift, offline reload and range seek', async () => {
  const run = await worker();
  const paths = ['textures/forest.webp', 'models/house.glb', 'characters/her.vrm', 'sound/bell.mp3'];
  await run.warm([...paths, 'gift/config.json', 'gift/clip.mp4']);
  const before = run.fetched.length;
  for (const path of paths) assert.equal(await (await run.request(path)).text(), `/${path}`);
  assert.equal(run.fetched.length, before);
  await run.request('/?r=sample');
  await run.request('gift/config.json');
  assert.equal(run.fetched.length, before + 2);
  assert.equal(run.records.has(`${scope}?r=sample`), false);
  run.off();
  assert.equal(await (await run.request('/?r=sample')).text(), entry);
  assert.equal(await (await run.request('/gift/config.json')).text(), '/gift/config.json');
  assert.equal((await run.request('/assets/main.js')).status, 200);
  const result = await run.request('gift/clip.mp4', { headers: { Range: 'bytes=6-9' } });
  assert.equal(result.status, 206);
  assert.equal(await result.text(), 'clip');
  assert.equal((await run.request('gift/clip.mp4', { headers: { Range: 'bytes=999-' } })).status, 416);
});

if (process.env.VERIFY_DIST) test('SW: all stamped dist resources readable byte for byte offline', async context => {
  const dist = new URL('../dist/', import.meta.url);
  const source = await readFile(new URL('sw.js', dist), 'utf8');
  const release = JSON.parse(source.match(/^const release = (.+);/)[1]);
  const fromDisk = url => readFile(new URL(url.pathname.slice(1), dist));
  const run = await worker(source, fromDisk);
  run.off();
  assert.equal(run.records.size, release.paths.length + 1);
  for (const path of ['index.html', ...release.paths]) {
    const saved = await run.request(path === 'index.html' ? '/?r=sample' : path);
    const bytes = Buffer.from(await saved.arrayBuffer());
    assert.ok(bytes.equals(await fromDisk(new URL(path, scope))), path);
  }
  context.diagnostic(`offline ${run.records.size}/${release.paths.length + 1}, ${release.id}`);
});
