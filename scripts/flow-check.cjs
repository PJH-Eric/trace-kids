/* flow-check.cjs — 實際操作的整合檢查：用滑鼠沿筆畫描寫，走完整流程。node scripts/flow-check.cjs */
'use strict';
const assert = require('assert');
const fs = require('node:fs');
const path = require('node:path');
const { start, openPage, traceStroke, writeItem, waitReady } = require('./lib.cjs');

const results = [];
async function step(name, fn) {
  try { await fn(); results.push(['ok', name]); }
  catch (e) { results.push(['FAIL', name + '：' + e.message.split('\n')[0] + ' @' + ((e.stack.match(/flow-check.cjs:(\d+)/) || [])[1])]); }
}
const goWrite = (page, cat, item) => page.evaluate(([c, i]) => {
  history.pushState({ tk: true, name: 'write', cat: c, item: i, depth: ((history.state && history.state.depth) || 0) + 1 }, '');
  dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
}, [cat, item]);
const msg = (page) => page.$eval('.bubble', (e) => e.textContent);

(async () => {
  const env = await start();
  const { page, errors, ctx } = await openPage(env.browser, env.url, { seenHelp: false });

  await step('共用大廳入口、贊助與語系偏好', async () => {
    assert.strictEqual(await page.locator('#lobby-link').getAttribute('href'), 'https://pjh-eric.github.io/game-lobby/?lang=zh-Hant');
    assert.strictEqual(await page.locator('.btn-sponsor').getAttribute('href'), 'https://portaly.cc/pjh-eric/support');
    const other = await openPage(env.browser, env.url, { storage: { 'game-island-lang': 'en' } });
    try {
      const p = other.page;
      assert.strictEqual(await p.evaluate(() => document.documentElement.lang), 'en');
      await p.goto(env.url + '?lang=zh-Hant&lobby=' + encodeURIComponent('https://example.test/game-lobby/?from=trace'));
      await p.click('.lang-btn');
      await p.click('.lang-list li[data-code="zh-Hans"]');
      assert.strictEqual(await p.evaluate(() => localStorage.getItem('game-island-lang')), 'zh-Hans');
      assert.strictEqual(await p.evaluate(() => new URL(location.href).searchParams.get('lang')), 'zh-Hans');
      assert.strictEqual(await p.locator('#lobby-link').getAttribute('href'), 'https://example.test/game-lobby/?from=trace&lang=zh-Hans');
      await p.reload();
      assert.strictEqual(await p.evaluate(() => document.documentElement.lang), 'zh-Hans');
      await p.goto(env.url);
      assert.strictEqual(await p.locator('#lobby-link').getAttribute('href'), 'https://example.test/game-lobby/?from=trace&lang=zh-Hans');
      assert.strictEqual(await p.evaluate(() => LobbyLink.resolve('javascript:alert(1)', '', '', location.href).url), 'https://pjh-eric.github.io/game-lobby/');
      assert.deepStrictEqual(other.errors, []);
    } finally { await other.ctx.close(); }
  });

  await step('首頁 → 分類 → 題目，第一次進入顯示「怎麼玩」', async () => {
    await page.click('.cat-card.c-tomato');
    await page.waitForSelector('.tile');
    assert.strictEqual(await page.$$eval('.tile', (t) => t.length), 37);
    await page.click('.tile');
    await page.waitForSelector('.help');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.help', { state: 'detached' });
    assert.ok(await page.$('.writer-canvas'));
  });

  await step('寫反方向：提示方向、星星會扣', async () => {
    await traceStroke(page, { reverse: true });
    assert.match(await msg(page), /方向反了/);
    assert.strictEqual(await page.evaluate(() => TKApp.session.mistakes), 1);
  });

  await step('寫歪：提示沿著線；連錯 3 次自動示範，示範中按鈕停用', async () => {
    await traceStroke(page, { offset: [0, 30] });
    assert.match(await msg(page), /差一點點|箭頭/);
    await traceStroke(page, { offset: [0, 30] });
    await page.waitForTimeout(700);
    assert.ok(await page.$eval('.btn-tool', (b) => b.disabled), '示範中示範鈕應停用');
    await waitReady(page);
    assert.match(await msg(page), /綠色圓點/);
  });

  await step('示範期間畫布不接受筆畫', async () => {
    await page.click('.btn-tool');
    const before = await page.evaluate(() => TKApp.session.si);
    await traceStroke(page);
    assert.strictEqual(await page.evaluate(() => TKApp.session.si), before);
    await waitReady(page);
  });

  await step('寫完 ㄅ：結算疊在畫面上，背景不可操作，2 顆星，得到貼紙', async () => {
    await writeItem(page);
    await page.waitForTimeout(400);
    assert.ok(await page.$('.writer-canvas'), '畫布仍在背景');
    assert.ok(await page.$eval('#app', (a) => a.hasAttribute('inert')));
    assert.ok(await page.$('.done-sticker'));
    assert.strictEqual(await page.$$eval('.finish .big-star.on', (s) => s.length), 2);
    assert.strictEqual(await page.locator('[data-act="restart"]').count(), 0);
    const focusInDone = await page.evaluate(() => !!document.activeElement.closest('.finish'));
    assert.ok(focusInDone, '焦點應在結算內');
  });

  await step('分享結算圖片：產生 PNG、只分享圖片檔、關閉後回到結算', async () => {
    await page.evaluate(() => {
      window.sharedFiles = null;
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => {
        window.sharedFiles = { keys: Object.keys(data), files: data.files.map((f) => ({ type: f.type, size: f.size })) };
      } });
    });
    const trigger = page.locator('.finish .result-share-trigger');
    assert.strictEqual(await trigger.count(), 1);
    await trigger.click();
    const preview = page.locator('.result-share-image');
    await preview.waitFor({ state: 'visible', timeout: 15000 });
    const png = await preview.evaluate(async (img) => {
      await img.decode();
      const blob = await fetch(img.src).then((response) => response.blob());
      return { type: blob.type, size: blob.size, width: img.naturalWidth, height: img.naturalHeight };
    });
    assert.strictEqual(png.type, 'image/png');
    assert.ok(png.size > 1000 && png.width > 100 && png.height > 100);
    const originalSize = page.viewportSize();
    try {
      for (const [width, height] of [[320, 568], [568, 320], [768, 1024], [1024, 768], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        const dialog = page.locator('.result-share-dialog');
        await page.waitForFunction(({ width, height }) => {
          const el = document.querySelector('.result-share-dialog');
          const box = el.getBoundingClientRect();
          return innerWidth === width && innerHeight === height && box.x >= 0 && box.y >= 0 &&
            box.right <= width + 1 && box.bottom <= height + 1 && el.scrollWidth <= el.clientWidth + 1;
        }, { width, height }, { timeout: 5000 });
        await page.locator('.result-share-image-download').scrollIntoViewIfNeeded();
        assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `${width}x${height} 分享彈窗水平溢出`);
      }
    } catch (error) {
      await page.keyboard.press('Escape');
      throw error;
    } finally {
      await page.setViewportSize(originalSize);
    }
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const screenshotDir = path.join(__dirname, '..', 'screenshots');
    fs.mkdirSync(screenshotDir, { recursive: true });
    await page.screenshot({ path: path.join(screenshotDir, 'share-preview.png') });
    const downloading = page.waitForEvent('download');
    await page.locator('.result-share-image-download').click();
    const download = await downloading;
    assert.match(download.suggestedFilename(), /\.png$/);
    await page.locator('.result-share-image-send').click();
    const shared = await page.evaluate(() => window.sharedFiles);
    assert.deepStrictEqual(shared, { keys: ['files'], files: [{ type: 'image/png', size: png.size }] });
    await page.keyboard.press('Escape');
    await page.locator('.result-share-dialog-layer').waitFor({ state: 'detached' });
    assert.ok(await trigger.evaluate((button) => document.activeElement === button));
    assert.strictEqual(await page.locator('.finish').count(), 1);
  });

  await step('結算重複觸發不會重複記錄', async () => {
    const r = await page.evaluate(() => {
      const runs = JSON.parse(localStorage.getItem('traceKids.v1.progress')).items['zy-ㄅ'];
      const dup = TKApp.store.recordDone('zy-ㄅ', 3, runs.lastRun);
      return { count: TKApp.store.progress().items['zy-ㄅ'].count, dup: dup.duplicate };
    });
    assert.deepStrictEqual(r, { count: 1, dup: true });
  });

  await step('下一個：換成 ㄆ，3 顆星；再寫一次：同一題重來', async () => {
    await page.click('[data-act="next"]');
    await page.waitForSelector('.finish', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => TKApp.view.item), 'zy-ㄆ');
    await writeItem(page);
    assert.strictEqual(await page.$$eval('.finish .big-star.on', (s) => s.length), 3);
    await page.click('[data-act="again"]');
    await page.waitForSelector('.finish', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => TKApp.view.item + ':' + TKApp.session.si + ':' + TKApp.session.done), 'zy-ㄆ:0:false');
  });

  await step('六種分類的最後一題結算可從頭來過並保留取得的進度', async () => {
    const loop = await openPage(env.browser, env.url);
    try {
      const p = loop.page;
      const categories = await p.evaluate(() => TKContent.categories.map((cat) => ({
        id: cat.id, first: cat.items[0].id, last: cat.items.at(-1).id,
      })));
      assert.strictEqual(categories.length, 6);
      for (const cat of categories) {
        await goWrite(p, cat.id, cat.last);
        await writeItem(p);
        await p.locator('.finish').waitFor();
        const restart = p.locator('[data-act="restart"]');
        assert.strictEqual(await restart.textContent(), '從頭來過');
        assert.strictEqual(await p.locator('[data-act="next"]').count(), 0);
        const before = await p.evaluate((id) => TKApp.store.progress().items[id], cat.last);
        assert.ok(before?.best >= 1);
        await restart.click();
        await p.waitForFunction((id) => TKApp.view.item === id && !TKApp.session.done, cat.first);
        assert.strictEqual(await p.evaluate(() => TKApp.session.si), 0);
        assert.deepStrictEqual(await p.evaluate((id) => TKApp.store.progress().items[id], cat.last), before);
      }
      assert.deepStrictEqual(loop.errors, []);
    } finally { await loop.ctx.close(); }
  });

  await step('瀏覽器返回鍵：描寫 → 列表 → 首頁；列表顯示星星', async () => {
    await page.goBack();
    await page.waitForSelector('.tile');
    assert.match(await page.$eval('.list-sum', (e) => e.textContent), /2\/37/);
    await page.goBack();
    await page.waitForSelector('.cat-card');
  });

  await step('多字題目 Aa：寫完 A 才換 a；切換語言不重置進度', async () => {
    await goWrite(page, 'letter', 'lt-A');
    await page.waitForSelector('.writer-canvas');
    for (let i = 0; i < 3; i++) { await waitReady(page); await traceStroke(page); }
    await waitReady(page);
    assert.strictEqual(await page.evaluate(() => TKApp.session.glyph), 'a');
    await traceStroke(page);
    await page.click('.lang-btn');
    await page.click('.lang-list li[data-code="en"]');
    assert.strictEqual(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.strictEqual(await page.evaluate(() => TKApp.session.glyph + TKApp.session.si), 'a1');
    assert.match(await page.$eval('.btn-tool', (b) => b.textContent), /Show me/);
    await writeItem(page);
    assert.match(await page.$eval('.done-title', (e) => e.textContent), /You did it/);
    await page.click('[data-act="home"]');
    await page.waitForSelector('.cat-card');
  });

  await step('語言選單鍵盤操作與偏好保存（重新整理後仍是简中）', async () => {
    await page.focus('.lang-btn');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lang-list:not([hidden])');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.evaluate(() => document.documentElement.lang), 'zh-Hans');
    await page.reload();
    await page.waitForSelector('.cat-card');
    assert.strictEqual(await page.evaluate(() => document.documentElement.lang), 'zh-Hans');
    assert.match(await page.$eval('.tb-title', (e) => e.textContent), /描描写字本/);
  });

  await step('設定：Esc 關閉並把焦點還給設定鈕；設定保存；恢復預設不清進度', async () => {
    await page.click('#btn-settings');
    await page.waitForSelector('.settings');
    await page.click('[data-set="hints"] .sw');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.settings', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'btn-settings');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('traceKids.v1.settings')).hints), false);
    await page.click('#btn-settings');
    await page.click('.set-actions .btn-soft');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('traceKids.v1.settings')).hints), true);
    assert.ok(await page.evaluate(() => Object.keys(TKApp.store.progress().items).length >= 3));
  });

  await step('設定開著時切換語言，內容即時更新且不關閉', async () => {
    await page.click('.lang-btn');
    await page.click('.lang-list li[data-code="zh-Hant"]');
    assert.ok(await page.$('.settings'));
    assert.match(await page.$eval('#set-title', (e) => e.textContent), /設定/);
  });

  await step('清除進度：取消不變，確認後清空；返回鍵可關閉設定', async () => {
    await page.click('.btn-danger');
    await page.waitForSelector('.confirm');
    await page.click('[data-act="no"]');
    assert.ok(await page.evaluate(() => Object.keys(TKApp.store.progress().items).length >= 3));
    await page.click('.btn-danger');
    await page.click('[data-act="yes"]');
    assert.strictEqual(await page.evaluate(() => Object.keys(TKApp.store.progress().items).length), 0);
    await page.goBack();
    await page.waitForSelector('.settings', { state: 'detached' });
    assert.ok(await page.$('.cat-card'), '關設定後仍在首頁');
  });

  await step('貼紙簿：分頁鍵盤切換', async () => {
    await page.click('.btn-book');
    await page.waitForSelector('.tab');
    await page.focus('.tab[aria-selected="true"]');
    await page.keyboard.press('ArrowRight');
    assert.strictEqual(await page.$eval('.tab[aria-selected="true"]', (b) => b.dataset.id), 'spell');
    assert.strictEqual(await page.$$eval('.slot', (s) => s.length), await page.evaluate(() => TKContent.categories.find((c) => c.id === 'spell').items.length));
  });

  await step('儲存被擋時仍可遊玩並提示未保存', async () => {
    const p2 = await openPage(env.browser, env.url, {});
    await p2.page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; });
    await goWrite(p2.page, 'digit', 'dg-1');
    await p2.page.waitForSelector('.writer-canvas');
    await writeItem(p2.page);
    await p2.page.waitForSelector('.toast.show');
    assert.ok(p2.errors.length === 0, p2.errors.join('\n'));
    await p2.ctx.close();
  });

  await step('壞掉的進度資料回到空進度，不當機', async () => {
    const p3 = await openPage(env.browser, env.url, { storage: { 'traceKids.v1.progress': '{"schema":9' } });
    assert.match(await p3.page.$eval('.cat-count', (e) => e.textContent), /0\/37/);
    assert.ok(p3.errors.length === 0, p3.errors.join('\n'));
    await p3.ctx.close();
  });

  await step('沒有裝置語音時，六種題型和英文數字仍可朗讀', async () => {
    const offline = await openPage(env.browser, env.url);
    try {
      await offline.ctx.addInitScript(() => {
        Object.defineProperty(window, 'speechSynthesis', { value: undefined });
        window.playedClips = [];
        const AudioElement = window.Audio;
        window.Audio = function (url) {
          const element = new AudioElement(url);
          element.addEventListener('playing', () => window.playedClips.push(url));
          return element;
        };
      });
      const p = offline.page;
      await p.reload();
      const samples = [
        ['zhuyin', 'zy-ㄅ'], ['spell', 'sp-地'], ['hanzi', 'hz-女'],
        ['digit', 'dg-9'], ['letter', 'lt-A'], ['word', 'wd-apple'],
      ];
      for (const [cat, id] of samples) {
        await goWrite(p, cat, id);
        const clip = await p.evaluate((id) => TKContent.byId[id].say.clip, id);
        await p.click('.btn-say');
        await p.waitForFunction((clip) => window.playedClips.includes(clip), clip, { timeout: 4000 });
      }
      await p.click('.lang-btn');
      await p.click('.lang-list li[data-code="en"]');
      await goWrite(p, 'digit', 'dg-9');
      await p.click('.btn-say');
      await p.waitForFunction(() => window.playedClips.includes('audio/english/nine.mp3'), null, { timeout: 4000 });
      assert.deepStrictEqual(offline.errors, []);
    } finally {
      await offline.ctx.close();
    }
  });

  await step('主控台沒有錯誤、沒有任何外部網路請求', async () => {
    assert.ok(errors.length === 0, errors.join(' | '));
  });

  await ctx.close();
  await env.close();
  for (const [s, n] of results) console.log((s === 'ok' ? '  ✓ ' : '  ✗ ') + n);
  const fail = results.filter((r) => r[0] !== 'ok').length;
  console.log(`\n${results.length - fail}/${results.length} 通過`);
  process.exit(fail ? 1 : 0);
})();
