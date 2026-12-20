// sound.js: optional ambient sound, made in the browser (no audio files).
// Off until the visitor turns it on.

export function createSound() {
  let ac = null, master = null, noise = null, on = false;
  let bed = null, scene = 'trailhead';

  function init() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = () => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.start(); return s; };
  const lfo = (target, rate, depth) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = rate; g.gain.value = depth;
    o.connect(g).connect(target); o.start();
    return o;
  };

  function wind(out, level, freq = 420) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = 0.6;
    const g = ac.createGain(); g.gain.value = level;
    src().connect(f).connect(g).connect(out);
    lfo(f.frequency, 0.07, freq * 0.5);
    lfo(g.gain, 0.11, level * 0.5);
  }
  function rush(out, level, freq) {
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.5;
    const g = ac.createGain(); g.gain.value = level;
    src().connect(f).connect(g).connect(out);
  }
  function chirps(out, { freq, every, level, len = 0.05, n = 3, gap = 0.09 }) {
    const id = setInterval(() => {
      if (!on || Math.random() > 0.6) return;
      const t0 = ac.currentTime + Math.random() * 0.3;
      const f0 = freq * (0.9 + Math.random() * 0.2);
      for (let i = 0; i < n; i++) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = f0;
        const t = t0 + i * gap;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(level, t + len * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
      }
    }, every);
    return id;
  }
  function cicadas(out, level) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 4300;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4800; f.Q.value = 4;
    const g = ac.createGain(); g.gain.value = level * 0.5;
    o.connect(f).connect(g).connect(out); o.start();
    lfo(g.gain, 38, level * 0.5);
  }

  const BEDS = {
    trailhead: (o) => { wind(o, 0.16); return [chirps(o, { freq: 4700, every: 700, level: 0.012, n: 3 })]; },
    tepui: (o) => { wind(o, 0.22, 600); rush(o, 0.09, 900); return []; },
    bayou: (o) => { rush(o, 0.05, 500); wind(o, 0.06, 300); return [chirps(o, { freq: 520, every: 900, level: 0.05, len: 0.12, n: 2, gap: 0.16 }), chirps(o, { freq: 4400, every: 500, level: 0.01, n: 4 })]; },
    canyon: (o) => { wind(o, 0.1, 700); cicadas(o, 0.012); return []; },
    signal: (o) => { wind(o, 0.18, 380); return [chirps(o, { freq: 4500, every: 1100, level: 0.008, n: 2 })]; },
  };

  function start(id) {
    const old = bed;
    if (old) {
      old.g.gain.setTargetAtTime(0, ac.currentTime, 0.4);
      setTimeout(() => { old.timers.forEach(clearInterval); old.g.disconnect(); }, 2500);
    }
    const g = ac.createGain();
    g.gain.value = 0;
    g.connect(master);
    const timers = BEDS[id]?.(g) || [];
    g.gain.setTargetAtTime(1, ac.currentTime, 0.6);
    bed = { g, timers, id };
  }

  function blip(type) {
    if (!on) return;
    const t = ac.currentTime;
    if (type === 'flare') {
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.9);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      const s = ac.createBufferSource(); s.buffer = noise; s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 1.1);
    } else if (type === 'pop') {
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const g = ac.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      const s = ac.createBufferSource(); s.buffer = noise; s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 0.8);
    } else if (type === 'connect' || type === 'reset') {
      const notes = type === 'connect' ? [660, 990] : [990, 660];
      notes.forEach((fr, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = fr;
        const t0 = t + i * 0.09;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
        o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.65);
      });
    }
  }

  return {
    get on() { return on; },
    toggle() {
      if (!ac) init();
      on = !on;
      if (on) { ac.resume(); if (!bed || bed.id !== scene) start(scene); master.gain.setTargetAtTime(0.9, ac.currentTime, 0.3); }
      else master.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      return on;
    },
    scene(id) { scene = id; if (ac && on && (!bed || bed.id !== id)) start(id); },
    blip,
  };
}
