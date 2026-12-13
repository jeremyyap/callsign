import { DEFAULT_LISTS, wordsFrom } from "./wordLists";
import { Agent, BOARD_SIZE, isValidMap, randomMap, randomWords, startingTeam, type Team } from "./game";

/**
 * Everything on the table. A card is covered once an operative picks it, which reveals it too;
 * "Show all" reveals every card without covering any, so it doesn't count as guessing.
 * `turn` is the team guessing now. It stays put once the game is over, so it names the team
 * that picked the assassin. `guessed` says whether that team has picked a card yet this turn:
 * the rules say it must pick at least one before it can end its turn. `timerStarted` is when
 * the turn timer last started (ms since 1970): at the start of each turn, and again after each
 * guess. It's saved, so a refresh doesn't reset it.
 */
export type BoardState = {
  words: string[];
  map: Agent[];
  revealed: boolean[];
  covered: boolean[];
  turn: Team;
  guessed: boolean;
  timerStarted: number;
};

export type Outcome =
  | { kind: "win"; team: Team } // all of the team's agents found
  | { kind: "assassin"; team: Team } // the other team picked the assassin, so this team wins
  | null;

export type Status = {
  first: Team;
  left: Record<Team, number>;
  outcome: Outcome;
};

const none = () => Array<boolean>(BOARD_SIZE).fill(false);

export const otherTeam = (team: Team): Team => (team === Agent.Red ? Agent.Blue : Agent.Red);

/** A fresh deal, its words drawn from `pool` (by default, the classic list). */
export function newBoard(pool: readonly string[] = wordsFrom(DEFAULT_LISTS)): BoardState {
  const map = randomMap();
  return {
    words: randomWords(pool),
    map,
    revealed: none(),
    covered: none(),
    turn: startingTeam(map),
    guessed: false,
    timerStarted: Date.now(),
  };
}

/** Where the game stands: who went first, each team's agents still hidden, and how it ended. */
export function status(board: BoardState): Status {
  const left = (team: Team) => board.map.filter((a, i) => a === team && !board.covered[i]).length;
  const red = left(Agent.Red);
  const blue = left(Agent.Blue);

  let outcome: Outcome = null;
  if (board.covered[board.map.indexOf(Agent.Assassin)]) {
    outcome = { kind: "assassin", team: otherTeam(board.turn) };
  }
  // A team wins once all its agents are covered, even if the other team picked the last one.
  else if (red === 0) outcome = { kind: "win", team: Agent.Red };
  else if (blue === 0) outcome = { kind: "win", team: Agent.Blue };

  return { first: startingTeam(board.map), left: { [Agent.Red]: red, [Agent.Blue]: blue }, outcome };
}

/**
 * An operative picks card i. Their own agent lets them keep guessing; a bystander or the other
 * team's agent ends their turn; the assassin ends the game. Does nothing once the card is
 * revealed or the game is over.
 */
export function guess(board: BoardState, i: number): BoardState {
  if (board.revealed[i] || status(board).outcome) return board;
  const agent = board.map[i];
  const keepsTurn = agent === board.turn || agent === Agent.Assassin;
  return {
    ...board,
    revealed: board.revealed.map((v, j) => v || j === i),
    covered: board.covered.map((v, j) => v || j === i),
    turn: keepsTurn ? board.turn : otherTeam(board.turn),
    guessed: keepsTurn, // a new turn starts with no guesses
    timerStarted: Date.now(), // the timer restarts after every guess
  };
}

/**
 * Why picking card i would hand the turn to the other team: an innocent bystander or the
 * other team's agent. Null if it wouldn't (own agent, the assassin, already revealed, or the
 * game is over or would end with this pick).
 */
export type TurnPass = "bystander" | "opponent";

export function turnPassedBy(board: BoardState, i: number): TurnPass | null {
  const after = guess(board, i);
  if (after === board || after.turn === board.turn || status(after).outcome) return null;
  return board.map[i] === Agent.Neutral ? "bystander" : "opponent";
}

/** Whether the team may end its turn now: only after at least one guess, and not once the game is over. */
export const canEndTurn = (board: BoardState): boolean => board.guessed && !status(board).outcome;

/** The operatives stop guessing and the other team takes over. Does nothing if they can't yet. */
export function endTurn(board: BoardState): BoardState {
  if (!canEndTurn(board)) return board;
  return { ...board, turn: otherTeam(board.turn), guessed: false, timerStarted: Date.now() };
}

export function showAll(board: BoardState): BoardState {
  return { ...board, revealed: Array<boolean>(BOARD_SIZE).fill(true) };
}

// ---------- Saving, so a refresh doesn't lose the game ----------

// Keeps its old name (from when the game was called Codenames), so saved games and
// settings carry over.
const STORAGE_KEY = "codenames:board:v1";

const isFlags = (x: unknown): x is boolean[] =>
  Array.isArray(x) && x.length === BOARD_SIZE && x.every((v) => typeof v === "boolean");

/** Checks saved data is a whole, rule-following board before using it. */
export function parseBoard(json: string | null): BoardState | null {
  if (!json) return null;
  try {
    const b = JSON.parse(json) as Partial<BoardState>;
    const words = b.words;
    const map = b.map;
    if (
      !Array.isArray(words) ||
      words.length !== BOARD_SIZE ||
      !words.every((w) => typeof w === "string") ||
      !Array.isArray(map) ||
      !isValidMap(map) ||
      !isFlags(b.revealed) ||
      !isFlags(b.covered) ||
      b.covered.some((c, i) => c && !b.revealed![i]) ||
      (b.turn !== Agent.Red && b.turn !== Agent.Blue) ||
      (b.guessed !== undefined && typeof b.guessed !== "boolean") ||
      (b.timerStarted !== undefined && !Number.isFinite(b.timerStarted))
    ) {
      return null;
    }
    // Games saved before `guessed` existed: let them end the turn rather than force another guess.
    const guessed = b.guessed ?? true;
    // Likewise for `timerStarted`: the timer counts from the refresh.
    const timerStarted = b.timerStarted ?? Date.now();
    return { words, map, revealed: b.revealed, covered: b.covered, turn: b.turn, guessed, timerStarted };
  } catch {
    return null;
  }
}

export function loadBoard(): BoardState | null {
  try {
    return parseBoard(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null; // storage blocked
  }
}

export function saveBoard(board: BoardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
  } catch {
    // Storage blocked or full: the game still works, it just won't survive a refresh.
  }
}
