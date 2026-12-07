import test from "node:test";
import assert from "node:assert/strict";

import { GAME_STATE } from "../js/config.js";
import { addTime, GAME_EVENTS, getDeadline, getDifficulty, getFallDurationRange,
  getNextGameState, getSpawnRange, getTimerRemaining } from "../js/game.js";

test("getDifficulty changes with remaining time", () => {
  assert.equal(getDifficulty(30), "early");
  assert.equal(getDifficulty(21), "early");
  assert.equal(getDifficulty(20), "mid");
  assert.equal(getDifficulty(11), "mid");
  assert.equal(getDifficulty(10), "late");
  assert.equal(getDifficulty(0), "late");
  assert.equal(getDifficulty(undefined), "late");
});

test("every difficulty spawns at least one bill per second", () => {
  for (const remaining of [30, 20, 10, 0]) {
    const spawn = getSpawnRange(remaining);
    assert.ok(spawn.min >= 1);
    assert.ok(spawn.max >= spawn.min);
  }
});

test("spawn count increases late in the round", () => {
  assert.deepEqual(getSpawnRange(30), { min: 1, max: 2 });
  assert.deepEqual(getSpawnRange(20), { min: 2, max: 3 });
  assert.deepEqual(getSpawnRange(10), { min: 3, max: 4 });
});

test("bills fall faster late in the round", () => {
  const early = getFallDurationRange(30);
  const mid = getFallDurationRange(20);
  const late = getFallDurationRange(10);
  assert.ok(late.max < mid.max);
  assert.ok(mid.max < early.max);
  assert.ok(late.min < early.min);
});

test("game state transitions follow the round lifecycle", () => {
  assert.equal(getNextGameState(GAME_STATE.PLAYING, GAME_EVENTS.END_ROUND), GAME_STATE.ROUND_ENDED);
  assert.equal(getNextGameState(GAME_STATE.ROUND_ENDED, GAME_EVENTS.SETTLE), GAME_STATE.SETTLED);
  assert.equal(getNextGameState(GAME_STATE.SETTLED, GAME_EVENTS.RESET), GAME_STATE.PLAYING);
  assert.equal(getNextGameState(GAME_STATE.SETTLED, GAME_EVENTS.END_ROUND), GAME_STATE.SETTLED);
  assert.equal(getNextGameState(GAME_STATE.PLAYING, "unknown"), GAME_STATE.PLAYING);
});

test("timer helpers clamp at zero and add clock time", () => {
  assert.equal(getTimerRemaining(10000, 0), 10);
  assert.equal(getTimerRemaining(10000, 1000), 9);
  assert.equal(getTimerRemaining(10000, 10000), 0);
  assert.equal(getTimerRemaining(10000, 11000), 0);
  assert.equal(getTimerRemaining(null, 0), 0);
  assert.equal(getDeadline(1000, 30), 31000);
  assert.equal(getDeadline(1000, -5), 1000);
  assert.equal(addTime(31000, 10), 41000);
  assert.equal(addTime(31000, -10), 21000);
});
