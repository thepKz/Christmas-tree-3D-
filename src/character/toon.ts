import { textures as plazaTextures } from '../render/plaza.ts';
import * as THREE from 'three';
import type { Ctx } from '../types';
import type { Character } from './rig';

const vertexShader = `
  #include <skinning_pars_vertex>
  uniform float play, frameHeight;
  #ifdef GLB
    #include <morphtarget_pars_vertex>
    #ifdef INK
      attribute vec3 _outline;
    #endif
    uniform float eyeLevel, female, parting, sidePart;
    attribute vec2 _surface;
    #if defined(HAIR_RING) && !defined(USE_UV1)
      attribute vec2 uv1;
    #endif
    uniform vec3 eyeView;
    #ifdef GLINT
      attribute float _glint;
      uniform float catchlight;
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
      #ifndef TWO_WEIGHTS
        skin += skinWeight.z * getBoneMatrix(skinIndex.z) + skinWeight.w * getBoneMatrix(skinIndex.w);
      #endif
      #ifdef PAINT
        tint = vec3(1.);
        kind = 5;
        float pen = 1.;
      #else
        tint = color.rgb;
        kind = int(_surface.x + .5);
        #ifdef HAIR_RING
          if (kind == 4) tint.b = uv1.y;
        #endif
        if (kind == 0 && uv.x > .5 && uv.y > .5 && color.g > .29) kind = 8;
        float pen = _surface.y;
        float minimumLift = max(.46*(1.-female),.6*sidePart);
        if (kind == 4) {
          float height = position.y-eyeLevel;
          float fringe = smoothstep(.057,.09,position.z)*(1.-smoothstep(.066,.105,abs(position.x)));
          float sweep = .032+.004*sin(216.*position.x)+.002*cos(381.*position.x);
          float lift = clamp(sweep-height,0.,.086)*.82;
          float overhead = smoothstep(.18,.55,eyeView.y);
          float sockets = smoothstep(.009,.036,abs(position.x));
          float opening = max(.52+.48*overhead,(.65+.35*sockets)*(1.-female));
          float gap = clamp((position.z-.095)/max(.45,eyeView.z),.0,.055);
          float iris = 1.-smoothstep(.011,.026,abs(abs(position.x-gap*eyeView.x)-.041));
          float lid = .012+gap*max(.0,eyeView.y-.08);
          float clearance = clamp(lid-height,.0,.024)*iris*smoothstep(.45,.85,eyeView.z);
          float raise = max(max(parting,play*opening),minimumLift)*lift*mix(.85,1.,female);
          transformed.y += max(raise,clearance)*fringe;
          float temple = smoothstep(.018,.072,position.x*eyeView.x)*smoothstep(.008,.089,position.z);
          float profile = sidePart*(1.-smoothstep(.033,.062,height));
          float tuck = mix(.54,1.,female)*max(play,profile)*temple*(1.-smoothstep(.061,.19,abs(height)));
          transformed.z -= .065*tuck;
          transformed.x += .014*tuck*eyeView.x;
        }
      #endif
    #else
      tint = color;
      kind = int(surface.x + .5);
      if (kind == 7 && position.y < .76 && position.z > -.14 && color.g > .36) kind = 8;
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
      float pixels = frameHeight * projectionMatrix[1][1] * mix(.00725,.0081,female) / max(.01,depthToEye);
      float subpixel = 1.-smoothstep(2.,6.,pixels);
      float aperture = subpixel*catchlight;
      float brow = smoothstep(.012,.017,position.y-eyeLevel);
      transformed.y += ((transformed.y-eyeLevel)*mix(1.46,1.21,female)*(1.-brow)-.003*play)*aperture;
      float spread = mix(.27+.16*max(0.,sign(position.x)*eyeView.x),.18,female);
      transformed.x += (transformed.x-sign(transformed.x)*.041)*spread*play*aperture;
      transformed.xy += vec2(.0013,.00085)*eyeView.xy*_glint*catchlight;
    #endif
    mat4 pose = bindMatrixInverse * skin * bindMatrix;
    vec4 view = modelViewMatrix * pose * vec4(transformed, 1.);
    mat3 toView = normalMatrix * mat3(pose);
    normalView = normalize(toView * objectNormal);
    #if defined(GLB) && !defined(PAINT) && !defined(LOW) && !defined(INK)
      if (kind == 4) {
        vec3 crown = position-vec3(0.,eyeLevel,0.);
        vec3 dome = normalize(toView * (crown*vec3(1.,.81,.91)));
        normalView = normalize(mix(normalView,dome,.34*smoothstep(-.078,.014,crown.y)));
      }
    #endif
    positionView = view.xyz;
    rest = position;
    texCoord = uv;
    #ifdef INK
      float pixelSize = 2.*max(.0,-view.z)/(projectionMatrix[1][1]*max(1.,frameHeight));
      float stroke = kind == 5 ? mix(1.08,.45,play) : mix(1.23,.62,play);
      if (kind == 4) {
        stroke = mix(.84,.33,play);
        #ifdef HAIR_LOCKS
          pen = color.b*(1.-smoothstep(.9,1.,uv.y));
          stroke = mix(1.31,.77,play)*mix(1.,.69,color.g);
        #elif defined(HAIR_ATLAS)
          pen = (.43+pen)*(1.-.73*smoothstep(.91,.99,uv.y));
        #endif
      }
      if (kind == 2 || kind == 8) stroke *= .68;
      float width = min(.006,pixelSize*stroke);
      #ifdef WINTER_FACE
        float bridge = (1.-smoothstep(.012,.026,abs(position.x)))*smoothstep(.065,.096,position.z);
        bridge *= 1.-smoothstep(.08,.094,eyeLevel-position.y);
        width *= .74*(1.-bridge*smoothstep(.45,.8,eyeView.z));
      #endif
      #ifdef GLB
        vec3 direction = toView * _outline;
        #ifdef HAIR_LOCKS
          if (kind == 4) {
            direction *= inversesqrt(max(1.e-6,dot(direction,direction)));
            view.z -= width*1.5;
          }
        #endif
        view.xyz += pen * width * direction;
      #else
        view.xyz += pen * width * normalView;
      #endif
    #endif
    gl_Position = projectionMatrix * view;
    #ifdef OVERLAY
      float socketFacing = eyeView.z + .48 * sign(rest.x) * eyeView.x;
      float fringe = smoothstep(.48,.91,eyeView.z) * smoothstep(.38,.79,socketFacing);
      float nearEye = smoothstep(.12,.52,sign(rest.x)*eyeView.x);
      fringe = max(fringe,play*nearEye*smoothstep(.06,.45,eyeView.z));
      #ifdef FRINGE_INK
        fringe *= mix(.16,1.,play);
      #elif defined(GLINT)
        if (rest.x < 0.) fringe *= 1.-female*(1.-.86*subpixel);
      #endif
      float socketRadius = length(vec2(abs(rest.x)-.044,rest.y-eyeLevel));
      float depth = (.038+.012*play) * fringe * (1.-smoothstep(.043,.062,socketRadius)) * smoothstep(.03,.065,rest.z);
      vec4 lifted = projectionMatrix * vec4(view.xy,view.z+depth,1.);
      gl_Position.z = lifted.z * gl_Position.w / max(.001,lifted.w);
    #endif
  }
`;

const fragmentShader = `
  varying vec3 normalView, tint, positionView, rest;
  varying vec2 texCoord;
  flat varying int kind;
  uniform sampler2D portrait, textile, palette, distanceMap, matcap;
  uniform float gilded;
  #ifndef LOW
    uniform sampler2D silk;
    uniform float strands;
  #endif
  uniform float uReveal, uTime, uWind, female, ready, woven, play;
  uniform vec3 headLight, eyeView, glow, lightDir, warmDir, keyColor, shadowHead;
  uniform vec2 faceLight;
  uniform vec4 expression;
  #if defined(WINTER_FACE) && !defined(OVERLAY)
    uniform float blush;
    uniform vec2 levels;
    uniform sampler2D fringeMap;
  #endif
  #ifdef GLB
    uniform sampler2D albedo;
    uniform float eyeLevel;
  #endif
  #ifdef GLINT
    uniform float catchlight;
  #endif
  #ifndef GLB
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
    base = mix(base,vec3(1.,.33,.31),mix(.055,.12,female)*exp(-dot(cheek,cheek)));
    vec3 ink = mix(vec3(.018,.012,.025),vec3(.023,.009,.016),female);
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
    jewel = vec3(.78,.75,.88)*mix(.54,.34,female)*mix(.18,dot(jewel,vec3(.28,.61,.11)),ready);
    float radius = length(iris);
    float edge = max(.026,fwidth(radius)*.46);
    jewel = mix(ink*.24,jewel,smoothstep(.39-edge,.39+edge,radius));
    jewel = mix(jewel,ink*.27,smoothstep(.77,.96,radius));
    jewel *= 1.-small*.37;
    vec3 white = mix(vec3(1.,1.,.995),vec3(.72,.61,.72),smoothstep(.14,.53,lid.y));
    vec3 colour = mix(jewel,white,smoothstep(1.-edge,1.+edge,radius));
    colour *= 1.-.21*smoothstep(.15,.46,lid.y);
    vec2 sparkle = iris-vec2(-.315,.245)-.16*eyeView.xy;
    float glint = ellipse(sparkle,vec2(.13,.115)+small*.29)+.55*ellipse(sparkle-vec2(.80,-.57),vec2(.068));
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
  #endif
  vec3 ramp(float row, float amount) {
    return texture2D(palette,vec2(amount,(row+.5)/9.)).rgb;
  }
  vec3 skinRamp(float delta) {
    float width = .035 + .045*play;
    return ramp(5.,.5+.5*delta/width);
  }
  #if defined(WINTER_FACE) && !defined(OVERLAY) && !defined(INK)
  vec3 porcelain(vec3 paint, float shade, float facing) {
    if (texCoord.y >= .63) return paint*vec3(.82,.75,.74);
    float lit = 1., gloss = 0.;
    #ifndef NO_SDF
      vec3 field = texture2D(distanceMap,texCoord).rgb;
      float edge = field.r;
      if (faceLight.y < .5) edge = texture2D(distanceMap,vec2(1.-texCoord.x,texCoord.y)).r;
      float lateral = (texCoord.x-.5)*(2.*faceLight.y-1.);
      edge = mix(.515-lateral,edge,smoothstep(.047,.108,abs(lateral)));
      float angle = faceLight.x;
      angle += .92*(1.-2.*angle)*angle*(1.-angle);
      float feather = .015+.025*play;
      lit = smoothstep(-feather,feather,edge-angle);
      gloss = clamp((255.*field.b-32.)/28.,0.,1.);
    #endif
    vec3 skin = mix(vec3(.726,.353,.315),vec3(.99,.691,.60),lit);
    skin *= mix(.925,1.,female)*mix(vec3(1.),keyColor,.065);
    float across = abs(rest.x);
    float below = eyeLevel-rest.y;
    float front = smoothstep(.035,.081,rest.z);
    float forehead = front*smoothstep(.002,.014,-below)*(1.-smoothstep(.071,.092,across));
    float lateralShift = headLight.x*mix(.0035,.0025,female);
    float fringe = texture2D(fringeMap,vec2(.5+(rest.x+lateralShift)/.192,.5)).r*.10-.025;
    fringe += max(.0,.032-fringe)*max(.31*(1.-female),.43*play);
    float drop = mix(.006,.005,female)+.003*headLight.y;
    float soft = .002+.003*play;
    float cover = smoothstep(-soft,soft,drop-below-fringe);
    skin *= 1.-vec3(.37,1.,.89)*forehead*cover*mix(.054,.202,lit);
    vec2 cheek = vec2(across-.047,below-.022)/vec2(.029,.009);
    float rouge = exp2(-dot(cheek,cheek))*front*(mix(.229,.442,female)+blush);
    skin = mix(skin,vec3(1.,.214,.258),rouge);
    float mark = (1.-smoothstep(.08,.29,paint.r))*smoothstep(.02,.036,across);
    skin = mix(skin,paint,mark);

    vec2 tip = vec2(rest.x,rest.y-levels.x);
    float side = clamp(2.6*headLight.x,-1.,1.);
    vec2 fleck = (tip+vec2(.0028*side,.0027))/(vec2(.0035,.0021)+.002*play);
    fleck.y += .52*side*fleck.x;
    float shadow = 1.-smoothstep(.16,1.45,dot(fleck,fleck));
    skin = mix(skin,vec3(.29,.074,.072),shadow*front*(.82+.15*play));
    vec2 sparkle = (tip-vec2(.001*side,.0016))/vec2(.0022,.0012);
    skin = mix(skin,vec3(1.,.94,.83),.72*front*exp2(-dot(sparkle,sparkle)));

    float mouth = front*(1.-smoothstep(.006,.011,abs(rest.y-levels.y)))*(1.-smoothstep(.014,.024,across));
    float pigment = smoothstep(.58,.94,1.-paint.g/max(.01,paint.r));
    float line = 1.-smoothstep(.21,.53,paint.r);
    float seam = rest.y-levels.y-4.*rest.x*rest.x;
    line = max(line,play*(1.-smoothstep(.0006,.007,abs(seam))));
    vec3 petal = mix(vec3(.754,.397,.38),vec3(.718,.217,.244),female);
    vec3 lips = mix(petal,vec3(.145,.023,.042),line);
    skin = mix(skin,lips,mouth*max(pigment*.78,line));
    float shine = gloss*(1.-smoothstep(0.,.005,abs(rest.x+.002)));
    skin = mix(skin,vec3(1.,.977,.918),.94*mouth*shine);

    float contour = smoothstep(.004,.03,below)*smoothstep(.02,.044,across+below*.32);
    float rim = contour*(1.-smoothstep(.04,.283,facing))*smoothstep(-.53,.32,shade);
    return skin+.56*rim*(keyColor+.32*glow);
  }
  #endif
  #ifndef PAINT
  float castShadow(vec3 key) {
    vec3 offset = shadowHead-positionView;
    float depth = dot(offset,key);
    vec3 radial = offset-depth*key;
    float radius = .115+.24*max(depth,0.);
    float cover = 1.-smoothstep(.003,radius*radius,dot(radial,radial));
    return cover*smoothstep(.035,.135,depth)*(1.-smoothstep(.23,.72,depth));
  }
  float lockProgress() {
    #ifdef HAIR_ATLAS
      return clamp((texCoord.y-.509)*2.08,0.,1.);
    #elif defined(HAIR_REST)
      return clamp((eyeLevel+.131-rest.y)/mix(.203,.64,female),0.,1.);
    #else
      return clamp(texCoord.y,0.,1.);
    #endif
  }
  #ifndef INK
  #ifndef LOW
  float shiftedLobe(vec3 flow, vec3 normalDir, vec3 halfway, float shift, float power) {
    vec3 axis = flow+shift*normalDir;
    float along = dot(axis,halfway);
    return pow(max(0.,1.-along*along/max(dot(axis,axis),1.e-6)),power);
  }
  #endif
  vec3 inkSilk(vec3 normalDir, vec3 facing, vec3 halfway, float shade) {
    float progress = lockProgress();
    #ifdef GLB
      float height = rest.y-eyeLevel;
    #else
      float height = rest.y-mix(1.495,1.502,female);
    #endif
    #ifdef HAIR_LOCKS
      float lock = tint.r*2.-1.;
      float frame = tint.g;
      float across = texCoord.x;
    #else
      float frame = smoothstep(.055,.113,rest.z);
      #ifdef HAIR_ATLAS
        float card = (texCoord.x*256.-2.)/31.;
      #else
        float card = rest.x*9.+rest.z*6.;
      #endif
      float lock = sin(2.4*floor(card)-1.);
      float across = fract(card);
    #endif
    float strand = 2.*across-1.;
    float edge = abs(strand);
    float tip = smoothstep(.76,.985,progress);
    float root = 1.-smoothstep(.0,.29,progress);
    float brush = 0.;
    #ifndef LOW
      brush = (texture2D(silk,vec2(.176*across+.37*lock,.44*progress)).r-.5)*strands;
    #endif
    float plane = smoothstep(.15,.94,edge);
    float power = .85*shade+.075*frame+.10*tip-.47*plane-.32*root;
    float feather = clamp(fwidth(shade),.165,.33);
    float mid = smoothstep(-.12-feather,-.12+feather,power);
    float lit = smoothstep(.48-feather,.48+feather,power);
    vec3 shadow = vec3(.020,.019,.015);
    vec3 graphite = mix(vec3(.034,.03,.029),vec3(.031,.028,.032),female);
    vec3 light = mix(vec3(.072,.062,.078),vec3(.069,.06,.074),female);
    vec3 base = mix(mix(shadow,graphite,mid),light,lit);
    base *= (1.+.06*lock+.19*brush)*(1.-.22*root-.21*plane);

    float visible = clamp(dot(normalDir,facing),0.,1.);
    float seed = fract(7.37*lock+.63);
    float lean = mix(-.006,.002,female)+.006*lock;
    #ifdef HAIR_RING
      float arc = (.5-tint.b)*.14-.009*(1.-female);
    #else
      float arc = height-mix(.070,.041,female)+.81*rest.x*rest.x;
      arc += .012*(.48-progress);
    #endif
    arc += mix(.006,.008,female)*eyeView.y+.0024*(1.-visible);
    arc += mix(.005,.0035,female)*lock+.003*(headLight.y-.5);
    arc += lean*strand+.003*strand*strand+.005*brush;
    float center = strand+.65*(seed-.5);
    float tooth = fract(2.7*across+.25*lock);
    float cut = 1.-smoothstep(.0,.21,abs(tooth-.27));
    float shape = 1.-center*center*mix(1.62,1.29,female)-.64*cut;
    float width = mix(.0055,.0063,female)*(.66+.68*seed);
    float aa = clamp(.7*fwidth(arc),.0016,.009);
    float island = smoothstep(-aa,aa,width*shape+.0046*brush-abs(arc+.0013*cut));
    float accent = .0024*(1.-abs(center-.55*lock)*3.2)-abs(arc+.006+.005*seed);
    float flick = smoothstep(-aa,aa,accent)*smoothstep(.51,.85,seed)*(1.-play);
    float mask = smoothstep(.08,.54,seed+.12*female)*smoothstep(.06,.46,visible);
    float response = .74;
    #ifndef LOW
      vec3 flow = dFdy(positionView)*dFdx(across)-dFdx(positionView)*dFdy(across);
      float handed = dFdx(across)*dFdy(progress)-dFdy(across)*dFdx(progress);
      flow *= sign(handed)*inversesqrt(max(1.e-20,dot(flow,flow)));
      float primary = shiftedLobe(flow,normalDir,halfway,.10+.035*lock,mix(24.,32.,female));
      response = .62+.30*primary;
    #endif
    float gloss = max(island*(.50+.34*seed+.57*brush+.15*tooth),flick)*mask*mix(.45,1.,mid)*response;
    vec3 sheen = mix(vec3(.345,.268,.636),vec3(.39,.43,.80),female);
    float warm = smoothstep(-.32,.91,dot(normalDir,mat3(viewMatrix)*warmDir));
    base += (sheen-light)*gloss*mix(vec3(1.),keyColor,.22);
    base += glow*warm*(.009*lit+.042*gloss);
    float bevel = smoothstep(.54,.95,edge)*smoothstep(.06,.71,shade)*(.5+.5*lock);
    base += sheen*bevel*(.043-.028*root);

    vec3 dome = vec3(rest.x,max(height,0.),rest.z);
    float rim = (1.-smoothstep(.025,.235,visible))*smoothstep(-.28,.56,shade);
    rim *= smoothstep(.074,.113,length(cross(dome,eyeView)))*smoothstep(-.024,.055,dot(dome,headLight));
    float back = max(0.,-dot(eyeView,headLight));
    base += vec3(.05,.022,.018)*tip*back*back;
    return base+(.19*keyColor+.16*glow*warm)*rim;
  }
  #endif
  #endif
  void main(void) {
    #if !defined(PAINT) && !defined(HAIR_LOCKS)
      if (kind == 4) {
        #if defined(INK) && (defined(HAIR_ATLAS) || defined(HAIR_REST))
          if (abs(dot(normalView,normalize(positionView))) > .105) discard;
        #endif
        #ifdef HAIR_ATLAS
          if (texture2D(albedo,texCoord,-.55).a < .44) discard;
        #endif
        float tipFade = smoothstep(.951,1.,lockProgress());
        float dither = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if (dither < .18*tipFade) discard;
      }
    #endif
    #ifdef INK
      vec3 result = tint * vec3(.076,.034,.052) + vec3(.019,.007,.013);
      if (kind == 1) result = vec3(.032,.011,.014);
      if (kind == 2) result = vec3(.11,.034,.012);
      if (kind == 4) result = vec3(.014,.011,.018);
      if (kind == 5) result = vec3(.093,.029,.037);
      if (kind == 8) result = vec3(.15,.065,.068);
    #else
      vec3 facing = normalize(-positionView);
      vec3 normalDir = normalize(normalView);
      vec3 key = mat3(viewMatrix) * lightDir;
      vec3 halfSum = key + facing;
      vec3 halfway = halfSum*inversesqrt(max(dot(halfSum,halfSum),1.e-5));
      float shade = dot(normalDir,key);
      vec2 point = texCoord;
      #ifdef PAINT
        vec3 result;
      #else
        vec3 tone = ramp(float(kind),.5+.5*shade);
        vec3 result = tint * tone;
      #endif
      #ifdef GLB
        vec3 paint = texture2D(albedo,point,-.86).rgb;
        #if defined(WINTER_FACE) && !defined(OVERLAY)
          result = porcelain(paint,shade,dot(normalDir,facing));
        #elif defined(PAINT)
          float delta = .24*shade;
          if (point.y < .63) {
            #if !defined(NO_SDF) && !defined(OVERLAY)
              vec2 lookup = vec2(mix(1.-point.x,point.x,faceLight.y),point.y);
              vec3 field = texture2D(distanceMap,lookup).rgb;
              delta = mix(field.r-faceLight.x,.12,smoothstep(.19,.31,field.b));
            #endif
            #ifndef WINTER_FACE
              float small = smoothstep(.008,.05,fwidth(point.y));
              vec2 nose = (point-vec2(.5,.45))/(vec2(.008,.011)+small*.015);
              nose.x += nose.y*.32;
              paint = mix(paint,vec3(.38,.174,.19),(.31+.39*small)*exp(-dot(nose,nose)));
            #endif
          } else if (point.x < .63) {
            delta = 1.;
            #ifdef WINTER_FACE
              if (point.x < .406) {
                vec2 iris = (point-vec2(.199,.806))/vec2(mix(.099,.106,female),.15);
                float irisRadius = length(iris*vec2(1.,.64));
                float disc = 1.-smoothstep(.58,.99,irisRadius);
                float lid = 1.-smoothstep(.683,mix(.81,.741,female),point.y);
                float lower = smoothstep(.78,.93,point.y);
                vec3 pearl = vec3(.035,.04,.057)*lower;
                vec3 ink = vec3(.011,.009,.016)+pearl;
                paint = max(ink,paint*vec3(1.09,1.08,1.077)+disc*pearl);
                #ifdef GLINT
                  vec2 span = clamp(fwidth(point),vec2(.016,.019),vec2(.064,.12));
                  float walk = play*catchlight;
                  vec3 eye = mix(vec3(.99,.954,.94),ink,max(disc,lid));
                  paint = mix(paint,eye,walk*.91);
                  vec2 offset = vec2(-.037+.011*eyeView.x,-.009*eyeView.y);
                  vec2 wet = (point-vec2(.203,.765)-offset*vec2(sign(rest.x),1.))/span;
                  paint += vec3(.89,.95,1.)*catchlight*mix(1.,.91,walk)*exp2(-2.8*dot(wet,wet));
                #endif
              }
              #ifdef GLINT
                else if (point.y > .73) {
                  paint = mix(paint,vec3(1.18,1.22,1.29),catchlight);
                }
              #endif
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
          #ifdef OVERLAY
            result = paint;
          #else
            result = paint * skinRamp(delta);
          #endif
        #else
          result *= paint;
        #endif
      #else
        if (kind == 5) {
          float azimuth = (point.x-.5)*headLight.x/max(.21,abs(headLight.x));
          float field = texture2D(distanceMap,vec2(.5-azimuth,point.y)).r;
          float bangs = .856-point.y-.024*cos(41.*point.x);
          result = tint * skinRamp(min(field-faceLight.x,.58*bangs));
          result *= 1.-vec3(.013,.062,.043)*smoothstep(.25,.61,abs(point.x-.5));
        }
        if (kind == 7 || kind == 0) {
          float fibre = texture2D(textile,point * (kind == 7 ? 1.27 : 2.)).r;
          result *= 1. + woven * (fibre - .78) * (kind == 7 ? 2.1 : .68);
          result *= .86 + .14*smoothstep(-.5,.5,shade);
          if (kind == 7 && rest.z < -.16 && rest.y < 1.15) {
            vec2 tile = rest.xy*26.;
            vec2 diamond = abs(fract(tile)-.5);
            float thread = (1.-smoothstep(.024,.089,abs(diamond.x+diamond.y-.41)))
              * (1.-smoothstep(.14,.47,fwidth(tile.x)+fwidth(tile.y)));
            result = mix(result,vec3(1.,.61,.26),.27*thread);
          }
        }
      #endif
      #ifndef PAINT
        if (kind == 2) {
          vec3 horizontal = normalize(vec3(facing.z,0.,-facing.x));
          vec2 cap = vec2(dot(horizontal,normalDir),dot(cross(facing,horizontal),normalDir));
          vec3 reflection = texture2D(matcap,cap*.492+.5).rgb;
          result = mix(result,reflection*(.73+.42*tone),.8*gilded);
          result += vec3(.66,.53,.29)*smoothstep(.87,.965,dot(normalDir,halfway));
        } else if (kind == 1) {
          result += vec3(.091,.059,.041)*smoothstep(.76,.99,dot(normalDir,halfway));
        } else if (kind == 8) {
          float tuft = texture2D(textile,point*vec2(2.7,.46),-.48).r;
          result *= 1.+(tuft-.72)*woven*1.18;
        }
        if (kind == 4) {
          result = inkSilk(normalDir,facing,halfway,shade);
          #ifndef GLB
            if (rest.z > .07 && rest.y > 1.48 && rest.y < 1.529) {
              vec2 browUV = vec2(.5+.5*asin(clamp(rest.x/.136,-1.,1.)),.56+(rest.y-1.458)/.22);
              result = mix(result,vec3(.039,.009,.017),.86*brow(browUV));
            }
          #endif
        } else if (kind != 5) {
          result *= 1.-vec3(.28,.45,.42)*castShadow(key);
        }
      #endif
      #ifndef GLB
        if (kind == 5 && abs(point.x-.5) < .5 && point.y > 0. && point.y < 1.) result = features(point,result);
      #endif
      #if !defined(OVERLAY) && !defined(WINTER_FACE)
      if (kind != 4) {
        float grazing = 1. - clamp(dot(normalDir,facing),0.,1.);
        float fresnel = (.68+.32*grazing)*grazing*grazing;
        float edge = smoothstep(.0,.013,fwidth(positionView.z));
        float warm = smoothstep(-.66,.84,dot(normalDir,mat3(viewMatrix)*warmDir));
        vec3 rim = keyColor*(.21+.79*smoothstep(-.51,.71,shade));
        float bounce = kind == 5 || kind == 3 ? .19 : 1.;
        result += (.054+result)*glow*(.15+.21*warm)*bounce;
        float edgePower = kind == 5 ? .15 : .82;
        #ifdef PAINT
          if (point.y >= .63 && point.x < .63) edgePower = 0.;
        #endif
        result += (rim+glow*(.19+warm*.7))*fresnel*(.48+.47*edge)*edgePower;
        #ifndef PAINT
          if (kind == 0 || kind == 7 || kind == 8) {
            float top = smoothstep(-.28,.82,normalDir.y);
            float roll = grazing*(.28+.72*top);
            vec3 halo = glow*(.28+.78*warm)+rim*.57;
            if (kind == 8) {
              result += (.13+.37*roll)*halo;
            } else {
              float wool = smoothstep(.62,1.28,rest.y);
              vec3 bounceLight = mix(vec3(.048,.078,.14),vec3(.106,.064,.03),female);
              result += play*wool*(halo*roll*.43+bounceLight*(.59+.41*top))*(kind == 7 ? .16 : 1.);
            }
          }
        #endif
      }
      #endif
      #if defined(WINTER_FACE) && defined(OVERLAY)
        result = min(result,vec3(1.3));
      #else
        result = min(result,vec3(1.));
      #endif
      #ifndef PAINT
        if (kind == 6) result = tint * (2.65 + 1.3 * uReveal + .43 * sin(uTime*2.+uWind));
      #endif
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
  const rows = [
    [0xb58a97,0xe5b6ad,.45,.063],
    [0x925663,0xd18468,.51,.037],
    [0x90432d,0xe6883b,.57,.034],
    [0xf2a4a5,0xffbfaf,.42,.11],
    [0xab8593,0xe8b5b3,.48,.047],
    [0xe6bdc1,0xffc6b8,.50,.43],
    [0xffdda4,0xffe9bb,.51,.16],
    [0xbc8c95,0xe6b1a1,.46,.093],
    [0xd6a5a7,0xffdcbb,.36,.20],
  ];
  const pixels = new Uint8Array(64 * rows.length * 4);
  const tint = new THREE.Color();
  const ivory = new THREE.Color(1,.974,.967);
  for (const [row,[shade,scatter,split,width]] of rows.entries()) {
    const dark = new THREE.Color(shade), warmth = new THREE.Color(scatter);
    for (let column = 0; column < 64; column++) {
      const amount = column/63;
      const cel = THREE.MathUtils.smoothstep(amount,split-width,split+width);
      tint.copy(dark).lerp(ivory,.14*amount+.86*cel).lerp(warmth,1.76*cel*(1-cel));
      pixels.set([255*tint.r,255*tint.g,255*tint.b,255],4*(64*row+column));
    }
  }
  const map = new THREE.DataTexture(pixels,64,rows.length);
  map.minFilter = map.magFilter = THREE.LinearFilter;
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
  const texture = plazaTextures(ctx).setPath(`${ctx.base}textures/character/`);
  const woven = { value: 0 };
  const textile = texture.load('wool.webp', () => { woven.value = 1; });
  textile.wrapS = textile.wrapT = THREE.RepeatWrapping;
  const gilded = { value: 0 };
  const matcap = texture.load('gilt.webp', () => { gilded.value = 1; });
  matcap.colorSpace = THREE.SRGBColorSpace;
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
  const moon = new THREE.Vector3(-.54,.71,.63).normalize();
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
      const lightDir = moon.clone(), keyColor = new THREE.Color(), shadowHead = new THREE.Vector3();
      const headLight = new THREE.Vector3(), eyeView = new THREE.Vector3(), glow = new THREE.Color();
      const faceLight = new THREE.Vector2();
      const frameHeight = { value: 0 };
      const play = { value: 0 };
      const sidePart = { value: 0 };
      const uniforms = { ...ctx.uniforms, portrait:{value:portrait}, textile:{value:textile}, ready, woven, expression:{value:expression},
        matcap:{value:matcap}, gilded, keyColor:{value:keyColor}, shadowHead:{value:shadowHead}, sidePart,
        palette:{value:palette}, parting:{value:0}, distanceMap:{value:distanceMap}, female:{value:Number(character === 'her')}, silk:{value:silk}, strands,
        headLight:{value:headLight}, faceLight:{value:faceLight}, frameHeight, play, eyeView:{value:eyeView}, glow:{value:glow}, lightDir:{value:lightDir}, warmDir:{value:warmDir} };
      const defines = ctx.quality.tier ? {} : { LOW:1 };
      const fill = new THREE.ShaderMaterial({vertexShader, fragmentShader, vertexColors:true, uniforms, defines});
      const outline = ctx.quality.tier ? new THREE.ShaderMaterial({vertexShader, fragmentShader,
        vertexColors:true, uniforms, defines:{INK:1}, side: THREE.BackSide}) : null;
      return { fill, outline, expression,
        update(head: THREE.Object3D) {
          frameHeight.value = ctx.canvas?.height ?? 768;
          head.getWorldQuaternion(inverse).invert();
          shadowHead.set(0,.102,0).applyMatrix4(head.matrixWorld).applyMatrix4(ctx.camera.matrixWorldInverse);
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
          const depth = -location.applyMatrix4(ctx.camera.matrixWorldInverse).z;
          const headPixels = .22 * frameHeight.value * ctx.camera.projectionMatrix.elements[5] / (2*Math.max(.01,depth));
          play.value = 1 - THREE.MathUtils.smoothstep(headPixels,23,61);
          sidePart.value = character === 'her'
            ? THREE.MathUtils.smoothstep(-eyeView.x,.42,.82)*THREE.MathUtils.smoothstep(eyeView.z,.03,.36)
            : 0;
          const intensity = Math.max(glow.r,glow.g,glow.b);
          glow.multiplyScalar(1 / Math.max(1,intensity));
          warmDir.normalize();
          lightDir.copy(moon);
          keyColor.set('#bdd6ff');
          if (sun) {
            sun.getWorldPosition(lightDir).sub(sun.target.getWorldPosition(lightPosition)).normalize();
            keyColor.copy(sun.color);
          }
          const local = Math.min(3,intensity*3.6)/Math.max(.12,sun?.intensity ?? 1.28);
          lightDir.addScaledVector(warmDir,local).normalize();
          if (intensity > 0) keyColor.lerp(tint.copy(glow).multiplyScalar(1/Math.min(1,intensity)),local/(1+local));
          headLight.copy(lightDir).applyQuaternion(inverse);
          if (headLight.x*headLight.x+headLight.z*headLight.z > .0001) {
            faceLight.set(Math.atan2(Math.abs(headLight.x),headLight.z)/Math.PI,headLight.x < 0 ? 1 : 0);
          }
        },
        dispose() { fill.dispose(); outline?.dispose(); },
      };
    },
    dispose() { puff.dispose(); portrait.dispose(); textile.dispose(); matcap.dispose(); silk?.dispose(); palette.dispose(); distanceMap.dispose(); },
  };
}
