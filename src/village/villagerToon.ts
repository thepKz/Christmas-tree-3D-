import * as THREE from 'three';
import { hearth, pond } from './layout';
import { haze, type Paints } from './materials';

const coats = [0x9d2646,0x164f50,0x2a4678,0x288589,0xc65232,0x764374,0xb92d49,0x154261,
  0x19675a,0x713d68,0x963442,0x346388,0x994169,0x25584d,0x4d4487,0xad412d];
const scarves = [0xffdda3,0xdb4350,0xe4aa58,0xa6deeb,0xdda749,0xeff5df,0xffe8cf,0xc33344];

export function villagerToon(maps: Paints, palette: THREE.DataTexture, mirror=false) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: maps.uTime, uReveal: maps.uReveal, knit: maps.knit, bones:{ value:palette },
      coats:{ value:coats.map(colour=>new THREE.Color(colour)) },
      scarves:{ value:scarves.map(colour=>new THREE.Color(colour)) }, pond:{ value:pond }, hearth:{ value:hearth } },
    defines: { ...(mirror && { MIRROR:1 }), ...(maps.flame && { FIRESIDE:1 }) },
    transparent:mirror, depthWrite:!mirror, side:mirror ? THREE.BackSide : THREE.FrontSide,
    vertexShader: `
      uniform sampler2D bones;
      uniform vec3 coats[16], scarves[8];
      attribute vec3 _dress;
      varying vec3 point, facing, rest, base;
      varying vec2 stitch;
      flat varying int dye, costume;
      void main() {
        mat4 frame = modelMatrix;
        costume = 0;
        #ifdef USE_INSTANCING
          int row = int(instanceColor.x+.5);
          int col = int(_dress.x+.5)*4;
          mat4 bone = mat4(texelFetch(bones,ivec2(col,row),0), texelFetch(bones,ivec2(col+1,row),0),
                           texelFetch(bones,ivec2(col+2,row),0), texelFetch(bones,ivec2(col+3,row),0));
          if (bone[3].w == 0.) { gl_Position = vec4(2.,2.,2.,1.); return; }
          frame *= instanceMatrix*bone;
          costume = int(instanceColor.y+.5);
        #endif
        rest = position;
        dye = int(_dress.y+.5);
        stitch = uv;
        point = (frame*vec4(position,1.)).xyz;
        facing = normalize(mat3(frame)*normal);
        base = coats[costume];
        if (dye == 2) base = scarves[costume%8];
        if (dye == 3 || dye == 15) base = vec3(1.,.87,.66);
        if (dye == 4) base = vec3(.95,.53,.13);
        if (dye == 5) base = vec3(.041,.035,.073);
        if (dye == 6 || dye == 13) base = vec3(.105,.035,.025);
        if (dye == 7) base = costume%3==0 ? vec3(.088,.029,.016) : vec3(.018,.009,.024);
        if (dye == 8) base = costume%4==1 ? vec3(.83,.435,.296) : vec3(1.,.758,.622);
        if (dye == 9) base = vec3(.013,.007,.028);
        if (dye == 10) base = vec3(.81,.908,1.);
        if (dye == 12) base = vec3(.61,.021,.059);
        if (dye == 14) base = vec3(.96,.208,.022);
        if (dye == 16) base = vec3(.49,.61,.84);
        #ifdef MIRROR
          point.y = -point.y;
          float fraction = (cameraPosition.y-.022)/max(.05,cameraPosition.y-point.y);
          point = mix(cameraPosition,point,fraction);
        #endif
        gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      uniform sampler2D knit;
      uniform float uTime, uReveal;
      uniform vec4 pond;
      uniform vec3 hearth;
      varying vec3 point, facing, rest, base;
      varying vec2 stitch;
      flat varying int dye, costume;
      ${haze}
      float spot(vec2 offset, vec2 radius) {
        float dist = length(offset/radius);
        float aa = max(.065,.6*fwidth(dist));
        return 1.-smoothstep(1.-aa,1.+aa,dist);
      }
      vec3 portrait(vec3 skin) {
        vec2 cheek = vec2(abs(rest.x),rest.y-1.578);
        vec3 ink = vec3(.016,.006,.02);
        skin = mix(skin,vec3(.96,.277,.245),.27*spot(cheek-vec2(.054,-.021),vec2(.028,.015)));
        float time = uTime+float(costume)*1.39;
        float blink = smoothstep(.987,1.,cos(time*1.72));
        vec2 eye = (cheek-vec2(.038,.002))/vec2(.022,.012);
        eye.y -= .084*eye.x;
        float arch = .88-.69*eye.x*eye.x;
        float lid = mix(arch,-.18-.36*eye.x*eye.x,blink);
        float rim = spot(vec2(eye.x,eye.y-lid),vec2(1.13,.241));
        float span = spot(eye,vec2(1.,.86))*(1.-blink);
        vec3 iris = mix(vec3(.113,.046,.042),ink,smoothstep(-.79,.36,eye.y));
        iris = mix(iris,ink,spot(eye,vec2(.315,.641)));
        iris = mix(iris,vec3(1.),spot(eye-vec2(.217,.26),vec2(.132,.214)));
        vec3 white = mix(vec3(1.,.941,.92),iris,spot(eye,vec2(.59,1.03)));
        skin = mix(skin,white,span);
        skin = mix(skin,ink,max(rim,spot(vec2(eye.x,eye.y-1.87+.37*eye.x*eye.x),vec2(1.,.119))));
        skin = mix(skin,vec3(.732,.26,.231),.83*spot(cheek-vec2(.002,-.024),vec2(.004,.004)));
        float vowel = costume<3 ? .55+.45*sin(time*9.+sin(uTime*4.)) : .04;
        vec2 lip = vec2(cheek.x,cheek.y+.044-13.*cheek.x*cheek.x);
        skin = mix(skin,vec3(.147,.017,.026),spot(lip,vec2(.015,.0016+.0095*vowel)));
        return mix(skin,vec3(.84,.246,.235),vowel*spot(lip+vec2(0.,.007),vec2(.01,.003)));
      }
      void main() {
        vec3 eye = normalize(cameraPosition-point);
        vec3 normalDir = normalize(facing);
        vec3 key = normalize(vec3(-.54,.71,.63));
        float shade = dot(normalDir,key);
        float lightness = .16*clamp(shade+.5,0.,1.)+.84*smoothstep(-.075,.075,shade);
        vec3 ramp = mix(vec3(.438,.258,.371),vec3(1.,.974,.967),lightness);
        vec3 paint = base;
        if (dye == 0) {
          float fibre = texture2D(knit,stitch*vec2(2.,1.),-.41).r;
          paint *= .81+.18*fibre;
        }
        if (dye == 1) {
          float yarn = texture2D(knit,stitch,-.36).r;
          paint = mix(base*.74,vec3(1.,.88,.665),smoothstep(.026,.78,yarn));
        }
        vec3 colour = paint*ramp;
        if (dye == 8) {
          float delta = .23*shade;
          float aa = max(.012,.6*fwidth(delta));
          colour = paint*mix(vec3(.779,.626,.633),vec3(.99,.998,1.015),smoothstep(-aa,aa,delta));
          if (rest.z>.044) colour = portrait(colour);
        }
        if (dye == 7) colour += vec3(.026,.014,.035)*spot(vec2(rest.y-1.618+rest.x*.08+.004*sin(142.*rest.x),0.),vec2(.004,1.));
        if (dye == 4 || dye == 16) {
          float sheen = dot(normalDir,normalize(key+eye));
          colour += vec3(1.,.74,.44)*(.35*smoothstep(.52,.85,abs(normalDir.y+normalDir.x*.31))+.53*smoothstep(.87,.96,sheen));
        }
        float fresnel = pow(1.-clamp(dot(normalDir,eye),0.,1.),2.35);
        float warm = smoothstep(-.66,.84,normalDir.z);
        vec3 moon = vec3(.23,.48,.94)*(.48+.52*smoothstep(-.4,.7,shade));
        vec3 glow = vec3(.21,.092,.031)*uReveal;
        float edge = smoothstep(0.,.013,fwidth(point.z));
        colour += (.054+colour)*glow*(.15+.21*warm)*(dye==8 ? .19 : 1.);
        colour += (moon+glow*(.51+warm*1.32))*fresnel*(.29+.28*edge)*(dye==8 || dye==7 ? .25 : .78);
        #ifdef FIRESIDE
          vec3 heat = hearth + vec3(0.,.65,0.) - point;
          float bounce = max(.0,dot(normalDir,normalize(heat)));
          colour += (.11+paint)*vec3(1.,.37,.083)*(.15+bounce)*(.94+.1*sin(uTime*9.))
            * (1.-smoothstep(.2,2.5,dot(heat,heat)))*uReveal;
        #endif
        colour = min(colour,vec3(1.));
        if (dye == 11) colour = vec3(1.,.49,.129)*(2.65+1.3*uReveal+.43*sin(uTime*2.));
        #ifdef MIRROR
          float shore = length((point.xz-pond.xy)/pond.zw);
          gl_FragColor = vec4(colour*.36,.5*(1.-smoothstep(.78,.99,shore)));
        #else
          gl_FragColor = vec4(atmosphere(colour,length(cameraPosition-point)),1.);
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
