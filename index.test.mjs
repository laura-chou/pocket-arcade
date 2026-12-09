import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "index.html"), "utf8");
const cards = [...html.matchAll(/<a class="game-card"[^>]*>/g)].map(([tag]) => tag);
const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]+)"`))?.[1];

test("每張卡片都指向 apps/ 下真的存在的遊戲", () => {
  assert.ok(cards.length > 0, "頁面沒有任何遊戲卡片");
  for (const tag of cards) {
    const href = attr(tag, "href") ?? "";
    assert.match(href, /^\.\/apps\/[a-z0-9-]+\/$/, `href 應該長成 ./apps/app/：${tag}`);
    const app = href.slice("./apps/".length, -1);
    assert.ok(existsSync(join(here, "apps", app)), `找不到 apps/${app}，卡片會 404：${tag}`);
  }
});

test("每張卡片用的配色都有對應的 token", () => {
  const tokens = new Set([...html.matchAll(/^\s*--([a-z]+):\s*#[0-9a-f]{3,8};$/gim)].map(([, name]) => name));
  for (const tag of cards) {
    const accent = attr(tag, "data-accent");
    assert.ok(accent, `卡片缺 data-accent：${tag}`);
    assert.ok(tokens.has(accent), `data-accent="${accent}" 沒有對應的 --${accent} 顏色：${tag}`);
  }
});

test("版面與文案不綁死遊戲數量", () => {
  assert.doesNotMatch(html, /repeat\(\s*\d+\s*,/, "遊戲列表不該寫死欄數");
  assert.doesNotMatch(html, /三款|三個遊戲|Three games/, "文案不該寫死遊戲數量");
});
