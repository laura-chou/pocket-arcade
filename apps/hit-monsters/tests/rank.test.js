import assert from "node:assert/strict";
import { test } from "node:test";

import {
  PAGE_SIZE,
  getPageCount,
  getPageData,
  getPaginationHtml,
  getRankHtml
} from "../js/rank.js";

const player = (rank, spentTime, players) => ({ rank, spentTime, players });

test("player names and times are escaped, never rendered as markup", () => {
  const html = getRankHtml([player(2, "<b>00:35</b>", [`<img src=x onerror="alert(1)">`])]);

  assert.equal(html.includes("<img src=x"), false);
  assert.equal(html.includes("<b>"), false);
  assert.equal(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"), true);
  assert.equal(html.includes("&lt;b&gt;00:35&lt;/b&gt;"), true);
});

test("the first rank renders a crown with a readable label", () => {
  const html = getRankHtml([player(1, "00:35", ["勇者"])]);

  assert.equal(html.includes('class="crown-icon"'), true);
  assert.equal(html.includes("第 1 名"), true);
  assert.equal(html.includes('class="top1"'), true);
});

test("an empty list falls back to the default empty text", () => {
  const html = getRankHtml([]);

  assert.equal(html.includes("暫無勇者"), true);
  assert.equal(html.includes('colspan="3"'), true);
});

test("an empty list can use a custom empty text", () => {
  assert.equal(getRankHtml([], "查無勇者").includes("查無勇者"), true);
});

test("players sharing a time get an accordion, a single player does not", () => {
  const shared = getRankHtml([player(3, "00:55", ["小明", "小華"])]);
  const alone = getRankHtml([player(3, "00:55", ["小明"])]);

  assert.equal(shared.includes('class="accordion"'), true);
  assert.equal(shared.includes('aria-expanded="false"'), true);
  assert.equal(alone.includes('class="accordion"'), false);
});

test("getPageCount keeps at least one page", () => {
  assert.equal(getPageCount(0), 1);
  assert.equal(getPageCount(1), 1);
  assert.equal(getPageCount(PAGE_SIZE), 1);
  assert.equal(getPageCount(PAGE_SIZE + 1), 2);
  assert.equal(getPageCount(23), 3);
});

test("getPageData slices the requested page and clamps out of range values", () => {
  const data = Array.from({ length: 23 }, (_, index) => index + 1);

  assert.deepEqual(getPageData(data, 1), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(getPageData(data, 3), [21, 22, 23]);
  assert.deepEqual(getPageData(data, 0), getPageData(data, 1));
  assert.deepEqual(getPageData(data, 99), [21, 22, 23]);
  assert.deepEqual(getPageData([], 1), []);
});

test("pagination is hidden when everything fits on one page", () => {
  assert.equal(getPaginationHtml(1, 1), "");
});

test("pagination disables the buttons at the edges", () => {
  const first = getPaginationHtml(1, 3);
  const middle = getPaginationHtml(2, 3);
  const last = getPaginationHtml(3, 3);

  assert.equal(/data-page="0"[^>]*disabled/.test(first), true);
  assert.equal(first.includes("第 1 / 3 頁"), true);
  assert.equal(middle.includes("disabled"), false);
  assert.equal(/data-page="4"[^>]*disabled/.test(last), true);
});
