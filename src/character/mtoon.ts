import { Mesh, type Material, type Object3D, type ShaderMaterial } from 'three';
import type { Character } from './rig';

function highlights(pass: ShaderMaterial, character: Character, part: 'atlas' | 'hair' | 'iris' | 'eye_over') {
  const beforeEmission = 'col += totalEmissiveRadiance;';
  if (!pass.fragmentShader?.includes(beforeEmission) || pass.fragmentShader.includes('winterLight')) return;
  const female = character === 'her';
  const hair = `
    float winterLight = clamp(dot(normal,viewDir),0.,1.);
    float flow = uv.x*377.+3.*sin(uv.y*5.+uv.x*26.);
    float fibres = .5+.5*cos(flow)*(1.-smoothstep(.7,3.1,fwidth(flow)));
    float offset = ${part === 'atlas' ? '(uv.y-.665)*5.4' : 'normal.y-.31'};
    offset += .058*sin(uv.x*67.)+.054*fibres+.085*viewDir.y;
    float shine = (1.-smoothstep(.014,.104,abs(offset)))*fibres*fibres;
    vec3 violet = ${female ? 'vec3(.222,.249,.493)' : 'vec3(.375,.321,.505)'};
    vec3 black = ${female ? 'vec3(.009,.007,.013)' : 'vec3(.026,.022,.036)'};
    float luma = dot(max(col-rimMix*rim,vec3(0.)),vec3(.28,.61,.11));
    col = black*(.56+.72*smoothstep(.0,.09,luma))+.24*rimMix*rim;
    col += violet*(.021*fibres+.26*shine)*(.32+.68*winterLight);
  `;
  const eye = `
    vec2 span = max(fwidth(uv),vec2(.0001));
    float winterLight = smoothstep(.018,.10,span.y)*(1.-smoothstep(.21,.38,span.y));
    vec2 wet = (uv-vec2(.203-.037*sign(dFdx(uv.x)),.765))/span;
    col = mix(diffuseColor.rgb,vec3(1.),.78*exp(-3.9*dot(wet,wet))*winterLight);
  `;
  const iris = `
    float winterLight = smoothstep(.5,.95,max(diffuseColor.g,diffuseColor.r));
    col = mix(col,diffuseColor.rgb,winterLight);
  `;
  const effect = part === 'atlas' ? `if (uv.x < .5 && uv.y > .5) {${hair}}`
    : part === 'hair' ? hair : part === 'iris' ? iris : `if (uv.x < .406 && uv.y > .63) {${eye}}`;
  pass.fragmentShader = pass.fragmentShader.replace(beforeEmission, effect+'\n  '+beforeEmission);
}

export function tuneMToon(root: Object3D, character: Character = 'her') {
  const tuned = new Set<Material>();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    for (const pass of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!pass.isMToonMaterial || tuned.has(pass)) continue;
      tuned.add(pass);
      const name = pass.name || node.name;
      const atlas = /^Winter\b/.test(name) && /^(her|him)Body$/.test(node.name);
      const hair = /hair|bang|fringe|髪/i.test(name);
      if (pass.isOutline) {
        const width = 'outlineWidthFactor * worldNormalLength';
        pass.vertexShader = pass.vertexShader?.replace(width,'(outlineWidthFactor * .68) * worldNormalLength');
        pass.outlineColorFactor?.setRGB(.046,.018,.037);
      } else if (atlas || hair) highlights(pass,character,atlas ? 'atlas' : 'hair');
      else if (name === 'eye_over') highlights(pass,character,'eye_over');
      else if (/iris|pupil|瞳/i.test(name)) highlights(pass,character,'iris');
      if (/eye|brow|lash|iris|pupil|mouth|teeth|lip|瞳|眉|口/i.test(name)) continue;
      const skin = !hair && /face|skin|肌|顔/i.test(name);
      pass.shadingShiftFactor = skin ? .28 : hair ? .03 : 0;
      pass.shadingToonyFactor = skin ? .86 : hair ? .92 : .88;
      pass.giEqualizationFactor = skin ? .95 : hair ? .80 : .70;
      pass.parametricRimFresnelPowerFactor = skin ? 5 : hair ? 2.7 : 4;
      pass.parametricRimLiftFactor = skin ? 0 : hair ? .015 : .02;
      pass.rimLightingMixFactor = skin ? .8 : hair ? .6 : .7;
      pass.outlineLightingMixFactor = skin ? .15 : hair ? .25 : .30;
      if (skin && (!pass.shadeMultiplyTexture || pass.shadeMultiplyTexture === pass.map)) {
        if (character === 'her') pass.shadeColorFactor.setRGB(.779,.626,.633);
        else pass.shadeColorFactor.setRGB(.665,.676,.803);
      }
    }
  });
}
