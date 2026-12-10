/* ui.js — 自訂元件：捲動區與捲軸、Modal（焦點鎖定、Esc、遮罩、返回鍵）、滑桿、開關、語言選單、提示。 */
(function (root) {
  'use strict';
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  };

  /* ---------- 捲動區：原生捲動機制＋自訂可見捲軸 ---------- */
  function scrollArea(content, cls = '') {
    const view = h('div', { class: 'sa-view', tabindex: '0' }, content);
    const thumb = h('div', { class: 'sa-thumb' });
    const bar = h('div', { class: 'sa-bar', 'aria-hidden': 'true' }, thumb);
    const wrap = h('div', { class: 'sa ' + cls }, view, bar);
    function update() {
      const { scrollHeight: sh, clientHeight: ch, scrollTop: st } = view;
      const over = sh > ch + 1;
      wrap.classList.toggle('sa-over', over);
      if (!over) return;
      const track = bar.clientHeight;
      const th = Math.max(36, track * ch / sh);
      thumb.style.height = th + 'px';
      thumb.style.transform = `translateY(${(track - th) * st / (sh - ch)}px)`;
    }
    view.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(view); ro.observe(content);
    // 拖曳滑塊
    thumb.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      thumb.setPointerCapture(e.pointerId);
      thumb.classList.add('drag');
      const y0 = e.clientY, s0 = view.scrollTop;
      const ratio = (view.scrollHeight - view.clientHeight) / Math.max(1, bar.clientHeight - thumb.offsetHeight);
      const move = (ev) => { view.scrollTop = s0 + (ev.clientY - y0) * ratio; };
      const up = () => { thumb.classList.remove('drag'); thumb.removeEventListener('pointermove', move); thumb.removeEventListener('pointerup', up); thumb.removeEventListener('pointercancel', up); };
      thumb.addEventListener('pointermove', move); thumb.addEventListener('pointerup', up); thumb.addEventListener('pointercancel', up);
    });
    // 點軌道翻頁
    bar.addEventListener('pointerdown', (e) => {
      if (e.target !== bar) return;
      const r = thumb.getBoundingClientRect();
      view.scrollBy({ top: (e.clientY < r.top ? -1 : 1) * view.clientHeight * 0.85, behavior: 'smooth' });
    });
    requestAnimationFrame(update);
    wrap.update = update;
    wrap.view = view;
    return wrap;
  }

  /* ---------- Modal ---------- */
  const stack = [];
  let lockPop = false;
  /* 設定、說明開著時，右上角語言／設定按鈕仍可使用（浮在遮罩上）；其他 Modal 鎖住整個畫面 */
  function applyInert() {
    const top = stack[stack.length - 1];
    const app = document.getElementById('app');
    const parts = ['screen', 'tb-left', 'tb-title'].map((id) => document.getElementById(id));
    app.toggleAttribute('inert', !!top && !top.keepTools);
    parts.forEach((p) => p.toggleAttribute('inert', !!top && top.keepTools));
    document.body.classList.toggle('tools-up', !!top && top.keepTools);
  }
  function focusables(el) {
    return [...el.querySelectorAll('button:not([disabled]),[tabindex]:not([tabindex="-1"]),a[href]')].filter((x) => x.offsetParent !== null);
  }
  /** 開啟 Modal。opts：{ labelledBy, onClose, cls, initial, sticky, noHistory, role, keepTools } */
  function openModal(panel, opts = {}) {
    const back = h('div', { class: 'modal-back ' + (opts.cls || '') });
    const box = h('div', { class: 'modal', role: opts.role || 'dialog', 'aria-modal': 'true', 'aria-labelledby': opts.labelledBy || null }, panel);
    back.append(box);
    document.getElementById('layer').append(back);
    const m = { back, box, ret: document.activeElement, onClose: opts.onClose, closed: false, keepTools: !!opts.keepTools };
    stack.push(m);
    applyInert();
    back.addEventListener('pointerdown', (e) => { if (e.target === back && !opts.sticky) closeModal(m); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !opts.sticky) { e.stopPropagation(); closeModal(m); }
      if (e.key === 'Tab') {
        const f = focusables(box);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    m.hist = false;
    if (!opts.noHistory) { try { history.pushState(Object.assign({}, history.state, { tkModal: stack.length }), ''); m.hist = true; } catch (e) { /* 無法寫入紀錄時只靠按鈕關閉 */ } }
    requestAnimationFrame(() => {
      back.classList.add('in');
      const first = (opts.initial && box.querySelector(opts.initial)) || focusables(box).filter((x) => !x.classList.contains('sa-view'))[0] || box;
      if (first === box) box.setAttribute('tabindex', '-1');
      first.focus({ preventScroll: true });
    });
    return m;
  }
  function finish(m) {
    if (m.closed) return;
    m.closed = true;
    const i = stack.indexOf(m);
    if (i >= 0) stack.splice(i, 1);
    m.back.remove();
    applyInert();
    if (m.ret && m.ret.isConnected) m.ret.focus({ preventScroll: true });
    if (m.onClose) m.onClose();
  }
  /** 關閉 Modal；若曾推入瀏覽紀錄，先退回該筆紀錄（讓返回鍵與按鈕行為一致）。 */
  function closeModal(m) {
    m = m || stack[stack.length - 1];
    if (!m || m.closed) return;
    if (m.hist && history.state && history.state.tkModal) { lockPop = true; m.hist = false; history.back(); }
    finish(m);
  }
  /** 給 app 的 popstate 使用：若有 Modal 開著就關掉並回傳 true。 */
  function handlePop() {
    if (lockPop) { lockPop = false; return true; }
    const m = stack[stack.length - 1];
    if (!m) return false;
    const had = m.hist;
    m.hist = false;
    finish(m);
    return had; // 沒推紀錄的 Modal（例如結算）關掉後，讓畫面跟著返回
  }
  const modalOpen = () => stack.length > 0;

  /* ---------- 開關 ---------- */
  function toggle({ checked, label, onChange, disabled }) {
    const knob = h('span', { class: 'sw-knob' });
    const el = h('button', { class: 'sw', type: 'button', role: 'switch', 'aria-checked': String(!!checked), 'aria-label': label, disabled }, knob);
    el.addEventListener('click', () => {
      const v = el.getAttribute('aria-checked') !== 'true';
      el.setAttribute('aria-checked', String(v));
      onChange(v);
    });
    el.set = (v) => el.setAttribute('aria-checked', String(!!v));
    return el;
  }

  /* ---------- 滑桿 0～1 ---------- */
  function slider({ value, label, onChange }) {
    const fill = h('span', { class: 'sl-fill' });
    const thumb = h('span', { class: 'sl-thumb' });
    const track = h('span', { class: 'sl-track' }, fill, thumb);
    const el = h('div', { class: 'sl', role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': '100' }, track);
    let v = value;
    function set(nv, emit) {
      v = Math.max(0, Math.min(1, Math.round(nv * 20) / 20));
      el.setAttribute('aria-valuenow', String(Math.round(v * 100)));
      el.setAttribute('aria-valuetext', Math.round(v * 100) + '%');
      fill.style.width = v * 100 + '%';
      thumb.style.left = v * 100 + '%';
      if (emit) onChange(v);
    }
    const fromX = (x) => { const r = track.getBoundingClientRect(); return (x - r.left) / r.width; };
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId); el.classList.add('drag'); set(fromX(e.clientX), true);
      const move = (ev) => set(fromX(ev.clientX), true);
      const up = () => { el.classList.remove('drag'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    el.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2 }[e.key];
      if (d) { e.preventDefault(); set(v + d, true); }
      if (e.key === 'Home') { e.preventDefault(); set(0, true); }
      if (e.key === 'End') { e.preventDefault(); set(1, true); }
    });
    set(v, false);
    el.set = (nv) => set(nv, false);
    el.setLabel = (l) => el.setAttribute('aria-label', l);
    return el;
  }

  /* ---------- 語言選單 ---------- */
  function langMenu({ langs, current, label, onPick }) {
    const btn = h('button', { class: 'icon-btn lang-btn', type: 'button', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' });
    const list = h('ul', { class: 'lang-list', role: 'listbox', tabindex: '-1', hidden: true });
    const wrap = h('div', { class: 'lang-wrap' }, btn, list);
    let cur = current;
    function render() {
      btn.innerHTML = TKPics.ICONS.globe + `<span class="lang-short">${langs.find((l) => l.code === cur).short}</span>`;
      btn.setAttribute('aria-label', label(cur));
      list.innerHTML = '';
      langs.forEach((l) => {
        const li = h('li', { role: 'option', id: 'lang-' + l.code, 'aria-selected': String(l.code === cur), lang: l.code, 'data-code': l.code },
          h('span', { class: 'lang-check', html: l.code === cur ? TKPics.ICONS.check : '' }), l.name);
        li.addEventListener('click', () => { pick(l.code); });
        list.append(li);
      });
    }
    let active = 0;
    function setActive(i) {
      const opts = [...list.children];
      active = (i + opts.length) % opts.length;
      opts.forEach((o, k) => o.classList.toggle('active', k === active));
      list.setAttribute('aria-activedescendant', opts[active].id);
    }
    function open() {
      list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      setActive(langs.findIndex((l) => l.code === cur));
      list.focus();
      setTimeout(() => document.addEventListener('pointerdown', outside, true));
    }
    function close(refocus = true) {
      if (list.hidden) return;
      list.hidden = true; btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (refocus) btn.focus();
    }
    function outside(e) { if (!wrap.contains(e.target)) close(false); }
    function pick(code) { close(); if (code !== cur) { cur = code; render(); onPick(code); } }
    btn.addEventListener('click', () => (list.hidden ? open() : close()));
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(langs[active].code); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    render();
    wrap.set = (code) => { cur = code; render(); };
    return wrap;
  }

  /* ---------- 提示 ---------- */
  let toastTimer = null;
  function toast(text) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  root.TKUI = { h, scrollArea, openModal, closeModal, handlePop, modalOpen, toggle, slider, langMenu, toast };
})(window);
