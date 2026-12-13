import { BOARD_SIZE } from "./game";
import { words as classic } from "./words/classic";
import { words as duet } from "./words/duet";
import { words as singapore } from "./words/singapore";
import { words as technology } from "./words/technology";

// The word lists a board can be drawn from, and which ones the players have chosen. Besides
// the built-in lists there is Custom, the players' own words, kept on this device only.

export type WordListId = "classic" | "duet" | "singapore" | "technology" | "custom";

export type WordList = { id: WordListId; name: string; words: readonly string[] };

/** The built-in lists. */
export const wordLists: readonly WordList[] = [
  { id: "classic", name: "Classic", words: classic },
  { id: "duet", name: "Duet", words: duet },
  { id: "singapore", name: "Singapore", words: singapore },
  { id: "technology", name: "Technology", words: technology },
];

/** The built-in lists, then Custom with these words (there may be none yet). */
export function allLists(custom: readonly string[]): WordList[] {
  return [...wordLists, { id: "custom", name: "Custom", words: custom }];
}

export const DEFAULT_LISTS: readonly WordListId[] = ["classic"];

/** All the words in these lists, each once (a word can be in more than one list). */
export function wordsFrom(ids: readonly WordListId[], custom: readonly string[] = []): string[] {
  return [...new Set(allLists(custom).filter((l) => ids.includes(l.id)).flatMap((l) => l.words))];
}

/**
 * A choice that can deal a board: known lists only, in the order they're listed, Custom only
 * if it has words, and at least 25 words in all. Short of that, Classic is ticked too.
 */
export function fitLists(ids: readonly WordListId[], custom: readonly string[]): WordListId[] {
  const chosen = allLists(custom)
    .filter((l) => ids.includes(l.id) && l.words.length > 0)
    .map((l) => l.id);
  if (wordsFrom(chosen, custom).length >= BOARD_SIZE) return chosen;
  return allLists(custom)
    .map((l) => l.id)
    .filter((id) => id === "classic" || chosen.includes(id));
}

// ---------- Custom words ----------

/** Longer words get too small on a card, which shrinks them to fit on one line. */
export const MAX_WORD_LENGTH = 16;
export const MAX_CUSTOM_WORDS = 1000;

export type CleanedWords = {
  words: string[];
  /** How many were left out as repeats. */
  repeats: number;
  /** Words left out for being longer than MAX_WORD_LENGTH. */
  tooLong: string[];
  /** How many were left out past MAX_CUSTOM_WORDS. */
  overLimit: number;
};

/**
 * The words in text typed or pasted by the players: one per line, or separated by commas,
 * semicolons or tabs. Trimmed, inner spaces squeezed, quotes around them dropped, and lower
 * case like the built-in lists (cards show them in capitals).
 */
export function cleanWords(text: string): CleanedWords {
  const words: string[] = [];
  const tooLong: string[] = [];
  let repeats = 0;
  let overLimit = 0;
  for (const piece of text.split(/[\n\r,;\t]+/)) {
    const word = piece
      .trim()
      .replace(/^["'“‘]+|["'”’]+$/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!word) continue;
    if (word.length > MAX_WORD_LENGTH) {
      if (!tooLong.includes(word)) tooLong.push(word);
    } else if (words.includes(word)) repeats++;
    else if (words.length >= MAX_CUSTOM_WORDS) overLimit++;
    else words.push(word);
  }
  return { words, repeats, tooLong, overLimit };
}

// ---------- Saving ----------

// Keeps its old name (from when the game was called Codenames), so saved games and
// settings carry over.
const STORAGE_KEY = "codenames:wordlists:v1";
const CUSTOM_KEY = "callsign:custom:v1";

/** The chosen lists, made to fit (see fitLists); Classic if nothing usable was saved. */
export function parseWordLists(json: string | null, custom: readonly string[] = []): WordListId[] {
  try {
    const saved: unknown = json === null ? null : JSON.parse(json);
    if (Array.isArray(saved)) {
      const ids = allLists(custom)
        .map((l) => l.id)
        .filter((id) => saved.includes(id));
      if (ids.length) return fitLists(ids, custom);
    }
  } catch {
    // broken: fall back to the default
  }
  return [...DEFAULT_LISTS];
}

export function loadWordLists(custom: readonly string[]): WordListId[] {
  try {
    return parseWordLists(localStorage.getItem(STORAGE_KEY), custom);
  } catch {
    return [...DEFAULT_LISTS]; // storage blocked
  }
}

export function saveWordLists(ids: readonly WordListId[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Private mode or storage full: the choice just won't stick.
  }
}

/** The saved custom words, cleaned again in case they were edited by hand. */
export function parseCustomWords(json: string | null): string[] {
  try {
    const saved: unknown = json === null ? null : JSON.parse(json);
    if (Array.isArray(saved)) {
      return cleanWords(saved.filter((w): w is string => typeof w === "string").join("\n")).words;
    }
  } catch {
    // broken: no custom words
  }
  return [];
}

export function loadCustomWords(): string[] {
  try {
    return parseCustomWords(localStorage.getItem(CUSTOM_KEY));
  } catch {
    return []; // storage blocked
  }
}

export function saveCustomWords(words: readonly string[]): void {
  try {
    if (words.length) localStorage.setItem(CUSTOM_KEY, JSON.stringify(words));
    else localStorage.removeItem(CUSTOM_KEY);
  } catch {
    // Private mode or storage full: the words last until the page is closed.
  }
}
