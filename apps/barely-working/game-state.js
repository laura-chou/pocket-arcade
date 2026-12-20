import { COLLEAGUES, COMPANY_UNLOCK_RESIGNS, RANKS } from "./game-data.js";

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
export const clampInt = (value, min, max) => Math.round(clamp(toNumber(value), min, max));
export const formatNumber = (value) => Math.round(toNumber(value)).toLocaleString("zh-TW");
export const rand = (min, max) => Math.random() * (max - min) + min;
export const randInt = (min, max) => Math.floor(rand(min, max + 1));
export const pick = (items) => items[Math.floor(Math.random() * items.length)];

export function getRank(count) {
  const safeCount = Math.max(0, Math.floor(toNumber(count)));
  return RANKS[Math.min(safeCount, RANKS.length - 1)];
}

export const RESIGN_THRESHOLDS = [1100, 1750, 2850, 5200];

export function getResignThreshold(count) {
  const safeCount = Math.max(0, Math.floor(toNumber(count)));
  if (safeCount < RESIGN_THRESHOLDS.length) return RESIGN_THRESHOLDS[safeCount];
  const last = RESIGN_THRESHOLDS[RESIGN_THRESHOLDS.length - 1];
  return Math.round(last * Math.pow(1.65, safeCount - (RESIGN_THRESHOLDS.length - 1)));
}

export function createFreshToday() {
  return {
    earned: 0,
    customerEarned: 0,
    skyEarned: 0,
    bossEarned: 0,
    served: 0,
    pats: 0,
    coffees: 0,
    dodged: 0,
    bossDodged: 0,
    bossStared: 0,
    bossCaught: 0,
    customers: [],
    unpaidLeave: false,
  };
}

export function createFreshLifetime() {
  return {
    earned: 0,
    customerEarned: 0,
    skyEarned: 0,
    bossEarned: 0,
    served: 0,
    pats: 0,
    coffees: 0,
    dodged: 0,
    bossDodged: 0,
    bossStared: 0,
    bossCaught: 0,
    resigns: 0,
    rageQuits: 0,
    compensation: 0,
  };
}

export function getRetirementAmount(coins) {
  return clampInt(coins, 0, 99999999);
}

export const STANCE_ENDING_QUOTES = {
  calm: "「把員工當人，也把自己當人。在這個業界，你活得像個都市傳說。」",
  hustle: "「把公司做大，把良心縮小。你沒有改變職場，你只是成了職場本身。」",
};

export const DEFAULT_ENDING_QUOTE = "「你沒有改變職場，你只是存夠了錢，成功買斷了自己的人生。」";

export function getStanceEndingQuote(stanceId) {
  return STANCE_ENDING_QUOTES[stanceId] || DEFAULT_ENDING_QUOTE;
}

export const ENDING_TITLE_REASONS = {
  "職場觀察家": "解鎖所有同事圖鑑",
  "離職單批發商": "情緒性裸辭至少 2 次",
  "勞工局 VIP": "硬派應對至少 40 次 · 硬漢率 ≥60%",
  "液體續命專家": "喝過至少 80 杯飲品",
  "會議室受災戶": "被 Boss 抓到至少 30 次",
  "完美轉身大師": "0 次裸辭 · 光榮離職至少 4 次",
  "平安下莊": "成功遊玩至退休",
};

export function getEndingTitle(data = {}) {
  const handled = (data.bossDodged || 0) + (data.bossStared || 0);
  const hardRatio = handled ? (data.bossStared || 0) / handled : 0;
  if ((data.unlockedCount || 0) >= COLLEAGUES.length) return "職場觀察家";
  if ((data.rageQuitCount || 0) >= 2) return "離職單批發商";
  if ((data.bossStared || 0) >= 40 && hardRatio >= 0.6) return "勞工局 VIP";
  if ((data.coffees || 0) >= 80) return "液體續命專家";
  if ((data.bossCaught || 0) >= 30) return "會議室受災戶";
  if ((data.rageQuitCount || 0) === 0 && (data.resignCount || 0) >= COMPANY_UNLOCK_RESIGNS) return "完美轉身大師";
  return "平安下莊";
}

export function getEndingTitleInfo(data = {}) {
  const title = getEndingTitle(data);
  return { title, reason: ENDING_TITLE_REASONS[title] || ENDING_TITLE_REASONS["平安下莊"] };
}

export function getProgressRatio(current, target) {
  const safeTarget = toNumber(target);
  if (safeTarget <= 0) return 0;
  return clamp(toNumber(current) / safeTarget, 0, 1);
}
