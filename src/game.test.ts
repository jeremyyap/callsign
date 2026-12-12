import { describe, expect, it } from "vitest";
import { Agent, BOARD_SIZE, isValidMap, randomMap, randomWords, startingTeam } from "./game";

const count = (map: Agent[], agent: Agent) => map.filter((a) => a === agent).length;

describe("randomMap", () => {
  it("has 1 assassin, 7 neutrals and a 9/8 split", () => {
    for (let n = 0; n < 200; n++) {
      const map = randomMap();
      expect(map).toHaveLength(BOARD_SIZE);
      expect(count(map, Agent.Assassin)).toBe(1);
      expect(count(map, Agent.Neutral)).toBe(7);
      expect([count(map, Agent.Red), count(map, Agent.Blue)].sort()).toEqual([8, 9]);
      expect(isValidMap(map)).toBe(true);
    }
  });
});

describe("randomWords", () => {
  it("picks 25 different words from the pool", () => {
    const pool = Array.from({ length: 40 }, (_, i) => `word${i}`);
    const words = randomWords(pool);
    expect(words).toHaveLength(BOARD_SIZE);
    expect(new Set(words).size).toBe(BOARD_SIZE);
    expect(words.every((w) => pool.includes(w))).toBe(true);
  });

  it("doesn't repeat a word that's in the pool twice", () => {
    const pool = [...Array.from({ length: 25 }, (_, i) => `word${i}`), "word0", "word1"];
    expect(new Set(randomWords(pool)).size).toBe(BOARD_SIZE);
  });
});

describe("startingTeam", () => {
  it("is the team with 9 agents", () => {
    const map = randomMap();
    const expected = count(map, Agent.Red) === 9 ? Agent.Red : Agent.Blue;
    expect(startingTeam(map)).toBe(expected);
  });
});

describe("isValidMap", () => {
  it("rejects maps that break the rules", () => {
    const map = randomMap();
    const swap = (from: Agent, to: Agent) => {
      const m = [...map];
      m[m.indexOf(from)] = to;
      return m;
    };
    expect(isValidMap(swap(Agent.Neutral, Agent.Assassin))).toBe(false); // 2 assassins
    const first = startingTeam(map);
    const second = first === Agent.Red ? Agent.Blue : Agent.Red;
    expect(isValidMap(swap(second, first))).toBe(false); // 10/7
    expect(isValidMap(swap(Agent.Neutral, Agent.Red))).toBe(false); // 6 bystanders
    expect(isValidMap(map.slice(1))).toBe(false); // 24 cards
  });
});
