import * as THREE from 'three';
import type { Tier } from '../types';
import { layout } from '../village/layout';

function groundSampler(surface: THREE.PlaneGeometry) {
  const { position } = surface.attributes;
  const { width, height, widthSegments, heightSegments } = surface.parameters;
  const stride = widthSegments + 1;
  return (point: THREE.Vector3) => {
    const east = (point.x / width + .5) * widthSegments;
    const south = (point.z / height + .5) * heightSegments;
    const column = Math.floor(east), row = Math.floor(south);
    const cell = row * stride + column;
    const across = east - column, down = south - row;
    const diagonal = across + down - 1;
    const left = position.getY(cell + stride), right = position.getY(cell + 1);
    return diagonal < 0
      ? left * down + right * across - diagonal * position.getY(cell)
      : left * (1-across) + right * (1-down) + diagonal * position.getY(cell + stride + 1);
  };
}

export function drifts(tier: Tier, surface: THREE.PlaneGeometry, material: THREE.ShaderMaterial) {
  const sample = groundSampler(surface);
  const positions: number[] = [], indices: number[] = [], pools: number[] = [];
  const segments = tier === 2 ? 18 : 12;
  const rings = tier === 2 ? 5 : 4;
  const point = new THREE.Vector3();
  for (const { kind, matrix, width, depth } of layout(tier)) {
    const lamp = kind === 'lamp_post';
    const glow = lamp ? 1 : kind === 'bench' || kind === 'well' ? 0 : .53;
    function drift(side: number, front: number, span: number, reach: number, height: number) {
      const center = positions.length / 3;
      const phase = center * .71;
      for (let ring = 0; ring <= rings; ring++) {
        const radius = ring / rings;
        const rise = Math.cos(radius * Math.PI * .5) ** 2;
        for (let step = 0; step < (ring ? segments : 1); step++) {
          const angle = step * Math.PI * 2 / segments;
          const wave = .11*Math.sin(3*angle+phase) + .07*Math.cos(5*angle-phase);
          const scale = radius * (1 + wave);
          point.set(side+span*(Math.sin(angle)*scale+.17*rise),0,front+reach*scale*Math.cos(angle)).applyMatrix4(matrix);
          const base = sample(point);
          const mound = height * rise * (1 + scale * wave) - .041 * radius**5;
          positions.push(point.x,base+mound,point.z);
          pools.push(.17*rise,glow);
          if (!ring) continue;
          const outer = center + 1 + (ring-1)*segments;
          const here = outer + step, next = outer + (step+1)%segments;
          if (ring === 1) indices.push(center,here,next);
          else indices.push(here-segments,here,next,here-segments,next,next-segments);
        }
      }
    }
    if (lamp) {
      drift(0,0,.81,.69,.164);
      drift(.29,.17,.51,.42,.112);
    } else if (kind === 'bench') {
      drift(0,-.22,1.66,.72,.184);
      for (const side of [-1,1]) drift(side*.84,.14,.61,.56,.15);
    } else if (kind === 'church') {
      drift(-3.62,5.55,1.21,1.08,.32);
      drift(1.62,5.48,2.18,1.2,.34);
      drift(.19,5.83,.75,.64,.18);
    } else if (kind === 'well') {
      drift(.75,.26,.53,.84,.24);
      drift(-.81,.04,.52,.9,.21);
    } else if (kind.startsWith('house') || kind.startsWith('stall') || kind === 'cabin') {
      for (const side of [-1,1]) drift(side*width*.36,depth*.5,width*.24,.91,.21+.07*Math.cos(width+side));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('pools',new THREE.Float32BufferAttribute(pools,2));
  geometry.setAttribute('approaches',new THREE.BufferAttribute(new Float32Array(positions.length / 3),1));
  geometry.computeVertexNormals();
  const banks = new THREE.Mesh(geometry,material);
  banks.name = 'snow/drifts';
  return banks;
}
