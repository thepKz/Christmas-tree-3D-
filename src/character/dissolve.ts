import { MathUtils, Mesh, Object3D, type Material } from 'three';

export function dissolve(previous: Object3D, next: Object3D) {
  const progress = {value:0};
  const restore = new Map<Material,() => void>();
  for (const root of [previous,next]) root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    for (const pass of Array.isArray(node.material) ? node.material : [node.material]) {
      const material: Material = pass;
      if (restore.has(material)) continue;
      const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
      const comparison = root === previous ? '<' : '>=';
      const id = material.customProgramCacheKey() + ':dissolve' + comparison;
      material.customProgramCacheKey = () => id;
      material.onBeforeCompile = function (shader,renderer) {
        compile.call(this,shader,renderer);
        shader.uniforms.swapProgress = progress;
        shader.fragmentShader = 'uniform float swapProgress;\n' + shader.fragmentShader.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, `$&
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if (grain ${comparison} swapProgress) discard;`);
      };
      material.needsUpdate = true;
      restore.set(material, () => {
        material.onBeforeCompile = compile;
        material.customProgramCacheKey = key;
        material.needsUpdate = true;
      });
    }
  });
  const outgoing = new Object3D();
  previous.parent!.add(outgoing);
  outgoing.add(previous);
  let elapsed = 0;
  return {
    tick(dt: number) {
      elapsed += dt;
      progress.value = MathUtils.smoothstep(elapsed,0,.42);
      return progress.value === 1;
    },
    dispose() {
      outgoing.removeFromParent();
      for (const reset of restore.values()) reset();
    },
  };
}
