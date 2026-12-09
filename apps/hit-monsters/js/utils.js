const PLAYER_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u;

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
