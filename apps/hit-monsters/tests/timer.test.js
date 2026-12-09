import "./setup.js";

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { resetStorage } from "./setup.js";
import { timeTo } from "../js/timer.js";

beforeEach(() => {
  resetStorage();
  timeTo("reset");
  resetStorage();
});

test("the clock ticks once per second and records the time", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  timeTo("start");
  t.mock.timers.tick(3000);

  assert.equal(sessionStorage.getItem("time"), "00:03");
});

test("stop freezes the recorded time", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  timeTo("start");
  t.mock.timers.tick(2000);
  timeTo("stop");
  t.mock.timers.tick(5000);

  assert.equal(sessionStorage.getItem("time"), "00:02");
});

test("reset zeroes the recorded time", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  timeTo("start");
  t.mock.timers.tick(7000);
  timeTo("reset");

  assert.equal(sessionStorage.getItem("time"), "00:00");
});

test("starting twice does not run two clocks", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  timeTo("start");
  timeTo("start");
  t.mock.timers.tick(2000);

  assert.equal(sessionStorage.getItem("time"), "00:02");
});
