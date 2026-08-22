"use client";

import { motion } from "motion/react";
import { teamLabel } from "../../../lib/gameUi";
import type { GameState, Team } from "../../../lib/types";

const CONFETTI = ["🎉", "🏆", "⭐", "🎊", "✨", "🦆"];

function ConfettiBit({ emoji, index }: { emoji: string; index: number }) {
  const x = (index % 3) * 28 - 28;
  const delay = index * 0.08;
  return (
    <motion.span
      className="pointer-events-none absolute text-xl select-none"
      initial={{ opacity: 0, y: -12, x, scale: 0.4, rotate: -20 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y: [-12, -36, -20, 8],
        rotate: [-20, 12, -8, 24],
        scale: [0.4, 1.15, 1, 0.85],
      }}
      transition={{ duration: 1.6, delay, ease: "easeOut" }}
      aria-hidden
    >
      {emoji}
    </motion.span>
  );
}

export function GameOverCelebration({
  state,
  myTeam,
}: {
  state: GameState;
  myTeam: Team;
}) {
  if (state.phase !== "gameover") return null;

  const tie = state.winner === "TIE";
  const winnerTeam = state.winner && state.winner !== "TIE" ? state.winner : null;
  const winners = winnerTeam
    ? state.players.filter((p) => p.team === winnerTeam)
    : [];
  const iWon = winnerTeam === myTeam;

  const title = tie
    ? "Unentschieden!"
    : iWon
      ? "Ihr habt gewonnen!"
      : `Team ${teamLabel(winnerTeam!)} gewinnt!`;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-4"
      aria-live="polite"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.72, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-stroke bg-white px-6 py-6 text-center shadow-[0_16px_48px_rgba(15,42,40,0.18)]"
      >
        <div className="relative mx-auto mb-3 h-10 w-full">
          {CONFETTI.map((emoji, i) => (
            <ConfettiBit key={emoji} emoji={emoji} index={i} />
          ))}
        </div>

        <motion.p
          initial={{ scale: 0.5 }}
          animate={{ scale: [0.5, 1.12, 1] }}
          transition={{ delay: 0.15, duration: 0.45 }}
          className="text-4xl"
          aria-hidden
        >
          {tie ? "🤝" : "🏆"}
        </motion.p>

        <motion.h2
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-2 text-2xl font-bold tracking-tight text-ink"
        >
          {title}
        </motion.h2>

        {!tie && winners.length > 0 && (
          <motion.ul
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 } },
            }}
            className="mt-4 flex flex-col gap-1.5"
          >
            {winners.map((p) => (
              <motion.li
                key={p.id}
                variants={{
                  hidden: { opacity: 0, x: -10 },
                  show: { opacity: 1, x: 0 },
                }}
                className="rounded-xl bg-floor/15 px-3 py-2 text-sm font-semibold text-ink"
              >
                {p.name}
              </motion.li>
            ))}
          </motion.ul>
        )}

        {tie && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-4 text-sm text-muted"
          >
            Beide Teams gleich stark — Rematch?
          </motion.p>
        )}

        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="mt-5 flex justify-center gap-6 text-sm"
        >
          <p>
            <span className="text-muted">Team 1</span>{" "}
            <strong className="text-gold">${state.money.A}</strong>
          </p>
          <p>
            <span className="text-muted">Team 2</span>{" "}
            <strong className="text-gold">${state.money.B}</strong>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
