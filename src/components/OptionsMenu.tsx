import { useEffect, useId, useRef, useState } from "react";

type Props = {
  soundOn: boolean;
  onSound: (on: boolean) => void;
  timerOn: boolean;
  onTimer: (on: boolean) => void;
  onRules: () => void;
};

/**
 * The ☰ button and the slip of paper it opens: settings you set once (sound, turn timers) and
 * the rules. It stays open while you flip switches; a click outside or Escape closes it.
 */
export default function OptionsMenu({ soundOn, onSound, timerOn, onTimer, onRules }: Props) {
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
