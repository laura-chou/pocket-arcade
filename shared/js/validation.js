// Validation shared by the three games and by the API's request rules.
const PLAYER_CONTROL_PATTERN = /[\p{Cc}\u2028\u2029]/u;
const PLAYER_VISIBLE_PATTERN = /[\p{L}\p{N}\p{P}\p{S}]/u;
const SUBMISSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const PLAYER_MAX_LENGTH = 20;
export const SCORE_MIN = 1;

export const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

export const isValidPlayerName = (value) => {
  const name = String(value ?? "").trim();
  return name.length >= 1
    && name.length <= PLAYER_MAX_LENGTH
    && PLAYER_VISIBLE_PATTERN.test(name)
    && !PLAYER_CONTROL_PATTERN.test(name);
};

export const isValidScore = (value) => {
  const score = String(value ?? "");
  if (!/^(0|[1-9]\d*)$/.test(score)) {
    return false;
  }
  return BigInt(score) >= BigInt(SCORE_MIN);
};

export const isValidSubmissionId = (value) => {
  return typeof value === "string" && SUBMISSION_ID_PATTERN.test(value);
};

export const createSubmissionId = () => {
  if (typeof globalThis !== "undefined"
    && globalThis.crypto
    && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};
