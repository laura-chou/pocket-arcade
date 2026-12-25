import "./setup.js";

import assert from "node:assert/strict";
import { test } from "node:test";

import { calcLifePercent, getGameRules, getShieldBadgeLabel, getShieldPreview, getShieldReflectDamage, isPlayerWin, isSoundOn, MAX_SHIELD, playAudioEffect, setSoundOn, SHIELD_REFLECT_RATIO } from "../js/start.js";

test("getShieldBadgeLabel shows a count until the shield cap, then MAX", () => {
  assert.equal(MAX_SHIELD, 2);
  assert.equal(getShieldBadgeLabel(0), "");
  assert.equal(getShieldBadgeLabel(1), "×1");
  assert.equal(getShieldBadgeLabel(2), "MAX");
  assert.equal(getShieldBadgeLabel(3), "MAX");
});

test("getShieldReflectDamage reflects half the monster counter", () => {
  assert.equal(SHIELD_REFLECT_RATIO, 0.5);
  assert.equal(getShieldReflectDamage(20), 10);
  assert.equal(getShieldReflectDamage(25), 12);
  assert.equal(getShieldReflectDamage(30), 15);
  assert.equal(getShieldReflectDamage(35), 17);
  assert.equal(getShieldReflectDamage(40), 20);
  assert.equal(getShieldReflectDamage(0), 0);
  assert.equal(getShieldReflectDamage(undefined), 0);
});

test("getShieldPreview adds one layer for the life reward and caps at MAX", () => {
  assert.equal(getShieldPreview(0, true), 1);
  assert.equal(getShieldPreview(1, true), 2);
  assert.equal(getShieldPreview(2, true), 2);
  assert.equal(getShieldPreview(1, false), 1);
  assert.equal(getShieldPreview(2, false), 2);
  assert.equal(getShieldPreview(undefined, false), 0);
});

test("rules describe the 退回 button and shield reflect", () => {
  const html = getGameRules();
  assert.match(html, /按「退回」/);
  assert.match(html, /反彈 50%/);
});

test("calcLifePercent converts life into a clamped percentage", () => {
  assert.equal(calcLifePercent(100, 100), 100);
  assert.equal(calcLifePercent(50, 200), 25);
  assert.equal(calcLifePercent(-30, 100), 0);
  assert.equal(calcLifePercent(120, 100), 100);
});

test("isPlayerWin only fires when the monster has no life left", () => {
  assert.equal(isPlayerWin(0), true);
  assert.equal(isPlayerWin(1), false);
});

test("sound effects are skipped while muted", () => {
  let created = 0;
  globalThis.Audio = class {
    constructor() {
      created++;
    }

    play() {
      return Promise.resolve();
    }
  };

  setSoundOn(false);
  assert.equal(isSoundOn(), false);
  playAudioEffect("hit");
  assert.equal(created, 0);

  setSoundOn(true);
  assert.equal(isSoundOn(), true);
  playAudioEffect("hit");
  assert.equal(created, 1);
});

import { calcRoundOutcome, getSequenceInterval } from "../js/start.js";

test("sequence interval shrinks as levels progress", () => {
  assert.equal(getSequenceInterval(1), 1000);
  assert.equal(getSequenceInterval(3), 850);
  assert.equal(getSequenceInterval(5), 700);
  assert.equal(getSequenceInterval(99), 700);
});

test("round outcome is all-or-nothing: only a perfect sequence attacks", () => {
  assert.deepEqual(calcRoundOutcome(20, 40, [1, 2, 3], [1, 2, 3]),
    { perfect: true, damage: 20, counter: 0 });
  // 前幾步正確也沒有部分傷害，反擊全額、不依錯誤比例減免
  assert.deepEqual(calcRoundOutcome(20, 40, [1, 2, 3, 4], [1, 2, 9, 4]),
    { perfect: false, damage: 0, counter: 40 });
  assert.deepEqual(calcRoundOutcome(20, 40, [1, 2, 3], [9, 2, 3]),
    { perfect: false, damage: 0, counter: 40 });
  assert.deepEqual(calcRoundOutcome(20, 40, [1, 2, 3], [1, 2]),
    { perfect: false, damage: 0, counter: 40 });
});
