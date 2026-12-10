/* pics.js — 自繪 SVG：英文單字配圖與介面圖示（深棕粗描邊＋蠟筆平塗）。 */
(function (root) {
  'use strict';
  const INK = '#3d2f22';
  const svg = (body, vb = '0 0 100 100') =>
    `<svg viewBox="${vb}" aria-hidden="true" focusable="false" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

  const PICS = {
    apple: svg('<path d="M50 30c-10-8-34-6-34 20 0 22 16 38 26 38 4 0 6-2 8-2s4 2 8 2c10 0 26-16 26-38 0-26-24-28-34-20z" fill="#e8553f"/><path d="M50 30c0-8 2-14 6-18"/><path d="M56 22c6-8 18-8 22-4-4 8-14 10-22 4z" fill="#5aa845"/><path d="M30 46c0-6 4-10 8-11" stroke="#fff" stroke-opacity=".7"/>'),
    ball: svg('<circle cx="50" cy="52" r="34" fill="#3a8fd6"/><path d="M16 52h68" /><path d="M50 18c-14 10-14 58 0 68" /><path d="M50 18c14 10 14 58 0 68" fill="#f2c230"/>'),
    cat: svg('<path d="M24 40l-4-24 18 12h24l18-12-4 24c6 8 8 16 6 24-4 16-20 22-32 22S22 80 18 64c-2-8 0-16 6-24z" fill="#f29b30"/><circle cx="38" cy="54" r="4" fill="' + INK + '"/><circle cx="62" cy="54" r="4" fill="' + INK + '"/><path d="M46 64l4 4 4-4M50 68v4M30 64h-14M30 70l-12 4M70 64h14M70 70l12 4"/>'),
    dog: svg('<path d="M28 34c-14-4-18 14-14 26 2 6 8 6 10 2" fill="#a0673a"/><path d="M72 34c14-4 18 14 14 26-2 6-8 6-10 2" fill="#a0673a"/><path d="M28 34c4-10 40-10 44 0 6 14 4 32-4 42-8 8-28 8-36 0-8-10-10-28-4-42z" fill="#f4d6a8"/><circle cx="40" cy="50" r="4" fill="' + INK + '"/><circle cx="60" cy="50" r="4" fill="' + INK + '"/><ellipse cx="50" cy="62" rx="6" ry="4" fill="' + INK + '"/><path d="M50 66v6M44 72c4 3 8 3 12 0"/>'),
    egg: svg('<path d="M50 12c-18 0-30 30-30 48 0 18 14 28 30 28s30-10 30-28c0-18-12-48-30-48z" fill="#fff6e0"/><path d="M36 40c2-8 6-14 10-16" stroke="#e0cfa8"/>'),
    fish: svg('<path d="M16 50c14-22 44-26 62 0-18 26-48 22-62 0z" fill="#3a8fd6"/><path d="M78 50l14-14v28z" fill="#3a8fd6"/><circle cx="34" cy="46" r="4" fill="' + INK + '"/><path d="M50 36c4 8 4 20 0 28M60 40c3 6 3 14 0 20"/>'),
    hat: svg('<path d="M30 66c0-26 6-42 20-42s20 16 20 42z" fill="#8d5bc8"/><path d="M12 70c0-6 76-6 76 0s-76 8-76 0z" fill="#8d5bc8"/><path d="M31 58c10 3 28 3 38 0" stroke="#f2c230" stroke-width="7"/>'),
    sun: svg('<circle cx="50" cy="50" r="20" fill="#f2c230"/><path d="M50 10v12M50 78v12M10 50h12M78 50h12M22 22l8 8M70 70l8 8M78 22l-8 8M30 70l-8 8"/><path d="M42 54c4 4 12 4 16 0"/><circle cx="43" cy="46" r="2.5" fill="' + INK + '"/><circle cx="57" cy="46" r="2.5" fill="' + INK + '"/>'),
    cup: svg('<path d="M22 32h48l-6 50c0 4-4 6-8 6H36c-4 0-8-2-8-6z" fill="#e8553f"/><path d="M70 42c14 0 14 26-4 26" /><path d="M36 22c0-6 6-6 6-12M50 22c0-6 6-6 6-12" stroke="#b8a68e"/>'),
    bee: svg('<ellipse cx="50" cy="58" rx="26" ry="20" fill="#f2c230"/><path d="M42 39v38M56 39v38" stroke-width="7"/><path d="M40 38c-10-20-30-10-20 4 4 4 12 2 20-4zM60 38c10-20 30-10 20 4-4 4-12 2-20-4z" fill="#dff1ff"/><circle cx="30" cy="54" r="3" fill="' + INK + '"/><path d="M76 58l10 2"/>'),
  };

  const ICONS = {
    gear: svg([0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="42" y="8" width="16" height="20" rx="4" fill="#fff6e0" transform="rotate(${a} 50 50)"/>`).join('') + '<circle cx="50" cy="50" r="27" fill="#fff6e0"/><circle cx="50" cy="50" r="10"/>'),
    globe: svg('<circle cx="50" cy="50" r="34"/><path d="M16 50h68M50 16c-16 18-16 50 0 68M50 16c16 18 16 50 0 68M22 32h56M22 68h56"/>'),
    back: svg('<path d="M60 20L30 50l30 30" stroke-width="9"/>'),
    speak: svg('<path d="M18 40h14l20-16v52L32 60H18z" fill="#fff6e0"/><path d="M64 36c8 8 8 20 0 28M74 26c14 14 14 34 0 48"/>'),
    demo: svg('<path d="M30 20l46 30-46 30z" fill="#fff6e0"/>'),
    redo: svg('<path d="M74 50a24 24 0 1 1-8-18" stroke-width="7"/><path d="M70 14v20H50" stroke-width="7"/>'),
    book: svg('<path d="M16 22c12-4 24-4 34 4v58c-10-8-22-8-34-4z" fill="#fff6e0"/><path d="M84 22c-12-4-24-4-34 4v58c10-8 22-8 34-4z" fill="#fff6e0"/><circle cx="67" cy="46" r="8" fill="#e8553f"/>'),
    help: svg('<circle cx="50" cy="50" r="34"/><path d="M38 40c0-16 26-16 26 0 0 10-14 10-14 22" stroke-width="7"/><circle cx="50" cy="76" r="3" fill="' + INK + '"/>'),
    close: svg('<path d="M28 28l44 44M72 28L28 72" stroke-width="8"/>'),
    check: svg('<path d="M24 52l18 18 34-38" stroke-width="9"/>'),
  };

  /** 星星：filled＝是否已得到 */
  function star(filled) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M50 8l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 39l30-3z" fill="${filled ? '#f2c230' : '#efe6d4'}" stroke="${filled ? INK : '#cbbfa8'}" stroke-width="6" stroke-linejoin="round"/></svg>`;
  }

  root.TKPics = { PICS, ICONS, star, INK };
})(window);
