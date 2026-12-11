import { describe, expect, it } from "vitest";
import { guess, newBoard, parseBoard, showAll, status, type BoardState } from "./boardState";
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
    // Order doesn't matter: the board doesn't track turns, only what's covered.
    const board = newBoard();
    const red = cardsOf(board, Agent.Red);
    const blue = cardsOf(board, Agent.Blue);
    const after = pick(board, [...blue.slice(0, 3), ...red]);
    expect(status(after).outcome).toEqual({ kind: "win", team: Agent.Red });
  });

  it("comes at once when the assassin is picked", () => {
    const board = newBoard();
    const after = guess(board, cardsOf(board, Agent.Assassin)[0]);
    expect(status(after).outcome).toEqual({ kind: "assassin" });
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
  });
});
