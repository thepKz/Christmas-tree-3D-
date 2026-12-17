import { Matrix4, Vector3, type BufferGeometry, type InstancedMesh, type Mesh, type Object3D, type Scene, type ShaderMaterial } from 'three';
import type { Tier } from '../types';
import * as villageModule from '../village/index';
import { hearth, layout, pond } from '../village/layout';
import { choir, sledPose } from '../village/villagerMotion';

export const sounds = {
  bonfire: { level: .265, near: 3, reach: 14 },
  choir: { level: .62, near: 2.7, reach: 12 },
  skates: { level: .09, near: 2.4, reach: 11 },
  cat: { level: .094, near: 1.7, reach: 6 },
  sled: { level: .085, near: 3, reach: 13 },
  chimney: { level: .038, near: 4.3, reach: 17 },
  robins: { level: .048, near: 5.5, reach: 19 },
  fireplace: { level: .33, near: 1.9, reach: 12 },
  cabin: { level: .18, near: 4, reach: 12 },
};

export function anchor(kind: keyof typeof sounds, point = new Vector3()) {
  return { kind, point, distance: Infinity };
}
export type Anchor = ReturnType<typeof anchor>;

interface LiveAnchor {
  name: 'bonfire' | 'carolers' | 'rink' | 'cat' | 'sledge' | 'chimney';
  position: Readonly<Pick<Vector3, 'x' | 'y' | 'z'>>;
}

export const villageSoundAnchors: ((scene: Scene) => readonly LiveAnchor[]) | undefined =
  Reflect.get(villageModule, 'villageSoundAnchors');

export function villageAnchors(village: Object3D, tier: Tier, live?: readonly LiveAnchor[]) {
  const sites = layout(tier);
  const home = sites.find(site => site.kind === 'house_01')!;
  const cat = new Vector3(1.862, 1.064, 2.706).applyMatrix4(home.matrix);
  const cabin = sites.find(site => site.kind === 'cabin')!.center.clone();
  cabin.y += 1;
  const skates = anchor('skates');
  const sled = anchor('sled');
  const robins = anchor('robins', new Vector3(-1.45, 10.945, -34.25));
  const singers = anchor('choir', choir.clone());
  const sources = [anchor('cabin', cabin)];
  const moving: { site: Anchor; from: LiveAnchor['position'] }[] = [];
  let firstChimney: Vector3 | undefined;
  if (live?.length) {
    for (const { name, position } of live) {
      const site = name === 'carolers' ? singers : name === 'rink' ? skates : name === 'sledge' ? sled : anchor(name);
      site.point.copy(position);
      sources.push(site);
      if (name === 'chimney') firstChimney = site.point;
      if (name === 'rink' || name === 'sledge') moving.push({ site, from: position });
    }
    if (tier) sources.push(robins);
  } else {
    sources.push(anchor('bonfire', hearth.clone().setY(hearth.y + .57)), singers, skates, anchor('cat', cat), sled, robins);
  }
  const smoke = village.getObjectByName('chimneys/steam') as InstancedMesh | undefined;
  const frame = new Matrix4();
  if (smoke?.isInstancedMesh) {
    for (let index = 0; index < smoke.count; index++) {
      smoke.getMatrixAt(index, frame);
      if (frame.elements[0] > 3 && frame.elements[5] === 0) {
        const point = new Vector3().setFromMatrixPosition(frame);
        if (!firstChimney || point.distanceToSquared(firstChimney) > .0001) sources.push(anchor('chimney', point));
      }
    }
  }
  const night = village.getObjectByName('village/night') as Mesh<BufferGeometry, ShaderMaterial> | undefined;
  const birds: Matrix4 | undefined = night?.material.uniforms.frames?.value[10];
  function move(time: number, feet?: Vector3) {
    if (live?.length) {
      for (const { site, from } of moving) site.point.copy(from);
    } else {
      skates.point.set(pond.x + 3.82 * Math.sin(time * .365), .08, pond.y + 3.82 * Math.cos(time * .365));
      sled.point.setFromMatrixPosition(sledPose(frame, time, feet));
      sled.point.y += .81;
    }
    if (birds && birds.elements[13] > 1) robins.point.setFromMatrixPosition(birds);
  }
  return { sources, singers: sources.includes(singers) ? singers : undefined, move, live, village };
}
