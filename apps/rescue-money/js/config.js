import { resolveApiDomain } from "../../../shared/js/config.js";

export const API_DOMAIN = resolveApiDomain("RESCUE_MONEY_API");

export const JACKPOT_BASE = 888888;

export const GAME_STATE = Object.freeze({
  PLAYING: 1,
  ROUND_ENDED: 2,
  SETTLED: 3
});
