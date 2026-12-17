import type { Ctx } from '../types';
import type { Keepsake, Pair } from '../../server/social-rules';

export type Notice = { op: 'peer'; online: boolean } | { op: 'chat'; text: string; mine: boolean }
  | { op: 'snow'; snow: Keepsake[] } | { op: 'pair'; pair: Pair } | { op: 'end'; id: string; reason: string }
  | { op: 'ring' | 'hangup' | 'slow' | 'far' | 'storage' | 'disconnect' }
  | { op: 'voice'; id: string; offer: boolean; turn?: RTCIceServer }
  | { op: 'signal'; id: string; signal: RTCSessionDescriptionInit | RTCIceCandidateInit };
export type Send = (op: string, data?: object) => boolean;

const channels = new WeakMap<Ctx, { socket?: WebSocket; receive?: (value: Notice) => void }>();
function channel(ctx: Ctx) {
  if (!channels.has(ctx)) channels.set(ctx, {});
  return channels.get(ctx)!;
}

export function socialDial(ctx: Ctx) {
  const link = channel(ctx);
  return (url: string) => {
    const socket = new WebSocket(url);
    socket.addEventListener('message', event => {
      if (typeof event.data !== 'string' || !event.data.includes('"social"') && !event.data.includes('"joined"')) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message?.type === 'joined') {
        link.socket = socket;
        if (link.receive) socket.send(JSON.stringify({ type: 'social', op: 'hello' }));
      } else if (message?.type === 'social' && socket === link.socket) link.receive?.(message);
    });
    socket.addEventListener('close', () => {
      if (socket !== link.socket) return;
      link.socket = undefined;
      link.receive?.({ op: 'disconnect' });
    });
    return socket;
  };
}

export function listen(ctx: Ctx, receive: (value: Notice) => void, signal: AbortSignal) {
  const link = channel(ctx);
  link.receive = receive;
  signal.addEventListener('abort', () => { link.receive = undefined; });
  const send: Send = (op, data) => {
    if (link.socket?.readyState !== 1 || link.socket.bufferedAmount > 16384) return false;
    link.socket.send(JSON.stringify({ type: 'social', op, ...data }));
    return true;
  };
  send('hello');
  return send;
}
