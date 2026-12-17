import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Character } from './rig';

const vertexShader = `
  #include <skinning_pars_vertex>
  attribute vec2 surface;
  varying vec3 normalView, tint, positionView, rest;
  varying vec2 texCoord;
  flat varying int kind;
  void main() {
    mat4 pose = bindMatrixInverse * (skinWeight.x * getBoneMatrix(skinIndex.x)
      + skinWeight.y * getBoneMatrix(skinIndex.y)) * bindMatrix;
    vec4 view = modelViewMatrix * pose * vec4(position, 1.0);
    normalView = normalize(normalMatrix * mat3(pose) * normal);
    positionView = view.xyz;
    tint = color;
    kind = int(surface.x + .5);
    rest = position;
    texCoord = uv;
    #ifdef INK
      view.xyz += surface.y * clamp(-view.z * .00089, .0012, .0045) * normalView;
    #endif
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = `
  varying vec3 normalView, tint, positionView, rest;
  varying vec2 texCoord;
  flat varying int kind;
  uniform sampler2D portrait, textile, palette, distanceMap;
  uniform float uReveal, uTime, uWind, female, ready, woven;
  uniform vec3 headLight, eyeView, glow, lightDir;
  float ellipse(vec2 offset, vec2 radius) {
    vec2 scaled = offset / radius;
    return 1.0 - smoothstep(.72, 1.0, dot(scaled, scaled));
  }
  vec3 features(vec2 point, vec3 base) {
    vec2 mirror = vec2(abs(point.x - .5),point.y);
    vec2 iris = mirror - mix(vec2(.231,.595),vec2(.202,.546),female);
    vec2 cheek = (mirror - vec2(.26,.395)) * vec2(9.,14.);
    base = mix(base, vec3(1.,.185,.16), .32 * exp(-dot(cheek, cheek)));
    float blink = smoothstep(.0,.086, abs(mod(uTime + 1.24 * female, 4.31) - .23));
    float band = 1. - smoothstep(.115,.16,abs(iris.y));
    vec2 pupil = point;
    pupil.y += iris.y * (1. - blink) * 7. * band;
    vec4 mark = texture2D(portrait,clamp(pupil,.001,.999));
    mark.a *= ready * (1. - band * (1. - blink));
    float closed = ellipse(iris-vec2(0.,iris.x*iris.x*1.2-.036),vec2(.105,.008));
    base = mix(base,vec3(.052,.014,.029),closed * (1. - blink));
    if (ready < .5) {
      float white = ellipse(iris,vec2(.124,.104));
      float pupilMask = ellipse(iris,vec2(.076,.105));
      base = mix(base, vec3(1.), white * blink);
      base = mix(base, mix(vec3(.19,.071,.026),vec3(.01,.15,.17),female), pupilMask * blink);
      base = mix(base,vec3(.22,.037,.045),ellipse(mirror-vec2(0.,.223+mirror.x*mirror.x*2.),vec2(.063,.009)));
    }
    vec3 paint = mark.rgb * (1. - .1 * band);
    vec2 glint = iris - vec2(.024,.023) - eyeView.xy * .019;
    float sparkle = ellipse(glint,vec2(.012,.015)) + .76 * ellipse(glint+vec2(.042,.047),vec2(.005,.01));
    return mix(mix(base,paint,mark.a),vec3(1.,.97,.89),sparkle*blink);
  }
  void main() {
    #ifdef INK
      vec3 result = tint * vec3(.125,.053,.072) + vec3(.016,.006,.013);
    #else
      vec3 facing = normalize(-positionView);
      vec3 normalDir = normalize(normalView);
      vec3 key = mat3(viewMatrix) * lightDir;
      vec3 halfway = normalize(key + facing);
      float shade = dot(normalDir,key);
      vec2 point = texCoord;
      if (kind == 5) {
        float field = texture2D(distanceMap,vec2(headLight.x > .0 ? 1. - point.x : point.x,point.y)).r;
        float angle = atan(abs(headLight.x),headLight.z) * .31831;
        shade = field - angle;
      }
      float split = smoothstep(-.075,.075,shade);
      float lightness = .16 * clamp(shade+.5,0.,1.) + .84 * split;
      vec3 ramp = texture2D(palette,vec2(lightness,(float(kind)+.5)/8.)).rgb;
      vec3 result = tint * ramp;
      if (kind == 7 || kind == 0) {
        float fibre = texture2D(textile,point * (kind == 7 ? 1. : 2.)).r;
        result *= 1. + woven * (fibre - .78) * (kind == 7 ? 1.5 : .5);
        result *= .86 + .14*smoothstep(-.5,.5,shade);
        if (kind == 7 && rest.z < -.16 && rest.y < 1.15) {
          float wovenLine = abs(fract(point.x * 9.)-.5);
          float motif = abs(fract(point.y*8.)-.5) + wovenLine;
          float thread = 1. - smoothstep(.024,.075,abs(motif-.41));
          result = mix(result,vec3(1.,.61,.26),.27*thread);
        }
      }
      if (kind == 2 || kind == 1) {
        float sheen = max(0.,dot(normalDir,halfway));
        float cap = smoothstep(.52,.85,abs(normalDir.y + normalDir.x * .31));
        result += vec3(1.,.74,.44) * (kind == 2 ? .35*cap + .53*smoothstep(.87,.96,sheen) : .085*pow(sheen,19.));
      }
      if (kind == 4) {
        float stroke = .5 + .5 * sin(point.x * 95. + point.y * 2.);
        float arc = rest.y - 1.561 + .026 * normalDir.x * normalDir.x + .002 * stroke;
        float silk = pow(max(.0, dot(normalize(vec3(normalDir.x,.15,normalDir.z)), halfway)),3.);
        float halo = 1. - smoothstep(.003,.014,abs(arc));
        float strands = .5+.5*sin(point.x*241. + point.y*4. + 2.*stroke);
        result = result * (.72 + .23 * stroke + .15*strands + .24*point.y)
          + vec3(.32,.147,.128) * silk * (.12 + halo * (.55 + .41 * stroke));
        if (rest.z > .07 && rest.y > 1.48 && rest.y < 1.529) {
          vec2 browUV = vec2(.5 + asin(clamp(rest.x/.136,-1.,1.))/mix(1.82,2.03,female),
            mix(.59,.552,female) + (rest.y-1.458)/mix(.19,.208,female));
          vec4 brow = texture2D(portrait,clamp(browUV,.001,.999));
          if (browUV.y > mix(.695,.72,female)) result = mix(result,brow.rgb,brow.a * .73 * ready);
        }
      }
      if (kind == 5 && abs(point.x-.5) < .5 && point.y > 0. && point.y < 1.) result = features(point,result);
      float fresnel = pow(1. - clamp(dot(normalDir,facing),0.,1.),3.);
      float edge = smoothstep(.0,.013,fwidth(positionView.z));
      vec3 moon = vec3(.29,.50,.84);
      result += (.09+result) * glow * .24 + (moon + glow) * fresnel * (.26+.38*edge);
      result = min(result,vec3(1.));
      if (kind == 6) result = tint * (2.65 + 1.3 * uReveal + .43 * sin(uTime*2.+uWind));
    #endif
    gl_FragColor = vec4(result,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function ramps() {
  const shadows = [0xb18ba4,0x905f71,0x986041,0xf69685,0xa27593,0xffbaa0,0xffdda4,0xb38292];
  const pixels = new Uint8Array(64 * 8 * 4);
  const tint = new THREE.Color();
  for (const [row, shade] of shadows.entries()) {
    for (let column = 0; column < 64; column++) {
      tint.set(shade).lerp(new THREE.Color(1,.974,.967), column/63);
      pixels.set([255*tint.r,255*tint.g,255*tint.b,255],4*(64*row+column));
    }
  }
  const map = new THREE.DataTexture(pixels,64,8);
  map.needsUpdate = true;
  return map;
}

function faceSdf() {
  const pixels = new Uint8Array(128 * 128);
  for (let row = 0; row < 128; row++) {
    const height = row / 127;
    const bridge = .09 * Math.exp(-((height-.397) ** 2) * 400);
    const cheek = .031 * Math.sin((height-.25)*13);
    for (let column = 0; column < 128; column++) {
      const distance = column / 127 - .5 - bridge + cheek;
      pixels[row*128+column] = 255 * (.5 - distance * .79);
    }
  }
  const map = new THREE.DataTexture(pixels,128,128,THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function fabrics(ctx: Ctx) {
  const texture = new THREE.TextureLoader().setPath(`${ctx.base}textures/character/`);
  const woven = { value: 0 };
  const textile = texture.load('wool.webp', () => { woven.value = 1; });
  textile.wrapS = textile.wrapT = THREE.RepeatWrapping;
  const palette = ramps(), distanceMap = faceSdf();
  const lamps: THREE.PointLight[] = [];
  const location = new THREE.Vector3(), lightPosition = new THREE.Vector3();
  const inverse = new THREE.Quaternion(), tint = new THREE.Color();
  const lightDir = new THREE.Vector3(-.54,.71,.63).normalize();
  return {
    scan() {
      lamps.length = 0;
      ctx.scene.traverseVisible(object => {
        if (object instanceof THREE.PointLight) lamps.push(object);
        if (object instanceof THREE.DirectionalLight) lightDir.copy(object.position).normalize();
      });
    },
    material(character: Character) {
      const ready = { value: 0 };
      const portrait = texture.load(`${character}.webp`, () => { ready.value = 1; });
      portrait.colorSpace = THREE.SRGBColorSpace;
      const headLight = new THREE.Vector3(), eyeView = new THREE.Vector3(), glow = new THREE.Color();
      const uniforms = { ...ctx.uniforms, portrait:{value:portrait}, textile:{value:textile}, ready, woven,
        palette:{value:palette}, distanceMap:{value:distanceMap}, female:{value:Number(character === 'her')},
        headLight:{value:headLight}, eyeView:{value:eyeView}, glow:{value:glow}, lightDir:{value:lightDir} };
      const fill = new THREE.ShaderMaterial({vertexShader, fragmentShader, vertexColors:true, uniforms});
      const outline = ctx.quality.tier ? new THREE.ShaderMaterial({vertexShader, fragmentShader,
        vertexColors:true, uniforms, defines:{INK:1}, side: THREE.BackSide}) : null;
      return { fill, outline,
        update(head: THREE.Object3D) {
          head.getWorldQuaternion(inverse).invert();
          headLight.copy(lightDir).applyQuaternion(inverse);
          location.setFromMatrixPosition(head.matrixWorld);
          glow.set('#ffb56e').multiplyScalar(ctx.uniforms.uReveal.value * 14 / (12 + location.lengthSq()));
          for (const light of lamps) {
            if (!light.visible || light.intensity <= 0) continue;
            const distance = location.distanceToSquared(lightPosition.setFromMatrixPosition(light.matrixWorld));
            if (distance < 36) glow.add(tint.copy(light.color).multiplyScalar(.16 * light.intensity / (1 + distance)));
          }
          eyeView.copy(ctx.camera.position).sub(location).normalize().applyQuaternion(inverse);
          glow.multiplyScalar(1 / Math.max(1,glow.r,glow.g,glow.b));
        },
        dispose() { portrait.dispose(); fill.dispose(); outline?.dispose(); },
      };
    },
    dispose() { textile.dispose(); palette.dispose(); distanceMap.dispose(); },
  };
}
