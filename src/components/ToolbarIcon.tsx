/** Phone-size stand-ins for the Sound and Timer buttons' words: a speaker and a stopwatch,
    struck through when off. Hidden on wider screens (.button__icon in styles.css). */
export default function ToolbarIcon({ kind, off }: { kind: "sound" | "timer"; off: boolean }) {
  return (
    <svg
      className="button__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {kind === "sound" ? (
        <>
          <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
          {!off && <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
        </>
      ) : (
        <>
          <circle cx="12" cy="13.5" r="7.5" />
          <path d="M12 13.5V9.5M10 2.5h4M12 2.5v3.5" />
        </>
      )}
      {off && <path d="M3 3l18 18" />}
    </svg>
  );
}
