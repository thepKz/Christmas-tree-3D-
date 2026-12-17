import * as THREE from 'three';
import type { Ctx } from '../types';
import { ember, instances, type Layers } from './layers';

function owl() {
  const wing = [[0, .095], [.057, .11], [.1, .078], [.25, .16], [.46, .24], [.68, .22], [.91, .13],
    [1, .045], [.812, .076], [.954, -.012], [.79, .033], [.913, -.063], [.77, -.014], [.836, -.09],
    [.702, -.053], [.74, -.109], [.536, -.086], [.476, -.13], [.424, -.11], [.376, -.134], [.27, -.108],
    [.185, -.122], [.09, -.085], [.06, -.16], [.094, -.204], [0, -.217]];
  const outline = [...wing, ...wing.slice(1,-1).reverse().map(([across, rise]) => [-across, rise])];
  return new THREE.ShapeGeometry(new THREE.Shape(outline.map(([across, rise]) => new THREE.Vector2(across, rise))));
}

function owls(layers: Layers) {
  return layers.add('Cánh cú đêm', instances([2, 3, 5][layers.tier], owl()), -1.05, {
    blending: THREE.NormalBlending, side: THREE.DoubleSide,
    vertexShader: `
      varying float opacity;
      void main() {
        float bird = float(gl_InstanceID);
        float time = mod(uTime + 4. - bird * 1.11, 55.);
        opacity = still ? 0. : fade(time,21.,3.);
        float angle = (time - 8.) * .121 + .037 * sin(bird * 2.7);
        float phase = uTime * (8.52 + bird * .22) + bird * 3.;
        float glide = smoothstep(-.18,.49,sin(uTime * 1.47 + bird));
        float wing = abs(position.x);
        float flex = mix(.105,.51 * sin(phase - wing * 1.46),glide);
        vec2 local = vec2(position.x * cos(flex),position.y + max(wing-.091,0.) * flex);
        local.y += .11 * position.x * sin(angle * 2.5);
        vec3 path = vec3(sin(angle),.216 + .046 * sin(.48 * time + bird * 3.),-cos(angle));
        path.y += .0013 * cos(phase) * glide;
        path += vec3(cos(angle) * local.x, local.y, sin(angle) * local.x) * (.016 - bird * .0012);
        gl_Position = distant(path);
      }`,
    fragmentShader: `
      varying float opacity;
      void main() { gl_FragColor = vec4(.0018,.003,.011,opacity); }`,
  });
}

const route = `
  uniform vec3 moonDirection;
  uniform float moonRadius, departure;
  vec3 track(float age, vec2 local) {
    vec3 right = normalize(cross(moonDirection,vec3(0.,1.,0.)));
    vec3 up = cross(right,moonDirection);
    float across = age - 3.8;
    vec2 arc = vec2(across, .55 - .082 * across * across + .033 * sin(age * 4.));
    return moonDirection + moonRadius * ((arc.x + local.x) * right + (arc.y + local.y) * up);
  }`;

export function moonFlight(ctx: Ctx, layers: Layers) {
  const flock = owls(layers);
  const lastBird = [1, 2, 4][layers.tier];
  let moonDirection = { value: new THREE.Vector3(ctx.camera.aspect < .8 ? -.114 : -.258, .25, -1).normalize() };
  let moonRadius = { value: .033 };
  ctx.scene.traverse(child => {
    if (!(child instanceof THREE.Mesh && child.material instanceof THREE.ShaderMaterial)) return;
    const uniforms = child.material.uniforms;
    if (uniforms.moonDirection?.value?.isVector3) {
      moonDirection = uniforms.moonDirection;
      moonRadius = uniforms.moonRadius ?? moonRadius;
    }
  });
  const departure = { value: -100 };
  const uniforms = { moonDirection, moonRadius, departure };
  const portrait = layers.texture('nocturne');
  const sculpted = { value: false };
  const team = layers.add('Xe tuyết', new THREE.PlaneGeometry(1, 1, [24, 44, 72][layers.tier], 6), -1.24, {
    uniforms: { ...uniforms, ...portrait, sculpted }, blending: THREE.NormalBlending,
    vertexShader: `
      ${route}
      uniform bool sculpted;
      varying vec2 sheet;
      varying float visibility, rim;
      void main() {
        float age = uTime - departure;
        sheet = sculpted ? vec2(.5 + position.x,.5 + 3.85 * position.y) : uv;
        float gait = age * 7.3 - sheet.x * 11.;
        vec2 local = position.xy * vec2(2.52, sculpted ? 2.74 : .707);
        local.x += position.z * .4 * sin(age);
        float deer = smoothstep(.23, .36, sheet.x);
        local.y += deer * (.047 * sin(gait) + .066 * (sheet.x - .49));
        local.x += deer * .062 * cos(gait + 14. * sheet.x) * (1. - smoothstep(.19,.49,sheet.y));
        local.y += .037 * (1. - smoothstep(.03,.16,sheet.x)) * sin(gait) * smoothstep(.58,.72,sheet.y);
        gl_Position = distant(track(age,local));
        rim = pow(max(0., 1. - abs(normal.z)), 3.) * max(0.,normal.y);
        visibility = fade(age,7.6,1.05);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform bool sculpted;
      varying vec2 sheet;
      varying float visibility, rim;
      void main() {
        vec4 pigment = texture2D(atlas,sheet);
        vec3 trim = smoothstep(.17,.53,pigment.r) * vec3(.43,.2,.046);
        vec3 base = vec3(.002,.003,.008) + pigment.rgb * .49 + trim;
        if (sculpted) {
          float runner = 1. - smoothstep(.07,.14,sheet.y);
          base = mix(vec3(.001,.002,.008),base,.2*pigment.a) + vec3(.65,.32,.11)*rim;
          base += vec3(.62,.26,.045) * runner * (1. - smoothstep(.23,.27,sheet.x));
        }
        gl_FragColor = vec4(base, visibility * (sculpted ? 1. : min(1.,1.55*pigment.a)));
      }`,
  });
  const grains = [100, 220, 380][layers.tier];
  const sparks = new THREE.BufferGeometry();
  const seeds = Array.from({ length: grains }, (_, index) => [index / grains, (index * .618034) % 1, (index * .3473) % 1]);
  sparks.setAttribute('position', new THREE.Float32BufferAttribute(seeds.flat(), 3));
  const ribbon = layers.add('Bụi vàng', sparks, -1.25, {
    uniforms,
    vertexShader: `
      ${route}
      varying vec4 radiance;
      void main() {
        float age = uTime - departure;
        float life = fract(position.x + age * .49);
        float born = age - 2.04 * life;
        float twist = born * 6. + (position.z > .5 ? 3.14 : 0.);
        vec2 local = vec2(-1.13 + .083 * cos(twist), -.31 - .47 * life * life);
        local.y += (.032 + .122 * life) * sin(twist) + (position.y-.5) * life * .53;
        gl_Position = distant(track(born,local));
        float light = smoothstep(.56, 1., sin(17. * age + position.y * 79.));
        vec3 gold = mix(vec3(4.,1.38,.17),vec3(5.,3.24,1.04),light);
        radiance = vec4(gold, (.28 + light) * (1.-life) * fade(born,7.6,1.05));
        gl_PointSize = clamp((.036 + .058 * light) * pixels * moonRadius * projectionMatrix[1][1],1.6,20.);
      }`,
    fragmentShader: ember,
  }, true);
  const eye = new THREE.Vector3();
  let original: THREE.Mesh | undefined;
  let mask = 0;
  let checked = false;
  function adoptSleigh() {
    checked = true;
    const model = ctx.scene.getObjectByName('Chuyến xe qua trăng');
    if (!(model instanceof THREE.Mesh)) return;
    const shape: THREE.BufferGeometry = model.geometry.clone().center();
    const width = shape.boundingBox!.getSize(eye).x;
    if (width <= 0) { shape.dispose(); return; }
    team.geometry.dispose();
    team.geometry = shape.scale(1 / width, 1 / width, 1 / width);
    sculpted.value = true;
    original = model;
    mask = model.layers.mask;
    model.layers.disableAll();
  }
  let next = -1;
  function reset() {
    next = -1;
    departure.value = -100;
  }
  function update(now: number, enabled: boolean, wait: boolean, crossing?: number) {
    const flight = (now + 4) % 55;
    flock.visible = !layers.still.value && flight < 21 + lastBird * 1.11;
    if (!checked) adoptSleigh();
    if (crossing !== undefined) {
      departure.value = crossing;
      const age = now - crossing;
      team.visible = age >= 0 && age < 7.6;
      ribbon.visible = age >= 0 && age < 9.64;
      return ribbon.visible;
    }
    if (next < 0 && ctx.uniforms.uReveal.value >= .999) next = now + (original ? 20.2 : 2.2);
    let approaching = false;
    if (enabled && !wait && next >= 0 && (original || portrait.ready.value)) {
      eye.copy(moonDirection.value).transformDirection(ctx.camera.matrixWorldInverse);
      const limit = -eye.z * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov * .5));
      const inFrame = Math.abs(eye.x) < limit * ctx.camera.aspect && Math.abs(eye.y) + .72 * moonRadius.value < limit;
      approaching = !!original && inFrame && departure.value < 0 && next - now <= 12 && eye.x > -.5 * moonRadius.value;
      if (inFrame && (now >= next || (approaching && next - now <= 7.25))) {
        departure.value = now;
        next = now + 90;
      }
    }
    team.visible = enabled && now - departure.value < 7.6;
    ribbon.visible = enabled && now - departure.value < 9.64;
    return approaching || ribbon.visible;
  }
  function dispose() {
    if (original) original.layers.mask = mask;
  }
  return { update, reset, dispose, passage: uniforms };
}
