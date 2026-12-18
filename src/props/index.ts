import * as THREE from 'three';
import type { Ctx, SceneModule } from '../types';
import { createFinish, disposeMeshes, model } from './craft';
import { Gleams } from './gleams';
import { midnight } from './midnight';
import { path } from './path';
import { railway } from './railway';

export async function createProps(ctx: Ctx): Promise<SceneModule> {
  const [finish, train, snowman, lantern, grotto, sleigh] = await Promise.all([
    createFinish(ctx), model(ctx,'train',[0,22500,25000],6), model(ctx,'snowman',[0,12000,12000],3),
    model(ctx,'lantern_star',[0,3000,3000],2), model(ctx,'grotto',[0,8800,15000],3),
    model(ctx,'sleigh',[0,0,8000],8),
  ]);
  const object = new THREE.Group();
  object.name = 'Đêm Giáng sinh';
  const lights = new Gleams(ctx);
  const route = path(ctx,finish,snowman,lantern,grotto);
  const express = railway(ctx,finish,train);
  const sky = midnight(ctx,sleigh);
  object.add(route.group,express.group,sky.sleigh,lights.mesh);
  let instanced: THREE.MeshStandardMaterial | undefined;
  object.traverse(mesh => {
    if (!(mesh instanceof THREE.InstancedMesh) || mesh.material !== finish) return;
    instanced ??= finish.clone();
    instanced.onBeforeCompile = finish.onBeforeCompile;
    mesh.material = instanced;
  });
  function update(dt: number) {
    lights.mesh.count = 0;
    route.update(lights);
    express.update(dt,lights);
    sky.update(lights);
    lights.commit();
  }
  update(0);
  return {
    name: 'props', object, update,
    dispose() {
      express.dispose();
      object.removeFromParent();
      disposeMeshes(object);
    },
  };
}
