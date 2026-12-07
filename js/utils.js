export const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

export const PLAYER_MAX_LENGTH = 20;
export const SCORE_MIN = 1;
export const SUBMISSION_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const getBasePath = (pathname) => {
  const path = String(pathname ?? "/");
  const htmlIndex = path.lastIndexOf("/html/");
  if (htmlIndex !== -1) {
    return path.slice(0, htmlIndex + 1);
  }
  const lastSlash = path.lastIndexOf("/");
  return lastSlash >= 0 ? path.slice(0, lastSlash + 1) : "/";
};

const PLAYER_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u;

export const isValidPlayerName = (value) => {
  const name = String(value ?? "").trim();
  return name.length >= 1
    && name.length <= PLAYER_MAX_LENGTH
    && PLAYER_PATTERN.test(name);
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

export const getLocalItem = (key) => {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

export const setLocalItem = (key, value) => {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage can be unavailable in private browsing or when quota is full.
  }
};

export const parseMoney = (value) => {
  if (typeof value === "bigint") {
    return value >= 0n ? value : null;
  }
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  }
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) {
    return null;
  }
  return BigInt(text);
};

export const moneyFormat = (money) => {
  return new Intl.NumberFormat("zh-TW").format(parseMoney(money) ?? 0n);
};

export const randInt = (min, max) => {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  return Math.floor(Math.random() * (high - low + 1)) + low;
};

export const randNumber = (max) => randInt(1, max);

export const randNumberWithMin = (min, max) => randInt(min, max);

export const toAmount = (value) => {
  if (value == null) {
    return null;
  }
  if (typeof value === "object") {
    for (const key of ["data", "amount", "jackpot", "value"]) {
      if (key in value) {
        return toAmount(value[key]);
      }
    }
    return null;
  }
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
};
