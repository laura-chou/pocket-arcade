import assert from "node:assert/strict";
import test from "node:test";

import { getEmptyRankHtml, getPaginationHtml, getRankHtml, getTopRankHtml } from "../js/rank.js";

const group = (rank, spentTime, players) => ({ rank, spentTime, players });

const player = (name, score, character = 1, message = "msg") => ({ character, player: name, score, message });

test("rank table escapes every value that comes from the API", () => {
  const html = getRankHtml([
    group(1, "01:23", [player("<img src=x onerror=alert(1)>", 7, '1" onerror="alert(1)', '" onmouseover="alert(2)')])
  ]);

  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt;"));
  assert.ok(html.includes("images/player1.webp"));
  assert.ok(html.includes("data-bs-content=\"&quot; onmouseover=&quot;alert(2)\""));
  assert.ok(!html.includes("<img src=x"));
});

test("empty state escapes the copy it is given", () => {
  const html = getEmptyRankHtml("<b>查無玩家</b>");

  assert.ok(html.includes("&lt;b&gt;查無玩家&lt;/b&gt;"));
  assert.ok(!html.includes("<b>"));
  assert.ok(getEmptyRankHtml().includes("暫無玩家"));
});

test("rank table shows the empty state text", () => {
  assert.ok(getRankHtml([]).includes("暫無玩家"));
  assert.ok(getRankHtml([], "查無玩家").includes("查無玩家"));
});

test("top rank table hides the score but keeps the name", () => {
  const html = getTopRankHtml([group(1, "01:23", [player("小美", 9)])]);

  assert.ok(!html.includes("(9)"));
  assert.ok(html.includes("小美"));
  assert.ok(html.includes("暫無玩家") === false);
});

test("pagination is hidden when there is a single page", () => {
  assert.equal(getPaginationHtml({ page: 1, totalPages: 1 }), "");
  assert.equal(getPaginationHtml({}), "");
});

test("pagination disables the button that would leave the range", () => {
  const first = getPaginationHtml({ page: 1, totalPages: 3 });
  assert.ok(first.includes("第 1 / 3 頁"));
  assert.ok(/data-page="0"\s+aria-label="前一頁" disabled/.test(first));
  assert.ok(!/data-page="2"\s+aria-label="下一頁" disabled/.test(first));

  const last = getPaginationHtml({ page: 3, totalPages: 3 });
  assert.ok(/data-page="4"\s+aria-label="下一頁" disabled/.test(last));
});
