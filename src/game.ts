import { words as wordList } from "./words";

/** What is under each of the 25 cards. The numbers are what map codes encode. */
export const Agent = { Neutral: 0, Red: 1, Blue: 2, Assassin: 3 } as const;
export type Agent = (typeof Agent)[keyof typeof Agent];

export type Team = typeof Agent.Red | typeof Agent.Blue;

export const BOARD_SIZE = 25;
export const CODE_LENGTH = 9;

// A shuffled base64 alphabet, so the map can't easily be read off the code.
// Changing it breaks every existing map code and QR code.
const CODE_CHARS = "DsAnm2hc6MQIELCvt5paX7OoHFeySNWqi04lURzZb8VkjfK9u_G-YJ1rgBxw3TdP";

function randInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** 25 different words for a new board. */
export function randomWords(): string[] {
  return shuffle([...wordList]).slice(0, BOARD_SIZE);
}

/** A new map: one assassin, 9 agents for the starting team, 8 for the other, the rest neutral. */
export function randomMap(): Agent[] {
  const redCount = Math.random() > 0.5 ? 8 : 9;
  const blueCount = 17 - redCount;
  const map: Agent[] = [
    Agent.Assassin,
    ...Array<Agent>(redCount).fill(Agent.Red),
    ...Array<Agent>(blueCount).fill(Agent.Blue),
  ];
  while (map.length < BOARD_SIZE) map.push(Agent.Neutral);
  return shuffle(map);
}

/** The team with more agents goes first. */
export function startingTeam(map: readonly Agent[]): Team {
  const red = map.filter((a) => a === Agent.Red).length;
  const blue = map.filter((a) => a === Agent.Blue).length;
  return red > blue ? Agent.Red : Agent.Blue;
}

/**
 * Packs a map into a 9-character code.
 *
 * The first character holds a rotation (1–14) and the card at that position;
 * each of the other 8 holds the next 3 cards, 2 bits each, wrapping around.
 * `rotation` is random unless given (for tests).
 */
export function encodeMap(map: readonly Agent[], rotation = randInt(14) + 1): string {
  let code = "";
  let acc = rotation;
  for (let i = 0; i < BOARD_SIZE; i++) {
    acc = (acc << 2) + map[(i + rotation) % BOARD_SIZE];
    if (i % 3 === 0) {
      code += CODE_CHARS.charAt(acc);
      acc = 0;
    }
  }
  return code;
}

/** Whether a code has the right length and characters. */
export function isValidCode(code: string): boolean {
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_CHARS.includes(c));
}

/** Unpacks a map code, or returns null if the code isn't valid. */
export function decodeMap(code: string): Agent[] | null {
  if (!isValidCode(code)) return null;

  const values = [...code].map((c) => CODE_CHARS.indexOf(c));
  const rotation = values[0] >> 2;
  const map = Array<Agent>(BOARD_SIZE).fill(Agent.Neutral);

  map[rotation % BOARD_SIZE] = (values[0] & 3) as Agent;
  for (let i = 1; i < CODE_LENGTH; i++) {
    for (let j = 0; j < 3; j++) {
      map[(i * 3 + j - 2 + rotation) % BOARD_SIZE] = ((values[i] >> (4 - j * 2)) & 3) as Agent;
    }
  }
  return map;
}
