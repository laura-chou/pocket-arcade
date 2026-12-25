import assert from "node:assert/strict";
import test from "node:test";

const createSessionStorage = () => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear()
  };
};

globalThis.sessionStorage = createSessionStorage();

const { getActivateSkill, markSkillUsed, resetActivateSkill } = await import("../js/store.js");

test("skill state defaults to unused when nothing is stored", () => {
  sessionStorage.clear();
  assert.deepEqual(getActivateSkill(), { player: false, enemy: false });
});

test("skill state survives broken storage", () => {
  sessionStorage.setItem("activate-skill", "{not json");
  assert.deepEqual(getActivateSkill(), { player: false, enemy: false });
});

test("marking a skill records the first use", () => {
  sessionStorage.clear();
  markSkillUsed(true);
  assert.deepEqual(getActivateSkill(), { player: true, enemy: false });

  markSkillUsed(false);
  assert.deepEqual(getActivateSkill(), { player: true, enemy: true });
});

test("resetting clears both skill flags for the next game", () => {
  markSkillUsed(true);
  markSkillUsed(false);

  resetActivateSkill();
  assert.deepEqual(getActivateSkill(), { player: false, enemy: false });
});

const { getPendingScore, clearPendingScore } = await import("../js/store.js");

test("pending score round-trips through localStorage", (t) => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
  t.after(() => delete globalThis.localStorage);

  assert.equal(getPendingScore(), null);
  values.set("chess-pending-score", JSON.stringify({
    payload: { player: "阿明", score: 12 },
    savedAt: "2026-12-25T00:00:00.000Z"
  }));
  assert.equal(getPendingScore().payload.score, 12);

  clearPendingScore();
  assert.equal(getPendingScore(), null);

  values.set("chess-pending-score", "{broken");
  assert.equal(getPendingScore(), null);
});
