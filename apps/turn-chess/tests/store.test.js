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
