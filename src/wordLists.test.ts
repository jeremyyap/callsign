import { describe, expect, it } from "vitest";
import { BOARD_SIZE } from "./game";
import { DEFAULT_LISTS, parseWordLists, wordLists, wordsFrom } from "./wordLists";

const list = (id: string) => wordLists.find((l) => l.id === id)!.words;

describe("word lists", () => {
  it("each have enough different words for a board, in lower case", () => {
    for (const list of wordLists) {
      expect(list.words.length, list.name).toBeGreaterThanOrEqual(BOARD_SIZE);
      expect(new Set(list.words).size, list.name).toBe(list.words.length);
      expect(list.words.every((w) => w === w.toLowerCase().trim() && w.length > 0), list.name).toBe(true);
    }
  });

  it("are the games' 400 words for Classic and Duet, and our own for Singapore", () => {
    expect(list("classic").length).toBe(400);
    expect(list("duet").length).toBe(400);
    expect(list("singapore").length).toBeGreaterThanOrEqual(99);
    expect(list("singapore")).toContain("bak kwa");
  });

  it("Singapore shares no words with Classic or Duet", () => {
    const others = new Set([...list("classic"), ...list("duet")]);
    expect(list("singapore").filter((w) => others.has(w))).toEqual([]);
  });

  it("combine without repeats when more than one is chosen", () => {
    const both = wordsFrom(["classic", "duet"]);
    expect(new Set(both).size).toBe(both.length);
    // Only "dwarf" is in both lists.
    expect(both.length).toBe(list("classic").length + list("duet").length - 1);
    expect(wordsFrom(["duet"])).toEqual([...list("duet")]);
    expect(wordsFrom(["classic", "duet", "singapore"]).length).toBe(both.length + list("singapore").length);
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
