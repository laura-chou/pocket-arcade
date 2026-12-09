import assert from "node:assert/strict";
import { test } from "node:test";

import { PLAYER_MAX_LENGTH, escapeHtml, isValidPlayerName } from "../js/utils.js";

test("escapeHtml neutralises every html metacharacter", () => {
  assert.equal(escapeHtml(`<img src=x onerror="alert('1')">`), "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;");
  assert.equal(escapeHtml("a & b"), "a &amp; b");
});

test("escapeHtml turns nullish values into an empty string", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(0), "0");
});

test("isValidPlayerName accepts letters, numbers and the allowed punctuation", () => {
  assert.equal(isValidPlayerName("勇者"), true);
  assert.equal(isValidPlayerName("Hero 01"), true);
  assert.equal(isValidPlayerName("o'neil-jr."), true);
  assert.equal(isValidPlayerName(" 勇者 "), true);
});

test("isValidPlayerName rejects empty, overlong and markup names", () => {
  assert.equal(isValidPlayerName(""), false);
  assert.equal(isValidPlayerName("   "), false);
  assert.equal(isValidPlayerName("a".repeat(PLAYER_MAX_LENGTH + 1)), false);
  assert.equal(isValidPlayerName("<script>"), false);
  assert.equal(isValidPlayerName("!!!"), false);
});

test("isValidPlayerName accepts exactly the maximum length", () => {
  assert.equal(isValidPlayerName("a".repeat(PLAYER_MAX_LENGTH)), true);
});
