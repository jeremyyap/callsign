import { useEffect, useId, useRef, useState } from "react";
import { BOARD_SIZE } from "../game";
import { allLists, wordsFrom, type WordListId } from "../wordLists";

type Props = {
  soundOn: boolean;
  onSound: (on: boolean) => void;
  timerOn: boolean;
  onTimer: (on: boolean) => void;
  onRules: () => void;
  lists: readonly WordListId[];
  onLists: (ids: WordListId[]) => void;
  custom: readonly string[];
  onEditCustom: () => void;
};

/**
 * The ☰ button and the slip of paper it opens: settings you set once (sound, turn timers) and
 * the rules. It stays open while you flip switches; a click outside or Escape closes it.
 */
export default function OptionsMenu({
  soundOn,
  onSound,
  timerOn,
  onTimer,
  onRules,
  lists,
  onLists,
  custom,
  onEditCustom,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="options" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="button button--menu"
        aria-label="Options"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {open && (
        <div id={panelId} className="options__panel" role="group" aria-label="Options">
          <p className="options__title" aria-hidden="true">
            Options
          </p>
          <Switch label="Sound" on={soundOn} onChange={onSound} />
          <Switch label="Turn timers" on={timerOn} onChange={onTimer} />
          <fieldset className="options__lists">
            <legend className="options__label">Word lists</legend>
            {allLists(custom).map((list) => {
              const on = lists.includes(list.id);
              const without = lists.filter((id) => id !== list.id);
              // Unticking can't leave fewer words than a board needs.
              const needed = on && wordsFrom(without, custom).length < BOARD_SIZE;
              const editCustom = () => {
                setOpen(false);
                onEditCustom();
              };
              if (list.id === "custom" && list.words.length === 0) {
                return (
                  <button key={list.id} type="button" className="options__add" onClick={editCustom}>
                    + Add your own words
                  </button>
                );
              }
              return (
                <div key={list.id} className="options__list-row">
                  <label className="options__list" title={needed ? `A board needs at least ${BOARD_SIZE} words` : undefined}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={needed}
                      onChange={() =>
                        onLists(on ? without : allLists(custom).map((l) => l.id).filter((id) => id === list.id || lists.includes(id)))
                      }
                    />
                    <span>{list.name}</span>
                    <span className="options__count">{list.words.length} words</span>
                  </label>
                  {list.id === "custom" && (
                    <button type="button" className="options__edit" onClick={editCustom}>
                      Edit
                    </button>
                  )}
                </div>
              );
            })}
            <p className="options__note">From the next new game</p>
          </fieldset>
          <button
            type="button"
            className="options__link"
            onClick={() => {
              setOpen(false);
              onRules();
            }}
          >
            How to play <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** A row with an Off / On switch, like the boxes on a typed form. */
function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  const labelId = useId();
  return (
    <div className="options__row">
      <span id={labelId} className="options__label">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={labelId}
        className="switch"
        onClick={() => onChange(!on)}
      >
        <span className={on ? "" : "switch__set"}>Off</span>
        <span className={on ? "switch__set" : ""}>On</span>
      </button>
    </div>
  );
}
