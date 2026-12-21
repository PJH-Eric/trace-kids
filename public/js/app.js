/* app.js — 畫面流程：首頁 → 分類列表 → 描寫 → 完成；貼紙簿、設定、怎麼玩。 */
(function () {
  'use strict';
  const { h, scrollArea, openModal, closeModal, toggle, slider, langMenu, toast } = TKUI;
  const { ICONS, PICS, star } = TKPics;
  const C = TKContent;
  const store = TKStore.create(safeStorage());

  function safeStorage() {
    try { const s = window.localStorage; s.getItem('x'); return s; }
    catch (e) { return { getItem() { throw e; }, setItem() { throw e; } }; }
  }

  /* ---------- 語系 ---------- */
  const DICTS = { 'zh-Hant': TKI18nDicts['zh-Hant'], 'zh-Hans': TKI18nHans, en: TKI18nDicts.en };
  const LANGS = [
    { code: 'zh-Hant', name: '繁中', short: '繁' },
    { code: 'zh-Hans', name: '简中', short: '简' },
    { code: 'en', name: 'English', short: 'EN' },
  ];
  const SHARED_LANG_KEY = 'game-island-lang';
  function normLang(l) {
    if (!l) return null;
    l = String(l).toLowerCase();
    if (l === 'en' || l.startsWith('en-')) return 'en';
    if (/^zh-(hans|cn|sg|my)/.test(l)) return 'zh-Hans';
    if (l.startsWith('zh')) return 'zh-Hant';
    return null;
  }
  function initialLang() {
    let q = null;
    try { q = normLang(new URLSearchParams(location.search).get('lang')); } catch (e) { /* 忽略 */ }
    if (q) return q;
    let shared = null;
    try { shared = normLang(window.localStorage.getItem(SHARED_LANG_KEY)); } catch (e) { /* 忽略 */ }
    const saved = shared || normLang(store.lang());
    if (saved) return saved;
    return normLang((navigator.languages || [navigator.language])[0]) === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant';
  }
  function saveLang(code) {
    store.saveLang(code);
    try { window.localStorage.setItem(SHARED_LANG_KEY, code); } catch (e) { /* 忽略 */ }
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', code);
        history.replaceState(history.state, '', url);
      }
    } catch (e) { /* 忽略 */ }
  }
  let lang = initialLang();
  saveLang(lang);
  window.I18N = { get lang() { return lang; } };

  function t(key, p) {
    let s = DICTS[lang][key];
    if (s == null) { console.warn('缺少翻譯', lang, key); s = DICTS['zh-Hant'][key] || key; }
    if (p) s = s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? p[k] : m));
    return s;
  }

  /* ---------- 狀態 ---------- */
  let settings = store.settings();
  TKSound.setVolumes(settings.music, settings.sfx);
  let view = { name: 'home' };
  let writerCtx = null;  // 描寫畫面的 writer、session、元素

  const $screen = document.getElementById('screen');
  const $left = document.getElementById('tb-left');
  const $title = document.getElementById('tb-title');
  const $tools = document.getElementById('tb-tools');

  /* 首次手勢解鎖音訊 */
  const unlock = () => { TKSound.unlock(); window.removeEventListener('pointerdown', unlock, true); window.removeEventListener('keydown', unlock, true); };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);

  /* ---------- 共用小元件 ---------- */
  function btn(cls, content, onclick, attrs = {}) {
    return h('button', Object.assign({ class: 'btn ' + cls, type: 'button', onclick }, attrs), ...[].concat(content));
  }
  function icon(name) { return h('span', { class: 'ic', html: ICONS[name] }); }
  function starsRow(n, cls = '') {
    return h('span', { class: 'stars ' + cls, html: [0, 1, 2].map((i) => star(i < n)).join('') });
  }
  function catProgress(cat, prog) {
    const done = cat.items.filter((it) => prog.items[it.id]).length;
    const stars = cat.items.reduce((s, it) => s + (prog.items[it.id] ? prog.items[it.id].best : 0), 0);
    return { done, total: cat.items.length, stars };
  }
  const catOf = (id) => C.categories.find((c) => c.id === id);
  /* 題目在畫面上的名字（給 ARIA 用） */
  function itemName(it) { return it.hint ? `${it.hint} ${it.label}` : it.label; }

  /* ---------- 頂列 ---------- */
  let lmenu = null;
  function buildTools() {
    $tools.innerHTML = '';
    lmenu = langMenu({
      langs: LANGS, current: lang,
      label: (c) => t('lang.open', { name: LANGS.find((l) => l.code === c).name }),
      onPick: setLang,
    });
    const gear = h('button', { class: 'icon-btn', type: 'button', id: 'btn-settings', 'aria-label': t('set.open'), onclick: openSettings, html: ICONS.gear });
    $tools.append(lmenu, gear);
  }
  function setTop(title, back) {
    $title.textContent = title;
    $left.innerHTML = '';
    if (back) $left.append(btn('btn-back', [icon('back'), h('span', { class: 'btn-label' }, back.label)], back.go, { 'aria-label': back.label }));
    else $left.append(h('span', { class: 'logo', html: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="8" y="8" width="84" height="84" rx="6" fill="#fffdf7" stroke="#e58f80" stroke-width="5"/><path d="M50 8v84M8 50h84" stroke="#e58f80" stroke-width="3" stroke-dasharray="7 6"/><path d="M28 72L70 30" stroke="#3f9a3a" stroke-width="12" stroke-linecap="round"/><path d="M70 30l8-8" stroke="#3d2f22" stroke-width="12" stroke-linecap="round"/></svg>' }));
  }

  function setLang(code) {
    lang = code;
    saveLang(code);
    updateMetadata();
    buildTools();
    render(false);
    refreshOpenModal();
  }

  function updateMetadata() {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    document.querySelector('meta[name="description"]').content = t('meta.desc');
  }

  /* ---------- 導覽（配合瀏覽器返回鍵） ---------- */
  function go(next, mode = 'push') {
    const state = Object.assign({ tk: true, depth: (history.state && history.state.depth) || 0 }, next);
    if (mode === 'push') state.depth = ((history.state && history.state.depth) || 0) + 1;
    try {
      if (mode === 'push') history.pushState(state, '');
      else history.replaceState(state, '');
    } catch (e) { /* 忽略 */ }
    view = next;
    render(true);
  }
  function back() {
    if (history.state && history.state.depth > 0) history.back();
    else go({ name: 'home' }, 'replace');
  }
  function home() {
    const d = history.state && history.state.depth;
    if (d > 0) history.go(-d); else go({ name: 'home' }, 'replace');
  }
  window.addEventListener('popstate', (e) => {
    if (TKUI.handlePop()) return;
    const s = e.state;
    view = s && s.tk ? s : { name: 'home' };
    render(true);
  });

  /* ---------- 畫面 ---------- */
  function render(fresh) {
    if (view.name !== 'write' && writerCtx) { writerCtx.writer.destroy(); writerCtx = null; TKSpeech.stop(); }
    $screen.innerHTML = '';
    $screen.dataset.view = view.name;
    if (view.name === 'list' && catOf(view.cat)) renderList();
    else if (view.name === 'write' && C.byId[view.item]) renderWrite(fresh);
    else if (view.name === 'book') renderBook();
    else { view = { name: 'home' }; renderHome(); }
    if (fresh) $screen.scrollTop = 0;
  }

  function renderHome() {
    setTop(t('app.title'));
    const prog = store.progress();
    const cards = C.categories.map((cat) => {
      const p = catProgress(cat, prog);
      const sample = cat.sample;
      return btn('cat-card c-' + cat.color, [
        h('span', { class: 'cat-sample' + (sample.length > 2 ? ' long' : '') + (/^[a-z0-9]/i.test(sample) ? ' latin' : ''), 'aria-hidden': 'true' }, sample),
        h('span', { class: 'cat-name' }, t(cat.titleKey)),
        h('span', { class: 'cat-meter', 'aria-hidden': 'true' }, h('span', { style: `width:${p.done / p.total * 100}%` })),
        h('span', { class: 'cat-count' }, h('span', {}, t('home.progress', p)), h('span', { class: 'cat-stars', html: star(true) + '<b>' + p.stars + '</b>' })),
      ], () => go({ name: 'list', cat: cat.id }), { 'aria-label': `${t(cat.titleKey)} ${t('home.progress', p)}` });
    });
    const total = Object.keys(prog.items).length;
    const body = h('div', { class: 'home' },
      h('nav', { class: 'home-links', 'aria-label': t('home.links') },
        LobbyLink.url ? h('a', { class: 'btn btn-lobby', id: 'lobby-link', href: LobbyLink.withLang(LobbyLink.url, lang) }, icon('back'), h('span', {}, t('home.lobby'))) : null,
        h('a', { class: 'btn btn-sponsor', href: 'https://portaly.cc/pjh-eric/support', target: '_blank', rel: 'noopener noreferrer' }, icon('heart'), h('span', {}, t('home.sponsor')))),
      h('section', { class: 'home-intro' },
        h('div', { class: 'intro-copy' },
          h('h2', {}, t('home.choose')),
          h('p', { class: 'tagline' }, t('app.tagline'))),
        h('span', { class: 'intro-paper', 'aria-hidden': 'true' }, 'ㄅ')),
      h('div', { class: 'cat-grid' }, cards),
      h('div', { class: 'home-row' },
        btn('btn-book', [icon('book'), h('span', {}, t('home.book')), h('span', { class: 'pill' }, t('home.stickers', { n: total }))], () => go({ name: 'book' })),
        btn('btn-help', [icon('help'), h('span', {}, t('home.help'))], openHelp)));
    $screen.append(scrollArea(body, 'fill'));
  }

  function renderList() {
    const cat = catOf(view.cat);
    const prog = store.progress();
    const p = catProgress(cat, prog);
    setTop(t(cat.titleKey), { label: t('list.back'), go: back });
    const tiles = cat.items.map((it) => {
      const r = prog.items[it.id];
      return btn('tile c-' + cat.color + (r ? ' got' : ''), [
        h('span', { class: 'tile-glyph' + (it.label.length > 3 ? ' long' : '') + (/^[a-z0-9]/i.test(it.label) ? ' latin' : ''), 'aria-hidden': 'true' },
          it.hint ? h('span', { class: 'tile-hint' }, it.hint) : null, it.label),
        it.pic ? h('span', { class: 'tile-pic', html: PICS[it.pic] }) : null,
        starsRow(r ? r.best : 0, 'sm'),
        r ? h('span', { class: 'tile-badge', html: ICONS.check }) : null,
      ], () => go({ name: 'write', cat: cat.id, item: it.id }),
      { 'aria-label': r ? t('list.item', { label: itemName(it), stars: r.best }) : t('list.itemNew', { label: itemName(it) }) });
    });
    const body = h('div', { class: 'list c-' + cat.color },
      h('div', { class: 'list-progress' },
        h('p', { class: 'list-sum' }, t('list.done', p)),
        h('span', { class: 'cat-meter', 'aria-hidden': 'true' }, h('span', { style: `width:${p.done / p.total * 100}%` }))),
      h('div', { class: 'tile-grid tile-grid-' + cat.id }, tiles));
    $screen.append(scrollArea(body, 'fill'));
  }

  /* ---------- 描寫畫面 ---------- */
  function renderWrite(fresh) {
    const it = C.byId[view.item];
    const cat = catOf(it.cat);
    const compactGuide = it.glyphs.length === 1 && TKGlyphs[it.glyphs[0]].compactGuide;
    const startHint = compactGuide ? 'msg.startZhuyinGuide'
      : it.id === 'dg-9' ? 'msg.startNine' : 'msg.start';
    setTop(t(cat.titleKey), { label: t('write.back'), go: back });
    let session, runId, prevMsg = null;
    if (writerCtx && writerCtx.item === it && !fresh) { session = writerCtx.session; runId = writerCtx.runId; prevMsg = writerCtx.msgKey; }
    else {
      session = TKTrace.createSession(it);
      runId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      window.GameAnalytics?.start({ mode: 'solo', players: 1, variant: cat.id }, runId);
    }
    if (writerCtx) { writerCtx.writer.destroy(); writerCtx = null; TKSpeech.stop(); }

    const sayBtn = btn('btn-say', [icon('speak'), h('span', { class: 'btn-label' }, t('write.say'))], () => sayItem(it, true), { 'aria-label': t('write.say') });
    const variants = TKLayout.variantsFor(it);
    const sheet = variants[0].kind !== 'single'; // 所有字同時在畫布上（國字注音、英文單字）
    const chips = it.glyphs.length > 1 && !sheet ? h('div', { class: 'chips', 'aria-hidden': 'true' }, it.glyphs.map((g, i) => h('span', { class: 'chip', 'data-i': i }, g))) : null;
    const msg = h('p', { class: 'bubble', 'aria-live': 'polite' });
    const dots = h('div', { class: 'stroke-dots', 'aria-hidden': 'true' });
    const stepText = h('p', { class: 'sr-only', 'aria-live': 'polite' });
    const head = h('div', { class: 'w-head' },
      it.pic ? h('span', { class: 'w-pic', html: PICS[it.pic], role: 'img', 'aria-label': t('pic.' + it.pic) }) : null,
      it.hint && !sheet ? h('span', { class: 'w-hint', lang: 'zh-Hant' }, it.hint) : null,
      h('span', { class: 'w-label' + (/^[a-z0-9]/i.test(it.label) ? ' latin' : '') }, it.label),
      sayBtn);
    const info = h('div', { class: 'w-info' }, head, chips, dots, msg, stepText);
    const stage = h('div', { class: 'w-stage' });
    const demoBtn = btn('btn-tool c-' + cat.color, [icon('demo'), h('span', {}, t('write.demo'))], () => doDemo());
    const redoBtn = btn('btn-tool', [icon('redo'), h('span', {}, t('write.redo'))], () => doRedo());
    const tools = h('div', { class: 'w-tools' }, demoBtn, redoBtn);
    const guideClass = compactGuide ? ' has-compact-guide' : '';
    const wrap = h('div', { class: 'write c-' + cat.color + ' layout-' + variants[0].kind + guideClass }, info, stage, tools);
    $screen.append(wrap);

    const writer = TKWriter.create(stage, {
      variants,
      color: cat.color,
      hints: () => settings.hints,
      onResult,
      onStart: () => stage.classList.remove('shake'),
      onDemoEnd: () => { say(startHint); syncButtons(); },
    });
    writer.setSession(session);
    writerCtx = { item: it, session, writer, runId, msg, chips, dots, stepText, stage, sayBtn, demoBtn, redoBtn, msgKey: null };

    function say(key, p) { writerCtx.msgKey = [key, p]; msg.textContent = t(key, p); }
    function syncButtons() {
      const busy = writer.demoing || session.done;
      demoBtn.disabled = busy; redoBtn.disabled = busy || session.si === 0;
    }
    function updateInfo() {
      const strokes = session.strokes;
      if (chips) [...chips.children].forEach((c, i) => {
        c.classList.toggle('done', i < session.gi || session.done);
        c.classList.toggle('cur', i === session.gi && !session.done);
      });
      dots.innerHTML = '';
      strokes.forEach((s, k) => dots.append(h('span', { class: 'dot' + (k < session.si || session.done ? ' on' : k === session.si ? ' cur' : '') })));
      const p = { n: Math.min(session.si + 1, strokes.length), total: strokes.length, ch: session.glyph };
      writer.canvas.setAttribute('aria-label', t('write.canvas', p));
      stepText.textContent = (it.glyphs.length > 1 ? t('write.glyph', { n: session.gi + 1, total: it.glyphs.length }) + '，' : '') + t('write.step', p);
      syncButtons();
    }
    function onResult(res) {
      if (res.ok) {
        if (res.itemDone) {
          TKSound.play('glyph');
          updateInfo();
          writer.celebrate(TKTrace.strokesOf(session.glyph), 700, () => showDone(), session.gi);
          writer.lock(true);
          return;
        }
        if (res.glyphDone) {
          TKSound.play('glyph');
          const prev = it.glyphs[session.gi - 1];
          say('msg.glyphDone', { ch: prev });
          if (writer.multi) {
            // 同一張畫布：剛寫完的字留在格子裡，亮一下就接著寫下一格
            writer.celebrate(TKTrace.strokesOf(prev), 550, () => { updateInfo(); say('msg.start'); }, session.gi - 1);
            updateInfo();
            return;
          }
          // 先把剛寫完的字留在畫面上，再換下一個字
          const shown = { glyph: prev, strokes: TKTrace.strokesOf(prev), si: TKTrace.strokesOf(prev).length, done: true, gi: session.gi - 1 };
          writer.setSession(shown);
          writer.celebrate(shown.strokes, 750, () => { writer.setSession(session); updateInfo(); say('msg.start'); });
          updateInfo();
          return;
        }
        TKSound.play('good');
        say('msg.next', { n: session.si + 1 });
      } else {
        TKSound.play('oops');
        stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
        if (res.demo) { say('msg.demo'); setTimeout(() => { if (writerCtx && writerCtx.writer === writer) doDemo(true); }, 500); }
        else say('msg.' + res.reason);
      }
      updateInfo();
    }
    function doDemo(auto) {
      if (writer.demo()) { say(auto ? 'msg.demo' : 'msg.demoPlaying'); syncButtons(); }
    }
    function doRedo() {
      session.restartGlyph(); writer.setSession(session); say('msg.redo'); updateInfo();
    }
    function showDone() {
      if (!writerCtx || writerCtx.writer !== writer) return;
      window.GameAnalytics?.end({ result: 'complete' }, runId);
      const rec = store.recordDone(it.id, session.stars, runId);
      if (!rec.saved) toast(t('save.fail'));
      openDone(it, session.stars, rec);
    }
    writerCtx.say = say; writerCtx.updateInfo = updateInfo;

    if (session.done) { updateInfo(); say('done.title'); }
    else { updateInfo(); if (prevMsg) say(prevMsg[0], prevMsg[1]); else say(startHint); }
    sayBtn.hidden = !canSay(it);
    if (fresh) {
      if (!store.seenHelp()) { store.markHelp(); setTimeout(openHelp, 250); }
      else sayItem(it, false);
    }
  }

  function sayParts(it) {
    if (it.cat === 'digit' && lang === 'en') return it.say.en;
    return it.say;
  }
  function canSay(it) { return settings.speech && TKSpeech.can(sayParts(it)); }
  function sayItem(it, manual) {
    if (!settings.speech) return;
    const report = manual ? () => toast(t('write.speechError')) : undefined;
    if (!TKSpeech.speak(sayParts(it), report)) report?.();
  }
  TKSpeech.onChange(() => { if (writerCtx) writerCtx.sayBtn.hidden = !canSay(writerCtx.item); });

  /* ---------- 完成 overlay ---------- */
  let doneModal = null;
  function openDone(it, stars, rec) {
    const cat = catOf(it.cat);
    const idx = cat.items.indexOf(it);
    const next = cat.items[idx + 1];
    const nextItem = next || cat.items[0];
    const nextAction = next ? 'next' : 'restart';
    const prog = store.progress();
    const allDone = cat.items.every((x) => prog.items[x.id]);
    const titleId = 'done-title';
    const starBox = h('div', { class: 'done-stars', role: 'img', 'aria-label': t('done.stars', { n: stars }) },
      [0, 1, 2].map((i) => h('span', { class: 'big-star' + (i < stars ? ' on' : ''), style: `--d:${i * 0.25}s`, html: star(i < stars) })));
    const panel = h('div', { class: 'finish c-' + cat.color, 'data-result-share': true },
      h('h2', { id: titleId, class: 'done-title' }, t('done.title')),
      h('div', { class: 'done-glyph' + (/^[a-z0-9]/i.test(it.label) ? ' latin' : '') }, it.hint ? h('span', { class: 'w-hint' }, it.hint) : null, it.label),
      starBox,
      h('p', { class: 'done-line' }, t('done.stars', { n: stars }) + (rec.best > stars ? '｜' + t('done.best', { n: rec.best }) : '')),
      rec.isNew ? h('p', { class: 'done-sticker' }, sticker(it, cat, rec.best, true), h('span', {}, t('done.sticker'))) : null,
      allDone && !next ? h('p', { class: 'done-line strong' }, t('done.allDone')) : null,
      h('div', { class: 'done-actions' },
        btn('btn-primary c-' + cat.color, next ? t('done.next') : t('done.restart'), () => {
          closeDoneThen(() => go({ name: 'write', cat: cat.id, item: nextItem.id }, 'replace'));
        }, { 'data-act': nextAction }),
        btn('btn-soft', t('done.again'), () => { closeDoneThen(() => go({ name: 'write', cat: cat.id, item: it.id }, 'replace')); }, { 'data-act': 'again' }),
        btn('btn-soft', t('done.list'), () => { closeDoneThen(back); }, { 'data-act': 'list' }),
        btn('btn-soft', t('done.home'), () => { closeDoneThen(home); }, { 'data-act': 'home' })));
    TKSound.play('done');
    if (stars === 3) setTimeout(confetti, 200);
    for (let i = 0; i < stars; i++) setTimeout(() => TKSound.play('star'), 500 + i * 250);
    const completedWriter = writerCtx;
    setTimeout(() => { if (writerCtx === completedWriter) sayItem(it, false); }, 400);
    doneModal = openModal(scrollArea(panel, 'modal-scroll'), { labelledBy: titleId, initial: `[data-act="${nextAction}"]`, sticky: true, noHistory: true, cls: 'done-back', onClose: () => { doneModal = null; } });
  }
  /* 三顆星：灑一陣蠟筆彩紙（減少動態時不播） */
  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = document.querySelector('.done-back');
    if (!host) return;
    const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
    const cols = ['#e8553f', '#ef8a1c', '#4f9e3c', '#2f84cf', '#8d5bc8', '#f2c230'];
    for (let i = 0; i < 28; i++) {
      box.append(h('i', { style: `left:${(i * 37) % 100}%;background:${cols[i % 6]};--r:${(i * 53) % 360}deg;--d:${(i % 7) * 0.08}s;--x:${((i * 29) % 40) - 20}px` }));
    }
    host.append(box);
    setTimeout(() => box.remove(), 2200);
  }
  function closeDoneThen(fn) {
    if (doneModal) { const m = doneModal; doneModal = null; closeModal(m); }
    fn();
  }

  function sticker(it, cat, best, fresh) {
    return h('span', { class: 'sticker c-' + cat.color + (fresh ? ' fresh' : ''), 'aria-hidden': 'true' },
      h('span', { class: 'sticker-glyph' + (it.label.length > 3 ? ' long' : '') + (/^[a-z0-9]/i.test(it.label) ? ' latin' : '') }, it.pic ? h('span', { class: 'sticker-pic', html: PICS[it.pic] }) : (it.hint || it.label)),
      best >= 3 ? h('span', { class: 'sticker-star', html: star(true) }) : null);
  }

  /* ---------- 貼紙簿 ---------- */
  function renderBook() {
    setTop(t('book.title'), { label: t('list.back'), go: back });
    const prog = store.progress();
    const all = C.categories.reduce((n, c) => n + c.items.length, 0);
    const got = C.categories.reduce((n, c) => n + c.items.filter((it) => prog.items[it.id]).length, 0);
    let cur = view.tab && catOf(view.tab) ? view.tab : C.categories[0].id;
    const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': t('book.title') });
    const panel = h('div', { class: 'book-panel', role: 'tabpanel', id: 'book-panel' });
    function show(id, focus) {
      cur = id; view.tab = id;
      try { history.replaceState(Object.assign({}, history.state, { tab: id }), ''); } catch (e) { /* 忽略 */ }
      [...tabs.children].forEach((b) => { const on = b.dataset.id === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      const cat = catOf(id);
      panel.setAttribute('aria-labelledby', 'tab-' + id);
      panel.innerHTML = '';
      panel.append(h('div', { class: 'sticker-grid' }, cat.items.map((it) => {
        const r = prog.items[it.id];
        return r
          ? h('div', { class: 'slot got', role: 'img', 'aria-label': t('book.got', { label: itemName(it), stars: r.best }) }, sticker(it, cat, r.best), starsRow(r.best, 'xs'))
          : h('div', { class: 'slot', role: 'img', 'aria-label': t('book.locked', { label: itemName(it) }) }, h('span', { class: 'slot-ghost' + (/^[a-z0-9]/i.test(it.label) ? ' latin' : '') + (it.label.length > 3 ? ' long' : '') }, it.hint || it.label));
      })));
    }
    C.categories.forEach((cat) => {
      const n = cat.items.filter((it) => prog.items[it.id]).length;
      tabs.append(h('button', { class: 'tab c-' + cat.color, role: 'tab', id: 'tab-' + cat.id, type: 'button', 'data-id': cat.id, 'aria-controls': 'book-panel', onclick: () => show(cat.id) },
        h('span', {}, t(cat.titleKey)), h('span', { class: 'tab-n' }, n + '/' + cat.items.length)));
    });
    tabs.addEventListener('keydown', (e) => {
      const ids = C.categories.map((c) => c.id), i = ids.indexOf(cur);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(ids[(i + 1) % ids.length], true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(ids[(i - 1 + ids.length) % ids.length], true); }
    });
    const body = h('div', { class: 'book' },
      h('p', { class: 'list-sum' }, t('book.count', { n: got, total: all }) + (got ? '' : '｜' + t('book.empty'))),
      tabs, panel);
    $screen.append(scrollArea(body, 'fill'));
    show(cur);
  }

  /* ---------- 設定 ---------- */
  let openKind = null;
  function openSettings() {
    if (openKind === 'settings') { closeModal(); return; }
    // 說明開著時：先關掉（退回瀏覽紀錄是非同步的），稍後再開設定，避免兩筆紀錄互相干擾
    if (TKUI.modalOpen()) { closeModal(); setTimeout(openSettings, 150); return; }
    openKind = 'settings';
    const panel = buildSettings();
    openModal(scrollArea(panel, 'modal-scroll'), { labelledBy: 'set-title', keepTools: true, onClose: () => { openKind = null; } });
  }
  function buildSettings() {
    const save = () => { store.saveSettings(settings); TKSound.setVolumes(settings.music, settings.sfx); };
    const music = slider({ value: settings.music, label: t('set.volume', { name: t('set.music') }), onChange: (v) => { settings.music = v; save(); } });
    const sfx = slider({ value: settings.sfx, label: t('set.volume', { name: t('set.sfx') }), onChange: (v) => { settings.sfx = v; save(); TKSound.play('tap'); } });
    const speechOk = TKSpeech.supported;
    const sp = toggle({ checked: settings.speech && speechOk, label: t('set.speech'), disabled: !speechOk, onChange: (v) => {
      settings.speech = v;
      if (!v) TKSpeech.stop();
      save();
      if (writerCtx) writerCtx.sayBtn.hidden = !canSay(writerCtx.item);
    } });
    const speechNote = speechOk ? [t('set.speechNote') + ' ',
      h('a', { href: 'audio/NOTICE.txt', target: '_blank', rel: 'noopener' }, t('set.audioSource')),
    ] : t('set.speechNone');
    const hi = toggle({ checked: settings.hints, label: t('set.hints'), onChange: (v) => { settings.hints = v; save(); } });
    const row = (label, note, ctrl, key) => h('div', { class: 'set-row', 'data-set': key }, h('div', { class: 'set-text' }, h('span', { class: 'set-name' }, label), note ? h('span', { class: 'set-note' }, note) : null), ctrl);
    return h('div', { class: 'settings' },
      h('div', { class: 'modal-head' },
        h('h2', { id: 'set-title' }, t('set.title')),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('set.close'), onclick: () => closeModal(), html: ICONS.close })),
      row(t('set.music'), null, music, 'music'),
      row(t('set.sfx'), null, sfx, 'sfx'),
      row(t('set.speech'), speechNote, sp, 'speech'),
      row(t('set.hints'), t('set.hintsNote'), hi, 'hints'),
      h('div', { class: 'set-actions' },
        btn('btn-soft', t('set.reset'), () => {
          settings = Object.assign({}, store.DEFAULT_SETTINGS); save();
          music.set(settings.music); sfx.set(settings.sfx); sp.set(settings.speech && speechOk); hi.set(settings.hints);
        }),
        btn('btn-danger', t('set.clear'), confirmClear)));
  }
  function confirmClear() {
    const panel = h('div', { class: 'confirm' },
      h('h2', { id: 'clr-title' }, t('clear.title')),
      h('p', {}, t('clear.body')),
      h('div', { class: 'set-actions' },
        btn('btn-soft', t('clear.no'), () => closeModal(), { 'data-act': 'no' }),
        btn('btn-danger', t('clear.yes'), () => { store.clearProgress(); closeModal(); toast(t('clear.done')); render(false); }, { 'data-act': 'yes' })));
    openModal(panel, { labelledBy: 'clr-title', role: 'alertdialog', initial: '[data-act="no"]' });
  }

  function openHelp() {
    openKind = 'help';
    const panel = h('div', { class: 'help' },
      h('div', { class: 'modal-head' }, h('h2', { id: 'help-title' }, t('help.title'))),
      h('ol', { class: 'help-list' }, [1, 2, 3, 4, 5].map((i) => h('li', {}, t('help.' + i)))),
      h('div', { class: 'set-actions' }, btn('btn-primary c-leaf', t('help.ok'), () => closeModal())));
    openModal(scrollArea(panel, 'modal-scroll'), { labelledBy: 'help-title', keepTools: true, onClose: () => { openKind = null; if (writerCtx) sayItem(writerCtx.item, false); } });
  }

  /* 語言切換時，重建目前開著的設定或說明視窗內容（不關閉） */
  function refreshOpenModal() {
    const top = document.querySelector('#layer .modal-back:last-child .modal');
    if (!top || !openKind) return;
    const sa = top.querySelector('.sa-view');
    if (!sa) return;
    const fresh = openKind === 'settings' ? buildSettings() : null;
    if (openKind === 'help') {
      top.querySelector('#help-title').textContent = t('help.title');
      top.querySelectorAll('.help-list li').forEach((li, i) => { li.textContent = t('help.' + (i + 1)); });
      top.querySelector('.set-actions .btn').textContent = t('help.ok');
      return;
    }
    sa.innerHTML = ''; sa.append(fresh);
  }

  /* ---------- 啟動 ---------- */
  updateMetadata();
  buildTools();
  try { history.replaceState({ tk: true, name: 'home', depth: 0 }, ''); } catch (e) { /* 忽略 */ }
  render(true);
  window.TKApp = { get view() { return view; }, get session() { return writerCtx && writerCtx.session; }, get busy() { return !!(writerCtx && writerCtx.writer.busy); },
    targetPoints: (n) => writerCtx && writerCtx.writer.targetClientPoints(n),
    unitPx: () => writerCtx && writerCtx.writer.unitPx(),
    get layout() { return writerCtx && writerCtx.writer.canvas.dataset.layout; }, t, store };
})();
