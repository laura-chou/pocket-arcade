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

export const RESIGN_THRESHOLDS = [700, 1150, 2500, 4550];

export function getResignThreshold(count) {
  const safeCount = Math.max(0, Math.floor(toNumber(count)));
  if (safeCount < RESIGN_THRESHOLDS.length) return RESIGN_THRESHOLDS[safeCount];
  const last = RESIGN_THRESHOLDS[RESIGN_THRESHOLDS.length - 1];
  return Math.round(last * Math.pow(1.65, safeCount - (RESIGN_THRESHOLDS.length - 1)));
}

// 目前公司推導：光榮離職集滿 unlockResigns 次進工作室（最後一家）；
// 其餘以光榮+裸辭次數推進，但封頂在工作室前一家（D），裸辭不會繞回 A。
export function getDerivedCompanyIndex(resignCount, rageQuitCount, unlockResigns = 4, companyCount = 5) {
  const resigns = Math.max(0, Math.floor(toNumber(resignCount)));
  const rages = Math.max(0, Math.floor(toNumber(rageQuitCount)));
  if (resigns >= unlockResigns) return companyCount - 1;
  return Math.min(resigns + rages, unlockResigns - 1, companyCount - 2);
}

// 圖鑑跨輪合併：旗標取聯集、次數取大，舊存檔與 META 都不遺失。
export function mergeFlagMaps(a, b) {
  const output = {};
  for (const source of [a, b]) {
    if (!source || typeof source !== "object") continue;
    for (const [key, value] of Object.entries(source)) {
      if (value) output[key] = true;
    }
  }
  return output;
}

export function mergeCountMaps(a, b) {
  const output = {};
  for (const source of [a, b]) {
    if (!source || typeof source !== "object") continue;
    for (const [key, value] of Object.entries(source)) {
      output[key] = Math.max(output[key] || 0, clampInt(value, 0, 99999));
    }
  }
  return output;
}

// 閱讀型 modal（報表/圖鑑/辦公室/工讀生）與公文卡開啟時，
// 暫停助手自動處理與新公文生成；金幣累積不受影響（不走 isLivePlaying）。
export function shouldPauseAutomation({ reportOpen, collectionOpen, officeOpen, internOpen, bossOpen } = {}) {
  return Boolean(reportOpen || collectionOpen || officeOpen || internOpen || bossOpen);
}

export const EVENT_QUEUE_MAX = 3;
export const COIN_AUTO_COLLECT_COUNT = 15;
export const COIN_ACCRUAL_CAP_MS = 60 * 1000;
export const AWAY_HOME_MS = 10 * 60 * 1000;

export function shouldReturnHome(elapsedMs, threshold = AWAY_HOME_MS) {
  return toNumber(elapsedMs) >= toNumber(threshold);
}

// 固定收入公式：基礎收入 = 公司基底 × 立場檔位；放置產出 = 基礎收入（強制公休時 0）。
export function getBaseIncome(companyBase, stanceTier = 1) {
  return Math.max(0, toNumber(companyBase)) * Math.max(0, toNumber(stanceTier) || 1);
}

// 事件係數：公司係數 × 立場事件因子 ÷ 立場檔位。
// 硬派基礎收入較低、事件係數較高；穩健相反，保留原立場取捨。
export function getEventCoefficient(companyCoefficient, stanceTier = 1, eventFactor = 1) {
  const tier = Math.max(0, toNumber(stanceTier) || 1);
  return Math.max(0, toNumber(companyCoefficient)) * Math.max(0, toNumber(eventFactor) || 1) / tier;
}

// 事件獎勵 = 基礎收入 × 事件係數 × 選項獎勵值。
export function getEventReward(baseIncome, eventCoefficient, choiceReward) {
  return Math.max(0, toNumber(baseIncome)) * Math.max(0, toNumber(eventCoefficient)) * Math.max(0, toNumber(choiceReward));
}

// 壓力分段影響放置產出（金幣掉落速度）：<50 ×1、50–79 ×0.9、80–99 ×0.75、100 ×0.5。
// E 公司 100% 強制公休產出為 0，由 isForcedResting 擋下，不在此處理。
export function getPressureIncomeMultiplier(pressure) {
  const value = toNumber(pressure);
  if (value >= 100) return 0.5;
  if (value >= 80) return 0.75;
  if (value >= 50) return 0.9;
  return 1;
}

// 工讀生/AI 自動處理公文獎勵打 5 折，壓力變化不變。
export const ASSISTANT_REWARD_RATE = 0.5;
export function getAssistantReward(reward) {
  return Math.floor(Math.max(0, toNumber(reward)) * ASSISTANT_REWARD_RATE);
}

// 延遲代價：故事線第 2 章某選項當下獎勵較高，之後 10 分鐘單一生效（新代價取代舊的）。
export const DELAYED_COST_DURATION_MS = 10 * 60 * 1000;
export const DELAYED_COST_KINDS = {
  coffee_price: { multiplier: 1.5, label: "咖啡價 ×1.5" },
  event_reward: { multiplier: 0.8, label: "事件獎勵 ×0.8" },
  pressure_gain: { multiplier: 1.5, label: "壓力上升 ×1.5" },
};

export function createDelayedCost(kind, now = Date.now()) {
  const config = DELAYED_COST_KINDS[kind];
  if (!config) return null;
  return { kind, until: toNumber(now) + DELAYED_COST_DURATION_MS, label: config.label };
}

// 存檔相容：舊存檔無此欄位回傳 null；label 一律用 kind 的正規文案，不信任存檔文字。
export function sanitizeDelayedCost(raw, now = Date.now()) {
  if (!raw || typeof raw !== "object") return null;
  const config = DELAYED_COST_KINDS[raw.kind];
  const until = toNumber(raw.until);
  if (!config || until <= toNumber(now)) return null;
  return {
    kind: raw.kind,
    until: Math.min(until, toNumber(now) + DELAYED_COST_DURATION_MS),
    label: config.label,
  };
}

export function getActiveDelayedCost(delayedCost, now = Date.now()) {
  return sanitizeDelayedCost(delayedCost, now);
}

export function getDelayedCostMultiplier(delayedCost, kind, now = Date.now()) {
  const active = getActiveDelayedCost(delayedCost, now);
  return active?.kind === kind ? DELAYED_COST_KINDS[kind].multiplier : 1;
}

export function formatDelayedCostRemaining(until, now = Date.now()) {
  const seconds = Math.max(0, Math.ceil((toNumber(until) - toNumber(now)) / 1000));
  const minutes = Math.floor(seconds / 60);
  return minutes > 0 ? `剩 ${minutes} 分 ${seconds % 60} 秒` : `剩 ${seconds} 秒`;
}

export function shouldAutoCollectCoins(count, max = COIN_AUTO_COLLECT_COUNT) {
  return toNumber(count) >= max;
}

// 純函式佇列入列：滿了不入列，回傳 overflowId 讓呼叫端以「錯過」結算。
export function enqueueEventQueue(queue, eventId, max = EVENT_QUEUE_MAX) {
  const current = Array.isArray(queue) ? [...queue] : [];
  if (!eventId || current.some((entry) => (entry?.id || entry) === eventId)) {
    return { queue: current, accepted: false, duplicate: true, overflowId: "" };
  }
  if (current.length >= max) {
    return { queue: current, accepted: false, duplicate: false, overflowId: eventId };
  }
  current.push(eventId);
  return { queue: current, accepted: true, duplicate: false, overflowId: "" };
}

// 助手（D 公司工讀生 / E 公司 AI）自動處理一般公文的節奏。
export function getAssistantConfig(companyIndex, internUnlockIndex = 3, companyCount = 5) {
  const index = Math.floor(toNumber(companyIndex));
  if (index >= companyCount - 1) return { name: "AI", waitMs: 30000, cooldownMs: 30000 };
  if (index >= internUnlockIndex) return { name: "工讀生", waitMs: 60000, cooldownMs: 45000 };
  return null;
}

// 從佇列挑最舊、已擱置超過 waitMs 且 eligible 的一件；沒有回傳 null。
export function pickAssistantQueueEntry(queue, now, waitMs, eligible = () => true) {
  const current = Array.isArray(queue) ? queue : [];
  let best = null;
  for (const entry of current) {
    if (!entry || !eligible(entry)) continue;
    const queuedAt = toNumber(entry.queuedAt);
    if (now - queuedAt < waitMs) continue;
    if (!best || queuedAt < toNumber(best.queuedAt)) best = entry;
  }
  return best;
}

// 下一件助手可處理公文的到期時間（含冷卻）；佇列沒有 eligible 公文回傳 null。
export function assistantDueAt(queue, waitMs, cooldownUntil = 0, eligible = () => true) {
  const current = Array.isArray(queue) ? queue : [];
  let due = null;
  for (const entry of current) {
    if (!entry || !eligible(entry)) continue;
    const at = Math.max(toNumber(entry.queuedAt) + waitMs, toNumber(cooldownUntil));
    if (due == null || at < due) due = at;
  }
  return due;
}

// 佇列瀏覽索引：優先跟著目前開啟的那件，找不到就夾回合法範圍。
export function resolveQueueIndex(queue, currentId = "", fallbackIndex = 0) {
  const current = Array.isArray(queue) ? queue : [];
  if (!current.length) return 0;
  const found = current.findIndex((entry) => entry?.id === currentId);
  if (found >= 0) return found;
  return clampInt(fallbackIndex, 0, current.length - 1);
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
    autoCoffeeSpend: 0,
    dodged: 0,
    bossDodged: 0,
    bossStared: 0,
    bossCaught: 0,
    bossPlayedDead: 0,
    customers: [],
    unpaidLeave: false,
    publicRest: false,
  };
}

export function createFreshLifetime() {
  return {
    earned: 0,
    spent: 0,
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
    bossPlayedDead: 0,
    resigns: 0,
    rageQuits: 0,
    compensation: 0,
  };
}

export function getRetirementAmount(coins) {
  return clampInt(coins, 0, 99999999);
}

// 穩健 = conservative、硬派 = rebellious；C 公司穩健是「擁抱變化」(pivot)、硬派是「站穩腳步」(stable)。
export const STANCE_ALIGNMENTS = {
  stage: "conservative",
  boundary: "rebellious",
  pivot: "conservative",
  stable: "rebellious",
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
  "共同經營": "你沒有把大家變成員工，而是把大家變成合夥人。",
};

export const RETIREMENT_TITLE_ORDER = Object.keys(RETIREMENT_TITLE_QUOTES);

export const RETIREMENT_TITLE_CONDITIONS = {
  "體制內模範生": "B～E 全選保守",
  "口嫌體正直社畜": "保守 3 票，或 2:2 時工作室選佛系",
  "精緻利己主義者": "保守 1 票，或 2:2 時工作室選慣老闆",
  "職場整頓大師": "B～E 全選反抗",
  "財富自由": "退休前選擇賣掉工作室",
  "獨立上市": "退休前選擇獨立上市",
  "共同經營": "退休前選擇員工合夥",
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
  // 缺票時以創辦人預設方向補上第四票，稱號與 lead 用同一份判定，
  // 不再 fallthrough 成「職場整頓大師」。
  const founder = stances[4] || getFounderDefaultStance(stances);
  const counts = getStanceCounts({ ...stances, 4: founder });
  let title = "職場整頓大師";
  if (finalBusinessOutcome === "sold") title = "財富自由";
  else if (finalBusinessOutcome === "independent") title = "獨立上市";
  else if (finalBusinessOutcome === "partner") title = "共同經營";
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
  partner: {
    lead: "你沒有把工作室賣掉，而是把鑰匙交給了留下來的人。",
    codaKicker: "最後一位訪客：第一位合夥人",
    coda: "他把新的識別證放在桌上，說：「這次不是員工，是共同創辦人。」",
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
  if (data.finalBusinessOutcome === "partner") return RETIREMENT_ENDINGS.partner;
  if (data.stanceId === "hustle") return RETIREMENT_ENDINGS.hustle;
  return (data.rageQuitCount || 0) > 0 ? RETIREMENT_ENDINGS.calm_rage : RETIREMENT_ENDINGS.calm_clean;
}

export const OLD_BOSS_EPILOGUES = {
  help: "你最後還是幫前老闆救了一次火，他說這次真的會改。",
  refuse: "你把前老闆留在已讀裡，這次沒有再回頭。",
  partner: "前老闆變成你的長期客戶，但每次開會還是會遲到。",
  boundary: "你把前老闆擋在正式窗口外，這次沒有再幫他救火。",
  mentor: "前老闆最後簽了顧問約，成了你第一個付費客戶。",
  walkaway: "前老闆這次真的被你留在已讀裡，沒有再出現在你的行事曆。",
  missed: "前老闆的訊息你沒處理到，故事就這樣停在那裡。",
};

export function getOldBossEpilogue(value = "") {
  return OLD_BOSS_EPILOGUES[value] || "";
}

export const INTERN_EPILOGUES = {
  teach: "工讀生還記得你教他的第一件事：整理公文，也要準時下班。",
  exploit: "工讀生學會先亮出別家 offer，再跟你談條件。",
  keep: "你排班守底線留下了工讀生，他現在負責帶新人。",
  replace: "班表排滿的工讀生帶著新人來問：誰負責教？",
  mentor: "工讀生最後成了帶新人的前輩，流程筆記寫得比你還細。",
  automate: "流程寫死照表操課，工讀生照表做完，準時下班。",
  missed: "工讀生的訊息你沒處理到，淹沒在群組裡。",
};

export function getInternEpilogue(value = "") {
  return INTERN_EPILOGUES[value] || "";
}

export const AI_EPILOGUES = {
  adopt: "AI 最後留下來了，待處理公文從此自己排隊。",
  restrict: "AI 只負責草稿，最後一鍵還是你自己按。",
  delegate: "AI 接管了排程，你開始懷疑誰才是老闆。",
  audit: "你保留抽查權，AI 每次出手前都先看你一眼。",
  partner: "AI 成了你的合夥人，退休那天它幫你關了最後一盞燈。",
  unplug: "你把 AI 拔掉，待處理公文回到自己手上，也回到自己的熬夜裡。",
  missed: "AI 的權限申請你沒處理到，停在待簽核，它自己學會了裝忙。",
};

export function getAiEpilogue(value = "") {
  return AI_EPILOGUES[value] || "";
}

export function getProgressRatio(current, target) {
  const safeTarget = toNumber(target);
  if (safeTarget <= 0) return 0;
  return clamp(toNumber(current) / safeTarget, 0, 1);
}
