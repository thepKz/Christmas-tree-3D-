import { MathUtils, Vector2, type Group, type Object3D, type ShaderMaterial, type WebGLRenderer } from 'three';
import { hairRegion } from './anime';

function hull(pass: ShaderMaterial, step: Vector2, hair?: string) {
  const jaw = !hair;
  const jawLine = 'uv.y + .062 * smoothstep(.06, .135, abs(uv.x - .25))';
  const width = jaw ? `float(uv.x < .5 && uv.y < .5) * smoothstep(.403, .425, ${jawLine})` : '1.';
  pass.uniforms.inkStep = { value: step };
  pass.vertexShader = 'uniform vec2 inkStep;\n' + pass.vertexShader.replace(
    /#ifdef OUTLINE\s+float worldNormalLength[^]*?(?=#include <worldpos_vertex>)/, `
    vec3 outward = normalize(normalMatrix * objectNormal);
    vec2 axis = outward.xy - mvPosition.xy * (outward.z / mvPosition.z);
    float width = ${width};
    ${jaw ? '' : `
    if (${hair}) {
      mat4 head = viewMatrix * portraitFrame;
      vec3 local = (mvPosition.xyz - head[3].xyz) * mat3(head);
      float eyes = 1. - smoothstep(.068, .095, length(local.xy - vec2(0., .062)));
      width *= .88 * (1. - eyes * smoothstep(.025, .065, local.z));
      gl_Position.z -= projectionMatrix[3].z * .24 / (gl_Position.w + .24);
    }`}
    gl_Position.xy += inkStep * gl_Position.w * width * axis / max(.48, length(axis));
    gl_Position.z += min(.00014, .00012 / max(.16, gl_Position.w));
  `);
  pass.fragmentShader = pass.fragmentShader.replace(/#include <alphatest_fragment>[^]*?(?=  postCorrection\(\);\s*}\s*$)/, `
    #include <alphatest_fragment>
    ${jaw ? `if (uv.x > .5 || uv.y > .5 || ${jawLine} < .403) discard;` : ''}
    vec3 ink = vec3(.009, .003, .011) + diffuseColor.rgb * vec3(.135, .065, .089);
    gl_FragColor = vec4(ink, diffuseColor.a);
  `);
}

function hasWing(joint: Object3D) {
  return joint.children.some(node => node.visible && node.name.startsWith('wardrobe:'));
}

export function studioInk(scene: Group, renderer: WebGLRenderer, tier: number,
  face: ShaderMaterial, body: ShaderMaterial, cloth: ShaderMaterial) {
  const pixels = new Vector2();
  body.vertexShader = cloth.vertexShader;
  if (cloth.uniforms.hemSwing) body.uniforms.hemSwing = cloth.uniforms.hemSwing;
  body.uniforms.portraitFrame = cloth.uniforms.portraitFrame;
  hull(face, pixels);
  hull(body, pixels, hairRegion(!!cloth.uniforms.hemSwing));
  const sockets: Object3D[] = [];
  scene.parent?.traverse(node => {
    if (/(?:^|_)(?:UpperChest|Chest|Spine)$/i.test(node.name)) sockets.push(node);
  });
  function fit() {
    face.visible = body.visible && !sockets.some(hasWing);
  }
  for (const socket of sockets) {
    socket.addEventListener('childadded', fit);
    socket.addEventListener('childremoved', fit);
  }
  return (distance: number) => {
    const visible = tier > 0 || distance < 8;
    if (visible !== body.visible) {
      body.visible = visible;
      fit();
    }
    if (!body.visible) return;
    renderer.getDrawingBufferSize(pixels);
    const close = 1 - MathUtils.smoothstep(distance, .9, 6.5);
    const width = (.72 + 1.09 * close) * MathUtils.clamp(pixels.y / 820, .78, 1.75);
    pixels.set(2 * width / Math.max(1, pixels.x), 2 * width / Math.max(1, pixels.y));
  };
}
