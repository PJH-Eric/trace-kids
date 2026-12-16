'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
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
  assert.deepStrictEqual(n, { zhuyin: 37, spell: 88, digit: 10, letter: 26, hanzi: 56, word: 52 });
  const pics = fs.readFileSync(path.join(__dirname, '../public/js/pics.js'), 'utf8');
  for (const it of Object.values(C.byId)) if (it.pic) assert.ok(new RegExp("\\b" + it.pic + ": svg\\(").test(pics), '缺少配圖 ' + it.pic);
});

test('六類題目的朗讀與數字的中英文各有隨站音檔', () => {
  for (const { id, label, cat, say } of Object.values(C.byId)) {
    const clips = [say.clip];
    if (say.lang === 'zh-TW') assert.strictEqual([...say.text].length, 1, id + ' 備援應只唸單字音');
    if (cat === 'digit') {
      assert.strictEqual(say.en.lang, 'en-US');
      assert.notStrictEqual(say.en.clip, say.clip);
      clips.push(say.en.clip);
    }
    if (cat === 'zhuyin') assert.strictEqual(say.clip, `audio/zhuyin/${label.codePointAt(0).toString(16)}.mp3`);
    for (const clip of clips) {
      assert.match(clip, /^audio\/(zhuyin|mandarin|english)\/[\w-]+\.(mp3|flac)$/);
      assert.ok(fs.statSync(path.join(__dirname, '../public', clip)).size > 0, `${id} 缺少音檔`);
    }
  }
});

test('判定：沿著寫、稍微抖動、偏一點都算過', () => {
  for (const ch of ['ㄅ', 'ㄊ', 'ㄎ', 'ㄔ', 'ㄙ', 'ㄜ', 'ㄝ', 'ㄟ', 'ㄤ', '0', 'A', 'a', 'e', '人', 'S', '8', '9']) {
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

const LY = require('../public/js/layout.js');
const overlap = (a, b) => a.x < b.x + b.s - 0.01 && b.x < a.x + a.s - 0.01 && a.y < b.y + b.s - 0.01 && b.y < a.y + a.s - 0.01;

test('國字注音版面：注音直排、聲調在最後一個符號右側、格子不重疊且在畫布內', () => {
  for (const it of C.categories.find((c) => c.id === 'spell').items) {
    for (const L of LY.variantsFor(it)) {
      assert.ok(L.charBox.x + L.charBox.s <= L.column.x);
      assert.strictEqual(L.kind, 'spell');
      assert.strictEqual(L.slots.length, it.glyphs.length);
      L.slots.forEach((s, i) => {
        assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.s <= L.w + 0.01 && s.y + s.s <= L.h + 0.01, `${it.id} 第 ${i} 格超出`);
        for (let j = 0; j < i; j++) assert.ok(!overlap(s, L.slots[j]), `${it.id} 第 ${i}、${j} 格重疊`);
      });
      const syms = L.slots.filter((s) => !s.tone);
      for (let i = 1; i < syms.length; i++) assert.ok(syms[i].y > syms[i - 1].y && syms[i].x === syms[0].x, `${it.id} 注音沒有由上往下`);
      const tone = L.slots.find((s) => s.tone);
      if (tone) assert.ok(tone.x >= syms[0].x + syms[0].s, `${it.id} 聲調不在右側`);
    }
  }
});

test('英文單字版面：所有單字在窄螢幕和橫向都保持單行且完整可見', () => {
  for (const item of C.categories.find((c) => c.id === 'word').items) {
    for (const [w, h] of [[280, 400], [320, 300], [640, 160]]) {
      const { layout, k } = LY.choose(LY.variantsFor(item), w, h);
      assert.strictEqual(layout.rows, 1);
      assert.strictEqual(layout.slots.length, item.glyphs.length);
      layout.slots.forEach(({ x, y, s }, i) => {
        assert.strictEqual(y, 0);
        assert.ok(!i || x > layout.slots[i - 1].x);
        assert.ok((x + s) * k <= w + 0.01 && s * k <= h + 0.01);
      });
    }
  }
  assert.strictEqual(LY.variantsFor(C.byId['zy-ㄅ'])[0].kind, 'single');
});

test('格子很小時放寬判定（tolScale），但最多 1.8 倍', () => {
  const t = TR.strokesOf('一')[0];
  const off = hand(t, { dy: 17 });
  assert.ok(!TR.createSession(C.byId['hz-一']).submit(off).ok);
  assert.ok(TR.createSession(C.byId['hz-一']).submit(off, 1.5).ok);
  assert.ok(!TR.createSession(C.byId['hz-一']).submit(hand(t, { dy: 40 }), 99).ok);
});

test('注音筆畫數符合教育部《國字標準字體筆順學習網》', () => {
  const MOE = 'ㄅ1ㄆ2ㄇ2ㄈ2ㄉ2ㄊ3ㄋ1ㄌ2ㄍ2ㄎ2ㄏ2ㄐ2ㄑ1ㄒ2ㄓ4ㄔ3ㄕ3ㄖ4ㄗ2ㄘ2ㄙ2ㄚ3ㄛ2ㄜ2ㄝ3ㄞ3ㄟ1ㄠ3ㄡ2ㄢ2ㄣ1ㄤ3ㄥ1ㄦ2ㄧ1ㄨ2ㄩ2';
  for (const [, ch, n] of MOE.matchAll(/(\D)(\d)/g)) assert.strictEqual(TR.strokesOf(ch).length, +n, ch + ' 筆畫數');
});

test('簡單國字筆畫數符合教育部《國字標準字體筆順學習網》', () => {
  const MOE = '一1二2三3四5五4六4七2八2九2十2上3下3人2入2大3天4小3口3日4目5田5白5山3石5土3工3王4中4木4米6月4火4水4心4手4牛4毛4子3女3力2又2立5文4了2' +
    '不4比4少4早6正5左5右5竹6雨8耳6羊6字6';
  for (const [, ch, n] of MOE.matchAll(/(\D)(\d)/g)) assert.strictEqual(TR.strokesOf(ch).length, +n, ch + ' 筆畫數');
});
