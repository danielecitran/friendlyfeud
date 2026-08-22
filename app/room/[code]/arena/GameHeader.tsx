import Link from "next/link";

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

      <Link
        href="/"
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink/10 bg-cream/90 px-4 py-2 text-sm font-medium text-ink shadow-sm transition-all hover:border-ink/20 hover:bg-cream hover:shadow-md active:scale-[0.98]"
      >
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
