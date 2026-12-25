import test from "node:test";
import assert from "node:assert/strict";

import { clearPendingScore, getJackpot, getLeaderboardPage, getLottoInfo, getPendingScore,
  getSubmissionId, insertPlayer, removeStorage, request, savePendingScore,
  submitPendingScore } from "../js/store.js";
import { GAME_STATE } from "../js/config.js";

const withFakeAjax = async (handler, callback) => {
  const original = globalThis.$;
  globalThis.$ = { ajax: handler };
  try {
    return await callback();
  } finally {
    if (original === undefined) {
      delete globalThis.$;
    } else {
      globalThis.$ = original;
    }
  }
};

test("request unwraps JSON envelopes", async() => {
  const result = await withFakeAjax(
    (settings) => settings.success({ status: 200, message: "ok", data: [1, 2] }),
    () => request({ url: "/players", method: "GET" })
  );

  assert.equal(result.ok, true);
  assert.deepEqual(result.data, [1, 2]);
});

test("request keeps plain numeric responses used by jackpot endpoints", async() => {
  const result = await withFakeAjax(
    (settings) => settings.success(888888),
    () => request({ url: "/jackpot", method: "GET" })
  );

  assert.equal(result.ok, true);
  assert.equal(result.data, 888888);
});

test("getJackpot reads plain text without losing large values", async() => {
  let captured;
  const result = await withFakeAjax(
    (settings) => {
      captured = settings;
      settings.success("999999999999999999999");
    },
    () => getJackpot()
  );

  assert.equal(captured.dataType, "text");
  assert.equal(result.data, "999999999999999999999");
});

test("getSubmissionId reuses the same key within a round", () => {
  const store = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  };

  try {
    const first = getSubmissionId();
    const second = getSubmissionId();
    assert.equal(first, second);
    assert.equal(store.get("scoreSubmissionId"), first);
  } finally {
    delete globalThis.sessionStorage;
  }
});

test("insertPlayer sends an idempotency header", async() => {
  let captured;
  await withFakeAjax(
    (settings) => {
      captured = settings;
      settings.success({ status: 200, message: "", data: { topFive: false } });
    },
    () => insertPlayer("Alice", "1000", "submission-123")
  );

  assert.equal(captured.headers["Idempotency-Key"], "submission-123");
  assert.deepEqual(JSON.parse(captured.data), { player: "Alice", money: "1000" });
});

test("getLeaderboardPage sends pagination, skip, and search params", async() => {
  let captured;
  await withFakeAjax(
    (settings) => {
      captured = settings;
      settings.success({ status: 200, message: "", data: { items: [] } });
    },
    () => getLeaderboardPage({ page: 2, limit: 10, q: "Alice", skip: 3 })
  );

  assert.deepEqual(captured.data, { page: 2, limit: 10, skip: 3, q: "Alice" });
});

test("request resolves API failures without throwing", async() => {
  const result = await withFakeAjax(
    (settings) => settings.error({ status: 503, responseJSON: { message: "down" } }),
    () => request({ url: "/players", method: "GET" })
  );

  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.message, "down");
  assert.equal(result.data, null);
});

test("removeStorage keeps the round player until a new round starts", () => {
  const store = new Map([
    ["roundPlayer", "Alice"],
    ["time", "30"],
    ["wallet", "100"]
  ]);
  globalThis.sessionStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  };

  try {
    removeStorage(GAME_STATE.ROUND_ENDED);
    assert.equal(store.get("roundPlayer"), "Alice");
    assert.equal(store.has("time"), false);
    assert.equal(store.get("wallet"), "100");

    removeStorage();
    assert.equal(store.has("roundPlayer"), false);
    assert.equal(store.has("wallet"), false);
  } finally {
    delete globalThis.sessionStorage;
  }
});

const withFakeStorage = async (callback) => {
  const session = new Map();
  const local = new Map();
  const fake = (map) => ({
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  });
  globalThis.sessionStorage = fake(session);
  globalThis.window = { localStorage: fake(local) };
  try {
    return await callback({ session, local });
  } finally {
    delete globalThis.sessionStorage;
    delete globalThis.window;
  }
};

test("both lotto tickets are scheduled independently up front", async () => {
  await withFakeStorage(() => {
    const info = getLottoInfo();
    assert.equal(info.length, 2);
    assert.deepEqual(info.map((item) => item.id), [1, 2]);
    assert.ok(info.every((item) => item.isCatch === false && item.fallTime >= 10));
  });
});

test("pending score survives in localStorage and resubmits once online", async () => {
  await withFakeStorage(async () => {
    const saved = savePendingScore({ name: "Alice", wallet: "26900", submissionId: "pending-123" });
    assert.equal(saved.wallet, "26900");
    assert.equal(getPendingScore().name, "Alice");

    const failed = await withFakeAjax(
      (settings) => settings.error({ status: 0 }),
      () => submitPendingScore()
    );
    assert.equal(failed.ok, false);
    assert.equal(getPendingScore().wallet, "26900");

    let captured;
    const submitted = await withFakeAjax(
      (settings) => {
        captured = settings;
        settings.success({ status: 200, message: "", data: { topFive: true } });
      },
      () => submitPendingScore()
    );
    assert.equal(submitted.ok, true);
    assert.equal(captured.headers["Idempotency-Key"], "pending-123");
    assert.equal(getPendingScore(), null);
  });
});

test("pending score rejects invalid payloads and can be cleared", async () => {
  await withFakeStorage(() => {
    assert.equal(savePendingScore({ name: "", wallet: "100" }), null);
    assert.equal(savePendingScore({ name: "Alice", wallet: "0" }), null);
    savePendingScore({ name: "Alice", wallet: "100" });
    clearPendingScore();
    assert.equal(getPendingScore(), null);
  });
});
