import type { CSSProperties } from "react";

// Each card's paper is aged a little differently: its tint, and now and then a coffee ring, foxing
// spots, a paperclip's shadow, an office stamp, a fold or a sun-faded side. Very rarely, there's
// an easter egg: a bullet hole or a lipstick kiss. The look comes from a seed (the map code and the card's place), so it stays the
// same through a refresh and changes with every new game.

/** A small seeded random number generator (mulberry32): the same seed gives the same numbers. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pct = (n: number) => `${n.toFixed(1)}%`;

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup)}")`;

/** The shadow a rusty paperclip left on the card, turned by `angle` degrees. */
const paperclip = (angle: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 70"><g transform="rotate(${angle} 15 35)" fill="none" stroke-linecap="round" opacity="0.45">
    <path d="M10 22V54a5 5 0 0 0 10 0V14a8 8 0 0 0-16 0V56a11 11 0 0 0 22 0V24" stroke="#6b4a26" stroke-width="2.2"/>
    <path d="M11.5 25V54a5 5 0 0 0 10 0V14" stroke="#3a2612" stroke-width="1" opacity="0.5"/></g></svg>`);

/** A faded office stamp, its ink worn patchy by noise. */
const officeStamp = (word: string, date: string, angle: number, seed: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 56">
    <filter id="w"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="${seed}" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.8 1.45" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
    <g filter="url(#w)" transform="rotate(${angle} 60 28)" opacity="0.62" fill="#8f2a22">
      <rect x="9" y="8" width="102" height="40" rx="3" fill="none" stroke="#8f2a22" stroke-width="2.5"/>
      <text x="60" y="32" text-anchor="middle" font-family="Impact, Haettenschweiler, 'Arial Narrow', sans-serif" font-size="19" letter-spacing="3">${word}</text>
      <text x="60" y="43" text-anchor="middle" font-family="'Courier New', monospace" font-size="8">${date}</text>
    </g></svg>`);

/** Easter egg: a bullet hole, torn through the card with petals of paper and a scorch. */
const bulletHole = (angle: number) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <filter id="r"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
      <filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.25" numOctaves="3" seed="8" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="9"/><feGaussianBlur stdDeviation="0.8"/></filter>
      <radialGradient id="b"><stop offset="0.25" stop-color="#1a0f06" stop-opacity="0.95"/><stop offset="0.5" stop-color="#3b2410" stop-opacity="0.55"/><stop offset="0.78" stop-color="#7a5528" stop-opacity="0.18"/><stop offset="1" stop-color="#7a5528" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="rotate(${angle} 32 32)">
      <circle cx="32" cy="32" r="19" fill="url(#b)" filter="url(#s)" opacity="0.8"/>
      <g stroke="#2a1a0c" stroke-linecap="round" fill="none" opacity="0.7" filter="url(#r)">
        <path d="M32 32l-2-14" stroke-width="1.2"/><path d="M32 32l13-6"/><path d="M32 32l11 12" stroke-width="1.2"/>
        <path d="M32 32l-6 15" stroke-width="0.9"/><path d="M32 32l-15-3" stroke-width="1.1"/><path d="M32 32l-10-10" stroke-width="0.8"/>
      </g>
      <g fill="#e6dcc4" opacity="0.85" filter="url(#r)"><path d="M28 27l2-6 3 5z"/><path d="M37 29l7-2-5 5z"/><path d="M35 37l5 6-6-3z"/><path d="M27 36l-6 2 4-5z"/></g>
      <path d="M32 26l3 2 3 .2-.3 3 1.6 2.6-2.7 1.6-1 3-3-.9-2.9 1.2-1-3-2.6-1.7 1.8-2.5-.2-3.1 3-.4z" fill="#0b0b0d" filter="url(#r)"/>
    </g></svg>`);

/** Easter egg: a lipstick kiss, either fresh and deep red or old and faded. */
const lipstick = (angle: number, faded: boolean) =>
  svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 82 82">
    <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="5" result="t"/>
      <feColorMatrix in="t" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.1 1.35" result="m"/>
      <feComposite in="SourceGraphic" in2="m" operator="in"/><feGaussianBlur stdDeviation="0.35"/></filter>
    <g transform="rotate(${angle} 41 41) translate(4 14)">
      <g filter="url(#g)" fill="${faded ? "#9b3a40" : "#a5162b"}" opacity="${faded ? 0.5 : 0.85}">
        <path d="M3 25C9 22 14 12 22 9.5c5-1.5 9 2.5 15 2.5s10-4 15-2.5C60 12 65 22 71 25c-6 1.5-12 .5-17-1-6-2-11-1-17-1s-11-1-17 1c-5 1.5-11 2.5-17 1z"/>
        <path d="M3 27c6-1 11 1 17 2.5 6 1.5 11 1 17 1s11 .5 17-1c6-1.5 11-3.5 17-2.5-4 8-14 17-34 17S7 35 3 27z"/>
        <g stroke="#ece5d3" stroke-width="0.7" stroke-linecap="round" opacity="0.45" fill="none">
          <path d="M14 17l2 7M20 13l1.5 9M26 11.5l.6 10M31 12.5l.2 9.5M43 12.5l-.2 9.5M48 11.5l-.6 10M54 13l-1.5 9M60 17l-2 7"/>
          <path d="M12 31l2.5 6M18 32.5l1.5 8M24 33l.8 9M30 33.5l.3 9.5M37 33.6v9.5M44 33.5l-.3 9.5M50 33l-.8 9M56 32.5l-1.5 8M62 31l-2.5 6"/>
        </g>
      </g>
      ${faded ? `<path d="M52 34c6 2 12 1 17-2" stroke="#9b3a40" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.18"/>` : ""}
    </g></svg>`);

// Each easter egg turns up on about one card in 5,000: roughly once every 200 games.
const EASTER_EGG_ODDS = 1 / 5000;

/** Corners, clear of the word in the middle, as background positions. */
const CORNERS = ["94% 10%", "6% 10%", "94% 90%", "6% 90%"] as const;

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function paperLook(seed: string): CSSProperties {
  const rand = seeded(seed);
  const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
  const pickOne = <T,>(options: readonly T[]) => options[Math.floor(rand() * options.length)];

  // At most one eye-catching mark per card, so the board doesn't look cluttered: about one card
  // in ten has a coffee ring (usually half off an edge, as if a cup sat there), one in 32 a
  // paperclip's rusty shadow, and one in 32 a faded office stamp.
  const roll = rand();
  const ring = roll < 0.1;
  const clip = roll >= 0.1 && roll < 0.13;
  const stamp = roll >= 0.13 && roll < 0.16;
  // Quieter wear can turn up alongside: foxing spots, a fold, a side faded by the sun.
  const spots = rand() < 0.15;
  const crease = rand() < 0.08;
  const faded = rand() < 0.12;

  const marks: string[] = [];
  const egg = rand();
  if (egg < EASTER_EGG_ODDS) {
    marks.push(`${bulletHole(between(0, 360))} ${pickOne(CORNERS)} / 27% auto no-repeat`);
  } else if (egg < 2 * EASTER_EGG_ODDS) {
    marks.push(`${lipstick(between(-18, 18), rand() < 0.5)} ${pickOne(CORNERS)} / 30% auto no-repeat`);
  }
  if (clip) {
    // Clipped over the top edge, its top end hidden beyond it, clear of the word.
    const x = rand() < 0.5 ? between(6, 26) : between(74, 94);
    marks.push(`${paperclip(between(-12, 12))} ${pct(x)} -1rem / 13% auto no-repeat`);
  }
  if (stamp) {
    const word = pickOne(["FILED", "RECEIVED", "COPY"]);
    const date = `${Math.floor(between(1, 29))} ${pickOne(MONTHS)} ${Math.floor(between(1947, 1963))}`;
    const corner = pickOne(["96% 7%", "4% 94%", "96% 94%"]);
    marks.push(`${officeStamp(word, date, between(-14, 8), Math.floor(rand() * 1000))} ${corner} / 40% auto no-repeat`);
  }
  if (crease) {
    // A fold across the card: a bright edge, a shadowed one, then a soft dip.
    const at = between(22, 78);
    const p = (d: number) => pct(at + d);
    marks.push(
      `linear-gradient(${between(80, 100).toFixed(0)}deg, transparent ${p(-0.3)}, rgb(255 250 235 / 0.4) ${p(0)}, ` +
        `rgb(90 65 30 / 0.26) ${p(0.4)}, rgb(90 65 30 / 0.06) ${p(2)}, transparent ${p(4.5)})`,
    );
  }
  if (faded) {
    // One side paled, as if the card sat by a window.
    marks.push(
      `linear-gradient(${Math.round(between(0, 360))}deg, rgb(255 252 240 / 0.4) 0%, rgb(255 252 240 / 0.1) 45%, transparent 70%)`,
    );
  }

  return {
    "--marks": marks.length ? marks.join(", ") : "linear-gradient(transparent, transparent)",
    "--age": between(0.05, 0.5).toFixed(2),
    "--grain-shift": `${Math.round(between(0, 200))}px ${Math.round(between(0, 200))}px`,
    "--ring-x": pct(rand() < 0.5 ? between(-5, 20) : between(80, 105)),
    "--ring-y": pct(between(-10, 110)),
    "--ring-a": ring ? between(0.14, 0.24).toFixed(2) : "0",
    "--spot-x": pct(between(8, 92)),
    "--spot-y": pct(between(10, 90)),
    "--spot2-x": pct(between(8, 92)),
    "--spot2-y": pct(between(10, 90)),
    "--spot-a": spots ? between(0.12, 0.25).toFixed(2) : "0",
  } as CSSProperties;
}
