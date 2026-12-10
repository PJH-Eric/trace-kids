/* speech.js — 播放專案內的注音錄音，或用瀏覽器語音合成朗讀國字與英文。 */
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

  function can({ clip, lang }) { return clip ? hasAudio : !!(synth && pick(lang)); }

  function stop() {
    const current = active;
    active = null;
    if (current && current.pause) current.pause();
    try { synth && synth.cancel(); } catch (e) { /* 忽略 */ }
  }

  function speak({ clip, text, lang }, onError) {
    const voice = clip ? null : pick(lang);
    if (clip ? !hasAudio : !synth || !voice) return false;
    stop();
    const fail = (current) => {
      if (active !== current) return;
      active = null;
      onError?.();
    };
    try {
      if (clip) {
        const audio = new root.Audio(clip);
        active = audio;
        audio.onerror = () => fail(audio);
        audio.onended = () => { if (active === audio) active = null; };
        audio.play()?.catch(() => fail(audio));
      } else {
        const utterance = new root.SpeechSynthesisUtterance(text);
        active = utterance;
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = 0.8;
        utterance.pitch = lang.startsWith('zh') ? 1 : 1.1;
        utterance.onerror = () => fail(utterance);
        utterance.onend = () => { if (active === utterance) active = null; };
        synth.speak(utterance);
      }
      return true;
    } catch (e) { active = null; return false; }
  }

  root.TKSpeech = { can, speak, stop, onChange: (f) => listeners.push(f), get supported() { return hasAudio || !!synth; } };
})(window);
