export type Point = { x: number; y: number; z: number };
export type Emote = 'wave' | 'hug';
export type Action = Emote | 'gift' | 'lantern' | 'fireworks';
export type Sleigh = { phase: 'start' | 'exit'; id: string };
export type Baubles = { picked: number; hung: number };
export type Status = 'solo' | 'connected' | 'wrong' | 'full' | 'replaced';
export type Pose = {
  position: Point;
  velocity: Point;
  yaw: number;
  anim: 'idle' | 'walk' | 'run' | 'jump' | 'air' | 'land' | 'turn';
  character: 'her' | 'him';
};
type Sample = Pose & { at: number; emote: Emote | null };
export type Partner = Pose & { opacity: number; emote: Emote | null };
export type ChatRow = { text: string; character: Pose['character']; mine: boolean };
type Invitation = { room: string; key: string; endpoint: string };
type Hooks = {
  state: (status: Status) => void;
  event: (action: Action, self: boolean) => void;
  wardrobe?: (character: Pose['character'], look: unknown) => void;
  sleigh?: (ride: Sleigh & { elapsed: number }) => void;
  baubles?: (snapshot: Baubles) => void;
  history?: (rows: ChatRow[]) => void;
  dial?: (url: string) => WebSocket;
  now?: () => number;
};

export function invitation(url: URL): Invitation | null {
  const room = url.searchParams.get('r');
  if (!room) return null;
  const key = new URLSearchParams(url.hash.slice(1)).get('k') ?? '';
  return { room, key, endpoint: `${url.protocol === 'https:' ? 'wss' : 'ws'}://${url.host}/ws` };
}

export function identity(room: string) {
  const name = `village:${room}`;
  const fresh = crypto.randomUUID();
  try {
    const saved = localStorage.getItem(name);
    if (saved && /^[\w-]{16,64}$/.test(saved)) return saved;
    localStorage.setItem(name, fresh);
  } catch {}
  return fresh;
}

async function sign(link: Invitation, message: string) {
  const encode = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encode.encode(link.key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, encode.encode(message));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function valid(link: Invitation) {
  return /^[\w-]{22}$/.test(link.room) && /^[\w-]{43}$/.test(link.key);
}

export async function giftGrant(link: Invitation | null) {
  if (!link || !valid(link)) return '';
  const proof = await sign(link, `gift:v1:${link.room}`);
  return `${link.room}.${proof}`;
}

const lerp = (start: number, end: number, mix: number) => start + (end - start) * mix;
const angle = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));
const point = (value: Point) => value && [value.x, value.y, value.z].every(axis => Number.isFinite(axis) && Math.abs(axis) <= 100);
const actions: Action[] = ['gift', 'lantern', 'fireworks', 'wave', 'hug'];
const validSleigh = ({ phase, id }: Sleigh) => (phase === 'start' || phase === 'exit') &&
  typeof id === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(id);
const interval = 1000 / 15;

export class Track {
  private samples: Sample[] = [];
  private left = Infinity;

  clear() { this.samples.length = 0; this.left = Infinity; }
  away(now: number) { this.left = Math.min(this.left, now); }

  push(pose: Pose & { emote: Emote | null; age: number }, now: number) {
    if (!point(pose.position) || !point(pose.velocity) || !Number.isFinite(pose.yaw) ||
        !['her', 'him'].includes(pose.character) || !['idle', 'walk', 'run', 'jump', 'air', 'land', 'turn'].includes(pose.anim) ||
        ![null, 'hug', 'wave'].includes(pose.emote) || !Number.isFinite(pose.age) || pose.age < 0 || pose.age >= 5000) return;
    const at = now - pose.age;
    const latest = this.samples.at(-1);
    if (latest && latest.at > at) return;
    if (this.left !== Infinity || (latest && (at - latest.at > 500 || latest.character !== pose.character))) this.clear();
    this.samples.push({ ...pose, at });
    if (this.samples.length > 8) this.samples.shift();
  }

  read(now: number): Partner | null {
    const last = this.samples.at(-1);
    if (!last) return null;
    const fade = Math.min(this.left, last.at + 5000);
    const opacity = Math.max(0, 1 - Math.max(0, now - fade) / 900);
    if (opacity === 0) { this.clear(); return null; }
    const target = now - 100;
    while (this.samples.length > 1 && this.samples[1].at <= target) this.samples.shift();
    const [start, end = start] = this.samples;
    const mix = Math.min(1, Math.max(0, (target - start.at) / Math.max(1, end.at - start.at)));
    const extra = Math.max(0, Math.min(150, target - last.at)) / 1000;
    const resting = target - last.at > 150 || now >= fade;
    const interpolate = (from: Point, to: Point, velocity?: Point) => ({
      x: lerp(from.x, to.x, mix) + (velocity?.x ?? 0) * extra,
      y: lerp(from.y, to.y, mix) + (velocity?.y ?? 0) * extra,
      z: lerp(from.z, to.z, mix) + (velocity?.z ?? 0) * extra,
    });
    return {
      position: interpolate(start.position, end.position, last.velocity),
      velocity: resting ? { x: 0, y: 0, z: 0 } : interpolate(start.velocity, end.velocity),
      yaw: angle(start.yaw + angle(end.yaw - start.yaw) * mix),
      character: start.character, anim: resting ? 'idle' : start.anim, emote: resting ? null : start.emote, opacity,
    };
  }
}

function validBaubles({ picked, hung }: Baubles) {
  return Number.isInteger(picked) && picked >= 0 && picked <= 31 &&
    Number.isInteger(hung) && hung >= 0 && hung <= 31 && (hung & picked) === hung;
}

export function connect(link: Invitation, id: string, hooks: Hooks) {
  const now = hooks.now ?? (() => performance.now());
  const dial = hooks.dial ?? (endpoint => new WebSocket(endpoint));
  const remote = new Track();
  let socket: WebSocket | undefined;
  let joined = false, stopped = false, hidden = false, walking = false, offline = false;
  let outfit: { character: Pose['character']; look: unknown } | undefined;
  let pendingBaubles: Baubles | undefined;
  let retryAt = 0, delay = 1000, deadline = 0, nextPing = 0, nextPose = 0;

  function send(message: object) {
    if (socket?.readyState !== 1 || socket.bufferedAmount >= 16384) return false;
    socket.send(JSON.stringify(message));
    return true;
  }
  function flushBaubles() {
    if (pendingBaubles && joined && !hidden && send({ type: 'event', action: 'baubles', ...pendingBaubles })) {
      pendingBaubles = undefined;
    }
  }
  function lost(code = 0) {
    const previous = socket;
    socket = undefined;
    previous?.close();
    joined = walking = false;
    remote.away(now());
    const status = code === 4403 ? 'wrong' : code === 4402 ? 'full' : code === 4409 ? 'replaced' : 'solo';
    if (status !== 'solo') stopped = true;
    retryAt = now() + delay;
    delay = Math.min(30000, delay * 2);
    hooks.state(status);
  }
  function open() {
    if (stopped || hidden || offline || socket) return;
    deadline = now() + 6500;
    let current: WebSocket;
    try { current = socket = dial(link.endpoint); } catch { lost(); return; }
    current.onclose = event => { if (socket === current) lost(event.code); };
    current.onerror = () => { if (socket === current) lost(); };
    current.onmessage = event => {
      if (socket !== current || typeof event.data !== 'string' || event.data.length > 65536) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (!message || typeof message !== 'object') return;
      if (message.type === 'history') {
        if (joined && walking && !hidden && Array.isArray(message.rows) && message.rows.length <= 50 &&
            message.rows.every((row: ChatRow) => typeof row?.text === 'string' && row.text.length <= 400 &&
              ['her', 'him'].includes(row.character) && typeof row.mine === 'boolean')) hooks.history?.(message.rows);
        return;
      }
      if (event.data.length > 1024) return;
      const time = now();
      if (!joined) {
        if (message.type === 'challenge' && /^[\w-]{32}$/.test(message.nonce)) {
          sign(link, `v1:${link.room}:${message.nonce}:${id}`).then(proof => {
            if (current === socket) send({ type: 'join', room: link.room, id, proof });
          }).catch(() => { if (current === socket) lost(); });
        } else if (message.type === 'joined') {
          joined = true;
          delay = 1000;
          nextPose = 0;
          nextPing = time + 3000;
          deadline = time + 9500;
          hooks.state('connected');
          flushBaubles();
        }
        return;
      }
      if (hidden) return;
      if (message.type === 'pong') deadline = time + 9500;
      if (message.type === 'pose') remote.push(message, time);
      if (message.type === 'away') remote.away(time);
      if (message.type === 'event' && message.action === 'baubles' && message.self === false && validBaubles(message)) {
        hooks.baubles?.({ picked: message.picked, hung: message.hung });
      }
      if (message.type==='event' && message.action==='wardrobe' && message.self===false) {
        hooks.wardrobe?.(message.character,message.look);
      }
      if (message.type === 'event' && message.action === 'sleigh' && message.self === false && validSleigh(message)) {
        const { phase, id, elapsed = 0 } = message;
        if (Number.isFinite(elapsed) && elapsed >= 0) hooks.sleigh?.({ phase, id, elapsed });
      }
      if (message.type === 'event' && actions.includes(message.action) && typeof message.self === 'boolean') {
        hooks.event(message.action, message.self);
      }
    };
  }

  function maintain() {
    if (stopped || hidden || offline) return;
    const time = now();
    if (!socket && time >= retryAt) open();
    else if (socket && time >= deadline) lost();
    else if (joined && time >= nextPing) {
      send({ type: 'ping' });
      nextPing = time + 3000;
    }
    flushBaubles();
  }

  if (!valid(link)) lost(4403);
  else open();
  return {
    remote, maintain,
    frame(pose: Pose | null) {
      if (!joined || hidden) return;
      const time = now();
      if (!pose) {
        if (walking) send({ type: 'away' });
        walking = false;
      } else if (!walking || time >= nextPose) {
        if (!walking) {
          if (hooks.history) send({ type: 'history' });
          if (outfit?.character === pose.character) send({ type: 'event', action: 'wardrobe', ...outfit });
        }
        nextPose = !walking || time - nextPose >= interval ? time + interval : nextPose + interval;
        walking = true;
        const { position, velocity, yaw, anim, character } = pose;
        send({ type: 'pose', position, velocity, yaw: angle(yaw), anim, character });
      }
    },
    baubles(snapshot: Baubles) {
      if (stopped || !validBaubles(snapshot)) return;
      pendingBaubles = {
        picked: (pendingBaubles?.picked ?? 0) | snapshot.picked,
        hung: (pendingBaubles?.hung ?? 0) | snapshot.hung,
      };
      flushBaubles();
    },
    wardrobe(character: Pose['character'], look: unknown) {
      outfit = { character, look };
      if (joined && walking && !hidden) send({ type: 'event', action: 'wardrobe', ...outfit });
    },
    sleigh(ride: Sleigh) {
      if (joined && !hidden && validSleigh(ride)) {
        send({ type: 'event', action: 'sleigh', phase: ride.phase, id: ride.id });
      }
    },
    action(action: Action) {
      if (joined && !hidden && actions.includes(action)) send({ type: 'event', action });
    },
    replaced() {
      if (!stopped) lost(4409);
    },
    network(available: boolean) {
      if (stopped || offline === !available) return;
      offline = !available;
      if (offline) lost();
      else open();
    },
    visibility(isHidden: boolean) {
      if (stopped || hidden === isHidden) return;
      hidden = isHidden;
      remote.clear();
      walking = false;
      if (hidden) {
        if (joined) send({ type: 'away' });
      } else if (joined && socket?.readyState === 1) {
        deadline = now() + 3000;
        nextPing = 0;
        send({ type: 'sync' });
        maintain();
      } else {
        if (socket) lost();
        open();
      }
    },
    close() {
      stopped = true;
      const previous = socket;
      socket = undefined;
      joined = false;
      remote.clear();
      previous?.close();
    },
  };
}
