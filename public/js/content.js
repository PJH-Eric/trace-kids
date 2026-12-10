/* content.js — 六個練習分類與題目。id 一經發佈不可更改（進度以 id 保存）。
 * glyphs：依序要寫的字；say：朗讀文字與語言；pic：英文單字的配圖代號。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TKContent = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CONTENT_VERSION = 1;

  /* 注音符號：朗讀時用同音的字，讓語音引擎唸出正確的音 */
  const ZHUYIN = [
    ['ㄅ', '玻'], ['ㄆ', '坡'], ['ㄇ', '摸'], ['ㄈ', '佛'], ['ㄉ', '得'], ['ㄊ', '特'], ['ㄋ', '訥'], ['ㄌ', '勒'],
    ['ㄍ', '哥'], ['ㄎ', '科'], ['ㄏ', '喝'], ['ㄐ', '基'], ['ㄑ', '欺'], ['ㄒ', '希'], ['ㄓ', '知'], ['ㄔ', '吃'],
    ['ㄕ', '詩'], ['ㄖ', '日'], ['ㄗ', '資'], ['ㄘ', '疵'], ['ㄙ', '思'], ['ㄧ', '衣'], ['ㄨ', '屋'], ['ㄩ', '迂'],
    ['ㄚ', '啊'], ['ㄛ', '喔'], ['ㄜ', '鵝'], ['ㄝ', '誒'], ['ㄞ', '哀'], ['ㄟ', '欸'], ['ㄠ', '凹'], ['ㄡ', '歐'],
    ['ㄢ', '安'], ['ㄣ', '恩'], ['ㄤ', '骯'], ['ㄥ', '鞥'], ['ㄦ', '兒'],
  ];

  /* 簡單國字＋注音：只選繁簡同形的字，切換簡中時字形不變 */
  const SPELL = [
    ['爸', 'ㄅㄚˋ'], ['大', 'ㄉㄚˋ'], ['花', 'ㄏㄨㄚ'], ['米', 'ㄇㄧˇ'], ['牛', 'ㄋㄧㄡˊ'], ['羊', 'ㄧㄤˊ'],
    ['口', 'ㄎㄡˇ'], ['手', 'ㄕㄡˇ'], ['火', 'ㄏㄨㄛˇ'], ['山', 'ㄕㄢ'], ['小', 'ㄒㄧㄠˇ'], ['天', 'ㄊㄧㄢ'],
    ['雨', 'ㄩˇ'], ['不', 'ㄅㄨˋ'], ['衣', 'ㄧ'], ['土', 'ㄊㄨˇ'],
  ];

  const HANZI = '一二三十上下人入大天小口日田山土工王中木月火';
  const DIGIT_ZH = '零一二三四五六七八九';
  const DIGIT_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const WORDS = ['apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'hat', 'sun', 'cup', 'bee'];

  const categories = [
    {
      id: 'zhuyin', titleKey: 'cat.zhuyin', color: 'tomato', sample: 'ㄅ',
      items: ZHUYIN.map(([g, r]) => ({ id: 'zy-' + g, label: g, glyphs: [g], say: { text: r, lang: 'zh-TW' } })),
    },
    {
      id: 'spell', titleKey: 'cat.spell', color: 'orange', sample: 'ㄅㄚˋ',
      items: SPELL.map(([c, zy]) => ({ id: 'sp-' + c, label: zy, hint: c, glyphs: [...zy], say: { text: c, lang: 'zh-TW' } })),
    },
    {
      id: 'digit', titleKey: 'cat.digit', color: 'leaf', sample: '123',
      items: [...'0123456789'].map((d, i) => ({ id: 'dg-' + d, label: d, glyphs: [d], say: { text: DIGIT_ZH[i], lang: 'zh-TW', en: DIGIT_EN[i] } })),
    },
    {
      id: 'letter', titleKey: 'cat.letter', color: 'sky', sample: 'Aa',
      items: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((L) => ({ id: 'lt-' + L, label: L + L.toLowerCase(), glyphs: [L, L.toLowerCase()], say: { text: L, lang: 'en-US' } })),
    },
    {
      id: 'hanzi', titleKey: 'cat.hanzi', color: 'grape', sample: '一二三',
      items: [...HANZI].map((c) => ({ id: 'hz-' + c, label: c, glyphs: [c], say: { text: c, lang: 'zh-TW' } })),
    },
    {
      id: 'word', titleKey: 'cat.word', color: 'sun', sample: 'apple',
      items: WORDS.map((w) => ({ id: 'wd-' + w, label: w, glyphs: [...w], pic: w, say: { text: w, lang: 'en-US' } })),
    },
  ];

  const byId = {};
  for (const c of categories) for (const it of c.items) { it.cat = c.id; byId[it.id] = it; }

  return { CONTENT_VERSION, categories, byId };
});
