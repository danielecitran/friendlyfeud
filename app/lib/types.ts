export type Team = "A" | "B";

export type Phase =
  | "lobby"
  | "prep"
  | "live"
  | "answering"
  | "stealing"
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

export interface GameState {
  code: string;
  phase: Phase;
  players: Player[];
  hostId: string | null;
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
}
