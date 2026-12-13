// Noir sound effects, synthesised with Web Audio so there are no files to load.
// Off by default; the choice is remembered on this device.

// Keeps its old name (from when the game was called Codenames), so saved games and
// settings carry over.
const STORAGE_KEY = "codenames:sound:v1";

export const loadSoundOn = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
};

export const saveSoundOn = (on: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode or storage full: the choice just won't stick.
  }
};

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
/** Everything plays through this: one place to set the volume. */
let master: GainNode | null = null;
const VOLUME = 1.2;

// Created on first use, which is always a click, so browsers allow it to play.
function audio(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    // Catches only the loudest peaks (the assassin's chord), so the extra volume doesn't clip.
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.1 });
    master = new GainNode(ctx, { gain: VOLUME });
    master.connect(limiter).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

const out = () => master!;

/** A gain that rises fast to `peak` and dies away over `decay` seconds, starting at `at`. */
function envelope(c: AudioContext, at: number, peak: number, decay: number, attack = 0.004) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(out());
  return g;
}

function burst(c: AudioContext, at: number, out: AudioNode, length: number, filter: BiquadFilterType, freq: number, q = 1) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  src.connect(f).connect(out);
  src.start(at, Math.random() * 0.5, length);
  return f;
}

function tone(c: AudioContext, at: number, out: AudioNode, type: OscillatorType, freq: number, length: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  o.connect(out);
  o.start(at);
  o.stop(at + length);
  return o;
}

// Every sound varies a little each time it plays, so repeats don't sound canned.
/** A random factor within ±`amount` of 1, e.g. vary(0.1) is 0.9–1.1. */
const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;
const pick = <T,>(options: readonly T[]): T => options[Math.floor(Math.random() * options.length)];

/** A card turned over: a papery swish as it goes edge-on, then a soft tap as it settles (timed
 *  to the 0.55s flip in styles.css). */
function flip(delay = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const pitch = vary(0.1); // no two cards quite alike
  const swish = c.createGain();
  const peak = t + 0.12 * vary(0.2);
  swish.gain.setValueAtTime(0.0001, t);
  swish.gain.exponentialRampToValueAtTime(0.32 * vary(0.2), peak);
  swish.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 * vary(0.1));
  swish.connect(out());
  const air = burst(c, t, swish, 0.34, "bandpass", 1800 * pitch, 0.8 * vary(0.3));
  air.frequency.exponentialRampToValueAtTime(5200 * pitch * vary(0.15), t + 0.25);
  const land = t + 0.42 + (Math.random() - 0.5) * 0.04;
  burst(c, land, envelope(c, land, 0.16 * vary(0.25), 0.07 * vary(0.2), 0.006), 0.1, "bandpass", 900 * vary(0.15), 1);
  tone(c, land, envelope(c, land, 0.06 * vary(0.3), 0.08, 0.006), "sine", 130 * vary(0.1), 0.12);
}

/** The turn passing: a low piano-like note with a soft swell of air behind it, as the band sweeps in. */
function handover(delay: number) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const swell = c.createGain();
  swell.gain.setValueAtTime(0.0001, t);
  swell.gain.exponentialRampToValueAtTime(0.12 * vary(0.2), t + 0.35 * vary(0.15));
  swell.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  swell.connect(out());
  const sweep = burst(c, t, swell, 1.2, "bandpass", 300 * vary(0.2), 2);
  sweep.frequency.exponentialRampToValueAtTime(1600 * vary(0.25), t + 0.6 * vary(0.15));
  sweep.frequency.exponentialRampToValueAtTime(500, t + 1.2);
  // A low note from a handful of dark roots (A, G, B flat), with its fifth and octave.
  const root = pick([55, 49, 58.27]);
  for (const ratio of [1, 1.498, 2]) {
    const f = root * ratio;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(900 * vary(0.2), t);
    lp.frequency.exponentialRampToValueAtTime(200, t + 1.4);
    lp.connect(envelope(c, t, 0.13, 1.5, 0.01));
    tone(c, t, lp, "sawtooth", f, 1.6).detune.value = (Math.random() - 0.5) * 12;
  }
}

// The stamp drops in over 0.35s with a bounce (styles.css, .verdict__stamp) and hits the board
// about 0.14s in: the thud goes there.
const STAMP_LANDS = 0.14;
// The game always ends on a pick, and the stamp waits for that card to land
// (.verdict__stamp--after-flip in styles.css).
const STAMP_AFTER_FLIP = 0.5;

/** A rubber stamp coming down: a dull thump with a slap on top. */
function stamp(at: number) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const thump = tone(c, t, envelope(c, t, 0.6 * vary(0.15), 0.18 * vary(0.15), 0.002), "sine", 120 * vary(0.12), 0.25);
  thump.frequency.exponentialRampToValueAtTime(45 * vary(0.12), t + 0.18);
  burst(c, t, envelope(c, t, 0.4 * vary(0.2), 0.09 * vary(0.2), 0.001), 0.12, "lowpass", 1800 * vary(0.2));
}

/** Contacting the assassin: a muted brass stab, falling, over a low rumble. */
function assassin() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  const key = pick([1, 0.944, 1.059]); // the same clash, in D, C sharp or E flat
  const fall = 0.94 * vary(0.02);
  for (const [base, spread] of [[146.8, -6], [155.6, 5], [207.7, -3], [293.7, 4]] as const) {
    const f = base * key;
    const detune = spread * vary(0.6);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 4;
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.exponentialRampToValueAtTime(2400, t + 0.06);
    lp.frequency.exponentialRampToValueAtTime(300, t + 1.6);
    lp.connect(envelope(c, t, 0.12, 1.9, 0.03));
    const o = tone(c, t, lp, "sawtooth", f, 2.2);
    o.detune.value = detune;
    o.frequency.setValueAtTime(f, t + 0.5);
    o.frequency.exponentialRampToValueAtTime(f * fall, t + 2); // the floor going out from under you
  }
  const rumble = c.createGain();
  rumble.gain.setValueAtTime(0.0001, t);
  rumble.gain.exponentialRampToValueAtTime(0.35, t + 0.1);
  rumble.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
  rumble.connect(out());
  burst(c, t, rumble, 2.2, "lowpass", 120 * vary(0.25));
  stamp(STAMP_AFTER_FLIP + STAMP_LANDS);
}

/** A team finding all its agents: two rising notes, then the stamp. */
function win() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  // A root, then a fifth or fourth over the octave, from a few keys.
  const root = pick([196, 174.6, 220]);
  const upper = pick([1.498, 1.335]);
  const gap = 0.14 * vary(0.2);
  [[root, 0], [root * upper, gap], [root * 2, gap]].forEach(([f, at]) => {
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400 * vary(0.2);
    lp.connect(envelope(c, t + at, 0.1, 1.4, 0.02));
    tone(c, t + at, lp, "sawtooth", f, 1.6).detune.value = (Math.random() - 0.5) * 10;
  });
  stamp(STAMP_AFTER_FLIP + STAMP_LANDS);
}

export type Sound = "reveal" | "handover" | "handover-now" | "assassin" | "win";

/** Show all: each card's flip, after the same delay its animation waits (in ms). */
export function playFlips(delays: number[]) {
  try {
    for (const ms of delays) flip(ms / 1000);
  } catch {
    // As below: never let sound break the game.
  }
}

export function play(sound: Sound) {
  try {
    if (sound === "reveal") flip();
    // Timed to the band sweeping in (styles.css): 0.3s after a wrong card, at once after End turn.
    if (sound === "handover") handover(0.3);
    if (sound === "handover-now") handover(0);
    if (sound === "assassin") assassin();
    if (sound === "win") win();
  } catch {
    // Sound is a nicety: never let it break the game.
  }
}
