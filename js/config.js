const DEFAULT_API_DOMAIN = "https://game-api.up.railway.app";

export const API_DOMAIN =
  (typeof window !== "undefined" && window.RESCUE_MONEY_API) || DEFAULT_API_DOMAIN;

export const GAME_STATE = Object.freeze({
  PLAYING: 1,
  ROUND_ENDED: 2,
  SETTLED: 3
});
