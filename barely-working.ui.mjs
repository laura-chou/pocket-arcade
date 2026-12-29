import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { AWAY_HOME_MS, RESIGN_THRESHOLDS, formatNumber } from "./apps/barely-working/game-state.js";
import { COMPANY_BASE_INCOME, COMPANY_DRINKS, OFFICE_LEVELS, RETIRE_THRESHOLD } from "./apps/barely-working/game-data.js";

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

async function openStoryChapter(page, label, chapter, attempts = 5) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    await page.evaluate(() => {
      window.__barelyDebug.closeCompanyRule();
      window.__barelyDebug.enqueueBoss();
      window.__barelyDebug.openQueue();
    });
    const opened = await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 2500 }).then(() => true, () => false);
    if (!opened) continue;
    const kicker = await page.locator("#bossStoryKicker").innerText();
    if (kicker.includes(`${label} ${chapter}/3`)) return true;
    await page.locator("#bossSoftAction").click({ force: true });
    await page.waitForTimeout(200);
    await continueBoss(page);
  }
  return false;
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
        kpi: document.querySelector("#whiteboardRank").textContent,
        kpiScrollWidth: document.querySelector("#whiteboardRank").scrollWidth,
        kpiClientWidth: document.querySelector("#whiteboardRank").clientWidth,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      assert.equal(daylight.kpi, "KPI：明年一定調薪");
      assert.ok(daylight.kpiScrollWidth <= daylight.kpiClientWidth + 1);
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
          const docsCard = document.querySelector("#reportStats .stat-card-docs");
          const docsRows = [...docsCard.querySelectorAll(".stat-row")].map((row) => row.innerText.replace(/\s+/g, " ").trim());
          return {
            top: card.top,
            bottom: card.bottom,
            viewport: innerHeight,
            overflowY: getComputedStyle(body).overflowY,
            docsLabel: docsCard.querySelector(".stat-label").innerText,
            docsRows,
            leaveLabel: document.querySelector("#reportStats .stat-card-leave .stat-label")?.innerText ?? null,
          };
        });
        assert.ok(modal.top >= 0);
        assert.ok(modal.bottom <= modal.viewport);
        assert.equal(modal.overflowY, "auto");
        assert.equal(modal.docsLabel, "公文");
        assert.match(modal.docsRows[0], /^已處理 \d+$/);
        assert.match(modal.docsRows[1], /^爛攤子 \d+$/);
        assert.equal(modal.leaveLabel, "離職");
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
      assert.match(await page.locator("#bossResultRows").innerText(), /資金：\+\$/);
      assert.match(await page.locator("#bossResultRows").innerText(), /壓力：-10/);
      await continueBoss(page);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      const pressureAfterDodge = Number((await page.locator("#pressureText").innerText()).replace("%", ""));
      assert.ok(pressureBeforeDodge - pressureAfterDodge >= 19, `dodge should relieve pressure: ${pressureBeforeDodge} -> ${pressureAfterDodge}`);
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
      assert.equal(pressuredIncome, calmIncome, "壓力不影響事件獎勵（固定公式）");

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
      await page.evaluate(() => { setGameCompany(0); window.__barelyDebug.setAutoCoffee(false); setPressure(80); setGameCoins(800); });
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
        await page.evaluate((index) => {
          setGameCompany(index);
          setGameProgress(0.9);
        }, company);
        await page.waitForTimeout(700);
        if (await page.locator("#companyRuleModal").isVisible()) {
          await page.locator("#companyRuleEffects .company-rule-choice").first().click({ force: true });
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
      // 經營方向在第一頁：預設延續多數（前三家都選穩健 → 佛系老闆），可改另一邊
      assert.equal(await page.locator("#studioDirectionLabel").innerText(), "工作室經營方向");
      assert.match(await page.locator("#studioDirectionDesc").innerText(), /佛系老闆，還是慣老闆/);
      assert.equal(
        await page.locator('#studioDirectionChoices .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")),
        true,
        "經營方向預設延續多數立場",
      );
      assert.match(await page.locator("#studioDirectionHint").innerText(), /已預設延續多數/);
      await page.locator('#studioDirectionChoices .company-rule-choice[data-stance="hustle"]').click();
      await page.waitForTimeout(120);
      assert.equal(
        await page.locator('#studioDirectionChoices .company-rule-choice[data-stance="hustle"]').getAttribute("aria-pressed"),
        "true",
      );

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#studioOpenStep").isVisible(), true);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /創業基金|4,500/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /AI 代理接手/);
      assert.match(await page.locator("#studioAiCopy").innerText(), /比工讀生更快：擱置超過 30 秒的一般公文（工讀生是 60 秒）/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /辦公室裝潢/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /壓力 100% 會強制公休/);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-ai svg").count(), 2);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-office svg").count(), 1);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /🤖|🛋|☁/);

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(350);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.companyIndex, 4);
      assert.equal(state.coins, 4500);
      assert.equal(state.startingCapital, 4500);
      assert.equal(state.companyStances[4], "hustle", "第一頁選的經營方向進工作室時鎖定");
      // 進工作室後不再另外跳經營方向 alert（舊行為約 1.2 秒後跳）
      await page.waitForTimeout(1800);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false, "進工作室不再跳經營方向 alert");
      // 報表公司規則仍可唯讀查看已選經營方向
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /目前立場[\s\S]*慣老闆/);
      await page.locator("#companyRuleConfirm").click();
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
      assert.match(statsAfter, /雷包來訪\s*[01]\s*人次/); // 切公司後待訪雷包可能在讀值前抵達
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
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /放置狀態/);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /待處理公文/);
      assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s*\$[\d.]+ \(公司\) × [\d.]+ \(立場\) × [\d.]+ \(壓力 \d+%\) = \$[\d.]+\/s/);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /放置產出/);
      assert.match(await page.locator("#reportDayNote").innerText(), /事件計算\s*\$[\d.]+\/s \(基礎收入\) × [\d.]+ \(事件係數\) = \$[\d.]+\/s \(事件基準\)/);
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

test("barely-working intern unlock and assistant chip", { skip: !hasChromium }, async () => {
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
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#autoChip").isVisible(), false);

      for (const company of [1, 2]) {
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(100);
        assert.equal(await page.locator("#autoChip").isVisible(), false);
      }

      await page.evaluate(() => { setGameCompany(3); window.__barelyDebug.closeCompanyRule(); });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.match(await page.locator("#autoChipFull").innerText(), /^工讀生 待命$/);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /工讀生會自動以穩健方式處理擱置超過 60 秒的一般公文/);
      assert.equal(await page.locator("#settingsModal").count(), 0, "設定彈窗已移除");
      assert.equal(await page.locator("#autoChip").getAttribute("aria-pressed"), "true");
      await page.locator("#autoChip").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().assistantAutoEnabled), false);
      assert.match(await page.locator("#autoChipFull").innerText(), /^工讀生 關閉$/);
      await page.locator("#autoChip").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().assistantAutoEnabled), true);

      await page.evaluate(() => window.__barelyDebug.openCompanyRule(3));
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleTitle").innerText(), "D 公司 · 家族實業");
      assert.equal(await page.locator("#companyRuleIntern").isVisible(), true);
      assert.equal(await page.locator("#companyRuleInternBody").innerText(), "自動以「穩健方式」處理擱置超過 60 秒的一般公文。");
      await page.locator("#companyRuleEffects .company-rule-choice").first().click();
      await page.waitForTimeout(120);

      await page.evaluate(() => setGameCompany(4));
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.match(await page.locator("#autoChipFull").innerText(), /^AI 待命$/);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /AI會自動以穩健方式處理擱置超過 30 秒的一般公文/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working company stance choice changes the active rule", { skip: !hasChromium }, async () => {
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
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 2);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /穩健：接受舞台/);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /硬派：拒絕畫餅/);
      assert.equal(await page.locator("#companyRuleConfirm").isVisible(), false);
      assert.equal(await page.locator("#companyRuleClose").isVisible(), false);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      await page.locator('#companyRuleEffects .company-rule-choice[data-stance="boundary"]').click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().companyStances[1]), "boundary");
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /目前立場|立場累積/);
      assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s*\$2\.70 \(公司\) × 0\.90 \(立場\) × [\d.]+ \(壓力 \d+%\) = \$[\d.]+\/s/);
      assert.match(await page.locator("#reportDayNote").innerText(), /事件計算\s*\$2\.43\/s \(基礎收入\) × [\d.]+ \(事件係數\) = \$[\d.]+\/s \(事件基準\)/);
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-stance-info").count(), 1);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /目前立場\s*拒絕畫餅/);
      assert.match(await page.locator("#companyRuleEffects").innerText(), /立場累積\s*保守 0｜反抗 1/);
      assert.doesNotMatch(await page.locator("#companyRuleModal").innerText(), /立場已鎖定。/);
      const ruleText = await page.locator("#companyRuleModal").innerText();
      assert.equal(ruleText.split("拒絕畫餅").length - 1, 1, "選完立場後立場句只出現一份");
      assert.doesNotMatch(ruleText, /立場檔位/);
      await page.locator("#companyRuleClose").click();

      // 故事後章未在場：前情提要不疊「上次：」前綴
      await page.evaluate(() => {
        window.__barelyDebug.setBossQueue([{ id: "story_old_boss_2", companyIndex: 1, queuedAt: Date.now(), variantIndex: -1 }]);
        window.__barelyDebug.openQueue();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossDesc").innerText(), /（前情提要：上次你不處理，問題自己找到出口了。）/);
      assert.equal(await page.locator(".boss-doc-stamp-top").isVisible(), true);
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
      assert.equal(pressuredIncome, baseIncome, "壓力不影響事件獎勵");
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

test("barely-working aftermath only stays when not handled well", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { setGameCompany(4); setGameProgress(0.3); });
      // A 公司規則 modal 會在進場約 600ms 後跳出擋住公文，先關掉（無立場可直接關）
      await page.waitForTimeout(700);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());
      await page.waitForTimeout(200);
      const openOne = async (id, companyIndex = 4) => {
        await page.evaluate(([entryId, company]) => {
          window.__barelyDebug.setBossQueue([{ id: entryId, companyIndex: company, queuedAt: Date.now(), variantIndex: -1 }]);
          window.__barelyDebug.openQueue();
        }, [id, companyIndex]);
        await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      };
      const aftermath = () => page.evaluate(() => window.__barelyDebug.getState().bossAftermath);
      const closeResult = async () => { await page.locator("#bossResult").click({ force: true }); await page.waitForTimeout(200); };

      // 一般事件無躲；故事線躲：只走 missed flag，不留爛攤子，標籤只 +$0
      await openOne("emp_wd_slacking");
      assert.equal(await page.locator("#bossDodge").isVisible(), false, "一般事件無躲");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      // 佇列會清掉非目前公司的公文，開 D 公司故事章前先切過去
      await page.evaluate(() => setGameCompany(3));
      await openOne("story_intern_1", 3);
      assert.doesNotMatch(await page.locator("#bossDodgeReward").innerText(), /留下爛攤子/);
      assert.match(await page.locator("#bossDodgeReward").innerText(), /之後還會再來/);
      await page.locator("#bossDodge").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await aftermath(), null, "故事線躲不留爛攤子");
      assert.match(await page.locator("#bossResultText").innerText(), /先擱置/);
      assert.doesNotMatch(await page.locator("#bossResultRows").innerText(), /這件留下爛攤子/);
      await closeResult();
      await page.evaluate(() => setGameCompany(4));

      // 種一顆舊爛攤子給下面穩健清掉
      await page.evaluate(() => window.__barelyDebug.setAftermathLog([{
        id: "seed:caught:1", source: "摸魚時，主管突然出現在背後", choice: "caught",
        label: "摸魚時，主管突然出現在背後", rewardMultiplier: 0.85, pressureMultiplier: 1.3, status: "open",
      }]));

      // 穩：清舊不留；決策頁明示爛攤子效果
      await openOne("emp_wd_potluck");
      assert.match(await page.locator("#bossAftermathHint").innerText(), /上一件的爛攤子：本件獎勵打折、壓力加重，處理好就清掉/);
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await aftermath(), null, "穩健清掉舊爛攤子");
      assert.match(await page.locator("#bossResultRows").innerText(), /上一件爛攤子已處理/);
      assert.doesNotMatch(await page.locator("#bossResultRows").innerText(), /這件留下爛攤子/);
      await closeResult();

      // 硬失敗：留爛攤子，顯示來源標題
      await page.evaluate(() => { Math.random = () => 0.99; });
      await openOne("emp_wd_slacking");
      await page.locator("#bossStare").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal((await aftermath()).label, "摸魚時，主管突然出現在背後");
      assert.match(await page.locator("#bossResultRows").innerText(), /這件留下爛攤子：摸魚時，主管突然出現在背後/);
      await closeResult();

      // 硬成功：清舊不留
      await page.evaluate(() => { Math.random = () => 0; });
      await openOne("emp_wd_potluck");
      await page.locator("#bossStare").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await aftermath(), null, "硬成功清掉舊爛攤子");
      assert.match(await page.locator("#bossResultRows").innerText(), /上一件爛攤子已處理/);
      await closeResult();

      // 故事卡成功：不留
      await page.evaluate(() => setGameCompany(0));
      await openOne("story_old_boss_1", 0);
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await aftermath(), null, "故事卡成功不留爛攤子");
      await closeResult();

      // 溢出：留一顆
      await page.evaluate(() => setGameCompany(4));
      const overflow = await page.evaluate(() => {
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_slacking", companyIndex: 4, queuedAt: Date.now(), variantIndex: -1 },
          { id: "emp_wd_potluck", companyIndex: 4, queuedAt: Date.now(), variantIndex: -1 },
          { id: "emp_wd_credit_steal", companyIndex: 4, queuedAt: Date.now(), variantIndex: -1 },
        ]);
        let result = null;
        for (let i = 0; i < 20 && result?.status !== "overflow"; i += 1) result = window.__barelyDebug.enqueueBoss();
        return result;
      });
      assert.equal(overflow.status, "overflow");
      assert.ok((await aftermath()).label, "溢出留爛攤子且帶來源標題");

      // 決賽無躲
      await openOne("g_finale_01");
      assert.equal(await page.locator("#bossDodge").isVisible(), false, "決賽無躲");
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await aftermath(), null, "決賽處理不留爛攤子");
      await closeResult();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working old boss story carries choices into retirement", { skip: !hasChromium }, async () => {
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
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(0);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.equal(await page.locator("#bossRaid").isVisible(), true);
      assert.equal(await page.locator("#bossStoryKicker").isVisible(), false, "決策頁不顯示故事進度");
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 1\/3/);
      assert.match(await page.locator("#bossTime").innerText(), /^待處理 1\/\d$/);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(100);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        0,
      );
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.old_boss), "help");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(2);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 2\/3/);
      assert.match(await page.locator("#bossDesc").innerText(), /（上次你幫他救火/);
      assert.doesNotMatch(await page.locator("#bossDesc").innerText(), /上次：上次/);
      await page.locator("#bossStare").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.old_boss), "boundary");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(30000);
      });
      await page.waitForTimeout(150);
      // 最終公司的故事線不只一條，先把其他故事線處理掉，直到前老闆第三章出現
      let sawOldBossFinale = false;
      for (let attempt = 0; attempt < 4 && !sawOldBossFinale; attempt += 1) {
        await page.evaluate(() => { window.__barelyDebug.enqueueBoss(); window.__barelyDebug.openQueue(); });
        const opened = await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 2500 }).then(() => true, () => false);
        if (!opened) break;
        const kicker = await page.locator("#bossStoryKicker").innerText();
        if (/前老闆 3\/3/.test(kicker)) {
          sawOldBossFinale = true;
          assert.match(await page.locator("#bossDesc").innerText(), /（上次你把他擋在窗口外/);
          assert.doesNotMatch(await page.locator("#bossDesc").innerText(), /上次：上次/);
          await page.locator("#bossExcel").click({ force: true });
          await page.waitForTimeout(200);
          assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.old_boss), "mentor");
        } else {
          await page.locator("#bossSoftAction").click({ force: true });
          await page.waitForTimeout(200);
        }
        await continueBoss(page);
      }
      assert.equal(sawOldBossFinale, true, "前老闆第三章應該會出現");

      await page.evaluate(() => {
        setGameOffice(3, 200000);
        setGameCoins(110000);
      });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#retireConfirmModal").isVisible(), true);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.equal(await page.locator("#epilogueStory").isVisible(), true);
      assert.match(await page.locator("#epilogueStoryText").innerText(), /付費客戶/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working intern story keeps fixed income and retirement", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { setGameCompany(3); setGameCoins(500); });
      await page.waitForTimeout(150);

      assert.equal(await openStoryChapter(page, "工讀生", 1), true, "工讀生第一章應該會出現");
      const internBase = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "teach");
      const internAfter = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      assert.equal(internAfter, internBase, "故事選擇不影響事件獎勵（固定公式）");
      await continueBoss(page);

      await page.evaluate(() => { setGameCompany(4); setGameProgress(0.3); });
      await page.waitForTimeout(200);
      assert.equal(await openStoryChapter(page, "工讀生", 2), true, "工讀生第二章應該會出現");
      const aiBefore = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "keep");
      const aiKept = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      assert.equal(aiKept, aiBefore, "留下工讀生不影響事件獎勵");
      await continueBoss(page);

      await page.evaluate(() => setGameProgress(0.5));
      await page.waitForTimeout(200);
      assert.equal(await openStoryChapter(page, "工讀生", 3), true, "工讀生第三章應該會出現");
      const aiKeep = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "mentor");
      const aiMentor = await page.evaluate(() => window.__barelyDebug.getStoryMechanics().eventRewardMultiplier);
      assert.equal(aiMentor, aiKeep, "讓工讀生帶 AI 不影響事件獎勵");
      await continueBoss(page);

      await page.evaluate(() => { setGameOffice(3, 200000); setGameCoins(110000); });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.match(await page.locator("#epilogueStoryKicker").innerText(), /工讀生線/);
      assert.match(await page.locator("#epilogueStoryText").innerText(), /帶新人的前輩/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working delayed cost shows on choice, result, and report", { skip: !hasChromium }, async () => {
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
        window.__barelyDebug.setBossQueue([{ id: "story_intern_2", companyIndex: 4, queuedAt: Date.now(), variantIndex: -1 }]);
        window.__barelyDebug.openQueue();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossTitle").innerText(), /排班表/);
      assert.match(await page.locator("#bossHardReward").innerText(), /延遲代價：壓力上升 ×1\.5 10 分鐘/);
      const gainBefore = await page.evaluate(() => window.__barelyDebug.pressureGainPerSecond());
      await page.locator("#bossStare").click({ force: true });
      await page.waitForTimeout(250);
      assert.match(await page.locator("#bossResultRows").innerText(), /延遲代價：壓力上升 ×1\.5（10 分鐘）/);
      const delayed = await page.evaluate(() => window.__barelyDebug.getState().delayedCost);
      assert.equal(delayed.kind, "pressure_gain");
      assert.equal(delayed.label, "壓力上升 ×1.5");
      assert.ok(delayed.until > Date.now() + 590000 && delayed.until <= Date.now() + 600000);
      const gainAfter = await page.evaluate(() => window.__barelyDebug.pressureGainPerSecond());
      assert.ok(Math.abs(gainAfter - gainBefore * 1.5) < 1e-9, "壓力上升 ×1.5 生效");
      await continueBoss(page);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      const note = await page.locator("#reportDayNote").innerText();
      assert.match(note, /收入來源\s*\$[\d.]+ \(公司\) × [\d.]+ \(立場\) × [\d.]+ \(壓力 \d+%\) = \$[\d.]+\/s/);
      assert.doesNotMatch(note, /放置產出/);
      assert.match(note, /延遲代價\s*壓力上升 ×1\.5（剩 (?:10 分 0 秒|[89] 分 \d+ 秒)）/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working AI story keeps fixed income and retirement", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => { setGameCompany(1); setGameCoins(500); });
      await page.waitForTimeout(150);
      assert.equal(await openStoryChapter(page, "AI", 1), true, "AI 第一章應該會出現");
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "adopt");
      await continueBoss(page);

      await page.evaluate(() => { setGameCompany(3); setGameCoins(500); });
      await page.waitForTimeout(200);
      assert.equal(await openStoryChapter(page, "AI", 2), true, "AI 第二章應該會出現");
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "delegate");
      await continueBoss(page);

      await page.evaluate(() => { setGameCompany(4); setGameProgress(0.3); });
      await page.waitForTimeout(250);
      const beforePartner = await page.evaluate(() => window.__barelyDebug.getStoryMechanics());
      assert.equal(await openStoryChapter(page, "AI", 3), true, "AI 第三章應該會出現");
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "partner");
      const afterPartner = await page.evaluate(() => window.__barelyDebug.getStoryMechanics());
      assert.equal(afterPartner.eventRewardMultiplier, beforePartner.eventRewardMultiplier, "讓 AI 入股不影響事件獎勵");
      assert.equal(afterPartner.coinRatePerSecond, beforePartner.coinRatePerSecond, "故事選擇不影響金幣速率");
      assert.match(await page.locator("#autoChip").getAttribute("title"), /AI會自動以穩健方式處理擱置超過 30 秒的一般公文/);
      await continueBoss(page);

      await page.evaluate(() => { setGameOffice(3, 200000); setGameCoins(110000); });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.match(await page.locator("#epilogueStoryKicker").innerText(), /AI 線/);
      assert.match(await page.locator("#epilogueStoryText").innerText(), /合夥人/);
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
      await page.evaluate(() => { setGameCompany(4); setGameResignCount(4); setGameProgress(0.5); });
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
      assert.match(studioCopy, /AI 代理接手/);
      assert.match(studioCopy, /AI 代理接手工讀生的工作，比工讀生更快：擱置超過 30 秒的一般公文/);
      assert.match(studioCopy, /點右上角沙發圖示/);

      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      const officeEarned = OFFICE_LEVELS[1].revenue + 200;
      await page.evaluate((earned) => { setGameCompany(4); setGameOffice(1, earned); setGameCoins(30000); window.__barelyDebug.closeCompanyRule(); }, officeEarned);
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.match(await page.locator("#autoChipFull").innerText(), /^AI 待命$/);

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
      assert.match(reportStats, /員工來訪/);
      assert.match(reportStats, /公文/);
      assert.match(reportStats, /已處理/);
      assert.match(reportStats, /爛攤子/);
      assert.doesNotMatch(reportStats, /離職/);
      assert.equal(await page.evaluate(() => { const el = document.querySelector("#reportStats .stat-card-docs"); const grid = el?.closest(".stats-grid"); return Boolean(el && grid && el.classList.contains("stat-card-wide") && el.getBoundingClientRect().width >= grid.getBoundingClientRect().width - 1); }), true, "公文卡片跨滿整列");
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /放置狀態/);
      assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s*\$[\d.]+ \(公司\) × [\d.]+ \(立場\) × [\d.]+ \(壓力 \d+%\) = \$[\d.]+\/s/);
      assert.match(await page.locator("#reportDayNote").innerText(), /事件計算/);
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
      assert.equal(await page.locator("#bossHint").isVisible(), false, "規則提示不再每張卡顯示");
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
        [1, "B 公司 · 畫餅文創", "給年輕人舞台", /年輕人的舞台/, "stage", "接受舞台"],
        [2, "C 公司 · 狼性新創", "擁抱變化", /擁抱變化/, "pivot", "擁抱變化"],
        [3, "D 公司 · 家族實業", "老闆不會虧待你", /明年一定調薪/, "loyal", "相信明年"],
      ];
      for (const [company, title, motto, rule, stance, stanceLabel] of expectations) {
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#whiteboardMotto").innerText(), motto);

        await page.evaluate((index) => window.__barelyDebug.openCompanyRule(index), company);
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
        assert.equal(await page.locator("#companyRuleTitle").innerText(), title);
        assert.match(await page.locator("#companyRuleLabel").innerText(), rule);
        assert.match(await page.locator("#companyRuleDesc").innerText(), /金幣|事件|跟著衝|老闆|舞台|重來|共體時艱/);
        assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 2);
        assert.equal(await page.locator("#companyRuleConfirm").isVisible(), false);
        assert.equal(await page.locator("#companyRuleIntern").isVisible(), company === 3);

        await page.locator(`#companyRuleEffects .company-rule-choice[data-stance="${stance}"]`).click();
        await page.waitForTimeout(200);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), false);
        assert.equal(await page.evaluate((index) => window.__barelyDebug.getState().companyStances[index], company), stance);

        await page.locator("#reportButton").click();
        await page.waitForTimeout(200);
        const dayNote = await page.locator("#reportDayNote").innerText();
        assert.doesNotMatch(dayNote, /目前立場|立場累積/);
        await page.locator("#reportClose").click();
        await page.waitForTimeout(120);

      }

      await page.evaluate(() => { setGameResignCount(4); setGameCompany(4); });
      await page.waitForTimeout(250);
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "終於當老闆");
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleTitle").innerText(), "E 公司 · 自己的工作室");
      assert.equal(await page.locator("#companyRuleConfirm").isVisible(), true);
      assert.equal(await page.locator("#companyRuleConfirm").innerText(), "確認經營方向");
      assert.equal(
        await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")),
        true,
      );
      await page.locator("#companyRuleConfirm").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#whiteboardRank").innerText(), "KPI：有呼吸就好");
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作不是生活");
      assert.equal(await page.locator("#deskRankTitle").innerText(), "隨緣系創辦人");
      assert.ok(
        await page.locator("#whiteboardRank").evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
      );

      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "hustle" }));
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#whiteboardRank").innerText(), "KPI：把公司當家");
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作就是生活");
      assert.equal(await page.locator("#deskRankTitle").innerText(), "大家庭創辦人");

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /目前立場|立場累積/);
      await page.locator("#reportClose").click();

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

test("barely-working stance choices swap income and pressure rules", { skip: !hasChromium }, async () => {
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
          await page.locator("#reportButton").click();
          await page.waitForTimeout(150);
          const note = await page.locator("#reportDayNote").innerText();
          const income = /× ([\d.]+) \(立場\)/.exec(note);
          const pressure = /× ([\d.]+) \(事件係數\)/.exec(note);
          assert.ok(income && pressure, note);
          snapshots.push({ stance, income: income[1], pressure: pressure[1], note });
          await page.locator("#reportClose").click();
          await page.waitForTimeout(120);
        }
        assert.notEqual(snapshots[0].income, snapshots[1].income, `${company} 公司：兩種立場的收入規則要不同`);
        assert.notEqual(snapshots[0].pressure, snapshots[1].pressure, `${company} 公司：兩種立場的事件規則要不同`);
        assert.doesNotMatch(snapshots[0].note, /目前立場|立場累積/);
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

test("barely-working company rule modal opens once on first C-F entry", { skip: !hasChromium }, async () => {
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
            companyRuleSeen: {},
          }));
          sessionStorage.setItem("barely-rule-seeded", "1");
        }
      });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.locator("#startButton").click();
      await page.waitForTimeout(900);

      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleTitle").innerText(), "D 公司 · 家族實業");
      assert.equal(await page.locator("#companyRuleCompany").innerText(), "公司報到");
      assert.match(await page.locator("#companyRuleLabel").innerText(), /明年一定調薪/);
      assert.equal(await page.locator("#companyRuleIntern").isVisible(), true);
      assert.equal(await page.locator("#companyRuleInternBody").innerText(), "自動以「穩健方式」處理擱置超過 60 秒的一般公文。");
      assert.equal(await page.locator("#whiteboardMotto").innerText(), "老闆不會虧待你");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);

      await page.locator("#companyRuleEffects .company-rule-choice").first().click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportRuleButton").isVisible(), true);
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportModal").isVisible(), false);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleIntern").isVisible(), true);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 0);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-stance-info").count(), 1);
      assert.match(await page.locator("#companyRuleModal").innerText(), /目前立場/);
      assert.match(await page.locator("#companyRuleModal").innerText(), /立場累積\s*保守 \d+｜反抗 \d+/);
      assert.doesNotMatch(await page.locator("#companyRuleModal").innerText(), /立場已鎖定。/);
      await page.locator("#companyRuleClose").click();
      await page.waitForTimeout(100);

      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await page.locator("#startButton").click();
      await page.waitForTimeout(900);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), false);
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
    await page.locator("#queueButton").tap();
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
      await page.locator("#companyRuleEffects .company-rule-choice").first().click();

      const titles = [];
      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      titles.push(await page.locator("#bossTitle").innerText());
      assert.match(titles[0], /明天.*轉型/);
      await page.locator("#bossSoftAction").click({ force: true });
      await page.waitForTimeout(200);
      await continueBoss(page);

      for (let draw = 0; draw < 6; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
        titles.push(await page.locator("#bossTitle").innerText());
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
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(100);
      await page.locator("#companyRuleConfirm").click();
      await page.waitForTimeout(100);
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
          save.companyRuleSeen = { ...(save.companyRuleSeen || {}), 4: true };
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
      assert.equal(await page.locator("#bossStoryKicker").innerText(), "故事線 · 前老闆 1/3");
      assert.match(await page.locator("#bossTitle").innerText(), /前老闆傳訊，你以前那塊現在沒人會/);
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
      });
      await page.waitForTimeout(250);
      if (await page.locator("#companyRuleModal").isVisible()) {
        await page.locator("#companyRuleConfirm").click();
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
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "pivot", 3: "loyal" });
      });
      await page.waitForTimeout(200);
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleConfirm").innerText(), "確認經營方向");
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")), true);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').getAttribute("aria-pressed"), "true");
      await page.evaluate(() => window.__barelyDebug.clearToasts());
      await page.locator("#companyRuleModal .modal-backdrop").click({ position: { x: 8, y: 8 } });
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.match(await page.locator("#toast").innerText(), /請先確認經營方向/);
      await page.locator("#companyRuleConfirm").click();
      await page.waitForTimeout(100);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /目前立場|立場累積/);
      assert.match(await page.locator("#reportDayNote").innerText(), new RegExp(`收入來源\\s*\\$${COMPANY_BASE_INCOME[4].toFixed(2)} \\(公司\\) × 1\\.10 \\(立場\\) × [\\d.]+ \\(壓力 \\d+%\\) = \\$[\\d.]+/s`));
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
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "pivot", 3: "leave" });
      });
      await page.waitForTimeout(200);
      await page.evaluate(() => window.__barelyDebug.openCompanyRule(4));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleConfirm").innerText(), "確認經營方向");
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")), true);
      await page.locator('#companyRuleEffects .company-rule-choice[data-stance="hustle"]').click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="hustle"]').evaluate((element) => element.classList.contains("is-selected")), true);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="hustle"]').getAttribute("aria-pressed"), "true");
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")), false);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').getAttribute("aria-pressed"), "false");
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.stance), "hustle");
      await page.locator("#companyRuleConfirm").click();
      await page.waitForTimeout(100);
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
      assert.doesNotMatch(await page.locator("#desktopReportDayNote").innerText(), /放置狀態/);
      assert.match(await page.locator("#desktopReportDayNote").innerText(), /收入來源\s*\$[\d.]+ \(公司\) × [\d.]+ \(立場\) × [\d.]+ \(壓力 \d+%\) = \$[\d.]+\/s/);
      assert.match(await page.locator("#desktopReportDayNote").innerText(), /事件計算\s*\$[\d.]+\/s \(基礎收入\) × [\d.]+ \(事件係數\) = \$[\d.]+\/s \(事件基準\)/);
      assert.equal(await page.locator("#desktopMakeReceiptButton").isVisible(), true);
      assert.equal(await page.locator("#desktopReceiptImage").isVisible(), false);
      assert.equal(await page.locator("#reportButton").isVisible(), false);

      await page.locator("#deskReportButton").click({ force: true });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportModal").isVisible(), true);
      const reportLayout = await page.evaluate(() => {
        const card = document.querySelector("#reportModal .modal-card").getBoundingClientRect();
        const layout = getComputedStyle(document.querySelector("#reportModal .report-layout"));
        const summary = document.querySelector("#reportModal .report-summary").getBoundingClientRect();
        const receipt = document.querySelector("#reportModal .receipt-section").getBoundingClientRect();
        return { cardWidth: card.width, display: layout.display, summaryLeft: summary.left, summaryRight: summary.right, receiptLeft: receipt.left };
      });
      assert.ok(reportLayout.cardWidth >= 1000);
      assert.equal(reportLayout.display, "grid");
      assert.ok(reportLayout.summaryRight <= reportLayout.receiptLeft + 1);
      await page.locator("#reportClose").click();
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }

    const mobile = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await mobile.page.locator("#startButton").click();
      await mobile.page.waitForTimeout(200);
      assert.equal(await mobile.page.locator("#desktopSidebar").isVisible(), false);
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

      await page.evaluate(() => window.__barelyDebug.setBossCounts(100, 100));
      await page.waitForFunction(
        () => document.querySelector("#desktopReportStats .stat-card-docs .stat-row")?.innerText.includes("100"),
        null,
        { timeout: 3000 },
      );
      const docsCard = await page.evaluate(() => {
        const card = document.querySelector("#desktopReportStats .stat-card-docs");
        const rows = [...card.querySelectorAll(".stat-row")].map((row) => ({
          text: row.innerText.replace(/\s+/g, " ").trim(),
          scrollWidth: row.scrollWidth,
          clientWidth: row.clientWidth,
        }));
        const leave = document.querySelector("#desktopReportStats .stat-card-leave");
        return {
          label: card.querySelector(".stat-label").innerText,
          rows,
          leaveLabel: leave?.querySelector(".stat-label").innerText ?? null,
          leaveValue: leave ? leave.querySelector(".stat-value").innerText.replace(/\s+/g, " ").trim() : null,
        };
      });
      assert.equal(docsCard.label, "公文");
      assert.equal(docsCard.rows[0].text, "已處理 100");
      assert.match(docsCard.rows[1].text, /^爛攤子 \d+$/);
      assert.ok(docsCard.rows.every((row) => row.scrollWidth <= row.clientWidth + 1));
      assert.equal(docsCard.leaveLabel, "辭退老闆");
      assert.match(docsCard.leaveValue, /^\d+次$/);

      await page.locator("#deskReportButton").click({ force: true });
      await page.waitForTimeout(150);
      const modalDocs = await page.evaluate(() => {
        const card = document.querySelector("#reportStats .stat-card-docs");
        return {
          label: card.querySelector(".stat-label").innerText,
          rows: [...card.querySelectorAll(".stat-row")].map((row) => row.innerText.replace(/\s+/g, " ").trim()),
        };
      });
      assert.equal(modalDocs.label, "公文");
      assert.equal(modalDocs.rows[0], "已處理 100");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);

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

test("barely-working dodge defers without an aftermath thread", { skip: !hasChromium }, async () => {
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
        setGameCoins(500);
        window.__barelyDebug.startBoss();
      });
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 1\/3/);
      assert.equal(await page.locator("#bossDodge").isVisible(), true);
      assert.match(await page.locator("#bossDodgeReward").innerText(), /\+\$0/);
      await page.locator("#bossDodge").click();
      await page.waitForTimeout(250);
      assert.match(await page.locator("#bossResultText").innerText(), /先擱置/);
      assert.doesNotMatch(await page.locator("#bossResultRows").innerText(), /這件留下爛攤子/);
      assert.equal(await page.locator("#bossStoryKicker").isVisible(), true, "結果頁顯示故事進度");
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.lifetime.bossPlayedDead, 1);
      assert.equal(state.bossAftermath, null, "躲不留爛攤子");
      assert.equal(state.aftermathLog.length, 0);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(30000);
      });
      await page.waitForTimeout(500);
      assert.equal(await page.locator("#aftermathChip").count(), 0, "爛攤子 chip 已移除");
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

test("barely-working final week resolves one thread and records the run memory", { skip: !hasChromium }, async () => {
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
        setGameTime("2026-12-10T04:00:00Z");
        setGameOffice(3, 200000);
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(110000);
        window.__barelyDebug.setAftermathLog([
          { id: "thread-old-boss", source: "前老闆", choice: "excel", label: "那塊沒人會", rewardMultiplier: 0.9, pressureMultiplier: 1.2, status: "open" },
          { id: "thread-ai", source: "AI", choice: "stare", label: "它想要更多權限", rewardMultiplier: 1.15, pressureMultiplier: 1.1, status: "open" },
        ]);
      });
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(() => window.__barelyDebug.startFinalWeek()), true);
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#finalWeek").isVisible(), true);
      assert.match(await page.locator("#finalWeekTitle").innerText(), /最後一週：把爛攤子收好/);
      await page.locator("#finalWeekOpen").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator(".final-week-choice").count(), 1);
      await page.locator(".final-week-choice").first().click();
      await page.waitForTimeout(150);
      const resolved = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(resolved.finalWeek.triggered, true);
      assert.equal(resolved.finalWeek.resolvedId, "thread-old-boss");
      assert.equal(resolved.finalWeek.resolvedLabel, "前老闆");
      assert.equal(resolved.aftermathLog.find((entry) => entry.id === "thread-old-boss").status, "resolved");
      assert.equal(resolved.aftermathLog.find((entry) => entry.id === "thread-ai").status, "open", "非生效中的舊紀錄不列入最後一週");
      assert.equal(await page.locator("#finalWeek").isVisible(), false);

      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await finishRetire(page);
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.match(await page.locator("#epilogueMemory").innerText(), /處理 1 件爛攤子/);
      assert.doesNotMatch(await page.locator("#epilogueMemory").innerText(), /留下 1 件爛攤子/);
      assert.match(await page.locator("#epilogueMemory").innerText(), /最後處理了「前老闆」/);
      assert.equal(await page.locator("#epilogueFinalWeek").isVisible(), true);
      assert.match(await page.locator("#epilogueFinalWeekText").innerText(), /前老闆/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working final week auto-leaves open threads", { skip: !hasChromium }, async () => {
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
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(145000);
        window.__barelyDebug.setAftermathLog([
          { id: "auto-thread-1", source: "前老闆", choice: "excel", label: "那塊沒人會", rewardMultiplier: 0.9, pressureMultiplier: 1.2, status: "open" },
          { id: "auto-thread-2", source: "AI", choice: "stare", label: "它想要更多權限", rewardMultiplier: 1.15, pressureMultiplier: 1.1, status: "open" },
        ]);
        window.__barelyDebug.startFinalWeek();
      });
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#finalWeek").isVisible(), true);
      await page.waitForTimeout(20500);
      assert.equal(await page.locator("#finalWeek").isVisible(), false);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.finalWeek.resolvedId, "");
      assert.deepEqual(state.finalWeek.ignoredIds, ["auto-thread-1"]);
      assert.equal(state.aftermathLog.find((entry) => entry.id === "auto-thread-1").status, "left");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working assistant auto-processes queued documents and queue browsing", { skip: !hasChromium }, async () => {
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
        setGameCompany(3);
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setAutoCoffee(false);
        window.__barelyDebug.setPressure(0);
        window.__barelyDebug.setAssistantAuto(false);
        const old = Date.now() - 120000;
        window.__barelyDebug.setBossQueue([
          { id: "story_intern_1", companyIndex: 3, queuedAt: old, variantIndex: -1 },
          { id: "emp_wd_slacking", companyIndex: 3, queuedAt: old + 1000, variantIndex: -1 },
          { id: "emp_wd_potluck", companyIndex: 3, queuedAt: old + 2000, variantIndex: -1 },
        ]);
      });
      await page.waitForTimeout(150);
      // 開關關閉不處理
      assert.equal(await page.evaluate(() => window.__barelyDebug.assistantAutoProcess()), null);
      assert.equal((await page.evaluate(() => window.__barelyDebug.getQueue())).length, 3);
      assert.match(await page.locator("#autoChipFull").innerText(), /^工讀生 關閉$/);

      // 點擊 chip 打開開關立即處理最舊的一般公文，故事線跳過
      await page.locator("#autoChip").click();
      await page.waitForTimeout(200);
      assert.deepEqual(
        (await page.evaluate(() => window.__barelyDebug.getQueue())).map((entry) => entry.id),
        ["story_intern_1", "emp_wd_potluck"],
      );
      assert.match(await page.locator("#autoChipFull").innerText(), /^工讀生 · \d+s$/);

      // 冷卻中不處理，冷卻結束後處理下一件，故事線仍留著
      assert.equal(await page.evaluate(() => window.__barelyDebug.assistantAutoProcess()), null);
      const processed = await page.evaluate(() => {
        window.__barelyDebug.setAssistantCooldownUntil(0);
        return window.__barelyDebug.assistantAutoProcess();
      });
      assert.equal(processed.id, "emp_wd_potluck");
      assert.ok(processed.reward > 0, "助手獎勵折後仍入帳");
      assert.match(await page.locator("#toast").innerText(), /助手處理，獎勵 5 折/);
      assert.deepEqual(
        (await page.evaluate(() => window.__barelyDebug.getQueue())).map((entry) => entry.id),
        ["story_intern_1"],
      );

      // 公文切換：上一件/下一件、方向鍵、處理完自動跳下一件
      await page.evaluate(() => {
        window.__barelyDebug.setAssistantAuto(false);
        const now = Date.now();
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_slacking", companyIndex: 3, queuedAt: now, variantIndex: -1 },
          { id: "emp_wd_potluck", companyIndex: 3, queuedAt: now + 1, variantIndex: -1 },
          { id: "urgent_meeting", companyIndex: 3, queuedAt: now + 2, variantIndex: -1 },
        ]);
        window.__barelyDebug.openQueue();
      });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#bossTime").innerText(), "待處理 1/3");
      const firstTitle = await page.locator("#bossTitle").innerText();
      await page.locator("#bossNext").click();
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#bossTime").innerText(), "待處理 2/3");
      assert.notEqual(await page.locator("#bossTitle").innerText(), firstTitle);
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#bossTime").innerText(), "待處理 3/3");
      assert.equal(await page.locator("#bossNext").isDisabled(), true);
      await page.keyboard.press("ArrowLeft");
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#bossTime").innerText(), "待處理 2/3");
      assert.equal(await page.evaluate(() => window.__barelyDebug.getBossQueueIndex()), 1);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#bossResult").isVisible(), true);
      await page.locator("#bossResult").press("Enter");
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#bossRaid").isVisible(), true, "處理完自動跳下一件");
      assert.equal(await page.locator("#bossTime").innerText(), "待處理 2/2");
      await page.locator("#bossClose").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.equal((await page.evaluate(() => window.__barelyDebug.getQueue())).length, 2);

      // E 公司：有爛攤子時 AI 仍處理一般公文
      const aiFirst = await page.evaluate(() => {
        window.__barelyDebug.setCompanyStances({ 3: "loyal", 4: "calm" });
        setGameCompany(4);
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setPressure(0);
        window.__barelyDebug.setAssistantAuto(true);
        window.__barelyDebug.setAssistantCooldownUntil(0);
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_slacking", companyIndex: 4, queuedAt: Date.now() - 60000, variantIndex: -1 },
        ]);
        return window.__barelyDebug.assistantAutoProcess();
      });
      assert.equal(aiFirst.name, "AI");
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().bossAftermath), null, "AI 穩健處理清掉舊爛攤子、不留新的");
      const aiSecond = await page.evaluate(() => {
        window.__barelyDebug.setAssistantCooldownUntil(0);
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_potluck", companyIndex: 4, queuedAt: Date.now() - 60000, variantIndex: -1 },
        ]);
        return window.__barelyDebug.assistantAutoProcess();
      });
      assert.equal(aiSecond.id, "emp_wd_potluck", "有爛攤子仍處理一般公文");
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
      assert.equal(await page.locator("#aftermathChip").count(), 0);
      const automationBox = await page.locator(".today-bar").boundingBox();
      const retireBox = await page.locator("#resignButton").boundingBox();
      assert.ok(automationBox && retireBox && automationBox.y + automationBox.height <= retireBox.y + 1, "自動化設定在退休按鈕上方");
      assert.equal(await page.locator("#autoCoffeeToggle").isVisible(), true);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.match(await page.locator("#autoChipFull").innerText(), /^AI 待命$/);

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

      // AI chip 點擊開關
      await page.locator("#autoChip").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().assistantAutoEnabled), false);
      assert.match(await page.locator("#autoChipFull").innerText(), /^AI 關閉$/);
      await page.locator("#autoChip").click();
      await page.waitForTimeout(120);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().assistantAutoEnabled), true);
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
      // 新人須知最優先：教學走完前，一般公文生成被擋下
      await page.evaluate(() => window.__barelyDebug.scheduleBossGeneration(100));
      await page.waitForTimeout(600);
      assert.equal(
        await page.evaluate(() => window.__barelyDebug.getQueue().length),
        0,
        "教學公文送達前不生成一般公文",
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
      await page.evaluate(() => window.__barelyDebug.openQueue());
      await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 3000 });
      assert.match(await page.locator("#bossTitle").innerText(), /壓力會拖慢金幣/);
      assert.match(await page.locator("#bossDesc").innerText(), /金幣自動回收.*處理待辦公文.*存滿目標離職/);
      assert.match(await page.locator("#bossDesc").innerText(), /50%.*80%.*100%.*別讓它滿/);
      assert.doesNotMatch(await page.locator("#bossDesc").innerText(), /五家公司/);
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
      assert.equal(await page.locator("#bossTitle").innerText(), "新人須知：工作要換五次");
      assert.equal(await page.locator("#bossDesc").innerText(), "一路換五家公司，最後成立工作室、存滿退休。");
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

test("barely-working reading modal pauses automation, no auto-coffee spend in report", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(3); setGameResignCount(3); setPressure(80); });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#rageButton").count(), 0, "D 公司也沒有裸辭按鈕");

      // 閱讀 modal 暫停助手與新公文生成
      await page.evaluate(() => {
        // D 公司立場未選時規則 modal 關不掉，先選立場再關
        const stanceChoice = document.querySelector("#companyRuleEffects .company-rule-choice");
        if (stanceChoice) stanceChoice.click();
        window.__barelyDebug.closeCompanyRule();
        window.__barelyDebug.setAutoCoffee(false);
        window.__barelyDebug.setPressure(0);
      });
      // 先開報表再武裝助手與佇列，避免 live loop 在點擊前搶先處理
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => {
        window.__barelyDebug.setAssistantAuto(true);
        window.__barelyDebug.setAssistantCooldownUntil(0);
        window.__barelyDebug.setBossQueue([
          { id: "emp_wd_slacking", companyIndex: 3, queuedAt: Date.now() - 120000, variantIndex: -1 },
        ]);
      });
      assert.equal(await page.evaluate(() => window.__barelyDebug.assistantAutoProcess()), null, "報表開啟時助手暫停");
      assert.equal((await page.evaluate(() => window.__barelyDebug.getQueue())).length, 1);
      await page.locator("#reportClose").click();
      await page.waitForTimeout(150);
      const processed = await page.evaluate(() => window.__barelyDebug.assistantAutoProcess());
      assert.equal(processed.id, "emp_wd_slacking", "關閉報表後助手恢復");

      // 自動咖啡照常買，但不再追蹤/顯示花費
      await page.evaluate(() => {
        window.__barelyDebug.setCoins(5000);
        window.__barelyDebug.setAutoCoffee(true, 50);
        setPressure(80);
      });
      await page.waitForTimeout(1600);
      const todayAfterAutoCoffee = (await page.evaluate(() => window.__barelyDebug.getState())).today;
      assert.ok(todayAfterAutoCoffee.coffees > 0, "自動咖啡仍會購買");
      assert.equal("autoCoffeeSpend" in todayAfterAutoCoffee, false);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /自動咖啡花費/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
