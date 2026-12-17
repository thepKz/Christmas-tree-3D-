import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { hasVrm } from '../../src/character/vrm-manifest.ts';

test('PF7: native Node needs neither a Vite glob nor a VRM loader', () => {
  assert.equal(hasVrm('her'), false);
  assert.equal(hasVrm('him'), false);
});

test('PF7: Vite discovers an optional VRM by exact role without bundling the model', async context => {
  const root = await mkdtemp(join(tmpdir(), 'pf7-manifest-'));
  context.after(() => rm(root, { recursive:true, force:true }));
  const directory = join(root, 'public/characters/vrm');
  await mkdir(directory, { recursive:true });
  await writeFile(join(directory, 'her.vrm'), 'optional model');
  await writeFile(join(directory, 'him-backup.vrm'), 'not a role');
  const entry = fileURLToPath(new URL('../../src/character/vrm-manifest.ts', import.meta.url));
  const [{ output }] = await build({ root, configFile:false, envFile:false, logLevel:'silent',
    build:{ write:false, lib:{ entry, formats:['es'], fileName:'manifest' } } });
  assert.equal(output.length, 1);
  const manifest = await import('data:text/javascript;base64,'+Buffer.from(output[0].code).toString('base64'));
  assert.equal(manifest.hasVrm('her'), true);
  assert.equal(manifest.hasVrm('him'), false);
});
