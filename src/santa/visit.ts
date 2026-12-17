import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Ctx } from '../types';
import { atelier, glints, grounding } from './finish';
import { performer, reindeer } from './formation';
import { duration, heading, route } from './route';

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
  const host = spot(-1.58,1.24), station = worldPoint(host);
  const facing = Math.atan2(-station.x,-station.z)-heading-2*Math.PI;
  const stalls = [spot(-.62,2.33),spot(.62,2.77),spot(-.62,4.45),spot(.62,4.89)];
  const team = reindeer(animals,stalls);
  const santa = performer(visitor.scene,visitor.animations);
  const glove = santa.root.getObjectByName('rightHand')!;
  const { material, eclipse } = atelier(ctx,atlas,team.poses);
  const geometries = new Set<THREE.BufferGeometry>();
  const originals = new Set<THREE.Material>();
  for (const model of [visitor.scene,team.herd,coach.scene,parcel.scene]) {
    model.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      geometries.add(mesh.geometry);
      originals.add(mesh.material);
      mesh.material = material;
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
  let start = -1, greeted = -1, handed = false, armed = true;
  let last = ctx.uniforms.uTime.value;
  function park() {
    start = greeted = -1;
    armed = true;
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
  function launch() {
    if (start >= 0) return;
    start = ctx.uniforms.uTime.value;
    last = start;
    present.visible = false;
    sparkle.birth.value = start;
    sparkle.trail.value = false;
    sparkle.flight.value = true;
    clear();
  }
  function greet(now: number, delta: number) {
    const player = ctx.player;
    const distance = player?.active ? player.position.distanceTo(station) : Infinity;
    if (armed && distance < 2.75) {
      greeted = now;
      handed = armed = false;
      sparkle.birth.value = now+3.68;
    }
    if (distance > 3.8 && (!handed || !player?.active || now-greeted > 9.5)) {
      armed = true;
      greeted = -1;
    }
    const age = greeted < 0 ? Infinity : now-greeted;
    const yaw = player && distance < 7.5 ? Math.atan2(player.position.x-station.x,player.position.z-station.z)-heading : facing;
    const turn = yaw - santa.root.rotation.y;
    santa.root.rotation.y += Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-6*delta));
    santa.play(age < 2 ? 'Wave' : age < 3.5 ? 'Laugh' : age < 5.5 ? 'Give_Gift' : 'Idle',delta);
    present.visible = !!player && age >= 3.68 && age < 9.5;
    sparkle.trail.value = !!player?.active && armed && distance < 13;
    sparkle.points.visible = sparkle.trail.value || (present.visible && age < 6.25);
    if (sparkle.trail.value) sparkle.points.position.setScalar(0);
    if (!present.visible || !player) return;
    if (!handed && age >= 4.4) {
      handed = true;
      ctx.emit('sound:sfx',{ name:'santa' });
      ctx.emit('sound:sfx',{ name:'sparkle' });
    }
    const travel = smoothstep(age,4.4,5.16);
    glove.getWorldPosition(present.position);
    present.position.y += .14;
    present.position.lerp(hand(player),travel);
    present.position.y += .28*Math.sin(travel*Math.PI);
    const actorYaw = (player as Walker).yaw ?? 0;
    present.rotation.y = actorYaw + .27 + (1-travel)*2.36;
    present.scale.setScalar(smoothstep(age,3.68,4.08)*(1-smoothstep(age,8.95,9.5)));
    sparkle.points.position.copy(present.position);
  }
  function update() {
    const now = ctx.uniforms.uTime.value;
    const elapsed = start < 0 ? -1 : now-start;
    const far = ctx.camera.position.distanceToSquared(station) > 15**2;
    const delta = now-last;
    if (start < 0 && far && !ctx.player?.active && !present.visible && delta < [1/12,1/20,1/30][tier]) return;
    last = now;
    if (elapsed >= duration) park();
    if (start < 0) {
      greet(now,delta);
    } else {
      const board = smoothstep(elapsed,0,.89);
      santa.root.position.lerpVectors(host,seat,board);
      santa.root.position.y += Math.sin(board*Math.PI)*.87;
      santa.root.rotation.y = (1-board)*facing;
      santa.play(elapsed < .6 ? 'Walk' : 'Ride',delta);
      fly(elapsed);
      shadow.visible = elapsed < .99;
      sparkle.points.visible = elapsed >= .96 && elapsed < 16.7;
      sparkle.points.position.copy(takeoff).applyQuaternion(wagon.quaternion).add(wagon.position);
      sparkle.points.quaternion.copy(wagon.quaternion);
    }
    team.draw(delta,now,start < 0 ? -1 : elapsed);
  }
  park();
  team.draw(0,last,-1);
  return { object,update,launch,park,
    dispose() {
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
      atlas.dispose();
      object.removeFromParent();
    },
  };
}
