import "./setup.js";

import assert from "node:assert/strict";
import { test } from "node:test";

import { calcLifePercent, isPlayerWin } from "../js/start.js";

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
