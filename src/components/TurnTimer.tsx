import { useEffect, useState } from "react";

// An optional clock for the current turn. It counts up, to show how long a turn is taking, not
// down: there's no time limit, and nobody is rushed.

// Keeps its old name (from when the game was called Codenames), so saved games and
// settings carry over.
const STORAGE_KEY = "codenames:timer:v1";

export const loadTimerOn = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
};

export const saveTimerOn = (on: boolean) => {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode or storage full: the choice just won't stick.
  }
};

/** 75 seconds as "1:15", an hour and a bit as "1:02:05". */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** Time since `since`, updated every second. Only this ticks: the board doesn't re-render. */
export default function TurnTimer({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [since]);

  return <span className="tally__timer">{formatElapsed(now - since)}</span>;
}
