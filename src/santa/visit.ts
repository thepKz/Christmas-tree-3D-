import { striding, walkOverview } from '../render/mobileTier.ts';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Ctx } from '../types';
import { encounter, pocketTarget } from './encounter';
import { atelier, glints, grounding } from './finish';
import { performer, reindeer } from './formation';
import { duration, heading, route } from './route';
import { ride, rideSeconds } from './ride';

const { smoothstep } = THREE.MathUtils;

type Walker = NonNullable<Ctx['player']> & { character?: string; yaw?: number };

function receiver(ctx: Ctx) {
  const target = new THREE.Vector3();
  let hand: THREE.Object3D | undefined;
  let owner: string | undefined;
  return (walker: Walker) => {
    const name = walker.character;
    const actor = name && ctx.scene.getObjectByName('character')?.getObjectByName(name);
    if (actor && (!hand || owner !== name || !actor.getObjectById(hand.id))) {
      owner = name;
      hand = actor.getObjectByName('leftHand') ?? actor.getObjectByName('Normalized_leftHand');
      if (!hand) actor.traverse(joint => {
        if (!hand && /leftHand|J_Bip_L_Hand/i.test(joint.name)) hand = joint;
      });
    }
    if (actor && hand) {
      hand.getWorldPosition(target);
      target.y += .06;
    } else {
      target.copy(walker.position);
      target.y += .89;
    }
    const yaw = walker.yaw ?? 0;
    const outside = hand ? .145 : .415;
    target.x += outside*Math.cos(yaw) + .03*Math.sin(yaw);
    target.z += .03*Math.cos(yaw) - outside*Math.sin(yaw);
    return target;
  };
}

export async function visit(ctx: Ctx) {
  const tier = ctx.quality.tier;
  const base = `${ctx.base}models/santa/`;
  const loader = new GLTFLoader();
  const load = (name: string, low: boolean) => loader.loadAsync(`${base}${name}${low ? '_lod1' : ''}.glb`);
  const [visitor, animals, coach, parcel, atlas] = await Promise.all([
    load('santa',tier < 2),load('deer',tier < 2),load('sleigh',tier < 2),load('present',false),
    new THREE.TextureLoader().loadAsync(`${base}noel.webp`),
  ]);
  const object = new THREE.Group(), wagon = new THREE.Group();
  wagon.name = 'Xe trượt tuyết';
  const vertical = THREE.Object3D.DEFAULT_UP;
  const home = new THREE.Vector3(-7.05,0,4.54);
  home.y = ctx.world.groundHeight(home.x,home.z);
  const worldPoint = (local: THREE.Vector3) => local.clone().applyAxisAngle(vertical,heading).add(home);
  const spot = (east: number, depth: number) => {
    const local = new THREE.Vector3(east,0,depth);
    const world = worldPoint(local);
    local.y = ctx.world.groundHeight(world.x,world.z) - home.y;
    return local;
  };
  const host = spot(-1.58,-.13), station = worldPoint(host);
  const facing = Math.atan2(-station.x,-station.z)-heading-2*Math.PI;
  const stalls = [spot(-.62,2.33),spot(.62,2.77),spot(-.62,4.45),spot(.62,4.89)];
  const herdCenter = worldPoint(spot(0,3.6));
  const team = reindeer(animals,stalls);
  const santa = performer(visitor.scene,visitor.animations);
  const glove = santa.root.getObjectByName('rightHand')!;
  const { material, skinned, instanced, eclipse } = atelier(ctx,atlas,team.poses);
  const geometries = new Set<THREE.BufferGeometry>();
  const originals = new Set<THREE.Material>();
  for (const model of [visitor.scene,team.herd,coach.scene,parcel.scene]) {
    model.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      geometries.add(mesh.geometry);
      originals.add(mesh.material);
      mesh.material = mesh instanceof THREE.SkinnedMesh ? skinned : mesh instanceof THREE.InstancedMesh ? instanced : material;
    });
  }
  originals.forEach(original => original.dispose());
  const sparkle = glints(ctx,station), reins = team.reins, shadow = grounding([new THREE.Vector3(),host,...stalls]);
  const present = parcel.scene;
  present.name = 'Quà Noel';
  present.visible = false;
  wagon.add(coach.scene,team.herd,reins,santa.root,shadow);
  object.add(wagon,present,sparkle.points);

  const fly = route(ctx,home,wagon,eclipse);
  const hand = receiver(ctx);
  const seat = new THREE.Vector3(0,.12,.24), takeoff = new THREE.Vector3(0,.59,-1.22);
  function blocker(local: THREE.Vector3, radius: number, offset = 0) {
    const point = worldPoint(local.clone().setZ(local.z+offset));
    return { kind:'circle' as const,x:point.x,z:point.z,r:radius,top:point.y+1.86,tag:'santa' };
  }
  const blockers = [blocker(spot(0,-.77),.82),blocker(spot(0,.77),.82),blocker(host,.48),
    blocker(spot(0,0),.79),...stalls.flatMap(deer => [blocker(deer,.42,-.21),blocker(deer,.39,.48)])];
  function clear() {
    for (const blocker of blockers) {
      const index = ctx.world.colliders.indexOf(blocker);
      if (index >= 0) ctx.world.colliders.splice(index,1);
    }
  }
  const screen = new THREE.Vector3();
  let start = -1, greeted = -1, giving = -1, departureYaw = facing;
  const meeting = encounter(ctx,() => { giving = ctx.uniforms.uTime.value; });
  let last = ctx.uniforms.uTime.value;
  const idleInterval = [1/12,1/20,1/30][tier];
  let journey: ReturnType<typeof ride> | undefined;
  let boarding = 0, asked = false, returned = false, hosting = false;
  let flightId = '', pending = '', lastInvitation = '';
  function signal(phase: 'start' | 'exit') {
    ctx.bus.dispatchEvent(new CustomEvent('net:send',{detail:{action:'sleigh',phase,id:flightId}}));
  }
  function park(landed = false) {
    if (journey) {
      journey.dispose();
      journey = undefined;
      wagon.add(santa.root);
      if (hosting) signal('exit');
    }
    asked = false;
    returned = landed && meeting.inventory.length > 0;
    flightId = pending = '';
    start = greeted = giving = -1;
    if (landed) meeting.hide();
    else meeting.reset();
    object.visible = true;
    present.visible = sparkle.points.visible = sparkle.flight.value = sparkle.trail.value = false;
    sparkle.points.quaternion.identity();
    wagon.position.copy(home);
    wagon.rotation.set(0,heading,0);
    wagon.scale.setScalar(1);
    santa.root.position.copy(host);
    santa.root.rotation.set(0,facing,0);
    shadow.visible = true;
    eclipse.value = 0;
    clear();
    ctx.world.colliders.push(...blockers);
  }
  function leave() {
    if (start < 0 || giving >= 0) park();
  }
  function bells() {
    const bells = new CustomEvent('sound:sfx',{detail:{name:'sleigh-bells'},cancelable:true});
    if (ctx.bus.dispatchEvent(bells)) ctx.bus.dispatchEvent(new CustomEvent('sound:sfx',{detail:{name:'sleigh'}}));
  }
  function launch() {
    if (start >= 0 || journey) return;
    if (giving < 0) meeting.reset();
    else meeting.hide();
    start = ctx.uniforms.uTime.value;
    last = start;
    departureYaw = Math.atan2(Math.sin(santa.root.rotation.y),Math.cos(santa.root.rotation.y));
    present.visible = false;
    sparkle.birth.value = start;
    sparkle.size.value = 320;
    sparkle.trail.value = false;
    sparkle.flight.value = true;
    clear();
    bells();
  }
  function pair() {
    const actors = ctx.scene.getObjectByName('character');
    const her = actors?.getObjectByName('her'), him = actors?.getObjectByName('him');
    return her && him ? {her,him} : undefined;
  }
  function board(remote = '') {
    const actors = pair();
    if (!actors || !ctx.player?.active || journey) return;
    const now = ctx.uniforms.uTime.value;
    if (!remote) boarding = now;
    hosting = !remote;
    flightId = remote || THREE.MathUtils.generateUUID();
    journey = ride(ctx,wagon,home,actors.her,actors.him);
    meeting.board(() => park(true));
    clear();
    present.visible = false;
    object.attach(santa.root);
    sparkle.trail.value = false;
    sparkle.flight.value = true;
    sparkle.birth.value = boarding;
    sparkle.size.value = 380;
    journey.move(now-boarding);
    bells();
    if (!remote) signal('start');
  }
  function receive(event: Event) {
    const message = (event as CustomEvent).detail;
    if (message?.action !== 'sleigh' || message.self !== false || !ctx.player?.active || journey) return;
    const {id,phase,elapsed = 0} = message;
    if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(id)) return;
    if (phase === 'exit' && pending === id) {
      pending = '';
      meeting.hide();
      return;
    }
    if (phase !== 'start' || id === lastInvitation || pending || start >= 0 || giving >= 0 || !pair()) return;
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rideSeconds-2) return;
    if (globalThis.document?.querySelector('dialog[open],.qs-lock:not([hidden]),.qs-dialog:not([hidden])')) return;
    lastInvitation = pending = id;
    boarding = ctx.uniforms.uTime.value-elapsed;
    meeting.invite(yes => {
      pending = '';
      if (yes && ctx.uniforms.uTime.value-boarding < rideSeconds) board(id);
    });
  }
  ctx.bus.addEventListener('net:event',receive);
  function travel(now: number, delta: number) {
    const age = now-boarding;
    if (!journey || !ctx.player?.active || age >= rideSeconds) return park(true);
    journey.move(age);
    const lift = Math.min(age,rideSeconds-age);
    santa.play(lift < 5 ? 'Wave' : 'Idle',delta);
    shadow.visible = false;
    sparkle.points.visible = lift > .9;
    team.draw(delta,now,lift);
  }
  function deliver(player: Walker, age: number) {
    present.visible = age >= .2 && age < 3.2;
    if (age >= 3.2 && !meeting.inventory.length) meeting.receive();
    if (!present.visible) return;
    const travel = smoothstep(age,.92,1.68);
    glove.getWorldPosition(present.position);
    present.position.y += .14;
    present.position.lerp(hand(player),travel);
    present.position.y += .28*Math.sin(travel*Math.PI);
    const lift = smoothstep(age,2.2,3.2);
    const arc = Math.sin(Math.PI*lift);
    present.rotation.y = (player.yaw ?? 0) + .27 + (1-travel)*2.36 + lift*2*Math.PI;
    present.rotation.z = -.25*arc;
    screen.copy(present.position).project(ctx.camera);
    let scale = smoothstep(age,.2,.58);
    if (lift > 0) {
      const depth = -present.position.applyMatrix4(ctx.camera.matrixWorldInverse).z;
      const distance = THREE.MathUtils.lerp(depth,.72,lift);
      screen.x = THREE.MathUtils.lerp(screen.x,pocketTarget.x,lift)-.09*arc;
      screen.y = THREE.MathUtils.lerp(screen.y,pocketTarget.y,lift)+.32*arc;
      const projection = ctx.camera.projectionMatrix.elements;
      screen.z = -projection[10] + projection[14]/distance;
      present.position.copy(screen).unproject(ctx.camera);
      scale *= distance/Math.max(depth,.1)*(1+.38*arc)*(1-smoothstep(lift,.74,1));
    }
    present.scale.setScalar(scale);
    meeting.sparkle(screen.x,screen.y,age >= 1.98);
  }
  function greet(now: number, delta: number) {
    const player = ctx.player;
    const distance = player?.active ? player.position.distanceTo(station) : Infinity;
    if (giving < 0) {
      if (greeted < 0 && distance < 2.75) greeted = now;
      if (distance > 3.8) greeted = -1;
      meeting.proximity(greeted >= 0);
    }
    const yaw = player && distance < 7.5 ? Math.atan2(player.position.x-station.x,player.position.z-station.z)-heading : facing;
    const turn = yaw - santa.root.rotation.y;
    santa.root.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-6*delta));
    sparkle.trail.value = !!player?.active && greeted < 0 && giving < 0 && distance < 13;
    sparkle.points.visible = sparkle.trail.value;
    if (sparkle.trail.value) sparkle.points.position.setScalar(0);
    if (giving >= 0) {
      if (!player?.active) return leave();
      const age = now-giving;
      santa.play(age < 2 ? 'Give_Gift' : age < 3.2 ? 'Idle' : 'Wave',delta);
      deliver(player,age);
      if (age >= 4.4 && !asked && distance < 3.8 && pair()) {
        asked = true;
        meeting.invite(yes => yes ? board() : launch());
      }
      if (age >= 5.2 && !asked) launch();
    } else {
      const age = greeted < 0 ? Infinity : now-greeted;
      santa.play(age < 2 ? 'Wave' : age < 3.5 ? 'Laugh' : 'Idle',delta);
    }
  }
  let lastHerd = last;
  function update() {
    const now = ctx.uniforms.uTime.value;
    wagon.userData.parked = start < 0 && !journey && !pending && giving < 0 && greeted < 0;
    const elapsed = start < 0 ? -1 : now-start;
    const far = ctx.camera.position.distanceToSquared(station) > (tier === 0 ? 8 : 15)**2;
    const delta = now-last;
    const quiet = walkOverview(ctx);
    if (start < 0 && !journey) shadow.visible = !quiet || !wagon.userData.parked || ctx.camera.position.distanceToSquared(home) < 12**2;
    const interval = quiet && far ? .25 : idleInterval;
    if (wagon.userData.parked && far && delta < interval && (quiet || !sparkle.trail.value) &&
        (!ctx.player?.active || ctx.player.position.distanceToSquared(station) > (quiet ? 4 : 13)**2)) return;
    last = now;
    if (elapsed >= duration) {
      if (giving >= 0) {
        object.visible = false;
        return;
      }
      park();
    }
    if (journey) {
      travel(now,delta);
    } else if (start < 0) {
      if (pending && now-boarding >= rideSeconds) {
        pending = '';
        meeting.hide();
      }
      if (returned || pending) santa.play('Idle',delta);
      else greet(now,delta);
    } else {
      const board = smoothstep(elapsed,0,.89);
      santa.root.position.lerpVectors(host,seat,board);
      santa.root.position.y += Math.sin(board*Math.PI)*.87;
      santa.root.rotation.y = (1-board)*departureYaw;
      santa.play(elapsed < .6 ? 'Walk' : 'Ride',delta);
      fly(elapsed);
      shadow.visible = elapsed < .99;
      sparkle.points.visible = elapsed >= .96 && elapsed < 16.7;
    }
    if (journey || start >= 0) {
      sparkle.points.position.copy(takeoff).applyQuaternion(wagon.quaternion).add(wagon.position);
      sparkle.points.quaternion.copy(wagon.quaternion);
    }
    const passing = quiet && striding(ctx) && wagon.userData.parked &&
      ctx.camera.position.distanceToSquared(herdCenter) > 5**2;
    if (journey) lastHerd = now;
    else if (tier !== 0 || start >= 0 || !ctx.player?.active || now-lastHerd >= (passing ? 1/8 : idleInterval) ||
      (!passing && (ctx.camera.position.distanceToSquared(home) < 6**2 || ctx.player.position.distanceToSquared(home) < 4**2))) {
      team.draw(now-lastHerd,now,start < 0 ? -1 : elapsed);
      lastHerd = now;
    }
  }
  park();
  team.draw(0,last,-1);
  return { object,update,launch,park,leave,inventory:meeting.inventory,
    dispose() {
      ctx.bus.removeEventListener('net:event',receive);
      if (journey) park();
      meeting.dispose();
      clear();
      santa.dispose();
      team.dispose();
      shadow.dispose();
      for (const effect of [reins,shadow,sparkle.points]) {
        effect.geometry.dispose();
        effect.material.dispose();
      }
      geometries.forEach(geometry => geometry.dispose());
      material.dispose();
      skinned.dispose();
      instanced.dispose();
      atlas.dispose();
      object.removeFromParent();
    },
  };
}
