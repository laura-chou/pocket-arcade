import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULT_API_DOMAIN } from "../../../shared/js/config.js";

test("the API domain falls back to the hosted service", async() => {
  const { API_DOMAIN } = await import("../js/config.js");
  assert.equal(API_DOMAIN, DEFAULT_API_DOMAIN);
});

test("the API domain can be overridden per page", async() => {
  globalThis.window = { TURN_CHESS_API: "http://localhost:3000" };
  try {
    const { API_DOMAIN } = await import("../js/config.js?override");
    assert.equal(API_DOMAIN, "http://localhost:3000");
  } finally {
    delete globalThis.window;
  }
});

test("the leaderboard request carries page, limit and search", async() => {
  const calls = [];
  globalThis.$ = {
    ajax: (options) => {
      calls.push(options);
      options.success({ data: { items: [], page: 2, totalPages: 3 } });
    }
  };

  const { getLeaderboardPage } = await import("../js/store.js");
  const result = await getLeaderboardPage({ page: 2, limit: 5, q: "小美" });

  assert.deepEqual(result, { ok: true, data: { items: [], page: 2, totalPages: 3 } });
  assert.equal(
    calls[0].url,
    `${DEFAULT_API_DOMAIN}/turn-chess?page=2&limit=5&q=%E5%B0%8F%E7%BE%8E`
  );
});

test("the leaderboard request omits an empty search term", async() => {
  let url = "";
  globalThis.$ = {
    ajax: (options) => {
      url = options.url;
      options.success({ data: {} });
    }
  };

  const { getLeaderboardPage } = await import("../js/store.js");
  await getLeaderboardPage();

  assert.equal(url, `${DEFAULT_API_DOMAIN}/turn-chess?page=1&limit=10`);
});

test("a failing leaderboard request resolves instead of throwing", async() => {
  globalThis.$ = { ajax: (options) => options.error({}, "error", "boom") };

  const { getLeaderboardPage } = await import("../js/store.js");
  assert.deepEqual(await getLeaderboardPage({ page: 1, q: "x" }), { ok: false });
});
