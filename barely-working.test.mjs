import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import {
  createFreshLifetime,
  createFreshToday,
  formatNumber,
  getProgressRatio,
  getRank,
  getRankComment,
  getResignThreshold,
  getRetirementAmount,
  getFounderDefaultStance,
  getRetirementTitleInfo,
  RETIREMENT_TITLE_ORDER,
  RETIREMENT_TITLE_CONDITIONS,
  RETIREMENT_TITLE_QUOTES,
  getRetirementEnding,
  getOldBossEpilogue,
  getInternEpilogue,
  getAiEpilogue,
  getBaseIncome,
  getEventCoefficient,
  getEventReward,
  getPressureIncomeMultiplier,
  shouldAutoCollectCoins,
  enqueueEventQueue,
  queueKindOf,
  countQueueKind,
  firstQueueIndexOfKind,
  stepQueueIndexOfKind,
  queueKindPosition,
  AWAY_HOME_MS,
  shouldReturnHome,
  EVENT_QUEUE_MAX,
  COIN_AUTO_COLLECT_COUNT,
  getDerivedCompanyIndex,
  mergeFlagMaps,
  mergeCountMaps,
  shouldPauseAutomation,
  getStanceCounts,
  STANCE_ALIGNMENTS,
} from "./apps/barely-working/game-state.js";
import {
  INTERN_UNLOCK_COMPANY_INDEX,
  COMPANY_BASE_INCOME,
  MAX_COINS,
  PRESSURE_GAIN_PER_SECOND,
  FORCED_REST_MS,
  AUTO_COFFEE_DEFAULT_THRESHOLD,
  AUTO_COFFEE_THRESHOLDS,
  EVENT_COEFFICIENTS,
  FIRST_BOSS_MIN_MS,
  STARTING_CAPITAL_CAP,
  COMPANY_RULES,
  getCommonRuleNotes,
  getCompanyCulture,
  COMPANY_STANCE_OPTIONS,
  COMPANY_DRINKS,
  COMPANY_STANCE_EVENTS,
  FINAL_BUSINESS_EVENTS,
  BOSS_FAIL_COST_PERCENT,
  BOSS_FAIL_COST_CAP,
  OLD_BOSS_STORY_EVENTS,
  INTERN_STORY_EVENTS,
  AI_STORY_EVENTS,
  STORY_EVENTS,
  BOSS_WEEKDAY_NOTES,
  CHILL_BOSS_WEEKDAY_NOTES,
  COMPANY_UNLOCK_RESIGNS,
  COMPANIES,
  COLLEAGUES,
  OFFICE_LEVELS,
  RETIREMENT_MILESTONES,
  RETIRE_THRESHOLD,
  RANKS,
  RANDOM_EVENTS,
  TUTORIAL_BOSS_SCENARIOS,
  J_BOSS_SCENARIOS,
  J_LATE_BOSS_SCENARIOS,
  J_FINALE_BOSS_SCENARIOS,
  FINAL_STRETCH_PROGRESS,
  FINAL_STRETCH_BOSS_DELAY_MULTIPLIER,
  WORKDAY_START_MINUTES,
  WORKDAY_END_MINUTES,
  WORKDAY_WINDOWS,
  COMPANY_ESTIMATED_MINUTES,
  NON_FINAL_INTERVAL_SPEED_MULTIPLIER,
  BOSS_MIN_MS,
  BOSS_MAX_MS,
  BOSS_PRESSURE_MAX,
  BOSS_PRESSURE_RELIEF,
  BOSS_PRESSURE_PER_COFFEE,
  COFFEE_RELIEF_PER_COMPANY,
  FINAL_COFFEE_PRESSURE_RELIEF,
  FINAL_EVENT_SOFT_PRESSURE,
  FINAL_EVENT_HARD_PRESSURE,
  FINAL_EVENT_TIMEOUT_PRESSURE,
  FINAL_EVENT_DODGE_PRESSURE,
  RECEIPT_COMMENTS,
  STUDIO_RECEIPT_COMMENTS,
} from "./apps/barely-working/game-data.js";

test("事件 desc 不得使用「公文送達後」樣板文字，且文案不超字數上限", () => {
  const stance = Object.values(COMPANY_STANCE_EVENTS).flatMap((company) => Object.values(company).flat());
  const general = [
    ...stance,
    ...FINAL_BUSINESS_EVENTS,
    ...J_BOSS_SCENARIOS,
    ...J_LATE_BOSS_SCENARIOS,
    ...J_FINALE_BOSS_SCENARIOS,
    ...RANDOM_EVENTS.weekday,
    ...RANDOM_EVENTS.weekend,
  ];
  const story = [...STORY_EVENTS];
  for (const event of [...general, ...story]) {
    assert.ok(!event.desc?.includes("公文送達後"), `${event.id || event.title} desc 仍是樣板文字`);
  }
  // 字數上限（含標點）：一般標題≤16、選項≤12；故事標題≤20、說明≤24、選項≤14。
  const len = (value) => [...(value || "")].length;
  const check = (events, limits) => {
    for (const event of events) {
      const label = event.id || event.title;
      assert.ok(len(event.title) <= limits.title, `${label} 標題 ${len(event.title)} 字超過 ${limits.title}：${event.title}`);
      if (limits.desc) {
        assert.ok(len(event.desc) <= limits.desc, `${label} 說明 ${len(event.desc)} 字超過 ${limits.desc}：${event.desc}`);
      }
      assert.ok(len(event.soft.action) <= limits.action, `${label} 穩選項 ${len(event.soft.action)} 字超過 ${limits.action}：${event.soft.action}`);
      assert.ok(len(event.hard.action) <= limits.action, `${label} 硬選項 ${len(event.hard.action)} 字超過 ${limits.action}：${event.hard.action}`);
    }
  };
  check(general, { title: 16, action: 12 });
  check(story, { title: 20, desc: 24, action: 14 });
});

test("離職門檻依次數遞增", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 8].map(getResignThreshold), [700, 1150, 2500, 4550, 7508, 55646]);
  assert.equal([0, 1, 2, 3].reduce((sum, count) => sum + getResignThreshold(count), 0), 8900);
});

test("職稱依離職次數提升，辭退滿 4 次改創辦人職稱", () => {
  assert.equal(getRank(0).title, "試用期觀察員");
  assert.equal(getRank(1).multiplier, 1.2);
  assert.equal(getRank(3), RANKS[RANKS.length - 1]);
  assert.equal(getRank(999).title, "創辦人");
});

test("辭退老闆進度會限制在 0 到 1", () => {
  assert.equal(getProgressRatio(0, 300), 0);
  assert.equal(getProgressRatio(150, 300), 0.5);
  assert.equal(getProgressRatio(900, 300), 1);
  assert.equal(getProgressRatio(100, 0), 0);
});

test("退休金額只計算目前存款，不重複加創業金", () => {
  assert.equal(getRetirementAmount(301), 301);
  assert.equal(getRetirementAmount(1000000), 1000000);
  assert.equal(getRetirementAmount(-10), 0);
});

test("退休結局依 B-E 立場計票決定", () => {
  // C 公司穩健 = 擁抱變化 (pivot)、硬派 = 站穩腳步 (stable)
  const cases = [
    [{ 1: "stage", 2: "pivot", 3: "loyal", 4: "calm" }, "體制內模範生", 4, 0],
    [{ 1: "stage", 2: "pivot", 3: "loyal", 4: "hustle" }, "口嫌體正直社畜", 3, 1],
    [{ 1: "stage", 2: "stable", 3: "leave", 4: "calm" }, "口嫌體正直社畜", 2, 2],
    [{ 1: "stage", 2: "pivot", 3: "leave", 4: "hustle" }, "精緻利己主義者", 2, 2],
    [{ 1: "stage", 2: "stable", 3: "leave", 4: "hustle" }, "精緻利己主義者", 1, 3],
    [{ 1: "boundary", 2: "stable", 3: "leave", 4: "hustle" }, "職場整頓大師", 0, 4],
  ];
  for (const [stances, title, conservative, rebellious] of cases) {
    const info = getRetirementTitleInfo(stances);
    assert.equal(info.title, title);
    assert.equal(info.conservative, conservative);
    assert.equal(info.rebellious, rebellious);
    assert.ok(info.quote);
  }
  assert.equal(
    getRetirementTitleInfo({ 1: "stage", 2: "pivot", 3: "loyal", 4: "calm" }).quote,
    "恭喜，你成功把老闆的畫餅，消化成了自己的信仰。",
  );
});

test("退休稱號缺票時以創辦人預設補票，不 fallthrough 成整頓大師", () => {
  const none = getRetirementTitleInfo({});
  assert.equal(none.title, "精緻利己主義者");
  assert.equal(none.conservative, 1);
  assert.equal(none.rebellious, 0);
  const founderOnly = getRetirementTitleInfo({ 4: "calm" });
  assert.equal(founderOnly.title, "精緻利己主義者");
  assert.equal(founderOnly.conservative, 1);
  // B-D 反抗 2:保守 1、創辦人未確認 -> 預設 hustle 補票，與 lead 判定一致
  const missingFounder = getRetirementTitleInfo({ 1: "stage", 2: "stable", 3: "leave" });
  assert.equal(missingFounder.title, "精緻利己主義者");
  assert.equal(missingFounder.conservative, 1);
  assert.equal(missingFounder.rebellious, 3);
  assert.equal(getRetirementEnding({ stanceId: "hustle" }).codaKicker, "最後一位訪客：鸚鵡");
});

test("Story 後章 requiresFlag 都包含 missed，跳章可用 missed 路線續接", () => {
  for (const event of STORY_EVENTS) {
    if (!event.requiresFlag) continue;
    assert.ok(event.requiresFlag.values.includes("missed"), event.id);
    const earlier = STORY_EVENTS.filter(
      (other) => other.arc === event.arc && (other.chapter || 0) < (event.chapter || 0),
    );
    assert.ok(earlier.length >= 1, event.id);
    assert.ok(earlier.every((other) => other.company <= event.company), event.id);
  }
});

test("E 終局選擇會改寫退休稱號與結局", () => {
  const sold = getRetirementTitleInfo({ 1: "stage", 2: "pivot", 3: "loyal", 4: "calm" }, "sold");
  assert.equal(sold.title, "財富自由");
  assert.equal(getRetirementEnding({ finalBusinessOutcome: "sold" }).codaKicker, "最後一位訪客：二手車業務");
  const independent = getRetirementTitleInfo({ 1: "boundary", 2: "stable", 3: "leave", 4: "hustle" }, "independent");
  assert.equal(independent.title, "獨立上市");
  assert.equal(getRetirementEnding({ finalBusinessOutcome: "independent" }).codaKicker, "最後一位訪客：交易所警衛");
  const partner = getRetirementTitleInfo({ 1: "stage", 2: "pivot", 3: "loyal", 4: "calm" }, "partner");
  assert.equal(partner.title, "共同經營");
  assert.equal(getRetirementEnding({ finalBusinessOutcome: "partner" }).codaKicker, "最後一位訪客：第一位合夥人");
});

test("退休稱號圖鑑資料完整", () => {
  assert.deepEqual(RETIREMENT_TITLE_ORDER, [
    "體制內模範生",
    "口嫌體正直社畜",
    "精緻利己主義者",
    "職場整頓大師",
    "財富自由",
    "獨立上市",
    "共同經營",
  ]);
  for (const title of RETIREMENT_TITLE_ORDER) {
    assert.ok(RETIREMENT_TITLE_QUOTES[title]);
    assert.ok(RETIREMENT_TITLE_CONDITIONS[title]);
  }
});

test("E 預設方向依 B-D 多數決定", () => {
  assert.equal(getFounderDefaultStance({ 1: "stage", 2: "pivot", 3: "leave" }), "calm");
  assert.equal(getFounderDefaultStance({ 1: "stage", 2: "stable", 3: "leave" }), "hustle");
  assert.equal(getFounderDefaultStance({ 1: "boundary", 2: "stable", 3: "leave" }), "hustle");
});

test("不會再出現第二輪：runsCompleted 只作統計，結局收藏保留", async () => {
  const [game, gameData, gameState, index] = await Promise.all([
    readFile(new URL("./apps/barely-working/game.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/game-data.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/game-state.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/index.html", import.meta.url), "utf8"),
  ]);
  for (const source of [game, gameData, gameState, index]) {
    assert.doesNotMatch(source, /secondRun|SECOND_RUN|second-run|第二輪|上一輪|lastRunStory|requiresRuns/);
  }
  // runsCompleted 只載入與累加，不參與任何條件判斷；結局收藏照常保留。
  assert.match(game, /runsCompleted: clampInt/);
  assert.match(game, /meta\.runsCompleted \+= 1/);
  assert.doesNotMatch(game, /runsCompleted\s*(>=|<=|===|!==|>|<)/);
  assert.match(game, /meta\.endingsSeen\[data\.endingTitle\] = true/);
  assert.doesNotMatch(getOldBossEpilogue("mentor"), /第二輪/);
  assert.doesNotMatch(getInternEpilogue("mentor"), /第二輪/);
  assert.doesNotMatch(getAiEpilogue("partner"), /第二輪/);
});

test("退休結局保留工作室描述與收尾", () => {
  const calm = getRetirementEnding({ stanceId: "calm" });
  assert.equal(calm.lead, "你把工作室留成一間晚上七點會關燈的公司。");
  assert.equal(calm.codaKicker, "最後一位訪客：掃地阿姨");
  assert.equal(calm.title, undefined);
  assert.equal(calm.quote, undefined);
  const hustle = getRetirementEnding({ stanceId: "hustle" });
  assert.match(hustle.lead, /營業額漂亮/);
  assert.equal(hustle.codaKicker, "最後一位訪客：鸚鵡");
});

test("工作室立場有各自的便利貼", () => {
  assert.deepEqual(CHILL_BOSS_WEEKDAY_NOTES, [
    "準時\n下班\n別加班",
    "公司\n沒倒\n就算贏",
    "有事\n明天\n再說吧",
    "開會\n取消\n去吃飯",
    "別問\n進度\n先喝水",
    "下午\n請喝\n星巴克",
    "下班\n嚴禁\n傳訊息",
  ]);
  assert.equal(CHILL_BOSS_WEEKDAY_NOTES.length, BOSS_WEEKDAY_NOTES.length);
  assert.notDeepEqual(CHILL_BOSS_WEEKDAY_NOTES, BOSS_WEEKDAY_NOTES);
});

test("E 立場有自己的 Motto 與核心文化", () => {
  const [calm, hustle] = COMPANY_STANCE_OPTIONS[4].options;
  assert.equal(calm.motto, "工作不是生活");
  assert.equal(hustle.motto, "工作就是生活");
  assert.equal(calm.kpi, undefined);
  assert.equal(hustle.kpi, undefined);
  assert.match(getCompanyCulture(4, "calm"), /準時下班是不可侵犯的信仰/);
  assert.match(getCompanyCulture(4, "hustle"), /24 小時待命是向心力的自然流露/);
  assert.equal(getCompanyCulture(4), "", "還沒投票沒有核心文化");
});

test("E 的壓力數值", () => {
  assert.equal(FINAL_COFFEE_PRESSURE_RELIEF, 26);
  assert.equal(PRESSURE_GAIN_PER_SECOND[4], 0.75);
  assert.equal(FINAL_EVENT_DODGE_PRESSURE, -10);
  assert.equal(FINAL_EVENT_SOFT_PRESSURE, -8);
  assert.equal(FINAL_EVENT_HARD_PRESSURE, 10);
  assert.equal(FINAL_EVENT_TIMEOUT_PRESSURE, 5);
});

test("E 的客戶改稿事件是收入與壓力取捨", () => {
  const event = COMPANY_STANCE_EVENTS[4].calm.find((item) => item.id === "g_biz_01");
  assert.ok(event);
  assert.equal(event.soft.role, "直接開噴");
  assert.equal(event.soft.reward, 0);
  assert.equal(event.soft.pressure, -12);
  assert.equal(event.hard.role, "加錢就改");
  assert.ok(event.hard.reward > 0);
  assert.equal(event.hard.pressure, 10);
});

test("新遊戲的今日與累計狀態是乾淨的", () => {
  const today = createFreshToday();
  const lifetime = createFreshLifetime();
  assert.equal(today.earned, 0);
  assert.equal(today.idleEarned, 0);
  assert.equal("autoCoffeeSpend" in today, false);
  assert.equal(today.replySent, 0);
  assert.equal(today.replyCount, 0);
  assert.equal(today.fineSent, 0);
  assert.equal(today.fineCount, 0);
  assert.equal(today.unpaidLeave, false);
  assert.equal("publicRest" in today, false);
  assert.equal("rageQuits" in lifetime, false);
  assert.equal(lifetime.earned, 0);
  assert.equal(lifetime.spent, 0);
  assert.equal(lifetime.idleEarned, 0);
  assert.equal(lifetime.compensation, 0);
});

test("固定公式：基礎收入與第一間公司節奏", () => {
  assert.deepEqual(COMPANY_BASE_INCOME, [1.7, 2.7, 4.4, 7.6, 24]);
  assert.deepEqual(EVENT_COEFFICIENTS, [0.744, 0.717, 0.644, 0.665, 0.784]);
  assert.equal(COMPANY_BASE_INCOME.length, COMPANIES.length);
  // 基礎收入 = 公司基底，不再乘立場檔位。
  assert.equal(getBaseIncome(COMPANY_BASE_INCOME[1]), COMPANY_BASE_INCOME[1]);
  assert.equal(getBaseIncome(COMPANY_BASE_INCOME[1], 1.1), COMPANY_BASE_INCOME[1]);
  // 事件獎勵 = 基礎收入 × 事件係數 × 選項獎勵值。
  const coefficient = getEventCoefficient(EVENT_COEFFICIENTS[1]);
  assert.ok(Math.abs(getEventReward(COMPANY_BASE_INCOME[1], coefficient, 45) - COMPANY_BASE_INCOME[1] * coefficient * 45) < 1e-9);
  assert.equal(MAX_COINS, 15);
  assert.equal(COIN_AUTO_COLLECT_COUNT, 15);
  assert.equal(shouldAutoCollectCoins(14), false);
  assert.equal(shouldAutoCollectCoins(15), true);
  // A 公司：放置 $1.7/秒 + 公文 基礎收入×事件係數×45，每 37.5 秒一件。
  const bossPerSecond = getEventReward(COMPANY_BASE_INCOME[0], EVENT_COEFFICIENTS[0], 45) / 37.5;
  const totalBase = COMPANY_BASE_INCOME[0] + bossPerSecond;
  const bossShare = bossPerSecond / totalBase;
  assert.ok(bossShare >= 0.35 && bossShare <= 0.48, `事件收入佔比 ${(bossShare * 100).toFixed(1)}%`);
  const secondsToResign = getResignThreshold(0) / (totalBase * 1.2);
  assert.ok(secondsToResign >= 180 && secondsToResign <= 240, `A 公司約 ${secondsToResign.toFixed(0)} 秒達標`);
});

test("壓力參數與自動咖啡門檻", () => {
  assert.deepEqual(PRESSURE_GAIN_PER_SECOND, [0.55, 0.6, 0.65, 0.7, 0.75]);
  assert.equal(FORCED_REST_MS, 25000);
  assert.equal(AUTO_COFFEE_DEFAULT_THRESHOLD, 70);
  assert.deepEqual(AUTO_COFFEE_THRESHOLDS, [50, 60, 70, 80, 90]);
  // 壓力分段影響放置產出：<50 ×1、50–79 ×0.9、80–99 ×0.75、100 ×0.5。
  assert.equal(getPressureIncomeMultiplier(0), 1);
  assert.equal(getPressureIncomeMultiplier(49.9), 1);
  assert.equal(getPressureIncomeMultiplier(50), 0.9);
  assert.equal(getPressureIncomeMultiplier(79.9), 0.9);
  assert.equal(getPressureIncomeMultiplier(80), 0.75);
  assert.equal(getPressureIncomeMultiplier(99.9), 0.75);
  assert.equal(getPressureIncomeMultiplier(100), 0.5);
});

test("教學公文兩封：第一封壓力，第二封以辭退老闆為目標", () => {
  assert.equal(TUTORIAL_BOSS_SCENARIOS.length, 2);
  const [first, second] = TUTORIAL_BOSS_SCENARIOS;
  assert.match(first.title, /壓力/);
  assert.equal(first.desc, "壓力越大，金幣掉得越慢。喝杯咖啡、處理郵件、訊息都能降壓。");
  assert.doesNotMatch(first.desc, /\d+%/, "數字只留在守則頁的職場法則");
  assert.doesNotMatch(first.desc, /五家/);
  assert.equal(second.title, "新人須知：以辭退老闆為目標");
  assert.equal(second.desc, "存滿錢就能走；換過四家，最後成立工作室。");
  assert.doesNotMatch(second.desc, /\d+%/, "第二封也不帶數字");
  assert.deepEqual(second.soft, { role: "穩健派", action: "記下了", reward: 45 });
  assert.deepEqual(second.hard, { role: "硬漢派", action: "五家而已，照衝", reward: 80, chance: 0.7, failReward: 0 });
  assert.doesNotMatch(second.desc + second.soft.action, /圖鑑/);
  assert.notEqual(first.id, second.id);
});

test("事件佇列上限 5 件，滿時回傳溢出 id 且不重複入列", () => {
  assert.equal(EVENT_QUEUE_MAX, 5);
  let result = enqueueEventQueue([], "a");
  assert.deepEqual(result.queue, ["a"]);
  for (const id of ["b", "c", "d", "e"]) result = enqueueEventQueue(result.queue, id);
  assert.equal(result.accepted, true);
  const overflow = enqueueEventQueue(result.queue, "f");
  assert.equal(overflow.accepted, false);
  assert.equal(overflow.overflowId, "f");
  assert.deepEqual(overflow.queue, ["a", "b", "c", "d", "e"]);
  const duplicate = enqueueEventQueue(result.queue, "b");
  assert.equal(duplicate.duplicate, true);
  assert.deepEqual(duplicate.queue, ["a", "b", "c", "d", "e"]);
  assert.equal(BOSS_MIN_MS, 30000);
  assert.equal(BOSS_MAX_MS, 45000);
  assert.equal(FIRST_BOSS_MIN_MS, 30000);
});

test("待回佇列分郵件與訊息：kind 推導、計數、索引都按類別算", () => {
  const queue = [
    { id: "msg:inbox:a_1", kind: "mail" },
    { id: "msg:suck:pm459:0", kind: "chat" },
    { id: "tutorial_notice" },
    { id: "msg:suck:pm459:1", kind: "chat" },
    { id: "msg:random:lunch", kind: "chat" },
  ];
  // 沒有 kind 的舊存檔靠 id 推回
  assert.equal(queueKindOf(queue[2]), "mail");
  assert.equal(queueKindOf({ id: "msg:inbox:b_2" }), "mail");
  assert.equal(queueKindOf({ id: "msg:suck:scope:1" }), "chat");
  assert.equal(queueKindOf({ id: "msg:random:rain" }), "chat");
  assert.equal(queueKindOf({ id: "g_finale_1" }), "mail");
  assert.equal(queueKindOf("msg:chatting"), "mail");
  assert.equal(queueKindOf({ payload: { _messenger: { channel: "inbox" } } }), "mail");
  assert.equal(queueKindOf({ payload: { _messenger: { channel: "suck" } } }), "chat");

  assert.equal(countQueueKind(queue, "mail"), 2);
  assert.equal(countQueueKind(queue, "chat"), 3);
  assert.equal(countQueueKind([], "mail"), 0);

  assert.equal(firstQueueIndexOfKind(queue, "mail"), 0);
  assert.equal(firstQueueIndexOfKind(queue, "chat"), 1);
  assert.equal(firstQueueIndexOfKind(queue, ""), 0);
  assert.equal(firstQueueIndexOfKind([{ id: "msg:suck:x:0" }], "mail"), -1);

  assert.equal(stepQueueIndexOfKind(queue, 0, 1), 2);
  assert.equal(stepQueueIndexOfKind(queue, 2, -1), 0);
  assert.equal(stepQueueIndexOfKind(queue, 1, 1), 3);
  assert.equal(stepQueueIndexOfKind(queue, 3, 1), 4);
  assert.equal(stepQueueIndexOfKind(queue, 4, 1), -1);
  assert.equal(stepQueueIndexOfKind(queue, 1, -1), -1);

  assert.deepEqual(queueKindPosition(queue, 0), { kind: "mail", position: 1, total: 2 });
  assert.deepEqual(queueKindPosition(queue, 2), { kind: "mail", position: 2, total: 2 });
  assert.deepEqual(queueKindPosition(queue, 4), { kind: "chat", position: 3, total: 3 });
  assert.deepEqual(queueKindPosition(queue, 9), { kind: "", position: 0, total: 0 });
});

test("郵件與訊息各自最多 5 件，一邊滿了不擋另一邊", () => {
  let queue = [
    { id: "msg:suck:a:0", kind: "chat" },
    { id: "msg:suck:a:1", kind: "chat" },
    { id: "msg:suck:a:2", kind: "chat" },
    { id: "msg:suck:a:3", kind: "chat" },
    { id: "msg:suck:a:4", kind: "chat" },
  ];
  const blocked = enqueueEventQueue(queue, "msg:suck:a:5", EVENT_QUEUE_MAX, "chat");
  assert.equal(blocked.accepted, false);
  assert.equal(blocked.overflowId, "msg:suck:a:5");

  const mail = enqueueEventQueue(queue, "msg:inbox:a_1", EVENT_QUEUE_MAX, "mail");
  assert.equal(mail.accepted, true);
  queue = [...queue, { id: "msg:inbox:a_1", kind: "mail" }];
  assert.equal(countQueueKind(queue, "mail"), 1);
  assert.equal(countQueueKind(queue, "chat"), 5);

  const duplicate = enqueueEventQueue(queue, "msg:inbox:a_1", EVENT_QUEUE_MAX, "mail");
  assert.equal(duplicate.duplicate, true);
});

test("離開超過 10 分鐘回首頁，且不再補離線收益", () => {
  assert.equal(AWAY_HOME_MS, 10 * 60 * 1000);
  assert.equal(shouldReturnHome(AWAY_HOME_MS - 1), false);
  assert.equal(shouldReturnHome(AWAY_HOME_MS), true);
  assert.equal(shouldReturnHome(24 * 60 * 60 * 1000), true);
  assert.equal(shouldReturnHome(-1000), false);
});

test("公司、職稱與雷包資料彼此對應", () => {
  assert.equal(COMPANIES.length, 5);
  assert.equal(RANKS.length, 4);
  assert.equal(COMPANY_UNLOCK_RESIGNS, 4);
  assert.deepEqual(COMPANIES.map((company) => company.name), [
    "勉強科技",
    "畫餅文創",
    "狼性新創",
    "家族實業",
    "自己的工作室",
  ]);
  assert.equal(COMPANIES[COMPANIES.length - 1].name, "自己的工作室");
  assert.equal(getRank(1).title, "內部稽核專員");
  assert.equal(getRank(3).title, "首席老闆資遣官");
  assert.equal(getRank(4).title, "創辦人");
  assert.deepEqual(COMPANIES.map((_, index) => COLLEAGUES.filter((visitor) => visitor.company === index).length), [4, 4, 4, 4, 4]);
  assert.ok(COLLEAGUES.every((visitor) => visitor.company >= 0 && visitor.company < COMPANIES.length));
  assert.equal(COLLEAGUES.filter((visitor) => visitor.company !== COMPANIES.length - 1).length, 16);
  assert.equal(COLLEAGUES.filter((visitor) => visitor.company === COMPANIES.length - 1).length, 4);
  const pm = COLLEAGUES.find((visitor) => visitor.id === "pm459");
  assert.equal(pm.title, "4:59 壓線魔人");
  assert.match(pm.desc, /四點五十九分/);
  assert.equal(COLLEAGUES.some((visitor) => visitor.id === "pm529"), false);
  assert.equal(formatNumber(1234567), "1,234,567");
});

test("A 公司的第 1 章投票也算一票立場", () => {
  assert.deepEqual(COMPANY_STANCE_OPTIONS[0].options.map((option) => option.id), ["fix", "refuse"]);
  assert.deepEqual(COMPANY_STANCE_OPTIONS[0].options.map((option) => option.title), ["撐住大家庭", "貼出風險警告"]);
  assert.equal(STANCE_ALIGNMENTS.fix, "conservative");
  assert.equal(STANCE_ALIGNMENTS.refuse, "rebellious");
  assert.deepEqual(getStanceCounts({ 0: "refuse" }), { conservative: 0, rebellious: 1 });
  assert.deepEqual(getStanceCounts({ 0: "fix", 1: "boundary" }), { conservative: 1, rebellious: 1 });
  // A 沒有專屬立場事件，掉回一般事件池
  assert.equal(COMPANY_STANCE_EVENTS[0], undefined);
});

test("職場法則三條，五家共用同一份", () => {
  const lines = getCommonRuleNotes();
  assert.equal(lines.length, 3);
  assert.match(lines[0], /存滿目標金額即可過關/);
  assert.match(lines[1], /壓力超過 50%/);
  assert.match(lines[1], /越接近 100% 掉得越慢/);
  assert.match(lines[2], /立場與後續發展/);
  assert.equal(COMPANIES.every((company) => company.kpi === undefined), true, "KPI 全面移除");
});

test("核心文化：A–D 各一段，E 依老闆立場分兩段", () => {
  for (const index of [0, 1, 2, 3]) {
    const text = getCompanyCulture(index);
    assert.ok(text.length > 40, `company ${index} 要有核心文化`);
    assert.doesNotMatch(text, /KPI/, `company ${index} 不要再提 KPI`);
  }
  assert.equal(new Set([0, 1, 2, 3].map((index) => getCompanyCulture(index))).size, 4);
  assert.notEqual(getCompanyCulture(4, "calm"), getCompanyCulture(4, "hustle"));
});

test("中後段公司有規則與立場事件", () => {
  assert.deepEqual(Object.keys(COMPANY_RULES), ["0", "1", "2", "3", "4"]);
  assert.equal(COMPANY_RULES[0].label, "我們是大家庭");
  assert.equal(COMPANY_RULES[1].label, "年輕人的舞台");
  assert.equal(COMPANY_RULES[2].label, "擁抱變化");
  assert.equal(COMPANY_RULES[3].label, "明年一定調薪");
  assert.equal(COMPANY_RULES[4].label, "工作室經營方向");
  assert.doesNotMatch(COMPANY_RULES[1].desc, /立場檔位/);
  assert.doesNotMatch(COMPANY_RULES[1].desc, /Boss/);
  assert.deepEqual(Object.keys(COMPANY_STANCE_OPTIONS), ["0", "1", "2", "3", "4"]);
  for (let index = 0; index < 5; index += 1) {
    const stance = COMPANY_STANCE_OPTIONS[index];
    assert.equal(stance.options.length, 2);
    assert.equal(new Set(stance.options.map((option) => option.id)).size, 2);
    assert.ok(stance.options.every((option) => Object.keys(option.effects).length > 0));
  }
  assert.deepEqual(COMPANY_STANCE_OPTIONS[1].options[0].effects, { incomeTier: 1.1, eventFactor: 0.9 });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[1].options[1].effects, { incomeTier: 0.9, eventFactor: 1.2 });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[2].options[0].effects, { incomeTier: 1.1, eventFactor: 0.9 });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[2].options[1].effects, { incomeTier: 0.9, eventFactor: 1.2 });
  // 穩健在前，文案為「穩健：該公司穩健名」「硬派：該公司硬派名」
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((index) => COMPANY_STANCE_OPTIONS[index].options.map((option) => option.desc)),
    [
      ["穩健：撐住大家庭", "硬派：貼出風險警告"],
      ["穩健：接受舞台", "硬派：拒絕畫餅"],
      ["穩健：擁抱變化", "硬派：站穩腳步"],
      ["穩健：相信明年", "硬派：先顧自己"],
      ["穩健：佛系老闆", "硬派：慣老闆"],
    ],
  );
  assert.deepEqual(COMPANY_STANCE_OPTIONS[4].options[0].effects, { incomeTier: 1.1, eventFactor: 0.9 });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[4].options[1].effects, { incomeTier: 0.9, eventFactor: 1.2 });
  assert.equal(BOSS_PRESSURE_MAX, 100);
  assert.equal(BOSS_PRESSURE_PER_COFFEE, 32);
  assert.equal(COFFEE_RELIEF_PER_COMPANY, 4);
  assert.deepEqual(Object.keys(COMPANY_STANCE_EVENTS), ["1", "2", "3", "4"]);
  const expectedStances = { 1: ["stage", "boundary"], 2: ["pivot", "stable"], 3: ["loyal", "leave"], 4: ["calm", "hustle"] };
  const expectedEventCounts = {
    1: { stage: 6, boundary: 6 },
    2: { pivot: 8, stable: 7 },
    3: { loyal: 8, leave: 8 },
    4: { calm: 14, hustle: 14 },
  };
  for (const [index, stanceIds] of Object.entries(expectedStances)) {
    assert.deepEqual(Object.keys(COMPANY_STANCE_EVENTS[index]), stanceIds);
    for (const stanceId of stanceIds) {
      const expectedCount = expectedEventCounts[index][stanceId];
      assert.equal(COMPANY_STANCE_EVENTS[index][stanceId].length, expectedCount);
      assert.equal(
        new Set(COMPANY_STANCE_EVENTS[index][stanceId].map((event) => event.id)).size,
        expectedCount,
      );
    }
  }
  assert.equal(COMPANY_STANCE_EVENTS[1].stage[0].id, "c_stage_01");
  assert.equal(COMPANY_STANCE_EVENTS[2].pivot[5].id, "e_pivot_06");
  assert.equal(COMPANY_STANCE_EVENTS[2].pivot[6].id, "e_pivot_07");
  assert.equal(COMPANY_STANCE_EVENTS[2].stable[5].id, "e_stable_06");
  assert.equal(COMPANY_STANCE_EVENTS[2].stable[0].id, "e_stable_01");
  assert.equal(COMPANY_STANCE_EVENTS[3].leave[0].id, "f_self_01");
  assert.equal(COMPANY_STANCE_EVENTS[3].loyal[3].id, "f_loyal_10");
  assert.equal(COMPANY_STANCE_EVENTS[3].leave[4].id, "f_self_08");
  assert.equal(COMPANY_STANCE_EVENTS[3].loyal[4].id, "f_loyal_11");
  assert.equal(COMPANY_STANCE_EVENTS[3].leave[5].id, "f_self_09");
  assert.equal(COMPANY_STANCE_EVENTS[3].loyal[6].id, "f_loyal_13");
  assert.equal(COMPANY_STANCE_EVENTS[3].leave[6].id, "f_self_13");
  assert.equal(COMPANY_STANCE_EVENTS[3].loyal[6].variantOf, "f_loyal_10");
  assert.equal(COMPANY_STANCE_EVENTS[3].leave[6].variantOf, "f_self_09");
  const sharedIds = ["g_biz_01", "g_biz_02", "g_biz_03", "g_biz_04", "g_biz_05", "g_biz_06", "g_biz_07", "g_biz_08"];
  assert.deepEqual(
    COMPANY_STANCE_EVENTS[4].calm.map((event) => event.id),
    [...sharedIds, "g_calm_01", "g_calm_02", "g_calm_03", "g_calm_04", "g_calm_05", "g_calm_06"],
  );
  assert.deepEqual(
    COMPANY_STANCE_EVENTS[4].hustle.map((event) => event.id),
    [...sharedIds, "g_hustle_01", "g_hustle_02", "g_hustle_03", "g_hustle_04", "g_hustle_05", "g_hustle_06"],
  );
  assert.equal(FINAL_BUSINESS_EVENTS.length, 20);
  assert.equal(new Set(FINAL_BUSINESS_EVENTS.map((event) => event.id)).size, 20);
  assert.ok(FINAL_BUSINESS_EVENTS.every((event) => /^g_(biz|calm|hustle)_/.test(event.id)));
  for (const stance of ["calm", "hustle"]) {
    const gambles = COMPANY_STANCE_EVENTS[4][stance].filter((event) => event.hard.chance === 0.5);
    assert.deepEqual(gambles.map((event) => event.id), ["g_biz_02", "g_biz_04", "g_biz_06", "g_biz_07"]);
    assert.ok(gambles.every((event) => event.hard.failCostPercent === BOSS_FAIL_COST_PERCENT));
    assert.deepEqual(gambles.map((event) => event.hard.reward), [280, 280, 300, 500]);
  }
  assert.equal(BOSS_FAIL_COST_CAP, 4500);
  assert.ok(FINAL_BUSINESS_EVENTS.every((event) => !event.soft.cost && !event.hard.cost));
  assert.ok(FINAL_BUSINESS_EVENTS.every((event) => !event.finale));
  assert.equal(RANDOM_EVENTS.weekday.filter((event) => event.wacky).length, 1);
  assert.equal(RANDOM_EVENTS.weekday.length, 14);
  assert.equal(RANDOM_EVENTS.weekend.length, 9);
  const randomEventIds = [...RANDOM_EVENTS.weekday, ...RANDOM_EVENTS.weekend].map((event) => event.id);
  assert.equal(new Set(randomEventIds).size, randomEventIds.length);
  for (const index of [1, 2, 3]) {
    for (const stanceId of expectedStances[index]) {
      assert.equal(
        COMPANY_STANCE_EVENTS[index][stanceId].filter((event) => event.wacky).length,
        1,
      );
    }
  }
  assert.equal(COMPANY_STANCE_EVENTS[4].calm.filter((event) => event.wacky).length, 0);
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle.filter((event) => event.wacky).length, 0);
  assert.equal(J_BOSS_SCENARIOS.length, 5);
  assert.equal(J_LATE_BOSS_SCENARIOS.length, 14);
  const finalStanceIds = new Set(COMPANY_STANCE_EVENTS[4].calm.map((event) => event.id));
  const finalLegacyIds = [...J_BOSS_SCENARIOS, ...J_LATE_BOSS_SCENARIOS].map((event) => event.id);
  assert.ok(finalLegacyIds.every((id) => !finalStanceIds.has(id)));
  assert.equal(new Set([...finalStanceIds, ...finalLegacyIds]).size, 33);
  assert.ok(J_LATE_BOSS_SCENARIOS.every((event) => Number.isFinite(event.minProgress)));
  assert.deepEqual(
    J_LATE_BOSS_SCENARIOS.map((scenario) => scenario.minProgress),
    [0.5, 0.65, 0.8, 0.55, 0.7, 0.85, 0.25, 0.5, 0.75, 0.9, 0.9, 0.7, 0.5, 0.9],
  );
  assert.deepEqual(
    J_LATE_BOSS_SCENARIOS.filter((scenario) => scenario.milestone).map((scenario) => scenario.id),
    ["g_milestone_01", "g_milestone_02", "g_milestone_03", "g_milestone_04"],
  );
  const lawsuit = J_LATE_BOSS_SCENARIOS.find((scenario) => scenario.id === "g_late_09");
  assert.deepEqual(lawsuit.requiresPrev, { id: "g_late_05", choice: "hard" });
  const investorBacklash = J_LATE_BOSS_SCENARIOS.find((scenario) => scenario.id === "g_consequence_01");
  assert.deepEqual(investorBacklash.requiresPrev, { id: "g_milestone_02", choice: "hard" });
  for (const scenario of J_LATE_BOSS_SCENARIOS) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.chance, 0.7);
  }
  assert.equal(FINAL_STRETCH_PROGRESS, 0.95);
  assert.equal(FINAL_STRETCH_BOSS_DELAY_MULTIPLIER, 0.85);
  assert.equal(J_FINALE_BOSS_SCENARIOS.length, 8);
  assert.deepEqual(
    J_FINALE_BOSS_SCENARIOS.map((scenario) => scenario.minProgress),
    [0.95, 0.95, 0.95, 0.95, 0.95, 0.98, 0.97, 0.99],
  );
  assert.ok(J_FINALE_BOSS_SCENARIOS.every((scenario) => scenario.finale));
  for (const scenario of J_FINALE_BOSS_SCENARIOS) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.chance, 0.7);
  }
  const inspection = J_BOSS_SCENARIOS.find((scenario) => scenario.id === "inspection");
  assert.equal(inspection.soft.role, "穩健派");
  assert.equal(inspection.soft.action, "火速藏好AB打卡表");
  assert.equal(inspection.hard.role, "硬漢派");
  assert.equal(inspection.hard.action, "硬拗這叫責任制彈性");
  const resignation = J_BOSS_SCENARIOS.find((scenario) => scenario.id === "resignation");
  assert.equal(resignation.hard.note, undefined);
});

test("E 公司是純商戰事件池", () => {
  const oldWorkplaceIds = ["resignation", "inspection", "database", "office_ac", "black_heart_post"];
  for (const stance of ["calm", "hustle"]) {
    const events = COMPANY_STANCE_EVENTS[4][stance];
    assert.equal(events.length, 14);
    assert.ok(events.every((event) => /^g_(biz|calm|hustle)_/.test(event.id)));
    assert.ok(events.every((event) => !oldWorkplaceIds.includes(event.id)));
    assert.ok(events.every((event) => event.soft && event.hard));
  }
});


test("F 公司兩個立場的無厘頭事件不共用場景", () => {
  const loyalWacky = COMPANY_STANCE_EVENTS[3].loyal.find((event) => event.wacky);
  const leaveWacky = COMPANY_STANCE_EVENTS[3].leave.find((event) => event.wacky);
  assert.ok(loyalWacky);
  assert.ok(leaveWacky);
  assert.notEqual(loyalWacky.title, leaveWacky.title);
  assert.doesNotMatch(leaveWacky.title, /鸚鵡|吉祥物/);
});

test("D 公司相信明年事件聚焦未來承諾", () => {
  const loyal = new Map(COMPANY_STANCE_EVENTS[3].loyal.map((event) => [event.id, event]));
  assert.match(loyal.get("f_loyal_08").title, /明年.*罩你/);
  assert.match(loyal.get("f_loyal_09").title, /明年升.*主管/);
  assert.match(loyal.get("f_loyal_11").title, /明年加倍還/);
  assert.match(loyal.get("f_loyal_12").title, /明年獎金多一份/);
  assert.doesNotMatch(loyal.get("f_loyal_12").title, /主管/);
  assert.match(loyal.get("f_loyal_13").title, /位置給你/);
});


test("每間公司有專屬代表飲品與固定價格", async () => {
  assert.equal(COMPANY_DRINKS.length, COMPANIES.length);
  assert.deepEqual(COMPANY_DRINKS.map((drink) => drink.name), [
    "即溶咖啡",
    "超商大冰美",
    "超商大冰拿",
    "冷萃咖啡",
    "手沖單品",
  ]);
  assert.deepEqual(COMPANY_DRINKS.map((drink) => drink.cost), [10, 20, 35, 70, 100]);
  assert.deepEqual(COMPANY_DRINKS.map((drink) => drink.quote), [
    "只要有咖啡因，口感只是細節。",
    "這杯下去，今晚的肝就交給公司了。",
    "加了奶，是給靈魂最後的溫柔。",
    "加班也要優雅，用時間換取清醒。",
    "沖煮的三分鐘裡，辦公室我說了算。",
  ]);
  assert.equal(new Set(COMPANY_DRINKS.map((drink) => drink.id)).size, COMPANY_DRINKS.length);
  assert.equal(new Set(COMPANY_DRINKS.map((drink) => drink.icon)).size, COMPANY_DRINKS.length);

  const dir = new URL("./apps/barely-working/assets/drinks/", import.meta.url);
  for (const drink of COMPANY_DRINKS) {
    const content = await readFile(new URL(drink.icon, dir), "utf8");
    assert.match(content, /<svg[\s>]/, `${drink.icon} 應該是有效的 SVG`);
  }
});

test("壓力自動累積、公文降壓與咖啡效益落在調校目標內", () => {
  const gain = PRESSURE_GAIN_PER_SECOND[0];
  const secondsToAutoCoffee = AUTO_COFFEE_DEFAULT_THRESHOLD / gain;
  assert.ok(secondsToAutoCoffee >= 110 && secondsToAutoCoffee <= 140, `0→70 壓力 ${secondsToAutoCoffee.toFixed(0)} 秒`);
  const secondsToMax = 100 / gain;
  assert.ok(secondsToMax >= 160 && secondsToMax <= 200, `0→100 壓力 ${secondsToMax.toFixed(0)} 秒`);
  const coffeeWindow = BOSS_PRESSURE_PER_COFFEE / gain;
  assert.ok(coffeeWindow >= 50 && coffeeWindow <= 65, `咖啡降壓約買回 ${coffeeWindow.toFixed(1)} 秒`);
  const bossReliefPerSecond = BOSS_PRESSURE_RELIEF / ((BOSS_MIN_MS + BOSS_MAX_MS) / 2000);
  assert.ok(bossReliefPerSecond < gain && bossReliefPerSecond > gain * 0.3, "穩健處理公文降壓 10 點，只抵銷部分自動壓力");
});

test("各公司咖啡成本維持在 8 枚金幣以內", () => {
  // 金幣面額 = 基礎收入 × 2 秒（立場檔位 ×1 時）。
  const coinValues = COMPANY_BASE_INCOME.map((rate) => rate * 2);
  COMPANY_DRINKS.forEach((drink, index) => {
    const costInCoins = drink.cost / coinValues[index];
    assert.ok(costInCoins >= 0.5 && costInCoins <= 8, `${drink.name} 每杯 ${costInCoins.toFixed(1)} 枚金幣`);
  });
});

test("職稱評語吃立場：保守走 steady、反抗走 rebel", () => {
  assert.equal(getRank(4).title, "創辦人");
  assert.equal(getRank(4).multiplier, 3.0);
  assert.equal(getRankComment(getRank(0), "fix"), "老闆以為他在考核我，其實我每天都在微笑評估這家公司還能不能救。");
  assert.equal(getRankComment(getRank(0), "refuse"), "第一天報到我就看穿了，這哪裡是試用期，根本是我對老闆的觀察期。");
  assert.equal(getRankComment(getRank(4), "calm"), "緣分到了案子自然會結，準時下班才是無量功德。");
  assert.equal(getRankComment(getRank(4), "hustle"), "終於自己當老闆，現在換你說「我們是大家庭」了。");
  assert.equal(getRankComment(getRank(2), ""), getRank(2).comment.steady, "沒票沿用 steady");
  assert.equal(getRankComment(getRank(1), "unknown-id"), getRank(1).comment.steady);
  assert.match(getRank(3).desc, /^打破勞資雙方的傳統權力結構/, "desc 不帶多餘的括號");
});

test("工作室佈置為 3 級，只留退休減免與風格", () => {
  assert.equal(RETIRE_THRESHOLD, 34000);
  assert.equal(STARTING_CAPITAL_CAP, 4500);
  assert.equal(OFFICE_LEVELS.length, 3);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.cost), [0, 2300, 3600]);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.retireDiscount || 0), [0, 4500, 9000]);
  assert.ok(OFFICE_LEVELS.every((level) => !("multiplier" in level) && !("tradeoff" in level)));
  assert.deepEqual(RETIREMENT_MILESTONES, [0.25, 0.5, 0.75, 1]);
  for (let index = 1; index < OFFICE_LEVELS.length; index += 1) {
    assert.ok(OFFICE_LEVELS[index].revenue > 0);
    assert.ok(OFFICE_LEVELS[index].cost > OFFICE_LEVELS[index - 1].cost);
    assert.ok((OFFICE_LEVELS[index].retireDiscount || 0) > (OFFICE_LEVELS[index - 1].retireDiscount || 0));
  }
});

test("事件係數逐公司對應，量級接近舊制", () => {
  assert.deepEqual(EVENT_COEFFICIENTS, [0.744, 0.717, 0.644, 0.665, 0.784]);
  assert.equal(EVENT_COEFFICIENTS.length, COMPANIES.length);
  // 穩健選項（獎勵值 45）約等於 25~35 秒基礎收入。
  COMPANY_BASE_INCOME.forEach((base, index) => {
    const seconds = getEventReward(getBaseIncome(base), getEventCoefficient(EVENT_COEFFICIENTS[index]), 45) / getBaseIncome(base);
    assert.ok(seconds >= 20 && seconds <= 40, `${COMPANIES[index].short} 事件約 ${seconds.toFixed(1)} 秒基礎收入`);
  });
});

test("工讀生從 D 公司解鎖，E 改成 AI 處理公文", () => {
  assert.equal(INTERN_UNLOCK_COMPANY_INDEX, 3);
  assert.equal(COMPANIES[INTERN_UNLOCK_COMPANY_INDEX].short, "D 公司");
});

test("Lv3 的退休規劃是 3600 換 9000 減免", () => {
  const lv3 = OFFICE_LEVELS[2];
  assert.equal(RETIRE_THRESHOLD - (lv3.retireDiscount || 0), 25000);
  assert.equal(lv3.cost, 3600);
  assert.equal(OFFICE_LEVELS.reduce((sum, level) => sum + level.cost, 0), 5900);
});

test("硬漢派事件是 70% 成功、30% 失敗", () => {
  const scenarios = [
    ...RANDOM_EVENTS.weekday,
    ...RANDOM_EVENTS.weekend,
    ...J_BOSS_SCENARIOS,
    ...Object.values(COMPANY_STANCE_EVENTS).flatMap((stances) => Object.values(stances)).flat(),
  ];
  for (const scenario of scenarios.filter((item) => !/^g_(biz|calm|hustle)_/.test(item.id))) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.chance, 0.7);
    assert.equal(scenario.hard.failReward, 0);
  }
});

test("工作日只有開工與收工兩個時段（不影響收入）", () => {
  assert.equal(WORKDAY_START_MINUTES, 480);
  assert.equal(WORKDAY_END_MINUTES, 1380);
  assert.deepEqual(WORKDAY_WINDOWS.map((window) => [window.id, window.start, window.end]), [
    ["morning", 480, 600],
    ["evening", 1200, 1380],
  ]);
  assert.equal(WORKDAY_WINDOWS[0].label, "開工時段");
  assert.equal(WORKDAY_WINDOWS[1].maxMinutes, 72);
  assert.equal(COMPANY_ESTIMATED_MINUTES.length, COMPANIES.length);
  assert.deepEqual(COMPANY_ESTIMATED_MINUTES, [3.5, 4, 5, 6, 11]);
  assert.equal(COMPANY_ESTIMATED_MINUTES.reduce((sum, minutes) => sum + minutes, 0), 29.5);
  assert.equal(NON_FINAL_INTERVAL_SPEED_MULTIPLIER, 2.5);
});

test("前老闆故事線是三個公司節點，選擇會留下旗標與退休尾聲", () => {
  assert.equal(OLD_BOSS_STORY_EVENTS.length, 3);
  assert.deepEqual(OLD_BOSS_STORY_EVENTS.map((event) => event.company), [0, 2, 4]);
  assert.deepEqual(OLD_BOSS_STORY_EVENTS.map((event) => event.chapter), [1, 2, 3]);
  for (const event of OLD_BOSS_STORY_EVENTS) {
    assert.equal(event.arc, "old_boss");
    assert.equal(event.flag, "old_boss");
    assert.ok(event.soft.storyValue);
    assert.ok(event.hard.storyValue);
    assert.notEqual(event.soft.reward, event.hard.reward);
  }
  assert.deepEqual(OLD_BOSS_STORY_EVENTS[1].requiresFlag.values, ["help", "refuse", "missed"]);
  assert.deepEqual(OLD_BOSS_STORY_EVENTS[2].requiresFlag.values, ["help", "refuse", "partner", "boundary", "missed"]);
  assert.match(getOldBossEpilogue("mentor"), /付費客戶/);
  assert.match(getOldBossEpilogue("walkaway"), /已讀/);
  assert.equal(getOldBossEpilogue(""), "");
});

test("工讀生故事線接在 D 與 E 公司，並留下可讀的退休尾聲", () => {
  assert.equal(INTERN_STORY_EVENTS.length, 3);
  assert.deepEqual(INTERN_STORY_EVENTS.map((event) => event.company), [3, 4, 4]);
  assert.deepEqual(INTERN_STORY_EVENTS.map((event) => event.chapter), [1, 2, 3]);
  assert.deepEqual(INTERN_STORY_EVENTS[1].requiresFlag.values, ["teach", "exploit", "missed"]);
  assert.deepEqual(INTERN_STORY_EVENTS[2].requiresFlag.values, ["teach", "exploit", "keep", "replace", "missed"]);
  for (const event of INTERN_STORY_EVENTS) {
    assert.equal(event.arc, "intern");
    assert.equal(event.flag, "intern");
    assert.ok(event.soft.storyValue);
    assert.ok(event.hard.storyValue);
  }
  assert.equal(STORY_EVENTS.length, OLD_BOSS_STORY_EVENTS.length + INTERN_STORY_EVENTS.length + AI_STORY_EVENTS.length);
  assert.match(getInternEpilogue("mentor"), /帶新人的前輩/);
  assert.match(getInternEpilogue("automate"), /照表/);
  assert.equal(getInternEpilogue(""), "");
});

test("工讀生第 2、3 章焦點是傳承、勞動底線與帶隊成本", () => {
  const chapters = [INTERN_STORY_EVENTS[1], INTERN_STORY_EVENTS[2]];
  for (const event of chapters) {
    const copy = [event.title, event.desc, event.soft.action, event.hard.action].join("");
    assert.doesNotMatch(copy, /AI/, copy);
  }
  assert.match(INTERN_STORY_EVENTS[1].title, /排班/);
  assert.match(INTERN_STORY_EVENTS[2].soft.action, /帶新人/);
  // storyValue 不變（flag 相容）
  assert.equal(INTERN_STORY_EVENTS[1].soft.storyValue, "keep");
  assert.equal(INTERN_STORY_EVENTS[1].hard.storyValue, "replace");
  assert.equal(INTERN_STORY_EVENTS[2].soft.storyValue, "mentor");
  assert.equal(INTERN_STORY_EVENTS[2].hard.storyValue, "automate");
});

test("AI 故事線穿過 B、D、E 公司", () => {
  assert.equal(AI_STORY_EVENTS.length, 3);
  assert.deepEqual(AI_STORY_EVENTS.map((event) => event.company), [1, 3, 4]);
  assert.deepEqual(AI_STORY_EVENTS.map((event) => event.chapter), [1, 2, 3]);
  assert.deepEqual(AI_STORY_EVENTS[1].requiresFlag.values, ["adopt", "restrict", "missed"]);
  assert.deepEqual(AI_STORY_EVENTS[2].requiresFlag.values, ["adopt", "restrict", "delegate", "audit", "missed"]);
  for (const event of AI_STORY_EVENTS) {
    assert.equal(event.arc, "ai");
    assert.equal(event.flag, "ai");
    assert.ok(event.soft.storyValue);
    assert.ok(event.hard.storyValue);
  }
  assert.equal(STORY_EVENTS.length, OLD_BOSS_STORY_EVENTS.length + INTERN_STORY_EVENTS.length + AI_STORY_EVENTS.length);
  assert.match(getAiEpilogue("partner"), /合夥人/);
  assert.match(getAiEpilogue("unplug"), /拔掉/);
  assert.equal(getAiEpilogue(""), "");
});

test("收據與統計不再顯示收入倍率、今日累計、底薪或天空事件", async () => {
  const [exportCards, game, index] = await Promise.all([
    readFile(new URL("./apps/barely-working/export-cards.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/game.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/index.html", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(exportCards, /收入倍率|日常干擾|底薪|skyEarned|idleEarned/);
  assert.doesNotMatch(index, /skyLayer|天空干擾|bossCountdown/);
  assert.doesNotMatch(index, /startProgress|startCollectionButton|start-howto|start-journey|collectAllButton/);
  assert.doesNotMatch(game, /autoCoffeeSpend|自動咖啡花費/);
  assert.match(index, /id="mailQueueButton"/);
  assert.match(index, /id="messageQueueButton"/);
  assert.match(index, /id="autoCoffeeToggle"/);
  assert.doesNotMatch(index, /id="offlineModal"/);
  assert.match(game, /累計賠償/);
  assert.doesNotMatch(game, /今日累計賠償|今日營業收入|日常干擾處理數/);
  // E 公司玩家是老闆：收據改「老闆自評」＋工作室口吻文案，非 E 公司維持「老闆評語」
  assert.match(exportCards, /isFinalCompany\(\) \? "老闆自評" : "老闆評語"/);
  assert.match(exportCards, /STUDIO_RECEIPT_COMMENTS/);
});

test("工作室收據自評文案是老闆視角，不含員工視角詞", () => {
  assert.ok(STUDIO_RECEIPT_COMMENTS.length >= 6);
  for (const comment of STUDIO_RECEIPT_COMMENTS) {
    assert.doesNotMatch(comment, /辭呈|離職|精神賠償|下班|薪水/);
  }
  assert.ok(RECEIPT_COMMENTS.length >= 6);
});

test("經營方向只在第 1 章投票決定，工作室報到頁不顯示", async () => {
  const [game, index] = await Promise.all([
    readFile(new URL("./apps/barely-working/game.js", import.meta.url), "utf8"),
    readFile(new URL("./apps/barely-working/index.html", import.meta.url), "utf8"),
  ]);
  // 工作室報到頁只剩名稱與創業基金，經營方向區整塊移除
  const nameStep = index.slice(index.indexOf('id="studioNameStep"'), index.indexOf('id="studioOpenStep"'));
  assert.doesNotMatch(nameStep, /studioDirection/);
  assert.match(index, /壓力 100% 會強制公休 25 秒/);
  assert.doesNotMatch(game, /renderStudioDirection/);
  assert.doesNotMatch(game, /applyCompanyStance\(/);
  assert.doesNotMatch(game, /renderCompanyStanceChoices\(/);
  // 立場寫入只有一條路徑：第 1 章投票結算
  assert.match(game, /applyStanceFromVote\(activeCompanyIndex, voteId\)/);
  // 第 1 章不再夾帶公司守則，改在卡內提示選立場
  assert.doesNotMatch(game, /maybeOpenCompanyRuleModal/);
  assert.doesNotMatch(game, /公司守則：/);
  assert.match(game, /"選擇你在公司的立場"/);
  assert.match(game, /"選擇你的經營方向"/);
  // 教學公文不擋生成，但一定插到佇列最前面（主線信可以同時在佇列，只是排在後面）
  assert.doesNotMatch(game, /tutorial-priority/);
  assert.match(game, /state\.bossQueue\.unshift\(\{\s*id: scenario\.id,/);
});

test("emoji SVG assets 都是有效檔案", async () => {
  const dir = new URL("./apps/barely-working/assets/emoji/", import.meta.url);
  const files = (await readdir(dir)).filter((name) => name.endsWith(".svg"));
  assert.ok(files.length > 0);
  for (const file of files) {
    const content = await readFile(new URL(file, dir), "utf8");
    assert.match(content, /<svg[\s>]/, `${file} 應該是有效的 SVG`);
  }
});

test("公司推導只看辭退老闆次數", () => {
  assert.equal(getDerivedCompanyIndex(0), 0);
  assert.equal(getDerivedCompanyIndex(1), 1);
  assert.equal(getDerivedCompanyIndex(2), 2);
  assert.equal(getDerivedCompanyIndex(3), 3);
  assert.equal(getDerivedCompanyIndex(4), 4);
  assert.equal(getDerivedCompanyIndex(9), 4);
});

test("辭退老闆文案與證明副標三區間", async () => {
  const game = await readFile(new URL("./apps/barely-working/game.js", import.meta.url), "utf8");
  const renderer = await readFile(new URL("./apps/barely-working/renderer.js", import.meta.url), "utf8");
  const cards = await readFile(new URL("./apps/barely-working/export-cards.js", import.meta.url), "utf8");
  const html = await readFile(new URL("./apps/barely-working/index.html", import.meta.url), "utf8");
  for (const source of [game, renderer, cards, html]) {
    assert.doesNotMatch(source, /情緒性裸辭|光榮離職|光榮退休|rageButton|rageConfirm/);
  }
  assert.match(renderer, /辭退老闆/);
  assert.match(cards, /無痛資遣，公司配不上我。/);
  assert.match(cards, /業務緊縮・單方面裁撤老闆職務。/);
  assert.match(cards, /情節重大・即刻解雇不適任老闆。/);
  assert.match(cards, /已遭社畜正式辭退/);
  assert.match(cards, /給老闆的考績評語/);
  assert.match(cards, /祝貴司下一位社畜，至少準時下班。/);
  assert.match(cards, /本證明僅供心靈資遣使用，實際勞健保請洽 HR。/);
  assert.deepEqual(RANKS.map((rank) => rank.title), ["試用期觀察員", "內部稽核專員", "資深組織優化師", "首席老闆資遣官"]);
  assert.deepEqual(RANKS.map((rank) => rank.multiplier), [1.0, 1.2, 1.4, 1.8]);
});

test("圖鑑合併：旗標聯集、次數取大", () => {
  assert.deepEqual(
    mergeFlagMaps({ a: true, b: false }, { b: true, c: true }),
    { a: true, b: true, c: true },
  );
  assert.deepEqual(mergeFlagMaps(null, { a: true }), { a: true });
  assert.deepEqual(mergeCountMaps({ a: 2, b: 5 }, { a: 7, c: 1 }), { a: 7, b: 5, c: 1 });
  assert.deepEqual(mergeCountMaps(undefined, null), {});
});

test("閱讀型 modal 與公文卡暫停自動化", () => {
  assert.equal(shouldPauseAutomation({}), false);
  assert.equal(shouldPauseAutomation({ reportOpen: true }), true);
  assert.equal(shouldPauseAutomation({ collectionOpen: true }), true);
  assert.equal(shouldPauseAutomation({ officeOpen: true }), true);
  assert.equal(shouldPauseAutomation({ internOpen: true }), true);
  assert.equal(shouldPauseAutomation({ bossOpen: true }), true);
});
