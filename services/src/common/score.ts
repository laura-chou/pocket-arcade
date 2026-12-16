import { SCORE } from "./constants";

export const MONEY_PATTERN = /^(0|[1-9]\d*)$/;
const PLAYER_CONTROL_PATTERN = /[\p{Cc}\u2028\u2029]/u;
const PLAYER_VISIBLE_PATTERN = /[\p{L}\p{N}\p{P}\p{S}]/u;
const SUBMISSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const normalizePlayerName = (value: string): string => value.trim();

export const isValidSubmissionId = (value: unknown): value is string => {
  return typeof value === "string" && SUBMISSION_ID_PATTERN.test(value);
};

export const isValidPlayerName = (value: string): boolean => {
  const name = normalizePlayerName(value);
  return name.length >= SCORE.PLAYER_MIN_LENGTH
    && name.length <= SCORE.PLAYER_MAX_LENGTH
    && PLAYER_VISIBLE_PATTERN.test(name)
    && !PLAYER_CONTROL_PATTERN.test(name);
};

export const isValidScore = (value: string): boolean => {
  if (!MONEY_PATTERN.test(value)) {
    return false;
  }
  return BigInt(value) >= BigInt(SCORE.MIN);
};
