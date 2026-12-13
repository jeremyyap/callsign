import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { MAX_CUSTOM_WORDS, MAX_WORD_LENGTH, cleanWords } from "../wordLists";

type Props = {
  open: boolean;
  words: readonly string[];
  onSave: (words: string[]) => void;
  onClose: () => void;
};

// A file bigger than this is surely not a word list.
const MAX_FILE_BYTES = 200_000;

/**
 * The players' own words for the Custom list: typed or pasted, or loaded from a text file.
 * It says as you type how many words there are and which were left out. Only Save keeps the
 * changes; clicking outside doesn't close it, so typing isn't lost by accident.
 */
export default function CustomWordsDialog({ open, words, onSave, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setText(words.join("\n"));
      setFileError(null);
      dialog.showModal();
      textRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, words]);

  const cleaned = cleanWords(text);
  const count = cleaned.words.length;
  const leftOut = [
    cleaned.repeats && `${cleaned.repeats} ${cleaned.repeats === 1 ? "repeat" : "repeats"}`,
    cleaned.overLimit && `${cleaned.overLimit} over the ${MAX_CUSTOM_WORDS.toLocaleString("en")}-word limit`,
  ].filter(Boolean);

  const loadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // so the same file can be chosen again
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setFileError(`${file.name} is too big for a word list.`);
      return;
    }
    const loaded = await file.text();
    setFileError(null);
    // Added to what's there, so several files can be combined.
    setText((t) => (t.trim() ? `${t.trimEnd()}\n${loaded}` : loaded));
  };

  return (
    <dialog ref={ref} className="dossier dossier--custom" aria-labelledby="custom-title" onClose={onClose}>
      <form
        className="dossier__body"
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(cleaned.words);
        }}
      >
        <h2 id="custom-title" className="dossier__title">
          Custom words
        </h2>
        <label className="custom__label" htmlFor="custom-words">
          One per line, or separated by commas.
        </label>
        <textarea
          id="custom-words"
          ref={textRef}
          className="custom__text"
          rows={9}
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          hidden
          onChange={loadFile}
        />
        <div className="custom__tools">
          <button type="button" className="button button--small custom__tool" onClick={() => fileRef.current?.click()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v4.5h16V15" />
            </svg>
            Load a file…
          </button>
          <button
            type="button"
            className="button button--small custom__tool"
            onClick={() => {
              setText("");
              textRef.current?.focus();
            }}
            disabled={!text}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
            Clear
          </button>
        </div>

        <div className="custom__status" aria-live="polite">
          <p>
            <b>
              {count} {count === 1 ? "word" : "words"}
            </b>
            {leftOut.length > 0 && <> ({leftOut.join(" and ")} left out)</>}
          </p>
          {cleaned.tooLong.length > 0 && (
            <p className="custom__warning">
              Over {MAX_WORD_LENGTH} letters, left out: {cleaned.tooLong.slice(0, 5).join(", ")}
              {cleaned.tooLong.length > 5 && ` and ${cleaned.tooLong.length - 5} more`}
            </p>
          )}
          {fileError && <p className="custom__warning">{fileError}</p>}
        </div>

        <div className="dossier__actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button--danger">
            Save
          </button>
        </div>
      </form>
    </dialog>
  );
}
