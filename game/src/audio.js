// audio.js — tiny WebAudio bleeps so the pier makes noise. Everything is synthesized; no samples.
let ctx = null;

/** Create the AudioContext on first use (browsers want a user gesture first). */
export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}

/** One short tone. `when` delays it, `slide` bends the pitch down. */
export function tone(freq, seconds = 0.12, type = 'sine', gain = 0.08, when = 0, slide = 0) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + seconds);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch {
    /* silent pier is still a pier */
  }
}

/** Cast whoosh: a falling sweep as the bobber flies. */
export function soundCast() { tone(700, 0.22, 'sine', 0.06, 0, -420); }

/** Plop: the bobber lands. */
export function soundSplash() { tone(220, 0.16, 'sine', 0.1, 0, -120); }

/** Bite alarm: two quick chirps. */
export function soundBite() { tone(1250, 0.09, 'square', 0.07); tone(1250, 0.09, 'square', 0.07, 0.12); }

/** Reeling ratchet click. */
export function soundRatchet() { tone(1900, 0.03, 'square', 0.035); }

/** Caught jingle: rising thirds. */
export function soundCaught() { tone(660, 0.12, 'triangle', 0.09); tone(880, 0.12, 'triangle', 0.09, 0.1); tone(1320, 0.22, 'triangle', 0.1, 0.2); }

/** Line snapped: sad slide down. */
export function soundSnap() { tone(500, 0.35, 'sawtooth', 0.06, 0, -360); }

/** Coins: bright little arpeggio. */
export function soundCoins() { tone(1560, 0.08, 'triangle', 0.08); tone(2090, 0.14, 'triangle', 0.08, 0.07); }

/** Shop purchase: cha-ching in two notes. */
export function soundBuy() { tone(990, 0.1, 'square', 0.06); tone(1480, 0.18, 'square', 0.06, 0.09); }
