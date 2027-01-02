import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { AWAY_HOME_MS, RESIGN_THRESHOLDS, formatNumber } from "./apps/barely-working/game-state.js";
import {
  COMPANY_BASE_INCOME,
  COMPANY_DRINKS,
  EVENT_COEFFICIENTS,
  OFFICE_LEVELS,
  RETIRE_THRESHOLD,
  STORY_EVENT_REWARD_MULTIPLIER,
} from "./apps/barely-working/game-data.js";

// 期待值一律由遊戲常數推算，避免平衡調整後測試與遊戲脫鉤。
const money = (value) => `$${formatNumber(value)}`;
const retireTargetAt = (level) =>
  Math.max(0, RETIRE_THRESHOLD - (OFFICE_LEVELS[level - 1]?.retireDiscount || 0));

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

async function openPage(browser, baseUrl, viewport, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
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

function localCalendarLabel() {
  return ["Lazy Sun.", "Blue Mon.", "Taco Tue.", "Hump Day", "Fri. Eve", "TGIF", "Chill Sat."][new Date().getDay()] || "Lazy Sun.";
}

async function continueBoss(page) {
  assert.equal(await page.locator("#bossContinue").count(), 0);
  assert.equal(await page.locator("#bossResult").isVisible(), true);
  assert.match(await page.locator("#bossResultKicker").innerText(), /點擊或按 Enter 關閉/);
  assert.match(await page.locator("#bossResultKicker").innerText(), /5 秒後自動關閉/);
  await page.locator("#bossResult").press("Enter");
  await page.locator("#bossRaid").waitFor({ state: "hidden", timeout: 3000 });
}

async function finishRetire(page) {
  // 退休前若還有「已開始但沒收尾」的故事線，遊戲會先補一張公文，處理完才進結局。
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (!(await page.locator("#bossRaid").isVisible().catch(() => false))) return;
    if (await page.locator("#bossActions").isVisible().catch(() => false)) {
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(150);
    }
    if (await page.locator("#bossResult").isVisible().catch(() => false)) {
      await page.locator("#bossResult").press("Enter");
      await page.waitForTimeout(150);
    }
  }
}

test("barely-working UI smoke", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    for (const viewport of [{ width: 320, height: 640 }, { width: 390, height: 844 }, { width: 899, height: 900 }]) {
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
        assert.equal(start.focused, false);
        assert.equal(start.outline, "none");
        assert.equal(start.overflowX, 0);
        assert.equal(await page.locator("#startHours").count(), 0);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }

    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#coffeeButton img").count(), 1);
      await page.evaluate(() => { setGameTime("2026-12-10T02:00:00Z"); setGameCompany(1); });
      await page.waitForTimeout(1600);
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".window")).backgroundImage), /rgb\(240, 226, 196\)/);

      await page.evaluate(() => setGameCompany(3));
      await page.waitForTimeout(200);
      const daylight = await page.evaluate(() => ({
        motto: document.querySelector("#whiteboardMotto").textContent,
        mottoScrollWidth: document.querySelector("#whiteboardMotto").scrollWidth,
        mottoClientWidth: document.querySelector("#whiteboardMotto").clientWidth,
        rankCount: document.querySelectorAll("#whiteboardRank").length,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      assert.equal(daylight.motto, "老闆不會虧待你");
      assert.equal(daylight.rankCount, 0, "公告板不再顯示 KPI");
      assert.ok(daylight.mottoScrollWidth <= daylight.mottoClientWidth + 1);
      assert.equal(daylight.overflowX, 0);

      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(300);
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".window")).backgroundImage), /rgb\(2, 6, 23\)/);

      await page.evaluate(() => { setGameTime("2026-12-10T11:00:00Z"); setGameCoins(550); });
      await page.waitForTimeout(300);
      assert.match(await page.locator("#resignButton").innerText(), /\d+% · 還差 [\d,]+/);
      assert.match(await page.locator("#resignButton").getAttribute("aria-label"), /辭退老闆進度 \d+%，存款 \$[\d,]+ \/ \$[\d,]+/);
      assert.equal(await page.locator("#resignButton .resign-progress").count(), 0);

      await page.evaluate(() => setGameCoins(1100));
      await page.waitForTimeout(300);
      assert.match(await page.locator("#resignButton").innerText(), /辭退老闆/);

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working short viewport layout", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    for (const viewport of [{ width: 800, height: 600 }, { width: 320, height: 640 }, { width: 320, height: 568 }, { width: 320, height: 480 }]) {
      const { context, page, errors } = await openPage(browser, baseUrl, viewport);
      try {
        await page.locator("#startButton").click();
        await page.waitForTimeout(200);
        const layout = await page.evaluate(() => {
          const phone = document.querySelector("#phone").getBoundingClientRect();
          return {
            top: phone.top,
            bottom: phone.bottom,
            height: phone.height,
            pad: parseFloat(getComputedStyle(document.body).paddingTop),
            viewport: innerHeight,
            scrollHeight: document.documentElement.scrollHeight,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        assert.equal(layout.pad, 8);
        assert.ok(layout.top >= 0);
        assert.ok(layout.bottom <= layout.viewport);
        assert.ok(Math.abs(layout.height - (layout.viewport - layout.pad * 2)) < 1);
        assert.equal(layout.scrollHeight, layout.viewport);
        assert.equal(layout.overflowX, 0);

        // 第 6 項溫和收合：≤600px 高隱藏招牌副標並把空間還給舞台；
        // 一般高度（640px）副標照常顯示。
        const collapse = await page.evaluate(() => ({
          subtitleDisplay: getComputedStyle(document.querySelector("#signSubtitle")).display,
          signVisible: document.querySelector("#sign").getBoundingClientRect().height > 0,
          stageHeight: document.querySelector(".stage").getBoundingClientRect().height,
          pressureTrackHeight: document.querySelector(".pressure-track").getBoundingClientRect().height,
          actionHeight: document.querySelector("#coffeeButton").getBoundingClientRect().height,
        }));
        if (viewport.height <= 600 && viewport.width <= 899) {
          assert.equal(collapse.subtitleDisplay, "none");
          assert.equal(collapse.signVisible, true);
          assert.ok(collapse.pressureTrackHeight <= 9, `pressure track ${collapse.pressureTrackHeight}`);
          assert.ok(collapse.actionHeight <= 50, `footer action ${collapse.actionHeight}`);
          if (viewport.height === 568) {
            assert.ok(collapse.stageHeight >= 270, `stage ${collapse.stageHeight} should gain ~52px from collapse`);
          }
        } else {
          assert.notEqual(collapse.subtitleDisplay, "none");
        }

        if (viewport.width <= 370) {
          await page.evaluate(() => setGameCompany(1));
          await page.locator("#employeeButton").click({ force: true });
          await page.waitForTimeout(400);
          const bubble = await page.evaluate(() => {
            const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
            const phone = rect("#phone");
            const head = rect("#employee .employee-head");
            const speech = rect("#employeeBubble");
            const stage = rect(".stage");
            const desk = rect(".desk");
            return {
              phoneLeft: phone.left,
              phoneRight: phone.right,
              phoneTop: phone.top,
              phoneBottom: phone.bottom,
              left: speech.left,
              right: speech.right,
              top: speech.top,
              bottom: speech.bottom,
              headTop: head.top,
              headBottom: head.bottom,
              stageTop: stage.top,
              stageBottom: stage.bottom,
              deskTop: desk.top,
              zIndex: Number(getComputedStyle(document.querySelector("#employeeBubble")).zIndex),
              deskZ: Number(getComputedStyle(document.querySelector(".desk")).zIndex),
            };
          });
          assert.ok(
            bubble.top >= bubble.phoneTop - 1 && bubble.bottom <= bubble.phoneBottom + 1,
            "employee bubble should stay inside the phone",
          );
          // 320x480 這種極矮視窗舞台會被壓到 45px（角色整個被裁掉），不放對話框進舞台檢查。
          if (bubble.stageBottom - bubble.stageTop >= 120) {
            assert.ok(
              bubble.top >= bubble.stageTop - 1 && bubble.bottom <= bubble.stageBottom + 1,
              "employee bubble should stay inside the stage",
            );
          }
          assert.ok(
            !(bubble.top < bubble.headBottom && bubble.bottom > bubble.headTop),
            "employee bubble should not cover the head on short viewports",
          );
          assert.ok(bubble.left >= bubble.phoneLeft && bubble.right <= bubble.phoneRight);
          assert.ok(bubble.zIndex > bubble.deskZ);

          const pressureMeta = await page.evaluate(() => ({
            effect: document.querySelector("#pressureEffect"),
            thresholds: document.querySelector("#pressureThresholds"),
            coffee: document.querySelector("#pressureCoffee"),
            markers: [...document.querySelectorAll(".pressure-marker")].map((el) => el.style.left),
            whiteboardTop: getComputedStyle(document.querySelector(".whiteboard")).top,
            windowTop: getComputedStyle(document.querySelector(".window")).top,
          }));
          assert.equal(pressureMeta.effect, null);
          assert.equal(pressureMeta.thresholds, null);
          assert.equal(pressureMeta.coffee, null);
          assert.deepEqual(pressureMeta.markers, ["50%", "80%"]);
          assert.equal(pressureMeta.whiteboardTop, pressureMeta.windowTop);
        }

        await page.evaluate(() => window.__barelyDebug.toast("短螢幕測試", 1000, 2));
        await page.waitForTimeout(100);
        const toast = await page.evaluate(() => {
          const element = document.querySelector("#toast");
          const rect = element.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, visible: !element.hidden, viewport: innerHeight };
        });
        assert.equal(toast.visible, true);
        assert.ok(toast.top >= 0 && toast.bottom <= toast.viewport);

        await page.locator("#reportButton").click();
        await page.waitForTimeout(150);
        const modal = await page.evaluate(() => {
          const card = document.querySelector("#reportModal .modal-card").getBoundingClientRect();
          const body = document.querySelector("#reportModal .modal-body");
          const collection = document.querySelector("#reportStats .stat-card-collection");
          return {
            top: card.top,
            bottom: card.bottom,
            viewport: innerHeight,
            overflowY: getComputedStyle(body).overflowY,
            collectionLabel: collection?.querySelector(".stat-label").innerText ?? null,
            collectionPercent: collection?.querySelector(".stat-value").innerText.trim() ?? null,
            leaveLabel: document.querySelector("#reportStats .stat-card-leave .stat-label")?.innerText ?? null,
          };
        });
        assert.ok(modal.top >= 0);
        assert.ok(modal.bottom <= modal.viewport);
        assert.equal(modal.overflowY, "auto");
        assert.equal(modal.collectionLabel, "圖鑑完成度");
        assert.match(modal.collectionPercent, /^\d+%$/);
        assert.equal(modal.leaveLabel, "辭退老闆");
        const generate = await page.locator("#makeReceiptButton").boundingBox();
        assert.ok(generate.y >= 0);
        assert.ok(generate.y + generate.height <= modal.viewport);

        await page.locator("#reportClose").click();
        await page.waitForTimeout(100);
        if (viewport.width <= 480) {
          await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
          await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
          const boss = await page.evaluate(() => {
            const card = document.querySelector("#bossCard").getBoundingClientRect();
            const content = document.querySelector(".boss-content").getBoundingClientRect();
            return {
              top: card.top,
              bottom: card.bottom,
              height: card.height,
              contentTop: content.top,
              viewport: innerHeight,
              overflowY: getComputedStyle(document.querySelector("#bossCard")).overflowY,
            };
          });
          assert.ok(boss.top >= 0);
          assert.ok(boss.bottom <= boss.viewport + 1);
          assert.ok(boss.height < boss.viewport - 20);
          assert.equal(boss.overflowY, "auto");
          assert.ok(boss.contentTop > boss.top);
        }
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }

    const { context, page, errors } = await openPage(browser, baseUrl, { width: 844, height: 390 });
    try {
      assert.equal(await page.locator(".rotate-device").isVisible(), true);
      assert.match(await page.locator(".rotate-device").innerText(), /請旋轉裝置/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working dialogue bubbles sit above characters", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    for (const viewport of [{ width: 320, height: 640 }, { width: 390, height: 844 }]) {
      const { context, page, errors } = await openPage(browser, baseUrl, viewport);
      try {
        await page.locator("#startButton").click();
        await page.waitForTimeout(250);
        await page.evaluate(() => setGameCompany(0));
        await page.locator("#employeeButton").click();
        await page.waitForTimeout(300);
        const employee = await page.evaluate(() => {
          const head = document.querySelector("#employee .employee-head").getBoundingClientRect();
          const bubbleEl = document.querySelector("#employeeBubble");
          const bubble = bubbleEl.getBoundingClientRect();
          const stage = document.querySelector(".stage").getBoundingClientRect();
          return {
            gapAbove: head.top - bubble.bottom,
            gapBelow: bubble.top - head.bottom,
            insideStage: bubble.top >= stage.top - 1 && bubble.bottom <= stage.bottom + 1,
            coversHead: bubble.top < head.bottom && bubble.bottom > head.top,
            below: bubbleEl.classList.contains("is-below"),
            whiteboardOpacity: getComputedStyle(document.querySelector(".whiteboard")).opacity,
          };
        });
        // 舞台放得下就掛在頭頂（尾巴朝下）；矮螢幕放不下時改掛頭下方（尾巴朝上），但永遠不能蓋到臉。
        assert.ok(employee.insideStage, `employee bubble should stay inside the stage at ${viewport.width}px`);
        assert.ok(!employee.coversHead, `employee bubble must not cover the head at ${viewport.width}px`);
        if (employee.below) {
          assert.ok(
            employee.gapBelow >= 10 && employee.gapBelow <= 20,
            `below-head bubble gap should be about 15px at ${viewport.width}px: ${employee.gapBelow}`,
          );
        } else {
          assert.ok(
            employee.gapAbove >= 10 && employee.gapAbove <= 20,
            `above-head bubble gap should be about 15px at ${viewport.width}px: ${employee.gapAbove}`,
          );
        }
        assert.equal(employee.whiteboardOpacity, viewport.width <= 370 ? "0" : "1");

        await page.waitForSelector("#customerLayer .customer", { timeout: 8000 });
        await page.waitForTimeout(100);
        const customerGap = await page.evaluate(() => {
          const bubble = document.querySelector(".customer-bubble").getBoundingClientRect();
          const figure = document.querySelector(".customer-figure").getBoundingClientRect();
          return figure.top - bubble.bottom;
        });
        assert.ok(customerGap >= 10 && customerGap <= 20, `customer bubble gap should be about 15px at ${viewport.width}px: ${customerGap}`);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working uses a single pressure HUD and keeps the boss card usable", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#sanity").count(), 0);
      assert.equal(await page.locator("#pressureBar").isVisible(), true);
      assert.equal(await page.locator("#pressureText").innerText(), "0%");
      assert.equal(await page.locator("#pressureEffect").count(), 0);
      assert.equal(await page.locator("#pressureThresholds").count(), 0);
      assert.equal(await page.locator("#pressureCoffee").count(), 0);
      assert.equal(await page.locator("#rankChip").count(), 0);
      assert.equal(await page.locator(".pressure-marker").count(), 2);

      await page.evaluate(() => { setGameCompany(0); setPressure(80); });
      await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      const bossLayout = await page.evaluate(() => {
        const phone = document.querySelector("#phone").getBoundingClientRect();
        const card = document.querySelector(".boss-card").getBoundingClientRect();
        const actions = document.querySelector("#bossActions").getBoundingClientRect();
        return {
          phoneWidth: phone.width,
          phoneHeight: phone.height,
          cardWidth: card.width,
          cardHeight: card.height,
          actionsInside: actions.top >= card.top && actions.bottom <= card.bottom,
        };
      });
      assert.ok(bossLayout.cardWidth <= bossLayout.phoneWidth - 20, "boss card should sit inside the phone width");
      assert.ok(bossLayout.cardHeight < bossLayout.phoneHeight - 20, "boss card should not fill the phone height");
      assert.equal(bossLayout.actionsInside, true, "choices should stay inside the boss card");
      const pressureBeforeDodge = Number((await page.locator("#pressureText").innerText()).replace("%", ""));
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#bossResult").isVisible(), true);
      assert.equal(await page.locator("#bossActions").isVisible(), false);
      assert.equal(await page.locator("#bossContinue").count(), 0);
      const resultText = await page.locator("#bossResultText").innerText();
      assert.doesNotMatch(resultText, /賭對了|賭輸了|理智/);
      const resultRows = await page.locator("#bossResultRows").innerText();
      assert.match(resultRows, /資金：\+\$/);
      const relief = Number(/壓力：(-?\d+)/.exec(resultRows)[1]);
      assert.ok(relief < 0, `穩健選項應該降壓，實際 ${relief}`);
      await continueBoss(page);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      const pressureAfterDodge = Number((await page.locator("#pressureText").innerText()).replace("%", ""));
      assert.ok(
        Math.abs(pressureAfterDodge - (pressureBeforeDodge + relief)) <= 2,
        `HUD 應該跟著結算走：${pressureBeforeDodge} ${relief} -> ${pressureAfterDodge}`,
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working company drinks use fixed prices and matching SVGs", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => setGameCoins(100000));

      const drinks = [
        ["即溶咖啡", "-$10", "instant-coffee.svg"],
        ["超商大冰美", "-$20", "convenience-americano.svg"],
        ["超商大冰拿", "-$35", "convenience-latte.svg"],
        ["冷萃咖啡", "-$70", "cold-brew.svg"],
        ["手沖單品", "-$100", "pour-over.svg"],
      ];

      for (let index = 0; index < drinks.length; index += 1) {
        const [name, cost, icon] = drinks[index];
        await page.evaluate((companyIndex) => {
          setGameCompany(companyIndex);
          window.__barelyDebug.closeCompanyRule();
        }, index);
        await page.waitForTimeout(120);
        assert.equal(await page.locator("#coffeeLabel").innerText(), name);
        assert.equal(await page.locator("#coffeeCost").innerText(), cost);
        const iconPattern = new RegExp(icon.replace(".", "\\."));
        assert.match(await page.locator("#coffeeIcon img").getAttribute("src"), iconPattern);
        assert.match(await page.locator("#deskDrinkImage").getAttribute("src"), iconPattern);
      }

      await page.evaluate(() => {
        setGameCompany(2);
        window.__barelyDebug.closeCompanyRule();
        setGameCoins(100000);
        setPressure(50);
        window.__barelyDebug.setCoffeeCooldown(0);
      });
      await page.waitForTimeout(120);
      const latteBefore = (await page.evaluate(() => window.__barelyDebug.getState())).coins;
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(120);
      let state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.ok(Math.abs(state.pressure - 10) < 2, `大冰拿降壓 40：${state.pressure}`);
      const latteSpent = latteBefore - state.coins;
      assert.ok(latteSpent >= 35 && latteSpent <= 40, `大冰拿扣 $35，實扣 ${latteSpent}`);
      assert.equal(state.today.coffees, 1);
      assert.equal(await page.locator("#employeeBubble").innerText(), "加了奶，是給靈魂最後的溫柔。");

      await page.evaluate(() => {
        setGameCompany(0);
        window.__barelyDebug.closeCompanyRule();
        setGameCoins(1000);
        setPressure(50);
        window.__barelyDebug.setCoffeeCooldown(0);
      });
      await page.waitForTimeout(120);
      const instantBefore = (await page.evaluate(() => window.__barelyDebug.getState())).coins;
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(120);
      state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.today.coffees, 1);
      assert.ok(Math.abs(state.pressure - 18) < 2, `即溶咖啡降壓 32：${state.pressure}`);
      const instantSpent = instantBefore - state.coins;
      assert.ok(instantSpent >= 10 && instantSpent <= 15, `即溶咖啡扣 $10，實扣 ${instantSpent}`);
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$10");
      assert.equal(await page.locator("#employeeBubble").innerText(), "只要有咖啡因，口感只是細節。");

      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(120);
      state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.today.coffees, 1, "冷卻中不能再喝一杯");

      await page.evaluate(() => window.__barelyDebug.setCoffeeCooldown(0));
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(120);
      state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.today.coffees, 2);
      assert.ok(state.pressure < 2, `壓力會自然累積，喝完應接近 0：${state.pressure}`);
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$10");

      const calmIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("boss"));
      await page.evaluate(() => setPressure(80));
      await page.waitForTimeout(80);
      const pressuredIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("boss"));
      assert.ok(Math.abs(pressuredIncome - calmIncome * 0.75) < 1e-9, "壓力 80% 事件獎勵 ×0.75");

      await page.evaluate(() => setPressure(0));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#coffeeButton").isDisabled(), true);
      assert.equal(await page.locator("#employeeButton").isDisabled(), false);
      const beforeFull = await page.evaluate(() => window.__barelyDebug.getState());
      await page.keyboard.press("c");
      await page.keyboard.press("Space");
      await page.waitForTimeout(120);
      const afterFull = await page.evaluate(() => window.__barelyDebug.getState());
      assert.ok(afterFull.coins >= beforeFull.coins, "鍵盤不該觸發買咖啡扣錢");
      assert.ok(afterFull.pressure < 2, `鍵盤不該改動壓力：${afterFull.pressure}`);
      assert.equal(afterFull.today.coffees, beforeFull.today.coffees);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#reportItems .report-item").first().getAttribute("title"), "即溶咖啡");
      assert.equal(await page.locator("#reportItems img[src*='instant-coffee.svg']").count(), 1);
      await page.locator("#reportClose").click();

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working workday clock switches time windows", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => setGameCompany(0));
      await page.waitForTimeout(150);

      const read = () => page.evaluate(() => ({
        clock: document.querySelector("#clockTime").textContent,
        chip: document.querySelector("#todayChip"),
        sign: document.querySelector("#signSubtitle").textContent,
        calendar: document.querySelector("#calendarCountdown").textContent,
        closed: Boolean(document.querySelector("#closedCard")),
      }));

      await page.evaluate(() => setGameProgress(0));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "08:00", chip: null, sign: "開工了，先裝忙再說。", calendar: localCalendarLabel(), closed: false });

      const posterNotes = ["明天\n記得\n帶面具", "開會\n記得\n閉嘴", "老闆\n說的\n都對", "不要\n眼神\n接觸", "裝忙\n眉頭\n皺緊", "力拼\n準時\n下班", "群組\n一律\n沒看到"];
      for (let slot = 0; slot < posterNotes.length; slot += 1) {
        await page.evaluate((progress) => setGameProgress(progress), (slot + 0.5) / posterNotes.length);
        await page.waitForTimeout(80);
        assert.equal(await page.evaluate(() => document.querySelector("#posterNote").textContent), posterNotes[slot]);
      }

      await page.evaluate(() => setGameProgress(0.5));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "15:30", chip: null, sign: "只要我夠廢，就沒有人能利用我。", calendar: localCalendarLabel(), closed: false });

      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "21:30", chip: null, sign: "再撐一下，快收工了。", calendar: localCalendarLabel(), closed: false });

      // 收工時段的起點依公司估算工時而不同：A 公司 0.786 起，B 公司 0.8 起。
      await page.evaluate(() => setGameProgress(0.78));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "19:42", chip: null, sign: "只要我夠廢，就沒有人能利用我。", calendar: localCalendarLabel(), closed: false });
      await page.evaluate(() => setGameProgress(0.79));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "19:51", chip: null, sign: "再撐一下，快收工了。", calendar: localCalendarLabel(), closed: false });

      await page.evaluate(() => setGameCompany(1));
      await page.waitForTimeout(150);
      await page.evaluate(() => setGameProgress(0.79));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "19:51", chip: null, sign: "只要我夠廢，就沒有人能利用我。", calendar: localCalendarLabel(), closed: false });
      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "21:30", chip: null, sign: "再撐一下，快收工了。", calendar: localCalendarLabel(), closed: false });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working no rage quit, dismissing the boss advances to the next company", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameCompany(0);
        window.__barelyDebug.setAutoCoffee(false);
        window.__barelyDebug.setCompanyStances({ 0: "fix" });
        setPressure(80);
        setGameCoins(800);
      });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#rageButton").count(), 0, "情緒性裸辭按鈕已移除");
      assert.equal(await page.locator("#rageConfirmModal").count(), 0, "裸辭確認彈窗已移除");
      assert.match(await page.locator("#resignButton").innerText(), /辭退老闆/);
      await page.locator("#resignButton").click();
      await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 7000 });
      assert.equal(await page.locator("#certificateTitle").innerText(), "離職證明");
      assert.match(await page.locator("#downloadCertificate").innerText(), /下載離職證明/);
      assert.match(await page.locator("#rehireButton").innerText(), /老闆辭退完畢，去新公司報到/);
      const pending = (await page.evaluate(() => window.__barelyDebug.getState())).pendingResign;
      assert.ok(pending.pressure >= 71, `辭退當下壓力應存入證明資料：${pending.pressure}`);
      assert.equal("rageQuitCount" in pending, false);
      await page.locator("#rehireButton").click();
      await page.waitForTimeout(600);
      const after = await page.evaluate(() => ({
        company: window.__barelyDebug.getState().companyIndex,
        resignCount: window.__barelyDebug.getState().resignCount,
        today: window.__barelyDebug.getState().today.earned,
        pressure: window.__barelyDebug.getState().pressure,
        clock: document.querySelector("#clockTime").textContent,
      }));
      assert.equal(after.company, 1);
      const pacing = await page.evaluate(() => window.__barelyDebug.getPacingReport());
      assert.equal(pacing.companies[0].companyIndex, 0);
      assert.equal(pacing.companies[0].reason, "glory");
      assert.equal(pacing.companies[1].companyIndex, 1);
      assert.equal(pacing.companies[1].reason, "in-progress");
      assert.equal(after.resignCount, 1);
      assert.equal(after.today, 0);
      assert.ok(after.pressure < 5, `新公司壓力應該幾乎歸零：${after.pressure}`);
      assert.equal(after.clock, "08:00");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working E has no manual rest button but forced rest remains", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(4); window.__barelyDebug.closeCompanyRule(); setPressure(80); });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#unpaidLeaveModal").count(), 0, "手動公休彈窗已移除");
      assert.equal(await page.evaluate(() => document.querySelector("#nextDayButton").hidden), true, "壓力 80 不出現公休按鈕");
      assert.doesNotMatch(await page.locator("#resignButton").innerText(), /光榮/);
      assert.match(await page.locator("#resignButton").innerText(), /退休/);
      const remaining = await page.evaluate(() => window.__barelyDebug.forceRest());
      assert.ok(remaining > 0, "強制公休仍可觸發");
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#forcedRestBanner").isVisible(), true, "強制公休橫幅仍顯示");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working studio modal shows the carried startup fund", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  const thresholds = RESIGN_THRESHOLDS;

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      for (let company = 0; company < 4; company += 1) {
        await page.evaluate((args) => {
          setGameCompany(args.index);
          setGameProgress(0.9);
          window.__barelyDebug.setCompanyStances({ [args.index]: args.stance });
        }, { index: company, stance: ["fix", "stage", "pivot", "loyal"][company] });
        await page.waitForTimeout(700);
        if (await page.locator("#companyRuleModal").isVisible()) {
          await page.locator("#companyRuleClose").click({ force: true });
          await page.waitForTimeout(120);
        }
        await page.evaluate((amount) => setGameCoins(amount), thresholds[company]);
        await page.locator("#resignButton").click({ force: true });
        await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 8000 });
        await page.locator("#rehireButton").click({ force: true });
        await page.waitForTimeout(300);
      }

      await page.locator("#studioModal").waitFor({ state: "visible", timeout: 8000 });
      assert.equal(await page.locator("#studioStartupFund").innerText(), "$4,500");
      assert.equal(await page.locator("#studioOpenStep").isVisible(), false);
      assert.match(await page.locator("#studioNameStep").innerText(), /前四份工作累積的精神賠償金/);
      // 工作室報到頁不再顯示經營方向，只留名稱與創業基金
      assert.equal(await page.locator("#studioDirection").count(), 0, "經營方向區整塊移除");
      assert.doesNotMatch(await page.locator("#studioNameStep").innerText(), /經營方向|佛系老闆|慣老闆/);

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#studioOpenStep").isVisible(), true);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /創業基金|4,500/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /辦公室裝潢/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /壓力 100% 會強制公休 25 秒：金幣暫停、壓力歸零/);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-office svg").count(), 1);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-pressure svg").count(), 1);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /🤖|🛋|☁/);

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(350);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.companyIndex, 4);
      assert.equal(state.coins, 4500);
      assert.equal(state.startingCapital, 4500);
      assert.equal(state.companyStances[4], undefined, "報到頁不再寫入立場");
      // 進工作室後不再另外跳經營方向 alert（舊行為約 1.2 秒後跳）
      await page.waitForTimeout(1800);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false, "進工作室不再跳經營方向 alert");
      // 報表公司規則仍可查看；立場由投票決定，投票前顯示提示
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /職場法則/);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /目前立場.*尚未決定/s);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /核心文化.*尚未決定/s);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(120);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working overtime shows 23:00+ instead of freezing", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(0); setGameProgress(1); window.__barelyDebug.dropCoins(1); });
      await page.waitForTimeout(100);
      await page.locator("#coinLayer .coin").first().click({ force: true });
      await page.waitForTimeout(1200);
      const overtime = await page.evaluate(() => ({
        clock: document.querySelector("#clockTime").textContent,
        date: document.querySelector("#clockDate").textContent,
        zone: document.querySelector("#clockZone").textContent,
        calendar: document.querySelector("#calendarCountdown").textContent,
        sign: document.querySelector("#signSubtitle").textContent,
        earned: window.__barelyDebug.getState().today.earned,
      }));
      assert.ok(overtime.earned > 300);
      assert.equal(overtime.clock, "23:00+");
      assert.equal(overtime.date, "已達標");
      assert.equal(overtime.zone, "目標達成");
      assert.equal(overtime.calendar, localCalendarLabel());
      assert.equal(overtime.sign, "目標達成，可以走了。");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working report resets when company changes", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { setGameCompany(0); setGameProgress(0.5); });
      await page.waitForTimeout(300);

      const before = await page.evaluate(() => window.__barelyDebug.getState());
      assert.ok(before.today.earned > 0);
      const lifetimeBefore = before.lifetime.earned;
      assert.equal(await page.locator("#clockTime").innerText(), "15:30");

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      const statsText = await page.locator("#reportStats").innerText();
      const lifetimeText = statsText.match(/累計賠償\s*\$([\d,]+)/)?.[1];
      assert.ok(lifetimeText, `報表應顯示累計賠償：${statsText}`);
      await page.locator("#reportClose").click();

      // 壓力會隨時間回彈，切公司與讀值要同一次 evaluate 才驗得到「歸零」。
      const after = await page.evaluate(() => {
        setGameCompany(1);
        return window.__barelyDebug.getState();
      });
      await page.waitForTimeout(300);
      assert.equal(after.today.earned, 0);
      assert.equal(after.lifetime.earned, lifetimeBefore);
      assert.equal(after.pressure, 0);

      await page.evaluate(() => document.querySelector("#reportButton").click());
      await page.waitForTimeout(200);
      const statsAfter = await page.locator("#reportStats").innerText();
      assert.match(statsAfter, new RegExp(`累計賠償\\s*\\$${lifetimeText}`));
      assert.match(statsAfter, /圖鑑完成度\s*\d+%/);
      await page.locator("#reportClose").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working has no real-time close and report stays available", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => setGameProgress(1));
      await page.waitForTimeout(300);

      const open = await page.evaluate(() => ({
        phone: document.querySelector("#phone").className,
        clock: document.querySelector("#clockTime").textContent,
        employeeVisible: getComputedStyle(document.querySelector("#employee")).visibility,
        coffeeLabel: document.querySelector("#coffeeLabel").textContent,
        coffeeCostHidden: document.querySelector("#coffeeCost").hidden,
        hasClosedCard: Boolean(document.querySelector("#closedCard")),
        signSubtitle: document.querySelector("#signSubtitle").textContent,
        hasWeek: "week" in window.__barelyDebug.getState(),
      }));
      assert.doesNotMatch(open.phone, /is-closed/);
      assert.equal(open.clock, "23:00+");
      assert.equal(open.employeeVisible, "visible");
      assert.equal(open.coffeeLabel, "即溶咖啡");
      assert.equal(open.coffeeCostHidden, false);
      assert.equal(open.hasClosedCard, false);
      assert.notEqual(open.signSubtitle, "公司已下班但你的筆電沒關");
      assert.equal(open.hasWeek, false);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#reportModal").isVisible(), true);
      assert.doesNotMatch(await page.locator("#reportStats").innerText(), /本週累計收入|本週雷包來訪|本週員工來訪/);
      assert.equal(await page.locator("#reportDayNote").count(), 0, "明細不再列出收入來源與事件計算");
      await page.locator("#reportClose").click();

      await page.evaluate(() => { setGameCompany(1); window.__barelyDebug.closeCompanyRule(); setPressure(80); });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#rageButton").count(), 0, "壓力 80 不出現裸辭按鈕");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working home button returns to the start screen", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      const order = await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].map((button) => button.id));
      assert.equal(order.includes("settingsButton"), false, "右上角不再有設定齒輪");
      assert.equal(order.at(-1), "homeButton");
      assert.equal(order.at(-2), "muteButton", "音效在 home 左邊");
      const automationBox = await page.locator(".today-bar").boundingBox();
      const resignBox = await page.locator("#resignButton").boundingBox();
      assert.ok(automationBox && resignBox && automationBox.y + automationBox.height <= resignBox.y + 1, "自動化設定在退休按鈕上方");
      assert.equal(await page.locator("#autoCoffeeToggle").isVisible(), true);
      assert.equal(await page.locator("#homeButton").getAttribute("aria-label"), "回首頁");
      await page.evaluate(() => { setGameProgress(0.2); setGameCoins(220); });
      await page.waitForTimeout(200);
      await page.locator("#homeButton").click();
      await page.locator("#startScreen").waitFor({ state: "visible", timeout: 5000 });
      assert.equal(await page.locator("#startButton").innerText(), "繼續上班");
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.companyIndex, 0);
      assert.equal(state.coins, 220);
      assert.ok(state.today.earned > 0, "回首頁再繼續不該清掉今天的進度");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working away over 10 minutes returns home and keeps the save", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => { setGameCompany(0); setGameCoins(123); setPressure(0); });
      assert.equal(await page.evaluate((ms) => window.__barelyDebug.simulateAway(ms), AWAY_HOME_MS - 1), false);
      assert.equal(await page.locator("#startScreen").isVisible(), false, "未滿門檻不該回首頁");
      assert.equal(await page.evaluate((ms) => window.__barelyDebug.simulateAway(ms), AWAY_HOME_MS), true);
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#startScreen").isVisible(), true, "離開滿 10 分鐘應回首頁");
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().coins), 123, "回首頁後存檔金幣應保留");

      await page.locator("#startButton").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#startScreen").isVisible(), false);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().coins), 123, "繼續上班後金幣仍保留");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working forced rest only in final company removes and blocks visitors", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => { setGameCompany(0); setGameCoins(0); setPressure(100); });
      await page.waitForTimeout(600);
      assert.equal(await page.locator("#forcedRestBanner").isVisible(), false, "A 公司壓力 100% 不強制公休");
      assert.equal(await page.locator("#rageConfirmModal").count(), 0, "裸辭確認彈窗已移除");
      assert.equal(await page.evaluate(() => window.__barelyDebug.forceRest()), 0, "A 公司不進入強制公休");
      await page.evaluate(() => { setGameCompany(4); window.__barelyDebug.closeCompanyRule(); setGameCoins(0); setPressure(0); });
      const remaining = await page.evaluate(() => window.__barelyDebug.forceRest());
      assert.ok(remaining > 0, "強制公休應立即開始");
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#customerLayer .customer").count(), 0, "強制公休應清掉現有訪客");

      await page.waitForTimeout(3500);
      assert.equal(await page.locator("#customerLayer .customer").count(), 0, "強制公休期間不該出現新訪客");
      assert.equal(await page.evaluate(() => window.__barelyDebug.coinInfo().deskCoins), 0, "強制公休期間不該掉金幣");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working coins are dropped by visitors", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => { setGameCompany(0); setGameCoins(0); setPressure(0); });
      await page.waitForTimeout(700);
      assert.equal(await page.evaluate(() => window.__barelyDebug.coinInfo().deskCoins), 0, "沒有訪客時不該掉金幣");

      await page.waitForSelector("#customerLayer .customer", { timeout: 5000 });
      await page.waitForTimeout(120);
      assert.ok(await page.evaluate(() => window.__barelyDebug.coinInfo().deskCoins) > 0, "訪客到場後才掉金幣");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working rehire clears stale coins", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(0);
        window.__barelyDebug.setCompanyStances({ 0: "fix" });
        setGameCoins(1100);
        window.__barelyDebug.dropCoins(3);
      });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#coinLayer .coin").count(), 3);
      assert.equal(await page.locator("#coinLayer .coin").first().getAttribute("data-company"), "0");

      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(900);
      const stampCenter = await page.evaluate(() => {
        const paper = document.querySelector("#resignPaper").getBoundingClientRect();
        const stamp = document.querySelector("#resignStamp").getBoundingClientRect();
        return { paper: paper.left + paper.width / 2, stamp: stamp.left + stamp.width / 2 };
      });
      assert.ok(Math.abs(stampCenter.paper - stampCenter.stamp) < 4, "resign stamp should be centered in the paper");
      await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 6000 });
      await page.locator("#rehireButton").click();
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#coinLayer .coin").count(), 0);
      await page.waitForTimeout(1100);
      assert.equal(await page.locator("#coinLayer .coin").count(), 0);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working company rule sheet reads the stance from the first chapter vote", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => setGameCompany(1));
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(1));
      await page.waitForTimeout(100);
      // 規則頁只讀：立場改由第 1 章信箱投票決定，沒有立場按鈕
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /職場法則.*信件中的抉擇/s);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /核心文化.*燃燒熱情的圓夢舞台/s);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /目前立場\s*尚未決定/);
      assert.equal(await page.locator("#companyRuleConfirm").isVisible(), false);
      assert.equal(await page.locator("#companyRuleClose").isVisible(), true);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false);
      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 1: "boundary" }));
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().companyStances[1]), "boundary");
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.__barelyDebug.rates().base), 2.7, "立場不影響基礎收入");
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-stance-info").count(), 4);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /公司精神\s*給年輕人舞台/);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /目前立場\s*拒絕畫餅/);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /立場累積\s*保守 0｜反抗 1/);
      const ruleText = await page.locator("#companyRuleModal").innerText();
      assert.equal(ruleText.split("拒絕畫餅").length - 1, 1, "立場句只出現一份");
      assert.doesNotMatch(ruleText, /立場檔位/);
      await page.locator("#companyRuleClose").click();

      // 故事後章未在場：前情提要不疊「上次：」前綴
      await page.evaluate(() => {
        window.__barelyDebug.setBossQueue([{ id: "story_old_boss_2", companyIndex: 1, queuedAt: Date.now(), variantIndex: -1 }]);
        window.__barelyDebug.openQueue();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossDesc").innerText(), /（前情提要：上次你不處理，問題自己找到出口了。）/);
      assert.equal(await page.evaluate(() => document.querySelector("#bossCard").classList.contains("is-email")), true, "一般事件改用郵件外觀");
      assert.equal(await page.locator("#messengerChannel").innerText(), "🏢 公司信箱");
      assert.equal(await page.locator("#bossStoryKicker").isVisible(), false, "決策頁不顯示故事進度");
      await page.locator("#bossClose").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working resign waits for the chapter-one reply", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      if (await page.locator("#companyRuleModal").isVisible()) {
        await page.locator("#companyRuleClose").click({ force: true });
        await page.waitForTimeout(120);
      }
      await page.evaluate(() => {
        setGameCoins(800);
        window.__barelyDebug.scheduleBossGeneration(100);
      });
      await page.waitForFunction(
        () => window.__barelyDebug.getQueue().some((entry) => entry.id === "msg:inbox:a_1"),
        null,
        { timeout: 20000 },
      );

      // 沒回第 1 章就按辭職：不發離職單，直接把那封信打開
      await page.locator("#resignButton").click({ force: true });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().resignCount), 0, "辭職被擋下");
      assert.equal(await page.locator("#resignPaper").isVisible(), false);
      assert.equal(await page.locator("#bossTitle").innerText(), "離職前輩留下祖傳程式碼山");
      assert.equal(await page.locator("#bossHint").innerText(), "選擇你在公司的立場", "卡內灰字提醒還沒投票");

      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.ok(
        await page.evaluate(() => Boolean(window.__barelyDebug.getState().companyStances[0])),
        "回完第 1 章，A 公司的立場成立",
      );
      await page.locator("#bossResult").click();
      await page.waitForTimeout(200);
      await page.locator("#bossRaid").waitFor({ state: "hidden", timeout: 5000 });

      // 立場有了，同一顆按鈕才會進離職流程
      await page.locator("#resignButton").click({ force: true });
      await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 8000 });
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().resignCount), 1);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working pressure meter caps and slows coin income by segment", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#pressureBar").isVisible(), true);
      assert.equal(await page.locator("#pressureText").innerText(), "0%");
      assert.equal(await page.locator("#pressureEffect").count(), 0);
      const baseIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("boss"));
      const baseCoin = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      const baseRate = await page.evaluate(() => window.__barelyDebug.coinInfo().ratePerSecond);

      await page.evaluate(() => window.__barelyDebug.setPressure(55));
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#pressureText").innerText(), "55%");
      const pressuredIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("boss"));
      const pressuredCoin = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      assert.ok(Math.abs(pressuredIncome - baseIncome * 0.9) < 1e-9, "壓力 50–79% 事件獎勵 ×0.9");
      assert.equal(pressuredCoin, baseCoin, "壓力不影響金幣面額");
      const rate55 = await page.evaluate(() => window.__barelyDebug.coinInfo().ratePerSecond);
      assert.ok(Math.abs(rate55 - baseRate * 0.9) < 1e-9, "壓力 50–79% 放置產出 ×0.9");

      await page.evaluate(() => window.__barelyDebug.setPressure(60));
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#pressureBar").getAttribute("data-level"), "warn");

      await page.evaluate(() => window.__barelyDebug.setPressure(80));
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#pressureBar").getAttribute("data-level"), "high");
      assert.match(await page.locator("#toast").innerText(), /壓力 80%：接近封頂/);
      const rate80 = await page.evaluate(() => window.__barelyDebug.coinInfo().ratePerSecond);
      assert.ok(Math.abs(rate80 - baseRate * 0.75) < 1e-9, "壓力 80–99% 放置產出 ×0.75");
      await page.evaluate(() => window.__barelyDebug.setPressure(100));
      await page.waitForTimeout(80);
      const rate100 = await page.evaluate(() => window.__barelyDebug.coinInfo().ratePerSecond);
      assert.ok(Math.abs(rate100 - baseRate * 0.5) < 1e-9, "A 公司壓力 100% 放置產出 ×0.5");

      await page.evaluate(() => { window.__barelyDebug.setPressure(20); window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossTime").innerText(), /^待處理 1\/\d$/);
      const queueBefore = (await page.evaluate(() => window.__barelyDebug.getQueue())).length;
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.equal((await page.evaluate(() => window.__barelyDebug.getQueue())).length, queueBefore, "關掉事件不算錯過，公文留在佇列");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working retirement closes out the last unfinished final-company chapter", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameProgress(0.5);
        window.__barelyDebug.setCompanyStances({ 4: "calm" });
      });
      await page.waitForTimeout(200);

      // 最後一家公司有四章，先處理三章，留最後一章沒收尾（enqueueBoss 是隨機抽，改直接排章節）
      for (const chapterId of ["story_ai_3", "story_old_boss_3", "story_intern_2"]) {
        await page.evaluate((id) => {
          window.__barelyDebug.closeCompanyRule();
          window.__barelyDebug.setBossQueue([{ id, companyIndex: 4, queuedAt: Date.now(), variantIndex: -1 }]);
          window.__barelyDebug.openQueue();
        }, chapterId);
        await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
        assert.match(await page.locator("#bossStoryKicker").evaluate((el) => el.textContent), /故事線/);
        await page.locator("#bossExcel").click({ force: true });
        await page.waitForTimeout(200);
        await continueBoss(page);
      }
      const unfinished = await page.evaluate(() => {
        const seen = window.__barelyDebug.getState().story.seen;
        return ["story_ai_3", "story_old_boss_3", "story_intern_2", "story_intern_3"].filter((id) => !seen[id]);
      });
      assert.deepEqual(unfinished, ["story_intern_3"], "只留工讀生第三章沒收尾");

      await page.evaluate(() => setGameCoins(110000));
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();

      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossStoryKicker").evaluate((el) => el.textContent), /工讀生 3\/3/);
      assert.match(await page.locator("#bossHint").innerText(), /退休前最後一封公文/);
      assert.equal(await page.locator("#epilogueModal").isVisible(), false, "收尾公文沒處理完不能進結局");

      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(
        await page.evaluate(() => Boolean(window.__barelyDebug.getState().story.seen.story_intern_3)),
        true,
        "收尾公文要把章節記進 story.seen",
      );
      await page.locator("#bossResult").press("Enter");

      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true, "收尾完要自動辦退休");
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.match(await page.locator("#epilogueStoryKicker").innerText(), /工讀生線/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working studio office, copy, and upgrades", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      const studioCopy = await page.evaluate(() => document.querySelector("#studioOpenStep").textContent.replace(/\s+/g, " "));
      assert.match(studioCopy, /點右上角沙發圖示/);

      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      const officeEarned = OFFICE_LEVELS[1].revenue + 200;
      await page.evaluate((earned) => { setGameCompany(4); setGameOffice(1, earned); setGameCoins(30000); window.__barelyDebug.closeCompanyRule(); }, officeEarned);
      await page.waitForTimeout(250);

      await page.locator("#officeButton").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#officeModal").isVisible(), true);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv1 極簡出租屋");
      assert.equal(await page.locator("#officeRetireDiscount").innerText(), "無");
      assert.match(await page.locator("#officeNextThemeDetail").innerText(), /鼠尾草綠牆/);
      assert.equal(await page.locator("#coffeeCost").innerText(), `-${money(COMPANY_DRINKS[4].cost)}`);
      assert.equal(await page.locator("#officeRetireTarget").innerText(), money(retireTargetAt(1)));
      assert.equal(await page.locator("#officeNextName").innerText(), "Lv2");
      assert.equal(await page.locator("#officeNextRetireTarget").innerText(), money(retireTargetAt(2)));
      assert.equal(await page.locator("#officeRetireSaving").innerText(), `（省下 ${money(retireTargetAt(1) - retireTargetAt(2))}）`);
      assert.match(await page.locator("#officeCondition").innerText(), /已達成 ✓/);
      assert.equal(await page.locator("#officeUpgrade").innerText(), `升級（花費 ${money(OFFICE_LEVELS[1].cost)}）`);
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), false);
      assert.equal(await page.locator("#officeMax").isVisible(), false);
      assert.equal(await page.locator("#officeNextBlockTitle").innerText(), "升級預覽");

      await page.locator("#officeUpgrade").click();
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv2 北歐植栽風");
      assert.equal(await page.locator("#officeRetireDiscount").innerText(), `-${money(OFFICE_LEVELS[1].retireDiscount)}`);
      assert.match(await page.locator("#officeNextThemeDetail").innerText(), /奶茶牆/);
      assert.equal(await page.locator("#coffeeCost").innerText(), `-${money(COMPANY_DRINKS[4].cost)}`);
      assert.equal(await page.locator("#officeRetireTarget").innerText(), money(retireTargetAt(2)));
      assert.equal(await page.locator("#officeNextRetireTarget").innerText(), money(retireTargetAt(3)));
      assert.equal(await page.locator("#officeCondition").innerText(), `解鎖條件：累計營業額 ${money(OFFICE_LEVELS[2].revenue)}（目前 ${money(officeEarned)}，還差 ${money(OFFICE_LEVELS[2].revenue - officeEarned)}）`);
      assert.match(await page.evaluate(() => document.querySelector("#phone").className), /office-level-2/);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().officeLevel), 2);
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), true);

      await page.evaluate(() => { setGameOffice(2, 20000); setGameCoins(60000); });
      await page.waitForTimeout(200);
      assert.match(await page.locator("#officeCondition").innerText(), /已達成 ✓/);
      await page.locator("#officeUpgrade").click();
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#officeRetireDiscount").innerText(), `-${money(OFFICE_LEVELS[2].retireDiscount)}`);
      assert.equal(await page.locator("#coffeeCost").innerText(), `-${money(COMPANY_DRINKS[4].cost)}`);
      assert.equal(await page.locator("#officeRetireTarget").innerText(), money(retireTargetAt(3)));
      assert.equal(await page.locator("#officeMax").isVisible(), true);
      assert.match(await page.locator("#officeMax").innerText(), /已達最高等級 Lv3/);
      assert.match(await page.locator("#officeMax").innerText(), new RegExp(`目前退休門檻 \\$${formatNumber(retireTargetAt(3))}`));
      assert.equal(await page.locator("#officeNextBlockTitle").innerText(), "退休效益");
      assert.equal(await page.locator("#officeFooter").isVisible(), false);
      assert.equal(await page.locator("#toast").innerText(), `辦公室升級：Lv3 ${OFFICE_LEVELS[2].name}，退休門檻 ${money(retireTargetAt(2))} ➔ ${money(retireTargetAt(3))}。`);
      await page.locator("#officeClose").click();
      await page.waitForTimeout(150);

      assert.equal(await page.locator("#reportButtonLabel").innerText(), "營運明細");
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#reportTitle").innerText(), "營運明細");
      assert.equal(await page.locator("#desktopReceiptTitle").innerText(), "營業收據");
      assert.equal(await page.locator("#desktopSidebar").getAttribute("aria-label"), "營運明細");
      const reportStats = await page.locator("#reportStats").innerText();
      assert.match(reportStats, /累計營收/);
      assert.match(reportStats, /圖鑑完成度/);
      assert.doesNotMatch(reportStats, /公文|已處理|來訪|離職/);
      assert.equal(await page.evaluate(() => { const el = document.querySelector("#reportStats .stat-card-collection"); const grid = el?.closest(".stats-grid"); return Boolean(el && grid && el.classList.contains("stat-card-wide") && el.getBoundingClientRect().width >= grid.getBoundingClientRect().width - 1); }), true, "圖鑑卡片跨滿整列");
      assert.match(await page.locator("#reportItems").innerText(), /杯/);
      await page.locator("#reportClose").click();

      await page.evaluate(() => {
        setGameCoins(0);
        setGameOffice(1, 0);
        window.__barelyDebug.enqueueBoss();
        window.__barelyDebug.openQueue();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      const hardReward = await page.locator("#bossHardReward").innerText();
      assert.match(hardReward, /\$[\d,]+/);
      assert.match(hardReward, /壓力 \+\d+/);
      assert.equal(await page.locator("#bossDodge").isVisible(), false, "一般事件無躲");
      const bossHintText = (await page.locator("#bossHint").isVisible())
        ? await page.locator("#bossHint").innerText()
        : "";
      assert.ok(
        bossHintText === "" || bossHintText === "選擇你的經營方向",
        `卡內提示只留第 1 章的立場灰字，實際是「${bossHintText}」`,
      );
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working company rules and stance events", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);

      const expectations = [
        [1, "B 公司 · 畫餅文創", "給年輕人舞台", "stage", "接受舞台"],
        [2, "C 公司 · 狼性新創", "擁抱變化", "pivot", "擁抱變化"],
        [3, "D 公司 · 家族實業", "老闆不會虧待你", "loyal", "相信明年"],
      ];
      for (const [company, title, motto, stance, stanceLabel] of expectations) {
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#whiteboardMotto").innerText(), motto);

        await page.evaluate((index) => window.__barelyDebug.openCompanyRule(index), company);
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
        assert.equal(await page.locator("#companyRuleTitle").innerText(), title);
        assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0, "規則頁只讀，不再提供立場選項");
        const sheetText = await page.locator("#companyRuleEffects").innerText();
        assert.match(sheetText, /職場法則.*信件中的抉擇/s);
        assert.ok(sheetText.indexOf("公司精神") > sheetText.indexOf("職場法則"), "公司精神排在職場法則之後");
        assert.ok(sheetText.indexOf("公司精神") < sheetText.indexOf("核心文化"), "公司精神在核心文化上方");
        assert.ok(sheetText.includes(motto), `公司精神要印白板上的 motto：${motto}`);
        assert.equal(await page.locator("#companyRuleConfirm").isVisible(), false);

        await page.locator("#companyRuleClose").click();
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), false);

        // 立場改由第 1 章投票決定：投票後規則頁顯示目前立場
        await page.evaluate((args) => window.__barelyDebug.setCompanyStances({ [args.company]: args.stance }), { company, stance });
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate((index) => window.__barelyDebug.getState().companyStances[index], company), stance);
        await page.evaluate((index) => window.__barelyDebug.openCompanyRule(index), company);
        await page.waitForTimeout(150);
        assert.match(await page.locator("#companyRuleEffects").innerText(), new RegExp(`${stanceLabel}`));
        await page.locator("#companyRuleClose").click();
        await page.waitForTimeout(120);

        await page.locator("#reportButton").click();
        await page.waitForTimeout(200);
        await page.locator("#reportClose").click();
        await page.waitForTimeout(120);

      }

      await page.evaluate(() => { setGameResignCount(4); setGameCompany(4); });
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "終於當老闆");
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleTitle").innerText(), "E 公司 · 自己的工作室");
      assert.equal(await page.locator("#companyRuleConfirm").isVisible(), false);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(150);

      // E 公司的經營方向只在第 1 章投完票後才有
      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "calm" }));
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作不是生活");

      // 守則頁的公司精神跟著老闆立場換（和圖鑑、白板同一份）
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(150);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /公司精神[\s\S]*工作不是生活/);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#deskRankTitle").innerText(), "創辦人", "稱號不隨立場分岔");
      assert.ok(
        await page.locator("#whiteboardMotto").evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
      );

      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "hustle" }));
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作就是生活");
      assert.equal(await page.locator("#deskRankTitle").innerText(), "創辦人", "稱號不隨立場分岔");

      assert.equal(await page.evaluate(() => window.__barelyDebug.rates().base), COMPANY_BASE_INCOME[4]);

      await page.evaluate(() => { setPressure(40); window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossSoftReward").innerText(), /壓力 [+-]?\d+/);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.match(await page.locator("#bossResultRows").innerText(), /壓力：/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working stance choices leave income and event rates flat", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      for (const [company, pair] of [[1, ["stage", "boundary"]], [2, ["pivot", "stable"]], [3, ["loyal", "leave"]]]) {
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(150);
        const snapshots = [];
        for (const stance of pair) {
          await page.evaluate((args) => window.__barelyDebug.setCompanyStances({ [args.company]: args.stance }), { company, stance });
          await page.waitForTimeout(150);
          await page.waitForTimeout(150);
          const rates = await page.evaluate(() => window.__barelyDebug.rates());
          snapshots.push({ stance, ...rates });
        }
        assert.equal(snapshots[0].base, snapshots[1].base, `${company} 公司：立場不再改變基礎收入`);
        assert.equal(snapshots[0].coinRate, snapshots[1].coinRate, `${company} 公司：立場不再改變實際收入`);
        assert.equal(snapshots[0].eventCoefficient, snapshots[1].eventCoefficient, `${company} 公司：立場不再改變事件係數`);
      }
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working event rewards scale with company, pressure and the chapter bonus", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        window.setGameCompany(1);
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setProgress(0.2);
        window.__barelyDebug.setPressure(0);
      });
      await page.waitForTimeout(200);

      const openChapter = async () => {
        await page.evaluate(() => {
          window.__barelyDebug.setProgress(0.3);
          window.__barelyDebug.setBossQueue([]);
          window.__barelyDebug.enqueueBoss();
          window.__barelyDebug.openQueue("mail");
        });
        await page.waitForTimeout(250);
        const label = await page.locator("#bossHardReward").innerText();
        const money = Number(/([\d,]+)/.exec(label.replace(/,/g, ""))[1]);
        const rates = await page.evaluate(() => window.__barelyDebug.getStoryMechanics());
        return { label, money, rates };
      };

      const base = COMPANY_BASE_INCOME[1];
      const coefficient = EVENT_COEFFICIENTS[1];
      const chapterValue = 60;
      const calm = await openChapter();
      assert.equal(calm.rates.eventRewardMultiplier, base * coefficient, "壓力 0 時事件倍率 = 基礎收入 × 事件係數");
      assert.equal(
        calm.money,
        Math.round(chapterValue * base * coefficient * STORY_EVENT_REWARD_MULTIPLIER),
        "主線章節的 m 走同一條公式並乘上章節加碼",
      );

      // 放回佇列不算處理過，同一張卡會再抽到，可以直接比壓力前後
      await page.locator("#bossClose").click({ force: true });
      await page.waitForTimeout(250);
      await page.evaluate(() => window.__barelyDebug.setPressure(95));
      const hot = await openChapter();
      assert.equal(
        hot.rates.eventRewardMultiplier,
        Math.round(hot.rates.baseIncomePerSecond * hot.rates.eventCoefficient * 0.75 * 1e6) / 1e6,
        "壓力 95% 時事件倍率打 0.75 折",
      );
      assert.equal(
        hot.money,
        Math.round(chapterValue * base * coefficient * 0.75 * STORY_EVENT_REWARD_MULTIPLIER),
        "壓力上來後回同一封信的錢變少",
      );
      assert.ok(hot.money < calm.money, "壓力越高，事件獎勵越低");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working old save keeps the stance from a chapter-one vote", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    try {
      // 舊存檔：第 1 章投過票，但 companyStances 是空的（A 有立場票之前存下的）
      await context.addInitScript(() => {
        if (!sessionStorage.getItem("barely-vote-seeded")) {
          localStorage.setItem("barely-working.save.v2", JSON.stringify({
            companyIndex: 1,
            resignCount: 1,
            coins: 100,
            messenger: { votes: { 0: "fix", 1: "boundary" } },
          }));
          sessionStorage.setItem("barely-vote-seeded", "1");
        }
      });
      await page.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
      await page.waitForTimeout(400);
      await page.locator("#startButton").click();
      await page.waitForTimeout(400);

      await page.evaluate(() => window.__barelyDebug.openCompanyRule(0));
      await page.waitForTimeout(150);
      const sheet = await page.locator("#companyRuleEffects").innerText();
      assert.match(sheet, /目前立場\s*撐住大家庭/, sheet);
      assert.match(sheet, /立場累積\s*保守 1｜反抗 1/, sheet);
      assert.doesNotMatch(sheet, /還沒投/);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(100);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working company rules ride in the first chapter mail", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await context.addInitScript(() => {
        if (!sessionStorage.getItem("barely-rule-seeded")) {
          localStorage.setItem("barely-working.save.v2", JSON.stringify({
            companyIndex: 3,
            resignCount: 3,
            coins: 100,
          }));
          sessionStorage.setItem("barely-rule-seeded", "1");
        }
      });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.locator("#startButton").click();
      await page.waitForTimeout(900);

      // 報到不再跳規則 alert：規則改由第 1 章那封信送達
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false, "報到不跳 alert");
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "老闆不會虧待你");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);

      const openFirstMail = async (index) => {
        const desc = await page.evaluate((value) => {
          setGameCompany(value);
          window.__barelyDebug.setProgress(0.3);
          window.__barelyDebug.setBossQueue([]);
          window.__barelyDebug.enqueueBoss();
          window.__barelyDebug.openQueue("mail");
          const text = document.querySelector("#bossDesc").textContent;
          document.querySelector("#bossClose").click();
          return text;
        }, index);
        await page.waitForTimeout(250);
        return desc;
      };

      for (const index of [0, 3]) {
        const hint = await page.evaluate(async (value) => {
          setGameCompany(value);
          window.__barelyDebug.setProgress(0.3);
          window.__barelyDebug.setBossQueue([]);
          window.__barelyDebug.enqueueBoss();
          window.__barelyDebug.openQueue("mail");
          const snapshot = {
            desc: document.querySelector("#bossDesc").textContent,
            hint: document.querySelector("#bossHint").hidden ? "" : document.querySelector("#bossHint").textContent,
          };
          document.querySelector("#bossClose").click();
          return snapshot;
        }, index);
        await page.waitForTimeout(250);
        assert.doesNotMatch(hint.desc, /公司守則/, "第 1 章不再夾帶公司守則");
        assert.equal(hint.hint, "選擇你在公司的立場", "A–D 的灰字講立場");
      }
      const studioHint = await page.evaluate(() => {
        setGameCompany(4);
        window.__barelyDebug.setProgress(0.3);
        window.__barelyDebug.setBossQueue([]);
        window.__barelyDebug.enqueueBoss();
        window.__barelyDebug.openQueue("mail");
        const snapshot = {
          desc: document.querySelector("#bossDesc").textContent,
          hint: document.querySelector("#bossHint").hidden ? "" : document.querySelector("#bossHint").textContent,
        };
        document.querySelector("#bossClose").click();
        return snapshot;
      });
      await page.waitForTimeout(250);
      assert.doesNotMatch(studioHint.desc, /公司守則/, "E 的第 1 章也不附公司守則");
      assert.equal(studioHint.hint, "選擇你的經營方向", "E 的灰字講經營方向");

      // 規則頁從生存明細打開，A 也有
      for (const index of [0, 3]) {
        await page.evaluate((value) => setGameCompany(value), index);
        await page.waitForTimeout(150);
        await page.locator("#reportButton").click();
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#reportRuleButton").isVisible(), true, "每家公司都有公司規則");
        await page.locator("#reportRuleButton").click();
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#reportModal").isVisible(), false);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
        assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
        const text = await page.locator("#companyRuleEffects").innerText();
        assert.match(text, /職場法則/);
        assert.match(text, /存滿目標金額即可過關/);
        assert.match(text, /越接近 100% 掉得越慢/);
        assert.match(text, /核心文化/);
        assert.match(text, /這家公司的回覆/);
        assert.match(text, /郵件 \d+ 封・訊息 \d+ 則/);
        await page.locator("#companyRuleClose").click();
        await page.waitForTimeout(100);
      }

      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.locator("#startButton").click();
      await page.waitForTimeout(900);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false, "重進也不跳 alert");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working collection company card opens the company detail", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());
      await page.waitForTimeout(150);

      // 白板只留公司名與紅字 motto，且不撞出口牌、不壓海報
      const board = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect();
        const boardRect = rect(".whiteboard");
        return {
          motto: document.querySelector("#whiteboardMotto")?.textContent,
          color: getComputedStyle(document.querySelector("#whiteboardMotto")).color,
          fontSize: getComputedStyle(document.querySelector("#whiteboardMotto")).fontSize,
          boardRight: Math.round(boardRect.right),
          boardBottom: Math.round(boardRect.bottom),
          exitLeft: Math.round(rect(".exit-sign").left),
          posterTop: Math.round(rect(".poster").top),
        };
      });
      assert.equal(board.motto, "我們是大家庭");
      assert.equal(board.color, "rgb(185, 28, 28)", "motto 用紅字");
      assert.ok(parseFloat(board.fontSize) >= 14, `motto 要放大，實際 ${board.fontSize}`);
      assert.ok(board.boardRight < board.exitLeft, "白板不撞出口牌");
      assert.ok(board.boardBottom < board.posterTop, "白板不壓海報");

      // 圖鑑：點公司卡片開公司詳情，只講公司精神與核心文化，不再借用守則頁
      await page.locator("#collectionButton").click();
      await page.waitForTimeout(250);
      await page.locator("#collectionTabCompanies").click();
      await page.waitForTimeout(150);
      await page.locator('.collection-card[data-company-index="0"]').click();
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#collectionDetailModal").isVisible(), true, "公司卡開詳情彈窗");
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false, "不再共用守則頁");
      assert.equal(await page.locator("#collectionModal").isVisible(), true, "圖鑑留在後面");
      assert.equal(await page.locator("#collectionDetailTitle").innerText(), "A 公司 · 勉強科技");
      const detail = await page.locator("#collectionDetailBody").innerText();
      assert.match(detail, /公司精神[\s\S]*我們是大家庭/);
      assert.match(detail, /核心文化[\s\S]*家人般的無私奉獻/);
      assert.doesNotMatch(detail, /職場法則|目前立場/, "職場法則與立場留在守則頁");
      await page.locator("#collectionDetailClose").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#collectionDetailModal").isVisible(), false);
      assert.equal(await page.locator("#collectionModal").isVisible(), true, "關掉詳情回到圖鑑");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working mail and messages count on separate chips", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(
      browser,
      baseUrl,
      { width: 390, height: 844 },
      { isMobile: true, hasTouch: true },
    );
    try {
      await page.locator("#startButton").tap();
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());
      // A 公司的新人須知是郵件：送達後只加郵件計數，訊息仍是 0
      await page.waitForTimeout(5600);
      const mailOnly = await page.evaluate(() => ({
        mail: document.querySelector("#mailQueueCount").textContent,
        chat: document.querySelector("#messageQueueCount").textContent,
        chatDisabled: document.querySelector("#messageQueueButton").disabled,
      }));
      assert.ok(Number(mailOnly.mail.split("/")[0]) >= 1, "新人須知算郵件");
      assert.equal(mailOnly.chat, "0/5");
      assert.equal(mailOnly.chatDisabled, true);

      // 第 1 章開場就寄：郵件 chip 再多一封，訊息仍是 0
      await page.evaluate(() => window.__barelyDebug.enqueueBoss());
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => document.querySelector("#mailQueueCount").textContent), "2/5");
      assert.equal(await page.evaluate(() => document.querySelector("#messageQueueCount").textContent), "0/5");
      assert.equal(await page.evaluate(() => document.querySelector("#messageQueueButton").disabled), true);

      // 郵件 chip 開的是公文卡，主旨不能空白（訊息卡會把標題藏起來）
      await page.locator("#mailQueueButton").tap();
      await page.waitForTimeout(300);
      const mailCard = await page.evaluate(() => ({
        title: document.querySelector("#bossTitle").textContent,
        titleHidden: document.querySelector("#bossTitle").hidden,
        time: document.querySelector("#bossTime").textContent,
      }));
      assert.ok(mailCard.title.length > 0, "郵件卡有主旨");
      assert.equal(mailCard.titleHidden, false);
      assert.match(mailCard.time, /^待處理 \d+\/\d+$/);

      // 回一封郵件後，公司規則頁的「這家公司的回覆」按公司累計，郵件 +1、訊息不動
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);

      // 主線信還在佇列時下一封才是聊天：訊息 chip 自己算一份
      await page.evaluate(() => window.__barelyDebug.enqueueBoss());
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => document.querySelector("#messageQueueCount").textContent), "1/5");
      assert.equal(await page.evaluate(() => document.querySelector("#messageQueueButton").disabled), false);
      await page.locator("#messageQueueButton").tap();
      await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => document.querySelector("#messengerChannel").textContent.trim()), "💬 #勉強生存頻道");
      assert.equal(await page.evaluate(() => document.querySelector("#bossTime").textContent), "待處理 1/1");
      await page.locator("#bossClose").tap();
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(0));
      await page.waitForTimeout(150);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /郵件 1 封・訊息 0 則/);
      await page.locator("#companyRuleClose").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working touch disables detail tooltip", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(
      browser,
      baseUrl,
      { width: 390, height: 844 },
      { isMobile: true, hasTouch: true },
    );
    await page.locator("#startButton").tap();
    await page.waitForTimeout(300);
    await page.evaluate(() => setGameTime("2026-12-10T04:00:00Z"));
    assert.equal(await page.locator("#rankChip").count(), 0);
    await page.locator("#mailQueueButton").tap({ force: true });
    await page.waitForTimeout(150);
    assert.equal(await page.locator("#detailTooltip").isVisible(), false);
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});


test("barely-working stance events recur after the intro", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(2);
      });
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(2));
      await page.locator("#companyRuleClose").click();

      const readCard = () => page.evaluate(() => [
        document.querySelector("#bossTitle")?.textContent || "",
        document.querySelector("#bossSoftAction")?.textContent || "",
        document.querySelector("#bossDesc")?.textContent || "",
      ].join("｜"));
      const titles = [];
      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      titles.push(await readCard());
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);

      for (let draw = 0; draw < 6; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
        titles.push(await readCard());
        await page.locator("#bossSoftAction").click({ force: true });
        await page.waitForTimeout(200);
        await continueBoss(page);
      }
      assert.ok(new Set(titles).size >= 3, titles.join(" | "));
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working late studio events join the boss pool", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      const pacing = await page.evaluate(() => window.__barelyDebug.getPacingReport());
      assert.equal(pacing.companies.length, 1);
      assert.equal(pacing.companies[0].companyIndex, 0);
      assert.ok(pacing.totalSeconds >= 0);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameResignCount(4);
        setGameCompany(4);
        setGameOffice(1, 0);
        setGameCoins(142500);
      });
      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "calm" }));
      await page.waitForTimeout(150);
      const calmNotes = [
        "準時\n下班\n別加班",
        "公司\n沒倒\n就算贏",
        "有事\n明天\n再說吧",
        "開會\n取消\n去吃飯",
        "別問\n進度\n先喝水",
        "下午\n請喝\n星巴克",
        "下班\n嚴禁\n傳訊息",
      ];
      const calmNote = await page.evaluate(() => document.querySelector("#posterNote").textContent);
      assert.ok(calmNotes.includes(calmNote), calmNote);
      const calmPool = await page.evaluate(() => window.__barelyDebug.getFinalBossPool());
      const calmTitles = calmPool.map((event) => event.title);
      assert.equal(calmPool.length, 33);
      assert.ok(calmPool.some((event) => event.id === "resignation"));
      assert.ok(calmPool.some((event) => event.id === "g_late_01"));
      assert.ok(calmPool.some((event) => event.id === "g_milestone_01"));
      assert.ok(calmPool.some((event) => event.id === "g_biz_01"));
      assert.ok(calmPool.some((event) => event.id === "g_calm_05"));
      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.ok((await page.locator("#bossTitle").innerText()).length > 0);
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);
      assert.ok(calmTitles.includes("同業要收購，要你留任三年員工"));
      await page.addInitScript(() => {
        if (!sessionStorage.getItem("barely-hustle-seeded")) {
          const key = "barely-working.save.v2";
          const save = JSON.parse(localStorage.getItem(key) || "{}");
          save.companyStances = { ...(save.companyStances || {}), 4: "hustle" };
          localStorage.setItem(key, JSON.stringify(save));
          sessionStorage.setItem("barely-hustle-seeded", "1");
        }
      });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      const hustleNotes = [
        "開會\n記得\n畫大餅",
        "預算\n還能\n再砍半",
        "加班\n當作\n做功德",
        "能者\n多勞",
        "案子\n進度\n到哪",
        "下午\n請喝\n十元麥香",
        "半夜\n@所有人",
      ];
      const hustleNote = await page.evaluate(() => document.querySelector("#posterNote").textContent);
      assert.ok(hustleNotes.includes(hustleNote), hustleNote);
      const hustlePool = await page.evaluate(() => window.__barelyDebug.getFinalBossPool());
      const hustleTitlesAllowed = hustlePool.map((event) => event.title);
      assert.equal(hustlePool.length, 33);
      assert.ok(hustlePool.some((event) => event.id === "resignation"));
      assert.ok(hustlePool.some((event) => event.id === "g_hustle_05"));
      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.ok((await page.locator("#bossTitle").innerText()).length > 0);
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working replay never shows second-run content", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => {
      // 舊存檔帶著已移除的欄位也不該再觸發任何第二輪內容。
      localStorage.setItem("barely-working.meta.v1", JSON.stringify({
        runsCompleted: 1,
        endingsSeen: { "舊結局": true },
        secondRunBossSeen: { run2_parrot: true },
        lastRunStory: { old_boss: "refuse" },
      }));
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("favicon")) errors.push(message.text());
    });
    await page.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameCompany(0);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      const firstTitle = await page.locator("#bossTitle").innerText();
      assert.ok(firstTitle.length > 0, firstTitle);
      assert.doesNotMatch(firstTitle, /第二輪|上一輪/);
      assert.doesNotMatch(await page.locator("#bossDesc").innerText(), /第二輪|上一輪/);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getSecondRunBossPool), undefined);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameOffice(3, 200000);
        setGameCoins(110000);
        window.__barelyDebug.setCompanyStances({ 4: "calm" });
      });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.doesNotMatch(await page.locator("#epilogueStoryText").innerText(), /第二輪/);
      const meta = await page.evaluate(() => window.__barelyDebug.getMeta());
      // 重玩保留：runsCompleted 純統計 +1，結局收藏保留舊的並新增這次的。
      assert.equal(meta.runsCompleted, 2);
      assert.equal(meta.endingsSeen["舊結局"], true);
      assert.ok(Object.keys(meta.endingsSeen).length >= 2);
      assert.equal(meta.secondRunBossSeen, undefined);
      assert.equal(meta.lastRunStory, undefined);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working final retirement decision changes the ending", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameResignCount(4);
        setGameOffice(3, 200000);
        setGameCoins(110000);
        window.__barelyDebug.setCompanyStances({ 4: "calm" });
      });
      await page.waitForTimeout(250);
      if (await page.locator("#companyRuleModal").isVisible()) {
        await page.locator("#companyRuleClose").click();
        await page.waitForTimeout(100);
      }
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#finalDecision").isVisible(), true);
      assert.equal(await page.locator('#finalDecisionOptions [data-final-outcome="keep"]').getAttribute("aria-pressed"), "true");
      await page.locator('#finalDecisionOptions [data-final-outcome="partner"]').click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator('#finalDecisionOptions [data-final-outcome="partner"]').getAttribute("aria-pressed"), "true");
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.equal(await page.locator("#epilogueStats .epilogue-title-name").innerText(), "共同經營");
      assert.match(await page.locator("#epilogueCodaKicker").innerText(), /合夥人/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working retirement epilogue precedes certificate", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameResignCount(4);
        setGameOffice(3, 200000);
        setGameCoins(420000);
        window.__barelyDebug.setStartingCapital(6400);
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "pivot", 3: "loyal", 4: "calm" });
      });
      await page.waitForTimeout(200);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.__barelyDebug.rates().base), COMPANY_BASE_INCOME[4]);
      await page.locator("#reportClose").click();
      await page.waitForTimeout(100);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#retireConfirmModal").isVisible(), true);
      assert.equal(await page.locator("#retireConfirmCoins").innerText(), "$420,000");
      assert.equal(await page.locator("#retireConfirmTarget").innerText(), money(retireTargetAt(3)));
      assert.equal(await page.locator("#retireConfirmStartup").innerText(), "$6,400");
      assert.match(await page.locator("#retireConfirmSummary").innerText(), /目前總資產（含創業金）：\$420,000/);
      assert.doesNotMatch(await page.locator("#retireConfirmSummary").innerText(), /退休總額/);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#retireConfirmModal").isVisible(), false);
      assert.equal(await page.locator("#epilogueModal").isVisible(), false);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(150);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.equal(await page.locator("#epilogueTitle").innerText(), "職涯尾聲");
      assert.match(await page.locator(".epilogue-kicker").innerText(), /職涯最終章：正式退休/);
      assert.doesNotMatch(await page.locator("#epilogueModal").innerText(), /[🎉💰]/u);
      assert.match(await page.locator("#epilogueLead").innerText(), /晚上七點會關燈/);
      assert.match(await page.locator("#epilogueAmount").innerText(), /NT\$ 42\d,\d{3}/);
      assert.equal(await page.locator("#epilogueBreakdown").isVisible(), true);
      assert.match(await page.locator("#epilogueBreakdown").innerText(), /^創業金 \$6,400 ＋ 工作室淨賺 \$[\d,]+$/);
      assert.equal(await page.locator("#epilogueStats .epilogue-stat").count(), 7);
      assert.doesNotMatch(await page.locator("#epilogueStats").innerText(), /職涯稱號|經營風格|特殊成就/);
      assert.match(await page.locator("#epilogueStats").innerText(), /退休結局/);
      assert.equal(await page.locator("#epilogueStats .epilogue-title-name").innerText(), "體制內模範生");
      assert.equal(await page.locator("#epilogueStats .epilogue-title-reason").innerText(), "保守 4 | 反抗 0");
      assert.match(await page.locator("#epilogueStats").innerText(), /Lv3/);
      assert.match(await page.locator("#epilogueStats").innerText(), /員工來訪/);
      assert.doesNotMatch(await page.locator("#epilogueStats").innerText(), /顧客來訪|喝過飲品/);
      assert.equal(await page.locator("#epilogueStats .epilogue-stat-empty strong").innerText(), "你沒有喝任何飲品");
      assert.equal(await page.locator("#epilogueQuote").innerText(), "恭喜，你成功把老闆的畫餅，消化成了自己的信仰。");
      assert.equal(await page.locator("#epilogueCoda").isVisible(), true);
      assert.match(await page.locator("#epilogueCodaKicker").innerText(), /掃地阿姨/);
      assert.match(await page.locator("#epilogueCodaText").innerText(), /影印機的退休證明/);
      const meta = await page.evaluate(() => window.__barelyDebug.getMeta());
      assert.equal(meta.runsCompleted, 1);
      assert.equal(await page.locator("#epilogueRestartButton").count(), 0);
      await page.locator("#epilogueCertificateButton").click();
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#epilogueModal").isVisible(), false);
      assert.equal(await page.locator("#resignModal").isVisible(), true);
      assert.match(await page.locator("#certificateNote").innerText(), /已為你蓋好章/);
      assert.doesNotMatch(await page.locator("#certificateNote").innerText(), /這次不是離職，是畢業/);
      assert.equal(await page.locator("#certificateCanvas").getAttribute("aria-label"), "退休證明");
      assert.equal(await page.locator("#certificatePreview").getAttribute("tabindex"), "0");
      assert.equal(await page.locator("#certificateScrollHint").isVisible(), true);
      assert.equal(await page.locator("#downloadCertificate").isVisible(), true);

      const zoomButton = page.locator("#certificateZoomButton");
      assert.equal(await zoomButton.innerText(), "放大檢視");
      await zoomButton.click();
      await page.waitForTimeout(100);
      assert.match(await page.locator("#certificatePreview").getAttribute("class"), /is-zoomed/);
      assert.equal(await zoomButton.innerText(), "縮小檢視");
      assert.equal(await zoomButton.getAttribute("aria-pressed"), "true");
      const zoomWidths = await page.evaluate(() => ({
        canvas: document.querySelector("#certificateCanvas").getBoundingClientRect().width,
        preview: document.querySelector("#certificatePreview").clientWidth,
      }));
      assert.ok(zoomWidths.canvas > zoomWidths.preview * 1.5);
      await zoomButton.click();
      await page.waitForTimeout(100);
      assert.doesNotMatch(await page.locator("#certificatePreview").getAttribute("class"), /is-zoomed/);
      assert.equal(await zoomButton.innerText(), "放大檢視");
      assert.equal(await zoomButton.getAttribute("aria-pressed"), "false");
      await page.setViewportSize({ width: 900, height: 900 });
      await page.waitForTimeout(100);
      assert.equal(await zoomButton.isVisible(), false);
      assert.equal(await page.locator("#certificateScrollHint").isVisible(), true);
      assert.equal(
        await page.locator(".certificate-preview-tools").evaluate((element) => getComputedStyle(element).display),
        "flex",
      );
      await page.locator("#rehireButton").click();
      await page.waitForTimeout(500);
      const persistedMeta = await page.evaluate(() => window.__barelyDebug.getMeta());
      assert.equal(persistedMeta.runsCompleted, 1);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working founder choice defaults to majority and can flip the 2:2 tie", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameResignCount(4);
        setGameOffice(3, 200000);
        setGameCoins(420000);
        window.__barelyDebug.setStartingCapital(6400);
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "pivot", 3: "leave", 4: "hustle" });
      });
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().companyStances[4]), "hustle");
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(150);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.equal(await page.locator("#epilogueStats .epilogue-title-name").innerText(), "精緻利己主義者");
      assert.equal(await page.locator("#epilogueStats .epilogue-title-reason").innerText(), "保守 2 | 反抗 2");
      assert.equal(await page.locator("#epilogueQuote").innerText(), "看起來很敢，其實每一步都在計算怎麼全身而退。");
      assert.match(await page.locator("#epilogueLead").innerText(), /營業額漂亮/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working retirement title gallery unlocks recorded endings", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 899, height: 900 } });
    await context.addInitScript(() => {
      localStorage.setItem("barely-working.meta.v1", JSON.stringify({
        runsCompleted: 2,
        endingsSeen: { "體制內模範生": true, "職場整頓大師": true },
      }));
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("favicon")) errors.push(message.text());
    });
    await page.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.locator("#collectionButton").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#collectionEndingTabCount").innerText(), "2/7");
      assert.match(await page.locator("#collectionProgress").innerText(), /退休 2 \/ 7/);
      await page.locator("#collectionTabEndings").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#collectionEndingGrid .collection-card").count(), 7);
      assert.equal(await page.locator("#collectionEndingGrid .ending-card").count(), 2);
      assert.equal(await page.locator("#collectionEndingGrid .locked").count(), 5);
      assert.equal(await page.locator("#collectionEndingGrid .ending-card-icon svg").count(), 2);
      assert.match(await page.locator("#collectionEndingGrid").innerText(), /體制內模範生/);
      assert.match(await page.locator("#collectionEndingGrid").innerText(), /職場整頓大師/);
      assert.doesNotMatch(await page.locator("#collectionEndingGrid").innerText(), /B～E 全選保守/);
      await page.locator("#collectionEndingGrid .ending-card").first().click();
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#collectionDetailModal").isVisible(), true);
      assert.match(await page.locator("#collectionDetailBody").innerText(), /B～E 全選保守/);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#collectionDetailModal").isVisible(), false);
      assert.equal(await page.locator("#collectionModal").isVisible(), true);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working desktop operations layout", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 1440, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);

      assert.equal(await page.locator("#desktopSidebar").isVisible(), true);
      const layout = await page.evaluate(() => {
        const phone = document.querySelector(".phone").getBoundingClientRect();
        const sidebar = document.querySelector("#desktopSidebar").getBoundingClientRect();
        const stage = document.querySelector("#stage").getBoundingClientRect();
        const coffee = document.querySelector("#coffeeButton").getBoundingClientRect();
        return {
          phoneWidth: phone.width,
          phoneBottom: phone.bottom,
          sidebarWidth: sidebar.width,
          sidebarHeight: sidebar.height,
          sidebarBottom: sidebar.bottom,
          stageWidth: stage.width,
          stageHeight: stage.height,
          coffeeWidth: coffee.width,
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          overflowY: document.documentElement.scrollHeight - document.documentElement.clientHeight,
        };
      });
      assert.ok(layout.sidebarWidth >= 330);
      assert.ok(layout.stageWidth > layout.sidebarWidth);
      assert.ok(layout.stageWidth < 800);
      assert.ok(layout.coffeeWidth <= layout.stageWidth);
      assert.ok(layout.sidebarHeight > layout.stageHeight + 50);
      assert.ok(Math.abs(layout.sidebarBottom - layout.phoneBottom) <= 2);
      assert.equal(layout.overflowX, 0);
      assert.equal(layout.overflowY, 0);

      await page.evaluate(() => {
        setGameTime("2026-12-15T01:00:00Z");
        setGameCompany(4);
        setGameOffice(3, 200000);
        setGameCoins(250000);
        setGameResignCount(9);
      });
      await page.waitForTimeout(300);

      await page.evaluate(() => setPressure(80));
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#pressureText").innerText(), "80%");
      await page.evaluate(() => setPressure(0));
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#pressureText").innerText(), "0%");
      assert.match(await page.locator("#desktopReportStats").innerText(), /累計營收/);
      assert.equal(await page.locator("#walletLabel").innerText(), "營運資金");
      assert.equal(await page.locator("#desktopReportDayNote").count(), 0, "桌面明細也不再列出收入來源與事件計算");
      assert.equal(await page.locator("#desktopMakeReceiptButton").isVisible(), true);
      assert.equal(await page.locator("#desktopReceiptImage").isVisible(), false);
      assert.equal(await page.locator("#reportButton").isVisible(), false);

      // 桌機的明細固定在右欄，桌上的紙只當裝飾，不再開彈窗
      assert.equal(await page.locator("#deskReportButton").getAttribute("tabindex"), "-1");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#deskReportButton")).pointerEvents), "none");
      await page.locator("#deskReportButton").click({ force: true });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportModal").isVisible(), false);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }

    const mobile = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await mobile.page.locator("#startButton").click();
      await mobile.page.waitForTimeout(200);
      assert.equal(await mobile.page.locator("#desktopSidebar").isVisible(), false);
      // 手機仍然可以從桌上的紙開明細
      await mobile.page.locator("#deskReportButton").click({ force: true });
      await mobile.page.waitForTimeout(150);
      assert.equal(await mobile.page.locator("#reportModal").isVisible(), true);
      await mobile.page.locator("#reportClose").click();
      assert.deepEqual(mobile.errors, []);
    } finally {
      await mobile.context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working desktop has no global shortcuts and hover details", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 1440, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        setGameTime("2026-12-15T01:00:00Z");
        setGameCompany(4);
        setGameOffice(3, 200000);
        setGameCoins(250000);
        setGameResignCount(9);
        setPressure(50);
      });
      await page.waitForTimeout(250);

      const stateBeforeShortcuts = await page.evaluate(() => window.__barelyDebug.getState());
      for (const key of ["Space", "c", "r", "g", "o", "m", "1", "2"]) {
        await page.keyboard.press(key);
      }
      await page.waitForTimeout(150);
      const stateAfterShortcuts = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(stateAfterShortcuts.today.coffees, stateBeforeShortcuts.today.coffees);
      assert.equal(stateAfterShortcuts.coins, stateBeforeShortcuts.coins);
      assert.equal(stateAfterShortcuts.muted, stateBeforeShortcuts.muted);
      assert.equal(await page.locator("#reportModal").isVisible(), false);
      assert.equal(await page.locator("#collectionModal").isVisible(), false);
      assert.equal(await page.locator("#officeModal").isVisible(), false);
      assert.equal(await page.locator("#coffeeButton").getAttribute("aria-keyshortcuts"), null);
      assert.equal(await page.locator("#reportButton").getAttribute("aria-keyshortcuts"), null);

      assert.equal(await page.locator("#rankChip").count(), 0);

      assert.equal(await page.locator("#todayChip").count(), 0);

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working 900px desktop breakpoint", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 900, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);

      const layout = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        const sidebar = rect("#desktopSidebar");
        const stage = rect("#stage");
        return {
          sidebarWidth: sidebar.width,
          stageWidth: stage.width,
          signWidth: rect("#sign").width,
          hudWidth: rect(".hud").width,
          phoneWidth: rect("#phone").width,
          controlsColumns: getComputedStyle(document.querySelector(".controls")).gridTemplateColumns.split(" ").length,
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      assert.equal(await page.locator("#desktopSidebar").isVisible(), true);
      assert.equal(await page.locator("#desktopMakeReceiptButton").isVisible(), true);
      assert.equal(await page.locator("#desktopReceiptImage").isVisible(), false);
      assert.equal(await page.locator("#reportButton").isVisible(), false);
      assert.ok(layout.phoneWidth <= 1200);
      assert.ok(layout.sidebarWidth >= 320);
      assert.ok(layout.stageWidth > layout.sidebarWidth);
      assert.ok(layout.signWidth > 800);
      assert.ok(layout.hudWidth > 800);
      assert.equal(layout.controlsColumns, 1);
      assert.equal(layout.overflowX, 0);

      const stageLayers = await page.evaluate(() => {
        const zIndex = (selector) => {
          const element = document.querySelector(selector);
          return element ? Number(getComputedStyle(element).zIndex) : null;
        };
        return { coins: zIndex(".coin-layer"), employee: zIndex(".employee-bubble"), customer: zIndex(".customer-layer") };
      });
      assert.notEqual(stageLayers.coins, null, "金幣層要存在");
      assert.notEqual(stageLayers.employee, null);

      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.equal(await page.locator("#detailTooltip").isVisible(), false, "boss choices should not open the detail tooltip over the event card");
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);

      await page.waitForFunction(
        () => Boolean(document.querySelector("#desktopReportStats .stat-card-collection")),
        null,
        { timeout: 3000 },
      );
      const statsCards = await page.evaluate(() => {
        const card = document.querySelector("#desktopReportStats .stat-card-collection");
        const grid = card.closest(".stats-grid");
        const leave = document.querySelector("#desktopReportStats .stat-card-leave");
        return {
          label: card.querySelector(".stat-label").innerText,
          percent: card.querySelector(".stat-value").innerText.trim(),
          fraction: card.querySelector(".stat-fraction").innerText.replace(/\s+/g, " ").trim(),
          isWide: card.classList.contains("stat-card-wide")
            && card.getBoundingClientRect().width >= grid.getBoundingClientRect().width - 1,
          noOverflow: card.scrollWidth <= card.clientWidth + 1,
          leaveLabel: leave?.querySelector(".stat-label").innerText ?? null,
          leaveValue: leave ? leave.querySelector(".stat-value").innerText.replace(/\s+/g, " ").trim() : null,
        };
      });
      assert.equal(statsCards.label, "圖鑑完成度");
      assert.match(statsCards.percent, /^\d+%$/);
      assert.match(statsCards.fraction, /^\d+ \/ \d+$/);
      assert.equal(statsCards.isWide, true, "圖鑑卡片跨滿整列");
      assert.ok(statsCards.noOverflow);
      assert.equal(statsCards.leaveLabel, "辭退老闆");
      assert.match(statsCards.leaveValue, /^\d+次$/);

      // 桌機點桌上的紙不開明細，資料只在右欄那一份
      await page.locator("#deskReportButton").click({ force: true });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportModal").isVisible(), false);

      await page.locator("#desktopMakeReceiptButton").click();
      await page.waitForTimeout(600);
      assert.equal(await page.locator("#desktopReceiptImage").isVisible(), true);
      assert.equal(await page.locator("#desktopDownloadReceipt").isVisible(), true);
      const receiptFooter = await page.evaluate(() => {
        const sidebar = document.querySelector("#desktopSidebar").getBoundingClientRect();
        const download = document.querySelector("#desktopDownloadReceipt").getBoundingClientRect();
        return { sidebarBottom: sidebar.bottom, downloadBottom: download.bottom };
      });
      assert.ok(receiptFooter.downloadBottom <= receiptFooter.sidebarBottom + 1, "desktop receipt download should stay inside the sidebar");
      assert.equal(await page.locator("#reportModal").isVisible(), false);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working short desktop keeps calendar clear of nameplate", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    for (const viewport of [{ width: 1200, height: 600 }, { width: 900, height: 600 }]) {
      const { context, page, errors } = await openPage(browser, baseUrl, viewport);
      try {
        await page.locator("#startButton").click();
        await page.waitForTimeout(200);
        const spacing = await page.evaluate(() => {
          const calendar = document.querySelector(".desk-calendar").getBoundingClientRect();
          const nameplate = document.querySelector(".desk-nameplate").getBoundingClientRect();
          return { gap: nameplate.top - calendar.bottom };
        });
        assert.ok(spacing.gap >= 4, `calendar and nameplate should not overlap (gap ${spacing.gap})`);
        const receipt = await page.evaluate(() => {
          const sidebar = document.querySelector("#desktopSidebar").getBoundingClientRect();
          const button = document.querySelector("#desktopMakeReceiptButton").getBoundingClientRect();
          return { sidebarTop: sidebar.top, sidebarBottom: sidebar.bottom, buttonTop: button.top, buttonBottom: button.bottom };
        });
        assert.ok(receipt.buttonTop >= receipt.sidebarTop && receipt.buttonBottom <= receipt.sidebarBottom, "short desktop should surface the receipt controls without scrolling");
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working desk coins auto collect at the cap", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => { setGameCompany(0); setGameCoins(0); setPressure(0); });
      await page.waitForTimeout(150);

      const info = await page.evaluate(() => window.__barelyDebug.coinInfo());
      assert.ok(info.ratePerSecond > 0, "待機時金幣仍會生成");
      assert.ok(info.spawnIntervalMs > 0);
      assert.equal(info.deskCoins, 0);

      await page.evaluate(() => window.__barelyDebug.dropCoins(14));
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.__barelyDebug.coinInfo().deskCoins), 14);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().coins), 0);

      const collected = await page.evaluate(() => {
        window.__barelyDebug.dropCoins(1);
        return window.__barelyDebug.getState().coins;
      });
      assert.ok(collected > 0, "桌面滿 15 枚會自動全撿");
      const afterAuto = await page.evaluate(() => window.__barelyDebug.coinInfo());
      assert.ok(afterAuto.autoCollectCount >= 1, "自動回收要記錄次數");
      assert.ok(afterAuto.deskCoins < 15, "回收後桌面不該還堆滿");
      assert.ok(await page.evaluate(() => window.__barelyDebug.coinInfo().autoCollectCount) >= 1);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      const stats = await page.locator("#reportStats").innerText();
      assert.doesNotMatch(stats, /底薪/);
      assert.match(stats, /累計賠償/);
      assert.match(stats, /圖鑑完成度/);
      await page.locator("#reportClose").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working reply costs are booked and the final company pays for soft replies", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    const draw = async () => {
      const card = await page.evaluate(() => {
        window.__barelyDebug.enqueueBoss();
        window.__barelyDebug.openQueue();
        return {
          soft: (document.querySelector("#bossExcel")?.innerText || "").replace(/\s+/g, " ").trim(),
        };
      });
      await page.waitForTimeout(180);
      return card.soft;
    };
    const settle = async (selector) => {
      await page.evaluate((sel) => document.querySelector(sel)?.click(), selector);
      await page.waitForTimeout(220);
      await page.evaluate(() => document.querySelector("#bossResult")?.click());
      await page.waitForTimeout(140);
    };
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        setGameCompany(0);
        setGameCoins(4000);
        window.__barelyDebug.resetCoinAudit();
      });
      let paid = 0;
      for (let attempt = 0; attempt < 45 && !paid; attempt += 1) {
        const soft = await draw();
        if (/-\$/.test(soft)) {
          paid = await page.evaluate(() => {
            const before = window.__barelyDebug.getState();
            document.querySelector("#bossExcel")?.click();
            const after = window.__barelyDebug.getState();
            return {
              sent: after.today.replySent - before.today.replySent,
              count: after.today.replyCount - before.today.replyCount,
              spent: after.lifetime.spent - before.lifetime.spent,
              coins: before.coins - after.coins,
            };
          });
          await page.waitForTimeout(200);
          await page.evaluate(() => document.querySelector("#bossResult")?.click());
          await page.waitForTimeout(140);
          break;
        }
        await settle("#bossExcel");
      }
      assert.ok(paid && paid.sent > 0, "找得到會收錢的軟回覆");
      assert.equal(paid.count, 1);
      assert.equal(paid.sent, paid.coins);
      assert.equal(paid.spent, paid.sent, "人情支出要進累計支出");
      const audit = await page.evaluate(() => window.__barelyDebug.getCoinAudit());
      assert.equal(audit.unexplained, 0, "扣掉的錢要有帳");

      await page.evaluate(() => setGameCompany(4));
      await page.waitForTimeout(200);
      const softLabels = [];
      for (let i = 0; i < 3; i += 1) {
        const soft = await draw();
        const gained = await page.evaluate(() => {
          const before = window.__barelyDebug.getState();
          document.querySelector("#bossExcel")?.click();
          const after = window.__barelyDebug.getState();
          return {
            boss: after.today.bossEarned - before.today.bossEarned,
            reply: after.today.replySent - before.today.replySent,
          };
        });
        await page.waitForTimeout(200);
        await page.evaluate(() => document.querySelector("#bossResult")?.click());
        await page.waitForTimeout(140);
        softLabels.push({ soft, ...gained });
      }
      for (const sample of softLabels) {
        assert.doesNotMatch(sample.soft, / \$0 · /, "E 的穩健選項不該是 $0");
        assert.ok(sample.boss > 0 || sample.reply > 0, "E 的穩健回覆要有進帳");
      }
      assert.ok(softLabels.some((sample) => sample.boss > 0), "E 的穩健會賺錢");

      await page.locator("#reportButton").click();
      await page.waitForTimeout(250);
      await page.locator("#makeReceiptButton").click();
      await page.waitForTimeout(600);
      const receipt = await page.evaluate(() => {
        const img = document.querySelector("#receiptImage");
        return { width: img?.naturalWidth || 0, height: img?.naturalHeight || 0 };
      });
      assert.equal(receipt.width, 1200);
      assert.equal(receipt.height, 2160);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working risky replies charge a 5% penalty when they fail", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      // 指定事件進佇列，測試不靠隨機抽卡；機率 0.7 的硬派一定顯示 30% 的賭輸金額。
      await page.evaluate(() => {
        setGameCompany(0);
        window.__barelyDebug.closeCompanyRule();
        setGameCoins(1000);
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_slacking", companyIndex: 0, queuedAt: Date.now(), variantIndex: -1 },
        ]);
        window.__barelyDebug.openQueue();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      const label = (await page.locator("#bossStare").innerText()).replace(/\s+/g, " ");
      assert.match(label, /30% -\$/, "硬派選項要顯示會輸掉多少");
      assert.match(
        await page.locator("#bossStare").getAttribute("aria-label"),
        /30% 機率損失 \$50/,
        "報讀也要講清楚賭輸多少",
      );

      const loss = await page.evaluate(() => {
        const before = window.__barelyDebug.getState();
        const originalRandom = Math.random;
        Math.random = () => 0.99;
        document.querySelector("#bossStare").click();
        Math.random = originalRandom;
        const after = window.__barelyDebug.getState();
        return {
          fine: after.today.fineSent - before.today.fineSent,
          count: after.today.fineCount - before.today.fineCount,
          coins: before.coins,
          spent: after.lifetime.spent - before.lifetime.spent,
        };
      });
      assert.equal(loss.count, 1, "賭輸記一次罰金");
      assert.equal(loss.fine, Math.min(4500, Math.round(loss.coins * 0.05)));
      assert.equal(loss.spent, loss.fine, "罰金要進累計支出");
      assert.match(await page.locator("#bossResult").innerText(), /賭輸 -\$50/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working coin audit keeps collection and spending conserved", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        setGameCompany(0);
        setGameCoins(1000);
        setPressure(50);
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.resetCoinAudit();
        window.__barelyDebug.dropCoins(2);
      });
      await page.evaluate(() => window.__barelyDebug.collectAllCoins("intern"));
      await page.waitForTimeout(150);

      const collected = await page.evaluate(() => window.__barelyDebug.getCoinAudit());
      assert.ok(collected.earnedDelta > 0);
      assert.equal(collected.spentDelta, 0);
      assert.equal(collected.unexplained, 0);

      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(150);
      const spent = await page.evaluate(() => ({
        audit: window.__barelyDebug.getCoinAudit(),
        state: window.__barelyDebug.getState(),
      }));
      assert.equal(spent.audit.coins, collected.coins - 10);
      assert.equal(spent.audit.spentDelta, 10);
      assert.equal(spent.audit.unexplained, 0);
      assert.equal(spent.state.lifetime.spent, 10);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working automation settings entry sits above the retire button", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(4); window.__barelyDebug.closeCompanyRule(); });
      await page.waitForTimeout(200);

      // 底部只剩咖啡與明細；自動化設定直接呈現在退休按鈕上方，無設定彈窗
      assert.equal(await page.locator(".controls .auto-coffee-settings").count(), 0);
      assert.equal(await page.locator(".controls > button").count(), 2);
      assert.equal(await page.locator("#collectAllButton").count(), 0);
      assert.equal(await page.locator("#settingsModal").count(), 0);
      assert.equal(await page.locator("#settingsButton").count(), 0);
      const automationBox = await page.locator(".today-bar").boundingBox();
      const retireBox = await page.locator("#resignButton").boundingBox();
      assert.ok(automationBox && retireBox && automationBox.y + automationBox.height <= retireBox.y + 1, "自動化設定在退休按鈕上方");
      assert.equal(await page.locator("#autoCoffeeToggle").isVisible(), true);

      // 音效在右上角 home 左邊
      const order = await page.evaluate(() => [...document.querySelectorAll(".top-actions button")].map((button) => button.id));
      assert.equal(order.at(-1), "homeButton");
      assert.equal(order.at(-2), "muteButton");
      const mutedBefore = await page.evaluate(() => window.__barelyDebug.getState().muted);
      await page.locator("#muteButton").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().muted), !mutedBefore);
      assert.equal(await page.locator("#muteButton").getAttribute("aria-pressed"), String(!mutedBefore));

      // 自動咖啡開關＋門檻
      await page.locator("#autoCoffeeToggle").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().autoCoffeeEnabled), false);
      assert.equal(await page.locator("#autoCoffeeThreshold").isDisabled(), true);
      await page.locator("#autoCoffeeToggle").click();
      await page.locator("#autoCoffeeThreshold").selectOption("80");
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().autoCoffeeThreshold), 80);

      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working LINE in-app browser escapes to the system browser", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  const lineUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 Line/14.0.0";

  try {
    // LINE UA：補上 openExternalBrowser=1，既有 query 與 hash 保留
    const lineContext = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: lineUa });
    const linePage = await lineContext.newPage();
    await linePage.goto(`${baseUrl}/apps/barely-working/?debug=1#top`, { waitUntil: "networkidle" });
    await linePage.waitForTimeout(300);
    const escaped = new URL(linePage.url());
    assert.equal(escaped.searchParams.get("openExternalBrowser"), "1");
    assert.equal(escaped.searchParams.get("debug"), "1");
    assert.equal(escaped.hash, "#top");
    await lineContext.close();

    // 已有參數：不重複疊加
    const againContext = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: lineUa });
    const againPage = await againContext.newPage();
    await againPage.goto(`${baseUrl}/apps/barely-working/?openExternalBrowser=1`, { waitUntil: "networkidle" });
    await againPage.waitForTimeout(300);
    assert.equal(againPage.url().match(/openExternalBrowser/g).length, 1);
    await againContext.close();

    // 非 LINE：不動作
    const plainContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const plainPage = await plainContext.newPage();
    await plainPage.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
    await plainPage.waitForTimeout(300);
    assert.equal(new URL(plainPage.url()).searchParams.has("openExternalBrowser"), false);
    await plainContext.close();
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working two tutorial documents arrive in order in company A only", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());
      // 第 1 章開場就寄，不用等存到 15%
      await page.evaluate(() => window.__barelyDebug.scheduleBossGeneration(100));
      await page.waitForTimeout(600);
      assert.deepEqual(
        await page.evaluate(() => window.__barelyDebug.getQueue().map((entry) => entry.id)),
        ["msg:inbox:a_1"],
        "第 1 章一開始就送達",
      );
      // 就算佇列已有一般公文（舊存檔情境），教學也插到最前面
      await page.evaluate(() => window.__barelyDebug.enqueueBoss());
      // 進 A 公司約 5 秒送教學公文
      await page.waitForFunction(
        () => window.__barelyDebug.getQueue().some((entry) => entry.id === "tutorial_pressure"),
        null,
        { timeout: 9000 },
      );
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue()[0].id),
        "tutorial_pressure",
        "第一封新人須知排在佇列最前面",
      );
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue()[1].id),
        "msg:inbox:a_1",
        "主線信可以同時在佇列，但排在新人須知後面",
      );
      await page.evaluate(() => window.__barelyDebug.openQueue());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossTitle").innerText(), /壓力會拖慢金幣/);
      assert.equal(
        await page.locator("#bossDesc").innerText(),
        "壓力越大，金幣掉得越慢。喝杯咖啡、處理郵件、訊息都能降壓。",
      );
      assert.doesNotMatch(await page.locator("#bossDesc").innerText(), /\d+%/, "數字只留在守則頁的職場法則");
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#bossResult").press("Enter");
      await page.waitForTimeout(200);
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getState().tutorialBossSeen.tutorial_pressure),
        true,
        "第一封教學公文只送一次（存檔標記）",
      );
      // 第一封處理完後，第二封才送達
      await page.waitForFunction(
        () => window.__barelyDebug.getQueue().some((entry) => entry.id === "tutorial_journey"),
        null,
        { timeout: 20000 },
      );
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue()[0].id),
        "tutorial_journey",
        "第二封新人須知也優先於一般公文",
      );
      await page.evaluate(() => window.__barelyDebug.openQueue());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.equal(await page.locator("#bossTitle").innerText(), "新人須知：以辭退老闆為目標");
      assert.equal(await page.locator("#bossDesc").innerText(), "存滿錢就能走；換過四家，最後成立工作室。");
      assert.equal(await page.locator("#bossSoftAction").innerText(), "記下了");
      assert.equal(await page.locator("#bossHardAction").innerText(), "五家而已，照衝");
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#bossResult").press("Enter");
      await page.waitForTimeout(200);
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getState().tutorialBossSeen.tutorial_journey),
        true,
        "第二封教學公文只送一次（存檔標記）",
      );
      // 教學走完、進度也早就過 15%：下一封就是第 1 章，不必先處理幾則訊息
      await page.evaluate(() => window.__barelyDebug.setProgress(0.43));
      await page.evaluate(() => window.__barelyDebug.scheduleBossGeneration(100));
      await page.waitForFunction(
        () => window.__barelyDebug.getQueue().some((entry) => entry.id === "msg:inbox:a_1"),
        null,
        { timeout: 8000 },
      );
      // B 公司不送教學公文
      await page.evaluate(() => {
        setGameCompany(1);
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setBossQueue([]);
      });
      await page.waitForTimeout(6000);
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue().some((entry) => entry.id.startsWith("tutorial_"))),
        false,
        "B 公司進場不送教學公文",
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working unread story mail waits in the queue", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setProgress(0.2);
        window.__barelyDebug.setPressure(0);
        window.__barelyDebug.setBossQueue([]);
      });
      await page.evaluate(() => {
        window.__barelyDebug.enqueueBoss();
        window.__barelyDebug.openQueue();
      });
      await page.waitForTimeout(250);
      assert.match(await page.locator("#bossTitle").innerText(), /離職前輩/);
      await page.locator("#bossClose").click({ force: true });
      await page.waitForTimeout(250);
      const queuedStory = () => page.evaluate(
        () => window.__barelyDebug.getQueue().filter((entry) => entry.id === "msg:inbox:a_1").length,
      );
      assert.equal(await queuedStory(), 1, "放回佇列後信還在");
      for (let i = 0; i < 3; i += 1) {
        await page.evaluate(() => window.__barelyDebug.enqueueBoss());
        await page.waitForTimeout(180);
      }
      assert.equal(await queuedStory(), 1, "同一封信不會重複排進佇列");
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue().filter((entry) => entry.id.startsWith("msg:inbox:")).length),
        1,
        "沒回覆就不會寄下一章",
      );
      assert.ok(
        await page.evaluate(() => window.__barelyDebug.getQueue().some((entry) => entry.kind === "chat")),
        "信沒回，聊天照樣進來",
      );
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working start screen minimal, collection quote, no collect-all, collection persists across restart", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      // 開始畫面只剩公司/職稱/上班按鈕：無進度、無圖鑑入口、無說明文
      assert.equal(await page.locator("#startProgress").count(), 0);
      assert.equal(await page.locator("#startCollectionButton").count(), 0);
      assert.equal(await page.locator(".start-howto").count(), 0);
      assert.equal(await page.locator(".start-journey").count(), 0);
      assert.equal(await page.locator("#startScreen").isVisible(), true);

      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      // 解鎖一位雷包後，圖鑑詳情含引言；未解鎖不洩漏
      const firstId = await page.evaluate(() => {
        window.__barelyDebug.closeCompanyRule();
        return window.__barelyDebug.getState().customerPool[0];
      });
      // 直接寫 localStorage 後 reload 會被 beforeunload 的 persist 覆寫，改用 init script 只種一次
      await page.addInitScript((id) => {
        if (sessionStorage.getItem("barely-collection-seeded")) return;
        sessionStorage.setItem("barely-collection-seeded", "1");
        const meta = JSON.parse(localStorage.getItem("barely-working.meta.v1") || "{}");
        meta.collection = {
          unlocked: { [id]: true },
          visits: { [id]: 3 },
          companyVisits: { 0: 1 },
          rankSeen: { 0: true },
        };
        localStorage.setItem("barely-working.meta.v1", JSON.stringify(meta));
      }, firstId);
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());
      await page.locator("#collectionButton").click();
      await page.waitForTimeout(200);
      const details = await page.evaluate(() =>
        [...document.querySelectorAll("#collectionCustomerGrid .collection-card")].map((card) => card.dataset.detail || ""));
      assert.ok(details.some((detail) => detail.includes("「") && detail.includes("受害 3 次")), "已解鎖卡片含引言與造訪次數");
      assert.ok(details.some((detail) => detail.startsWith("？？？")), "未解鎖卡片不洩漏");
      await page.locator("#collectionClose").click();
      await page.waitForTimeout(150);

      // 圖鑑跨 restart 保留：刪 SAVE（restartGame 行為）重載，META 圖鑑仍在
      await page.evaluate(() => localStorage.removeItem("barely-working.save.v2"));
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(500);
      const meta = await page.evaluate(() => window.__barelyDebug.getMeta());
      assert.equal(Object.keys(meta.collection.unlocked).length, 1);
      assert.equal(Object.values(meta.collection.visits)[0], 3);

      // 全部領取已移除：無按鈕、快捷鍵 C 不領金幣，footer 只剩咖啡與明細
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setAutoCoffee(false);
        window.__barelyDebug.dropCoins(3);
      });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#collectAllButton").count(), 0);
      assert.equal(await page.locator(".controls > button").count(), 2);
      await page.keyboard.press("c");
      await page.waitForTimeout(200);
      assert.ok(await page.locator('#coinLayer .coin:not([data-collected="1"])').count() > 0, "快捷鍵 C 不再領金幣");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

