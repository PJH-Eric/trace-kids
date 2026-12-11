/* speech.js — 優先播放隨站提供的朗讀音檔，必要時改用瀏覽器語音。 */
(function (root) {
  'use strict';
  const synth = root.speechSynthesis;
  const hasAudio = typeof root.Audio === 'function';
  let voices = [];
  let active = null;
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

  function pick(lang) {
    const norm = (v) => (v.lang || '').replace(/_/g, '-').toLowerCase();
    const tw = ['zh-tw', 'zh-hant-tw', 'cmn-tw', 'zh-hant'];
    const cn = ['zh-cn', 'zh-hans-cn', 'cmn-cn', 'zh-hans'];
    const prefs = lang.startsWith('zh')
      ? (lang === 'zh-CN' ? [cn, tw, ['cmn', 'zh']] : [tw, cn, ['cmn', 'zh']])
      : [['en-us'], ['en-gb'], ['en']];
    for (const group of prefs) {
      const matches = voices.filter((v) => group.includes(norm(v)));
      if (matches.length) return matches.find((v) => v.localService !== false) || matches[0];
    }
    return lang.startsWith('en') ? voices.find((v) => norm(v).startsWith('en-')) || null : null;
  }

  function can({ clip, lang }) { return !!((clip && hasAudio) || (synth && lang && pick(lang))); }

  function stop() {
    const current = active;
    active = null;
    if (current && current.pause) current.pause();
    try { synth && synth.cancel(); } catch (e) { /* 忽略 */ }
  }

  function speak({ clip, text, lang }, onError) {
    stop();
    function speakWithDevice() {
      const voice = synth && lang && pick(lang);
      if (!voice) return false;
      try {
        const utterance = new root.SpeechSynthesisUtterance(text);
        active = utterance;
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.8;
        utterance.pitch = lang.startsWith('zh') ? 1 : 1.1;
        utterance.onerror = () => {
          if (active !== utterance) return;
          active = null;
          onError?.();
        };
        utterance.onend = () => { if (active === utterance) active = null; };
        synth.speak(utterance);
        return true;
      } catch (e) { active = null; return false; }
    }

    if (!clip || !hasAudio) return speakWithDevice();
    try {
      const audio = new root.Audio(clip);
      active = audio;
      const fallback = () => {
        if (active !== audio) return;
        active = null;
        if (!speakWithDevice()) onError?.();
      };
      audio.onerror = fallback;
      audio.onended = () => { if (active === audio) active = null; };
      audio.play()?.catch(fallback);
      return true;
    } catch (e) {
      active = null;
      return speakWithDevice();
    }
  }

  root.TKSpeech = { can, speak, stop, onChange: (f) => listeners.push(f), get supported() { return hasAudio || !!synth; } };
})(window);
