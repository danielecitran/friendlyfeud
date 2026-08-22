"use client";

import type { Player } from "../../../lib/types";
import { MAX_PLAYERS_PER_TEAM } from "../../../lib/gameConstants";

export function TeamSlots({
  players,
  meId,
  max = MAX_PLAYERS_PER_TEAM,
}: {
  players: Player[];
  meId: string | null;
  max?: number;
}) {
  const slots: Array<Player | null> = Array.from({ length: max }, (_, i) => players[i] ?? null);

  return (
    <div className="flex justify-center gap-3">
      {slots.map((player, i) => {
        const isMe = player?.id === meId;
        const offline = player && !player.connected;

        return (
          <div key={player?.id ?? `slot-${i}`} className="flex w-14 flex-col items-center gap-1.5">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                player
                  ? isMe
                    ? "bg-ink text-cream"
                    : "bg-cream text-ink shadow-sm"
                  : "border border-dashed border-ink/20 bg-cream/30 text-muted/40"
              } ${offline ? "opacity-45" : ""}`}
            >
              {player ? player.name.slice(0, 1).toUpperCase() : "·"}
            </div>
            <span
              className={`max-w-full truncate text-center text-[11px] leading-tight ${
                player ? (isMe ? "font-semibold text-ink" : "text-muted") : "text-muted/50"
              } ${offline ? "line-through opacity-60" : ""}`}
            >
              {player ? (isMe ? "Du" : player.name) : "Frei"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
