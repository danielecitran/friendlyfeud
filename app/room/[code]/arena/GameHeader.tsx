import Link from "next/link";
import { linkPill } from "../../../lib/uiClasses";

export function GameHeader({
  code,
  roundIndex,
  roundTotal,
  showRound,
}: {
  code: string;
  roundIndex?: number;
  roundTotal?: number;
  showRound?: boolean;
}) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-6">
      <div className="min-w-0">
        <p className="text-xs text-muted">Raumcode</p>
        <p className="font-mono text-lg font-medium tracking-[0.35em] text-ink">{code}</p>
      </div>

      {showRound && roundIndex != null && roundTotal != null ? (
        <p className="text-sm text-muted">
          Frage {roundIndex + 1} / {roundTotal}
        </p>
      ) : (
        <span className="flex-1" aria-hidden />
      )}

      <Link href="/" className={linkPill}>
        <svg
          aria-hidden
          className="h-4 w-4 text-muted"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Verlassen
      </Link>
    </header>
  );
}
