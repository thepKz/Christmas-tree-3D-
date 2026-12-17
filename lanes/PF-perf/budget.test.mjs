import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { checkBudget, drawShares, phases } from './budget.mjs';

const matrix = process.env.PF_LIVE === '1' ? { after: {} } :
  JSON.parse(readFileSync(new URL('./matrix4.json', import.meta.url), 'utf8'));

if (process.env.PF_LIVE === '1') {
  const run = process.env.PF_RUN || 'live4';
  execFileSync(process.execPath, ['lanes/PF-perf/round3.mjs'], {
    stdio: 'inherit', env: { ...process.env, PF_RUN: run, PF_BASELINE: '0' },
  });
  for (const tier of [0, 1, 2]) for (const width of [667, 1366]) {
    const name = `t${tier}-${width}`;
    matrix.after[name] = JSON.parse(readFileSync(`assets-src/PF-perf/${run}/${name}.json`, 'utf8'));
  }
}

for (const tier of [0, 1, 2]) for (const width of [667, 1366]) {
  const name = `t${tier}-${width}`;
  test(`PF4 ${name}: per-module draw shares and complete frame budget`, () => {
    const sample = matrix.after[name];
    assert.equal(sample.name, name);
    assert(sample.completed);
    checkBudget(sample);
  });
}

test('a single over-budget module fails even if another module saves a draw', () => {
  const source = matrix.after['t1-667'];
  for (const [owner, limit] of Object.entries(drawShares(1, source.load.memories))) {
    const sample = structuredClone(source);
    sample.walk.shares[owner] = [limit + 1, 0];
    assert.throws(() => checkBudget(sample), new RegExp(`walk/${owner}: ${limit+1} calls > ${limit}`));
  }
});

test('check the overlay and the peak independently; never accept a missing room', () => {
  for (const phase of [...phases, 'plaza', 'ring']) {
    const sample = structuredClone(matrix.after['t1-667']);
    sample[phase].calls = 81;
    assert.throws(() => checkBudget(sample), /81 calls/);
    sample[phase].calls = 80;
    sample[phase].peak.triangles = 450001;
    assert.throws(() => checkBudget(sample), /450001 triangles/);
    delete sample[phase];
    assert.throws(() => checkBudget(sample), new RegExp(`missing ${phase}`));
  }
  const sample = structuredClone(matrix.after['t1-667']);
  delete sample.attic.shares.room;
  assert.throws(() => checkBudget(sample), /missing room/);
});
