# pocket-arcade

Static arcade page (`index.html`) plus apps under `apps/`. Each app is plain ES modules served by any static server; no build step.

## barely-working

Career sim in `apps/barely-working/`. Branch `feat/barely-working-messenger-rework` reworks it into a Messenger-style message feed.

- 公司規則頁（`#companyRuleModal`）放規則文字，兩個入口共用同一張：生存明細 → 公司規則、報到時的唯讀彈窗。卡片標頭只有「COMPANY BRIEFING／公司名／公司報到」，沒有立場標題與說明列（`stance.label`／`desc`／`rulesDesc` 已移除）。圖鑑的公司卡（`data-company-index` → `openCollectionCard`）走自己的 `#collectionDetailModal`，只顯示公司精神與核心文化，不借用守則頁。內容順序固定：職場法則（`COMMON_RULE_NOTES` 三條，五家共用）→ 公司精神（`COMPANIES[i].motto`，E 依立場分岔）→ 核心文化（`COMPANIES[i].culture`，E 分 `calm`／`hustle`）→ 目前立場／立場累積（沒投票顯示「尚未決定」）→ 這家公司的回覆數。公司精神與核心文化都走 `getCompanyProfile(index)`，和白板、圖鑑同一份。第 1 章信件不再夾帶守則，只在卡內用 `#bossHint` 提示「選擇你在公司的立場」（E 是「選擇你的經營方向」）。
- A 公司也有立場票了：`COMPANY_STANCE_OPTIONS[0]` 把 `a_1` 的 `fix/refuse` 對到「撐住大家庭／拒絕當家人」，`STANCE_ALIGNMENTS` 因此有 `fix/refuse`，`getStanceCounts` 預設算 0–4 五票（`getFounderDefaultStance` 仍固定只數 1–3）。A 沒有自己的 `COMPANY_STANCE_EVENTS`，`getCompanyWackyEvent` 在事件池空時退回 `RANDOM_EVENTS`（23 則裡剛好只有一則標 `wacky`）。
- 公司文案拆兩層：五家共用的機械數字只寫在 `COMMON_RULE_NOTES`（壓力 50%／越接近 100% 越慢），個別公司的世界觀寫在 `COMPANIES[i].culture`（`getCompanyCulture(index, stanceId)`），兩者都不再複製到信件或教學文案。`COMPANIES[].kpi` 已全面移除，公告板只印公司名與紅字 motto。
- 每家公司只有一份資料：`COMPANIES[i]` 放 `motto`、`culture`、`stance{options}`。`COMPANY_STANCE_OPTIONS`（`{ options }`）與 `COMPANY_CULTURES` 都是從它推導出來的唯讀視圖，改文案只改 `COMPANIES`。`COMPANY_RULES` 已移除；「這家公司有沒有守則頁」改看 `COMPANY_STANCE_OPTIONS[index]`。立場選項固定兩個（第一個穩健、第二個硬派），內容只有 `id`／`title`（E 多 `motto`）／`effects`（1.1／0.9、0.9／1.2，由 `createStanceOptions` 依順位生成）；`effects` 目前沒有程式讀取，選項文案也不再帶「穩健：X」這種顯示字串。
- 公司精神與核心文化只有一個入口：`game.js` 的 `getCompanyProfile(index)`（白板用 `getCompanyMotto(company, stance)`），辭職後 E 公司的口號依立場分岔。
- 公告板（`.whiteboard`）手機 126px、桌機 166px，手機紅字 `clamp(14px, 3.6vw, 14px)`；`#whiteboardMotto` 必須維持單行不截斷（UI 測試會量 `scrollWidth`）。
- Stance has exactly one source: the ch1 inbox vote. `applyStanceFromVote` writes `state.companyStances` (and seeds the E `finalStanceQueue`); the load path copies legacy `companyStances` back into `messenger.votes`. The `#companyRuleModal` is a read-only 公司規則 sheet (no `.company-rule-choice` anywhere), and the studio 報到 page shows only the name and startup fund — no 經營方向 block at all.
- `messengerChannelLabel` names each company's chat after its group in `Suck 對話.txt` (#勉強生存頻道 / #創意發想群 / #all-hands-全員衝刺 / #家族企業一家親 / #工作室員工群); generic chatter appends ・閒聊.
- 主線只跟著存錢進度走：`pickInboxChapter` 看 `getMessengerProgress()`（金幣 ÷ 辭職/退休目標）對上章節 `minProgress`（第 1 章 `0`、第 2 章 `0.5`、第 3 章 `0.85`），到門檻下一封信箱信就是該章，不必先處理幾則同事訊息；沒有 1:8 間隔，也沒有 `normalSinceStory` 計數。第 1 章因此一進公司就寄（當場決定立場），沒投票就沒有 ch2/ch3 的分支。
- 主線的兩條節奏規則都在 `pickNextMessage`：`pending`（待回佇列裡已寄出的章節 key）讓同一封信不被重抽、也不讓後面的章節插隊；`skipInbox` 讓兩封信之間至少夾一則一般訊息，進度一次跳很大時才不會連寄兩、三章。`game.js` 的 `lastMessageChannel` 只在 `settleMessengerScenario` 回完信箱信時設成 `inbox`，抽到一般訊息就清掉，所以「放回佇列」的信可以再打開、也不會卡住後續抽卡。信沒回覆就留在 `#mailQueueButton` 的佇列裡，聊天照常進來。
- A 的兩封新人須知不再擋生成，只保證排序：`scheduleTutorialBoss` 用 `state.bossQueue.unshift` 插到佇列最前面，所以第 1 章可以跟新人須知同時躺在郵件 chip 裡，但一定排在兩封之後。`hasPendingTutorialBoss()` 現在只剩「結算後不自動跳下一件，先讓教學插隊」這個用途。
- `story-data.js` — content: `STORY_CHAPTERS` (3 chapters per company, ch2/ch3 branch on the ch1 vote), `SUCK_THREADS` (66 messages; E company adds 6 customer/inspector threads with a `sender` override and empty `castId`), `GENERIC_MESSAGES`.
- Colleague names live once, in `game-data.js` `COLLEAGUES` (name/title/emoji/tone/desc/quotes); `story-data.js` derives `COLLEAGUE_PROFILES` from it, so the Messenger header and the 圖鑑 card cannot drift apart.
- `messenger-logic.js` — pure picking: `pickInboxChapter`, `pickSuckMessage`, `pickGenericMessage`, `pickNextMessage`, `applyReply`. `seen` holds `inbox:<chapterId>`, `suck:<threadId>:<index>`, `random:<id>`.
- `pickSuckMessage` goes round-robin by message index: all four colleagues send their first line before anyone sends a second. A sequential per-thread scan never reached the colleagues stored behind the first thread in a normal-length run.
- `game.js` — single 5.7k-line runtime. Messenger rendering lives in `drawMessengerScenario` / `renderMessengerScenario`; `renderBossScenario` intercepts `scenario._messenger`.
- The 待回 queue is one array (`state.bossQueue`) with a `kind` per entry: `mail` (公司信箱信件 + 教學/故事公文卡) and `chat` (Suck 對話 + 通用頻道). `game-state.js` `queueKindOf` infers `kind` for old saves; `countQueueKind` / `firstQueueIndexOfKind` / `stepQueueIndexOfKind` / `queueKindPosition` drive the two chips (`#mailQueueButton`, `#messageQueueButton`). Each kind caps at `EVENT_QUEUE_MAX` (5) on its own, and prev/next browsing stays inside one kind.
- Tests: `barely-working.story.test.mjs`, `barely-working.messenger.test.mjs` (unit), `barely-working.ui.mjs` (playwright, needs root `npm install`), `scripts/barely-working-long-run.mjs` (simulation).
- `#bossStoryKicker` is only painted on the result page, so UI tests that need the chapter read `textContent`, not `innerText`.
- `STORY_EVENTS` 是唯一的故事資料來源（9 則，三條弧線各三章），原地用註解分成 AI／前老闆／工讀生三塊。陣列順序就是優先權：`getStoryEventCandidate` 用 `.find()`，同時符合時先出排前面的弧線。測試用 `STORY_EVENTS.filter((event) => event.arc === ...)` 取各弧線。
- `RANDOM_EVENTS` 是單一 23 則陣列，沒有 weekday／weekend 分組（遊戲沒有星期狀態，所有抽取點本來就攤平兩池）。
- E 公司的資料分三塊：`FINAL_BUSINESS_EVENTS`（20 則，`stance` 標 `shared`／`calm`／`hustle`，`stanceText` 就地覆寫該立場的按鈕文案，`buildFinalBusinessEvents(stance)` 只做 filter＋merge）、`FINAL_RANDOM_SCENARIOS`（19 則，照 `minProgress` 排，含 4 個 `milestone` 與 `requiresPrev` 後果事件）、`FINAL_FINALE_SCENARIOS`（8 則，全部 `finale: true`，靠「不在一般池」保證 0.95 前不會提前出場）。
- 職稱（`RANKS`＋`FINAL_RANK`）只有 A–D 四階與一個「創辦人」：稱號不隨立場分岔，`getRank(count)` 不看立場。立場只決定收據上那句話，`getRankComment(rank, stanceId)` 用 `STANCE_ALIGNMENTS` 把票分成 steady／rebel（沒票沿用 steady）。圖鑑職稱格讀 `rank.desc`（中性），辭職收據讀 `comment`。
- 第 1 章的信沒回就辭不了職：`startResign`／`openRetireConfirm` 先過 `blockUntilFirstChapterAnswered()`，沒票時按鈕會直接把那封信打開（`openQueuedBoss("mail", id)`）。立場是核心文化、白板標語、第 2／3 章分支、E 經營方向與收據評語的輸入，缺票時這些系統只能退回預設值。
- Income is two pipes on one formula: coins (`base × pressure`) and event rewards (`base × EVENT_COEFFICIENTS × pressure × choice value`). Pressure therefore has to stay inside `getEventRewardMultiplier`; both labels and payouts read it, so the numbers on screen are what you get.
- The report (生存明細) shows the coin/pressure counters, a 圖鑑完成度 card and the receipt. The collection card's denominator is fixed at the whole 圖鑑 (20 雷包＋5 公司＋5 職稱＋7 結局＝37) even when the active company only lists part of it. The per-company reply counter (`已回覆 郵件 N 封・訊息 M 則`) no longer appears in the report; it only shows inside the company rule sheet as 這家公司的回覆.
- 已回覆 counts events that were actually settled: `recordEventReply` runs in both settle paths and skips overflow, dodge and timeout. Queue kind decides the bucket (`queueKindOf(scenario)`), so legacy events land in the mail count.
- The paper skin is gone. `renderBossScenario` paints every non-messenger event as the company mailbox (`is-email`: 🏢 公司信箱 chip, sender line, subject, two reply buttons); messenger scenarios keep `is-messenger`. The stamp, alarm band and 【主旨】【說明】【擬辦】 labels no longer exist in `index.html` or `style.css`.
- The receipt (1200×2160 canvas) has six rows: 金幣掉落 (`earned - bossEarned`), 回信收入 (`bossEarned`), the daily total, then 減：咖啡（杯數 × 單價）, 減：人情支出, 減：賭輸罰金. 淨賠償 = total − those three spends, so the numbers close. 職場事件 counts are not itemised.
- 人情支出 (`today.replySent` / `replyCount`) is booked when a reply option has a negative reward and you can pay it; 賭輸罰金 (`today.fineSent` / `fineCount`) is the 5% fail cost that `getBossFailCost` applies to every option with a `chance` (data no longer needs `failCostPercent`). Both also add to `lifetime.spent`, so the coin audit stays at `unexplained: 0`.
- A～D soft (穩健) replies pay $0 and just relieve pressure. In E they are business income: `choiceRewardUnits` lifts a soft option with reward 0 to 30 units (~$564) and leaves the negative 人情 options as real costs.
- The 圖鑑 / 收入來源 / 事件計算 rows are gone on purpose; `__barelyDebug.rates()` and `getStoryMechanics()` still expose the numbers for tests.

### Rules
- Commit messages in English.
- Chapter ids carry their branch (`a_2_fix`, `a_2_refuse`); `pickInboxChapter` skips branches that do not match the vote.
- Replies are `{ t, m, p }`; `m` is a choice value, not dollars. `game.js` `getMessengerReward` turns it into money with the legacy event formula (`base × EVENT_COEFFICIENTS × pressure`), and inbox chapters get `STORY_EVENT_REWARD_MULTIPLIER` (×2) on top, so a chapter still pays off in company E where idle income is 14x company A.
- Pressure ≥80% shakes the whole `.stage` (owner asked for it back); the boss card and sidebar text are not inside the stage, so they stay readable.
- The desk paper (`#deskReportButton`) opens the report modal below 900px only; on desktop the sidebar is the report, so the paper is decorative (`pointer-events: none`, `tabindex="-1"`, `aria-hidden`).
- Company class names are not index-based: A=`company-0`, B=`company-2`, C=`company-4`, D=`company-5`, E=`company-6`. The laptop lid shows `.staff-mode` for A–D and `.boss-mode` for E.
- Only `.github/workflows/deploy-pages.yml` remains; `ci.yml` was removed at the owner's request (its last main run was red on a stale `離職` assertion).

### Pending removal map (six retired systems)
| System | Where | Notes |
| --- | --- | --- |
| ~~Per-company stance modal + stance tier~~ | removed: `state.companyStances` is now a cache filled only by `applyStanceFromVote` | done; 26 UI-test refs rewritten |
| ~~Read-but-no-reply~~ | removed in d677608 | done |
| ~~Final week~~ | removed in aca38a1 (panel, timer, epilogue block, debug hooks) | done |
| ~~AI / intern assistant~~ | removed in 063e9f8 (chip, modal, studio AI card, 5x settlement, helpers in `game-state.js`) | done; the 工讀生 story arc (`story_intern_*`) still ships with the old event pool |
| ~~Aftermath (爛攤子)~~ | removed in 8cce40e (ledger, multipliers, board, report row, debug hook) | done; the same commit restored boot after `renderInternChip` / `openInternModal` leftovers from 063e9f8 |
| ~~Complex income formula + delayed cost~~ | removed (stance tier/event factor dropped from income, `DELAYED_COST_*` helpers deleted, report row shows company × pressure only) | done; stance stays a narrative choice |
