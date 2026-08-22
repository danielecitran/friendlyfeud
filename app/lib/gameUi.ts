import type { GameState, Notice, Team } from "./types";

export const teamLabel = (t: Team) => (t === "A" ? "1" : "2");

export function teamName(_t: Team, mine: boolean): string {
  if (mine) return "Dein Team";
  return "Gegnerisches Team";
}

export function noticeText(n: Notice): string {
  if (n.kind === "freeze") return `Team ${teamLabel(n.byTeam)} hat den Gegner-Buzzer eingefroren.`;
  return `Team ${teamLabel(n.byTeam)} hat ${n.targetName} einen Sack über den Kopf gezogen.`;
}

export function statusLine(
  state: GameState,
  ctx?: { amHost?: boolean; autoHost?: boolean },
): string {
  if (state.phase === "prep") return "Die Frage kommt gleich.";
  if (state.phase === "live") return "Wer zuerst buzzert, darf antworten.";
  if (state.phase === "answering" && state.buzzedBy) {
    return `${state.buzzedBy.name} antwortet für Team ${teamLabel(state.buzzedBy.team)}.`;
  }
  if (state.phase === "stealing" && state.stealTeam) {
    return `Team ${teamLabel(state.stealTeam)} kann klauen — halbes Geld.`;
  }
  if (state.phase === "reveal") {
    if (state.lastResult?.correct && state.lastResult.awardedTeam) {
      return `Richtig! Team ${teamLabel(state.lastResult.awardedTeam)} bekommt $${state.lastResult.money ?? 0}${
        state.lastResult.steal ? " (Klaue)" : ""
      }.`;
    }
    return "Keiner hatte die richtige Antwort.";
  }
  if (state.phase === "lobby") {
    if (ctx?.autoHost) return "Beide Teams bereit — buzzern, um zu starten.";
    if (ctx?.amHost) return "Starte das Spiel, wenn alle da sind.";
    return "Warte auf den Host — er startet das Spiel.";
  }
  if (state.phase === "gameover") {
    if (state.winner === "TIE") return "Unentschieden — gleich viel Geld!";
    if (state.winner) {
      const pot = state.money[state.winner];
      return `Team ${teamLabel(state.winner)} gewinnt mit $${pot}!`;
    }
  }
  return "";
}
