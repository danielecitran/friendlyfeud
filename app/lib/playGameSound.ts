import { GAME_ASSETS } from "./gameAssets";

const clips = new Map<string, HTMLAudioElement>();

function play(src: string) {
  if (typeof window === "undefined") return;
  let clip = clips.get(src);
  if (!clip) {
    clip = new Audio(src);
    clip.preload = "auto";
    clips.set(src, clip);
  }
  clip.currentTime = 0;
  void clip.play().catch(() => {});
}

export function playBuzzSound() {
  play(GAME_ASSETS.buzzSound);
}

export function playJoinSound() {
  play(GAME_ASSETS.joinSound);
}

export function playWinSound() {
  play(GAME_ASSETS.winSound);
}
