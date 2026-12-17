import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const integration = {
  name: 'q-social-in-memory', enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/main.ts') && !code.includes('createSocial')) {
      assert.ok(code.includes('createCharacter, createNet,'));
      return `import { createSocial } from './social';\n${code.replace('createCharacter, createNet,', 'createCharacter, createNet, createSocial,')}`;
    }
    if (id.endsWith('/src/net/index.ts') && !code.includes('socialDial')) {
      assert.ok(code.includes('state: ui.state,'));
      return `import { socialDial } from '../social/channel';\n${code.replace('state: ui.state,', 'state: ui.state, dial: socialDial(ctx),')}`;
    }
  },
};

async function measure(plugins) {
  const { output } = await build({ plugins, logLevel: 'error', build: { write: false } });
  const sizes = { js: 0, jsGzip: 0, css: 0, cssGzip: 0 };
  const modules = output.flatMap(chunk => chunk.moduleIds ?? []);
  if (plugins.length) {
    for (const module of ['index', 'hud', 'motion', 'effects', 'channel', 'audio']) {
      assert.ok(modules.some(id => id.endsWith(`/social/${module}.ts`)), `missing ${module}`);
    }
  }
  for (const chunk of output) {
    const kind = chunk.fileName.split('.').at(-1);
    if (kind !== 'js' && kind !== 'css') continue;
    const bytes = Buffer.from(chunk.code ?? chunk.source);
    sizes[kind] += bytes.length;
    sizes[`${kind}Gzip`] += gzipSync(bytes).length;
  }
  return sizes;
}
const base = await measure([]);
const integrated = await measure([integration]);
console.log('base', base);
console.log('integrated', integrated);
console.log('delta', Object.fromEntries(Object.keys(base).map(key => [key, integrated[key] - base[key]])));
