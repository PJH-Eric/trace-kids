'use strict';
const test = require('node:test');
const assert = require('node:assert');
const P = require('../public/js/path.js');
const G = require('../public/js/glyphs.js');
const C = require('../public/js/content.js');
const TR = require('../public/js/trace.js');

/* 模擬小朋友的手：沿範本取樣，加上固定偏移與小幅抖動（確定性） */
function hand(target, { dx = 0, dy = 0, wobble = 0, reverse = false, part = 1 } = {}) {
  let pts = P.resample(target, 40);
  if (reverse) pts = pts.slice().reverse();
  pts = pts.slice(0, Math.max(1, Math.round(pts.length * part)));
  return pts.map(([x, y], i) => [x + dx + Math.sin(i * 1.7) * wobble, y + dy + Math.cos(i * 1.3) * wobble]);
}

test('路徑取樣：直線長度正確、重取樣端點不變', () => {
  const pts = P.flatten('M 10 10 L 90 10');
  assert.ok(Math.abs(P.length(pts) - 80) < 1e-6);
  const r = P.resample(pts, 9);
  assert.strictEqual(r.length, 9);
  assert.deepStrictEqual(r[0], [10, 10]);
  assert.ok(Math.abs(r[8][0] - 90) < 1e-6 && Math.abs(r[4][0] - 50) < 1e-6);
});

test('路徑取樣：橢圓弧回到起點', () => {
  const pts = P.flatten('E 50 50 20 20 -90 -450');
  const a = pts[0], b = pts[pts.length - 1];
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01);
  assert.ok(Math.abs(P.length(pts) - 2 * Math.PI * 20) < 0.5);
});

test('所有題目用到的字都有筆畫資料，且座標在格子內', () => {
  for (const cat of C.categories) {
    for (const it of cat.items) {
      for (const g of it.glyphs) {
        assert.ok(G[g], `${it.id} 缺少 ${g}`);
        for (const pts of TR.strokesOf(g)) {
          assert.ok(pts.length >= 2 || P.length(pts) === 0, `${g} 筆畫點數不足`);
          for (const [x, y] of pts) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${g} 超出格子 (${x},${y})`);
        }
      }
    }
  }
});

test('題目 id 唯一，數量符合規劃', () => {
  const ids = C.categories.flatMap((c) => c.items.map((i) => i.id));
  assert.strictEqual(new Set(ids).size, ids.length);
  const n = Object.fromEntries(C.categories.map((c) => [c.id, c.items.length]));
  assert.deepStrictEqual(n, { zhuyin: 37, spell: 16, digit: 10, letter: 26, hanzi: 22, word: 10 });
});

test('判定：沿著寫、稍微抖動、偏一點都算過', () => {
  for (const ch of ['ㄅ', '0', 'A', 'a', '人', 'S', '8']) {
    TR.strokesOf(ch).forEach((t, k) => {
      for (const opt of [{}, { wobble: 3 }, { dx: 6, dy: -5 }]) {
        const r = TR.judge(t, hand(t, opt));
        assert.ok(r.ok, `${ch} 第 ${k + 1} 筆 ${JSON.stringify(opt)} 應通過：${r.reason}`);
      }
    });
  }
});

test('判定：寫反方向、太短、亂畫都不過', () => {
  const t = TR.strokesOf('一')[0];
  assert.strictEqual(TR.judge(t, hand(t, { reverse: true })).reason, 'direction');
  assert.strictEqual(TR.judge(t, hand(t, { part: 0.3 })).reason, 'short');
  assert.strictEqual(TR.judge(t, hand(t, { dy: 30 })).reason, 'off');
  assert.strictEqual(TR.judge(t, []).reason, 'short');
  // 封閉的圈：反方向繞也算寫反
  const o = TR.strokesOf('O')[0];
  assert.strictEqual(TR.judge(o, hand(o, { reverse: true })).reason, 'direction');
});

test('判定：點（i 的點）點一下就過，點太遠不過', () => {
  const dot = TR.strokesOf('i')[1];
  assert.ok(TR.judge(dot, [[51, 27]]).ok);
  assert.ok(!TR.judge(dot, [[51, 60]]).ok);
});

test('流程：Aa 依序寫完兩個字才完成，全對 3 顆星', () => {
  const s = TR.createSession(C.byId['lt-A']);
  assert.strictEqual(s.totalStrokes(), 5);
  let res;
  for (let i = 0; i < 3; i++) res = s.submit(hand(s.target));
  assert.ok(res.glyphDone && !res.itemDone);
  assert.strictEqual(s.glyph, 'a');
  res = s.submit(hand(s.target));
  assert.ok(!res.glyphDone);
  res = s.submit(hand(s.target));
  assert.ok(res.itemDone && s.done);
  assert.strictEqual(s.stars, 3);
  assert.strictEqual(s.doneStrokes(), 5);
  // 完成後再送筆畫不會改變結果
  assert.ok(s.submit([[0, 0], [1, 1]]).ignored);
  assert.strictEqual(s.stars, 3);
});

test('流程：連錯 3 次觸發示範並放寬；錯誤影響星星；重寫不洗掉錯誤', () => {
  const s = TR.createSession(C.byId['hz-一']);
  const t = s.target;
  const off = hand(t, { dy: 16 });  // 比一般容許多偏一點，放寬後可過
  assert.ok(!s.submit(off).ok);
  assert.ok(!s.submit(off).demo);
  const third = s.submit(off);
  assert.ok(!third.ok && third.demo && s.relaxed);
  s.restartGlyph();
  assert.strictEqual(s.mistakes, 3);
  assert.ok(!s.relaxed);
  for (let i = 0; i < 3; i++) s.submit(off);
  assert.ok(s.relaxed);
  assert.ok(s.submit(off).itemDone);
  assert.strictEqual(s.stars, 1);
  assert.strictEqual(TR.starsFor(0), 3);
  assert.strictEqual(TR.starsFor(3), 2);
  assert.strictEqual(TR.starsFor(4), 1);
});

test('範本自己描一遍一定通過（每個字每一筆）', () => {
  for (const ch of Object.keys(G)) {
    TR.strokesOf(ch).forEach((t, k) => assert.ok(TR.judge(t, t).ok, `${ch} 第 ${k + 1} 筆`));
  }
});
