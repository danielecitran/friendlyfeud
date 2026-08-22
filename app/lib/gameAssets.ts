/** Dateien nach `public/game/` legen — erreichbar unter `/game/...`. */

export const GAME_ASSETS = {
  buzzer: "/game/buzzer.png",
  buzzerPressed: "/game/buzzer-pressed.png",
  buzzSound: "/game/quack_5.mp3",
  /** VP9 + Alpha — Chrome, Firefox, Edge */
  refereeWebm: "/game/referee.webm",
  /** HEVC + Alpha — Safari */
  refereeHevc: "/game/referee-hevc.mp4",
} as const;
