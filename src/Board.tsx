import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { paperLook } from "./paper";
import { loadSoundOn, play, playFlips, saveSoundOn, type Sound } from "./sound";
import CardSymbol, { InkFilter } from "./components/CardSymbol";
import ConfirmDialog from "./components/ConfirmDialog";
import RulesDialog from "./components/RulesDialog";
import TurnTimer, { loadTimerOn, saveTimerOn } from "./components/TurnTimer";
import OptionsMenu from "./components/OptionsMenu";
import {
  dealWords,
  fitLists,
  loadCustomWords,
  loadThemeRange,
  loadWordLists,
  saveCustomWords,
  saveThemeRange,
  saveWordLists,
  type ThemeRange,
  type WordListId,
} from "./wordLists";
import CustomWordsDialog from "./components/CustomWordsDialog";
import HandlerDialog from "./components/HandlerDialog";
import TurnBanner, { handoverReason, randomLook, type Handover } from "./components/TurnBanner";
import {
  canEndTurn,
  endTurn,
  guess,
  loadBoard,
  newBoard,
  otherTeam,
  saveBoard,
  showAll,
  status,
  turnPassedBy,
} from "./boardState";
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
  // The word lists new boards are drawn from, and the players' own words for Custom.
  // Changing them doesn't touch the board in play.
  const [custom, setCustom] = useState(loadCustomWords);
  const [lists, setLists] = useState(() => loadWordLists(custom));
  const chooseLists = (ids: WordListId[]) => {
    setLists(ids);
    saveWordLists(ids);
  };
  const [customOpen, setCustomOpen] = useState(false);
  const saveCustom = (words: string[]) => {
    setCustom(words);
    saveCustomWords(words);
    // Words just added are ticked, ready for the next game.
    const wanted: WordListId[] = custom.length === 0 && words.length > 0 ? [...lists, "custom"] : lists;
    chooseLists(fitLists(wanted, words));
    setCustomOpen(false);
  };
  // How many theme words each board gets, when they're mixed into Classic or Duet.
  const [themeRange, setThemeRange] = useState(loadThemeRange);
  const chooseThemeRange = (range: ThemeRange) => {
    setThemeRange(range);
    saveThemeRange(range);
  };
  const deal = () => newBoard(dealWords(lists, custom, themeRange));
  const [board, setBoard] = useState(() => saved ?? deal());
  const code = useMemo(() => encodeMap(board.map), [board.map]);
  const { left, outcome } = status(board);
  const turnName = teamNames[board.turn];
  const turnLabel = (team: Team) => (
    <span className={`tally__turn tally__turn--${teamNames[team].toLowerCase()}`} aria-hidden="true">
      {/* Mounted afresh each time the turn arrives, so it slides in. With the timer on, the
          time taken so far this turn stands in for the words. */}
      {!outcome && board.turn === team && (
        <span className="tally__turn-text">
          {timerOn ? <TurnTimer since={board.timerStarted} /> : `${teamNames[team]}'s turn`}
        </span>
      )}
    </span>
  );
  // The team's symbol sits towards the middle of the page, its count towards the edge.
  const teamCount = (team: Team) => (
    <span className={`tally__team ${agentClass[team]} ${!outcome && team === board.turn ? "tally__team--turn" : ""}`}>
      <span className="visually-hidden">{teamNames[team]} team: </span>
      <span className="tally__count">{left[team]}</span>
      <CardSymbol agent={team} className="tally__symbol" />
      <span className="visually-hidden"> agents left</span>
    </span>
  );
  // Handlers need the map for a freshly dealt board, not for one restored after a refresh.
  const [dialogOpen, setDialogOpen] = useState(!saved);
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => saveBoard(board), [board]);

  // The banner for the latest wrong guess that handed the turn over. Not saved: a refresh
  // shouldn't replay it.
  const [handover, setHandover] = useState<Handover | null>(null);
  const clearHandover = useCallback(() => setHandover(null), []);

  // Cards turned over since the page loaded, and how long each waits before flipping (Show all
  // turns them over one after another). Cards already face up after a refresh don't flip again.
  const [flips, setFlips] = useState<Record<number, number>>({});

  const [timerOn, setTimerOn] = useState(loadTimerOn);
  const setTimer = (on: boolean) => {
    setTimerOn(on);
    saveTimerOn(on);
  };

  const [soundOn, setSoundOn] = useState(loadSoundOn);
  const sound = (s: Sound) => soundOn && play(s);
  const setSound = (on: boolean) => {
    setSoundOn(on);
    saveSoundOn(on);
    if (on) play("reveal"); // a sample, so you know it's working
  };

  const pick = (i: number) => {
    const next = guess(board, i);
    if (next === board) return;
    const reason = turnPassedBy(board, i);
    const result = status(next).outcome;
    setBoard(next);
    setFlips((f) => ({ ...f, [i]: 0 }));
    sound("reveal");
    if (result) sound(result.kind === "assassin" ? "assassin" : "win");
    else if (reason) sound("handover");
    // A new pick cuts any banner short; a wrong one starts a new banner.
    setHandover(reason && { id: Date.now(), from: board.turn, to: next.turn, reason, ...randomLook() });
  };

  const passTurn = () => {
    const next = endTurn(board);
    if (next === board) return;
    setBoard(next);
    sound("handover-now");
    setHandover({ id: Date.now(), from: board.turn, to: next.turn, reason: "ended", ...randomLook() });
  };

  const change = (update: (b: typeof board) => typeof board) => {
    setBoard(update);
    setHandover(null);
  };

  const startNewGame = () => {
    change(deal);
    setFlips({});
    setDialogOpen(true);
  };

  // The end-of-game stamp hides when clicked, so the whole board can be looked over.
  // Keyed by the map code, so the next game's stamp shows again.
  const [stampHiddenFor, setStampHiddenFor] = useState<string | null>(null);
  const showStamp = outcome && stampHiddenFor !== code;

  // New game and Show all can't be taken back, so ask first while a game is under way.
  const [confirming, setConfirming] = useState<"new" | "show" | null>(null);
  // The last confirmation asked for, kept after it closes, so the dialog doesn't switch to the
  // other one's words while it fades out.
  const [lastConfirm, setLastConfirm] = useState<"new" | "show">("new");
  useEffect(() => {
    if (confirming) setLastConfirm(confirming);
  }, [confirming]);
  const confirmKind = confirming ?? lastConfirm;
  const inProgress = !outcome && board.covered.some(Boolean);
  const askNewGame = () => (inProgress ? setConfirming("new") : startNewGame());
  const revealAll = () => {
    // Turned over in a random order across about half a second, like a hand sweeping the table.
    const delays: Record<number, number> = {};
    board.revealed.forEach((up, i) => {
      if (!up) delays[i] = Math.round(Math.random() * 500);
    });
    setFlips((f) => ({ ...f, ...delays }));
    if (soundOn) playFlips(Object.values(delays));
    change(showAll);
  };
  const allShown = board.revealed.every(Boolean);
  const askShowAll = () => (outcome ? revealAll() : setConfirming("show"));
  const confirm = () => {
    if (confirming === "new") startNewGame();
    if (confirming === "show") revealAll();
    setConfirming(null);
  };

  return (
    <>
      <header className="toolbar">
        <h1 className="wordmark">Callsign</h1>
        <div className="toolbar__buttons">
          <button type="button" className="button button--accent" onClick={() => setDialogOpen(true)}>
            Handlers
          </button>
          <button
            type="button"
            className="button"
            onClick={askShowAll}
            disabled={allShown}
            title={allShown ? "Every card is showing" : undefined}
          >
            Show all
          </button>
          <button type="button" className="button" onClick={askNewGame}>
            New game
          </button>
          {/* Settings you set once, and the rules, tucked away to keep the toolbar short. */}
          <OptionsMenu
            soundOn={soundOn}
            onSound={setSound}
            timerOn={timerOn}
            onTimer={setTimer}
            onRules={() => setRulesOpen(true)}
            lists={lists}
            onLists={chooseLists}
            custom={custom}
            onEditCustom={() => setCustomOpen(true)}
            themeRange={themeRange}
            onThemeRange={chooseThemeRange}
          />
        </div>
      </header>

      <main className={outcome ? "board board--over" : "board"} aria-label="Callsign">
        {board.words.map((word, i) => {
          const agent = board.map[i];
          const revealed = board.revealed[i];
          const classes = ["card"];
          // Revealed cards show their colour. Covered cards were guessed, so their word fades too.
          if (revealed) classes.push("card--revealed", agentClass[agent]);
          if (board.covered[i]) classes.push("card--covered");
          if (revealed && i in flips) classes.push("card--flip");
          return (
            <button
              key={`${code}-${i}`}
              type="button"
              className={classes.join(" ")}
              style={{ ...paperLook(`${code}-${i}`), ...(flips[i] ? { "--flip-delay": `${flips[i]}ms` } : {}) } as CSSProperties}
              onClick={() => pick(i)}
              aria-label={revealed ? `${word}: ${agentNames[agent]}` : word}
            >
              {revealed && (
                <>
                  <span className="card__ink" aria-hidden="true" />
                  <CardSymbol agent={agent} />
                </>
              )}
              <span className="card__face">
                <span className="card__word" style={{ "--len": word.length } as CSSProperties}>
                  {word}
                </span>
              </span>
            </button>
          );
        })}

        <InkFilter />

        {/* Always present, so screen readers announce the outcome when it appears. */}
        <div className="verdict" role="status">
          {showStamp && (
            <button
              type="button"
              className={[
                "verdict__stamp",
                `verdict__stamp--${teamNames[outcome.team].toLowerCase()}`,
                // A game restored after a refresh shows its stamp straight away.
                Object.keys(flips).length > 0 && "verdict__stamp--after-flip",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setStampHiddenFor(code)}
            >
              <span className="verdict__title">{teamNames[outcome.team]} team wins</span>
              <span className="verdict__note">
                {outcome.kind === "win"
                  ? `All ${teamNames[outcome.team].toLowerCase()} agents found`
                  : `${teamNames[otherTeam(outcome.team)]} team contacted the assassin`}
              </span>
              <span className="verdict__hint">Click to see the board</span>
            </button>
          )}
        </div>

        {handover && <TurnBanner key={handover.id} handover={handover} onDone={clearHandover} />}
      </main>

      <footer className={outcome ? "tally tally--over" : "tally"}>
        <div className="tally__side tally__side--red">
          {turnLabel(Agent.Red)}
          {teamCount(Agent.Red)}
        </div>
        {/* The rules: a team must make at least one guess before it can end its turn. */}
        <button
          type="button"
          className="button button--small"
          onClick={passTurn}
          disabled={!canEndTurn(board)}
          title={outcome ? "The game is over" : canEndTurn(board) ? undefined : "Make at least one guess first"}
        >
          End turn
        </button>
        <div className="tally__side tally__side--blue">
          {teamCount(Agent.Blue)}
          {turnLabel(Agent.Blue)}
        </div>
        {/* Announced when the turn passes, e.g. after a wrong guess. */}
        <span className="visually-hidden" role="status">
          {!outcome && [handover && handoverReason(handover), `${turnName}'s turn`].filter(Boolean).join(". ")}
        </span>
      </footer>

      <HandlerDialog code={code} open={dialogOpen} onClose={() => setDialogOpen(false)} />
      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <CustomWordsDialog open={customOpen} words={custom} onSave={saveCustom} onClose={() => setCustomOpen(false)} />
      <ConfirmDialog
        open={confirming !== null}
        title={confirmKind === "show" ? "Reveal every card?" : "Start a new game?"}
        message={
          confirmKind === "show"
            ? "Everyone will see the whole map, and this game can't go on."
            : "This board and its map will be gone for good."
        }
        confirmLabel={confirmKind === "show" ? "Show all" : "New game"}
        onConfirm={confirm}
        onCancel={() => setConfirming(null)}
      />
    </>
  );
}
