import { GAME_ASSETS } from "./gameAssets";

const clips = new Map<string, HTMLAudioElement>();
const queue: Array<() => void> = [];
let unlocked = false;

const ALL_SOUNDS = [
  GAME_ASSETS.buzzSound,
  GAME_ASSETS.startSound,
  GAME_ASSETS.winSound,
] as const;

function getClip(src: string): HTMLAudioElement {
  let clip = clips.get(src);
  if (!clip) {
    clip = new Audio(src);
    clip.preload = "auto";
    clips.set(src, clip);
  }
  return clip;
}

/** Browser erlauben Audio erst nach einer Nutzer-Geste — einmal aufrufen. */
export function unlockGameAudio() {
  if (unlocked || typeof window === "undefined") return;
  unlocked = true;

  for (const src of ALL_SOUNDS) {
    const clip = getClip(src);
    const vol = clip.volume;
    clip.volume = 0.001;
    clip.currentTime = 0;
    void clip
      .play()
      .then(() => {
        clip.pause();
        clip.currentTime = 0;
        clip.volume = vol;
      })
      .catch(() => {
        clip.volume = vol;
      });
  }

  for (const fn of queue.splice(0)) fn();
}

function play(src: string) {
  if (typeof window === "undefined") return;

  const doPlay = () => {
    const clip = getClip(src);
    clip.currentTime = 0;
    void clip.play().catch(() => {});
  };

  if (!unlocked) {
    queue.push(doPlay);
    return;
  }
  doPlay();
}

export function playBuzzSound() {
  play(GAME_ASSETS.buzzSound);
}

export function playStartSound() {
  play(GAME_ASSETS.startSound);
}

export function playWinSound() {
  play(GAME_ASSETS.winSound);
}
