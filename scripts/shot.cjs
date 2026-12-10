/* shot.cjs — 快速截一張圖：node scripts/shot.cjs <輸出.png> [寬] [高] [動作]
 * 動作：home | list:<cat> | write:<item>[:n筆] | done:<item> | book | settings */
'use strict';
const { start, openPage, traceStroke, writeItem, waitReady } = require('./lib.cjs');
(async () => {
  const [out, w = 1024, h = 768, act = 'home', lang = 'zh-Hant'] = process.argv.slice(2);
  const env = await start();
  const { page, errors } = await openPage(env.browser, env.url, { width: +w, height: +h, lang });
  const [kind, arg, n] = act.split(':');
  const cat = arg && arg.split('-')[0];
  const cats = { zy: 'zhuyin', sp: 'spell', dg: 'digit', lt: 'letter', hz: 'hanzi', wd: 'word' };
  if (kind === 'list') await page.click(`.cat-card.c-${await page.evaluate((c) => TKContent.categories.find((x) => x.id === c).color, arg)}`);
  if (kind === 'write' || kind === 'done') {
    await page.evaluate(([c, i]) => { history.pushState({ tk: true, name: 'write', cat: c, item: i, depth: 1 }, ''); dispatchEvent(new PopStateEvent('popstate', { state: history.state })); }, [cats[cat], arg]);
    await page.waitForSelector('.writer-canvas');
    if (kind === 'write') for (let i = 0; i < (+n || 0); i++) { await waitReady(page); await traceStroke(page); }
    else await writeItem(page);
    await page.waitForTimeout(kind === 'done' ? 1200 : 300);
  }
  if (kind === 'book') { await page.click('.btn-book'); }
  if (kind === 'settings') { await page.click('#btn-settings'); await page.waitForTimeout(300); }
  await page.waitForTimeout(300);
  await page.screenshot({ path: out });
  console.log(out, errors.length ? errors : 'no errors');
  await env.close();
})();
