import { Group, Vector3 } from 'three';
import type { Ctx, SceneModule } from '../types';
import { promptSource } from '../ui/prompts';
import { cueVfx } from '../vfx/cue';
import type { Partner } from '../net/sync';
import { durations, invitationMs, type Activity, type Filter, type Keepsake, type Pair } from '../../server/social-rules';
import { listen, type Notice } from './channel';
import { audio } from './audio';
import { hud } from './hud';
import { motion, type Player } from './motion';
import { effects, photograph } from './effects';
import { dedication, parcel, shower } from './keepsake';
import { visitFor } from '../story/visit';

const lines = ['Đi thêm một vòng nhé?', 'Ở đây, tuyết rơi như những vì sao.', 'Cây thông đẹp quá!', 'Giáng sinh vui vẻ nhé!'];

export async function createSocial(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  object.name = 'Chuyện hai ta';
  object.visible = false;
  const controls = document.querySelector<HTMLElement>('.walk-controls');
  const cast = ctx.scene.getObjectByName('character');
  if (!cast?.getObjectByName('her') || !cast.getObjectByName('him')) return { name: 'social', object };
  const controller = new AbortController(), { signal } = controller;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const director = motion(ctx, cast, still), visuals = effects(ctx, object, still);
  const delta = new Vector3(), right = new Vector3();
  const clock = ctx.uniforms.uTime;
  let present: ReturnType<typeof parcel> | undefined, meteors: ReturnType<typeof shower> | undefined;
  let hasGift = visitFor(new URL(location.href)).state.moments?.includes('santa');
  ctx.bus.addEventListener('inventory:add', event => {
    const id = (event as CustomEvent).detail?.id;
    if (id === 'santa-moonlight' || id === 'market-starlight') hasGift = true;
  }, { signal });
  let remote: Partner | null = null, paired = false, joined = false, walking = false, near = false;
  let pair: Pair | undefined, localAction = false, started = 0, triggered = false, shot = false;
  let snow: Keepsake[] = [], nextLine = Infinity, line = 0, reply = '', requestUntil = 0;
  const send = listen(ctx, receive, signal);
  const sound = audio(send, (state, speaking) => ui.voice(state, speaking));
  const ui = hud(ctx, {
    chat(text) {
      if (paired) {
        if (!send('chat', { text })) ui.notice('Chưa gửi được, thử lại nhé.');
      } else {
        say(true, text);
        if (!remote) answer('Mình nghe đây!');
      }
    },
    invite, cancel,
    accept(text) {
      if (pair && !pair.mine && !pair.active) send('accept', { id: pair.id, text });
    },
    press: sound.press, toggle: sound.toggle, listen: sound.request, hangup: sound.stop, unlock: sound.unlock,
  }, signal, still);
  const bench = promptSource(ctx.bus, {
    id: 'bench', icon: 'bench', key: 'B', priority: 10, action: () => invite('sit', '', 'winter'),
  });
  function say(mine: boolean, text: string) {
    const role = pair?.active ? pair.mine ? pair.lead : pair.lead === 'her' ? 'him' : 'her' : (ctx.player as Player | null)?.character ?? 'her';
    ui.say(mine, text, mine ? role : role === 'her' ? 'him' : 'her');
  }
  function answer(text: string) { reply = text; nextLine = clock.value + .83; }
  function begin(next: Pair, solo: boolean) {
    bench();
    requestUntil = 0;
    pair = next;
    if (next.active && next.kind === 'gift') {
      const fir = ctx.world.colliders.find(item => item.tag === 'market-fir');
      if (fir?.kind === 'circle') {
        const east = next.x - fir.x, south = next.z - fir.z;
        if (Math.hypot(east, south) <= 3.2) pair = { ...next, yaw: Math.atan2(east, south) };
      }
    }
    started = clock.value;
    localAction = solo;
    triggered = shot = false;
    ui.pair(pair);
    if (!pair.active) return;
    if (pair.kind === 'kiss') director.kissShot(pair);
    if (pair.kind === 'gift') present ??= parcel(ctx, object);
    if (pair.kind === 'stars' && !still) meteors ??= shower(ctx, object);
    if (pair.kind === 'hug') {
      director.hugShot(visuals.maskHug);
      sound.effect(false);
      cueVfx(ctx, { kind:'hug', point:new Vector3(pair.x,ctx.world.groundHeight(pair.x,pair.z)+1.52,pair.z) });
    }
    if (pair.kind === 'sit' && solo) say(false, 'Ngồi sát vào nhé.');
    if (pair.kind === 'lantern') {
      say(pair.mine, pair.text);
      say(!pair.mine, pair.reply);
    }
  }
  function finish() {
    director.release();
    if (present) present.box.visible = false;
    meteors?.update(0);
    pair = undefined;
    requestUntil = 0;
    sound.hush();
    ui.pair();
    visuals.snow(snow);
  }
  function cancel() {
    if (pair && !localAction) send('cancel', { id: pair.id });
    finish();
  }
  function invite(kind: Activity, text: string, filter: Filter) {
    const actor = ctx.player as Player | null;
    if (pair || !actor || !near || requestUntil) return;
    if (kind === 'gift' && !hasGift) {
      ui.notice('Treo đủ 5 quả châu hoặc gặp ông già Noel nhé.');
      return;
    }
    if (paired || (joined && (kind === 'write' || kind === 'build'))) {
      if (send('invite', { kind, text, filter, solo: !paired })) requestUntil = clock.value + 2;
      else ui.notice('Chưa gửi được lời mời.');
    } else if (!remote) {
      begin({ id: 'solo', kind, text, filter, mine: true, lead: actor.character, active: true,
        x: actor.position.x, z: actor.position.z, yaw: actor.yaw,
        reply: kind === 'lantern' ? 'Ước gì mùa đông nào cũng có nhau.' : '' }, true);
    }
  }
  function receive(message: Notice) {
    switch (message.op) {
      case 'snow':
        joined = true;
        snow = message.snow;
        visuals.snow(snow);
        break;
      case 'disconnect':
      case 'peer': {
        if (message.op === 'disconnect') joined = false;
        const online = message.op === 'peer' && message.online;
        if (paired !== online || !joined) {
          if (pair) cancel();
          sound.stop(false);
          reply = '';
          nextLine = clock.value + 12;
        }
        if (!online) remote = null;
        paired = online;
        ui.online(online, sound.supported);
        break;
      }
      case 'chat': if (walking) say(message.mine, message.text); break;
      case 'pair':
        if (!ctx.player?.active || document.hidden) send('cancel', { id: message.pair.id });
        else begin(message.pair, false);
        break;
      case 'end':
        if (pair?.id !== message.id) break;
        if (message.reason === 'timeout') ui.notice('Lời mời đã hết hạn.');
        if (message.reason === 'far') ui.notice('Lại gần nhau hơn nhé.');
        finish();
        break;
      case 'far': requestUntil = 0; ui.notice('Lại gần nhau hơn nhé.'); break;
      case 'slow': requestUntil = 0; ui.notice('Chậm một chút nhé.'); break;
      case 'storage': ui.notice('Chưa lưu được kỷ niệm trên tuyết.'); break;
      default: if (walking) sound.receive(message);
    }
  }
  function leave() {
    if (!walking) return;
    bench();
    cancel();
    sound.stop();
    walking = near = object.visible = false;
    remote = null;
    reply = '';
    director.reset();
    ui.show(false);
  }
  ctx.bus.addEventListener('net:partner', event => {
    remote = (event as CustomEvent<Partner | null>).detail;
    if (ctx.player?.active) event.preventDefault();
    if (!remote && paired && pair) cancel();
  }, { signal });
  ctx.bus.addEventListener('mode:change', event => {
    if ((event as CustomEvent).detail.mode !== 'walk') leave();
  }, { signal });
  ctx.bus.addEventListener('sound:mute', event => sound.mute((event as CustomEvent).detail.muted), { signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); }, { signal });
  window.addEventListener('pagehide', leave, { signal });

  function update(dt: number, time: number) {
    const actor = ctx.player as Player | null;
    if (!actor?.active || controls?.hidden || document.hidden) { leave(); return; }
    if (!walking) {
      walking = object.visible = true;
      nextLine = time + 3.4;
      ui.show(true);
    }
    if (requestUntil && time >= requestUntil) { requestUntil = 0; ui.notice('Thử mời lại nhé.'); }
    const elapsed = time - started;
    if (pair && !pair.active && elapsed * 1000 >= invitationMs) cancel();
    if (pair?.active && durations[pair.kind] && elapsed >= durations[pair.kind] + (localAction ? 0 : .9)) {
      const { kind, text, x, z, yaw } = pair;
      if (localAction && (kind === 'build' || kind === 'write')) {
        const entries = snow.filter(entry => entry.kind === 'write').slice(kind === 'write' ? -4 : -5);
        if (kind === 'write') entries.push(...snow.filter(entry => entry.kind === 'build'));
        snow = [...entries, { kind, text, x, z, yaw }];
      }
      if (localAction) finish();
      else cancel();
    }
    const stage = director.update(actor, remote, pair, elapsed, dt, time);
    near = stage.near && (paired ? remote?.opacity === 1 : !remote);
    if (stage.blocked) cancel();
    bench(near && stage.byBench && !pair && !requestUntil ? 'Ngồi' : undefined);
    if (!paired && !remote && !pair) {
      if (stage.wave) answer('Ở đây này!');
      if (time >= nextLine && near) {
        say(false, reply || lines[line++ % lines.length]);
        reply = '';
        nextLine = time + 44;
      }
    }
    if (pair?.active) {
      if (pair.kind === 'gift' && present) {
        present.box.visible = true;
        present.update(stage.parcel, stage.yaw, elapsed, still);
        if (!triggered && elapsed >= 2.84) {
          triggered = true;
          ui.notice(dedication(ctx.config as { gifts?: unknown }, pair.id));
          ctx.emit('sound:sfx', { name: 'sparkle' });
        }
      }
      if (pair.kind === 'stars') meteors?.update(elapsed);
      if (pair.kind === 'build' || pair.kind === 'write') {
        visuals.snow(snow, pair, Math.min(1, elapsed / (durations[pair.kind] * .84)));
      }
      if (pair.kind === 'throw' && elapsed > 1.54 && !triggered) {
        triggered = true;
        sound.effect(true);
        ctx.emit('sound:sfx', { name: 'step-snow' });
      }
      if (pair.kind === 'lantern' && elapsed > 2.9 && !triggered) {
        triggered = true;
        if (visuals.release(stage.center)) ctx.emit('sound:sfx', { name: 'sparkle' });
        else ui.notice('Đèn trời chưa sẵn sàng.');
      }
      if (pair.kind === 'photo' && !shot && elapsed >= 4) {
        shot = true;
        ctx.emit('sound:sfx', { name: 'tick' });
        photograph(ctx.canvas, pair.filter, blob => {
          if (signal.aborted) return;
          if (blob) ui.picture(blob);
          else ui.notice('Chưa chụp được ảnh, thử lại nhé.');
        });
      }
    }
    const levels = sound.update(delta.subVectors(stage.other, stage.local), right.setFromMatrixColumn(ctx.camera.matrixWorld, 0));
    visuals.update(stage, levels, pair, elapsed);
    ui.update(time, near, stage.head, stage.partnerHead, elapsed, stage.byBench);
  }
  return { name: 'social', object, update, dispose() {
    leave();
    controller.abort();
    sound.dispose();
    visuals.dispose();
    present?.dispose();
    meteors?.dispose();
    object.removeFromParent();
  } };
}
