import { Mesh, type Material, type Object3D } from 'three';

export function tuneMToon(root: Object3D) {
  const tuned = new Set<Material>();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    for (const pass of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!pass.isMToonMaterial || tuned.has(pass)) continue;
      tuned.add(pass);
      const name = pass.name || node.name;
      if (/eye|brow|lash|iris|pupil|mouth|teeth|lip|瞳|眉|口/i.test(name)) continue;
      const hair = /hair|bang|fringe|髪/i.test(name);
      const skin = !hair && /face|skin|肌|顔/i.test(name);
      pass.shadingShiftFactor = skin ? .28 : hair ? .03 : 0;
      pass.shadingToonyFactor = skin ? .86 : hair ? .92 : .88;
      pass.giEqualizationFactor = skin ? .95 : hair ? .80 : .70;
      pass.parametricRimFresnelPowerFactor = skin ? 5 : hair ? 3.2 : 4;
      pass.parametricRimLiftFactor = skin ? 0 : hair ? .04 : .02;
      pass.rimLightingMixFactor = skin ? .8 : hair ? .6 : .7;
      pass.outlineLightingMixFactor = skin ? .15 : hair ? .25 : .30;
      if (skin && (!pass.shadeMultiplyTexture || pass.shadeMultiplyTexture === pass.map)) {
        pass.shadeColorFactor.setRGB(.815,.521,.646);
      }
    }
  });
}
