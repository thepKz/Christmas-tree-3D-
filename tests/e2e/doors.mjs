import assert from 'node:assert/strict';
import { run, ready, phase, startWalk, perf, shot, back, hud } from './harness.mjs';

const routes = [
  ['01', 'Vào nhà', [['s', 16], ['d', 6.25], ['s', 18.3]]],
  ['02', 'Vào hiệu sách', [['s', 15.6], ['d', 9.5], ['w', 12.35], ['d', 13.1]]],
  ['03', 'Vào xưởng đồ chơi', [['d', 6], ['w', 0], ['d', 16], ['s', 6.25], ['d', 18.1]]],
  ['04', 'Vào tiệm bánh', [['d', 6], ['w', 0], ['d', 16], ['w', -6.3], ['d', 18.55]]],
  ['05', 'Vào bếp bánh', [['d', 6], ['w', 0], ['d', 15.6], ['w', -9.5], ['a', 12.65], ['w', -13.65]]],
  ['06', 'Vào phòng áp mái', [['d', 6], ['w', -6], ['a', 0], ['w', -16], ['d', 6.35], ['w', -18.15]]],
  ['07', 'Vào nhà mình', [['d', 6], ['w', -6], ['a', 0], ['w', -16], ['a', -6.1], ['w', -17.25]]],
  ['08', 'Vào nhà thờ', [['d', 6], ['w', -6], ['a', -1.45], ['w', -31.4]]],
];

export async function approach(page, route) {
  await hud(page, '[data-role="home"]');
  await page.waitForFunction(() => __ctx.player.position.length() < 7.1 && document.querySelector('.winter-prompt').hidden);
  await page.keyboard.down('Shift');
  try {
    for (const [key, target] of route) {
      const axis = 'ad'.includes(key) ? 'x' : 'z';
      const direction = 'ds'.includes(key) ? 1 : -1;
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(({ axis, target, direction }) =>
          (__ctx.player.position[axis] - target) * direction >= -.28 ||
          !!document.querySelector('.winter-prompt[data-kind=door]:not([hidden])'),
        { axis, target, direction }, { timeout: 24000 });
      } finally { await page.keyboard.up(key); }
    }
  } finally { await page.keyboard.up('Shift'); }
  await page.waitForTimeout(320);
}

async function exitKey(page) {
  return page.evaluate(() => {
    const { scene, player, camera } = __ctx;
    const exit = scene.getObjectByName('exit_door').getWorldPosition(player.position.clone()).sub(player.position);
    const forward = camera.getWorldDirection(player.position.clone()).setY(0).normalize();
    const ahead = forward.dot(exit), right = forward.x * exit.z - forward.z * exit.x;
    return Math.abs(ahead) > Math.abs(right) ? (ahead > 0 ? 'w' : 's') : (right > 0 ? 'd' : 'a');
  });
}

async function doors(open, data) {
  const page = await open(667, 375);
  data.load = await ready(page);
  await page.evaluate(() => {
    document.querySelector('.gs-envelope').addEventListener('click', () => { window.qaTap = performance.now(); }, { once: true });
  });
  await page.locator('.gs-envelope').tap();
  await phase(page, 'reveal');
  const elapsed = () => page.evaluate(() => Math.round(performance.now() - qaTap));
  data.revealMs = await elapsed();
  const skip = page.locator('.gs-mobile[open] [data-act="skip"]');
  await skip.waitFor({ timeout: 60000 });
  data.promptMs = await elapsed();
  await skip.tap();
  await page.locator('.gs-walk').tap({ trial: true, timeout: 20000 });
  data.walkUsableMs = await elapsed();
  data.explore = await perf(page);
  data.houses = await page.evaluate(() => {
    const { scene, camera } = __ctx;
    const instances = [];
    for (const mesh of scene.getObjectByName('village').children) {
      if (!mesh.name.startsWith('house_') || !mesh.isInstancedMesh) continue;
      for (let index = 0; index < mesh.count; index++) {
        const matrix = mesh.matrix.clone();
        mesh.getMatrixAt(index, matrix);
        const center = mesh.position.clone().set(0, 3, 0).applyMatrix4(matrix).applyMatrix4(mesh.matrixWorld);
        const screen = center.clone().project(camera);
        if (Math.max(Math.abs(screen.x), Math.abs(screen.y), Math.abs(screen.z)) >= 1) continue;
        instances.push({ name: mesh.name, distance: +center.distanceTo(camera.position).toFixed(2),
          pixel: [Math.round((1 + screen.x) * innerWidth / 2), Math.round((1 - screen.y) * innerHeight / 2)] });
      }
    }
    return instances;
  });
  await shot(page, 'doors-tree');
  await startWalk(page);
  data.village = await perf(page);
  data.hud = await page.evaluate(() => {
    const actors = __ctx.scene.getObjectByName('character');
    const back = document.querySelector('.gs-back');
    return { faces: actors.getObjectsByProperty('name', 'Face').length,
      backHidden: back.hidden, backBoxes: back.getClientRects().length,
      dockDisplay: getComputedStyle(back.parentElement).display,
      buttons: Array.from(document.querySelectorAll('.walk-controls button')).filter(button => button.getClientRects().length)
        .map(button => button.ariaLabel || button.innerText) };
  });
  assert.equal(data.hud.faces, 2);
  await shot(page, 'doors-walk');
  await hud(page, '[data-role="him"]');
  await page.waitForFunction(() => __ctx.player.character === 'him');
  await page.waitForTimeout(550);
  await shot(page, 'doors-switch');
  await hud(page, '[data-role="her"]');
  await page.waitForFunction(() => __ctx.player.character === 'her');
  data.checks.push('switch him and her');

  await visitRooms(page, data);
  await returnToTree(page, data);
}

export async function visitRooms(page, data, prefix = '', { only, inside, navigate = approach } = {}) {
  if (!data.visits) await page.evaluate(() => {
    for (const event of ['world:enter', 'world:exit']) {
      __ctx.bus.addEventListener(event, ({ detail }) => qaEvents.push([event, detail.house]));
    }
  });
  const door = page.locator('.winter-prompt[data-kind=door]');
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const curtain = page.locator('.village-curtain');
  const hitTest = () => door.evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    const hit = document.elementFromPoint(x + width / 2, y + height / 2);
    const top = hit?.closest('button');
    const heart = document.querySelector('.qs-together')?.getBoundingClientRect();
    const gap = heart?.width ? Math.max(heart.left - x - width, x - heart.right, heart.top - y - height, y - heart.bottom) : null;
    return { x, y, width, height, reachable: button.contains(hit), gap,
      target: top?.ariaLabel || top?.innerText || hit?.tagName || 'none' };
  });
  const plaza = () => page.evaluate(() => {
    const { scene, world, player } = __ctx;
    const snow = scene.children.flatMap(group => group.children).find(layer =>
      layer.isPoints && layer.renderOrder === 10 && layer.material.uniforms?.uAtmosphere);
    return { colliders: world.colliders.length, visible: scene.getObjectByName('village').visible,
      walking: !!player?.active, snowVisible: snow ? snow.visible && snow.parent.visible : null };
  });
  const before = await plaza();
  assert(before.visible && before.walking && before.colliders > 0);
  data.visits ??= [];
  for (const [number, label, route] of routes) {
    if (only && number !== only) continue;
    const id = `interior_${number}`;
    const visit = { id, label };
    data.visits.push(visit);
    try {
      try {
        await navigate(page, route);
        await door.waitFor();
      } catch (error) {
        if (error.name !== 'TimeoutError' || await door.isVisible()) throw error;
        visit.approachRetry = await page.evaluate(() => __ctx.player.position.toArray());
        console.warn('Retrying approach before any door input', id, visit.approachRetry);
        await navigate(page, route);
        await door.waitFor();
      }
      assert.equal(await door.getAttribute('aria-label'), label);
      visit.threshold = await page.evaluate(() => __ctx.player.position.toArray());
      await shot(page, `${prefix}enter-${number}`);
      if (number === '01') {
        await page.mouse.move(630, 162);
        await page.mouse.down();
        for (const left of [48, 630]) {
          await page.mouse.move(left, 162, { steps: 10 });
          await page.waitForTimeout(500);
          if (left === 48) await shot(page, prefix + 'enter-01-reverse');
        }
        await page.mouse.up();
      }
      const interact = async probe => {
        assert(probe.reachable, `${id} covered by ${probe.target}`);
        assert.equal(await page.locator('.winter-prompt:visible').count(), 1);
        const center = [probe.x + probe.width / 2, probe.y + probe.height / 2];
        probe.input = touch ? 'tap' : 'click';
        if (touch) await page.touchscreen.tap(...center);
        else await page.mouse.click(...center);
      };
      visit.entryButton = await hitTest();
      await interact(visit.entryButton);
      await page.waitForFunction(id => !!__ctx.scene.getObjectByName(id), id, { timeout: 12000 });
      await curtain.waitFor({ state: 'hidden' });
      visit.inside = await plaza();
      assert(!visit.inside.visible && visit.inside.walking && visit.inside.colliders >= 4);
      visit.model = await page.evaluate(id => {
        const room = __ctx.scene.getObjectByName(id);
        const resources = performance.getEntriesByType('resource').filter(entry => entry.name.endsWith('/' + id + '.glb'));
        const file = resources.find(entry => entry.decodedBodySize);
        return { bytes: file?.decodedBodySize, status: file?.responseStatus, mount: room.getObjectByName('spawn_in')?.userData.mount,
          requests: resources.length, loadMs: file && Math.round(file.duration),
          cameraDistance: __ctx.camera.position.distanceTo(__ctx.player.position) };
      }, id);
      assert(visit.model.status === 200 && visit.model.bytes > 0 && visit.model.mount === 'spawn', `No GLB for ${id}`);
      await page.waitForTimeout(550);
      visit.tags = await page.locator('.gs-nameplate:visible').evaluateAll(tags => tags.map(tag => {
        const { x, y, width, height } = tag.getBoundingClientRect();
        return { name: tag.innerText, x, y, width, height, opacity: getComputedStyle(tag).opacity };
      }));
      await shot(page, `${prefix}room-${number}`);
      if (inside) await inside(visit);
      visit.exitKey = await exitKey(page);
      await page.keyboard.down(visit.exitKey);
      try { await door.waitFor({ timeout: 8000 }); }
      finally { await page.keyboard.up(visit.exitKey); }
      assert.equal(await door.getAttribute('aria-label'), 'Ra quảng trường');
      visit.exitButton = await hitTest();
      await shot(page, `${prefix}leave-${number}`);
      await interact(visit.exitButton);
      await page.waitForFunction(id => !__ctx.scene.getObjectByName(id), id);
      await curtain.waitFor({ state: 'hidden' });
      visit.outside = await plaza();
      assert.deepEqual(visit.outside, before);
      visit.events = await page.evaluate(() => qaEvents.filter(([name]) => name.startsWith('world:')).slice(-2));
      assert.deepEqual(visit.events, [['world:enter', `house_${number}`], ['world:exit', `house_${number}`]]);
      const keys = [visit.entryButton.input, visit.exitButton.input];
      data.checks.push(id + ' in and out: ' + keys.join(' / '));
      console.log(id, visit.model, visit.events);
    } finally {
      visit.position = await page.evaluate(() => __ctx.player?.position.toArray());
      console.log(id, 'last position', visit.position);
    }
  }
}

async function returnToTree(page, data) {
  await hud(page, '[data-role="home"]');
  await page.waitForTimeout(600);
  data.homeStillWalking = await page.evaluate(() => !!__ctx.player?.active);
  await shot(page, 'doors-home');
  if (data.homeStillWalking) await back(page, data);
  await page.locator('.gs-walk').waitFor();
  await shot(page, 'doors-return');
  data.checks.push('story restored after doors');
  const range = () => page.evaluate(() => Math.hypot(__ctx.camera.position.x, __ctx.camera.position.z));
  data.far = await range();
  await page.mouse.move(330, 174);
  for (let step = 0; step < 8; step++) await page.mouse.wheel(0, -280);
  await page.waitForTimeout(1500);
  data.close = await range();
  await shot(page, 'doors-close');
}

if (import.meta.main) await run({ doors });
