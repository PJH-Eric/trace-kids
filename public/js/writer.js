/* writer.js — 描寫畫布：畫格子、淡字、目前筆畫的起點／箭頭／提示星星、示範動畫與手寫輸入。
 * 版面由 TKLayout 決定：single＝一次一個字佔滿格子；spell／word＝所有字同時在畫面上，各自一個格子。
 * 座標：畫布用「版面單位」（layout.w × layout.h）；筆畫與判定用各格子的 0～100 單位。 */
(function (root) {
  'use strict';
  const P = root.TKPath;
  const COLORS = { tomato: '#e8553f', orange: '#ef8a1c', leaf: '#4f9e3c', sky: '#2f84cf', grape: '#8d5bc8', sun: '#e0a800' };
  const GHOST = '#e9dec7', GUIDE = '#b9a37c', START = '#3f9a3a', HALO = '#fff1b8', BAD = '#e8553f';
  const MIN_TOL_PX = 22; // 判定容許值換算成螢幕至少這麼多像素
  /* 指示用的小手：食指指尖在原點、朝上，約 30 單位高 */
  const HAND = typeof Path2D !== 'undefined' ? new Path2D('M -3 3 A 3 3 0 0 1 3 3 L 3 11 C 5 9.5 8 10 8.5 12 C 10.5 10.8 13 11.6 13.3 13.8 C 15.5 13 17.5 14.4 17.5 16.8 L 17.5 22 C 17.5 27 13.5 30 8.5 30 L 4 30 C 0 30 -2.5 27.5 -4.5 24.5 L -9 17.5 C -10.2 15.6 -8 13.6 -6.2 15 L -3 18 Z') : null;
  const HAND_LINES = typeof Path2D !== 'undefined' ? new Path2D('M 3 11 L 3 15.5 M 8.5 12 L 8.5 16 M 13.3 13.8 L 13.3 17 M -3 3.5 C -1 4.6 1 4.6 3 3.5') : null;

  function create(host, opts) {
    const canvas = document.createElement('canvas');
    canvas.className = 'writer-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    const sheetEl = document.createElement('div');
    sheetEl.className = 'sheet';
    sheetEl.append(canvas);
    host.append(sheetEl);
    const ctx = canvas.getContext('2d');
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const variants = opts.variants || [TKLayout.single()];
    let L = variants[0], k = 0, dpr = 1;
    let session = null, color = COLORS[opts.color] || COLORS.sky;
    let ink = null, pointerId = null;
    let fail = null;          // { pts（版面單位）, w, t0 }
    let flash = null;         // { t0, gi, strokes }
    let sparkles = [];        // 版面單位
    let demo = null;          // { gi, k, from, t0, strokes }
    let locked = false;
    let raf = 0, alive = true;
    const t0 = performance.now();
    const multi = () => L.kind !== 'single';

    function resize() {
      const r0 = host.getBoundingClientRect();
      if (r0.width < 10 || r0.height < 10) return;
      const r = { width: r0.width - 8, height: Math.max(1, r0.height - 14) }; // 留給外框陰影與紙膠帶
      const pick = TKLayout.choose(variants, r.width, r.height);
      dpr = Math.min(3, root.devicePixelRatio || 1);
      const w = Math.floor(pick.layout.w * pick.k), h = Math.floor(pick.layout.h * pick.k);
      if (pick.layout === L && Math.abs(pick.k - k) < 1e-6 && canvas.width === Math.round(w * dpr)) return;
      L = pick.layout; k = pick.k;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.dataset.layout = L.kind + (L.rows ? '-' + L.rows : '');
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
    function crayon(pts, w, c, alpha = 1) {
      line(pts, w, c, alpha);
      ctx.save();
      ctx.translate(0.6, -0.5); line(pts, w * 0.55, '#ffffff', 0.18 * alpha);
      ctx.translate(-1.1, 0.9); line(pts, w * 0.35, c, 0.5 * alpha);
      ctx.restore();
    }
    const dash = (a) => ctx.setLineDash(a);
    function hline(x0, x1, y, c, w, d) { dash(d || []); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); dash([]); }
    function vline(x, y0, y1, c, w, d) { dash(d || []); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); dash([]); }
    function line4(x0, x1, y0) {
      [14, 38, 66, 88].forEach((y, i) => hline(x0, x1, y0 + y, i === 2 ? '#e58f80' : '#9cc3e4', i === 2 ? 0.9 : 0.6, i === 1 ? [2.5, 2.5] : null));
    }
    function tian(x, y, s, diag = true) {
      ctx.strokeStyle = '#e58f80'; ctx.lineWidth = 1.2; ctx.strokeRect(x + s * 0.02, y + s * 0.02, s * 0.96, s * 0.96);
      vline(x + s / 2, y + s * 0.02, y + s * 0.98, '#e58f80', 0.6, [2.5, 2.5]);
      hline(x + s * 0.02, x + s * 0.98, y + s / 2, '#e58f80', 0.6, [2.5, 2.5]);
      if (diag) {
        ctx.globalAlpha = 0.5; dash([2.5, 2.5]); ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(x + s * 0.02, y + s * 0.02); ctx.lineTo(x + s * 0.98, y + s * 0.98);
        ctx.moveTo(x + s * 0.98, y + s * 0.02); ctx.lineTo(x + s * 0.02, y + s * 0.98); ctx.stroke();
        dash([]); ctx.globalAlpha = 1;
      }
    }
    function background() {
      ctx.fillStyle = '#fffdf7';
      ctx.fillRect(0, 0, L.w, L.h);
      if (L.kind === 'single') {
        const g = session && TKGlyphs[session.glyph];
        if (g && g.grid === 'line4') line4(3, 97, 0); else tian(0, 0, 100);
      } else if (L.kind === 'word') {
        for (let r = 0; r < L.rows; r++) line4(3, L.w - 3, r * 100);
      } else if (L.kind === 'spell') {
        const b = L.charBox;
        tian(b.x, b.y, b.s, false);
        ctx.fillStyle = '#3d2f22';
        ctx.font = `${b.s * 0.78}px "DFKai-SB","BiauKai","標楷體","Kaiti TC","STKaiti","KaiTi",serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(L.hint, b.x + b.s / 2, b.y + b.s / 2 + b.s * 0.03);
        const c = L.column;
        ctx.strokeStyle = '#e58f80'; ctx.lineWidth = 1.2; ctx.strokeRect(c.x, c.y, c.w, c.h);
        for (let i = 1; i < c.n; i++) hline(c.x, c.x + c.w, c.y + i * c.w, '#e58f80', 0.8);
        // 聲調區淡淡的框
        const tone = L.slots.find((s) => s.tone);
        if (tone) { ctx.strokeStyle = '#f0c3bb'; ctx.lineWidth = 0.6; dash([2, 2]); ctx.strokeRect(tone.x, tone.y, tone.s, tone.s); dash([]); }
      }
    }
    function pointAt(pts, frac) {
      const total = P.length(pts);
      const want = total * Math.max(0, Math.min(1, frac));
      let acc = 0;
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
    /** 在 (x,y) 畫小手，指尖對準該點；sc 為大小倍率。 */
    function hand(x, y, sc, alpha = 1) {
      if (!HAND) return;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(61,47,34,.18)'; ctx.translate(1.2, 1.6); ctx.fill(HAND); ctx.translate(-1.2, -1.6);
      ctx.fillStyle = '#ffe9cf'; ctx.fill(HAND);
      ctx.strokeStyle = '#3d2f22'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke(HAND);
      ctx.lineWidth = 0.8; ctx.stroke(HAND_LINES);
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

    /* ---------- 格子 ---------- */
    const glyphAt = (i) => (multi() ? session.glyphs[i] : session.glyph);
    const strokesAt = (i) => (multi() ? TKTrace.strokesOf(session.glyphs[i]) : session.strokes);
    const slotAt = (i) => (multi() ? L.slot(i) : { x: 0, y: 0, s: 100 });
    function inSlot(i, fn) {
      const s = slotAt(i);
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.s / 100, s.s / 100); fn(); ctx.restore();
    }
    const toSheet = (i, p) => { const s = slotAt(i); return [s.x + p[0] * s.s / 100, s.y + p[1] * s.s / 100]; };
    const toSlot = (i, p) => { const s = slotAt(i); return [(p[0] - s.x) * 100 / s.s, (p[1] - s.y) * 100 / s.s]; };
    const curGi = () => (multi() ? session.gi : 0);

    function drawGlyph(i, now) {
      const glyph = glyphAt(i);
      const strokes = strokesAt(i);
      const isCur = !multi() || i === session.gi;
      const doneN = session.done || (multi() && i < session.gi) ? strokes.length : isCur ? session.si : 0;
      // 在折筆或筆畫靠得較近的符號上縮小標記，讓筆形看得清楚。
      const { compactGuide, guideWidth = 13 } = TKGlyphs[glyph];
      const gs = Math.min(2.4, 100 / slotAt(i).s) * (compactGuide ? 0.82 : 1);
      inSlot(i, () => {
        strokes.forEach((s) => line(s, compactGuide ? 7.5 : 9, GHOST));
        for (let j = 0; j < doneN; j++) crayon(strokes[j], 7.5, color);
        if (flash && flash.gi === i) {
          const f = (now - flash.t0) / 650;
          if (f < 1) flash.strokes.forEach((s) => line(s, 7.5 + 7 * (1 - f), '#ffe066', 0.6 * (1 - f)));
        }
        const cur = isCur && !session.done && !locked && !demo ? strokes[session.si] : null;
        if (!cur) return;
        const len = P.length(cur);
        line(cur, guideWidth * Math.sqrt(gs), HALO);
        dash([2.6 * gs, 2.6 * gs]); line(cur, 1.4 * gs, GUIDE); dash([]);
        // 拉開 9 的圈尾與折筆符號的方向箭頭。
        const spacing = glyph === '9' ? 50 : compactGuide ? 31 : 26;
        const step = spacing * Math.max(1, gs * 0.7);
        if (len > 14) {
          for (let d = step; d < len - 10; d += step) { const p = pointAt(cur, d / len); chevron(p.x, p.y, p.a, 2.2 * gs, GUIDE); }
          const e = pointAt(cur, 1); chevron(e.x, e.y, e.a, 3.4 * gs, '#a3824a');
        }
        ctx.beginPath(); ctx.arc(cur[0][0], cur[0][1], 5.2 * gs, 0, Math.PI * 2);
        ctx.fillStyle = START; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2 * gs; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `bold ${6 * gs}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(session.si + 1), cur[0][0], cur[0][1] + 0.3 * gs);
        // 小手：沿著筆畫移動示範方向；減少動態時停在起點
        if (opts.hints() && !ink) {
          const hs = 0.75 * gs;
          if (reduce || len <= 6) hand(cur[0][0], cur[0][1], hs);
          else {
            const cyc = ((now - t0) % 3000) / 2200;
            const p = pointAt(cur, Math.min(1, cyc));
            hand(p.x, p.y, hs, cyc > 1 ? Math.max(0, 1 - (cyc - 1) * 3) : 1);
          }
        }
      });
    }

    /* ---------- 主繪圖 ---------- */
    function draw(now = performance.now()) {
      if (!k) return;
      ctx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      background();
      if (!session) return;
      if (flash && now - flash.t0 > 650) flash = null;
      if (multi()) session.glyphs.forEach((g, i) => drawGlyph(i, now));
      else drawGlyph(0, now);

      if (demo) {
        const s = demo.strokes[demo.k];
        const dur = Math.max(500, P.length(s) * 14);
        const f = Math.min(1, (now - demo.t0) / dur);
        const dgs = Math.min(2.4, 100 / slotAt(demo.gi).s);
        inSlot(demo.gi, () => {
          for (let j = demo.from; j < demo.k; j++) crayon(demo.strokes[j], 7.5, color, 0.75);
          crayon(partial(s, f), 7.5, color, 0.75);
          const p = pointAt(s, f);
          hand(p.x, p.y, 0.75 * dgs);
        });
        if (f >= 1) {
          if (demo.k + 1 < demo.strokes.length) { demo.k++; demo.t0 = now + 180; }
          else if (now - demo.t0 > dur + 500) { demo = null; locked = false; opts.onDemoEnd && opts.onDemoEnd(); }
        }
      }

      if (fail) {
        const f = (now - fail.t0) / 450;
        if (f < 1) line(fail.pts, fail.w, BAD, 0.8 * (1 - f)); else fail = null;
      }
      if (ink) crayon(ink, inkW(), color);

      sparkles = sparkles.filter((sp) => {
        const f = (now - sp.t0) / 700;
        if (f >= 1) return false;
        starShape(sp.x + sp.vx * f, sp.y + sp.vy * f, sp.r * (1 - f * 0.6), '#ffd23f');
        return true;
      });
    }
    const inkW = () => 7 * slotAt(curGi()).s / 100;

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
      return [(e.clientX - r.left) / r.width * L.w, (e.clientY - r.top) / r.height * L.h];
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
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.4) ink.push(p);
      }
    });
    function end(e, cancel) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      const pts = ink; ink = null;
      if (cancel || !pts || !session) return;
      const gi = curGi(), slot = slotAt(gi);
      // 格子在螢幕上很小時放寬判定：容許值換算後至少 MIN_TOL_PX 像素
      const tolPx = TKTrace.CFG.tol * slot.s / 100 * k;
      const res = session.submit(pts.map((p) => toSlot(gi, p)), MIN_TOL_PX / Math.max(1, tolPx));
      if (res.ignored) return;
      if (res.ok) {
        const endP = pts[pts.length - 1];
        const r = 2.6 * slot.s / 100, v = 12 * slot.s / 100;
        if (!reduce) for (let i = 0; i < 6; i++) sparkles.push({ x: endP[0], y: endP[1], vx: Math.cos(i) * v, vy: Math.sin(i) * v, r, t0: performance.now() });
      } else {
        fail = { pts, w: inkW(), t0: performance.now() };
      }
      opts.onResult(res);
    }
    canvas.addEventListener('pointerup', (e) => end(e, false));
    canvas.addEventListener('pointercancel', (e) => end(e, true));
    canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === pointerId) end(e, false); });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    return {
      canvas,
      get multi() { return multi(); },
      setSession(s) { session = s; ink = null; fail = null; demo = null; locked = false; resize(); draw(); },
      setColor(c) { color = COLORS[c] || color; },
      /** 某個字寫完的光暈；hold 毫秒內鎖住輸入。gi 省略時為畫面上目前的字。 */
      celebrate(strokes, hold, then, gi) {
        flash = { t0: performance.now(), strokes, gi: gi == null ? curGi() : (multi() ? gi : 0) };
        locked = true;
        setTimeout(() => { if (!alive) return; locked = false; then && then(); }, hold);
      },
      lock(v) { locked = v; },
      demo() {
        if (!session || session.done || demo) return false;
        ink = null; pointerId = null;
        locked = true;
        demo = { gi: curGi(), k: session.si, from: session.si, t0: performance.now() + 150, strokes: session.strokes };
        return true;
      },
      /** 目前這一筆在螢幕上的位置（測試與無障礙用）：回傳 client 座標的點列。 */
      targetClientPoints(n = 24) {
        if (!session || session.done) return null;
        const r = canvas.getBoundingClientRect(), gi = curGi();
        return P.resample(session.target, n).map((p) => { const q = toSheet(gi, p); return [r.left + q[0] / L.w * r.width, r.top + q[1] / L.h * r.height]; });
      },
      /** 目前這個字每個格子單位在螢幕上的像素數。 */
      unitPx() { return k * slotAt(session ? curGi() : 0).s / 100; },
      get demoing() { return !!demo; },
      get busy() { return locked || !!demo; },
      resize,
      destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); },
    };
  }

  root.TKWriter = { create, COLORS };
})(window);
