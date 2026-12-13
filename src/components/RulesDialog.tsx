import { useEffect, useRef } from "react";

type Props = { open: boolean; onClose: () => void };

/** How to play, following the board game's rules, written for playing on this board. */
export default function RulesDialog({ open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Start at the top. Left to itself, the browser focuses Close and scrolls down to it.
      titleRef.current?.focus();
      dialog.scrollTop = 0;
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dossier dossier--rules"
      aria-labelledby="rules-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dossier__body">
        <p className="dossier__stamp">Briefing</p>
        <h2 id="rules-title" ref={titleRef} tabIndex={-1} className="dossier__title">
          How to play
        </h2>

        <div className="rules">
          <h3>The mission</h3>
          <p>
            Two teams, red and blue, race to find their secret agents among the 25 words. Each team chooses one
            player to be its spymaster. Only the spymasters know which word belongs to which team.
          </p>
          <ul>
            <li>
              Press <b>Spymasters</b> to show the QR code. Only the spymasters scan it, and keep their phones hidden.
            </li>
            <li>
              The team that goes first has 9 agents to find, and the other team has 8. The other cards are 7
              innocent bystanders and 1 assassin.
            </li>
          </ul>

          <h3>Giving a clue</h3>
          <p>
            On your team's turn, your spymaster gives a one-word clue and a number, such as <i>“Ocean: 2”</i>. The
            number tells your team how many words the clue points to.
          </p>
          <ul>
            <li>The clue must be about the words' meaning, not their spelling or their place on the board.</li>
            <li>It can't be a word on the board, or part of one.</li>
            <li>Spymasters give no other hints: no comments, gestures or reactions.</li>
          </ul>

          <h3>Guessing</h3>
          <p>Your team discusses the clue, then clicks a word. The card shows who it was:</p>
          <ul>
            <li>
              <b>Your team's agent:</b> correct, and you can guess again.
            </li>
            <li>
              <b>An innocent bystander:</b> your turn is over.
            </li>
            <li>
              <b>The other team's agent:</b> your turn is over, and it counts for them.
            </li>
            <li>
              <b>The assassin:</b> your team loses immediately.
            </li>
          </ul>
          <p>
            You must make at least one guess each turn. You can keep guessing up to one more than the clue's number,
            or press <b>End turn</b> to stop early.
          </p>

          <h3>Winning</h3>
          <p>The first team to have all its agents found wins, even if the other team found the last one by mistake.</p>

          <p className="rules__credit">
            Inspired by <i>Codenames</i> by Vlaada Chvátil. Not affiliated with Czech Games Edition.
          </p>
        </div>

        <button type="button" className="button" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
