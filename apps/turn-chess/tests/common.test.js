import assert from "node:assert/strict";
import test from "node:test";

const stubFetch = (handler) => {
  const calls = [];
  globalThis.fetch = async(url) => {
    calls.push(url);
    return handler(url);
  };
  return calls;
};

const okResponse = (payload) => ({
  ok: true,
  json: async() => payload
});

test("importing the shared module does not fetch data", async() => {
  const calls = stubFetch(() => okResponse([]));

  await import("../js/common.js?lazy");

  assert.deepEqual(calls, []);
});

test("enemy data is fetched on demand and then reused", async() => {
  const calls = stubFetch(() => okResponse([
    { id: 1, name: "robot1", skill: 1, message: "m1", successRate: 10 },
    { id: 2, name: "robot2", skill: 2, message: "m2", successRate: 20 }
  ]));

  const { getEnemyData, getRandEnemy } = await import("../js/common.js?enemies");

  assert.equal((await getEnemyData(2)).name, "robot2");
  assert.ok([1, 2].includes(await getRandEnemy()));
  assert.equal(calls.length, 1);
  assert.equal(calls[0], "/json/enemyInfo.json");
});

test("skill info falls back to empty copy when an id is missing", async() => {
  stubFetch(() => okResponse([{ id: 1, skill: "預見", desc: "看三秒" }]));

  const { getSkillInfo } = await import("../js/common.js?skills");

  assert.equal((await getSkillInfo(1)).skill, "預見");
  assert.deepEqual(await getSkillInfo(99), { id: 99, skill: "", desc: "" });
});

test("a failed enemy fetch rejects so the caller can react", async() => {
  stubFetch(() => ({ ok: false, json: async() => null }));

  const { getEnemyData } = await import("../js/common.js?failure");

  await assert.rejects(() => getEnemyData(1), /Network response was not ok/);
});
