import { Color, MathUtils, Mesh, Vector3 } from 'three';
import type { Ctx } from '../types';
import { pond } from '../village/layout';
import type { batch } from './batch';
import { shape } from './shaders';

const gold = new Color(3.6, 1.98, .54), rose = new Color(3.7, .59, 1.14), teal = new Color(.39, 2.52, 2.56);
const palette = [gold, rose, teal];
const frost = new Color(.58, .77, 1), shadow = new Color(.4, .55, .82);
const random = MathUtils.randFloat;
const tau = Math.PI * 2;

export function effects(ctx: Ctx, emit: ReturnType<typeof batch>['emit'], reduce?: MediaQueryList) {
  const { tier } = ctx.quality;
  const point = new Vector3(), vector = new Vector3();
  const tips = [new Vector3(), new Vector3()];
  const wings: { mesh: Mesh; tip: Vector3 }[] = [];
  const up = new Vector3(0,1,0), horizontal = new Vector3(), vertical = new Vector3();
  let travelled = 0, colour = 0, lastSample = -1, nextDust = 0;
  const count = (low: number, mid: number, high: number) => {
    const full = tier === 0 ? low : tier === 1 ? mid : high;
    return reduce?.matches ? Math.ceil(full * .45) : full;
  };

  function snow(feet: Vector3) {
    const { x: east, z: south } = feet;
    const { groundHeight } = ctx.world;
    const height = groundHeight(east, south);
    if (Math.abs(feet.y - height) > .075 || Math.hypot((east-pond.x)/pond.z, (south-pond.y)/pond.w) < 1.06) return false;
    point.set(east, height + .005, south);
    vector.set(groundHeight(east+.1,south) - groundHeight(east-.1,south), 0,
      groundHeight(east,south+.1) - groundHeight(east,south-.1)).multiplyScalar(5);
    return true;
  }

  function step(feet: Vector3, yaw: number, side: number, run: boolean, contact?: Vector3) {
    const stride = run ? .372 : .29;
    const sine = Math.sin(yaw), cosine = Math.cos(yaw);
    if (contact) point.copy(contact);
    else point.set(.088 * side * cosine + stride * sine, 0, stride * cosine - .088 * side * sine).add(feet);
    if (!snow(point)) return;
    emit(shape.PRINT, point, [5, 9, 12][tier], .283 * side, { angle: yaw + .075 * side, vector, tint: shadow, energy: .56 });
    point.y += .052;
    const sprays = run ? count(1,3,5) : count(1,2,3);
    for (let index = 0; index < sprays; index++) {
      const angle = yaw + random(-.9,.9);
      const speed = run ? random(.72,1.55) : random(.29,.72);
      vector.set(-Math.sin(angle) * speed, random(.22,.56), -Math.cos(angle) * speed);
      emit(shape.POWDER, point, random(.27,.39), run ? .235 : .16,
        { vector, angle: random(-.85,.85), tint: frost, energy: .66 });
    }
  }

  function burst(feet: Vector3, impact: number) {
    const launch = impact === 0;
    const force = launch ? .42 : MathUtils.smoothstep(impact, 2, 8);
    const powder = snow(feet);
    if (!powder) {
      point.copy(feet).y += .012;
      vector.setScalar(0);
    }
    if (!launch) emit(shape.WAVEFRONT, point, .52, 1.16 + force * 1.45, { vector, tint: gold, energy: .36 + force * .47 });
    const sprays = powder ? count(3,5,7) + Math.round(force * count(1,5,10)) : 0;
    const sparks = count(2,4,7);
    point.y += .071;
    for (let index = 0; index < sprays + sparks; index++) {
      const angle = index * 2.4 + random(-.21,.21);
      const speed = random(1.05,1.65) + force * 1.3;
      vector.set(Math.sin(angle) * speed, random(.19,.56) + (launch ? .52 : 0), Math.cos(angle) * speed);
      if (index < sprays) {
        emit(shape.POWDER, point, random(.32,.43) + force * .12, random(.21,.37),
          { vector, angle: random(-.8,.8), tint: frost, energy: .72 });
      } else {
        vector.multiplyScalar(.67).y += random(.15,.85);
        emit(shape.GLINT, point, random(.37,.61), random(.083,.153), { vector, tint: index % 3 ? gold : teal });
      }
    }
  }

  function run(feet: Vector3, yaw: number, distance: number) {
    travelled += distance;
    const spacing = [.59,.35,.24][tier] * (reduce?.matches ? 2.2 : 1);
    if (travelled < spacing) return;
    travelled %= spacing;
    const lateral = (colour % 2 ? -1 : 1) * random(.13,.31);
    point.set(lateral * Math.cos(yaw),random(.11,.5),-lateral * Math.sin(yaw)).add(feet);
    vector.set(-.2 * Math.sin(yaw), random(.37,.94), -.2 * Math.cos(yaw));
    emit(shape.GLINT, point, random(.46,.68), random(.1,.183), { vector, tint: palette[colour++ % 3] });
  }

  function open(character?: string) {
    wings.length = 0;
    if (!character) return;
    const actors = ctx.scene.children.find(child => child.name === 'character');
    actors?.getObjectByName(character)?.traverse(node => {
      if (!(node instanceof Mesh) || !node.name.startsWith('wardrobe:') || !node.material.uniforms?.magic?.value) return;
      const positions = node.geometry.getAttribute('position');
      const tip = new Vector3();
      for (let index = 0; index < positions.count; index++) {
        if (Math.abs(positions.getX(index)) > Math.abs(tip.x)) tip.fromBufferAttribute(positions, index);
      }
      wings[node.scale.x > 0 ? 0 : 1] = { mesh:node, tip };
    });
  }

  function glide(feet: Vector3, yaw: number, now: number) {
    const interval = now - lastSample;
    if (interval + .00001 < [1/20, 1/30, 1/40][tier]) return;
    const opening = lastSample < 0;
    const lifetime = [.24,.32,.38][tier] * (reduce?.matches ? .55 : 1);
    const flap = reduce?.matches ? 0 : Math.sin(now * 6.3);
    const spread = .91 + .075 * flap;
    for (const [index, tip] of tips.entries()) {
      const side = index ? -1 : 1;
      const tint = index ? teal : rose;
      const wing = wings[index];
      if (wing?.mesh.parent) wing.mesh.localToWorld(point.copy(wing.tip));
      else point.set(side * spread * Math.cos(yaw) - .4 * Math.sin(yaw), 1.36 + .15 * flap,
        -side * spread * Math.sin(yaw) - .4 * Math.cos(yaw)).add(feet);
      vector.subVectors(point, tip);
      if (!opening && interval < .15 && vector.lengthSq() < .7) {
        emit(shape.SILK, tip, lifetime, side * (.058 + .019 * tier), { vector, angle: interval, tint, energy: .85 });
      }
      tip.copy(point);
      const sparks = opening ? count(2,4,6) : Number(now >= nextDust);
      for (let index = 0; index < sparks; index++) {
        vector.set(random(-.34,.34), random(-.6,.2), random(-.3,.3));
        emit(shape.GLINT, tip, lifetime + .19, random(.087,.17), { vector, tint: index % 2 ? gold : tint });
      }
    }
    if (now >= nextDust) nextDust = now + (reduce?.matches ? .45 : [.32,.2,.14][tier]);
    lastSample = now;
  }

  function emote(kind: 'wave' | 'hug', anchor: Vector3) {
    const hug = kind === 'hug';
    const jewels = count(2,4,6);
    for (let index = 0; index < jewels; index++) {
      const angle = index * 2.4;
      const width = hug ? .36 : .15;
      point.set(Math.sin(angle) * width, random(.02,.17), Math.cos(angle) * width).add(anchor);
      vector.set(.23 * Math.sin(angle), random(.31,.63), .21 * Math.cos(angle));
      emit(hug ? shape.HEART : shape.JEWEL, point, hug ? 1.27 : .87, random(.115,.2),
        { vector, angle: random(-.32,.32), delay: .6 * index / jewels, tint: hug ? rose : gold });
    }
  }

  function pulse(anchor: Vector3, normal: Vector3, diameter: number) {
    emit(shape.HALO, anchor, .62, diameter, { vector:normal, tint: gold, energy: .59 });
    horizontal.crossVectors(up,normal).normalize();
    vertical.crossVectors(normal,horizontal);
    const sparks = count(3,6,10);
    for (let index = 0; index < sparks; index++) {
      const angle = tau * index / sparks;
      point.copy(horizontal).multiplyScalar(Math.cos(angle)).addScaledVector(vertical,Math.sin(angle));
      vector.copy(point).multiplyScalar(diameter * .27);
      point.multiplyScalar(diameter * .29).add(anchor);
      emit(shape.GLINT, point, random(.45,.76), random(.09,.17), { vector, tint: index % 3 ? gold : rose, delay: .1 });
    }
  }
  return { step, run, open, glide, burst, emote, pulse,
    close() { lastSample = -1; nextDust = 0; travelled = 0; wings.length = 0; },
  };
}
