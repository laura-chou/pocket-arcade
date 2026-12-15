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
} from "./apps/barely-working/game-state.js";
import {
  AUTO_COLLECT_INTERVAL_MS,
  BOSS_SKY_TYPES,
  COMPANIES,
  CUSTOMERS,
  OFFICE_LEVELS,
  RANKS,
  RANDOM_EVENTS,
  J_BOSS_SCENARIOS,
} from "./apps/barely-working/game-data.js";

test("離職門檻依次數遞增", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(getResignThreshold), [300, 800, 2000, 4000, 8000]);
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

test("退休總額只計算目前存款，不重複加創業金", () => {
  assert.equal(getRetirementAmount(301), 301);
  assert.equal(getRetirementAmount(1000000), 1000000);
  assert.equal(getRetirementAmount(-10), 0);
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
  assert.equal(COMPANIES.length, 10);
  assert.equal(RANKS.length, 10);
  assert.ok(CUSTOMERS.every((customer) => customer.company >= 0 && customer.company < COMPANIES.length));
  assert.equal(formatNumber(1234567), "1,234,567");
});

test("Boss 日常干擾事件使用新版文案與事件 id", () => {
  assert.deepEqual(BOSS_SKY_TYPES.map((type) => type.id), ["raise", "daily_meeting", "slack"]);
  assert.match(BOSS_SKY_TYPES[0].label, /「共體時艱」畫大餅/);
  assert.match(BOSS_SKY_TYPES[1].html, /17:30/);
  assert.match(BOSS_SKY_TYPES[1].html, /順便開個會/);
  assert.match(BOSS_SKY_TYPES[2].html, /已讀不回/);
  assert.match(BOSS_SKY_TYPES[2].html, /3 分鐘前/);
});

test("J 公司佈置為 5 級，費用與收入倍率遞增", () => {
  assert.equal(OFFICE_LEVELS.length, 5);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.cost), [0, 20000, 40000, 70000, 120000]);
  assert.deepEqual(OFFICE_LEVELS.map((level) => level.multiplier), [1, 1.1, 1.22, 1.36, 1.6]);
  for (let index = 1; index < OFFICE_LEVELS.length; index += 1) {
    assert.ok(OFFICE_LEVELS[index].revenue > 0);
    assert.ok(OFFICE_LEVELS[index].multiplier > OFFICE_LEVELS[index - 1].multiplier);
    assert.ok(OFFICE_LEVELS[index].cost > OFFICE_LEVELS[index - 1].cost);
  }
  assert.equal(AUTO_COLLECT_INTERVAL_MS, 20000);
});

test("硬漢派事件是 70% 成功、30% 失敗，理智不扣", () => {
  const scenarios = [...RANDOM_EVENTS.weekday, ...RANDOM_EVENTS.weekend, ...J_BOSS_SCENARIOS];
  for (const scenario of scenarios) {
    assert.equal(scenario.soft.reward, 45);
    assert.equal(scenario.soft.energy, 8);
    assert.equal(scenario.hard.reward, 64);
    assert.equal(scenario.hard.energy, 8);
    assert.equal(scenario.hard.chance, 0.7);
    assert.equal(scenario.hard.failReward, 0);
  }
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
