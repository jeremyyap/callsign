import { describe, expect, it, vi } from "vitest";
import {
  canEndTurn,
  endTurn,
  guess,
  newBoard,
  otherTeam,
  parseBoard,
  showAll,
  status,
  turnPassedBy,
  type BoardState,
} from "./boardState";
import { Agent, startingTeam, type Team } from "./game";

const cardsOf = (board: BoardState, agent: Agent) =>
  board.map.flatMap((a, i) => (a === agent ? [i] : []));

const pick = (board: BoardState, cards: number[]) => cards.reduce(guess, board);

describe("a new board", () => {
  it("has nothing revealed, all agents left and no outcome", () => {
    const board = newBoard();
    const s = status(board);
    expect(board.revealed.every((r) => !r)).toBe(true);
    expect(s.first).toBe(startingTeam(board.map));
    const other: Team = s.first === Agent.Red ? Agent.Blue : Agent.Red;
    expect(s.left[s.first]).toBe(9);
    expect(s.left[other]).toBe(8);
    expect(s.outcome).toBeNull();
    expect(board.turn).toBe(s.first);
  });
});

describe("turns", () => {
  it("stay with a team that finds its own agent", () => {
    const board = newBoard();
    const after = guess(board, cardsOf(board, board.turn)[0]);
    expect(after.turn).toBe(board.turn);
  });

  it("pass after a bystander", () => {
    const board = newBoard();
    expect(guess(board, cardsOf(board, Agent.Neutral)[0]).turn).toBe(otherTeam(board.turn));
  });

  it("pass after the other team's agent", () => {
    const board = newBoard();
    expect(guess(board, cardsOf(board, otherTeam(board.turn))[0]).turn).toBe(otherTeam(board.turn));
  });

  it("can only be ended after at least one guess", () => {
    const board = newBoard();
    expect(canEndTurn(board)).toBe(false);
    expect(endTurn(board)).toBe(board);

    const ours = cardsOf(board, board.turn);
    const once = guess(board, ours[0]);
    expect(canEndTurn(once)).toBe(true);
    const ended = endTurn(once);
    expect(ended.turn).toBe(otherTeam(board.turn));

    // The other team starts its turn with no guesses, so it can't end straight away either.
    expect(canEndTurn(ended)).toBe(false);
    expect(endTurn(ended)).toBe(ended);
  });

  it("restart the turn timer at the start of each turn and after each guess", () => {
    vi.useFakeTimers({ now: 1_000_000 });
    try {
      const board = newBoard();
      expect(board.timerStarted).toBe(1_000_000);

      vi.setSystemTime(1_005_000);
      const ours = guess(board, cardsOf(board, board.turn)[0]);
      expect(ours.timerStarted).toBe(1_005_000); // a correct guess restarts it too

      vi.setSystemTime(1_009_000);
      expect(endTurn(ours).timerStarted).toBe(1_009_000);
      expect(guess(ours, cardsOf(board, Agent.Neutral)[0]).timerStarted).toBe(1_009_000);
    } finally {
      vi.useRealTimers();
    }
  });

  it("start with no guesses after a wrong guess passes them", () => {
    const board = newBoard();
    const passed = guess(board, cardsOf(board, Agent.Neutral)[0]);
    expect(passed.guessed).toBe(false);
    expect(canEndTurn(passed)).toBe(false);
  });

  it("say why they passed after a wrong guess, and only then", () => {
    const board = newBoard();
    expect(turnPassedBy(board, cardsOf(board, Agent.Neutral)[0])).toBe("bystander");
    expect(turnPassedBy(board, cardsOf(board, otherTeam(board.turn))[0])).toBe("opponent");
    expect(turnPassedBy(board, cardsOf(board, board.turn)[0])).toBeNull();
    expect(turnPassedBy(board, cardsOf(board, Agent.Assassin)[0])).toBeNull();
    const once = guess(board, 0);
    expect(turnPassedBy(once, 0)).toBeNull(); // already revealed
  });

  it("don't count as passed when picking the other team's last agent ends the game", () => {
    const board = newBoard();
    const theirs = cardsOf(board, otherTeam(board.turn));
    // Uncover all but one of the other team's agents, ending turns so it's our turn again.
    let b = board;
    for (const card of theirs.slice(1)) {
      b = guess(b, card);
      if (b.turn !== board.turn) b = { ...b, turn: board.turn, guessed: false }; // skip the other team's turn
    }
    expect(b.turn).toBe(board.turn);
    expect(turnPassedBy(b, theirs[0])).toBeNull();
    expect(status(guess(b, theirs[0])).outcome).toEqual({ kind: "win", team: otherTeam(board.turn) });
  });

  it("can't be ended once the game is over", () => {
    const board = newBoard();
    const over = guess(board, cardsOf(board, Agent.Assassin)[0]);
    expect(endTurn(over)).toBe(over);
  });
});

describe("guessing", () => {
  it("reveals and covers the card and counts down that team's agents", () => {
    const board = newBoard();
    const [red] = cardsOf(board, Agent.Red);
    const after = guess(board, red);
    expect(after.revealed[red]).toBe(true);
    expect(after.covered[red]).toBe(true);
    expect(status(after).left[Agent.Red]).toBe(status(board).left[Agent.Red] - 1);
    expect(status(after).left[Agent.Blue]).toBe(status(board).left[Agent.Blue]);
  });

  it("doesn't change the counts for a bystander", () => {
    const board = newBoard();
    const after = guess(board, cardsOf(board, Agent.Neutral)[0]);
    expect(status(after).left).toEqual(status(board).left);
  });

  it("ignores a card that is already revealed", () => {
    const board = newBoard();
    const once = guess(board, 0);
    expect(guess(once, 0)).toBe(once);
  });
});

describe("the end of the game", () => {
  it("is a win for a team once all its agents are covered", () => {
    const board = newBoard();
    const blue = cardsOf(board, Agent.Blue);
    expect(status(pick(board, blue.slice(1))).outcome).toBeNull();
    expect(status(pick(board, blue)).outcome).toEqual({ kind: "win", team: Agent.Blue });
  });

  it("is a win even when the other team picks the last agent", () => {
    // Only what's covered matters, not whose turn it was.
    const board = newBoard();
    const red = cardsOf(board, Agent.Red);
    const blue = cardsOf(board, Agent.Blue);
    const after = pick(board, [...blue.slice(0, 3), ...red]);
    expect(status(after).outcome).toEqual({ kind: "win", team: Agent.Red });
  });

  it("comes at once when the assassin is picked, and the other team wins", () => {
    const board = newBoard();
    const after = guess(board, cardsOf(board, Agent.Assassin)[0]);
    expect(status(after).outcome).toEqual({ kind: "assassin", team: otherTeam(board.turn) });
    // Same on the second team's turn.
    const theirTurn = guess(board, cardsOf(board, Agent.Neutral)[0]);
    const later = guess(theirTurn, cardsOf(board, Agent.Assassin)[0]);
    expect(status(later).outcome).toEqual({ kind: "assassin", team: board.turn });
  });

  it("stops further guesses", () => {
    const board = newBoard();
    const over = guess(board, cardsOf(board, Agent.Assassin)[0]);
    expect(guess(over, cardsOf(board, Agent.Red)[0])).toBe(over);
  });

  it("isn't triggered by Show all, which reveals without covering", () => {
    const board = showAll(newBoard());
    expect(board.revealed.every(Boolean)).toBe(true);
    expect(status(board).outcome).toBeNull();
    expect(status(board).left[status(board).first]).toBe(9);
  });
});

describe("saved boards", () => {
  it("round-trip through JSON", () => {
    const board = pick(newBoard(), [0, 5, 12]);
    expect(parseBoard(JSON.stringify(board))).toEqual(board);
  });

  it("are ignored when missing, broken or tampered with", () => {
    const board = newBoard();
    const tweak = (change: Partial<Record<keyof BoardState, unknown>>) =>
      parseBoard(JSON.stringify({ ...board, ...change }));
    expect(parseBoard(null)).toBeNull();
    expect(parseBoard("not json")).toBeNull();
    expect(parseBoard("null")).toBeNull();
    expect(tweak({ words: board.words.slice(1) })).toBeNull();
    expect(tweak({ map: board.map.map(() => Agent.Red) })).toBeNull();
    expect(tweak({ revealed: "yes" })).toBeNull();
    expect(tweak({ covered: board.covered.map((_, i) => i === 0) })).toBeNull(); // covered but not revealed
    expect(tweak({ turn: undefined })).toBeNull();
    expect(tweak({ turn: Agent.Assassin })).toBeNull();
    expect(tweak({ guessed: "yes" })).toBeNull();
    expect(tweak({ timerStarted: "noon" })).toBeNull();
  });
});
