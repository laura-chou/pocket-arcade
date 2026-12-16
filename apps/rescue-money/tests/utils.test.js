import test from "node:test";
import assert from "node:assert/strict";

import { createSubmissionId, escapeHtml, getBasePath, getLocalItem, isValidPlayerName, isValidScore, isValidSubmissionId, moneyFormat, normalizePlayerName, PLAYER_MAX_LENGTH, randInt, randNumber, randNumberWithMin, resolveRoundPlayer, setLocalItem, toAmount } from "../js/utils.js";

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

test("getBasePath resolves game pages to the site root", () => {
  assert.equal(getBasePath("/rescue-money/html/start.html"), "/rescue-money/");
  assert.equal(getBasePath("/html/start.html"), "/");
  assert.equal(getBasePath("/rescue-money/html/settle.html"), "/rescue-money/");
  assert.equal(getBasePath("/rescue-money/index.html"), "/rescue-money/");
  assert.equal(getBasePath("/rescue-money/"), "/rescue-money/");
  assert.equal(getBasePath("/"), "/");
});

test("moneyFormat adds thousands separators", () => {
  assert.equal(moneyFormat(0), "0");
  assert.equal(moneyFormat(1234567), "1,234,567");
  assert.equal(moneyFormat("12345678901234567890"), "12,345,678,901,234,567,890");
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

test("isValidPlayerName accepts supported names", () => {
  for (const name of [
    "Alice",
    "王小明",
    "O'Connor",
    "A B",
    "player_1",
    "Alice!",
    "!!!",
    "🎉",
    "<script>",
    "a".repeat(PLAYER_MAX_LENGTH)
  ]) {
    assert.equal(isValidPlayerName(name), true, name);
  }
});

test("isValidPlayerName rejects unsupported names", () => {
  for (const name of [
    "",
    " ",
    "a".repeat(PLAYER_MAX_LENGTH + 1),
    "Alice\nBob",
    "Alice\u0000Bob",
    "Alice\u2028Bob",
    "\u200B"
  ]) {
    assert.equal(isValidPlayerName(name), false, name);
  }
});

test("isValidScore accepts positive integer scores without a numeric cap", () => {
  for (const score of ["1", "1000", "1000000001", "9".repeat(1000)]) {
    assert.equal(isValidScore(score), true, score);
  }
});

test("isValidScore rejects malformed scores", () => {
  for (const score of ["0", "-1", "1.5", "01", "1e3", "abc"]) {
    assert.equal(isValidScore(score), false, score);
  }
});

test("submission ids are generated in the accepted format", () => {
  const id = createSubmissionId();
  assert.equal(isValidSubmissionId(id), true);
  assert.equal(isValidSubmissionId("short"), false);
  assert.equal(isValidSubmissionId("has spaces in it"), false);
});

test("local storage helpers degrade gracefully without a browser window", () => {
  assert.equal(getLocalItem("missing"), null);
  assert.doesNotThrow(() => setLocalItem("missing", "value"));
});

test("normalizePlayerName trims a valid name and rejects an unusable one", () => {
  assert.equal(normalizePlayerName("  laura  "), "laura");
  assert.equal(normalizePlayerName("aaa bbb"), "aaa bbb");
  assert.equal(normalizePlayerName("  #laura  "), "#laura");
  for (const value of ["", "   ", null, undefined, "laura\nx", "x".repeat(PLAYER_MAX_LENGTH + 1)]) {
    assert.equal(normalizePlayerName(value), "", String(value));
  }
});

test("resolveRoundPlayer prefers the active round name and falls back to the saved name", () => {
  assert.equal(resolveRoundPlayer("  王小明  ", "laura"), "王小明");
  assert.equal(resolveRoundPlayer("", "  laura  "), "laura");
  assert.equal(resolveRoundPlayer("bad\nname", "laura"), "laura");
  assert.equal(resolveRoundPlayer(null, null), "");
});
