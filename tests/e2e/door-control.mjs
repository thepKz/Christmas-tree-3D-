import assert from 'node:assert/strict';
import { run, ready, enter, startWalk, shot } from './harness.mjs';
import { visitRooms } from './doors.mjs';

async function centers(open, data) {
  const width = Number(data.name.split('-')[1]);
  const page = await open(width, width === 667 ? 375 : 390);
  data.load = await ready(page);
  await enter(page, { mobile: true });
  await startWalk(page);
  await shot(page, data.name + '-walk');
  await visitRooms(page, data, data.name + '-');
  assert.equal(data.visits.length, 8);
  assert(data.visits.every(visit => visit.entryButton.gap > 0), 'heart not visible or overlaps door');
  assert(data.visits.every(visit => visit.entryButton.input === 'tap' && visit.exitButton.input === 'tap'));
  data.checks.push('all eight entries and exits at center without overrides');
}

await run({ 'centers-667': centers, 'centers-844': centers });
