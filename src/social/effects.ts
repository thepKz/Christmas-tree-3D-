import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Filter, Keepsake, Pair } from '../../server/social-rules';
import type { motion } from './motion';

type Stage = ReturnType<ReturnType<typeof motion>['update']>;

export function photograph(source: HTMLCanvasElement, filter: Filter, receive: (blob: Blob | null) => void) {
  queueMicrotask(() => {
    try {
      const print = document.createElement('canvas');
      const ratio = Math.min(1, 2048 / Math.max(source.width, source.height));
      print.width = source.width * ratio;
      print.height = source.height * ratio;
      const paint = print.getContext('2d')!;
      const { width, height } = print;
      paint.filter = { silver: 'grayscale(1) contrast(1.12)', amber: 'sepia(.4) saturate(1.32)', winter: 'saturate(1.14) contrast(1.04)' }[filter];
      paint.drawImage(source, 0, 0, width, height);
      paint.filter = 'none';
      const radius = Math.hypot(width, height) / 2;
      const vignette = paint.createRadialGradient(width / 2, height / 2, radius * .38, width / 2, height / 2, radius);
      vignette.addColorStop(0, '#05081a00');
      vignette.addColorStop(1, '#05081a73');
      paint.fillStyle = vignette;
      paint.fillRect(0, 0, width, height);
      const border = Math.min(width, height) / 42;
      paint.strokeStyle = '#fff2d7b8';
      paint.lineWidth = border / 7;
      paint.strokeRect(border, border, width - 2 * border, height - 2 * border);
      print.toBlob(receive, 'image/png');
    } catch { receive(null); }
  });
}

export function snowPaper() {
  return new THREE.PlaneGeometry(2.65, 1.325, 4, 2);
}

function inscription(text: string, tier: number) {
  const canvas = document.createElement('canvas');
  canvas.width = tier ? 1024 : 512;
  canvas.height = canvas.width / 2;
  const paint = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const font = `400 124px ${getComputedStyle(document.documentElement).getPropertyValue('--script').trim() || 'serif'}`;
  let alive = true;
  function draw() {
    if (!alive) return;
    paint.scale(canvas.width / 1024, canvas.width / 1024);
    paint.font = font;
    paint.textAlign = 'center';
    paint.lineJoin = 'round';
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      if (line && paint.measureText(`${line} ${word}`).width > 875 && lines.length < 2) {
        lines.push(line);
        line = '';
      }
      line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
    const metrics = lines.map(value => paint.measureText(value));
    const ascent = Math.max(...metrics.map(value => value.actualBoundingBoxAscent));
    const descent = Math.max(...metrics.map(value => value.actualBoundingBoxDescent));
    const row = ascent + descent + 18;
    paint.translate(512, 256);
    paint.scale(1, Math.min(1, 460 / (lines.length * row)));
    lines.forEach((value, index) => {
      const baseline = (index - (lines.length - 1) / 2) * row + (ascent - descent) / 2;
      paint.shadowColor = '#c1edff';
      paint.shadowBlur = 10;
      paint.strokeStyle = '#e3f4ff';
      paint.lineWidth = 10;
      paint.strokeText(value, 0, baseline + 5, 914);
      paint.shadowBlur = 0;
      paint.strokeStyle = '#273a5b';
      paint.lineWidth = 4;
      paint.strokeText(value, 0, baseline, 914);
      paint.fillStyle = '#071930';
      paint.fillText(value, 0, baseline, 914);
    });
    map.needsUpdate = true;
  }
  void document.fonts.load(font, text).then(draw, draw);
  const mesh = new THREE.Mesh(snowPaper(), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  return { mesh, dispose() { alive = false; map.dispose(); mesh.material.dispose(); mesh.geometry.dispose(); } };
}

function powder(detail: number) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const points = geometry.getAttribute('position');
  const vertex = new THREE.Vector3();
  for (let index = 0; index < points.count; index++) {
    vertex.fromBufferAttribute(points, index);
    const crust = Math.sin(vertex.x * 18 + vertex.z * 4) * Math.sin(vertex.y * 21 - vertex.z * 11);
    vertex.multiplyScalar(1 + .058 * crust + .026 * Math.sin(vertex.z * 27));
    points.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function snowBed(frost: THREE.Texture) {
  const material = new THREE.ShaderMaterial({
    uniforms: { frost: { value: frost } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 point;
      void main() {
        point = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `uniform sampler2D frost;
      varying vec2 point;
      float hollow(vec2 offset, vec2 radii) {
        vec2 unit = offset / radii;
        return exp(-dot(unit,unit));
      }
      void main() {
        vec2 pair = vec2(abs(point.x)-.319, point.y);
        float grain = texture2D(frost, point * .31 + .5).b;
        float edge = length(point*vec2(.61,.69)) + (grain-.6)*.23;
        float body = hollow(pair, vec2(.29,.87)) + .64*hollow(pair-vec2(0.,.67),vec2(.2,.24));
        float wing = hollow(vec2(pair.x-.33, pair.y-.414+pair.x*.78),vec2(.29,.12));
        float shadow = min(.94,body+wing*.83);
        float crystal = smoothstep(.91,.99,grain);
        vec3 snow = mix(vec3(.11,.20,.38),vec3(.62,.74,.94),grain) + crystal*vec3(.32,.59,.94);
        gl_FragColor = vec4(mix(snow,vec3(.024,.04,.115),shadow), 1.-smoothstep(.61,1.0,edge));
      }`,
  });
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(4,3.6), material);
  bed.rotation.order = 'YXZ';
  bed.rotation.x = -Math.PI / 2;
  return bed;
}

export function effects(ctx: Ctx, group: THREE.Group, still: boolean) {
  const { tier } = ctx.quality;
  const loader = plazaTextures(ctx);
  function texture(name: string) {
    const map = loader.load(`${ctx.base}textures/social/${name}.webp`);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  const frost = texture('frost'), gem = texture('gem');
  const dustCount = [12, 22, 36][tier];
  const dust = new THREE.InstancedMesh(powder([1, 2, 3][tier]), new THREE.MeshStandardMaterial({
    map: frost, bumpMap: frost, bumpScale: .002, roughness: .76, emissive: 0x768db3, emissiveIntensity: .55,
  }), dustCount);
  const heartCount = [6, 11, 17][tier];
  const hearts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: gem, transparent: true, vertexColors: true, depthWrite: false, alphaTest: .035, color: new THREE.Color(2.6, 1.82, 1.48),
  }), heartCount);
  const tint = new THREE.InstancedBufferAttribute(new Uint8Array(heartCount * 4).fill(255), 4, true);
  hearts.geometry.setAttribute('color', tint.setUsage(THREE.DynamicDrawUsage));
  const firstFace = new THREE.Vector3(), secondFace = new THREE.Vector3();
  const heartView = new THREE.Vector3(), instance = new THREE.Matrix4();
  function faceInView(head: THREE.Object3D | undefined, face: THREE.Vector3) {
    if (!head) return face.set(0, 0, 0);
    return face.set(0, .07, .085).applyMatrix4(head.matrixWorld).applyMatrix4(ctx.camera.matrixWorldInverse);
  }
  function opacityAtFace(face: THREE.Vector3, radius: number) {
    if (face.z >= 0) return 1;
    const toFacePlane = face.z / heartView.z;
    const distance = Math.hypot(heartView.x * toFacePlane - face.x, heartView.y * toFacePlane - face.y);
    return THREE.MathUtils.smoothstep(distance - radius * toFacePlane, .125, .225);
  }
  function maskHug(her?: THREE.Object3D, him?: THREE.Object3D) {
    faceInView(her, firstFace);
    faceInView(him, secondFace);
    for (let index = 0; index < hearts.count; index++) {
      hearts.getMatrixAt(index, instance);
      heartView.setFromMatrixPosition(instance).applyMatrix4(ctx.camera.matrixWorldInverse);
      const radius = instance.getMaxScaleOnAxis() * Math.SQRT1_2;
      const opacity = heartView.z >= 0 ? 1 : Math.min(opacityAtFace(firstFace, radius), opacityAtFace(secondFace, radius));
      tint.setW(index, opacity);
    }
    tint.needsUpdate = true;
  }
  const rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uTime: ctx.uniforms.uTime, uReveal: ctx.uniforms.uReveal },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 point;
      void main() {
        point = 2. * uv - 1.;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `varying vec2 point; uniform float uTime; uniform float uReveal;
      void main() {
        float angle = atan(point.y, point.x);
        float ripple = sin(16.*angle + uTime * 3.);
        float rim = abs(length(point) - .79 - .019 * ripple);
        float glow = .65 * exp(-rim * 15.) + exp(-rim * 68.);
        float note = pow(max(cos(12.*angle - uTime * 2.), 0.), 20.);
        gl_FragColor = vec4(mix(vec3(.35,2.2,1.85),vec3(5.,3.,1.3),note),glow * (.6 + .4*uReveal));
      }`,
  }), 2);
  const batches = [hearts, dust, rings];
  let bed: ReturnType<typeof snowBed> | undefined;
  for (const batch of batches) {
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled = false;
    batch.visible = false;
    group.add(batch);
  }
  const doll = ctx.scene.getObjectByName('Người tuyết')?.clone();
  const scale = doll?.scale.x ?? 1;
  if (doll) { doll.visible = false; group.add(doll); }
  const marks = new Map<string, ReturnType<typeof inscription>>();
  const stamp = new THREE.Object3D();
  const point = new THREE.Vector3();
  function place(mesh: THREE.Object3D, entry: Keepsake | Pair) {
    const distance = entry.kind === 'write' ? 1.27 : .74;
    const east = entry.x + distance * Math.sin(entry.yaw), south = entry.z + distance * Math.cos(entry.yaw);
    const level = ctx.world.groundHeight(east, south);
    mesh.position.set(east, ctx.world.floorAt(east, south, level, .12) + .028, south);
    if (entry.kind === 'write') mesh.rotation.set(-Math.PI / 2, entry.yaw + Math.PI, 0, 'YXZ');
    else mesh.rotation.y = entry.yaw + Math.PI;
  }
  function fitSnow(mesh: THREE.Mesh) {
    const drifts: THREE.Mesh[] = [];
    ctx.scene.traverse(child => {
      if (child instanceof THREE.Mesh && child.geometry.attributes.sunlight) drifts.push(child);
    });
    const ray = new THREE.Raycaster();
    ray.ray.direction.set(0, -1, 0);
    const positions = mesh.geometry.attributes.position;
    mesh.updateMatrix();
    for (let index = 0; index < positions.count; index++) {
      const sample = ray.ray.origin.fromBufferAttribute(positions, index).applyMatrix4(mesh.matrix);
      sample.y += 3;
      const drift = ray.intersectObjects(drifts, false)[0]?.point.y ?? 0;
      const ground = ctx.world.groundHeight(sample.x, sample.z);
      positions.setZ(index, Math.max(ground, drift) + .034 - mesh.position.y);
    }
  }
  function snow(entries: Keepsake[], preview?: Pair, progress = 1) {
    const build = preview?.kind === 'build' ? preview : entries.find(entry => entry.kind === 'build');
    if (doll) {
      doll.visible = Boolean(build);
      if (build) {
        place(doll, build);
        const size = scale * .59 * (build === preview ? Math.max(.02, progress) : 1);
        doll.scale.set(size, size * (.88 + .12 * progress), size);
      }
    }
    const present = new Set<string>();
    for (const entry of preview?.kind === 'write' ? [...entries, preview] : entries) {
      if (entry.kind !== 'write') continue;
      const key = `${entry.x}/${entry.z}/${entry.yaw}`;
      if (preview?.kind === 'write' && entry !== preview && entry.x === preview.x && entry.z === preview.z && entry.yaw === preview.yaw) continue;
      present.add(key);
      let mark = marks.get(key);
      if (!mark || mark.mesh.name !== entry.text) {
        mark?.mesh.removeFromParent();
        mark?.dispose();
        mark = inscription(entry.text, tier);
        mark.mesh.name = entry.text;
        marks.set(key, mark);
        place(mark.mesh, entry);
        fitSnow(mark.mesh);
        group.add(mark.mesh);
      }
      mark.mesh.material.opacity = entry === preview ? progress : 1;
    }
    marks.forEach((mark, key) => {
      if (present.has(key)) return;
      mark.mesh.removeFromParent();
      mark.dispose();
      marks.delete(key);
    });
  }
  function batchItem(batch: THREE.InstancedMesh, size: number) {
    stamp.scale.setScalar(size);
    stamp.updateMatrix();
    batch.setMatrixAt(batch.count++, stamp.matrix);
  }
  function update(stage: Stage, levels: number[], pair: Pair | undefined, elapsed: number) {
    if (pair?.active && pair.kind === 'stars') {
      if (!bed) group.add(bed = snowBed(frost));
      bed.visible = true;
      bed.rotation.y = stage.yaw;
      bed.position.copy(stage.center).y += .042;
    } else if (bed) bed.visible = false;
    for (const batch of batches) batch.count = 0;
    stamp.rotation.set(-Math.PI / 2, 0, 0);
    if (pair?.kind !== 'photo') levels.forEach((value, index) => {
      if (value <= .045) return;
      stamp.position.copy(index ? stage.other : stage.local).y += .043;
      batchItem(rings, .79 + .46 * value);
    });
    if (pair?.active && (pair.kind === 'hug' || (pair.kind === 'kiss' && elapsed > 1.1))) {
      for (let index = 0; index < heartCount; index++) {
        const seed = index * 2.39996;
        const progress = still ? (index + .5) / heartCount : (elapsed * .42 + index / heartCount) % 1;
        const angle = seed + progress * 2.7;
        const radius = .32 + .55 * progress;
        stamp.position.set(radius * Math.sin(angle), .8 + 1.78 * progress, radius * Math.cos(angle)).add(stage.center);
        if (pair.kind === 'kiss') {
          stamp.position.set((index % 2 ? 1 : -1) * (.32 + .29 * progress + .064 * Math.sin(angle)),
            1.02 + progress * 1.04, .18 * Math.cos(angle)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, stage.yaw).add(stage.center);
        }
        stamp.quaternion.copy(ctx.camera.quaternion);
        stamp.rotateZ(.32 * Math.sin(angle * 2));
        batchItem(hearts, .122 * Math.sin(progress * Math.PI) * (.78 + .22 * Math.cos(seed)));
      }
    }
    if (pair?.active && pair.kind === 'throw') {
      for (const sign of [-1, 1]) {
        const progress = (elapsed - (sign > 0 ? .94 : 1.24)) / .63;
        if (progress < -.3 || progress > 1.68) continue;
        const flight = Math.max(0, progress);
        stamp.rotation.set(elapsed * 7, stage.yaw, elapsed * 13);
        if (flight < 1) {
          stamp.position.set(sign * (.76 - 1.66 * flight), 1.47 + 2.44 * flight * (1 - flight) - .22 * flight, .13 * sign)
            .applyAxisAngle(THREE.Object3D.DEFAULT_UP, stage.yaw).add(stage.center);
          batchItem(dust, .104);
        } else {
          const age = (flight - 1) / .68;
          for (let index = 0; index < dustCount / 2; index++) {
            const angle = index * 2.4;
            stamp.position.set(sign * (-.91 + age * .28), 1.25 + age * (.57 + Math.cos(angle)) - age * age * 1.4, Math.sin(angle) * age * .64)
              .applyAxisAngle(THREE.Object3D.DEFAULT_UP, stage.yaw).add(stage.center);
            batchItem(dust, .054 * (1 - age));
          }
        }
      }
    }
    for (const batch of batches) {
      batch.visible = batch.count > 0;
      if (batch.visible) batch.instanceMatrix.needsUpdate = true;
    }
  }
  function release(center: THREE.Vector3) {
    const lamp = ctx.scene.getObjectByName('Đèn trời') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
    const wishes = lamp?.material?.uniforms?.wishes?.value as THREE.Vector4[] | undefined;
    if (!wishes?.length) return false;
    point.copy(center).y += 1.56;
    const oldest = wishes.reduce((first, next) => first.w < next.w ? first : next);
    oldest.set(point.x, point.y, point.z, ctx.uniforms.uTime.value);
    return true;
  }
  return { update, snow, release, maskHug, dispose() {
    marks.forEach(mark => mark.dispose());
    bed?.geometry.dispose();
    bed?.material.dispose();
    for (const batch of batches) { batch.dispose(); batch.geometry.dispose(); batch.material.dispose(); }
    frost.dispose(); gem.dispose(); group.clear();
  } };
}
