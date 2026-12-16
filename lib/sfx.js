import { useSyncExternalStore } from 'react';

/* --------------------------------------------------------------------------
   Sound effects, made on the fly with the Web Audio API: no audio files to
   download. Sound is OFF until the visitor turns it on (the speaker pill in
   the top bar); the choice is remembered. Every sound is short and quiet,
   and repeats of the same sound are rate-limited so fast clicking can't
   turn into noise.
   -------------------------------------------------------------------------- */

const KEY = 'rr-sound';
const listeners = new Set();
let on = false;
let ctx = null;
let master = null;
let noiseBuf = null;
const last = {};

if (typeof window !== 'undefined') {
  try {
    on = localStorage.getItem(KEY) === '1';
  } catch {}
}

const emit = () => listeners.forEach((l) => l());

export function setSound(v) {
  on = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {}
  if (v) audio()?.resume();
  emit();
}

export const useSound = () =>
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => on,
    () => false
  );

// The audio graph is built on first use (after a click, as browsers require).
function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    // A gentle limiter so overlapping sounds never clip.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    master.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Plays only when sound is on, and not more often than every `gap` ms.
function ready(name, gap = 40) {
  if (!on) return null;
  const now = performance.now();
  if (now - (last[name] || 0) < gap) return null;
  last[name] = now;
  return audio();
}

function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone({ type = 'sine', from, to, dur, peak = 0.3, attack = 0.004, at = 0 }) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  env(g, t, peak, attack, dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + attack + dur + 0.02);
}

function noise({ type = 'bandpass', from, to, q = 1, dur, peak = 0.2, attack = 0.004, at = 0 }) {
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  env(g, t, peak, attack, dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.3);
  s.stop(t + attack + dur + 0.02);
}

const jitter = (v, k = 0.08) => v * (1 + (Math.random() * 2 - 1) * k);

export const sfx = {
  /** A soft key tick: buttons and pills. */
  tick() {
    if (!ready('tick', 50)) return;
    tone({ type: 'triangle', from: jitter(1650), to: 900, dur: 0.035, peak: 0.12 });
    noise({ type: 'highpass', from: 4000, dur: 0.015, peak: 0.05 });
  },
  /** A sticker peeling off: a quick papery rip. */
  peel() {
    if (!ready('peel', 70)) return;
    noise({ from: 1400, to: 5200, q: 2.2, dur: 0.12, peak: 0.22, attack: 0.01 });
    tone({ from: jitter(700), to: 1300, dur: 0.06, peak: 0.05 });
  },
  /** A sticker landing on the pile. */
  slap(size = 1) {
    if (!ready('slap', 60)) return;
    tone({ from: jitter(170 / size, 0.1), to: 55, dur: 0.12, peak: 0.35 });
    noise({ type: 'lowpass', from: 2200, to: 500, dur: 0.06, peak: 0.18 });
  },
  /** A bubbly pop, pitched by size. */
  pop(pitch = 1) {
    if (!ready('pop', 25)) return;
    tone({ from: jitter(320 * pitch), to: 980 * pitch, dur: 0.07, peak: 0.28, attack: 0.002 });
  },
  /** A held sticker bursting into pieces. */
  burst() {
    if (!ready('burst', 120)) return;
    noise({ type: 'lowpass', from: 3000, to: 300, dur: 0.22, peak: 0.3, attack: 0.002 });
    tone({ from: 220, to: 70, dur: 0.18, peak: 0.3 });
    for (let i = 0; i < 5; i++) tone({ from: jitter(500 + i * 140, 0.15), to: 1400 + i * 200, dur: 0.05, peak: 0.12, at: 0.03 + i * 0.035 });
  },
  /** A card flipping over. */
  flip() {
    if (!ready('flip', 90)) return;
    noise({ type: 'bandpass', from: 700, to: 2600, q: 0.9, dur: 0.16, peak: 0.16, attack: 0.03 });
  },
  /** A rubber stamp. */
  stamp() {
    if (!ready('stamp', 150)) return;
    tone({ from: 120, to: 50, dur: 0.14, peak: 0.4 });
    noise({ type: 'lowpass', from: 1200, dur: 0.05, peak: 0.25 });
  },
  /** Two rising notes: something worked (message sent). */
  chime() {
    if (!ready('chime', 300)) return;
    tone({ type: 'triangle', from: 880, dur: 0.35, peak: 0.16 });
    tone({ type: 'triangle', from: 1318.5, dur: 0.5, peak: 0.14, at: 0.11 });
  },
  /** A rising whine while a sticker is held; returns a stop function. */
  charge(ms) {
    if (!ready('charge', 0)) return () => {};
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(620, t + ms / 1000);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + ms / 1000);
    o.connect(f).connect(g).connect(master);
    o.start(t);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      const n = ctx.currentTime;
      g.gain.cancelScheduledValues(n);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.05);
      o.stop(n + 0.06);
    };
  },
};
