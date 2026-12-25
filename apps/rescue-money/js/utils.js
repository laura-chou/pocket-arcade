import { isValidPlayerName } from "../../../shared/js/validation.js";

export {
  PLAYER_MAX_LENGTH,
  createSubmissionId,
  escapeHtml,
  isValidPlayerName,
  isValidScore,
  isValidSubmissionId
} from "../../../shared/js/validation.js";

export const PLAYER_KEY = "rescueMoneyPlayer";
export const ROUND_PLAYER_KEY = "roundPlayer";

export const normalizePlayerName = (value) => {
  const name = String(value ?? "").trim();
  return isValidPlayerName(name) ? name : "";
};

export const resolveRoundPlayer = (roundPlayer, savedPlayer) => {
  return normalizePlayerName(roundPlayer) || normalizePlayerName(savedPlayer);
};

export const getBasePath = (pathname) => {
  const path = String(pathname ?? "/");
  const htmlIndex = path.lastIndexOf("/html/");
  if (htmlIndex !== -1) {
    return path.slice(0, htmlIndex + 1);
  }
  const lastSlash = path.lastIndexOf("/");
  return lastSlash >= 0 ? path.slice(0, lastSlash + 1) : "/";
};

export const getLocalItem = (key) => {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

export const removeLocalItem = (key) => {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage can be unavailable in private browsing.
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
