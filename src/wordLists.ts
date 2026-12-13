import { words as classic } from "./words/classic";
import { words as duet } from "./words/duet";
import { words as singapore } from "./words/singapore";

// The word lists a board can be drawn from, and which ones the players have chosen.

export type WordListId = "classic" | "duet" | "singapore";

export type WordList = { id: WordListId; name: string; words: readonly string[] };

export const wordLists: readonly WordList[] = [
  { id: "classic", name: "Classic", words: classic },
  { id: "duet", name: "Duet", words: duet },
  { id: "singapore", name: "Singapore", words: singapore },
];

export const DEFAULT_LISTS: readonly WordListId[] = ["classic"];

/** All the words in these lists, each once (a word can be in more than one list). */
export function wordsFrom(ids: readonly WordListId[]): string[] {
  return [...new Set(wordLists.filter((l) => ids.includes(l.id)).flatMap((l) => l.words))];
}

// ---------- Saving the choice ----------

// Keeps its old name (from when the game was called Codenames), so saved games and
// settings carry over.
const STORAGE_KEY = "codenames:wordlists:v1";

/** The chosen lists: at least one, known ones only, in the order they're listed. */
export function parseWordLists(json: string | null): WordListId[] {
  try {
    const saved: unknown = json === null ? null : JSON.parse(json);
    if (Array.isArray(saved)) {
      const ids = wordLists.map((l) => l.id).filter((id) => saved.includes(id));
      if (ids.length) return ids;
    }
  } catch {
    // broken: fall back to the default
  }
  return [...DEFAULT_LISTS];
}

export function loadWordLists(): WordListId[] {
  try {
    return parseWordLists(localStorage.getItem(STORAGE_KEY));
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
