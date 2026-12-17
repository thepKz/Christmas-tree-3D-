import { MathUtils, Vector3, type Object3D } from 'three';
import type { BusEvents, Ctx, SceneModule } from '../types';
import type { Motion } from '../character/rig';
import type { Emote, Partner } from '../net/sync';
import { thresholds, type Door, type House } from '../village/doors';
import { layout } from '../village/layout';
import { batch } from './batch';
import { cameraFeel } from './camera';
import type { VfxCue } from './cue';
import { effects } from './effects';

type Player = NonNullable<Ctx['player']> & {
  yaw?: number; velocity?: Vector3; anim?: Motion; emote?: Emote | null;
};

export async function createVfx(ctx: Ctx): Promise<SceneModule> {
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const particles = batch(ctx);
  const art = effects(ctx, particles.emit, reduced);
  const camera = cameraFeel(ctx.camera);
  const listeners = new AbortController();
  const previous = new Vector3(), velocity = new Vector3(), anchor = new Vector3(), normal = new Vector3();
  const clock = ctx.uniforms.uTime;
  let handover = Infinity;
  const village = ctx.scene.getObjectByName('village');
  const models = new Map<string, Object3D>();
  for (const node of village?.children ?? []) {
    if (node.name.endsWith('/glb')) models.set(node.name.slice(0,-4), node);
  }
  const doors = village ? thresholds(layout(ctx.quality.tier), models) : [];
  const roomSill = new Vector3();
  const returnLight = particles.mesh.clone(false);
  returnLight.name = 'vfx:threshold';
  returnLight.matrixWorldAutoUpdate = false;
  let roomYaw = 0;
  let nearby: House | undefined;
  let tracking: Player | null = null, partner: Partner | null = null;
  let inside = false, focused = false, wings = false, airborne = false;
  let step = false, jump = false, side = 1, foot: Vector3 | undefined;
  let lastTime = 0, descent = 0, lastEmote: Emote | null = null;
  const cooldown = { wave: -1, hug: -1 };

  function reset() {
    tracking = lastEmote = null;
    wings = airborne = step = jump = false;
    foot = undefined;
    nearby = undefined;
    handover = Infinity;
    returnLight.removeFromParent();
    returnLight.visible = false;
    side = 1;
    descent = 0;
    cooldown.wave = cooldown.hug = -1;
    art.close();
    camera.reset();
    particles.clear();
  }

  function exterior(door: Door, delay = 0) {
    nearby = door.house;
    const frame = !door.arched ? 'flat' : door.site.kind === 'church' ? 'church' : 'arch';
    art.door(door.point, door.site.yaw, delay, frame);
  }

  function emote(kind: Emote, point?: Vector3, remote = false) {
    const actor = (remote ? partner : ctx.player) as Player | Partner | null;
    if (!actor || !ctx.player?.active || inside) return;
    if (!remote) {
      if (clock.value < cooldown[kind]) return;
      cooldown[kind] = clock.value + .85;
    }
    if (point) anchor.copy(point);
    else {
      const yaw = actor.yaw ?? 0;
      const across = kind === 'wave' ? -.44 : 0;
      anchor.set(across * Math.cos(yaw), 1.53, -across * Math.sin(yaw)).add(actor.position);
    }
    art.emote(kind, anchor);
  }

  function on<Detail>(name: string, receive: (detail: Detail) => void) {
    ctx.bus.addEventListener(name, event => receive((event as CustomEvent<Detail>).detail), { signal: listeners.signal });
  }
  on('mode:change', () => { reset(); focused = inside = false; partner = null; });
  on<{ house: House }>('world:enter', detail => {
    reset();
    inside = true;
    const player = ctx.player;
    if (!player?.active || !detail?.house) return;
    const room = ctx.scene.getObjectByName(detail.house.replace('house','interior'));
    const exit = room?.getObjectByName('exit_door');
    if (!room || !exit) return;
    exit.getWorldPosition(roomSill);
    roomSill.y = player.position.y;
    normal.subVectors(player.position, roomSill);
    roomYaw = Math.atan2(normal.x, normal.z);
    roomSill.addScaledVector(normal.setY(0).normalize(), .17);
    room.add(returnLight);
  });
  on<{ house: House }>('world:exit', detail => {
    reset();
    inside = false;
    if (!ctx.player?.active) return;
    const door = doors.find(entry => entry.house === detail?.house);
    if (door) exterior(door, .32);
  });
  ctx.bus.addEventListener('wings:open', event => {
    if (!ctx.player?.active || inside) return;
    event.preventDefault();
    art.open((event as CustomEvent<{ character?: string }>).detail?.character);
    wings = true;
  }, { signal:listeners.signal });
  on('wings:close', () => { wings = false; art.close(); });
  on<BusEvents['sound:sfx']>('sound:sfx', ({ name }) => {
    if (!ctx.player?.active || inside) return;
    if (name === 'step-snow') step = true;
    if (name === 'jump') jump = true;
    if (name === 'santa') handover = clock.value + .76;
  });
  on<Partner | null>('net:partner', actor => { partner = actor; });
  on<{ emote: Emote; local: boolean; partner: boolean }>('net:emote', event => {
    if (event.local) emote(event.emote);
    else if (event.partner) emote(event.emote, undefined, true);
  });
  on<BusEvents['memory:open']>('memory:open', ({ object }) => {
    focused = true;
    camera.reset();
    object.getWorldPosition(anchor);
    const scale = object.getWorldScale(normal).x;
    anchor.addScaledVector(object.getWorldDirection(normal), .045);
    art.pulse(anchor, normal, scale * .89);
  });
  on('memory:close', () => { focused = false; });
  on<VfxCue>('vfx:cue', cue => {
    if (inside || !ctx.player?.active) return;
    if (cue.kind === 'step') {
      step = true;
      side = cue.left ? 1 : -1;
      foot = cue.point;
    } else if (cue.kind === 'door') {
      art.door(cue.point, cue.yaw);
    } else emote(cue.kind, cue.point);
  });

  function update(dt: number) {
    const player = ctx.player as Player | null;
    if (player?.active && !inside) {
      const now = clock.value, feet = player.position;
      if (tracking && (tracking !== player || now - lastTime > .25 || feet.distanceToSquared(previous) > 1)) reset();
      if (!tracking) previous.copy(feet);
      if (now >= handover) {
        handover = Infinity;
        const parcel = ctx.scene.getObjectByName('Quà Noel');
        if (parcel?.visible) art.gift(parcel.getWorldPosition(anchor));
      }
      for (let index = 0; index < doors.length; index++) {
        const door = doors[index];
        const distance = feet.distanceToSquared(door.point);
        if (nearby === door.house && distance > 3.5 ** 2) nearby = undefined;
        if (!nearby && distance < 2.65 ** 2) exterior(door);
      }
      velocity.subVectors(feet, previous).divideScalar(Math.max(dt,.0001));
      const speed = Math.hypot(velocity.x, velocity.z);
      const yaw = player.yaw ?? Math.atan2(velocity.x, velocity.z);
      const up = player.velocity?.y ?? velocity.y;
      const flying = player.anim ? player.anim === 'start' || player.anim === 'air' :
        feet.y > ctx.world.floorAt(feet.x, feet.z, feet.y - .34, .1) + .025;
      const launch = jump || (!airborne && flying && up > 2.5);
      const impact = airborne && !flying && !launch ? descent : 0;
      if (launch) art.burst(previous, 0);
      if (impact > 1.1) art.burst(feet, impact);
      if (step && !flying && !launch && speed > .23) {
        art.step(feet, yaw, side, speed > 2.55, foot);
        side = -side;
      }
      if (wings) art.glide(feet, yaw, now);
      else if (!flying && speed > 2.55) art.run(feet, yaw, speed * dt);
      const action = player.emote ?? (player.anim === 'wave' || player.anim === 'hug' ? player.anim : null);
      if (action && action !== lastEmote) emote(action);
      lastEmote = action;
      if (reduced?.matches || focused) camera.reset();
      else camera.update(dt, now, velocity, flying ? 0 : MathUtils.smoothstep(speed,2.65,4.35), impact);
      descent = Math.max(0, -up);
      airborne = flying;
      tracking = player;
      lastTime = now;
      previous.copy(feet);
      step = jump = false;
      foot = undefined;
    } else if (player?.active && returnLight.parent && !returnLight.visible) {
      normal.subVectors(roomSill, player.position).setY(0);
      if (normal.lengthSq() < 2.65 ** 2 && ctx.camera.getWorldDirection(anchor).dot(normal.normalize()) > .6) {
        art.door(roomSill, roomYaw, 0, 'inside');
        returnLight.visible = true;
      }
    } else if (tracking) reset();
    particles.update();
    if (inside) {
      if (returnLight.visible && !particles.mesh.visible) returnLight.removeFromParent();
      particles.mesh.visible = false;
    }
  }

  return { name: 'vfx', object: particles.mesh, update, dispose() {
    listeners.abort();
    reset();
    particles.dispose();
  } };
}
