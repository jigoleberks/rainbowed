/* Sound. Most of the game is silent on purpose; this is for the few places a sound is the joke
   (the cabin laughing at you). Everything is synthesized with Web Audio, so there are no audio
   files. Browsers only allow sound after the first tap or key press, so it wakes up then. */

const sfx = (() => {
  let ac = null, out = null, echo = null, noiseBuf = null;

  // everything goes through a loud-ish master and a compressor, so it carries without clipping
  function master(c) {
    const g = c.createGain(); g.gain.value = 5.5;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
    g.connect(comp); comp.connect(c.destination);
    return g;
  }

  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      ac = new AC();
      out = master(ac);
      // a little echo, for a cabin that sounds bigger on the inside
      echo = ac.createDelay(1); echo.delayTime.value = 0.19;
      const fb = ac.createGain(); fb.gain.value = 0.32;
      echo.connect(fb); fb.connect(echo); echo.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  }
  if (typeof addEventListener === 'function') for (const t of ['pointerdown', 'keydown', 'touchstart']) addEventListener(t, wake, {passive: true});

  const ready = () => ac && (ac.state === 'running' || typeof ac.startRendering === 'function');
  const noise = (t, dur, type, freq, vol, dest = out) => {
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  };

  // one cackling voice: a run of "ha"s, each a breathy h and a buzzy vowel through "ah" formants,
  // the pitch sliding down as the laugh runs out of breath
  function cackle(t0, {pitch = 300, n = 8, gap = 0.16, syl = 0.11, vol = 0.22, drop = 0.35, wave = 'sawtooth', wet = 0.6} = {}) {
    const voice = ac.createGain(); voice.gain.value = vol;
    voice.connect(out);
    const send = ac.createGain(); send.gain.value = wet; voice.connect(send); send.connect(echo);
    const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 780; f1.Q.value = 5;
    const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1180; f2.Q.value = 7;
    const f3 = ac.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = 2500; f3.Q.value = 9;
    for (const f of [f1, f2, f3]) f.connect(voice);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * gap * (0.9 + Math.random() * 0.2);
      const p = pitch * (1 - drop * i / n) * (0.97 + Math.random() * 0.06);
      noise(t, 0.05, 'highpass', 1800, 0.25, voice);              // the "h"
      const o = ac.createOscillator(); o.type = wave;
      o.frequency.setValueAtTime(p * 1.18, t + 0.02); o.frequency.exponentialRampToValueAtTime(p * 0.82, t + 0.02 + syl);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t + 0.02); g.gain.exponentialRampToValueAtTime(1, t + 0.035); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + syl);
      o.connect(g); g.connect(f1); g.connect(f2); g.connect(f3);
      o.start(t + 0.02); o.stop(t + 0.06 + syl);
    }
  }

  // record a sound to a buffer instead of playing it (for previews and tests)
  async function record(fn, secs) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const saved = [ac, out, echo, noiseBuf];
    ac = new OAC(1, Math.round(44100 * secs), 44100);
    out = master(ac);
    echo = ac.createDelay(1); echo.delayTime.value = 0.19;
    const fb = ac.createGain(); fb.gain.value = 0.32; echo.connect(fb); fb.connect(echo); echo.connect(out);
    noiseBuf = ac.createBuffer(1, 44100, 44100); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    try { fn(); return await ac.startRendering(); } finally { [ac, out, echo, noiseBuf] = saved; }
  }

  // a plain little tone, for chimes and hold music
  function tone(t, freq, dur, vol, wave = 'triangle', dest = out) {
    const o = ac.createOscillator(); o.type = wave; o.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }

  // hold music: a cheerful four-chord loop, played down a phone line (tinny on purpose)
  const HOLD = (() => {
    const n = m => 440 * Math.pow(2, (m - 69) / 12);
    // Cmaj7, Am7, Dm7, G7: bass note + arpeggio, then a little tune on top
    const chords = [[48, 64, 67, 71, 72], [45, 64, 67, 69, 72], [50, 65, 69, 72, 74], [43, 65, 67, 71, 74]];
    const tune = [76, 74, 72, 74, 76, 76, 76, null, 74, 74, 74, null, 76, 79, 79, null];
    return {n, chords, tune, beat: 60 / 104 / 2};
  })();
  let holdNext = 0, holdStep = 0, holdLine = null, holdWanted = 0;
  function holdMusic() {
    if (!ready() || typeof ac.startRendering === 'function') return;
    holdWanted = ac.currentTime;
    if (!holdLine) {
      holdLine = ac.createBiquadFilter(); holdLine.type = 'bandpass'; holdLine.frequency.value = 1200; holdLine.Q.value = 0.7;
      const g = ac.createGain(); g.gain.value = 0.55; holdLine.connect(g); g.connect(out);
    }
    if (holdNext < ac.currentTime) holdNext = ac.currentTime + 0.05;
    // schedule a little ahead
    while (holdNext < ac.currentTime + 0.4) {
      const b = HOLD.beat, step = holdStep % 64, chord = HOLD.chords[Math.floor(step / 16)], i = step % 16;
      if (i % 8 === 0) tone(holdNext, HOLD.n(chord[0]), b * 3.5, 0.09, 'sine', holdLine);
      tone(holdNext, HOLD.n(chord[1 + (i % 4)]), b * 0.9, 0.035, 'triangle', holdLine);
      const m = HOLD.tune[i];
      if (m && i % 2 === 0) tone(holdNext, HOLD.n(m), b * 1.8, 0.05, 'square', holdLine);
      holdNext += b; holdStep++;
    }
  }

  return {
    wake, record, holdMusic,
    // "now serving": ding-dong
    ding() {
      if (!ready()) return;
      const t = ac.currentTime + 0.01;
      tone(t, 1318.5, 0.9, 0.12, 'sine'); tone(t, 2637, 0.4, 0.03, 'sine');
      tone(t + 0.28, 1046.5, 1.1, 0.12, 'sine'); tone(t + 0.28, 2093, 0.5, 0.03, 'sine');
    },
    // a big rubber stamp
    stamp() {
      if (!ready()) return;
      const t = ac.currentTime;
      noise(t, 0.25, 'lowpass', 500, 0.8);
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.2);
      const g = ac.createGain(); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    },
    get on() { return ready(); },
    // the cabin's laughing fit: the lamp, then the deer head, then everything
    laugh(who) {
      if (!ready()) return;
      const t = ac.currentTime + 0.02;
      if (who === 'lamp') cackle(t, {pitch: 520, n: 9, gap: 0.13, syl: 0.08, vol: 0.18, wave: 'square'});
      else if (who === 'deer') cackle(t, {pitch: 170, n: 7, gap: 0.2, syl: 0.14, vol: 0.28, drop: 0.25});
      else {
        cackle(t, {pitch: 300, n: 14, gap: 0.14, vol: 0.2});
        cackle(t + 0.07, {pitch: 460, n: 13, gap: 0.12, syl: 0.08, vol: 0.14, wave: 'square'});
        cackle(t + 0.12, {pitch: 150, n: 10, gap: 0.19, syl: 0.14, vol: 0.24, drop: 0.2});
      }
    },
    thunder() {
      if (!ready()) return;
      const t = ac.currentTime + 0.05;
      noise(t, 2.6, 'lowpass', 180, 0.7);
      noise(t + 0.15, 1.6, 'lowpass', 420, 0.25);
    },
    // a trap going off: a whoosh and a thwack
    snap() {
      if (!ready()) return;
      const t = ac.currentTime;
      noise(t, 0.12, 'highpass', 2400, 0.25);
      noise(t + 0.08, 0.18, 'lowpass', 600, 0.5);
      tone(t + 0.08, 90, 0.15, 0.3, 'sine');
    },
    // a snore (a stand-in: a real recording can replace this). big: the finale's
    snore(big) {
      if (!ready()) return;
      const t = ac.currentTime + 0.02, dur = big ? 1.5 : 1.1;
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(big ? 380 : 300, t); f.frequency.linearRampToValueAtTime(big ? 650 : 480, t + dur * 0.6); f.frequency.linearRampToValueAtTime(220, t + dur);
      const rattle = ac.createGain(); rattle.gain.value = 0.5;
      const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = big ? 34 : 28;
      const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(rattle.gain);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(big ? 0.9 : 0.55, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(rattle); rattle.connect(g); g.connect(out);
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(big ? 62 : 75, t);
      const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(big ? 0.25 : 0.12, t + dur * 0.4); og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(og); og.connect(rattle);
      src.start(t); lfo.start(t); o.start(t); src.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05); o.stop(t + dur + 0.05);
    },
    // a mosquito, louder the closer it is to your head
    buzz(dist = 100) {
      if (!ready()) return;
      const t = ac.currentTime, vol = clamp(0.12 - dist / 2500, 0.01, 0.12);
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620 + Math.random() * 60, t);
      const vib = ac.createOscillator(); vib.frequency.value = 18; const vg = ac.createGain(); vg.gain.value = 25; vib.connect(vg); vg.connect(o.frequency);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      o.connect(g); g.connect(out); o.start(t); vib.start(t); o.stop(t + 0.9); vib.stop(t + 0.9);
    },
    // the mounted fish, singing
    fishSong() {
      if (!ready()) return;
      const t = ac.currentTime + 0.05, b = 0.18;
      [392, 392, 440, 392, 523, 494, 0, 392, 392, 440, 392, 587, 523].forEach((n, i) => { if (n) tone(t + i * b, n, b * 0.9, 0.08, 'square'); });
    },
    // the hunting rifle: a sharp crack, and the bolt
    rifle() {
      if (!ready()) return;
      const t = ac.currentTime;
      noise(t, 0.18, 'highpass', 900, 0.7);
      noise(t, 0.45, 'lowpass', 500, 0.4);
      noise(t + 0.32, 0.04, 'bandpass', 3000, 0.2); noise(t + 0.44, 0.05, 'bandpass', 2400, 0.2);
    },
    // the crane's travel alarm, quiet
    beep() { if (!ready()) return; tone(ac.currentTime, 1250, 0.09, 0.025, 'square'); },
    // something heavy landing
    thud() {
      if (!ready()) return;
      const t = ac.currentTime;
      noise(t, 0.35, 'lowpass', 220, 0.9); tone(t, 55, 0.3, 0.5, 'sine');
    },
    // the Foreman's whistle
    whistle() {
      if (!ready()) return;
      const t = ac.currentTime;
      for (let i = 0; i < 6; i++) tone(t + i * 0.05, i % 2 ? 2500 : 2250, 0.06, 0.07, 'sine');
    },
    // the quitting-time horn
    horn() {
      if (!ready()) return;
      const t = ac.currentTime;
      tone(t, 233, 1.6, 0.16, 'sawtooth'); tone(t, 311, 1.6, 0.12, 'sawtooth');
    },
    // the Carolers: a few notes of a carol, further out of tune the fewer of them are left
    carol(flat = 0) {
      if (!ready()) return;
      const t = ac.currentTime + 0.03, b = 0.17;
      [784, 698, 659, 587, 523, 587, 659, 523].forEach((n, i) => tone(t + i * b, n * (1 + (Math.random() - 0.5) * 0.07 * flat), b * 0.9, 0.06, 'triangle'));
    },
    // midnight
    bong() {
      if (!ready()) return;
      const t = ac.currentTime;
      for (let i = 0; i < 3; i++) { tone(t + i * 0.8, 196, 1.4, 0.2, 'sine'); tone(t + i * 0.8, 392, 0.9, 0.07, 'sine'); }
    },
    // the 5:00 alarm
    alarm() {
      if (!ready()) return;
      const t = ac.currentTime + 0.02;
      for (let i = 0; i < 9; i++) tone(t + i * 0.22 + Math.floor(i / 3) * 0.25, 1760, 0.12, 0.08, 'square');
    },
    // a wolf, off in the trees
    howl() {
      if (!ready()) return;
      const t = ac.currentTime + 0.05;
      const o = ac.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.5);
      o.frequency.setValueAtTime(560, t + 1.3); o.frequency.exponentialRampToValueAtTime(380, t + 2.1);
      const vib = ac.createOscillator(); vib.frequency.value = 5.5; const vg = ac.createGain(); vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency);
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.3); g.gain.setValueAtTime(0.35, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(f); f.connect(g); g.connect(out); g.connect(echo);
      o.start(t); vib.start(t); o.stop(t + 2.3); vib.stop(t + 2.3);
    },
    shotgun() {
      if (!ready()) return;
      const t = ac.currentTime;
      noise(t, 0.35, 'lowpass', 1400, 0.6);
      const o = ac.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
      const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
      // chk-chk
      noise(t + 0.3, 0.04, 'bandpass', 2600, 0.22); noise(t + 0.42, 0.05, 'bandpass', 2100, 0.22);
    },
  };
})();
