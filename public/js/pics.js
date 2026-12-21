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

    ant: svg('<ellipse cx="26" cy="58" rx="12" ry="10" fill="#7a4a2a"/><ellipse cx="50" cy="58" rx="10" ry="8" fill="#7a4a2a"/><ellipse cx="76" cy="56" rx="15" ry="12" fill="#7a4a2a"/><path d="M44 64l-8 16M52 64l2 16M58 62l10 14M22 46c-4-10-12-12-16-10M30 46c0-10 6-16 12-16"/>'),
    bag: svg('<path d="M20 38h60l-4 48H24z" fill="#e8553f"/><path d="M36 38c0-20 28-20 28 0" stroke-width="6"/><rect x="40" y="52" width="20" height="12" rx="3" fill="#f2c230"/>'),
    bear: svg('<circle cx="28" cy="28" r="11" fill="#a0673a"/><circle cx="72" cy="28" r="11" fill="#a0673a"/><circle cx="50" cy="54" r="32" fill="#a0673a"/><ellipse cx="50" cy="64" rx="13" ry="10" fill="#f4d6a8"/><circle cx="38" cy="48" r="4" fill="' + INK + '"/><circle cx="62" cy="48" r="4" fill="' + INK + '"/><ellipse cx="50" cy="60" rx="5" ry="3.5" fill="' + INK + '"/>'),
    bed: svg('<rect x="12" y="50" width="76" height="22" rx="4" fill="#3a8fd6"/><rect x="12" y="34" width="20" height="16" rx="4" fill="#fff6e0"/><path d="M12 30v56M88 50v36"/><path d="M36 50c8-10 40-10 52 0" fill="#f2c230"/>'),
    bird: svg('<path d="M18 56c0-20 18-32 36-32 12 0 22 8 26 18l12 4-12 6c-4 16-18 26-34 26-16 0-28-8-28-22z" fill="#3a8fd6"/><path d="M34 54c8 10 24 10 30-2" fill="#5fb0f0"/><circle cx="66" cy="40" r="3.5" fill="' + INK + '"/><path d="M40 82l-4 10M54 82l2 10"/>'),
    boat: svg('<path d="M12 62h76l-12 22H24z" fill="#a0673a"/><path d="M50 14v48"/><path d="M50 18l28 36H50z" fill="#fff6e0"/><path d="M48 26L26 54h22z" fill="#e8553f"/><path d="M6 90c8-4 16 4 24 0s16 4 24 0 16 4 24 0 14 4 16 2" stroke="#3a8fd6"/>'),
    book: svg('<path d="M14 24c12-4 24-4 36 4v58c-12-8-24-8-36-4z" fill="#5aa845"/><path d="M86 24c-12-4-24-4-36 4v58c12-8 24-8 36-4z" fill="#8bd06f"/><path d="M58 40c8-2 14-2 20 0M58 52c8-2 14-2 20 0"/>'),
    box: svg('<path d="M16 36l34-14 34 14v40L50 90 16 76z" fill="#d9a066"/><path d="M16 36l34 14 34-14M50 50v40"/><path d="M33 29l34 14" stroke="#b07a40"/>'),
    bus: svg('<rect x="10" y="22" width="80" height="52" rx="10" fill="#f2c230"/><rect x="18" y="32" width="18" height="16" rx="2" fill="#dff1ff"/><rect x="42" y="32" width="18" height="16" rx="2" fill="#dff1ff"/><rect x="66" y="32" width="16" height="16" rx="2" fill="#dff1ff"/><circle cx="28" cy="76" r="9" fill="' + INK + '"/><circle cx="72" cy="76" r="9" fill="' + INK + '"/>'),
    cake: svg('<path d="M18 50h64v34H18z" fill="#f7c6d4"/><path d="M18 50c6 10 10 10 16 0 6 10 10 10 16 0 6 10 10 10 16 0 6 10 10 10 16 0" fill="#fff6e0"/><path d="M50 26v20" stroke-width="5" stroke="#3a8fd6"/><path d="M50 12c-4 6-4 10 0 12 4-2 4-6 0-12z" fill="#f29b30"/>'),
    car: svg('<path d="M10 62c0-10 6-14 14-14l10-16h32l12 16c8 0 12 4 12 14v10H10z" fill="#e8553f"/><path d="M38 36h12v12H30zM56 36h8l8 12H56z" fill="#dff1ff"/><circle cx="30" cy="74" r="9" fill="' + INK + '"/><circle cx="72" cy="74" r="9" fill="' + INK + '"/>'),
    cow: svg('<path d="M26 26c-6-6-8-14-4-18M74 26c6-6 8-14 4-18" stroke-width="5"/><ellipse cx="18" cy="38" rx="10" ry="6" fill="#fff"/><ellipse cx="82" cy="38" rx="10" ry="6" fill="#fff"/><path d="M26 28c0-6 6-10 24-10s24 4 24 10v30H26z" fill="#fff"/><path d="M28 26c8-4 14 2 12 10-2 6-10 6-12 2zM62 22c6 0 10 6 8 12-6 2-12-4-8-12z" fill="' + INK + '"/><ellipse cx="50" cy="68" rx="26" ry="20" fill="#f7c6d4"/><circle cx="40" cy="68" r="4" fill="' + INK + '"/><circle cx="60" cy="68" r="4" fill="' + INK + '"/><circle cx="38" cy="44" r="4" fill="' + INK + '"/><circle cx="62" cy="44" r="4" fill="' + INK + '"/>'),
    duck: svg('<path d="M16 62c0-12 12-18 28-16 0-14 8-24 20-24s18 10 16 20c-2 6-6 8-10 10 10 2 16 10 14 20-2 12-18 18-38 18S16 80 16 62z" fill="#f2c230"/><path d="M80 38l14 4-14 6z" fill="#f29b30"/><circle cx="68" cy="34" r="3.5" fill="' + INK + '"/><path d="M32 62c8 6 22 6 28-2"/>'),
    eye: svg('<path d="M8 50c20-28 64-28 84 0-20 28-64 28-84 0z" fill="#fff"/><circle cx="50" cy="50" r="15" fill="#3a8fd6"/><circle cx="50" cy="50" r="7" fill="' + INK + '"/><circle cx="55" cy="45" r="3" fill="#fff" stroke="none"/>'),
    fox: svg('<path d="M16 18l18 22h32l18-22-4 34c-4 18-16 30-30 30S24 70 20 52z" fill="#f29b30"/><path d="M28 58c8 2 14 10 22 24 8-14 14-22 22-24-4 14-12 24-22 24S32 72 28 58z" fill="#fff"/><circle cx="38" cy="50" r="3.5" fill="' + INK + '"/><circle cx="62" cy="50" r="3.5" fill="' + INK + '"/><circle cx="50" cy="80" r="3.5" fill="' + INK + '"/>'),
    frog: svg('<circle cx="32" cy="30" r="12" fill="#5aa845"/><circle cx="68" cy="30" r="12" fill="#5aa845"/><path d="M14 56c0-18 16-26 36-26s36 8 36 26-16 30-36 30-36-12-36-30z" fill="#5aa845"/><circle cx="32" cy="30" r="5" fill="' + INK + '"/><circle cx="68" cy="30" r="5" fill="' + INK + '"/><path d="M34 62c8 8 24 8 32 0"/>'),
    key: svg('<circle cx="30" cy="40" r="18" fill="#f2c230"/><circle cx="30" cy="40" r="6" fill="#fff6e0"/><path d="M46 48l36 30M66 62l-8 10M76 70l-6 8" stroke-width="6"/>'),
    kite: svg('<path d="M50 8l30 32-30 40-30-40z" fill="#e8553f"/><path d="M50 8v72M20 40h60" stroke="#fff6e0"/><path d="M50 80c-6 6 6 8 0 14" /><path d="M44 88l-6 4 6 2zM54 92l6 2-4 4z" fill="#3a8fd6"/>'),
    leaf: svg('<path d="M18 82C14 40 44 16 86 14c0 42-24 72-68 68z" fill="#5aa845"/><path d="M18 82L70 30M40 60l-2-16M54 46l-2-14M40 60l16 2M54 46l16 2"/>'),
    lion: svg('<circle cx="50" cy="52" r="38" fill="#f29b30"/><circle cx="50" cy="54" r="24" fill="#f2c230"/><circle cx="41" cy="50" r="3.5" fill="' + INK + '"/><circle cx="59" cy="50" r="3.5" fill="' + INK + '"/><path d="M44 60l6 5 6-5zM50 65v6M43 71c4 3 10 3 14 0" fill="' + INK + '"/>'),
    milk: svg('<path d="M30 30h40v58H30z" fill="#fff"/><path d="M30 30l8-14h24l8 14z" fill="#3a8fd6"/><path d="M30 52h40v20H30z" fill="#3a8fd6"/><path d="M42 16v-6h16v6"/>'),
    moon: svg('<path d="M64 12C40 14 22 32 22 54s18 38 42 38c-18-10-26-24-26-40s8-30 26-40z" fill="#f2c230"/><circle cx="76" cy="30" r="3" fill="#f2c230"/><circle cx="82" cy="58" r="2.5" fill="#f2c230"/>'),
    owl: svg('<path d="M20 20l12 12h36l12-12v44c0 16-14 26-30 26S20 80 20 64z" fill="#a0673a"/><circle cx="36" cy="46" r="11" fill="#fff6e0"/><circle cx="64" cy="46" r="11" fill="#fff6e0"/><circle cx="36" cy="46" r="5" fill="' + INK + '"/><circle cx="64" cy="46" r="5" fill="' + INK + '"/><path d="M46 56l4 8 4-8z" fill="#f29b30"/><path d="M34 74c6 4 26 4 32 0" />'),
    pen: svg('<path d="M24 86l-4-12 52-52 12 12-52 52z" fill="#3a8fd6"/><path d="M20 74l12 12-14 4z" fill="#fff6e0"/><path d="M64 28l12 12"/>'),
    pig: svg('<path d="M22 36l4-18 18 10zM78 36l-4-18-18 10z" fill="#f7a6be"/><circle cx="50" cy="54" r="32" fill="#f7c6d4"/><ellipse cx="50" cy="62" rx="14" ry="10" fill="#f7a6be"/><circle cx="44" cy="62" r="3" fill="' + INK + '"/><circle cx="56" cy="62" r="3" fill="' + INK + '"/><circle cx="38" cy="44" r="3.5" fill="' + INK + '"/><circle cx="62" cy="44" r="3.5" fill="' + INK + '"/>'),
    sock: svg('<path d="M34 12h28v40l14 14c8 8 2 22-10 20l-20-4c-10-2-14-10-12-20z" fill="#e8553f"/><path d="M34 12h28v12H34z" fill="#fff6e0"/><path d="M34 40h28" stroke="#fff6e0" stroke-width="5"/>'),
    star: svg('<path d="M50 8l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 39l30-3z" fill="#f2c230"/><circle cx="42" cy="48" r="3" fill="' + INK + '"/><circle cx="58" cy="48" r="3" fill="' + INK + '"/><path d="M44 58c4 3 8 3 12 0"/>'),
    tree: svg('<path d="M44 66h12v24H44z" fill="#a0673a"/><circle cx="50" cy="38" r="26" fill="#5aa845"/><circle cx="30" cy="54" r="16" fill="#5aa845"/><circle cx="70" cy="54" r="16" fill="#5aa845"/><circle cx="40" cy="36" r="4" fill="#e8553f"/><circle cx="62" cy="48" r="4" fill="#e8553f"/>'),
    van: svg('<path d="M8 32c0-6 4-10 10-10h46l20 20c6 0 8 4 8 10v18H8z" fill="#5aa845"/><path d="M64 26l14 16H64z" fill="#dff1ff"/><rect x="16" y="30" width="38" height="14" rx="2" fill="#dff1ff"/><circle cx="26" cy="72" r="9" fill="' + INK + '"/><circle cx="72" cy="72" r="9" fill="' + INK + '"/>'),
    zebra: svg('<path d="M30 14l6 18M70 14l-6 18" stroke-width="5"/><path d="M50 22c-16 0-24 10-24 26 0 14 4 24 8 32 4 8 10 12 16 12s12-4 16-12c4-8 8-18 8-32 0-16-8-26-24-26z" fill="#fff"/><path d="M28 38h12M28 50h14M30 62h12M72 38H60M72 50H58M70 62H58M44 24l6 10 6-10" stroke-width="5"/><path d="M36 74c0-6 6-8 14-8s14 2 14 8c0 10-6 16-14 16s-14-6-14-16z" fill="#6b5a46"/><circle cx="44" cy="76" r="2.5" fill="#fff" stroke="none"/><circle cx="56" cy="76" r="2.5" fill="#fff" stroke="none"/><circle cx="40" cy="46" r="3.5" fill="' + INK + '"/><circle cx="60" cy="46" r="3.5" fill="' + INK + '"/>'),
    ape: svg(`
      <circle cx="20" cy="51" r="11" fill="#a0673a"/><circle cx="80" cy="51" r="11" fill="#a0673a"/>
      <path d="M22 53c0-19 12-31 28-31 18 0 28 12 28 31 0 20-10 30-28 30S22 73 22 53z" fill="#a0673a"/>
      <path d="M30 56c-4-18 10-25 20-14 10-11 24-4 20 14 9 16-4 20-20 20S21 72 30 56z" fill="#f4d6a8"/>
      <circle cx="40" cy="52" r="2.5" fill="${INK}"/><circle cx="60" cy="52" r="2.5" fill="${INK}"/>
      <path d="M43 64q7 6 14 0"/>`),
    bat: svg(`
      <path d="M40 48C30 35 18 31 8 35l4 28q13-9 21 7 7-7 17 6 10-13 17-6 8-16 21-7l4-28c-10-4-22 0-32 13z" fill="#8d5bc8"/>
      <path d="M38 49v-9l8 7h8l8-7v9c4 12-1 21-12 21S34 61 38 49z" fill="#b698df"/>
      <path d="M44 56h1m10 0h1" stroke-width="5"/>`),
    cap: svg(`
      <path d="M17 60c0-26 14-39 35-39 17 0 28 15 28 39l-19 10-44-4z" fill="#3a8fd6"/>
      <path d="M54 22c-11 8-15 21-14 36M47 21v-4"/>
      <path d="M17 61c18 2 40 2 63-1l11 6c0 12-33 18-58 12z" fill="#5fb0f0"/>`),
    chair: svg(`
      <path d="M29 53V14h37v40" fill="#f2c230"/><path d="M30 65l-5 24m43-24 5 24" stroke-width="6"/>
      <rect x="20" y="50" width="60" height="16" rx="5" fill="#a0673a"/><path d="M38 27h19" stroke="#fff6e0"/>`),
    corn: svg(`
      <ellipse cx="51" cy="43" rx="21" ry="32" fill="#f2c230"/>
      <path d="M42 18v40m10-45v49m10-44v39M33 28h36M31 39h40M32 50h38" stroke="#bf7628" stroke-width="2.5"/>
      <path d="M50 89C25 84 19 58 19 42c20 8 24 23 31 30 5-13 13-27 31-36-2 29-14 45-31 53z" fill="#5aa845"/>`),
    drum: svg(`
      <path d="M20 45v29c0 20 60 20 60 0V45z" fill="#e8553f"/>
      <path d="M22 55l14 29 14-24 14 24 14-29" stroke="#f2c230" stroke-width="5"/>
      <ellipse cx="50" cy="45" rx="30" ry="12" fill="#fff6e0"/>
      <path d="M24 15l30 25m23-27L60 35" stroke="#a0673a" stroke-width="5"/><circle cx="54" cy="40" r="4" fill="#a0673a"/>`),
    hand: svg(`
      <path d="M35 87c0-10-4-15-11-21L13 54c-5-7 3-13 9-7l11 9V26c0-7 9-7 9 0v18V18c0-7 10-7 10 0v23V21c0-7 10-7 10 0v23V29c0-7 10-7 10 0v34c0 12-9 16-9 24z" fill="#f4d6a8"/>
      <path d="M33 56q12 0 15 12" stroke="#a0673a"/>`),
    lamp: svg(`
      <path d="M50 44v37" stroke-width="7"/><ellipse cx="50" cy="83" rx="23" ry="6" fill="#3a8fd6"/>
      <path d="M32 17h36l13 33H19z" fill="#f2c230"/><path d="M67 51v14"/><circle cx="67" cy="67" r="3" fill="#a0673a"/>`),
    pear: svg(`
      <path d="M50 27c-15 0-14 13-22 25-15 23-4 37 22 37s37-14 22-37c-8-12-7-25-22-25z" fill="#b7ca4d"/>
      <path d="M50 27q0-9 8-17"/><path d="M54 22q9-14 23-7-7 12-23 7z" fill="#5aa845"/>
      <path d="M37 58q-6 8-4 14" stroke="#fff6e0"/>`),
    rain: svg(`
      <path d="M24 53c-15 0-16-21 1-23 2-15 25-21 35-7 12-4 23 3 23 13 12 4 9 17-3 17z" fill="#dff1ff"/>
      <path d="M33 65l-7 11m25-9-7 12m25-15-7 11m17 2-7 11m-21-4-4 7" stroke="#3a8fd6" stroke-width="5"/>`),
    shoe: svg(`
      <path d="M19 32h21c1 11 9 19 22 22l16 3c10 2 13 7 12 15H12z" fill="#8d5bc8"/>
      <path d="M12 72h78v9H12z" fill="#fff6e0"/><path d="M45 44l-9 7m16-1-9 8m17-3-8 7" stroke="#fff6e0"/>`),
    train: svg(`
      <path d="M17 46h44v25H17z" fill="#e8553f"/><path d="M56 32h30v39H56z" fill="#3a8fd6"/>
      <path d="M53 32h36M22 44V32h12v12M12 71h78" stroke-width="5"/>
      <rect x="64" y="40" width="14" height="13" rx="2" fill="#dff1ff"/>
      <circle cx="28" cy="73" r="9" fill="#f2c230"/><circle cx="68" cy="73" r="11" fill="#f2c230"/>
      <path d="M27 23q-10-2-7-11" stroke="#91a5b1"/>`),
  };

  const ICONS = {
    gear: svg([0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="42" y="8" width="16" height="20" rx="4" fill="#fff6e0" transform="rotate(${a} 50 50)"/>`).join('') + '<circle cx="50" cy="50" r="27" fill="#fff6e0"/><circle cx="50" cy="50" r="10"/>'),
    globe: svg('<circle cx="50" cy="50" r="34"/><path d="M16 50h68M50 16c-16 18-16 50 0 68M50 16c16 18 16 50 0 68M22 32h56M22 68h56"/>'),
    back: svg('<path d="M60 20L30 50l30 30" stroke-width="9"/>'),
    heart: svg('<path d="M50 83C40 74 15 55 15 34c0-20 25-28 35-9 10-19 35-11 35 9 0 21-25 40-35 49z" fill="#f5a197"/>'),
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
