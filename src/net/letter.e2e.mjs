import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const web = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.QA_CHROME });
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 844, height: 390 } });
  const gift = { herName: 'Mây', fromName: 'Anh', letter: ['Mùa tuyết đầu tiên'], passcode: '0321', memories: [] };
  let disconnected = false, late = 0, outage = false, unavailable = 0;
  await page.route('**/gift/config.json', route => {
    if (outage) {
      unavailable++;
      return route.fulfill({ status: 503 });
    }
    if (!disconnected) return route.fulfill({ json: gift });
    late++;
    return route.abort('internetdisconnected');
  });
  const started = page.waitForRequest('**/models/**');
  await page.goto(web.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' });
  await started;
  disconnected = true;
  const skip = page.locator('.net-loader button');
  const dialog = page.locator('.net-letter');
  await skip.evaluate(button => button.click());
  await dialog.locator('p').filter({ hasNotText: 'Đang mở' }).waitFor({ timeout: 6000 });
  console.log('config requests after disconnect:', late, 'passcode prompt:', await dialog.locator('input').isVisible());
  assert.equal(late, 0);
  const input = dialog.locator('input');
  assert(await input.isVisible());
  assert(!(await dialog.innerText()).includes(gift.letter[0]));
  await input.fill('0000');
  await input.press('Enter');
  assert.match(await dialog.locator('p').innerText(), /chưa đúng/);
  await input.fill(gift.passcode);
  await input.press('Enter');
  assert.equal(await dialog.locator('p').innerText(), [...gift.letter, gift.fromName].join('\n\n'));
  console.log('PASS: offline quick letter, wrong code rejected, correct code opens full text');
  await page.keyboard.press('Escape');
  await page.locator('html[data-ready="1"]').waitFor({ timeout: 90000 });
  const title = `Thư gửi ${gift.herName}`;
  assert.equal((await page.locator('.gs-read').textContent()).trim(), title);
  assert.equal(await page.locator('.gs-letter').getAttribute('aria-label'), title);
  console.log('PASS: dock and accessible name:', title);

  disconnected = false;
  outage = true;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await skip.evaluate(button => button.click());
  const retry = dialog.getByRole('button', { name: 'Thử lại' });
  await retry.waitFor({ timeout: 7000 });
  assert(unavailable >= 3);
  assert(!(await dialog.innerText()).includes(gift.letter[0]));
  outage = false;
  await retry.click();
  await input.waitFor();
  assert(!(await dialog.innerText()).includes(gift.letter[0]));
  await input.fill(gift.passcode);
  await input.press('Enter');
  assert.equal(await dialog.locator('p').innerText(), [...gift.letter, gift.fromName].join('\n\n'));
  console.log('PASS: 503 retries, in-place recovery, passcode still required');
} finally {
  await browser?.close();
  await web.close();
}
