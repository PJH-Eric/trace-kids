/* layout.js — 畫布版面：每個要寫的字放在哪個格子（slot）。
 * 預設：一次一個字，佔滿 100×100 的格子。
 * 英文單字：字母排在四線格上由左往右；畫面窄時可分兩行（variants 由畫布依可用空間挑最大者）。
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
  function spell(glyphs, hint) {
    const syms = glyphs.filter((g) => !TONES.includes(g));
    const n = syms.length;
    const H = 100, top = 4;
    const s = Math.min(44, (H - top * 2) / n);          // 注音格大小
    const colX = 70;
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
      charBox: { x: 3, y: 20, s: 60 },
      column: { x: colX, y: colY, w: s, h: n * s, n },
      slots,
      slot: (i) => slots[i],
    };
  }

  const STEP = 62; // 相鄰字母的間距（字母本身約佔格子中間 28～72）
  function word(glyphs, rows) {
    const n = glyphs.length;
    const per = Math.ceil(n / rows);
    const W = STEP * (per - 1) + 100;
    const slots = glyphs.map((g, i) => {
      const r = Math.floor(i / per), c = i % per;
      const rowN = Math.min(per, n - r * per);
      const pad = (W - (STEP * (rowN - 1) + 100)) / 2;   // 最後一行置中
      return { x: pad + c * STEP, y: r * 100, s: 100, row: r };
    });
    return { kind: 'word', w: W, h: 100 * rows, rows, slots, slot: (i) => slots[i] };
  }

  /** 回傳可選的版面（一個以上）；畫布依可用寬高挑字最大的那個。 */
  function variantsFor(item) {
    if (item.cat === 'spell') return [spell(item.glyphs, item.hint)];
    if (item.cat === 'word') return item.glyphs.length > 3 ? [word(item.glyphs, 1), word(item.glyphs, 2)] : [word(item.glyphs, 1)];
    return [single()];
  }

  /** 挑版面：第一個（例如單字排一行）只要格子夠大（≥ minSlotPx）就用它，否則挑字最大的。 */
  function choose(variants, availW, availH, minSlotPx = 150) {
    const k0 = Math.min(availW / variants[0].w, availH / variants[0].h);
    if (k0 * 100 >= minSlotPx) return { layout: variants[0], k: k0 };
    let best = variants[0], bk = -1;
    for (const v of variants) {
      const k = Math.min(availW / v.w, availH / v.h);
      if (k > bk + 1e-9) { bk = k; best = v; }
    }
    return { layout: best, k: bk };
  }

  return { single, spell, word, variantsFor, choose, TONES, STEP };
});
