import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { connect, invitation, Track } from './sync.ts';

const link = invitation(new URL(`https://christmas.example/?r=${'R'.repeat(22)}#k=${'K'.repeat(43)}`));
const pose = { position: { x: 0, y: 0, z: 2 }, velocity: { x: 4, y: 0, z: 0 },
  yaw: Math.PI - 0.1, anim: 'run', character: 'him', age: 0, emote: null };

function setup(dial, history, sleigh, baubles) {
  let time = 0;
  const attempts = [], states = [], packets = [], events = [];
  const session = connect(link, 'one-persistent-id', {
    history, sleigh, baubles,
    now: () => time,
    state: state => states.push(state),
    event: (...args) => events.push(args),
    dial(url) {
      assert.equal(url, 'wss://christmas.example/ws');
      const socket = {
        readyState: 1, bufferedAmount: 0,
        send(data) { packets.push(JSON.parse(data)); },
        close() { this.readyState = 3; },
        receive(type, fields) { this.onmessage({ data: JSON.stringify({ type, ...fields }) }); },
      };
      attempts.push(socket);
      return dial ? dial() : socket;
    },
  });
  return { session, attempts, states, packets, events, socket: attempts[0], advance(ms) { time += ms; session.maintain(); } };
}

test('no link stays solo; malformed invite never dials', () => {
  assert.equal(invitation(new URL('https://christmas.example/')), null);
  const states = [];
  connect({ ...link, key: '' }, 'test', { dial: assert.fail, state: status => states.push(status) });
  assert.deepEqual(states, ['wrong']);
});

test('missing server, 404, refusal, stalled handshake and stale pong all degrade to solo', () => {
  const missing = setup(() => { throw new Error('unavailable'); });
  assert.deepEqual(missing.states, ['solo']);
  for (const status of [404, 1006]) {
    const { socket, states } = setup();
    socket.onerror({ status });
    socket.onclose({ code: 1006 });
    assert.deepEqual(states, ['solo']);
  }
  const handshaking = setup();
  handshaking.advance(6500);
  assert.deepEqual(handshaking.states, ['solo']);
  const stalled = setup();
  stalled.socket.receive('joined');
  stalled.advance(9600);
  assert.deepEqual(stalled.states, ['connected', 'solo']);
});

test('wrong, full and replaced are terminal; no reconnect loop in older tab', () => {
  for (const [code, state] of [[4403, 'wrong'], [4402, 'full'], [4409, 'replaced']]) {
    const { socket, states, attempts, advance, session } = setup();
    socket.onclose({ code });
    session.visibility(true);
    session.visibility(false);
    advance(100000);
    assert.deepEqual(states, [state]);
    assert.equal(attempts.length, 1);
  }
});

test('disconnect fades to ghost; backoff 1,2,4,8,16,30,30 seconds; identity retained', async () => {
  const { attempts, packets, session, socket, advance } = setup();
  const nonce = 'n'.repeat(32);
  async function login() {
    attempts.at(-1).receive('challenge', { nonce });
    const before = packets.length;
    for (let round = 0; round < 200 && packets.length === before; round++) await setImmediate();
    const proof = createHmac('sha256', link.key).update(`v1:${link.room}:${nonce}:one-persistent-id`).digest('hex');
    assert.deepEqual(packets.at(-1), { type: 'join', id: 'one-persistent-id', room: link.room, proof });
    attempts.at(-1).receive('joined');
  }
  await login();
  socket.receive('pose', pose);
  socket.onclose({ code: 1006 });
  assert.equal(session.remote.read(450).opacity, 0.5);
  for (const seconds of [1, 2, 4, 8, 16, 30, 30]) {
    const previous = attempts.length;
    advance(seconds * 1000 - 1);
    assert.equal(attempts.length, previous);
    advance(1);
    assert.equal(attempts.length, previous + 1);
    if (previous < 7) attempts.at(-1).onerror();
  }
  await login();
  session.close();
  advance(60000);
  assert.equal(attempts.length, 8);
});

test('15 Hz, hidden tab suppresses sends; resync on return', () => {
  const { socket, packets, session, advance } = setup();
  socket.receive('joined');
  for (let frame = 0; frame < 60; frame++) { session.frame(pose); advance(1000 / 60); }
  assert.equal(packets.length, 15);
  socket.receive('pose', pose);
  session.visibility(true);
  assert.equal(packets.at(-1).type, 'away');
  advance(600000);
  session.frame(pose);
  assert.equal(packets.length, 16);
  assert.equal(session.remote.read(1000), null);
  session.visibility(false);
  session.frame(pose);
  assert.deepEqual(packets.slice(-3).map(packet => packet.type), ['sync', 'ping', 'pose']);
});

test('100 ms buffer, short turn at pi, local clock ignores skew, extrapolation capped; freeze fades after 5s', () => {
  const track = new Track();
  track.push({ ...pose, time: 1e10 }, 0);
  track.push({ ...pose, position: { ...pose.position, x: 0.4 }, yaw: -pose.yaw, time: -1e10 }, 100);
  assert.equal(track.read(150).position.x, 0.2);
  assert.equal(Math.abs(track.read(150).yaw), Math.PI);
  assert.equal(track.read(900).position.x, 1);
  assert.equal(track.read(900).anim, 'idle');
  assert.equal(track.read(5100).opacity, 1);
  assert.equal(track.read(5550).opacity, 0.5);
  assert.equal(track.read(6001), null);
});

test('offline stops dialing; latest look and history follow the first new pose, not every frame', () => {
  const history = [];
  const { socket, session, attempts, packets, advance, states } = setup(undefined, rows => history.push(rows));
  socket.receive('joined');
  session.frame(pose);
  session.network(false);
  session.wardrobe('him', { outfit: 'star' });
  session.wardrobe('him', { outfit: 'wool' });
  advance(60000);
  assert.equal(attempts.length, 1);
  session.network(true);
  const returned = attempts[1];
  returned.receive('joined');
  session.frame(pose);
  advance(100);
  session.frame(pose);
  assert.deepEqual(states, ['connected', 'solo', 'connected']);
  assert.deepEqual(packets.map(packet => packet.type), ['history', 'pose', 'history', 'event', 'pose', 'pose']);
  assert.equal(packets[3].look.outfit, 'wool');
  const rows = Array(50).fill({ mine: false, text: '🎁'.repeat(200), character: 'her' });
  socket.receive('history', { rows });
  returned.receive('history', { rows: [...rows, rows[0]] });
  returned.receive('history', { rows: [null] });
  returned.receive('history', { rows });
  session.visibility(true);
  returned.receive('history', { rows });
  assert.deepEqual(history, [rows]);
  session.replaced();
  session.visibility(false);
  session.network(false);
  session.network(true);
  advance(60000);
  assert.equal(attempts.length, 2);
  assert.equal(states.at(-1), 'replaced');
});

test('baubles: only five-bit peer snapshots reach the game, never story or sky events', () => {
  const received = [];
  const { session, socket, packets, events } = setup(undefined, undefined, undefined, data => received.push(data));
  const message = { action: 'baubles', picked: 31, hung: 17, self: false, name: 'extra' };
  socket.receive('event', message);
  socket.receive('joined');
  socket.receive('event', { ...message, self: true });
  socket.receive('event', { ...message, self: undefined });
  for (const [picked, hung] of [[32, 0], [-1, 0], [31, -1], [31, 32], [1, 2], [2.5, 0], [31, '1'], [null, 0]]) {
    socket.receive('event', { ...message, picked, hung });
    session.baubles({ picked, hung });
  }
  socket.receive('event', message);
  session.baubles(message);
  assert.deepEqual(received, [{ picked: 31, hung: 17 }]);
  assert.deepEqual(events, []);
  assert.deepEqual(packets, [{ type: 'event', action: 'baubles', picked: 31, hung: 17 }]);
});

test('baubles: coalesce unsent picks and hangs across reconnect and backpressure', () => {
  const { session, packets, attempts, advance } = setup();
  session.network(false);
  session.baubles({ picked: 1, hung: 1 });
  session.baubles({ picked: 4, hung: 0 });
  session.network(true);
  const returned = attempts.at(-1);
  assert.deepEqual(packets, []);
  returned.receive('joined');
  assert.deepEqual(packets, [{ type: 'event', action: 'baubles', picked: 5, hung: 1 }]);
  returned.bufferedAmount = 16384;
  session.baubles({ picked: 5, hung: 5 });
  assert.equal(packets.length, 1);
  returned.bufferedAmount = 0;
  advance(250);
  advance(250);
  assert.deepEqual(packets.slice(1), [{ type: 'event', action: 'baubles', picked: 5, hung: 5 }]);
});

test('sleigh is a peer invitation, not a generic sky event or a replayable local action', () => {
  const rides = [];
  const { socket, session, events, packets } = setup(undefined, undefined, ride => rides.push(ride));
  const start = { phase: 'start', id: 'ride-1' };
  const message = { action: 'sleigh', ...start, self: false, elapsed: 3.25 };
  session.sleigh(start);
  assert.equal(packets.length, 0);
  socket.receive('joined');
  session.sleigh({ ...message, action: 'gift', type: 'social' });
  session.sleigh({ ...start, phase: 'board' });
  assert.deepEqual(packets, [{ type: 'event', action: 'sleigh', ...start }]);
  for (const invalid of [{ self: true }, { phase: 'board' }, { id: [] }, { elapsed: -1 }]) {
    socket.receive('event', { ...message, ...invalid });
  }
  socket.receive('event', message);
  socket.receive('event', { ...message, phase: 'exit', elapsed: undefined });
  session.visibility(true);
  session.sleigh(start);
  socket.receive('event', message);
  assert.equal(packets.length, 2);
  assert.equal(packets[1].type, 'away');
  assert.deepEqual(events, []);
  assert.deepEqual(rides, [{ ...start, elapsed: 3.25 }, { id: start.id, phase: 'exit', elapsed: 0 }]);
});

test('bad packet cannot overwrite pose; only known events go through', () => {
  const { events, socket, session } = setup();
  socket.receive('joined');
  socket.onmessage({ data: '{' });
  socket.receive('pose', { ...pose, position: null });
  socket.receive('event', { action: 'other', self: false });
  socket.receive('event', { action: 'hug', self: false });
  assert.equal(session.remote.read(0), null);
  assert.deepEqual(events, [['hug', false]]);
});
