import { request } from "../../../shared/js/api.js";
import { createSubmissionId, getLocalItem, isValidPlayerName, isValidScore,
  isValidSubmissionId, normalizePlayerName, removeLocalItem, ROUND_PLAYER_KEY,
  randNumberWithMin, setLocalItem } from "./utils.js";
import { API_DOMAIN, GAME_STATE } from "./config.js";

const domain = API_DOMAIN;
const rescueMoneyUrl = `${domain}/rescue-money`;
const jackpotUrl = `${domain}/jackpot`;
const SUBMISSION_ID_KEY = "scoreSubmissionId";
export const PENDING_SCORE_KEY = "rescueMoneyPendingScore";

export { request };

const parseStoredJson = (key) => {
  const raw = getStoreItem(key);
  if (raw == null) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const getTimer = () => {
  const time = Number.parseInt(getStoreItem("time") ?? "", 10);
  return Number.isFinite(time) ? Math.max(0, time) : 30;
};

export const getWalletMoney = () => {
  const raw = getStoreItem("wallet");
  if (raw && /^\d+$/.test(raw)) {
    try {
      return BigInt(raw);
    } catch {
      return 0n;
    }
  }
  return 0n;
};

const getDefaultFallTime = () => {
  const maxFallTime = Math.max(10, getTimer() - 1);
  return randNumberWithMin(10, maxFallTime);
};

const normalizeClockInfo = (stored) => {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return null;
  }
  const fallTime = Number(stored.fallTime);
  return {
    fallTime: Number.isFinite(fallTime) ? Math.max(0, fallTime) : getDefaultFallTime(),
    isCatch: stored.isCatch === true,
    isFall: false
  };
};

export const getClockInfo = () => {
  const normalized = normalizeClockInfo(parseStoredJson("clock"));
  const info = normalized ?? {
    fallTime: getDefaultFallTime(),
    isCatch: false,
    isFall: false
  };
  setStoreItem("clock", JSON.stringify(info));
  return info;
};

const normalizeLottoInfo = (stored) => {
  if (!Array.isArray(stored) || stored.length === 0) {
    return null;
  }
  return stored.map((item, index) => {
    const fallTime = Number(item?.fallTime);
    return {
      id: index + 1,
      fallTime: Number.isFinite(fallTime) ? Math.max(0, fallTime) : getDefaultFallTime(),
      isCatch: item?.isCatch === true,
      isFall: false,
      isChoose: item?.isChoose === true
    };
  });
};

export const getLottoInfo = () => {
  const info = normalizeLottoInfo(parseStoredJson("lotto")) ?? [];
  // Both tickets are scheduled independently up front; catching the clock
  // is not a prerequisite for the second ticket to appear.
  while (info.length < 2) {
    info.push({
      id: info.length + 1,
      fallTime: getDefaultFallTime(),
      isCatch: false,
      isFall: false,
      isChoose: false
    });
  }
  setStoreItem("lotto", JSON.stringify(info));
  return info;
};

export const getProcess = () => {
  const stored = Number.parseInt(getStoreItem("process") ?? "", 10);
  if (Number.isInteger(stored)
    && stored >= GAME_STATE.PLAYING
    && stored <= GAME_STATE.SETTLED) {
    return stored;
  }
  setStoreItem("process", GAME_STATE.PLAYING);
  return GAME_STATE.PLAYING;
};

export const setStoreItem = (key, value) => {
  try {
    sessionStorage.setItem(key, String(value));
  } catch {
    // Session storage can be unavailable; the in-memory game still works.
  }
};

export const getStoreItem = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

export const removeStorage = (process) => {
  try {
    switch (process) {
      case GAME_STATE.ROUND_ENDED:
        sessionStorage.removeItem("time");
        sessionStorage.removeItem("deadline");
        sessionStorage.removeItem("lotto");
        sessionStorage.removeItem("clock");
        sessionStorage.removeItem(SUBMISSION_ID_KEY);
        break;
      default:
        sessionStorage.removeItem("process");
        sessionStorage.removeItem("time");
        sessionStorage.removeItem("deadline");
        sessionStorage.removeItem("lotto");
        sessionStorage.removeItem("clock");
        sessionStorage.removeItem("wallet");
        sessionStorage.removeItem("connect");
        sessionStorage.removeItem(ROUND_PLAYER_KEY);
        sessionStorage.removeItem(SUBMISSION_ID_KEY);
        break;
    }
  } catch {
    // Ignore storage failures during cleanup.
  }
};

export const getJackpot = async () => {
  return await request({
    url: jackpotUrl,
    method: "GET",
    timeout: 4000,
    dataType: "text"
  });
};

export const createLotteryTicket = async () => {
  return await request({
    url: `${jackpotUrl}/ticket`,
    method: "POST",
    contentType: "application/json",
    data: JSON.stringify({}),
    timeout: 4000
  });
};

export const drawLottery = async (ticketId, number, player) => {
  return await request({
    url: `${jackpotUrl}/draw`,
    method: "POST",
    contentType: "application/json",
    data: JSON.stringify({ ticketId, number: Number(number), player }),
    timeout: 6000
  });
};

export const getJackpotHistory = async (limit = 10) => {
  return await request({
    url: `${jackpotUrl}/history`,
    method: "GET",
    data: { limit, win: true },
    timeout: 4000
  });
};

export const getSubmissionId = () => {
  const stored = getStoreItem(SUBMISSION_ID_KEY);
  if (isValidSubmissionId(stored)) {
    return stored;
  }
  const submissionId = createSubmissionId();
  setStoreItem(SUBMISSION_ID_KEY, submissionId);
  return submissionId;
};

export const insertPlayer = async (player, money, submissionId = getSubmissionId()) => {
  return await request({
    url: `${rescueMoneyUrl}/create`,
    method: "POST",
    contentType: "application/json",
    headers: submissionId ? { "Idempotency-Key": submissionId } : {},
    data: JSON.stringify({ player: player, money: money })
  });
};

export const savePendingScore = ({ name, wallet, submissionId } = {}) => {
  const player = normalizePlayerName(name);
  const money = String(wallet ?? "");
  if (!player || !isValidScore(money)) {
    return null;
  }
  const pending = {
    name: player,
    wallet: money,
    submissionId: isValidSubmissionId(submissionId) ? submissionId : createSubmissionId(),
    savedAt: Date.now()
  };
  setLocalItem(PENDING_SCORE_KEY, JSON.stringify(pending));
  return pending;
};

export const getPendingScore = () => {
  try {
    const parsed = JSON.parse(getLocalItem(PENDING_SCORE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    const name = normalizePlayerName(parsed.name);
    const wallet = String(parsed.wallet ?? "");
    if (!name || !isValidScore(wallet) || !isValidPlayerName(name)) {
      return null;
    }
    return {
      name,
      wallet,
      submissionId: isValidSubmissionId(parsed.submissionId)
        ? parsed.submissionId
        : createSubmissionId(),
      savedAt: Number(parsed.savedAt) || 0
    };
  } catch {
    return null;
  }
};

export const clearPendingScore = () => {
  removeLocalItem(PENDING_SCORE_KEY);
};

export const submitPendingScore = async () => {
  const pending = getPendingScore();
  if (!pending) {
    return { ok: false, pending: null };
  }
  const result = await insertPlayer(pending.name, pending.wallet, pending.submissionId);
  if (result.ok) {
    clearPendingScore();
  }
  return { ...result, pending };
};

export const getLeaderboardPage = async ({ page = 1, limit = 10, q = "", skip = 0 } = {}) => {
  const data = { page, limit };
  if (skip > 0) {
    data.skip = skip;
  }
  if (q) {
    data.q = q;
  }
  return await request({ url: rescueMoneyUrl, method: "GET", data });
};

export const getTopFivePlayers = async () => {
  return await request({ url: `${rescueMoneyUrl}/top5`, method: "GET" });
};

export const connectServer = () => {
  setStoreItem("connect", false);
  return new Promise((resolve) => {
    $.ajax({
      url: domain,
      method: "GET",
      timeout: 5000,
      success: function () {
        setStoreItem("connect", true)
        resolve({ ok: true, maintenance: false, status: 200 });
      },
      error: function (xhr) {
        const status = xhr?.status ?? 0;
        resolve({ ok: false, maintenance: status === 503, status });
      }
    });
  });
};
