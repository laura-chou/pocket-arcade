export const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

export const moneyFormat = (money) => {
  return new Intl.NumberFormat("zh-TW").format(money);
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
