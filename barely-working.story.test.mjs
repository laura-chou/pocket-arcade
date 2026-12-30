import test from "node:test";
import assert from "node:assert/strict";
import {
  COLLEAGUE_PROFILES,
  GENERIC_MESSAGES,
  STORY_CHAPTERS,
  STORY_CHAPTERS_BY_COMPANY,
  SUCK_THREADS,
  SUCK_THREADS_BY_COMPANY,
  getChapter,
  getStoryBranch,
} from "./apps/barely-working/story-data.js";
import { COLLEAGUES } from "./apps/barely-working/game-data.js";

const isInt = (value) => Number.isInteger(value);

test("同事名冊：20 位、id 唯一、每家公司 4 位", () => {
  assert.equal(COLLEAGUE_PROFILES.length, 20);
  assert.equal(new Set(COLLEAGUE_PROFILES.map((item) => item.id)).size, 20);
  for (let company = 0; company < 5; company += 1) {
    assert.equal(COLLEAGUE_PROFILES.filter((item) => item.company === company).length, 4, `company ${company}`);
  }
  for (const profile of COLLEAGUE_PROFILES) {
    assert.ok(profile.name && profile.title && profile.emoji, profile.id);
    assert.match(profile.tone, /^#[0-9a-f]{6}$/i, profile.id);
  }
});

test("同事名冊：訊息流標頭與圖鑑卡片同名", () => {
  assert.equal(COLLEAGUE_PROFILES.length, COLLEAGUES.length);
  for (const profile of COLLEAGUE_PROFILES) {
    const card = COLLEAGUES.find((item) => item.id === profile.id);
    assert.ok(card, profile.id);
    assert.equal(profile.name, card.name, profile.id);
    assert.equal(profile.title, card.title, profile.id);
    assert.equal(profile.emoji, card.emoji, profile.id);
  }
});

test("主線章節：每家公司 3 章、進度遞增、id 唯一", () => {
  const ids = STORY_CHAPTERS.map((chapter) => chapter.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const chapter of STORY_CHAPTERS) {
    assert.ok([1, 2, 3].includes(chapter.chapter), chapter.id);
    assert.ok(chapter.minProgress > 0 && chapter.minProgress < 1, chapter.id);
  }
  for (let company = 0; company < 5; company += 1) {
    const chapters = STORY_CHAPTERS_BY_COMPANY(company);
    assert.deepEqual(
      [...new Set(chapters.map((chapter) => chapter.chapter))],
      [1, 2, 3],
      `company ${company}`,
    );
    assert.deepEqual(
      [...new Set(chapters.map((chapter) => chapter.minProgress))],
      [0.15, 0.5, 0.85],
      `company ${company}`,
    );
  }
});

test("主線第 1 章：兩個選項、id 即立場票值", () => {
  const expected = [
    ["fix", "refuse"],
    ["stage", "boundary"],
    ["pivot", "stable"],
    ["loyal", "leave"],
    ["calm", "hustle"],
  ];
  for (let company = 0; company < 5; company += 1) {
    const first = getChapter(company, 1);
    assert.equal(first.options.length, 2, `company ${company}`);
    assert.deepEqual(first.options.map((option) => option.id), expected[company]);
    assert.ok(first.title && first.body, `company ${company}`);
    for (const option of first.options) {
      assert.ok(option.t.length > 0);
      assert.ok(isInt(option.m) && isInt(option.p), option.id);
    }
  }
});

test("主線第 2、3 章：分歧覆蓋第 1 章所有票值", () => {
  const seenOptionIds = new Set();
  for (let company = 0; company < 5; company += 1) {
    const votes = getChapter(company, 1).options.map((option) => option.id);
    for (const chapterNumber of [2, 3]) {
      const chapters = STORY_CHAPTERS_BY_COMPANY(company).filter((entry) => entry.chapter === chapterNumber);
      for (const vote of votes) {
        const branch = chapters.map((entry) => getStoryBranch(entry, vote)).find(Boolean);
        assert.ok(branch, `company ${company} 第 ${chapterNumber} 章缺 ${vote} 分支`);
        assert.ok(branch.title && branch.body, `${company}:${chapterNumber}:${vote}`);
        assert.equal(branch.options.length, 2, `${company}:${chapterNumber}:${vote}`);
        for (const option of branch.options) {
          assert.ok(option.id && option.t, `${company}:${chapterNumber}:${vote}`);
          assert.ok(isInt(option.m) && isInt(option.p), `${company}:${chapterNumber}:${vote}`);
          assert.ok(!seenOptionIds.has(option.id), `選項 id 重複：${option.id}`);
          seenOptionIds.add(option.id);
        }
      }
    }
  }
});

test("Suck 訊息：A～D 每家 12 則、E 公司 18 則，每則兩個回覆", () => {
  const seenMessageIds = new Set();
  for (let company = 0; company < 5; company += 1) {
    const threads = SUCK_THREADS_BY_COMPANY(company);
    const castIds = new Set(COLLEAGUE_PROFILES.filter((item) => item.company === company).map((item) => item.id));
    const staffThreads = threads.filter((thread) => thread.castId);
    assert.equal(staffThreads.length, 4, `company ${company}`);
    for (const thread of staffThreads) assert.ok(castIds.has(thread.castId), thread.id);
    for (const thread of threads) {
      const progresses = thread.messages.map((message) => message.minProgress);
      assert.deepEqual([...progresses].sort((left, right) => left - right), progresses, thread.id);
      for (const message of thread.messages) {
        assert.ok(!seenMessageIds.has(message.t), `重複訊息：${thread.id}`);
        seenMessageIds.add(message.t);
        assert.ok(message.t.length > 0, thread.id);
        assert.equal(message.replies.length, 2, thread.id);
        for (const reply of message.replies) {
          assert.ok(reply.t.length > 0, thread.id);
          assert.ok(isInt(reply.m) && isInt(reply.p), `${thread.id} 回覆數值`);
        }
        assert.notEqual(message.replies[0].t, message.replies[1].t, thread.id);
      }
    }
    const expected = company === 4 ? 18 : 12;
    assert.equal(
      threads.reduce((total, thread) => total + thread.messages.length, 0),
      expected,
      `company ${company}`,
    );
  }
  assert.equal(SUCK_THREADS.flatMap((thread) => thread.messages).length, 66);
});

test("通用頻道：每則兩個回覆、數值為整數", () => {
  assert.ok(GENERIC_MESSAGES.length >= 10);
  for (const message of GENERIC_MESSAGES) {
    assert.ok(message.id && message.t);
    assert.equal(message.replies.length, 2, message.id);
    for (const reply of message.replies) {
      assert.ok(reply.t.length > 0, message.id);
      assert.ok(isInt(reply.m) && isInt(reply.p), message.id);
    }
  }
});
