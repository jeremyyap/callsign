import { describe, expect, it } from "vitest";
import { BOARD_SIZE } from "./game";
import { DEFAULT_LISTS, parseWordLists, wordLists, wordsFrom } from "./wordLists";

describe("word lists", () => {
  it("each have 400 different words, in lower case, enough for a board", () => {
    for (const list of wordLists) {
      expect(list.words.length, list.name).toBe(400);
      expect(new Set(list.words).size, list.name).toBe(list.words.length);
      expect(list.words.every((w) => w === w.toLowerCase().trim() && w.length > 0), list.name).toBe(true);
      expect(list.words.length).toBeGreaterThanOrEqual(BOARD_SIZE);
    }
  });

  it("combine without repeats when more than one is chosen", () => {
    const both = wordsFrom(["classic", "duet"]);
    expect(new Set(both).size).toBe(both.length);
    // Only "dwarf" is in both lists.
    expect(both.length).toBe(799);
    expect(wordsFrom(["duet"])).toEqual([...wordLists[1].words]);
  });

  it("default to Classic", () => {
    expect(DEFAULT_LISTS).toEqual(["classic"]);
  });
});

describe("the saved word list choice", () => {
  it("comes back as saved, in the lists' own order", () => {
    expect(parseWordLists(JSON.stringify(["duet"]))).toEqual(["duet"]);
    expect(parseWordLists(JSON.stringify(["duet", "classic"]))).toEqual(["classic", "duet"]);
  });

  it("falls back to Classic when missing, broken, empty or unknown", () => {
    for (const saved of [null, "not json", "{}", "[]", JSON.stringify(["pictures"])]) {
      expect(parseWordLists(saved), String(saved)).toEqual(["classic"]);
    }
  });

  it("ignores unknown lists alongside known ones", () => {
    expect(parseWordLists(JSON.stringify(["undercover", "duet"]))).toEqual(["duet"]);
  });
});
