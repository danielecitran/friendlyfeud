/** Dateien nach `public/game/` legen — erreichbar unter `/game/...`. */

export const GAME_ASSETS = {
  buzzer: "/game/buzzer.png",
  buzzerPressed: "/game/buzzer-pressed.png",
  buzzSound: "/game/quack_5.mp3",
  startSound: "/game/32cde8ce-80b3-4309-ac1b-aa62b5f4409c.mp3",
  winSound: "/game/7e9eac3a-fd73-400b-a0e6-c99ffcc2b1bf.mp3",
  /** VP9 + Alpha — Chrome, Firefox, Edge */
  refereeWebm: "/game/referee.webm",
  /** HEVC + Alpha — Safari */
  refereeHevc: "/game/referee-hevc.mp4",
} as const;
