import { Agent, BOARD_SIZE, isValidMap, randomMap, randomWords, startingTeam, type Team } from "./game";

/**
 * Everything on the table. A card is covered once an operative picks it, which reveals it too;
 * "Show all" reveals every card without covering any, so it doesn't count as guessing.
 */
export type BoardState = {
  words: string[];
  map: Agent[];
  revealed: boolean[];
  covered: boolean[];
};

export type Outcome = { kind: "win"; team: Team } | { kind: "assassin" } | null;

export type Status = {
  first: Team;
  left: Record<Team, number>;
  outcome: Outcome;
};

const none = () => Array<boolean>(BOARD_SIZE).fill(false);

export function newBoard(): BoardState {
  return { words: randomWords(), map: randomMap(), revealed: none(), covered: none() };
}

/** Where the game stands: who went first, each team's agents still hidden, and how it ended. */
export function status(board: BoardState): Status {
  const left = (team: Team) => board.map.filter((a, i) => a === team && !board.covered[i]).length;
  const red = left(Agent.Red);
  const blue = left(Agent.Blue);

  let outcome: Outcome = null;
  if (board.covered[board.map.indexOf(Agent.Assassin)]) outcome = { kind: "assassin" };
  // A team wins once all its agents are covered, even if the other team picked the last one.
  else if (red === 0) outcome = { kind: "win", team: Agent.Red };
  else if (blue === 0) outcome = { kind: "win", team: Agent.Blue };

  return { first: startingTeam(board.map), left: { [Agent.Red]: red, [Agent.Blue]: blue }, outcome };
}

/** An operative picks card i. Does nothing once it's revealed or the game is over. */
export function guess(board: BoardState, i: number): BoardState {
  if (board.revealed[i] || status(board).outcome) return board;
  return {
    ...board,
    revealed: board.revealed.map((v, j) => v || j === i),
    covered: board.covered.map((v, j) => v || j === i),
  };
}

export function showAll(board: BoardState): BoardState {
  return { ...board, revealed: Array<boolean>(BOARD_SIZE).fill(true) };
}

// ---------- Saving, so a refresh doesn't lose the game ----------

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
      b.covered.some((c, i) => c && !b.revealed![i])
    ) {
      return null;
    }
    return { words, map, revealed: b.revealed, covered: b.covered };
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
