import { useState, type FormEvent } from "react";
import { Agent, BOARD_SIZE, startingTeam } from "./game";
import { CODE_LENGTH, decodeMap } from "./mapCode";
import CardSymbol, { InkFilter } from "./components/CardSymbol";

const cellClass: Record<Agent, string> = {
  [Agent.Neutral]: "agent-neutral",
  [Agent.Red]: "agent-red",
  [Agent.Blue]: "agent-blue",
  [Agent.Assassin]: "agent-assassin",
};

const cellNames: Record<Agent, string> = {
  [Agent.Neutral]: "bystander",
  [Agent.Red]: "red",
  [Agent.Blue]: "blue",
  [Agent.Assassin]: "assassin",
};

/** The code from a link like spymaster?7KQ2M-XD94F, as the QR code on the board makes. */
const codeFromUrl = readCodeFromUrl();

function readCodeFromUrl(): string {
  try {
    return decodeURIComponent(location.search.slice(1));
  } catch {
    return ""; // a malformed %-escape
  }
}

export default function SpymasterMap() {
  const [input, setInput] = useState(codeFromUrl);
  const [map, setMap] = useState<Agent[] | null>(() => decodeMap(codeFromUrl));
  const [error, setError] = useState(false);

  const show = (e: FormEvent) => {
    e.preventDefault();
    const decoded = decodeMap(input);
    setError(!decoded);
    // Don't leave the last map up next to the error: it could be mistaken for this one.
    setMap(decoded);
  };

  const team = map && startingTeam(map);
  const teamClass = team === Agent.Red ? "keycard--red" : team === Agent.Blue ? "keycard--blue" : "";
  const teamName = team === Agent.Red ? "Red" : "Blue";

  return (
    <main className="spymaster">
      <h1 className="wordmark">Spymasters' map</h1>

      <div className={`keycard ${teamClass}`}>
        {/* Like the key card's four lights, these show the starting team. */}
        <span className="keycard__light keycard__light--top" />
        <span className="keycard__light keycard__light--bottom" />
        <span className="keycard__light keycard__light--left" />
        <span className="keycard__light keycard__light--right" />
        <div
          className="keycard__grid"
          role="img"
          aria-label={
            map
              ? `${teamName} team starts. Rows: ${[0, 1, 2, 3, 4]
                  .map((r) => map.slice(r * 5, r * 5 + 5).map((a) => cellNames[a]).join(", "))
                  .join("; ")}`
              : "No map yet"
          }
        >
          {Array.from({ length: BOARD_SIZE }, (_, i) => (
            <span key={i} className={`keycard__cell ${map ? cellClass[map[i]] : ""}`}>
              {/* Stamped like the board's revealed cards, with the same symbols, so the colours
                  don't have to be told apart by colour alone. */}
              {map && (
                <>
                  <span className="card__ink" />
                  <CardSymbol agent={map[i]} />
                </>
              )}
            </span>
          ))}
        </div>
      </div>

      <form className="code-form" onSubmit={show}>
        <label htmlFor="map-code" className="code-form__label">
          Map code
        </label>
        <div className="code-form__row">
          <input
            id="map-code"
            className="code-form__input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={CODE_LENGTH + 10}
            placeholder="7KQ2M-XD94F"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error}
            aria-describedby={error ? "map-code-error" : undefined}
          />
          <button type="submit" className="button button--accent">
            Show map
          </button>
        </div>
        {error && (
          <p id="map-code-error" className="code-form__error" role="alert">
            That map code doesn't work. Check it against the 10 characters shown on the board.
          </p>
        )}
      </form>
      <InkFilter />
    </main>
  );
}
