import "./setup.js";

import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_API_DOMAIN } from "../../../shared/js/config.js";

test("API_DOMAIN falls back to the deployed API", async() => {
  const { API_DOMAIN } = await import("../js/config.js");

  assert.equal(API_DOMAIN, DEFAULT_API_DOMAIN);
});

test("API_DOMAIN honours window.HIT_MONSTERS_API", async() => {
  globalThis.window.HIT_MONSTERS_API = "http://localhost:3000";
  const { API_DOMAIN } = await import("../js/config.js?override");

  assert.equal(API_DOMAIN, "http://localhost:3000");
  delete globalThis.window.HIT_MONSTERS_API;
});
