import { useEffect, type CSSProperties } from "react";
import type { TurnPass } from "../boardState";
import { Agent, type Team } from "../game";

export type Handover = {
  id: number;
  from: Team;
  to: Team;
  /** A wrong guess, or "ended" when the team pressed End turn. */
  reason: TurnPass | "ended";
  /** Varied each time so it doesn't feel repetitive: the band's tilt, and which way it sweeps. */
  tilt: number;
  fromRight: boolean;
};

/** A tilt of 2–5 degrees either way: never flat, never silly. */
export const randomLook = () => ({
  tilt: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3),
  fromRight: Math.random() < 0.5,
});

const names: Record<Team, string> = { [Agent.Red]: "Red", [Agent.Blue]: "Blue" };

/** What happened, e.g. "Red team contacted an innocent bystander". Null after End turn: the table saw that. */
export const handoverReason = (h: Handover): string | null =>
  h.reason === "ended"
    ? null
    : `${names[h.from]} team contacted ${h.reason === "bystander" ? "an innocent bystander" : `a ${names[h.to].toLowerCase()} agent`}`;

// Matches the length of the animation in styles.css (.handover), which opens with a 0.3s pause
// so a wrong card's colour registers. After End turn there's nothing to see, so that's skipped.
export const HANDOVER_MS = 2600;
const PAUSE_MS = 300;

/**
 * A title card across the board when the turn passes, after a wrong guess or End turn:
 * the board darkens, a band slashes across, and the new team's name comes into focus
 * under a passing searchlight while the reason types itself out.
 */
export default function TurnBanner({ handover, onDone }: { handover: Handover; onDone: () => void }) {
  // A timer rather than animationend, so it also goes away when animations are turned off.
  const immediate = handover.reason === "ended";
  useEffect(() => {
    const timer = setTimeout(onDone, immediate ? HANDOVER_MS - PAUSE_MS : HANDOVER_MS);
    return () => clearTimeout(timer);
  }, [handover.id, immediate, onDone]);

  const to = names[handover.to];
  const reason = handoverReason(handover);

  return (
    <div
      className={[
        "handover",
        `handover--${to.toLowerCase()}`,
        handover.fromRight && "handover--from-right",
        immediate && "handover--immediate",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--tilt": `${handover.tilt.toFixed(1)}deg` } as CSSProperties}
      aria-hidden="true"
    >
      <div className="handover__band">
        <p className="handover__title">{to}'s turn</p>
        {reason && (
          <p className="handover__note">
            <span className="handover__type">{reason}</span>
          </p>
        )}
      </div>
    </div>
  );
}
