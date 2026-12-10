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

  /* 國字注音：小一國語常見字（依主題）。只描注音，國字為參考，所有語系都顯示正體字。 */
  const SPELL = [
    // 家人與我
    ['爸', 'ㄅㄚˋ'], ['媽', 'ㄇㄚ'], ['哥', 'ㄍㄜ'], ['姊', 'ㄐㄧㄝˇ'], ['弟', 'ㄉㄧˋ'], ['妹', 'ㄇㄟˋ'], ['爺', 'ㄧㄝˊ'], ['奶', 'ㄋㄞˇ'],
    ['我', 'ㄨㄛˇ'], ['你', 'ㄋㄧˇ'], ['他', 'ㄊㄚ'], ['好', 'ㄏㄠˇ'], ['是', 'ㄕˋ'], ['不', 'ㄅㄨˋ'], ['家', 'ㄐㄧㄚ'], ['有', 'ㄧㄡˇ'],
    // 身體
    ['人', 'ㄖㄣˊ'], ['口', 'ㄎㄡˇ'], ['手', 'ㄕㄡˇ'], ['耳', 'ㄦˇ'], ['目', 'ㄇㄨˋ'], ['頭', 'ㄊㄡˊ'], ['牙', 'ㄧㄚˊ'], ['足', 'ㄗㄨˊ'],
    // 大自然
    ['大', 'ㄉㄚˋ'], ['小', 'ㄒㄧㄠˇ'], ['上', 'ㄕㄤˋ'], ['下', 'ㄒㄧㄚˋ'], ['天', 'ㄊㄧㄢ'], ['地', 'ㄉㄧˋ'], ['日', 'ㄖˋ'], ['月', 'ㄩㄝˋ'],
    ['山', 'ㄕㄢ'], ['水', 'ㄕㄨㄟˇ'], ['火', 'ㄏㄨㄛˇ'], ['土', 'ㄊㄨˇ'], ['石', 'ㄕˊ'], ['田', 'ㄊㄧㄢˊ'], ['雨', 'ㄩˇ'], ['雲', 'ㄩㄣˊ'],
    ['風', 'ㄈㄥ'], ['花', 'ㄏㄨㄚ'], ['草', 'ㄘㄠˇ'], ['樹', 'ㄕㄨˋ'], ['果', 'ㄍㄨㄛˇ'], ['米', 'ㄇㄧˇ'],
    // 動物
    ['牛', 'ㄋㄧㄡˊ'], ['羊', 'ㄧㄤˊ'], ['馬', 'ㄇㄚˇ'], ['魚', 'ㄩˊ'], ['鳥', 'ㄋㄧㄠˇ'], ['狗', 'ㄍㄡˇ'], ['貓', 'ㄇㄠ'], ['蟲', 'ㄔㄨㄥˊ'],
    // 生活與動作
    ['衣', 'ㄧ'], ['書', 'ㄕㄨ'], ['吃', 'ㄔ'], ['喝', 'ㄏㄜ'], ['看', 'ㄎㄢˋ'], ['走', 'ㄗㄡˇ'], ['跑', 'ㄆㄠˇ'], ['笑', 'ㄒㄧㄠˋ'],
    ['唱', 'ㄔㄤˋ'], ['學', 'ㄒㄩㄝˊ'],
    // 數數
    ['一', 'ㄧ'], ['二', 'ㄦˋ'], ['三', 'ㄙㄢ'], ['四', 'ㄙˋ'], ['五', 'ㄨˇ'],
    ['六', 'ㄌㄧㄡˋ'], ['七', 'ㄑㄧ'], ['八', 'ㄅㄚ'], ['九', 'ㄐㄧㄡˇ'], ['十', 'ㄕˊ'],
    // 方向、比較與其他常用字
    ['左', 'ㄗㄨㄛˇ'], ['右', 'ㄧㄡˋ'], ['正', 'ㄓㄥˋ'], ['比', 'ㄅㄧˇ'], ['少', 'ㄕㄠˇ'],
    ['早', 'ㄗㄠˇ'], ['字', 'ㄗˋ'], ['竹', 'ㄓㄨˊ'], ['木', 'ㄇㄨˋ'], ['心', 'ㄒㄧㄣ'],
    ['子', 'ㄗˇ'], ['女', 'ㄋㄩˇ'], ['白', 'ㄅㄞˊ'], ['毛', 'ㄇㄠˊ'],
  ];

  const HANZI = '一二三四五六七八九十上下人入大天小口日目田白山石土工王中木米月火水心手牛毛子女力又立文了' +
    '不比少早正左右竹雨耳羊字';
  const DIGIT_ZH = '零一二三四五六七八九';
  const DIGIT_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const WORDS = ['apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'hat', 'sun', 'cup', 'bee',
    'ant', 'bag', 'bear', 'bed', 'bird', 'boat', 'book', 'box', 'bus', 'cake',
    'car', 'cow', 'duck', 'eye', 'fox', 'frog', 'key', 'kite', 'leaf', 'lion',
    'milk', 'moon', 'owl', 'pen', 'pig', 'sock', 'star', 'tree', 'van', 'zebra',
    'ape', 'bat', 'cap', 'chair', 'corn', 'drum', 'hand', 'lamp', 'pear', 'rain', 'shoe', 'train'];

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
