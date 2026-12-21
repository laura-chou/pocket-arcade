import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import {
  createFreshLifetime,
  createFreshToday,
  formatNumber,
  getProgressRatio,
  getRank,
  getResignThreshold,
  getRetirementAmount,
  getEndingTitle,
  getEndingTitleInfo,
  getRetirementEnding,
  getStanceEndingQuote,
  CAREER_ACHIEVEMENTS,
  getNewAchievements,
} from "./apps/barely-working/game-state.js";
import {
  AUTO_COLLECT_INTERVAL_MS,
  AI_SKY_INTERVAL_MS,
  AI_SKY_REWARD_MULTIPLIER,
  INTERN_UNLOCK_COMPANY_INDEX,
  INTERN_COLLECT_INTERVAL_MS,
  BOSS_SKY_TYPES,
  COMPANY_RULES,
  COMPANY_STANCE_OPTIONS,
  COMPANY_DRINKS,
  COMPANY_STANCE_EVENTS,
  SECOND_RUN_BOSS_SCENARIOS,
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
  J_BOSS_SCENARIOS,
  J_LATE_BOSS_SCENARIOS,
  J_FINALE_BOSS_SCENARIOS,
  FINAL_STRETCH_PROGRESS,
  FINAL_STRETCH_BOSS_DELAY_MULTIPLIER,
  MOTIVATION_BASE_HEAL,
  PAT_HEAL_COOLDOWN_MS,
  WORKDAY_START_MINUTES,
  WORKDAY_END_MINUTES,
  WORKDAY_WINDOWS,
  COMPANY_TIME_MULTIPLIERS,
  COMPANY_ESTIMATED_MINUTES,
  NON_FINAL_INTERVAL_SPEED_MULTIPLIER,
  SANITY_PER_GAME_HOUR,
  SANITY_PER_CUSTOMER,
  SANITY_PER_BOSS,
  BOSS_PRESSURE_MAX,
  BOSS_PRESSURE_PER_CUSTOMER,
  BOSS_PRESSURE_PER_SKY,
  BOSS_PRESSURE_PER_COFFEE,
  FINAL_BOSS_PRESSURE_PER_CUSTOMER,
  FINAL_BOSS_PRESSURE_PER_SKY,
  COMPANY_INCOME_PACE_MULTIPLIERS,
  FINAL_COMPANY_INCOME_MULTIPLIER,
  FINAL_COMPANY_STANCE_INCOME_MULTIPLIERS,
  FINAL_VISITOR_INCOME_MULTIPLIER,
  FINAL_SKY_INCOME_MULTIPLIER,
  FINAL_BOSS_INCOME_MULTIPLIER,
} from "./apps/barely-working/game-data.js";

test("離職門檻依次數遞增", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 8].map(getResignThreshold), [1100, 1750, 2850, 5200, 8580, 63595]);
  assert.equal([0, 1, 2, 3].reduce((sum, count) => sum + getResignThreshold(count), 0), 10900);
});

test("職稱依離職次數提升並在最後一階封頂", () => {
  assert.equal(getRank(0).title, "試用期免洗筷");
  assert.equal(getRank(1).multiplier, 1.2);
  assert.equal(getRank(999), RANKS[RANKS.length - 1]);
});

test("提離職進度會限制在 0 到 1", () => {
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

test("職涯稱號依統計與優先順序決定", () => {
  assert.equal(getEndingTitle({ unlockedCount: COLLEAGUES.length }), "職場觀察家");
  assert.equal(getEndingTitle({ rageQuitCount: 2 }), "離職單批發商");
  assert.equal(getEndingTitle({ bossStared: 40, bossDodged: 26 }), "勞工局 VIP");
  assert.equal(getEndingTitle({ coffees: 80 }), "液體續命專家");
  assert.equal(getEndingTitle({ bossCaught: 30 }), "會議室受災戶");
  assert.equal(getEndingTitle({ resignCount: 4 }), "完美轉身大師");
  assert.equal(getEndingTitle(), "平安下莊");

  assert.equal(getEndingTitle({ unlockedCount: COLLEAGUES.length, rageQuitCount: 2 }), "職場觀察家");
  assert.equal(getEndingTitle({ rageQuitCount: 2, bossStared: 40, bossDodged: 1 }), "離職單批發商");
  assert.equal(getEndingTitle({ bossStared: 39, bossDodged: 27, coffees: 80 }), "液體續命專家");
});

test("職涯稱號附帶可讀的解鎖條件", () => {
  assert.deepEqual(getEndingTitleInfo({ unlockedCount: COLLEAGUES.length }), {
    title: "職場觀察家",
    reason: "解鎖所有同事圖鑑",
  });
  assert.deepEqual(getEndingTitleInfo({ rageQuitCount: 2 }), {
    title: "離職單批發商",
    reason: "情緒性裸辭至少 2 次",
  });
  assert.deepEqual(getEndingTitleInfo({ bossStared: 40, bossDodged: 26 }), {
    title: "勞工局 VIP",
    reason: "硬派應對至少 40 次 · 硬漢率 ≥60%",
  });
  assert.deepEqual(getEndingTitleInfo({ coffees: 80 }), {
    title: "液體續命專家",
    reason: "喝過至少 80 杯飲品",
  });
  assert.deepEqual(getEndingTitleInfo({ bossCaught: 30 }), {
    title: "會議室受災戶",
    reason: "被 Boss 抓到至少 30 次",
  });
  assert.deepEqual(getEndingTitleInfo({ resignCount: 6 }), {
    title: "完美轉身大師",
    reason: "0 次裸辭 · 光榮離職至少 4 次",
  });
  assert.deepEqual(getEndingTitleInfo(), {
    title: "平安下莊",
    reason: "成功遊玩至退休",
  });
});



test("職涯成就與第二輪隱藏事件資料完整", () => {
  assert.equal(CAREER_ACHIEVEMENTS.length, 14);
  assert.equal(new Set(CAREER_ACHIEVEMENTS.map((achievement) => achievement.id)).size, 14);
  assert.equal(SECOND_RUN_BOSS_SCENARIOS.length, 4);
  for (const event of SECOND_RUN_BOSS_SCENARIOS) {
    assert.equal(event.requiresRuns, 1);
    assert.equal(event.secondRun, true);
    assert.ok(event.title && event.soft && event.hard);
  }
  assert.deepEqual(
    getNewAchievements({ companiesSeen: 1, totalCompanies: 5 }, {}).map((achievement) => achievement.id),
    ["first_company"],
  );
  assert.deepEqual(
    getNewAchievements({ endingsSeen: { 溫柔撤退: true, 職場本身: true } }, {}).map((achievement) => achievement.id),
    ["calm_end", "hustle_end", "both_ends"],
  );
  assert.deepEqual(
    getNewAchievements({ companiesSeen: 5 }, { first_company: true }).map((achievement) => achievement.id),
    ["all_companies"],
  );
});

test("退休結局依立場與裸辭次數分流", () => {
  assert.equal(getRetirementEnding({ stanceId: "calm", rageQuitCount: 0 }).title, "溫柔撤退");
  assert.equal(getRetirementEnding({ stanceId: "calm", rageQuitCount: 1 }).title, "邊界練習生");
  assert.equal(getRetirementEnding({ stanceId: "hustle" }).title, "職場本身");
  assert.equal(getRetirementEnding({}).title, "平安下莊");
  for (const ending of [
    getRetirementEnding({ stanceId: "calm" }),
    getRetirementEnding({ stanceId: "calm", rageQuitCount: 1 }),
    getRetirementEnding({ stanceId: "hustle" }),
    getRetirementEnding({}),
  ]) {
    assert.ok(ending.lead);
    assert.ok(ending.quote);
    assert.ok(ending.codaKicker);
    assert.ok(ending.coda);
  }
});

test("工作室立場有各自的退休評語與便利貼", () => {
  assert.equal(getStanceEndingQuote("calm"), "「把員工當人，也把自己當人。在這個業界，你活得像個都市傳說。」");
  assert.equal(getStanceEndingQuote("hustle"), "「把公司做大，把良心縮小。你沒有改變職場，你只是成了職場本身。」");
  assert.match(getStanceEndingQuote(""), /買斷了自己的人生/);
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

test("新遊戲的今日與累計狀態是乾淨的", () => {
  const today = createFreshToday();
  const lifetime = createFreshLifetime();
  assert.equal(today.earned, 0);
  assert.equal(today.unpaidLeave, false);
  assert.equal(lifetime.earned, 0);
  assert.equal(lifetime.compensation, 0);
});

test("公司、職稱與雷包資料彼此對應", () => {
  assert.equal(COMPANIES.length, 5);
  assert.equal(RANKS.length, 5);
  assert.equal(COMPANY_UNLOCK_RESIGNS, 4);
  assert.deepEqual(COMPANIES.map((company) => company.name), [
    "勉強科技",
    "畫餅文創",
    "狼性新創",
    "家族實業",
    "自己的工作室",
  ]);
  assert.equal(COMPANIES[COMPANIES.length - 1].name, "自己的工作室");
  assert.equal(getRank(1).title, "專業背鍋俠");
  assert.equal(getRank(3).title, "準時下班刺客");
  assert.equal(getRank(4).title, "血汗慣老闆");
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

test("中後段公司有規則與立場事件", () => {
  assert.deepEqual(Object.keys(COMPANY_RULES), ["1", "2", "3", "4"]);
  assert.equal(COMPANY_RULES[1].label, "年輕人的舞台");
  assert.equal(COMPANY_RULES[2].label, "擁抱變化");
  assert.equal(COMPANY_RULES[3].label, "明年一定調薪");
  assert.equal(COMPANY_RULES[4].label, "工作室經營方向");
  assert.match(COMPANY_RULES[1].desc, /雷包來得更快/);
  assert.doesNotMatch(COMPANY_RULES[1].desc, /Boss/);
  assert.deepEqual(Object.keys(COMPANY_STANCE_OPTIONS), ["1", "2", "3", "4"]);
  for (let index = 1; index < 5; index += 1) {
    const stance = COMPANY_STANCE_OPTIONS[index];
    assert.equal(stance.options.length, 2);
    assert.equal(new Set(stance.options.map((option) => option.id)).size, 2);
    assert.ok(stance.options.every((option) => Object.keys(option.effects).length > 0));
  }
  assert.deepEqual(COMPANY_STANCE_OPTIONS[1].options[0].effects, {
    customerSpeedMultiplier: 1.3,
    customerIncomeMultiplier: 0.85,
  });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[2].options[0].effects, {
    customerSpeedMultiplier: 1.25,
    customerIncomeMultiplier: 1.25,
    energyDrainMultiplier: 1.2,
  });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[2].options[1].effects, {
    customerSpeedMultiplier: 0.95,
    customerIncomeMultiplier: 1.05,
    energyDrainMultiplier: 0.85,
  });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[4].options[0].effects, {
    customerSpeedMultiplier: 0.9,
    customerIncomeMultiplier: 0.9,
    energyDrainMultiplier: 0.8,
    bossIntervalScale: 1.2,
  });
  assert.deepEqual(COMPANY_STANCE_OPTIONS[4].options[1].effects, {
    customerSpeedMultiplier: 1.15,
    customerIncomeMultiplier: 1.15,
    energyDrainMultiplier: 1.2,
    bossIntervalScale: 0.9,
  });
  assert.equal(BOSS_PRESSURE_MAX, 100);
  assert.ok(BOSS_PRESSURE_PER_CUSTOMER > 0);
  assert.ok(BOSS_PRESSURE_PER_SKY > 0);
  assert.ok(BOSS_PRESSURE_PER_COFFEE > 0);
  assert.ok(FINAL_BOSS_PRESSURE_PER_CUSTOMER > 0);
  assert.ok(FINAL_BOSS_PRESSURE_PER_SKY > 0);
  assert.deepEqual(Object.keys(COMPANY_STANCE_EVENTS), ["1", "2", "3", "4"]);
  const expectedStances = { 1: ["stage", "boundary"], 2: ["pivot", "stable"], 3: ["loyal", "leave"], 4: ["calm", "hustle"] };
  const expectedEventCounts = {
    1: { stage: 6, boundary: 6 },
    2: { pivot: 8, stable: 7 },
    3: { loyal: 8, leave: 8 },
    4: { calm: 7, hustle: 7 },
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
  assert.equal(COMPANY_STANCE_EVENTS[4].calm[0].id, "g_calm_01");
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle[0].id, "g_hustle_01");
  assert.equal(COMPANY_STANCE_EVENTS[4].calm[0].soft.role, "員工優先");
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle[0].hard.role, "繼續衝");
  assert.deepEqual(
    COMPANY_STANCE_EVENTS[4].calm.map((event) => event.minProgress),
    [undefined, undefined, 0.25, 0.5, 0.7, 0.8, 0.9],
  );
  assert.deepEqual(
    COMPANY_STANCE_EVENTS[4].hustle.map((event) => event.minProgress),
    [undefined, undefined, 0.25, 0.5, 0.7, 0.8, 0.9],
  );
  assert.equal(COMPANY_STANCE_EVENTS[4].calm[4].id, "g_calm_05");
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle[4].id, "g_hustle_05");
  assert.equal(COMPANY_STANCE_EVENTS[4].calm[6].id, "g_calm_07");
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle[6].id, "g_hustle_07");
  assert.equal(RANDOM_EVENTS.weekday.filter((event) => event.wacky).length, 1);
  for (const index of [1, 2, 3]) {
    for (const stanceId of expectedStances[index]) {
      assert.equal(
        COMPANY_STANCE_EVENTS[index][stanceId].filter((event) => event.wacky).length,
        1,
      );
    }
  }
  assert.equal(COMPANY_STANCE_EVENTS[4].calm.filter((event) => event.wacky).length, 4);
  assert.equal(COMPANY_STANCE_EVENTS[4].hustle.filter((event) => event.wacky).length, 3);
  assert.equal(J_BOSS_SCENARIOS.length, 5);
  assert.equal(J_LATE_BOSS_SCENARIOS.length, 14);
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
    assert.equal(scenario.soft.energy, 4);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.energy, 8);
    assert.equal(scenario.hard.chance, 0.7);
    assert.equal(scenario.hard.failEnergy, -5);
  }
  assert.equal(FINAL_STRETCH_PROGRESS, 0.95);
  assert.equal(FINAL_STRETCH_BOSS_DELAY_MULTIPLIER, 0.85);
  assert.equal(J_FINALE_BOSS_SCENARIOS.length, 6);
  assert.deepEqual(
    J_FINALE_BOSS_SCENARIOS.map((scenario) => scenario.minProgress),
    [0.95, 0.95, 0.95, 0.95, 0.95, 0.98],
  );
  assert.ok(J_FINALE_BOSS_SCENARIOS.every((scenario) => scenario.finale));
  for (const scenario of J_FINALE_BOSS_SCENARIOS) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.soft.energy, 4);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.energy, 8);
    assert.equal(scenario.hard.chance, 0.7);
    assert.equal(scenario.hard.failEnergy, -5);
  }
  const inspection = J_BOSS_SCENARIOS.find((scenario) => scenario.id === "inspection");
  assert.equal(inspection.soft.role, "穩健派");
  assert.equal(inspection.soft.action, "火速藏好AB打卡表");
  assert.equal(inspection.hard.role, "硬漢派");
  assert.equal(inspection.hard.action, "硬拗這叫責任制彈性");
  const resignation = J_BOSS_SCENARIOS.find((scenario) => scenario.id === "resignation");
  assert.equal(resignation.hard.note, undefined);
});

test("E 公司每個立場事件都有第二套文案", () => {
  for (const stance of ["calm", "hustle"]) {
    const events = COMPANY_STANCE_EVENTS[4][stance];
    assert.equal(events.length, 7);
    for (const event of events) {
      assert.ok(event.variants?.length, event.id);
      assert.notEqual(event.variants[0].title, event.title, event.id);
      assert.equal(event.variants[0].id, undefined, event.id);
    }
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
  assert.match(loyal.get("f_loyal_09").title, /明年升你當主管/);
  assert.match(loyal.get("f_loyal_11").title, /明年連本帶利還你/);
  assert.match(loyal.get("f_loyal_12").title, /明年獎金多給你一份/);
  assert.doesNotMatch(loyal.get("f_loyal_12").title, /主管/);
  assert.match(loyal.get("f_loyal_13").title, /明年位置就是你的/);
  for (const id of ["f_loyal_08", "f_loyal_09", "f_loyal_11", "f_loyal_12", "f_loyal_13"]) {
    assert.match(loyal.get(id).desc, /未來|明年/);
  }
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
  assert.deepEqual(COMPANY_DRINKS.map((drink) => drink.cost), [10, 30, 60, 200, 300]);
  assert.deepEqual(COMPANY_DRINKS.map((drink) => drink.gain), [20, 30, 32, 40, 45]);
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
  const energyDrink = await readFile(new URL("energy-drink.svg", dir), "utf8");
  assert.match(energyDrink, /<rect x="20" y="11" width="24"/);
});

test("Boss 日常干擾事件使用新版文案與事件 id", () => {
  assert.deepEqual(BOSS_SKY_TYPES.map((type) => type.id), ["raise", "daily_meeting", "slack"]);
  assert.match(BOSS_SKY_TYPES[0].label, /「共體時艱」畫大餅/);
  assert.match(BOSS_SKY_TYPES[0].html, /共體時艱/);
  assert.match(BOSS_SKY_TYPES[1].label, /員工準備下班，點擊召開下班前同步會議/);
  assert.match(BOSS_SKY_TYPES[1].html, /下班前同步會議/);
  assert.match(BOSS_SKY_TYPES[1].html, /很快十分鐘就好/);
  assert.doesNotMatch(BOSS_SKY_TYPES[1].html, /17:00|順便開個會/);
  assert.match(BOSS_SKY_TYPES[2].html, /已讀不回/);
  assert.match(BOSS_SKY_TYPES[2].html, /@all 已送出/);
  assert.doesNotMatch(BOSS_SKY_TYPES[2].html, /3 分鐘前/);
});

test("工作室佈置為 3 級，費用、收入倍率與退休減免遞增", () => {
  assert.equal(RETIRE_THRESHOLD, 150000);
  assert.equal(OFFICE_LEVELS.length, 3);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.cost), [0, 10000, 25000]);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.multiplier), [1, 1.15, 1.3]);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.retireDiscount || 0), [0, 20000, 40000]);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.tradeoff), ["無", "咖啡貴 15%", "突發事件壓力 +25%"]);
  assert.equal(OFFICE_LEVELS[1].coffeeCostMultiplier, 1.15);
  assert.equal(OFFICE_LEVELS[2].bossPressureMultiplier, 1.25);
  assert.equal(OFFICE_LEVELS[2].tradeoffNote, "取代 Lv2 咖啡 +15%");
  assert.match(OFFICE_LEVELS[2].upgradeNote, /咖啡加價已解除/);
  assert.deepEqual(RETIREMENT_MILESTONES, [0.25, 0.5, 0.75, 1]);
  for (let index = 1; index < OFFICE_LEVELS.length; index += 1) {
    assert.ok(OFFICE_LEVELS[index].revenue > 0);
    assert.ok(OFFICE_LEVELS[index].multiplier > OFFICE_LEVELS[index - 1].multiplier);
    assert.ok(OFFICE_LEVELS[index].cost > OFFICE_LEVELS[index - 1].cost);
    assert.ok((OFFICE_LEVELS[index].retireDiscount || 0) > (OFFICE_LEVELS[index - 1].retireDiscount || 0));
  }
  assert.equal(AUTO_COLLECT_INTERVAL_MS, 20000);
});

test("工作室收入倍率是 14.8，員工權重較高", () => {
  assert.deepEqual(COMPANY_INCOME_PACE_MULTIPLIERS, [2, 2.65, 3.66, 5.05, 2]);
  assert.equal(COMPANY_INCOME_PACE_MULTIPLIERS.length, COMPANIES.length);
  assert.equal(FINAL_COMPANY_INCOME_MULTIPLIER, 14.8);
  assert.deepEqual(FINAL_COMPANY_STANCE_INCOME_MULTIPLIERS, { calm: 14.8, hustle: 12.4 });
  assert.equal(FINAL_VISITOR_INCOME_MULTIPLIER, 2);
  assert.equal(FINAL_SKY_INCOME_MULTIPLIER, 0.85);
  assert.equal(FINAL_BOSS_INCOME_MULTIPLIER, 0.92);
});

test("工讀生從 D 公司解鎖，E 改成 AI 20 秒並低頻處理天空事件", () => {
  assert.equal(INTERN_UNLOCK_COMPANY_INDEX, 3);
  assert.equal(COMPANIES[INTERN_UNLOCK_COMPANY_INDEX].short, "D 公司");
  assert.equal(INTERN_COLLECT_INTERVAL_MS, 60000);
  assert.equal(AUTO_COLLECT_INTERVAL_MS, 20000);
  assert.equal(AI_SKY_INTERVAL_MS, 30000);
  assert.equal(AI_SKY_REWARD_MULTIPLIER, 0.5);
});

test("Lv3 的退休規劃是 2.5 萬換 4 萬減免", () => {
  const lv3 = OFFICE_LEVELS[2];
  assert.equal(RETIRE_THRESHOLD - (lv3.retireDiscount || 0), 110000);
  assert.equal(lv3.cost, 25000);
  assert.equal(OFFICE_LEVELS.reduce((sum, level) => sum + level.cost, 0), 35000);
});

test("硬漢派事件是 70% 成功、30% 失敗，失敗扣 5 理智", () => {
  const scenarios = [
    ...RANDOM_EVENTS.weekday,
    ...RANDOM_EVENTS.weekend,
    ...J_BOSS_SCENARIOS,
    ...Object.values(COMPANY_STANCE_EVENTS).flatMap((stances) => Object.values(stances)).flat(),
  ];
  for (const scenario of scenarios) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.soft.energy, 4);
    assert.equal(scenario.hard.reward, 80);
    assert.equal(scenario.hard.energy, 8);
    assert.equal(scenario.hard.failEnergy, -5);
    assert.equal(scenario.hard.chance, 0.7);
    assert.equal(scenario.hard.failReward, 0);
  }
});

test("自我激勵 +2、冷卻 20 秒", () => {
  assert.equal(MOTIVATION_BASE_HEAL, 2);
  assert.equal(PAT_HEAL_COOLDOWN_MS, 20000);
});

test("工作日只有開工與收工兩個收入時段", () => {
  assert.equal(WORKDAY_START_MINUTES, 480);
  assert.equal(WORKDAY_END_MINUTES, 1380);
  assert.deepEqual(WORKDAY_WINDOWS.map((window) => [window.id, window.start, window.end]), [
    ["morning", 480, 600],
    ["evening", 1200, 1380],
  ]);
  assert.equal(WORKDAY_WINDOWS[0].label, "開工紅利");
  assert.equal(WORKDAY_WINDOWS[1].maxMinutes, 72);
  assert.equal(COMPANY_TIME_MULTIPLIERS.length, COMPANIES.length);
  assert.deepEqual(COMPANY_TIME_MULTIPLIERS[0], { morning: 1.1, evening: 1.2 });
  assert.deepEqual(COMPANY_TIME_MULTIPLIERS[1], { morning: 1.2, evening: 1.5 });
  assert.deepEqual(COMPANY_TIME_MULTIPLIERS[2], { morning: 1.2, evening: 1.5 });
  assert.deepEqual(COMPANY_TIME_MULTIPLIERS[4], { morning: 1.2, evening: 1.5 });
  assert.equal(COMPANY_ESTIMATED_MINUTES.length, COMPANIES.length);
  assert.deepEqual(COMPANY_ESTIMATED_MINUTES, [2, 5, 8, 10, 15]);
  assert.equal(COMPANY_ESTIMATED_MINUTES.reduce((sum, minutes) => sum + minutes, 0), 40);
  assert.equal(NON_FINAL_INTERVAL_SPEED_MULTIPLIER, 2.5);
  assert.equal(SANITY_PER_GAME_HOUR, 4);
  assert.equal(SANITY_PER_CUSTOMER, 0.5);
  assert.equal(SANITY_PER_BOSS, 2);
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
