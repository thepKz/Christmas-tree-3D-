import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Character } from './rig';

const vertexShader = `
  #include <skinning_pars_vertex>
  #ifdef GLB
    #include <morphtarget_pars_vertex>
    #ifdef INK
      attribute vec3 _outline;
    #endif
    uniform float eyeLevel, female;
    attribute vec2 _surface;
    uniform vec3 eyeView;
    #ifdef GLINT
      attribute float _glint;
      uniform float catchlight;
      uniform float frameHeight;
    #endif
  #else
    attribute vec2 surface;
  #endif
  varying vec3 normalView, tint, positionView, rest;
  varying vec2 texCoord;
  flat varying int kind;
  void main() {
    mat4 skin = skinWeight.x * getBoneMatrix(skinIndex.x) + skinWeight.y * getBoneMatrix(skinIndex.y);
    vec3 transformed = position;
    vec3 objectNormal = normal;
    #ifdef GLB
      #include <morphtarget_vertex>
      #include <morphnormal_vertex>
      skin += skinWeight.z * getBoneMatrix(skinIndex.z) + skinWeight.w * getBoneMatrix(skinIndex.w);
      #ifdef PAINT
        tint = vec3(1.);
        kind = 5;
        float pen = 1.;
      #else
        tint = color.rgb;
        kind = int(_surface.x + .5);
        float pen = _surface.y;
      #endif
    #else
      tint = color;
      kind = int(surface.x + .5);
      float pen = surface.y;
    #endif
    #if defined(PAINT) && !defined(WINTER_FACE)
      float distanceToFace = -(modelViewMatrix * vec4(0.,eyeLevel,0.,1.)).z;
      float walk = smoothstep(.9,3.3,distanceToFace/projectionMatrix[1][1]);
      float height = transformed.y-eyeLevel;
      float across = abs(transformed.x);
      float cheek = smoothstep(.0,.064,-height)*smoothstep(-.06,.06,transformed.z);
      transformed.x *= 1.-cheek*mix(.16,.08,female);
      vec2 socket = vec2((across-.044)/.055,height/.032);
      float emphasis = smoothstep(.04,.08,transformed.z) * exp(-socket.y*socket.y)
        * (1.-smoothstep(.51,1.12,abs(socket.x)));
      transformed.y += height * emphasis * (.24+1.13*walk);
      transformed.x += sign(transformed.x)*(across-.044)*emphasis*walk*.12;
    #endif
    #ifdef GLINT
      float depthToEye = -(modelViewMatrix * vec4(0.,eyeLevel,0.,1.)).z;
      float pixels = frameHeight * projectionMatrix[1][1] * mix(.0099,.01455,female) / max(.01,depthToEye);
      float subpixel = 1.-smoothstep(2.,6.,pixels);
      transformed.y += (transformed.y-eyeLevel)*mix(.86,.46,female)*subpixel*catchlight;
      transformed.xy += vec2(.0013,.00085)*eyeView.xy*_glint*catchlight;
    #endif
    mat4 pose = bindMatrixInverse * skin * bindMatrix;
    vec4 view = modelViewMatrix * pose * vec4(transformed, 1.);
    mat3 toView = normalMatrix * mat3(pose);
    normalView = normalize(toView * objectNormal);
    #if defined(GLB) && !defined(PAINT) && !defined(LOW) && !defined(INK)
      if (kind == 4) {
        vec3 crown = position-vec3(0.,mix(1.635,1.482,female),0.);
        vec3 dome = normalize(toView * (crown*vec3(1.,.81,.91)));
        normalView = normalize(mix(normalView,dome,.55*smoothstep(-.078,.014,crown.y)));
      }
    #endif
    positionView = view.xyz;
    rest = position;
    texCoord = uv;
    #ifdef INK
      float scale = max(.0,-view.z) / projectionMatrix[1][1];
      float width = clamp(-view.z * .00089, .0012, .0045);
      if (kind == 4 || kind == 5) width = clamp(scale * .0045, .0022, .012);
      #ifdef GLB
        vec3 direction = toView * _outline;
        view.xyz += pen * width * direction;
      #else
        view.xyz += pen * width * normalView;
      #endif
    #endif
    gl_Position = projectionMatrix * view;
    #ifdef OVERLAY
      float socketFacing = eyeView.z + .48 * sign(rest.x) * eyeView.x;
      float fringe = smoothstep(.48,.91,eyeView.z) * smoothstep(.38,.79,socketFacing);
      float socketRadius = length(vec2(abs(rest.x)-.044,rest.y-eyeLevel));
      float depth = .038 * fringe * (1.-smoothstep(.043,.062,socketRadius)) * smoothstep(.03,.065,rest.z);
      vec4 lifted = projectionMatrix * vec4(view.xy,view.z+depth,1.);
      gl_Position.z = lifted.z * gl_Position.w / max(.001,lifted.w);
    #endif
  }
`;

const fragmentShader = `
  varying vec3 normalView, tint, positionView, rest;
  varying vec2 texCoord;
  flat varying int kind;
  uniform sampler2D portrait, textile, palette, distanceMap;
  #ifndef LOW
    uniform sampler2D silk;
    uniform float strands;
  #endif
  uniform float uReveal, uTime, uWind, female, ready, woven;
  uniform vec3 headLight, eyeView, glow, lightDir, warmDir;
  uniform vec2 faceLight;
  uniform vec4 expression;
  #ifdef GLB
    uniform sampler2D albedo;
  #endif
  float ellipse(vec2 offset, vec2 radius) {
    vec2 scaled = offset / radius;
    return 1.0 - smoothstep(.72, 1.0, dot(scaled, scaled));
  }
  float brow(vec2 point) {
    float along = (abs(point.x-.5)-.211)/.149;
    float arch = mix(.785,.813,female) - .043*along*along + mix(.021,.003,female)*along;
    float width = max(fwidth(point.y)*.54,mix(.029,.021,female))*(1.-along*along)*(.93-.32*along);
    float edge = max(.003, fwidth(point.y)*.6);
    return (1.-smoothstep(width-edge,width+edge,abs(point.y-arch))) * (1.-smoothstep(.92,1.,abs(along)));
  }
  vec3 features(vec2 point, vec3 base) {
    float side = sign(point.x-.5);
    vec2 mirror = vec2(abs(point.x-.5),point.y);
    vec2 cheek = (mirror-vec2(.267,.383))*vec2(8.,14.);
    base = mix(base,vec3(1.,.14,.135),.28*exp(-dot(cheek,cheek)));
    float flush = ellipse(cheek-vec2(.21,-.09),vec2(.16,.056));
    base = mix(base,vec3(1.,.82,.62),flush*.75);
    vec3 ink = mix(vec3(.026,.009,.034),vec3(.078,.013,.018),female);
    base = mix(base,ink,brow(point)*.96);

    float pixel = fwidth(point.y);
    float small = smoothstep(.008,.05,pixel);
    vec2 eyeSize = mix(vec2(.126,.183),vec2(.139,.181),female);
    eyeSize += small*mix(vec2(.014,.103),vec2(.013,.059),female);
    vec2 eye = (mirror-vec2(.221,.561))/eyeSize;
    float blink = expression.z;
    float closed = -.23 - .20*eye.x*eye.x;
    vec2 lid = vec2(eye.x,(eye.y-closed*blink)/max(.09,1.-blink));
    float column = .75-.5*female;
    vec2 maskUV = vec2(column,.25)+clamp((lid-vec2(0.,.4))/6.,-.244,.244);
    vec3 mask = texture2D(portrait,maskUV,-.85).rgb;
    float upper = texture2D(portrait,maskUV-vec2(0.,.013+.021*small),-.85).g;
    mask.g = max(mask.g,upper*smoothstep(.03,.28,lid.y));
    float aperture = ellipse(lid,vec2(1.,.48+.19*female));
    float line = ellipse(lid-vec2(0.,.48+.19*female-.54*lid.x*lid.x),vec2(1.,.108));
    mask = mix(vec3(aperture,line,0.),mask,ready);
    vec2 iris = (eye-vec2(-.145+side*expression.x,.03+expression.y))/mix(vec2(.54,.52),vec2(.63,.68),female);
    iris.x *= side;
    vec3 jewel = texture2D(portrait,vec2(column,.75)+clamp(iris*.244,-.244,.244),-.85).rgb;
    jewel = mix(mix(vec3(.44,.125,.014),vec3(.008,.29,.25),female),jewel,ready);
    float radius = length(iris);
    float edge = max(.026,fwidth(radius)*.46);
    jewel = mix(ink*.24,jewel,smoothstep(.39-edge,.39+edge,radius));
    jewel = mix(jewel,ink*.27,smoothstep(.77,.96,radius));
    jewel *= 1.-small*.37;
    vec3 white = mix(vec3(1.,1.,.995),vec3(.72,.61,.72),smoothstep(.14,.53,lid.y));
    vec3 colour = mix(jewel,white,smoothstep(1.-edge,1.+edge,radius));
    colour *= 1.-.21*smoothstep(.15,.46,lid.y);
    vec2 sparkle = iris-vec2(-.315,.245)-.16*eyeView.xy;
    float glint = ellipse(sparkle,vec2(.225,.196)+small*.039)+.92*ellipse(sparkle-vec2(.80,-.57),vec2(.101));
    glint += .55*ellipse(sparkle,vec2(.046,.4))+.55*ellipse(sparkle,vec2(.39,.041));
    colour = mix(colour,vec3(1.,1.,.975),min(1.,glint));
    float shut = smoothstep(.58,.95,blink);
    base *= 1.-mask.b*vec3(.21,.65,.73)*(1.-shut);
    base = mix(base,colour,smoothstep(.09,.88,mask.r)*(1.-shut));
    float closedLash = ellipse(eye-vec2(0.,closed),vec2(1.09,.115+.19*small));
    base = mix(base,ink*.52,mix(smoothstep(.025,.7,mask.g),closedLash,shut));

    vec2 nose = point-vec2(.5,.366);
    nose.x += headLight.x*.014+.32*nose.y;
    base = mix(base,vec3(.96,.44,.37),.31*exp(-dot(nose,nose)*520.));
    vec2 shadow = nose / (vec2(.017,.025) + vec2(.018,.017)*small);
    base = mix(base,vec3(.37,.068,.079),(.61+.36*small)*(1.-smoothstep(.22,1.57,dot(shadow,shadow))));
    base = mix(base,vec3(1.,.91,.75),.65*ellipse(nose-vec2(.003,.03),vec2(.014,.011)));
    float lip = mirror.x/mix(.096,.088,female);
    float curve = max(0.,1.-lip*lip);
    float opening = expression.w*curve;
    float mouth = point.y-.235+.036*curve+.008*opening;
    float feather = max(.003,fwidth(point.y)*.53);
    float border = .006*(1.-.53*lip)+.004+.014*small+.056*opening;
    float coverage = (1.-smoothstep(.89,1.08,lip))*(1.-smoothstep(border-feather,border+feather,abs(mouth)));
    vec3 lips = mix(vec3(.13,.013,.032),vec3(.93,.17,.21),smoothstep(.006,.018,-mouth)*expression.w);
    lips = mix(lips,vec3(1.,.915,.804),smoothstep(.021,.034,mouth)*expression.w);
    base = mix(base,vec3(.84,.17,.145),ellipse(vec2(lip,mouth+.009),vec2(1.,.03))*.39);
    base = mix(base,vec3(1.,.8,.6),.8*ellipse(vec2(lip,mouth+border+.011),vec2(.41,.008)));
    return mix(base,lips,coverage);
  }
  vec3 skinRamp(float delta) {
    float aa = max(.012, .6*fwidth(delta));
    vec3 shade = vec3(.838,.508,.658);
    vec3 ivory = vec3(1.,.993,.997);
    #ifdef LOW
      return mix(shade,ivory,smoothstep(-aa,aa,delta));
    #else
      float scatter = smoothstep(-.032-aa,.004+aa,delta);
      float light = smoothstep(-.004-aa,.032+aa,delta);
      return mix(mix(shade,vec3(1.,.624,.617),scatter),ivory,light);
    #endif
  }
  void main() {
    #ifdef INK
      vec3 result = tint * vec3(.125,.053,.072) + vec3(.016,.006,.013);
      #ifdef PAINT
        result = vec3(.082,.022,.026);
      #endif
    #else
      vec3 facing = normalize(-positionView);
      vec3 normalDir = normalize(normalView);
      vec3 key = mat3(viewMatrix) * lightDir;
      vec3 halfway = normalize(key + facing);
      float shade = dot(normalDir,key);
      vec2 point = texCoord;
      float split = smoothstep(-.075,.075,shade);
      float lightness = .16 * clamp(shade+.5,0.,1.) + .84 * split;
      vec3 ramp = texture2D(palette,vec2(lightness,(float(kind)+.5)/8.)).rgb;
      vec3 result = tint * ramp;
      #ifdef GLB
        vec3 paint = texture2D(albedo,point,-.86).rgb;
        #ifdef PAINT
          float delta = .24*shade;
          if (point.y < .63) {
            #ifndef NO_SDF
              vec2 lookup = vec2(mix(1.-point.x,point.x,faceLight.y),point.y);
              vec3 field = texture2D(distanceMap,lookup).rgb;
              delta = field.b < .24 ? field.r-faceLight.x : 1.;
            #endif
            float small = smoothstep(.008,.05,fwidth(point.y));
            #ifdef WINTER_FACE
              vec2 nose = (point-vec2(.5,mix(.442,.451,female)))/(vec2(.006,.008)+small*.012);
            #else
              vec2 nose = (point-vec2(.5,.45))/(vec2(.008,.011)+small*.015);
            #endif
            nose.x += nose.y*.32;
            paint = mix(paint,vec3(.43,.085,.08),(.47+.36*small)*exp(-dot(nose,nose)));
          } else if (point.x < .63) {
            delta = 1.;
            #ifdef WINTER_FACE
              if (point.x < .406) {
                float walk = smoothstep(.018,.089,fwidth(point.y));
                vec2 iris = (point-vec2(.198,.806))/vec2(mix(.101,.112,female),.15);
                float pupil = 1.-smoothstep(.46,1.,length(iris));
                float lid = 1.-smoothstep(.69,.76,point.y);
                vec3 ink = mix(vec3(.004,.028,.044),vec3(.082,.012,.014),female);
                paint = mix(paint,ink,walk*max(pupil,lid)*.91);
              }
            #else
              if (point.x < .32) {
                paint = mix(paint,paint*paint,.42);
                #ifndef LOW
                  vec2 iris = (point-vec2(.164,.812))/.14;
                  vec2 spark = iris-vec2(.37,.38)-eyeView.xy*vec2(.23,-.19);
                  float radius = length(spark);
                  float edge = max(.024,.5*fwidth(radius));
                  paint = mix(paint,vec3(1.,.96,.83),.87*(1.-smoothstep(.091-edge,.091+edge,radius)));
                #endif
              }
            #endif
          }
          result = skinRamp(delta);
        #elif !defined(LOW)
          if (kind == 4) paint = mix(paint,vec3(.39),strands*.83);
        #endif
        result *= paint;
      #else
        if (kind == 5) {
          float azimuth = (point.x-.5)*headLight.x/max(.21,abs(headLight.x));
          float field = texture2D(distanceMap,vec2(.5-azimuth,point.y)).r;
          float bangs = .856-point.y-.024*cos(41.*point.x);
          result = tint * skinRamp(min(field-faceLight.x,.58*bangs));
          result *= 1.-vec3(.018,.146,.095)*smoothstep(.25,.61,abs(point.x-.5));
        }
        if (kind == 7 || kind == 0) {
          float fibre = texture2D(textile,point * (kind == 7 ? 1.27 : 2.)).r;
          result *= 1. + woven * (fibre - .78) * (kind == 7 ? 2.1 : .68);
          result *= .86 + .14*smoothstep(-.5,.5,shade);
          if (kind == 7 && rest.y < .76 && rest.z > -.14 && tint.g > .36) {
            float tuft = texture2D(textile,point*2.75).r;
            result = mix(result,vec3(1.,.96,.87),(.16+.36*smoothstep(.65,.94,tuft))*woven);
          }
          if (kind == 7 && rest.z < -.16 && rest.y < 1.15) {
            vec2 tile = rest.xy*26.;
            vec2 diamond = abs(fract(tile)-.5);
            float thread = (1.-smoothstep(.024,.089,abs(diamond.x+diamond.y-.41)))
              * (1.-smoothstep(.14,.47,fwidth(tile.x)+fwidth(tile.y)));
            result = mix(result,vec3(1.,.61,.26),.27*thread);
          }
        }
      #endif
      if (kind == 2 || kind == 1) {
        float sheen = max(0.,dot(normalDir,halfway));
        float cap = smoothstep(.52,.85,abs(normalDir.y + normalDir.x * .31));
        result += vec3(1.,.74,.44) * (kind == 2 ? .35*cap + .53*smoothstep(.87,.96,sheen) : .085*pow(sheen,19.));
      }
      if (kind == 4) {
        #ifdef GLB
          float centre = mix(1.675,1.522,female);
          vec2 flow = vec2(point.x*1.84,point.y*1.37);
          vec3 base = tint * paint;
        #else
          float centre = mix(1.567,1.546,female);
          vec2 flow = point;
          vec3 base = tint;
        #endif
        float diffuse = smoothstep(-.14,.09,shade);
        vec3 shadow = mix(vec3(.48,.47,.68),vec3(.59,.36,.51),female);
        result = base * mix(shadow,vec3(1.,.965,1.),diffuse);
        vec3 lacquer = mix(vec3(.255,.308,.56),vec3(.78,.343,.216),female);
        float arc = rest.y-centre+rest.x*rest.x*.94+.011*eyeView.y;
        #ifdef LOW
          float band = 1.-smoothstep(.003,.015,abs(arc));
          result += lacquer*band*(.066+.18*diffuse);
        #else
          float stroke = (texture2D(silk,flow).r-.5)*strands;
          float mask = smoothstep(-.28,.29,stroke);
          float highlight = smoothstep(.54,.72,shade);
          result *= (1.+.48*stroke)*(.92+.18*highlight);
          arc += .009*stroke+.002*sin(82.*rest.x+71.*rest.z);
          float aa = clamp(.6*fwidth(arc),.001,.008);
          float band = 1.-smoothstep(.004-aa,.008+.004*mask+aa,abs(arc));
          float thread = 1.-smoothstep(.0003,.0025+aa,abs(arc+.016));
          float silkLight = max(.0,dot(normalDir,halfway));
          float lustre = (.24+.76*diffuse)*(.42+.58*silkLight*silkLight);
          result += lacquer*lustre*(band*(.18+.36*mask)+thread*.18*mask+.046*highlight);
        #endif
        #ifndef GLB
          if (rest.z > .07 && rest.y > 1.48 && rest.y < 1.529) {
            vec2 browUV = vec2(.5+.5*asin(clamp(rest.x/.136,-1.,1.)),.56+(rest.y-1.458)/.22);
            result = mix(result,vec3(.039,.009,.017),.86*brow(browUV));
          }
        #endif
      }
      #ifndef GLB
        if (kind == 5 && abs(point.x-.5) < .5 && point.y > 0. && point.y < 1.) result = features(point,result);
      #endif
      float fresnel = pow(1. - clamp(dot(normalDir,facing),0.,1.),2.35);
      float edge = smoothstep(.0,.013,fwidth(positionView.z));
      float warm = smoothstep(-.66,.84,dot(normalDir,mat3(viewMatrix)*warmDir));
      vec3 moon = vec3(.23,.48,.94)*(.48+.52*smoothstep(-.4,.7,dot(normalDir,key)));
      result += (.054+result)*glow*(.15+.21*warm);
      float edgePower = kind == 5 ? .48 : (kind == 4 ? .36 : 1.);
      #ifdef PAINT
        if (point.y >= .63 && point.x < .63) edgePower = 0.;
      #endif
      result += (moon+glow*(.51+warm*1.32))*fresnel*(.48+.47*edge)*edgePower;
      result = min(result,vec3(1.));
      if (kind == 6) result = tint * (2.65 + 1.3 * uReveal + .43 * sin(uTime*2.+uWind));
    #endif
    #ifdef BROWS
      gl_FragColor = vec4(result,.92*smoothstep(.13,.58,eyeView.z));
    #else
      gl_FragColor = vec4(result,1.);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function ramps() {
  const shadows = [0xb18ba4,0x905f71,0x986041,0xf4a3ae,0xa27593,0xf6a0aa,0xffdda4,0xb38292];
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
    const bridge = .102 * Math.exp(-((height-.397) ** 2) * 234);
    const cheek = .045 * Math.cos((height-.39)*17);
    for (let column = 0; column < 128; column++) {
      const lateral = column/127-.5;
      const distance = lateral + bridge*Math.exp(-lateral*lateral*85) - cheek;
      pixels[row*128+column] = 255 * THREE.MathUtils.clamp(.49-distance*.97,0,1);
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
  const puff = new THREE.PlaneGeometry();
  const ready = { value: 0 };
  const portrait = texture.load('expressions.webp', () => { ready.value = 1; });
  portrait.colorSpace = THREE.SRGBColorSpace;
  portrait.anisotropy = ctx.quality.tier === 2 ? 4 : 2;
  const strands = { value: 0 };
  const silk = ctx.quality.tier ? texture.load('silk.webp', () => { strands.value = 1; }) : null;
  if (silk) silk.wrapS = silk.wrapT = THREE.RepeatWrapping;
  const lamps: THREE.PointLight[] = [];
  const lanterns: THREE.Vector3[] = [];
  const location = new THREE.Vector3(), lightPosition = new THREE.Vector3();
  const inverse = new THREE.Quaternion(), tint = new THREE.Color();
  const lightDir = new THREE.Vector3(-.54,.71,.63).normalize();
  let sun: THREE.DirectionalLight | undefined;
  return {
    scan() {
      sun = undefined;
      lamps.length = 0;
      lanterns.length = 0;
      ctx.scene.traverseVisible(object => {
        if (object instanceof THREE.PointLight) lamps.push(object);
        if (object instanceof THREE.DirectionalLight) sun = object;
        if (object instanceof THREE.InstancedMesh && object.name === 'lanterns/glints') {
          const matrix = new THREE.Matrix4();
          object.updateWorldMatrix(true,false);
          for (let index=0;index<object.count;index++) {
            object.getMatrixAt(index,matrix);
            if (matrix.elements[0] >= 2) lanterns.push(new THREE.Vector3().setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld));
          }
        }
      });
    },
    breath(character: Character) {
      const material = new THREE.ShaderMaterial({
        transparent:true, depthWrite:false,
        uniforms:{uTime:ctx.uniforms.uTime,uWind:ctx.uniforms.uWind,phase:{value:character==='her' ? 0 : 1.81}},
        vertexShader:`
          uniform float uTime, uWind, phase;
          varying vec2 local;
          varying float age, fade;
          void main() {
            age = min(1.,mod(uTime+phase+.34,2.544)*.93);
            local = uv*2.-1.;
            vec3 drift = vec3(.13*uWind*age*age,.052-.042*age+.071*age*age,.145+.275*age);
            vec4 center = modelViewMatrix*vec4(drift,1.);
            center.xy += position.xy*(.05+.242*age);
            fade = smoothstep(0.,.19,age)*(1.-smoothstep(.19,1.,age))*(1.-smoothstep(4.,9.,-center.z));
            gl_Position = projectionMatrix*center;
          }`,
        fragmentShader:`
          varying vec2 local;
          varying float age, fade;
          void main() {
            vec2 swirl = local+.115*sin(local.yx*6.+age*7.);
            float mist = 1.-smoothstep(.014,.78,dot(swirl,swirl));
            float edge = 1.-smoothstep(.38,.97,dot(local,local));
            gl_FragColor = vec4(.68,.82,1.,mist*fade*edge*.167);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const breath = new THREE.Mesh(puff,material);
      breath.name = 'breath';
      return breath;
    },
    material(character: Character) {
      const expression = new THREE.Vector4(0,0,0,0);
      const warmDir = new THREE.Vector3();
      const headLight = new THREE.Vector3(), eyeView = new THREE.Vector3(), glow = new THREE.Color();
      const faceLight = new THREE.Vector2();
      const frameHeight = { value: 0 };
      const uniforms = { ...ctx.uniforms, portrait:{value:portrait}, textile:{value:textile}, ready, woven, expression:{value:expression},
        palette:{value:palette}, distanceMap:{value:distanceMap}, female:{value:Number(character === 'her')}, silk:{value:silk}, strands,
        headLight:{value:headLight}, faceLight:{value:faceLight}, frameHeight, eyeView:{value:eyeView}, glow:{value:glow}, lightDir:{value:lightDir}, warmDir:{value:warmDir} };
      const defines = ctx.quality.tier ? {} : { LOW:1 };
      const fill = new THREE.ShaderMaterial({vertexShader, fragmentShader, vertexColors:true, uniforms, defines});
      const outline = ctx.quality.tier ? new THREE.ShaderMaterial({vertexShader, fragmentShader,
        vertexColors:true, uniforms, defines:{INK:1}, side: THREE.BackSide}) : null;
      return { fill, outline, expression,
        update(head: THREE.Object3D) {
          frameHeight.value = ctx.canvas?.height ?? 768;
          head.getWorldQuaternion(inverse).invert();
          location.setFromMatrixPosition(head.matrixWorld);
          const reveal = ctx.uniforms.uReveal.value;
          warmDir.set(0,3,0).sub(location);
          glow.set('#ffb56e').multiplyScalar(reveal*24/(15+warmDir.lengthSq()));
          warmDir.normalize().multiplyScalar(glow.r);
          for (const lantern of lanterns) {
            const distance = location.distanceToSquared(lantern);
            if (distance >= 42) continue;
            const weight = reveal*(1-distance/42)*6/(5+distance);
            glow.add(tint.set('#ffad62').multiplyScalar(weight));
            warmDir.addScaledVector(lightPosition.copy(lantern).sub(location).normalize(),weight);
          }
          for (const light of lamps) {
            if (!light.visible || light.intensity <= 0) continue;
            const distance = location.distanceToSquared(lightPosition.setFromMatrixPosition(light.matrixWorld));
            if (distance < 36) {
              const weight = .16*light.intensity/(1+distance);
              glow.add(tint.copy(light.color).multiplyScalar(weight));
              warmDir.addScaledVector(lightPosition.sub(location).normalize(),weight);
            }
          }
          ctx.camera.getWorldPosition(eyeView).sub(location).normalize().applyQuaternion(inverse);
          glow.multiplyScalar(1 / Math.max(1,glow.r,glow.g,glow.b));
          warmDir.normalize();
          if (sun) sun.getWorldPosition(lightDir).sub(sun.target.getWorldPosition(lightPosition)).normalize();
          headLight.copy(lightDir).applyQuaternion(inverse);
          if (headLight.x*headLight.x+headLight.z*headLight.z > .0001) {
            faceLight.set(Math.atan2(Math.abs(headLight.x),headLight.z)/Math.PI,headLight.x < 0 ? 1 : 0);
          }
        },
        dispose() { fill.dispose(); outline?.dispose(); },
      };
    },
    dispose() { puff.dispose(); portrait.dispose(); textile.dispose(); silk?.dispose(); palette.dispose(); distanceMap.dispose(); },
  };
}
