/* lib.cjs — 檢查腳本共用：啟動本機伺服器、開瀏覽器、模擬手指沿筆畫描寫。 */
'use strict';
const { chromium } = require('playwright');
const { server } = require('../server.js');

async function start() {
  await new Promise((r) => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  return { url, browser, close: async () => { await browser.close(); server.close(); } };
}

/** 新開頁面並收集主控台錯誤；opts.lang 預設 zh-Hant，opts.seenHelp 預設 true（略過第一次說明）。 */
async function openPage(browser, url, { width = 1024, height = 768, touch = false, lang = 'zh-Hant', seenHelp = true, storage = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.addInitScript(({ lang, seenHelp, storage }) => {
    if (sessionStorage.getItem('__init')) return;
    sessionStorage.setItem('__init', '1');
    localStorage.setItem('traceKids.v1.lang', JSON.stringify(lang));
    if (seenHelp) localStorage.setItem('traceKids.v1.seenHelp', 'true');
    for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
  }, { lang, seenHelp, storage });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /缺少翻譯/.test(m.text()))) errors.push(m.type() + ': ' + m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(url)) errors.push('外部請求：' + r.url()); });
  await page.goto(url);
  await page.waitForSelector('.cat-card');
  return { page, ctx, errors };
}

/** 依目前 session 的筆畫，用滑鼠描一筆。opts.offset 加偏移、reverse 反著寫。 */
async function traceStroke(page, { offset = [0, 0], reverse = false } = {}) {
  const info = await page.evaluate(({ reverse }) => {
    const s = TKApp.session;
    if (!s || s.done) return null;
    const c = document.querySelector('.writer-canvas').getBoundingClientRect();
    let pts = TKPath.resample(s.target, 24);
    if (reverse) pts = pts.reverse();
    return { pts, x: c.left, y: c.top, w: c.width };
  }, { reverse });
  if (!info) return false;
  const k = info.w / 100;
  const P = info.pts.map(([x, y]) => [info.x + (x + offset[0]) * k, info.y + (y + offset[1]) * k]);
  await page.mouse.move(P[0][0], P[0][1]);
  await page.mouse.down();
  for (const p of P.slice(1)) await page.mouse.move(p[0], p[1], { steps: 2 });
  await page.mouse.up();
  return true;
}

/** 等待輸入解鎖（轉場或示範結束）。 */
async function waitReady(page) {
  await page.waitForTimeout(60);
  for (let i = 0; i < 80; i++) {
    const busy = await page.evaluate(() => {
      const s = TKApp.session;
      if (!s) return false;
      if (document.querySelector('.finish')) return false;
      return TKApp.busy && !s.done;
    });
    if (!busy) return;
    await page.waitForTimeout(100);
  }
}

/** 把目前題目整題寫完（每筆之間等待轉場）。 */
async function writeItem(page) {
  for (let guard = 0; guard < 60; guard++) {
    await waitReady(page);
    const done = await page.evaluate(() => !TKApp.session || TKApp.session.done);
    if (done) break;
    await traceStroke(page);
  }
  await page.waitForSelector('.finish', { timeout: 5000 });
}

module.exports = { start, openPage, traceStroke, writeItem, waitReady };
