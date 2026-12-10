/* rwd-audit.cjs — 全畫面 × 尺寸／方向 × 語系 的版面檢查與截圖。
 * node scripts/rwd-audit.cjs [只跑的語系] ；截圖輸出到 screenshots/rwd/，報告印在終端。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { start, openPage, traceStroke, writeItem, waitReady } = require('./lib.cjs');

const VIEWPORTS = [
  ['compact-phone-portrait', 320, 568, true], ['compact-phone-landscape', 568, 320, true],
  ['phone-portrait', 375, 667, true], ['phone-landscape', 740, 360, true],
  ['tablet43-portrait', 768, 1024, true], ['tablet43-landscape', 1024, 768, true],
  ['tablet-portrait', 800, 1280, true], ['tablet-landscape', 1280, 800, true],
  ['desktop', 1440, 900, false],
];
const LANGS = process.argv[2] ? [process.argv[2]] : ['zh-Hant', 'zh-Hans', 'en'];
const OUT = path.join(__dirname, '..', 'screenshots', 'rwd');
fs.mkdirSync(OUT, { recursive: true });

const PROGRESS = JSON.stringify({ schema: 1, items: Object.fromEntries(['zy-ㄅ', 'zy-ㄆ', 'zy-ㄇ', 'sp-爸', 'dg-1', 'lt-A', 'hz-一', 'wd-apple', 'wd-cat'].map((id, i) => [id, { best: 1 + (i % 3), stars: 1 + (i % 3), count: 1, first: '2026-12-01T00:00:00Z', last: '2026-12-01T00:00:00Z', lastRun: 'x' + i }])) });

const goWrite = (page, cat, item) => page.evaluate(([c, i]) => {
  history.pushState({ tk: true, name: 'write', cat: c, item: i, depth: ((history.state && history.state.depth) || 0) + 1 }, '');
  dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
}, [cat, item]);

const STATES = [
  ['home', async (p) => {}],
  ['list-zhuyin', async (p) => { await p.click('.cat-card.c-tomato'); await p.waitForSelector('.tile'); }],
  ['list-spell', async (p) => { await p.click('.cat-card.c-orange'); await p.waitForSelector('.tile'); }],
  ['list-word', async (p) => { await p.click('.cat-card.c-sun'); await p.waitForSelector('.tile'); }],
  ['write-zhuyin', async (p) => { await goWrite(p, 'zhuyin', 'zy-ㄋ'); await p.waitForSelector('.writer-canvas'); }],
  ['write-nine', async (p) => { await goWrite(p, 'digit', 'dg-9'); await p.waitForSelector('.writer-canvas'); }],
  ['write-spell', async (p) => { await goWrite(p, 'spell', 'sp-牛'); await p.waitForSelector('.writer-canvas'); await waitReady(p); await traceStroke(p); await waitReady(p); await traceStroke(p, { reverse: true }); }],
  ['write-word', async (p) => { await goWrite(p, 'word', 'wd-apple'); await p.waitForSelector('.writer-canvas'); }],
  ['write-letter', async (p) => { await goWrite(p, 'letter', 'lt-G'); await p.waitForSelector('.writer-canvas'); }],
  ['done', async (p) => { await goWrite(p, 'hanzi', 'hz-二'); await p.waitForSelector('.writer-canvas'); await writeItem(p); await p.waitForTimeout(900); }],
  ['book', async (p) => { await p.click('.btn-book'); await p.waitForSelector('.slot'); }],
  ['settings', async (p) => { await p.click('#btn-settings'); await p.waitForSelector('.settings'); await p.waitForTimeout(250); }],
  ['help', async (p) => { await p.click('.btn-help'); await p.waitForSelector('.help'); await p.waitForTimeout(250); }],
  ['langmenu', async (p) => { await p.click('.lang-btn'); await p.waitForSelector('.lang-list:not([hidden])'); }],
];

function checks() {
  const W = innerWidth, H = innerHeight, issues = [];
  const de = document.documentElement;
  if (de.scrollWidth > W + 1) issues.push('整頁水平溢出 ' + de.scrollWidth);
  if (de.scrollHeight > H + 1) issues.push('整頁垂直溢出 ' + de.scrollHeight);
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !el.closest('[hidden]'); };
  const inModal = !!document.querySelector('#layer .modal');
  const scope = inModal ? document.querySelector('#layer .modal-back:last-child') : document;
  scope.querySelectorAll('.btn, .icon-btn, .tab, .chip, .sw, .sl, .lang-list li, .bubble, .tb-title').forEach((el) => {
    if (!vis(el)) return;
    const name = (el.className.split(' ')[0] || el.tagName) + '「' + el.textContent.trim().slice(0, 12) + '」';
    if (el.scrollWidth > el.clientWidth + 2 && !el.classList.contains('tb-title')) issues.push('文字被截斷 ' + name);
    if (el.classList.contains('tb-title') && el.scrollWidth > el.clientWidth + 2) issues.push('標題被省略 ' + name);
    const r = el.getBoundingClientRect();
    const sv = el.closest('.sa-view');
    if (!sv && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) issues.push('超出畫面 ' + name);
    if (sv) { const s = sv.getBoundingClientRect(); if (r.left < s.left - 1 || r.right > s.right + 1) issues.push('水平超出捲動區 ' + name); }
    const isTarget = el.matches('.btn, .icon-btn, .tab, .sw, .lang-list li');
    if (isTarget && (r.height < 44 || r.width < 44)) issues.push(`觸控目標太小 ${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
  });
  // 頂列：標題不可與左右按鈕重疊
  const t = document.querySelector('.tb-title').getBoundingClientRect();
  for (const sel of ['.tb-left > *', '.tb-tools']) {
    const e = document.querySelector(sel); if (!e) continue;
    const r = e.getBoundingClientRect();
    if (r.width && t.width && !(r.right <= t.left || r.left >= t.right)) issues.push('頂列重疊 ' + sel);
  }
  const cv = document.querySelector('.writer-canvas');
  if (cv && !inModal) {
    const r = cv.getBoundingClientRect();
    if (r.width < 220) issues.push('畫布太小 ' + Math.round(r.width));
    if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) issues.push('畫布超出畫面');
    for (const sel of ['.w-info', '.w-tools']) {
      const o = document.querySelector(sel).getBoundingClientRect();
      if (!(o.right <= r.left || o.left >= r.right || o.bottom <= r.top || o.top >= r.bottom)) issues.push('畫布與 ' + sel + ' 重疊');
    }
  }
  document.querySelectorAll('.tile-glyph').forEach((el) => {
    const tile = el.closest('.tile').getBoundingClientRect(), glyph = el.getBoundingClientRect();
    if (glyph.left < tile.left || glyph.right > tile.right) issues.push('題目文字超出卡片 ' + el.textContent);
  });
  const m = document.querySelector('#layer .modal-back:last-child .modal');
  if (m) {
    const r = m.getBoundingClientRect();
    if (r.top < -1 || r.bottom > H + 1 || r.left < -1 || r.right > W + 1) issues.push('Modal 超出畫面');
    const tools = document.querySelector('body.tools-up .tb-tools');
    if (tools && r.top < tools.getBoundingClientRect().bottom) issues.push('Modal 與頂列按鈕重疊');
  }
  // 捲動區：有溢出時捲軸要出現
  document.querySelectorAll('.sa').forEach((sa) => {
    const v = sa.querySelector(':scope > .sa-view');
    if (v && v.scrollHeight > v.clientHeight + 1 && !sa.classList.contains('sa-over')) issues.push('有溢出但沒有捲軸');
  });
  return issues;
}

(async () => {
  const env = await start();
  const report = [];
  let total = 0;
  for (const lang of LANGS) {
    for (const [vname, w, h, touch] of VIEWPORTS) {
      for (const [sname, act] of STATES) {
        const { page, ctx, errors } = await openPage(env.browser, env.url, { width: w, height: h, touch, lang, storage: { 'traceKids.v1.progress': PROGRESS } });
        try {
          await act(page);
          await page.waitForTimeout(150);
          const issues = await page.evaluate(checks);
          // 捲到底再檢查一次最後的按鈕可到達
          const reach = await page.evaluate(() => {
            const v = [...document.querySelectorAll('.sa-view')].pop();
            if (!v) return true;
            v.scrollTop = v.scrollHeight;
            const btns = [...v.querySelectorAll('.btn, .tab, .tile')];
            const last = btns[btns.length - 1];
            if (!last) return true;
            const r = last.getBoundingClientRect(), s = v.getBoundingClientRect();
            return r.bottom <= s.bottom + 2;
          });
          if (!reach) issues.push('捲到底仍看不到最後一個按鈕');
          await page.evaluate(() => { const v = [...document.querySelectorAll('.sa-view')].pop(); if (v) v.scrollTop = 0; });
          const file = `${lang}_${vname}_${sname}.png`;
          await page.screenshot({ path: path.join(OUT, file) });
          total++;
          const all = issues.concat(errors);
          if (all.length) report.push([file, all]);
        } catch (e) {
          report.push([`${lang}_${vname}_${sname}`, ['腳本錯誤：' + e.message.split('\n')[0]]]);
        }
        await ctx.close();
      }
    }
  }
  await env.close();
  for (const [f, list] of report) console.log('✗ ' + f + '\n    ' + [...new Set(list)].join('\n    '));
  console.log(`\n截圖 ${total} 張，${report.length} 張有問題；輸出：${OUT}`);
  process.exit(report.length ? 1 : 0);
})();
