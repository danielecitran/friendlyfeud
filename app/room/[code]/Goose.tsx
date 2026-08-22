export type GooseMood = "idle" | "happy" | "sad";

/** Friendly Feud mascot. Inline SVG (no image asset) so it costs nothing to load. */
export function Goose({ mood = "idle", size = 120 }: { mood?: GooseMood; size?: number }) {
  const bodyBob = mood === "happy" ? "-6" : "0";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label={`Gans ist ${mood}`}
      role="img"
    >
      {/* water */}
      <ellipse cx="60" cy="104" rx="44" ry="8" fill="currentColor" opacity="0.15" />
      <g transform={`translate(0 ${bodyBob})`}>
        {/* body */}
        <ellipse cx="58" cy="78" rx="34" ry="24" fill="#f7fafc" stroke="#1a202c" strokeWidth="3" />
        {/* neck + head */}
        <path
          d="M74 62 C 80 40, 84 34, 90 30"
          stroke="#1a202c"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M74 62 C 80 40, 84 34, 90 30"
          stroke="#f7fafc"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="92" cy="27" r="9" fill="#f7fafc" stroke="#1a202c" strokeWidth="3" />
        {/* beak */}
        <path d="M100 25 l 12 3 l -12 5 z" fill="#f6ad55" stroke="#1a202c" strokeWidth="2" />
        {/* eye */}
        {mood === "happy" ? (
          <path d="M89 25 q 3 -3 6 0" stroke="#1a202c" strokeWidth="2" fill="none" strokeLinecap="round" />
        ) : mood === "sad" ? (
          <path d="M89 27 q 3 3 6 0" stroke="#1a202c" strokeWidth="2" fill="none" strokeLinecap="round" />
        ) : (
          <circle cx="92" cy="26" r="1.8" fill="#1a202c" />
        )}
        {/* wing */}
        <path
          d="M44 74 q 16 -10 30 2 q -14 8 -30 -2 z"
          fill="#e2e8f0"
          stroke="#1a202c"
          strokeWidth="2.5"
        />
      </g>
    </svg>
  );
}
