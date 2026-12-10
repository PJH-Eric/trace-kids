/* speech.js — 用瀏覽器內建語音朗讀。找不到對應語言的語音時，該語言的朗讀按鈕隱藏。 */
(function (root) {
  'use strict';
  const synth = root.speechSynthesis;
  let voices = [];
  const listeners = [];

  function load() {
    if (!synth) return;
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
    listeners.forEach((f) => f());
  }
  if (synth) {
    load();
    if ('onvoiceschanged' in synth) synth.addEventListener('voiceschanged', load);
  }

  /** 依偏好順序挑語音：zh-TW → zh-HK → 任何 zh；en-US → 任何 en。 */
  function pick(lang) {
    if (!voices.length) return null;
    const norm = (v) => (v.lang || '').replace('_', '-').toLowerCase();
    const prefs = lang.startsWith('zh')
      ? (lang === 'zh-CN' ? ['zh-cn', 'zh-tw', 'zh-hk', 'zh'] : ['zh-tw', 'zh-hk', 'zh-cn', 'zh'])
      : ['en-us', 'en-gb', 'en'];
    for (const p of prefs) {
      const v = voices.find((x) => norm(x) === p) || voices.find((x) => norm(x).startsWith(p));
      if (v) return v;
    }
    return null;
  }

  function can(lang) { return !!(synth && pick(lang)); }

  function speak(text, lang) {
    if (!synth) return false;
    const v = pick(lang);
    if (!v) return false;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang; u.rate = 0.8; u.pitch = 1.1;
      synth.speak(u);
      return true;
    } catch (e) { return false; }
  }

  function stop() { try { synth && synth.cancel(); } catch (e) { /* 忽略 */ } }

  root.TKSpeech = { can, speak, stop, onChange: (f) => listeners.push(f), get supported() { return !!synth; } };
})(window);
