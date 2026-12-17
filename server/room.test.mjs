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
import { durations } from './social-rules.ts';
import { connect, invitation, giftGrant } from '../src/net/sync.ts';
import { listen, socialDial } from '../src/social/channel.ts';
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

const baubles = (picked, hung) => ({ ...event('baubles'), picked, hung });
const basket = (picked, hung) => ({ ...baubles(picked, hung), self: false });

check('baubles: validate before merging, strip extra fields, no echo or duplicate relay', async ({ enter }) => {
  const first = await enter(), second = await enter();
  for (const invalid of [-1, 32, 2 ** 32, 2.5, '2', true, null, undefined]) {
    first.send(baubles(invalid, 0));
    first.send(baubles(31, invalid));
  }
  first.send(baubles(2, 1));
  first.send({ ...baubles(0, 0), self: true, name: 'extra', position: walking.position });
  assert.deepEqual(await second.read(), basket(0, 0));
  first.send(baubles(5, 1));
  assert.deepEqual(await second.read(), basket(5, 1));
  second.send(baubles(2, 1));
  second.send(baubles(18, 2));
  assert.deepEqual(await first.read(), basket(23, 3));
  first.send(baubles(5, 1));
  first.send(baubles(1, 0));
  first.send(baubles(23, 3));
  first.send(baubles(12, 12));
  assert.deepEqual(await second.read(), basket(31, 15));
  second.send(baubles(16, 16));
  assert.deepEqual(await first.read(), basket(31, 31));
});

check('baubles: rejoin and sync without a pose, isolate rooms, forget after the last exit', async ({ enter, another }) => {
  const first = await enter();
  first.send(baubles(3, 1));
  first.send({ type: 'ping' });
  assert.equal((await first.read()).type, 'pong');
  const second = await enter();
  assert.deepEqual(await second.read(), basket(3, 1));
  second.send(baubles(4, 4));
  assert.deepEqual(await first.read(), basket(7, 5));
  first.socket.close();
  assert.equal((await second.read()).type, 'away');
  second.send(baubles(10, 2));
  second.send({ type: 'sync' });
  assert.equal((await second.read()).type, 'away');
  assert.deepEqual(await second.read(), basket(15, 7));
  const returned = await enter({ id: first.id });
  assert.deepEqual(await returned.read(), basket(15, 7));
  const outside = await enter({ invitation: new URL(await another()) });
  outside.send({ type: 'ping' });
  assert.equal((await outside.read()).type, 'pong');
  returned.socket.close();
  assert.equal((await second.read()).type, 'away');
  second.socket.close();
  await once(second.socket, 'close');
  const fresh = await enter({ id: first.id });
  fresh.send({ type: 'ping' });
  assert.equal((await fresh.read()).type, 'pong');
});

check('sleigh relays only the host ride, server time and matching withdrawal in this room', async ({ enter, another, advance }) => {
  const host = await enter(), guest = await enter(), outside = await enter({ invitation: new URL(await another()) });
  const start = { ...event('sleigh'), phase: 'start', id: randomUUID() };
  const exit = { ...start, phase: 'exit' };
  host.send(start);
  host.send(walking);
  assert.equal((await guest.read()).type, 'pose');
  guest.send({ ...walking, character: 'him', position: { x: 0, y: 0, z: 7 } });
  assert.equal((await host.read()).type, 'pose');
  host.send({ ...start, phase: 'board' });
  host.send({ ...start, id: ' '.repeat(12) });
  host.send({ ...start, id: 'a'.repeat(65) });
  host.send({ ...start, self: true, elapsed: 25, position: walking.position });
  assert.deepEqual(await guest.read(), { ...start, self: false, elapsed: 0 });
  advance(3250);
  guest.send(exit);
  host.send(start);
  host.send({ ...exit, id: randomUUID() });
  host.send({ type: 'ping' });
  assert.equal((await host.read()).type, 'pong');
  guest.send({ type: 'sync' });
  assert.equal((await guest.read()).type, 'pose');
  assert.deepEqual(await guest.read(), { ...start, self: false, elapsed: 3.25 });
  host.send(exit);
  assert.deepEqual(await guest.read(), { ...exit, self: false });
  outside.send({ type: 'ping' });
  assert.equal((await outside.read()).type, 'pong');
});

check('sleigh expires at 76 seconds and departure withdraws the invitation', async ({ enter, advance }) => {
  const host = await enter(), guest = await enter();
  const start = { ...event('sleigh'), phase: 'start', id: randomUUID() };
  host.send(walking);
  await guest.read();
  host.send(start);
  host.send({ type: 'ping' });
  assert.equal((await host.read()).type, 'pong');
  advance(76000);
  host.send(walking);
  assert.equal((await guest.read()).type, 'pose');
  guest.send(walking);
  await host.read();
  const next = { ...start, id: randomUUID() };
  host.send(next);
  assert.deepEqual(await guest.read(), { ...next, self: false, elapsed: 0 });
  host.send({ type: 'away' });
  assert.deepEqual(await guest.read(), { ...next, phase: 'exit', self: false });
  assert.equal((await guest.read()).type, 'away');
});

async function pairUp(enter) {
  const first = await enter(), second = await enter();
  for (const player of [first, second]) {
    player.post = (op, fields = {}) => player.send({ type: 'social', op, ...fields });
    player.take = async op => {
      let packet = await player.read();
      while (packet.type !== 'social') packet = await player.read();
      assert.equal(packet.op, op);
      return packet;
    };
    player.post('hello');
    assert.deepEqual((await player.take('snow')).snow, []);
    await player.take('peer');
  }
  async function move(apart = 1.5) {
    for (const player of [first, second]) {
      player.send(player === first ? walking : { ...walking, character: 'him', position: { x: apart, y: 0, z: 2 } });
      player.send({ type: 'ping' });
      while ((await player.read()).type !== 'pong') {}
    }
    first.send({ type: 'ping' });
    while ((await first.read()).type !== 'pong') {}
  }
  await move();
  async function invite(kind, text = '') {
    first.post('invite', { kind, text, filter: 'amber' });
    const left = (await first.take('pair')).pair, right = (await second.take('pair')).pair;
    assert.equal(left.mine, true);
    assert.equal(left.active, false);
    assert.deepEqual(right, { ...left, mine: false });
    return left.id;
  }
  async function start(id, text = '') {
    second.post('accept', { id, text });
    const left = (await first.take('pair')).pair, right = (await second.take('pair')).pair;
    assert.equal(left.id, id);
    assert.equal(left.active, true);
    assert.deepEqual(right, { ...left, mine: false });
    return left;
  }
  return { first, second, move, invite, start };
}

for (const kind of Object.keys(durations)) {
  check(`social: ${kind} requires the other person, both can cancel`, async ({ enter }) => {
    const { first, second, invite, start } = await pairUp(enter);
    for (const actor of [first, second]) {
      const id = await invite(kind, 'Mùa đông');
      first.post('accept', { id });
      second.post('accept', { id: 'stale' });
      if (kind === 'lantern' && actor === first) second.post('accept', { id, text: '  ' });
      const pair = await start(id, 'Tuyết trắng');
      assert.equal(pair.kind, kind);
      assert.equal(pair.filter, 'amber');
      assert.equal(pair.reply, kind === 'lantern' ? 'Tuyết trắng' : '');
      actor.post('cancel', { id });
      for (const member of [first, second]) assert.equal((await member.take('end')).reason, 'cancel');
    }
  });
}

check('social: text NFC, emoji, 200 code points, no identity spoof, burst bucket', async ({ enter, advance }) => {
  const { first, second } = await pairUp(enter);
  for (const text of ['🥰'.repeat(201), '\u200d', ['x'], '\ud800', 42]) first.post('chat', { text });
  for (const text of ['Nhớ em', '🎄'.repeat(200), '<b>Em</b>', 'Chào anh']) {
    first.post('chat', { text, mine: false, private: 2 });
    const packet = { type: 'social', op: 'chat', text: text.normalize('NFC'), mine: true };
    assert.deepEqual(await first.take('chat'), packet);
    assert.deepEqual(await second.take('chat'), { ...packet, mine: false });
  }
  first.post('chat', { text: 'chậm' });
  await first.take('slow');
  advance(1000);
  first.post('chat', { text: 'tiếp' });
  assert.equal((await second.take('chat')).text, 'tiếp');
});

check('social: stale/far samples, 10 s expiry, away and old hug bypass', async ({ enter, advance }) => {
  const { first, second, move, invite, start } = await pairUp(enter);
  first.send(event('hug'));
  first.send({ type: 'ping' });
  assert.equal((await first.read()).type, 'pong');
  await move(1.51);
  first.post('invite', { kind: 'hands', solo: true });
  await first.take('far');
  await move(1.2);
  const id = await invite('hug');
  advance(10000);
  second.post('accept', { id });
  assert.equal((await first.take('end')).reason, 'timeout');
  assert.equal((await second.take('end')).reason, 'timeout');
  await move(1);
  await start(await invite('hands'));
  second.send({ type: 'away' });
  assert.equal((await first.take('end')).reason, 'away');
  assert.equal((await first.take('peer')).online, false);
});

check('social: audio signaling only with both opt-ins, scoped call id and sanitized fields', async ({ enter }) => {
  const { first, second } = await pairUp(enter);
  const signal = { type: 'offer', sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n' + 'a=x\r\n'.repeat(220) };
  first.post('signal', { signal });
  first.post('voice');
  await second.take('ring');
  second.post('voice');
  const { id, offer } = await first.take('voice');
  assert.equal(offer, true);
  assert.equal((await second.take('voice')).offer, false);
  first.post('signal', { signal, id: 'old' });
  first.post('signal', { id, signal: { ...signal, sdp: signal.sdp + 'm=video 9\r\n' } });
  first.post('signal', { id, signal: { ...signal, extra: 1 } });
  assert.deepEqual((await second.take('signal')).signal, signal);
  const candidate = { candidate: 'candidate:1 1 udp 1 192.0.2.2 12345 typ host', sdpMid: '0', sdpMLineIndex: 0 };
  second.post('signal', { id, signal: candidate });
  assert.deepEqual((await first.take('signal')).signal, candidate);
  first.post('hangup');
  await second.take('hangup');
});

check('social: completed work survives empty room, cancelled work does not', async ({ enter, advance, another }) => {
  const { first, second, move, invite, start } = await pairUp(enter);
  for (const kind of ['build', 'write']) {
    await start(await invite(kind, 'Mãi bên nhau'));
    advance(durations[kind] * 1000);
    first.post('cancel', { id: 'stale' });
    for (const member of [first, second]) {
      assert.equal((await member.take('snow')).snow.at(-1).kind, kind);
      assert.equal((await member.take('end')).reason, 'done');
    }
    await move();
  }
  const id = await invite('write', 'Không lưu');
  second.post('cancel', { id });
  await first.take('end');
  for (const player of [first, second]) {
    player.socket.close();
    await once(player.socket, 'close');
  }
  const returned = await enter({ id: first.id });
  returned.send({ type: 'social', op: 'hello' });
  const snapshot = await returned.read();
  assert.deepEqual(snapshot.snow.map(item => item.text), ['', 'Mãi bên nhau']);
  const stranger = await enter({ invitation: new URL(await another()) });
  stranger.send({ type: 'social', op: 'hello' });
  assert.deepEqual((await stranger.read()).snow, []);
});

check('social: two O sessions share each original socket with Q; hide and resync', async ({ url, link }) => {
  const previous = globalThis.WebSocket;
  const sessions = [];
  let dials = 0;
  globalThis.WebSocket = class extends WebSocket {
    constructor(endpoint) { super(endpoint, { origin }); dials++; }
  };
  try {
    function client() {
      const ctx = {}, packets = [], controller = new AbortController();
      const send = listen(ctx, packet => packets.push(packet), controller.signal);
      const session = connect({ ...invitation(link), endpoint: url }, randomUUID(), {
        dial: socialDial(ctx), state() {}, event() {},
      });
      sessions.push({ session, controller });
      return { session, send, packets };
    }
    const left = client(), right = client();
    async function until(condition) {
      for (let round = 0; round < 120; round++) {
        if (condition()) return;
        for (const { session } of sessions) session.frame(walking);
        await pause(9);
      }
      assert.fail('Timed out waiting for room packet');
    }
    const online = client => client.packets.filter(packet => packet.op === 'peer').at(-1)?.online;
    await until(() => online(left) && online(right));
    left.send('chat', { text: 'Tuyết!' });
    await until(() => right.packets.some(packet => packet.text === 'Tuyết!' && !packet.mine));
    right.send('invite', { kind: 'dance' });
    await until(() => left.packets.some(packet => packet.op === 'pair'));
    left.send('accept', { id: left.packets.at(-1).pair.id });
    await until(() => right.packets.some(packet => packet.pair?.active));
    right.session.visibility(true);
    await until(() => !online(left));
    assert.ok(left.packets.some(packet => packet.reason === 'away'));
    right.session.visibility(false);
    await until(() => online(left));
    assert.equal(dials, 2);
  } finally {
    globalThis.WebSocket = previous;
    for (const { session, controller } of sessions) { controller.abort(); session.close(); }
  }
});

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

check('validated look survives a late join and sync; invalid or stale looks are not replayed', async ({ enter, advance }) => {
  const first = await enter();
  const look = { outfit: 'wool', head: 'rose', wings: 'none', scarf: 'mist', dye: 'original' };
  const outfit = { ...event('wardrobe'), character: 'her', look };
  first.send(walking);
  first.send({ ...outfit, look: { ...look, extra: true } });
  first.send({ ...outfit, look: { ...look, head: 'invalid' } });
  first.send({ type: 'ping' });
  await first.read();
  const second = await enter();
  assert.equal(second.initial.type, 'pose');
  assert.deepEqual(await second.read(), { ...outfit, self: false });
  second.send({ type: 'sync' });
  assert.equal((await second.read()).type, 'pose');
  assert.deepEqual(await second.read(), { ...outfit, self: false });
  advance(5001);
  second.send({ type: 'sync' });
  second.send({ type: 'ping' });
  assert.equal((await second.read()).type, 'away');
  assert.equal((await second.read()).type, 'pong');
});

check('silent peer releases social controls after 5 s and can return without reopening the socket', async ({ enter, advance }) => {
  const { first, second, move } = await pairUp(enter);
  await move();
  advance(4999);
  first.send(walking);
  await first.take('peer');
  advance(1);
  first.send(walking);
  assert.equal((await first.take('peer')).online, false);
  assert.equal((await first.read()).type, 'away');
  second.send({ ...walking, character: 'him' });
  assert.equal((await first.take('peer')).online, true);
  assert.equal((await first.read()).character, 'him');
});

check('history: last 50 accepted messages, scoped by participant and without identifiers', async ({ enter, advance }) => {
  const { first, second, move } = await pairUp(enter);
  for (let index = 0; index < 52; index++) {
    advance(1000);
    await move();
    first.post('chat', { text: ` Tin ${index} ` });
    await first.take('chat');
    await second.take('chat');
  }
  first.send({ type: 'history' });
  const sent = await first.read();
  assert.equal(sent.rows.length, 50);
  assert.deepEqual(sent.rows[0], { text: 'Tin 2', character: 'her', mine: true });
  const returned = await enter({ id: second.id });
  returned.send({ type: 'history' });
  assert.deepEqual((await returned.read()).rows.at(-1), { text: 'Tin 51', character: 'her', mine: false });
  const closed = once(returned.socket, 'close');
  returned.socket.close();
  await closed;
  const newcomer = await enter();
  newcomer.send({ type: 'history' });
  newcomer.send({ type: 'ping' });
  assert.equal((await newcomer.read()).type, 'pong');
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
