import { Agent } from "../game";

// The symbol stamped faintly behind the word on a revealed card. Each kind of card has its own
// shape, so they can be told apart without relying on colour: a fedora for red agents, a
// magnifying glass for blue agents, a coffee cup for bystanders and a crosshair for the assassin.

const shapes: Record<Agent, { viewBox: string; art: React.ReactNode }> = {
  [Agent.Red]: {
    viewBox: "0 0 100 50",
    art: (
      <g fill="currentColor">
        <rect x="6" y="34" width="88" height="8" rx="4" />
        <path d="M24 37 30 10q20 9 40 0l6 27z" />
      </g>
    ),
  },
  [Agent.Blue]: {
    viewBox: "0 0 100 100",
    art: (
      <g fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="42" cy="42" r="23" strokeWidth="7" />
        <path d="M59 59 84 84" strokeWidth="11" />
      </g>
    ),
  },
  [Agent.Neutral]: {
    viewBox: "0 0 100 100",
    art: (
      <g fill="currentColor" transform="translate(4 -8)">
        <path d="M22 40h46v16a23 23 0 0 1-46 0z" />
        <path fillRule="evenodd" d="M66 44h6a10 10 0 0 1 0 20h-8l2-6h6a4 4 0 0 0 0-8h-6z" />
        <ellipse cx="45" cy="82" rx="30" ry="4" />
      </g>
    ),
  },
  [Agent.Assassin]: {
    viewBox: "0 0 100 100",
    art: (
      <>
        <g fill="none" stroke="currentColor" strokeWidth="3">
          <circle cx="50" cy="50" r="34" />
          <circle cx="50" cy="50" r="16" strokeWidth="1.5" />
          <path d="M50 4v30M50 66v30M4 50h30M66 50h30" />
        </g>
        <circle cx="50" cy="50" r="2.6" fill="currentColor" />
      </>
    ),
  },
};

export default function CardSymbol({ agent, className = "card__symbol" }: { agent: Agent; className?: string }) {
  const { viewBox, art } = shapes[agent];
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true" focusable="false">
      {art}
    </svg>
  );
}

/** The rough edge of the stamped colour, used by .card__ink in styles.css. Rendered once. */
export function InkFilter() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <filter id="ink-edge">
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="2" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="6" />
      </filter>
    </svg>
  );
}
