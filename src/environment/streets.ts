import * as THREE from 'three';
import type { Ctx } from '../types';
import { drifts } from './drifts';
import { morningVillage, type Dawn } from './dawn';

const finish = 'gl_FragColor = vec4(atmosphere(colour,length(eye)),1.);';
const crystals = `
  float facets(vec2 ground, vec3 view) {
    vec2 cell = ground * 5.8;
    vec3 seed = fract(floor(cell).xyx * vec3(.1031,.11369,.13787));
    seed += dot(seed,seed.yzx + 19.19);
    seed = fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 offset = abs(fract(cell)-.19-.62*seed.xy);
    float focus = abs(dot(view,seed-.5));
    float flash = 1.-smoothstep(.005,.058,focus);
    float size = clamp(length(fwidth(cell))*.35,.038,.195);
    float core = 1.-smoothstep(0.,size*1.65,length(offset));
    float star = 1.-smoothstep(0.,size*1.9,max(offset.x,offset.y)*.55+min(offset.x,offset.y)*2.8);
    return flash*flash*(core+.45*star);
  }
`;

const paving = `
  vec2 track = ground - vec2(-7.05,4.54);
  float runout = max(track.y-.8,0.);
  float trackEdge = abs(abs(track.x+.036*runout*runout)-.396);
  float runners = smoothstep(-1.,-.55,track.y)*(1.-smoothstep(2.,4.65,track.y));
  float width = min(fwidth(track.x),.085);
  float cut = runners*(1.-smoothstep(.018,.049+width,trackEdge));
  float lip = runners*(1.-smoothstep(.018,.061+width,abs(trackEdge-.072)));

  vec2 site = ground/128.+.5;
  vec4 field = texture2D(streetAtlas,site);
  float crust = texture2D(streetAtlas,mat2(.41,.19,-.19,.41)*ground,-.55).r;
  float fluff = (powder.r-.72)*.79 + (crust-.5)*.37;
  float edgeNoise = (drifts-.74)*1.03 + fluff;
  float reach = 1.-smoothstep(58.,63.,max(abs(ground.x),abs(ground.y)));
  float nearEye = 1.-smoothstep(12.,26.,length(eye));
  float bank = field.g;
  float pool = max(0.,field.a*2.-1.);
  float wear = field.b;
  float grazing = 1.-clamp(view.y,0.,1.);
  #ifdef LIGHT_SNOW
    float farPost = smoothstep(26.,28.,radius)*(1.-smoothstep(4.,5.,min(abs(ground.x),abs(ground.y))));
    bank *= 1.-farPost;
    pool *= 1.-farPost;
    float relief = .85+.3*crust;
  #else
    float ridge = texture2D(streetAtlas,site+vec2(.0012,-.0017)).g-bank;
    float relief = clamp(1.+ridge*1.62+(crust-.5)*.29,.33,1.72);
  #endif
  float swept = smoothstep(.44,.81,wear+1.08*edgeNoise-.9*bank);
  float veil = smoothstep(.02,.74,wear+.72*edgeNoise);
  float joints = smoothstep(.26,.53,stone.r);
  float rim = smoothstep(.08,.53,bank+edgeNoise*.29);
  vec3 chalk = vec3(.236,.333,.517)*powder*(.71+.54*crust);
  vec3 packedSnow = vec3(.097,.158,.275)*(.26+crust*1.4+fluff*.68);
  vec3 cobble = stone*vec3(.193,.3,.48)+vec3(.008,.015,.036);
  cobble += joints*vec3(.123,.182,.234)*(1.-.48*swept);
  vec3 dust = mix(chalk,packedSnow,veil);
  vec3 street = mix(dust,cobble,swept*(1.-.11*crust));
  street = mix(street,chalk*1.24,rim);
  street *= relief*(1.-.67*lighting.x)*(1.-.35*porch);
  street *= 1.-.47*smoothstep(.74,.98,bank);
  street *= .59+.38*slope.y+.58*dot(slope.xz,vec2(.73,-.52));
  street += gold*lamps*(.082+.148*crust)*(.72+.28*relief)*(1.-.5*bank);
  street += gold*uReveal*(.25*exp(-.058*radius*radius)+streak*(.081+.38*swept));
  street = street*(1.-.5*cut)+lip*chalk*(.16+.29*crust);

  vec2 market = vec2(ground.x+ground.y,ground.x-ground.y)*.707107+vec2(0.,34.6482);
  vec2 basin = (market-vec2(-.18,2.62))*vec2(.68,1.02);
  vec2 spill = (market-vec2(1.53,1.63))*vec2(1.43,1.8);
  vec2 drop = (market-vec2(-1.55,3.78))*vec2(1.9,2.63);
  float contour = min(dot(basin,basin),min(dot(spill,spill),dot(drop,drop)))+2.47*edgeNoise+.14*sin(7.*market.x+3.*market.y);
  float glaze = 1.-smoothstep(.81,1.14,contour);
  if (glaze>0.) {
    vec3 glass = vec3(.006,.017,.046)+vec3(.058,.118,.207)*grazing*grazing;
    glass += vec3(.28,.38,.51)*smoothstep(.42,1.07,contour)*crust;
    glass += vec3(.013,.032,.05)*smoothstep(.19,.42,stone.r);
    vec3 mirror = reflect(-view,normalize(vec3(.12*fluff,1.,.043*edgeNoise)));
    float lanterns = echo(mirror,vec3(-24.5,2.25,24.5),162.);
    #ifndef LIGHT_SNOW
      lanterns += echo(mirror,vec3(-18.8,2.42,20.8),236.) + echo(mirror,vec3(-20.8,2.42,18.8),236.);
      vec2 ripple = mirror.xz*vec2(3.,2.)+fluff*.06;
      glass += vec3(.013,.038,.084)*(.58+.42*sin(6.*ripple.x+3.*sin(3.*ripple.y)));
    #endif
    street = mix(street,glass+gold*lanterns*(.26+.92*uReveal),glaze);
  }
  float shoreFrost = smoothstep(.9,1.08,shore+.19*fluff);
  vec3 sheet = colour;
  #ifndef LIGHT_SNOW
    vec2 skate = (ground-pond.xy)/pond.zw;
    float loop = length(skate+vec2(.12,.03))+.035*skate.x;
    float blade = abs(abs(loop-.763)-.015);
    float scuff = 1.-smoothstep(.0007,.0025+min(fwidth(loop),.011),blade);
    if (shore < 1.08) {
      vec3 post = vec3(pond.x+sign(skate.x)*5.6,2.94,pond.y-5.9);
      vec3 bounce = reflect(-view,normalize(vec3(.11*fluff,1.,.074*edgeNoise)));
      float sheen = echo(bounce,post,237.)*(.38+.62*crust);
      sheet += gold*sheen*(.11+.48*uReveal);
      sheet += vec3(.17,.24,.28)*(scuff*smoothstep(.36,.75,crust)+.37*rim*crust);
    }
  #endif
  street = mix(sheet,street,shoreFrost);
  #ifndef LIGHT_SNOW
    float sunCrystal = facets(ground,view);
    float intensity = sunCrystal*(.11+.89*uReveal);
    float activeLamp = pool*(1.-smoothstep(5.2,9.,length(eye)));
    street += mix(vec3(.45,.75,1.),vec3(1.,.76,.42),pool)*intensity*activeLamp*4.9;
  #endif
  colour = mix(colour,street,reach*nearEye*smoothstep(3.54,4.3,radius));
`;

export function dressStreets(ctx: Ctx, atlas: THREE.Texture | null, dawn?: Dawn) {
  if (!atlas && !dawn) return () => {};
  const { scene } = ctx;
  const detail = ctx.quality.tier ? crystals : '#define LIGHT_SNOW\n';
  let restore: (() => void) | undefined;
  function pave(child: THREE.Object3D) {
    if (!atlas) return;
    const street = child.getObjectByName('snow/streets');
    if (!(street instanceof THREE.Mesh) || !(street.material instanceof THREE.ShaderMaterial)) return;
    if (!(street.geometry instanceof THREE.PlaneGeometry)) return;
    const material = street.material;
    const original = material.fragmentShader;
    if (!original.includes(finish)) return;
    const enriched = 'uniform sampler2D streetAtlas;\n' + detail + original.replace(finish,paving+finish);
    material.uniforms.streetAtlas = { value: atlas };
    material.fragmentShader = enriched;
    material.needsUpdate = true;
    const banks = ctx.quality.tier ? drifts(ctx.quality.tier, street.geometry, material) : null;
    if (banks) street.add(banks);
    return () => {
      banks?.removeFromParent();
      banks?.geometry.dispose();
      if (material.fragmentShader === enriched) material.fragmentShader = original;
      delete material.uniforms.streetAtlas;
      material.needsUpdate = true;
    };
  }
  function attach({ child }: { child: THREE.Object3D }) {
    if (child.name !== 'village' || restore) return;
    const resetRoad = pave(child);
    const resetLights = dawn && morningVillage(child, ctx.quality.tier, dawn, finish);
    restore = () => {
      resetLights?.();
      resetRoad?.();
      child.removeEventListener('removed', detach);
      restore = undefined;
    };
    child.addEventListener('removed', detach);
  }
  function detach() {
    restore?.();
  }
  scene.addEventListener('childadded', attach);
  for (const child of scene.children) attach({ child });
  return () => {
    scene.removeEventListener('childadded', attach);
    detach();
    atlas?.dispose();
  };
}
