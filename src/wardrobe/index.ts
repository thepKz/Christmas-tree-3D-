import { Group, type Object3D } from 'three';
import type { Ctx, SceneModule } from '../types';
import type { Character } from '../character/rig';
import type { Partner } from '../net/sync';
import { stock } from './assets';
import { banking, flight, type Walker } from './flight';
import { flightCamera } from './flightCamera';
import { liftControl } from './lift';
import { trail } from './trail';
import { inspect, prepare, type Fitting, type Model } from './rig';
import { panel } from './panel';
import { load, room, save, winter, type Look } from './style';

type Dressed = ReturnType<Awaited<ReturnType<typeof prepare>>>;
type Mannequin = { model: Model; revision: number; applied?: Dressed; look?: Look };
const people = ['her','him'] as const;

export async function createWardrobe(ctx: Ctx): Promise<SceneModule> {
  const object = new Group();
  object.name = 'wardrobe';
  const control = new AbortController(), {signal} = control;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const assets = stock(ctx.base,ctx.quality.tier), glide = flight(ctx,object);
  const lift = liftControl(ctx.bus,signal), follow = flightCamera(ctx);
  const banks = {her:banking(),him:banking()};
  const second = trail(ctx,object);
  const characters: Partial<Record<Character,Mannequin>> = {};
  let remote: Look | null = null;
  const local = { her:load('her'), him:load('him') };
  let walker: Character = 'her', editing: Character | null = null;
  let scene: Object3D | undefined, remoteAir: Partner | null = null;
  let draft: Look = winter;
  const desired = (who: Character) => who===editing ? draft : who===walker ? local[who] : remote ?? local[who];
  const publish = room(ctx.bus,signal,() => ({character:walker,look:local[walker]}),(_who,look) => {
    if (remote===look) return;
    remote = look;
    void fit(walker==='her' ? 'him' : 'her');
  });
  ctx.bus.addEventListener('net:partner',event => {
    const pose = (event as CustomEvent<Partner | null>).detail;
    remoteAir = pose?.anim==='jump' || pose?.anim==='air' ? pose : null;
    const peer = actorRoots[walker==='her' ? 'him' : 'her'];
    const player = ctx.player;
    if (!pose || !player?.active || !peer || event.defaultPrevented || social) return;
    event.preventDefault();
    peer.position.copy(pose.position);
    if (Math.hypot(player.position.x-peer.position.x,player.position.z-peer.position.z)<.65) {
      const camera = ctx.camera.matrixWorld.elements;
      peer.position.x = player.position.x + camera[0]*1.05;
      peer.position.z = player.position.z + camera[2]*1.05;
    }
    peer.rotation.y = pose.yaw;
    peer.visible = ctx.camera.position.distanceToSquared(peer.position)>.29;
  },{signal});

  async function fit(who: Character) {
    const actor = characters[who];
    if (!actor) return;
    const look = desired(who);
    const revision = ++actor.revision;
    const current = () => !signal.aborted && actor===characters[who] && actor.revision===revision;
    if (editing===who) ui.state('Đang thử đồ…',false);
    try {
      if (look!==actor.look) {
        const dress = await prepare(assets,actor.model,who,look);
        if (!current()) return;
        actor.applied?.dispose();
        actor.applied = undefined;
        actor.look = undefined;
        actor.applied = dress(ctx);
        actor.look = look;
      }
      if (editing===who) ui.state('',true);
    } catch (error) {
      if (!current()) return;
      if (editing===who) ui.state('Không thể mặc. Chọn lại để thử.',false);
      console.warn('Không thể thử đồ:',error);
    }
  }

  const ui = panel(ctx,signal,{
    start() {
      const actor = characters[walker];
      if (!actor || editing) return null;
      editing = walker;
      draft = local[walker];
      return {character:walker,look:draft,vrm:actor.model.vrm};
    },
    change(look) {
      draft = look;
      if (editing) void fit(editing);
    },
    close(apply) {
      if (!editing) return;
      const who = editing;
      editing = null;
      if (apply && characters[who]?.look===draft) {
        local[who] = draft;
        if (!save(who,draft)) console.warn('Tủ đồ chỉ được giữ trong phiên này.');
        ctx.emit('sound:sfx',{name:'sparkle'});
        publish();
      } else void fit(who);
    },
  });

  function attach(who: Character, fitting?: Fitting) {
    const previous = characters[who];
    if (previous?.model.root===fitting?.root && !fitting?.bones) return;
    if (who===editing) ui.close();
    previous?.applied?.dispose();
    delete characters[who];
    if (!fitting) return;
    characters[who] = {model:inspect(fitting),revision:0};
    void fit(who);
  }
  const registered: Partial<Record<Character,Fitting>> = {};
  ctx.bus.addEventListener('wardrobe:rig',event => {
    const {character,root,bones} = (event as CustomEvent<Fitting & {character: Character}>).detail;
    if (!people.includes(character)) return;
    if (root) registered[character] = {root,bones};
    else delete registered[character];
    attach(character,registered[character]);
  },{signal});
  const actorRoots: Partial<Record<Character,Object3D>> = {};
  let social = false;
  function refresh() {
    if (!scene?.parent) {
      social = Boolean(document.querySelector('.qs'));
      scene = ctx.scene.getObjectByName('character');
      for (const who of people) actorRoots[who] = scene?.children.find(child => child.name===who);
    }
    for (const who of people) {
      if (registered[who]) continue;
      const root = actorRoots[who]?.children.find(child => child instanceof Group);
      if (root !== characters[who]?.model.root) attach(who,root ? {root} : undefined);
    }
  }

  return { name:'wardrobe',object,
    update(dt) {
      const player = ctx.player as Walker | null;
      if (!player?.active) {
        if (editing) ui.close();
        if (!ui.open.hidden) ui.open.hidden = true;
        glide.update(null,false,reduced.matches,dt);
        follow(dt,null,false,reduced.matches);
        lift.update(false,false,1);
        second.reset();
        remoteAir = null;
        return;
      }
      if (player.character!==walker) {
        ui.close();
        walker = player.character;
        for (const who of people) void fit(who);
        publish();
      }
      refresh();
      const actor = characters[walker];
      if (ui.open.hidden===!!actor) ui.open.hidden = !actor;
      const enabled = Boolean(actor?.applied?.wings && !editing && lift.outside);
      const flying = glide.update(player,enabled,reduced.matches,dt,lift.held);
      lift.update(enabled,glide.showMeter,glide.energy);
      follow(dt,editing || !lift.outside ? null : player.position,flying,reduced.matches);
      for (const who of people) {
        const localActor = who===walker;
        const dressed = characters[who]?.applied;
        const flyer = !dressed?.wings || !lift.outside ? null : localActor ? (flying ? player : null) : remoteAir;
        const {roll,beat} = banks[who](dt,flyer,reduced.matches);
        const root = actorRoots[who];
        const tilt = flyer ? roll*.64 : 0;
        if (root && root.rotation.z !== tilt) root.rotation.z = tilt;
        dressed?.animate(dt,!!flyer || editing===who,reduced.matches,roll,beat);
        const draw = localActor ? glide.draw : second.update;
        draw(flyer,characters[who]?.look?.wings ?? 'none',reduced.matches,dressed?.pair,localActor ? undefined : root);
      }
      if (actor && editing && !document.hidden) ui.preview.draw(actor.model.root,walker,actor.look,reduced.matches);
    },
    dispose() {
      control.abort();
      glide.dispose();
      second.dispose();
      for (const root of Object.values(actorRoots)) root.rotation.z = 0;
      for (const who of people) characters[who]?.applied?.dispose();
      assets.dispose();
      object.removeFromParent();
    },
  };
}
