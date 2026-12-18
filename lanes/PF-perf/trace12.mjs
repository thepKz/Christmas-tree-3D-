import { writeFileSync } from 'node:fs';

function install(detail) {
  const { renderer, scene } = window.__ctx;
  const gl = renderer.getContext();
  const actors = scene.getObjectByName('character');
  const frames = [], nodes = [];
  let current, material;
  const slow = [];
  if (detail) {
    const direct = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (...args) {
      material = args[3];
      const start = performance.now();
      const result = direct.apply(this,args);
      const ms = performance.now()-start;
      if (ms > 5) slow.push({ frame:frames.length,ms,method:'draw',id:material.id,mesh:args[4]?.name,parent:args[4]?.parent?.name,
        material:material.name, vertex:material.vertexShader?.slice(0,90) });
      material = undefined;
      return result;
    };
  }
  function timed(owner, name, key, matches = () => true) {
    const original = owner[name];
    if (!original) return;
    owner[name] = function (...args) {
      if (!current || !matches(...args)) return original.apply(this, args);
      const start = performance.now();
      const value = original.apply(this, args);
      const ms = performance.now() - start;
      current[key] += ms;
      if (detail && (key === 'compile' || (key === 'texture' && ms >= 2))) {
        const source = args.find(arg => arg instanceof HTMLImageElement);
        slow.push({ frame:frames.length,ms,method:name,id:material?.id,material:material?.name,
          file:source?.src.startsWith('http') ? new URL(source.src).pathname : undefined });
      }
      current[key + 'Count']++;
      return value;
    };
  }
  const blank = { update:0, render:0 };
  for (const key of ['world','actors','bones','compile','texture','capture','audio','palette','main']) {
    blank[key] = blank[key+'Count'] = 0;
  }
  for (const child of scene.children) {
    let all = 0, visible = 0, bones = 0;
    child.traverse(node => { all++; if (node.isBone) bones++; });
    child.traverseVisible(() => { visible++; });
    nodes.push([child.name,all,visible,bones]);
  }
  const skins = new Set(), textures = new Set();
  actors.traverse(mesh => {
    if (!mesh.skeleton || skins.has(mesh.skeleton)) return;
    skins.add(mesh.skeleton);
    timed(mesh.skeleton, 'update', 'bones');
    if (mesh.skeleton.boneTexture) textures.add(mesh.skeleton.boneTexture.image.data);
  });
  timed(scene, 'updateMatrixWorld', 'world');
  timed(actors, 'updateMatrixWorld', 'actors');
  timed(renderer,'render','main',(target,eye) => target === scene && eye.isPerspectiveCamera);
  timed(renderer,'render','capture',(target,eye) => target === scene && eye.isOrthographicCamera && eye.layers.isEnabled(29));
  for (const method of ['compileShader','linkProgram','getProgramInfoLog']) timed(gl,method,'compile');
  for (const method of ['texImage2D','texSubImage2D','texImage3D','texSubImage3D','compressedTexImage2D','compressedTexSubImage2D']) {
    timed(gl,method,'texture');
  }
  timed(gl,'texSubImage2D','palette',(...args) => args.some(arg => textures.has(arg)));
  for (const method of ['createBufferSource','createOscillator','decodeAudioData','resume']) {
    if (window.AudioContext) timed(AudioContext.prototype,method,'audio');
  }
  const begin = gl.beginQuery, end = gl.endQuery;
  gl.beginQuery = function (...args) {
    if (current) current.update = performance.now() - current.start;
    return begin.apply(this,args);
  };
  gl.endQuery = function (...args) {
    if (current) current.render = performance.now() - current.start - current.update;
    return end.apply(this,args);
  };
  const sync = performance.mark('PF12').startTime;
  window.pfTrace = { frames, nodes, sync, slow, begin(start) {
    current = { ...blank, start };
    frames.push(current);
  } };
}

export async function traceWalk(browser,page,prefix,record) {
  const categories = ['devtools.timeline','v8','blink.user_timing','disabled-by-default-v8.gc'];
  if (process.env.PF_TRACE === 'profile') categories.push('disabled-by-default-v8.cpu_profiler');
  if (process.env.PF_TRACE === 'style') categories.push('disabled-by-default-devtools.timeline.invalidationTracking');
  await browser.startTracing(page,{ path:prefix+'-chromium.json', categories });
  try {
    await page.evaluate(install,process.env.PF_DETAIL === '1');
    await record();
    const result = await page.evaluate(() => {
      const { frames, nodes, sync, slow } = window.pfTrace;
      return { frames, nodes, sync, slow };
    });
    writeFileSync(prefix+'-probes.json',JSON.stringify(result));
  } finally {
    await browser.stopTracing();
  }
}
