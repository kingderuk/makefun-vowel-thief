// Vowel Thief's sound: every effect is synthesised with WebAudio oscillators — no audio
// files, no network. The context is created lazily on the first player gesture (browser
// autoplay rules), and a single mute flag silences everything.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
}

function ac() {
  if (muted) return null;
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

/** One enveloped oscillator note. */
function tone(freq, { type = 'sine', at = 0, dur = 0.12, vol = 0.16, slide = 0 } = {}) {
  const ctx = ac();
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfxClick() {
  tone(660, { type: 'triangle', dur: 0.05, vol: 0.08 });
}

/** A correct vowel drops into its slot: a bright two-note chime, rising with the combo. */
export function sfxCorrect(combo = 1) {
  const base = 520 + Math.min(combo, 6) * 40;
  tone(base, { type: 'sine', dur: 0.09, vol: 0.15 });
  tone(base * 1.5, { type: 'sine', at: 0.055, dur: 0.11, vol: 0.13 });
}

/** A wrong vowel: a short dull buzz. */
export function sfxWrong() {
  tone(140, { type: 'sawtooth', dur: 0.16, vol: 0.12, slide: -50 });
  tone(98, { type: 'square', dur: 0.14, vol: 0.06 });
}

/** A word is stolen back: a quick four-note fanfare. */
export function sfxSolved() {
  [523, 659, 784, 1047].forEach((f, i) =>
    tone(f, { type: 'triangle', at: i * 0.07, dur: 0.16, vol: 0.15 }));
}

/** The clock wins a word: a falling sigh. */
export function sfxTimeout() {
  tone(392, { type: 'sine', dur: 0.28, vol: 0.13, slide: -160 });
}

/** The run ends: a round, closing chord. */
export function sfxGameOver(win) {
  const notes = win ? [523, 659, 784] : [330, 262, 196];
  notes.forEach((f, i) => tone(f, { type: 'triangle', at: i * 0.13, dur: 0.3, vol: 0.13 }));
}
