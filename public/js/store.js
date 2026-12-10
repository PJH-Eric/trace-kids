/* store.js — 本機儲存（設定、語言、進度）。所有讀寫都包 try/catch；儲存被擋時仍可遊玩。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TKStore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PREFIX = 'traceKids.v1.';
  const DEFAULT_SETTINGS = { music: 0.3, sfx: 0.8, speech: true, hints: true };

  function create(storage) {
    let ok = true;
    const mem = {};
    function read(key) {
      try { const v = storage.getItem(PREFIX + key); return v == null ? null : JSON.parse(v); }
      catch (e) { return mem[key] === undefined ? null : mem[key]; }
    }
    function write(key, val) {
      mem[key] = val;
      try { storage.setItem(PREFIX + key, JSON.stringify(val)); ok = true; return true; }
      catch (e) { ok = false; return false; }
    }

    function settings() {
      const s = read('settings');
      const out = Object.assign({}, DEFAULT_SETTINGS);
      if (s && typeof s === 'object') {
        for (const k of ['music', 'sfx']) if (typeof s[k] === 'number' && s[k] >= 0 && s[k] <= 1) out[k] = s[k];
        for (const k of ['speech', 'hints']) if (typeof s[k] === 'boolean') out[k] = s[k];
      }
      return out;
    }

    /** 進度：{ schema:1, items: { [id]: { stars, best, count, first, last } } }。壞資料回空進度。 */
    function progress() {
      const p = read('progress');
      if (!p || typeof p !== 'object' || p.schema !== 1 || typeof p.items !== 'object' || !p.items) {
        if (p) write('progress.broken', p); // 保留壞資料供日後遷移，不直接丟掉
        return { schema: 1, items: {} };
      }
      const items = {};
      for (const [id, r] of Object.entries(p.items)) {
        if (r && Number.isInteger(r.best) && r.best >= 1 && r.best <= 3) items[id] = r;
      }
      return { schema: 1, items };
    }

    /** 記錄一次完成；runId 相同的重複結算只算一次。回傳 { best, isNew, improved, saved }。 */
    function recordDone(itemId, stars, runId) {
      const p = progress();
      const r = p.items[itemId];
      if (r && r.lastRun === runId) return { best: r.best, isNew: false, improved: false, saved: true, duplicate: true };
      const now = new Date().toISOString();
      const isNew = !r;
      const improved = !!r && stars > r.best;
      p.items[itemId] = {
        best: Math.max(stars, r ? r.best : 0),
        stars,
        count: (r ? r.count : 0) + 1,
        first: r ? r.first : now,
        last: now,
        lastRun: runId,
      };
      const saved = write('progress', p);
      return { best: p.items[itemId].best, isNew, improved, saved };
    }

    return {
      DEFAULT_SETTINGS,
      get ok() { return ok; },
      settings,
      saveSettings: (s) => write('settings', s),
      lang: () => read('lang'),
      saveLang: (l) => write('lang', l),
      seenHelp: () => read('seenHelp') === true,
      markHelp: () => write('seenHelp', true),
      progress,
      recordDone,
      clearProgress: () => write('progress', { schema: 1, items: {} }),
    };
  }

  return { create, PREFIX };
});
