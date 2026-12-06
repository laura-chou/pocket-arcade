import test from "node:test";
import assert from "node:assert/strict";

import { escapeHtml, moneyFormat, randInt, randNumber, randNumberWithMin, toAmount } from "../js/utils.js";

test("escapeHtml escapes markup and quotes", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('x')">`),
    "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;"
  );
  assert.equal(escapeHtml("a & b"), "a &amp; b");
});

test("escapeHtml handles empty and non-string input", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(0), "0");
});

test("moneyFormat adds thousands separators", () => {
  assert.equal(moneyFormat(0), "0");
  assert.equal(moneyFormat(1234567), "1,234,567");
  assert.equal(moneyFormat(12345678901234567890n), "12,345,678,901,234,567,890");
});

test("randInt stays within inclusive bounds", () => {
  for (let i = 0; i < 1000; i++) {
    const value = randInt(3, 7);
    assert.ok(Number.isInteger(value));
    assert.ok(value >= 3 && value <= 7, `out of range: ${value}`);
  }
});

test("randInt swaps reversed bounds", () => {
  for (let i = 0; i < 200; i++) {
    const value = randInt(9, 4);
    assert.ok(value >= 4 && value <= 9, `out of range: ${value}`);
  }
});

test("randNumber covers every value from 1 to max", () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const value = randNumber(6);
    assert.ok(value >= 1 && value <= 6, `out of range: ${value}`);
    seen.add(value);
  }
  assert.deepEqual(
    [...seen].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6]
  );
});

test("randNumberWithMin covers every value in range", () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const value = randNumberWithMin(10, 12);
    assert.ok(value >= 10 && value <= 12, `out of range: ${value}`);
    seen.add(value);
  }
  assert.deepEqual(
    [...seen].sort((a, b) => a - b),
    [10, 11, 12]
  );
});

test("toAmount normalizes API responses", () => {
  assert.equal(toAmount(null), null);
  assert.equal(toAmount(undefined), null);
  assert.equal(toAmount(123), 123);
  assert.equal(toAmount("456"), 456);
  assert.equal(toAmount({ data: "789" }), 789);
  assert.equal(toAmount({ data: { jackpot: 1000 } }), 1000);
  assert.equal(toAmount("not-a-number"), null);
  assert.equal(toAmount({}), null);
});
