/* layout.js — 畫布版面：每個要寫的字放在哪個格子（slot）。
 * 預設：一次一個字，佔滿 100×100 的格子。
 * 英文單字：字母排在四線格上由左往右，依可用寬度縮放。
 * 國字注音：像國語作業簿，左邊國字田字格（參考用），右邊直排注音格，聲調在最後一個符號右側；
 *           所有注音同時在畫面上，寫完的留在格子裡。座標單位與 glyph 相同（100＝一格）。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TKLayout = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TONES = 'ˊˇˋ˙';

  function single() {
    return { kind: 'single', w: 100, h: 100, slot: () => ({ x: 0, y: 0, s: 100 }) };
  }

  /** glyphs：例如 ['ㄅ','ㄚ','ˋ']；hint：國字。 */
  function spell(glyphs, hint, charSize = 60) {
    const syms = glyphs.filter((g) => !TONES.includes(g));
    const n = syms.length;
    const H = 100, top = 4;
    const s = Math.min(44, (H - top * 2) / n);          // 注音格大小
    const colX = charSize + 10;
    const colY = (H - n * s) / 2;
    const t = s * 0.62;                                   // 聲調格大小
    const hasTone = glyphs.length > n;
    const W = colX + s + (hasTone ? t + 2 : 0) + 3;
    const slots = [];
    let k = 0;
    for (const g of glyphs) {
      if (TONES.includes(g)) {
        const last = slots[slots.length - 1];
        slots.push({ x: colX + s + 1, y: last.y + (s - t) / 2, s: t, tone: true });
      } else {
        slots.push({ x: colX, y: colY + k * s, s });
        k++;
      }
    }
    return {
      kind: 'spell', w: W, h: H, hint,
      charBox: { x: 3, y: (H - charSize) / 2, s: charSize },
      column: { x: colX, y: colY, w: s, h: n * s, n },
      slots,
      slot: (i) => slots[i],
    };
  }

  const STEP = 62; // 相鄰字母的間距（字母本身約佔格子中間 28～72）
  function word(glyphs) {
    const w = STEP * (glyphs.length - 1) + 100;
    const slots = glyphs.map((_, i) => ({ x: i * STEP, y: 0, s: 100, row: 0 }));
    return { kind: 'word', w, h: 100, rows: 1, slots, slot: (i) => slots[i] };
  }

  function variantsFor(item) {
    if (item.cat === 'spell') return [spell(item.glyphs, item.hint), spell(item.glyphs, item.hint, 36)];
    if (item.cat === 'word') return [word(item.glyphs)];
    return [single()];
  }

  // 優先放大書寫格，大小相同時保留較大的國字提示。
  function choose(variants, availW, availH) {
    let best = variants[0], bk = -1;
    for (const v of variants) {
      const k = Math.min(availW / v.w, availH / v.h);
      if (k > bk + 1e-9) { bk = k; best = v; }
    }
    return { layout: best, k: bk };
  }

  return { single, spell, word, variantsFor, choose, TONES, STEP };
});
