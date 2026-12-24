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
  await page.evaluate(() => {
    if (window.__barelyDebug) window.__barelyDebug.setIdleIncomeEnabled(false);
  });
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
        unpaidLeave: document.querySelector("#unpaidLeaveEffects").textContent,
      }));
      assert.equal(daylight.kpi, "KPI：明年一定調薪");
      assert.ok(daylight.kpiScrollWidth <= daylight.kpiClientWidth + 1);
      assert.equal(daylight.overflowX, 0);
      assert.match(daylight.unpaidLeave, /今日剩餘收入 -10%/);

      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(300);
      assert.match(await page.evaluate(() => getComputedStyle(document.querySelector(".window")).backgroundImage), /rgb\(2, 6, 23\)/);

      await page.evaluate(() => { setGameTime("2026-12-10T11:00:00Z"); setGameCoins(550); });
      await page.waitForTimeout(300);
      assert.match(await page.locator("#resignButton").innerText(), /50% · 還差 550/);
      assert.match(await page.locator("#resignButton").getAttribute("aria-label"), /提離職進度 50%/);
      assert.equal(await page.locator("#resignButton .resign-progress").count(), 0);

      await page.evaluate(() => setGameCoins(1100));
      await page.waitForTimeout(300);
      assert.match(await page.locator("#resignButton").innerText(), /光榮離職/);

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
    for (const viewport of [{ width: 800, height: 600 }, { width: 320, height: 640 }, { width: 320, height: 480 }]) {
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

        if (viewport.width <= 370) {
          await page.evaluate(() => {
            setGameCompany(1);
            const bubble = document.querySelector("#employeeBubble");
            bubble.textContent = "新的一天，深呼吸。";
            bubble.classList.add("show");
          });
          await page.waitForTimeout(100);
          const bubble = await page.evaluate(() => {
            const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
            const phone = rect("#phone");
            const speech = rect("#employeeBubble");
            const desk = rect(".desk");
            return {
              phoneLeft: phone.left,
              phoneRight: phone.right,
              left: speech.left,
              right: speech.right,
              bottom: speech.bottom,
              deskTop: desk.top,
              zIndex: Number(getComputedStyle(document.querySelector("#employeeBubble")).zIndex),
              deskZ: Number(getComputedStyle(document.querySelector(".desk")).zIndex),
            };
          });
          assert.ok(bubble.bottom <= bubble.deskTop, "employee bubble should stay above the desk");
          assert.ok(bubble.left >= bubble.phoneLeft && bubble.right <= bubble.phoneRight);
          assert.ok(bubble.zIndex > bubble.deskZ);

          const pressureMeta = await page.evaluate(() => {
            const thresholds = document.querySelector("#pressureThresholds");
            const coffee = document.querySelector("#pressureCoffee");
            const row = thresholds.parentElement;
            const thresholdRect = thresholds.getBoundingClientRect();
            const coffeeRect = coffee.getBoundingClientRect();
            const rowRect = row.getBoundingClientRect();
            return {
              fontSize: parseFloat(getComputedStyle(row).fontSize),
              scrollWidth: row.scrollWidth,
              clientWidth: row.clientWidth,
              overlap: thresholdRect.right > coffeeRect.left + 0.5,
              left: thresholdRect.left,
              right: coffeeRect.right,
              rowLeft: rowRect.left,
              rowRight: rowRect.right,
              thresholdText: thresholds.textContent,
              coffeeText: coffee.textContent,
            };
          });
          assert.equal(pressureMeta.fontSize, 9);
          assert.ok(pressureMeta.scrollWidth <= pressureMeta.clientWidth + 1);
          assert.equal(pressureMeta.overlap, false);
          assert.ok(pressureMeta.left >= pressureMeta.rowLeft - 0.5);
          assert.ok(pressureMeta.right <= pressureMeta.rowRight + 0.5);
          assert.match(pressureMeta.thresholdText, /60 注意 · 80 失控/);
          assert.match(pressureMeta.coffeeText, /咖啡 -/);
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
          const eventValue = document.querySelector("#reportStats .stat-card-event .stat-value");
          const eventRect = eventValue.getBoundingClientRect();
          return {
            top: card.top,
            bottom: card.bottom,
            viewport: innerHeight,
            overflowY: getComputedStyle(body).overflowY,
            eventFont: parseFloat(getComputedStyle(eventValue).fontSize),
            eventHeight: eventRect.height,
            eventLineHeight: parseFloat(getComputedStyle(eventValue).lineHeight),
            eventWhiteSpace: getComputedStyle(eventValue).whiteSpace,
          };
        });
        assert.ok(modal.top >= 0);
        assert.ok(modal.bottom <= modal.viewport);
        assert.equal(modal.overflowY, "auto");
        assert.equal(modal.eventWhiteSpace, "nowrap");
        assert.ok(modal.eventFont >= 8);
        assert.ok(Math.abs(modal.eventHeight - modal.eventLineHeight) < 2);
        const generate = await page.locator("#makeReceiptButton").boundingBox();
        assert.ok(generate.y >= 0);
        assert.ok(generate.y + generate.height <= modal.viewport);

        await page.locator("#reportClose").click();
        await page.waitForTimeout(100);
        if (viewport.width <= 480) {
          await page.evaluate(() => window.__barelyDebug.startBoss());
          await page.waitForTimeout(150);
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
          const bubble = document.querySelector("#employeeBubble").getBoundingClientRect();
          return {
            gap: head.top - bubble.bottom,
            whiteboardOpacity: getComputedStyle(document.querySelector(".whiteboard")).opacity,
          };
        });
        assert.ok(employee.gap >= 10 && employee.gap <= 20, `employee bubble gap should be about 15px at ${viewport.width}px: ${employee.gap}`);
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
      assert.equal(await page.locator("#pressureEffect").innerText(), "效率正常");
      assert.equal(await page.locator("#pressureThresholds").innerText(), "60 注意 · 80 失控");
      assert.equal(await page.locator("#pressureCoffee").innerText(), "咖啡 -32 · 22s");
      assert.equal(await page.locator(".pressure-marker").count(), 2);

      await page.evaluate(() => { setGameCompany(0); setPressure(80); window.__barelyDebug.startBoss(); });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#pressureEffect").innerText(), "收入 -12% | 雷包出現變慢");
      const bossLayout = await page.evaluate(() => {
        const phone = document.querySelector("#phone").getBoundingClientRect();
        const card = document.querySelector(".boss-card").getBoundingClientRect();
        const countdown = document.querySelector("#bossCountdown").getBoundingClientRect();
        const actions = document.querySelector("#bossActions").getBoundingClientRect();
        return {
          phoneWidth: phone.width,
          phoneHeight: phone.height,
          cardWidth: card.width,
          cardHeight: card.height,
          actionGap: actions.top - countdown.bottom,
        };
      });
      assert.ok(bossLayout.cardWidth <= bossLayout.phoneWidth - 20, "boss card should sit inside the phone width");
      assert.ok(bossLayout.cardHeight < bossLayout.phoneHeight - 20, "boss card should not fill the phone height");
      assert.ok(bossLayout.actionGap < 40, `choices should stay near the countdown, got ${bossLayout.actionGap}`);
      await page.locator("#bossExcel").click({ force: true });
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#bossResult").isVisible(), true);
      assert.equal(await page.locator("#bossActions").isVisible(), false);
      assert.equal(await page.locator("#bossTime").isVisible(), false);
      assert.equal(await page.locator("#bossContinue").count(), 0);
      const resultText = await page.locator("#bossResultText").innerText();
      assert.match(resultText, /\n/);
      assert.match(resultText, /壓力 -30/);
      assert.doesNotMatch(resultText, /賭對了|賭輸了|理智/);
      await continueBoss(page);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.equal(await page.locator("#pressureText").innerText(), "50%");
      assert.equal(await page.locator("#pressureEffect").innerText(), "效率正常");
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
        ["手沖單品", "-$300", "pour-over.svg"],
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

      await page.evaluate(() => { setGameCompany(2); setGameCoins(100000); setPressure(50); });
      await page.waitForTimeout(120);
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(80);
      const latteState = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(latteState.pressure, 10);
      assert.equal(latteState.coins, 99965);
      assert.equal(await page.locator("#employeeBubble").innerText(), "加了奶，是給靈魂最後的溫柔。");

      await page.evaluate(() => { setGameCompany(0); setGameCoins(1000); setPressure(50); });
      await page.waitForTimeout(120);
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(80);
      let state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.today.coffees, 1);
      assert.equal(state.pressure, 18);
      assert.equal(state.coins, 990);
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$10");
      assert.equal(await page.locator("#employeeBubble").innerText(), "只要有咖啡因，口感只是細節。");

      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(80);
      state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.today.coffees, 2);
      assert.equal(state.pressure, 0);
      assert.equal(state.coins, 980);
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$10");

      const normalIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      await page.evaluate(() => setPressure(80));
      await page.waitForTimeout(80);
      const pressuredIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      assert.ok(Math.abs(pressuredIncome / normalIncome - 0.88) < 1e-9);
      assert.equal(await page.evaluate(() => window.__barelyDebug.customerDelayMultiplier()), 1.25);
      await page.locator("#coffeeButton").click();
      await page.waitForTimeout(80);
      state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.pressure, 48);
      assert.equal(await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer")), normalIncome);
      assert.equal(await page.evaluate(() => window.__barelyDebug.customerDelayMultiplier()), 1);

      await page.evaluate(() => setPressure(0));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#coffeeButton").isDisabled(), true);
      assert.equal(await page.locator("#employeeButton").isDisabled(), false);
      const beforeFull = await page.evaluate(() => window.__barelyDebug.getState());
      await page.keyboard.press("c");
      await page.keyboard.press("Space");
      await page.waitForTimeout(120);
      const afterFull = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(afterFull.coins, beforeFull.coins);
      assert.equal(afterFull.pressure, 0);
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

test("barely-working workday clock switches income windows", { skip: !hasChromium }, async () => {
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
        chip: document.querySelector("#todayText").textContent,
        tone: document.querySelector("#todayChip").dataset.tone,
        calendar: document.querySelector("#calendarCountdown").textContent,
        closed: Boolean(document.querySelector("#closedCard")),
      }));

      await page.evaluate(() => setGameProgress(0));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "08:00", chip: "開工紅利 收入×1.1", tone: "morning", calendar: localCalendarLabel(), closed: false });

      const posterNotes = ["明天\n記得\n帶面具", "開會\n記得\n閉嘴", "老闆\n說的\n都對", "不要\n眼神\n接觸", "裝忙\n眉頭\n皺緊", "力拼\n準時\n下班", "群組\n一律\n沒看到"];
      for (let slot = 0; slot < posterNotes.length; slot += 1) {
        await page.evaluate((progress) => setGameProgress(progress), (slot + 0.5) / posterNotes.length);
        await page.waitForTimeout(80);
        assert.equal(await page.evaluate(() => document.querySelector("#posterNote").textContent), posterNotes[slot]);
      }

      await page.evaluate(() => setGameProgress(0.5));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "15:30", chip: "一般時段 · 收入×1.0", tone: "normal", calendar: localCalendarLabel(), closed: false });

      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "21:30", chip: "收工衝刺 收入×1.2", tone: "evening", calendar: localCalendarLabel(), closed: false });

      await page.evaluate(() => setGameCompany(1));
      await page.waitForTimeout(150);
      await page.evaluate(() => setGameProgress(0.9));
      await page.waitForTimeout(100);
      assert.equal((await read()).chip, "收工衝刺 收入×1.5");

      await page.evaluate(() => setGameCompany(1));
      await page.waitForTimeout(150);
      await page.evaluate(() => setGameProgress(0.78));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "19:42", chip: "一般時段 · 收入×1.0", tone: "normal", calendar: localCalendarLabel(), closed: false });
      await page.evaluate(() => setGameProgress(0.79));
      await page.waitForTimeout(100);
      assert.deepEqual(await read(), { clock: "19:51", chip: "收工衝刺 收入×1.5", tone: "evening", calendar: localCalendarLabel(), closed: false });
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working rage quit advances to the next company", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(0); setPressure(80); });
      await page.waitForTimeout(150);
      await page.locator("#rageButton").click({ force: true });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#rageConfirmModal").isVisible(), true);
      assert.match(await page.locator("#rageConfirmEffects").innerText(), /存款歸零（轉入累計賠償），前往下一家公司/);
      await page.locator("#rageConfirmConfirm").click();
      await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 7000 });
      await page.locator("#rehireButton").click();
      await page.waitForTimeout(600);
      const after = await page.evaluate(() => ({
        company: window.__barelyDebug.getState().companyIndex,
        rageQuits: window.__barelyDebug.getState().rageQuitCount,
        today: window.__barelyDebug.getState().today.earned,
        pressure: window.__barelyDebug.getState().pressure,
        clock: document.querySelector("#clockTime").textContent,
      }));
      assert.equal(after.company, 1);
      const pacing = await page.evaluate(() => window.__barelyDebug.getPacingReport());
      assert.equal(pacing.companies[0].companyIndex, 0);
      assert.equal(pacing.companies[0].reason, "rage");
      assert.equal(pacing.companies[1].companyIndex, 1);
      assert.equal(pacing.companies[1].reason, "in-progress");
      assert.equal(after.rageQuits, 1);
      assert.equal(after.today, 0);
      assert.equal(after.pressure, 0);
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

test("barely-working public rest reduces pressure and income", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameCompany(4); setPressure(60); });
      await page.waitForTimeout(150);
      const incomeBefore = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("boss"));
      assert.equal(await page.locator("#rageButton").innerText(), "公休");
      await page.locator("#rageButton").click({ force: true });
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#unpaidLeaveModal").isVisible(), true);
      assert.match(await page.locator("#unpaidLeaveEarned").innerText(), /目前壓力 60%，公休後 -30，今日剩餘收入 -10%/);
      assert.match(await page.locator("#unpaidLeaveEffects").innerText(), /壓力 -30/);
      assert.match(await page.locator("#unpaidLeaveEffects").innerText(), /今日剩餘收入 -10%/);

      await page.locator("#unpaidLeaveConfirm").click();
      await page.waitForTimeout(350);
      const next = await page.evaluate(() => ({
        publicRest: window.__barelyDebug.getState().today.publicRest,
        pressure: window.__barelyDebug.getState().pressure,
        employee: getComputedStyle(document.querySelector("#employee")).visibility,
        modalHidden: document.querySelector("#unpaidLeaveModal").hidden,
        rageHidden: document.querySelector("#rageButton").hidden,
        incomeAfter: window.__barelyDebug.incomeMultiplier("boss"),
      }));
      assert.equal(next.publicRest, true);
      assert.equal(next.pressure, 30);
      assert.equal(next.employee, "visible");
      assert.equal(next.modalHidden, true);
      assert.equal(next.rageHidden, true);
      assert.ok(Math.abs(next.incomeAfter / incomeBefore - 0.9) < 0.001);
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
  const thresholds = [1100, 1750, 3800, 7000];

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
      assert.equal(await page.locator("#studioStartupFund").innerText(), "$6,900");
      assert.equal(await page.locator("#studioOpenStep").isVisible(), false);
      assert.match(await page.locator("#studioNameStep").innerText(), /前四份工作累積的精神賠償金/);

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#studioOpenStep").isVisible(), true);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /創業基金|6,900/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /AI 代理接手/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /每 20 秒收走桌上金幣；每 30 秒處理 1 個天空事件（50% 獎勵／50% 壓力）/);
      assert.match(await page.locator("#studioOpenStep").innerText(), /辦公室裝潢/);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-ai svg").count(), 2);
      assert.equal(await page.locator("#studioOpenStep .studio-tip-icon-office svg").count(), 1);
      assert.doesNotMatch(await page.locator("#studioOpenStep").innerText(), /🤖|🛋|☁/);

      await page.locator("#startStudioButton").click({ force: true });
      await page.waitForTimeout(350);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.companyIndex, 4);
      assert.equal(state.coins, 6900);
      assert.equal(state.startingCapital, 6900);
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
        chip: document.querySelector("#todayText").textContent,
        calendar: document.querySelector("#calendarCountdown").textContent,
        sign: document.querySelector("#signSubtitle").textContent,
        earned: window.__barelyDebug.getState().today.earned,
      }));
      assert.ok(overtime.earned > 300);
      assert.equal(overtime.clock, "23:00+");
      assert.equal(overtime.date, "已達標");
      assert.equal(overtime.zone, "目標達成");
      assert.equal(overtime.chip, "已達標");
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
      assert.match(await page.locator("#reportStats").innerText(), new RegExp(`\\$${before.today.earned}`));
      await page.locator("#reportClose").click();

      await page.evaluate(() => setGameCompany(1));
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(after.today.earned, 0);
      assert.equal(after.lifetime.earned, lifetimeBefore);
      assert.equal(after.pressure, 0);
      assert.equal(await page.locator("#clockTime").innerText(), "08:00");

      await page.locator("#reportButton").click();
      await page.waitForTimeout(200);
      assert.match(await page.locator("#reportStats").innerText(), /\$0/);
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
      assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s+雷包 ×1.00｜日常干擾 ×1.00｜突發事件 ×1.00/);
      await page.locator("#reportClose").click();

      await page.evaluate(() => { setGameCompany(1); setPressure(80); });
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
      assert.deepEqual(order.slice(-2), ["muteButton", "homeButton"]);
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
      assert.equal(state.today.earned, 220);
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

test("barely-working intern unlock and auto-collect chip", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => { setGameTime("2026-12-10T04:00:00Z"); setGameCompany(0); });
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#autoChip").isVisible(), false);

      for (const company of [1, 2]) {
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(100);
        assert.equal(await page.locator("#autoChip").isVisible(), false);
      }

      await page.evaluate(() => setGameCompany(3));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.equal(await page.locator("#autoChipFull").innerText(), "工讀生收幣 60s");
      assert.match(await page.locator("#autoChipCountdown").innerText(), /^1:00$/);
      assert.equal(await page.locator("#autoChipSkyCountdown").isVisible(), false);
      assert.equal(await page.locator("#autoChip .auto-chip-coin").isVisible(), true);
      assert.equal(await page.locator("#autoChip .auto-chip-event").isVisible(), false);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /工讀生收幣：每 60 秒/);

      await page.evaluate(() => window.__barelyDebug.openCompanyRule(3));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleTitle").innerText(), "D 公司 · 家族實業");
      assert.equal(await page.locator(".company-rule-report-hint").innerText(), "選一個立場；選後鎖定，之後可在生存明細查看。");
      assert.equal(await page.locator("#companyRuleIntern").isVisible(), true);
      assert.match(await page.locator("#companyRuleInternBody").innerText(), /每 60 秒/);
      await page.locator("#companyRuleEffects .company-rule-choice").first().click();
      await page.waitForTimeout(100);

      await page.evaluate(() => setGameCompany(4));
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.equal(await page.locator("#autoChipFull").innerText(), "AI");
      assert.match(await page.locator("#autoChipCountdown").innerText(), /^0:\d{2}$/);
      assert.match(await page.locator("#autoChipSkyCountdown").innerText(), /^(0:\d{2}|待命)$/);
      assert.equal(await page.locator("#autoChipSep").isVisible(), false);
      assert.equal(await page.locator("#autoChipSkyDivider").isVisible(), true);
      assert.equal(await page.locator("#autoChip .auto-chip-coin").isVisible(), true);
      assert.equal(await page.locator("#autoChip .auto-chip-event").isVisible(), true);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /AI 收幣：每 20 秒/);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /天空事件：每 30 秒處理 1 個（50% 獎勵／50% 壓力）/);

      await page.evaluate(() => { setGameCoins(0); window.__barelyDebug.dropCoins(3); });
      const before = await page.evaluate(() => window.__barelyDebug.getState().coins);
      await page.evaluate(() => window.__barelyDebug.collectAllCoins("intern"));
      await page.waitForTimeout(400);
      const after = await page.evaluate(() => window.__barelyDebug.getState().coins);
      assert.ok(after > before);
      assert.equal(await page.locator("#coinLayer .coin").count(), 0);

      await page.evaluate(() => {
        window.__barelyDebug.clearToasts();
        setGameCoins(0);
        setGameOffice(1, 0);
        window.__barelyDebug.setPressure(0);
        window.__barelyDebug.spawnSky();
      });
      await page.waitForTimeout(100);
      const aiSkyBefore = await page.evaluate(() => ({
        coins: window.__barelyDebug.getState().coins,
        pressure: window.__barelyDebug.pressure(),
      }));
      const handled = await page.evaluate(() => window.__barelyDebug.handleAiSky());
      await page.waitForTimeout(150);
      const aiSkyAfter = await page.evaluate(() => ({
        coins: window.__barelyDebug.getState().coins,
        pressure: window.__barelyDebug.pressure(),
      }));
      assert.equal(handled, true);
      assert.ok(aiSkyAfter.coins > aiSkyBefore.coins);
      assert.ok(aiSkyAfter.pressure > aiSkyBefore.pressure);
      assert.match(await page.locator("#toast").innerText(), /AI 代理處理：/);
      assert.match(await page.locator("#toast").innerText(), /壓力 \+/);
      assert.match(await page.locator("#toast").innerText(), /（50%）/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working sky toast replaces itself and never queues", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 390, height: 844 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      const skyOptions = { key: "sky", replace: true, dropWhenBusy: true, dropOnPreempt: true };
      await page.evaluate((options) => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.toast("日常干擾", 1600, 0, options);
        window.__barelyDebug.toast("圖鑑解鎖", 800, 1);
      }, skyOptions);
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#toast").innerText(), "圖鑑解鎖");
      await page.waitForTimeout(900);
      assert.equal(await page.locator("#toast").evaluate((element) => element.classList.contains("show")), false);
      assert.equal(await page.locator("#toast").innerText(), "圖鑑解鎖");

      await page.evaluate((options) => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.toast("第一次干擾", 1600, 0, options);
      }, skyOptions);
      await page.waitForTimeout(100);
      await page.evaluate((options) => window.__barelyDebug.toast("第二次干擾", 1600, 0, options), skyOptions);
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#toast").innerText(), "第二次干擾");
      await page.waitForTimeout(1700);
      assert.equal(await page.locator("#toast").evaluate((element) => element.classList.contains("show")), false);

      await page.evaluate((options) => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.toast("重要通知", 800, 0);
        window.__barelyDebug.toast("被丟棄的干擾", 1600, 0, options);
      }, skyOptions);
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#toast").innerText(), "重要通知");
      await page.waitForTimeout(900);
      assert.notEqual(await page.locator("#toast").innerText(), "被丟棄的干擾");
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
      assert.match(await page.locator("#reportDayNote").innerText(), /雷包 ×0\.90｜日常干擾 ×0\.90｜突發事件 ×1\.20/);
      await page.locator("#reportRuleButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 1);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="boundary"]').evaluate((element) => element.classList.contains("is-selected")), true);
      assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="boundary"]').isDisabled(), true);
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

test("barely-working boss pressure meter drives the next raid", { skip: !hasChromium }, async () => {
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
      const baseIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      await page.evaluate(() => window.__barelyDebug.setPressure(55));
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#pressureText").innerText(), "55%");
      assert.equal(await page.evaluate(() => window.__barelyDebug.pressure()), 55);
      assert.equal(await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer")), baseIncome);
      await page.evaluate(() => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.setPressure(60);
      });
      await page.waitForTimeout(500);
      assert.equal(await page.locator("#pressureBar").getAttribute("data-level"), "warn");
      assert.equal(await page.locator("#pressureEffect").innerText(), "效率正常");
      assert.equal(await page.locator("#toast").innerText(), "");
      assert.match(
        await page.locator("#pressureFill").evaluate((element) => getComputedStyle(element).backgroundColor),
        /^rgba?\(249, 115, 22(?:, 1)?\)$/,
      );
      await page.evaluate(() => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.setPressure(80);
      });
      await page.waitForTimeout(80);
      assert.match(await page.locator("#toast").innerText(), /壓力 80%/);
      assert.match(await page.locator("#toast").innerText(), /收入 -12% \| 雷包出現變慢。喝杯咖啡買回效率/);
      assert.equal(await page.locator("#pressureBar").getAttribute("data-level"), "high");
      const highIncome = await page.evaluate(() => window.__barelyDebug.incomeMultiplier("customer"));
      assert.ok(Math.abs(highIncome / baseIncome - 0.88) < 1e-9);
      assert.equal(await page.evaluate(() => window.__barelyDebug.customerDelayMultiplier()), 1.25);
      await page.evaluate(() => window.__barelyDebug.clearToasts());
      await page.mouse.move(180, 300);
      await page.evaluate(() => window.__barelyDebug.setPressure(100));
      await page.waitForTimeout(300);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.equal(await page.evaluate(() => window.__barelyDebug.pressure()), 100);
      await page.evaluate(() => {
        window.__barelyDebug.setPressure(0);
        window.__barelyDebug.scheduleBoss(100);
      });
      await page.waitForTimeout(1300);
      assert.equal(await page.locator("#bossRaid").isVisible(), true);
      assert.equal(await page.locator("#bossTime").innerText(), "12s");
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(150);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#bossRaid").isVisible(), false);
      assert.equal(await page.locator("#pressureText").innerText(), "0%");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});



test("barely-working boss aftermath carries into the next boss", { skip: !hasChromium }, async () => {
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
        setGameCoins(500);
        window.__barelyDebug.scheduleBoss(100);
      });
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 1\/3/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      const pending = await page.evaluate(() => window.__barelyDebug.getState().bossAftermath);
      assert.equal(pending.choice, "excel");
      assert.equal(pending.label, "事情只是暫時壓住");
      assert.match(await page.locator("#bossResultText").innerText(), /新的未爆彈/);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCoins(0);
        window.__barelyDebug.scheduleBoss(100);
      });
      await page.waitForTimeout(1300);
      assert.equal(await page.locator("#bossAftermath").isVisible(), true);
      assert.match(await page.locator("#bossAftermath").innerText(), /事情只是暫時壓住/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.match(await page.locator("#bossResultText").innerText(), /未爆彈解除/);
      await continueBoss(page);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().bossAftermath), null);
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
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.equal(await page.locator("#bossRaid").isVisible(), true);
      assert.equal(await page.locator("#bossStoryKicker").isVisible(), true);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 1\/3/);
      assert.equal(await page.locator("#bossTime").innerText(), "18s");
      assert.equal(await page.locator("#bossRecap").isVisible(), false);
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
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 2\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /上次你幫他救火/);
      assert.doesNotMatch(await page.locator("#bossRecap").innerText(), /上次：上次/);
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
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 3\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /上次你把他擋在窗口外/);
      assert.doesNotMatch(await page.locator("#bossRecap").innerText(), /上次：上次/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.old_boss), "mentor");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameOffice(3, 200000);
        setGameCoins(110000);
      });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#retireConfirmModal").isVisible(), true);
      await page.locator("#retireConfirmStart").click();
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

test("barely-working intern story changes auto-collect pace and retirement", { skip: !hasChromium }, async () => {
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
        setGameCompany(3);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 工讀生 1\/3/);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /每 60 秒/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "teach");
      assert.match(await page.locator("#autoChip").getAttribute("title"), /每 45 秒/);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(30000);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 工讀生 2\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /教他收幣/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "keep");
      assert.match(await page.locator("#autoChip").getAttribute("title"), /每 17 秒/);
      await continueBoss(page);

      await page.evaluate(() => setGameCoins(60000));
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 工讀生 3\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /留下他/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.intern), "mentor");
      assert.match(await page.locator("#autoChip").getAttribute("title"), /每 15 秒/);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameOffice(3, 200000);
        setGameCoins(110000);
      });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.match(await page.locator("#epilogueStoryKicker").innerText(), /工讀生線/);
      assert.match(await page.locator("#epilogueStoryText").innerText(), /AI 的主管/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working AI story changes sky handling and retirement", { skip: !hasChromium }, async () => {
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
        setGameCompany(1);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · AI 1\/3/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "adopt");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(3);
        setGameCoins(500);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · AI 2\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /讓 AI 接手/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "delegate");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(30000);
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · AI 3\/3/);
      assert.match(await page.locator("#bossRecap").innerText(), /把排程交給它/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.ai), "partner");
      assert.match(await page.locator("#autoChip").getAttribute("title"), /70% 獎勵／35% 壓力/);
      await continueBoss(page);

      await page.evaluate(() => {
        setGameOffice(3, 200000);
        setGameCoins(110000);
      });
      await page.waitForTimeout(150);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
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

test("barely-working studio office, copy, and boss odds", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameOffice(1, 0);
      });
      await page.waitForTimeout(200);
      assert.match(await page.locator("#pressureCoffee").innerText(), /咖啡 -26 · \d+s/);
      const basePressureGain = await page.evaluate(() => window.__barelyDebug.pressureGain("sky"));

      await page.evaluate(() => {
        window.__barelyDebug.clearToasts();
        window.__barelyDebug.toast("低優先", 900, 0);
        window.__barelyDebug.toast("高優先", 900, 2);
      });
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#toast").innerText(), "高優先");
      await page.waitForTimeout(1000);
      assert.equal(await page.locator("#toast").innerText(), "低優先");
      await page.evaluate(() => window.__barelyDebug.clearToasts());

      assert.equal(await page.locator("#autoChip").isVisible(), true);
      assert.equal(await page.locator("#autoChipFull").innerText(), "AI");
      assert.match(await page.locator("#autoChipCountdown").innerText(), /^0:\d{2}$/);
      assert.match(await page.locator("#autoChipSkyCountdown").innerText(), /^(0:\d{2}|待命)$/);
      assert.equal(await page.locator("#autoChipSkyDivider").isVisible(), true);
      assert.equal(await page.locator("#autoChip .auto-chip-event").count(), 1);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /每 20 秒/);
      assert.match(await page.locator("#autoChip").getAttribute("title"), /天空事件：每 30 秒處理 1 個（50% 獎勵／50% 壓力）/);
      const studioCopy = await page.evaluate(() => document.querySelector("#studioOpenStep").textContent);
      assert.match(studioCopy, /AI 代理接手/);
      assert.match(studioCopy, /每 20 秒收走桌上金幣/);
      assert.match(studioCopy, /每 30 秒處理 1 個天空事件（50% 獎勵／50% 壓力）/);
      assert.match(studioCopy, /右上角沙發圖示/);

      await page.evaluate(() => window.__barelyDebug.showOfficeHint());
      await page.waitForTimeout(100);
      assert.match(await page.locator("#officeButton").getAttribute("class"), /is-hinting/);
      assert.equal(await page.locator("#toast").innerText(), "右上角沙發圖示可以裝潢辦公室");
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().officeHintSeen), true);

      assert.equal(await page.locator("#officeButton").isVisible(), true);
      await page.locator("#officeButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#officeModal").isVisible(), true);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv1 極簡出租屋");
      assert.equal(await page.locator("#officeCurrentTradeoff").innerText(), "無");
      assert.equal(await page.locator("#officeNextTradeoff").innerText(), "咖啡貴 15%");
      assert.equal(await page.locator("#coffeeCost").innerText(), "還差 $300");
      assert.equal(await page.locator("#officeProgress").innerText(), "0%");
      assert.equal(await page.locator("#officeRetireTarget").innerText(), "$150,000");
      assert.equal(await page.locator("#officeNextName").innerText(), "Lv2");
      assert.equal(await page.locator("#officeMultiplierFrom").innerText(), "×1.00");
      assert.equal(await page.locator("#officeNextMultiplier").innerText(), "×1.15");
      assert.equal(await page.locator("#officeRetireTargetFrom").innerText(), "$150,000");
      assert.equal(await page.locator("#officeNextRetireTarget").innerText(), "$130,000");
      assert.equal(await page.locator("#officeRetireSaving").innerText(), "（省下 $20,000）");
      assert.match(await page.locator("#officeCondition").innerText(), /累計營業額 \$8,000（目前 \$[\d,]+，還差 \$[\d,]+）/);
      assert.equal(await page.locator("#officeUpgrade").innerText(), "升級（花費 $10,000）");
      assert.equal(await page.locator("#officeMax").isVisible(), false);
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), true);
      const disabledStyle = await page.locator("#officeUpgrade").evaluate((element) => ({
        cursor: getComputedStyle(element).cursor,
        opacity: getComputedStyle(element).opacity,
      }));
      assert.equal(disabledStyle.cursor, "not-allowed");
      assert.ok(Number(disabledStyle.opacity) < 1);
      assert.match(await page.locator("#officeBlocked").innerText(), /營業額還差 \$[\d,]+/);

      await page.keyboard.press("Escape");
      await page.waitForTimeout(120);
      assert.equal(await page.locator("#officeModal").isVisible(), false);
      await page.locator("#officeButton").click();
      await page.waitForTimeout(120);

      await page.evaluate(() => { setGameOffice(1, 8000); setGameCoins(9999); });
      await page.waitForTimeout(100);
      assert.doesNotMatch(await page.locator("#officeButton").getAttribute("class"), /is-upgrade-ready/);
      await page.evaluate(() => setGameCoins(30000));
      await page.waitForTimeout(150);
      assert.match(await page.locator("#officeButton").getAttribute("class"), /is-upgrade-ready/);
      assert.match(await page.locator("#officeButton").getAttribute("class"), /is-hinting/);
      assert.match(await page.locator("#officeButton").getAttribute("title"), /可升級/);
      assert.equal(await page.locator("#toast").innerText(), "辦公室可升級：退休目標 -$20,000（點右上角沙發）");
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().officeUpgradeHintSeen), true);
      assert.match(await page.locator("#officeCondition").innerText(), /已達成 ✓/);
      assert.equal(await page.locator("#officeUpgrade").isDisabled(), false);
      await page.evaluate(() => window.__barelyDebug.clearToasts());
      await page.locator("#officeUpgrade").click();
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#officeCurrent").innerText(), "Lv2 北歐植栽風");
      assert.equal(await page.locator("#officeMultiplier").innerText(), "×1.15");
      assert.equal(await page.locator("#officeCurrentTradeoff").innerText(), "咖啡貴 15%");
      assert.equal(await page.locator("#officeNextTradeoff").innerText(), "突發事件壓力 +25%（取代 Lv2 咖啡 +15%）");
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$345");
      assert.equal(await page.locator("#officeRetireTarget").innerText(), "$130,000");
      assert.equal(await page.locator("#officeNextName").innerText(), "Lv3");
      assert.equal(await page.locator("#officeMultiplierFrom").innerText(), "×1.15");
      assert.equal(await page.locator("#officeNextMultiplier").innerText(), "×1.30");
      assert.equal(await page.locator("#officeRetireTargetFrom").innerText(), "$130,000");
      assert.equal(await page.locator("#officeNextRetireTarget").innerText(), "$110,000");
      assert.equal(await page.locator("#officeRetireSaving").innerText(), "（省下 $20,000）");
      assert.match(await page.locator("#officeCondition").innerText(), /累計營業額 \$20,000（目前 \$8,000，還差 \$12,000）/);
      assert.match(await page.evaluate(() => document.querySelector("#phone").className), /office-level-2/);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().officeLevel), 2);
      assert.doesNotMatch(await page.locator("#officeButton").getAttribute("class"), /is-upgrade-ready/);

      await page.evaluate(() => { setGameOffice(2, 20000); setGameCoins(40000); });
      await page.waitForTimeout(100);
      assert.match(await page.locator("#officeButton").getAttribute("class"), /is-upgrade-ready/);
      assert.match(await page.locator("#officeButton").getAttribute("title"), /可升級/);
      assert.equal(await page.locator("#officeNextTradeoff").innerText(), "突發事件壓力 +25%（取代 Lv2 咖啡 +15%）");
      await page.locator("#officeUpgrade").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#officeCurrentTradeoff").innerText(), "突發事件壓力 +25%");
      assert.equal(await page.locator("#coffeeCost").innerText(), "-$300");
      assert.match(await page.locator("#toast").innerText(), /咖啡加價已解除，改為突發事件壓力 \+25%/);

      await page.evaluate(() => setGameOffice(3, 200000));
      await page.waitForTimeout(100);
      assert.doesNotMatch(await page.locator("#officeButton").getAttribute("class"), /is-upgrade-ready/);
      assert.doesNotMatch(await page.locator("#officeButton").getAttribute("title"), /可升級/);
      assert.equal(await page.locator("#officeRetireTarget").innerText(), "$110,000");
      assert.equal(await page.locator("#officeCurrentTradeoff").innerText(), "突發事件壓力 +25%");
      const officePressureGain = await page.evaluate(() => window.__barelyDebug.pressureGain("sky"));
      assert.ok(Math.abs(officePressureGain / basePressureGain - 1.25) < 1e-9);
      assert.equal(await page.locator("#officeNextBlockTitle").innerText(), "退休效益");
      assert.equal(await page.locator("#officeNextDetails").isVisible(), false);
      assert.match(await page.locator("#officeMax").innerText(), /已達最高等級 Lv3/);
      assert.match(await page.locator("#officeMax").innerText(), /目前退休門檻 \$110,000/);
      assert.doesNotMatch(await page.locator("#officeMax").innerText(), /這間工作室已經很有老闆的樣子了/);
      assert.equal(await page.locator("#officeFooter").isVisible(), false);
      await page.evaluate(() => {
        window.__barelyDebug.clearToasts();
        setGameCoins(30000);
      });
      await page.waitForTimeout(100);
      assert.match(await page.locator("#toast").innerText(), /退休進度 25%/);
      await page.locator("#officeClose").click();

      assert.equal(await page.locator("#reportButtonLabel").innerText(), "營運明細");
      await page.evaluate(() => setGameTime("2026-12-07T04:00:00Z"));
      await page.waitForTimeout(300);
      await page.locator("#reportButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#reportTitle").innerText(), "營運明細");
      assert.match(await page.locator("#reportStats").innerText(), /日常干擾處理數/);
      assert.match(await page.locator("#reportStats").innerText(), /已處理/);
      assert.doesNotMatch(await page.locator("#reportStats").innerText(), /圖鑑/);
      assert.equal(await page.locator("#reportModal .receipt-section .section-note").count(), 0);
      assert.match(await page.locator("#reportDayNote").innerText(), /收入倍率\s+×1\.67 \(節奏\) × 1\.00 \(試用期免洗筷\) × 1\.20 \(開工紅利\) × 1\.30 \(裝潢\) × 14\.80 \(工作室\) = ×38\.56/);
      assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s+員工 ×2.00｜日常干擾 ×0.85｜突發事件 ×0.92/);
      assert.match(await page.locator("#reportItems").innerText(), /累計營收[\s\S]*200,000/);
      assert.equal(await page.locator("#rankMultiplier").innerText(), "x38.56");
      assert.match(await page.locator("#rankChip").getAttribute("title"), /裝潢 ×1\.30/);
      assert.equal(await page.locator("#receiptTitle").innerText(), "營業收據");
      assert.equal(await page.locator("#makeReceiptButton").innerText(), "生成營業收據");
      await page.locator("#reportClose").click();
      await page.evaluate(() => setGameTime("2026-12-10T04:00:00Z"));
      await page.waitForTimeout(200);

      await page.locator("#collectionButton").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#collectionCustomerTabLabel").innerText(), "員工／雷包");
      assert.equal(await page.locator("#collectionCustomerTitle").innerText(), "員工／雷包圖鑑");
      assert.match(await page.locator("#collectionCustomerCount").innerText(), /\/ 20$/);
      assert.equal(await page.locator("#collectionCustomerGrid .collection-card").count(), 20);
      assert.equal(await page.locator("#collectionCustomerGrid .collection-group-head").count(), 2);
      assert.match(await page.locator("#collectionCustomerGrid").innerText(), /工作室員工/);
      assert.match(await page.locator("#collectionCustomerGrid").innerText(), /前公司雷包/);
      assert.equal(await page.locator("#collectionProgress span").count(), 5);
      assert.match(await page.locator("#collectionProgress").innerText(), /前公司雷包 \d+ \/ 16/);
      assert.equal(await page.locator("#collectionEndingTabCount").innerText(), "0/7");
      await page.locator("#collectionTabRanks").click();
      await page.waitForTimeout(100);
      assert.match(await page.locator("#collectionRankGrid").innerText(), /職稱加成 ×1\.00/);
      await page.locator("#collectionTabEndings").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#collectionEndingGrid .collection-card").count(), 7);
      assert.equal(await page.locator("#collectionEndingGrid .locked").count(), 7);
      assert.match(await page.locator("#collectionEndingGrid").innerText(), /還沒解鎖的退休稱號/);
      await page.locator("#collectionClose").click();

      await page.evaluate(() => { setGameCoins(0); setGameOffice(1, 0); window.__barelyDebug.startBoss(); });
      await page.waitForTimeout(200);
      const hardReward = await page.locator("#bossHardReward").innerText();
      assert.match(hardReward, /\+\$[\d,]+/);
      assert.doesNotMatch(hardReward, /期望|理智/);
      assert.match(hardReward, /壓力 \+10/);
      assert.ok(hardReward.split("\n").length >= 2);
      await page.keyboard.press("Escape");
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

test("barely-working company rules and stance events", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      await page.evaluate(() => setGameTime("2026-12-10T04:00:00Z"));

      const expectations = [
        [1, "B 公司 · 畫餅文創", "給年輕人舞台", "年輕人的舞台", "展覽零預算", false],
        [2, "C 公司 · 狼性新創", "擁抱變化", "擁抱變化", "產品明天全面轉型", false],
        [3, "D 公司 · 家族實業", "老闆不會虧待你", "明年一定調薪", "考績甲等都給老闆親戚", true],
        [4, "E 公司 · 自己的工作室", "終於當老闆", "工作室經營方向", /.+/, false],
      ];
      for (const [company, title, motto, rule, bossCopy, hasIntern] of expectations) {
        if (company === 4) await page.evaluate(() => setGameResignCount(4));
        await page.evaluate((index) => setGameCompany(index), company);
        await page.waitForTimeout(100);
        assert.equal(await page.locator("#whiteboardMotto").innerText(), motto);

        await page.evaluate((index) => window.__barelyDebug.openCompanyRule(index), company);
        await page.waitForTimeout(100);
        const isFounder = company === 4;
        assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
        assert.equal(await page.locator("#companyRuleTitle").innerText(), title);
        assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 2);
        assert.equal(await page.locator("#companyRuleConfirm").isVisible(), isFounder);
        assert.match(await page.locator("#companyRuleLabel").innerText(), new RegExp(rule));
        assert.match(await page.locator("#companyRuleDesc").innerText(), /收入|突襲|咖啡|跟著衝|老闆/);
        assert.equal(await page.locator("#companyRuleIntern").isVisible(), hasIntern);
        assert.ok(await page.locator("#companyRuleEffects .company-rule-effect").count() > 0);
        if (isFounder) {
          assert.equal(await page.locator("#companyRuleConfirm").innerText(), "確認經營方向");
          assert.equal(await page.locator('#companyRuleEffects .company-rule-choice[data-stance="calm"]').evaluate((element) => element.classList.contains("is-selected")), true);
          await page.locator("#companyRuleConfirm").click();
        } else {
          await page.locator("#companyRuleEffects .company-rule-choice").first().click();
        }
        await page.waitForTimeout(100);
        assert.equal(await page.locator("#companyRuleModal").isVisible(), false);
        if (company === 3) assert.match(await page.locator("#pressureCoffee").innerText(), /咖啡 -57 · \d+s/);
        if (company === 4) {
          assert.equal(await page.locator("#whiteboardRank").innerText(), "KPI：有呼吸就好");
          assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作不是生活");
          assert.equal(await page.locator("#deskRankTitle").innerText(), "隨緣系創辦人");
          assert.ok(
            await page.locator("#whiteboardRank").evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
          );
          const clickSky = async (kind) => {
            await page.evaluate((kind) => {
              window.__barelyDebug.clearToasts();
              window.__barelyDebug.setPressure(0);
              document.querySelector("#skyLayer").innerHTML = "";
              window.__barelyDebug.spawnSky(kind);
            }, kind);
            await page.waitForTimeout(80);
            const object = page.locator("#skyLayer .sky-object").first();
            const before = await page.evaluate(() => ({
              coins: window.__barelyDebug.getState().coins,
              pressure: window.__barelyDebug.pressure(),
            }));
            const result = {
              kind: await object.getAttribute("data-kind"),
              label: await object.getAttribute("aria-label"),
              detail: await object.getAttribute("data-detail"),
              risk: await object.getAttribute("data-risk"),
              riskText: await object.locator(".sky-risk").innerText(),
            };
            await object.evaluate((element) => element.click());
            await page.waitForTimeout(100);
            const after = await page.evaluate(() => ({
              coins: window.__barelyDebug.getState().coins,
              pressure: window.__barelyDebug.pressure(),
            }));
            return { ...result, coins: after.coins - before.coins, pressure: after.pressure - before.pressure };
          };
          const calmLeave = await clickSky("leave");
          assert.equal(calmLeave.kind, "leave");
          assert.match(calmLeave.label, /准假並接手他的急案.*預估壓力 \+/);
          assert.match(calmLeave.detail, /壓力 \+/);
          assert.equal(calmLeave.risk, "low");
          assert.match(calmLeave.riskText, /^低壓 \+/);
          assert.ok(calmLeave.coins > 0);
          assert.ok(calmLeave.pressure > 0);
          assert.match(await page.locator("#toast").innerText(), /佛系特休已批准，急案也回到你手上了/);
          assert.match(await page.locator("#toast").innerText(), /壓力 \+/);
          const calmMeeting = await clickSky("daily_meeting");
          const calmSlack = await clickSky("slack");
          assert.equal(calmSlack.risk, "mid");
          assert.match(calmSlack.riskText, /^中壓 \+/);
          assert.ok(calmSlack.coins > calmMeeting.coins);
          assert.ok(calmSlack.pressure > calmLeave.pressure);
          assert.ok(calmSlack.pressure > calmMeeting.pressure);
          await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "hustle" }));
          await page.waitForTimeout(100);
          assert.equal(await page.locator("#whiteboardRank").innerText(), "KPI：把公司當家");
          assert.equal(await page.locator("#whiteboardMotto").innerText(), "工作就是生活");
          assert.equal(await page.locator("#deskRankTitle").innerText(), "大家庭創辦人");
          const hustleRaise = await clickSky("raise");
          assert.equal(hustleRaise.kind, "raise");
          assert.match(hustleRaise.label, /「共體時艱」畫大餅/);
          assert.match(hustleRaise.detail, /壓力 \+/);
          assert.equal(hustleRaise.risk, "high");
          assert.match(hustleRaise.riskText, /^高壓 \+/);
          const hustleMeeting = await clickSky("daily_meeting");
          assert.equal(hustleMeeting.risk, "high");
          assert.match(hustleMeeting.riskText, /^高壓 \+/);
          assert.ok(hustleRaise.coins > hustleMeeting.coins);
          assert.ok(hustleMeeting.pressure > hustleRaise.pressure);
          await page.evaluate(() => { document.querySelector("#skyLayer").innerHTML = ""; });
          await page.locator("#reportButton").click();
          await page.waitForTimeout(100);
          assert.match(await page.locator("#reportDayNote").innerText(), /KPI：把公司當家｜工作就是生活/);
          assert.match(await page.locator("#reportDayNote").innerText(), /3\.00 \(大家庭創辦人\)/);
          await page.locator("#reportClose").click();
          await page.waitForTimeout(100);
          await page.locator("#collectionButton").click();
          await page.waitForTimeout(100);
          await page.locator("#collectionTabRanks").click();
          await page.waitForTimeout(100);
          assert.match(await page.locator("#collectionRankGrid").innerText(), /大家庭創辦人/);
          assert.doesNotMatch(await page.locator("#collectionRankGrid").innerText(), /血汗慣老闆/);
          await page.locator("#collectionClose").click();
        }

        if (company === 1) {
          await page.locator("#reportButton").click();
          await page.waitForTimeout(150);
          assert.equal(await page.locator("#reportRuleButton").isVisible(), true);
          assert.match(await page.locator("#reportDayNote").innerText(), /收入來源\s+雷包 ×1.15｜日常干擾 ×1.15｜突發事件 ×0.90/);
          assert.match(await page.locator("#reportDayNote").innerText(), /立場累積\s+保守 1｜反抗 0/);
          assert.match(await page.locator("#reportDayNote").innerText(), /B 接受舞台/);
          assert.match(await page.locator("#reportDayNote").innerText(), /目前倍率\s+B 接受舞台\s+顧客收入 ×1\.15｜日常事件收入 ×1\.15｜壓力累積 ×0\.90｜突發間隔 ×1\.20/);
          assert.doesNotMatch(await page.locator("#reportDayNote").innerText(), /雷包收入/);
          await page.locator("#reportRuleButton").click();
          await page.waitForTimeout(150);
          assert.equal(await page.locator("#companyRuleModal").isVisible(), true);
          assert.equal(await page.locator("#companyRuleIntern").isVisible(), false);
          assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 1);
          assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").first().isDisabled(), true);
          await page.locator("#companyRuleClose").click();
          await page.waitForTimeout(100);
        }

        if (company === 4) await page.evaluate(() => setPressure(40));
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(150);
        assert.equal(await page.locator("#bossRaid").isVisible(), true);
        assert.match(await page.locator("#bossTitle").innerText(), new RegExp(bossCopy));
        if (company === 4) {
          const softReward = await page.locator("#bossSoftReward").innerText();
          const pressureMatch = softReward.match(/壓力 ([+-]\d+)/);
          assert.ok(pressureMatch, softReward);
          const pressureDelta = Number(pressureMatch[1]);
          await page.locator("#bossExcel").click({ force: true });
          await page.waitForTimeout(200);
          const sign = pressureDelta > 0 ? "\\+" : "-";
          assert.match(await page.locator("#bossResultText").innerText(), new RegExp(`壓力 ${sign}${Math.abs(pressureDelta)}`));
          assert.equal(await page.evaluate(() => window.__barelyDebug.getState().pressure), 40 + pressureDelta);
        } else {
          await page.keyboard.press("Escape");
          await page.waitForTimeout(200);
        }
        await continueBoss(page);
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

test("barely-working sky risk badge is readable on mobile", { skip: !hasChromium }, async () => {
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
        document.querySelector("#skyLayer").innerHTML = "";
        window.__barelyDebug.spawnSky();
      });
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#skyLayer .sky-risk").count(), 0);
      await page.evaluate(() => {
        setGameTime("2026-12-10T04:00:00Z");
        setGameCompany(4);
        setGameResignCount(4);
        window.__barelyDebug.setCompanyStances({ 4: "calm" });
      });
      await page.waitForTimeout(800);
      await page.evaluate(() => window.__barelyDebug.closeCompanyRule());

      const checkBadge = async (kind, tier, text) => {
        await page.evaluate((kind) => {
          document.querySelector("#skyLayer").innerHTML = "";
          window.__barelyDebug.spawnSky(kind);
        }, kind);
        await page.waitForTimeout(80);
        const object = page.locator("#skyLayer .sky-object").first();
        const badge = object.locator(".sky-risk");
        assert.equal(await object.getAttribute("data-risk"), tier);
        assert.match(await object.getAttribute("aria-label"), /預估壓力 \+/);
        assert.equal(await badge.isVisible(), true);
        assert.match(await badge.innerText(), text);
        const layout = await page.evaluate(() => {
          const object = document.querySelector("#skyLayer .sky-object");
          const inner = object.querySelector(".sky-object-inner").getBoundingClientRect();
          const badge = object.querySelector(".sky-risk");
          const rect = badge.getBoundingClientRect();
          return {
            innerBottom: inner.bottom,
            badgeTop: rect.top,
            badgeLeft: rect.left,
            badgeRight: rect.right,
            viewportWidth: innerWidth,
            overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            pointerEvents: getComputedStyle(badge).pointerEvents,
            fontSize: parseFloat(getComputedStyle(badge).fontSize),
          };
        });
        assert.ok(layout.badgeTop >= layout.innerBottom - 1, `${kind} badge should sit below the event art`);
        assert.ok(layout.badgeLeft >= 0, `${kind} badge should not leave the viewport`);
        assert.ok(layout.badgeRight <= layout.viewportWidth, `${kind} badge should not leave the viewport`);
        assert.equal(layout.overflowX, 0);
        assert.equal(layout.pointerEvents, "none");
        assert.ok(layout.fontSize >= 10, `${kind} badge font should stay readable`);
      };

      await checkBadge("leave", "low", /^低壓 \+/);
      await checkBadge("daily_meeting", "low", /^低壓 \+/);
      await checkBadge("slack", "mid", /^中壓 \+/);
      await page.evaluate(() => window.__barelyDebug.setCompanyStances({ 4: "hustle" }));
      await page.waitForTimeout(100);
      await checkBadge("raise", "high", /^高壓 \+/);
      await checkBadge("daily_meeting", "high", /^高壓 \+/);
      await checkBadge("slack", "mid", /^中壓 \+/);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working stance event pools follow both choices", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const { context, page, errors } = await openPage(browser, baseUrl, { width: 899, height: 900 });
    try {
      await page.locator("#startButton").click();
      await page.waitForTimeout(200);
      const expectations = [
        [1, /提案檔先給我們內部參考/],
        [2, /業務沒知會技術部/],
        [3, /加班二十小時/],
      ];
      for (const [company, bossCopy] of expectations) {
        await page.evaluate((index) => {
          setGameTime("2026-12-10T04:00:00Z");
          setGameCompany(index);
        }, company);
        await page.evaluate((index) => window.__barelyDebug.openCompanyRule(index), company);
        await page.locator("#companyRuleEffects .company-rule-choice").nth(1).click();
        await page.waitForTimeout(100);
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(150);
        assert.match(await page.locator("#bossTitle").innerText(), bossCopy);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
        await continueBoss(page);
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
      assert.match(await page.locator("#companyRuleInternBody").innerText(), /每 60 秒/);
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
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").count(), 1);
      assert.equal(await page.locator("#companyRuleEffects .company-rule-choice").first().isDisabled(), true);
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
    await page.locator("#rankChip").tap();
    await page.waitForTimeout(150);
    assert.equal(await page.locator("#detailTooltip").isVisible(), false);
    assert.equal(await page.locator("#rankChip").getAttribute("aria-describedby"), null);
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
      await page.waitForTimeout(150);
      titles.push(await page.locator("#bossTitle").innerText());
      assert.match(titles[0], /產品明天全面轉型/);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      await continueBoss(page);

      for (let draw = 0; draw < 16; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(150);
        titles.push(await page.locator("#bossTitle").innerText());
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        await continueBoss(page);
      }
      assert.equal(new Set(titles).size, 8);
      assert.match(titles[1], /獨角獸/);
      assert.ok(titles.filter((title) => /產品明天全面轉型/.test(title)).length >= 2);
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
      const calmSeenTitles = [];
      for (let draw = 0; draw < 12; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(120);
        calmSeenTitles.push(await page.locator("#bossTitle").innerText());
        await page.keyboard.press("Escape");
        await page.waitForTimeout(120);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(120);
      }
      assert.equal(new Set(calmSeenTitles).size, 12, calmSeenTitles.join(" | "));
      assert.ok(calmSeenTitles.every((title) => calmTitles.includes(title)), calmSeenTitles.join(" | "));
      assert.ok(calmTitles.includes("業界巨頭上門談收購，開價卻只有「一台二手車的錢」"));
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
      const hustleTitles = [];
      for (let draw = 0; draw < 2; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(120);
        hustleTitles.push(await page.locator("#bossTitle").innerText());
        await page.keyboard.press("Escape");
        await page.waitForTimeout(120);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(120);
      }
      assert.equal(new Set(hustleTitles).size, 2);
      assert.ok(hustleTitles.every((title) => hustleTitlesAllowed.includes(title)), hustleTitles.join(" | "));
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working second run shows story variants", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => {
      localStorage.setItem("barely-working.meta.v1", JSON.stringify({
        runsCompleted: 1,
        endingsSeen: {},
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
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /第二輪 · 故事線 · 前老闆 1\/3/);
      assert.match(await page.locator("#bossTitle").innerText(), /辭職信/);
      assert.match(await page.locator("#bossRecap").innerText(), /上一輪：拒絕他/);
      assert.match(await page.locator("#bossSoftAction").innerText(), /顧問約/);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.flags.old_boss), "help");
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
      await page.waitForTimeout(3700);
      assert.match(await page.locator("#epilogueStoryText").innerText(), /第二輪/);
      const meta = await page.evaluate(() => window.__barelyDebug.getMeta());
      assert.equal(meta.runsCompleted, 2);
      assert.equal(meta.lastRunStory.old_boss, "help");
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working second run reveals hidden events", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 899, height: 900 } });
    await context.addInitScript(() => {
      localStorage.setItem("barely-working.meta.v1", JSON.stringify({
        runsCompleted: 1,
        endingsSeen: {},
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
        setGameResignCount(0);
        setGameCoins(0);
      });
      const secondRunPool = await page.evaluate(() => window.__barelyDebug.getSecondRunBossPool());
      assert.equal(secondRunPool.length, 8);
      const titles = [];
      for (let draw = 0; draw < 24; draw += 1) {
        await page.evaluate(() => window.__barelyDebug.startBoss());
        await page.waitForTimeout(100);
        titles.push(await page.locator("#bossTitle").innerText());
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(100);
      }
      const secondRunTitles = titles.filter((title) =>
        secondRunPool.some((event) => event.title === title),
      );
      assert.equal(secondRunTitles.length, 8, titles.join(" | "));
      assert.equal(secondRunTitles.length, new Set(secondRunTitles).size, secondRunTitles.join(" | "));
      assert.equal(await page.evaluate(() => window.__barelyDebug.getMeta().runsCompleted), 1);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working second run story variants change mechanics", { skip: !hasChromium }, async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(() => {
      localStorage.setItem("barely-working.meta.v1", JSON.stringify({
        runsCompleted: 1,
        endingsSeen: {},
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
        setGameCompany(3);
        setGameResignCount(3);
        setGameCoins(500);
      });
      await page.waitForTimeout(300);
      if (await page.locator("#companyRuleModal").isVisible()) {
        await page.locator("#companyRuleEffects .company-rule-choice").first().click({ force: true });
        await page.waitForTimeout(100);
      }
      await page.evaluate(() => window.__barelyDebug.scheduleBoss(100));
      await page.waitForTimeout(1300);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /第二輪 · 故事線 · 工讀生 1\/3/);
      assert.match(await page.locator("#bossTitle").innerText(), /已上過一輪/);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getStoryMechanics().internCollectMs), 60000);
      await page.locator("#bossExcel").click();
      await page.waitForTimeout(200);
      const mechanics = await page.evaluate(() => window.__barelyDebug.getStoryMechanics());
      assert.equal(mechanics.internCollectMs, 30000);
      assert.equal(await page.evaluate(() => window.__barelyDebug.getState().story.effects.internCollectMs), 30000);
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
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "stable", 3: "loyal" });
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
      assert.match(await page.locator("#reportDayNote").innerText(), /目前倍率\s+E 佛系老闆\s+員工速度 ×0\.90｜員工收入 ×0\.90｜日常事件間隔 ×1\.20｜日常事件收入 ×0\.90｜壓力累積 ×0\.80｜突發間隔 ×1\.20/);
      await page.locator("#reportClose").click();
      await page.waitForTimeout(100);
      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      assert.equal(await page.locator("#retireConfirmModal").isVisible(), true);
      assert.equal(await page.locator("#retireConfirmCoins").innerText(), "$420,000");
      assert.equal(await page.locator("#retireConfirmTarget").innerText(), "$110,000");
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
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.equal(await page.locator("#epilogueTitle").innerText(), "職涯尾聲");
      assert.match(await page.locator(".epilogue-kicker").innerText(), /職涯最終章：正式退休/);
      assert.doesNotMatch(await page.locator("#epilogueModal").innerText(), /[🎉💰]/u);
      assert.match(await page.locator("#epilogueLead").innerText(), /晚上七點會關燈/);
      assert.match(await page.locator("#epilogueAmount").innerText(), /NT\$ 420,000/);
      assert.equal(await page.locator("#epilogueBreakdown").isVisible(), true);
      assert.equal(await page.locator("#epilogueBreakdown").innerText(), "創業金 $6,400 ＋ 工作室淨賺 $413,600");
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
        window.__barelyDebug.setCompanyStances({ 1: "stage", 2: "stable", 3: "leave" });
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
      assert.match(await page.locator("#collectionEndingGrid").innerText(), /B～E 全選保守/);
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
      assert.equal(await page.locator("#pressureEffect").innerText(), "收入 -12% | 員工出現變慢");
      await page.evaluate(() => setPressure(0));
      await page.waitForTimeout(80);
      assert.equal(await page.locator("#pressureEffect").innerText(), "效率正常");
      assert.match(await page.locator("#desktopReportStats").innerText(), /營業收入/);
      assert.equal(await page.locator("#walletLabel").innerText(), "營運資金");
      assert.match(await page.locator("#desktopReportDayNote").innerText(), /收入來源\s+員工 ×2.00｜日常干擾 ×0.85｜突發事件 ×0.92/);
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

      await page.locator("#rankChip").hover();
      await page.waitForTimeout(100);
      assert.equal(await page.locator("#detailTooltip").isVisible(), true);
      assert.match(await page.locator("#detailTooltip").innerText(), /×115\.67/);
      assert.equal(await page.locator("#rankChip").getAttribute("aria-describedby"), "detailTooltip");

      await page.locator("#todayChip").hover();
      await page.waitForTimeout(100);
      assert.match(await page.locator("#detailTooltip").innerText(), /時段加成/);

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

      const skyLayers = await page.evaluate(() => ({
        sky: Number(getComputedStyle(document.querySelector(".sky-layer")).zIndex),
        employee: Number(getComputedStyle(document.querySelector(".employee-bubble")).zIndex),
        customer: Number(getComputedStyle(document.querySelector(".customer-layer")).zIndex),
      }));
      assert.ok(skyLayers.sky > skyLayers.employee, "sky layer should sit above the employee quote bubble");
      assert.ok(skyLayers.sky > skyLayers.customer, "sky layer should sit above the customer bubble");

      await page.evaluate(() => window.__barelyDebug.startBoss());
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#detailTooltip").isVisible(), false, "boss choices should not open the detail tooltip over the event card");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      await continueBoss(page);

      await page.evaluate(() => window.__barelyDebug.setBossCounts(100, 100));
      await page.waitForTimeout(150);
      const eventValue = await page.evaluate(() => {
        const value = document.querySelector(".stat-card-event .stat-value");
        const rect = value.getBoundingClientRect();
        return { text: value.innerText, height: rect.height, lineHeight: parseFloat(getComputedStyle(value).lineHeight), fontSize: parseFloat(getComputedStyle(value).fontSize) };
      });
      assert.equal(eventValue.text, "已處理 100／錯過 100次");
      assert.ok(eventValue.fontSize >= 9);
      assert.ok(Math.abs(eventValue.height - eventValue.lineHeight) < 2);

      await page.locator("#deskReportButton").click({ force: true });
      await page.waitForTimeout(150);
      const modalEventValue = await page.evaluate(() => {
        const value = document.querySelector("#reportStats .stat-card-event .stat-value");
        const rect = value.getBoundingClientRect();
        return { fontSize: parseFloat(getComputedStyle(value).fontSize), whiteSpace: getComputedStyle(value).whiteSpace, height: rect.height, lineHeight: parseFloat(getComputedStyle(value).lineHeight) };
      });
      assert.equal(modalEventValue.whiteSpace, "nowrap");
      assert.ok(modalEventValue.fontSize >= 8);
      assert.ok(Math.abs(modalEventValue.height - modalEventValue.lineHeight) < 2);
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

test("barely-working idle basic income keeps AFK progress moving", { skip: !hasChromium }, async () => {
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
        setGameCoins(0);
        setPressure(0);
        window.__barelyDebug.setIdleIncomeEnabled(true);
        window.__barelyDebug.clearToasts();
      });
      await page.waitForTimeout(100);

      assert.deepEqual(await page.evaluate(() => window.__barelyDebug.idleIncomeInfo()), {
        graceMs: 6000,
        intervalMs: 5000,
        base: 1,
      });
      const before = await page.evaluate(() => window.__barelyDebug.getState());
      const afterCoins = await page.evaluate(() => window.__barelyDebug.forceIdleIncome(10));
      assert.ok(afterCoins > before.coins, "idle income should add coins");
      const after = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(after.today.idleEarned, afterCoins - before.coins);
      assert.ok(after.lifetime.idleEarned >= after.today.idleEarned);
      assert.match(await page.locator(".float-text").last().innerText(), /底薪 \+\$/);

      const secondCoins = await page.evaluate(() => window.__barelyDebug.forceIdleIncome(10));
      assert.ok(secondCoins > afterCoins, "idle income should keep paying while AFK");
      const totalIdle = await page.evaluate(() => window.__barelyDebug.getState().today.idleEarned);

      await page.locator("#reportButton").click();
      await page.waitForTimeout(100);
      assert.match(await page.locator("#reportStats").innerText(), /底薪/);
      assert.match(await page.locator("#reportStats").innerText(), new RegExp(`\\$${totalIdle}`));
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("barely-working dodge leaves a visible aftermath thread", { skip: !hasChromium }, async () => {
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
        setGameCompany(0);
        setGameCoins(500);
        window.__barelyDebug.scheduleBoss(100);
      });
      await page.waitForTimeout(1400);
      assert.match(await page.locator("#bossStoryKicker").innerText(), /故事線 · 前老闆 1\/3/);
      assert.equal(await page.locator("#bossDodge").isVisible(), true);
      assert.match(await page.locator("#bossDodgeReward").innerText(), /\+\$0/);
      await page.locator("#bossDodge").click();
      await page.waitForTimeout(250);
      assert.match(await page.locator("#bossResultText").innerText(), /裝死/);
      assert.match(await page.locator("#bossResultText").innerText(), /新的未爆彈/);
      const state = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(state.lifetime.bossPlayedDead, 1);
      assert.equal(state.bossAftermath.choice, "dodge");
      assert.equal(state.aftermathLog[0].choice, "dodge");
      await continueBoss(page);

      await page.evaluate(() => {
        setGameCompany(4);
        setGameResignCount(4);
        setGameCoins(30000);
      });
      await page.waitForTimeout(500);
      assert.equal(await page.locator("#aftermathChip").isVisible(), true);
      assert.match(await page.locator("#aftermathChip").innerText(), /未爆彈\s*1/);
      await page.locator("#aftermathChip").click();
      await page.waitForTimeout(150);
      assert.equal(await page.locator("#aftermathBoard").isVisible(), true);
      assert.match(await page.locator("#aftermathBoard").innerText(), /你裝死/);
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
      assert.match(await page.locator("#finalWeekTitle").innerText(), /未爆彈 2 件/);
      await page.locator("#finalWeekOpen").click();
      await page.waitForTimeout(100);
      assert.equal(await page.locator(".final-week-choice").count(), 2);
      await page.locator(".final-week-choice").first().click();
      await page.waitForTimeout(150);
      const resolved = await page.evaluate(() => window.__barelyDebug.getState());
      assert.equal(resolved.finalWeek.triggered, true);
      assert.equal(resolved.finalWeek.resolvedId, "thread-old-boss");
      assert.equal(resolved.finalWeek.resolvedLabel, "那塊沒人會");
      assert.equal(resolved.aftermathLog.find((entry) => entry.id === "thread-old-boss").status, "resolved");
      assert.equal(resolved.aftermathLog.find((entry) => entry.id === "thread-ai").status, "left");
      assert.equal(await page.locator("#finalWeek").isVisible(), false);

      await page.locator("#resignButton").click({ force: true });
      await page.waitForTimeout(200);
      await page.locator("#retireConfirmStart").click();
      await page.waitForTimeout(3700);
      assert.equal(await page.locator("#epilogueModal").isVisible(), true);
      assert.match(await page.locator("#epilogueMemory").innerText(), /處理 1 顆未爆彈/);
      assert.match(await page.locator("#epilogueMemory").innerText(), /留下 1 顆未爆彈/);
      assert.match(await page.locator("#epilogueMemory").innerText(), /最後處理了「那塊沒人會」/);
      assert.equal(await page.locator("#epilogueFinalWeek").isVisible(), true);
      assert.match(await page.locator("#epilogueFinalWeekText").innerText(), /那塊沒人會/);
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
      assert.deepEqual(state.finalWeek.ignoredIds, ["auto-thread-1", "auto-thread-2"]);
      assert.equal(state.aftermathLog.every((entry) => entry.status === "left"), true);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
