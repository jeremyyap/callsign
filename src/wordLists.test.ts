import { describe, expect, it } from "vitest";
import { BOARD_SIZE } from "./game";
import {
  DEFAULT_LISTS,
  MAX_CUSTOM_WORDS,
  cleanWords,
  fitLists,
  parseCustomWords,
  parseWordLists,
  wordLists,
  wordsFrom,
} from "./wordLists";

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
    expect(list("singapore")).toContain("bak kwa");
  });

  it("Singapore and Technology share no words with Classic, Duet or each other", () => {
    const others = new Set([...list("classic"), ...list("duet")]);
    expect(list("singapore").filter((w) => others.has(w))).toEqual([]);
    expect(list("technology").filter((w) => others.has(w) || list("singapore").includes(w))).toEqual([]);
  });

  it("combine without repeats when more than one is chosen", () => {
    const both = wordsFrom(["classic", "duet"]);
    expect(new Set(both).size).toBe(both.length);
    // No word is in both lists.
    expect(both.length).toBe(list("classic").length + list("duet").length);
    // A word in two lists is dealt once: "ninja" is in Classic and in these custom words.
    expect(wordsFrom(["classic", "custom"], ["ninja"])).toEqual([...list("classic")]);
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

const custom = Array.from({ length: 30 }, (_, i) => `inside joke ${i}`);

describe("custom words", () => {
  it("are one per line or separated by commas, cleaned up, in lower case", () => {
    const { words, repeats } = cleanWords('  Durian ,KAYA  toast;\n\n"chope"\r\nlah\tDurian\n  kaya   toast ');
    expect(words).toEqual(["durian", "kaya toast", "chope", "lah"]);
    expect(repeats).toBe(2);
  });

  it("leave out words over 16 letters, and say which", () => {
    const { words, tooLong } = cleanWords("sixteen letters!\nseventeen letters\nseventeen letters");
    expect(words).toEqual(["sixteen letters!"]);
    expect(tooLong).toEqual(["seventeen letters"]);
  });

  it("stop at 1,000 words", () => {
    const text = Array.from({ length: MAX_CUSTOM_WORDS + 5 }, (_, i) => `w${i}`).join("\n");
    const { words, overLimit } = cleanWords(text);
    expect(words).toHaveLength(MAX_CUSTOM_WORDS);
    expect(overLimit).toBe(5);
  });

  it("come back as saved, cleaned again, and none if broken", () => {
    expect(parseCustomWords(JSON.stringify(["Durian", "durian", 3, "  kaya "]))).toEqual(["durian", "kaya"]);
    for (const saved of [null, "not json", "{}", '"durian"']) expect(parseCustomWords(saved), String(saved)).toEqual([]);
  });

  it("join the pool when Custom is ticked", () => {
    expect(wordsFrom(["custom"], custom)).toEqual(custom);
    expect(wordsFrom(["classic", "custom"], ["ninja", "durian"])).toEqual([...list("classic"), "durian"]);
  });
});

describe("a choice of lists that can deal a board", () => {
  it("keeps a choice with 25 words or more", () => {
    expect(fitLists(["custom"], custom)).toEqual(["custom"]);
    expect(fitLists(["duet", "custom"], ["a"])).toEqual(["duet", "custom"]);
  });

  it("drops Custom while it has no words", () => {
    expect(fitLists(["duet", "custom"], [])).toEqual(["duet"]);
  });

  it("ticks Classic too when there are fewer than 25 words", () => {
    expect(fitLists(["custom"], ["a", "b"])).toEqual(["classic", "custom"]);
    expect(fitLists(["custom"], [])).toEqual(["classic"]);
    expect(fitLists([], [])).toEqual(["classic"]);
  });

  it("is what comes back from the saved choice", () => {
    expect(parseWordLists(JSON.stringify(["custom"]), custom)).toEqual(["custom"]);
    expect(parseWordLists(JSON.stringify(["custom"]), ["a"])).toEqual(["classic", "custom"]);
    expect(parseWordLists(JSON.stringify(["custom", "duet"]), [])).toEqual(["duet"]);
  });
});
