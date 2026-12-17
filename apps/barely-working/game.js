import {
  COFFEE_COST,
  COFFEE_GAIN,
  PAT_HEAL_COOLDOWN_MS,
  MOTIVATION_BASE_HEAL,
  MOTIVATION_BOOSTED_HEAL,
  FRIDAY_INCOME_MULTIPLIER,
  MONDAY_INCOME_MULTIPLIER,
  FINAL_COMPANY_INCOME_MULTIPLIER,
  FINAL_VISITOR_INCOME_MULTIPLIER,
  FINAL_SKY_INCOME_MULTIPLIER,
  FINAL_BOSS_INCOME_MULTIPLIER,
  WEEKDAY_DRAIN_INTERVAL_MS,
  MONDAY_DRAIN_INTERVAL_MS,
  BOSS_MIN_MS,
  BOSS_MAX_MS,
  BOSS_WINDOW_MS,
  BOSS_IDLE_GRACE_MS,
  VISITOR_STAY_MS,
  VISITOR_MIN,
  VISITOR_MAX,
  MAX_COINS,
  MAX_SKY,
  COMPANY_UNLOCK_RESIGNS,
  RETIRE_THRESHOLD,
  OFFICE_LEVELS,
  AUTO_COLLECT_INTERVAL_MS,
  INTERN_UNLOCK_COMPANY_INDEX,
  INTERN_COLLECT_INTERVAL_MS,
  COLLEAGUES,
  GENERAL_COIN_WEIGHTS,
  HOME_COIN_WEIGHTS,
  COLLEAGUE_ID_ALIASES,
  QUOTES,
  BOSS_QUOTES,
  RAGE_COMMENTS,
  RECEIPT_COMMENTS,
  RANKS,
  COMPANIES,
  COMPANY_RULES,
  COMPANY_SIGNATURE_EVENTS,
  RANDOM_EVENTS,
  J_BOSS_SCENARIOS,
  WEEKDAY_NOTES,
  BOSS_WEEKDAY_NOTES,
  SKY_TYPES,
  BOSS_SKY_TYPES,
} from "./game-data.js";
import {
  clamp,
  toNumber,
  clampInt,
  formatNumber,
  rand,
  randInt,
  pick,
  getRank,
  getResignThreshold,
  createFreshToday,
  createFreshLifetime,
  getRetirementAmount,
  getProgressRatio,
} from "./game-state.js";

(() => {
  "use strict";

  const SAVE_KEY = "barely-working.save.v1";
  function getDialogueQuotes() {
    return isFinalCompany() ? BOSS_QUOTES : QUOTES;
  }

  function getMoneyLabel() {
    return isFinalCompany() ? "營業收入" : "精神賠償金";
  }

  function getReceiptTitle() {
    return isFinalCompany() ? "營業收入收據" : "精神賠償收據";
  }

  function getReceiptButtonLabel() {
    return isFinalCompany() ? "生成今日營業收入收據" : "生成今日精神賠償收據";
  }

  const $ = (id) => document.getElementById(id);
  const EMOJI_ASSETS = new Set([
    "2328", "2615", "262f", "26a0", "2728", "2764",
    "1f300", "1f392", "1f3e0", "1f3e2", "1f3f7", "1f47b", "1f496", "1f49b",
    "1f4a3", "1f4a5", "1f4ac", "1f4b0", "1f4ca", "1f4dc", "1f501", "1f525",
    "1f52e", "1f5a8", "1f6aa", "1f964", "1f989", "1f9cb", "1f9df", "1fa77", "1fa82",
    "1fae0", "1fae7",
  ]);

  function emojiMarkup(emoji, className) {
    const codepoint = [...emoji]
      .filter((char) => char !== "\ufe0f")
      .map((char) => char.codePointAt(0).toString(16))
      .join("_");
    if (EMOJI_ASSETS.has(codepoint)) {
      return `<img class="${className} emoji-img" src="assets/emoji/emoji_u${codepoint}.svg" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
    }
    return `<span class="${className}" aria-hidden="true">${emoji}</span>`;
  }

  function escapeAttr(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }
  const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const clockTimeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const clockDateFormatter = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const clockPartsFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const taipeiDateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });

  function getDayKey(date = new Date()) {
    return dayKeyFormatter.format(date);
  }

  function getTaipeiParts(date = new Date()) {
    const parts = clockPartsFormatter.formatToParts(date);
    const get = (type) => Number(parts.find((part) => part.type === type)?.value || 0);
    return { hour: get("hour"), minute: get("minute") };
  }

  function getTaipeiDateInfo(date = new Date()) {
    const parts = taipeiDateFormatter.formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || "";
    const weekday = get("weekday");
    return {
      year: Number(get("year")),
      month: Number(get("month")),
      day: Number(get("day")),
      weekday,
      weekend: weekday === "Sat" || weekday === "Sun",
    };
  }

  let cachedDayKey = "";
  let cachedDayModifier = null;

  function getDayModifier(date = new Date()) {
    const key = `${getDayKey(date)}:${activeCompanyIndex}`;
    if (key === cachedDayKey && cachedDayModifier) return cachedDayModifier;
    const { weekday, weekend } = getTaipeiDateInfo(date);
    const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
    const friday = weekday === "Fri";
    const monday = weekday === "Mon";
    const labels = [];
    if (friday) labels.push("TGIF 收入×1.5");
    if (monday) labels.push("MON 收入×1.2 · 激勵+4");
    if (weekend) labels.push("週末 激勵+4");
    let signText = isFinalCompany()
      ? "我愛工作，工作使我快樂。"
      : "只要我夠廢，就沒有人能利用我。";
    if (friday) {
      signText = isFinalCompany()
        ? "TGIF？週末也要有上進心。"
        : "TGIF，再撐一下就能當回人類。";
    } else if (monday) {
      signText = isFinalCompany()
        ? "週一就該充滿正能量！先開個會議對齊目標。"
        : "Monday blue……開工第一秒，電量只剩 1%。";
    } else if (weekend) {
      signText = isFinalCompany()
        ? "週末不談加班費，這是在為目標衝刺。"
        : "用我的生命，照亮公司的未來。";
    }
    const tone = friday ? "friday" : monday ? "monday" : weekend ? "weekend" : "";

    cachedDayKey = key;
    cachedDayModifier = {
      weekdayIndex,
      friday,
      monday,
      weekend,
      coinMultiplier: friday ? FRIDAY_INCOME_MULTIPLIER : monday ? MONDAY_INCOME_MULTIPLIER : 1,
      motivationHeal: monday || weekend ? MOTIVATION_BOOSTED_HEAL : MOTIVATION_BASE_HEAL,
      drainIntervalMs: monday ? MONDAY_DRAIN_INTERVAL_MS : WEEKDAY_DRAIN_INTERVAL_MS,
      label: labels.join(" · "),
      signText,
      tone,
    };
    return cachedDayModifier;
  }

  function getCompanyPoolSize() {
    return state.resignCount >= COMPANY_UNLOCK_RESIGNS ? COMPANIES.length : COMPANY_UNLOCK_RESIGNS;
  }

  function sanitizeStudioName(raw) {
    return String(raw ?? "").trim().replace(/[<>&"'`]/g, "").slice(0, 6);
  }

  function getCompany(index = state.resignCount + state.rageQuitCount) {
    const safeIndex = Math.abs(Math.floor(toNumber(index))) % getCompanyPoolSize();
    const company = COMPANIES[safeIndex];
    if (safeIndex === COMPANIES.length - 1 && state.studioName) {
      return { ...company, name: state.studioName };
    }
    return company;
  }

  function isFinalCompany() {
    return activeCompanyIndex === COMPANIES.length - 1;
  }

  function getCompanyRule(index = activeCompanyIndex) {
    return COMPANY_RULES[index] || null;
  }

  function getCompanyRuleIncomeMultiplier(source) {
    const rule = getCompanyRule();
    if (!rule) return 1;
    if (source === "customer") return rule.customerIncomeMultiplier ?? 1;
    if (source === "boss") return rule.bossIncomeMultiplier ?? 1;
    return 1;
  }

  function getCompanyRuleCoffeeGain() {
    return Math.max(1, Math.round(COFFEE_GAIN * (getCompanyRule()?.coffeeGainMultiplier ?? 1)));
  }

  function getCompanyRuleCustomerDelay() {
    const speed = getCompanyRule()?.customerSpeedMultiplier ?? 1;
    return Math.max(1500, Math.round(randInt(VISITOR_MIN, VISITOR_MAX) / speed));
  }

  function getCompanyRuleBossDelay() {
    const scale = getCompanyRule()?.bossIntervalScale ?? 1;
    return Math.max(5000, Math.round(randInt(BOSS_MIN_MS, BOSS_MAX_MS) * scale));
  }

  function isUnpaidLeaveToday() {
    return Boolean(state.today.unpaidLeave);
  }

  function markCompanyVisit(index) {
    state.companyVisits[index] = (state.companyVisits[index] || 0) + 1;
  }

  function markRankSeen(index) {
    const safeIndex = Math.min(Math.max(0, Math.floor(toNumber(index))), RANKS.length - 1);
    state.rankSeen[safeIndex] = true;
  }

  function addCompanyCustomers(index) {
    for (const customer of COLLEAGUES.filter((item) => item.company === index)) {
      if (!state.customerPool.includes(customer.id)) state.customerPool.push(customer.id);
    }
  }

  function isStudioEmployee(visitor) {
    return visitor.company === COMPANIES.length - 1;
  }
  function getStudioEmployees() {
    return COLLEAGUES.filter(isStudioEmployee);
  }
  function getCompanyCustomers() {
    const unlockedPool = COLLEAGUES.filter((customer) => state.customerPool.includes(customer.id));
    const pool =
      activeCompanyIndex === COMPANIES.length - 1
        ? unlockedPool.filter(isStudioEmployee)
        : unlockedPool.filter((customer) => customer.company === activeCompanyIndex);
    if (pool.length) return pool;
    const fallback = COLLEAGUES.filter((customer) => customer.company === activeCompanyIndex);
    return fallback.length ? fallback : COLLEAGUES;
  }

  function getCustomerCoinWeights(customer) {
    const atHome = customer.company === activeCompanyIndex;
    return (atHome ? customer.homeCoinWeights : customer.coinWeights) || GENERAL_COIN_WEIGHTS;
  }

  function rollCustomerCoins(customer) {
    const weights = getCustomerCoinWeights(customer);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let roll = Math.random() * total;
    for (let index = 0; index < weights.length; index += 1) {
      roll -= weights[index];
      if (roll < 0) return index + 1;
    }
    return 1;
  }

  function isNightTime(hour, minute) {
    return (hour >= 18 && (hour > 18 || minute >= 30)) || hour < 6;
  }

  function isDeepNight(date = new Date()) {
    const { hour } = getTaipeiParts(date);
    return hour >= 23 || hour < 8;
  }

  function getOpenCountdown(date = new Date()) {
    if (!isDeepNight(date)) return "";
    const { hour, minute } = getTaipeiParts(date);
    let remaining = 8 * 60 - (hour * 60 + minute);
    if (remaining <= 0) remaining += 24 * 60;
    const hours = Math.floor(remaining / 60);
    const rest = remaining % 60;
    return hours ? `${hours} 小時 ${rest} 分` : `${rest} 分`;
  }

  const freshToday = createFreshToday;
  const freshLifetime = createFreshLifetime;

  const validCustomerIds = new Set(COLLEAGUES.map((customer) => customer.id));

  function normalizeCustomerId(id) {
    return COLLEAGUE_ID_ALIASES[id] || id;
  }

  function sanitizeUnlocked(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [rawKey, value] of Object.entries(raw)) {
      const key = normalizeCustomerId(rawKey);
      if (validCustomerIds.has(key) && value) output[key] = true;
    }
    return output;
  }

  function sanitizeVisits(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [rawKey, value] of Object.entries(raw)) {
      const key = normalizeCustomerId(rawKey);
      if (validCustomerIds.has(key)) output[key] = clampInt(value, 0, 99999);
    }
    return output;
  }

  function sanitizeCustomerList(raw) {
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.map(normalizeCustomerId).filter((id) => validCustomerIds.has(id)))];
  }

  function sanitizeCompanyVisits(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < COMPANIES.length) {
        output[index] = clampInt(value, 0, 99999);
      }
    }
    return output;
  }

  function sanitizeRankSeen(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < RANKS.length && value) output[index] = true;
    }
    return output;
  }

  function sanitizeSignatureSeen(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < COMPANIES.length && value) output[index] = true;
    }
    return output;
  }

  function sanitizeCompanyRuleSeen(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < COMPANIES.length && value) output[index] = true;
    }
    return output;
  }

  function loadState() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    } catch {
      saved = null;
    }
    const source = saved && typeof saved === "object" ? saved : {};
    const todaySource = source.today && typeof source.today === "object" ? source.today : {};
    const lifetimeSource = source.lifetime && typeof source.lifetime === "object" ? source.lifetime : {};

    const merged = {
      coins: clampInt(source.coins ?? 0, 0, 99999999),
      energy: clampInt(source.energy ?? 100, 0, 100),
      unlocked: sanitizeUnlocked(source.unlocked),
      visits: sanitizeVisits(source.visits),
      companyVisits: sanitizeCompanyVisits(source.companyVisits),
      rankSeen: sanitizeRankSeen(source.rankSeen),
      signatureSeen: sanitizeSignatureSeen(source.signatureSeen),
      companyRuleSeen: sanitizeCompanyRuleSeen(source.companyRuleSeen),
      muted: Boolean(source.muted),
      studioName: sanitizeStudioName(source.studioName),
      dayKey: typeof source.dayKey === "string" ? source.dayKey : "",
      startingCapital: clampInt(source.startingCapital ?? 0, 0, 99999999),
      officeLevel: clampInt(source.officeLevel ?? 1, 1, OFFICE_LEVELS.length),
      officeEarned: clampInt(source.officeEarned ?? 0, 0, 999999999),
      internHintSeen: Boolean(source.internHintSeen),
      officeHintSeen: Boolean(source.officeHintSeen),
      today: {
        ...freshToday(),
        earned: clampInt(todaySource.earned, 0, 99999999),
        customerEarned: clampInt(todaySource.customerEarned, 0, 99999999),
        skyEarned: clampInt(todaySource.skyEarned, 0, 99999999),
        bossEarned: clampInt(todaySource.bossEarned, 0, 99999999),
        served: clampInt(todaySource.served, 0, 999999),
        pats: clampInt(todaySource.pats, 0, 999999),
        coffees: clampInt(todaySource.coffees, 0, 999999),
        dodged: clampInt(todaySource.dodged, 0, 999999),
        bossDodged: clampInt(todaySource.bossDodged, 0, 999999),
        bossStared: clampInt(todaySource.bossStared, 0, 999999),
        bossCaught: clampInt(todaySource.bossCaught, 0, 999999),
        customers: sanitizeCustomerList(todaySource.customers),
        unpaidLeave: Boolean(todaySource.unpaidLeave),
      },
      lifetime: {
        ...freshLifetime(),
        earned: clampInt(lifetimeSource.earned, 0, 99999999),
        customerEarned: clampInt(lifetimeSource.customerEarned, 0, 99999999),
        skyEarned: clampInt(lifetimeSource.skyEarned, 0, 99999999),
        bossEarned: clampInt(lifetimeSource.bossEarned, 0, 99999999),
        served: clampInt(lifetimeSource.served, 0, 9999999),
        pats: clampInt(lifetimeSource.pats, 0, 9999999),
        coffees: clampInt(lifetimeSource.coffees, 0, 9999999),
        dodged: clampInt(lifetimeSource.dodged, 0, 9999999),
        bossDodged: clampInt(lifetimeSource.bossDodged, 0, 9999999),
        bossStared: clampInt(lifetimeSource.bossStared, 0, 9999999),
        bossCaught: clampInt(lifetimeSource.bossCaught, 0, 9999999),
        resigns: clampInt(lifetimeSource.resigns, 0, 999999),
        rageQuits: clampInt(lifetimeSource.rageQuits, 0, 999999),
        compensation: clampInt(lifetimeSource.compensation, 0, 99999999),
      },
      resignCount: clampInt(source.resignCount ?? 0, 0, 999),
      rageQuitCount: clampInt(source.rageQuitCount ?? 0, 0, 9999),
      companyIndex: clampInt(source.companyIndex ?? -1, -1, COMPANIES.length - 1),
      customerPool: sanitizeCustomerList(source.customerPool),
      retired: Boolean(source.retired),
      retiredAt: typeof source.retiredAt === "string" ? source.retiredAt : "",
    };

    if (!source.lifetime) {
      merged.lifetime.earned = clampInt(source.totalEarned, 0, 99999999);
      merged.lifetime.pats = clampInt(source.pats, 0, 9999999);
      merged.lifetime.coffees = clampInt(source.teas ?? source.coffees, 0, 9999999);
      merged.lifetime.served = clampInt(source.served, 0, 9999999);
    }

    if (merged.companyIndex === COMPANIES.length - 1 && source.startingCapital == null) {
      merged.startingCapital = merged.lifetime.compensation;
      merged.coins = Math.max(merged.coins, merged.startingCapital);
    }

    const sourceTotal =
      merged.today.customerEarned + merged.today.skyEarned + merged.today.bossEarned;
    if (!sourceTotal && merged.today.earned) merged.today.customerEarned = merged.today.earned;
    const lifetimeSourceTotal =
      merged.lifetime.customerEarned + merged.lifetime.skyEarned + merged.lifetime.bossEarned;
    if (!lifetimeSourceTotal && merged.lifetime.earned) {
      merged.lifetime.customerEarned = merged.lifetime.earned;
    }

    const currentDayKey = getDayKey();
    const dayChanged = Boolean(merged.dayKey) && merged.dayKey !== currentDayKey;
    if (merged.dayKey !== currentDayKey) {
      merged.dayKey = currentDayKey;
      merged.today = freshToday();
      if (dayChanged) merged.energy = 100;
    } else if (isDeepNight() && getTaipeiParts().hour < 8) {
      merged.energy = 100;
    }

    return merged;
  }

  const hadSaveOnLoad = (() => {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  })();

  const state = loadState();

  let sanityRefillDayKey = state.dayKey;

  let activeCompanyIndex =
    state.companyIndex >= 0
      ? Math.min(state.companyIndex, getCompanyPoolSize() - 1)
      : (state.resignCount + state.rageQuitCount) % getCompanyPoolSize();
  state.companyIndex = activeCompanyIndex;
  state.companyVisits[activeCompanyIndex] = Math.max(1, state.companyVisits[activeCompanyIndex] || 0);
  for (const customer of COLLEAGUES) {
    if (state.unlocked[customer.id]) {
      state.companyVisits[customer.company] = Math.max(1, state.companyVisits[customer.company] || 0);
    }
  }
  for (let index = 0; index <= Math.min(state.resignCount, RANKS.length - 1); index += 1) {
    state.rankSeen[index] = true;
  }
  for (const id of Object.keys(state.unlocked)) {
    if (!state.customerPool.includes(id)) state.customerPool.push(id);
  }
  addCompanyCustomers(activeCompanyIndex);

  let incomeCarry = 0;
  let patUntil = 0;
  let patWord = "還行";
  let patHealAt = 0;
  let patCooldownTimer = null;
  let bossFaceWord = "";
  let bossFaceUntil = 0;
  let freeWord = "";
  let isFree = false;
  let pendingResign = null;
  let customerTimer = null;
  let customerLeaveTimer = null;
  let skyTimer = null;
  let activeCustomer = null;
  let lastCustomerId = "";
  let toastTimer = null;
  let activeToast = null;
  let toastQueue = [];
  const TOAST_MAX_QUEUE = 4;
  let bubbleTimer = null;
  let saveTimer = null;
  let tickCount = 0;
  let lastTickAt = Date.now();
  let sanityDrainAccumulator = 0;
  let deepNightActive = null;
  let zeroAnnounced = false;
  let resignTimers = [];
  let modalReturnFocus = null;
  let resetting = false;
  let reportOpen = false;
  let collectionOpen = false;
  let resignOpen = false;
  let epilogueOpen = false;
  let resignBusy = false;
  let studioOpen = false;
  let studioStep = 1;
  let officeOpen = false;
  let internOpen = false;
  let companyRuleOpen = false;
  let clockedOut = false;
  let lastAutoCollectAt = 0;
  let lastInternCollectAt = 0;
  let unpaidLeaveOpen = false;
  let rageConfirmOpen = false;
  let startScreenOpen = false;
  let bossOpen = false;
  let bossResolved = false;
  let bossTimer = null;
  let bossTimeout = null;
  let bossCountdownTimer = null;
  let bossDeadline = 0;
  let bossDuration = BOSS_WINDOW_MS;
  let bossReturnFocus = null;
  let activeBossScenario = null;
  let lastBossScenarioId = "";
  let lastInteractionAt = Date.now();
  let desktopSidebarFrame = 0;
  let detailTarget = null;

  const dom = {
    phone: $("phone"),
    stage: $("stage"),
    clockDate: $("clockDate"),
    clockTime: $("clockTime"),
    sign: $("sign"),
    signZh: $("signZh"),
    signEn: $("signEn"),
    signSubtitle: $("signSubtitle"),
    todayChip: $("todayChip"),
    todayText: $("todayText"),
    autoChip: $("autoChip"),
    autoChipFull: $("autoChipFull"),
    autoChipShort: $("autoChipShort"),
    autoChipCountdown: $("autoChipCountdown"),
    posterNote: $("posterNote"),
    whiteboardKicker: $("whiteboardKicker"),
    whiteboardRank: $("whiteboardRank"),
    whiteboardMotto: $("whiteboardMotto"),
    muteButton: $("muteButton"),
    officeButton: $("officeButton"),
    coinCount: $("coinCount"),
    wallet: $("wallet"),
    walletLabel: $("walletLabel"),
    sanity: $("sanity"),
    sanityFill: $("sanityFill"),
    sanityText: $("sanityText"),
    rankChip: $("rankChip"),
    rankMultiplier: $("rankMultiplier"),
    deskRankTitle: $("deskRankTitle"),
    deskCoffeeFill: $("deskCoffeeFill"),
    resignButton: $("resignButton"),
    rageButton: $("rageButton"),
    employee: $("employee"),
    employeeButton: $("employeeButton"),
    employeeLaptopLayer: $("employeeLaptopLayer"),
    employeeBubble: $("employeeBubble"),
    faceText: $("faceText"),
    skyLayer: $("skyLayer"),
    customerLayer: $("customerLayer"),
    coinLayer: $("coinLayer"),
    hearts: $("hearts"),
    coffeeButton: $("coffeeButton"),
    coffeeLabel: $("coffeeLabel"),
    coffeeCost: $("coffeeCost"),
    patButton: $("patButton"),
    patCooldown: $("patCooldown"),
    reportButton: $("reportButton"),
    reportButtonLabel: $("reportButtonLabel"),
    reportRuleButton: $("reportRuleButton"),
    desktopReportRuleButton: $("desktopReportRuleButton"),
    reportTitle: $("reportTitle"),
    deskReportButton: $("deskReportButton"),
    collectionButton: $("collectionButton"),
    deskFileStack: $("deskFileStack"),
    deskCalendar: $("deskCalendar"),
    calendarCountdown: $("calendarCountdown"),
    toast: $("toast"),
    liveRegion: $("liveRegion"),
    reportModal: $("reportModal"),
    reportClose: $("reportClose"),
    reportStats: $("reportStats"),
    reportItems: $("reportItems"),
    reportCompany: $("reportCompany"),
    reportDayNote: $("reportDayNote"),
    desktopSidebar: $("desktopSidebar"),
    desktopReportStats: $("desktopReportStats"),
    desktopReportItems: $("desktopReportItems"),
    desktopReportDayNote: $("desktopReportDayNote"),
    desktopReceiptTitle: $("desktopReceiptTitle"),
    desktopReceiptPreview: $("desktopReceiptPreview"),
    desktopReceiptEmpty: $("desktopReceiptEmpty"),
    desktopReceiptImage: $("desktopReceiptImage"),
    desktopMakeReceiptButton: $("desktopMakeReceiptButton"),
    desktopDownloadReceipt: $("desktopDownloadReceipt"),
    detailTooltip: $("detailTooltip"),
    collectionModal: $("collectionModal"),
    collectionClose: $("collectionClose"),
    collectionProgress: $("collectionProgress"),
    collectionCustomerTabLabel: $("collectionCustomerTabLabel"),
    collectionCustomerTitle: $("collectionCustomerTitle"),
    collectionCustomerTabCount: $("collectionCustomerTabCount"),
    collectionCompanyTabCount: $("collectionCompanyTabCount"),
    collectionRankTabCount: $("collectionRankTabCount"),
    collectionCustomerCount: $("collectionCustomerCount"),
    collectionCompanyCount: $("collectionCompanyCount"),
    collectionRankCount: $("collectionRankCount"),
    collectionCustomerGrid: $("collectionCustomerGrid"),
    collectionCompanyGrid: $("collectionCompanyGrid"),
    collectionRankGrid: $("collectionRankGrid"),
    receiptPreview: $("receiptPreview"),
    receiptEmpty: $("receiptEmpty"),
    receiptImage: $("receiptImage"),
    makeReceiptButton: $("makeReceiptButton"),
    receiptTitle: $("receiptTitle"),
    downloadReceipt: $("downloadReceipt"),
    resignModal: $("resignModal"),
    epilogueModal: $("epilogueModal"),
    epilogueLead: $("epilogueLead"),
    epilogueStats: $("epilogueStats"),
    epilogueQuote: $("epilogueQuote"),
    epilogueCertificateButton: $("epilogueCertificateButton"),
    epilogueRestartButton: $("epilogueRestartButton"),
    certificateKicker: $("certificateKicker"),
    certificateTitle: $("certificateTitle"),
    certificateNote: $("certificateNote"),
    certificateCanvas: $("certificateCanvas"),
    downloadCertificate: $("downloadCertificate"),
    rehireButton: $("rehireButton"),
    startScreen: $("startScreen"),
    startClockDate: $("startClockDate"),
    startClockTime: $("startClockTime"),
    startMuteButton: $("startMuteButton"),
    startCompany: $("startCompany"),
    startRank: $("startRank"),
    startHours: $("startHours"),
    startCountdown: $("startCountdown"),
    startButton: $("startButton"),
    unpaidLeaveModal: $("unpaidLeaveModal"),
    unpaidLeaveEarned: $("unpaidLeaveEarned"),
    unpaidLeaveCancel: $("unpaidLeaveCancel"),
    unpaidLeaveConfirm: $("unpaidLeaveConfirm"),
    rageConfirmModal: $("rageConfirmModal"),
    rageConfirmCancel: $("rageConfirmCancel"),
    rageConfirmConfirm: $("rageConfirmConfirm"),
    officeModal: $("officeModal"),
    officeClose: $("officeClose"),
    officeCurrent: $("officeCurrent"),
    officeCurrentTheme: $("officeCurrentTheme"),
    officeMultiplier: $("officeMultiplier"),
    officeRevenue: $("officeRevenue"),
    officeRetireTarget: $("officeRetireTarget"),
    officeNextBlockTitle: $("officeNextBlockTitle"),
    officeNextDetails: $("officeNextDetails"),
    officeNextName: $("officeNextName"),
    officeNextTheme: $("officeNextTheme"),
    officeMultiplierFrom: $("officeMultiplierFrom"),
    officeNextMultiplier: $("officeNextMultiplier"),
    officeRetireTargetFrom: $("officeRetireTargetFrom"),
    officeNextRetireTarget: $("officeNextRetireTarget"),
    officeRetireSaving: $("officeRetireSaving"),
    officeCondition: $("officeCondition"),
    officeUpgrade: $("officeUpgrade"),
    officeBlocked: $("officeBlocked"),
    officeMax: $("officeMax"),
    officeFooter: $("officeFooter"),
    closedCard: $("closedCard"),
    closedCountdown: $("closedCountdown"),
    clockOutButton: $("clockOutButton"),
    clockOutStamp: $("clockoutStamp"),
    studioModal: $("studioModal"),
    studioKicker: $("studioKicker"),
    studioTitle: $("studioTitle"),
    studioNameStep: $("studioNameStep"),
    studioOpenStep: $("studioOpenStep"),
    studioOpenName: $("studioOpenName"),
    studioNameInput: $("studioNameInput"),
    startStudioButton: $("startStudioButton"),
    studioBackButton: $("studioBackButton"),
    internModal: $("internModal"),
    companyRuleModal: $("companyRuleModal"),
    companyRuleTitle: $("companyRuleTitle"),
    companyRuleCompany: $("companyRuleCompany"),
    companyRuleLabel: $("companyRuleLabel"),
    companyRuleDesc: $("companyRuleDesc"),
    companyRuleEffects: $("companyRuleEffects"),
    companyRuleIntern: $("companyRuleIntern"),
    companyRuleInternBody: $("companyRuleInternBody"),
    companyRuleClose: $("companyRuleClose"),
    companyRuleConfirm: $("companyRuleConfirm"),
    internClose: $("internClose"),
    resignScene: $("resignScene"),
    resignPaperKicker: $("resignPaperKicker"),
    resignPaperTitle: $("resignPaperTitle"),
    resignPaperRank: $("resignPaperRank"),
    resignPaperReason: $("resignPaperReason"),
    resignStamp: $("resignStamp"),
    resignPaperDate: $("resignPaperDate"),
    resignFlash: $("resignFlash"),
    confettiLayer: $("confettiLayer"),
    bossRaid: $("bossRaid"),
    bossTitle: $("bossTitle"),
    bossDesc: $("bossDesc"),
    bossSoftRole: $("bossSoftRole"),
    bossHardRole: $("bossHardRole"),
    bossSoftAction: $("bossSoftAction"),
    bossHardAction: $("bossHardAction"),
    bossSoftReward: $("bossSoftReward"),
    bossHardReward: $("bossHardReward"),
    bossTime: $("bossTime"),
    bossCountdown: $("bossCountdown"),
    bossBar: $("bossBar"),
    bossExcel: $("bossExcel"),
    bossStare: $("bossStare"),
  };

  function isPaused() {
    return document.hidden || companyRuleOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden;
  }

  function isTypingTarget(target) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
  }

  function positionDetailTooltip(target) {
    if (!dom.detailTooltip || !target) return;
    const margin = 10;
    const rect = target.getBoundingClientRect();
    const tooltip = dom.detailTooltip;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = Math.max(document.documentElement.clientHeight || 0, window.innerHeight, window.visualViewport?.height || 0);
    if (viewportWidth < 900) {
      const left = Math.max(margin, (viewportWidth - width) / 2);
      const top = Math.max(margin, viewportHeight - height - 82);
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
      return;
    }
    const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - width / 2, viewportWidth - width - margin));
    let top = rect.top - height - 8;
    if (top < margin) top = rect.bottom + 8;
    if (top + height > viewportHeight - margin) top = Math.max(margin, viewportHeight - height - margin);
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function showDetail(target) {
    if (!target || !dom.detailTooltip) return;
    const text = target.dataset.detail || target.getAttribute("aria-label") || target.getAttribute("title");
    if (!text) return;
    if (detailTarget && detailTarget !== target) detailTarget.removeAttribute("aria-describedby");
    detailTarget = target;
    dom.detailTooltip.textContent = text;
    dom.detailTooltip.hidden = false;
    target.setAttribute("aria-describedby", "detailTooltip");
    positionDetailTooltip(target);
  }

  function hideDetail(target = null) {
    if (target && detailTarget !== target) return;
    if (detailTarget) detailTarget.removeAttribute("aria-describedby");
    detailTarget = null;
    if (dom.detailTooltip) {
      dom.detailTooltip.hidden = true;
      dom.detailTooltip.textContent = "";
    }
  }

  function detailTargetFromEvent(event) {
    const target = event.target instanceof Element ? event.target.closest("[data-detail]") : null;
    return target?.closest(".boss-card") ? null : target;
  }

  function handleDetailPointerOver(event) {
    if (event.pointerType && event.pointerType !== "mouse") return;
    const target = detailTargetFromEvent(event);
    if (!target) return;
    if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    showDetail(target);
  }

  function handleDetailPointerOut(event) {
    const target = detailTargetFromEvent(event);
    if (!target) return;
    if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    hideDetail(target);
  }

  function handleDetailFocusIn(event) {
    const target = detailTargetFromEvent(event);
    if (target) showDetail(target);
  }

  function handleDetailFocusOut(event) {
    const target = detailTargetFromEvent(event);
    if (target) hideDetail(target);
  }

  function handleDetailClick(event) {
    if (window.matchMedia("(hover: hover)").matches) return;
    const target = detailTargetFromEvent(event);
    if (!target) return;
    if (detailTarget === target && !dom.detailTooltip.hidden) hideDetail(target);
    else showDetail(target);
  }

  function getMultiplier() {
    return getRank(state.resignCount).multiplier;
  }

  function getOfficeLevelInfo(level = state.officeLevel) {
    return OFFICE_LEVELS[clampInt(level, 1, OFFICE_LEVELS.length) - 1];
  }

  function getOfficeMultiplier() {
    return isFinalCompany() ? getOfficeLevelInfo().multiplier : 1;
  }

  function getIncomeMultiplier(source = "other") {
    let sourceMultiplier = 1;
    if (isFinalCompany()) {
      if (source === "customer") sourceMultiplier = FINAL_VISITOR_INCOME_MULTIPLIER;
      else if (source === "sky") sourceMultiplier = FINAL_SKY_INCOME_MULTIPLIER;
      else if (source === "boss") sourceMultiplier = FINAL_BOSS_INCOME_MULTIPLIER;
    }
    return getMultiplier() * getDayModifier().coinMultiplier * getOfficeMultiplier() * (isFinalCompany() ? FINAL_COMPANY_INCOME_MULTIPLIER : 1) * sourceMultiplier * getCompanyRuleIncomeMultiplier(source);
  }

  function getRetireTarget() {
    const discount = isFinalCompany() ? getOfficeLevelInfo().retireDiscount || 0 : 0;
    return Math.max(0, RETIRE_THRESHOLD - discount);
  }

  function getIncomePreview(base, source = "other") {
    const exact = base * getIncomeMultiplier(source);
    return Math.max(1, Math.floor(incomeCarry + exact));
  }

  function getIncome(base, source = "other") {
    const exact = base * getIncomeMultiplier(source);
    const total = incomeCarry + exact;
    const whole = Math.floor(total);
    incomeCarry = total - whole;
    return Math.max(1, whole);
  }

  function queueSave() {
    if (saveTimer) return;
    saveTimer = window.setTimeout(() => {
      saveTimer = null;
      persist();
    }, 120);
  }

  function persist() {
    if (resetting) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      /* localStorage can be unavailable on file:// in some browsers */
    }
  }

  function announce(text) {
    if (dom.liveRegion) dom.liveRegion.textContent = text;
  }

  function displayToast(toast) {
    activeToast = toast;
    dom.toast.textContent = toast.text;
    dom.toast.classList.add("show");
    announce(toast.text);
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove("show");
      toastTimer = null;
      activeToast = null;
      const next = toastQueue.shift();
      if (next) displayToast(next);
    }, toast.duration);
  }

  function showToast(text, duration = 2500, priority = 0) {
    const toast = { text, duration, priority };
    if (!activeToast) {
      displayToast(toast);
      return;
    }
    if (priority > activeToast.priority) {
      if (!toastQueue.some((item) => item.text === activeToast.text)) toastQueue.unshift(activeToast);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = null;
      displayToast(toast);
      return;
    }
    if (toastQueue.some((item) => item.text === text)) return;
    toastQueue.push(toast);
    if (toastQueue.length > TOAST_MAX_QUEUE) toastQueue.shift();
  }

  function clearToasts() {
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = null;
    activeToast = null;
    toastQueue = [];
    dom.toast.classList.remove("show");
    dom.toast.textContent = "";
  }

  function showEmployeeBubble(text, duration = 4200) {
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    dom.employeeBubble.textContent = text;
    dom.employeeBubble.classList.add("show");
    bubbleTimer = window.setTimeout(() => {
      dom.employeeBubble.classList.remove("show");
      bubbleTimer = null;
    }, duration);
  }

  const Sound = {
    ctx: null,
    master: null,
    noiseBuffer: null,

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = state.muted ? 0 : 0.3;
      this.master.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    },

    setMuted(muted) {
      if (!this.ctx || !this.master) return;
      this.master.gain.setTargetAtTime(muted ? 0 : 0.3, this.ctx.currentTime, 0.02);
    },

    tone({ freq = 440, to = freq, type = "sine", dur = 0.15, vol = 0.2, delay = 0, attack = 0.006 }) {
      if (!this.ctx || state.muted) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), start);
      if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    },

    noise({ dur = 0.15, vol = 0.2, filterFreq = 900, delay = 0 }) {
      if (!this.ctx || state.muted || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(start);
      source.stop(start + dur + 0.02);
    },

    coin() {
      this.tone({ freq: 1318.5, type: "sine", dur: 0.08, vol: 0.16 });
      this.tone({ freq: 1760, type: "sine", dur: 0.12, vol: 0.14, delay: 0.055 });
      this.tone({ freq: 2093, type: "triangle", dur: 0.08, vol: 0.06, delay: 0.1 });
    },

    click() {
      this.tone({ freq: 620, to: 760, type: "triangle", dur: 0.06, vol: 0.1 });
    },

    pat() {
      this.tone({ freq: 190, to: 130, type: "sine", dur: 0.16, vol: 0.14 });
      this.noise({ dur: 0.05, vol: 0.05, filterFreq: 600 });
    },

    splat() {
      this.noise({ dur: 0.14, vol: 0.16, filterFreq: 700 });
      this.tone({ freq: 760, to: 220, type: "square", dur: 0.1, vol: 0.05 });
    },

    coffee() {
      this.noise({ dur: 0.42, vol: 0.12, filterFreq: 1300 });
      this.tone({ freq: 210, to: 520, type: "sawtooth", dur: 0.35, vol: 0.045 });
      this.tone({ freq: 880, to: 1320, type: "sine", dur: 0.12, vol: 0.06, delay: 0.34 });
    },

    stamp() {
      this.tone({ freq: 120, to: 42, type: "sine", dur: 0.34, vol: 0.32 });
      this.noise({ dur: 0.16, vol: 0.22, filterFreq: 260 });
      this.tone({ freq: 78, to: 38, type: "triangle", dur: 0.42, vol: 0.18, delay: 0.02 });
    },

    freedom() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, index) => {
        this.tone({ freq, type: "triangle", dur: 0.28, vol: 0.12, delay: 0.08 + index * 0.075 });
      });
    },

    error() {
      this.tone({ freq: 150, to: 105, type: "square", dur: 0.16, vol: 0.08 });
    },

    unlock() {
      this.tone({ freq: 880, type: "sine", dur: 0.1, vol: 0.1 });
      this.tone({ freq: 1174.7, type: "sine", dur: 0.14, vol: 0.1, delay: 0.08 });
    },

    customer() {
      this.tone({ freq: 740, type: "sine", dur: 0.09, vol: 0.08 });
      this.tone({ freq: 988, type: "sine", dur: 0.13, vol: 0.07, delay: 0.07 });
    },

    bossAlert() {
      this.tone({ freq: 880, type: "square", dur: 0.12, vol: 0.12 });
      this.tone({ freq: 660, type: "square", dur: 0.14, vol: 0.1, delay: 0.16 });
      this.tone({ freq: 880, type: "square", dur: 0.12, vol: 0.12, delay: 0.34 });
    },

    bossGood() {
      this.tone({ freq: 660, to: 990, type: "triangle", dur: 0.18, vol: 0.12 });
      this.tone({ freq: 1320, type: "sine", dur: 0.14, vol: 0.08, delay: 0.12 });
    },

    bossBad() {
      this.tone({ freq: 220, to: 120, type: "sawtooth", dur: 0.3, vol: 0.12 });
      this.noise({ dur: 0.18, vol: 0.1, filterFreq: 420 });
    },
  };

  let renderedDayKey = "";
  const CLOSED_SIGN_COPY = "公司已下班但你的筆電沒關";

  function renderDayTheme() {
    const day = getDayModifier();
    const key = `${getDayKey()}:${activeCompanyIndex}`;
    if (key === renderedDayKey) return;
    renderedDayKey = key;
    dom.signSubtitle.textContent = isDeepNight() ? CLOSED_SIGN_COPY : day.signText;
    const notes = isFinalCompany() ? BOSS_WEEKDAY_NOTES : WEEKDAY_NOTES;
    dom.posterNote.textContent = notes[day.weekdayIndex] || notes[0];
    const chipText = day.label || "平日 · 收入×1.0";
    const todayText = `今日加成 ${chipText}`;
    dom.todayText.textContent = chipText;
    dom.todayChip.title = todayText;
    dom.todayChip.dataset.detail = todayText;
    dom.todayChip.setAttribute("aria-label", todayText);
    dom.todayChip.dataset.tone = day.tone || (day.weekend ? "weekend" : "normal");
    dom.phone.classList.toggle("is-friday", day.friday);
    dom.phone.classList.toggle("is-monday", day.monday);
    renderRank();
  }

  function renderOpeningStatus(now = new Date()) {
    const countdown = getOpenCountdown(now);
    if (dom.startCountdown) {
      dom.startCountdown.hidden = !countdown;
      dom.startCountdown.textContent = countdown ? `公司已下班，08:00 開門（倒數 ${countdown}）` : "";
    }
    if (dom.startHours) dom.startHours.textContent = "上班時間 08:00–23:00（台灣時間）";
    if (startScreenOpen) {
      dom.startButton.textContent = countdown ? "查看已下班的辦公室" : hadSaveOnLoad ? "繼續上班" : "開始上班";
    }
    if (countdown) dom.signSubtitle.textContent = CLOSED_SIGN_COPY;
  }

  function renderClock() {
    const now = new Date();
    dom.clockTime.textContent = clockTimeFormatter.format(now);
    dom.clockDate.textContent = clockDateFormatter.format(now).replace(/\s+/g, "");
    if (dom.startClockTime) {
      dom.startClockTime.textContent = dom.clockTime.textContent;
      dom.startClockDate.textContent = dom.clockDate.textContent;
    }
    if (!dom.closedCard.hidden) dom.closedCountdown.textContent = `明天 08:00 見（倒數 ${getOpenCountdown(now)}）`;
    const { hour, minute } = getTaipeiParts(now);
    const night = isNightTime(hour, minute);
    const hourValue = hour + minute / 60;
    const afternoon = !night && hourValue >= 13 && hourValue < 17;
    const sunset = !night && hourValue >= 17 && hourValue < 18.5;
    const daypart = isDeepNight() ? "night" : hourValue < 11 ? "morning" : hourValue < 17 ? "noon" : "evening";
    dom.phone.dataset.daypart = daypart;
    dom.phone.classList.toggle("is-night", night);
    dom.phone.classList.toggle("is-afternoon", afternoon);
    dom.phone.classList.toggle("is-sunset", sunset);
    document.body.classList.toggle("is-night", night);
    renderDeskCalendar(now);
    renderDayTheme();
    renderOpeningStatus(now);
  }

  function renderDeskCalendar(now = new Date()) {
    if (!dom.calendarCountdown || !dom.deskCalendar) return;
    if (isUnpaidLeaveToday()) {
      dom.calendarCountdown.textContent = "無薪假";
      dom.deskCalendar.classList.remove("is-friday");
      return;
    }
    const { weekday } = getTaipeiDateInfo(now);
    const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
    const weekdayLabels = ["週末值班中", "Blue Mon.", "Taco Tue.", "Hump Day", "Fri. Eve", "TGIF", "週末值班中"];
    const label = weekdayLabels[weekdayIndex] || "週末值班中";
    const friday = weekdayIndex === 5;
    dom.calendarCountdown.textContent = label;
    dom.deskCalendar.classList.toggle("is-friday", friday);
  }

  function renderDeskProgress() {
    if (!dom.deskFileStack) return;
    const level = state.lifetime.dodged >= 30 ? 3 : state.lifetime.dodged >= 10 ? 2 : 1;
    dom.deskFileStack.dataset.level = String(level);
  }

  function renderCoffeeBadge() {
    const closed = isDeepNight();
    const broke = !closed && state.coins < COFFEE_COST;
    dom.coffeeButton.classList.toggle("is-broke", broke);
    dom.coffeeLabel.textContent = closed ? "08:00 開賣" : "自費大冰美";
    dom.coffeeCost.hidden = closed;
    dom.coffeeCost.textContent = closed
      ? "08:00 開賣"
      : broke
        ? `還差 $${formatNumber(COFFEE_COST - state.coins)}`
        : `-$${COFFEE_COST}`;
  }

  function renderCoins() {
    dom.coinCount.textContent = formatNumber(state.coins);
    renderCoffeeBadge();
    renderResign();
    scheduleDesktopSidebar();
  }

  function renderSignMood(value) {
    const closed = isDeepNight();
    const mood = closed ? "closed" : value >= 70 ? "high" : value >= 30 ? "mid" : "low";
    const closedCopy = CLOSED_SIGN_COPY;
    const copy = closed
      ? ["公司已下班", "CLOSED", closedCopy]
      : {
          high: ["勉強在職中", "ON DUTY", "勉強在職中，ON DUTY"],
          mid: ["靈魂已離線", "AFK", "靈魂已離線，AFK"],
          low: ["理智斷線中", "CRITICAL", "理智斷線中，CRITICAL"],
        }[mood];
    dom.sign.dataset.mood = mood;
    dom.signZh.textContent = copy[0];
    dom.signEn.textContent = copy[1];
    dom.signSubtitle.textContent = closed ? closedCopy : getDayModifier().signText;
    dom.sign.setAttribute("aria-label", copy[2]);
  }

  function renderSanity() {
    const value = Math.round(clamp(state.energy, 0, 100));
    dom.sanityFill.style.width = `${clamp(state.energy, 0, 100)}%`;
    dom.sanityText.textContent = `${value}%`;
    dom.sanity.setAttribute("aria-valuenow", String(value));
    dom.sanity.dataset.level = value >= 70 ? "high" : value >= 30 ? "mid" : "low";
    const coffeeDrop = (1 - clamp(state.energy, 0, 100) / 100) * 24;
    dom.deskCoffeeFill?.setAttribute("transform", `translate(0 ${coffeeDrop.toFixed(1)})`);
    renderSignMood(value);
    dom.rageButton.hidden = state.energy > 0 || isDeepNight();
    refreshFace();
    renderResign();
    scheduleDesktopSidebar();
  }

  function renderSleepControls() {
    const sleeping = isDeepNight();
    const away = isUnpaidLeaveToday();
    const cooling = Date.now() < patHealAt;
    dom.phone.classList.toggle("is-unpaid-leave", away);
    for (const button of [dom.coffeeButton, dom.patButton, dom.employeeButton]) {
      const disabled = sleeping || away || (button === dom.patButton && cooling);
      button.disabled = disabled;
      button.setAttribute("aria-disabled", String(disabled));
    }
  }

  function renderClosedCard() {
    const closed = isDeepNight();
    dom.closedCard.hidden = !closed;
    if (!closed) {
      clockedOut = false;
      dom.closedCard.classList.remove("is-stamped");
      return;
    }
    dom.closedCountdown.textContent = `明天 08:00 見（倒數 ${getOpenCountdown()}）`;
    dom.clockOutButton.disabled = clockedOut;
    dom.clockOutButton.textContent = clockedOut ? "已打卡" : "下班打卡";
    dom.closedCard.classList.toggle("is-stamped", clockedOut);
  }

  function clockOut() {
    if (!isDeepNight() || clockedOut) return;
    clockedOut = true;
    const stamp = clockTimeFormatter.format(new Date()).slice(0, 5);
    dom.clockOutStamp.textContent = `已打卡 ${stamp}`;
    dom.closedCard.classList.add("is-stamped");
    dom.clockOutButton.textContent = "已打卡";
    dom.clockOutButton.disabled = true;
    Sound.click();
    showToast("打卡成功，明天 08:00 見。", 2600);
  }

  function renderPatCooldown() {
    const remaining = Math.max(0, Math.ceil((patHealAt - Date.now()) / 1000));
    if (!remaining) {
      endPatCooldown();
      return;
    }
    dom.patButton.style.setProperty("--pat-cooldown-ms", `${PAT_HEAL_COOLDOWN_MS}ms`);
    dom.patButton.classList.add("is-cooling");
    dom.patButton.disabled = true;
    dom.patButton.setAttribute("aria-disabled", "true");
    if (dom.patCooldown) dom.patCooldown.textContent = `冷卻 ${remaining}s`;
  }

  function startPatCooldown() {
    if (patCooldownTimer) window.clearInterval(patCooldownTimer);
    dom.patButton.classList.remove("is-cooling");
    void dom.patButton.offsetWidth;
    renderPatCooldown();
    patCooldownTimer = window.setInterval(renderPatCooldown, 250);
  }

  function endPatCooldown() {
    if (patCooldownTimer) {
      window.clearInterval(patCooldownTimer);
      patCooldownTimer = null;
    }
    dom.patButton.classList.remove("is-cooling");
    if (dom.patCooldown) dom.patCooldown.textContent = "";
    renderSleepControls();
  }

  function renderRank() {
    const rank = getRank(state.resignCount);
    const day = getDayModifier();
    const office = getOfficeMultiplier();
    const total = getIncomeMultiplier();
    const dayLabel = day.friday ? "TGIF" : day.monday ? "MON" : day.weekend ? "週末" : "平日";
    const officePart = office > 1 ? `・裝潢 ×${office.toFixed(2)}` : "";
    const finalPart = isFinalCompany() ? `・工作室 ×${FINAL_COMPANY_INCOME_MULTIPLIER.toFixed(2)}` : "";
    dom.deskRankTitle.textContent = rank.title;
    dom.rankMultiplier.textContent = `x${total.toFixed(2)}`;
    dom.rankChip.title = `${rank.title}：${rank.comment}｜今日收入加成 ×${total.toFixed(2)}（職稱 ×${rank.multiplier.toFixed(2)}・${dayLabel}${officePart}${finalPart}）`;
    dom.rankChip.dataset.detail = dom.rankChip.title;
    dom.rankChip.setAttribute("aria-label", `今日收入加成 ${total.toFixed(2)} 倍，職稱 ${rank.title}${office > 1 ? `，裝潢 ${office.toFixed(2)} 倍` : ""}${isFinalCompany() ? `，工作室 ${FINAL_COMPANY_INCOME_MULTIPLIER.toFixed(2)} 倍` : ""}`);
    scheduleDesktopSidebar();
  }

  function getReceiptTargets() {
    return [
      {
        title: dom.receiptTitle,
        image: dom.receiptImage,
        empty: dom.receiptEmpty,
        preview: dom.receiptPreview,
        download: dom.downloadReceipt,
        button: dom.makeReceiptButton,
      },
      {
        title: dom.desktopReceiptTitle,
        image: dom.desktopReceiptImage,
        empty: dom.desktopReceiptEmpty,
        preview: dom.desktopReceiptPreview,
        download: dom.desktopDownloadReceipt,
        button: dom.desktopMakeReceiptButton,
      },
    ].filter((target) => target.image && target.empty && target.download && target.button);
  }

  function setReceiptCopy() {
    const boss = isFinalCompany();
    const emptyHTML = boss
      ? "還沒生成收據。<br>按下面按鈕，把今天的營運成果印出來。"
      : "還沒生成收據。<br>按下面按鈕，把今天的委屈印出來。";
    const alt = boss ? "今日營運明細與營業收入收據" : "今日社畜生存明細與精神賠償收據";
    const title = getReceiptTitle();
    const label = getReceiptButtonLabel();
    for (const target of getReceiptTargets()) {
      if (target.title) target.title.textContent = title;
      target.empty.innerHTML = emptyHTML;
      target.image.alt = alt;
      if (target.image.hidden) target.button.textContent = label;
    }
  }

  function resetReceiptState() {
    for (const target of getReceiptTargets()) {
      target.image.hidden = true;
      target.image.removeAttribute("src");
      target.empty.hidden = false;
      target.download.hidden = true;
      target.download.removeAttribute("href");
      target.button.textContent = getReceiptButtonLabel();
      target.preview.classList.remove("has-receipt");
      target.preview.scrollTop = 0;
    }
  }

  function fitEventStat(container) {
    const value = container?.querySelector(".stat-card-event .stat-value");
    if (!value) return;
    value.style.fontSize = "";
    value.style.whiteSpace = "nowrap";
    let size = parseFloat(getComputedStyle(value).fontSize) || 21;
    while (value.scrollWidth > value.clientWidth + 0.5 && size > 8) {
      size = Math.max(8, size - 0.5);
      value.style.fontSize = `${size}px`;
    }
    if (value.scrollWidth > value.clientWidth + 0.5) value.style.whiteSpace = "normal";
  }

  function fitDesktopEventStat() {
    fitEventStat(dom.desktopReportStats);
  }

  function fitReportEventStat() {
    if (!dom.reportModal || dom.reportModal.hidden) return;
    fitEventStat(dom.reportStats);
  }

  function renderDesktopSidebar() {
    if (!dom.desktopSidebar) return;
    renderReport();
    dom.desktopReportStats.innerHTML = dom.reportStats.innerHTML;
    dom.desktopReportItems.innerHTML = dom.reportItems.innerHTML;
    dom.desktopReportDayNote.innerHTML = dom.reportDayNote.innerHTML;
    fitDesktopEventStat();
  }

  function scheduleDesktopSidebar() {
    if (!dom.desktopSidebar || desktopSidebarFrame) return;
    desktopSidebarFrame = window.requestAnimationFrame(() => {
      desktopSidebarFrame = 0;
      renderDesktopSidebar();
    });
  }

  function renderCompany() {
    const company = getCompany(activeCompanyIndex);
    const boss = isFinalCompany();
    COMPANIES.forEach((item) => dom.phone.classList.toggle(item.className, item.className === company.className));
    dom.whiteboardKicker.textContent = `${company.short} · ${company.name}`;
    dom.whiteboardRank.textContent = company.kpi;
    dom.whiteboardMotto.textContent = company.motto;
    dom.whiteboardMotto.title = company.motto;
    dom.walletLabel.textContent = getMoneyLabel();
    dom.wallet.title = getMoneyLabel();
    const reportLabel = boss ? "今日營運明細" : "今日生存明細";
    dom.reportButtonLabel.textContent = reportLabel;
    dom.reportButton.setAttribute("aria-label", reportLabel);
    dom.deskReportButton.setAttribute("aria-label", `查看${reportLabel}`);
    setReceiptCopy();
  }

  function renderResign() {
    const atFinalCompany = isFinalCompany();
    const threshold = atFinalCompany ? getRetireTarget() : getResignThreshold(state.resignCount);
    const diff = Math.max(0, threshold - state.coins);
    const ready = diff <= 0;
    const away = isUnpaidLeaveToday();
    const closed = isDeepNight();
    const ragePriority = state.energy <= 0 && !closed && !ready && !away;
    dom.resignButton.hidden = false;
    dom.resignButton.disabled = !ready || away || closed;
    dom.resignButton.classList.toggle("ready", ready && !away && !closed);
    dom.resignButton.classList.toggle("has-deficit", !ready);
    const progress = getProgressRatio(state.coins, threshold);
    const percent = Math.round(progress * 100);
    const progressLabel = `<span class="resign-sub"><strong class="resign-percent">${percent}%</strong> · 還差 ${formatNumber(diff)}</span>`;
    const icon = '<span class="resign-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9Z"/></svg></span>';
    if (atFinalCompany) {
      dom.resignButton.innerHTML = ready
        ? `<span class="resign-main">${icon}光榮退休</span>`
        : `<span class="resign-main">${icon}光榮退休</span>${progressLabel}`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以退休`
        : `退休進度 ${percent}%，需要 $${formatNumber(threshold)}`;
    } else {
      dom.resignButton.innerHTML = ready
        ? `<span class="resign-main">${icon}光榮離職</span>`
        : `<span class="resign-main">${icon} 提離職</span>${progressLabel}`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以光榮離職`
        : `提離職進度 ${percent}%，第 ${state.resignCount + 1} 次離職需要 $${formatNumber(threshold)}`;
    }
    if (closed) dom.resignButton.title = "公司已下班，08:00 再來。";
    dom.resignButton.setAttribute(
      "aria-label",
      closed
        ? "公司已下班，08:00 再來"
        : ready
          ? `${atFinalCompany ? "光榮退休" : "光榮離職"}，已存到 $${formatNumber(threshold)}`
          : `${atFinalCompany ? "光榮退休" : "提離職"}進度 ${percent}%，存款 $${formatNumber(state.coins)} / $${formatNumber(threshold)}`,
    );
    dom.rageButton.hidden = !ragePriority;
    if (atFinalCompany) {
      dom.rageButton.innerHTML = "今日放無薪假";
      dom.rageButton.title = "理智線歸零，今天剩下的收入停止";
    } else {
      dom.rageButton.innerHTML = `<span class="resign-fire" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M12 3c1.5 4.5-2.5 5.5-2.5 9A2.5 2.5 0 0 0 12 14.5c1.7 0 3-1.3 3-3 0-1.2-.5-2.2-1.2-3.1 3.1 1.1 5.2 4 5.2 7.1A7 7 0 0 1 5 15.5c0-4.8 3.2-7.8 7-12.5Z"/></svg></span>情緒性裸辭`;
      dom.rageButton.title = "理智線歸零，情緒性裸辭";
    }
  }

  function renderMute() {
    for (const button of [dom.muteButton, dom.startMuteButton]) {
      if (!button) continue;
      button.setAttribute("aria-pressed", String(state.muted));
      button.setAttribute("aria-label", state.muted ? "開啟音效" : "關閉音效");
    }
  }

  function toggleMute() {
    state.muted = !state.muted;
    Sound.setMuted(state.muted);
    renderMute();
    Sound.click();
    showToast(state.muted ? "音效已關閉。" : "音效已開啟。", 1600);
    queueSave();
  }

  function refreshFace() {
    const pat = !isFree && patUntil > Date.now();
    const bossFace = !isFree && bossFaceUntil > Date.now();
    const sleeping = isDeepNight();
    const capitalist = isFinalCompany();
    dom.employee.classList.toggle("is-low", state.energy < 30);
    dom.employee.classList.toggle("is-pat", pat);
    dom.employee.classList.toggle("is-free", isFree);
    dom.employee.classList.toggle("is-sleeping", sleeping);
    dom.employee.classList.toggle("is-capitalist", capitalist);
    dom.employeeButton.disabled = sleeping;
    dom.employee.setAttribute("aria-label", capitalist ? "坐在辦公桌前的厭世老闆" : "坐在辦公桌前的厭世社畜");
    dom.employeeButton.setAttribute("aria-label", capitalist ? "自我激勵，讓老闆說一句厭世語錄" : "自我激勵，讓社畜說一句厭世語錄");

    if (isFree) {
      dom.faceText.textContent = freeWord || "自由";
    } else if (bossFace) {
      dom.faceText.textContent = bossFaceWord;
    } else if (sleeping) {
      dom.faceText.textContent = "…";
    } else if (pat) {
      dom.faceText.textContent = patWord;
    } else {
      dom.faceText.textContent = capitalist ? "資方" : "社畜";
    }
  }

  function renderAll() {
    renderClock();
    renderCoins();
    renderSanity();
    renderRank();
    renderCompany();
    renderMute();
    renderDeskProgress();
    renderSleepControls();
    renderClosedCard();
    renderOffice();
    renderInternChip();
    scheduleDesktopSidebar();
  }

  function addCoins(amount, source = "other") {
    if (isUnpaidLeaveToday()) return 0;
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (!value) return 0;
    state.coins += value;
    state.today.earned += value;
    state.lifetime.earned += value;
    if (isFinalCompany()) state.officeEarned += value;
    if (source === "customer") {
      state.today.customerEarned += value;
      state.lifetime.customerEarned += value;
    } else if (source === "sky") {
      state.today.skyEarned += value;
      state.lifetime.skyEarned += value;
    } else if (source === "boss") {
      state.today.bossEarned += value;
      state.lifetime.bossEarned += value;
    }
    renderCoins();
    queueSave();
    return value;
  }

  function spendCoins(amount) {
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (state.coins < value) return false;
    state.coins -= value;
    renderCoins();
    queueSave();
    return true;
  }

  function spawnHearts(count = 1, mode = "heart") {
    const pool = mode === "fire" ? ["🔥", "💥", "✨", "❤️"] : ["❤️", "💛", "💖", "🩷", "✨"];
    for (let i = 0; i < count; i += 1) {
      const heart = document.createElement("span");
      heart.className = "heart";
      heart.textContent = pick(pool);
      heart.style.left = `${rand(24, 76)}%`;
      heart.style.bottom = `${rand(22, 52)}%`;
      heart.style.animationDelay = `${rand(0, 0.5)}s`;
      heart.style.fontSize = `${rand(14, 22)}px`;
      dom.hearts.appendChild(heart);
      window.setTimeout(() => heart.remove(), 2800);
    }
  }

  function patEmployee() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || isDeepNight()) return;
    const now = Date.now();
    if (now < patHealAt) {
      showToast(`自我激勵冷卻中，還要 ${Math.ceil((patHealAt - now) / 1000)} 秒。`, 1400);
      return;
    }
    dom.employeeButton.classList.remove("pat");
    void dom.employeeButton.offsetWidth;
    dom.employeeButton.classList.add("pat");
    if (dom.employeeLaptopLayer) {
      dom.employeeLaptopLayer.classList.remove("pat");
      void dom.employeeLaptopLayer.offsetWidth;
      dom.employeeLaptopLayer.classList.add("pat");
    }
    window.setTimeout(() => {
      dom.employeeButton.classList.remove("pat");
      dom.employeeLaptopLayer?.classList.remove("pat");
    }, 620);

    state.today.pats += 1;
    state.lifetime.pats += 1;

    if (state.energy < 100) {
      const before = state.energy;
      state.energy = Math.min(100, state.energy + getDayModifier().motivationHeal);
      zeroAnnounced = false;
      floatSanityGain(state.energy - before);
    }
    patHealAt = now + PAT_HEAL_COOLDOWN_MS;
    renderSanity();
    startPatCooldown();

    patUntil = now + 500;
    patWord = pick(["還行", "忍住"]);
    refreshFace();
    window.setTimeout(refreshFace, 520);

    const quote = pick(getDialogueQuotes());
    showEmployeeBubble(quote);
    announce(`${isFinalCompany() ? "老闆" : "社畜"}說：${quote}`);
    Sound.pat();
    spawnHearts(1);
    queueSave();
  }

  function quoteEmployee() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || isDeepNight()) return;
    const quote = pick(getDialogueQuotes());
    showEmployeeBubble(quote);
    announce(`${isFinalCompany() ? "老闆" : "社畜"}說：${quote}`);
    Sound.pat();
    spawnHearts(1);
  }

  function drinkCoffee() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || isDeepNight()) return;
    if (!spendCoins(COFFEE_COST)) {
      Sound.error();
      showToast(`還差 $${formatNumber(COFFEE_COST - state.coins)}，先去賺點${getMoneyLabel()}。`, 2600);
      dom.coffeeButton.classList.remove("pulse");
      void dom.coffeeButton.offsetWidth;
      dom.coffeeButton.classList.add("pulse");
      return;
    }

    const before = state.energy;
    state.energy = Math.min(100, state.energy + getCompanyRuleCoffeeGain());
    const gain = state.energy - before;
    zeroAnnounced = false;
    state.today.coffees += 1;
    state.lifetime.coffees += 1;
    Sound.coffee();
    spawnHearts(10, "fire");
    showEmployeeBubble("這杯下去，今晚的肝就交給公司了。", 3200);
    renderSanity();
    queueSave();
    floatSanityGain(gain);
    showToast(gain > 0 ? `大冰美下肚，理智 +${gain}。` : "理智已經滿了，這杯先放著。", 2200);
  }

  function syncMidnightSanity(now = new Date()) {
    const key = getDayKey(now);
    if (sanityRefillDayKey === key) return;
    sanityRefillDayKey = key;
    state.energy = 100;
    sanityDrainAccumulator = 0;
    zeroAnnounced = false;
    renderSanity();
    queueSave();
    if (isDeepNight(now)) showToast("00:00 了，理智補滿，繼續睡。", 2800);
  }

  function syncDeepNight(now = new Date()) {
    const closed = isDeepNight(now);
    const previous = deepNightActive;
    if (closed === previous) return;
    deepNightActive = closed;
    clockedOut = false;
    dom.phone.classList.toggle("is-closed", closed);
    renderClosedCard();

    if (closed) {
      sanityDrainAccumulator = 0;
      if (officeOpen) closeOffice();
      if (rageConfirmOpen) closeRageConfirm();
      if (unpaidLeaveOpen) closeUnpaidLeaveModal();
      if (bossTimer) {
        window.clearTimeout(bossTimer);
        bossTimer = null;
      }
      cancelBoss();
      if (skyTimer) {
        window.clearTimeout(skyTimer);
        skyTimer = null;
      }
      dom.skyLayer.innerHTML = "";
      if (customerTimer) {
        window.clearTimeout(customerTimer);
        customerTimer = null;
      }
      if (activeCustomer) {
        window.clearTimeout(customerLeaveTimer);
        customerLeaveTimer = null;
        dom.customerLayer.innerHTML = "";
        activeCustomer = null;
      }
    } else if (previous === true) {
      zeroAnnounced = false;
      renderSanity();
      if (!customerTimer && !activeCustomer) scheduleCustomer(1200);
      if (!skyTimer) scheduleSky(1600);
      if (!bossOpen && !bossTimer) scheduleBoss(getCompanyRuleBossDelay());
      showToast("08:00 了，該醒了。", 2800);
    }

    refreshFace();
    renderCoffeeBadge();
    renderSignMood(Math.round(state.energy));
    renderSleepControls();
  }

  function onSanityZero() {
    if (zeroAnnounced) return;
    zeroAnnounced = true;
    sanityDrainAccumulator = 0;
    Sound.error();
    const threshold = isFinalCompany() ? getRetireTarget() : getResignThreshold(state.resignCount);
    const canAffordExit = state.coins >= threshold;
    if (isFinalCompany()) {
      showToast(
        canAffordExit ? "理智線歸零。退休金夠了，可以直接退休，或灌杯咖啡續命。" : "理智線歸零。今天可以放無薪假，或灌杯咖啡續命。",
        4200,
      );
      showEmployeeBubble(canAffordExit ? "老闆……可以……退休了……" : "老闆……先……休……一天……", 4000);
    } else {
      showToast(canAffordExit ? "理智線歸零。存款夠了，可以直接離職，或灌杯咖啡續命。" : "理智線歸零。可以情緒性裸辭，或灌杯咖啡續命。", 4200);
      showEmployeeBubble(canAffordExit ? "我……可以……走了……" : "我……還……好……", 4000);
    }
    spawnHearts(2);
    queueSave();
  }

  function tick() {
    ensureDay();
    syncMidnightSanity();
    syncDeepNight();
    renderClock();
    const now = Date.now();
    const delta = Math.min(2, (now - lastTickAt) / 1000);
    lastTickAt = now;

    if (!isPaused() && !isDeepNight() && !isUnpaidLeaveToday() && state.energy > 0) {
      const drainIntervalMs = Math.max(2500, Math.round(getDayModifier().drainIntervalMs / (getCompanyRule()?.energyDrainMultiplier ?? 1)));
      sanityDrainAccumulator += delta * 1000;
      while (sanityDrainAccumulator >= drainIntervalMs && state.energy > 0) {
        sanityDrainAccumulator -= drainIntervalMs;
        state.energy = Math.max(0, state.energy - 1);
        renderSanity();
        if (state.energy <= 0) {
          sanityDrainAccumulator = 0;
          onSanityZero();
          break;
        }
      }
    }
    if (state.energy > 0) zeroAnnounced = false;

    if (isFinalCompany() && !isPaused() && !isDeepNight() && state.energy > 0 && now - lastAutoCollectAt >= AUTO_COLLECT_INTERVAL_MS) {
      collectAllCoins("intern");
      lastAutoCollectAt = now;
    }
    if (!isFinalCompany() && activeCompanyIndex >= INTERN_UNLOCK_COMPANY_INDEX && !isPaused() && !isDeepNight() && !isUnpaidLeaveToday() && state.energy > 0 && now - lastInternCollectAt >= INTERN_COLLECT_INTERVAL_MS) {
      collectAllCoins("intern");
      lastInternCollectAt = now;
    }
    renderInternChip();

    tickCount += 1;
    if (tickCount % 6 === 0) queueSave();
  }

  function setupAudioUnlock() {
    const unlock = () => {
      lastInteractionAt = Date.now();
      Sound.init();
      Sound.setMuted(state.muted);
    };
    document.addEventListener("pointerdown", unlock, { capture: true });
    document.addEventListener("keydown", unlock, { capture: true });
    document.addEventListener("pointermove", () => {
      lastInteractionAt = Date.now();
    }, { passive: true });
  }

  function scheduleCustomer(delay) {
    if (customerTimer) window.clearTimeout(customerTimer);
    customerTimer = window.setTimeout(() => {
      customerTimer = null;
      bringCustomer();
    }, delay);
  }

  function bringCustomer() {
    if (isUnpaidLeaveToday()) return;
    if (document.hidden || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) {
      scheduleCustomer(1800);
      return;
    }
    if (isDeepNight()) {
      scheduleCustomer(30000);
      return;
    }
    if (state.energy <= 0) {
      scheduleCustomer(15000);
      return;
    }
    if (activeCustomer) {
      scheduleCustomer(1600);
      return;
    }

    const customerPool = getCompanyCustomers();
    let customer = pick(customerPool);
    if (customerPool.length > 1) {
      while (customer.id === lastCustomerId) customer = pick(customerPool);
    }
    lastCustomerId = customer.id;

    const isNew = !state.unlocked[customer.id];
    state.unlocked[customer.id] = true;
    state.visits[customer.id] = (state.visits[customer.id] || 0) + 1;
    state.today.served += 1;
    state.lifetime.served += 1;
    if (!state.today.customers.includes(customer.id)) state.today.customers.push(customer.id);
    activeCustomer = customer;

    const element = document.createElement("div");
    element.className = "customer";
    element.setAttribute("role", "group");
    element.setAttribute("aria-label", isFinalCompany() ? `${customer.name} 來找你` : `${customer.name} 來訪`);
    element.dataset.detail = `${customer.name}｜${customer.title}｜${customer.desc}`;
    element.tabIndex = 0;
    element.innerHTML = `
      <div class="customer-bubble"><strong>${customer.name}</strong>${pick(customer.quotes)}</div>
      <div class="customer-figure" style="--tone:${customer.tone}">
        <div class="customer-avatar">${emojiMarkup(customer.emoji, "avatar-emoji")}</div>
        <span class="customer-name">${customer.name}</span>
      </div>`;
    dom.customerLayer.appendChild(element);
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add("in")));

    Sound.customer();
    if (isNew) {
      Sound.unlock();
      showToast(`圖鑑解鎖：${customer.name}`, 2400, 1);
    }
    queueSave();

    customerLeaveTimer = window.setTimeout(leaveCustomer, VISITOR_STAY_MS);
  }

  function leaveCustomer() {
    if (!activeCustomer) return;
    const element = dom.customerLayer.querySelector(".customer");
    if (element) {
      element.classList.remove("in");
      element.classList.add("out");
      window.setTimeout(() => element.remove(), 780);
    }
    const count = rollCustomerCoins(activeCustomer);
    spawnCoins(count);
    activeCustomer = null;
    scheduleCustomer(getCompanyRuleCustomerDelay());
    queueSave();
  }

  function spawnCoins(count) {
    const slots = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);

    for (let i = 0; i < count; i += 1) {
      if (dom.coinLayer.children.length >= MAX_COINS) {
        dom.coinLayer.firstElementChild?.remove();
      }
      const value = getIncome(1, "customer");
      const coin = document.createElement("button");
      coin.type = "button";
      coin.className = "coin";
      coin.dataset.value = String(value);
      coin.dataset.company = String(activeCompanyIndex);
      coin.style.left = `${slots[i % slots.length] * 12 + rand(0, 2.5)}%`;
      coin.style.bottom = `${rand(0, 6)}px`;
      coin.textContent = `$${value}`;
      coin.setAttribute("aria-label", `收取 $${value} ${getMoneyLabel()}`);
      coin.addEventListener("mouseenter", () => collectCoin(coin));
      coin.addEventListener("focus", () => collectCoin(coin));
      coin.addEventListener("click", () => collectCoin(coin));
      coin.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") collectCoin(coin);
      });
      dom.coinLayer.appendChild(coin);
    }
  }

  function collectCoin(element, { silent = false } = {}) {
    if (bossOpen || !element || element.dataset.collected === "1") return;
    element.dataset.collected = "1";
    const value = Math.max(1, toNumber(element.dataset.value));
    addCoins(value, "customer");
    if (!silent) {
      Sound.coin();
      const rect = element.getBoundingClientRect();
      floatText(`+$${formatNumber(value)}`, rect.left + rect.width / 2, rect.top);
      flyCoin(element);
    }
    element.classList.add("collected");
    window.setTimeout(() => element.remove(), 300);
  }

  function collectAllCoins(source = "studio") {
    const coins = [...dom.coinLayer.querySelectorAll('.coin:not([data-collected="1"])')];
    if (!coins.length) return;
    let total = 0;
    for (const coin of coins) {
      total += Math.max(1, toNumber(coin.dataset.value));
      collectCoin(coin, { silent: true });
    }
    if (total > 0) {
      Sound.coin();
      const rect = dom.wallet.getBoundingClientRect();
      const collector = isFinalCompany() ? "AI" : "工讀生";
      const label = source === "intern" ? `${collector} +$${formatNumber(total)}` : `+$${formatNumber(total)}`;
      floatText(label, rect.left + rect.width / 2, rect.top - 8);
    }
  }

  function flyCoin(element) {
    const start = element.getBoundingClientRect();
    const end = dom.wallet.getBoundingClientRect();
    const coin = document.createElement("div");
    coin.className = "flying-coin";
    coin.textContent = "$";
    coin.style.left = `${start.left + start.width / 2 - 11}px`;
    coin.style.top = `${start.top + start.height / 2 - 11}px`;
    document.body.appendChild(coin);

    if (typeof coin.animate === "function") {
      const dx = end.left + end.width / 2 - (start.left + start.width / 2);
      const dy = end.top + end.height / 2 - (start.top + start.height / 2);
      const animation = coin.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0.25 },
        ],
        { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
      );
      animation.onfinish = () => coin.remove();
    }
    window.setTimeout(() => coin.remove(), 760);
  }

  function floatText(text, x, y) {
    const element = document.createElement("span");
    element.className = "float-text";
    element.textContent = text;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    document.body.appendChild(element);
    window.setTimeout(() => element.remove(), 900);
  }

  function floatSanityGain(gain) {
    if (gain <= 0) return;
    const rect = dom.sanity.getBoundingClientRect();
    floatText(`+${gain} 理智`, rect.left + rect.width / 2, rect.bottom + 6);
  }

  function setupCoinCollection() {
    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        const coin = target?.closest(".coin");
        if (coin) collectCoin(coin);
      },
      { passive: true },
    );

    document.addEventListener(
      "touchmove",
      (event) => {
        const touch = event.touches[0];
        if (!touch) return;
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        const coin = target?.closest(".coin");
        if (coin) collectCoin(coin);
      },
      { passive: true },
    );
  }

  function scheduleSky(delay) {
    if (skyTimer) window.clearTimeout(skyTimer);
    skyTimer = window.setTimeout(() => {
      skyTimer = null;
      spawnSkyObject();
    }, delay);
  }

  function spawnSkyObject() {
    if (isUnpaidLeaveToday()) return;
    if (document.hidden || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) {
      scheduleSky(2200);
      return;
    }
    if (isDeepNight()) {
      scheduleSky(30000);
      return;
    }
    if (state.energy <= 0) {
      scheduleSky(15000);
      return;
    }
    if (dom.skyLayer.children.length >= MAX_SKY) {
      scheduleSky(1800);
      return;
    }

    const type = pick(isFinalCompany() ? BOSS_SKY_TYPES : SKY_TYPES);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sky-object";
    button.dataset.kind = type.id;
    button.setAttribute("aria-label", type.label);
    button.dataset.detail = `${type.label}｜處理可得 $${formatNumber(getIncomePreview(10, "sky"))}（基礎 $10 × 今日倍率）`;
    button.innerHTML = type.html;

    const stageHeight = dom.stage.clientHeight || 480;
    const top = rand(6, Math.max(24, stageHeight * 0.42 - 84));
    button.style.top = `${top}px`;
    button.style.animationDuration = `${rand(9, 14)}s`;
    button.addEventListener("click", () => hitSkyObject(button));
    button.addEventListener("animationend", (event) => {
      if (event.animationName === "skyDrift") button.remove();
    });
    dom.skyLayer.appendChild(button);
    scheduleSky(randInt(7000, 12000));
  }

  function hitSkyObject(button) {
    if (!button || button.dataset.hit === "1") return;
    button.dataset.hit = "1";
    const rect = button.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    spawnPoof(cx, cy);

    const reward = getIncome(10, "sky");
    addCoins(reward, "sky");
    state.today.dodged += 1;
    state.lifetime.dodged += 1;
    renderDeskProgress();
    Sound.splat();
    floatText(`+$${formatNumber(reward)}`, cx, cy);
    const messages = isFinalCompany()
      ? {
          raise: "加薪申請已進入共體時艱流程",
          daily_meeting: "同步會議已召開",
          slack: "Slack 群組已 @all 催回",
        }
      : {
          pie: "大餅已完美閃避",
          meeting: "會議邀請已讀亂回",
          slack: "Slack 紅點已清除",
        };
    showToast(`${messages[button.dataset.kind] || "事件已處理"}，+$${formatNumber(reward)} ${getMoneyLabel()}。`, 2600);
    button.classList.add("poof");
    window.setTimeout(() => button.remove(), 320);
    queueSave();
  }

  function spawnPoof(x, y) {
    const colors = ["#fbbf24", "#f97316", "#ef4444", "#38bdf8", "#f8fafc"];
    for (let i = 0; i < 9; i += 1) {
      const dot = document.createElement("span");
      dot.className = "poof-dot";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.background = pick(colors);
      dot.style.setProperty("--dx", `${rand(-34, 34)}px`);
      dot.style.setProperty("--dy", `${rand(-42, 18)}px`);
      document.body.appendChild(dot);
      window.setTimeout(() => dot.remove(), 560);
    }
  }

  function openReport() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen) return;
    ensureDay();
    modalReturnFocus = document.activeElement;
    reportOpen = true;
    renderReport();
    dom.reportModal.hidden = false;
    fitReportEventStat();
    const body = dom.reportModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    if (dom.receiptPreview) dom.receiptPreview.scrollTop = 0;
    Sound.click();
    dom.reportClose.focus();
  }

  function openRuleFromReport() {
    const index = activeCompanyIndex;
    if (reportOpen) closeReport();
    window.setTimeout(() => openCompanyRuleModal(index, true), 0);
  }

  function closeReport() {
    if (!reportOpen) return;
    reportOpen = false;
    dom.reportModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function formatOfficeMultiplier(value) {
    return `×${value.toFixed(2)}`;
  }

  function renderOffice() {
    const current = getOfficeLevelInfo();
    const next = OFFICE_LEVELS[current.level] || null;
    dom.officeButton.hidden = !isFinalCompany();
    if (!isFinalCompany()) {
      dom.phone.classList.remove("office-level-1", "office-level-2", "office-level-3");
      return;
    }
    for (const level of OFFICE_LEVELS) dom.phone.classList.toggle(`office-level-${level.level}`, level.level === current.level);
    const currentTarget = getRetireTarget();
    dom.officeButton.title = `裝潢辦公室：Lv${current.level} ${current.name}`;
    dom.officeCurrent.textContent = `Lv${current.level} ${current.name}`;
    dom.officeCurrentTheme.textContent = current.theme;
    dom.officeMultiplier.textContent = formatOfficeMultiplier(current.multiplier);
    dom.officeRetireTarget.textContent = `$${formatNumber(currentTarget)}`;
    dom.officeRevenue.textContent = `$${formatNumber(state.officeEarned)}`;
    dom.officeNextDetails.hidden = !next;
    dom.officeMax.hidden = Boolean(next);
    dom.officeFooter.hidden = !next;
    if (!next) {
      dom.officeNextBlockTitle.textContent = "退休效益";
      dom.officeMax.textContent = `已達最高等級 Lv${current.level}。目前退休門檻 $${formatNumber(currentTarget)}，這間工作室已經很有老闆的樣子了。`;
      dom.officeBlocked.hidden = true;
      return;
    }
    dom.officeNextBlockTitle.textContent = "升級預覽";
    const nextTarget = Math.max(0, RETIRE_THRESHOLD - (next.retireDiscount || 0));
    const saving = Math.max(0, currentTarget - nextTarget);
    dom.officeNextName.textContent = `Lv${next.level}`;
    dom.officeNextTheme.textContent = next.name;
    dom.officeMultiplierFrom.textContent = formatOfficeMultiplier(current.multiplier);
    dom.officeNextMultiplier.textContent = formatOfficeMultiplier(next.multiplier);
    dom.officeRetireTargetFrom.textContent = `$${formatNumber(currentTarget)}`;
    dom.officeNextRetireTarget.textContent = `$${formatNumber(nextTarget)}`;
    dom.officeRetireSaving.textContent = `（省下 $${formatNumber(saving)}）`;
    const revenueGap = Math.max(0, next.revenue - state.officeEarned);
    dom.officeCondition.classList.toggle("is-met", revenueGap === 0);
    dom.officeCondition.textContent =
      revenueGap === 0
        ? `解鎖條件：累計營業額 $${formatNumber(next.revenue)}（已達成 ✓）`
        : `解鎖條件：累計營業額 $${formatNumber(next.revenue)}（目前 $${formatNumber(state.officeEarned)}，還差 $${formatNumber(revenueGap)}）`;
    const coinGap = Math.max(0, next.cost - state.coins);
    const canUpgrade = revenueGap === 0 && coinGap === 0;
    dom.officeUpgrade.textContent = `升級（花費 $${formatNumber(next.cost)}）`;
    dom.officeUpgrade.disabled = !canUpgrade;
    dom.officeBlocked.hidden = canUpgrade;
    if (!canUpgrade) {
      const missing = [];
      if (revenueGap) missing.push(`營業額還差 $${formatNumber(revenueGap)}`);
      if (coinGap) missing.push(`費用還差 $${formatNumber(coinGap)}`);
      dom.officeBlocked.textContent = missing.join("、");
    }
  }

  function renderInternChip() {
    const finalCompany = isFinalCompany();
    const internActive = finalCompany || (activeCompanyIndex >= INTERN_UNLOCK_COMPANY_INDEX && activeCompanyIndex < COMPANIES.length - 1);
    dom.autoChip.hidden = !internActive;
    if (!internActive) return;
    const interval = finalCompany ? AUTO_COLLECT_INTERVAL_MS : INTERN_COLLECT_INTERVAL_MS;
    const lastCollected = finalCompany ? lastAutoCollectAt : lastInternCollectAt;
    const remaining = Math.max(0, Math.ceil((interval - (Date.now() - lastCollected)) / 1000));
    const countdown = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
    const seconds = finalCompany ? 20 : 60;
    dom.autoChipFull.textContent = finalCompany ? `AI 收幣 ${seconds}s` : `工讀生收幣 ${seconds}s`;
    dom.autoChipShort.textContent = finalCompany ? `AI ${seconds}s` : `工讀生 ${seconds}s`;
    dom.autoChipCountdown.textContent = countdown;
    const label = finalCompany ? `AI 收幣：每 ${seconds} 秒收走桌上金幣` : `工讀生收幣：每 ${seconds} 秒收走桌上金幣`;
    dom.autoChip.title = label;
    dom.autoChip.setAttribute("aria-label", `${label}，下次 ${countdown}`);
  }

  function openOffice() {
    if (!isFinalCompany() || resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen) return;
    modalReturnFocus = document.activeElement;
    officeOpen = true;
    renderOffice();
    dom.officeModal.hidden = false;
    Sound.click();
    dom.officeClose.focus();
  }

  function closeOffice() {
    if (!officeOpen) return;
    officeOpen = false;
    dom.officeModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function upgradeOffice() {
    if (!officeOpen || !isFinalCompany()) return;
    const next = OFFICE_LEVELS[state.officeLevel] || null;
    if (!next) return;
    if (state.officeEarned < next.revenue) {
      Sound.error();
      showToast(`營業額還差 $${formatNumber(next.revenue - state.officeEarned)}，先把工作室經營起來。`, 2800);
      return;
    }
    if (!spendCoins(next.cost)) {
      Sound.error();
      showToast(`費用還差 $${formatNumber(next.cost - state.coins)}。`, 2400);
      return;
    }
    const targetBefore = getRetireTarget();
    state.officeLevel = next.level;
    const targetAfter = getRetireTarget();
    renderAll();
    Sound.tone({ freq: 523, to: 880, type: "triangle", dur: 0.28, vol: 0.08 });
    const message = `辦公室升級：Lv${next.level} ${next.name}，收入 ${formatOfficeMultiplier(next.multiplier)}，退休門檻 $${formatNumber(targetBefore)} ➔ $${formatNumber(targetAfter)}。`;
    showToast(message, 3200);
    announce(message);
    queueSave();
  }

  const REPORT_ITEM_ICONS = {
    coffee: `<svg class="report-item-svg report-item-svg-coffee" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.5 2.5L13 7"/><path d="M6 7h12"/><path d="M7 7v2h10V7"/><path d="M7.5 9l1.1 11.1a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9L16.5 9"/><path d="M8 13h8"/><rect x="9.2" y="15.2" width="2.5" height="2.5" rx="0.4" transform="rotate(-12 9.2 15.2)"/><rect x="12.5" y="15.8" width="2.5" height="2.5" rx="0.4" transform="rotate(14 12.5 15.8)"/></svg>`,
    pat: `<svg class="report-item-svg report-item-svg-pat" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/></svg>`,
  };

  function renderReport() {
    const company = getCompany(activeCompanyIndex);
    const day = getDayModifier();
    const bossHandled = state.today.bossDodged + state.today.bossStared;
    const servedLabel = isFinalCompany() ? "今日員工來訪" : "今日雷包來訪";
    const stats = [
      [`今日${getMoneyLabel()}`, `$${formatNumber(state.today.earned)}`, "元"],
      [servedLabel, formatNumber(state.today.served), "人次"],
      ["日常干擾處理數", formatNumber(state.today.dodged), "個"],
      ["今日職場事件", `已處理 ${bossHandled}／錯過 ${state.today.bossCaught}`, "次"],
    ];
    if (!isFinalCompany()) {
      stats.push(
        ["光榮離職", formatNumber(state.resignCount), "次"],
        ["情緒性裸辭", formatNumber(state.rageQuitCount), "次"],
      );
    }

    dom.reportStats.innerHTML = stats
      .map(
        ([label, value, unit]) =>
          `<div class="stat-card${label === "今日職場事件" ? " stat-card-event" : ""}"><span class="stat-label">${label}</span><strong class="stat-value">${value}<small>${unit}</small></strong></div>`,
      )
      .join("");

    if (dom.reportItems) {
      const items = [
        [REPORT_ITEM_ICONS.coffee, "大冰美", state.today.coffees, "杯"],
        [REPORT_ITEM_ICONS.pat, "自我激勵", state.today.pats, "次"],
      ];
      const lifetimeLabel = isFinalCompany() ? "累計營業收入" : "累計精神賠償金";
      const lifetimeShort = isFinalCompany() ? "累計營收" : "累計賠償";
      const lifetimeItem = `<span class="report-item report-item-lifetime" title="${lifetimeLabel}：$${formatNumber(state.lifetime.earned)} 元" aria-label="${lifetimeLabel} $${formatNumber(state.lifetime.earned)} 元"><span class="report-item-icon" aria-hidden="true">💰</span><span class="report-item-label">${lifetimeShort}</span><strong>$${formatNumber(state.lifetime.earned)}</strong><small>元</small></span>`;
      dom.reportItems.innerHTML =
        items
          .map(
            ([icon, label, value, unit]) =>
              `<span class="report-item" title="${label}" aria-label="${label} ${formatNumber(value)} ${unit}"><span class="report-item-icon" aria-hidden="true">${icon}</span><strong>${formatNumber(value)}</strong><small>${unit}</small></span>`,
          )
          .join("") + lifetimeItem;
    }

    if (dom.reportTitle) dom.reportTitle.textContent = isFinalCompany() ? "今日營運明細" : "今日生存明細";
    if (dom.reportCompany) dom.reportCompany.textContent = `${company.short} · ${company.name}`;
    const hasRule = Boolean(getCompanyRule(activeCompanyIndex));
    if (dom.reportRuleButton) dom.reportRuleButton.hidden = !hasRule;
    if (dom.desktopReportRuleButton) dom.desktopReportRuleButton.hidden = !hasRule;
    if (dom.reportDayNote) {
      const rank = getRank(state.resignCount);
      const office = getOfficeMultiplier();
      const incomeMultiplier = getIncomeMultiplier();
      const dayLabel = day.friday ? "TGIF" : day.monday ? "MON" : day.weekend ? "週末" : "平日";
      const rankPart = `${rank.multiplier.toFixed(2)} <span class="report-mult-source">(職稱)</span>`;
      const dayPart = `${day.coinMultiplier.toFixed(2)} <span class="report-mult-source">(${dayLabel})</span>`;
      const officePart = office > 1 ? ` × ${office.toFixed(2)} <span class="report-mult-source">(裝潢)</span>` : "";
      const finalPart = isFinalCompany() ? ` × ${FINAL_COMPANY_INCOME_MULTIPLIER.toFixed(2)} <span class="report-mult-source">(工作室)</span>` : "";
      const dayNotes = [];
      if (day.monday) dayNotes.push(`星期一：自我激勵 +${day.motivationHeal}`);
      if (day.weekend) dayNotes.push(`週末：自我激勵 +${day.motivationHeal}`);
      if (isFinalCompany()) dayNotes.push(`J 來源：員工 ×${FINAL_VISITOR_INCOME_MULTIPLIER.toFixed(2)}・天空 ×${FINAL_SKY_INCOME_MULTIPLIER.toFixed(2)}・Boss ×${FINAL_BOSS_INCOME_MULTIPLIER.toFixed(2)}`);
      const total = `<strong class="report-mult-total">×${incomeMultiplier.toFixed(2)}</strong>`;
      const note = `今日收入倍率：${rankPart} × ${dayPart}${officePart}${finalPart} = ${total}`;
      dom.reportDayNote.innerHTML = dayNotes.length ? `${note}｜${dayNotes.join("｜")}` : note;
    }
    fitReportEventStat();
  }

  function openCollection() {
    if (resignBusy || companyRuleOpen || collectionOpen || reportOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) return;
    modalReturnFocus = document.activeElement;
    collectionOpen = true;
    renderCollection();
    dom.collectionModal.hidden = false;
    const body = dom.collectionModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    Sound.click();
    dom.collectionClose.focus();
  }

  function closeCollection() {
    if (!collectionOpen) return;
    collectionOpen = false;
    dom.collectionModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function switchCollectionTab(tab) {
    const tabs = [...dom.collectionModal.querySelectorAll("[data-collection-tab]")];
    if (!tabs.some((button) => button.dataset.collectionTab === tab)) return;
    tabs.forEach((button) => {
      const active = button.dataset.collectionTab === tab;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    dom.collectionModal.querySelectorAll(".collection-panel").forEach((panel) => {
      const active = panel.id === `collectionPanel${tab[0].toUpperCase()}${tab.slice(1)}`;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
    Sound.click();
  }

  function renderCollection() {
    const collectionVisitors = isFinalCompany()
      ? getStudioEmployees()
      : COLLEAGUES.filter((visitor) => visitor.company !== COMPANIES.length - 1);
    const unlockedCustomers = collectionVisitors.filter((customer) => state.unlocked[customer.id]).length;
    const seenCompanies = COMPANIES.filter((_, index) => (state.companyVisits[index] || 0) > 0).length;
    const seenRanks = RANKS.filter((_, index) => state.rankSeen[index]).length;
    const currentRankIndex = Math.min(state.resignCount, RANKS.length - 1);
    const customerNoun = isFinalCompany() ? "員工" : "雷包";
    const visitLabel = isFinalCompany() ? "來訪" : "受害";

    dom.collectionCustomerTabLabel.textContent = customerNoun;
    dom.collectionCustomerTitle.textContent = `${customerNoun}圖鑑`;
    dom.collectionProgress.textContent = `${customerNoun} ${unlockedCustomers} / ${collectionVisitors.length} · 公司 ${seenCompanies} / ${COMPANIES.length} · 職稱 ${seenRanks} / ${RANKS.length}`;
    dom.collectionCustomerTabCount.textContent = `${unlockedCustomers}/${collectionVisitors.length}`;
    dom.collectionCompanyTabCount.textContent = `${seenCompanies}/${COMPANIES.length}`;
    dom.collectionRankTabCount.textContent = `${seenRanks}/${RANKS.length}`;
    dom.collectionCustomerCount.textContent = `${unlockedCustomers} / ${collectionVisitors.length}`;
    dom.collectionCompanyCount.textContent = `${seenCompanies} / ${COMPANIES.length}`;
    dom.collectionRankCount.textContent = `${seenRanks} / ${RANKS.length}`;

    dom.collectionCustomerGrid.innerHTML = collectionVisitors.map((customer) => {
      if (!state.unlocked[customer.id]) {
        return `<article class="customer-card collection-card locked" tabindex="0" data-detail="？？？｜還沒遇見的職場${customerNoun}。繼續上班，總會遇到。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒遇見的職場${customerNoun}。繼續上班，總會遇到。</p></article>`;
      }
      const visits = state.visits[customer.id] || 0;
      return `<article class="customer-card collection-card" tabindex="0" data-detail="${escapeAttr(`${customer.name}｜${customer.title}｜${customer.desc}｜${visitLabel} ${formatNumber(visits)} 次`)}"><div class="customer-card-top">${emojiMarkup(customer.emoji, "customer-card-emoji")}<span class="customer-card-name">${customer.name}</span></div><p class="customer-card-desc">${customer.title} — ${customer.desc}</p><span class="customer-card-visits">${visitLabel} ${formatNumber(visits)} 次</span></article>`;
    }).join("");

    dom.collectionCompanyGrid.innerHTML = COMPANIES.map((company, index) => {
      const visits = state.companyVisits[index] || 0;
      if (!visits) {
        return `<article class="customer-card collection-card locked" tabindex="0" data-detail="？？？｜還沒入職的公司。換幾次工作，總會輪到。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒入職的公司。換幾次工作，總會輪到。</p></article>`;
      }
      const current = index === activeCompanyIndex;
      const display = index === COMPANIES.length - 1 ? getCompany(index) : company;
      const rule = getCompanyRule(index);
      const ruleText = rule ? ` · ${rule.label}` : "";
      return `<article class="customer-card collection-card company-card${current ? " is-current" : ""}" tabindex="0" data-detail="${escapeAttr(`${display.short} · ${display.name}｜${display.motto} · ${display.kpi}${ruleText}${rule ? `｜${rule.desc}` : ""}｜${current ? "目前任職 · " : ""}報到 ${formatNumber(visits)} 次`)}"><div class="customer-card-top">${emojiMarkup("🏢", "customer-card-emoji")}<span class="customer-card-name">${display.short} · ${display.name}</span></div><p class="customer-card-desc">${display.motto} · ${display.kpi}${ruleText}</p><span class="customer-card-visits">${current ? "目前任職 · " : ""}報到 ${formatNumber(visits)} 次</span></article>`;
    }).join("");

    dom.collectionRankGrid.innerHTML = RANKS.map((rank, index) => {
      if (!state.rankSeen[index]) {
        return `<article class="customer-card collection-card locked" tabindex="0" data-detail="？？？｜還沒解鎖的職稱。再離職幾次，就會看見。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒解鎖的職稱。再離職幾次，就會看見。</p></article>`;
      }
      return `<article class="customer-card collection-card rank-card${index === currentRankIndex ? " is-current" : ""}" tabindex="0" data-detail="${escapeAttr(`${rank.title}｜職稱加成 ×${rank.multiplier.toFixed(2)}｜${rank.comment}｜${index === currentRankIndex ? "目前職稱" : "已解鎖"}`)}"><div class="customer-card-top">${emojiMarkup("🏷️", "customer-card-emoji")}<span class="customer-card-name">${rank.title}</span></div><p class="customer-card-desc">職稱加成 ×${rank.multiplier.toFixed(2)} — ${rank.comment}</p><span class="customer-card-visits">${index === currentRankIndex ? "目前職稱" : "已解鎖"}</span></article>`;
    }).join("");
  }

  async function generateReceipt() {
    const targets = getReceiptTargets();
    const buttons = targets.map((target) => target.button);
    if (!targets.length || buttons.some((button) => button.disabled)) return;
    buttons.forEach((button) => {
      button.disabled = true;
      button.textContent = "列印中……";
    });
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 2160;
      const ctx = canvas.getContext("2d");
      drawReceipt(ctx, canvas);
      const url = canvas.toDataURL("image/jpeg", 0.92);
      const filename = `barely-working-receipt-${getDayKey().replace(/-/g, "")}.jpg`;
      for (const target of targets) {
        target.image.src = url;
        target.image.hidden = false;
        target.empty.hidden = true;
        target.download.href = url;
        target.download.download = filename;
        target.download.hidden = false;
        target.preview.classList.add("has-receipt");
        target.preview.scrollTop = 0;
        target.button.textContent = "重新生成收據";
      }
      Sound.tone({ freq: 660, to: 990, type: "triangle", dur: 0.18, vol: 0.08 });
      showToast("收據已生成，可以下載了。", 2200);
    } catch {
      buttons.forEach((button) => { button.textContent = getReceiptButtonLabel(); });
      showToast("收據生成失敗，請再試一次。", 2600);
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  }

  function formatDateTW(date = new Date()) {
    const parts = new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || "";
    return `${get("year")}/${get("month")}/${get("day")}（${get("weekday")}）`;
  }

  function setCanvasFont(ctx, size, weight = 700) {
    ctx.font = `${weight} ${size}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
  }

  function drawDashedLine(ctx, x1, y1, x2, y2, dash = [10, 8], color = "#94a3b8", width = 2) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
    const chars = [...text];
    const lines = [];
    let line = "";
    for (const char of chars) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = char;
        if (lines.length >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    lines.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
    return y + lines.length * lineHeight;
  }

  function drawZigzagPaper(ctx, width, height, tooth = 26) {
    ctx.beginPath();
    ctx.moveTo(0, tooth);
    for (let x = 0; x < width; x += tooth * 2) {
      ctx.lineTo(x + tooth, 0);
      ctx.lineTo(Math.min(width, x + tooth * 2), tooth);
    }
    ctx.lineTo(width, height - tooth);
    for (let x = width; x > 0; x -= tooth * 2) {
      ctx.lineTo(Math.max(0, x - tooth), height);
      ctx.lineTo(Math.max(0, x - tooth * 2), height - tooth);
    }
    ctx.closePath();
  }

  function drawBarcode(ctx, x, y, width, height, seedText) {
    const chars = String(seedText).replace(/\D/g, "") || "20261210";
    ctx.save();
    ctx.fillStyle = "#1f2937";
    let cursor = x;
    for (let i = 0; cursor < x + width; i += 1) {
      const unit = (chars.charCodeAt(i % chars.length) % 4) + 1;
      const barWidth = unit * 3;
      ctx.fillRect(cursor, y, barWidth, height);
      cursor += barWidth + 5;
    }
    ctx.restore();
  }

  function drawReceipt(ctx, canvas) {
    const W = canvas.width;
    const H = canvas.height;
    const margin = 100;
    const now = new Date();
    const rank = getRank(state.resignCount);
    const company = getCompany(activeCompanyIndex);
    const day = getDayModifier(now);
    const serial = `BW-${getDayKey().replace(/-/g, "")}-${randInt(1000, 9999)}`;
    const coffeeSpend = state.today.coffees * COFFEE_COST;
    const net = state.today.earned - coffeeSpend;
    const bossHandled = state.today.bossDodged + state.today.bossStared;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#f8f4e8";
    drawZigzagPaper(ctx, W, H);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawZigzagPaper(ctx, W, H);
    ctx.clip();
    ctx.fillStyle = "rgba(120, 90, 40, 0.035)";
    for (let y = 30; y < H; y += 5) ctx.fillRect(0, y, W, 1);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 60, 900);
    ctx.fillText(isFinalCompany() ? "今日營運明細" : "今日社畜生存明細", W / 2, 155);
    setCanvasFont(ctx, 24, 700);
    ctx.fillStyle = "#64748b";
    ctx.fillText(isFinalCompany() ? "營業收入收據 / REVENUE RECEIPT" : "精神賠償收據 / MENTAL COMPENSATION RECEIPT", W / 2, 205);

    ctx.save();
    ctx.translate(W - 210, 190);
    ctx.rotate(-0.17);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.strokeRect(-92, -38, 184, 76);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("已核銷", 0, 11);
    ctx.restore();

    drawDashedLine(ctx, margin, 250, W - margin, 250, [12, 10], "#94a3b8", 3);

    let y = 305;
    const info = [
      ["日期", formatDateTW(now)],
      ["時間", clockTimeFormatter.format(now)],
      ["職稱 / 公司", `${rank.title} · ${company.short}`],
      ["今日收入倍率", `x${getIncomeMultiplier().toFixed(2)}`],
      ["單號", serial],
    ];
    if (isFinalCompany()) {
      info.push(["J 來源倍率", `員工 x${FINAL_VISITOR_INCOME_MULTIPLIER.toFixed(2)} / 天空 x${FINAL_SKY_INCOME_MULTIPLIER.toFixed(2)} / Boss x${FINAL_BOSS_INCOME_MULTIPLIER.toFixed(2)}`]);
    }
    for (const [label, value] of info) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 25, 700);
      ctx.fillText(label, margin, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1f2937";
      setCanvasFont(ctx, 26, 700);
      ctx.fillText(value, W - margin, y);
      y += 34;
    }

    drawDashedLine(ctx, margin, 560, W - margin, 560, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("今日明細", margin, 620);

    const servedLabel = isFinalCompany() ? "員工來訪" : "雷包來訪";
    const items = [
      ["大冰美", `x${state.today.coffees}`, `-$${formatNumber(state.today.coffees * COFFEE_COST)}`],
      ["自我激勵", `x${state.today.pats}`, "$0"],
      [servedLabel, `x${state.today.served}`, `+$${formatNumber(state.today.customerEarned)}`],
      ["日常干擾處理數", `x${state.today.dodged}`, `+$${formatNumber(state.today.skyEarned)}`],
      ["職場事件", `已處理 ${bossHandled}・錯過 ${state.today.bossCaught}`, `+$${formatNumber(state.today.bossEarned)}`],
      [`今日${getMoneyLabel()}`, "", `+$${formatNumber(state.today.earned)}`],
    ];

    y = 685;
    for (const [label, qty, amount] of items) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#334155";
      setCanvasFont(ctx, 27, 700);
      ctx.fillText(label, margin, y);
      ctx.textAlign = "center";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 23, 700);
      ctx.fillText(qty, W / 2, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1f2937";
      setCanvasFont(ctx, 27, 900);
      ctx.fillText(amount, W - margin, y);
      y += 48;
    }

    drawDashedLine(ctx, margin, 1040, W - margin, 1040, [12, 10], "#94a3b8", 3);

    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(margin, 1080, W - margin * 2, 120, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#78350f";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText(isFinalCompany() ? "今日淨收入" : "今日淨賠償", margin + 28, 1140);
    ctx.textAlign = "right";
    setCanvasFont(ctx, 40, 900);
    ctx.fillText(`${net < 0 ? "-" : ""}$${formatNumber(Math.abs(net))}`, W - margin - 28, 1142);
    ctx.textAlign = "left";
    ctx.fillStyle = "#92400e";
    setCanvasFont(ctx, 20, 700);
    const netSource = isFinalCompany() ? "今日營業收入" : "今日精神賠償";
    ctx.fillText(`= ${netSource} − 大冰美`, margin + 28, 1176);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(margin, 1220, W - margin * 2, 250, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText("老闆評語", margin + 26, 1266);
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 700);
    wrapText(ctx, pick(RECEIPT_COMMENTS), margin + 26, 1318, W - margin * 2 - 52, 44, 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText("理智線剩餘", margin, 1540);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(margin + 190, 1514, W - margin * 2 - 190, 36, 18);
    ctx.fill();
    const sanityWidth = Math.max(8, ((W - margin * 2 - 190) * clamp(state.energy, 0, 100)) / 100);
    ctx.fillStyle = state.energy >= 60 ? "#22c55e" : state.energy >= 30 ? "#f59e0b" : "#ef4444";
    ctx.beginPath();
    ctx.roundRect(margin + 190, 1514, sanityWidth, 36, 18);
    ctx.fill();
    ctx.textAlign = "right";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 26, 900);
    ctx.fillText(`${Math.round(state.energy)}%`, W - margin, 1542);

    drawBarcode(ctx, margin + 40, 1620, W - margin * 2 - 80, 130, serial);
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText(serial, W / 2, 1792);

    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 900);
    ctx.fillText(isFinalCompany() ? "辛苦了，明天也勉強營業中。" : "辛苦了，明天也勉強在職中。", W / 2, 1900);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText("本收據僅供心靈報帳使用，無法抵稅。", W / 2, 1950);
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(`統一編號 94879487 · 台灣時間 ${formatDateTW(now)}`, W / 2, 2005);
  }

  function installRoundRectPolyfill() {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    if (CanvasRenderingContext2D.prototype.roundRect) return;
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, width, height, radius) {
      const r = Math.min(Math.abs(radius), width / 2, height / 2);
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + width, y, x + width, y + height, r);
      this.arcTo(x + width, y + height, x, y + height, r);
      this.arcTo(x, y + height, x, y, r);
      this.arcTo(x, y, x + width, y, r);
      this.closePath();
      return this;
    };
  }

  installRoundRectPolyfill();

  function drawRetireCompanyStamp(ctx, cx, cy, name) {
    const size = 190;
    const half = size / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.04);

    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 7;
    ctx.strokeRect(-half, -half, size, size);
    ctx.lineWidth = 2;
    ctx.strokeRect(-half + 11, -half + 11, size - 22, size - 22);
    ctx.strokeRect(-half + 17, -half + 17, size - 34, size - 34);

    ctx.fillStyle = "#dc2626";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const cleanName = (name || "無名工作室").trim();
    const companyChars = [...cleanName].slice(0, 8);
    const count = companyChars.length;
    const innerHeight = size - 46;
    const maxLineHeight = 25;
    const lineHeight = Math.min(maxLineHeight, innerHeight / Math.max(count, 1));
    const fontSize = Math.min(23, Math.floor(lineHeight * 0.92));

    setCanvasFont(ctx, fontSize, 900);
    companyChars.forEach((char, index) => {
      const y = (index - (count - 1) / 2) * lineHeight;
      ctx.fillText(char, 40, y);
    });

    setCanvasFont(ctx, 32, 900);
    const stampSuffix = ["之", "印"];
    const suffixGap = 48;
    stampSuffix.forEach((char, index) => {
      const y = (index - 0.5) * suffixGap;
      ctx.fillText(char, -40, y);
    });

    ctx.restore();
  }

  function drawCertificate(canvas, data) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext("2d");
    const isRage = data.type === "rage";
    const isRetire = data.type === "retire";
    const company = data.companyBefore || getCompany(activeCompanyIndex);
    const title = isRetire ? "退休證明" : "離職證明";
    const subtitle = isRetire
      ? "功成身退 · 本輪工作室營運結束。"
      : isRage
        ? "情緒性裸辭 · 非自願，但非常甘願。"
        : "光榮離職 · 自願性離職。";
    const stampText = isRetire
      ? "功成身退・核准"
      : isRage
        ? "精神崩潰・強制休養"
        : "老子不幹了・核准";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(100, 116, 139, 0.035)";
    for (let y = 20; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 12;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.strokeRect(82, 82, W - 164, H - 164);

    ctx.textAlign = "center";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 72, 900);
    ctx.fillText(title, W / 2, 235);

    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 26, 700);
    ctx.fillText(subtitle, W / 2, 300);

    ctx.fillStyle = "#94a3b8";
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(`證明書編號：${data.serial}`, W / 2, 356);

    drawDashedLine(ctx, 130, 400, W - 130, 400, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 34, 700);
    ctx.fillText(`茲證明 ${company.name} ${isRetire ? "老闆" : "員工"}`, 150, 500);

    const totalResigns = data.resignCount + data.rageQuitCount;
    const lines = isRetire
      ? [
          ["最終職稱", data.rank.title],
          ["工作室", company.name],
          ["創業金（賠償轉入）", `NT$ ${formatNumber(data.startingCapital)}`],
          ["目前存款", `NT$ ${formatNumber(data.deposit)}`],
          ["退休總額", `NT$ ${formatNumber(data.amount)}`],
          ["職場事件紀錄", `已處理 ${data.bossDodged + data.bossStared} 次・錯過 ${data.bossCaught} 次`],
          ["退休日期", formatDateTW(data.date)],
        ]
      : [
          ["職稱", data.rank.title],
          ["累計離職次數", `${totalResigns} 次`],
          ["光榮離職 / 情緒性裸辭", `${data.resignCount} / ${data.rageQuitCount} 次`],
          ["本次捲走精神賠償金", `NT$ ${formatNumber(data.amount)}`],
          ["永久精神賠償倍率（下一輪）", `x${data.multiplier.toFixed(1)}`],
          ["職場事件紀錄", `已處理 ${data.bossDodged + data.bossStared} 次・錯過 ${data.bossCaught} 次`],
        ];

    let y = 585;
    for (const [label, value] of lines) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 26, 700);
      ctx.fillText(label, 150, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1e293b";
      setCanvasFont(ctx, 30, 900);
      ctx.fillText(value, W - 150, y);
      drawDashedLine(ctx, 150, y + 18, W - 150, y + 18, [4, 7], "#e2e8f0", 2);
      y += 62;
    }

    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(140, 1040, W - 280, 250, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText(isRetire ? "退休感言" : isRage ? "理智線遺言" : "專屬厭世評語", 172, 1088);
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 30, 700);
    wrapText(ctx, data.comment, 172, 1142, W - 344, 48, 3);

    const signEmployeeX = W / 2 - 200;
    const signCompanyX = W / 2 + 200;
    const signLineHalf = 160;

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(signEmployeeX - signLineHalf, 1450);
    ctx.lineTo(signEmployeeX + signLineHalf, 1450);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(signCompanyX - signLineHalf, 1450);
    ctx.lineTo(signCompanyX + signLineHalf, 1450);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.textAlign = "center";
    ctx.fillText(isRetire ? "負責人簽章" : "員工簽章", signEmployeeX, 1490);
    ctx.fillText("公司章", signCompanyX, 1490);

    ctx.save();
    ctx.translate(signEmployeeX, 1414);
    ctx.rotate(-0.08);
    ctx.fillStyle = "#1d4ed8";
    setCanvasFont(ctx, 44, 700);
    ctx.textAlign = "center";
    ctx.fillText(isRetire ? "資方" : "社畜", 0, 0);
    ctx.restore();

    drawRetireCompanyStamp(ctx, signCompanyX, 1360, company.name);

    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 24, 700);
    ctx.fillText(`台灣時間 ${formatDateTW(data.date)} ${clockTimeFormatter.format(data.date)}`, W / 2, 1600);

    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 4;
    ctx.strokeRect(350, 1660, 500, 74);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 30, 900);
    ctx.fillText(stampText, W / 2, 1708);

    drawBarcode(ctx, 220, 1790, W - 440, 100, data.serial);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(data.serial, W / 2, 1930);

    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 26, 900);
    ctx.fillText(
      isRetire
        ? "這次不是離職，是畢業。"
        : isRage
          ? "先休息，世界不會因此停止運轉。"
          : "祝你下一份工作，至少準時下班。",
      W / 2,
      2010,
    );
    ctx.fillStyle = "#94a3b8";
    setCanvasFont(ctx, 18, 700);
    ctx.fillText(
      isRetire
        ? "本證明僅供心靈退休使用，實際歇業登記請洽會計師。"
        : "本證明僅供心靈離職使用，實際勞健保請洽 HR。",
      W / 2,
      2055,
    );
  }

  function clearCoinEffects() {
    dom.coinLayer.innerHTML = "";
    document.querySelectorAll(".flying-coin, .float-text").forEach((element) => element.remove());
  }

  function clearStaleCoins(companyIndex) {
    dom.coinLayer.querySelectorAll(".coin").forEach((coin) => {
      if (coin.dataset.company !== String(companyIndex)) coin.remove();
    });
  }

  function stopLiveEvents() {
    if (bossTimer) {
      window.clearTimeout(bossTimer);
      bossTimer = null;
    }
    cancelBoss();
    if (skyTimer) {
      window.clearTimeout(skyTimer);
      skyTimer = null;
    }
    dom.skyLayer.innerHTML = "";
    clearCoinEffects();
    if (customerTimer) {
      window.clearTimeout(customerTimer);
      customerTimer = null;
    }
    if (activeCustomer) {
      window.clearTimeout(customerLeaveTimer);
      customerLeaveTimer = null;
      dom.customerLayer.innerHTML = "";
      activeCustomer = null;
    }
  }

  function renderStartScreen() {
    const hasSave = hadSaveOnLoad;
    const company = getCompany(activeCompanyIndex);
    const rank = getRank(state.resignCount);
    dom.startScreen.dataset.mode = hasSave ? "resume" : "new";
    const countdown = getOpenCountdown();
    dom.startButton.textContent = countdown ? "查看已下班的辦公室" : hasSave ? "繼續上班" : "開始上班";
    dom.startCompany.textContent = `${company.short} · ${company.name}`;
    dom.startRank.textContent = rank.title;
  }

  function setGameInert(inert) {
    const status = dom.phone.querySelector(".status");
    if (status) status.inert = inert;
    if (dom.stage) dom.stage.inert = inert;
  }

  function openStartScreen() {
    if (state.retired) return;
    startScreenOpen = true;
    setGameInert(true);
    renderStartScreen();
    dom.startScreen.hidden = false;
  }

  function enterGameFromStart() {
    if (!startScreenOpen) return;
    startScreenOpen = false;
    setGameInert(false);
    dom.startScreen.hidden = true;
    ensureDay();
    syncMidnightSanity();
    syncDeepNight();
    renderAll();
    refreshFace();
    lastTickAt = Date.now();
    Sound.click();
    if (!isDeepNight()) {
      scheduleCustomer(3600);
      scheduleSky(3200);
      scheduleBoss(getCompanyRuleBossDelay());
    }
    maybeOpenCompanyRuleModal(activeCompanyIndex, 600);
    queueSave();
  }

  function openUnpaidLeaveModal() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || isDeepNight()) return;
    if (!isFinalCompany() || state.energy > 0 || isUnpaidLeaveToday()) return;
    modalReturnFocus = document.activeElement;
    unpaidLeaveOpen = true;
    dom.unpaidLeaveEarned.textContent = `今天已賺 $${formatNumber(state.today.earned)}，放無薪假後不會再增加`;
    dom.unpaidLeaveModal.hidden = false;
    Sound.click();
    dom.unpaidLeaveCancel.focus();
  }

  function closeUnpaidLeaveModal() {
    if (!unpaidLeaveOpen) return;
    unpaidLeaveOpen = false;
    dom.unpaidLeaveModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function confirmUnpaidLeave() {
    if (!unpaidLeaveOpen) return;
    closeUnpaidLeaveModal();
    startUnpaidLeave();
  }

  function openRageConfirm() {
    if (isFinalCompany() || state.energy > 0 || isUnpaidLeaveToday() || isDeepNight()) return;
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || studioOpen || unpaidLeaveOpen || startScreenOpen || bossOpen) return;
    modalReturnFocus = document.activeElement;
    rageConfirmOpen = true;
    dom.rageConfirmModal.hidden = false;
    Sound.click();
    dom.rageConfirmCancel.focus();
  }

  function closeRageConfirm() {
    if (!rageConfirmOpen) return;
    rageConfirmOpen = false;
    dom.rageConfirmModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function confirmRageQuit() {
    if (!rageConfirmOpen) return;
    closeRageConfirm();
    startResign("rage");
  }

  function startUnpaidLeave() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || isDeepNight()) return;
    if (!isFinalCompany() || state.energy > 0 || isUnpaidLeaveToday()) return;
    state.today.unpaidLeave = true;
    zeroAnnounced = false;
    sanityDrainAccumulator = 0;
    stopLiveEvents();
    renderAll();
    refreshFace();
    queueSave();
    Sound.bossBad();
    showToast("今日放無薪假。今天剩下的收入歸零，明天再來。", 4200);
  }

  function getRetirementData() {
    const retiredAt = state.retiredAt ? new Date(state.retiredAt) : new Date();
    return {
      type: "retire",
      amount: getRetirementAmount(state.coins),
      startingCapital: state.startingCapital,
      deposit: Math.max(0, state.coins - state.startingCapital),
      resignCount: state.resignCount,
      rageQuitCount: state.rageQuitCount,
      rank: getRank(state.resignCount),
      multiplier: getRank(state.resignCount).multiplier,
      unlockedCount: Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length,
      companyBefore: getCompany(COMPANIES.length - 1),
      officeLevel: state.officeLevel,
      officeTheme: getOfficeLevelInfo().name,
      officeEarned: state.officeEarned,
      coffees: state.lifetime.coffees,
      served: state.lifetime.served,
      bossDodged: state.lifetime.bossDodged,
      bossStared: state.lifetime.bossStared,
      bossCaught: state.lifetime.bossCaught,
      comment: "這次不是離職，是畢業。",
      date: retiredAt,
      serial: `BW-${getDayKey(retiredAt).replace(/-/g, "")}-${randInt(1000, 9999)}`,
    };
  }

  function startRetirement() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || isDeepNight() || isUnpaidLeaveToday()) return;
    if (!isFinalCompany() || state.retired) return;
    const target = getRetireTarget();
    if (state.coins < target) {
      showToast(`還差 $${formatNumber(target - state.coins)}，退休金還沒存夠。`, 3000);
      return;
    }

    resignBusy = true;
    state.retired = true;
    state.retiredAt = new Date().toISOString();
    pendingResign = getRetirementData();
    isFree = true;
    freeWord = "退休";
    endPatCooldown();
    stopLiveEvents();
    dom.employee.classList.remove("is-pat");
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene("retire");
  }

  function startResign(type) {
    if (isFinalCompany() || isUnpaidLeaveToday() || isDeepNight()) return;
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen) return;
    if (type === "glory" && state.coins < getResignThreshold(state.resignCount)) {
      showToast(`還差 $${formatNumber(getResignThreshold(state.resignCount) - state.coins)}，先別衝動。`, 2600);
      return;
    }
    if (type === "rage" && state.energy > 0) return;

    resignBusy = true;
    if (type === "glory") {
      state.resignCount += 1;
      state.lifetime.resigns += 1;
    } else {
      state.rageQuitCount += 1;
      state.lifetime.rageQuits += 1;
    }
    markRankSeen(state.resignCount);

    const rankBefore = getRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
    const rankAfter = getRank(state.resignCount);
    pendingResign = {
      type,
      amount: state.coins,
      resignCount: state.resignCount,
      rageQuitCount: state.rageQuitCount,
      rank: rankBefore,
      multiplier: rankAfter.multiplier,
      unlockedCount: Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length,
      companyBefore: getCompany(activeCompanyIndex),
      bossDodged: state.lifetime.bossDodged,
      bossStared: state.lifetime.bossStared,
      bossCaught: state.lifetime.bossCaught,
      comment: type === "glory" ? rankBefore.comment : pick(RAGE_COMMENTS),
      date: new Date(),
      serial: `BW-${getDayKey().replace(/-/g, "")}-${randInt(1000, 9999)}`,
    };

    isFree = true;
    freeWord = type === "glory" ? "自由" : "登出";
    endPatCooldown();
    dom.employee.classList.remove("is-pat");
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene(type);
  }

  function runResignScene(type) {
    resignTimers.forEach((timer) => window.clearTimeout(timer));
    resignTimers = [];

    const isRetire = type === "retire";
    const rankBefore = getRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
    dom.resignScene.hidden = false;
    dom.resignScene.setAttribute("aria-hidden", "false");
    dom.resignScene.classList.remove("show", "stamped", "flash");
    dom.resignPaperKicker.textContent = isRetire ? "RETIREMENT FORM" : "EMPLOYEE EXIT FORM";
    dom.resignPaperTitle.textContent = isRetire
      ? "退休申請書"
      : type === "glory"
        ? "離職申請書"
        : "情緒性崩潰通報單";
    dom.resignPaperRank.textContent = rankBefore.title;
    dom.resignPaperReason.textContent = isRetire
      ? "，正式結束本輪工作室營運，申請退休。"
      : "，因個人職涯規劃（以及真的受不了），申請離職。";
    dom.resignStamp.textContent = isRetire
      ? "【功成身退・核准】"
      : type === "glory"
        ? "【老子不幹了・核准】"
        : "【精神崩潰・強制休養】";
    dom.resignFlash.textContent = isRetire ? "退休" : freeWord;
    dom.resignPaperDate.textContent = formatDateTW(new Date());
    dom.confettiLayer.innerHTML = "";

    requestAnimationFrame(() => dom.resignScene.classList.add("show"));

    resignTimers.push(
      window.setTimeout(() => {
        dom.resignScene.classList.add("stamped");
        Sound.stamp();
      }, 700),
    );
    resignTimers.push(
      window.setTimeout(() => {
        dom.resignScene.classList.add("flash");
        spawnConfetti();
        Sound.freedom();
      }, 1400),
    );
    resignTimers.push(
      window.setTimeout(() => {
        endResignScene();
      }, 3200),
    );
  }

  function spawnConfetti() {
    const colors = ["#fbbf24", "#f59e0b", "#ef4444", "#38bdf8", "#22c55e", "#f472b6", "#f8fafc"];
    for (let i = 0; i < 64; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${rand(2, 98)}%`;
      piece.style.background = pick(colors);
      piece.style.setProperty("--dx", `${rand(-150, 150)}px`);
      piece.style.setProperty("--rot", `${rand(240, 760)}deg`);
      piece.style.animationDelay = `${rand(0, 0.3)}s`;
      piece.style.width = `${rand(5, 10)}px`;
      piece.style.height = `${rand(9, 17)}px`;
      dom.confettiLayer.appendChild(piece);
      window.setTimeout(() => piece.remove(), 2600);
    }
  }

  function endResignScene() {
    resignTimers = [];
    dom.resignScene.hidden = true;
    dom.resignScene.setAttribute("aria-hidden", "true");
    dom.resignScene.classList.remove("show", "stamped", "flash");
    dom.confettiLayer.innerHTML = "";
    if (pendingResign?.type === "retire") {
      openEpilogue();
      return;
    }
    openCertificate();
  }

  function openEpilogue() {
    if (!pendingResign || pendingResign.type !== "retire") {
      openCertificate();
      return;
    }
    epilogueOpen = true;
    resignOpen = true;
    const data = pendingResign;
    const studio = data.companyBefore?.name || state.studioName || "無名工作室";
    dom.epilogueLead.textContent = `你正式從社畜身分退休，現在是「${studio}」的老闆。`;
    const stats = [
      ["工作室", studio],
      ["辦公室", `Lv${data.officeLevel} ${data.officeTheme}`],
      ["退休總額", `NT$ ${formatNumber(data.amount)}`],
      ["累積離職／裸辭", `${data.resignCount} / ${data.rageQuitCount}`],
      ["職場事件", `處理 ${data.bossDodged + data.bossStared} · 錯過 ${data.bossCaught}`],
      ["喝過大冰美", `${formatNumber(data.coffees)} 杯`],
      ["員工來訪", `${formatNumber(data.served)} 人`],
    ];
    dom.epilogueStats.innerHTML = stats
      .map(([label, value]) => `<div class="epilogue-stat"><span>${label}</span><strong>${value}</strong></div>`)
      .join("");
    dom.epilogueQuote.textContent = "「你終於變成自己以前最討厭的那種人。但至少，今天可以準時下班。」";
    dom.epilogueModal.hidden = false;
    dom.epilogueCertificateButton.focus();
  }

  function openCertificateFromEpilogue() {
    if (!epilogueOpen) return;
    epilogueOpen = false;
    dom.epilogueModal.hidden = true;
    openCertificate();
  }

  async function openCertificate() {
    if (!pendingResign) return;
    const isRetire = pendingResign.type === "retire";
    resignOpen = true;
    dom.certificateKicker.textContent = isRetire ? "RETIREMENT COMPLETE" : "EXIT INTERVIEW COMPLETE";
    dom.certificateTitle.textContent = isRetire ? "退休證明" : "離職證明";
    dom.certificateNote.textContent = isRetire
      ? "這次不是離職，是畢業。下載後，記得把自由也一起存起來。"
      : "已為你蓋好章。下載後，記得把勇氣也一起存起來。";
    const multiplier = pendingResign.multiplier.toFixed(1);
    const nextCompanyIndex = isRetire ? -1 : getNextCompanyIndex(pendingResign.type);
    const startsStudio = nextCompanyIndex === COMPANIES.length - 1;
    dom.rehireButton.textContent = isRetire
      ? "重新開始"
      : startsStudio
        ? "成立工作室"
        : pendingResign.type === "rage"
          ? "存款見底，去新公司報到"
          : `財富自由失敗，去新公司報到（職稱加成 x${multiplier}）`;
    dom.downloadCertificate.textContent = isRetire ? "下載退休證明 (JPG)" : "下載離職證明 (JPG)";
    dom.resignModal.dataset.resignType = pendingResign.type;
    dom.resignModal.hidden = false;
    drawCertificate(dom.certificateCanvas, pendingResign);
    try {
      await document.fonts.ready;
    } catch {
      /* canvas will fall back to system fonts */
    }
    drawCertificate(dom.certificateCanvas, pendingResign);
    const url = dom.certificateCanvas.toDataURL("image/jpeg", 0.95);
    dom.downloadCertificate.href = url;
    dom.downloadCertificate.download = `barely-working-${isRetire ? "retire" : "resign"}-${getDayKey().replace(/-/g, "")}.jpg`;
    const body = dom.resignModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    dom.rehireButton.focus();
  }

  function restartGame() {
    resetting = true;
    if (saveTimer) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* localStorage can be unavailable */
    }
    window.location.reload();
  }

  function getNextCompanyIndex(resignType) {
    return resignType === "glory" && state.resignCount === COMPANY_UNLOCK_RESIGNS
      ? COMPANIES.length - 1
      : (state.resignCount + state.rageQuitCount) % getCompanyPoolSize();
  }

  function renderStudioStep() {
    const opening = studioStep === 2;
    dom.studioKicker.textContent = opening ? "STUDIO OPEN" : "START YOUR STUDIO";
    dom.studioTitle.textContent = opening ? "工作室開幕" : "成立工作室";
    dom.studioNameStep.hidden = opening;
    dom.studioOpenStep.hidden = !opening;
    dom.studioBackButton.hidden = !opening;
    dom.startStudioButton.textContent = opening ? "去上班" : "下一步";
    if (opening) {
      dom.studioOpenName.textContent = sanitizeStudioName(dom.studioNameInput.value) || "無名工作室";
    }
  }

  function showOfficeHint() {
    if (state.officeHintSeen) return;
    state.officeHintSeen = true;
    dom.officeButton.classList.add("is-hinting");
    window.setTimeout(() => dom.officeButton.classList.remove("is-hinting"), 6200);
    showToast("右上角沙發圖示可以裝潢辦公室", 4200, 2);
    queueSave();
  }

  function companyRuleEffectRows(rule) {
    const rows = [];
    if (rule.customerSpeedMultiplier) rows.push(["雷包出現速度", `×${rule.customerSpeedMultiplier.toFixed(2)}`]);
    if (rule.customerIncomeMultiplier) rows.push(["雷包收入", `×${rule.customerIncomeMultiplier.toFixed(2)}`]);
    if (rule.energyDrainMultiplier) rows.push(["理智消耗", `×${rule.energyDrainMultiplier.toFixed(2)}`]);
    if (rule.bossIntervalScale) rows.push(["Boss 出現間隔", `×${rule.bossIntervalScale.toFixed(2)}`]);
    if (rule.bossIncomeMultiplier) rows.push(["Boss 收入", `×${rule.bossIncomeMultiplier.toFixed(2)}`]);
    if (rule.coffeeGainMultiplier) rows.push(["咖啡恢復", `×${rule.coffeeGainMultiplier.toFixed(2)}`]);
    return rows;
  }

  function openCompanyRuleModal(index = activeCompanyIndex, force = false) {
    const rule = getCompanyRule(index);
    if (!rule || companyRuleOpen) return false;
    if (!force && state.companyRuleSeen[index]) return false;
    if (startScreenOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || bossOpen || !dom.resignScene.hidden) return false;

    modalReturnFocus = document.activeElement;
    companyRuleOpen = true;
    state.companyRuleSeen[index] = true;
    const company = getCompany(index);
    dom.companyRuleTitle.textContent = `${company.short} · ${company.name}`;
    dom.companyRuleCompany.textContent = "公司報到";
    dom.companyRuleLabel.textContent = rule.label;
    dom.companyRuleDesc.textContent = rule.desc;
    dom.companyRuleEffects.replaceChildren(
      ...companyRuleEffectRows(rule).map(([label, value]) => {
        const row = document.createElement("div");
        row.className = "company-rule-effect";
        const name = document.createElement("span");
        name.textContent = label;
        const amount = document.createElement("strong");
        amount.textContent = value;
        row.append(name, amount);
        return row;
      }),
    );
    const hasIntern = index >= INTERN_UNLOCK_COMPANY_INDEX && index < COMPANIES.length - 1;
    dom.companyRuleIntern.hidden = !hasIntern;
    if (hasIntern) {
      state.internHintSeen = true;
      dom.companyRuleInternBody.textContent = `每 ${INTERN_COLLECT_INTERVAL_MS / 1000} 秒會幫你收走桌上的金幣。`;
    }
    dom.companyRuleModal.hidden = false;
    Sound.click();
    dom.companyRuleConfirm.focus();
    queueSave();
    return true;
  }

  function closeCompanyRuleModal() {
    if (!companyRuleOpen) return;
    companyRuleOpen = false;
    dom.companyRuleModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function maybeOpenCompanyRuleModal(index = activeCompanyIndex, delay = 0) {
    if (!getCompanyRule(index) || state.companyRuleSeen[index]) return;
    window.setTimeout(() => openCompanyRuleModal(index), delay);
  }

  function openInternModal() {
    if (internOpen || companyRuleOpen || state.internHintSeen || isFinalCompany() || activeCompanyIndex < INTERN_UNLOCK_COMPANY_INDEX) return;
    if (reportOpen || collectionOpen || officeOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) return;
    modalReturnFocus = document.activeElement;
    internOpen = true;
    state.internHintSeen = true;
    dom.internModal.hidden = false;
    Sound.click();
    queueSave();
    dom.internClose.focus();
  }

  function closeInternModal() {
    if (!internOpen) return;
    internOpen = false;
    dom.internModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function openStudioModal() {
    if (!pendingResign) return;
    studioOpen = true;
    studioStep = 1;
    resignOpen = true;
    dom.resignModal.hidden = true;
    dom.studioNameInput.value = state.studioName || "無名工作室";
    renderStudioStep();
    dom.studioModal.hidden = false;
    dom.studioNameInput.focus();
    dom.studioNameInput.select();
  }

  function advanceStudio() {
    if (!studioOpen || !pendingResign) return;
    const name = sanitizeStudioName(dom.studioNameInput.value);
    dom.studioNameInput.value = name || "無名工作室";
    studioStep = 2;
    renderStudioStep();
    dom.startStudioButton.focus();
  }

  function backToStudioName() {
    if (!studioOpen) return;
    studioStep = 1;
    renderStudioStep();
    dom.studioNameInput.focus();
    dom.studioNameInput.select();
  }

  function confirmStudioStart() {
    if (!studioOpen || !pendingResign) return;
    const name = sanitizeStudioName(dom.studioNameInput.value);
    state.studioName = name || "無名工作室";
    studioOpen = false;
    dom.studioModal.hidden = true;
    finishRehire(COMPANIES.length - 1);
  }

  function handleStudioPrimary() {
    if (!studioOpen) return;
    if (studioStep === 1) {
      advanceStudio();
      return;
    }
    confirmStudioStart();
  }

  function rehire() {
    if (!pendingResign) return;
    if (pendingResign.type === "retire") {
      restartGame();
      return;
    }
    const nextCompanyIndex = getNextCompanyIndex(pendingResign.type);
    if (nextCompanyIndex === COMPANIES.length - 1) {
      openStudioModal();
      return;
    }
    finishRehire(nextCompanyIndex);
  }

  function finishRehire(nextCompanyIndex) {
    stopLiveEvents();
    const startsStudio = nextCompanyIndex === COMPANIES.length - 1;
    state.lifetime.compensation += state.coins;
    state.coins = 0;
    if (startsStudio) {
      state.startingCapital = state.lifetime.compensation;
      state.coins = state.startingCapital;
      state.officeLevel = 1;
      state.officeEarned = 0;
      lastAutoCollectAt = Date.now();
    } else {
      state.startingCapital = 0;
    }
    state.energy = 100;
    isFree = false;
    freeWord = "";
    patUntil = 0;
    patHealAt = 0;
    endPatCooldown();
    bossFaceUntil = 0;
    sanityDrainAccumulator = 0;
    dom.employee.classList.remove("is-free", "is-pat");
    dom.resignModal.hidden = true;
    dom.resignScene.hidden = true;
    resignOpen = false;
    resignBusy = false;
    pendingResign = null;
    activeCompanyIndex = nextCompanyIndex;
    state.companyIndex = activeCompanyIndex;
    if (isFinalCompany()) lastAutoCollectAt = Date.now();
    else if (activeCompanyIndex >= INTERN_UNLOCK_COMPANY_INDEX) lastInternCollectAt = Date.now();
    addCompanyCustomers(activeCompanyIndex);
    markCompanyVisit(activeCompanyIndex);
    markRankSeen(state.resignCount);
    lastCustomerId = "";
    incomeCarry = 0;

    renderAll();
    refreshFace();
    const company = getCompany(activeCompanyIndex);
    Sound.tone({ freq: 523, to: 784, type: "triangle", dur: 0.22, vol: 0.08 });
    if (!isDeepNight()) {
      if (!startsStudio) {
        showToast(`新公司報到：${company.short} · ${company.name}｜${getRank(state.resignCount).title}`, 4200);
      }
      showEmployeeBubble("這次應該……會不一樣吧？", 4200);
    }
    if (!startsStudio) maybeOpenCompanyRuleModal(activeCompanyIndex, 600);
    if (startsStudio) showOfficeHint();
    scheduleCustomer(2200);
    scheduleSky(2600);
    scheduleBoss(getCompanyRuleBossDelay());
    window.setTimeout(() => clearStaleCoins(activeCompanyIndex), 1000);
    queueSave();
  }

  function ensureDay() {
    if (state.retired) return;
    const key = getDayKey();
    if (state.dayKey === key) return;
    const reportWasOpen = reportOpen;
    if (companyRuleOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) return;
    state.dayKey = key;
    state.today = freshToday();
    incomeCarry = 0;
    resetReceiptState();
    renderDayTheme();
    if (!isDeepNight()) showToast("新的一天，深呼吸。", 2600);
    queueSave();
    if (reportWasOpen) renderReport();
  }

  function scheduleBoss(delay = getCompanyRuleBossDelay()) {
    if (bossTimer) window.clearTimeout(bossTimer);
    bossTimer = window.setTimeout(() => {
      bossTimer = null;
      maybeStartBoss();
    }, Math.max(1000, delay));
  }

  function maybeStartBoss() {
    if (bossOpen) return;
    if (isDeepNight() || isUnpaidLeaveToday()) return;
    if (document.hidden || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || !dom.resignScene.hidden) {
      scheduleBoss(10000);
      return;
    }
    if (state.energy <= 0) {
      scheduleBoss(15000);
      return;
    }
    if (activeCustomer) {
      scheduleBoss(6000);
      return;
    }
    if (Date.now() - lastInteractionAt > BOSS_IDLE_GRACE_MS) {
      scheduleBoss(8000);
      return;
    }
    startBoss();
  }

  function bossEnergyLabel(value) {
    return `理智 ${value > 0 ? "+" : ""}${value}`;
  }

  function bossRewardLabel(choice) {
    if (choice.chance != null) {
      const success = Math.round(choice.chance * 100);
      const failEnergy = bossEnergyLabel(choice.failEnergy ?? choice.energy);
      return `${success}% +$${formatNumber(getIncomePreview(choice.reward, "boss"))} / ${100 - success}% $${formatNumber(choice.failReward || 0)} · 成功${bossEnergyLabel(choice.energy)} / 失敗${failEnergy}${choice.note ? `（${choice.note}）` : ""}`;
    }
    return `+$${formatNumber(getIncomePreview(choice.reward, "boss"))} · ${bossEnergyLabel(choice.energy)}${choice.note ? `（${choice.note}）` : ""}`;
  }

  function bossAriaLabel(choice) {
    if (choice.chance != null) {
      const success = Math.round(choice.chance * 100);
      const failEnergy = bossEnergyLabel(choice.failEnergy ?? choice.energy);
      return `${choice.role}：${choice.action}，${success}% 機率獲得 $${formatNumber(getIncomePreview(choice.reward, "boss"))}，${100 - success}% 機率獲得 $${formatNumber(choice.failReward || 0)}，成功${bossEnergyLabel(choice.energy)}，失敗${failEnergy}${choice.note ? `，${choice.note}` : ""}`;
    }
    return `${choice.role}：${choice.action}，獲得 $${formatNumber(getIncomePreview(choice.reward, "boss"))}，${bossEnergyLabel(choice.energy)}${choice.note ? `，${choice.note}` : ""}`;
  }

  function renderBossScenario(scenario) {
    dom.bossTitle.textContent = scenario.title;
    dom.bossDesc.textContent = scenario.desc;
    dom.bossSoftRole.textContent = scenario.soft.role;
    dom.bossHardRole.textContent = scenario.hard.role;
    dom.bossSoftAction.textContent = scenario.soft.action;
    dom.bossHardAction.textContent = scenario.hard.action;
    dom.bossSoftReward.textContent = bossRewardLabel(scenario.soft);
    dom.bossHardReward.textContent = bossRewardLabel(scenario.hard);
    dom.bossExcel.setAttribute("aria-label", bossAriaLabel(scenario.soft));
    dom.bossStare.setAttribute("aria-label", bossAriaLabel(scenario.hard));
    dom.bossExcel.dataset.detail = bossAriaLabel(scenario.soft);
    dom.bossStare.dataset.detail = bossAriaLabel(scenario.hard);
  }

  function startBoss() {
    if (bossOpen || isDeepNight() || document.hidden || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || startScreenOpen || !dom.resignScene.hidden) return;
    bossOpen = true;
    bossResolved = false;
    bossReturnFocus = document.activeElement;
    bossDuration = BOSS_WINDOW_MS;
    bossDeadline = Date.now() + bossDuration;

    const signatureEvents = COMPANY_SIGNATURE_EVENTS[activeCompanyIndex] || [];
    const signatureIntro = signatureEvents.length > 0 && !state.signatureSeen[activeCompanyIndex];
    const randomPool = isFinalCompany()
      ? J_BOSS_SCENARIOS
      : RANDOM_EVENTS[getDayModifier().weekend ? "weekend" : "weekday"];
    // First encounter is guaranteed; afterwards all company events join the random pool.
    const pool = signatureIntro ? [signatureEvents[0]] : signatureEvents.length ? [...signatureEvents, ...randomPool] : randomPool;
    const candidates = pool.length > 1 ? pool.filter((scenario) => scenario.id !== lastBossScenarioId) : pool;
    const scenario = pick(candidates);
    if (signatureIntro) {
      state.signatureSeen[activeCompanyIndex] = true;
      queueSave();
    }
    lastBossScenarioId = scenario.id;
    activeBossScenario = scenario;
    renderBossScenario(scenario);
    dom.bossTime.textContent = `${Math.ceil(bossDuration / 1000)}s`;
    dom.bossBar.style.width = "100%";
    dom.bossCountdown.setAttribute("aria-valuenow", "100");
    dom.bossRaid.hidden = false;
    dom.phone.classList.add("is-boss");
    hideDetail();
    dom.bossExcel.focus();
    Sound.bossAlert();
    announce(`${scenario.title} ${scenario.desc}`);

    bossCountdownTimer = window.setInterval(updateBossCountdown, 100);
    bossTimeout = window.setTimeout(() => resolveBoss("caught"), bossDuration);
  }

  function updateBossCountdown() {
    const remaining = Math.max(0, bossDeadline - Date.now());
    const percent = Math.round(clamp((remaining / bossDuration) * 100, 0, 100));
    dom.bossTime.textContent = `${Math.ceil(remaining / 1000)}s`;
    dom.bossBar.style.width = `${percent}%`;
    dom.bossCountdown.setAttribute("aria-valuenow", String(percent));
    if (remaining <= 0) {
      window.clearInterval(bossCountdownTimer);
      bossCountdownTimer = null;
    }
  }

  function showBossFace(word) {
    bossFaceWord = word;
    bossFaceUntil = Date.now() + 1700;
    refreshFace();
    window.setTimeout(refreshFace, 1750);
  }

  function resolveBoss(action) {
    if (!bossOpen || bossResolved) return;
    bossResolved = true;
    window.clearTimeout(bossTimeout);
    window.clearInterval(bossCountdownTimer);
    bossTimeout = null;
    bossCountdownTimer = null;

    let reward = 0;
    let energyDelta = 0;
    let message = "";
    let face = "社畜";
    if (action === "excel" || action === "stare") {
      const choice = action === "excel" ? activeBossScenario.soft : activeBossScenario.hard;
      const success = choice.chance == null || Math.random() < choice.chance;
      const baseReward = success ? choice.reward : (choice.failReward || 0);
      reward = baseReward ? getIncome(baseReward, "boss") : 0;
      energyDelta = success ? choice.energy : (choice.failEnergy ?? choice.energy);
      if (action === "excel") {
        state.today.bossDodged += 1;
        state.lifetime.bossDodged += 1;
      } else {
        state.today.bossStared += 1;
        state.lifetime.bossStared += 1;
      }
      const outcome = choice.chance != null
        ? success ? "賭對了，場面暫時壓住" : "賭輸了，場面有點僵"
        : "危機暫時解除";
      const note = choice.note ? `，${choice.note}` : "";
      message = `你${choice.action}${note}。${outcome}，${reward ? `+$${formatNumber(reward)}` : "$0"}、${bossEnergyLabel(energyDelta)}。`;
      face = action === "excel" ? "心虛" : success ? "挑釁" : "錯過";
      if (success) Sound.bossGood();
      else Sound.bossBad();
    } else {
      state.today.bossCaught += 1;
      state.lifetime.bossCaught += 1;
      message = "你來不及反應，這次獎金飛了。理智沒有受損。";
      face = "錯過";
      Sound.bossBad();
    }

    if (reward) addCoins(reward, "boss");
    state.energy = clampInt(state.energy + energyDelta, 0, 100);
    if (state.energy > 0) zeroAnnounced = false;
    renderSanity();
    closeBoss();
    showBossFace(face);
    showToast(message, 3200, 2);
    announce(message);
    queueSave();
    if (state.energy <= 0) window.setTimeout(onSanityZero, 1200);
  }

  function closeBoss() {
    bossOpen = false;
    activeBossScenario = null;
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    dom.bossBar.style.width = "100%";
    if (bossReturnFocus && typeof bossReturnFocus.focus === "function") bossReturnFocus.focus();
    bossReturnFocus = null;
    scheduleBoss(getCompanyRuleBossDelay());
  }

  function cancelBoss() {
    if (!bossOpen) return;
    bossOpen = false;
    activeBossScenario = null;
    bossResolved = true;
    window.clearTimeout(bossTimeout);
    window.clearInterval(bossCountdownTimer);
    bossTimeout = null;
    bossCountdownTimer = null;
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    bossReturnFocus = null;
  }

  function handleKeydown(event) {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (bossOpen) {
      if (event.key === "1") {
        event.preventDefault();
        resolveBoss("excel");
        return;
      }
      if (event.key === "2") {
        event.preventDefault();
        resolveBoss("stare");
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        resolveBoss("caught");
        return;
      }
    }
    if (event.key === "Escape" && epilogueOpen) {
      event.preventDefault();
      openCertificateFromEpilogue();
      return;
    }
    if (event.key === "Escape" && companyRuleOpen) {
      event.preventDefault();
      closeCompanyRuleModal();
      return;
    }
    if (event.key === "Escape" && collectionOpen) {
      event.preventDefault();
      closeCollection();
      return;
    }
    if (event.key === "Escape" && officeOpen) {
      event.preventDefault();
      closeOffice();
      return;
    }
    if (event.key === "Escape" && reportOpen) {
      event.preventDefault();
      closeReport();
      return;
    }
    if (event.key === "Escape" && internOpen) {
      event.preventDefault();
      closeInternModal();
      return;
    }
    if (event.key === "Escape" && unpaidLeaveOpen) {
      event.preventDefault();
      closeUnpaidLeaveModal();
      return;
    }
    if (event.key === "Escape" && rageConfirmOpen) {
      event.preventDefault();
      closeRageConfirm();
      return;
    }
    if (event.key === " " || event.key === "Spacebar") {
      const activeControl = event.target instanceof Element ? event.target.closest("button, a") : null;
      const buttonLike = activeControl && activeControl.offsetParent !== null;
      if (!buttonLike && !isPaused()) {
        event.preventDefault();
        patEmployee();
      }
      return;
    }
    const shortcut = event.key.toLowerCase();
    if (shortcut === "c") {
      if (!isPaused()) {
        event.preventDefault();
        drinkCoffee();
      }
      return;
    }
    if (shortcut === "r") {
      if (reportOpen) closeReport();
      else if (!isPaused()) openReport();
      return;
    }
    if (shortcut === "g") {
      if (collectionOpen) closeCollection();
      else if (!isPaused()) openCollection();
      return;
    }
    if (shortcut === "o") {
      if (officeOpen) closeOffice();
      else if (!isPaused()) openOffice();
      return;
    }
    if (shortcut === "m") {
      event.preventDefault();
      toggleMute();
      return;
    }
    if (event.key !== "Tab" || (!companyRuleOpen && !reportOpen && !collectionOpen && !officeOpen && !internOpen && !resignOpen && !unpaidLeaveOpen && !rageConfirmOpen && !bossOpen)) return;

    const modal = companyRuleOpen
      ? dom.companyRuleModal
      : bossOpen
        ? dom.bossRaid
        : studioOpen
        ? dom.studioModal
        : internOpen
          ? dom.internModal
          : unpaidLeaveOpen
            ? dom.unpaidLeaveModal
            : rageConfirmOpen
              ? dom.rageConfirmModal
              : reportOpen
                ? dom.reportModal
                : officeOpen
                  ? dom.officeModal
                  : collectionOpen
                    ? dom.collectionModal
                    : dom.resignModal;
    const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function init() {
    ensureDay();
    renderAll();
    syncDeepNight();
    setupAudioUnlock();
    setupCoinCollection();
    if (isFinalCompany()) lastAutoCollectAt = Date.now();
    else if (activeCompanyIndex >= INTERN_UNLOCK_COMPANY_INDEX) lastInternCollectAt = Date.now();

    dom.coffeeButton.addEventListener("click", drinkCoffee);
    dom.patButton.addEventListener("click", patEmployee);
    dom.employeeButton.addEventListener("click", quoteEmployee);
    dom.deskFileStack.addEventListener("click", openCollection);
    dom.reportButton.addEventListener("click", openReport);
    dom.deskReportButton.addEventListener("click", openReport);
    dom.reportRuleButton.addEventListener("click", openRuleFromReport);
    dom.desktopReportRuleButton.addEventListener("click", openRuleFromReport);
    dom.officeButton.addEventListener("click", openOffice);
    dom.officeClose.addEventListener("click", closeOffice);
    dom.officeModal.querySelector(".modal-backdrop")?.addEventListener("click", closeOffice);
    dom.officeUpgrade.addEventListener("click", upgradeOffice);
    dom.clockOutButton.addEventListener("click", clockOut);
    dom.reportClose.addEventListener("click", closeReport);
    dom.reportModal.querySelector(".modal-backdrop")?.addEventListener("click", closeReport);
    dom.startButton.addEventListener("click", enterGameFromStart);
    dom.startMuteButton.addEventListener("click", toggleMute);
    dom.unpaidLeaveCancel.addEventListener("click", closeUnpaidLeaveModal);
    dom.unpaidLeaveConfirm.addEventListener("click", confirmUnpaidLeave);
    dom.unpaidLeaveModal.querySelector(".modal-backdrop")?.addEventListener("click", closeUnpaidLeaveModal);
    dom.collectionButton.addEventListener("click", openCollection);
    dom.collectionClose.addEventListener("click", closeCollection);
    dom.collectionModal.querySelector(".modal-backdrop")?.addEventListener("click", closeCollection);
    dom.collectionModal.querySelectorAll("[data-collection-tab]").forEach((button) => {
      button.addEventListener("click", () => switchCollectionTab(button.dataset.collectionTab));
    });
    dom.makeReceiptButton.addEventListener("click", generateReceipt);
    dom.desktopMakeReceiptButton.addEventListener("click", generateReceipt);
    dom.downloadReceipt.addEventListener("click", () => Sound.click());
    dom.desktopDownloadReceipt.addEventListener("click", () => Sound.click());
    dom.downloadCertificate.addEventListener("click", () => Sound.click());
    dom.rehireButton.addEventListener("click", rehire);
    dom.epilogueCertificateButton.addEventListener("click", openCertificateFromEpilogue);
    dom.epilogueRestartButton.addEventListener("click", restartGame);
    dom.epilogueModal.querySelector(".modal-backdrop")?.addEventListener("click", openCertificateFromEpilogue);
    dom.startStudioButton.addEventListener("click", handleStudioPrimary);
    dom.studioBackButton.addEventListener("click", backToStudioName);
    dom.internClose.addEventListener("click", closeInternModal);
    dom.internModal.querySelector(".modal-backdrop")?.addEventListener("click", closeInternModal);
    dom.companyRuleClose.addEventListener("click", closeCompanyRuleModal);
    dom.companyRuleConfirm.addEventListener("click", closeCompanyRuleModal);
    dom.companyRuleModal.querySelector(".modal-backdrop")?.addEventListener("click", closeCompanyRuleModal);
    dom.studioNameInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleStudioPrimary();
      }
    });
    dom.resignButton.addEventListener("click", () => {
      if (isFinalCompany()) startRetirement();
      else startResign("glory");
    });
    dom.rageButton.addEventListener("click", () => {
      if (isFinalCompany()) openUnpaidLeaveModal();
      else openRageConfirm();
    });
    dom.rageConfirmCancel.addEventListener("click", closeRageConfirm);
    dom.rageConfirmConfirm.addEventListener("click", confirmRageQuit);
    dom.rageConfirmModal.querySelector(".modal-backdrop")?.addEventListener("click", closeRageConfirm);
    dom.bossExcel.addEventListener("click", () => resolveBoss("excel"));
    dom.bossStare.addEventListener("click", () => resolveBoss("stare"));
    dom.muteButton.addEventListener("click", toggleMute);

    if (state.retired) {
      pendingResign = getRetirementData();
      openEpilogue();
      return;
    }
    openStartScreen();

    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("pointerover", handleDetailPointerOver);
    document.addEventListener("pointerout", handleDetailPointerOut);
    document.addEventListener("focusin", handleDetailFocusIn);
    document.addEventListener("focusout", handleDetailFocusOut);
    document.addEventListener("click", handleDetailClick);
    window.addEventListener("scroll", () => hideDetail(), true);
    window.addEventListener("resize", () => {
      hideDetail();
      scheduleDesktopSidebar();
      fitReportEventStat();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelBoss();
        if (bossTimer) {
          window.clearTimeout(bossTimer);
          bossTimer = null;
        }
        persist();
      } else {
        lastTickAt = Date.now();
        if (!startScreenOpen && !customerTimer && !activeCustomer) scheduleCustomer(1200);
        if (!startScreenOpen && !skyTimer) scheduleSky(1600);
        if (!startScreenOpen && !bossOpen && !bossTimer) scheduleBoss(8000);
      }
    });
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);

    window.setInterval(tick, 1000);

    window.setTimeout(() => {
      if (!startScreenOpen && !reportOpen && !collectionOpen && !resignOpen && !bossOpen && !isDeepNight() && !isUnpaidLeaveToday()) {
        showEmployeeBubble(isFinalCompany() ? "今天也……勉強當老闆吧。" : "今天也……勉強上班吧。", 2800);
      }
    }, 600);
  }

  function installDebugApi() {
    if (!new URLSearchParams(window.location.search).has("debug")) return;

    const RealDate = window.__realDate || window.Date;
    window.__realDate = RealDate;

    const setTime = (iso) => {
      const target = new RealDate(iso).getTime();
      if (Number.isNaN(target)) throw new TypeError("setGameTime 需要有效的日期字串");
      const offset = target - RealDate.now();
      window.Date = class extends RealDate {
        constructor(...args) {
          super(...(args.length ? args : [RealDate.now() + offset]));
        }

        static now() {
          return RealDate.now() + offset;
        }
      };
      renderedDayKey = "";
      ensureDay();
      renderAll();
      return new Date().toString();
    };

    const resetTime = () => {
      window.Date = RealDate;
      renderedDayKey = "";
      ensureDay();
      renderAll();
      return new Date().toString();
    };

    const setCoins = (value) => {
      state.coins = clampInt(value, 0, 99999999);
      renderAll();
      queueSave();
      return state.coins;
    };

    const setLifetimeEarned = (value) => {
      state.lifetime.earned = clampInt(value, 0, 99999999);
      renderAll();
      queueSave();
      return state.lifetime.earned;
    };

    const setEnergy = (value) => {
      state.energy = clampInt(value, 0, 100);
      if (state.energy > 0) zeroAnnounced = false;
      renderSanity();
      refreshFace();
      renderSleepControls();
      renderResign();
      queueSave();
      return state.energy;
    };

    const setCompany = (value) => {
      activeCompanyIndex = clampInt(value, 0, COMPANIES.length - 1);
      state.companyIndex = activeCompanyIndex;
      addCompanyCustomers(activeCompanyIndex);
      markCompanyVisit(activeCompanyIndex);
      if (isFinalCompany()) lastAutoCollectAt = Date.now();
      else if (activeCompanyIndex >= INTERN_UNLOCK_COMPANY_INDEX) lastInternCollectAt = Date.now();
      renderedDayKey = "";
      renderAll();
      refreshFace();
      queueSave();
      return activeCompanyIndex;
    };

    const setResignCount = (value) => {
      state.resignCount = clampInt(value, 0, 99);
      markRankSeen(state.resignCount);
      renderAll();
      refreshFace();
      queueSave();
      return state.resignCount;
    };

    const setOffice = (level, earned = state.officeEarned) => {
      state.officeLevel = clampInt(level, 1, OFFICE_LEVELS.length);
      state.officeEarned = clampInt(earned, 0, 999999999);
      renderAll();
      queueSave();
      return { level: state.officeLevel, earned: state.officeEarned };
    };

    const snapshot = () => ({
      clock: dom.clockTime.textContent,
      date: dom.clockDate.textContent,
      todayChip: dom.todayText.textContent,
      todayTitle: dom.todayChip.title,
      sign: dom.signSubtitle.textContent,
      phoneClass: dom.phone.className,
      rank: dom.deskRankTitle.textContent,
      rankChip: dom.rankChip.title,
      face: dom.faceText.textContent,
      coins: state.coins,
      energy: state.energy,
      companyIndex: activeCompanyIndex,
      company: getCompany(activeCompanyIndex).name,
      studioName: state.studioName,
      lifetimeEarned: state.lifetime.earned,
      rageHidden: dom.rageButton.hidden,
      resignDisabled: dom.resignButton.disabled,
    });

    window.setGameTime = setTime;
    window.setGameCoins = setCoins;
    window.setGameLifetimeEarned = setLifetimeEarned;
    window.setGameEnergy = setEnergy;
    window.setGameCompany = setCompany;
    window.setGameResignCount = setResignCount;
    window.setGameOffice = setOffice;
    window.gameSnapshot = snapshot;
    window.__barelyDebug = {
      setTime,
      resetTime,
      setCoins,
      setLifetimeEarned,
      setEnergy,
      setCompany,
      setResignCount,
      setOffice,
      setBossCounts: (dodged, caught) => {
        state.today.bossDodged = clampInt(dodged, 0, 999999);
        state.today.bossCaught = clampInt(caught, 0, 999999);
        renderAll();
      },
      openInternModal,
      closeInternModal,
      openCompanyRule: (index = activeCompanyIndex) => openCompanyRuleModal(index, true),
      closeCompanyRule: closeCompanyRuleModal,
      showOfficeHint,
      collectAllCoins,
      startBoss,
      toast: (text, duration, priority) => showToast(text, duration, priority),
      clearToasts,
      dropCoins: (count = 1) => spawnCoins(clampInt(count, 0, MAX_COINS)),
      snapshot,
      getState: () => JSON.parse(JSON.stringify(state)),
    };
    console.info("barely-working debug API ready: setGameTime / setGameCoins / setGameLifetimeEarned / setGameEnergy / setGameCompany / setGameResignCount / setGameOffice / gameSnapshot");
  }

  init();
  installDebugApi();
})();
