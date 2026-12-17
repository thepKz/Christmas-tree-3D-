import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Ctx, Tier } from '../types';
import { Atelier } from './frame';
import type { Print } from './prints';

const width = 1.43, height = 1.19;

function housing(tier: Tier) {
  const work = new Atelier();
  const steps = 12 + 6 * tier;
  const brass = '#ffdf99';
  const top = height / 2 + .07, bottom = -height / 2 - .035;
  work.add(new THREE.BoxGeometry(width + .076, height + .09, .019).translate(0, 0, -.012), '#261b2c', 'velvet');
  for (const side of [-1, 1]) {
    const edge = side * (width / 2 + .022);
    work.add(new THREE.BoxGeometry(.038, height + .09, .024).translate(edge, 0, -.007), '#461c34', 'velvet');
    for (const inset of [-.014, .014]) {
      work.add(new THREE.CylinderGeometry(.003, .003, height + .09, 6).translate(edge + inset, 0, .005), brass);
    }
    const bracket = side * .626;
    work.add(new THREE.BoxGeometry(.078, .129, .032).translate(bracket, top, -.23), '#87543d', 'maple');
    work.add(new THREE.BoxGeometry(.044, .037, .224).translate(bracket, top, -.114), brass);
    for (const high of [-.04, .04]) {
      work.add(new THREE.SphereGeometry(.01, 8, 5).translate(bracket, top + high, -.211), brass);
    }
  }
  for (const level of [top, bottom]) {
    const radius = level === top ? .07 : .028;
    const roll = new THREE.CylinderGeometry(radius, radius, 1.56, steps).rotateZ(Math.PI / 2);
    work.add(roll.translate(0, level, 0), level === top ? '#901f36' : '#69302a', 'maple');
    for (const side of [-1, 1]) {
      const profile = [[.741, 1], [.745, 1.08], [.752, 1.08], [.757, 1.01], [.772, 1.01], [.779, 1.16],
        [.79, 1.16], [.802, .76], [.814, .58], [.819, .78], [.825, .78], [.836, .42], [.848, .32], [.851, 0]];
      const cap = new THREE.LatheGeometry(profile.map(([along, scale]) => new THREE.Vector2(radius * scale, along)), steps);
      work.add(cap.rotateZ(-side * Math.PI / 2).translate(0, level, 0), brass, 'gold', .36);
      work.add(new THREE.SphereGeometry(radius * .39, steps, 8).translate(.85 * side, level, 0), '#ff85a3', 'velvet');
      const piping = new THREE.CylinderGeometry(.0045, .0045, 1.5, 6).rotateZ(Math.PI / 2);
      work.add(piping.translate(0, level + side * radius * .79, radius * .62), brass, 'gold', .48);
    }
  }
  work.add(new THREE.CylinderGeometry(.009, .009, .06, 8).translate(0, bottom - .039, 0), brass);
  work.add(new THREE.TorusGeometry(.044, .007, 6, steps * 2).translate(0, bottom - .104, 0), brass, 'gold', .42);
  return mergeGeometries(work.parts);
}

function playCard(poster: THREE.CanvasTexture) {
  const canvas = document.createElement('canvas');
  canvas.width = poster.image.width;
  canvas.height = poster.image.height;
  const brush = canvas.getContext('2d')!;
  brush.drawImage(poster.image, 0, 0);
  brush.translate(canvas.width / 2, canvas.height / 2);
  const unit = Math.min(canvas.width, canvas.height) / 600;
  brush.scale(unit, unit);
  const shade = brush.createRadialGradient(0, 0, 90, 0, 0, 520);
  shade.addColorStop(0, '#28112826');
  shade.addColorStop(1, '#15091ec9');
  brush.fillStyle = shade;
  brush.fillRect(-canvas.width / unit / 2, -canvas.height / unit / 2, canvas.width / unit, canvas.height / unit);
  brush.fillStyle = '#290e21e6';
  brush.strokeStyle = '#ffdfa0';
  brush.shadowColor = '#ffb554';
  brush.shadowBlur = 12 * unit;
  for (const radius of [86, 76]) {
    brush.beginPath();
    brush.arc(0, 0, radius, 0, Math.PI * 2);
    brush.lineWidth = radius === 86 ? 4 : 1;
    brush.fill();
    brush.stroke();
  }
  brush.fillStyle = '#fff4d8';
  brush.beginPath();
  brush.moveTo(-20, -37);
  brush.lineTo(40, 0);
  brush.lineTo(-20, 37);
  brush.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function projector(ctx: Ctx, print: Print, metal: THREE.MeshStandardMaterial) {
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(width + .08, height + .16), new THREE.MeshBasicMaterial({ visible: false }));
  frame.name = 'attic-cinema';
  frame.userData.memoryIndex = print.index;
  const casing = new THREE.Mesh(housing(ctx.quality.tier), metal);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.071, .071, 1.484, 12, 1, true,
    -Math.PI / 4, Math.PI / 2).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x872438 }));
  band.position.y = height / 2 + .07;
  const coords = band.geometry.attributes.uv;
  for (let index = 0; index < coords.count; index++) coords.setXY(index, 1 - coords.getY(index), coords.getX(index));
  let disposed = false;
  new THREE.TextureLoader().load(ctx.base + 'textures/memories/marquee.webp', map => {
    if (disposed) return map.dispose();
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    band.material.color.setScalar(1.28);
    band.material.map = map;
    band.material.needsUpdate = true;
  });
  const poster = playCard(print.poster);
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: poster, fog: false }));
  picture.material.color.setRGB(1.22, 1.14, 1.04);
  picture.material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 film = vMapUv - .5;
      diffuseColor.rgb *= 1. - .46 * smoothstep(.08, .49, dot(film, film));`);
  };
  picture.position.z = .002;
  frame.add(casing, band, picture);
  function display(map: THREE.Texture = poster, aspect = print.aspect) {
    picture.scale.set(Math.min(width, height * aspect), Math.min(height, width / aspect), 1);
    picture.material.map = map;
    picture.material.needsUpdate = true;
  }
  display();
  return {
    frame, display,
    dispose() {
      disposed = true;
      poster.dispose();
      band.material.map?.dispose();
      for (const mesh of [frame, band, picture, casing]) mesh.geometry.dispose();
      for (const mesh of [frame, band, picture]) mesh.material.dispose();
    },
  };
}

export type Projector = ReturnType<typeof projector>;
