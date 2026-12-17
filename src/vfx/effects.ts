import { Color, MathUtils, Mesh, Vector3 } from 'three';
import type { Ctx } from '../types';
import { pond } from '../village/layout';
import type { batch } from './batch';
import { shape } from './shaders';

const gold = new Color(3.6, 1.98, .54), rose = new Color(3.7, .59, 1.14), teal = new Color(.39, 2.52, 2.56);
const palette = [gold, rose, teal];
const frost = new Color(.84, .95, 1), shadow = new Color(.055, .12, .27);
const random = MathUtils.randFloat;
const tau = Math.PI * 2;

export function effects(ctx: Ctx, emit: ReturnType<typeof batch>['emit'], reduce?: MediaQueryList) {
  const { tier } = ctx.quality;
  const printLife = [5, 9, 12][tier], spacing = [.45,.29,.21][tier];
  const sampleTime = [1/20, 1/30, 1/40][tier], silkLife = [.32,.41,.47][tier], dustTime = [.22,.14,.1][tier];
  const point = new Vector3(), vector = new Vector3();
  const tips = [new Vector3(), new Vector3()];
  const wings: (Mesh | undefined)[] = [undefined, undefined];
  const localTips = [new Vector3(), new Vector3()];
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
    point.set(east, height + .014, south);
    vector.set(groundHeight(east+.1,south) - groundHeight(east-.1,south), 0,
      groundHeight(east,south+.1) - groundHeight(east,south-.1)).multiplyScalar(5);
    return true;
  }

  function step(feet: Vector3, yaw: number, side: number, run: boolean, contact?: Vector3) {
    const stride = run ? .29 : .19;
    const sine = Math.sin(yaw), cosine = Math.cos(yaw);
    if (contact) point.copy(contact);
    else point.set(.105 * side * cosine + stride * sine, 0, stride * cosine - .105 * side * sine).add(feet);
    if (!snow(point)) return;
    emit(shape.PRINT, point, printLife, .353 * side, vector, shadow, .93, yaw + .095 * side);
    point.x -= .12 * sine;
    point.z -= .12 * cosine;
    point.y += .067;
    const sprays = run ? count(2,3,5) : count(1,2,3);
    for (let index = 0; index < sprays; index++) {
      const angle = yaw - side * (index % 2 ? -.35 : .86) + random(-.22,.22);
      const speed = run ? random(1.28,1.85) : random(.82,1.34);
      vector.set(-Math.sin(angle) * speed, random(.47,.91), -Math.cos(angle) * speed);
      emit(shape.POWDER, point, random(.48,.61), run ? .46 : .38, vector, frost, .93, random(-.72,.72));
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
    if (!launch) {
      point.y += .029;
      emit(shape.WAVEFRONT, point, .78, 2.23 + force * 1.12, vector, gold, .95 + force * .33);
    }
    const sprays = powder ? count(3,5,7) + Math.round(force * count(1,5,10)) : 0;
    const sparks = count(2,4,7);
    point.y += .071;
    for (let index = 0; index < sprays + sparks; index++) {
      const angle = index * 2.4 + random(-.21,.21);
      const speed = random(1.05,1.65) + force * 1.3;
      vector.set(Math.sin(angle) * speed, random(.19,.56) + (launch ? .52 : 0), Math.cos(angle) * speed);
      if (index < sprays) {
        emit(shape.POWDER, point, random(.42,.51) + force * .12, random(.32,.52), vector, frost, .86, random(-.8,.8));
      } else {
        vector.multiplyScalar(.67).y += random(.15,.85);
        emit(shape.GLINT, point, random(.5,.77), random(.19,.32), vector, index % 3 ? gold : teal);
      }
    }
  }

  function run(feet: Vector3, yaw: number, distance: number) {
    travelled += distance;
    const interval = spacing * (reduce?.matches ? 2.2 : 1);
    if (travelled < interval) return;
    travelled %= interval;
    const lateral = (colour % 2 ? -1 : 1) * random(.17,.36);
    const sine = Math.sin(yaw), cosine = Math.cos(yaw);
    point.set(lateral * cosine,random(.13,.44),-lateral * sine).add(feet);
    vector.set(lateral * cosine - .31 * sine, random(.35,.78), -lateral * sine - .31 * cosine);
    const tint = palette[colour++ % 3];
    emit(shape.GLINT, point, random(.62,.81), random(.24,.39), vector, tint, 1.16);
  }

  function open(character?: string) {
    wings.fill(undefined);
    if (!character) return;
    const actors = ctx.scene.children.find(child => child.name === 'character');
    actors?.getObjectByName(character)?.traverse(node => {
      if (!(node instanceof Mesh) || !node.name.startsWith('wardrobe:') || !node.material.uniforms?.magic?.value) return;
      const positions = node.geometry.getAttribute('position');
      const slot = node.scale.x > 0 ? 0 : 1;
      const tip = localTips[slot].setScalar(0);
      for (let index = 0; index < positions.count; index++) {
        if (Math.abs(positions.getX(index)) > Math.abs(tip.x)) tip.fromBufferAttribute(positions, index);
      }
      wings[slot] = node;
    });
  }

  function glide(feet: Vector3, yaw: number, now: number) {
    const interval = now - lastSample;
    if (interval + .00001 < sampleTime) return;
    const opening = lastSample < 0;
    const lifetime = silkLife * (reduce?.matches ? .55 : 1);
    const flap = reduce?.matches ? 0 : Math.sin(now * 6.3);
    const spread = .91 + .075 * flap;
    for (let index = 0; index < tips.length; index++) {
      const tip = tips[index];
      const side = index ? -1 : 1;
      const tint = index ? teal : rose;
      const wing = wings[index];
      if (wing?.parent) wing.localToWorld(point.copy(localTips[index]));
      else point.set(side * spread * Math.cos(yaw) - .4 * Math.sin(yaw), 1.36 + .15 * flap,
        -side * spread * Math.sin(yaw) - .4 * Math.cos(yaw)).add(feet);
      vector.subVectors(point, tip);
      if (!opening && interval < .15 && vector.lengthSq() < .7) {
        emit(shape.SILK, tip, lifetime, side * (.134 + .025 * tier), vector, tint, 1.13, interval);
      }
      tip.copy(point);
      const sparks = opening ? count(2,4,6) : Number(now >= nextDust);
      for (let index = 0; index < sparks; index++) {
        vector.set(random(-.34,.34), random(-.6,.2), random(-.3,.3));
        emit(shape.GLINT, tip, lifetime + .23, random(.19,.32), vector, index % 2 ? gold : tint);
      }
    }
    if (now >= nextDust) nextDust = now + (reduce?.matches ? .45 : dustTime);
    lastSample = now;
  }

  function emote(kind: 'wave' | 'hug', anchor: Vector3) {
    const hug = kind === 'hug';
    const jewels = count(3,5,7);
    horizontal.setFromMatrixColumn(ctx.camera.matrixWorld, 0);
    for (let index = 0; index < jewels; index++) {
      const side = index % 2 ? -1 : 1;
      const width = hug ? (index === 0 ? 0 : side * (index < 3 ? .46 : .32)) : side * random(.08,.17);
      point.copy(anchor).addScaledVector(horizontal,width);
      point.y += hug && !index ? .32 : random(.04,.16);
      vector.copy(horizontal).multiplyScalar(width * .43).y = hug ? .45 : random(.39,.66);
      const size = hug ? index === 0 ? .33 : random(.21,.285) : random(.15,.23);
      emit(hug ? shape.HEART : shape.JEWEL, point, hug ? 1.54 : .9, size, vector,
        hug ? rose : gold, 1, random(-.22,.22), (hug ? .19 : 0) + .78 * index / jewels);
    }
  }

  function pulse(anchor: Vector3, normal: Vector3, diameter: number) {
    emit(shape.HALO, anchor, .62, diameter, normal, gold, .59);
    horizontal.crossVectors(up,normal).normalize();
    vertical.crossVectors(normal,horizontal);
    const sparks = count(3,6,10);
    for (let index = 0; index < sparks; index++) {
      const angle = tau * index / sparks;
      point.copy(horizontal).multiplyScalar(Math.cos(angle)).addScaledVector(vertical,Math.sin(angle));
      vector.copy(point).multiplyScalar(diameter * .27);
      point.multiplyScalar(diameter * .29).add(anchor);
      emit(shape.GLINT, point, random(.45,.76), random(.09,.17), vector, index % 3 ? gold : rose, 1, 0, .1);
    }
  }
  function door(sill: Vector3, yaw: number, delay = 0, frame: 'arch' | 'church' | 'flat' | 'inside' = 'arch') {
    const arched = frame === 'arch' || frame === 'church';
    const widthScale = frame === 'church' ? .97 / .62 : 1;
    const heightScale = frame === 'church' ? 1.29 : 1;
    const glintSize = frame === 'inside' ? .22 : .38;
    const sine = Math.sin(yaw), cosine = Math.cos(yaw);
    horizontal.set(cosine, 0, -sine);
    vertical.set(sine, 0, cosine);
    point.copy(sill).addScaledVector(vertical, .08).y += .32 * heightScale;
    emit(shape.HALO, point, .85, 1.66 * widthScale, vertical, gold, .56, 0, delay);
    const steps = count(4,7,10);
    for (let index = 0; index < steps; index++) {
      const progress = index / (steps - 1);
      const top = Math.max(0, progress - .66) / .34;
      const arch = top * Math.PI / 2;
      for (let side = -1; side <= 1; side += 2) {
        if (index === steps - 1 && side === 1) break;
        const width = .62 * widthScale * (arched ? Math.cos(arch) : 1 - top);
        point.copy(sill).addScaledVector(vertical, .12).addScaledVector(horizontal, side * width);
        point.y += heightScale * (.24 + 1.82 * Math.min(1, progress / .66) + (arched ? .62 * Math.sin(arch) : 0));
        vector.copy(vertical).multiplyScalar(.12).y = .17;
        const jewel = index === steps - 1 || index === 0 || (frame === 'inside' && index === Math.floor(steps / 2));
        emit(jewel ? shape.JEWEL : shape.GLINT, point, .93, jewel ? .225 : glintSize,
          vector, index % 3 ? gold : teal, 1.25, 0, delay + .57 * progress);
      }
    }
  }
  function gift(anchor: Vector3) {
    horizontal.setFromMatrixColumn(ctx.camera.matrixWorld, 0);
    vertical.setFromMatrixColumn(ctx.camera.matrixWorld, 1);
    const rays = count(6,12,18);
    for (let index = 0; index < rays; index++) {
      const angle = tau * index / rays;
      const crystal = index % 3 === 0;
      const speed = crystal ? .85 : random(1.15,1.75);
      vector.copy(horizontal).multiplyScalar(Math.cos(angle) * speed).addScaledVector(vertical, Math.sin(angle) * speed);
      vector.y += .36;
      point.copy(anchor).addScaledVector(vector, .13);
      emit(crystal ? shape.CRYSTAL : shape.GLINT, point, crystal ? 1.18 : .82,
        crystal ? .245 : .34, vector, crystal ? teal : index % 2 ? gold : rose, 1, angle, .045 * (index % 3));
    }
  }
  return { step, run, open, glide, burst, emote, pulse, door, gift,
    close() { lastSample = -1; nextDust = 0; travelled = 0; wings.fill(undefined); },
  };
}
