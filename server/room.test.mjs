import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once, on } from 'node:events';
import { mkdtemp, readdir, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { WebSocket } from 'ws';
import { createRoomServer, invite } from './room.mjs';
import { connect, invitation, giftGrant } from '../src/net/sync.ts';
import { setTimeout as pause } from 'node:timers/promises';

const origin = 'https://christmas.example';
const walking = { type: 'pose', position: { x: 0, y: 0, z: 2 }, velocity: { x: 2, y: 0, z: 0 },
  anim: 'walk', character: 'her', yaw: -1 };
const event = action => ({ type: 'event', action });

async function setup(context) {
  let now = 0;
  const directory = await mkdtemp(join(tmpdir(), 'giang-sinh-'));
  const server = createRoomServer({ directory, origin, clock: () => now });
  const clients = [];
  context.after(async () => {
    for (const client of clients) client.terminate();
    await new Promise(resolve => server.close(resolve));
    for (const file of await readdir(directory)) await unlink(join(directory, file));
    await rmdir(directory);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `ws://127.0.0.1:${server.address().port}/ws`;
  const link = new URL(await invite(directory, origin));
  function open(from = origin) {
    const socket = new WebSocket(url, { origin: from });
    clients.push(socket);
    return socket;
  }
  async function enter({ id = randomUUID(), invitation = link, reject, key = invitation.hash.slice(3) } = {}) {
    const socket = open();
    const queue = on(socket, 'message', { close: ['close'] });
    const read = async () => JSON.parse((await queue.next()).value[0].toString());
    const send = message => socket.send(JSON.stringify(message));
    const challenge = await read();
    assert.equal(challenge.type, 'challenge');
    const room = invitation.searchParams.get('r');
    const proof = createHmac('sha256', key).update(`v1:${room}:${challenge.nonce}:${id}`).digest('hex');
    send({ type: 'join', room, id, proof });
    if (reject) return assert.equal((await once(socket, 'close'))[0], reject);
    assert.deepEqual(await read(), { type: 'joined' });
    return { socket, id, send, read, initial: await read() };
  }
  return { directory, open, enter, link, url, another: () => invite(directory, origin), advance(ms) { now += ms; } };
}

const check = (description, run) => test(description, { timeout: 4000 }, async context => run(await setup(context)));

check('CLI --new produces an immediately usable invitation for a running server', async ({ enter, directory }) => {
  const output = execFileSync(process.execPath, [fileURLToPath(new URL('room.mjs', import.meta.url)), '--new'], {
    encoding: 'utf8', env: { ...process.env, ROOM_ORIGIN: origin, ROOM_DIR: directory },
  });
  const issued = new URL(output.trim());
  assert.equal(issued.origin, origin);
  await enter({ invitation: issued });
});

check('one fresh invite, key only in fragment; wrong key ends before joining', async ({ link, another, enter }) => {
  assert.match(link.href, /^https:\/\/christmas\.example\/\?r=[\w-]{22}#k=[\w-]{43}$/);
  assert.notEqual(await another(), link.href);
  await enter({ key: 'incorrect', reject: 4403 });
  await enter();
  await enter();
});

check('two people per room, duplicate tab replaces only its own identity', async ({ enter, another }) => {
  const first = await enter(), second = await enter();
  await enter({ reject: 4402 });
  const retired = once(first.socket, 'close');
  const latest = await enter({ id: first.id });
  assert.equal((await retired)[0], 4409);
  latest.send(walking);
  assert.equal((await second.read()).anim, 'walk');
  await enter({ invitation: new URL(await another()) });
});

check('malformed messages are dropped, only validated fields relayed', async ({ enter }) => {
  const first = await enter(), second = await enter();
  first.socket.send('{');
  first.socket.send(Buffer.from('binary'));
  first.send(null);
  first.send({ ...walking, position: [1, 2] });
  first.send({ ...walking, anim: 'unknown' });
  first.send(event('unknown'));
  first.send({ ...walking, emote: 'hug', stray: true });
  assert.deepEqual(await second.read(), { ...walking, age: 0, emote: null });
});

check('disconnect during walk, resume same identity, hidden resync, stale pose expires', async ({ enter, advance }) => {
  const first = await enter(), second = await enter();
  first.send(walking);
  await second.read();
  second.socket.terminate();
  assert.equal((await first.read()).type, 'away');
  advance(1200);
  const returned = await enter({ id: second.id });
  assert.equal(returned.initial.age, 1200);
  advance(4000);
  returned.send({ type: 'sync' });
  assert.equal((await returned.read()).type, 'away');
  first.send({ ...walking, time: -1e12 });
  assert.equal((await returned.read()).age, 0);
});

check('gift, lantern, fireworks; no echo back to sender', async ({ enter }) => {
  const first = await enter(), second = await enter();
  for (const action of ['gift', 'lantern', 'fireworks']) {
    first.send(event(action));
    assert.deepEqual(await second.read(), { ...event(action), self: false });
  }
  first.send({ type: 'ping' });
  assert.equal((await first.read()).type, 'pong');
});

check('wave nearby, bilateral hug at 1.2 m only with fresh positions', async ({ enter, advance }) => {
  const first = await enter(), second = await enter();
  first.send(walking);
  await second.read();
  second.send({ ...walking, position: { x: 1.21, y: 0, z: 2 } });
  await first.read();
  first.send(event('hug'));
  first.send(event('wave'));
  assert.equal((await first.read()).action, 'wave');
  assert.equal((await second.read()).action, 'wave');
  second.send({ ...walking, position: { x: 1.2, y: 0, z: 2 } });
  await first.read();
  first.send(event('hug'));
  assert.deepEqual(await first.read(), { ...event('hug'), self: true });
  assert.deepEqual(await second.read(), { ...event('hug'), self: false });
  first.send(walking);
  assert.equal((await second.read()).emote, 'hug');
  advance(2100);
  first.send(event('hug'));
  first.send(walking);
  assert.equal((await second.read()).emote, null);
});

check('bad origin rejected; join bucket bounds bursts and refills', async ({ enter, open, advance }) => {
  await once(open('https://other.example'), 'error');
  for (let count = 0; count < 12; count++) await enter({ key: 'wrong', reject: 4403 });
  assert.match((await once(open(), 'error'))[0].message, /429/);
  advance(2000);
  await enter();
});

check('ordinary HTTP outside the WS upgrade returns 404', async ({ url }) => {
  assert.equal((await fetch(url.replace('ws:', 'http:'))).status, 404);
});

check('gift gate accepts only the gift-specific grant, without exposing the room key', async ({ url, link }) => {
  const grant = await giftGrant(invitation(link));
  assert.ok(!grant.includes(link.hash.slice(3)));
  const checkAccess = async value => (await fetch(new URL('/verify-gift', url.replace('ws:', 'http:')), {
    headers: { 'X-Gift-Grant': value },
  })).status;
  assert.equal(await checkAccess(''), 403);
  assert.equal(await checkAccess(await giftGrant({ ...invitation(link), key: 'X'.repeat(43) })), 403);
  assert.equal(await checkAccess(grant), 204);
});

check('loopback: two real clients join, walk, hug, one exits, other fades', async ({ link, open }) => {
  const states = [], events = [];
  const player = () => connect(invitation(link), randomUUID(), {
    dial: () => open(), state: state => states.push(state), event: (action, self) => events.push({ action, self }),
  });
  async function waitFor(predicate) {
    for (let count = 0; count < 120; count++) {
      if (predicate()) return;
      await pause(10);
    }
    assert.fail('loopback deadline');
  }
  const first = player(), second = player();
  try {
    await waitFor(() => states.length === 2);
    assert.deepEqual(states, ['connected', 'connected']);
    first.frame(walking);
    second.frame({ ...walking, character: 'him', position: { x: 1, y: 0, z: 2 } });
    await waitFor(() => first.remote.read(performance.now()) && second.remote.read(performance.now()));
    assert.equal(first.remote.read(performance.now()).character, 'him');
    assert.equal(second.remote.read(performance.now()).character, 'her');
    second.action('hug');
    await waitFor(() => events.length === 2);
    assert.deepEqual(events.map(event => event.action), ['hug', 'hug']);
    assert.equal(events.filter(event => event.self).length, 1);
    second.close();
    await waitFor(() => first.remote.read(performance.now())?.opacity < 1);
  } finally {
    first.close();
    second.close();
  }
});
