// Núng Nính — WebAudio sound effects and a soft night-market music loop (no audio files).
"use strict";

const Sound = (() => {
  let ctx = null, sfxGain = null, musicGain = null, musicTimer = null, step = 0;
  let sfxOn = true, musicOn = true;
  // C major pentatonic, gentle and bright
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    sfxGain = ctx.createGain(); sfxGain.gain.value = sfxOn ? 0.5 : 0; sfxGain.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.16 : 0; musicGain.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, { t = 0, dur = 0.15, type = "sine", vol = 0.5, slide = 0, out = null, attack = 0.005 } = {}) {
    if (!ensure()) return;
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(out || sfxGain);
    o.start(now); o.stop(now + dur + 0.05);
  }
  function noise({ t = 0, dur = 0.2, vol = 0.3, freq = 1200, q = 1 } = {}) {
    if (!ensure()) return;
    const now = ctx.currentTime + t;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxGain); src.start(now);
  }

  const sfx = {
    tap()   { tone(660, { dur: 0.06, type: "triangle", vol: 0.25 }); },
    pick()  { tone(520, { dur: 0.08, type: "sine", vol: 0.3, slide: 1.3 }); },
    drop()  { tone(220, { dur: 0.16, type: "sine", vol: 0.55, slide: 0.6 }); tone(440, { t: 0.02, dur: 0.1, type: "triangle", vol: 0.2 }); },
    bad()   { tone(180, { dur: 0.18, type: "square", vol: 0.12, slide: 0.8 }); },
    clear(lines) {
      const base = Math.min(lines, 4);
      for (let i = 0; i < 3 + base; i++) tone(SCALE[i + base], { t: i * 0.055, dur: 0.22, type: "triangle", vol: 0.32 });
      noise({ t: 0.05, dur: 0.25, vol: 0.18, freq: 2400 });
    },
    pop()   { tone(880, { dur: 0.07, type: "sine", vol: 0.25, slide: 1.6 }); },
    collect(){ tone(1046, { dur: 0.09, type: "sine", vol: 0.18 }); },
    star(i) { tone(SCALE[4 + i * 2], { dur: 0.35, type: "triangle", vol: 0.4 }); tone(SCALE[6 + i * 2], { t: 0.08, dur: 0.3, type: "sine", vol: 0.25 }); },
    win()   { [0, 2, 4, 5, 7].forEach((n, i) => tone(SCALE[n], { t: i * 0.11, dur: 0.4, type: "triangle", vol: 0.35 })); },
    lose()  { [5, 3, 2, 0].forEach((n, i) => tone(SCALE[n], { t: i * 0.16, dur: 0.4, type: "sine", vol: 0.3, slide: 0.97 })); },
    swoosh(){ noise({ dur: 0.3, vol: 0.25, freq: 900, q: 0.7 }); },
    blender(){ for (let i = 0; i < 8; i++) tone(110 + (i % 2) * 30, { t: i * 0.07, dur: 0.09, type: "sawtooth", vol: 0.08 }); noise({ t: 0.1, dur: 0.6, vol: 0.15, freq: 500, q: 0.5 }); },
    coin()  { tone(988, { dur: 0.08, type: "square", vol: 0.1 }); tone(1319, { t: 0.07, dur: 0.18, type: "square", vol: 0.1 }); },
    stuck() { tone(300, { dur: 0.3, type: "sine", vol: 0.3, slide: 0.5 }); },
  };

  // Music: a slow pentatonic arpeggio over a soft bass, 8th notes at ~92 bpm
  const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, 4];
  const BASS = [0, 0, 3, 3, 4, 4, 2, 2];
  function musicTick() {
    if (!ctx || !musicOn) return;
    const i = step % 16;
    tone(SCALE[MELODY[i]] , { dur: 0.5, type: "sine", vol: 0.5, out: musicGain, attack: 0.02 });
    if (i % 2 === 0) tone(SCALE[BASS[(step >> 1) % 8]] / 2, { dur: 0.9, type: "triangle", vol: 0.45, out: musicGain, attack: 0.03 });
    step++;
  }

  return {
    sfx: new Proxy(sfx, { get: (o, k) => (...a) => { if (sfxOn && o[k]) try { o[k](...a); } catch (e) {} } }),
    unlock() { ensure(); if (musicOn) this.startMusic(); },
    startMusic() { if (!ensure() || musicTimer) return; musicTimer = setInterval(musicTick, 326); },
    stopMusic() { clearInterval(musicTimer); musicTimer = null; },
    setSfx(on) { sfxOn = on; if (sfxGain) sfxGain.gain.value = on ? 0.5 : 0; },
    setMusic(on) { musicOn = on; if (musicGain) musicGain.gain.value = on ? 0.16 : 0; on ? (ctx && this.startMusic()) : this.stopMusic(); },
  };
})();

function vibrate(ms) { try { if (Store.s.settings.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
