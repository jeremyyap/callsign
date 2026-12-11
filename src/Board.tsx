import { useState } from "react";
import SpymasterDialog from "./components/SpymasterDialog";
import { Agent, randomMap, randomWords } from "./game";
import { encodeMap } from "./mapCode";

type Game = { words: string[]; map: Agent[]; code: string };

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

function newGame(): Game {
  const map = randomMap();
  return { words: randomWords(), map, code: encodeMap(map) };
}

const none = () => Array<boolean>(25).fill(false);

export default function Board() {
  const [game, setGame] = useState(newGame);
  // Revealed cards show their colour. Covered cards were guessed, so their word is hidden too;
  // "Show all" reveals every card without covering it.
  const [revealed, setRevealed] = useState(none);
  const [covered, setCovered] = useState(none);
  const [dialogOpen, setDialogOpen] = useState(true);

  const guess = (i: number) => {
    if (revealed[i]) return;
    setRevealed((r) => r.map((v, j) => v || j === i));
    setCovered((c) => c.map((v, j) => v || j === i));
  };

  const startNewGame = () => {
    setGame(newGame());
    setRevealed(none());
    setCovered(none());
    setDialogOpen(true);
  };

  return (
    <>
      <main className="board" aria-label="Codenames">
        {game.words.map((word, i) => {
          const agent = game.map[i];
          const classes = ["card"];
          if (revealed[i]) classes.push("card--revealed", agentClass[agent]);
          if (covered[i]) classes.push("card--covered");
          return (
            <button
              key={`${game.code}-${i}`}
              type="button"
              className={classes.join(" ")}
              onClick={() => guess(i)}
              aria-label={revealed[i] ? `${word}: ${agentNames[agent]}` : word}
            >
              <span className="card__face">
                <span className="card__word">{word}</span>
              </span>
            </button>
          );
        })}
      </main>

      <footer className="toolbar">
        <h1 className="wordmark">Codenames</h1>
        <div className="toolbar__buttons">
          <button type="button" className="button button--accent" onClick={() => setDialogOpen(true)}>
            Spymasters
          </button>
          <button type="button" className="button" onClick={() => setRevealed(Array(25).fill(true))}>
            Show all
          </button>
          <button type="button" className="button" onClick={startNewGame}>
            New game
          </button>
        </div>
      </footer>

      <SpymasterDialog code={game.code} open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
}
