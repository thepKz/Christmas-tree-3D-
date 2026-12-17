import * as THREE from 'three';
import type { Ctx } from '../types';
import { complete, plaza, type baubles } from './baubles';
import { marketFir } from './layout';
import { finish, marketArt } from './marketArt';
import { haze, type Paints } from './materials';

export function marketLights(ctx: Ctx, maps: Paints, state: ReturnType<typeof baubles>['state']) {
  const { tier } = ctx.quality;
  const { geometry, sockets, loose, evergreen, parcels } = marketArt(tier);
  const mounts = plaza.map(()=>new THREE.Vector4());
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {sprig:maps.sprig, timber:maps.timber, knit:maps.knit, uTime:maps.uTime,
      mounts:{value:mounts}, won:{value:0}},
    defines: finish,
    vertexShader: `
      attribute vec4 paint;
      uniform vec4 mounts[5];
      uniform float uTime, won;
      varying vec3 surface, eye, shade;
      varying vec2 coords;
      flat varying float kind;
      varying float power;
      void main() {
        vec3 local = position;
        shade = paint.rgb;
        kind = paint.w;
        coords = uv;
        surface = normal;
        power = won;
        if (kind>=float(glass)) {
          int index = int(mod(kind,10.));
          vec4 seat = mounts[index];
          if (seat.w<.5) { gl_Position = vec4(2.,2.,2.,1.); return; }
          float phase = uTime*1.9+float(index)*1.7;
          if (seat.w<1.5) {
            seat.y += .066*sin(phase);
            local *= 1.5;
          }
          kind -= float(index);
          power = .5+.5*sin(phase);
          if (kind==float(glint)) {
            vec4 centre = modelViewMatrix*vec4(seat.xyz,1.);
            centre.xyz += local;
            gl_Position = projectionMatrix*centre;
            eye = vec3(1.);
            return;
          }
          local += seat.xyz;
        } else if (kind>=float(bulb)) {
          int row = int(kind)-bulb;
          kind = float(bulb);
          power = mounts[row].w>1.5 ? 1.+.16*sin(uTime*2.3+local.x*6.+local.y*3.) : 0.;
        } else if (kind==float(needles)) {
          local.x += .015*sin(uTime*1.2+local.z*5.+local.y*2.)*uv.y;
        }
        vec4 world = modelMatrix*vec4(local,1.);
        eye = cameraPosition-world.xyz;
        gl_Position = projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      uniform sampler2D sprig, timber, knit;
      varying vec3 surface, eye, shade;
      varying vec2 coords;
      flat varying float kind;
      varying float power;
      ${haze}
      void main() {
        vec3 normalDir = normalize(surface);
        vec3 viewDir = normalize(eye);
        vec3 moon = normalize(vec3(.5,.85,-.43));
        float light = .47+.61*max(0.,dot(normalDir,moon));
        float rim = pow(1.-clamp(abs(dot(normalDir,viewDir)),0.,1.),3.);
        float gleam = max(dot(normalDir,normalize(viewDir+moon)),0.);
        vec3 colour = shade*light;
        if (kind==float(needles)) {
          vec4 leaf = texture2D(sprig,coords,-.45);
          if (leaf.a<.49 || abs(coords.x-.5)>.53-.36*coords.y) discard;
          colour = leaf.rgb*shade*vec3(1.2,1.4,1.9)*(.39+.89*coords.y);
        } else if (kind==float(oak)) {
          colour = light*(vec3(.14,.037,.016)+texture2D(timber,coords*vec2(4.,2.)).rgb*shade*3.);
        } else if (kind==float(brass) || kind==float(cap)) {
          colour = shade*(.19+.52*light+1.5*pow(abs(reflect(-viewDir,normalDir).y),5.)+1.24*pow(gleam,16.));
        } else if (kind==float(paper)) {
          colour = mix(colour,vec3(.92,.67,.29),.56*texture2D(knit,coords).r)*(.65+.35*light);
        } else if (kind==float(star)) {
          colour = shade*(.82+light*light)*(1.+1.15*power);
        } else if (kind==float(bulb)) {
          colour *= .12+power*(4.2+1.3*light);
        } else if (kind==float(glass)) {
          float band = abs(coords.y-.5);
          float gold = smoothstep(.077,.086,band)*(1.-smoothstep(.099,.11,band));
          float lace = smoothstep(.085,.64,texture2D(knit,vec2(coords.x*2.,coords.y*1.5-.25)).r);
          colour = mix(shade*(.23+light*light),vec3(1.15,.76,.32)*light,max(gold,lace));
          vec3 reflected = reflect(-viewDir,normalDir);
          float windows = smoothstep(.27,.99,cos(12.*atan(reflected.x,reflected.z)));
          colour += rim*vec3(.38,.65,.85)+vec3(1.,.81,.55)*(3.7*pow(gleam,128.)+.14*pow(abs(reflected.y),8.)
            +.48*windows*(1.-smoothstep(.01,.13,abs(reflected.y-.39))));
        } else if (kind==float(glint)) {
          vec2 span = abs(coords*2.-1.);
          if (span.x*span.y>.063 || span.x+span.y>1.) discard;
          colour = shade*(1.9+power*3.);
        }
        gl_FragColor = vec4(atmosphere(colour,length(eye)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'market/baubles';
  mesh.position.copy(marketFir);
  mesh.frustumCulled = false;
  const frustum = new THREE.Frustum(), projection = new THREE.Matrix4(), bounds = new THREE.Sphere();
  const reach = [22,30,40][tier];
  const drift = plaza.map(()=>0);
  let previousTime = -Infinity;
  function update(camera: THREE.PerspectiveCamera) {
    const now = ctx.uniforms.uTime.value;
    const elapsed = Math.max(0,now-previousTime);
    previousTime = now;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    bounds.center.copy(marketFir).y += 1.22;
    bounds.radius = 1.53;
    const tree = camera.position.distanceToSquared(marketFir)<reach**2 && frustum.intersectsSphere(bounds);
    mesh.visible = tree;
    const feet = ctx.player?.active ? ctx.player.position : null;
    const east = feet ? camera.position.x-feet.x : 0, south = feet ? camera.position.z-feet.z : 0;
    const boom = Math.hypot(east,south);
    bounds.radius = .45;
    for (let index=0;index<plaza.length;index++) {
      const bit = 1<<index, anchor = mounts[index];
      if (state.hung & bit) {
        const socket = sockets[index];
        anchor.set(socket.x,socket.y,socket.z,2);
      } else {
        const spot = plaza[index];
        bounds.center.copy(spot).y += .94;
        const looseSpot = feet && !(state.picked & bit);
        if (looseSpot && boom>1.5 && feet.distanceToSquared(spot)<3.5**2) {
          const lateral = ((spot.x-feet.x)*south-(spot.z-feet.z)*east)/boom;
          const side = Math.abs(lateral)>.06 ? Math.sign(lateral) : Math.sign(drift[index]) || 1;
          const distance = feet.distanceTo(spot);
          const clearance = Math.max(0,.62+.09*distance-Math.abs(lateral));
          const target = side*clearance*(1-THREE.MathUtils.smoothstep(distance,2.2,3.5));
          drift[index] = THREE.MathUtils.damp(drift[index],target,16,elapsed);
          bounds.center.x += drift[index]*south/boom;
          bounds.center.z -= drift[index]*east/boom;
        } else drift[index] = 0;
        const floating = looseSpot && camera.position.distanceToSquared(spot)<24**2
          && frustum.intersectsSphere(bounds);
        anchor.set(bounds.center.x-marketFir.x,bounds.center.y-marketFir.y,bounds.center.z-marketFir.z,floating ? 1 : 0);
        if (floating) mesh.visible = true;
      }
    }
    const won = state.hung===complete;
    material.uniforms.won.value = won ? 1 : 0;
    geometry.setDrawRange(0,!tree ? loose : !won ? evergreen : parcels[Number(state.paired)]);
    return mesh.visible ? geometry.index!.count/3 : 0;
  }
  return {mesh, update};
}
