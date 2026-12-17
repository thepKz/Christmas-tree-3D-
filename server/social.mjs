import { createHmac, randomUUID } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cleanText, durations, filters, invitationMs, radius } from './social-rules.ts';

const pending = new Map();

function ice() {
  const { ROOM_TURN_URL: urls, ROOM_TURN_SECRET: secret } = process.env;
  if (!secret || !/^turns?:[^\s@]+$/i.test(urls)) return;
  const username = `${Math.floor(Date.now() / 1000) + 3600}:${randomUUID()}`;
  return { urls, username, credential: createHmac('sha1', secret).update(username).digest('base64') };
}

function signaling(signal) {
  if (!signal || typeof signal !== 'object') return;
  const { type, sdp, candidate, sdpMid, sdpMLineIndex } = signal;
  if (type === 'offer' || type === 'answer') {
    if (typeof sdp === 'string' && sdp.length < 14500 && /^v=0\r?\n/.test(sdp) &&
        /^m=audio /m.test(sdp) && sdp.match(/^m=/gm)?.length === 1) return { type, sdp };
  } else if (typeof candidate === 'string' && /^candidate:[^\r\n]{1,700}$/.test(candidate) &&
      typeof sdpMid === 'string' && /^[\w-]{1,32}$/.test(sdpMid) && sdpMLineIndex === 0) {
    return { candidate, sdpMid, sdpMLineIndex };
  }
}

export function socialRoom({ members, directory, room, send, consume, distance, clock }) {
  const file = join(directory, `${room}.snow`);
  const history = [];
  function replay(player) {
    const rows = history.filter(row => row.from === player.id || row.to === player.id)
      .map(row => ({ text: row.text, character: row.character, mine: row.from === player.id }));
    if (rows.length) send(player.socket, { type: 'history', rows });
  }
  let snow = [], pair, timer, call, failed = false;
  const ready = (async () => {
    await pending.get(file);
    try {
      const saved = JSON.parse(await readFile(file, 'utf8'));
      snow = saved.filter(item => ['build', 'write'].includes(item.kind) &&
        [item.x, item.z, item.yaw].every(Number.isFinite) && typeof item.text === 'string').slice(-6);
    } catch (error) { failed = error.code !== 'ENOENT'; }
  })();
  const deliver = (player, op, data) => {
    if (player?.social) send(player.socket, { type: 'social', op, ...data });
  };
  const everyone = (op, data) => members.forEach(member => deliver(member, op, data));
  const peer = player => [...members.values()].find(member => member !== player);
  const fresh = player => player?.social && player.pose && clock() - player.at <= 1000;
  function presence() {
    if (pair?.solo && fresh(peer(pair.owner))) stop('away');
    members.forEach(member => deliver(member, 'peer', { online: Boolean(fresh(peer(member))) }));
  }
  function keep({ kind, x, z, yaw, text }) {
    if (failed) return everyone('storage');
    if (kind === 'build') snow = snow.filter(item => item.kind !== 'build');
    if (kind === 'write' && snow.filter(item => item.kind === 'write').length >= 5) {
      snow.splice(snow.findIndex(item => item.kind === 'write'), 1);
    }
    snow.push({ kind, x, z, yaw, text });
    everyone('snow', { snow });
    const snapshot = JSON.stringify(snow);
    const task = (pending.get(file) ?? Promise.resolve()).then(async () => {
      await writeFile(`${file}.new`, snapshot, { mode: 0o600 });
      await rename(`${file}.new`, file);
    }).catch(() => everyone('storage')).finally(() => {
      if (pending.get(file) === task) pending.delete(file);
    });
    pending.set(file, task);
  }
  function stop(reason) {
    if (!pair) return;
    clearTimeout(timer);
    const { data } = pair;
    pair = undefined;
    if (reason === 'done' && (data.kind === 'write' || data.kind === 'build')) keep(data);
    everyone('end', { id: data.id, reason });
  }
  function tick() {
    if (pair && clock() >= pair.until) stop(pair.data.active ? 'done' : 'timeout');
    if (pair && !pair.solo && [...members.values()].some(member => !member.pose || clock() - member.at > 5000)) stop('away');
  }
  function publish() {
    clearTimeout(timer);
    const { data, owner } = pair;
    const duration = data.active ? durations[data.kind] * 1000 : invitationMs;
    pair.until = duration ? clock() + duration : Infinity;
    if (duration) timer = setTimeout(tick, duration + 2).unref();
    members.forEach(member => {
      if (!pair.solo || member === owner) deliver(member, 'pair', { pair: { ...data, mine: member === owner } });
    });
  }
  function hangup() {
    if (!call) return;
    call = undefined;
    everyone('hangup');
  }
  function leave(player) {
    if (!player?.social) return;
    if (!pair?.solo || pair.owner === player) stop('away');
    hangup();
    deliver(peer(player), 'peer', { online: false });
  }
  function receive(player, message) {
    const { op, id, kind } = message, now = clock();
    const other = peer(player);
    if (op === 'hello' && !player.social) {
      player.social = { chat: {}, actions: {}, signals: {} };
      ready.then(() => {
        if (members.get(player.id) !== player) return;
        player.social.ready = true;
        deliver(player, 'snow', { snow });
        if (failed) deliver(player, 'storage');
        presence();
      });
      return;
    }
    if (!player.social?.ready) return;
    tick();
    if (op === 'cancel' && pair && pair.data.id === id) return stop('cancel');
    if (op === 'hangup') return hangup();
    if (!fresh(player)) return;
    if (op === 'signal' && call?.accepted && call.id === id && fresh(other)) {
      const signal = signaling(message.signal);
      if (signal && consume(player.social.signals, 6, 18, now)) deliver(other, 'signal', { id, signal });
      return;
    }
    if (op === 'chat') {
      const text = cleanText(message.text);
      if (!text || !fresh(other)) return;
      if (!consume(player.social.chat, 1, 4, now)) return deliver(player, 'slow');
      history.push({ from: player.id, to: other.id, text, character: player.pose.character });
      if (history.length > 50) history.shift();
      deliver(player, 'chat', { text, mine: true });
      return deliver(other, 'chat', { text, mine: false });
    }
    if (!consume(player.social.actions, 2, 5, now)) return deliver(player, 'slow');
    if (op === 'voice' && fresh(other)) {
      if (!call) {
        call = { owner: player, id: randomUUID(), accepted: false };
        deliver(other, 'ring');
      } else if (call.owner !== player && !call.accepted) {
        call.accepted = true;
        members.forEach(member => deliver(member, 'voice', { id: call.id, offer: member === call.owner, turn: ice() }));
      }
      return;
    }
    const near = fresh(other) && distance(player, other, now) <= radius;
    if (op === 'accept' && pair && id === pair.data.id && player !== pair.owner && !pair.data.active) {
      if (!near) return stop('far');
      if (pair.data.kind === 'lantern') {
        pair.data.reply = cleanText(message.text, 80);
        if (!pair.data.reply) return;
      }
      pair.data.active = true;
      return publish();
    }
    if (op !== 'invite' || pair || typeof kind !== 'string' || !Object.hasOwn(durations, kind)) return;
    const solo = message.solo === true && !other?.pose && ['build', 'write'].includes(kind);
    if (!solo && !near) return deliver(player, 'far');
    const text = kind === 'lantern' || kind === 'write' ? cleanText(message.text, kind === 'write' ? 48 : 80) : '';
    if (!text && (kind === 'lantern' || kind === 'write')) return;
    const { position, yaw, character } = player.pose;
    const target = solo ? position : other.pose.position;
    pair = { owner: player, solo, data: { id: randomUUID(), kind, active: solo, text, reply: '', lead: character,
      filter: filters.includes(message.filter) ? message.filter : filters[0], yaw,
      x: (position.x + target.x) / 2, z: (position.z + target.z) / 2 } };
    publish();
  }
  return { receive, leave, presence, tick, replay };
}
