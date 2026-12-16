import assert from "node:assert/strict";
import test from "node:test";

import {
  PLAYER_MAX_LENGTH,
  createSubmissionId,
  escapeHtml,
  getCharacterId,
  isValidPlayerName,
  isValidSubmissionId
} from "../js/utils.js";

test("escapeHtml neutralises every markup character", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('1')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;"
  );
});

test("escapeHtml keeps numbers and empty values readable", () => {
  assert.equal(escapeHtml(12), "12");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
});

test("isValidPlayerName accepts names the games actually use", () => {
  assert.equal(isValidPlayerName("小美"), true);
  assert.equal(isValidPlayerName("Lau ra"), true);
  assert.equal(isValidPlayerName(" a "), true);
  assert.equal(isValidPlayerName("A-1_b.c'd"), true);
  assert.equal(isValidPlayerName("<script>"), true);
  assert.equal(isValidPlayerName("🎉"), true);
});

test("isValidPlayerName rejects blanks, control characters and overlong names", () => {
  assert.equal(isValidPlayerName(""), false);
  assert.equal(isValidPlayerName("   "), false);
  assert.equal(isValidPlayerName("hero\nhero"), false);
  assert.equal(isValidPlayerName("hero\u0000"), false);
  assert.equal(isValidPlayerName("\u200B"), false);
  assert.equal(isValidPlayerName("a".repeat(PLAYER_MAX_LENGTH + 1)), false);
});

test("getCharacterId falls back to the first avatar", () => {
  assert.equal(getCharacterId(3), 3);
  assert.equal(getCharacterId("2"), 2);
  assert.equal(getCharacterId(0), 1);
  assert.equal(getCharacterId(99), 1);
  assert.equal(getCharacterId("../../etc/passwd"), 1);
});

test("submission ids are generated in the accepted format", () => {
  const id = createSubmissionId();
  assert.equal(isValidSubmissionId(id), true);
  assert.equal(isValidSubmissionId("short"), false);
  assert.equal(isValidSubmissionId(12345678), false);
});
