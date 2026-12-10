const DEFAULT_API_DOMAIN = "https://pocket-arcade.up.railway.app";

export const API_DOMAIN =
  (typeof window !== "undefined" && window.RESCUE_MONEY_API) || DEFAULT_API_DOMAIN;

export const JACKPOT_BASE = 888888;

export const GAME_STATE = Object.freeze({
  PLAYING: 1,
  ROUND_ENDED: 2,
  SETTLED: 3
});
