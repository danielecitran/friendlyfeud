export type GooseMood = "idle" | "happy" | "sad";

/** Simple static mascot. No motion. */
export function Goose({ mood = "idle", size = 72 }: { mood?: GooseMood; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label={`Gans ist ${mood}`}
      role="img"
    >
      <ellipse cx="58" cy="78" rx="34" ry="24" fill="#ffffff" stroke="#111111" strokeWidth="3" />
      <path
        d="M74 62 C 80 40, 84 34, 90 30"
        stroke="#111111"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M74 62 C 80 40, 84 34, 90 30"
        stroke="#ffffff"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="92" cy="27" r="9" fill="#ffffff" stroke="#111111" strokeWidth="3" />
      <path d="M100 25 l 12 3 l -12 5 z" fill="#dddddd" stroke="#111111" strokeWidth="2" />
      {mood === "happy" ? (
        <path d="M89 25 q 3 -3 6 0" stroke="#111111" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : mood === "sad" ? (
        <path d="M89 27 q 3 3 6 0" stroke="#111111" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <circle cx="92" cy="26" r="1.8" fill="#111111" />
      )}
    </svg>
  );
}
