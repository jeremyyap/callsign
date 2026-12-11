import { Agent, BOARD_SIZE, isValidMap, startingTeam } from "./game";

/*
 * A map code is a key card packed into 10 characters, e.g. 7KQ2M-XD94F.
 *
 * 1. The map is numbered: which team starts, where the assassin is, which of the other 24
 *    cards are the starting team's 9 agents, and which of the remaining 15 are the other
 *    team's 8. That gives 420,689,412,000 possible maps, which fit in 39 bits.
 * 2. The number is shifted up 11 bits, leaving 11 zero bits as a check.
 * 3. The 50 bits are scrambled (an invertible mix), so codes look random and a typo
 *    anywhere scrambles the check bits too. About 1 typo in 2,700 slips through.
 * 4. The result is written in Crockford's base 32: digits and capitals without I, L, O
 *    and U, so nothing looks alike. When reading, case, spaces and dashes don't matter,
 *    and O, I and L are taken as 0, 1 and 1.
 *
 * Changing anything here breaks every code already shown on a board.
 */

export const CODE_LENGTH = 10;

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const BITS = 50n;
const MASK = (1n << BITS) - 1n;
const CHECK_BITS = 11n;

// Binomial coefficients C(n, k) for n ≤ 24.
const binomial: number[][] = [];
for (let n = 0; n <= 24; n++) {
  binomial[n] = [];
  for (let k = 0; k <= n; k++) {
    binomial[n][k] = k === 0 || k === n ? 1 : binomial[n - 1][k - 1] + binomial[n - 1][k];
  }
}
const choose = (n: number, k: number) => (k < 0 || k > n ? 0 : binomial[n][k]);

const FIRST = choose(24, 9); // ways to place the starting team's 9 agents
const SECOND = choose(15, 8); // ways to place the other team's 8
export const MAP_COUNT = 2 * BOARD_SIZE * FIRST * SECOND;

/** Ranks a set of k sorted positions among all k-subsets (combinatorial number system). */
function rankSubset(positions: number[]): number {
  return positions.reduce((sum, p, i) => sum + choose(p, i + 1), 0);
}

/** Inverse of rankSubset: the k positions with this rank. */
function unrankSubset(rank: number, k: number): number[] {
  const positions: number[] = [];
  for (let i = k; i >= 1; i--) {
    let p = i - 1;
    while (choose(p + 1, i) <= rank) p++;
    rank -= choose(p, i);
    positions.unshift(p);
  }
  return positions;
}

/** Numbers a valid map from 0 to MAP_COUNT - 1. */
export function rankMap(map: readonly Agent[]): number {
  const first = startingTeam(map);
  const second = first === Agent.Red ? Agent.Blue : Agent.Red;
  const assassin = map.indexOf(Agent.Assassin);

  const rest = map.filter((_, i) => i !== assassin);
  const firstRank = rankSubset(rest.flatMap((a, i) => (a === first ? [i] : [])));
  const others = rest.filter((a) => a !== first);
  const secondRank = rankSubset(others.flatMap((a, i) => (a === second ? [i] : [])));

  const teamBit = first === Agent.Red ? 0 : 1;
  return ((teamBit * BOARD_SIZE + assassin) * FIRST + firstRank) * SECOND + secondRank;
}

/** Inverse of rankMap. */
export function unrankMap(rank: number): Agent[] {
  const secondRank = rank % SECOND;
  rank = Math.floor(rank / SECOND);
  const firstRank = rank % FIRST;
  rank = Math.floor(rank / FIRST);
  const assassin = rank % BOARD_SIZE;
  const first: Agent = Math.floor(rank / BOARD_SIZE) === 0 ? Agent.Red : Agent.Blue;
  const second: Agent = first === Agent.Red ? Agent.Blue : Agent.Red;

  const others = Array<Agent>(15).fill(Agent.Neutral);
  for (const p of unrankSubset(secondRank, 8)) others[p] = second;
  const firstSet = new Set(unrankSubset(firstRank, 9));
  const rest: Agent[] = [];
  for (let i = 0, o = 0; i < 24; i++) rest.push(firstSet.has(i) ? first : others[o++]);

  return [...rest.slice(0, assassin), Agent.Assassin, ...rest.slice(assassin)];
}

// ---------- Scrambling: an invertible mix of 50 bits ----------

const MULTIPLIERS = [0x2545f4914f6cdn, 0x1b873593a5e4bn]; // odd, so invertible mod 2^50
const SHIFT = 25n; // x ^= x >> 25 undoes itself on 50 bits

function inverse(a: bigint): bigint {
  // Newton's method: each step doubles the number of correct low bits.
  let x = a;
  for (let i = 0; i < 6; i++) x = (x * (2n - a * x)) & MASK;
  return x;
}
const INVERSES = MULTIPLIERS.map(inverse);

function mix(x: bigint): bigint {
  for (const m of MULTIPLIERS) {
    x ^= x >> SHIFT;
    x = (x * m) & MASK;
  }
  return x ^ (x >> SHIFT);
}

function unmix(x: bigint): bigint {
  x ^= x >> SHIFT;
  for (let i = INVERSES.length - 1; i >= 0; i--) {
    x = (x * INVERSES[i]) & MASK;
    x ^= x >> SHIFT;
  }
  return x;
}

// ---------- Codes ----------

/** The code for a map, e.g. "7KQ2MXD94F". Use formatCode to show it. */
export function encodeMap(map: readonly Agent[]): string {
  if (!isValidMap(map)) throw new Error("Not a valid map");
  let x = mix(BigInt(rankMap(map)) << CHECK_BITS);
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code = ALPHABET[Number(x & 31n)] + code;
    x >>= 5n;
  }
  return code;
}

/** Splits a code in two for reading aloud and typing: 7KQ2M-XD94F. */
export function formatCode(code: string): string {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

/** Tidies typed input: ignores case, spaces and dashes, and reads O, I and L as 0, 1 and 1. */
export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

/** The map for a code, or null if the code is mistyped or made up. */
export function decodeMap(input: string): Agent[] | null {
  const code = normalizeCode(input);
  if (code.length !== CODE_LENGTH) return null;

  let x = 0n;
  for (const c of code) {
    const value = ALPHABET.indexOf(c);
    if (value < 0) return null;
    x = (x << 5n) | BigInt(value);
  }

  x = unmix(x);
  if ((x & ((1n << CHECK_BITS) - 1n)) !== 0n) return null;
  const rank = x >> CHECK_BITS;
  if (rank >= BigInt(MAP_COUNT)) return null;
  return unrankMap(Number(rank));
}
