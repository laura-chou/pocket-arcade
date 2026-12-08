import assert from "node:assert/strict";
import test from "node:test";

import { JSDOM } from "jsdom";

import { accordionEffect } from "../js/common.js";
import {
  getEmptyRankHtml,
  getPaginationHtml,
  getRankHtml,
  getRankSkeletonHtml
} from "../js/rank.js";

const group = (rank, spentTime, players) => ({ rank, spentTime, players });
const player = (name, score, character = 1, message = "msg") => ({ character, player: name, score, message });

const parse = (html) => {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`);
  return dom.window.document;
};

test("skeleton renders one row per placeholder", () => {
  const doc = parse(getRankSkeletonHtml());

  const skeleton = doc.querySelector(".rank-skeleton");
  assert.ok(skeleton);
  assert.equal(skeleton.getAttribute("aria-hidden"), "true");
  assert.equal(skeleton.querySelectorAll("span").length, 6);
  assert.equal(parse(getRankSkeletonHtml(3)).querySelectorAll(".rank-skeleton span").length, 3);
});

test("rank rows render a real button for the avatar popover", () => {
  const doc = parse(getRankHtml([group(1, "01:23", [player("阿明", 12, 2, "加油")])]));

  const trigger = doc.querySelector(".player .avatar");
  assert.ok(trigger);
  assert.equal(trigger.tagName, "BUTTON");
  assert.equal(trigger.getAttribute("type"), "button");
  assert.equal(trigger.getAttribute("aria-label"), "查看 阿明 的留言");
  assert.equal(trigger.getAttribute("data-bs-content"), "加油");
  assert.match(trigger.querySelector("img").getAttribute("src"), /images\/player2\.webp$/);
});

test("rank headers are scoped and the winner is read out in words", () => {
  const doc = parse(getRankHtml([group(1, "01:23", [player("阿明", 12)])]));

  const headers = [...doc.querySelectorAll("thead th")];
  assert.deepEqual(headers.map((th) => th.getAttribute("scope")), ["col", "col", "col"]);

  assert.equal(doc.querySelector(".trophy").getAttribute("aria-hidden"), "true");
  assert.equal(doc.querySelector(".sr-only").textContent, "第 1 名");
  assert.equal(doc.querySelector("tbody tr").classList.contains("top1"), true);
});

test("a hostile message becomes text, not nodes", () => {
  const doc = parse(getRankHtml([group(1, "01:23", [player("阿明", 12, 1, '<img src=x onerror="alert(1)">')])]));

  assert.equal(doc.querySelectorAll(".player img").length, 1);
  assert.equal(doc.querySelector(".avatar").getAttribute("data-bs-content"), '<img src=x onerror="alert(1)">');
});

test("empty state renders its copy as text", () => {
  const doc = parse(getEmptyRankHtml("查無玩家"));

  assert.equal(doc.querySelector(".rank-empty p").textContent, "查無玩家");
});

test("pagination disables the edge it cannot move past", () => {
  const first = parse(getPaginationHtml({ page: 1, totalPages: 3 })).querySelector(".rank-pagination");
  const prev = first.querySelector('[aria-label="前一頁"]');
  const next = first.querySelector('[aria-label="下一頁"]');
  assert.equal(prev.disabled, true);
  assert.equal(next.disabled, false);
  assert.equal(prev.dataset.page, "0");
  assert.equal(first.querySelector(".rank-page-info").textContent, "第 1 / 3 頁");

  const last = parse(getPaginationHtml({ page: 3, totalPages: 3 })).querySelector(".rank-pagination");
  assert.equal(last.querySelector('[aria-label="前一頁"]').disabled, false);
  assert.equal(last.querySelector('[aria-label="下一頁"]').disabled, true);

  assert.equal(getPaginationHtml({ page: 1, totalPages: 1 }), "");
});

test("accordion keeps aria-expanded in step with the panel", () => {
  const doc = parse(`<button class="accordion" type="button" aria-expanded="false">
      <i class="fa-solid fa-angle-up"></i>
    </button>
    <div class="more">內容</div>`);

  const button = doc.querySelector(".accordion");
  const panel = doc.querySelector(".more");
  const icon = doc.querySelector("i");

  accordionEffect(button);
  assert.equal(button.getAttribute("aria-expanded"), "true");
  assert.equal(icon.getAttribute("class"), "fa-solid fa-angle-down");
  assert.notEqual(panel.style.maxHeight, "");

  accordionEffect(button);
  assert.equal(button.getAttribute("aria-expanded"), "false");
  assert.equal(icon.getAttribute("class"), "fa-solid fa-angle-up");
  assert.equal(panel.style.maxHeight, "");
});

test("accordion ignores a trigger without a panel", () => {
  const doc = parse('<button class="accordion" aria-expanded="false"></button>');
  const button = doc.querySelector(".accordion");

  assert.doesNotThrow(() => accordionEffect(button));
  assert.equal(button.getAttribute("aria-expanded"), "false");
  assert.doesNotThrow(() => accordionEffect(null));
});
