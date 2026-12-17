import * as THREE from 'three';
import type { Ctx } from '../types';
import { Batch } from './batch';
import type { Site } from './layout';
import type { Paints } from './materials';
import type { Room } from './rooms';
import './doors.css';

const invitations = { house_01: 'Vào nhà', house_04: 'Vào tiệm bánh', house_07: 'Vào nhà mình' };
export type House = keyof typeof invitations;
export function thresholds(sites: Site[], models: Map<string, THREE.Object3D>) {
  return (Object.keys(invitations) as House[]).map(house => {
    const site = sites.find(candidate => candidate.kind === house && candidate.center.lengthSq() < 24**2)!;
    const depth = site.depth / 2 + (models.has(house) ? .09 : .27);
    const point = new THREE.Vector3(0,0,depth).applyMatrix4(site.matrix);
    return { house, site, point, depth, arched: models.has(house) };
  });
}
export type Door = ReturnType<typeof thresholds>[number];

function illuminate(doors: Door[], maps: Paints) {
  const batch = new Batch();
  for (const {site, depth, arched} of doors) {
    batch.frame.copy(site.matrix);
    batch.panel(0,1.52,depth,2.64,3.04,0xffffff,arched ? 1 : 0);
  }
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: maps.uTime, uReveal: maps.uReveal },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `attribute vec4 paint;
      varying vec2 plane;
      varying float arched;
      void main() {
        arched = paint.w;
        plane = (uv - vec2(.5,0.))*vec2(2.64,3.04);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 plane;
      varying float arched;
      uniform float uTime, uReveal;
      void main() {
        float height = plane.y;
        float arch = length(vec2(plane.x,max(height - 2.06,0.)));
        float edge = mix(max(abs(plane.x),height-1.55),arch,arched);
        float seam = abs(edge - .613);
        float stepLight = length(vec2(plane.x, (height-.255)*3.));
        float flame = .89 + .11*sin(1.7*uTime + height);
        float gold = .55*exp(-seam*68.) + .19*exp(-seam*5.) + .44*exp(-stepLight*2.7);
        float mist = smoothstep(.18,.28,height)*(1.-smoothstep(.7,1.,edge));
        gl_FragColor = vec4(vec3(1.95,.92,.28)*gold,flame*mist*smoothstep(.15,.86,uReveal));
      }`,
  });
  return new THREE.Mesh(batch.build(),material);
}

function near(position: THREE.Vector3, point: THREE.Vector3) {
  return Math.abs(position.y-point.y) < 1.5 && Math.hypot(position.x-point.x,position.z-point.z) <= 1.5;
}

function teleport(ctx: Ctx, point: THREE.Vector3) {
  const player = ctx.player as (Ctx['player'] & { velocity?: THREE.Vector3 }) | null;
  if (!player?.active) return;
  player.position.copy(point);
  player.velocity?.setScalar(0);
}

export function doors(ctx: Ctx, group: THREE.Group, sites: Site[], models: Map<string, THREE.Object3D>, maps: Paints) {
  const entries = thresholds(sites,models);
  group.add(illuminate(entries,maps));
  const { world, scene, bus } = ctx;
  const listeners = new AbortController();
  const { signal } = listeners;
  const prompt = document.createElement('button');
  prompt.type = 'button';
  prompt.className = 'village-door';
  prompt.setAttribute('aria-keyshortcuts','E');
  const veil = document.createElement('div');
  veil.className = 'village-curtain';
  veil.setAttribute('role','status');
  veil.setAttribute('aria-label','Đang mở cửa');
  veil.hidden = prompt.hidden = true;
  document.body.append(prompt,veil);

  const cache = new Map<House, Promise<Room>>();
  let inside: Room | undefined;
  let restore: (() => void) | undefined;
  let change: { door: Door; ready: boolean; elapsed: number; room?: Room } | undefined;
  let opacity = 0;
  const duration = maps.uTime === ctx.uniforms.uTime ? .4 : .08;

  function outside(door: Door) {
    const normal = new THREE.Vector3(Math.sin(door.site.yaw),0,Math.cos(door.site.yaw));
    const front = door.point.clone().addScaledVector(normal,1.35);
    const resolved = world.resolve(front.x,front.z,world.groundHeight(front.x,front.z),.32);
    front.set(resolved.x,world.groundHeight(resolved.x,resolved.z),resolved.z);
    teleport(ctx,front);
  }

  function leave() {
    if (!inside) return;
    const { root, door } = inside;
    inside = undefined;
    root.removeFromParent();
    restore?.();
    restore = undefined;
    outside(door);
    bus.dispatchEvent(new CustomEvent('world:exit',{detail:{house:door.house}}));
  }

  function enter(room: Room) {
    room.capture();
    const terrain = world.groundHeight;
    const exterior = world.colliders.splice(0,world.colliders.length,...room.colliders);
    world.groundHeight = () => room.spawn.y;
    const hidden = scene.children.filter(node => node.visible && node.name !== 'character' && node !== ctx.camera);
    for (const node of hidden) node.visible = false;
    restore = () => {
      world.colliders.splice(0,world.colliders.length,...exterior);
      world.groundHeight = terrain;
      for (const node of hidden) node.visible = true;
    };
    inside = room;
    scene.add(room.root);
    teleport(ctx,room.spawn);
    bus.dispatchEvent(new CustomEvent('world:enter',{detail:{house:room.door.house}}));
    ctx.emit('sound:sfx',{name:'fire'});
  }

  function target() {
    if (change || opacity || !ctx.player?.active) return;
    const feet = ctx.player.position;
    if (inside) return near(feet,inside.exit) ? inside.door : undefined;
    return entries.find(door => near(feet,door.point));
  }

  function interact() {
    const door = target();
    if (!door) return;
    const request: NonNullable<typeof change> = { door, ready: !!inside, elapsed: 0 };
    change = request;
    prompt.hidden = true;
    veil.style.opacity = '0';
    veil.hidden = false;
    veil.setAttribute('aria-busy',String(!inside));
    if (inside) return;
    let load = cache.get(door.house);
    if (!load) {
      load = import('./rooms').then(module => module.loadRoom(ctx,door,maps));
      cache.set(door.house,load);
    }
    load.then(room => { request.room = room; },() => cache.delete(door.house))
      .finally(() => { request.ready = true; });
  }
  prompt.addEventListener('click',interact,{signal});
  window.addEventListener('keydown',event => {
    if (event.code !== 'KeyE' || event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea,select')))) return;
    if (!change && !opacity && !target()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) interact();
  },{capture:true,signal});

  function cancel() {
    change = undefined;
    opacity = 0;
    prompt.hidden = veil.hidden = true;
    leave();
  }
  bus.addEventListener('mode:change',event => {
    if ((event as CustomEvent).detail.mode !== 'walk') cancel();
  },{signal});

  function update(dt: number) {
    if (!ctx.player?.active) {
      if (inside || change || opacity || !prompt.hidden) cancel();
      return false;
    }
    if (inside && !inside.contains(ctx.player.position)) cancel();
    if (change || opacity) {
      opacity = THREE.MathUtils.clamp(opacity + (change ? dt : -dt)/duration,0,1);
      if (change) change.elapsed += dt;
      if (change && (change.ready || change.elapsed > 7) && opacity === 1) {
        const {room,door} = change;
        change = undefined;
        veil.setAttribute('aria-busy','false');
        if (inside) leave();
        else if (room) {
          try { enter(room); }
          catch {
            if (inside) leave();
            else outside(door);
          }
        }
        else outside(door);
      }
      veil.style.opacity = String(opacity);
      veil.hidden = !opacity;
    }
    const door = target();
    if (door) {
      const label = inside ? 'Ra quảng trường' : invitations[door.house];
      if (prompt.textContent !== label) prompt.textContent = label;
    }
    if (prompt.hidden === !!door) prompt.hidden = !door;
    inside?.update();
    return !!inside;
  }
  return {update,dispose() {
    listeners.abort();
    cancel();
    prompt.remove();
    veil.remove();
    for (const load of cache.values()) void load.then(room => room.dispose(),() => {});
    cache.clear();
  }};
}
