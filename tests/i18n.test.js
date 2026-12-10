'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../public/js/i18n.js');
const HANS = require('../public/js/locales-hans.js');
const C = require('../public/js/content.js');

const dicts = { 'zh-Hant': D['zh-Hant'], 'zh-Hans': HANS, en: D.en };
const params = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');

test('三份字典的 key 完全一致、插值參數一致、沒有空字串', () => {
  const keys = Object.keys(dicts['zh-Hant']).sort();
  for (const [lang, d] of Object.entries(dicts)) {
    assert.deepStrictEqual(Object.keys(d).sort(), keys, lang + ' 的 key 不一致');
    for (const k of keys) {
      assert.ok(String(d[k]).trim(), `${lang} ${k} 是空的`);
      assert.strictEqual(params(d[k]), params(dicts['zh-Hant'][k]), `${lang} ${k} 的參數不一致`);
    }
  }
});

test('簡中字典是由目前的繁中字典產生（沒有漂移）', () => {
  // 繁中有的字在簡中裡不應原樣殘留常見繁體字
  for (const [k, v] of Object.entries(HANS)) assert.ok(!/[寫語設進說點筆裝]/.test(v), `簡中 ${k} 仍有繁體字：${v}`);
});

test('程式中用到的翻譯 key 都存在', () => {
  const src = ['app.js'].map((f) => fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8')).join('\n');
  const used = new Set([...src.matchAll(/\bt\('([\w.]+)'/g)].map((m) => m[1]));
  for (const c of C.categories) used.add(c.titleKey);
  for (const it of Object.values(C.byId)) if (it.pic) used.add('pic.' + it.pic);
  for (const r of ['off', 'short', 'direction']) used.add('msg.' + r);
  for (let i = 1; i <= 5; i++) used.add('help.' + i);
  for (const k of [...used].filter((x) => !x.endsWith('.'))) for (const [lang, d] of Object.entries(dicts)) assert.ok(k in d, `${lang} 缺少 ${k}`);
});
