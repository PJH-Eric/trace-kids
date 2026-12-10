/* trace.js — 描寫判定與練習流程（純邏輯，不碰畫面；瀏覽器與 Node 共用）。
 * 寬鬆判定：一次一筆、依筆順；大致沿著筆畫寫就算過；方向寫反、太短或偏太多就清掉重寫。
 * 同一筆連錯 3 次會自動示範，之後放寬容許範圍。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./path.js'), require('./glyphs.js'));
  else root.TKTrace = factory(root.TKPath, root.TKGlyphs);
})(typeof self !== 'undefined' ? self : this, function (P, GLYPHS) {
  'use strict';

  const CFG = {
    samples: 32,
    tol: 13,            // 容許偏離（格子 0～100 單位）
    relaxedTol: 18,     // 連錯後放寬
    relaxAfter: 3,      // 同一筆錯幾次後示範並放寬
    minCoverage: 0.78,  // 範本筆畫被手寫覆蓋的比例
    minPrecision: 0.72, // 手寫落在範本附近的比例
    minLengthRatio: 0.45,
    dotMax: 6,          // 範本長度小於此值視為「點」
  };

  const cache = new Map();
  /** 取得某字的筆畫折線（快取）。 */
  function strokesOf(ch) {
    if (cache.has(ch)) return cache.get(ch);
    const g = GLYPHS[ch];
    if (!g) throw new Error('缺少筆畫資料：' + ch);
    const s = g.strokes.map((d) => P.flatten(d));
    cache.set(ch, s);
    return s;
  }

  /** 判定一筆。target、user 為 [[x,y],...]（格子單位）。回傳 { ok, reason }。
   *  reason：'ok' | 'short' | 'off' | 'direction' */
  function judge(target, user, tol) {
    tol = tol || CFG.tol;
    if (!user || user.length === 0) return { ok: false, reason: 'short' };
    const tLen = P.length(target);
    if (tLen < CFG.dotMax) {
      // 點：點一下或畫一小段，只要落在點附近
      const c = target[0];
      const near = user.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) <= tol * 1.2);
      const small = P.length(user) <= tol * 2.5;
      return near && small ? { ok: true, reason: 'ok' } : { ok: false, reason: 'off' };
    }
    const uLen = P.length(user);
    if (uLen < tLen * CFG.minLengthRatio) return { ok: false, reason: 'short' };

    const T = P.resample(target, CFG.samples);
    const U = P.resample(user, CFG.samples);
    const coverage = T.filter((p) => P.distToPolyline(p, user) <= tol).length / T.length;
    const precision = U.filter((p) => P.distToPolyline(p, target) <= tol * 1.3).length / U.length;

    // 方向：順向逐點誤差要小於反向
    let fwd = 0, rev = 0;
    for (let i = 0; i < CFG.samples; i++) {
      fwd += Math.hypot(U[i][0] - T[i][0], U[i][1] - T[i][1]);
      const r = T[CFG.samples - 1 - i];
      rev += Math.hypot(U[i][0] - r[0], U[i][1] - r[1]);
    }
    if (coverage < CFG.minCoverage || precision < CFG.minPrecision) return { ok: false, reason: 'off', coverage, precision };
    if (fwd > rev) return { ok: false, reason: 'direction', coverage, precision };
    return { ok: true, reason: 'ok', coverage, precision };
  }

  /** 星星：全程沒寫錯 3 顆，錯 1～3 次 2 顆，其餘 1 顆。 */
  function starsFor(mistakes) {
    if (mistakes <= 0) return 3;
    if (mistakes <= 3) return 2;
    return 1;
  }

  /** 建立一題的練習流程。item.glyphs 為依序要寫的字。 */
  function createSession(item) {
    const glyphs = item.glyphs.slice();
    for (const g of glyphs) strokesOf(g);
    const s = {
      item, glyphs,
      gi: 0,          // 目前第幾個字
      si: 0,          // 目前第幾筆
      fails: 0,       // 目前這一筆連錯次數
      mistakes: 0,    // 本題累計錯誤
      done: false,
      get glyph() { return glyphs[s.gi]; },
      get strokes() { return strokesOf(glyphs[s.gi]); },
      get target() { return s.done ? null : strokesOf(glyphs[s.gi])[s.si]; },
      get relaxed() { return s.fails >= CFG.relaxAfter; },
      get stars() { return starsFor(s.mistakes); },
      totalStrokes() { return glyphs.reduce((n, g) => n + strokesOf(g).length, 0); },
      doneStrokes() {
        if (s.done) return s.totalStrokes();
        let n = 0;
        for (let i = 0; i < s.gi; i++) n += strokesOf(glyphs[i]).length;
        return n + s.si;
      },
      /** 送出一筆（座標為該字的格子單位）。tolScale：畫面上格子很小時放寬容許值。
       *  回傳 { ok, reason, demo, glyphDone, itemDone }。done 之後的輸入一律忽略。 */
      submit(user, tolScale = 1) {
        if (s.done) return { ok: false, reason: 'done', ignored: true };
        const r = judge(s.target, user, (s.relaxed ? CFG.relaxedTol : CFG.tol) * Math.max(1, Math.min(1.8, tolScale)));
        if (!r.ok) {
          s.fails++; s.mistakes++;
          return { ok: false, reason: r.reason, demo: s.fails === CFG.relaxAfter };
        }
        s.fails = 0;
        s.si++;
        let glyphDone = false;
        if (s.si >= s.strokes.length) {
          glyphDone = true;
          s.si = 0;
          s.gi++;
          if (s.gi >= glyphs.length) { s.done = true; s.gi = glyphs.length - 1; s.si = strokesOf(glyphs[s.gi]).length; }
        }
        return { ok: true, reason: 'ok', glyphDone, itemDone: s.done };
      },
      /** 重寫目前這個字（不清除累計錯誤，避免靠重寫洗星星）。 */
      restartGlyph() { if (!s.done) { s.si = 0; s.fails = 0; } },
    };
    return s;
  }

  return { CFG, judge, starsFor, createSession, strokesOf };
});
