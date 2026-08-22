export type Team = "A" | "B";

export type Phase =
  | "lobby"
  | "prep"
  | "live"
  | "answering"
  | "stealing"
  | "voting"
  | "reveal"
  | "gameover";

export interface Player {
  id: string;
  name: string;
  team: Team;
  connected: boolean;
}

export interface LastResult {
  correct: boolean;
  awardedTeam?: Team;
  points?: number;
  money?: number;
  steal?: boolean;
  reason?: string;
}

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  cost: number;
  /** Price after the trailing-team discount. */
  price: number;
  needsTarget: boolean;
}

export interface ShopView {
  open: boolean;
  discountPct: number;
  alreadyBought: boolean;
  nextDifficulty: number | null;
  items: ShopItem[];
  /** Connected opponents, for items that target one person. */
  targets: { id: string; name: string }[];
  purchased: { id: string; name: string; targetName: string | null }[];
}

export type Notice =
  | { kind: "freeze"; byTeam: Team }
  | { kind: "sack"; byTeam: Team; targetName: string };

export interface GameState {
  code: string;
  phase: Phase;
  players: Player[];
  hostId: string | null;
  /** True when nobody volunteered as quizmaster — lobby/reveal run on timers. */
  autoHost: boolean;
  scores: Record<Team, number>;
  money: Record<Team, number>;
  round: { index: number; total: number };
  question: { prompt: string; difficulty: number; category: string } | null;
  buzzedBy: { id: string; name: string; team: Team } | null;
  stealTeam: Team | null;
  deadline: number | null;
  /** Server's clock at broadcast time, so clients can correct for clock drift. */
  serverNow: number;
  /** `deadline` rebased onto this device's clock at receipt. Set by useGameSocket. */
  deadlineLocal?: number | null;
  lastResult: LastResult | null;
  answer: string | null;
  winner: Team | "TIE" | null;
  /** Shown during voting: the guess everyone is judging. */
  guess: { text: string; name: string; team: Team } | null;
  vote: { mine: boolean | null; voted: number; total: number } | null;

  // --- shop / powerups ---
  /** This device's player is blacked out this round ("Sack über den Kopf"). */
  sacked: boolean;
  /** Only sent to the team that bought the hint. */
  hint: string | null;
  frozen: { team: Team; until: number } | null;
  /** `frozen.until` rebased onto this device's clock. Set by useGameSocket. */
  frozenLocal?: number | null;
  /** Public sabotage announcements for the current question. */
  notices: Notice[];
  /** Null until the player is in a team. */
  shop: ShopView | null;
}
