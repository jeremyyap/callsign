import { useEffect, useMemo, useState } from "react";
import SpymasterDialog from "./components/SpymasterDialog";
import { endTurn, guess, loadBoard, newBoard, otherTeam, saveBoard, showAll, status } from "./boardState";
import { Agent, type Team } from "./game";
import { encodeMap } from "./mapCode";

const agentNames: Record<Agent, string> = {
  [Agent.Neutral]: "innocent bystander",
  [Agent.Red]: "red agent",
  [Agent.Blue]: "blue agent",
  [Agent.Assassin]: "assassin",
};

const agentClass: Record<Agent, string> = {
  [Agent.Neutral]: "agent-neutral",
  [Agent.Red]: "agent-red",
  [Agent.Blue]: "agent-blue",
  [Agent.Assassin]: "agent-assassin",
};

const teamNames: Record<Team, string> = { [Agent.Red]: "Red", [Agent.Blue]: "Blue" };

// A game saved before a refresh, if there is one.
const saved = loadBoard();

export default function Board() {
  const [board, setBoard] = useState(() => saved ?? newBoard());
  const code = useMemo(() => encodeMap(board.map), [board.map]);
  const { left, outcome } = status(board);
  const turnName = teamNames[board.turn];
  const turnLabel = (team: Team) => (
    <span className={`tally__turn tally__turn--${teamNames[team].toLowerCase()}`} aria-hidden="true">
      {!outcome && board.turn === team && `${teamNames[team]}'s turn`}
    </span>
  );
  const teamCount = (team: Team) => (
    <span className={`tally__team ${agentClass[team]} ${!outcome && team === board.turn ? "tally__team--turn" : ""}`}>
      {teamNames[team]} <span className="tally__count">{left[team]}</span>
      <span className="visually-hidden"> agents left</span>
    </span>
  );
  // Spymasters need the map for a freshly dealt board, not for one restored after a refresh.
  const [dialogOpen, setDialogOpen] = useState(!saved);

  useEffect(() => saveBoard(board), [board]);

  const startNewGame = () => {
    setBoard(newBoard());
    setDialogOpen(true);
  };

  return (
    <>
      <header className="toolbar">
        <h1 className="wordmark">Codenames</h1>
        <div className="toolbar__buttons">
          <button type="button" className="button button--accent" onClick={() => setDialogOpen(true)}>
            Spymasters
          </button>
          <button type="button" className="button" onClick={() => setBoard(showAll)}>
            Show all
          </button>
          <button type="button" className="button" onClick={startNewGame}>
            New game
          </button>
        </div>
      </header>

      <main className={outcome ? "board board--over" : "board"} aria-label="Codenames">
        {board.words.map((word, i) => {
          const agent = board.map[i];
          const revealed = board.revealed[i];
          const classes = ["card"];
          // Revealed cards show their colour. Covered cards were guessed, so their word fades too.
          if (revealed) classes.push("card--revealed", agentClass[agent]);
          if (board.covered[i]) classes.push("card--covered");
          return (
            <button
              key={`${code}-${i}`}
              type="button"
              className={classes.join(" ")}
              onClick={() => setBoard((b) => guess(b, i))}
              aria-label={revealed ? `${word}: ${agentNames[agent]}` : word}
            >
              <span className="card__face">
                <span className="card__word">{word}</span>
              </span>
            </button>
          );
        })}

        {/* Always present, so screen readers announce the outcome when it appears. */}
        <div className="verdict" role="status">
          {outcome && (
            <p className={`verdict__stamp verdict__stamp--${teamNames[outcome.team].toLowerCase()}`}>
              <span className="verdict__title">{teamNames[outcome.team]} team wins</span>
              <span className="verdict__note">
                {outcome.kind === "win"
                  ? `All ${teamNames[outcome.team].toLowerCase()} agents found`
                  : `${teamNames[otherTeam(outcome.team)]} team contacted the assassin`}
              </span>
            </p>
          )}
        </div>
      </main>

      <footer className={outcome ? "tally tally--over" : "tally"}>
        <div className="tally__side tally__side--red">
          {turnLabel(Agent.Red)}
          {teamCount(Agent.Red)}
        </div>
        {outcome ? (
          <span />
        ) : (
          <button type="button" className="button button--small" onClick={() => setBoard(endTurn)}>
            End turn
          </button>
        )}
        <div className="tally__side tally__side--blue">
          {teamCount(Agent.Blue)}
          {turnLabel(Agent.Blue)}
        </div>
        {/* Announced when the turn passes, e.g. after a wrong guess. */}
        <span className="visually-hidden" role="status">
          {!outcome && `${turnName}'s turn`}
        </span>
      </footer>

      <SpymasterDialog code={code} open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
}
