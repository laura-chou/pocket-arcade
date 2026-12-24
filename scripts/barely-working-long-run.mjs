import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import {
  COMPANY_STANCE_EVENTS,
  FINAL_BUSINESS_EVENTS,
  J_BOSS_SCENARIOS,
  J_FINALE_BOSS_SCENARIOS,
  J_LATE_BOSS_SCENARIOS,
  RANDOM_EVENTS,
  SECOND_RUN_BOSS_SCENARIOS,
  STORY_EVENTS,
} from "../apps/barely-working/game-data.js";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
const chromiumPath = process.env.CHROMIUM_PATH || "/usr/bin/chromium";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const { values } = parseArgs({
  options: {
    runs: { type: "string", default: "3" },
    "boss-samples": { type: "string", default: "4" },
    seed: { type: "string" },
    seeds: { type: "string" },
    mode: { type: "string", default: "debug" },
    interaction: { type: "string", default: "active" },
    "virtual-minutes": { type: "string", default: "60" },
    "strict-pacing": { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    headed: { type: "boolean", default: false },
  },
});
const runCount = Math.max(1, Number.parseInt(values.runs, 10) || 1);
const bossSamples = Math.max(0, Number.parseInt(values["boss-samples"], 10) || 0);
const virtualMinutes = Math.max(1, Number.parseInt(values["virtual-minutes"], 10) || 60);
if (!["debug", "organic"].includes(values.mode)) {
  throw new Error(`unknown mode: ${values.mode}; expected debug or organic`);
}
const mode = values.mode;
if (!["active", "idle"].includes(values.interaction)) {
  throw new Error(`unknown interaction: ${values.interaction}; expected active or idle`);
}
const interaction = values.interaction;
const seed = values.seed || String(Date.now());
const seedInputs = (values.seeds ? values.seeds.split(",") : [seed])
  .map((value) => value.trim())
  .filter(Boolean);
if (!seedInputs.length) throw new Error("expected at least one seed");

const STORY_PLAN = [
  { company: 0, coins: 500, events: 1 },
  { company: 1, coins: 500, events: 1 },
  { company: 2, coins: 500, events: 1 },
  { company: 3, coins: 500, events: 2 },
  { company: 4, coins: 60000, events: 4 },
];
const RESIGN_THRESHOLDS = [1100, 1750, 3800, 7000];
const RUN_PROFILES = ["soft", "hard", "alternate"];

const BOSS_TITLES = new Set();
function addBossTitles(entries) {
  for (const entry of entries || []) {
    if (entry?.title) BOSS_TITLES.add(entry.title);
  }
}
addBossTitles(J_BOSS_SCENARIOS);
addBossTitles(J_LATE_BOSS_SCENARIOS);
addBossTitles(J_FINALE_BOSS_SCENARIOS);
addBossTitles(SECOND_RUN_BOSS_SCENARIOS);
addBossTitles(FINAL_BUSINESS_EVENTS);
addBossTitles(STORY_EVENTS);
for (const entries of Object.values(RANDOM_EVENTS)) addBossTitles(entries);
for (const company of Object.values(COMPANY_STANCE_EVENTS)) {
  for (const entries of Object.values(company)) addBossTitles(entries);
}

const wait = (page, ms) => page.waitForTimeout(ms);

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

function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const SEED_KEY = "__bw_long_run_seed";

function seedForRun(seedText, runIndex) {
  return hashSeed(`${seedText}:${runIndex}`);
}

async function installSeed(context, seedText) {
  const baseSeed = seedForRun(seedText, 1);
  await context.addInitScript(({ key, fallback }) => {
    const stored = localStorage.getItem(key);
    let state = Number(stored || fallback) >>> 0;
    Math.random = () => {
      state += 0x6d2b79f5;
      let result = state;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }, { key: SEED_KEY, fallback: baseSeed });
}

async function setRunSeed(page, seedText, runIndex) {
  await page.evaluate(
    ({ key, value }) => localStorage.setItem(key, String(value)),
    { key: SEED_KEY, value: seedForRun(seedText, runIndex) },
  );
}

async function openHarnessPage(browser, baseUrl, { seedText, mode: harnessMode }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await installSeed(context, seedText);
  const errors = [];
  const page = await context.newPage();
  if (harnessMode === "organic") {
    await page.clock.install({ time: new Date("2026-12-10T09:00:00") });
  }
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("favicon")) errors.push(message.text());
  });
  await page.goto(`${baseUrl}/apps/barely-working/?debug=1`, { waitUntil: "networkidle" });
  await wait(page, 500);
  return { context, page, errors };
}

async function state(page) {
  return page.evaluate(() => window.__barelyDebug.getState());
}

async function meta(page) {
  return page.evaluate(() => window.__barelyDebug.getMeta());
}

async function handleCompanyRule(page) {
  if (!(await page.locator("#companyRuleModal").isVisible())) return "";
  const title = await page.locator("#companyRuleTitle").innerText();
  await page.locator("#companyRuleEffects .company-rule-choice").first().click({ force: true });
  await wait(page, 100);
  if (await page.locator("#companyRuleConfirm").isVisible()) {
    await page.locator("#companyRuleConfirm").click({ force: true });
    await wait(page, 100);
  }
  return title;
}

async function startBoss(page, label) {
  await wait(page, 500);
  await handleCompanyRule(page);
  await page.evaluate(() => window.__barelyDebug.startBoss());
  try {
    await page.locator("#bossRaid").waitFor({ state: "visible", timeout: 2500 });
  } catch {
    const info = await page.evaluate(() => ({
      state: window.__barelyDebug.getState(),
      ruleOpen: !document.querySelector("#companyRuleModal").hidden,
      resignOpen: !document.querySelector("#resignModal").hidden,
      studioOpen: !document.querySelector("#studioModal").hidden,
      bossHidden: document.querySelector("#bossRaid").hidden,
    }));
    throw new Error(`boss did not open for ${label}: ${JSON.stringify(info)}`);
  }
}

async function readBoss(page) {
  return page.evaluate(() => ({
    kicker: document.querySelector("#bossStoryKicker").hidden ? "" : document.querySelector("#bossStoryKicker").textContent,
    title: document.querySelector("#bossTitle").textContent,
    recap: document.querySelector("#bossRecap").hidden ? "" : document.querySelector("#bossRecap").textContent,
    soft: document.querySelector("#bossSoftAction").textContent,
    hard: document.querySelector("#bossHardAction").textContent,
  }));
}

async function resolveBoss(page, choice) {
  const boss = await readBoss(page);
  const selector = choice === "hard" ? "#bossStare" : "#bossExcel";
  if (!(await page.locator("#bossActions").isVisible().catch(() => false))) {
    if (await page.locator("#bossResult").isVisible().catch(() => false)) {
      await page.locator("#bossResult").press("Enter");
      await page.locator("#bossRaid").waitFor({ state: "hidden", timeout: 3000 });
      return boss;
    }
    await page.locator("#bossActions").waitFor({ state: "visible", timeout: 3000 });
  }
  await page.locator(selector).click({ force: true });
  await wait(page, 180);
  if (await page.locator("#bossResult").isVisible()) {
    await page.locator("#bossResult").press("Enter");
    await page.locator("#bossRaid").waitFor({ state: "hidden", timeout: 3000 });
  }
  return boss;
}

function choiceFor(runIndex, eventIndex) {
  const profile = RUN_PROFILES[(runIndex - 1) % RUN_PROFILES.length];
  if (profile === "alternate") return eventIndex % 2 === 0 ? "soft" : "hard";
  return profile;
}

async function triggerStory(page, { runIndex, eventIndex, company, coins }) {
  await page.evaluate((value) => setGameCoins(value), coins);
  await startBoss(page, `run ${runIndex} company ${company} story ${eventIndex + 1}`);
  const boss = await readBoss(page);
  if (!boss.kicker.includes("故事線")) {
    throw new Error(`expected story boss at run ${runIndex} company ${company}, got ${boss.title}`);
  }
  const choice = choiceFor(runIndex, eventIndex);
  await resolveBoss(page, choice);
  const current = await state(page);
  return { ...boss, choice, flags: { ...current.story.flags }, seen: Object.keys(current.story.seen) };
}

async function triggerRandomBoss(page, { runIndex, company, sampleIndex, coins }) {
  await page.evaluate((value) => setGameCoins(value), coins);
  await startBoss(page, `run ${runIndex} company ${company} sample ${sampleIndex + 1}`);
  const boss = await readBoss(page);
  const choice = sampleIndex % 2 === 0 ? "soft" : "hard";
  await resolveBoss(page, choice);
  return { ...boss, choice };
}

async function moveToNextCompany(page, { expectedCompany, coins }) {
  await handleCompanyRule(page);
  await page.evaluate((value) => setGameCoins(value), coins);
  await page.locator("#resignButton").click({ force: true });
  await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#rehireButton").click({ force: true });
  await wait(page, 900);
  await handleCompanyRule(page);
  const current = await state(page);
  if (current.companyIndex !== expectedCompany) {
    throw new Error(`expected company ${expectedCompany}, got ${current.companyIndex}`);
  }
  return current.companyIndex;
}

async function openStudio(page) {
  await handleCompanyRule(page);
  await page.evaluate((value) => setGameCoins(value), RESIGN_THRESHOLDS[3]);
  await page.locator("#resignButton").click({ force: true });
  await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#rehireButton").click({ force: true });
  await page.locator("#studioModal").waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#startStudioButton").click({ force: true });
  await wait(page, 200);
  await page.locator("#startStudioButton").click({ force: true });
  await wait(page, 400);
  await handleCompanyRule(page);
  const current = await state(page);
  if (current.companyIndex !== 4) throw new Error(`expected final company, got ${current.companyIndex}`);
  return current;
}

async function retire(page) {
  await handleCompanyRule(page);
  await page.evaluate(() => {
    setGameOffice(3, 200000);
    setGameCoins(110000);
  });
  await page.locator("#resignButton").click({ force: true });
  await page.locator("#retireConfirmStart").waitFor({ state: "visible", timeout: 3000 });
  await page.locator("#retireConfirmStart").click();
  await page.locator("#epilogueModal").waitFor({ state: "visible", timeout: 8000 });
  await wait(page, 300);
  const story = await page.locator("#epilogueStoryText").innerText();
  const codaKicker = await page.locator("#epilogueCodaKicker").innerText().catch(() => "");
  const currentMeta = await meta(page);
  const currentState = await state(page);
  const pacing = await page.evaluate(() => window.__barelyDebug.getPacingReport());
  return { story, codaKicker, meta: currentMeta, state: currentState, pacing };
}

async function restart(page, { seedText, runIndex }) {
  await setRunSeed(page, seedText, runIndex);
  await page.locator("#epilogueCertificateButton").click();
  await wait(page, 300);
  await page.locator("#rehireButton").waitFor({ state: "visible", timeout: 8000 });
  await page.locator("#rehireButton").click({ force: true });
  await page.waitForLoadState("networkidle");
  await page.locator("#startButton").waitFor({ state: "visible", timeout: 8000 });
  await wait(page, 300);
}

async function startRun(page, runIndex) {
  await page.locator("#startButton").click();
  await wait(page, 300);
  await page.evaluate(() => {
    window.__barelyDebug.setIdleIncomeEnabled(false);
    setGameTime("2026-12-10T04:00:00Z");
    setGameCompany(0);
    setGameResignCount(0);
    setGameCoins(0);
  });
  await wait(page, 150);
  const currentMeta = await meta(page);
  const expectedVariants = runIndex > 1 && currentMeta.runsCompleted >= 1;
  return { meta: currentMeta, expectedVariants };
}

async function playDebugRun(page, runIndex, errors) {
  const started = Date.now();
  const startInfo = await startRun(page, runIndex);
  const story = [];
  const storyFlags = {};
  const bossDraws = [];

  for (const plan of STORY_PLAN.slice(0, 4)) {
    const current = await state(page);
    if (current.companyIndex !== plan.company) {
      throw new Error(`run ${runIndex} expected company ${plan.company}, got ${current.companyIndex}`);
    }
    for (let eventIndex = 0; eventIndex < plan.events; eventIndex += 1) {
      const absoluteIndex = story.length;
      const entry = await triggerStory(page, {
        runIndex,
        eventIndex: absoluteIndex,
        company: plan.company,
        coins: plan.coins,
      });
      story.push(entry);
      Object.assign(storyFlags, entry.flags);
    }

    const sampleCoins = plan.company === 4 ? 80000 : Math.round(RESIGN_THRESHOLDS[plan.company] * 0.6);
    for (let sampleIndex = 0; sampleIndex < bossSamples; sampleIndex += 1) {
      const sample = await triggerRandomBoss(page, {
        runIndex,
        company: plan.company,
        sampleIndex,
        coins: sampleCoins,
      });
      bossDraws.push({ company: plan.company, ...sample });
    }

    if (plan.company < 3) {
      await moveToNextCompany(page, {
        expectedCompany: plan.company + 1,
        coins: RESIGN_THRESHOLDS[plan.company],
      });
    }
  }

  await openStudio(page);
  // E company needs its own story block after entering the studio.
  const finalPlan = STORY_PLAN[4];
  const eState = await state(page);
  if (eState.companyIndex !== 4) throw new Error(`run ${runIndex} did not reach company E`);
  for (let eventIndex = 0; eventIndex < finalPlan.events; eventIndex += 1) {
    const absoluteIndex = story.length;
    const entry = await triggerStory(page, {
      runIndex,
      eventIndex: absoluteIndex,
      company: 4,
      coins: finalPlan.coins,
    });
    story.push(entry);
    Object.assign(storyFlags, entry.flags);
  }
  for (let sampleIndex = 0; sampleIndex < bossSamples; sampleIndex += 1) {
    bossDraws.push({ company: 4, ...(await triggerRandomBoss(page, { runIndex, company: 4, sampleIndex, coins: 80000 })) });
  }

  const retirement = await retire(page);
  const variantStoryCount = story.filter((entry) => entry.kicker.includes("第二輪")).length;
  const currentState = retirement.state;
  const memoryLine = await page.locator("#epilogueMemory").innerText().catch(() => "");
  const result = {
    run: runIndex,
    durationMs: Date.now() - started,
    finalWeek: {
      ...currentState.finalWeek,
      memoryLine,
    },
    expectedVariants: startInfo.expectedVariants,
    storyCount: story.length,
    storyVariantCount: variantStoryCount,
    storyFlags,
    storySeen: Object.keys(currentState.story.seen),
    story,
    bossSamples: bossDraws.length,
    uniqueBossTitles: new Set(bossDraws.map((entry) => entry.title)).size,
    bosses: bossDraws,
    retirement: {
      story: retirement.story,
      codaKicker: retirement.codaKicker,
      runsCompleted: retirement.meta.runsCompleted,
      ending: Object.keys(retirement.meta.endingsSeen || {}),
      pacing: retirement.pacing,
    },
    errors: errors.splice(0),
  };

  assertRun(result);
  return result;
}

async function startOrganicRun(page) {
  await page.locator("#startButton").click();
  await wait(page, 250);
  await page.clock.runFor(500);
  const currentMeta = await meta(page);
  return { meta: currentMeta, expectedVariants: currentMeta.runsCompleted >= 1 };
}

async function clickAll(page, selector) {
  const locator = page.locator(selector);
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    const item = locator.nth(index);
    if (await item.isVisible().catch(() => false)) {
      await item.click({ force: true }).catch(() => {});
    }
  }
}

async function handleOrganicResign(page) {
  const resignButton = page.locator("#resignButton");
  if (!(await resignButton.isVisible().catch(() => false))) return false;
  if (await resignButton.isDisabled().catch(() => true)) return false;
  const label = await resignButton.innerText().catch(() => "");
  if (!/光榮離職|退休/.test(label)) return false;
  await resignButton.click({ force: true }).catch(() => {});
  return true;
}

async function handleOrganicFinalWeek(page, runIndex) {
  if (!(await page.locator("#finalWeek").isVisible().catch(() => false))) return false;
  const open = page.locator("#finalWeekOpen");
  if (await open.isVisible().catch(() => false)) {
    const expanded = await open.getAttribute("aria-expanded").catch(() => "false");
    if (expanded !== "true") {
      await open.click({ force: true }).catch(() => {});
      await wait(page, 100);
    }
  }
  const choices = page.locator(".final-week-choice");
  const count = await choices.count();
  if (!count) {
    await page.locator("#finalWeekSkip").click({ force: true }).catch(() => {});
    await wait(page, 100);
    return true;
  }
  await choices.nth((runIndex - 1) % count).click({ force: true }).catch(() => {});
  await wait(page, 150);
  return true;
}

async function playOrganicRun(page, runIndex, errors, interactionMode) {
  const started = Date.now();
  const startInfo = await startOrganicRun(page);
  const story = [];
  const bosses = [];
  const timeline = [];
  const stepMs = 1000;
  const maxVirtualMs = virtualMinutes * 60 * 1000;
  let virtualMs = 0;
  let lastCompany = -1;
  let retired = false;

  while (!retired && virtualMs < maxVirtualMs) {
    await page.clock.runFor(stepMs);
    virtualMs += stepMs;

    await handleCompanyRule(page);

    if (await page.locator("#epilogueModal").isVisible().catch(() => false)) {
      retired = true;
      break;
    }

    if (await page.locator("#bossRaid").isVisible().catch(() => false)) {
      const boss = await readBoss(page);
      const isStory = boss.kicker.includes("故事線");
      const choice = choiceFor(runIndex, isStory ? story.length : bosses.length);
      await resolveBoss(page, choice);
      const current = await state(page);
      const entry = {
        company: current.companyIndex,
        ...boss,
        choice,
      };
      if (isStory) {
        story.push({ ...entry, flags: { ...current.story.flags }, seen: Object.keys(current.story.seen) });
      } else {
        bosses.push(entry);
      }
    }

    if (interactionMode === "active") {
      await handleOrganicFinalWeek(page, runIndex);
    }

    if (await page.locator("#retireConfirmStart").isVisible().catch(() => false)) {
      await page.locator("#retireConfirmStart").click().catch(() => {});
    }
    if (await page.locator("#rehireButton").isVisible().catch(() => false)) {
      await page.locator("#rehireButton").click({ force: true }).catch(() => {});
    }
    if (await page.locator("#studioModal").isVisible().catch(() => false)) {
      if (await page.locator("#startStudioButton").isVisible().catch(() => false)) {
        await page.locator("#startStudioButton").click({ force: true }).catch(() => {});
      }
    }

    if (interactionMode === "active") {
      await clickAll(page, "#coinLayer .coin");
      await clickAll(page, "#skyLayer .sky-object:not([data-hit='1'])");

      if (await page.evaluate(() => window.__barelyDebug.pressure()) >= 80) {
        const coffee = page.locator("#coffeeButton");
        if (await coffee.isVisible().catch(() => false)) await coffee.click({ force: true }).catch(() => {});
      }
    } else if (virtualMs % 5000 === 0) {
      await page.evaluate(() => window.__barelyDebug.forceIdleIncome(6));
    }

    await handleOrganicResign(page);
    if (interactionMode === "active") {
      await handleOrganicFinalWeek(page, runIndex);
    }

    const current = await state(page);
    if (current.companyIndex !== lastCompany) {
      timeline.push({ companyIndex: current.companyIndex, virtualMinutes: Number((virtualMs / 60000).toFixed(2)) });
      lastCompany = current.companyIndex;
    }
  }

  if (!retired) {
    throw new Error(
      `run ${runIndex}: organic run did not retire within ${virtualMinutes} virtual minutes ` +
        `(story ${story.length}/9, boss ${bosses.length}, errors ${errors.length})`,
    );
  }

  const storyCoda = await page.locator("#epilogueStoryText").innerText();
  const codaKicker = await page.locator("#epilogueCodaKicker").innerText().catch(() => "");
  const memoryLine = await page.locator("#epilogueMemory").innerText().catch(() => "");
  const finalWeekCoda = await page.locator("#epilogueFinalWeekText").innerText().catch(() => "");
  const currentMeta = await meta(page);
  const currentState = await state(page);
  const pacing = await page.evaluate(() => window.__barelyDebug.getPacingReport());
  const variantStoryCount = story.filter((entry) => entry.kicker.includes("第二輪")).length;
  const result = {
    run: runIndex,
    interaction: interactionMode,
    durationMs: Date.now() - started,
    virtualMinutes: Number((virtualMs / 60000).toFixed(2)),
    expectedVariants: startInfo.expectedVariants,
    storyCount: story.length,
    storyVariantCount: variantStoryCount,
    storyFlags: { ...currentState.story.flags },
    storySeen: Object.keys(currentState.story.seen),
    story,
    bossSamples: bosses.length,
    uniqueBossTitles: new Set(bosses.map((entry) => entry.title)).size,
    bosses,
    timeline,
    finalWeek: {
      ...currentState.finalWeek,
      memoryLine,
      coda: finalWeekCoda,
      aftermathOpen: currentState.aftermathLog.filter((entry) => entry.status === "open").length,
      aftermathResolved: currentState.aftermathLog.filter((entry) => entry.status === "resolved").length,
      aftermathLeft: currentState.aftermathLog.filter((entry) => entry.status === "left").length,
    },
    coins: currentState.coins,
    officeLevel: currentState.officeLevel,
    retirement: {
      story: storyCoda,
      codaKicker,
      runsCompleted: currentMeta.runsCompleted,
      ending: Object.keys(currentMeta.endingsSeen || {}),
      pacing,
    },
    errors: errors.splice(0),
  };

  assertRun(result);
  return result;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertRun(result) {
  assert(result.storyCount === 9, `run ${result.run}: expected 9 story events, got ${result.storyCount}`);
  assert(new Set(result.storySeen).size >= 9, `run ${result.run}: expected 9 story events seen`);
  assert(result.retirement.story, `run ${result.run}: missing retirement story coda`);
  if (result.expectedVariants) {
    assert(result.storyVariantCount === 9, `run ${result.run}: expected 9 second-run variants, got ${result.storyVariantCount}`);
  } else {
    assert(result.storyVariantCount === 0, `run ${result.run}: unexpected second-run variants`);
  }
  assert(result.errors.length === 0, `run ${result.run}: browser errors: ${result.errors.join("; ")}`);
  if (result.virtualMinutes != null) {
    assert(
      result.finalWeek?.triggered,
      `run ${result.run}: final week never triggered ` +
        JSON.stringify({ finalWeek: result.finalWeek, coins: result.coins, officeLevel: result.officeLevel }),
    );
  }
  assert(result.finalWeek?.memoryLine, `run ${result.run}: missing run memory line`);
  if (result.interaction === "active") {
    assert(result.finalWeek?.resolvedId, `run ${result.run}: final week was not resolved in active mode`);
  }
}

const PACING_TOLERANCE = 0.1;

function buildPacingGate(companyAverages) {
  return companyAverages.map((entry) => {
    const deviation = entry.targetMinutes
      ? (entry.averageMinutes - entry.targetMinutes) / entry.targetMinutes
      : 0;
    return {
      companyIndex: entry.companyIndex,
      company: entry.company,
      averageMinutes: entry.averageMinutes,
      targetMinutes: entry.targetMinutes,
      deviation: Number(deviation.toFixed(3)),
      pass: Math.abs(deviation) <= PACING_TOLERANCE,
    };
  });
}

async function main() {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: chromiumPath, headless: !values.headed });
  const runs = [];

  try {
    for (const seedText of seedInputs) {
      const { context, page, errors } = await openHarnessPage(browser, baseUrl, { seedText, mode });
      try {
        for (let runIndex = 1; runIndex <= runCount; runIndex += 1) {
          const result =
            mode === "organic"
              ? await playOrganicRun(page, runIndex, errors, interaction)
              : await playDebugRun(page, runIndex, errors);
          result.seed = seedText;
          runs.push(result);
          if (runIndex < runCount) await restart(page, { seedText, runIndex: runIndex + 1 });
        }
      } finally {
        await context.close();
      }
    }

    const allBosses = runs.flatMap((run) => run.bosses);
    const uniqueBosses = new Set(allBosses.map((entry) => entry.title));
    const companyPacing = new Map();
    for (const run of runs) {
      for (const company of run.retirement.pacing?.companies || []) {
        if (!companyPacing.has(company.companyIndex)) {
          companyPacing.set(company.companyIndex, {
            companyIndex: company.companyIndex,
            company: company.company,
            targetMinutes: company.targetMinutes,
            samples: [],
          });
        }
        companyPacing.get(company.companyIndex).samples.push(company.actualMinutes);
      }
    }
    const companyAverages = [...companyPacing.values()]
      .sort((left, right) => left.companyIndex - right.companyIndex)
      .map((entry) => ({
        ...entry,
        averageMinutes: Number(
          (entry.samples.reduce((total, value) => total + value, 0) / entry.samples.length).toFixed(2),
        ),
        samples: entry.samples.length,
      }));
    const pacingGate = buildPacingGate(companyAverages);
    const pacingGateFailures = pacingGate.filter((entry) => !entry.pass);
    const summary = {
      mode,
      interaction: mode === "organic" ? interaction : "",
      seed: seedInputs.length === 1 ? seedInputs[0] : "",
      seedMatrix: seedInputs,
      seeds: seedInputs.flatMap((seedText) =>
        Array.from({ length: runCount }, (_, index) => seedForRun(seedText, index + 1)),
      ),
      runs: runs.length,
      runsPerSeed: runCount,
      virtualLimitMinutes: mode === "organic" ? virtualMinutes : 0,
      bossSamplesPerCompany: bossSamples,
      totalStoryEvents: runs.reduce((total, run) => total + run.storyCount, 0),
      totalVirtualMinutes: runs.reduce((total, run) => total + (run.virtualMinutes || 0), 0),
      companyAverages,
      pacingGate: {
        tolerance: PACING_TOLERANCE,
        pass: pacingGateFailures.length === 0,
        failures: pacingGateFailures,
        companies: pacingGate,
      },
      totalBossSamples: allBosses.length,
      uniqueBossTitles: uniqueBosses.size,
      bossPoolSize: BOSS_TITLES.size,
      bossPoolCoverage: BOSS_TITLES.size ? Number((uniqueBosses.size / BOSS_TITLES.size).toFixed(3)) : 0,
      bossSampleCoverage: allBosses.length ? Number((uniqueBosses.size / allBosses.length).toFixed(3)) : 0,
      finalWeekTriggered: runs.filter((run) => run.finalWeek?.triggered).length,
      finalWeekResolved: runs.filter((run) => run.finalWeek?.resolvedId).length,
      finalWeekAutoLeft: runs.filter((run) => run.finalWeek?.triggered && !run.finalWeek?.resolvedId).length,
      totalErrors: runs.reduce((total, run) => total + run.errors.length, 0),
      totalDurationMs: runs.reduce((total, run) => total + run.durationMs, 0),
      results: runs,
    };

    if (values.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log("barely-working multi-run long harness");
      console.log(
        `mode=${mode} seeds=${seedInputs.join(",")} runs/seed=${runCount} total-runs=${runs.length} ` +
          (mode === "organic"
            ? `interaction=${interaction} virtual-limit=${virtualMinutes}m`
            : `boss-samples/company=${bossSamples}`),
      );
      for (const run of runs) {
        console.log(
          `seed=${run.seed} run ${run.run}: story ${run.storyCount}/9, variants ${run.storyVariantCount}/9, ` +
            `boss ${run.bossSamples} (${run.uniqueBossTitles} unique), ` +
            `runsCompleted=${run.retirement.runsCompleted}, ` +
            `${run.virtualMinutes ? `${run.virtualMinutes} virtual min, ` : ""}` +
            `${(run.durationMs / 1000).toFixed(1)}s`,
        );
        const companies = run.retirement.pacing?.companies || [];
        if (companies.length) {
          console.log(
            "  company pacing: " +
              companies
                .map((company) => {
                  const delta = Number((company.actualMinutes - company.targetMinutes).toFixed(2));
                  return `${company.company} ${company.actualMinutes}m / ${company.targetMinutes}m (${delta >= 0 ? "+" : ""}${delta})`;
                })
                .join(" · "),
          );
        }
      }
      console.log(
        `total boss ${summary.totalBossSamples}, unique ${summary.uniqueBossTitles}, ` +
          `pool coverage ${(summary.bossPoolCoverage * 100).toFixed(1)}% ` +
          `(${summary.uniqueBossTitles}/${summary.bossPoolSize}), ` +
          `sample coverage ${(summary.bossSampleCoverage * 100).toFixed(1)}%, errors ${summary.totalErrors}`,
      );
      console.log(
        `final week triggered ${summary.finalWeekTriggered}/${runs.length}, ` +
          `resolved ${summary.finalWeekResolved}, auto-left ${summary.finalWeekAutoLeft}`,
      );
      if (companyAverages.length) {
        console.log("average company pacing:");
        for (const company of companyAverages) {
          console.log(
            `  ${company.company}: ${company.averageMinutes}m / ${company.targetMinutes}m ` +
              `(${company.samples} run${company.samples === 1 ? "" : "s"})`,
          );
        }
      }
      if (pacingGate.length) {
        const tolerancePercent = Math.round(PACING_TOLERANCE * 100);
        console.log(
          `pacing gate ±${tolerancePercent}%: ${pacingGateFailures.length ? "WARN" : "PASS"}` +
            (pacingGateFailures.length
              ? ` (${pacingGateFailures.map((entry) => `${entry.company} ${(entry.deviation * 100).toFixed(1)}%`).join(", ")})`
              : ""),
        );
      }
      const counts = new Map();
      for (const boss of allBosses) counts.set(boss.title, (counts.get(boss.title) || 0) + 1);
      const repeated = [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, 5);
      if (repeated.length) {
        console.log("most repeated boss titles:");
        for (const [title, count] of repeated) console.log(`  ${count}x ${title}`);
      }
    }
    if (summary.totalErrors) process.exitCode = 1;
    if (values["strict-pacing"] && !summary.pacingGate.pass) process.exitCode = 1;
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
