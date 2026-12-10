/* writer.js — 描寫畫布：畫格子、淡字、目前筆畫的起點／箭頭／提示星星、示範動畫與手寫輸入。
 * 判定交給 TKTrace 的 session；這裡只負責畫面與指標輸入。 */
(function (root) {
  'use strict';
  const P = root.TKPath;
  const COLORS = { tomato: '#e8553f', orange: '#ef8a1c', leaf: '#4f9e3c', sky: '#2f84cf', grape: '#8d5bc8', sun: '#e0a800' };
  const GHOST = '#e9dec7', GUIDE = '#b9a37c', START = '#3f9a3a', HALO = '#fff1b8', BAD = '#e8553f';

  function create(host, opts) {
    const canvas = document.createElement('canvas');
    canvas.className = 'writer-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    host.append(canvas);
    const ctx = canvas.getContext('2d');
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let session = null, color = COLORS[opts.color] || COLORS.sky;
    let size = 0, dpr = 1;
    let ink = null, pointerId = null;
    let fail = null;          // { pts, t0 }
    let flash = null;         // { t0, glyph strokes } 整字完成的光暈
    let sparkles = [];
    let demo = null;          // { k, t0, strokes, from }
    let locked = false;       // 轉場、示範、完成時不接受輸入
    let raf = 0, alive = true;
    const t0 = performance.now();

    function resize() {
      const r = host.getBoundingClientRect();
      const s = Math.floor(Math.max(120, Math.min(r.width, r.height)));
      dpr = Math.min(3, root.devicePixelRatio || 1);
      if (s === size && canvas.width === Math.round(s * dpr)) return;
      size = s;
      canvas.style.width = canvas.style.height = s + 'px';
      canvas.width = canvas.height = Math.round(s * dpr);
      draw();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    /* ---------- 繪圖工具 ---------- */
    function path(pts) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.01, pts[0][1]);
    }
    function line(pts, w, c, alpha = 1) {
      ctx.globalAlpha = alpha; ctx.strokeStyle = c; ctx.lineWidth = w;
      path(pts); ctx.stroke(); ctx.globalAlpha = 1;
    }
    /* 蠟筆質感：主線＋兩條微偏的細線 */
    function crayon(pts, w, c, alpha = 1) {
      line(pts, w, c, alpha);
      ctx.save();
      ctx.translate(0.6, -0.5); line(pts, w * 0.55, '#ffffff', 0.18 * alpha);
      ctx.translate(-1.1, 0.9); line(pts, w * 0.35, c, 0.5 * alpha);
      ctx.restore();
    }
    function grid(kind) {
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(0, 0, 100, 100);
      if (kind === 'line4') {
        const ys = [14, 38, 66, 88];
        ys.forEach((y, i) => {
          ctx.setLineDash(i === 1 ? [2.5, 2.5] : []);
          ctx.strokeStyle = i === 2 ? '#e58f80' : '#9cc3e4';
          ctx.lineWidth = i === 2 ? 0.9 : 0.6;
          ctx.beginPath(); ctx.moveTo(3, y); ctx.lineTo(97, y); ctx.stroke();
        });
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = '#e58f80'; ctx.lineWidth = 1.2;
        ctx.strokeRect(2, 2, 96, 96);
        ctx.setLineDash([2.5, 2.5]); ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(50, 2); ctx.lineTo(50, 98); ctx.moveTo(2, 50); ctx.lineTo(98, 50); ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(98, 98); ctx.moveTo(98, 2); ctx.lineTo(2, 98); ctx.stroke();
        ctx.globalAlpha = 1; ctx.setLineDash([]);
      }
    }
    function pointAt(pts, frac) {
      const total = P.length(pts);
      let want = total * Math.max(0, Math.min(1, frac)), acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + seg >= want && seg > 0) {
          const r = (want - acc) / seg;
          return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * r, y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * r, a: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) };
        }
        acc += seg;
      }
      const n = pts.length;
      const a = n > 1 ? Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]) : 0;
      return { x: pts[n - 1][0], y: pts[n - 1][1], a };
    }
    function partial(pts, frac) {
      const total = P.length(pts), want = total * frac;
      const out = [pts[0]];
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + seg > want) { const p = pointAt(pts, frac); out.push([p.x, p.y]); return out; }
        acc += seg; out.push(pts[i]);
      }
      return out;
    }
    function chevron(x, y, a, s, c) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.strokeStyle = c; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.9); ctx.lineTo(0, 0); ctx.lineTo(-s, s * 0.9); ctx.stroke();
      ctx.restore();
    }
    function starShape(x, y, r, fill) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r, th = -Math.PI / 2 + i * Math.PI / 5;
        ctx.lineTo(x + rr * Math.cos(th), y + rr * Math.sin(th));
      }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = '#3d2f22'; ctx.lineWidth = 0.8; ctx.stroke();
    }

    /* ---------- 主繪圖 ---------- */
    function draw(now = performance.now()) {
      if (!size) return;
      ctx.setTransform(size * dpr / 100, 0, 0, size * dpr / 100, 0, 0);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (!session) { grid('tian'); return; }
      const g = session.glyph;
      grid(TKGlyphs[g].grid);
      const strokes = session.strokes;
      const doneN = session.done ? strokes.length : session.si;

      strokes.forEach((s) => line(s, 9, GHOST));
      for (let k = 0; k < doneN; k++) crayon(strokes[k], 7.5, color);

      if (flash) {
        const f = (now - flash.t0) / 650;
        if (f < 1) flash.strokes.forEach((s) => line(s, 7.5 + 7 * (1 - f), '#ffe066', 0.6 * (1 - f)));
        else flash = null;
      }

      const cur = !session.done && !locked ? strokes[session.si] : null;
      if (cur && !demo) {
        const len = P.length(cur);
        line(cur, 13, HALO);
        ctx.setLineDash([2.6, 2.6]); line(cur, 1.4, GUIDE); ctx.setLineDash([]);
        if (len > 14) {
          for (let d = 26; d < len - 10; d += 26) { const p = pointAt(cur, d / len); chevron(p.x, p.y, p.a, 2.2, GUIDE); }
          const e = pointAt(cur, 1); chevron(e.x, e.y, e.a, 3.4, '#a3824a');
        }
        // 起點
        ctx.beginPath(); ctx.arc(cur[0][0], cur[0][1], 5.2, 0, Math.PI * 2);
        ctx.fillStyle = START; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 6px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(session.si + 1), cur[0][0], cur[0][1] + 0.3);
        // 提示星星
        if (opts.hints() && !ink && !reduce && len > 6) {
          const cyc = ((now - t0) % 2800) / 2000;
          if (cyc <= 1) { const p = pointAt(cur, cyc); starShape(p.x, p.y, 3.4, '#ffd23f'); }
        }
      }

      if (demo) {
        const k = demo.k, s = demo.strokes[k];
        const f = Math.min(1, (now - demo.t0) / Math.max(500, P.length(s) * 14));
        const part = partial(s, f);
        crayon(part, 7.5, color, 0.75);
        const p = pointAt(s, f);
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2); ctx.fillStyle = '#3d2f22'; ctx.fill();
        for (let j = demo.from; j < k; j++) crayon(demo.strokes[j], 7.5, color, 0.75);
        if (f >= 1) {
          if (k + 1 < demo.strokes.length) { demo.k++; demo.t0 = now + 180; }
          else if (now - demo.t0 > Math.max(500, P.length(s) * 14) + 500) { demo = null; locked = false; opts.onDemoEnd && opts.onDemoEnd(); }
        }
      }

      if (fail) {
        const f = (now - fail.t0) / 450;
        if (f < 1) line(fail.pts, 7, BAD, 0.8 * (1 - f)); else fail = null;
      }
      if (ink) crayon(ink, 7, color);

      sparkles = sparkles.filter((sp) => {
        const f = (now - sp.t0) / 700;
        if (f >= 1) return false;
        starShape(sp.x + sp.vx * f, sp.y + sp.vy * f, 2.6 * (1 - f * 0.6), '#ffd23f');
        return true;
      });
    }

    function loop(now) {
      if (!alive) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    function onVis() {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (alive && !raf) raf = requestAnimationFrame(loop);
    }
    document.addEventListener('visibilitychange', onVis);

    /* ---------- 輸入 ---------- */
    function toUnits(e) {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100];
    }
    canvas.addEventListener('pointerdown', (e) => {
      if (pointerId !== null || locked || !session || session.done) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pointerId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      ink = [toUnits(e)];
      opts.onStart && opts.onStart();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId || !ink) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const p = toUnits(ev), last = ink[ink.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.5) ink.push(p);
      }
    });
    function end(e, cancel) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      const pts = ink; ink = null;
      if (cancel || !pts || !session) return;
      const res = session.submit(pts);
      if (res.ignored) return;
      if (res.ok) {
        const s = res.itemDone || res.glyphDone ? null : session.strokes[session.si - 1];
        const endP = (s || pts)[(s || pts).length - 1];
        if (!reduce) for (let i = 0; i < 6; i++) sparkles.push({ x: endP[0], y: endP[1], vx: Math.cos(i) * 12, vy: Math.sin(i) * 12, t0: performance.now() });
      } else {
        fail = { pts, t0: performance.now() };
      }
      opts.onResult(res);
    }
    canvas.addEventListener('pointerup', (e) => end(e, false));
    canvas.addEventListener('pointercancel', (e) => end(e, true));
    canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === pointerId) end(e, false); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    return {
      canvas,
      setSession(s) { session = s; ink = null; fail = null; demo = null; locked = false; draw(); },
      setColor(c) { color = COLORS[c] || color; },
      /** 整個字寫完時的光暈；hold 毫秒內鎖住輸入。 */
      celebrate(strokes, hold, then) {
        flash = { t0: performance.now(), strokes };
        locked = true;
        setTimeout(() => { if (!alive) return; locked = false; then && then(); }, hold);
      },
      lock(v) { locked = v; },
      /** 從目前這一筆開始示範到這個字寫完。 */
      demo() {
        if (!session || session.done || demo) return false;
        ink = null; pointerId = null;
        locked = true;
        demo = { k: session.si, from: session.si, t0: performance.now() + 150, strokes: session.strokes };
        return true;
      },
      get demoing() { return !!demo; },
      get busy() { return locked || !!demo; },
      resize,
      destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); },
    };
  }

  root.TKWriter = { create, COLORS };
})(window);
