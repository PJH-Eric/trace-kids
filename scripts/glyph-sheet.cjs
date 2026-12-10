/* glyph-sheet.cjs — 筆畫校正圖：把筆畫中心線疊在標楷體（或系統字）上，輸出 PNG 供人工比對。
 * 用法：node scripts/glyph-sheet.cjs [字串] [輸出.png]；預設全部字。 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const G = require('../public/js/glyphs.js');
const P = require('../public/js/path.js');

const chars = process.argv[2] ? [...process.argv[2]] : Object.keys(G);
const out = process.argv[3] || path.join(require('os').tmpdir(), 'trace-kids-glyphs.png');
const data = chars.filter((c) => G[c]).map((c) => ({ c, grid: G[c].grid, strokes: G[c].strokes.map((d) => P.flatten(d)) }));

(async () => {
  const cols = 10, cell = 130;
  const rows = Math.ceil(data.length / cols);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: cols * cell, height: rows * cell } });
  await page.setContent('<canvas id=c></canvas><style>body{margin:0}</style>');
  await page.evaluate(({ data, cols, cell }) => {
    const cv = document.getElementById('c');
    cv.width = cols * cell; cv.height = Math.ceil(data.length / cols) * cell;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    const colors = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00897b'];
    data.forEach((g, i) => {
      const ox = (i % cols) * cell + 5, oy = Math.floor(i / cols) * cell + 5, s = (cell - 10) / 100;
      ctx.strokeStyle = '#ddd'; ctx.strokeRect(ox, oy, 100 * s, 100 * s);
      ctx.fillStyle = '#cfd8dc';
      const latin = g.grid === 'line4';
      ctx.font = (latin ? 72 * s : 80 * s) + 'px ' + (latin ? 'Arial' : '"DFKai-SB","標楷體",serif');
      ctx.textAlign = 'center'; ctx.textBaseline = latin ? 'alphabetic' : 'middle';
      ctx.fillText(g.c, ox + 50 * s, oy + (latin ? 66 : 52) * s);
      g.strokes.forEach((pts, k) => {
        ctx.strokeStyle = colors[k % colors.length]; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); pts.forEach((p, j) => (j ? ctx.lineTo : ctx.moveTo).call(ctx, ox + p[0] * s, oy + p[1] * s)); ctx.stroke();
        ctx.fillStyle = colors[k % colors.length];
        ctx.beginPath(); ctx.arc(ox + pts[0][0] * s, oy + pts[0][1] * s, 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textBaseline = 'middle';
        ctx.fillText(String(k + 1), ox + pts[0][0] * s, oy + pts[0][1] * s);
      });
    });
  }, { data, cols, cell });
  await page.locator('#c').screenshot({ path: out });
  await browser.close();
  console.log(out);
})();
