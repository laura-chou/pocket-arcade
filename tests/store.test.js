import test from "node:test";
import assert from "node:assert/strict";

import { request } from "../js/store.js";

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
