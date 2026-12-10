/* sound.js — 以 Web Audio 即時合成的音效與音樂盒背景音樂（無外部音檔）。
 * 第一次使用者手勢後才建立 AudioContext；切到背景時暫停音樂。 */
(function (root) {
  'use strict';
  let ctx = null, sfxGain = null, musicGain = null;
  let musicVol = 0.3, sfxVol = 0.8;
  let musicTimer = null, nextNote = 0, step = 0;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVol; sfxGain.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = musicVol * 0.35; musicGain.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, t, dur, { type = 'sine', vol = 0.3, out = sfxGain, glide = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.05);
  }

  const SFX = {
    tap: (t) => tone(660, t, 0.08, { type: 'triangle', vol: 0.15 }),
    good: (t) => { tone(784, t, 0.14, { vol: 0.22 }); tone(1175, t + 0.07, 0.2, { vol: 0.18 }); },
    oops: (t) => tone(330, t, 0.22, { type: 'triangle', vol: 0.2, glide: 0.75 }),
    glyph: (t) => [659, 784, 988].forEach((f, i) => tone(f, t + i * 0.08, 0.22, { vol: 0.2 })),
    done: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.1, 0.35, { type: 'triangle', vol: 0.2 })),
    star: (t) => tone(1568, t, 0.18, { vol: 0.12, glide: 1.3 }),
  };

  function play(name) {
    if (sfxVol <= 0 || !ensure() || !SFX[name]) return;
    SFX[name](ctx.currentTime + 0.01);
  }

  /* 音樂盒：C 大調五聲音階的短旋律，循環播放 */
  const MELODY = [72, 76, 79, 76, 74, 72, 67, 69, 72, 74, 76, 74, 72, 69, 67, null,
                  69, 72, 74, 72, 76, 79, 76, 74, 72, 74, 69, 67, 69, 72, 72, null];
  const BEAT = 0.42;
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function schedule() {
    while (nextNote < ctx.currentTime + 0.6) {
      const n = MELODY[step % MELODY.length];
      if (n) tone(midi(n), nextNote, BEAT * 2.2, { vol: 0.5, out: musicGain });
      if (step % 4 === 0) tone(midi((step % 16 < 8 ? 48 : 53)), nextNote, BEAT * 3.6, { vol: 0.35, out: musicGain });
      nextNote += BEAT; step++;
    }
  }
  function startMusic() {
    if (musicTimer || musicVol <= 0 || document.hidden || !ensure()) return;
    nextNote = ctx.currentTime + 0.1;
    musicTimer = setInterval(schedule, 200);
    schedule();
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  function setVolumes(music, sfx) {
    musicVol = music; sfxVol = sfx;
    if (ctx) {
      musicGain.gain.setTargetAtTime(musicVol * 0.35, ctx.currentTime, 0.05);
      sfxGain.gain.setTargetAtTime(sfxVol, ctx.currentTime, 0.05);
    }
    if (musicVol <= 0) stopMusic(); else if (ctx) startMusic();
  }

  /** 第一次手勢時呼叫：解鎖音訊並開始音樂。 */
  function unlock() { if (ensure()) startMusic(); }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMusic(); else if (ctx) startMusic();
  });

  root.TKSound = { play, unlock, setVolumes, startMusic, stopMusic };
})(window);
