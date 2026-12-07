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
