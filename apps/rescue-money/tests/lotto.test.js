import test from "node:test";
import assert from "node:assert/strict";

import { getJackpotGrowth, getTicketCount, getTickets, isJackpotAvailable } from "../js/lotto.js";

test("getTickets returns caught and unchosen tickets", () => {
  const lotto = [
    { id: 1, isCatch: true, isChoose: false },
    { id: 2, isCatch: true, isChoose: true },
    { id: 3, isCatch: false, isChoose: false }
  ];

  assert.deepEqual(getTickets(lotto).map((item) => item.id), [1]);
  assert.equal(getTicketCount(lotto), 1);
});

test("getTickets handles empty input", () => {
  assert.deepEqual(getTickets(), []);
  assert.equal(getTicketCount(), 0);
});

test("isJackpotAvailable requires a positive finite amount", () => {
  assert.equal(isJackpotAvailable(1), true);
  assert.equal(isJackpotAvailable("100"), true);
  assert.equal(isJackpotAvailable(0), false);
  assert.equal(isJackpotAvailable(null), false);
  assert.equal(isJackpotAvailable(undefined), false);
  assert.equal(isJackpotAvailable("abc"), false);
});

test("getJackpotGrowth reports only positive growth", () => {
  assert.equal(getJackpotGrowth(100, 250), 150n);
  assert.equal(getJackpotGrowth(250, 100), 0n);
  assert.equal(getJackpotGrowth(null, 100), 0n);
  assert.equal(getJackpotGrowth(100, "250"), 150n);
  assert.equal(
    getJackpotGrowth("999999999999999999999", "1999999999999999999998"),
    999999999999999999999n
  );
});
