import {
  STARTING_CAPITAL_CAP,
  EVENT_COEFFICIENTS,
  BOSS_FAIL_COST_CAP,
  WORKDAY_START_MINUTES,
  WORKDAY_END_MINUTES,
  WORKDAY_WINDOWS,
  COMPANY_ESTIMATED_MINUTES,
  FINAL_STRETCH_PROGRESS,
  FINAL_STRETCH_BOSS_DELAY_MULTIPLIER,
  NON_FINAL_INTERVAL_SPEED_MULTIPLIER,
  BOSS_MIN_MS,
  BOSS_MAX_MS,
  FIRST_BOSS_MIN_MS,
  BOSS_PRESSURE_MAX,
  PRESSURE_HIGH_THRESHOLD,
  PRESSURE_GAIN_PER_SECOND,
  FORCED_REST_MS,
  AUTO_COFFEE_DEFAULT_THRESHOLD,
  AUTO_COFFEE_THRESHOLDS,
  BOSS_PRESSURE_RELIEF,
  BOSS_HARD_SUCCESS_EXTRA_RELIEF,
  BOSS_DODGE_RELIEF,
  BOSS_TIMEOUT_PRESSURE,
  COFFEE_COOLDOWN_MS,
  BOSS_PRESSURE_PER_COFFEE,
  COFFEE_RELIEF_PER_COMPANY,
  FINAL_COFFEE_PRESSURE_RELIEF,
  PUBLIC_REST_PRESSURE_THRESHOLD,
  PUBLIC_REST_PRESSURE_RELIEF,
  FINAL_EVENT_SOFT_PRESSURE,
  FINAL_EVENT_HARD_PRESSURE,
  FINAL_EVENT_TIMEOUT_PRESSURE,
  FINAL_EVENT_DODGE_PRESSURE,
  VISITOR_STAY_MS,
  VISITOR_MIN,
  VISITOR_MAX,
  MAX_COINS,
  COMPANY_BASE_INCOME,
  COMPANY_UNLOCK_RESIGNS,
  RETIRE_THRESHOLD,
  RETIREMENT_MILESTONES,
  OFFICE_LEVELS,
  INTERN_UNLOCK_COMPANY_INDEX,
  COLLEAGUES,
  COLLEAGUE_ID_ALIASES,
  QUOTES,
  BOSS_QUOTES,
  RAGE_COMMENTS,
  RANKS,
  COMPANIES,
  COMPANY_RULES,
  COMPANY_STANCE_OPTIONS,
  COMPANY_DRINKS,
  COMPANY_STANCE_EVENTS,
  RANDOM_EVENTS,
  TUTORIAL_BOSS_SCENARIO,
  J_BOSS_SCENARIOS,
  J_LATE_BOSS_SCENARIOS,
  J_FINALE_BOSS_SCENARIOS,
  STORY_EVENTS,
  WEEKDAY_NOTES,
  BOSS_WEEKDAY_NOTES,
  CHILL_BOSS_WEEKDAY_NOTES,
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
  getFounderDefaultStance,
  getStanceCounts,
  getRetirementTitleInfo,
  RETIREMENT_TITLE_ORDER,
  RETIREMENT_TITLE_CONDITIONS,
  RETIREMENT_TITLE_QUOTES,
  getProgressRatio,
  getBaseIncome,
  getEventCoefficient,
  getEventReward,
  getPressureIncomeMultiplier,
  getAssistantReward,
  DELAYED_COST_KINDS,
  createDelayedCost,
  sanitizeDelayedCost,
  getActiveDelayedCost,
  getDelayedCostMultiplier,
  formatDelayedCostRemaining,
  shouldAutoCollectCoins,
  enqueueEventQueue,
  getAssistantConfig,
  pickAssistantQueueEntry,
  assistantDueAt,
  resolveQueueIndex,
  AWAY_HOME_MS,
  shouldReturnHome,
  COIN_ACCRUAL_CAP_MS,
  EVENT_QUEUE_MAX,
  getRetirementEnding,
  getOldBossEpilogue,
  getInternEpilogue,
  getAiEpilogue,
  getDerivedCompanyIndex,
  mergeFlagMaps,
  mergeCountMaps,
  shouldPauseAutomation,
} from "./game-state.js";
import { createSound } from "./audio.js";
import { createCardExporter } from "./export-cards.js";
import { createRenderer } from "./renderer.js";

(() => {
  "use strict";

  const SAVE_KEY = "barely-working.save.v2";
  const META_KEY = "barely-working.meta.v1";

  const activeTimers = new Set();

  function reportRuntimeError(label, error) {
    console.error(`[barely-working] ${label}`, error);
  }

  function safeRun(label, fn) {
    try {
      const result = fn();
      if (result && typeof result.catch === "function") {
        result.catch((error) => reportRuntimeError(label, error));
      }
      return result;
    } catch (error) {
      reportRuntimeError(label, error);
      return undefined;
    }
  }

  function safeTimeout(label, callback, delay) {
    const id = window.setTimeout(() => {
      activeTimers.delete(id);
      safeRun(label, callback);
    }, delay);
    activeTimers.add(id);
    return id;
  }

  function safeInterval(label, callback, delay) {
    const id = window.setInterval(() => safeRun(label, callback), delay);
    activeTimers.add(id);
    return id;
  }

  function clearSafeTimer(id) {
    if (!id) return;
    window.clearTimeout(id);
    window.clearInterval(id);
    activeTimers.delete(id);
  }

  function clearAllSafeTimers() {
    for (const id of activeTimers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    activeTimers.clear();
  }

  function bind(target, type, handler, label = type, options) {
    if (!target) return;
    target.addEventListener(type, (event) => safeRun(label, () => handler(event)), options);
  }


  function sanitizeFlagMap(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      if (typeof key === "string" && key.length <= 64 && value) output[key] = true;
    }
    return output;
  }

  function loadMeta() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(META_KEY) || "null");
    } catch {
      saved = null;
    }
    const source = saved && typeof saved === "object" ? saved : {};
    return {
      runsCompleted: clampInt(source.runsCompleted ?? 0, 0, 9999),
      endingsSeen: sanitizeFlagMap(source.endingsSeen),
      // 圖鑑跨輪保留（2A）；先留原始值，state 載入後再 sanitize 並與舊存檔合併。
      collection: source.collection && typeof source.collection === "object" ? source.collection : {},
    };
  }

  const meta = loadMeta();

  function saveMeta() {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch {
      /* localStorage can be unavailable */
    }
  }

  function getDialogueQuotes() {
    return isFinalCompany() ? BOSS_QUOTES : QUOTES;
  }

  function getMoneyLabel() {
    return isFinalCompany() ? "營業收入" : "精神賠償金";
  }

  function getWalletLabel() {
    return isFinalCompany() ? "營運資金" : "精神賠償金";
  }

  function getReceiptTitle() {
    return isFinalCompany() ? "營業收據" : "精神賠償收據";
  }

  function getReceiptButtonLabel() {
    return isFinalCompany() ? "生成營業收據" : "生成精神賠償收據";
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
  function formatWorkdayClock(minutes) {
    const safe = clamp(Math.round(minutes), WORKDAY_START_MINUTES, WORKDAY_END_MINUTES);
    const hour = Math.floor(safe / 60);
    const minute = safe % 60;
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  }

  function getWorkdayTarget() {
    return isFinalCompany() ? getRetireTarget() : getResignThreshold(state.resignCount);
  }

  function getWorkdayProgress() {
    const target = getWorkdayTarget();
    if (target <= 0) return 0;
    return clamp(state.coins / target, 0, 1);
  }

  function isOvertime() {
    const target = getWorkdayTarget();
    return target > 0 && state.coins >= target;
  }

  function getCoffeeCost() {
    const multiplier = getDelayedCostMultiplier(state.delayedCost, "coffee_price");
    return Math.round(getCompanyDrink().cost * multiplier);
  }

  function getCoffeeSpend(count = state.today.coffees) {
    // 收據估算用飲品原價，不受延遲代價的暫時漲價影響。
    const cups = Math.max(0, Math.floor(toNumber(count)));
    return getCompanyDrink().cost * cups;
  }

  function getWorkdayClockMinutes(progress = getWorkdayProgress()) {
    return WORKDAY_START_MINUTES + clamp(progress, 0, 1) * (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES);
  }

  const POSTER_NOTE_SLOTS = 7;

  function getPosterNoteIndex() {
    return clampInt(Math.floor(getWorkdayProgress() * POSTER_NOTE_SLOTS), 0, POSTER_NOTE_SLOTS - 1);
  }

  function getWindowProgress(window) {
    const estimate = Math.max(1, COMPANY_ESTIMATED_MINUTES[activeCompanyIndex] || 10);
    const rawMinutes = estimate * (window.end - window.start) / (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES);
    const minutes = clamp(rawMinutes, window.minMinutes, window.maxMinutes);
    const share = clamp(minutes / estimate, 0, 1);
    return window.start === WORKDAY_START_MINUTES
      ? { start: 0, end: share }
      : { start: 1 - share, end: 1 };
  }

  let cachedTimeWindowKey = "";
  let cachedTimeWindow = null;

  function getTimeWindow(progress = getWorkdayProgress()) {
    if (isOvertime()) {
      return {
        id: "done",
        window: null,
        progress: 1,
        clockMinutes: getWorkdayClockMinutes(1),
        label: "已達標",
        signText: isFinalCompany() ? "目標達成，該退休了。" : "目標達成，可以走了。",
        tone: "done",
      };
    }
    const window = WORKDAY_WINDOWS.find((item) => {
      const band = getWindowProgress(item);
      return progress >= band.start && progress <= band.end;
    });
    const id = window?.id || "normal";
    const key = `${activeCompanyIndex}:${id}`;
    if (key === cachedTimeWindowKey && cachedTimeWindow) return cachedTimeWindow;
    const label = window ? window.label : "一般時段";
    let signText = isFinalCompany() ? "我愛工作，工作使我快樂。" : "只要我夠廢，就沒有人能利用我。";
    if (window) {
      signText = isFinalCompany()
        ? window.id === "morning" ? "開工了，也要壓榨員工。" : "收工？老闆沒有下班這種事。"
        : window.signText;
    }
    cachedTimeWindowKey = key;
    cachedTimeWindow = {
      id,
      window,
      progress,
      clockMinutes: getWorkdayClockMinutes(progress),
      label,
      signText,
      tone: window?.id || "normal",
    };
    return cachedTimeWindow;
  }

  function getDayModifier() {
    const window = getTimeWindow();
    return {
      ...window,
      friday: false,
      monday: false,
      weekend: false,
      label: window.label,
      signText: window.signText,
      tone: window.tone,
    };
  }

  function getCompanyPoolSize() {
    return state.resignCount >= COMPANY_UNLOCK_RESIGNS ? COMPANIES.length : COMPANY_UNLOCK_RESIGNS;
  }

  function sanitizeStudioName(raw) {
    return String(raw ?? "").trim().replace(/[<>&"'`]/g, "").slice(0, 6);
  }

  function getDerivedIndex() {
    return getDerivedCompanyIndex(state.resignCount, state.rageQuitCount, COMPANY_UNLOCK_RESIGNS, COMPANIES.length);
  }

  function getCompany(index = getDerivedIndex()) {
    const safeIndex = clamp(Math.abs(Math.floor(toNumber(index))), 0, COMPANIES.length - 1);
    const company = COMPANIES[safeIndex];
    if (safeIndex === COMPANIES.length - 1 && state.studioName) {
      return { ...company, name: state.studioName };
    }
    return company;
  }

  function getCompanyDrink(index = activeCompanyIndex) {
    return COMPANY_DRINKS[index] || COMPANY_DRINKS[0];
  }

  function isFinalCompany() {
    return activeCompanyIndex === COMPANIES.length - 1;
  }

  function getRunCode() {
    const company = getCompany(activeCompanyIndex);
    return `${company.short.replace(/\s+/g, "")}-${state.resignCount}`;
  }

  function getCompanyStance(index = activeCompanyIndex, id = state.companyStances[index]) {
    const stance = COMPANY_STANCE_OPTIONS[index];
    if (!stance || !id) return null;
    return stance.options.find((option) => option.id === id) || null;
  }

  function getStanceHistory() {
    return [1, 2, 3, 4]
      .map((index) => {
        const stance = getCompanyStance(index);
        const short = getCompany(index).short.replace(/\s*公司$/, "");
        return stance ? `${short} ${stance.title}` : null;
      })
      .filter(Boolean);
  }

  function getCoffeePressureRelief() {
    if (isFinalCompany()) return FINAL_COFFEE_PRESSURE_RELIEF;
    const relief = BOSS_PRESSURE_PER_COFFEE + activeCompanyIndex * COFFEE_RELIEF_PER_COMPANY;
    return Math.max(0, Math.round(relief));
  }

  function getPressureGainPerSecond() {
    const base = PRESSURE_GAIN_PER_SECOND[activeCompanyIndex] ?? PRESSURE_GAIN_PER_SECOND[0];
    return base * getDelayedCostMultiplier(state.delayedCost, "pressure_gain");
  }

  function getNominalPressureGainPerSecond() {
    // 咖啡提示用：自動累積扣掉處理公文的平均降壓（約每 37.5 秒 -10）。
    const bossCycle = (BOSS_MIN_MS + BOSS_MAX_MS) / 2;
    return Math.max(0.05, getPressureGainPerSecond() - getBossPressureRelief() * 1000 / bossCycle);
  }

  function getCoffeeReliefSeconds() {
    const gain = getNominalPressureGainPerSecond();
    return gain > 0 ? Math.max(1, Math.round(getCoffeePressureRelief() / gain)) : 0;
  }

  function getBossPressureRelief() {
    return BOSS_PRESSURE_RELIEF;
  }

  function getChoicePressure(choice, action) {
    if (!isFinalCompany()) return null;
    if (choice?.pressure != null) return choice.pressure;
    if (action === "dodge") return FINAL_EVENT_DODGE_PRESSURE;
    return action === "excel" ? FINAL_EVENT_SOFT_PRESSURE : FINAL_EVENT_HARD_PRESSURE;
  }

  function getFinalStanceEvents() {
    const stance = getCompanyStance(COMPANIES.length - 1);
    return COMPANY_STANCE_EVENTS[COMPANIES.length - 1]?.[stance?.id || "calm"] || [];
  }

  function getFinalBossEvents() {
    return [...getFinalStanceEvents(), ...J_BOSS_SCENARIOS, ...J_LATE_BOSS_SCENARIOS];
  }

  function getFinalExtraBossEvent() {
    return getFinalStanceEvents().find((event) => event.id.endsWith("_05")) || null;
  }

  function getFinalBonusBossEvent() {
    return getFinalStanceEvents().find((event) => event.id.endsWith("_07")) || null;
  }

  function getFinalFinaleBossScenario(progress = getProgressRatio(state.coins, getRetireTarget())) {
    let eligible = J_FINALE_BOSS_SCENARIOS.filter(
      (scenario) => !state.bossFinaleSeen?.[scenario.id] && progress >= (scenario.minProgress || 0),
    );
    // 兩件「推薦接班人」不要連續觸發。
    const successorPair = { g_finale_06: "g_finale_08", g_finale_08: "g_finale_06" };
    const lastFinale = (state.recentBossIds || []).find((id) => successorPair[id]);
    if (lastFinale && eligible.length > 1) {
      eligible = eligible.filter((scenario) => scenario.id !== successorPair[lastFinale]);
    }
    return eligible.length ? pick(eligible) : null;
  }

  function hasUnseenFinaleScenario() {
    return J_FINALE_BOSS_SCENARIOS.some((scenario) => !state.bossFinaleSeen?.[scenario.id]);
  }

  function maybeScheduleFinalExtraBoss() {
    if (!isFinalCompany() || state.retired || state.finalExtraBossUsed || state.finalExtraBossPending || isBossQueued(getFinalExtraBossEvent()?.id)) return;
    const extra = getFinalExtraBossEvent();
    if (!extra) return;
    const seenIds = new Set(state.finalStanceSeenIds || []);
    if (seenIds.has(extra.id)) {
      state.finalExtraBossUsed = true;
      return;
    }
    const progress = getProgressRatio(state.coins, getRetireTarget());
    if (progress < (extra.minProgress || 0)) return;
    state.finalExtraBossPending = true;
    if (!bossTimer) scheduleBossGeneration(800);
  }

  function maybeScheduleFinalBonusBoss() {
    if (!isFinalCompany() || state.retired || state.finalBonusBossUsed || state.finalBonusBossPending || isBossQueued(getFinalBonusBossEvent()?.id)) return;
    const bonus = getFinalBonusBossEvent();
    if (!bonus) return;
    const seenIds = new Set(state.finalStanceSeenIds || []);
    if (seenIds.has(bonus.id)) {
      state.finalBonusBossUsed = true;
      return;
    }
    const progress = getProgressRatio(state.coins, getRetireTarget());
    if (progress < (bonus.minProgress || 0)) return;
    state.finalBonusBossPending = true;
    if (!bossTimer) scheduleBossGeneration(800);
  }

  function maybeScheduleFinalFinale() {
    if (!isFinalCompany() || state.retired || state.finalFinaleUsed || state.finalFinalePending || hasQueuedFinale()) return;
    if (!hasUnseenFinaleScenario()) {
      state.finalFinaleUsed = true;
      return;
    }
    if (!getFinalFinaleBossScenario()) return;
    state.finalFinalePending = true;
    if (!bossTimer) scheduleBossGeneration(800);
  }

  function getCompanyWackyEvent() {
    const stance = getCompanyStance(activeCompanyIndex);
    const events = stance
      ? COMPANY_STANCE_EVENTS[activeCompanyIndex]?.[stance.id] || []
      : RANDOM_EVENTS.weekday;
    return events.find((event) => event.wacky) || null;
  }

  function getCompanyRule(index = activeCompanyIndex) {
    const stance = getCompanyStance(index);
    if (stance) return { ...stance.effects, label: stance.title, desc: stance.desc };
    return COMPANY_RULES[index] || null;
  }

  let storyDeferredId = "";
  let retireStoryPending = false;
  let retireStoryQueue = [];

  function getRetireCloseoutChapters() {
    // 退休前補完最後一家公司裡「已經開始、卻還沒走到最後一章」的故事線。
    // 完全沒碰過的線不強迫收尾（交給 epilogue 的 missed 文案）；finale 的優先權不動。
    if (!isFinalCompany()) return [];
    const startedArcs = new Set(
      STORY_EVENTS.filter((event) => state.story.seen[event.id]).map((event) => event.arc),
    );
    const progress = getProgressRatio(state.coins, getRetireTarget());
    return STORY_EVENTS.filter((event) => {
      if (event.company !== activeCompanyIndex) return false;
      if (state.story.seen[event.id]) return false;
      const prevUnseen = (event.chapter || 1) > 1 && !STORY_EVENTS.some(
        (other) => other.arc === event.arc
          && (other.chapter || 0) === (event.chapter || 0) - 1
          && state.story.seen[other.id],
      );
      if (prevUnseen) return false;
      if (!startedArcs.has(event.arc)) return false;
      if (progress < (event.minProgress || 0)) return false;
      if (event.requiresFlag) {
        const value = state.story.flags[event.requiresFlag.key];
        if (value !== undefined && !event.requiresFlag.values.includes(value)) return false;
      }
      return true;
    });
  }

  function openRetireCloseoutChapter() {
    const next = retireStoryQueue.shift();
    if (!next) {
      retireStoryPending = false;
      startRetirement();
      return;
    }
    state.bossQueue.push({
      id: next.id,
      companyIndex: activeCompanyIndex,
      queuedAt: Date.now(),
      variantIndex: -1,
    });
    renderQueueChip();
    if (!openQueuedBoss()) {
      retireStoryQueue = [];
      retireStoryPending = false;
      startRetirement();
    }
  }

  function getStoryEventCandidate() {
    const target = isFinalCompany() ? getRetireTarget() : getResignThreshold(state.resignCount);
    const progress = getProgressRatio(state.coins, target);
    const event = STORY_EVENTS.find((candidate) => {
      if (candidate.company !== activeCompanyIndex) return false;
      if (candidate.once && state.story.seen[candidate.id]) return false;
      if (candidate.id === storyDeferredId) return false;
      if (isBossQueued(candidate.id)) return false;
      if (progress < (candidate.minProgress || 0)) return false;
      const prevChapterUnseen = (candidate.chapter || 1) > 1 && !STORY_EVENTS.some(
        (other) => other.arc === candidate.arc
          && (other.chapter || 0) === (candidate.chapter || 0) - 1
          && state.story.seen[other.id],
      );
      if (prevChapterUnseen) return false;
      const laterChapterSeen = STORY_EVENTS.some(
        (other) => other.arc === candidate.arc
          && (other.chapter || 0) > (candidate.chapter || 0)
          && state.story.seen[other.id],
      );
      if (laterChapterSeen) return false;
      if (candidate.requiresFlag) {
        const value = state.story.flags[candidate.requiresFlag.key];
        // 前章被跳過（flag 未寫入）時後章仍可觸發，以 missed 路線續接，
        // 不再整條 arc 死鎖；已寫入的未知/後期值則不重播。
        if (value !== undefined && !candidate.requiresFlag.values.includes(value)) return false;
      }
      return true;
    });
    return event || null;
  }

  function getStoryRecap(scenario) {
    if (!scenario?.flag) return "";
    const value = state.story.flags[scenario.flag];
    if (value) return scenario.recapByFlag?.[value] || scenario.recap || "";
    if ((scenario.chapter || 1) > 1) return "前情提要：上次你不處理，問題自己找到出口了。";
    return "";
  }

  function applyStoryChoice(scenario, choice) {
    if (!scenario?.flag) return;
    state.story.flags[scenario.flag] = choice?.storyValue || "missed";
    state.story.seen[scenario.id] = true;
    queueSave();
  }

  // 後果事件（requiresPrev）只在前置事件真的發生、且玩家當時選了指定路線後才進池。
  function meetsRequiresPrev(scenario) {
    if (!scenario.requiresPrev) return true;
    return state.bossChoiceLog?.[scenario.requiresPrev.id] === scenario.requiresPrev.choice;
  }

  function getBossEventPool() {
    // Finale 是退休前最後衝刺的時效事件，優先於 story 章節，
    // 避免玩家在 story 連鎖打完前就退休、永遠看不到 finale。
    if (isFinalCompany() && state.finalFinalePending) {
      const finale = getFinalFinaleBossScenario();
      state.finalFinalePending = false;
      if (finale) return { pool: [finale], intro: finale, key: `final-finale:${finale.id}` };
      if (!hasUnseenFinaleScenario()) state.finalFinaleUsed = true;
    }

    const storyEvent = getStoryEventCandidate();
    if (storyEvent) {
      return { pool: [storyEvent], intro: null, key: `story:${storyEvent.id}` };
    }

    if (isFinalCompany()) {
      const progress = getProgressRatio(state.coins, getRetireTarget());
      // 消費 bonus/extra pending：保證目標事件真的出場（finale 已在上方處理）。

      if (state.finalBonusBossPending) {
        const bonus = getFinalBonusBossEvent();
        state.finalBonusBossPending = false;
        if (bonus && !(state.finalStanceSeenIds || []).includes(bonus.id)) {
          return { pool: [bonus], intro: bonus, key: `final-bonus:${bonus.id}` };
        }
        state.finalBonusBossUsed = true;
      }
      if (state.finalExtraBossPending) {
        const extra = getFinalExtraBossEvent();
        state.finalExtraBossPending = false;
        if (extra && !(state.finalStanceSeenIds || []).includes(extra.id)) {
          return { pool: [extra], intro: extra, key: `final-extra:${extra.id}` };
        }
        state.finalExtraBossUsed = true;
      }

      const stanceEvents = getFinalStanceEvents();
      while (state.finalStanceQueue?.length) {
        if (isBossQueued(state.finalStanceQueue[0])) break;
        const queued = stanceEvents.find((scenario) => scenario.id === state.finalStanceQueue[0]);
        if (!queued || (state.finalStanceSeenIds || []).includes(queued.id)) {
          state.finalStanceQueue.shift();
          continue;
        }
        if (progress < (queued.minProgress || 0)) break;
        state.finalStanceQueue.shift();
        state.finalStanceForcedIds = [...(state.finalStanceForcedIds || []), queued.id].slice(0, 12);
        return { pool: [queued], intro: queued, key: `final-business-queue:${queued.id}` };
      }

      const seenIds = new Set(state.finalStanceSeenIds || []);
      const finalEvents = getFinalBossEvents();
      let eligible = finalEvents.filter(
        (scenario) => (!scenario.minProgress || progress >= scenario.minProgress)
          && !seenIds.has(scenario.id)
          && !isBossQueued(scenario.id)
          && meetsRequiresPrev(scenario),
      );
      if (!eligible.length) {
        state.finalStanceSeenIds = [];
        eligible = finalEvents.filter(
          (scenario) => (!scenario.minProgress || progress >= scenario.minProgress)
            && !isBossQueued(scenario.id)
            && meetsRequiresPrev(scenario),
        );
      }
      return {
        pool: eligible,
        intro: null,
        key: `final-business:${progress.toFixed(2)}:${eligible.map((scenario) => scenario.id).join("|")}`,
      };
    }

    const wacky = getCompanyWackyEvent();
    if (wacky && !isBossQueued(wacky.id) && (state.companyBossCounts[activeCompanyIndex] || 0) >= 1 && !state.wackySeen[activeCompanyIndex]) {
      return { pool: [wacky], intro: wacky, key: `wacky:${activeCompanyIndex}:${wacky.id}` };
    }

    const stance = getCompanyStance(activeCompanyIndex);
    const stanceEvents = stance ? COMPANY_STANCE_EVENTS[activeCompanyIndex]?.[stance.id] || [] : [];
    const generalEvents = [...RANDOM_EVENTS.weekday, ...RANDOM_EVENTS.weekend].filter((scenario) => meetsRequiresPrev(scenario) && !isBossQueued(scenario.id));
    if (stanceEvents.length) {
      const progress = getProgressRatio(state.coins, getResignThreshold(state.resignCount));
      const eligibleEvents = [...stanceEvents]
        .filter((scenario) => (!scenario.minProgress || progress >= scenario.minProgress) && meetsRequiresPrev(scenario) && !isBossQueued(scenario.id));
      // 一般事件（含 weekend 池）以低權重混入，不再被 stance 完全遮蔽。
      const weights = Object.fromEntries(generalEvents.map((scenario) => [scenario.id, 0.35]));
      // signatureSeen also gates the first event after a stance is chosen.
      return {
        pool: [...eligibleEvents, ...generalEvents],
        intro: state.signatureSeen[activeCompanyIndex] ? null : stanceEvents[0] || null,
        key: `stance:${activeCompanyIndex}:${stance?.id || "none"}:${eligibleEvents.map((scenario) => scenario.id).join("|")}`,
        weights,
      };
    }
    return { pool: generalEvents, intro: null, key: "general" };
  }

  function drawBossScenario(pool, key, weights = {}) {
    if (bossEventBagKey !== key) {
      bossEventBag = [];
      bossEventBagKey = key;
    }
    if (!bossEventBag.length) {
      bossEventBag = pool
        .map((scenario, index) => ({
          scenario,
          index,
          rank: Math.random() ** (1 / (weights[scenario.id] || 1)),
        }))
        .sort((a, b) => b.rank - a.rank || a.index - b.index)
        .map((item) => item.scenario);
      if (bossEventBag.length > 1 && bossEventBag[0].id === lastBossScenarioId) {
        [bossEventBag[0], bossEventBag[1]] = [bossEventBag[1], bossEventBag[0]];
      }
    }
    bossEventBag = bossEventBag.filter((scenario) => !isBossQueued(scenario.id));
    if (!bossEventBag.length) return null;
    const recent = new Set(state.recentBossIds || []);
    let scenario = bossEventBag.shift();
    if (scenario && recent.has(scenario.id)) {
      const alternativeIndex = bossEventBag.findIndex((candidate) => !recent.has(candidate.id));
      if (alternativeIndex >= 0) {
        bossEventBag.push(scenario);
        scenario = bossEventBag.splice(alternativeIndex, 1)[0];
      }
    }
    return scenario;
  }

  function getStanceTier() {
    return getCompanyRule()?.incomeTier ?? 1;
  }

  function getStanceEventFactor() {
    return getCompanyRule()?.eventFactor ?? 1;
  }

  function getCompanyRuleCustomerDelay() {
    const pace = isFinalCompany() ? 1 : NON_FINAL_INTERVAL_SPEED_MULTIPLIER;
    return Math.max(1500, Math.round(randInt(VISITOR_MIN, VISITOR_MAX) / pace));
  }

  function getCompanyRuleBossDelay() {
    const finalStretch = isFinalCompany()
      && getProgressRatio(state.coins, getRetireTarget()) >= FINAL_STRETCH_PROGRESS;
    const finalScale = finalStretch ? FINAL_STRETCH_BOSS_DELAY_MULTIPLIER : 1;
    // 基礎 30–45 秒；尾段微調後仍夾在 28–48 秒，不再彈窗倒數。
    return clamp(Math.round(randInt(BOSS_MIN_MS, BOSS_MAX_MS) * finalScale), 28000, 48000);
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

  function isNightTime(hour, minute) {
    return (hour >= 18 && (hour > 18 || minute >= 30)) || hour < 6;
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

  function sanitizeCompanyStances(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      const stance = COMPANY_STANCE_OPTIONS[index];
      if (!stance || typeof value !== "string") continue;
      if (stance.options.some((option) => option.id === value)) output[index] = value;
    }
    return output;
  }

  function sanitizeBossMilestones(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      if (typeof key === "string" && key.length <= 64 && value) output[key] = true;
    }
    return output;
  }

  function sanitizeBossAftermath(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = typeof raw.id === "string" ? raw.id.slice(0, 96) : "";
    const source = typeof raw.source === "string" ? raw.source.slice(0, 160) : "";
    const choice = ["excel", "stare", "caught", "dodge"].includes(raw.choice) ? raw.choice : "";
    // 爛攤子顯示來源標題；舊存檔的通用 label 換成來源。
    const label = source || (typeof raw.label === "string" ? raw.label.slice(0, 80) : "");
    if (!id || !choice || !label) return null;
    return {
      id,
      source,
      choice,
      label,
      rewardMultiplier: clamp(Number(raw.rewardMultiplier) || 1, 0.5, 1.5),
      pressureMultiplier: clamp(Number(raw.pressureMultiplier) || 1, 0.5, 1.5),
    };
  }

  function sanitizePendingResign(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = ["glory", "rage"].includes(raw.type) ? raw.type : "";
    if (!type) return null;
    return {
      type,
      amount: clampInt(raw.amount, 0, 99999999),
      resignCount: clampInt(raw.resignCount, 0, 999),
      rageQuitCount: clampInt(raw.rageQuitCount, 0, 9999),
      multiplier: clamp(Number(raw.multiplier) || 1, 0.1, 99),
      unlockedCount: clampInt(raw.unlockedCount, 0, 9999),
      companyIndex: clampInt(raw.companyIndex, 0, COMPANIES.length - 1),
      bossDodged: clampInt(raw.bossDodged, 0, 9999999),
      bossStared: clampInt(raw.bossStared, 0, 9999999),
      bossCaught: clampInt(raw.bossCaught, 0, 9999999),
      comment: typeof raw.comment === "string" ? raw.comment.slice(0, 200) : "",
      serial: typeof raw.serial === "string" ? raw.serial.slice(0, 64) : "",
    };
  }

  function sanitizeAftermathLog(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const output = [];
    for (const item of raw) {
      const entry = sanitizeBossAftermath(item);
      if (!entry || seen.has(entry.id)) continue;
      seen.add(entry.id);
      output.push({
        ...entry,
        status: ["open", "resolved", "left", "replaced"].includes(item.status) ? item.status : "open",
      });
      if (output.length >= 10) break;
    }
    return output;
  }

  function sanitizeFinalWeek(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    return {
      used: Boolean(source.used),
      triggered: Boolean(source.triggered),
      resolvedId: typeof source.resolvedId === "string" ? source.resolvedId.slice(0, 96) : "",
      resolvedLabel: typeof source.resolvedLabel === "string" ? source.resolvedLabel.slice(0, 80) : "",
      resolvedSource: typeof source.resolvedSource === "string" ? source.resolvedSource.slice(0, 160) : "",
      ignoredIds: Array.isArray(source.ignoredIds)
        ? [...new Set(source.ignoredIds.filter((id) => typeof id === "string" && id.length <= 96))].slice(0, 3)
        : [],
      ignoredLabel: typeof source.ignoredLabel === "string" ? source.ignoredLabel.slice(0, 80) : "",
      ignoredSource: typeof source.ignoredSource === "string" ? source.ignoredSource.slice(0, 160) : "",
    };
  }

  function sanitizeRecentBossIds(raw) {
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.filter((id) => typeof id === "string" && id.length <= 64))].slice(0, 5);
  }

  function sanitizeBossChoiceLog(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const log = {};
    for (const [id, choice] of Object.entries(raw)) {
      if (id.length <= 64 && ["soft", "hard", "dodge", "timeout", "caught"].includes(choice)) {
        log[id] = choice;
      }
    }
    return log;
  }

  function sanitizeStanceEventIds(raw) {
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.filter((id) => typeof id === "string" && id.length <= 64))].slice(0, 64);
  }

  function sanitizeBossQueue(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const queue = [];
    for (const entry of raw) {
      const id = typeof entry === "string" ? entry : entry?.id;
      if (typeof id !== "string" || !id || id.length > 64 || seen.has(id)) continue;
      seen.add(id);
      queue.push({
        id,
        companyIndex: clampInt(entry?.companyIndex ?? -1, -1, COMPANIES.length - 1),
        queuedAt: clampInt(entry?.queuedAt ?? 0, 0, Number.MAX_SAFE_INTEGER),
        variantIndex: clampInt(entry?.variantIndex ?? -1, -1, 99),
      });
      if (queue.length >= EVENT_QUEUE_MAX) break;
    }
    return queue;
  }

  function sanitizeStoryState(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const flags = {};
    const seen = {};
    const allowedFlagValues = {};
    for (const event of STORY_EVENTS) {
      if (!event.flag) continue;
      allowedFlagValues[event.flag] = allowedFlagValues[event.flag] || new Set(["missed"]);
      for (const choice of [event.soft, event.hard]) {
        if (choice?.storyValue) allowedFlagValues[event.flag].add(choice.storyValue);
      }
    }
    for (const [key, value] of Object.entries(source.flags || {})) {
      if (allowedFlagValues[key]?.has(value)) flags[key] = value;
    }
    for (const [key, value] of Object.entries(source.seen || {})) {
      if (typeof key === "string" && key.length <= 64 && value) seen[key] = true;
    }
    return { flags, seen };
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
      unlocked: sanitizeUnlocked(source.unlocked),
      visits: sanitizeVisits(source.visits),
      companyVisits: sanitizeCompanyVisits(source.companyVisits),
      rankSeen: sanitizeRankSeen(source.rankSeen),
      signatureSeen: sanitizeSignatureSeen(source.signatureSeen),
      wackySeen: sanitizeSignatureSeen(source.wackySeen),
      tutorialBossSeen: sanitizeSignatureSeen(source.tutorialBossSeen),
      companyBossCounts: sanitizeCompanyVisits(source.companyBossCounts),
      companyRuleSeen: sanitizeCompanyRuleSeen(source.companyRuleSeen),
      companyStances: sanitizeCompanyStances(source.companyStances),
      bossMilestones: sanitizeBossMilestones(source.bossMilestones),
      bossFinaleSeen: sanitizeBossMilestones(source.bossFinaleSeen),
      bossAftermath: sanitizeBossAftermath(source.bossAftermath),
      aftermathLog: sanitizeAftermathLog(source.aftermathLog),
      finalWeek: sanitizeFinalWeek(source.finalWeek),
      recentBossIds: sanitizeRecentBossIds(source.recentBossIds),
      bossChoiceLog: sanitizeBossChoiceLog(source.bossChoiceLog),
      finalStanceQueue: sanitizeStanceEventIds(source.finalStanceQueue),
      finalStanceForcedIds: sanitizeStanceEventIds(source.finalStanceForcedIds),
      finalStanceSeenIds: sanitizeStanceEventIds(source.finalStanceSeenIds),
      story: sanitizeStoryState(source.story),
      delayedCost: sanitizeDelayedCost(source.delayedCost),
      finalStancePityCount: clampInt(source.finalStancePityCount ?? 0, 0, 2),
      finalExtraBossPending: Boolean(source.finalExtraBossPending),
      finalExtraBossUsed: Boolean(source.finalExtraBossUsed),
      finalBonusBossPending: Boolean(source.finalBonusBossPending),
      finalBonusBossUsed: Boolean(source.finalBonusBossUsed),
      finalFinalePending: Boolean(source.finalFinalePending),
      finalFinaleUsed: Boolean(source.finalFinaleUsed),
      muted: Boolean(source.muted),
      studioName: sanitizeStudioName(source.studioName),
      startingCapital: clampInt(source.startingCapital ?? 0, 0, 99999999),
      officeLevel: clampInt(source.officeLevel ?? 1, 1, OFFICE_LEVELS.length),
      officeEarned: clampInt(source.officeEarned ?? 0, 0, 999999999),
      internHintSeen: Boolean(source.internHintSeen),
      coffeeHintSeen: Boolean(source.coffeeHintSeen),
      lastCoffeeAt: clampInt(source.lastCoffeeAt ?? 0, 0, Number.MAX_SAFE_INTEGER),
      bossQueue: sanitizeBossQueue(source.bossQueue),
      autoCoffeeEnabled: source.autoCoffeeEnabled == null ? true : Boolean(source.autoCoffeeEnabled),
      autoCoffeeThreshold: AUTO_COFFEE_THRESHOLDS.includes(Number(source.autoCoffeeThreshold))
        ? Number(source.autoCoffeeThreshold)
        : AUTO_COFFEE_DEFAULT_THRESHOLD,
      assistantAutoEnabled: source.assistantAutoEnabled == null ? true : Boolean(source.assistantAutoEnabled),
      assistantAutoHintSeen: Boolean(source.assistantAutoHintSeen),
      lastSeenAt: clampInt(source.lastSeenAt ?? 0, 0, Number.MAX_SAFE_INTEGER),
      forcedRestUntil: clampInt(source.forcedRestUntil ?? 0, 0, Number.MAX_SAFE_INTEGER),
      bossPressure: clamp(toNumber(source.bossPressure), 0, BOSS_PRESSURE_MAX),
      pendingResign: sanitizePendingResign(source.pendingResign),
      officeHintSeen: Boolean(source.officeHintSeen),
      officeUpgradeHintSeen: Boolean(source.officeUpgradeHintSeen),
      today: {
        ...freshToday(),
        earned: clampInt(todaySource.earned, 0, 99999999),
        customerEarned: clampInt(todaySource.customerEarned, 0, 99999999),
        skyEarned: clampInt(todaySource.skyEarned, 0, 99999999),
        bossEarned: clampInt(todaySource.bossEarned, 0, 99999999),
        idleEarned: clampInt(todaySource.idleEarned, 0, 99999999),
        served: clampInt(todaySource.served, 0, 999999),
        pats: clampInt(todaySource.pats, 0, 999999),
        coffees: clampInt(todaySource.coffees, 0, 999999),
        autoCoffeeSpend: clampInt(todaySource.autoCoffeeSpend, 0, 99999999),
        dodged: clampInt(todaySource.dodged, 0, 999999),
        bossDodged: clampInt(todaySource.bossDodged, 0, 999999),
        bossStared: clampInt(todaySource.bossStared, 0, 999999),
        bossCaught: clampInt(todaySource.bossCaught, 0, 999999),
        bossPlayedDead: clampInt(todaySource.bossPlayedDead ?? 0, 0, 999999),
        customers: sanitizeCustomerList(todaySource.customers),
        // unpaidLeave 已廢棄（公休走 publicRest）；舊存檔帶 true 會軟鎖，載入時強制清除。
        unpaidLeave: false,
        publicRest: Boolean(todaySource.publicRest),
      },
      lifetime: {
        ...freshLifetime(),
        earned: clampInt(lifetimeSource.earned, 0, 99999999),
        spent: clampInt(lifetimeSource.spent, 0, 99999999),
        customerEarned: clampInt(lifetimeSource.customerEarned, 0, 99999999),
        skyEarned: clampInt(lifetimeSource.skyEarned, 0, 99999999),
        bossEarned: clampInt(lifetimeSource.bossEarned, 0, 99999999),
        idleEarned: clampInt(lifetimeSource.idleEarned, 0, 99999999),
        served: clampInt(lifetimeSource.served, 0, 9999999),
        pats: clampInt(lifetimeSource.pats, 0, 9999999),
        coffees: clampInt(lifetimeSource.coffees, 0, 9999999),
        dodged: clampInt(lifetimeSource.dodged, 0, 9999999),
        bossDodged: clampInt(lifetimeSource.bossDodged, 0, 9999999),
        bossStared: clampInt(lifetimeSource.bossStared, 0, 9999999),
        bossCaught: clampInt(lifetimeSource.bossCaught, 0, 9999999),
        bossPlayedDead: clampInt(lifetimeSource.bossPlayedDead ?? 0, 0, 9999999),
        resigns: clampInt(lifetimeSource.resigns, 0, 999999),
        rageQuits: clampInt(lifetimeSource.rageQuits, 0, 999999),
        compensation: clampInt(lifetimeSource.compensation, 0, 99999999),
      },
      resignCount: clampInt(source.resignCount ?? 0, 0, 999),
      rageQuitCount: clampInt(source.rageQuitCount ?? 0, 0, 9999),
      companyIndex: clampInt(source.companyIndex ?? -1, -1, COMPANIES.length - 1),
      customerPool: sanitizeCustomerList(source.customerPool),
      retired: Boolean(source.retired),
      retirementRecorded: Boolean(source.retirementRecorded),
      retiredAt: typeof source.retiredAt === "string" ? source.retiredAt : "",
      finalBusinessOutcome: ["sold", "independent", "partner"].includes(source.finalBusinessOutcome)
        ? source.finalBusinessOutcome
        : "",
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
      merged.today.customerEarned +
      merged.today.skyEarned +
      merged.today.bossEarned +
      merged.today.idleEarned;
    if (!sourceTotal && merged.today.earned) merged.today.customerEarned = merged.today.earned;
    const lifetimeSourceTotal =
      merged.lifetime.customerEarned +
      merged.lifetime.skyEarned +
      merged.lifetime.bossEarned +
      merged.lifetime.idleEarned;
    if (!lifetimeSourceTotal && merged.lifetime.earned) {
      merged.lifetime.customerEarned = merged.lifetime.earned;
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
  if (state.bossAftermath && !state.aftermathLog.some((entry) => entry.id === state.bossAftermath.id)) {
    state.aftermathLog.unshift({ ...state.bossAftermath, status: "open" });
  }
  let retirementMilestone = 0;

  let activeCompanyIndex =
    state.companyIndex >= 0
      ? Math.min(state.companyIndex, getCompanyPoolSize() - 1)
      : getDerivedIndex();
  const saveCompanyCorrected = state.companyIndex >= 0 && state.companyIndex !== activeCompanyIndex;
  state.companyIndex = activeCompanyIndex;
  // 圖鑑搬進 META（2A）：舊存檔（SAVE）與 META 取聯集/取大後共用參照，
  // 之後所有 state 寫入點都直接寫進 meta.collection，restartGame 刪 SAVE 不歸零。
  meta.collection = {
    unlocked: mergeFlagMaps(state.unlocked, sanitizeUnlocked(meta.collection.unlocked)),
    visits: mergeCountMaps(state.visits, sanitizeVisits(meta.collection.visits)),
    companyVisits: mergeCountMaps(state.companyVisits, sanitizeCompanyVisits(meta.collection.companyVisits)),
    rankSeen: mergeFlagMaps(state.rankSeen, sanitizeRankSeen(meta.collection.rankSeen)),
  };
  state.unlocked = meta.collection.unlocked;
  state.visits = meta.collection.visits;
  state.companyVisits = meta.collection.companyVisits;
  state.rankSeen = meta.collection.rankSeen;
  saveMeta();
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
  retirementMilestone = isFinalCompany()
    ? getRetirementMilestoneIndex(getProgressRatio(state.coins, getRetireTarget()))
    : 0;

  let incomeCarry = 0;
  let bossFaceWord = "";
  let bossFaceUntil = 0;
  let freeWord = "";
  let isFree = false;
  let pendingResign = null;
  let customerTimer = null;
  let customerLeaveTimer = null;
  let activeCustomer = null;
  let lastCustomerId = "";
  let toastTimer = null;
  let activeToast = null;
  let toastQueue = [];
  const TOAST_MAX_QUEUE = 4;
  let bubbleTimer = null;
  let saveTimer = null;
  let mainLoopTimer = null;
  let tickCount = 0;
  let lastTickAt = Date.now();
  let resignTimers = [];
  let modalReturnFocus = null;
  let resetting = false;
  let reportOpen = false;
  let collectionOpen = false;
  let collectionDetailOpen = false;
  let collectionDetailReturnFocus = null;
  let resignOpen = false;
  let epilogueOpen = false;
  let resignBusy = false;
  let studioOpen = false;
  let studioStep = 1;
  let officeOpen = false;
  let internOpen = false;
  let companyRuleOpen = false;
  let companyRuleIndex = activeCompanyIndex;
  let pendingStanceChoice = null;
  let autoCollectCount = 0;
  let coinAccrualMs = 0;
  let hiddenAt = 0;
  let unpaidLeaveOpen = false;
  let rageConfirmOpen = false;
  let retireConfirmOpen = false;
  let pendingFinalOutcome = "";
  let startScreenOpen = false;
  let hasStartedThisSession = false;
  let bossOpen = false;
  let bossResolved = false;
  let bossPressureApplied = false;
  let bossTimer = null;
  let finalWeekTimer = null;
  let finalWeekThreads = [];
  let aftermathBoardOpen = false;
  let lastAftermathRenderKey = "";
  let bossResultTimer = null;
  let bossPressure = state.bossPressure || 0;
  let pressureWarned = false;
  let bossReturnFocus = null;
  let activeBossScenario = null;
  let bossQueueIndex = 0;
  let assistantCooldownUntil = 0;
  let lastBossScenarioId = "";
  let lastBossOutcome = null;
  let bossEventBag = [];
  let bossEventBagKey = "";
  let lastCoffeeAt = state.lastCoffeeAt || 0;
  let detailTarget = null;

  const pacing = {
    runStartedAt: 0,
    companyStartedAt: 0,
    companyIndex: -1,
    companies: [],
    events: [],
  };

  function startPacingRun() {
    if (!pacing.runStartedAt) pacing.runStartedAt = Date.now();
    if (!pacing.companyStartedAt) startPacingCompany(activeCompanyIndex);
  }

  function startPacingCompany(index) {
    pacing.companyIndex = index;
    pacing.companyStartedAt = Date.now();
  }

  function finishPacingCompany(reason = "resign") {
    if (!pacing.companyStartedAt) return;
    state.bossAftermath = null;
    const endedAt = Date.now();
    pacing.companies.push({
      companyIndex: pacing.companyIndex,
      company: getCompany(pacing.companyIndex).short,
      targetMinutes: COMPANY_ESTIMATED_MINUTES[pacing.companyIndex] || 0,
      seconds: Math.max(0, Math.round((endedAt - pacing.companyStartedAt) / 1000)),
      reason,
    });
    pacing.companyStartedAt = 0;
  }

  function recordPacingEvent(scenario, action) {
    const progress = isFinalCompany()
      ? getProgressRatio(state.coins, getRetireTarget())
      : getProgressRatio(state.coins, getResignThreshold(state.resignCount));
    pacing.events.push({
      id: scenario.id,
      action,
      companyIndex: activeCompanyIndex,
      progress: Number(progress.toFixed(3)),
      at: Date.now(),
    });
    if (pacing.events.length > 500) pacing.events.shift();
  }

  function buildPacingReport() {
    const now = Date.now();
    const companies = pacing.companies.map((item) => ({
      ...item,
      actualMinutes: Number((item.seconds / 60).toFixed(2)),
    }));
    if (pacing.companyStartedAt) {
      const seconds = Math.max(0, Math.round((now - pacing.companyStartedAt) / 1000));
      companies.push({
        companyIndex: pacing.companyIndex,
        company: getCompany(pacing.companyIndex).short,
        targetMinutes: COMPANY_ESTIMATED_MINUTES[pacing.companyIndex] || 0,
        seconds,
        actualMinutes: Number((seconds / 60).toFixed(2)),
        reason: "in-progress",
      });
    }
    const finalEvents = pacing.events.filter(
      (event) => event.companyIndex === COMPANIES.length - 1 && event.progress >= FINAL_STRETCH_PROGRESS,
    );
    const uniqueFinalEvents = new Set(finalEvents.map((event) => event.id)).size;
    return {
      totalSeconds: pacing.runStartedAt ? Math.max(0, Math.round((now - pacing.runStartedAt) / 1000)) : 0,
      companies,
      eventCount: pacing.events.length,
      finalStretch: {
        eventCount: finalEvents.length,
        uniqueEvents: uniqueFinalEvents,
        repeatedEvents: finalEvents.length - uniqueFinalEvents,
        uniqueRatio: finalEvents.length ? Number((uniqueFinalEvents / finalEvents.length).toFixed(3)) : 1,
      },
    };
  }

  const dom = {
    phone: $("phone"),
    stage: $("stage"),
    clockDate: $("clockDate"),
    clockTime: $("clockTime"),
    clockZone: $("clockZone"),
    sign: $("sign"),
    signZh: $("signZh"),
    signEn: $("signEn"),
    signSubtitle: $("signSubtitle"),
    pressureBar: $("pressureBar"),
    pressureFill: $("pressureFill"),
    pressureText: $("pressureText"),
    autoChip: $("autoChip"),
    autoChipFull: $("autoChipFull"),
    autoChipShort: $("autoChipShort"),
    queueButton: $("queueButton"),
    queueCount: $("queueCount"),
    forcedRestBanner: $("forcedRestBanner"),
    forcedRestCountdown: $("forcedRestCountdown"),
    autoCoffeeToggle: $("autoCoffeeToggle"),
    autoCoffeeThreshold: $("autoCoffeeThreshold"),
    posterNote: $("posterNote"),
    whiteboardKicker: $("whiteboardKicker"),
    whiteboardRank: $("whiteboardRank"),
    whiteboardMotto: $("whiteboardMotto"),
    muteButton: $("muteButton"),
    homeButton: $("homeButton"),
    officeButton: $("officeButton"),
    coinCount: $("coinCount"),
    wallet: $("wallet"),
    walletLabel: $("walletLabel"),
    deskRankTitle: $("deskRankTitle"),
    deskDrinkImage: $("deskDrinkImage"),
    resignButton: $("resignButton"),
    rageButton: $("rageButton"),
    employeeArea: $("employeeArea"),
    employee: $("employee"),
    employeeButton: $("employeeButton"),
    employeeLaptopLayer: $("employeeLaptopLayer"),
    employeeBubble: $("employeeBubble"),
    faceText: $("faceText"),
    customerLayer: $("customerLayer"),
    coinLayer: $("coinLayer"),
    hearts: $("hearts"),
    coffeeButton: $("coffeeButton"),
    collectAllButton: $("collectAllButton"),
    coffeeIcon: $("coffeeIcon"),
    coffeeLabel: $("coffeeLabel"),
    coffeeCost: $("coffeeCost"),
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
    collectionEndingTabCount: $("collectionEndingTabCount"),
    collectionCustomerCount: $("collectionCustomerCount"),
    collectionCompanyCount: $("collectionCompanyCount"),
    collectionRankCount: $("collectionRankCount"),
    collectionEndingCount: $("collectionEndingCount"),
    collectionCustomerGrid: $("collectionCustomerGrid"),
    collectionCompanyGrid: $("collectionCompanyGrid"),
    collectionRankGrid: $("collectionRankGrid"),
    collectionEndingGrid: $("collectionEndingGrid"),
    collectionDetailModal: $("collectionDetailModal"),
    collectionDetailClose: $("collectionDetailClose"),
    collectionDetailTitle: $("collectionDetailTitle"),
    collectionDetailBody: $("collectionDetailBody"),
    receiptPreview: $("receiptPreview"),
    receiptEmpty: $("receiptEmpty"),
    receiptImage: $("receiptImage"),
    makeReceiptButton: $("makeReceiptButton"),
    receiptTitle: $("receiptTitle"),
    downloadReceipt: $("downloadReceipt"),
    resignModal: $("resignModal"),
    epilogueModal: $("epilogueModal"),
    epilogueLead: $("epilogueLead"),
    epilogueMemory: $("epilogueMemory"),
    epilogueFinalWeek: $("epilogueFinalWeek"),
    epilogueFinalWeekKicker: $("epilogueFinalWeekKicker"),
    epilogueFinalWeekText: $("epilogueFinalWeekText"),
    epilogueStats: $("epilogueStats"),
    epilogueQuote: $("epilogueQuote"),
    epilogueCoda: $("epilogueCoda"),
    epilogueCodaKicker: $("epilogueCodaKicker"),
    epilogueCodaText: $("epilogueCodaText"),
    epilogueStory: $("epilogueStory"),
    epilogueStoryKicker: $("epilogueStoryKicker"),
    epilogueStoryText: $("epilogueStoryText"),
    epilogueAmount: $("epilogueAmount"),
    epilogueBreakdown: $("epilogueBreakdown"),
    epilogueCertificateButton: $("epilogueCertificateButton"),
    certificateKicker: $("certificateKicker"),
    certificateTitle: $("certificateTitle"),
    certificateNote: $("certificateNote"),
    certificateCanvas: $("certificateCanvas"),
    certificatePreview: $("certificatePreview"),
    certificateScrollHint: $("certificateScrollHint"),
    certificateZoomButton: $("certificateZoomButton"),
    downloadCertificate: $("downloadCertificate"),
    rehireButton: $("rehireButton"),
    startScreen: $("startScreen"),
    startClockDate: $("startClockDate"),
    startClockTime: $("startClockTime"),
    startClockZone: $("startClockZone"),
    startMuteButton: $("startMuteButton"),
    startCompany: $("startCompany"),
    startRank: $("startRank"),
    startButton: $("startButton"),
    startProgress: $("startProgress"),
    startCollectionButton: $("startCollectionButton"),
    unpaidLeaveModal: $("unpaidLeaveModal"),
    unpaidLeaveEarned: $("unpaidLeaveEarned"),
    unpaidLeaveCancel: $("unpaidLeaveCancel"),
    unpaidLeaveConfirm: $("unpaidLeaveConfirm"),
    rageConfirmModal: $("rageConfirmModal"),
    rageConfirmCancel: $("rageConfirmCancel"),
    rageConfirmConfirm: $("rageConfirmConfirm"),
    rageConfirmEffects: $("rageConfirmEffects"),
    retireConfirmModal: $("retireConfirmModal"),
    retireConfirmCoins: $("retireConfirmCoins"),
    retireConfirmTarget: $("retireConfirmTarget"),
    retireConfirmStartup: $("retireConfirmStartup"),
    retireConfirmCancel: $("retireConfirmCancel"),
    retireConfirmStart: $("retireConfirmStart"),
    finalDecision: $("finalDecision"),
    finalDecisionOptions: $("finalDecisionOptions"),
    officeModal: $("officeModal"),
    officeClose: $("officeClose"),
    officeCurrent: $("officeCurrent"),
    officeCurrentTheme: $("officeCurrentTheme"),
    officeRetireDiscount: $("officeRetireDiscount"),
    officeRevenue: $("officeRevenue"),
    officeRetireTarget: $("officeRetireTarget"),
    officeProgressBar: $("officeProgressBar"),
    officeProgressFill: $("officeProgressFill"),
    officeProgress: $("officeProgress"),
    officeMilestone: $("officeMilestone"),
    officeNextBlockTitle: $("officeNextBlockTitle"),
    officeNextDetails: $("officeNextDetails"),
    officeNextName: $("officeNextName"),
    officeNextTheme: $("officeNextTheme"),
    officeNextThemeDetail: $("officeNextThemeDetail"),
    officeRetireTargetFrom: $("officeRetireTargetFrom"),
    officeNextRetireTarget: $("officeNextRetireTarget"),
    officeRetireSaving: $("officeRetireSaving"),
    officeCondition: $("officeCondition"),
    officeUpgrade: $("officeUpgrade"),
    officeBlocked: $("officeBlocked"),
    officeMax: $("officeMax"),
    officeFooter: $("officeFooter"),
    studioModal: $("studioModal"),
    studioKicker: $("studioKicker"),
    studioTitle: $("studioTitle"),
    studioNameStep: $("studioNameStep"),
    studioOpenStep: $("studioOpenStep"),
    studioOpenName: $("studioOpenName"),
    studioAiCopy: $("studioAiCopy"),
    studioStartupFund: $("studioStartupFund"),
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
    bossStoryKicker: $("bossStoryKicker"),
    bossTitle: $("bossTitle"),
    bossDesc: $("bossDesc"),
    bossAftermathHint: $("bossAftermathHint"),
    bossSoftRole: $("bossSoftRole"),
    bossHardRole: $("bossHardRole"),
    bossSoftAction: $("bossSoftAction"),
    bossHardAction: $("bossHardAction"),
    bossSoftReward: $("bossSoftReward"),
    bossHardReward: $("bossHardReward"),
    bossTime: $("bossTime"),
    bossPrev: $("bossPrev"),
    bossNext: $("bossNext"),
    bossClose: $("bossClose"),
    bossExcel: $("bossExcel"),
    bossStare: $("bossStare"),
    bossDodge: $("bossDodge"),
    bossDodgeReward: $("bossDodgeReward"),
    bossActions: $("bossActions"),
    aftermathBoard: $("aftermathBoard"),
    aftermathList: $("aftermathList"),
    finalWeek: $("finalWeek"),
    finalWeekTitle: $("finalWeekTitle"),
    finalWeekOpen: $("finalWeekOpen"),
    finalWeekBody: $("finalWeekBody"),
    finalWeekHint: $("finalWeekHint"),
    finalWeekChoices: $("finalWeekChoices"),
    finalWeekSkip: $("finalWeekSkip"),
    bossHint: $("bossHint"),
    bossCard: $("bossCard"),
    bossResult: $("bossResult"),
    bossResultKicker: $("bossResultKicker"),
    bossResultText: $("bossResultText"),
    bossResultRows: $("bossResultRows"),
  };

  function hasBlockingModal() {
    return companyRuleOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || bossOpen;
  }

  // 純放置核心：開著報表/公文卡時，金幣、壓力與事件生成都照常（處理公文不暫停收入）。
  // 首頁、離職流程、退休與切到背景時暫停；背景時間不補收益，超過門檻會回首頁。
  // 公司報到選立場是階段節點，閱讀期間不累積壓力/不生成，避免還沒選立場就先被扣壓力。
  function isLivePlaying() {
    return hasStartedThisSession
      && !startScreenOpen
      && !document.hidden
      && !state.retired
      && !resignBusy
      && !pendingResign
      && !resignOpen
      && !studioOpen
      && !companyRuleOpen
      && dom.resignScene.hidden;
  }

  // 閱讀型 modal / 公文卡開啟時暫停助手與新公文生成，金幣照常累積（4A）。
  function isAutomationPaused() {
    return shouldPauseAutomation({ reportOpen, collectionOpen, officeOpen, internOpen, bossOpen });
  }

  function getForcedRestRemainingMs(now = Date.now()) {
    // 強制公休僅 E 公司；A～D 壓力封頂 100% 繼續運作，舊存檔殘留的公休時間不生效。
    if (!isFinalCompany()) return 0;
    return Math.max(0, (state.forcedRestUntil || 0) - now);
  }

  function isForcedResting(now = Date.now()) {
    return getForcedRestRemainingMs(now) > 0;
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
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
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
    return target?.closest(".boss-card") || target?.closest(".collection-card") ? null : target;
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

  function getActiveRank(count = state.resignCount) {
    const stance = isFinalCompany() ? getCompanyStance(COMPANIES.length - 1) : null;
    return getRank(count, stance?.id || "");
  }

  function getOfficeLevelInfo(level = state.officeLevel) {
    return OFFICE_LEVELS[clampInt(level, 1, OFFICE_LEVELS.length) - 1];
  }

  function getCompanyBaseIncome() {
    return COMPANY_BASE_INCOME[activeCompanyIndex] ?? COMPANY_BASE_INCOME[0];
  }

  // 固定公式：基礎收入 = 公司基底 × 立場檔位；放置產出 = 基礎收入 × 壓力倍率
  // （強制公休時 0，由 isForcedResting 在累積/投放金幣處擋下）。
  // 事件獎勵不受壓力影響。顧客來訪只是投放已累積金幣，無額外收入。
  function getBaseIncomePerSecond() {
    return getBaseIncome(getCompanyBaseIncome(), getStanceTier());
  }

  function getCoinRatePerSecond() {
    return getBaseIncomePerSecond() * getPressureIncomeMultiplier(bossPressure);
  }

  function getCurrentEventCoefficient() {
    const companyCoefficient = EVENT_COEFFICIENTS[activeCompanyIndex] ?? EVENT_COEFFICIENTS[0];
    return getEventCoefficient(companyCoefficient, getStanceTier(), getStanceEventFactor());
  }

  // 事件獎勵 = 基礎收入 × 事件係數 × 選項獎勵值；此回傳每單位選項獎勵值的金額。
  function getEventRewardMultiplier() {
    const delayed = getDelayedCostMultiplier(state.delayedCost, "event_reward");
    return getEventReward(getBaseIncomePerSecond(), getCurrentEventCoefficient(), 1) * delayed;
  }

  // 相容舊介面：boss 回傳事件獎勵倍率；customer 回傳單枚金幣面額（base 傳 1）。
  function getIncomeMultiplier(source = "other") {
    if (source === "boss") return getEventRewardMultiplier();
    if (source === "customer") return getNominalCoinValue();
    return getStanceTier();
  }

  // 金幣面額 = 基礎收入 × 2 秒固定不變；壓力越高生成間隔越長（掉落變慢），
  // 實際金幣/秒 = 基礎收入 × 壓力倍率。
  function getNominalCoinValue() {
    return getBaseIncomePerSecond() * 2;
  }

  function getCoinSpawnIntervalMs() {
    const rate = Math.max(0.01, getCoinRatePerSecond());
    return clamp(Math.round(getNominalCoinValue() / rate * 1000), 700, 8000);
  }

  function getRetireTarget() {
    const discount = isFinalCompany() ? getOfficeLevelInfo().retireDiscount || 0 : 0;
    return Math.max(0, RETIRE_THRESHOLD - discount);
  }

  function getRetirementMilestoneIndex(progress = getProgressRatio(state.coins, getRetireTarget())) {
    return RETIREMENT_MILESTONES.filter((milestone) => progress >= milestone).length;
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
    saveTimer = safeTimeout("timer", () => {
      saveTimer = null;
      persist();
    }, 120);
  }

  function persist() {
    if (resetting) return;
    state.bossPressure = Math.round(bossPressure * 10) / 10;
    state.lastCoffeeAt = lastCoffeeAt;
    state.lastSeenAt = Date.now();
    saveMeta();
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
    if (toastTimer) {
      clearSafeTimer(toastTimer);
      toastTimer = null;
    }
    activeToast = toast;
    dom.toast.textContent = toast.text;
    dom.toast.classList.add("show");
    announce(toast.text);
    toastTimer = safeTimeout("timer", () => {
      dom.toast.classList.remove("show");
      toastTimer = null;
      activeToast = null;
      const next = toastQueue.shift();
      if (next) displayToast(next);
    }, toast.duration);
  }

  function showToast(text, duration = 2500, priority = 0, options = {}) {
    const toast = {
      text,
      duration,
      priority,
      key: options.key || null,
      replace: Boolean(options.replace),
      dropWhenBusy: Boolean(options.dropWhenBusy),
      dropOnPreempt: Boolean(options.dropOnPreempt),
    };
    if (activeToast && toast.replace && toast.key && activeToast.key === toast.key) {
      displayToast(toast);
      return;
    }
    if (!activeToast) {
      displayToast(toast);
      return;
    }
    if (toast.dropWhenBusy) return;
    if (priority > activeToast.priority) {
      if (!activeToast.dropOnPreempt && !toastQueue.some((item) => item.text === activeToast.text)) {
        toastQueue.unshift(activeToast);
      }
      displayToast(toast);
      return;
    }
    if (toastQueue.some((item) => item.text === text)) return;
    toastQueue.push(toast);
    if (toastQueue.length > TOAST_MAX_QUEUE) toastQueue.shift();
  }

  function clearToasts() {
    if (toastTimer) clearSafeTimer(toastTimer);
    toastTimer = null;
    activeToast = null;
    toastQueue = [];
    dom.toast.classList.remove("show");
    dom.toast.textContent = "";
  }

  const BUBBLE_HEAD_GAP = 15;

  function positionEmployeeBubble() {
    if (!dom.employeeBubble || !dom.employeeArea || !dom.employee) return;
    if (getComputedStyle(dom.employeeBubble).display === "none") return;
    const head = dom.employee.querySelector(".employee-head")?.getBoundingClientRect();
    const stage = dom.stage.getBoundingClientRect();
    if (!head || !stage.height) return;
    const height = dom.employeeBubble.offsetHeight;
    if (!height) return;
    const maxBottom = Math.max(8, stage.height - height - 2);
    const above = stage.bottom - head.top + BUBBLE_HEAD_GAP;
    // 舞台太矮時頭頂貼齊（甚至超出）舞台上緣，上方放不下對話框就改掛在頭下方，尾巴朝上。
    const below = above > maxBottom;
    const bottom = below
      ? clamp(stage.bottom - head.bottom - BUBBLE_HEAD_GAP - height, 8, maxBottom)
      : Math.max(8, Math.min(above, maxBottom));
    dom.employeeBubble.classList.toggle("is-below", below);
    dom.employeeBubble.style.bottom = `${Math.round(bottom)}px`;
  }

  function showEmployeeBubble(text, duration = 4200) {
    if (bubbleTimer) clearSafeTimer(bubbleTimer);
    dom.employeeBubble.textContent = text;
    positionEmployeeBubble();
    dom.employeeBubble.classList.add("show");
    dom.phone.classList.add("has-employee-bubble");
    bubbleTimer = safeTimeout("timer", () => {
      dom.employeeBubble.classList.remove("show");
      dom.phone.classList.remove("has-employee-bubble");
      bubbleTimer = null;
    }, duration);
  }

  const Sound = createSound({ isMuted: () => state.muted });

  const Cards = createCardExporter({
    state,
    dom,
    getCompany,
    getRank: getActiveRank,
    getCompanyDrink,
    getCoffeeSpend,
    getRunCode,
    getReceiptTitle,
    getReceiptButtonLabel,
    getMoneyLabel,
    isFinalCompany,
    getActiveCompanyIndex: () => activeCompanyIndex,
    formatNumber,
    randInt,
    Sound,
    showToast,
  });
  const { generateReceipt, setReceiptCopy, resetReceiptState, drawCertificate } = Cards;

  const Renderer = createRenderer({
    dom,
    state,
    getActiveCompanyIndex: () => activeCompanyIndex,
    getFaceState: () => ({ isFree, bossFaceUntil, freeWord, bossFaceWord }),
    getBossPressure: () => bossPressure,
    getPressureWarned: () => pressureWarned,
    setPressureWarned: (value) => { pressureWarned = value; },
    getCompany,
    getCompanyStance,
    getCompanyDrink,
    getPosterNoteIndex,
    getWalletLabel,
    getCoffeeCost,
    getCoffeePressureRelief,
    getCoffeeReliefSeconds,
    getWorkdayProgress,
    getWorkdayClockMinutes,
    getDayModifier,
    getRank: getActiveRank,
    getRetireTarget,
    getResignThreshold,
    getProgressRatio,
    getForcedRestRemainingMs,
    isFinalCompany,
    isOvertime,
    isUnpaidLeaveToday,
    isNightTime,
    formatNumber,
    formatWorkdayClock,
    COMPANIES,
    WEEKDAY_NOTES,
    BOSS_WEEKDAY_NOTES,
    CHILL_BOSS_WEEKDAY_NOTES,
    BOSS_PRESSURE_MAX,
    PRESSURE_HIGH_THRESHOLD,
    setReceiptCopy,
    updateOfficeReadyGlow,
    checkRetirementMilestone,
    renderReport,
    renderOffice,
    renderInternChip,
    showToast,
  });
  const {
    renderDayTheme,
    renderClock,
    renderDeskCalendar,
    renderDeskProgress,
    renderCoffeeBadge,
    renderCoins,
    renderSignMood,
    renderSleepControls,
    renderRank,
    renderDesktopSidebar,
    scheduleDesktopSidebar,
    renderCompany,
    renderResign,
    renderMute,
    refreshFace,
    renderBossPressure,
    renderAll,
    trapFocus,
  } = Renderer;

  function checkRetirementMilestone(progress) {
    const index = getRetirementMilestoneIndex(progress);
    if (index < retirementMilestone) retirementMilestone = index;
    if (index <= retirementMilestone) return;
    retirementMilestone = index;
    const milestone = RETIREMENT_MILESTONES[index - 1];
    const percent = Math.round(milestone * 100);
    const message =
      percent >= 100
        ? "退休金達標！可以光榮退休了。"
        : percent >= 75
          ? "退休進度 75%：再撐一下，自由就在前面。"
          : percent >= 50
            ? "退休進度 50%：工作室開始像樣了。"
            : "退休進度 25%：第一桶金到手。";
    showToast(message, 3200, 2, { key: "retirement-milestone" });
    dom.resignButton.classList.add("is-milestone");
    safeTimeout("timer", () => dom.resignButton.classList.remove("is-milestone"), 1400);
  }

  function toggleMute() {
    state.muted = !state.muted;
    Sound.setMuted(state.muted);
    renderMute();
    Sound.click();
    showToast(state.muted ? "音效已關閉。" : "音效已開啟。", 1600);
    queueSave();
  }

  function addBossPressure(amount) {
    if (!amount) return;
    const before = bossPressure;
    bossPressure = clamp(bossPressure + amount, 0, BOSS_PRESSURE_MAX);
    renderBossPressure();
    if (!state.coffeeHintSeen && before < 50 && bossPressure >= 50 && !startScreenOpen) {
      state.coffeeHintSeen = true;
      showToast(isFinalCompany() ? "壓力過半了：100% 會強制公休；自動咖啡預設 70% 觸發。" : "壓力過半了：自動咖啡預設 70% 觸發，壓力封頂 100%。", 4200, 2, { key: "coffee-hint" });
      queueSave();
    }
  }

  function addCoins(amount, source = "other") {
    if (isUnpaidLeaveToday()) return 0;
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (!value) return 0;
    state.coins += value;
    state.today.earned += value;
    state.lifetime.earned += value;
    if (isFinalCompany()) state.officeEarned += value;
    if (source === "customer" || source === "offline") {
      state.today.customerEarned += value;
      state.lifetime.customerEarned += value;
    } else if (source === "boss") {
      state.today.bossEarned += value;
      state.lifetime.bossEarned += value;
    }
    renderCoins();
    if (!state.finalWeek.used && isFinalCompany() && getProgressRatio(state.coins, getRetireTarget()) >= FINAL_STRETCH_PROGRESS) {
      maybeStartFinalWeek();
    }
    queueSave();
    return value;
  }

  function spendCoins(amount) {
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (state.coins < value) return false;
    state.coins -= value;
    state.lifetime.spent += value;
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
      safeTimeout("timer", () => heart.remove(), 2800);
    }
  }

  function quoteEmployee() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen) return;
    const quote = pick(getDialogueQuotes());
    showEmployeeBubble(quote);
    announce(`${isFinalCompany() ? "老闆" : "社畜"}說：${quote}`);
    Sound.pat();
    spawnHearts(1);
  }

  function drinkCoffee({ auto = false } = {}) {
    if (bossPressure <= 0 || isForcedResting()) return false;
    if (startScreenOpen || resignBusy || resignOpen || studioOpen || state.retired) return false;
    if (!auto && (companyRuleOpen || reportOpen || collectionOpen || officeOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen)) return false;
    const cooldownLeft = COFFEE_COOLDOWN_MS - (Date.now() - lastCoffeeAt);
    if (cooldownLeft > 0) {
      if (!auto) {
        Sound.error();
        showToast(`咖啡還在沖，${Math.ceil(cooldownLeft / 1000)} 秒後再喝。`, 1800, 1, { key: "coffee-cooldown" });
        dom.coffeeButton.classList.remove("pulse");
        void dom.coffeeButton.offsetWidth;
        dom.coffeeButton.classList.add("pulse");
      }
      return false;
    }
    const cost = getCoffeeCost();
    if (state.coins < cost) {
      if (!auto) {
        Sound.error();
        showToast(`還差 $${formatNumber(cost - state.coins)}，先等金幣自動回收。`, 2600);
        dom.coffeeButton.classList.remove("pulse");
        void dom.coffeeButton.offsetWidth;
        dom.coffeeButton.classList.add("pulse");
      }
      return false;
    }
    if (!spendCoins(cost)) return false;

    lastCoffeeAt = Date.now();
    state.today.coffees += 1;
    if (auto) state.today.autoCoffeeSpend = (state.today.autoCoffeeSpend || 0) + cost;
    state.lifetime.coffees += 1;
    addBossPressure(-getCoffeePressureRelief());
    renderCoffeeBadge();
    Sound.coffee();
    spawnHearts(10, "fire");
    showEmployeeBubble(getCompanyDrink().quote || "這杯下去，今晚的肝就交給公司了。", 3200);
    if (auto) {
      showToast(`自動咖啡：壓力 ≥${state.autoCoffeeThreshold}% 已買 ${getCompanyDrink().name}（-$${formatNumber(cost)}）。`, 2200, 1, { key: "auto-coffee" });
    }
    queueSave();
    return true;
  }

  function maybeAutoCoffee() {
    if (!state.autoCoffeeEnabled || !isLivePlaying() || isForcedResting()) return;
    if (bossPressure < state.autoCoffeeThreshold) return;
    drinkCoffee({ auto: true });
  }

  function startForcedRest() {
    if (!isFinalCompany() || isForcedResting()) return;
    state.forcedRestUntil = Date.now() + FORCED_REST_MS;
    bossPressure = 0;
    pressureWarned = false;
    if (customerTimer) {
      clearSafeTimer(customerTimer);
      customerTimer = null;
    }
    if (customerLeaveTimer) {
      clearSafeTimer(customerLeaveTimer);
      customerLeaveTimer = null;
    }
    if (activeCustomer) {
      dom.customerLayer.innerHTML = "";
      activeCustomer = null;
    }
    renderBossPressure();
    renderQueueChip();
    showToast(`壓力爆表：強制公休 ${FORCED_REST_MS / 1000} 秒，金幣暫停、壓力歸零。待處理公文仍可處理。`, 4200, 3, { key: "forced-rest" });
    announce("壓力爆表，強制公休，金幣暫停，壓力歸零。");
    Sound.bossBad({ caught: true });
    queueSave();
  }

  function updatePressure(dtSeconds) {
    if (!isLivePlaying() || isForcedResting()) return;
    if (dtSeconds <= 0) return;
    const pressureBefore = bossPressure;
    bossPressure = clamp(bossPressure + getPressureGainPerSecond() * dtSeconds, 0, BOSS_PRESSURE_MAX);
    if (!state.coffeeHintSeen && pressureBefore < 50 && bossPressure >= 50 && !startScreenOpen) {
      state.coffeeHintSeen = true;
      showToast(isFinalCompany() ? "壓力過半了：金幣掉落變慢，100% 會強制公休；自動咖啡預設 70% 觸發。" : "壓力過半了：金幣掉落變慢；自動咖啡預設 70% 觸發。", 4200, 2, { key: "coffee-hint" });
      queueSave();
    }
    if (bossPressure >= BOSS_PRESSURE_MAX && isFinalCompany()) {
      startForcedRest();
      return;
    }
    renderBossPressure();
    maybeAutoCoffee();
  }

  function tick() {
    renderClock();
    const now = Date.now();
    const dtSeconds = clamp((now - lastTickAt) / 1000, 0, 2);
    lastTickAt = now;

    if (isForcedResting(now)) {
      renderBossPressure();
    } else if (state.forcedRestUntil && state.forcedRestUntil <= now) {
      state.forcedRestUntil = 0;
      showToast("強制公休結束，金幣恢復。", 2600, 2, { key: "forced-rest-end" });
      renderBossPressure();
      scheduleCustomer(600);
      queueSave();
    }
    if (state.delayedCost && !getActiveDelayedCost(state.delayedCost, now)) {
      const expiredLabel = state.delayedCost.label;
      state.delayedCost = null;
      showToast(`延遲代價結束：${expiredLabel} 已解除。`, 2600, 1, { key: "delayed-cost-end" });
      renderCoffeeBadge();
      queueSave();
    }
    updatePressure(dtSeconds);
    accrueCoinIncome(dtSeconds);
    maybeScheduleFinalExtraBoss();
    maybeScheduleFinalBonusBoss();
    maybeScheduleFinalFinale();
    maybeStartFinalWeek();
    renderAftermathLedger();
    maybeAssistantAutoProcess(now);
    renderInternChip();
    renderQueueChip();

    tickCount += 1;
    if (tickCount % 6 === 0) queueSave();
  }

  function setupAudioUnlock() {
    const unlock = () => {
      Sound.init();
      Sound.setMuted(state.muted);
    };
    bind(document, "pointerdown", unlock, "audio-unlock", { capture: true });
    bind(document, "keydown", unlock, "audio-unlock", { capture: true });
  }

  function scheduleCustomer(delay) {
    if (customerTimer) clearSafeTimer(customerTimer);
    customerTimer = safeTimeout("timer", () => {
      customerTimer = null;
      bringCustomer();
    }, delay);
  }

  function bringCustomer() {
    if (!isLivePlaying() || isForcedResting()) {
      scheduleCustomer(1800);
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
    element.setAttribute("aria-hidden", "true");
    element.innerHTML = `
      <div class="customer-bubble"><strong>${customer.name}</strong>${pick(customer.quotes)}</div>
      <div class="customer-figure" style="--tone:${customer.tone}">
        <div class="customer-avatar">${emojiMarkup(customer.emoji, "avatar-emoji")}</div>
        <span class="customer-name">${customer.name}</span>
      </div>`;
    dom.customerLayer.appendChild(element);
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add("in")));
    dropAccruedCoins();

    Sound.customer();
    if (isNew) {
      Sound.unlock();
      showToast(`圖鑑解鎖：${customer.name}`, 2400, 1);
    }
    queueSave();

    customerLeaveTimer = safeTimeout("timer", leaveCustomer, VISITOR_STAY_MS);
  }

  function leaveCustomer() {
    if (!activeCustomer) return;
    const element = dom.customerLayer.querySelector(".customer");
    if (element) {
      element.classList.remove("in");
      element.classList.add("out");
      safeTimeout("timer", () => element.remove(), 780);
    }
    activeCustomer = null;
    scheduleCustomer(getCompanyRuleCustomerDelay());
    queueSave();
  }

  function accrueCoinIncome(dtSeconds) {
    if (!isLivePlaying() || isForcedResting() || dtSeconds <= 0) return;
    coinAccrualMs = Math.min(COIN_ACCRUAL_CAP_MS, coinAccrualMs + dtSeconds * 1000);
  }

  function dropAccruedCoins() {
    if (!isLivePlaying() || isForcedResting()) return 0;
    const interval = getCoinSpawnIntervalMs();
    const count = Math.floor(coinAccrualMs / interval);
    if (count < 1) return 0;
    coinAccrualMs -= count * interval;
    spawnCoins(count, { nearCustomer: true });
    return count;
  }

  function spawnCoin({ nearCustomer = false } = {}) {
    if (!isLivePlaying() || isForcedResting()) return null;
    const value = getIncome(1, "customer");
    const coin = document.createElement("button");
    coin.type = "button";
    coin.className = "coin";
    coin.tabIndex = -1;
    coin.dataset.value = String(value);
    coin.dataset.company = String(activeCompanyIndex);
    coin.style.left = `${nearCustomer ? rand(58, 86) : rand(0, 86)}%`;
    coin.style.bottom = `${rand(0, 6)}px`;
    coin.textContent = `$${value}`;
    coin.setAttribute("aria-label", `收取 $${value} ${getMoneyLabel()}（點一枚撿一枚，滿 ${MAX_COINS} 枚自動全撿）`);
    bind(coin, "click", () => collectCoin(coin), "coin");
    bind(coin, "keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") collectCoin(coin);
    }, "coin");
    dom.coinLayer.appendChild(coin);
    const deskCount = dom.coinLayer.querySelectorAll('.coin:not([data-collected="1"])').length;
    if (shouldAutoCollectCoins(deskCount, MAX_COINS)) {
      autoCollectCount += 1;
      collectAllCoins("auto");
    }
    return coin;
  }

  function spawnCoins(count, options = {}) {
    const spawned = [];
    for (let i = 0; i < count; i += 1) {
      const coin = spawnCoin(options);
      if (coin) spawned.push(coin);
    }
    return spawned;
  }

  function collectCoin(element, { silent = false } = {}) {
    if (!element || element.dataset.collected === "1") return 0;
    element.dataset.collected = "1";
    const value = Math.max(1, toNumber(element.dataset.value));
    addCoins(value, "customer");
    if (!silent) {
      Sound.coin();
      const rect = element.getBoundingClientRect();
      floatText(`+$${formatNumber(value)}`, rect.left + rect.width / 2, rect.top);
    }
    flyCoin(element);
    element.classList.add("collected");
    safeTimeout("timer", () => element.remove(), 300);
    return value;
  }

  function collectAllCoins(source = "auto") {
    const coins = [...dom.coinLayer.querySelectorAll('.coin:not([data-collected="1"])')];
    if (!coins.length) return 0;
    let total = 0;
    for (const coin of coins) total += collectCoin(coin, { silent: true });
    if (total > 0) {
      Sound.coin();
      const rect = dom.wallet.getBoundingClientRect();
      const label = source === "auto"
        ? `自動回收 +$${formatNumber(total)}`
        : `+$${formatNumber(total)}`;
      floatText(label, rect.left + rect.width / 2, rect.top - 8);
    }
    return total;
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
    safeTimeout("timer", () => coin.remove(), 760);
  }

  function floatText(text, x, y) {
    const element = document.createElement("span");
    element.className = "float-text";
    element.textContent = text;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    document.body.appendChild(element);
    safeTimeout("timer", () => element.remove(), 900);
  }

  function openReport() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    modalReturnFocus = document.activeElement;
    reportOpen = true;
    renderReport();
    dom.reportModal.hidden = false;
    const body = dom.reportModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    if (dom.receiptPreview) dom.receiptPreview.scrollTop = 0;
    Sound.click();
    dom.reportClose.focus();
  }

  function openRuleFromReport() {
    const index = activeCompanyIndex;
    if (reportOpen) closeReport();
    safeTimeout("timer", () => openCompanyRuleModal(index, true), 0);
  }

  function closeReport() {
    if (!reportOpen) return;
    reportOpen = false;
    dom.reportModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function getOfficeUpgradeState() {
    if (!isFinalCompany()) return null;
    const current = getOfficeLevelInfo();
    const next = OFFICE_LEVELS[current.level] || null;
    if (!next) return null;
    const revenueGap = Math.max(0, next.revenue - state.officeEarned);
    const coinGap = Math.max(0, next.cost - state.coins);
    return {
      current,
      next,
      revenueGap,
      coinGap,
      canUpgrade: revenueGap === 0 && coinGap === 0,
    };
  }

  function showOfficeUpgradeHint(upgrade) {
    if (state.officeUpgradeHintSeen || !upgrade?.canUpgrade || upgrade.current.level !== 1) return;
    state.officeUpgradeHintSeen = true;
    const nextTarget = Math.max(0, RETIRE_THRESHOLD - (upgrade.next.retireDiscount || 0));
    const saving = Math.max(0, getRetireTarget() - nextTarget);
    dom.officeButton.classList.add("is-hinting");
    safeTimeout("timer", () => dom.officeButton.classList.remove("is-hinting"), 6200);
    showToast(`辦公室可升級：退休目標 -$${formatNumber(saving)}（點右上角沙發）`, 5200, 2);
    queueSave();
  }

  function updateOfficeReadyGlow() {
    const upgrade = getOfficeUpgradeState();
    const ready = Boolean(upgrade?.canUpgrade);
    dom.officeButton.classList.toggle("is-upgrade-ready", ready);
    if (ready) showOfficeUpgradeHint(upgrade);
    if (!isFinalCompany()) return;
    const current = upgrade?.current || getOfficeLevelInfo();
    dom.officeButton.title = `裝潢辦公室：Lv${current.level} ${current.name}${ready ? "（可升級）" : ""}`;
    dom.officeButton.setAttribute("aria-label", `裝潢辦公室：Lv${current.level} ${current.name}${ready ? "，可升級" : ""}`);
  }

  function renderOffice() {
    const current = getOfficeLevelInfo();
    const next = OFFICE_LEVELS[current.level] || null;
    dom.officeButton.hidden = !isFinalCompany();
    if (!isFinalCompany()) {
      dom.phone.classList.remove("office-level-1", "office-level-2", "office-level-3");
      updateOfficeReadyGlow();
      return;
    }
    updateOfficeReadyGlow();
    for (const level of OFFICE_LEVELS) dom.phone.classList.toggle(`office-level-${level.level}`, level.level === current.level);
    const currentTarget = getRetireTarget();
    dom.officeCurrent.textContent = `Lv${current.level} ${current.name}`;
    dom.officeCurrentTheme.textContent = current.theme;
    dom.officeRetireDiscount.textContent = current.retireDiscount ? `-$${formatNumber(current.retireDiscount)}` : "無";
    dom.officeRetireTarget.textContent = `$${formatNumber(currentTarget)}`;
    dom.officeRevenue.textContent = `$${formatNumber(state.officeEarned)}`;
    const progress = getProgressRatio(state.coins, currentTarget);
    const percent = Math.round(progress * 100);
    dom.officeProgress.textContent = `${percent}%`;
    dom.officeProgressFill.style.width = `${percent}%`;
    dom.officeProgressBar.setAttribute("aria-valuenow", String(percent));
    const nextMilestone = RETIREMENT_MILESTONES.find((milestone) => progress < milestone);
    dom.officeMilestone.textContent = nextMilestone
      ? `下一個里程碑：${Math.round(nextMilestone * 100)}%`
      : "已達退休目標";
    dom.officeNextDetails.hidden = !next;
    dom.officeMax.hidden = Boolean(next);
    dom.officeFooter.hidden = !next;
    if (!next) {
      dom.officeNextBlockTitle.textContent = "退休效益";
      dom.officeMax.textContent = `已達最高等級 Lv${current.level}。目前退休門檻 $${formatNumber(currentTarget)}。`;
      dom.officeBlocked.hidden = true;
      return;
    }
    dom.officeNextBlockTitle.textContent = "升級預覽";
    const nextTarget = Math.max(0, RETIRE_THRESHOLD - (next.retireDiscount || 0));
    const saving = Math.max(0, currentTarget - nextTarget);
    dom.officeNextName.textContent = `Lv${next.level}`;
    dom.officeNextTheme.textContent = next.name;
    dom.officeNextThemeDetail.textContent = next.theme;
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

  function assistantConfig() {
    // 選了拔掉 AI，E 公司的 AI 助手就真的停用。
    if (isFinalCompany() && state.story.flags.ai === "unplug") return null;
    return getAssistantConfig(activeCompanyIndex, INTERN_UNLOCK_COMPANY_INDEX, COMPANIES.length);
  }

  // 助手只碰一般公文：故事線、finale、里程碑、退休收尾都不自動處理，
  // 玩家正在看的那件也不搶。爛攤子本身不由助手結算，但不擋一般公文
  // （E 公司幾乎每次結算都產生爛攤子，擋住等於 AI 只能處理一件）。
  function assistantScenarioFor(entry) {
    const base = findBossScenarioById(entry.id);
    if (!base) return null;
    const scenario = applyBossVariant(base, entry.variantIndex);
    if (scenario.arc || scenario.finale || scenario.milestone || scenario.id === TUTORIAL_BOSS_SCENARIO.id) return null;
    return scenario;
  }

  function isAssistantEligibleEntry(entry) {
    if (retireStoryPending) return false;
    if (bossOpen && activeBossScenario?.id === entry.id) return false;
    return Boolean(assistantScenarioFor(entry));
  }

  function maybeAssistantAutoProcess(now = Date.now()) {
    const config = assistantConfig();
    if (!config || !state.assistantAutoEnabled) return null;
    if (!isLivePlaying() || isForcedResting(now) || isAutomationPaused()) return null;
    if (now < assistantCooldownUntil) return null;
    pruneBossQueue();
    const entry = pickAssistantQueueEntry(state.bossQueue, now, config.waitMs, isAssistantEligibleEntry);
    if (!entry) return null;
    const scenario = assistantScenarioFor(entry);
    if (!scenario) return null;
    state.bossQueue = state.bossQueue.filter((item) => item.id !== entry.id);
    const result = settleBossScenario(scenario, "excel", { assistant: true });
    assistantCooldownUntil = now + config.cooldownMs;
    const reward = result?.reward || 0;
    const first = !state.assistantAutoHintSeen;
    state.assistantAutoHintSeen = true;
    showToast(
      `${config.name}處理了《${scenario.title}》+$${formatNumber(reward)}（助手處理，獎勵 5 折）${first ? "，不想讓他處理可在下方關閉" : ""}`,
      3600,
      2,
      { key: "assistant-auto" },
    );
    announce(`${config.name}處理了公文：${scenario.title}，+$${formatNumber(reward)}。`);
    syncBossQueueIndex();
    renderQueueChip();
    renderInternChip();
    queueSave();
    return { id: scenario.id, title: scenario.title, reward, name: config.name };
  }

  function renderAssistantSettings() {
    if (!dom.autoChip) return;
    dom.autoChip.setAttribute("aria-pressed", String(state.assistantAutoEnabled));
  }

  function renderInternChip() {
    const config = assistantConfig();
    dom.autoChip.hidden = !config;
    renderAssistantSettings();
    if (!config) return;
    const { name } = config;
    let text = state.assistantAutoEnabled ? `${name} 待命` : `${name} 關閉`;
    if (state.assistantAutoEnabled) {
      const due = assistantDueAt(state.bossQueue, config.waitMs, assistantCooldownUntil, isAssistantEligibleEntry);
      if (due != null) {
        const seconds = Math.ceil((due - Date.now()) / 1000);
        if (seconds > 0) text = `${name} · ${seconds}s`;
      }
    }
    dom.autoChipFull.textContent = text;
    dom.autoChipShort.textContent = text;
    dom.autoChip.classList.toggle("is-off", !state.assistantAutoEnabled);
    const label = state.assistantAutoEnabled
      ? `${name}會自動以穩健方式處理擱置超過 ${config.waitMs / 1000} 秒的一般公文（獎勵 5 折，冷卻 ${config.cooldownMs / 1000} 秒），點擊關閉`
      : `${name}處理公文已關閉，點擊開啟`;
    dom.autoChip.title = label;
    dom.autoChip.setAttribute("aria-label", label);
  }

  function renderQueueChip() {
    if (!dom.queueButton) return;
    const count = state.bossQueue.length;
    dom.queueCount.textContent = `${count}/${EVENT_QUEUE_MAX}`;
    dom.queueButton.classList.toggle("has-queue", count > 0);
    dom.queueButton.classList.toggle("is-full", count >= EVENT_QUEUE_MAX);
    dom.queueButton.disabled = count === 0 || bossOpen || startScreenOpen;
    const label = count
      ? `待處理公文 ${count} 件，點開逐件處理`
      : "待處理公文 0 件";
    dom.queueButton.setAttribute("aria-label", label);
    dom.queueButton.title = count >= EVENT_QUEUE_MAX
      ? "佇列已滿：新事件會直接以錯過結算，壓力 +5"
      : "待處理公文：處理期間金幣照常生成";
    if (dom.deskFileStack) dom.deskFileStack.dataset.queue = String(count);
  }

  function renderAutoCoffeeSettings() {
    if (dom.autoCoffeeToggle) {
      dom.autoCoffeeToggle.textContent = state.autoCoffeeEnabled ? "開" : "關";
      dom.autoCoffeeToggle.setAttribute("aria-pressed", String(state.autoCoffeeEnabled));
      dom.autoCoffeeToggle.classList.toggle("is-off", !state.autoCoffeeEnabled);
    }
    if (dom.autoCoffeeThreshold) {
      dom.autoCoffeeThreshold.value = String(state.autoCoffeeThreshold);
      dom.autoCoffeeThreshold.disabled = !state.autoCoffeeEnabled;
    }
  }

  function openOffice() {
    if (!isFinalCompany() || resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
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
    const message = `辦公室升級：Lv${next.level} ${next.name}，退休門檻 $${formatNumber(targetBefore)} ➔ $${formatNumber(targetAfter)}。`;
    showToast(message, 3200, 3, { key: "office-upgrade", replace: true });
    announce(message);
    queueSave();
  }

  function drinkIconMarkup(drink) {
    return `<img class="report-item-svg" src="assets/drinks/${drink.icon}" alt="" aria-hidden="true" loading="eager" decoding="async">`;
  }

  function renderReport() {
    const company = getCompany(activeCompanyIndex);
    const bossHandled = state.today.bossDodged + state.today.bossStared;
    const servedLabel = isFinalCompany() ? "員工來訪" : "雷包來訪";
    const cumulativeValue = isFinalCompany() ? state.officeEarned : state.lifetime.earned;
    const cumulativeLabel = isFinalCompany() ? "累計營收" : "累計賠償";
    // 統計只留單一累計金額；今日累計/底薪/日常干擾已移除。
    // 順序：1 累計賠償 2 來訪 3 公文（已處理/爛攤子） 4 離職（光榮/裸辭）
    // 最終公司沒有離職格，公文格橫跨整列。
    const openAftermath = state.bossAftermath ? 1 : 0;
    const pairCard = (label, rows, className) =>
      `<div class="stat-card ${className}"><span class="stat-label">${label}</span><div class="stat-rows">${rows
        .map(
          ([rowLabel, value, unit]) =>
            `<div class="stat-row"><span class="stat-row-label">${rowLabel}</span><strong class="stat-row-value">${value}${unit ? `<small>${unit}</small>` : ""}</strong></div>`,
        )
        .join("")}</div></div>`;
    const stats = [
      `<div class="stat-card stat-card-lifetime"><span class="stat-label">${cumulativeLabel}</span><strong class="stat-value">$${formatNumber(cumulativeValue)}<small>元</small></strong></div>`,
      `<div class="stat-card stat-card-visits"><span class="stat-label">${servedLabel}</span><strong class="stat-value">${formatNumber(state.today.served)}<small>人次</small></strong></div>`,
      pairCard(
        "公文",
        [
          ["已處理", formatNumber(bossHandled), ""],
          ["爛攤子", formatNumber(openAftermath), ""],
        ],
        isFinalCompany() ? "stat-card-docs stat-card-wide" : "stat-card-docs",
      ),
    ];
    if (!isFinalCompany()) {
      stats.push(
        pairCard(
          "離職",
          [
            ["光榮", formatNumber(state.resignCount), "次"],
            ["裸辭", formatNumber(state.rageQuitCount), "次"],
          ],
          "stat-card-leave",
        ),
      );
    }

    dom.reportStats.innerHTML = stats.join("");

    if (dom.reportItems) {
      const drink = getCompanyDrink();
      dom.reportItems.innerHTML =
        `<span class="report-item" title="${drink.name}" aria-label="${drink.name} ${formatNumber(state.today.coffees)} 杯"><span class="report-item-icon" aria-hidden="true">${drinkIconMarkup(drink)}</span><strong>${formatNumber(state.today.coffees)}</strong><small>杯</small></span>`;
    }

    const reportName = isFinalCompany() ? "營運明細" : "生存明細";
    if (dom.reportTitle) dom.reportTitle.textContent = reportName;
    if (dom.desktopSidebar) dom.desktopSidebar.setAttribute("aria-label", reportName);
    if (dom.reportButtonLabel) dom.reportButtonLabel.textContent = reportName;
    if (dom.deskReportButton) {
      dom.deskReportButton.setAttribute("aria-label", `開啟${reportName}`);
      dom.deskReportButton.title = `開啟${reportName}`;
    }
    if (dom.receiptTitle) dom.receiptTitle.textContent = getReceiptTitle();
    if (dom.desktopReceiptTitle) dom.desktopReceiptTitle.textContent = getReceiptTitle();
    if (dom.makeReceiptButton) dom.makeReceiptButton.textContent = getReceiptButtonLabel();
    if (dom.desktopMakeReceiptButton) dom.desktopMakeReceiptButton.textContent = getReceiptButtonLabel();
    if (dom.reportCompany) dom.reportCompany.textContent = `${company.short} · ${company.name}`;
    const hasRule = Boolean(getCompanyRule(activeCompanyIndex));
    if (dom.reportRuleButton) dom.reportRuleButton.hidden = !hasRule;
    if (dom.desktopReportRuleButton) dom.desktopReportRuleButton.hidden = !hasRule;
    if (dom.reportDayNote) {
      const baseIncome = getBaseIncomePerSecond();
      const eventCoefficient = getCurrentEventCoefficient();
      const pressureMultiplier = isForcedResting() ? 0 : getPressureIncomeMultiplier(bossPressure);
      const placementIncome = baseIncome * pressureMultiplier;
      const delayedCost = getActiveDelayedCost(state.delayedCost);
      const eventDelayedMultiplier = getDelayedCostMultiplier(state.delayedCost, "event_reward");
      const eventDelayedFactor = eventDelayedMultiplier !== 1
        ? ` × ${eventDelayedMultiplier.toFixed(2)} (延遲代價)`
        : "";
      const delayedRow = delayedCost
        ? `<div class="report-note-row report-note-delayed">
            <span class="report-note-label">延遲代價</span>
            <span class="report-note-value">${delayedCost.label}（${formatDelayedCostRemaining(delayedCost.until)}）</span>
          </div>`
        : "";
      dom.reportDayNote.innerHTML = `
        <div class="report-note-row report-note-auto-coffee">
          <span class="report-note-label">自動咖啡花費</span>
          <span class="report-note-value">今日 $${formatNumber(state.today.autoCoffeeSpend || 0)}</span>
        </div>
        <div class="report-note-row report-note-income">
          <span class="report-note-label">收入來源</span>
          <span class="report-note-value">$${getCompanyBaseIncome().toFixed(2)} (公司) × ${getStanceTier().toFixed(2)} (立場) × ${pressureMultiplier.toFixed(2)} (壓力 ${Math.round(bossPressure)}%) = $${placementIncome.toFixed(2)}/s</span>
        </div>
        <div class="report-note-row report-note-income">
          <span class="report-note-label">事件計算</span>
          <span class="report-note-value">$${baseIncome.toFixed(2)}/s (基礎收入) × ${eventCoefficient.toFixed(2)} (事件係數)${eventDelayedFactor} = $${(baseIncome * eventCoefficient * eventDelayedMultiplier).toFixed(2)}/s (事件基準)</span>
        </div>${delayedRow}`;
    }
  }

  function openCollection() {
    if (resignBusy || companyRuleOpen || collectionOpen || reportOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || bossOpen || !dom.resignScene.hidden) return;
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
    if (collectionDetailOpen) {
      collectionDetailOpen = false;
      dom.collectionDetailModal.hidden = true;
      collectionDetailReturnFocus = null;
    }
    collectionOpen = false;
    dom.collectionModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function openCollectionDetail(card) {
    if (!card || !collectionOpen) return;
    const parts = String(card.dataset.detail || "").split("｜").filter(Boolean);
    if (!parts.length) return;
    collectionDetailReturnFocus = card;
    collectionDetailOpen = true;
    hideDetail();
    dom.collectionDetailTitle.textContent = parts[0];
    dom.collectionDetailBody.replaceChildren(...parts.slice(1).map((part) => {
      const line = document.createElement("p");
      line.className = "collection-detail-line";
      line.textContent = part;
      return line;
    }));
    dom.collectionDetailModal.hidden = false;
    Sound.click();
    dom.collectionDetailClose.focus();
  }

  function closeCollectionDetail() {
    if (!collectionDetailOpen) return;
    collectionDetailOpen = false;
    dom.collectionDetailModal.hidden = true;
    Sound.click();
    if (collectionDetailReturnFocus && typeof collectionDetailReturnFocus.focus === "function") {
      collectionDetailReturnFocus.focus();
    }
    collectionDetailReturnFocus = null;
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

  function retirementTitleIconMarkup(title) {
    const icons = {
      "體制內模範生": '<path d="M6 4h12v16l-3-2-3 2-3-2-3 2V4Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
      "口嫌體正直社畜": '<path d="M4 5h16v11H8l-4 3V5Z"/><path d="M8 9h8M8 12h5"/>',
      "精緻利己主義者": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M16 15h0"/>',
      "職場整頓大師": '<path d="M12 3c1.5 4.5-2.5 5.5-2.5 9A2.5 2.5 0 0 0 12 14.5c1.7 0 3-1.3 3-3 0-1.2-.5-2.2-1.2-3.1 3.1 1.1 5.2 4 5.2 7.1A7 7 0 0 1 5 15.5c0-4.8 3.2-7.8 7-12.5Z"/>',
      "共同經營": '<path d="M7 7h10a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z"/><path d="M8 7V5a4 4 0 0 1 8 0v2M9 17v2M15 17v2"/>',
    };
    return `<span class="ending-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${icons[title] || icons["體制內模範生"]}</svg></span>`;
  }

  function renderCollection() {
    const finalCompany = isFinalCompany();
    const studioEmployees = getStudioEmployees();
    const formerColleagues = COLLEAGUES.filter((visitor) => !isStudioEmployee(visitor));
    const collectionVisitors = finalCompany ? COLLEAGUES : formerColleagues;
    const groups = finalCompany
      ? [
          { label: "工作室員工", visitors: studioEmployees, noun: "員工", visitLabel: "來訪" },
          { label: "前公司雷包", visitors: formerColleagues, noun: "雷包", visitLabel: "受害" },
        ]
      : [{ label: "", visitors: collectionVisitors, noun: "雷包", visitLabel: "受害" }];
    const countUnlocked = (visitors) => visitors.filter((customer) => state.unlocked[customer.id]).length;
    const unlockedCustomers = countUnlocked(collectionVisitors);
    const seenCompanies = COMPANIES.filter((_, index) => (state.companyVisits[index] || 0) > 0).length;
    const seenRanks = RANKS.filter((_, index) => state.rankSeen[index]).length;
    const seenEndings = RETIREMENT_TITLE_ORDER.filter((title) => meta.endingsSeen[title]).length;
    const currentRankIndex = Math.min(state.resignCount, RANKS.length - 1);
    const customerNoun = finalCompany ? "員工／雷包" : "雷包";

    dom.collectionCustomerTabLabel.textContent = customerNoun;
    dom.collectionCustomerTitle.textContent = `${customerNoun}圖鑑`;
    const progressItems = finalCompany
      ? [
          `員工 ${countUnlocked(studioEmployees)} / ${studioEmployees.length}`,
          `前公司雷包 ${countUnlocked(formerColleagues)} / ${formerColleagues.length}`,
          `公司 ${seenCompanies} / ${COMPANIES.length}`,
          `職稱 ${seenRanks} / ${RANKS.length}`,
          `退休 ${seenEndings} / ${RETIREMENT_TITLE_ORDER.length}`,
        ]
      : [
          `${customerNoun} ${unlockedCustomers} / ${collectionVisitors.length}`,
          `公司 ${seenCompanies} / ${COMPANIES.length}`,
          `職稱 ${seenRanks} / ${RANKS.length}`,
          `退休 ${seenEndings} / ${RETIREMENT_TITLE_ORDER.length}`,
        ];
    dom.collectionProgress.innerHTML = progressItems.map((item) => `<span>${item}</span>`).join("");
    dom.collectionCustomerTabCount.textContent = `${unlockedCustomers}/${collectionVisitors.length}`;
    dom.collectionCompanyTabCount.textContent = `${seenCompanies}/${COMPANIES.length}`;
    dom.collectionRankTabCount.textContent = `${seenRanks}/${RANKS.length}`;
    dom.collectionEndingTabCount.textContent = `${seenEndings}/${RETIREMENT_TITLE_ORDER.length}`;
    dom.collectionCustomerCount.textContent = `${unlockedCustomers} / ${collectionVisitors.length}`;
    dom.collectionCompanyCount.textContent = `${seenCompanies} / ${COMPANIES.length}`;
    dom.collectionRankCount.textContent = `${seenRanks} / ${RANKS.length}`;
    dom.collectionEndingCount.textContent = `${seenEndings} / ${RETIREMENT_TITLE_ORDER.length}`;

    dom.collectionCustomerGrid.innerHTML = groups.map((group) => {
      const heading = finalCompany
        ? `<div class="collection-group-head"><strong>${group.label}</strong><span>${countUnlocked(group.visitors)} / ${group.visitors.length}</span></div>`
        : "";
      return heading + group.visitors.map((customer) => {
        if (!state.unlocked[customer.id]) {
          return `<article class="customer-card collection-card locked" tabindex="0" role="button" aria-haspopup="dialog" data-detail="？？？｜還沒遇見的職場${group.noun}。繼續上班，總會遇到。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div></article>`;
        }
        const visits = state.visits[customer.id] || 0;
        const quotes = Array.isArray(customer.quotes) ? customer.quotes.filter(Boolean) : [];
        const quote = quotes.length
          ? quotes[[...customer.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % quotes.length]
          : "";
        return `<article class="customer-card collection-card" tabindex="0" role="button" aria-haspopup="dialog" data-detail="${escapeAttr(`${customer.name}｜${customer.title}｜${customer.desc}${quote ? `｜「${quote}」` : ""}｜${group.visitLabel} ${formatNumber(visits)} 次`)}"><div class="customer-card-top">${emojiMarkup(customer.emoji, "customer-card-emoji")}<span class="customer-card-name">${customer.name}</span></div></article>`;
      }).join("");
    }).join("");

    dom.collectionCompanyGrid.innerHTML = COMPANIES.map((company, index) => {
      const visits = state.companyVisits[index] || 0;
      if (!visits) {
        return `<article class="customer-card collection-card locked" tabindex="0" role="button" aria-haspopup="dialog" data-detail="？？？｜還沒入職的公司。換幾次工作，總會輪到。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div></article>`;
      }
      const current = index === activeCompanyIndex;
      const display = index === COMPANIES.length - 1 ? getCompany(index) : company;
      const stance = index === COMPANIES.length - 1 ? getCompanyStance(index) : null;
      const motto = stance?.motto || display.motto;
      const kpi = stance?.kpi || display.kpi;
      const stanceText = stance ? ` · ${stance.title}` : "";
      const rule = getCompanyRule(index);
      const ruleText = rule ? ` · ${rule.label}` : "";
      return `<article class="customer-card collection-card company-card${current ? " is-current" : ""}" tabindex="0" data-detail="${escapeAttr(`${display.short} · ${display.name}｜${motto} · ${kpi}${stanceText}${ruleText}${rule ? `｜${rule.desc}` : ""}｜${current ? "目前任職 · " : ""}報到 ${formatNumber(visits)} 次`)}"><div class="customer-card-top">${emojiMarkup("🏢", "customer-card-emoji")}<span class="customer-card-name">${display.short} · ${display.name}</span></div></article>`;
    }).join("");

    const finalStanceId = getCompanyStance(COMPANIES.length - 1)?.id || "";
    dom.collectionRankGrid.innerHTML = RANKS.map((rank, index) => {
      if (!state.rankSeen[index]) {
        return `<article class="customer-card collection-card locked" tabindex="0" role="button" aria-haspopup="dialog" data-detail="？？？｜還沒解鎖的職稱。再離職幾次，就會看見。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div></article>`;
      }
      const displayRank = index === RANKS.length - 1 && finalStanceId
        ? getRank(index, finalStanceId)
        : rank;
      return `<article class="customer-card collection-card rank-card${index === currentRankIndex ? " is-current" : ""}" tabindex="0" data-detail="${escapeAttr(`${displayRank.title}｜${displayRank.comment}｜${index === currentRankIndex ? "目前職稱" : "已解鎖"}`)}"><div class="customer-card-top">${emojiMarkup("🏷️", "customer-card-emoji")}<span class="customer-card-name">${displayRank.title}</span></div></article>`;
    }).join("");

    dom.collectionEndingGrid.innerHTML = RETIREMENT_TITLE_ORDER.map((title) => {
      if (!meta.endingsSeen[title]) {
        return `<article class="customer-card collection-card locked" tabindex="0" role="button" aria-haspopup="dialog" data-detail="？？？｜還沒解鎖的退休稱號。走完一輪，才知道自己變成誰。"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div></article>`;
      }
      const quote = RETIREMENT_TITLE_QUOTES[title] || "";
      const condition = RETIREMENT_TITLE_CONDITIONS[title] || "";
      return `<article class="customer-card collection-card ending-card" tabindex="0" role="button" aria-haspopup="dialog" data-detail="${escapeAttr(`${title}｜${condition}｜${quote}`)}"><div class="customer-card-top">${retirementTitleIconMarkup(title)}<span class="customer-card-name">${title}</span></div></article>`;
    }).join("");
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

  function stopLiveEvents({ clearCoins = false } = {}) {
    if (bossTimer) {
      clearSafeTimer(bossTimer);
      bossTimer = null;
    }
    cancelBoss();
    if (clearCoins) clearCoinEffects();
    if (customerTimer) {
      clearSafeTimer(customerTimer);
      customerTimer = null;
    }
    if (activeCustomer) {
      clearSafeTimer(customerLeaveTimer);
      customerLeaveTimer = null;
      dom.customerLayer.innerHTML = "";
      activeCustomer = null;
    }
  }

  function startLiveLoops({ firstEventDelay = null, primeCoins = false } = {}) {
    if (primeCoins) coinAccrualMs = Math.max(coinAccrualMs, getCoinSpawnIntervalMs());
    scheduleCustomer(1600);
    const bossSeen = state.lifetime.bossDodged + state.lifetime.bossStared + state.lifetime.bossCaught;
    const delay = firstEventDelay ?? (bossSeen === 0 && state.bossQueue.length === 0
      ? Math.max(getCompanyRuleBossDelay(), FIRST_BOSS_MIN_MS)
      : getCompanyRuleBossDelay());
    scheduleBossGeneration(delay);
    renderQueueChip();
    renderAutoCoffeeSettings();
  }

  function renderStartScreen() {
    const hasSave = hadSaveOnLoad || hasStartedThisSession;
    const company = getCompany(activeCompanyIndex);
    const rank = getActiveRank();
    dom.startScreen.dataset.mode = hasSave ? "resume" : "new";
    dom.startButton.textContent = hasSave ? "繼續上班" : "開始上班";
    dom.startCompany.textContent = `${company.short} · ${company.name}`;
    dom.startRank.textContent = rank.title;
    if (dom.startProgress) {
      const target = isFinalCompany() ? getRetireTarget() : getResignThreshold(state.resignCount);
      dom.startProgress.textContent = `第 ${activeCompanyIndex + 1}/${COMPANIES.length} 家 · 目標 $${formatNumber(target)}`;
    }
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

  function goHome() {
    if (startScreenOpen) return;
    if (hasBlockingModal()) {
      showToast("先關閉目前視窗，再回首頁。", 2200);
      return;
    }
    persist();
    openStartScreen();
    Sound.click();
  }

  function returnHomeAfterAway() {
    if (state.retired || pendingResign || startScreenOpen) return;
    persist();
    if (hasBlockingModal()) {
      window.location.reload();
      return;
    }
    stopLiveEvents();
    openStartScreen();
    showToast(`離開超過 ${Math.round(AWAY_HOME_MS / 60000)} 分鐘，已回首頁。`, 3200, 2, { key: "away-home" });
  }

  function enterGameFromStart() {
    if (!startScreenOpen) return;
    const firstSession = !hasStartedThisSession;
    hasStartedThisSession = true;
    startScreenOpen = false;
    setGameInert(false);
    dom.startScreen.hidden = true;
    startPacingRun();
    renderAll();
    refreshFace();
    lastTickAt = Date.now();
    Sound.click();
    if (state.pendingResign && !pendingResign) {
      const saved = state.pendingResign;
      pendingResign = {
        ...saved,
        rank: getActiveRank(saved.type === "glory" ? Math.max(0, saved.resignCount - 1) : saved.resignCount),
        companyBefore: getCompany(saved.companyIndex),
      };
      resignBusy = true;
      isFree = true;
      openCertificate();
      return;
    }
    if (saveCompanyCorrected) {
      showToast("存檔公司進度不一致，已回到目前可進入的公司。", 3600, 2, { key: "save-corrected" });
    }
    startLiveLoops({ primeCoins: firstSession });
    if (state.lifetime.bossDodged + state.lifetime.bossStared + state.lifetime.bossCaught === 0) {
      scheduleTutorialBoss();
    }
    maybeOpenCompanyRuleModal(activeCompanyIndex, 600);
    queueSave();
  }

  function openPublicRestModal() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    if (!isFinalCompany() || bossPressure < PUBLIC_REST_PRESSURE_THRESHOLD || state.today.publicRest || isUnpaidLeaveToday()) return;
    modalReturnFocus = document.activeElement;
    unpaidLeaveOpen = true;
    dom.unpaidLeaveEarned.textContent = `目前壓力 ${Math.round(bossPressure)}%，公休後壓力 -${PUBLIC_REST_PRESSURE_RELIEF}，今天只能公休一次`;
    dom.unpaidLeaveModal.hidden = false;
    Sound.click();
    dom.unpaidLeaveCancel.focus();
  }

  function closePublicRestModal() {
    if (!unpaidLeaveOpen) return;
    unpaidLeaveOpen = false;
    dom.unpaidLeaveModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function confirmPublicRest() {
    if (!unpaidLeaveOpen) return;
    closePublicRestModal();
    startPublicRest();
  }

  function openRageConfirm() {
    if (isFinalCompany() || bossPressure < 80 || isUnpaidLeaveToday()) return;
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    modalReturnFocus = document.activeElement;
    rageConfirmOpen = true;
    if (dom.rageConfirmEffects) {
      const stays = activeCompanyIndex >= COMPANY_UNLOCK_RESIGNS - 1;
      dom.rageConfirmEffects.innerHTML = stays
        ? `<p>存款歸零（轉入累計賠償），留在 ${getCompany(activeCompanyIndex).short} 公司重新開始</p><p>壓力歸零，職稱不變</p>`
        : `<p>存款歸零（轉入累計賠償），前往下一家公司</p><p>壓力歸零，職稱不變</p>`;
    }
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

  function openRetireConfirm() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    if (!isFinalCompany() || state.retired) return;
    const target = getRetireTarget();
    if (state.coins < target) {
      showToast(`還差 $${formatNumber(target - state.coins)}，退休金還沒存夠。`, 3000);
      return;
    }
    if (!state.finalWeek.used) maybeStartFinalWeek();
    modalReturnFocus = document.activeElement;
    retireConfirmOpen = true;
    dom.retireConfirmCoins.textContent = `$${formatNumber(state.coins)}`;
    dom.retireConfirmTarget.textContent = `$${formatNumber(target)}`;
    dom.retireConfirmStartup.textContent = `$${formatNumber(state.startingCapital)}`;
    pendingFinalOutcome = "keep";
    renderFinalDecisionOptions();
    dom.retireConfirmModal.hidden = false;
    Sound.click();
    dom.retireConfirmCancel.focus();
  }

  function renderFinalDecisionOptions() {
    const selected = pendingFinalOutcome || "keep";
    for (const button of dom.finalDecisionOptions.querySelectorAll("[data-final-outcome]")) {
      const active = button.dataset.finalOutcome === selected;
      button.classList.toggle("is-selected", active);
      button.setAttribute("aria-pressed", String(active));
    }
  }

  function chooseFinalOutcome(outcome) {
    if (!["keep", "sold", "independent", "partner"].includes(outcome)) return;
    pendingFinalOutcome = outcome;
    renderFinalDecisionOptions();
    Sound.click();
  }

  function closeRetireConfirm() {
    if (!retireConfirmOpen) return;
    retireConfirmOpen = false;
    dom.retireConfirmModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function confirmRetirement() {
    if (!retireConfirmOpen) return;
    if (isUnpaidLeaveToday()) {
      closeRetireConfirm();
      showToast("今天是公休日，退休手續下個上班時間再辦。", 3200);
      return;
    }
    state.finalBusinessOutcome = pendingFinalOutcome === "keep" ? "" : pendingFinalOutcome;
    queueSave();
    closeRetireConfirm();
    retireStoryQueue = getRetireCloseoutChapters();
    if (retireStoryQueue.length) {
      // 退休當天桌上剩下的公文一律作廢（跟 startRetirement 一致），只留收尾用的故事線。
      state.bossQueue = [];
      retireStoryPending = true;
      showToast(`退休前還有一封公文：${retireStoryQueue.length} 條故事線還沒收尾。`, 3600, 2, { key: "retire-closeout" });
      openRetireCloseoutChapter();
      return;
    }
    startRetirement();
  }

  function startPublicRest() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    if (!isFinalCompany() || bossPressure < PUBLIC_REST_PRESSURE_THRESHOLD || state.today.publicRest || isUnpaidLeaveToday()) return;
    state.today.publicRest = true;
    bossPressure = clamp(bossPressure - PUBLIC_REST_PRESSURE_RELIEF, 0, BOSS_PRESSURE_MAX);
    pressureWarned = false;
    renderAll();
    refreshFace();
    showToast(`公休生效：壓力 -${PUBLIC_REST_PRESSURE_RELIEF}。`, 2800, 2);
    queueSave();
  }

  function startNextDay() {
    if (!isUnpaidLeaveToday()) return;
    state.today = freshToday();
    bossPressure = 0;
    pressureWarned = false;
    Renderer.invalidate();
    resetReceiptState();
    renderAll();
    refreshFace();
    startLiveLoops();
    showToast("新的一天，職場壓力歸零。", 2600);
    queueSave();
  }

  function getRetirementData() {
    const oldBossCoda = getOldBossEpilogue(state.story.flags.old_boss);
    const internCoda = getInternEpilogue(state.story.flags.intern);
    const aiCoda = getAiEpilogue(state.story.flags.ai);
    const storyCoda = [oldBossCoda, internCoda, aiCoda].filter(Boolean).join(" ");
    const storyCodaKicker = [
      oldBossCoda ? "前老闆線" : "",
      internCoda ? "工讀生線" : "",
      aiCoda ? "AI 線" : "",
    ].filter(Boolean).join(" · ");
    const data = {
      type: "retire",
      amount: getRetirementAmount(state.coins),
      startingCapital: state.startingCapital,
      deposit: Math.max(0, state.coins - state.startingCapital),
      resignCount: state.resignCount,
      rageQuitCount: state.rageQuitCount,
      rank: getActiveRank(),
      multiplier: getActiveRank().multiplier,
      unlockedCount: Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length,
      companyBefore: getCompany(COMPANIES.length - 1),
      stanceId: state.companyStances[COMPANIES.length - 1] || getFounderDefaultStance(state.companyStances),
      stanceTitle: getCompanyStance(
        COMPANIES.length - 1,
        state.companyStances[COMPANIES.length - 1] || getFounderDefaultStance(state.companyStances),
      )?.title || "未表態",
      officeLevel: state.officeLevel,
      officeTheme: getOfficeLevelInfo().name,
      officeEarned: state.officeEarned,
      coffees: state.lifetime.coffees,
      served: state.lifetime.served,
      bossDodged: state.lifetime.bossDodged,
      bossStared: state.lifetime.bossStared,
      bossCaught: state.lifetime.bossCaught,
      bossPlayedDead: state.lifetime.bossPlayedDead,
      finalBusinessOutcome: state.finalBusinessOutcome || "",
      storyCoda,
      storyCodaKicker,
      finaleId: Object.keys(state.bossFinaleSeen || {})[0] || "",
      comment: "這次不是離職，是畢業。",
      serial: `BW-${getRunCode()}-${randInt(1000, 9999)}`,
    };
    const ending = getRetirementTitleInfo(state.companyStances, state.finalBusinessOutcome);
    const retirementEnding = getRetirementEnding(data);
    data.endingTitle = ending.title;
    data.endingQuote = ending.quote;
    data.endingConservative = ending.conservative;
    data.endingRebellious = ending.rebellious;
    data.endingLead = retirementEnding.lead;
    data.endingCodaKicker = retirementEnding.codaKicker;
    data.endingCoda = retirementEnding.coda;
    data.comment = ending.quote;
    const finalWeekCoda = getFinalWeekCoda();
    data.finalWeekKicker = finalWeekCoda.kicker;
    data.finalWeekCoda = finalWeekCoda.text;
    data.memoryLine = getRunMemoryLine();
    return data;
  }

  function recordRetirement(data) {
    if (state.retirementRecorded) return;
    state.retirementRecorded = true;
    meta.runsCompleted += 1;
    meta.endingsSeen[data.endingTitle] = true;
    saveMeta();
    persist();
  }

  function startRetirement() {
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen || isUnpaidLeaveToday()) return;
    if (!isFinalCompany() || state.retired) return;
    const target = getRetireTarget();
    if (state.coins < target) {
      showToast(`還差 $${formatNumber(target - state.coins)}，退休金還沒存夠。`, 3000);
      return;
    }
    collectAllCoins("auto");
    if (!state.finalWeek.used) maybeStartFinalWeek();
    finalizeFinalWeekOnRetire();
    finishPacingCompany("retire");
    resignBusy = true;
    state.retired = true;
    state.retiredAt = new Date().toISOString();
    pendingResign = getRetirementData();
    recordRetirement(pendingResign);
    isFree = true;
    freeWord = "退休";
    stopLiveEvents({ clearCoins: true });
    state.bossQueue = [];
    renderQueueChip();
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene("retire");
  }

  function startResign(type) {
    if (isFinalCompany() || isUnpaidLeaveToday()) return;
    if (resignBusy || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen) return;
    if (type === "glory" && state.coins < getResignThreshold(state.resignCount)) {
      showToast(`還差 $${formatNumber(getResignThreshold(state.resignCount) - state.coins)}，先別衝動。`, 2600);
      return;
    }
    if (type === "rage" && bossPressure < 80) return;
    collectAllCoins("auto");

    finishPacingCompany(type);
    resignBusy = true;
    if (type === "glory") {
      state.resignCount += 1;
      state.lifetime.resigns += 1;
    } else {
      state.rageQuitCount += 1;
      state.lifetime.rageQuits += 1;
    }
    markRankSeen(state.resignCount);

    const rankBefore = getActiveRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
    const rankAfter = getActiveRank();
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
      serial: `BW-${getRunCode()}-${randInt(1000, 9999)}`,
    };
    state.pendingResign = {
      type,
      amount: pendingResign.amount,
      resignCount: pendingResign.resignCount,
      rageQuitCount: pendingResign.rageQuitCount,
      multiplier: pendingResign.multiplier,
      unlockedCount: pendingResign.unlockedCount,
      companyIndex: activeCompanyIndex,
      bossDodged: pendingResign.bossDodged,
      bossStared: pendingResign.bossStared,
      bossCaught: pendingResign.bossCaught,
      comment: pendingResign.comment,
      serial: pendingResign.serial,
    };

    isFree = true;
    freeWord = type === "glory" ? "自由" : "登出";
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene(type);
  }

  function runResignScene(type) {
    resignTimers.forEach((timer) => clearSafeTimer(timer));
    resignTimers = [];

    const isRetire = type === "retire";
    const rankBefore = getActiveRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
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
    dom.resignPaperDate.textContent = formatWorkdayClock(getWorkdayClockMinutes());
    dom.confettiLayer.innerHTML = "";

    requestAnimationFrame(() => dom.resignScene.classList.add("show"));

    resignTimers.push(
      safeTimeout("timer", () => {
        dom.resignScene.classList.add("stamped");
        Sound.stamp();
      }, 700),
    );
    resignTimers.push(
      safeTimeout("timer", () => {
        dom.resignScene.classList.add("flash");
        spawnConfetti();
        Sound.freedom();
      }, 1400),
    );
    resignTimers.push(
      safeTimeout("timer", () => {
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
      safeTimeout("timer", () => piece.remove(), 2600);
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
    const ownerLabel = data.stanceId ? data.stanceTitle : "老闆";
    dom.epilogueLead.textContent = data.endingLead || `你正式從社畜身分退休，現在是「${studio}」的${ownerLabel}。`;
    const stats = [
      ["退休結局", `<span class="epilogue-title-name">${data.endingTitle}</span><span class="epilogue-title-reason">保守 ${data.endingConservative} | 反抗 ${data.endingRebellious}</span>`],
      ["工作室", studio],
      ["辦公室", `Lv${data.officeLevel} ${data.officeTheme}`],
      ["累積離職／裸辭", `${data.resignCount} / ${data.rageQuitCount}`],
      ["職場事件", `處理 ${data.bossDodged + data.bossStared} · 錯過 ${data.bossCaught}`],
      ["員工來訪", `${formatNumber(data.served)} 人`],
    ];
    const drinkStat = data.coffees > 0
      ? `<div class="epilogue-stat"><span>喝過飲品</span><strong>${formatNumber(data.coffees)} 杯</strong></div>`
      : `<div class="epilogue-stat epilogue-stat-empty"><strong>你沒有喝任何飲品</strong></div>`;
    dom.epilogueStats.innerHTML = stats
      .map(([label, value]) => `<div class="epilogue-stat"><span>${label}</span><strong>${value}</strong></div>`)
      .join("") + drinkStat;
    dom.epilogueAmount.textContent = `NT$ ${formatNumber(data.amount)}`;
    const startup = data.startingCapital || 0;
    dom.epilogueBreakdown.hidden = startup <= 0;
    dom.epilogueBreakdown.textContent = startup > 0
      ? `創業金 $${formatNumber(startup)} ＋ 工作室淨賺 $${formatNumber(data.deposit)}`
      : "";
    dom.epilogueQuote.textContent = data.endingQuote;
    dom.epilogueMemory.hidden = !data.memoryLine;
    dom.epilogueMemory.textContent = data.memoryLine || "";
    dom.epilogueFinalWeek.hidden = !data.finalWeekCoda;
    dom.epilogueFinalWeekKicker.textContent = data.finalWeekKicker || "最後一週";
    dom.epilogueFinalWeekText.textContent = data.finalWeekCoda || "";
    dom.epilogueCoda.hidden = !data.endingCoda;
    dom.epilogueCodaKicker.textContent = data.endingCodaKicker || "";
    dom.epilogueCodaText.textContent = data.endingCoda || "";
    dom.epilogueStory.hidden = !data.storyCoda;
    dom.epilogueStoryKicker.textContent = data.storyCodaKicker || "故事線";
    dom.epilogueStoryText.textContent = data.storyCoda || "";
    dom.epilogueModal.hidden = false;
    dom.epilogueCertificateButton.focus();
  }

  function openCertificateFromEpilogue() {
    if (!epilogueOpen) return;
    epilogueOpen = false;
    dom.epilogueModal.hidden = true;
    openCertificate();
  }

  function toggleCertificateZoom() {
    const zoomed = dom.certificatePreview.classList.toggle("is-zoomed");
    dom.certificatePreview.scrollTop = 0;
    dom.certificatePreview.scrollLeft = zoomed
      ? Math.max(0, (dom.certificatePreview.scrollWidth - dom.certificatePreview.clientWidth) / 2)
      : 0;
    dom.certificateZoomButton.textContent = zoomed ? "縮小檢視" : "放大檢視";
    dom.certificateZoomButton.setAttribute("aria-pressed", String(zoomed));
  }

  async function openCertificate() {
    if (!pendingResign) return;
    const isRetire = pendingResign.type === "retire";
    resignOpen = true;
    dom.certificateKicker.textContent = isRetire ? "RETIREMENT COMPLETE" : "EXIT INTERVIEW COMPLETE";
    dom.certificateTitle.textContent = isRetire ? "退休證明" : "離職證明";
    dom.certificateNote.textContent = isRetire
      ? "已為你蓋好章。下載後，記得把自由也一起存起來。"
      : "已為你蓋好章。下載後，記得把勇氣也一起存起來。";
    const nextCompanyIndex = isRetire ? -1 : getNextCompanyIndex(pendingResign.type);
    const startsStudio = nextCompanyIndex === COMPANIES.length - 1;
    const staysSameCompany = !isRetire && !startsStudio && nextCompanyIndex === activeCompanyIndex;
    dom.rehireButton.textContent = isRetire
      ? "重新開始"
      : startsStudio
        ? "成立工作室"
        : staysSameCompany
          ? `存款見底，回 ${getCompany(nextCompanyIndex).short} 公司重新報到`
          : pendingResign.type === "rage"
            ? "存款見底，去新公司報到"
            : "財富自由失敗，去新公司報到";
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
    dom.certificateCanvas.setAttribute("aria-label", isRetire ? "退休證明" : "離職證明");
    dom.certificatePreview.setAttribute("aria-label", `${isRetire ? "退休證明" : "離職證明"}預覽，可上下捲動`);
    dom.certificatePreview.classList.remove("is-zoomed");
    dom.certificatePreview.scrollTop = 0;
    dom.certificatePreview.scrollLeft = 0;
    dom.certificateZoomButton.textContent = "放大檢視";
    dom.certificateZoomButton.setAttribute("aria-pressed", "false");
    dom.certificateScrollHint.hidden = dom.certificatePreview.scrollHeight <= dom.certificatePreview.clientHeight + 1;
    const url = dom.certificateCanvas.toDataURL("image/jpeg", 0.95);
    dom.downloadCertificate.href = url;
    dom.downloadCertificate.download = `barely-working-${isRetire ? "retire" : "resign"}-${getRunCode()}.jpg`;
    const body = dom.resignModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    dom.rehireButton.focus();
  }

  function restartGame() {
    saveMeta();
    resetting = true;
    if (saveTimer) {
      clearSafeTimer(saveTimer);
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
      : getDerivedIndex();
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
      dom.studioAiCopy.textContent = "AI 代理接手工讀生的工作，比工讀生更快：擱置超過 30 秒的一般公文（工讀生是 60 秒），系統會自動以「穩健方式」批示（獎勵 5 折，冷卻 30 秒）。故事線公文仍需由你親自決定。";
    }
  }

  function showOfficeHint() {
    if (state.officeHintSeen) return;
    state.officeHintSeen = true;
    dom.officeButton.classList.add("is-hinting");
    safeTimeout("timer", () => dom.officeButton.classList.remove("is-hinting"), 6200);
    showToast("右上角沙發圖示可以裝潢辦公室", 4200, 2);
    queueSave();
  }


  function renderCompanyStanceChoices(index, stance, { readOnly = false, selectOnly = false, selectedId = state.companyStances[index] } = {}) {
    const options = readOnly
      ? stance.options.filter((option) => option.id === selectedId)
      : stance.options;
    const buttons = options.map((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "company-rule-choice";
      button.dataset.stance = option.id;
      button.setAttribute("aria-pressed", String(selectedId === option.id));
      if (selectedId === option.id) button.classList.add("is-selected");

      const title = document.createElement("span");
      title.className = "company-rule-choice-title";
      title.textContent = option.desc;
      button.append(title);
      if (readOnly) {
        button.disabled = true;
      } else if (selectOnly) {
        bind(button, "click", () => selectCompanyStanceChoice(index, option.id), "stance");
      } else {
        bind(button, "click", () => chooseCompanyStance(index, option.id), "stance");
      }
      return button;
    });
    dom.companyRuleEffects.replaceChildren(...buttons);
  }

  function selectCompanyStanceChoice(index, stanceId) {
    const stance = COMPANY_STANCE_OPTIONS[index];
    const option = stance?.options.find((item) => item.id === stanceId);
    if (!option) return;
    pendingStanceChoice = stanceId;
    renderCompanyStanceChoices(index, stance, { selectOnly: true, selectedId: stanceId });
    dom.companyRuleEffects.querySelector(`[data-stance="${stanceId}"]`)?.focus();
    Sound.click();
  }

  function confirmCompanyRule() {
    if (companyRuleIndex === COMPANIES.length - 1 && !state.companyStances[companyRuleIndex] && pendingStanceChoice) {
      chooseCompanyStance(companyRuleIndex, pendingStanceChoice);
      return;
    }
    closeCompanyRuleModal();
  }

  function chooseCompanyStance(index, stanceId) {
    if (state.companyStances[index]) return;
    const stance = COMPANY_STANCE_OPTIONS[index];
    const option = stance?.options.find((item) => item.id === stanceId);
    if (!option) return;
    state.companyStances[index] = stanceId;
    state.companyRuleSeen[index] = true;
    if (index === COMPANIES.length - 1) {
      // 依 minProgress 排下一個事件，進度跨門檻時在事件池強制出場；
      // 不再用選 stance 當下 ≤4.6% 的進度過濾到只剩 g_biz_01。
      const eventIds = [...(COMPANY_STANCE_EVENTS[index]?.[stanceId] || [])]
        .sort((a, b) => (a.minProgress || 0) - (b.minProgress || 0))
        .map((event) => event.id);
      state.finalStanceQueue = eventIds.slice(0, 2);
      state.finalStanceForcedIds = [];
      state.finalStanceSeenIds = [];
      state.finalStancePityCount = 0;
    }
    closeCompanyRuleModal();
    renderAll();
    showToast(`你的立場：${option.title}`, 2200, 1);
    queueSave();
  }

  function openCompanyRuleModal(index = activeCompanyIndex, force = false) {
    const stance = COMPANY_STANCE_OPTIONS[index] || null;
    const rule = getCompanyRule(index);
    const selectedStance = getCompanyStance(index);
    const readOnly = Boolean(selectedStance);
    const needsStance = Boolean(stance && !selectedStance);
    const isFounderChoice = index === COMPANIES.length - 1 && needsStance;
    if ((!stance && !rule) || companyRuleOpen) return false;
    if (!force && state.companyRuleSeen[index] && !needsStance) return false;
    if (!force && index !== activeCompanyIndex) return false;
    if (startScreenOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || bossOpen || !dom.resignScene.hidden) return false;

    modalReturnFocus = document.activeElement;
    companyRuleOpen = true;
    companyRuleIndex = index;
    pendingStanceChoice = isFounderChoice ? getFounderDefaultStance(state.companyStances) : null;
    if (!stance) state.companyRuleSeen[index] = true;
    const company = getCompany(index);
    dom.companyRuleTitle.textContent = `${company.short} · ${company.name}`;
    dom.companyRuleCompany.textContent = index === COMPANIES.length - 1 ? "工作室報到" : "公司報到";
    dom.companyRuleLabel.textContent = stance ? stance.label : rule.label;
    dom.companyRuleDesc.textContent = readOnly ? "" : stance ? stance.desc : rule.desc;
    dom.companyRuleDesc.hidden = readOnly;
    if (stance) {
      if (readOnly) {
        // 鎖定狀態保留目前立場與立場累積兩列，整體包成高亮選項框樣式。
        const stanceCounts = getStanceCounts(state.companyStances);
        const info = document.createElement("div");
        info.className = "company-rule-stance-info";
        info.innerHTML = `<div class="report-note-row"><span class="report-note-label">目前立場</span><span class="report-note-value"><strong>${selectedStance.title}</strong></span></div><div class="report-note-row"><span class="report-note-label">立場累積</span><span class="report-note-value"><strong>保守 ${stanceCounts.conservative}｜反抗 ${stanceCounts.rebellious}</strong></span></div>`;
        dom.companyRuleEffects.replaceChildren(info);
      } else {
        renderCompanyStanceChoices(index, stance, { selectOnly: isFounderChoice, selectedId: pendingStanceChoice });
      }
      const hint = dom.companyRuleModal.querySelector(".company-rule-report-hint");
      if (hint) {
        hint.hidden = readOnly;
        hint.textContent = isFounderChoice
            ? "已預設延續多數；你可以改成另一邊。"
            : "選一個立場；選後鎖定，之後可在公司規則查看。";
      }
    } else {
      dom.companyRuleEffects.replaceChildren();
      const hint = dom.companyRuleModal.querySelector(".company-rule-report-hint");
      if (hint) hint.hidden = false;
    }
    const hasIntern = index >= INTERN_UNLOCK_COMPANY_INDEX && index < COMPANIES.length - 1;
    dom.companyRuleIntern.hidden = !hasIntern;
    if (hasIntern) {
      state.internHintSeen = true;
      dom.companyRuleInternBody.textContent = "自動以「穩健方式」處理擱置超過 60 秒的一般公文。";
    }
    dom.companyRuleClose.hidden = Boolean(stance && !readOnly);
    dom.companyRuleConfirm.hidden = !readOnly && !isFounderChoice;
    dom.companyRuleConfirm.textContent = isFounderChoice ? "確認經營方向" : "知道了";
    const footer = dom.companyRuleConfirm.closest(".modal-footer");
    if (footer) footer.hidden = !readOnly && !isFounderChoice;
    dom.companyRuleModal.hidden = false;
    Sound.click();
    const focusTarget = stance && !readOnly
      ? dom.companyRuleEffects.querySelector(".company-rule-choice.is-selected") || dom.companyRuleEffects.querySelector(".company-rule-choice")
      : readOnly
        ? dom.companyRuleConfirm
        : dom.companyRuleClose;
    focusTarget?.focus();
    queueSave();
    return true;
  }

  function closeCompanyRuleModal() {
    if (!companyRuleOpen) return;
    const stance = COMPANY_STANCE_OPTIONS[companyRuleIndex] || null;
    if (stance && !state.companyStances[companyRuleIndex]) {
      const isFounderChoice = companyRuleIndex === COMPANIES.length - 1;
      showToast(isFounderChoice ? "請先確認經營方向。" : "請先選一個立場。", 2200, 1);
      return;
    }
    if (stance) state.companyRuleSeen[companyRuleIndex] = true;
    companyRuleOpen = false;
    pendingStanceChoice = null;
    dom.companyRuleModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function maybeOpenCompanyRuleModal(index = activeCompanyIndex, delay = 0, attempts = 0) {
    const stance = COMPANY_STANCE_OPTIONS[index] || null;
    const needsStance = Boolean(stance && !state.companyStances[index]);
    if ((!COMPANY_RULES[index] && !stance) || (state.companyRuleSeen[index] && !needsStance)) return;
    safeTimeout("timer", () => {
      if (openCompanyRuleModal(index)) return;
      // 被其他 modal/boss 擋下時重試，避免錯過 stance 投票。
      const stillNeeds = Boolean(stance && !state.companyStances[index]);
      if (attempts < 20 && index === activeCompanyIndex && (stillNeeds || !state.companyRuleSeen[index])) {
        maybeOpenCompanyRuleModal(index, 3000, attempts + 1);
      }
    }, delay);
  }

  function openInternModal() {
    if (internOpen || companyRuleOpen || state.internHintSeen || isFinalCompany() || activeCompanyIndex < INTERN_UNLOCK_COMPANY_INDEX) return;
    if (reportOpen || collectionOpen || officeOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || startScreenOpen || bossOpen || !dom.resignScene.hidden) return;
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
    dom.studioStartupFund.textContent = `$${formatNumber(Math.min(state.lifetime.compensation + state.coins, STARTING_CAPITAL_CAP))}`;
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
    stopLiveEvents({ clearCoins: true });
    // 舊公司的待處理公文不帶到新公司（reload 則保留）。
    state.bossQueue = [];
    state.forcedRestUntil = 0;
    storyDeferredId = "";
    bossEventBag = [];
    bossEventBagKey = "";
    const startsStudio = nextCompanyIndex === COMPANIES.length - 1;
    const accumulatedCompensation = state.lifetime.compensation + state.coins;
    state.lifetime.compensation = startsStudio
      ? Math.min(accumulatedCompensation, STARTING_CAPITAL_CAP)
      : accumulatedCompensation;
    state.coins = 0;
    if (startsStudio) {
      state.startingCapital = state.lifetime.compensation;
      state.coins = state.startingCapital;
      state.officeLevel = 1;
      state.officeEarned = 0;
    } else {
      state.startingCapital = 0;
    }
    isFree = false;
    freeWord = "";
    bossFaceUntil = 0;
    dom.employee.classList.remove("is-free");
    dom.resignModal.hidden = true;
    dom.resignScene.hidden = true;
    resignOpen = false;
    resignBusy = false;
    pendingResign = null;
    state.pendingResign = null;
    activeCompanyIndex = nextCompanyIndex;
    state.companyIndex = activeCompanyIndex;
    startPacingCompany(activeCompanyIndex);
    retirementMilestone = startsStudio
      ? getRetirementMilestoneIndex(getProgressRatio(state.coins, getRetireTarget()))
      : 0;
    addCompanyCustomers(activeCompanyIndex);
    markCompanyVisit(activeCompanyIndex);
    markRankSeen(state.resignCount);
    lastCustomerId = "";
    incomeCarry = 0;
    coinAccrualMs = getCoinSpawnIntervalMs();
    state.today = freshToday();
    bossPressure = 0;
    pressureWarned = false;
    resetReceiptState();

    renderAll();
    renderAftermathLedger();
    refreshFace();
    const company = getCompany(activeCompanyIndex);
    Sound.tone({ freq: 523, to: 784, type: "triangle", dur: 0.22, vol: 0.08 });
    if (!startsStudio) {
      showToast(`報到：${company.short} · ${company.name}｜${getActiveRank().title}`, 4200);
    }
    showEmployeeBubble("這次應該……會不一樣吧？", 4200);
    maybeOpenCompanyRuleModal(activeCompanyIndex, startsStudio ? 1200 : 600);
    if (startsStudio) showOfficeHint();
    startLiveLoops();
    scheduleTutorialBoss();
    queueSave();
  }

  function isBossQueued(id) {
    return Boolean(id && state.bossQueue.some((entry) => entry.id === id));
  }

  function hasQueuedFinale() {
    return state.bossQueue.some((entry) => entry.id.startsWith("g_finale_"));
  }

  function findBossScenarioById(id) {
    const story = STORY_EVENTS.find((event) => event.id === id);
    if (story) return story;
    const stance = getCompanyStance(activeCompanyIndex);
    const currentStanceEvents = stance ? COMPANY_STANCE_EVENTS[activeCompanyIndex]?.[stance.id] || [] : [];
    const allStanceEvents = Object.values(COMPANY_STANCE_EVENTS)
      .flatMap((stances) => Object.values(stances).flat());
    return [
      TUTORIAL_BOSS_SCENARIO,
      ...currentStanceEvents,
      ...RANDOM_EVENTS.weekday,
      ...RANDOM_EVENTS.weekend,
      ...allStanceEvents,
      ...J_BOSS_SCENARIOS,
      ...J_LATE_BOSS_SCENARIOS,
      ...J_FINALE_BOSS_SCENARIOS,
    ].find((event) => event.id === id) || null;
  }

  function pruneBossQueue() {
    const seen = new Set();
    state.bossQueue = state.bossQueue.filter((entry) => {
      if (!entry?.id || seen.has(entry.id)) return false;
      if (entry.companyIndex >= 0 && entry.companyIndex !== activeCompanyIndex) return false;
      if (!findBossScenarioById(entry.id)) return false;
      seen.add(entry.id);
      return true;
    }).slice(0, EVENT_QUEUE_MAX);
    bossQueueIndex = resolveQueueIndex(state.bossQueue, bossOpen ? activeBossScenario?.id : "", bossQueueIndex);
    return state.bossQueue;
  }

  // 教學公文：只有 A 公司，進場約 5 秒送達一次（存檔標記），佇列已有公文不重複送；
  // 公司規則彈窗開著時延後重試，不影響後續 30–45 秒節奏。
  function scheduleTutorialBoss() {
    const companyIndex = activeCompanyIndex;
    if (companyIndex !== 0 || state.tutorialBossSeen[companyIndex]) return;
    safeTimeout("timer", () => {
      if (activeCompanyIndex !== companyIndex || state.tutorialBossSeen[companyIndex]) return;
      if (!isLivePlaying() || companyRuleOpen || studioOpen || isAutomationPaused()) {
        scheduleTutorialBossRetry(companyIndex);
        return;
      }
      if (state.bossQueue.length > 0 || isForcedResting()) {
        scheduleTutorialBossRetry(companyIndex);
        return;
      }
      state.tutorialBossSeen[companyIndex] = true;
      state.bossQueue.push({
        id: TUTORIAL_BOSS_SCENARIO.id,
        companyIndex,
        queuedAt: Date.now(),
        variantIndex: -1,
      });
      renderQueueChip();
      syncBossQueueIndex();
      Sound.bossAlert({ finale: false });
      showToast(`新公文送達：待處理 ${state.bossQueue.length}/${EVENT_QUEUE_MAX}（點「待處理公文」處理）`, 3200, 2, { key: "boss-queue" });
      announce(`新待處理公文：${TUTORIAL_BOSS_SCENARIO.title}。目前 ${state.bossQueue.length} 件。`);
      queueSave();
    }, 5000);
  }

  function scheduleTutorialBossRetry(companyIndex) {
    safeTimeout("timer", () => {
      if (activeCompanyIndex === companyIndex) scheduleTutorialBoss();
    }, 2000);
  }

  function scheduleBossGeneration(delay = getCompanyRuleBossDelay()) {
    if (bossTimer) clearSafeTimer(bossTimer);
    bossTimer = safeTimeout("timer", () => {
      bossTimer = null;
      if (isLivePlaying() && !isForcedResting() && !isAutomationPaused()) enqueueBossEvent();
      scheduleBossGeneration(getCompanyRuleBossDelay());
    }, Math.max(250, delay));
  }

  function drawNextBossScenario() {
    const { pool, intro, key, weights } = getBossEventPool();
    const drawn = intro || drawBossScenario(pool, key, weights);
    if (!drawn) return null;
    const variantIndex = drawn.variants?.length
      ? Math.floor(Math.random() * drawn.variants.length)
      : -1;
    const scenario = applyBossVariant(drawn, variantIndex);
    scenario._variantIndex = variantIndex;
    if (intro) state.signatureSeen[activeCompanyIndex] = true;
    lastBossScenarioId = scenario.id;
    if (!scenario.arc) storyDeferredId = "";
    return scenario;
  }

  function enqueueBossEvent({ force = false } = {}) {
    if (!force && (!isLivePlaying() || isForcedResting() || isAutomationPaused())) return { status: "paused", queue: state.bossQueue.length };
    pruneBossQueue();
    const scenario = drawNextBossScenario();
    if (!scenario) {
      renderQueueChip();
      return { status: "empty", queue: state.bossQueue.length };
    }
    const result = enqueueEventQueue(state.bossQueue.map((entry) => entry.id), scenario.id, EVENT_QUEUE_MAX);
    if (result.accepted) {
      state.bossQueue.push({
        id: scenario.id,
        companyIndex: activeCompanyIndex,
        queuedAt: Date.now(),
        variantIndex: scenario._variantIndex ?? -1,
      });
      renderQueueChip();
      syncBossQueueIndex();
      Sound.bossAlert({ finale: Boolean(scenario.finale) });
      showToast(`新公文送達：待處理 ${state.bossQueue.length}/${EVENT_QUEUE_MAX}（點「待處理公文」處理）`, 3200, 2, { key: "boss-queue" });
      announce(`新待處理公文：${scenario.title}。目前 ${state.bossQueue.length} 件。`);
      queueSave();
      return { status: "queued", id: scenario.id, queue: state.bossQueue.length };
    }
    if (result.overflowId) {
      const settled = settleBossScenario(scenario, "caught", { overflow: true });
      renderQueueChip();
      showToast(`公文堆滿了：「${scenario.title}」被錯過，壓力 +5${willLeaveAftermath(scenario, "caught", { overflow: true }) ? "，爛攤子已記錄" : ""}。`, 4200, 3, { key: "boss-overflow" });
      announce(`待處理公文已滿，${scenario.title} 被錯過，壓力加 5。`);
      queueSave();
      return { status: "overflow", id: scenario.id, queue: state.bossQueue.length, message: settled?.message || "" };
    }
    renderQueueChip();
    return { status: "duplicate", id: scenario.id, queue: state.bossQueue.length };
  }

  function syncBossQueueIndex() {
    bossQueueIndex = resolveQueueIndex(
      state.bossQueue,
      bossOpen && !bossResolved ? activeBossScenario?.id : "",
      bossQueueIndex,
    );
    renderBossNav();
    return bossQueueIndex;
  }

  function renderBossNav() {
    const count = state.bossQueue.length;
    const locked = retireStoryPending || bossResolved || count <= 1;
    if (dom.bossPrev) dom.bossPrev.disabled = locked || bossQueueIndex <= 0;
    if (dom.bossNext) dom.bossNext.disabled = locked || bossQueueIndex >= count - 1;
    if (bossOpen && !bossResolved && dom.bossTime) {
      dom.bossTime.textContent = `待處理 ${count ? bossQueueIndex + 1 : 0}/${count}`;
      dom.bossTime.hidden = false;
    }
  }

  function presentQueuedBoss(index, { focusChoice = false } = {}) {
    pruneBossQueue();
    bossQueueIndex = resolveQueueIndex(state.bossQueue, "", index);
    const entry = state.bossQueue[bossQueueIndex];
    if (!entry) {
      renderQueueChip();
      return false;
    }
    const base = findBossScenarioById(entry.id);
    if (!base) {
      state.bossQueue = state.bossQueue.filter((item) => item.id !== entry.id);
      renderQueueChip();
      queueSave();
      return presentQueuedBoss(bossQueueIndex, { focusChoice });
    }
    const scenario = applyBossVariant(base, entry.variantIndex);
    bossOpen = true;
    bossResolved = false;
    bossPressureApplied = false;
    activeBossScenario = scenario;
    renderBossScenario(scenario);
    if (dom.bossClose) dom.bossClose.hidden = false;
    dom.bossActions.hidden = false;
    // 規則提示放在佇列 chip 的 title，不再每張卡重複；只有退休收尾保留卡內提示。
    dom.bossHint.hidden = !retireStoryPending;
    dom.bossHint.textContent = retireStoryPending
      ? "退休前最後一封公文：處理完就繼續辦退休。不作為等於放棄這條線的收尾。"
      : "";
    dom.bossCard.classList.remove("is-result");
    dom.bossResult.hidden = true;
    dom.bossResultKicker.textContent = "點擊或按 Enter 關閉 · 5 秒後自動關閉";
    dom.bossResultText.textContent = "";
    dom.bossResultRows.replaceChildren();
    clearBossResultTimer();
    dom.bossRaid.hidden = false;
    dom.phone.classList.add("is-boss");
    hideDetail();
    renderQueueChip();
    renderBossNav();
    announce(scenario.desc ? `${scenario.title} ${scenario.desc}` : scenario.title);
    if (focusChoice) dom.bossExcel.focus();
    return true;
  }

  function openQueuedBoss() {
    if (bossOpen || startScreenOpen || resignBusy || pendingResign || state.retired) return false;
    if (companyRuleOpen || reportOpen || collectionOpen || officeOpen || internOpen || resignOpen || studioOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen) return false;
    pruneBossQueue();
    if (!state.bossQueue.length) {
      renderQueueChip();
      return false;
    }
    bossReturnFocus = document.activeElement;
    const opened = presentQueuedBoss(0, { focusChoice: true });
    if (opened) Sound.click();
    return opened;
  }

  function browseBoss(delta) {
    if (!bossOpen || bossResolved || retireStoryPending) return false;
    pruneBossQueue();
    syncBossQueueIndex();
    const nextIndex = bossQueueIndex + delta;
    if (nextIndex < 0 || nextIndex >= state.bossQueue.length) return false;
    const browsed = presentQueuedBoss(nextIndex);
    if (browsed) Sound.click();
    return browsed;
  }

  function getAftermathReward(value) {
    return state.bossAftermath ? Math.round(value * state.bossAftermath.rewardMultiplier) : value;
  }

  function getAftermathPressureChange(change) {
    return aftermathPressure(change, state.bossAftermath?.pressureMultiplier);
  }

  function bossPressureLabel(choice, action) {
    const change = getAftermathPressureChange(getChoicePressure(choice, action));
    if (change == null) return "";
    const rounded = Math.round(change * 10) / 10;
    return rounded < 0 ? `壓力 -${Math.abs(rounded)}` : `壓力 +${rounded}`;
  }

  function getBossFailCost(choice) {
    const percent = choice?.failCostPercent ?? 0;
    if (!percent) return 0;
    return Math.min(BOSS_FAIL_COST_CAP, Math.max(0, Math.round(state.coins * percent)));
  }

  function delayedCostHint(choice) {
    const config = DELAYED_COST_KINDS[choice?.delayedCost?.kind];
    return config ? `延遲代價：${config.label} 10 分鐘` : "";
  }

  function bossRewardLabel(choice, action) {
    const hint = delayedCostHint(choice);
    const note = `${choice.note ? `（${choice.note}）` : ""}${hint ? ` · ${hint}` : ""}`;
    const pressure = bossPressureLabel(choice, action);
    const pressureLine = pressure ? ` · ${pressure}` : "";
    if (choice.chance != null) {
      const success = Math.round(choice.chance * 100);
      const reward = getAftermathReward(choice.reward > 0 ? getIncomePreview(choice.reward, "boss") : 0);
      const failCost = getBossFailCost(choice);
      const failLine = failCost
        ? `-$${formatNumber(failCost)}`
        : `$${formatNumber(getAftermathReward(choice.failReward || 0))}`;
      return `${success}% +$${formatNumber(reward)} · ${100 - success}% ${failLine}${pressureLine}${note}`;
    }
    const reward = getAftermathReward(choice.reward > 0 ? getIncomePreview(choice.reward, "boss") : 0);
    return `+$${formatNumber(reward)}${pressureLine}${note}`;
  }

  function bossDodgeLabel(scenario) {
    const pressure = bossPressureLabel(null, "dodge");
    const aftermath = willLeaveAftermath(scenario, "dodge") ? " · 留下爛攤子" : "";
    return `+$0${pressure ? ` · ${pressure}` : ""}${aftermath} · 之後還會再來`;
  }

  function bossDodgeAriaLabel(scenario) {
    const pressure = bossPressureLabel(null, "dodge");
    const aftermath = willLeaveAftermath(scenario, "dodge") ? "，留下爛攤子" : "";
    return `生存派：不作為，讓問題自己找出口，獲得 $0${pressure ? `，${pressure}` : ""}${aftermath}，這件之後還會再來`;
  }

  function bossAriaLabel(choice, action) {
    const hint = delayedCostHint(choice);
    const note = `${choice.note ? `，${choice.note}` : ""}${hint ? `，${hint}` : ""}`;
    const pressure = bossPressureLabel(choice, action);
    const pressureNote = pressure ? `，${pressure}` : "";
    if (choice.chance != null) {
      const success = Math.round(choice.chance * 100);
      const reward = getAftermathReward(choice.reward > 0 ? getIncomePreview(choice.reward, "boss") : 0);
      const failCost = getBossFailCost(choice);
      const failText = failCost
        ? `損失 $${formatNumber(failCost)}`
        : `獲得 $${formatNumber(getAftermathReward(choice.failReward || 0))}`;
      return `${choice.role}：${choice.action}，${success}% 機率獲得 $${formatNumber(reward)}，${100 - success}% 機率${failText}${pressureNote}${note}`;
    }
    const reward = getAftermathReward(choice.reward > 0 ? getIncomePreview(choice.reward, "boss") : 0);
    return `${choice.role}：${choice.action}，獲得 $${formatNumber(reward)}${pressureNote}${note}`;
  }

  function renderBossScenario(scenario) {
    const story = Boolean(scenario.arc && scenario.flag);
    const recap = getStoryRecap(scenario);
    dom.bossCard.classList.toggle("is-story", story);
    // 故事進度只在結果頁次列顯示；決策頁明示爛攤子效果，選項數字已含倍率。
    dom.bossStoryKicker.hidden = true;
    dom.bossStoryKicker.textContent = story
      ? `故事線 · ${scenario.arcLabel} ${scenario.chapter}/${scenario.chapterTotal}`
      : "";
    dom.bossTitle.textContent = scenario.title;
    const desc = scenario.desc || "";
    dom.bossDesc.textContent = recap ? `${desc}${desc ? "" : ""}（${recap}）` : desc;
    dom.bossDesc.hidden = !dom.bossDesc.textContent;
    dom.bossAftermathHint.textContent = state.bossAftermath
      ? "上一件的爛攤子：本件獎勵打折、壓力加重，處理好就清掉"
      : "";
    dom.bossAftermathHint.hidden = !state.bossAftermath;
    dom.bossSoftRole.textContent = "[穩]";
    dom.bossHardRole.textContent = "[硬]";
    dom.bossSoftAction.textContent = scenario.soft.action;
    dom.bossHardAction.textContent = scenario.hard.action;
    dom.bossSoftReward.innerHTML = `（${bossRewardLabel(scenario.soft, "excel")}）`;
    dom.bossHardReward.innerHTML = `（${bossRewardLabel(scenario.hard, "stare")}）`;
    dom.bossDodge.hidden = !scenario.arc;
    dom.bossDodgeReward.innerHTML = `（${bossDodgeLabel(scenario)}）`;
    dom.bossExcel.setAttribute("aria-label", bossAriaLabel(scenario.soft, "excel"));
    dom.bossStare.setAttribute("aria-label", bossAriaLabel(scenario.hard, "stare"));
    dom.bossDodge.setAttribute("aria-label", bossDodgeAriaLabel(scenario));
    dom.bossExcel.dataset.detail = bossAriaLabel(scenario.soft, "excel");
    dom.bossStare.dataset.detail = bossAriaLabel(scenario.hard, "stare");
    dom.bossDodge.dataset.detail = bossDodgeAriaLabel(scenario);
  }

  function applyBossVariant(scenario, variantIndex = -1) {
    if (!scenario?.variants?.length) return scenario;
    const variant = scenario.variants[variantIndex] || pick(scenario.variants);
    return {
      ...scenario,
      ...variant,
      soft: { ...scenario.soft, ...variant.soft },
      hard: { ...scenario.hard, ...variant.hard },
    };
  }

  function showBossFace(word) {
    bossFaceWord = word;
    bossFaceUntil = Date.now() + 1700;
    refreshFace();
    safeTimeout("timer", refreshFace, 1750);
  }

  const BOSS_AFTERMATH_TEMPLATES = {
    caught: { rewardMultiplier: 0.85, pressureMultiplier: 1.3 },
    dodge: { rewardMultiplier: 0.9, pressureMultiplier: 1.2 },
  };

  // 爛攤子規則：沒處理好才留——硬失敗／溢出留一顆，顯示來源標題；
  // 穩／硬成功清掉舊的、不留新的。故事線躲只走 missed flag，不留爛攤子；決賽收尾不留。
  function willLeaveAftermath(scenario, action, { overflow = false, success = null } = {}) {
    if (!scenario || scenario.finale) return false;
    if (action === "dodge") return false;
    if (overflow || action === "caught") return true;
    if (action === "stare") return success === false;
    return false;
  }

  function createBossAftermath(scenario, action, { overflow = false, success = null } = {}) {
    if (!willLeaveAftermath(scenario, action, { overflow, success })) return null;
    const template = BOSS_AFTERMATH_TEMPLATES[action === "dodge" ? "dodge" : "caught"];
    return {
      id: `${scenario.id}:${action}:${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`,
      source: scenario.title,
      choice: action,
      label: scenario.title,
      rewardMultiplier: template.rewardMultiplier,
      pressureMultiplier: template.pressureMultiplier,
    };
  }

  function addAftermathLogEntry(entry, status = "open") {
    const normalized = sanitizeBossAftermath(entry);
    if (!normalized) return;
    const existing = state.aftermathLog.find((item) => item.id === normalized.id);
    if (existing) {
      Object.assign(existing, normalized, { status });
      return;
    }
    state.aftermathLog.unshift({ ...normalized, status });
    state.aftermathLog = state.aftermathLog.slice(0, 10);
  }

  function resolveAftermathLogEntry(id, status = "resolved") {
    const entry = state.aftermathLog.find((item) => item.id === id);
    if (entry) entry.status = status;
  }

  function getOpenAftermathEntries() {
    // 生效中的爛攤子永遠只有一顆；明細與最後一週清單都只認這一顆。
    return state.bossAftermath ? [{ ...state.bossAftermath, status: "open" }] : [];
  }

  function aftermathPressure(change, multiplier = 1) {
    if (!change) return change;
    return change > 0 ? change * multiplier : change / multiplier;
  }

  function settleBossScenario(scenario, action, { overflow = false, assistant = false } = {}) {
    if (!scenario) return null;
    const activeBossScenario = scenario;
    if (activeBossScenario?.milestone) state.bossMilestones[activeBossScenario.id] = true;
    if (activeBossScenario?.finale) {
      state.bossFinaleSeen[activeBossScenario.id] = true;
      state.finalFinalePending = false;
      state.finalFinaleUsed = true;
    }
    if (activeBossScenario) {
      state.recentBossIds = [
        activeBossScenario.id,
        ...(state.recentBossIds || []).filter((id) => id !== activeBossScenario.id),
      ].slice(0, 5);
      state.companyBossCounts[activeCompanyIndex] = clampInt(
        (state.companyBossCounts[activeCompanyIndex] || 0) + 1,
        0,
        999,
      );
      if (activeBossScenario.wacky) state.wackySeen[activeCompanyIndex] = true;
      if (isFinalCompany()) {
        const extra = getFinalExtraBossEvent();
        if (extra?.id === activeBossScenario.id) {
          state.finalExtraBossPending = false;
          state.finalExtraBossUsed = true;
        }
        const bonus = getFinalBonusBossEvent();
        if (bonus?.id === activeBossScenario.id) {
          state.finalBonusBossPending = false;
          state.finalBonusBossUsed = true;
        }
      }
      if (isFinalCompany() && getFinalBossEvents().some((event) => event.id === activeBossScenario.id)) {
        state.finalStanceSeenIds = [
          activeBossScenario.id,
          ...(state.finalStanceSeenIds || []).filter((id) => id !== activeBossScenario.id),
        ].slice(0, 64);
      }
      state.bossChoiceLog = {
        ...(state.bossChoiceLog || {}),
        // requiresPrev 用 soft/hard 語彙；UI action 是 excel/stare，記錄時轉換。
        [activeBossScenario.id]: action === "excel" ? "soft" : action === "stare" ? "hard" : action,
      };
      recordPacingEvent(activeBossScenario, action);
    }

    const activeAftermath = state.bossAftermath;
    const pressureBefore = bossPressure;
    let resultSentence = "";
    let reward = 0;
    let penalty = 0;
    let message = "";
    let face = "社畜";
    let bossSuccess = false;
    if (action === "dodge") {
      lastBossOutcome = null;
      state.today.bossPlayedDead += 1;
      state.lifetime.bossPlayedDead += 1;
      resultSentence = "你先擱置，之後再處理";
      message = `${resultSentence}\n+$0`;
      face = "心虛";
      Sound.bossBad({ caught: true });
    } else if (action === "excel" || action === "stare") {
      const choice = action === "excel" ? activeBossScenario.soft : activeBossScenario.hard;
      lastBossOutcome = { id: activeBossScenario.id, choice: action === "excel" ? "soft" : "hard" };
      const success = choice.chance == null || Math.random() < choice.chance;
      bossSuccess = success;
      const baseReward = success ? choice.reward : (choice.failReward || 0);
      reward = baseReward ? getIncome(baseReward, "boss") : 0;
      if (activeAftermath) reward = Math.round(reward * activeAftermath.rewardMultiplier);
      // 助手自動處理獎勵打 5 折（壓力變化不變）；玩家親自處理全額。
      if (assistant) reward = getAssistantReward(reward);
      penalty = success ? 0 : getBossFailCost(choice);
      if (penalty) spendCoins(penalty);
      if (action === "excel") {
        state.today.bossDodged += 1;
        state.lifetime.bossDodged += 1;
      } else {
        state.today.bossStared += 1;
        state.lifetime.bossStared += 1;
      }
      const outcome = choice.chance != null
        ? success ? "場面暫時壓住" : "場面瞬間凝結"
        : "危機暫時解除";
      const note = choice.note ? `，${choice.note}` : "";
      const rewardLine = reward ? `+$${formatNumber(reward)}` : "+$0";
      const penaltyLine = penalty ? `\n賭輸 -$${formatNumber(penalty)}` : "";
      const actionText = choice.action.replace(/[。！？!?]+$/u, "");
      resultSentence = `你${actionText}${note}。${outcome}。`;
      message = `你${actionText}${note}。\n${outcome}，${rewardLine}${penaltyLine}`;
      face = action === "excel" ? "心虛" : success ? "挑釁" : "錯過";
      if (success) Sound.bossGood({ hard: action === "stare" });
      else Sound.bossBad({ caught: false });
    } else {
      lastBossOutcome = null;
      state.today.bossCaught += 1;
      state.lifetime.bossCaught += 1;
      resultSentence = overflow ? "公文堆滿了，這件被錯過" : "你來不及反應";
      message = `${resultSentence}\n+$0`;
      face = "錯過";
      Sound.bossBad({ caught: true });
    }

    if (isFinalCompany()) {
      const choice = action === "excel" || action === "stare"
        ? activeBossScenario[action === "excel" ? "soft" : "hard"]
        : null;
      const pressureChange = overflow
        ? FINAL_EVENT_TIMEOUT_PRESSURE
        : aftermathPressure(
          choice ? getChoicePressure(choice, action) : getChoicePressure(null, action),
          activeAftermath?.pressureMultiplier,
        );
      const before = bossPressure;
      bossPressure = clamp(bossPressure + pressureChange, 0, BOSS_PRESSURE_MAX);
      const actual = Math.round((bossPressure - before) * 10) / 10;
      message += actual === 0
        ? "\n壓力不變"
        : `\n壓力 ${actual > 0 ? "+" : "-"}${Math.abs(actual)}`;
      bossPressureApplied = true;
    } else {
      const reliefBase =
        action === "excel"
          ? getBossPressureRelief()
          : action === "stare"
            ? bossSuccess
              ? getBossPressureRelief() + BOSS_HARD_SUCCESS_EXTRA_RELIEF
              : -BOSS_TIMEOUT_PRESSURE * 2
            : action === "dodge"
              ? BOSS_DODGE_RELIEF
              : -BOSS_TIMEOUT_PRESSURE;
      const pressureChange = reliefBase >= 0
        ? -Math.min(bossPressure, reliefBase / (activeAftermath?.pressureMultiplier || 1))
        : -reliefBase;
      bossPressure = clamp(bossPressure + pressureChange, 0, BOSS_PRESSURE_MAX);
      bossPressureApplied = true;
      if (pressureChange < 0) message += `\n壓力 -${Math.round(-pressureChange)}`;
      else if (pressureChange > 0) message += `\n壓力 +${Math.round(pressureChange)}`;
    }

    const storyChoice = action === "excel"
      ? activeBossScenario.soft
      : action === "stare"
        ? activeBossScenario.hard
        : null;
    let delayedCostApplied = null;
    let delayedCostReplaced = false;
    if (action === "dodge" && activeBossScenario?.arc) {
      // 已讀不回保留故事線：不寫 flag、不標 seen，下一場 boss 先讓其他事件，
      // 之後章節仍會再來（已讀不回，故事線不寫 flag）。
      storyDeferredId = activeBossScenario.id;
    } else {
      applyStoryChoice(activeBossScenario, storyChoice);
    }
    if (storyChoice?.delayedCost && bossSuccess) {
      // 獎勵已用套用前的口徑結算；代價從現在起 10 分鐘，單一生效取代舊的。
      const previousDelayedCost = getActiveDelayedCost(state.delayedCost);
      delayedCostReplaced = Boolean(previousDelayedCost);
      delayedCostApplied = createDelayedCost(storyChoice.delayedCost.kind);
      state.delayedCost = delayedCostApplied;
      if (delayedCostApplied) {
        message += `\n延遲代價：${delayedCostApplied.label}，持續 10 分鐘${delayedCostReplaced ? "（取代上一筆）" : ""}`;
        if (delayedCostReplaced && previousDelayedCost) {
          showToast(`延遲代價已更新：「${previousDelayedCost.label}」結束，改為「${delayedCostApplied.label}」10 分鐘。`, 4200, 2, { key: "delayed-cost" });
        }
        renderCoffeeBadge();
      }
    }

    if (reward) addCoins(reward, "boss");
    const handledWell = (action === "excel" || action === "stare") && bossSuccess;
    const resolvedAftermath = handledWell && activeAftermath ? activeAftermath : null;
    if (resolvedAftermath) {
      resolveAftermathLogEntry(resolvedAftermath.id, "resolved");
      message += "\n上一件爛攤子已處理";
    } else if (activeAftermath && willLeaveAftermath(activeBossScenario, action, { overflow, success: bossSuccess })) {
      // 舊爛攤子被這件新的取代，不算處理掉、也不留到最後一週清單。
      resolveAftermathLogEntry(activeAftermath.id, "replaced");
    }
    const createdAftermath = handledWell
      ? null
      : createBossAftermath(activeBossScenario, action, { overflow, success: bossSuccess });
    // 故事線躲不留新的，舊爛攤子原地保留；決賽收尾才清掉。
    state.bossAftermath = handledWell || activeBossScenario?.finale
      ? null
      : (createdAftermath || activeAftermath);
    if (createdAftermath) {
      addAftermathLogEntry(createdAftermath, "open");
      message += `\n這件留下爛攤子：${createdAftermath.label}`;
    } else if (!handledWell && activeAftermath && activeBossScenario?.finale) {
      // 決賽收尾不留新的，舊的也不帶進退休。
      resolveAftermathLogEntry(activeAftermath.id, "replaced");
    }
    renderBossPressure();
    renderAftermathLedger();
    queueSave();
    return {
      message,
      face,
      reward,
      penalty,
      success: bossSuccess,
      sentence: resultSentence,
      pressureDelta: Math.round((bossPressure - pressureBefore) * 10) / 10,
      resolvedAftermath,
      newAftermath: createdAftermath,
      delayedCost: delayedCostApplied,
      delayedCostReplaced,
    };
  }

  function resolveBoss(action) {
    if (!bossOpen || bossResolved || !activeBossScenario) return;
    if (action === "dodge" && !activeBossScenario.arc) return;
    bossResolved = true;
    const scenario = activeBossScenario;
    bossQueueIndex = resolveQueueIndex(state.bossQueue, scenario.id, bossQueueIndex);
    state.bossQueue = state.bossQueue.filter((entry) => entry.id !== scenario.id);
    bossQueueIndex = resolveQueueIndex(state.bossQueue, "", bossQueueIndex);
    renderQueueChip();
    const result = settleBossScenario(scenario, action);
    if (!result) return;
    showBossFace(result.face);
    announce(result.message);
    dom.bossTime.textContent = state.bossQueue.length
      ? `還剩 ${state.bossQueue.length} 件待處理`
      : "公文已清空";
    dom.bossActions.hidden = true;
    dom.bossHint.hidden = true;
    if (dom.bossClose) dom.bossClose.hidden = true;
    renderBossNav();
    dom.bossCard.classList.add("is-result");
    dom.bossStoryKicker.hidden = !dom.bossStoryKicker.textContent;
    dom.bossResultKicker.textContent = "點擊或按 Enter 關閉 · 5 秒後自動關閉";
    dom.bossResultText.textContent = result.sentence || result.message;
    const pressureDelta = result.pressureDelta || 0;
    const pressureText = pressureDelta === 0
      ? "0"
      : `${pressureDelta > 0 ? "+" : "-"}${Math.abs(pressureDelta)}`;
    const rows = [
      `資金：+$${formatNumber(result.reward || 0)}${result.penalty ? `（賭輸 -$${formatNumber(result.penalty)}）` : ""}`,
      `壓力：${pressureText}`,
    ];
    if (result.delayedCost) {
      rows.push(`延遲代價：${result.delayedCost.label}（10 分鐘${result.delayedCostReplaced ? "，取代上一筆" : ""}）`);
    }
    if (result.newAftermath) rows.push(`這件留下爛攤子：${result.newAftermath.label}`);
    else if (result.resolvedAftermath) rows.push("上一件爛攤子已處理");
    dom.bossResultRows.replaceChildren(...rows.map((row) => {
      const item = document.createElement("li");
      item.textContent = row;
      return item;
    }));
    dom.bossResult.hidden = false;
    dom.bossResult.setAttribute("tabindex", "-1");
    dom.bossResult.setAttribute("aria-label", "事件結果，點擊或按 Enter 關閉");
    dom.bossResult.focus();
    scheduleBossResultClose(5000);
  }

  function clearBossResultTimer() {
    if (!bossResultTimer) return;
    clearSafeTimer(bossResultTimer);
    bossResultTimer = null;
  }

  function scheduleBossResultClose(delay) {
    clearBossResultTimer();
    bossResultTimer = safeTimeout("timer", closeBoss, delay);
  }

  function closeBoss() {
    clearBossResultTimer();
    const wasResolved = bossResolved;
    const closedId = activeBossScenario?.id || "";
    if (wasResolved && !retireStoryPending) {
      pruneBossQueue();
      if (state.bossQueue.length) {
        // 處理完自動跳下一件（索引已指向移除後遞補上來的那件）。
        if (presentQueuedBoss(bossQueueIndex, { focusChoice: true })) return;
      }
    }
    bossOpen = false;
    bossResolved = false;
    activeBossScenario = null;
    bossPressureApplied = false;
    pressureWarned = false;
    renderBossPressure();
    renderQueueChip();
    dom.bossCard.classList.remove("is-result");
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    const focusTarget = state.bossQueue.length && dom.queueButton && !dom.queueButton.disabled
      ? dom.queueButton
      : bossReturnFocus;
    if (focusTarget && typeof focusTarget.focus === "function") focusTarget.focus();
    bossReturnFocus = null;
    if (!wasResolved) Sound.click();
    if (retireStoryPending) {
      // 退休流程裡沒有「之後再處理」，被放回佇列的那張直接丟掉，往下走完收尾或辦退休。
      if (closedId) state.bossQueue = state.bossQueue.filter((entry) => entry.id !== closedId);
      openRetireCloseoutChapter();
    }
  }

  const FINAL_WEEK_FALLBACKS = [
    { id: "final:desk", source: "工作室", label: "最後一箱雜物還沒收" },
    { id: "final:chat", source: "公司群組", label: "群組訊息還亮著" },
  ];

  function getFinalWeekChoices() {
    const open = getOpenAftermathEntries();
    if (open.length) return open.map((entry) => ({
      id: entry.id,
      source: entry.source,
      label: entry.label,
    }));
    return FINAL_WEEK_FALLBACKS;
  }

  function isFinalWeekPanelOpen() {
    return !dom.finalWeek.hidden && !dom.finalWeekBody.hidden;
  }

  function renderAftermathLedger() {
    const open = getOpenAftermathEntries();
    const show = isFinalCompany() && !state.retired && open.length > 0 && !state.finalWeek.resolvedId;
    const key = `${show}:${aftermathBoardOpen}:${open.map((entry) => entry.id).join("|")}`;
    if (key === lastAftermathRenderKey) return;
    lastAftermathRenderKey = key;
    dom.aftermathBoard.hidden = !(show && aftermathBoardOpen);
    dom.aftermathList.innerHTML = open
      .map((entry) => `<li>${escapeAttr(entry.label)}</li>`)
      .join("");
  }

  function renderFinalWeekChoices() {
    dom.finalWeekChoices.innerHTML = finalWeekThreads
      .map((entry) => `<button class="final-week-choice" type="button" data-final-week-id="${escapeAttr(entry.id)}">${escapeAttr(entry.label)}</button>`)
      .join("");
  }

  function maybeStartFinalWeek() {
    if (!isFinalCompany() || state.retired || state.finalWeek.used || startScreenOpen) return;
    if (getProgressRatio(state.coins, getRetireTarget()) < FINAL_STRETCH_PROGRESS) return;
    if (bossOpen || companyRuleOpen || reportOpen || collectionOpen || officeOpen || resignOpen || unpaidLeaveOpen || rageConfirmOpen || retireConfirmOpen || !dom.resignScene.hidden) return;
    state.finalWeek.used = true;
    state.finalWeek.triggered = true;
    finalWeekThreads = getFinalWeekChoices();
    const open = getOpenAftermathEntries();
    dom.finalWeekTitle.textContent = open.length
      ? "最後一週：把爛攤子收好"
      : "收尾儀式：把最後的東西收好";
    dom.finalWeekHint.textContent = open.length
      ? "只剩這一件爛攤子，處理好就能安心退休。"
      : "這是收尾儀式，不是漏掉的爛攤子：選一個收好就好。";
    dom.finalWeekBody.hidden = true;
    dom.finalWeek.hidden = false;
    renderFinalWeekChoices();
    renderAftermathLedger();
    showToast(open.length ? "最後一週：把爛攤子收好。" : "最後一週收尾儀式：沒有爛攤子，只是把桌上的東西收一收。", 3200);
    announce(dom.finalWeekTitle.textContent);
    finalWeekTimer = safeTimeout("timer", () => resolveFinalWeek(null), 20000);
    queueSave();
  }

  function openFinalWeekPanel() {
    if (!state.finalWeek.used || state.finalWeek.resolvedId || dom.finalWeek.hidden) return;
    dom.finalWeekBody.hidden = false;
    dom.finalWeekOpen.setAttribute("aria-expanded", "true");
    const first = dom.finalWeekChoices.querySelector("button");
    if (first) first.focus();
    announce(dom.finalWeekHint.textContent);
  }

  function resolveFinalWeek(entryId) {
    if (!state.finalWeek.used) return;
    if (entryId && state.finalWeek.resolvedId) return;
    const selected = entryId ? finalWeekThreads.find((entry) => entry.id === entryId) : null;
    const ignored = finalWeekThreads.filter((entry) => !selected || entry.id !== selected.id);
    for (const entry of finalWeekThreads) {
      if (!state.aftermathLog.some((item) => item.id === entry.id)) continue;
      resolveAftermathLogEntry(entry.id, selected && entry.id === selected.id ? "resolved" : "left");
    }
    state.finalWeek.resolvedId = selected?.id || "";
    state.finalWeek.resolvedLabel = selected?.label || "";
    state.finalWeek.resolvedSource = selected?.source || "";
    state.finalWeek.ignoredIds = ignored.map((entry) => entry.id);
    state.finalWeek.ignoredLabel = ignored[0]?.label || "";
    state.finalWeek.ignoredSource = ignored[0]?.source || "";
    state.bossAftermath = null;
    if (finalWeekTimer) {
      clearSafeTimer(finalWeekTimer);
      finalWeekTimer = null;
    }
    dom.finalWeek.hidden = true;
    dom.finalWeekBody.hidden = true;
    dom.finalWeekOpen.setAttribute("aria-expanded", "false");
    aftermathBoardOpen = false;
    renderAftermathLedger();
    showToast(selected
      ? (ignored.length ? `你處理了「${selected.label}」，其他留到退休後。` : `你處理了「${selected.label}」。`)
      : (ignored.length ? "你決定先下班，爛攤子留到退休後。" : "你決定先下班，把最後的東西留在桌上。"), 3200);
    queueSave();
  }

  function finalizeFinalWeekOnRetire() {
    if (!state.finalWeek.used) state.finalWeek.used = true;
    const open = getOpenAftermathEntries();
    if (open.length) {
      for (const entry of open) resolveAftermathLogEntry(entry.id, "left");
      state.finalWeek.ignoredIds = [...new Set([...(state.finalWeek.ignoredIds || []), ...open.map((entry) => entry.id)])];
      if (!state.finalWeek.ignoredLabel) state.finalWeek.ignoredLabel = open[0]?.label || "";
      if (!state.finalWeek.ignoredSource) state.finalWeek.ignoredSource = open[0]?.source || "";
    }
    state.bossAftermath = null;
    if (finalWeekTimer) {
      clearSafeTimer(finalWeekTimer);
      finalWeekTimer = null;
    }
    dom.finalWeek.hidden = true;
    dom.finalWeekBody.hidden = true;
    renderAftermathLedger();
  }

  function getFinalWeekCoda() {
    if (!state.finalWeek.triggered) return { kicker: "", text: "" };
    const resolved = state.finalWeek.resolvedLabel;
    const ignored = state.finalWeek.ignoredLabel;
    if (resolved && ignored) {
      return {
        kicker: "最後一週",
        text: `你處理了「${resolved}」，把「${ignored}」留在退休後。`,
      };
    }
    if (resolved) return { kicker: "最後一週", text: `你把「${resolved}」處理完了。` };
    if (ignored) return { kicker: "最後一週", text: `你沒有處理「${ignored}」，它留到退休後。` };
    return { kicker: "最後一週", text: "你把最後一週留在桌上，準時下班。" };
  }

  function getRunMemoryLine() {
    const resolved = state.aftermathLog.filter((entry) => entry.status === "resolved").length;
    const left = state.aftermathLog.filter((entry) => entry.status === "left").length;
    const playedDead = state.lifetime.bossPlayedDead || 0;
    const parts = [];
    if (resolved) parts.push(`處理 ${resolved} 件爛攤子`);
    if (left) parts.push(`留下 ${left} 件爛攤子`);
    if (playedDead) parts.push(`不作為 ${playedDead} 次`);
    if (!parts.length) parts.push("沒有留下爛攤子");
    const finalChoice = state.finalWeek.resolvedLabel
      ? `，最後處理了「${state.finalWeek.resolvedLabel}」`
      : state.finalWeek.ignoredLabel
        ? `，最後放掉了「${state.finalWeek.ignoredLabel}」`
        : "";
    return `這輪你${parts.join("、")}${finalChoice}。`;
  }

  function cancelBoss() {
    // 關閉卡片不結算：事件留在佇列裡，reload/回首頁後還在。
    clearBossResultTimer();
    bossOpen = false;
    bossResolved = false;
    activeBossScenario = null;
    bossPressureApplied = false;
    dom.bossCard.classList.remove("is-result");
    dom.bossResult.hidden = true;
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    bossReturnFocus = null;
    renderQueueChip();
  }

  function handleKeydown(event) {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (bossOpen && bossResolved) {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        closeBoss();
      }
      return;
    }
    if (bossOpen && !bossResolved && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      browseBoss(event.key === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (bossOpen && (event.key === "1" || event.key === "2" || event.key === "3")) {
      event.preventDefault();
      if (event.key === "3" && !activeBossScenario?.arc) return;
      resolveBoss(event.key === "1" ? "excel" : event.key === "2" ? "stare" : "dodge");
      return;
    }
    if (bossOpen && event.key === "Escape") {
      event.preventDefault();
      closeBoss();
      return;
    }
    if ((event.key === "c" || event.key === "C") && !startScreenOpen
      && !reportOpen && !collectionOpen && !companyRuleOpen && !officeOpen && !resignOpen) {
      collectAllCoins("keyboard");
      return;
    }
    if (isFinalWeekPanelOpen() && event.key === "Escape") {
      event.preventDefault();
      dom.finalWeekBody.hidden = true;
      dom.finalWeekOpen.setAttribute("aria-expanded", "false");
      return;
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
    if (event.key === "Escape" && collectionDetailOpen) {
      event.preventDefault();
      closeCollectionDetail();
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
      closePublicRestModal();
      return;
    }
    if (event.key === "Escape" && retireConfirmOpen) {
      event.preventDefault();
      closeRetireConfirm();
      return;
    }
    if (event.key === "Escape" && rageConfirmOpen) {
      event.preventDefault();
      closeRageConfirm();
      return;
    }
    if (event.key !== "Tab" || (!companyRuleOpen && !reportOpen && !collectionOpen && !officeOpen && !internOpen && !resignOpen && !unpaidLeaveOpen && !rageConfirmOpen && !retireConfirmOpen && !bossOpen)) return;

    const modal = collectionDetailOpen
      ? dom.collectionDetailModal
      : companyRuleOpen
        ? dom.companyRuleModal
      : bossOpen
        ? dom.bossRaid
        : studioOpen
          ? dom.studioModal
          : internOpen
            ? dom.internModal
            : unpaidLeaveOpen
              ? dom.unpaidLeaveModal
              : retireConfirmOpen
                ? dom.retireConfirmModal
                : rageConfirmOpen
                  ? dom.rageConfirmModal
                  : reportOpen
                    ? dom.reportModal
                    : officeOpen
                      ? dom.officeModal
                        : collectionOpen
                          ? dom.collectionModal
                          : dom.resignModal;
    trapFocus(event, modal);
  }

  function init() {
    pruneBossQueue();
    renderAll();
    renderQueueChip();
    renderAutoCoffeeSettings();
    renderAssistantSettings();
    setupAudioUnlock();

    bind(dom.coffeeButton, "click", () => drinkCoffee(), "coffeeButton");
    bind(dom.collectAllButton, "click", () => collectAllCoins("button"), "collectAllButton");
    bind(dom.queueButton, "click", openQueuedBoss, "queueButton");
    bind(dom.bossClose, "click", closeBoss, "bossClose");
    bind(dom.bossPrev, "click", () => browseBoss(-1), "bossPrev");
    bind(dom.bossNext, "click", () => browseBoss(1), "bossNext");
    bind(dom.autoChip, "click", () => {
      state.assistantAutoEnabled = !state.assistantAutoEnabled;
      renderAssistantSettings();
      renderInternChip();
      Sound.click();
      showToast(state.assistantAutoEnabled
        ? "助手處理公文已開：擱置太久的一般公文會自動以穩健方式處理。"
        : "助手處理公文已關：公文要自己處理。", 2600, 1, { key: "assistant-setting" });
      queueSave();
      if (state.assistantAutoEnabled) maybeAssistantAutoProcess();
    }, "autoChip");
    bind(dom.autoCoffeeToggle, "click", () => {
      state.autoCoffeeEnabled = !state.autoCoffeeEnabled;
      renderAutoCoffeeSettings();
      Sound.click();
      showToast(state.autoCoffeeEnabled
        ? `自動咖啡已開：壓力 ≥${state.autoCoffeeThreshold}% 自動買。`
        : isFinalCompany() ? "自動咖啡已關：壓力要自己顧，100% 會強制公休。" : "自動咖啡已關：壓力要自己顧，封頂 100%。", 2600, 1, { key: "auto-coffee-setting" });
      queueSave();
      maybeAutoCoffee();
    }, "autoCoffeeToggle");
    bind(dom.autoCoffeeThreshold, "change", () => {
      const value = Number(dom.autoCoffeeThreshold.value);
      if (AUTO_COFFEE_THRESHOLDS.includes(value)) state.autoCoffeeThreshold = value;
      renderAutoCoffeeSettings();
      queueSave();
      maybeAutoCoffee();
    }, "autoCoffeeThreshold");
    bind(dom.employeeButton, "click", quoteEmployee, "employeeButton");
    bind(dom.deskFileStack, "click", openCollection, "deskFileStack");
    bind(dom.reportButton, "click", openReport, "reportButton");
    bind(dom.deskReportButton, "click", openReport, "deskReportButton");
    bind(dom.reportRuleButton, "click", openRuleFromReport, "reportRuleButton");
    bind(dom.desktopReportRuleButton, "click", openRuleFromReport, "desktopReportRuleButton");
    bind(dom.officeButton, "click", openOffice, "officeButton");
    bind(dom.officeClose, "click", closeOffice, "officeClose");
    bind(dom.officeModal.querySelector(".modal-backdrop"), "click", closeOffice, "officeModal");
    bind(dom.officeUpgrade, "click", upgradeOffice, "officeUpgrade");
    bind(dom.reportClose, "click", closeReport, "reportClose");
    bind(dom.reportModal.querySelector(".modal-backdrop"), "click", closeReport, "reportModal");
    bind(dom.startButton, "click", enterGameFromStart, "startButton");
    bind(dom.startCollectionButton, "click", openCollection, "startCollectionButton");
    bind(dom.startMuteButton, "click", toggleMute, "startMuteButton");
    bind(dom.unpaidLeaveCancel, "click", closePublicRestModal, "unpaidLeaveCancel");
    bind(dom.unpaidLeaveConfirm, "click", confirmPublicRest, "unpaidLeaveConfirm");
    bind(dom.unpaidLeaveModal.querySelector(".modal-backdrop"), "click", closePublicRestModal, "unpaidLeaveModal");
    bind(dom.collectionButton, "click", openCollection, "collectionButton");
    bind(dom.collectionClose, "click", closeCollection, "collectionClose");
    bind(dom.collectionModal.querySelector(".modal-backdrop"), "click", closeCollection, "collectionModal");
    dom.collectionModal.querySelectorAll("[data-collection-tab]").forEach((button) => {
      bind(button, "click", () => switchCollectionTab(button.dataset.collectionTab), "collection-tab");
    });
    bind(dom.collectionModal, "click", (event) => {
      const card = event.target instanceof Element ? event.target.closest(".collection-card") : null;
      if (card) openCollectionDetail(card);
    }, "collection-card");
    bind(dom.collectionModal, "keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const card = event.target instanceof Element ? event.target.closest(".collection-card") : null;
      if (!card) return;
      event.preventDefault();
      openCollectionDetail(card);
    }, "collection-card-key");
    bind(dom.collectionDetailClose, "click", closeCollectionDetail, "collectionDetailClose");
    bind(dom.collectionDetailModal.querySelector(".modal-backdrop"), "click", closeCollectionDetail, "collectionDetailModal");
    bind(dom.makeReceiptButton, "click", generateReceipt, "makeReceiptButton");
    bind(dom.desktopMakeReceiptButton, "click", generateReceipt, "desktopMakeReceiptButton");
    dom.downloadReceipt.addEventListener("click", () => Sound.click());
    dom.desktopDownloadReceipt.addEventListener("click", () => Sound.click());
    dom.downloadCertificate.addEventListener("click", () => Sound.click());
    bind(dom.certificateZoomButton, "click", () => {
      Sound.click();
      toggleCertificateZoom();
    }, "certificateZoom");
    bind(dom.rehireButton, "click", rehire, "rehireButton");
    bind(dom.epilogueCertificateButton, "click", openCertificateFromEpilogue, "epilogueCertificateButton");
    bind(dom.epilogueModal.querySelector(".modal-backdrop"), "click", openCertificateFromEpilogue, "epilogueModal");
    bind(dom.startStudioButton, "click", handleStudioPrimary, "startStudioButton");
    bind(dom.studioBackButton, "click", backToStudioName, "studioBackButton");
    bind(dom.internClose, "click", closeInternModal, "internClose");
    bind(dom.internModal.querySelector(".modal-backdrop"), "click", closeInternModal, "internModal");
    bind(dom.companyRuleClose, "click", closeCompanyRuleModal, "companyRuleClose");
    bind(dom.companyRuleConfirm, "click", confirmCompanyRule, "companyRuleConfirm");
    bind(dom.companyRuleModal.querySelector(".modal-backdrop"), "click", closeCompanyRuleModal, "companyRuleModal");
    bind(dom.studioNameInput, "keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleStudioPrimary();
      }
    }, "studioNameInput");
    bind(dom.resignButton, "click", () => {
      if (isFinalCompany()) openRetireConfirm();
      else startResign("glory");
    }, "resignButton");
    bind(dom.rageButton, "click", () => {
      if (isUnpaidLeaveToday()) startNextDay();
      else if (isFinalCompany()) openPublicRestModal();
      else openRageConfirm();
    }, "rageButton");
    bind(dom.rageConfirmCancel, "click", closeRageConfirm, "rageConfirmCancel");
    bind(dom.rageConfirmConfirm, "click", confirmRageQuit, "rageConfirmConfirm");
    bind(dom.rageConfirmModal.querySelector(".modal-backdrop"), "click", closeRageConfirm, "rageConfirmModal");
    bind(dom.retireConfirmCancel, "click", closeRetireConfirm, "retireConfirmCancel");
    bind(dom.retireConfirmStart, "click", confirmRetirement, "retireConfirmStart");
    for (const button of dom.finalDecisionOptions.querySelectorAll("[data-final-outcome]")) {
      bind(button, "click", () => chooseFinalOutcome(button.dataset.finalOutcome), `finalDecision:${button.dataset.finalOutcome}`);
    }
    bind(dom.retireConfirmModal.querySelector(".modal-backdrop"), "click", closeRetireConfirm, "retireConfirmModal");
    bind(dom.bossExcel, "click", () => resolveBoss("excel"), "bossExcel");
    bind(dom.bossStare, "click", () => resolveBoss("stare"), "bossStare");
    bind(dom.bossDodge, "click", () => resolveBoss("dodge"), "bossDodge");
    bind(dom.bossResult, "click", closeBoss, "bossResult");
    bind(dom.finalWeekOpen, "click", openFinalWeekPanel, "finalWeekOpen");
    bind(dom.finalWeekSkip, "click", () => resolveFinalWeek(null), "finalWeekSkip");
    bind(dom.finalWeekChoices, "click", (event) => {
      const button = event.target.closest("[data-final-week-id]");
      if (!button) return;
      resolveFinalWeek(button.dataset.finalWeekId);
    }, "finalWeekChoices");
    bind(dom.muteButton, "click", toggleMute, "muteButton");
    bind(dom.homeButton, "click", goHome, "homeButton");

    if (state.retired) {
      pendingResign = getRetirementData();
      recordRetirement(pendingResign);
      openEpilogue();
      return;
    }
    openStartScreen();

    bind(document, "keydown", handleKeydown, "keydown");
    bind(document, "pointerover", handleDetailPointerOver, "pointerover");
    bind(document, "pointerout", handleDetailPointerOut, "pointerout");
    bind(document, "focusin", handleDetailFocusIn, "focusin");
    bind(document, "focusout", handleDetailFocusOut, "focusout");
    bind(document, "click", handleDetailClick, "detail-click");
    bind(window, "scroll", () => hideDetail(), "scroll", true);
    bind(window, "resize", () => {
      hideDetail();
      scheduleDesktopSidebar();
      }, "resize-layout");
    bind(document, "visibilitychange", () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        stopLiveEvents();
        persist();
      } else {
        const awayMs = hiddenAt ? Date.now() - hiddenAt : 0;
        hiddenAt = 0;
        lastTickAt = Date.now();
        if (!hasStartedThisSession || startScreenOpen || state.retired || pendingResign) return;
        if (shouldReturnHome(awayMs)) {
          returnHomeAfterAway();
          return;
        }
        startLiveLoops();
      }
    }, "visibilitychange");
    bind(window, "pagehide", (event) => {
      if (hasStartedThisSession && !startScreenOpen && !state.retired && !pendingResign) {
        collectAllCoins("auto");
      }
      persist();
      stopLiveEvents();
      if (!event.persisted) {
        clearAllSafeTimers();
        mainLoopTimer = null;
      }
    }, "pagehide");
    bind(window, "beforeunload", persist, "beforeunload");
    bind(window, "pageshow", () => {
      lastTickAt = Date.now();
      if (!mainLoopTimer) mainLoopTimer = safeInterval("tick", tick, 1000);
    }, "pageshow");
    bind(window, "resize", () => window.requestAnimationFrame(positionEmployeeBubble), "resize");

    mainLoopTimer = safeInterval("tick", tick, 1000);

    safeTimeout("timer", () => {
      if (!startScreenOpen && !reportOpen && !collectionOpen && !resignOpen && !bossOpen && !isUnpaidLeaveToday()) {
        showEmployeeBubble(isFinalCompany() ? "今天也……勉強當老闆吧。" : "今天也……勉強上班吧。", 2800);
      }
    }, 600);
  }

  function installDebugApi() {
    if (!new URLSearchParams(window.location.search).has("debug")) return;

    const RealDate = window.__realDate || window.Date;
    window.__realDate = RealDate;

    const setProgress = (value) => {
      const target = getWorkdayTarget();
      const amount = clampInt(target * clamp(Number(value) || 0, 0, 1), 0, 99999999);
      // 進度（時鐘／海報／時段倍率）一律讀 state.coins，只寫 today.earned 會讓畫面停在原地。
      state.coins = amount;
      state.today.earned = amount;
      Renderer.invalidate();
      renderAll();
      queueSave();
      return getWorkdayProgress();
    };

    const setTime = () => {
      Renderer.invalidate();
      renderAll();
      return formatWorkdayClock(getWorkdayClockMinutes());
    };

    const resetTime = () => setTime();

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

    const setCompany = (value) => {
      activeCompanyIndex = clampInt(value, 0, COMPANIES.length - 1);
      state.companyIndex = activeCompanyIndex;
      state.today = freshToday();
      bossPressure = 0;
      pressureWarned = false;
      addCompanyCustomers(activeCompanyIndex);
      retirementMilestone = isFinalCompany()
        ? getRetirementMilestoneIndex(getProgressRatio(state.coins, getRetireTarget()))
        : 0;
      markCompanyVisit(activeCompanyIndex);
      state.bossQueue = [];
      state.forcedRestUntil = 0;
      Renderer.invalidate();
      resetReceiptState();
      renderAll();
      renderAftermathLedger();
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

    const setPressure = (value) => {
      bossPressure = clamp(toNumber(value), 0, BOSS_PRESSURE_MAX);
      renderBossPressure();
      return bossPressure;
    };

    const snapshot = () => ({
      clock: dom.clockTime.textContent,
      date: dom.clockDate.textContent,
      sign: dom.signSubtitle.textContent,
      phoneClass: dom.phone.className,
      rank: dom.deskRankTitle.textContent,
      face: dom.faceText.textContent,
      coins: state.coins,
      pressure: bossPressure,
      companyIndex: activeCompanyIndex,
      company: getCompany(activeCompanyIndex).name,
      studioName: state.studioName,
      lifetimeEarned: state.lifetime.earned,
      rageHidden: dom.rageButton.hidden,
      resignDisabled: dom.resignButton.disabled,
      queue: state.bossQueue.map((entry) => entry.id),
      baseIncomePerSecond: getBaseIncomePerSecond(),
      eventCoefficient: getCurrentEventCoefficient(),
      coinRatePerSecond: getCoinRatePerSecond(),
      coinSpawnIntervalMs: getCoinSpawnIntervalMs(),
      autoCoffeeEnabled: state.autoCoffeeEnabled,
      autoCoffeeThreshold: state.autoCoffeeThreshold,
      assistantAutoEnabled: state.assistantAutoEnabled,
      bossQueueIndex,
      forcedRestRemainingMs: getForcedRestRemainingMs(),
    });

    let coinAuditBaseline = null;
    const resetCoinAudit = () => {
      coinAuditBaseline = {
        coins: state.coins,
        earned: state.lifetime.earned,
        spent: state.lifetime.spent,
      };
      return { ...coinAuditBaseline };
    };
    const getCoinAudit = () => {
      if (!coinAuditBaseline) resetCoinAudit();
      const earnedDelta = state.lifetime.earned - coinAuditBaseline.earned;
      const spentDelta = state.lifetime.spent - coinAuditBaseline.spent;
      const expected = coinAuditBaseline.coins + earnedDelta - spentDelta;
      return {
        baseline: { ...coinAuditBaseline },
        coins: state.coins,
        earnedDelta,
        spentDelta,
        expected,
        unexplained: state.coins - expected,
      };
    };

    window.setGameTime = setTime;
    window.setGameProgress = setProgress;
    window.setGameCoins = setCoins;
    window.setGameLifetimeEarned = setLifetimeEarned;
    window.setGameCompany = setCompany;
    window.setGameResignCount = setResignCount;
    window.setGameOffice = setOffice;
    window.setPressure = setPressure;
    window.gameSnapshot = snapshot;
    window.__barelyDebug = {
      setTime,
      resetTime,
      setProgress,
      setCoins,
      setLifetimeEarned,
      resetCoinAudit,
      getCoinAudit,
      setCompany,
      setCompanyStances: (stances) => {
        state.companyStances = sanitizeCompanyStances(stances);
        renderAll();
        queueSave();
      },
      setResignCount,
      setStartingCapital: (value) => {
        state.startingCapital = clampInt(value, 0, 99999999);
        renderAll();
        queueSave();
      },
      setOffice,
      setBossCounts: (dodged, caught) => {
        state.today.bossDodged = clampInt(dodged, 0, 999999);
        state.today.bossCaught = clampInt(caught, 0, 999999);
        renderAll();
      },
      setAftermathLog: (entries) => {
        state.aftermathLog = sanitizeAftermathLog(entries);
        state.bossAftermath = state.aftermathLog.find((entry) => entry.status === "open") || null;
        lastAftermathRenderKey = "";
        renderAftermathLedger();
        queueSave();
        return state.aftermathLog;
      },
      startFinalWeek: () => {
        maybeStartFinalWeek();
        return Boolean(state.finalWeek.used);
      },
      resolveFinalWeek: (id = null) => {
        resolveFinalWeek(id);
        return JSON.parse(JSON.stringify(state.finalWeek));
      },
      setBossPlayedDead: (value) => {
        state.lifetime.bossPlayedDead = clampInt(value, 0, 9999999);
        renderAll();
        queueSave();
        return state.lifetime.bossPlayedDead;
      },
      openInternModal,
      closeInternModal,
      openCompanyRule: (index = activeCompanyIndex) => openCompanyRuleModal(index, true),
      closeCompanyRule: closeCompanyRuleModal,
      showOfficeHint,
      collectAllCoins,
      enqueueBoss: () => enqueueBossEvent({ force: true }),
      openQueue: () => openQueuedBoss(),
      startBoss: () => {
        enqueueBossEvent({ force: true });
        return openQueuedBoss();
      },
      getQueue: () => JSON.parse(JSON.stringify(state.bossQueue)),
      setBossQueue: (entries) => {
        state.bossQueue = sanitizeBossQueue(entries);
        bossQueueIndex = 0;
        renderQueueChip();
        renderInternChip();
        queueSave();
        return JSON.parse(JSON.stringify(state.bossQueue));
      },
      setAssistantCooldownUntil: (value) => {
        assistantCooldownUntil = clampInt(value, 0, Number.MAX_SAFE_INTEGER);
        renderInternChip();
        return assistantCooldownUntil;
      },
      scheduleBossGeneration: (delay = 1000) => scheduleBossGeneration(delay),
      pressure: () => bossPressure,
      pressureGainPerSecond: () => getPressureGainPerSecond(),
      incomeMultiplier: (source = "customer") => getIncomeMultiplier(source),
      setPressure,
      forceRest: () => {
        startForcedRest();
        return getForcedRestRemainingMs();
      },
      simulateAway: (ms = AWAY_HOME_MS) => {
        if (!hasStartedThisSession || startScreenOpen || state.retired || pendingResign) return false;
        if (!shouldReturnHome(ms)) return false;
        returnHomeAfterAway();
        return true;
      },
      setAutoCoffee: (enabled, threshold = state.autoCoffeeThreshold) => {
        state.autoCoffeeEnabled = Boolean(enabled);
        if (AUTO_COFFEE_THRESHOLDS.includes(Number(threshold))) state.autoCoffeeThreshold = Number(threshold);
        renderAutoCoffeeSettings();
        queueSave();
        return { enabled: state.autoCoffeeEnabled, threshold: state.autoCoffeeThreshold };
      },
      setAssistantAuto: (enabled) => {
        state.assistantAutoEnabled = Boolean(enabled);
        renderAssistantSettings();
        renderInternChip();
        queueSave();
        return state.assistantAutoEnabled;
      },
      assistantAutoProcess: (now = Date.now()) => maybeAssistantAutoProcess(now),
      browseBoss: (delta = 1) => browseBoss(delta),
      getBossQueueIndex: () => bossQueueIndex,
      setCoffeeCooldown: (seconds = 0) => {
        const remaining = Math.max(0, Number(seconds) || 0);
        lastCoffeeAt = Date.now() - COFFEE_COOLDOWN_MS + remaining * 1000;
        Renderer.invalidate();
        renderAll();
        return remaining;
      },
      coinInfo: () => ({
        ratePerSecond: getCoinRatePerSecond(),
        nominalCoinValue: getNominalCoinValue(),
        spawnIntervalMs: getCoinSpawnIntervalMs(),
        deskCoins: dom.coinLayer.querySelectorAll('.coin:not([data-collected="1"])').length,
        autoCollectCount,
        coinAccrualMs,
      }),

      toast: (text, duration, priority, options) => showToast(text, duration, priority, options),
      clearToasts,
      dropCoins: (count = 1) => spawnCoins(clampInt(count, 0, MAX_COINS)).length,
      snapshot,
      getFinalBossPool: () => getFinalBossEvents().map((event) => ({
        id: event.id,
        title: event.title,
        minProgress: event.minProgress || 0,
      })),
      getPacingReport: () => buildPacingReport(),
      getStoryMechanics: () => ({
        coinRatePerSecond: getCoinRatePerSecond(),
        baseIncomePerSecond: getBaseIncomePerSecond(),
        eventCoefficient: getCurrentEventCoefficient(),
        eventRewardMultiplier: getEventRewardMultiplier(),
        stanceTier: getStanceTier(),
        stanceEventFactor: getStanceEventFactor(),
      }),
      getMeta: () => JSON.parse(JSON.stringify(meta)),
      getState: () => ({ ...JSON.parse(JSON.stringify(state)), pressure: bossPressure }),
    };
    console.info("barely-working debug API ready: enqueueBoss / openQueue / getQueue / coinInfo / setPressure / forceRest / simulateAway / gameSnapshot / getPacingReport");
  }

  function boot() {
    window.addEventListener("error", (event) => reportRuntimeError("window.error", event.error || event.message));
    window.addEventListener("unhandledrejection", (event) => reportRuntimeError("unhandledrejection", event.reason));
    const start = () => {
      safeRun("init", init);
      safeRun("installDebugApi", installDebugApi);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  }

  boot();
})();
