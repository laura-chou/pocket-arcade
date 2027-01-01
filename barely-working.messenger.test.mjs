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

test("信箱：15% 前不來，15% 起出第 1 章", () => {
  assert.equal(pickInboxChapter({ company: 0, progress: 0.14 }), null);
  const hit = pickInboxChapter({ company: 0, progress: 0.15 });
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

test("Suck：同一對話串逐則解鎖，進度未到就等", () => {
  const seen = new Set();
  const first = pickSuckMessage({ company: 0, progress: 0, seen });
  assert.equal(first.thread.id, firstThread.id);
  assert.equal(first.index, 0);
  assert.equal(first.key, suckKey(firstThread, 0));

  const seenOne = new Set([first.key]);
  assert.equal(pickSuckMessage({ company: 0, progress: 0.2, seen: seenOne }), null, "第 2 則要 35%");
  const second = pickSuckMessage({ company: 0, progress: 0.35, seen: seenOne });
  assert.equal(second.index, 1);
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

test("主線只看存錢進度：到 15% 就寄信，不必先處理同事訊息", () => {
  const seen = new Set();
  const early = pickNextMessage({ company: 0, progress: 0.14, vote: "", seen });
  assert.equal(early.channel, "suck", "還沒 15% 先跑一般訊息");
  const onTime = pickNextMessage({ company: 0, progress: 0.15, vote: "", seen });
  assert.equal(onTime.channel, "inbox", "一到 15% 主線就排最前面");
  assert.equal(onTime.chapter.id, "a_1");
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
