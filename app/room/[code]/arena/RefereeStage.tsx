"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Goose, type GooseMood } from "../Goose";
import { GAME_ASSETS } from "../../../lib/gameAssets";
import { teamLabel } from "../../../lib/gameUi";
import { useCountdown } from "../../../lib/useCountdown";
import type { GameState } from "../../../lib/types";

export function RefereeStage({
  state,
  mood,
}: {
  state: GameState;
  mood: GooseMood;
}) {
  const [videoOk, setVideoOk] = useState(true);
  const secs = useCountdown(state.deadlineLocal);
  const q = state.question;
  const showAnswer = state.phase === "reveal" || state.phase === "gameover";

  let headline = "Bereit?";
  if (state.phase === "lobby") headline = "Warten auf Spieler";
  if (state.phase === "gameover") {
    headline =
      state.winner === "TIE"
        ? "Unentschieden"
        : state.winner
          ? `Team ${teamLabel(state.winner)} gewinnt!`
          : "Spiel vorbei";
  }
  if (q && !showAnswer) headline = q.prompt;
  if (showAnswer && state.answer) headline = state.answer;

  return (
    <div className="mx-auto flex w-full max-w-[13rem] flex-col items-center">
      <div className="relative h-[min(26vh,168px)] w-[min(22vw,96px)]">
        {videoOk ? (
          <video
            className="h-full w-full bg-transparent object-contain"
            autoPlay
            loop
            muted
            playsInline
            onError={() => setVideoOk(false)}
          >
            <source src={GAME_ASSETS.refereeWebm} type="video/webm" />
            <source src={GAME_ASSETS.refereeHevc} type='video/mp4; codecs="hvc1"' />
          </video>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <Goose mood={mood} size={88} />
          </div>
        )}
        {secs != null && state.phase !== "lobby" && (
          <div className="absolute top-0 right-0 rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold text-cream">
            {secs}s
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={headline + state.phase}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="mt-3 w-[min(92vw,15rem)] rounded-2xl bg-cream/95 px-4 py-3 text-ink shadow-sm"
        >
          {q && !showAnswer && (
            <p className="mb-1.5 text-xs text-muted">
              {q.category} · ${q.difficulty * 40} · Klaue ${q.difficulty * 20}
            </p>
          )}
          {showAnswer && (
            <p className="mb-1.5 text-xs text-muted">
              {state.phase === "gameover" ? "Ergebnis" : "Antwort"}
            </p>
          )}
          <p className="text-sm leading-snug font-semibold md:text-base">{headline}</p>
          {state.hint && state.phase !== "reveal" && state.phase !== "lobby" && (
            <p className="mt-2 rounded-lg bg-floor/30 px-2.5 py-1.5 text-sm text-ink">
              Tipp: <strong>{state.hint}</strong>
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
