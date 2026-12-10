/* edge-check.cjs — 流程邊界：中途改尺寸、快速連點、寫到一半離開、示範中離開。node scripts/edge-check.cjs */
'use strict';
const assert = require('assert');
const { start, openPage, traceStroke, waitReady, writeItem } = require('./lib.cjs');
const results = [];
async function step(name, fn) {
  try { await fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name + '：' + e.message.split('\n')[0]]); }
}
const goWrite = (page, cat, item) => page.evaluate(([c, i]) => {
  history.pushState({ tk: true, name: 'write', cat: c, item: i, depth: ((history.state && history.state.depth) || 0) + 1 }, '');
  dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
}, [cat, item]);

(async () => {
  const env = await start();
  const { page, ctx, errors } = await openPage(env.browser, env.url, {});
  await step('寫到一半改變視窗尺寸：不崩潰，進度保留', async () => {
    await page.click('.cat-card.c-tomato');
    await page.waitForSelector('.tile');
    await page.click('.tile:nth-child(4)');
    await page.waitForSelector('.writer-canvas');
    await traceStroke(page);
    await waitReady(page);
    await page.setViewportSize({ width: 740, height: 360 });
    await page.waitForTimeout(200);
    assert.strictEqual(await page.evaluate(() => TKApp.session.si), 1);
  });
  await step('寫到一半按返回：不留下半筆殘影，回列表後可重進', async () => {
    await page.mouse.move(200, 200); await page.mouse.down();
    await page.mouse.move(260, 220, { steps: 3 });
    await page.goBack();
    await page.waitForSelector('.tile');
    await page.mouse.up();
    await page.click('.tile:nth-child(4)');
    await page.waitForSelector('.writer-canvas');
    assert.strictEqual(await page.evaluate(() => TKApp.session.si), 0, '重進應從第 1 筆開始（未保存半筆）');
  });
  await step('示範中按返回：示範停止，不寫入錯誤紀錄', async () => {
    await page.click('.btn-tool');
    await page.goBack();
    await page.waitForSelector('.tile');
    assert.strictEqual(await page.evaluate(() => Object.keys(TKApp.store.progress().items).length), 0);
  });
  await step('完成後快速連點「下一個」兩次：只前進一題、不重複記錄', async () => {
    await page.click('.tile:nth-child(4)');
    await page.waitForSelector('.writer-canvas');
    await writeItem(page);
    await page.waitForTimeout(300);
    const nextBtn = page.locator('[data-act="next"]');
    await nextBtn.click({ clickCount: 2, delay: 10 }).catch(() => {});
    await page.waitForTimeout(600);
    const item = await page.evaluate(() => TKApp.view.item);
    assert.ok(item === 'zy-ㄉ', '應只前進一題，實際：' + item);
    assert.strictEqual(await page.evaluate(() => Object.keys(TKApp.store.progress().items).length), 1);
  });
  await step('無法連到 Modal 背後的畫布（結算中 inert）', async () => {
    await writeItem(page);
    await page.waitForSelector('.finish');
    const blocked = await page.evaluate(() => document.getElementById('app').hasAttribute('inert'));
    assert.ok(blocked);
    await page.click('[data-act="again"]');
    await page.waitForSelector('.finish', { state: 'detached' });
    assert.ok(!(await page.evaluate(() => document.getElementById('app').hasAttribute('inert'))));
  });
  await step('主控台與網路：無錯誤、無外部請求', async () => assert.ok(errors.length === 0, errors.join(' | ')));
  await ctx.close(); await env.close();
  for (const [s, n] of results) console.log((s === 'ok' ? '  ✓ ' : '  ✗ ') + n);
  const fail = results.filter((r) => r[0] !== 'ok').length;
  console.log(`\n${results.length - fail}/${results.length} 通過`);
  process.exit(fail ? 1 : 0);
})();
