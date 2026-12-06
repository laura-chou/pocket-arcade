import { SCORE } from "./constants";

const MONEY_PATTERN = /^(0|[1-9]\d*)$/;
const PLAYER_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u;

export const normalizePlayerName = (value: string): string => value.trim();

export const isValidPlayerName = (value: string): boolean => {
  const name = normalizePlayerName(value);
  return name.length >= SCORE.PLAYER_MIN_LENGTH
    && name.length <= SCORE.PLAYER_MAX_LENGTH
    && PLAYER_PATTERN.test(name);
};

export const isValidScore = (value: string): boolean => {
  if (!MONEY_PATTERN.test(value)) {
    return false;
  }
  const score = BigInt(value);
  return score >= BigInt(SCORE.MIN) && score <= BigInt(SCORE.MAX);
};
