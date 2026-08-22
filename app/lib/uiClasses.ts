/** Shared interaction styles — cursor, hover, active, focus, disabled. */

export const inputField =
  "w-full rounded-xl border border-stroke px-4 py-3 shadow-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted/50 focus:border-ink/30 focus:ring-2 focus:ring-ink/10";

export const btnPrimary =
  "rounded-xl bg-ink px-5 py-3.5 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-wood active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-ink disabled:active:scale-100";

export const btnPrimaryCompact =
  "rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-cream shadow-sm transition-all hover:bg-wood active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-ink disabled:active:scale-100";

export const btnSecondary =
  "rounded-xl border border-stroke bg-white py-3.5 text-sm font-semibold shadow-sm transition-all hover:border-ink/25 hover:bg-cream active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white disabled:active:scale-100";

export const btnGhost =
  "text-sm text-muted underline-offset-2 transition-colors hover:text-ink hover:underline active:opacity-70";

export const btnChip =
  "rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-ink shadow-sm transition-all hover:bg-cream active:scale-[0.97]";

export const btnShop =
  "shrink-0 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-cream transition-all hover:bg-wood active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35";

export const btnToggle = (active: boolean) =>
  `flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
    active
      ? "bg-ink text-cream shadow-sm"
      : "border border-stroke bg-white shadow-sm hover:border-ink/25 hover:bg-cream"
  }`;

export const btnVote = (active: boolean) =>
  `rounded-xl py-3.5 text-sm font-semibold transition-all active:scale-[0.98] ${
    active
      ? "bg-ink text-cream shadow-sm"
      : "border border-stroke bg-white text-ink shadow-sm hover:border-ink/25 hover:bg-cream"
  }`;

export const btnAccent =
  "block rounded-xl bg-gold py-3 text-center text-sm font-bold text-ink shadow-sm transition-all hover:brightness-105 active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-35";

export const linkPillDark =
  "inline-flex items-center rounded-full border border-cream/25 bg-cream/10 px-4 py-2 text-sm font-medium text-cream transition-all hover:bg-cream/20 active:scale-[0.98]";

export const linkPill =
  "inline-flex shrink-0 items-center gap-2 rounded-full border border-ink/10 bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition-all hover:border-ink/20 hover:bg-cream hover:shadow-md active:scale-[0.98]";
