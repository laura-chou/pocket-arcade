import test from "node:test";
import assert from "node:assert/strict";
import {
  applyReply,
  inboxKey,
  pickGenericMessage,
  pickInboxChapter,
  pickNextMessage,
  pickSuckMessage,
  reliefPressure,
  suckKey,
} from "./apps/barely-working/messenger-logic.js";
import {
  STORY_CHAPTERS_BY_COMPANY,
  SUCK_THREADS_BY_COMPANY,
  getChapter,
} from "./apps/barely-working/story-data.js";

const chapterOne = getChapter(0, 1);
const branchChapter = (chapterNumber, vote) =>
  STORY_CHAPTERS_BY_COMPANY(0).find((entry) => entry.chapter === chapterNumber && entry.branch[vote]);
const chapterTwo = branchChapter(2, "fix");
const chapterThree = branchChapter(3, "fix");
const [firstThread] = SUCK_THREADS_BY_COMPANY(0);

test("信箱：第 1 章開場就寄，不必等存到 15%", () => {
  const hit = pickInboxChapter({ company: 0, progress: 0 });
  assert.equal(hit.chapter.id, chapterOne.id);
  assert.equal(hit.branch, null);
  assert.equal(hit.key, inboxKey(chapterOne));
});

test("信箱：第 2 章要等第 1 章投票且進度到 50%", () => {
  const seen = new Set([inboxKey(chapterOne)]);
  assert.equal(pickInboxChapter({ company: 0, progress: 0.5, seen }), null, "沒有票不能出第 2 章");
  const soft = pickInboxChapter({ company: 0, progress: 0.5, vote: "fix", seen });
  assert.equal(soft.chapter.id, chapterTwo.id);
  assert.equal(soft.branch.title, chapterTwo.branch.fix.title);
  const hard = pickInboxChapter({ company: 0, progress: 0.5, vote: "refuse", seen });
  assert.equal(hard.branch.title, branchChapter(2, "refuse").branch.refuse.title);
});

test("信箱：前一章沒處理就停在原地，不會跳章", () => {
  const seen = new Set([inboxKey(chapterOne)]);
  const hit = pickInboxChapter({ company: 0, progress: 0.9, vote: "fix", seen });
  assert.equal(hit.chapter.chapter, 2);
  assert.equal(pickInboxChapter({ company: 0, progress: 0.9, vote: "fix", seen: new Set([...seen, hit.key]) }).chapter.chapter, 3);
});

test("信箱：三章跑完就不再出", () => {
  const seen = new Set([inboxKey(chapterOne), inboxKey(chapterTwo), inboxKey(chapterThree)]);
  assert.equal(pickInboxChapter({ company: 0, progress: 1, vote: "fix", seen }), null);
});

test("Suck：四位同事輪流出聲，每人都先出一則", () => {
  const threads = SUCK_THREADS_BY_COMPANY(0);
  const seen = new Set();
  const order = [];
  for (let draw = 0; draw < threads.length; draw += 1) {
    const hit = pickSuckMessage({ company: 0, progress: 0.2, seen });
    assert.equal(hit.index, 0, "四位都還沒出聲前不進第 2 句");
    order.push(hit.thread.id);
    seen.add(hit.key);
  }
  assert.deepEqual(order, threads.map((thread) => thread.id));
  assert.equal(pickSuckMessage({ company: 0, progress: 0.2, seen }), null, "第 2 則要 35%");
  const second = pickSuckMessage({ company: 0, progress: 0.35, seen });
  assert.equal(second.index, 1);
  assert.equal(second.thread.id, threads[0].id);
  assert.equal(second.key, suckKey(threads[0], 1));
});

test("Suck：12 則跑完就換通用頻道", () => {
  const seen = new Set();
  const company = 0;
  for (const thread of SUCK_THREADS_BY_COMPANY(company)) {
    thread.messages.forEach((_, index) => seen.add(suckKey(thread, index)));
  }
  assert.equal(pickSuckMessage({ company, progress: 1, seen }), null);
  const generic = pickGenericMessage({ seen });
  assert.ok(generic);
  const allSeen = new Set([...seen, ...STORY_CHAPTERS_BY_COMPANY(company).map(inboxKey)]);
  assert.equal(pickNextMessage({ company, progress: 1, vote: "fix", seen: allSeen }).channel, "random");
});

test("主線只看存錢進度：第 1 章開場就寄，不受一般訊息數影響", () => {
  const seen = new Set();
  const opening = pickNextMessage({ company: 0, progress: 0, vote: "", seen });
  assert.equal(opening.channel, "inbox", "一開場就排最前面");
  assert.equal(opening.chapter.id, "a_1");
});

test("主線只看進度：第 2 章跟進度與立場走，第 3 章 85% 才寄", () => {
  const seen = new Set([inboxKey(STORY_CHAPTERS_BY_COMPANY(0)[0])]);
  const beforeHalf = pickNextMessage({ company: 0, progress: 0.49, vote: "fix", seen });
  assert.notEqual(beforeHalf.channel, "inbox", "50% 前不寄第 2 章");
  const half = pickNextMessage({ company: 0, progress: 0.5, vote: "fix", seen });
  assert.equal(half.channel, "inbox");
  assert.equal(half.chapter.id, "a_2_fix", "立場決定走哪個分支");
  const noVote = pickNextMessage({ company: 0, progress: 0.6, vote: "", seen });
  assert.notEqual(noVote.channel, "inbox", "沒投票就沒有分支章節");
});

test("未回覆的主線信留在待回佇列：不重寄，也不讓下一章插隊", () => {
  const chapterOneKey = inboxKey(STORY_CHAPTERS_BY_COMPANY(0)[0]);
  const pending = new Set([chapterOneKey]);
  assert.equal(
    pickInboxChapter({ company: 0, progress: 0.9, vote: "fix", seen: new Set(), pending }),
    null,
    "第 1 章還沒回，第 2 章不能先寄",
  );
  assert.notEqual(
    pickNextMessage({ company: 0, progress: 0.9, vote: "fix", seen: new Set(), pending }).channel,
    "inbox",
    "同一封信不會被重新抽出來",
  );
});

test("兩封主線信之間至少夾一則一般訊息", () => {
  const seen = new Set([inboxKey(STORY_CHAPTERS_BY_COMPANY(0)[0])]);
  assert.notEqual(
    pickNextMessage({ company: 0, progress: 0.9, vote: "fix", seen, skipInbox: true }).channel,
    "inbox",
    "剛寄完信不連寄下一章",
  );
  assert.equal(pickNextMessage({ company: 0, progress: 0.9, vote: "fix", seen }).channel, "inbox");
});

test("Suck：未看過的訊息即使跳過前面也不會插隊", () => {
  const seen = new Set([suckKey(firstThread, 1)]);
  const hit = pickSuckMessage({ company: 0, progress: 0.8, seen });
  assert.equal(hit.key, suckKey(firstThread, 0));
});

test("回覆與壓力：所見即所得，壓力不會變負", () => {
  assert.deepEqual(applyReply({ t: "x", m: 45, p: 2 }), { money: 45, pressure: 2 });
  assert.deepEqual(applyReply({ t: "x", m: -30, p: -2 }), { money: -30, pressure: -2 });
  assert.deepEqual(reliefPressure(3, -5), { pressure: 0, delta: -3 });
  assert.deepEqual(reliefPressure(4, 2), { pressure: 6, delta: 2 });
});
