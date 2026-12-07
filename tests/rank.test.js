import test from "node:test";
import assert from "node:assert/strict";

import {
  getJackpotHistoryHtml,
  getPaginationHtml,
  getPodiumHtml,
  getRankHtml,
  getRankSummaryHtml
} from "../js/rank.js";

const rows = [
  { rank: 1, money: "3500", players: ["Alice"] },
  { rank: 2, money: "2000", players: ["Bob", "Carol"] },
  { rank: 3, money: "1000", players: ["<script>"] }
];

test("rank summary counts players and shows the highest score", () => {
  const html = getRankSummaryHtml(rows);
  assert.match(html, /<strong>4<\/strong> 位玩家/);
  assert.match(html, /\$3,500/);
});

test("rank summary handles empty data", () => {
  const html = getRankSummaryHtml([]);
  assert.match(html, /<strong>0<\/strong> 位玩家/);
  assert.match(html, /\$0/);
});

test("rank summary prefers server metadata", () => {
  const html = getRankSummaryHtml([], { totalPlayers: 42, highestMoney: "9000" });
  assert.match(html, /<strong>42<\/strong> 位玩家/);
  assert.match(html, /\$9,000/);
});

test("pagination renders disabled boundary buttons", () => {
  const html = getPaginationHtml({ page: 1, totalPages: 3 });
  assert.match(html, /data-page="0"/);
  assert.match(html, /aria-label="上一頁" disabled/);
  assert.match(html, /第 1 \/ 3 頁/);
  assert.match(html, /data-page="2"/);
});

test("pagination hides when there is only one page", () => {
  assert.equal(getPaginationHtml({ page: 1, totalPages: 1 }), "");
});

test("podium renders medals and escapes player names", () => {
  const html = getPodiumHtml(rows);
  assert.match(html, /rank-medal-1/);
  assert.match(html, /rank-medal-2/);
  assert.match(html, /Alice/);
  assert.match(html, /\+1/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("rank table highlights top rows and shows tied players", () => {
  const html = getRankHtml(rows);
  assert.match(html, /rank-row-1/);
  assert.match(html, /rank-row-2/);
  assert.match(html, /rank-row-3/);
  assert.match(html, /aria-label="第 1 名"/);
  assert.match(html, /accordion-count">\+1/);
  assert.match(html, /\$3,500/);
});

test("rank table can start after the podium", () => {
  const html = getRankHtml([
    ...rows,
    { rank: 4, money: "900", players: ["Dave"] }
  ], 4);
  assert.doesNotMatch(html, /rank-row-1/);
  assert.match(html, /Dave/);
  assert.match(html, /\$900/);
});

test("rank table renders an empty table body without rows", () => {
  const html = getRankHtml([]);
  assert.match(html, /<tbody><\/tbody>/);
});

test("jackpot history escapes names and formats payouts", () => {
  const html = getJackpotHistoryHtml([
    { player: "Alice", payout: 888888, date: "2026-12-07T05:11:51.000Z" }
  ]);
  assert.match(html, /Alice/);
  assert.match(html, /\$888,888/);
  assert.doesNotMatch(html, /undefined/);
  assert.doesNotMatch(html, /時間|2026|05:11/);
});
