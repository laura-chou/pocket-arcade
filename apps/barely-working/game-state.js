import { RANKS } from "./game-data.js";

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

export function getResignThreshold(count) {
  const safeCount = Math.max(0, Math.floor(toNumber(count)));
  if (safeCount === 0) return 300;
  if (safeCount === 1) return 800;
  if (safeCount === 2) return 2000;
  return 2000 * Math.pow(2, safeCount - 2);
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

export function createFreshWeek() {
  return {
    key: "",
    earned: 0,
    customerEarned: 0,
    skyEarned: 0,
    bossEarned: 0,
    served: 0,
    pats: 0,
    coffees: 0,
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

export function getProgressRatio(current, target) {
  const safeTarget = toNumber(target);
  if (safeTarget <= 0) return 0;
  return clamp(toNumber(current) / safeTarget, 0, 1);
}
