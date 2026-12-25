import { GAME_STATE } from "./config.js";

export const GAME_EVENTS = Object.freeze({
  START: "start",
  END_ROUND: "end-round",
  SETTLE: "settle",
  RESET: "reset"
});

export const getNextGameState = (state, event) => {
  switch (event) {
    case GAME_EVENTS.START:
    case GAME_EVENTS.RESET:
      return GAME_STATE.PLAYING;
    case GAME_EVENTS.END_ROUND:
      return state === GAME_STATE.PLAYING ? GAME_STATE.ROUND_ENDED : state;
    case GAME_EVENTS.SETTLE:
      return state === GAME_STATE.ROUND_ENDED ? GAME_STATE.SETTLED : state;
    default:
      return state;
  }
};

export const getTimerRemaining = (deadline, now = Date.now()) => {
  const end = Number(deadline);
  const current = Number(now);
  if (!Number.isFinite(end) || !Number.isFinite(current)) {
    return 0;
  }
  return Math.max(0, Math.ceil((end - current) / 1000));
};

export const getDeadline = (now, seconds) => {
  const current = Number(now);
  const time = Number(seconds);
  if (!Number.isFinite(current) || !Number.isFinite(time)) {
    return current;
  }
  return current + Math.max(0, time) * 1000;
};

export const addTime = (deadline, seconds) => {
  const end = Number(deadline);
  const extra = Number(seconds);
  if (!Number.isFinite(end) || !Number.isFinite(extra)) {
    return end;
  }
  return end + extra * 1000;
};

export const getDifficulty = (remaining) => {
  const time = Number(remaining) || 0;
  if (time > 20) {
    return "early";
  }
  if (time > 10) {
    return "mid";
  }
  return "late";
};

export const getSpawnRange = (remaining) => {
  switch (getDifficulty(remaining)) {
    case "early":
      return { min: 1, max: 2 };
    case "mid":
      return { min: 2, max: 3 };
    default:
      return { min: 3, max: 4 };
  }
};

export const MAX_ACTIVE_BILLS = 12;
export const BILL_LIFETIME_MIN_MS = 4000;
export const BILL_LIFETIME_MAX_MS = 6000;
export const CLOCK_BONUS_SECONDS = 5;
export const COMBO_WINDOW_MS = 1200;

// Denomination tiers: 100 is common/slow, 1000 is rare/fast. All bills
// render at the same size; only rarity and speed differ.
export const DENOMINATIONS = Object.freeze([
  Object.freeze({ image: "one-hundred", score: 100, weight: 0.6, width: 100, speedScale: 0.75 }),
  Object.freeze({ image: "five-hundred", score: 500, weight: 0.3, width: 100, speedScale: 1 }),
  Object.freeze({ image: "one-thousand", score: 1000, weight: 0.1, width: 100, speedScale: 1.45 })
]);

export const pickDenomination = (roll = Math.random()) => {
  const value = Number.isFinite(Number(roll)) ? Number(roll) : 0;
  let cumulative = 0;
  for (const denomination of DENOMINATIONS) {
    cumulative += denomination.weight;
    if (value < cumulative) {
      return denomination;
    }
  }
  return DENOMINATIONS[DENOMINATIONS.length - 1];
};

export const getComboRate = (combo, baseRate = 1) => {
  const steps = Math.max(0, Math.floor(Number(combo) || 0) - 1);
  return Math.min(1.7, (Number(baseRate) || 1) + steps * 0.04);
};

export const getFallDurationRange = (remaining) => {
  switch (getDifficulty(remaining)) {
    case "early":
      return { min: 1800, max: 2600 };
    case "mid":
      return { min: 1500, max: 2200 };
    default:
      return { min: 1000, max: 1600 };
  }
};
