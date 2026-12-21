// usage: node audit.cjs <before|after> ; run via tools/with-lock.sh
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(require.resolve('playwright', { paths: ['C:/Users/Admin/Desktop/JOB/christmas-tree/lanes/G-story'] }));
const variant = process.argv[2] || 'after';
const dist = path.resolve(__dirname, '../../dist'), out = path.join(__dirname, variant);
const origin = 'http://localhost';
fs.mkdirSync(out, { recursive: true });
const VIEWS = { '844x390': [844, 390, true], '390x844': [390, 844, true], '1366x768': [1366, 768, false], '1920x1080': [1920, 1080, false] };
const check = () => {
  const vw = innerWidth, vh = innerHeight, res = [];
  const de = document.documentElement;
  if (de.scrollWidth > vw + 1) res.push(`page-hscroll scrollWidth=${de.scrollWidth} vw=${vw}`);
  if (de.scrollHeight > vh + 1) res.push(`page-vscroll scrollHeight=${de.scrollHeight} vh=${vh}`);
  const vis = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05 || r.width < 1 || r.height < 1) continue;
    if (el.closest('[hidden],[inert],canvas')) continue;
    if (cs.clipPath && cs.clipPath.startsWith('inset(100%')) continue;
    if (cs.pointerEvents === "none" && el.matches("button")) continue;
    const sel = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    const hit = el.matches('button,a,input,select,[role=button]');
    if (hit && (r.width < 44 || r.height < 44)) res.push(`small-target ${sel} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
    if (hit && (r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1)) res.push(`offscreen ${sel} [${r.left.toFixed(0)},${r.top.toFixed(0)},${r.right.toFixed(0)},${r.bottom.toFixed(0)}]`);
    if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs.fontSize) < 13) res.push(`small-text ${sel} ${cs.fontSize} "${el.textContent.trim().slice(0, 20)}"`);
    if (hit) vis.push([sel, r]);
  }
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
    const [a, A] = vis[i], [b, B] = vis[j];
    if (a === b) continue;
    const w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (w > 4 && h > 4) res.push(`overlap ${a} x ${b} ${w.toFixed(0)}x${h.toFixed(0)}`);
  }
  return res;
};
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  let total = 0;
  try {
    for (const [name, [w, h, touch]] of Object.entries(VIEWS)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, locale: 'vi-VN', serviceWorkers: 'block' });
      const page = await ctx.newPage();
      page.setDefaultTimeout(8000);
      await page.route('**/*', async route => {
        const u = new URL(route.request().url());
        if (u.origin !== origin) return route.abort();
        const f = path.resolve(dist, decodeURIComponent(u.pathname.slice(1)) || 'index.html');
        if (!f.startsWith(dist + path.sep) || !fs.statSync(f, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ status: 404 });
        await route.fulfill({ path: f });
      });
      const snap = async label => {
        await page.waitForTimeout(900);
        const found = await page.evaluate(check);
        await page.screenshot({ path: path.join(out, `${label}-${name}.png`) });
        console.log(`## ${label} ${name}: ${found.length}`);
        found.forEach(f => console.log('  ' + f));
        total += found.length;
      };
      const tap = async sel => { const l = page.locator(sel).first(); touch ? await l.tap() : await l.click(); };
      const step = async (label, fn) => { try { await fn(); await snap(label); } catch (e) { console.log(`## ${label} ${name}: STEP FAILED ${String(e.message).split(String.fromCharCode(10))[0]}`); } };
      await page.goto(origin + '/?debug=story', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 90000 });
      await snap('welcome');
      await step('after-start', async () => {
        await tap('.gs-start');
        await page.locator('[data-phase=explore]').waitFor({ timeout: 60000 });
        const skip = page.locator('.gs-mobile[open] [data-act=skip]');
        if (await skip.isVisible()) await skip.tap();
      });
      await step('hud', async () => { await tap('.gs-walk'); await page.waitForTimeout(1500); });
      await step('together', async () => { await tap('.qs-together'); });
      await step('together-more', async () => { const m = page.locator('.qs-arc [data-action=more], .qs-arc .qs-icon').first(); await page.keyboard.press('Escape'); });
      await step('menu-open', async () => { await tap('.winter-menu'); });
      await step('wardrobe', async () => { await tap('.wardrobe-trigger'); });
      await step('wardrobe-closed', async () => { await page.keyboard.press('Escape'); });
      await step('settings', async () => { await tap('.winter-adjust'); });
      await step('settings-closed', async () => { await page.keyboard.press('Escape'); });
      await step('memories', async () => { await page.locator('.memories-enter').first().focus(); await page.keyboard.press('Enter'); await page.locator('.memories-view[open]').waitFor(); await page.waitForTimeout(900); });
      await step('memories-closed', async () => { await tap('.memories-close'); await page.waitForTimeout(1200); });
      await step('photo', async () => { await tap('.qs-together'); await tap('.qs-arc [data-action=photo]'); await page.getByText('Đêm đông', { exact: true }).tap(); await page.locator('.qs-frame').waitFor(); await page.waitForTimeout(1500); });
      await step('letter', async () => { await tap('.gs-read'); await tap('.gs-skip'); await page.waitForTimeout(800); });
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log('TOTAL', total);
})();
