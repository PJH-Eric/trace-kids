/* path.js — 筆畫路徑解析與取樣（瀏覽器與 Node 共用）
 * 座標系：0～100 的正方形格子，y 向下。
 * 指令：M x y、L x y、Q cx cy x y、C c1x c1y c2x c2y x y、
 *       E cx cy rx ry a0 a1（以中心表示的橢圓弧，角度為度，0＝右、90＝下，由 a0 走到 a1）。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TKPath = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ARGS = { M: 2, L: 2, Q: 4, C: 6, E: 6 };

  function tokenize(d) {
    const out = [];
    const re = /([MLQCE])|(-?\d*\.?\d+)/g;
    let m;
    while ((m = re.exec(d))) out.push(m[1] || parseFloat(m[2]));
    return out;
  }

  /** 把一筆的路徑字串轉成密集折線（每單位約 1 點）。 */
  function flatten(d) {
    const t = tokenize(d);
    const pts = [];
    let i = 0, cmd = null, cx = 0, cy = 0;
    const push = (x, y) => {
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(last[0] - x, last[1] - y) > 1e-6) pts.push([x, y]);
    };
    while (i < t.length) {
      if (typeof t[i] === 'string') cmd = t[i++];
      const n = ARGS[cmd];
      if (!n) throw new Error('未知的路徑指令：' + cmd);
      const a = t.slice(i, i + n);
      if (a.length < n || a.some((v) => typeof v !== 'number')) throw new Error('路徑參數不足：' + d);
      i += n;
      if (cmd === 'M') { cx = a[0]; cy = a[1]; push(cx, cy); cmd = 'L'; continue; }
      if (cmd === 'L') {
        const len = Math.hypot(a[0] - cx, a[1] - cy);
        const steps = Math.max(1, Math.ceil(len));
        for (let s = 1; s <= steps; s++) push(cx + (a[0] - cx) * s / steps, cy + (a[1] - cy) * s / steps);
        cx = a[0]; cy = a[1];
      } else if (cmd === 'Q') {
        const est = Math.hypot(a[0] - cx, a[1] - cy) + Math.hypot(a[2] - a[0], a[3] - a[1]);
        const steps = Math.max(2, Math.ceil(est));
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, v = 1 - u;
          push(v * v * cx + 2 * v * u * a[0] + u * u * a[2], v * v * cy + 2 * v * u * a[1] + u * u * a[3]);
        }
        cx = a[2]; cy = a[3];
      } else if (cmd === 'C') {
        const est = Math.hypot(a[0] - cx, a[1] - cy) + Math.hypot(a[2] - a[0], a[3] - a[1]) + Math.hypot(a[4] - a[2], a[5] - a[3]);
        const steps = Math.max(2, Math.ceil(est));
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, v = 1 - u;
          push(v * v * v * cx + 3 * v * v * u * a[0] + 3 * v * u * u * a[2] + u * u * u * a[4],
               v * v * v * cy + 3 * v * v * u * a[1] + 3 * v * u * u * a[3] + u * u * u * a[5]);
        }
        cx = a[4]; cy = a[5];
      } else if (cmd === 'E') {
        const [ex, ey, rx, ry, a0, a1] = a;
        const sweep = (a1 - a0) * Math.PI / 180;
        const steps = Math.max(4, Math.ceil(Math.abs(sweep) * Math.max(rx, ry)));
        for (let s = 0; s <= steps; s++) {
          const th = a0 * Math.PI / 180 + sweep * s / steps;
          push(ex + rx * Math.cos(th), ey + ry * Math.sin(th));
        }
        const last = pts[pts.length - 1];
        cx = last[0]; cy = last[1];
      }
    }
    return pts;
  }

  function length(pts) {
    let s = 0;
    for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return s;
  }

  /** 沿折線等距重取樣成 n 點；單點或零長度時回傳 n 個相同點。 */
  function resample(pts, n) {
    if (!pts.length) return [];
    const total = length(pts);
    if (total < 1e-6 || n < 2) return Array.from({ length: Math.max(1, n) }, () => [pts[0][0], pts[0][1]]);
    const step = total / (n - 1);
    const out = [[pts[0][0], pts[0][1]]];
    let acc = 0, i = 1, prev = pts[0];
    while (out.length < n - 1 && i < pts.length) {
      const cur = pts[i];
      const seg = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      if (acc + seg >= step && seg > 0) {
        const r = (step - acc) / seg;
        const np = [prev[0] + (cur[0] - prev[0]) * r, prev[1] + (cur[1] - prev[1]) * r];
        out.push(np);
        prev = np; acc = 0;
      } else { acc += seg; prev = cur; i++; }
    }
    const last = pts[pts.length - 1];
    while (out.length < n) out.push([last[0], last[1]]);
    return out;
  }

  /** 點到折線的最短距離。 */
  function distToPolyline(p, pts) {
    if (pts.length === 1) return Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]);
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const L2 = dx * dx + dy * dy;
      let u = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
      u = Math.max(0, Math.min(1, u));
      const d = Math.hypot(p[0] - (a[0] + dx * u), p[1] - (a[1] + dy * u));
      if (d < best) best = d;
    }
    return best;
  }

  return { flatten, length, resample, distToPolyline };
});
