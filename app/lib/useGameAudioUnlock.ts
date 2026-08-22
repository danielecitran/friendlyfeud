"use client";

import { useEffect } from "react";
import { unlockGameAudio } from "./playGameSound";

/** Aktiviert Audio nach der ersten Tap-/Tastatur-Geste im Raum. */
export function useGameAudioUnlock() {
  useEffect(() => {
    const unlock = () => unlockGameAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);
}
