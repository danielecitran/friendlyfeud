"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { GAME_ASSETS } from "../../../lib/gameAssets";
import { teamLabel, teamName } from "../../../lib/gameUi";
import { TeamSlots } from "./TeamSlots";
import type { Player, Team } from "../../../lib/types";

export function TeamBuzzer({
  team,
  players,
  meId,
  scores,
  money,
  armed,
  lit,
  frozen,
  onBuzz,
}: {
  team: Team;
  players: Player[];
  meId: string | null;
  scores: number;
  money: number;
  /** This device may press it (live + own team + not frozen). */
  armed: boolean;
  /** This team currently has the lock (buzzed). */
  lit: boolean;
  frozen: boolean;
  onBuzz: () => void;
}) {
  const [art, setArt] = useState(false);
  const [pressedArt, setPressedArt] = useState(false);
  const mine = players.some((p) => p.id === meId);
  const clickable = armed && !frozen;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <p className="text-sm font-semibold text-ink">
          {teamName(team, mine)}
        </p>
        <p className="mt-1 text-base text-muted">
          <span className="font-bold text-ink">{scores}</span> Punkte
          <span className="mx-2 text-muted/40">·</span>
          <span className="font-semibold text-gold">${money}</span>
        </p>
      </div>

      <TeamSlots players={players} meId={meId} />

      <motion.button
        type="button"
        disabled={!clickable}
        onClick={onBuzz}
        whileTap={clickable ? { scale: 0.92 } : undefined}
        animate={
          lit
            ? { scale: 1.04 }
            : clickable
              ? { scale: [1, 1.03, 1] }
              : { scale: 1 }
        }
        transition={
          clickable && !lit
            ? { repeat: Infinity, duration: 1.4, ease: "easeInOut" }
            : { duration: 0.15 }
        }
        aria-label={`Buzzer Team ${teamLabel(team)}`}
        className={`relative flex h-[7.5rem] w-[7.5rem] items-center justify-center rounded-full transition-shadow ${
          clickable ? "cursor-pointer hover:brightness-110" : "cursor-not-allowed"
        } ${frozen ? "opacity-40" : ""}`}
      >
        <span
          className={`absolute inset-0 rounded-full ${
            lit ? "shadow-[0_0_0_6px_rgba(224,177,74,0.35)]" : "shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
          }`}
          style={{
            background:
              "radial-gradient(circle at 50% 38%, #c4483a 0%, #8b1e18 55%, #4a0f0c 100%)",
            boxShadow: lit
              ? "inset 0 8px 12px rgba(255,220,180,0.25), 0 0 0 6px rgba(224,177,74,0.35)"
              : "inset 0 8px 12px rgba(255,255,255,0.18), inset 0 -10px 14px rgba(0,0,0,0.35)",
          }}
        />
        <img
          src={GAME_ASSETS.buzzer}
          alt=""
          className={`absolute inset-0 h-full w-full object-contain ${art ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setArt(true)}
          onError={() => setArt(false)}
        />
        <img
          src={GAME_ASSETS.buzzerPressed}
          alt=""
          className={`absolute inset-0 h-full w-full object-contain ${
            pressedArt && lit ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setPressedArt(true)}
          onError={() => setPressedArt(false)}
        />
        <span className="relative z-10 text-xs font-bold text-cream drop-shadow">
          {frozen ? "Gesperrt" : lit ? "Dran" : "Buzzern"}
        </span>
      </motion.button>
    </div>
  );
}
