import * as THREE from 'three';
import type { Ctx } from '../types';

export function atelier(ctx: Ctx, atlas: THREE.Texture, poses: THREE.DataTexture) {
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.flipY = false;
  const eclipse = { value: 0 };
  const finish = () => new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { ...ctx.uniforms, eclipse, atlas: { value: atlas }, poses: { value: poses } },
    defines: { DETAIL: ctx.quality.tier },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      #ifdef USE_INSTANCING
        attribute vec4 skinIndex, skinWeight;
        uniform highp sampler2D poses;
        uniform float uTime;
        mat4 joint(float index) {
          ivec2 offset = ivec2(int(index) * 4, gl_InstanceID);
          return mat4(texelFetch(poses,offset,0), texelFetch(poses,offset+ivec2(1,0),0),
            texelFetch(poses,offset+ivec2(2,0),0), texelFetch(poses,offset+ivec2(3,0),0));
        }
      #endif
      varying vec2 weave;
      varying vec3 tint, surface, eye;
      varying float beacon;
      void main() {
        vec3 transformed = position;
        vec3 objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        tint = color.rgb;
        beacon = 0.;
        #ifdef USE_INSTANCING
          mat4 pose = joint(skinIndex.x)*skinWeight.x + joint(skinIndex.y)*skinWeight.y;
          mat4 worldPose = instanceMatrix * pose;
          if (uv.x > .5 && uv.y < .5 && abs(position.x) > .156 && position.y > 1.35 && position.z < .69) {
            float side = sign(position.x);
            float beat = mod(uTime+float(gl_InstanceID)*.83+side*.16,3.7);
            float flick = side*.53*sin(beat*18.)*(1.-smoothstep(.06,.39,beat));
            vec2 base = vec2(side*.155,1.40);
            mat2 bend = mat2(cos(flick),sin(flick),-sin(flick),cos(flick));
            transformed.xy = base + bend*(position.xy-base);
            objectNormal.xy = bend*objectNormal.xy;
          }
          transformed = (worldPose * vec4(transformed,1.)).xyz;
          objectNormal = mat3(worldPose) * objectNormal;
          if (position.z > .92 && color.r > .5 && color.g < .045) {
            if (gl_InstanceID == 3) beacon = 1.;
            else tint = vec3(.036,.014,.025);
          } else {
            tint *= mix(vec3(.88,.72,.65),vec3(1.,1.03,1.08),float(gl_InstanceID)/3.);
          }
        #endif
        weave = uv;
        vec4 cameraPoint = modelViewMatrix * vec4(transformed,1.);
        surface = normalMatrix * objectNormal;
        eye = -cameraPoint.xyz;
        gl_Position = projectionMatrix * cameraPoint;
      }`,
    fragmentShader: `
      varying vec2 weave;
      varying vec3 tint, surface, eye;
      varying float beacon;
      uniform sampler2D atlas;
      uniform float uTime, uReveal, eclipse;
      void main() {
        vec3 base = texture2D(atlas, weave).rgb * tint;
        float metal = float(weave.x > .75 && weave.y > .5 && weave.y < .75);
        vec3 unit = normalize(surface);
        vec3 view = normalize(eye);
        vec3 lamp = normalize(mat3(viewMatrix)*vec3(.63,.93,-.31)+vec3(-.45,.23,.58));
        float diffuse = smoothstep(-.35,.72,dot(unit,lamp));
        float edge = pow(1.-clamp(dot(unit,view),0.,1.),3.);
        float shine = max(dot(normalize(lamp+view),unit),0.);
        float glint = pow(shine,mix(25.,48.,metal));
        vec3 reflection = reflect(-view,unit);
        vec3 moon = vec3(.35,.66,1.);
        vec3 warm = vec3(1.,.8,.57);
        vec3 colour = base * mix(vec3(.32,.32,.55),vec3(1.43,1.19,1.),diffuse);
        #if DETAIL > 0
          float stripe = smoothstep(.59,.68,abs(reflection.y+.1*reflection.x));
          colour += metal * base * (.38 * stripe + .65 * smoothstep(.02,.16,reflection.y));
          colour += edge*mix(moon,warm,smoothstep(-.3,.7,unit.x))*(.21+.29*metal);
        #endif
        colour += warm*glint*(.036+.62*metal);
        colour = mix(colour,vec3(.013,.008,.036)+.056*moon*edge,eclipse*.94);
        float jewel = float(weave.y > .75 && tint.g > .5 && tint.r < .32 && tint.b > .5);
        float pulse = .94 + .06*sin(uTime*3.8);
        colour += beacon*vec3(7.4,.085,.03)*(.63+.37*sin(uTime*3.8));
        colour += jewel*vec3(.45,1.74,1.48)*pulse;
        gl_FragColor = vec4(colour*(.22+.78*uReveal),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { material:finish(), skinned:finish(), instanced:finish(), eclipse };
}

export function glints(ctx: Ctx, station: THREE.Vector3) {
  const count = [40,96,168][ctx.quality.tier];
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(count*3);
  for (let index=0; index<count; index++) {
    seeds.set([index/count, (index*.618034)%1, (index*.73205)%1], index*3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds,3));
  const flight = { value: false }, trail = { value: false }, birth = { value: 0 };
  const size = { value: 320 };
  const material = new THREE.ShaderMaterial({
    uniforms: { ...ctx.uniforms, flight, trail, birth, flightSize:size, station:{ value:station } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uWind, birth, flightSize;
      uniform bool flight, trail;
      uniform vec3 station;
      varying float gain;
      void main() {
        float angle = position.y*6.283185;
        float age = fract(position.x+(uTime-birth)*.73);
        float radius = (.04+position.z*.32)*sqrt(age);
        vec3 spark = vec3(radius*cos(angle),age*.56-.21,radius*sin(angle));
        spark.x += .08*sin(uTime*2.+angle)*uWind;
        if(flight) spark = vec3(spark.x*4.2+.3*sin(age*9.+angle),spark.y*1.8-age*age*1.6,-age*12.);
        gain = sin(3.14159*age)*(.62+.38*sin(uTime*23.+angle*7.));
        if(trail) {
          float along = position.x;
          float crest = sin(3.14159*along);
          float wave = pow(max(0.,cos(6.283185*(along-.39*uTime))),5.);
          spark = mix(vec3(-.85,.1,6.35),station,along);
          spark.z += .68*crest + .14*cos(angle);
          spark.x += .08*sin(angle);
          spark.y += .1*crest + .36*age*position.z + .34*wave + .94*pow(along,8.);
          gain = (.34+.66*wave)*(.56+.44*gain);
        }
        vec4 point = modelViewMatrix*vec4(spark,1.);
        gl_Position = projectionMatrix*point;
        float size = trail ? 128. : flight ? flightSize : 45.;
        gl_PointSize = clamp(size*gain/max(.1,-point.z),1.5,40.);
      }`,
    fragmentShader: `
      varying float gain;
      void main() {
        vec2 offset = abs(gl_PointCoord*2.-1.);
        float star = max(0.,1.-length(offset)-7.*offset.x*offset.y);
        float haze = .22*max(0.,1.-length(offset));
        gl_FragColor = vec4(5.,2.6,.73,(star+haze)*gain);
      }`,
  });
  const points = new THREE.Points(geometry,material);
  points.name = 'Ánh sao';
  points.frustumCulled = false;
  points.visible = false;
  return { points, flight, trail, birth, size };
}

export function grounding(positions: THREE.Vector3[]) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 shadow;
      void main(){shadow=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 shadow;
      void main(){gl_FragColor=vec4(.008,.006,.029,.54*(1.-smoothstep(.03,1.,dot(shadow,shadow))));}`,
  }),positions.length);
  const matrix = new THREE.Matrix4();
  positions.forEach((position,index) => {
    const size = index === 0 ? [2.2,3.8] : index === 1 ? [1.34,1.16] : [.94,1.96];
    matrix.makeRotationX(-Math.PI/2).scale(new THREE.Vector3(size[0],size[1],1));
    mesh.setMatrixAt(index, matrix.setPosition(position.x,position.y+.018,position.z));
  });
  return mesh;
}
