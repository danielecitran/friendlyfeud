import { GAME_ASSETS } from "./gameAssets";

let clip: HTMLAudioElement | null = null;

export function playBuzzSound() {
  if (typeof window === "undefined") return;
  if (!clip) {
    clip = new Audio(GAME_ASSETS.buzzSound);
    clip.preload = "auto";
  }
  clip.currentTime = 0;
  void clip.play().catch(() => {});
}
