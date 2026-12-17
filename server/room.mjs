import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { socialRoom } from './social.mjs';

const token = bytes => randomBytes(bytes).toString('base64url');
const roomId = /^[\w-]{22}$/;
const roomKey = /^[\w-]{43}$/;
const movements = new Set(['idle', 'walk', 'run', 'jump', 'air', 'land', 'turn']);
const effects = new Set(['gift', 'lantern', 'fireworks', 'wave', 'hug']);
const rideMs = 76000;
const bounded = (value, max) => Number.isFinite(value) && Math.abs(value) <= max;

export async function invite(directory, origin) {
  const url = new URL('/', origin);
  const room = token(16), key = token(32);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(join(directory, room), key, { mode: 0o600, flag: 'wx' });
  url.searchParams.set('r', room);
  url.hash = `k=${key}`;
  return url.href;
}

function vector(value, max) {
  if (!value || ![value.x, value.y, value.z].every(axis => bounded(axis, max))) return;
  return { x: value.x, y: value.y, z: value.z };
}

function pose(message) {
  const position = vector(message.position, 100), velocity = vector(message.velocity, 32);
  const { yaw, anim, character } = message;
  if (!position || !velocity || !bounded(yaw, 4) || !movements.has(anim) || !['her', 'him'].includes(character)) return;
  return { position, velocity, yaw, anim, character };
}

function distance(left, right, now) {
  if (!left?.pose || !right?.pose || now - Math.min(left.at, right.at) > 1000) return Infinity;
  const first = left.pose.position, second = right.pose.position;
  return Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z);
}

function send(socket, data) {
  if (socket?.readyState !== WebSocket.OPEN) return;
  if (socket.bufferedAmount > 65536) return socket.terminate();
  socket.send(JSON.stringify(data));
}

function currentRide(host, now) {
  if (host?.ride && now - host.ride.at >= rideMs) host.ride = null;
  return host?.ride;
}

function inviteRider(host, guest, now) {
  const ride = currentRide(host, now);
  if (!ride || !guest?.pose || now - guest.at >= 5000) return;
  send(guest.socket, { type: 'event', action: 'sleigh', phase: 'start', id: ride.id,
    elapsed: (now - ride.at) / 1000, self: false });
}

function withdrawRide(host, guest) {
  if (!host.ride) return;
  send(guest?.socket, { type: 'event', action: 'sleigh', phase: 'exit', id: host.ride.id, self: false });
  host.ride = null;
}

function consume(bucket, rate, burst, now) {
  bucket.left = Math.min(burst, (bucket.left ?? burst) + (now - (bucket.time ?? now)) * rate / 1000);
  bucket.time = now;
  if (bucket.left < 1) return false;
  bucket.left--;
  return true;
}

function snapshot(player, now) {
  return { type: 'pose', ...player.pose, age: now - player.at,
    emote: now < player.emoteUntil ? player.emote : null };
}

async function giftAccess(directory, grant) {
  if (typeof grant !== 'string' || !/^[\w-]{22}\.[a-f0-9]{64}$/.test(grant)) return false;
  const [room, proof] = grant.split('.');
  const key = await readFile(join(directory, room), 'utf8').catch(() => '');
  if (!roomKey.test(key)) return false;
  const expected = createHmac('sha256', key).update(`gift:v1:${room}`).digest();
  return timingSafeEqual(expected, Buffer.from(proof, 'hex'));
}

export function createRoomServer({ directory, origin, clock = () => performance.now() }) {
  const rooms = new Map(), joins = new Map();
  const server = createServer(async (request, response) => {
    if (request.url !== '/verify-gift' || request.method !== 'GET') return response.writeHead(404).end();
    const valid = await giftAccess(directory, request.headers['x-gift-grant']);
    response.writeHead(valid ? 204 : 403, { 'Cache-Control': 'no-store' }).end();
  });
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 16384, perMessageDeflate: false });
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/ws' || request.headers.origin !== origin) return socket.destroy();
    const ip = request.headers['x-real-ip'] || request.socket.remoteAddress;
    const bucket = joins.get(ip) ?? {};
    if (sockets.clients.size >= 512 || (!joins.has(ip) && joins.size >= 4096) || !consume(bucket, 0.5, 12, clock())) {
      return socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
    }
    joins.set(ip, bucket);
    sockets.handleUpgrade(request, socket, head, connect);
  });

  function connect(socket) {
    const nonce = token(24), packets = {}, updates = {}, actions = {}, wardrobe = {}, history = {};
    let player, members, authenticating = false;
    const timeout = setTimeout(() => socket.terminate(), 6000);
    const partner = () => members && [...members.values()].find(other => other !== player);
    function away() {
      withdrawRide(player, partner());
      members.social?.leave(player);
      player.pose = null;
      player.emoteUntil = 0;
      send(partner()?.socket, { type: 'away' });
    }
    function sync() {
      const other = partner(), now = clock();
      if (other?.pose && now - other.at < 5000) {
        send(socket, snapshot(other, now));
        if (other.wardrobe?.character === other.pose.character) send(socket, other.wardrobe);
        inviteRider(other, player, now);
      } else send(socket, { type: 'away' });
      if (members.baubles) send(socket, members.baubles);
    }
    async function authenticate({ room, id, proof }) {
      if (typeof room !== 'string' || !roomId.test(room) || typeof id !== 'string' || !/^[\w-]{16,64}$/.test(id) ||
          typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof)) return socket.close(4403);
      const key = await readFile(join(directory, room), 'utf8').catch(() => '');
      if (socket.readyState !== WebSocket.OPEN) return;
      const expected = createHmac('sha256', key).update(`v1:${room}:${nonce}:${id}`).digest();
      if (!roomKey.test(key) || !timingSafeEqual(expected, Buffer.from(proof, 'hex'))) return socket.close(4403);
      members = rooms.get(room) ?? new Map();
      const older = members.get(id);
      if (!older && members.size >= 2) return socket.close(4402);
      clearTimeout(timeout);
      if (older) members.social?.leave(older);
      player = { room, id, socket, pose: null, emoteUntil: 0 };
      members.set(id, player);
      if (older) withdrawRide(older, partner());
      rooms.set(room, members);
      older?.socket.close(4409);
      send(socket, { type: 'joined' });
      sync();
    }

    socket.on('error', () => socket.terminate());
    socket.on('close', () => {
      clearTimeout(timeout);
      if (!player || members.get(player.id) !== player) return;
      away();
      members.delete(player.id);
      if (!members.size) rooms.delete(player.room);
    });
    socket.on('pong', () => { socket.waiting = false; });
    socket.on('message', (data, binary) => {
      const now = clock();
      if (!consume(packets, 30, 45, now)) return socket.close(4429);
      if (binary) return;
      if (data.length > 1024 && !player?.social) return socket.close(1009);
      let message;
      try { message = JSON.parse(data.toString()); } catch { return; }
      if (!message || typeof message !== 'object') return;
      if (data.length > 1024 && !(message.type === 'social' && message.op === 'signal')) return socket.close(1009);
      if (!player) {
        if (authenticating || message.type !== 'join') return;
        authenticating = true;
        authenticate(message).catch(() => socket.close(1011));
        return;
      }
      if (members.get(player.id) !== player) return;
      const other = partner();
      switch (message.type) {
        case 'social': {
          members.social ??= socialRoom({ members, directory, room: player.room, send, consume, distance, clock });
          return members.social.receive(player, message);
        }
        case 'ping': return send(socket, { type: 'pong' });
        case 'history':
          if (consume(history, 0.5, 2, now)) members.social?.replay(player);
          return;
        case 'sync': return sync();
        case 'away': return away();
        case 'pose': {
          const clean = pose(message);
          if (!clean || !consume(updates, 15, 4, now)) return;
          if (other?.pose && now - other.at >= 5000) {
            withdrawRide(other, player);
            other.pose = null;
            other.emoteUntil = 0;
            members.social?.leave(other);
            send(socket, { type: 'away' });
          }
          const arrived = !player.pose || now - player.at > 1000;
          const entering = !player.pose;
          player.pose = clean;
          player.at = now;
          if (entering) inviteRider(other, player, now);
          members.social?.tick();
          if (arrived) members.social?.presence();
          return send(other?.socket, snapshot(player, now));
        }
        case 'event': {
          const { action } = message;
          if (action === 'baubles') {
            const { picked, hung } = message;
            if (!Number.isInteger(picked) || picked < 0 || picked > 31 || !Number.isInteger(hung) ||
                hung < 0 || hung > 31 || (hung & picked) !== hung) return;
            const current = members.baubles;
            const nextPicked = (current?.picked ?? 0) | picked;
            const nextHung = (current?.hung ?? 0) | hung;
            if (current?.picked === nextPicked && current.hung === nextHung) return;
            members.baubles = { type: 'event', action, picked: nextPicked, hung: nextHung, self: false };
            return send(other?.socket, members.baubles);
          }
          if (action === 'sleigh') {
            const { phase, id } = message;
            if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(id)) return;
            if (phase === 'exit' && player.ride?.id === id) return withdrawRide(player, other);
            if (phase !== 'start' || !player.pose || now - player.at >= 5000 ||
                currentRide(player, now) || currentRide(other, now) || !consume(actions, 2, 4, now)) return;
            player.ride = { id, at: now };
            return inviteRider(player, other, now);
          }
          if (action === 'wardrobe') {
            if (!consume(wardrobe, 2, 4, now)) return;
            const { character, look } = message;
            if (!['her','him'].includes(character) || !look) return;
            const { outfit, wings, head, scarf, dye } = look;
            if (!['winter','snow','star','lantern','wool'].includes(outfit) || !['none','gold','silk','ice'].includes(wings) ||
                !['none','halo','muffs','crown','rose','glasses'].includes(head) || !['none','berry','mist'].includes(scarf) ||
                !['original','honey','aqua','lilac','blush'].includes(dye)) return;
            player.wardrobe = { type: 'event', action, character, look: { outfit, wings, head, scarf, dye }, self: false };
            return send(other?.socket, player.wardrobe);
          }
          if (action === 'hug' && (player.social || other?.social)) return;
          if (!other || !effects.has(action) || !consume(actions, 2, 4, now)) return;
          if (action === 'wave' || action === 'hug') {
            if (distance(player, other, now) > (action === 'hug' ? 1.2 : 6)) return;
            for (const actor of action === 'hug' ? [player, other] : [player]) {
              actor.emote = action;
              actor.emoteUntil = now + (action === 'hug' ? 2000 : 1300);
            }
            send(socket, { type: 'event', action, self: true });
          }
          send(other.socket, { type: 'event', action, self: false });
        }
      }
    });
    send(socket, { type: 'challenge', nonce });
  }

  const pulse = setInterval(() => {
    for (const [ip, bucket] of joins) if (clock() - bucket.time > 60000) joins.delete(ip);
    for (const socket of sockets.clients) {
      if (socket.waiting) socket.terminate();
      else if (socket.readyState === WebSocket.OPEN) { socket.waiting = true; socket.ping(); }
    }
  }, 15000).unref();
  server.once('close', () => { clearInterval(pulse); sockets.close(); });
  return server;
}

if (import.meta.main) {
  const directory = process.env.ROOM_DIR || join(homedir(), '.giang-sinh', 'rooms');
  const url = new URL(process.env.ROOM_ORIGIN || 'https://localhost');
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost')) {
    throw new Error('ROOM_ORIGIN requires HTTPS or localhost');
  }
  const origin = url.origin;
  if (process.argv.includes('--new')) console.log(await invite(directory, origin));
  else createRoomServer({ directory, origin }).listen(Number(process.env.PORT || 8787), '127.0.0.1');
}
