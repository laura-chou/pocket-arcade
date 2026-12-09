import test from "node:test";
import assert from "node:assert/strict";

import {
  getJackpotPoolHtml,
  getLatestWinnerHtml,
  getPaginationHtml,
  getRankHtml
} from "../js/rank.js";

const rows = [
  { rank: 1, money: "3500", players: ["Alice"] },
  { rank: 2, money: "2000", players: ["Bob", "Carol"] },
  { rank: 3, money: "1000", players: ["<script>"] }
];

test("pagination renders disabled boundary buttons", () => {
  const html = getPaginationHtml({ page: 1, totalPages: 3 });
  assert.match(html, /data-page="0"/);
  assert.match(html, /aria-label="前一頁" disabled/);
  assert.match(html, /第 1 \/ 3 頁/);
  assert.match(html, /data-page="2"/);
});

test("pagination hides when there is only one page", () => {
  assert.equal(getPaginationHtml({ page: 1, totalPages: 1 }), "");
});

test("rank table highlights top rows and shows tied players", () => {
  const html = getRankHtml(rows);
  assert.match(html, /rank-row-1/);
  assert.match(html, /rank-row-2/);
  assert.match(html, /rank-row-3/);
  assert.match(html, /aria-label="第 1 名"/);
  assert.match(html, /class="accordion"[^>]*aria-expanded="false"/);
  assert.match(html, /class="chevron"/);
  assert.match(html, /\$3,500/);
});

test("rank table renders an empty table body without rows", () => {
  const html = getRankHtml([]);
  assert.match(html, /<tbody><\/tbody>/);
});

test("latest winner escapes names and formats payouts", () => {
  const html = getLatestWinnerHtml({
    player: "<script>",
    payout: 888888,
    date: "2026-12-07T05:11:51.000Z"
  });
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /fa-crown/);
  assert.match(html, /\$888,888/);
  assert.doesNotMatch(html, /undefined/);
  assert.doesNotMatch(html, /時間|2026|05:11/);
});

test("latest winner renders nothing without a record", () => {
  assert.equal(getLatestWinnerHtml(null), "");
});

test("jackpot pool formats the current amount", () => {
  const html = getJackpotPoolHtml("8888880");
  assert.match(html, /目前獎金池/);
  assert.match(html, /\$8,888,880/);
  assert.match(html, /fa-sack-dollar/);
});

test("jackpot pool keeps precision for large string amounts", () => {
  const html = getJackpotPoolHtml("999999999999999999999");
  assert.match(html, /\$999,999,999,999,999,999,999/);
});

test("jackpot pool renders nothing for invalid amounts", () => {
  assert.equal(getJackpotPoolHtml(null), "");
  assert.equal(getJackpotPoolHtml("abc"), "");
  assert.equal(getJackpotPoolHtml(-1), "");
});
