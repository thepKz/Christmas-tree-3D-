import { BufferGeometry, Mesh, Raycaster, Vector3, type Intersection } from 'three';
import type { Ctx } from '../types';
import type { BoxCollider } from '../core/world';
import { layout, type Site } from '../village/layout';

function surfaceFor(ctx: Ctx, site: Site) {
  const batch = ctx.scene.getObjectByName(site.kind+'/glb') ?? ctx.scene.getObjectByName(site.kind+'/craft');
  if (!(batch instanceof Mesh)) return;
  const {index,attributes:{position}} = batch.geometry;
  const faces: number[] = [];
  for (let offset=0;offset<(index?.count ?? position.count);offset+=3) {
    const first = index?.getX(offset) ?? offset;
    const second = index?.getX(offset+1) ?? offset+1;
    const third = index?.getX(offset+2) ?? offset+2;
    if (Math.max(position.getY(first),position.getY(second),position.getY(third))<site.height*.4) continue;
    const east = position.getX(first), south = position.getZ(first);
    const area = (position.getZ(second)-south)*(position.getX(third)-east)
      - (position.getX(second)-east)*(position.getZ(third)-south);
    if (area>.002) faces.push(first,second,third);
  }
  const geometry = new BufferGeometry().setAttribute('position',position).setIndex(faces);
  const surface = new Mesh(geometry,batch.material);
  const summit = new Vector3();
  if (site.kind==='church') {
    let samples = 0;
    const point = new Vector3();
    geometry.computeBoundingBox();
    const top = geometry.boundingBox!.max.y;
    for (let index=0;index<position.count;index++) {
      if (position.getY(index)<top-.015) continue;
      summit.add(point.fromBufferAttribute(position,index));
      samples++;
    }
    summit.divideScalar(samples).y = top;
  }
  return {surface,summit};
}

export function rooftops(ctx: Ctx) {
  const probe = new Raycaster();
  probe.ray.direction.set(0,-1,0);
  const hits: Intersection[] = [];
  const original = new Map<BoxCollider,number>();
  const roofs = layout(ctx.quality.tier).filter(site => site.kind.startsWith('house_') || site.kind==='church');
  const surfaces = new Map<string,ReturnType<typeof surfaceFor>>();
  const previous = new Vector3(Infinity,0,Infinity), peak = new Vector3();
  let active: Site | undefined;
  let height = 0;
  function reset() {
    for (const [box,top] of original) box.top = top;
    original.clear();
    active = undefined;
  }
  function support(feet: Vector3, flying: boolean) {
    for (const box of original.keys()) box.top = Math.min(height,feet.y+(flying ? 0 : .28));
    if (active?.kind==='church' && height===peak.y) return peak;
  }
  function sample(feet: Vector3, flying: boolean) {
    if (!ctx.world || feet.y<2 || (!flying && !active)) return active ? reset() : undefined;
    if (active && Math.hypot(feet.x-previous.x,feet.z-previous.z)<.035) {
      return support(feet,flying);
    }
    const near = ctx.world.colliders.find(box=>box.kind==='box' && feet.x>box.minX-.46 && feet.x<box.maxX+.46 &&
      feet.z>box.minZ-.46 && feet.z<box.maxZ+.46 && (box.tag==='church' || box.tag?.startsWith('house_')));
    if (!near) return reset();
    const site = roofs.find(item=>item.kind===near.tag && Math.abs(item.center.x-feet.x)<9 && Math.abs(item.center.z-feet.z)<9);
    if (!site) return reset();
    if (!surfaces.has(site.kind)) surfaces.set(site.kind,surfaceFor(ctx,site));
    const model = surfaces.get(site.kind);
    if (!model) return reset();
    const {surface,summit} = model;
    surface.matrixWorld.copy(site.matrix);
    probe.ray.origin.set(feet.x,site.center.y+site.height+1,feet.z);
    hits.length = 0;
    probe.intersectObject(surface,false,hits);
    let roof = hits[0]?.point.y ?? 0;
    if (site.kind==='church') {
      peak.copy(summit).applyMatrix4(site.matrix);
      if (Math.hypot(feet.x-peak.x,feet.z-peak.z)<.68) roof = peak.y;
    }
    if (site!==active) {
      reset();
      if (feet.y<roof || roof<site.height*.41) return;
      active = site;
      for (const box of ctx.world.colliders) {
        if (box.kind==='box' && box.tag===site.kind && Math.abs((box.minX+box.maxX)/2-site.center.x)<7 &&
            Math.abs((box.minZ+box.maxZ)/2-site.center.z)<7) original.set(box,box.top);
      }
    }
    previous.copy(feet);
    if (roof>=site.height*.41) height = roof;
    return support(feet,flying);
  }
  return {sample,reset};
}
