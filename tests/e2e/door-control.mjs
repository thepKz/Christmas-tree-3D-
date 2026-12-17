import assert from 'node:assert/strict';
import { run, ready, enter, startWalk, shot } from './harness.mjs';
import { visitRooms } from './doors.mjs';

async function contrast(open, data) {
  const width = Number(data.name.split('-')[1]);
  const page = await open(width, width === 667 ? 375 : 390);
  data.load = await ready(page);
  await enter(page, { mobile: true });
  await startWalk(page);
  const heart = page.locator('.qs-together');
  const door = page.locator('.village-door');
  const prefix = data.name + '-';
  await visitRooms(page, data, prefix, async () => {
    const box = await door.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator('.qs-arc').waitFor();
    await shot(page, prefix + 'before');
    await heart.tap();
    await page.locator('.qs-arc').waitFor({ state: 'hidden' });
    data.checks.push('unmodified: tapping the door opens the wheel');
    await page.addStyleTag({ content: '@media (any-pointer: coarse) and (max-height: 430px) {' +
      'body:has(.qs-together[aria-expanded="false"]:not([hidden])) .village-door[data-exit="false"] { margin-right: 72px; } }' });
    await door.tap({ trial: true });
    await heart.tap({ trial: true });
    data.before = box;
    data.after = await door.boundingBox();
    data.heart = await heart.boundingBox();
    assert(data.after.x + data.after.width < data.heart.x);
  });
  assert(data.visits.every(visit => visit.entryButton.input === 'tap' && visit.exitButton.input === 'tap'));
  data.checks.push('control only: all eight entries and exits by touch');
}

await run({ 'offset-667': contrast, 'offset-844': contrast });
