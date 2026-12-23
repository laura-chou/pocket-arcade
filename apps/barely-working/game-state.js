import { FINAL_RANK_VARIANTS, RANKS } from "./game-data.js";

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
export const clampInt = (value, min, max) => Math.round(clamp(toNumber(value), min, max));
export const formatNumber = (value) => Math.round(toNumber(value)).toLocaleString("zh-TW");
export const rand = (min, max) => Math.random() * (max - min) + min;
export const randInt = (min, max) => Math.floor(rand(min, max + 1));
export const pick = (items) => items[Math.floor(Math.random() * items.length)];

export function getRank(count, finalStance = "") {
  const safeCount = Math.max(0, Math.floor(toNumber(count)));
  const rank = RANKS[Math.min(safeCount, RANKS.length - 1)];
  if (safeCount >= RANKS.length - 1 && FINAL_RANK_VARIANTS[finalStance]) {
    return FINAL_RANK_VARIANTS[finalStance];
  }
  return rank;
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
    idleEarned: 0,
    served: 0,
    pats: 0,
    coffees: 0,
    dodged: 0,
    bossDodged: 0,
    bossStared: 0,
    bossCaught: 0,
    customers: [],
    unpaidLeave: false,
    publicRest: false,
  };
}

export function createFreshLifetime() {
  return {
    earned: 0,
    customerEarned: 0,
    skyEarned: 0,
    bossEarned: 0,
    idleEarned: 0,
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

export const STANCE_ALIGNMENTS = {
  stage: "conservative",
  boundary: "rebellious",
  stable: "conservative",
  pivot: "rebellious",
  loyal: "conservative",
  leave: "rebellious",
  calm: "conservative",
  hustle: "rebellious",
};

export const RETIREMENT_TITLE_QUOTES = {
  "體制內模範生": "恭喜，你成功把老闆的畫餅，消化成了自己的信仰。",
  "口嫌體正直社畜": "嘴上喊著要掀桌，最後還是默默把桌上的文件整理好了。",
  "精緻利己主義者": "看起來很敢，其實每一步都在計算怎麼全身而退。",
  "職場整頓大師": "你沒成為當年討厭的大人，你直接成了人資眼中的頭痛人物。",
  "財富自由": "你把工作室賣了，終於不用再回訊息。",
  "獨立上市": "你沒把名字賣掉，還把它掛上了市場。",
};

export const RETIREMENT_TITLE_ORDER = Object.keys(RETIREMENT_TITLE_QUOTES);

export const RETIREMENT_TITLE_CONDITIONS = {
  "體制內模範生": "B～E 全選保守",
  "口嫌體正直社畜": "保守 3 票，或 2:2 時工作室選佛系",
  "精緻利己主義者": "保守 1 票，或 2:2 時工作室選慣老闆",
  "職場整頓大師": "B～E 全選反抗",
  "財富自由": "E 終局選擇賣掉工作室",
  "獨立上市": "E 終局選擇拒絕收購",
};

export function getStanceCounts(stances = {}, indices = [1, 2, 3, 4]) {
  const counts = { conservative: 0, rebellious: 0 };
  for (const index of indices) {
    const alignment = STANCE_ALIGNMENTS[stances[index]];
    if (alignment) counts[alignment] += 1;
  }
  return counts;
}

export function getFounderDefaultStance(stances = {}) {
  const counts = getStanceCounts(stances, [1, 2, 3]);
  return counts.conservative >= counts.rebellious ? "calm" : "hustle";
}

export function getRetirementTitleInfo(stances = {}, finalBusinessOutcome = "") {
  const counts = getStanceCounts(stances);
  const founder = stances[4] || getFounderDefaultStance(stances);
  let title = "職場整頓大師";
  if (finalBusinessOutcome === "sold") title = "財富自由";
  else if (finalBusinessOutcome === "independent") title = "獨立上市";
  else if (counts.conservative === 4) title = "體制內模範生";
  else if (counts.conservative === 3) title = "口嫌體正直社畜";
  else if (counts.conservative === 2) title = founder === "calm" ? "口嫌體正直社畜" : "精緻利己主義者";
  else if (counts.conservative === 1) title = "精緻利己主義者";
  return {
    title,
    quote: RETIREMENT_TITLE_QUOTES[title],
    conservative: counts.conservative,
    rebellious: counts.rebellious,
  };
}

export const RETIREMENT_ENDINGS = {
  sold: {
    lead: "你把工作室賣了，門口換上新招牌，你的手機終於安靜下來。",
    codaKicker: "最後一位訪客：二手車業務",
    coda: "他遞來鑰匙，說：「這台車不新，但應該夠你開到不想再上班為止。」",
  },
  independent: {
    lead: "你沒有把名字賣掉，工作室的名字最後掛在市場上。",
    codaKicker: "最後一位訪客：交易所警衛",
    coda: "他看了一眼你的識別證，說：「今天不是來上班，是來敲鐘的吧？」",
  },
  calm_clean: {
    lead: "你把工作室留成一間晚上七點會關燈的公司。",
    codaKicker: "最後一位訪客：掃地阿姨",
    coda: "她把影印機的退休證明放在桌上，說：「這台比你早退休，但你們都值得。」",
  },
  calm_rage: {
    lead: "你還是會爆炸，但這次沒有把整間公司一起炸掉。",
    codaKicker: "最後一位訪客：前員工",
    coda: "他遞給你一張手寫卡片：「謝謝你讓我準時下班，也謝謝你後來學會不情緒性離職。」",
  },
  hustle: {
    lead: "營業額漂亮，辦公室燈火通明。你終於變成別人履歷上的那一行。",
    codaKicker: "最後一位訪客：鸚鵡",
    coda: "牠站在櫃台，對最後一位面試者說：「共體時艱。」",
  },
};

export function getRetirementEnding(data = {}) {
  if (data.finalBusinessOutcome === "sold") return RETIREMENT_ENDINGS.sold;
  if (data.finalBusinessOutcome === "independent") return RETIREMENT_ENDINGS.independent;
  if (data.stanceId === "hustle") return RETIREMENT_ENDINGS.hustle;
  return (data.rageQuitCount || 0) > 0 ? RETIREMENT_ENDINGS.calm_rage : RETIREMENT_ENDINGS.calm_clean;
}


export function getProgressRatio(current, target) {
  const safeTarget = toNumber(target);
  if (safeTarget <= 0) return 0;
  return clamp(toNumber(current) / safeTarget, 0, 1);
}
