/* Web Audio 简单合成音效，不需要任何音频文件 */
(function (root) {
  'use strict';
  let ctx = null;
  let enabled = true;
  try { enabled = localStorage.getItem('doomsday_sound') !== 'off'; } catch (e) { /* 无痕模式 */ }

  function ac() {
    if (!ctx) {
      const C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, opt) {
    const c = ac(); if (!c) return;
    opt = opt || {};
    const t0 = c.currentTime + (opt.delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
    const v = opt.vol == null ? 0.15 : opt.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noise(dur, opt) {
    const c = ac(); if (!c) return;
    opt = opt || {};
    const t0 = c.currentTime + (opt.delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = opt.filter || 'lowpass'; f.frequency.value = opt.freq || 800;
    const g = c.createGain(); g.gain.value = opt.vol == null ? 0.25 : opt.vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start(t0);
  }

  const SFX = {
    ding() { tone(1318, 0.18, { vol: 0.12 }); tone(1760, 0.35, { delay: 0.09, vol: 0.12 }); },
    type() { tone(2200 + Math.random() * 400, 0.015, { type: 'square', vol: 0.015 }); },
    click() { tone(600, 0.05, { type: 'triangle', vol: 0.06 }); },
    coin() { tone(988, 0.08, { type: 'square', vol: 0.05 }); tone(1319, 0.18, { delay: 0.07, type: 'square', vol: 0.05 }); },
    event() { tone(330, 0.25, { type: 'triangle', vol: 0.1 }); tone(247, 0.35, { delay: 0.12, type: 'triangle', vol: 0.08 }); },
    night() { tone(110, 1.2, { type: 'sawtooth', vol: 0.05, to: 70 }); noise(0.8, { freq: 300, vol: 0.12 }); },
    hit() { noise(0.35, { freq: 1200, vol: 0.35 }); tone(80, 0.3, { type: 'square', vol: 0.1, to: 40 }); },
    glitch() { for (let i = 0; i < 6; i++) tone(200 + Math.random() * 1800, 0.04, { delay: i * 0.05, type: 'square', vol: 0.04 }); },
    outbreak() {
      tone(55, 3, { type: 'sawtooth', vol: 0.08 });
      for (let i = 0; i < 4; i++) { tone(880, 0.35, { delay: 0.6 + i * 0.7, type: 'square', vol: 0.05, to: 660 }); }
      noise(2.5, { delay: 0.3, freq: 500, vol: 0.1 });
    },
    gun() { noise(0.18, { filter: 'highpass', freq: 900, vol: 0.4 }); tone(120, 0.12, { type: 'square', vol: 0.08, to: 50 }); },
    shotgun() { noise(0.3, { filter: 'lowpass', freq: 1800, vol: 0.5 }); },
    fire() { noise(0.8, { filter: 'bandpass', freq: 600, vol: 0.2 }); },
    swing() { noise(0.12, { filter: 'bandpass', freq: 1400, vol: 0.12 }); },
    bow() { tone(220, 0.12, { type: 'triangle', vol: 0.08, to: 520 }); noise(0.06, { filter: 'highpass', freq: 3000, vol: 0.05 }); },
    groan() { tone(90 + Math.random() * 60, 0.7, { type: 'sawtooth', vol: 0.035, to: 60 + Math.random() * 30 }); },
    shot() { noise(0.12, { filter: 'highpass', freq: 1500, vol: 0.25 }); tone(160, 0.08, { type: 'square', vol: 0.05, to: 60 }); },
    horn() { tone(415, 0.5, { type: 'square', vol: 0.012 }); tone(349, 0.5, { type: 'square', vol: 0.012, delay: 0.05 }); },
    ssr() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.5, { delay: i * 0.08, type: 'triangle', vol: 0.12 })); noise(0.6, { filter: 'highpass', freq: 4000, vol: 0.08 }); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { delay: i * 0.15, type: 'triangle', vol: 0.1 })); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { delay: i * 0.22, type: 'triangle', vol: 0.1 })); },
  };

  // ---------- 环境音（循环） ----------
  let amb = null, ambMode = null, ambTimer = 0;
  function stopAmb() {
    if (amb) { try { amb.g.gain.setTargetAtTime(0.0001, amb.c.currentTime, 0.4); const a = amb; setTimeout(() => { try { a.src.stop(); } catch (e) { /* 忽略 */ } }, 1500); } catch (e) { /* 忽略 */ } }
    amb = null; clearInterval(ambTimer);
  }
  function startAmb(mode) {
    const c = ac(); if (!c) return;
    const len = c.sampleRate * 4; const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // 棕噪声
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = mode === 'city' ? 'lowpass' : 'bandpass'; f.frequency.value = mode === 'city' ? 380 : mode === 'battle' ? 220 : 520; f.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 0.0001;
    src.connect(f).connect(g).connect(c.destination); src.start();
    const vol = mode === 'city' ? 0.05 : mode === 'battle' ? 0.07 : 0.045;
    g.gain.setTargetAtTime(vol, c.currentTime, 1.2);
    if (mode !== 'city') { const lfo = c.createOscillator(); const lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = vol * 0.6; lfo.connect(lg).connect(g.gain); lfo.start(); }
    amb = { c, src, g };
    ambTimer = setInterval(() => {
      if (!enabled || document.hidden) return;
      if (mode === 'city' && Math.random() < 0.25) SFX.horn();
      if (mode !== 'city' && Math.random() < 0.3) SFX.groan();
      if (mode === 'battle') tone(55, 0.25, { type: 'sine', vol: 0.12 });
    }, mode === 'battle' ? 900 : 6000);
  }

  // ---------- 外部音频（CC0 / CC BY，见 assets/CREDITS.md）；加载失败就退回合成音 ----------
  const BASE = 'assets/audio/';
  const SAMPLES = {
    click: [['ui_select_001.ogg', 0.5]], ding: [['ui_confirmation_001.ogg', 0.55]], coin: [['ui_drop_002.ogg', 0.6]], event: [['ui_open_002.ogg', 0.5]], error: [['ui_error_008.ogg', 0.5]],
    groan: [['zombie1.m4a', 0.35], ['zombie4.m4a', 0.35], ['zombie8.m4a', 0.35], ['zombie12.m4a', 0.35], ['zombie16.m4a', 0.3], ['zombie21.m4a', 0.3]],
    gun: [['pistol.m4a', 0.45]], shotgun: [['shotgun.m4a', 0.55]], fire: [['fire.ogg', 0.6]], moan: [['moans.ogg', 0.4]],
  };
  const MUSIC = { city: ['music_prep.ogg', 0.22], survival: ['music_survival.ogg', 0.28], end: ['music_end.mp3', 0.35] };
  const bad = {};
  const lastPlay = {};
  const thr = {};
  function playSample(name) {
    const list = SAMPLES[name]; if (!list) return false;
    const [file, vol] = list[Math.floor(Math.random() * list.length)];
    if (bad[file]) return false;
    const now = performance.now(); if (lastPlay[name] && now - lastPlay[name] < 70) return true;
    lastPlay[name] = now;
    try {
      const a = new Audio(BASE + file); a.volume = vol;
      a.onerror = () => { bad[file] = true; };
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      return true;
    } catch (e) { bad[file] = true; return false; }
  }
  let music = null, musicMode = null;
  function setMusic(mode) {
    if (mode === musicMode && music) return;
    musicMode = mode;
    if (music) { const m = music; let v = m.volume; const t = setInterval(() => { v -= 0.03; if (v <= 0) { clearInterval(t); m.pause(); } else m.volume = v; }, 60); music = null; }
    const def = MUSIC[mode]; if (!def || !enabled || bad[def[0]]) return;
    try {
      const m = new Audio(BASE + def[0]); m.loop = mode !== 'end'; m.volume = 0;
      m.onerror = () => { bad[def[0]] = true; };
      const p = m.play(); if (p && p.catch) p.catch(() => { musicMode = null; });
      let v = 0; const t = setInterval(() => { v += 0.02; if (v >= def[1]) { v = def[1]; clearInterval(t); } m.volume = v; }, 80);
      music = m;
    } catch (e) { /* 忽略 */ }
  }
  let rainEl = null;
  function setRain(on) {
    if (on && enabled) {
      if (!rainEl) { try { rainEl = new Audio(BASE + 'rain.mp3'); rainEl.loop = true; rainEl.volume = 0.25; const p = rainEl.play(); if (p && p.catch) p.catch(() => { rainEl = null; }); } catch (e) { rainEl = null; } }
    } else if (rainEl) { rainEl.pause(); rainEl = null; }
  }

  root.GameAudio = {
    ambient(mode) {
      // 准备期/生存期放背景音乐，夜战用合成的心跳 + 低频
      if (mode === 'battle') { setMusic(null); if (!(ambMode === 'battle' && amb)) { ambMode = 'battle'; stopAmb(); if (enabled) try { startAmb('battle'); } catch (e) { /* 忽略 */ } } return; }
      if (ambMode === 'battle') { stopAmb(); ambMode = null; }
      setMusic(mode);
    },
    rain: setRain,
    unlock() { const m = musicMode; if (m && (!music || music.paused)) { musicMode = null; setMusic(m); } },
    play(name) {
      if (!enabled) return;
      const now = performance.now(); const gap = name === 'swing' || name === 'bow' ? 140 : 60;
      if (thr[name] && now - thr[name] < gap) return; thr[name] = now;
      if (playSample(name)) return; if (!SFX[name]) return; try { SFX[name](); } catch (e) { /* 忽略 */ }
    },
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem('doomsday_sound', enabled ? 'on' : 'off'); } catch (e) { /* 忽略 */ }
      if (enabled) { ac(); const m = musicMode || ambMode; musicMode = null; ambMode = null; this.ambient(m); } else { stopAmb(); setMusic(null); musicMode = null; setRain(false); }
      return enabled;
    },
  };
})(window);
