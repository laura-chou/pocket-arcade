import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "");
const chromiumPath = process.env.CHROMIUM_PATH || "/usr/bin/chromium";
const hasChromium = existsSync(chromiumPath);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function createStaticServer() {
  return createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const relative = pathname === "/" ? "index.html" : pathname.slice(1);
      const resolved = normalize(join(root, relative));
      if (!resolved.startsWith(root + sep) && resolved !== join(root, "index.html")) {
        response.writeHead(403).end();
        return;
      }
      const file = pathname.endsWith("/") ? join(resolved, "index.html") : resolved;
      const body = await readFile(file);
      response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
}

async function openPage(browser, baseUrl, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("favicon")) errors.push(message.text());
  });
  await page.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  return { context, page, errors };
}

test("barely-working UI smoke", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    for (const viewport of [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 1000, height: 900 }]) {
      const { context, page, errors } = await openPage(browser, baseUrl, viewport);
      try {
        const start = await page.evaluate(() => {
          const content = document.querySelector(".start-content");
          const sign = document.querySelector(".start-sign");
          const card = document.querySelector(".start-card");
          const button = document.querySelector("#startButton");
          const rect = (element) => element.getBoundingClientRect();
          return {
            blankTop: rect(sign).top - rect(content).top,
            blankBottom: rect(content).bottom - rect(card).bottom,
            focused: document.activeElement === button,
            outline: getComputedStyle(button).outlineStyle,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        assert.ok(Math.abs(start.blankTop - start.blankBottom) < 8, `start group should be vertically centered at ${viewport.width}px`);
        assert.equal(start.focused, true);
        assert.notEqual(start.outline, "none");
        assert.equal(start.overflowX, 0);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }

    const { context, page, errors } = await openPage(browser, baseUrl, { width: 1000, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { setGameTime("2026-12-10T02:00:00Z"); setGameCompany(3); });
      await page.waitForTimeout(1600);
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".window")).backgroundImage), /rgb\(191, 219, 254\)/);

      await page.evaluate(() => setGameCompany(8));
      await page.waitForTimeout(200);
      const daylight = await page.evaluate(() => ({
        kpi: document.querySelector("#whiteboardRank").textContent,
        kpiScrollWidth: document.querySelector("#whiteboardRank").scrollWidth,
        kpiClientWidth: document.querySelector("#whiteboardRank").clientWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        unpaidLeave: document.querySelector("#unpaidLeaveEffects").textContent,
      }));
      assert.equal(daylight.kpi, "KPI：明年一定調薪");
      assert.ok(daylight.kpiScrollWidth <= daylight.kpiClientWidth + 1);
      assert.equal(daylight.overflowX, 0);
      assert.match(daylight.unpaidLeave, /員工與職場事件今天暫停/);

      await page.evaluate(() => setGameTime("2026-12-10T19:00:00Z"));
      await page.waitForTimeout(1600);
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".window")).backgroundImage), /rgb\(2, 6, 23\)/);

      await page.evaluate(() => { setGameTime("2026-12-10T11:00:00Z"); setGameCoins(300); });
      await page.waitForTimeout(1600);
      assert.equal(await page.locator("#resignButton .resign-progress").count(), 0);

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working report resets across midnight", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 1000, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);

      await page.evaluate(() => setGameTime("2026-12-10T14:59:00Z"));
      await page.waitForSelector(".sky-object", { timeout: 15000 });
      await page.evaluate(() => document.querySelector(".sky-object")?.click());
      await page.waitForTimeout(200);

      const before = await page.evaluate(() => window.__barelyDebug.getState());
      assert.ok(before.today.earned > 0);
      const lifetimeBefore = before.lifetime.earned;

      await page.evaluate(() => setGameTime("2026-12-10T15:59:00Z"));
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      const first = await page.evaluate(() => ({
        dayKey: window.__barelyDebug.getState().dayKey,
        today: window.__barelyDebug.getState().today.earned,
        lifetime: window.__barelyDebug.getState().lifetime.earned,
        stats: document.querySelector("#reportStats").innerText,
      }));
      assert.equal(first.dayKey, "2026-12-10");
      assert.equal(first.today, before.today.earned);
      assert.equal(first.lifetime, lifetimeBefore);
      assert.match(first.stats, new RegExp(`\\$${before.today.earned}`));

      await page.evaluate(() => setGameTime("2026-12-10T16:01:00Z"));
      await page.waitForTimeout(300);
      const afterMidnight = await page.evaluate(() => ({
        dayKey: window.__barelyDebug.getState().dayKey,
        today: window.__barelyDebug.getState().today.earned,
        lifetime: window.__barelyDebug.getState().lifetime.earned,
        stats: document.querySelector("#reportStats").innerText,
      }));
      assert.equal(afterMidnight.dayKey, "2026-12-11");
      assert.equal(afterMidnight.today, 0);
      assert.equal(afterMidnight.lifetime, lifetimeBefore);
      assert.match(afterMidnight.stats, /\$0/);

      await page.locator("#reportClose").click();
      await page.waitForTimeout(1200);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      const reopened = await page.evaluate(() => ({
        today: window.__barelyDebug.getState().today.earned,
        lifetime: window.__barelyDebug.getState().lifetime.earned,
        stats: document.querySelector("#reportStats").innerText,
      }));
      assert.equal(reopened.today, 0);
      assert.equal(reopened.lifetime, lifetimeBefore);
      assert.match(reopened.stats, /\$0/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working weekly report and closed state", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.evaluate(() => setGameTime("2026-12-14T15:30:00Z"));
      await page.waitForTimeout(200);
      const closedStart = await page.evaluate(() => ({
        countdown: document.querySelector("#startCountdown").textContent,
        button: document.querySelector("#startButton").textContent,
      }));
      assert.match(closedStart.countdown, /08:00 開門/);
      assert.equal(closedStart.button, "查看已下班的辦公室");

      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      const closed = await page.evaluate(() => ({
        phone: document.querySelector("#phone").className,
        resignDisabled: document.querySelector("#resignButton").disabled,
        employeeVisible: getComputedStyle(document.querySelector("#employee")).visibility,
        cardHidden: document.querySelector("#closedCard").hidden,
        cardTitle: document.querySelector(".closed-title").textContent,
      }));
      assert.match(closed.phone, /is-closed/);
      assert.equal(closed.resignDisabled, true);
      assert.equal(closed.employeeVisible, "visible");
      assert.equal(closed.cardHidden, false);
      assert.equal(closed.cardTitle, "公司已下班");

      await page.locator("#clockOutButton").click();
      await page.waitForTimeout(150);
      assert.match(await page.locator("#clockOutButton").innerText(), /已打卡/);
      assert.match(await page.locator("#clockoutStamp").innerText(), /已打卡/);

      await page.locator("#closedReportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportModal").isVisible(), true);
      await page.locator("#reportClose").click();

      await page.evaluate(() => setGameTime("2026-12-15T00:01:00Z"));
      await page.waitForTimeout(1200);
      assert.doesNotMatch(await page.evaluate(() => document.querySelector("#phone").className), /is-closed/);

      await page.evaluate(() => setGameTime("2026-12-15T03:00:00Z"));
      await page.waitForSelector(".sky-object", { timeout: 15000 });
      await page.evaluate(() => document.querySelector(".sky-object")?.click());
      await page.waitForTimeout(200);
      const weekEarned = await page.evaluate(() => window.__barelyDebug.getState().week.earned);
      assert.ok(weekEarned > 0);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.match(await page.locator("#reportStats").innerText(), /本週累計收入/);
      await page.locator("#reportClose").click();

      await page.evaluate(() => { setGameCompany(3); setGameEnergy(0); });
      await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelector("#rageButton").click());
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#rageConfirmModal").isVisible(), true);
      await page.locator("#rageConfirmCancel").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working J company office, copy, and boss odds", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 1000, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(9);
        setGameOffice(1, 0);
      });
      await page.waitForTimeout(200);

      assert.equal(await page.locator("#officeButton").isVisible(), true);
      await page.locator("#officeButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#officeModal").isVisible(), true);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv1 基本工作室");
      assert.equal(await page.locator("#officeNextName").innerText(), "Lv2 綠意角落");
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), true);
      assert.match(await page.locator("#officeBlocked").innerText(), /營業額還差 \$20,000/);

      await page.keyboard.press("Escape");
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#officeModal").isVisible(), false);
      await page.locator("#officeButton").click();
      await page.waitForTimeout(120);

      await page.evaluate(() => { setGameOffice(1, 20000); setGameCoins(30000); });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), false);
      await page.locator("#officeUpgrade").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv2 綠意角落");
      assert.equal(await page.locator("#officeMultiplier").innerText(), "×1.08");
      assert.match(await page.evaluate(() => document.querySelector("#phone").className), /office-level-2/);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().officeLevel), 2);
      await page.locator("#officeClose").click();

      assert.equal(await page.locator("#reportButtonLabel").innerText(), "今日營運明細");
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportTitle").innerText(), "今日營運明細");
      assert.match(await page.locator("#reportStats").innerText(), /日常干擾事件處理數/);
      await page.locator("#reportClose").click();

      await page.locator("#collectionButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#collectionCustomerTabLabel").innerText(), "員工");
      assert.equal(await page.locator("#collectionCustomerTitle").innerText(), "員工圖鑑");
      await page.locator("#collectionClose").click();

      await page.evaluate(() => { setGameOffice(1, 0); window.__barelyDebug.startBoss(); });
      await page.waitForTimeout(200);
      assert.match(await page.locator("#bossHardReward").innerText(), /70% \+\$64 \/ 30% \$0 · 理智 \+8/);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
