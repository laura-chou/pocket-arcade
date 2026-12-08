const PLAYER_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u;
const SUBMISSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const PLAYER_MAX_LENGTH = 20;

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
    && PLAYER_PATTERN.test(name);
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

export const getCharacterId = (character) => {
  const id = Number(character);
  return [1, 2, 3, 4].includes(id) ? id : 1;
};
