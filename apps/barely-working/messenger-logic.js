// 訊息挑選邏輯（純函式，不碰 DOM/state）。
//
// seen 是已處理過的訊息 key 集合：
//   信箱 `inbox:<chapterId>`
//   Suck `suck:<threadId>:<index>`

import {
  GENERIC_MESSAGES,
  STORY_CHAPTERS_BY_COMPANY,
  SUCK_THREADS_BY_COMPANY,
  getStoryBranch,
} from "./story-data.js";

export const inboxKey = (chapter) => `inbox:${chapter.id}`;
export const suckKey = (thread, index) => `suck:${thread.id}:${index}`;

// 主線依章節順序解鎖：前一章沒處理就停在原地，不會跳章。
export function pickInboxChapter({ company, progress, vote = "", seen = new Set() }) {
  const chapters = STORY_CHAPTERS_BY_COMPANY(company).sort((left, right) => left.chapter - right.chapter);
  for (const chapter of chapters) {
    if (seen.has(inboxKey(chapter))) continue;
    if (progress < chapter.minProgress) return null;
    if (chapter.chapter === 1) return { chapter, branch: null, key: inboxKey(chapter) };
    const branch = getStoryBranch(chapter, vote);
    if (!branch) continue;
    return { chapter, branch, key: inboxKey(chapter) };
  }
  return null;
}

// Suck 依「同一則對話串內逐則解鎖」；整串跑完才換下一位同事。
export function pickSuckMessage({ company, progress, seen = new Set() }) {
  for (const thread of SUCK_THREADS_BY_COMPANY(company)) {
    for (const [index, message] of thread.messages.entries()) {
      const key = suckKey(thread, index);
      if (seen.has(key)) continue;
      if (progress < (message.minProgress || 0)) return null;
      return { thread, message, index, key };
    }
  }
  return null;
}

// 對話串都跑完後才輪到通用頻道，避免通用訊息蓋掉有名字的同事。
export function pickGenericMessage({ seen = new Set(), pool = GENERIC_MESSAGES }) {
  return pool.find((message) => !seen.has(`random:${message.id}`)) || null;
}

// allowInbox=false 時先放一般訊息：主線與雜事的比例約 1:8，故事不會一解鎖就插隊。
export function pickNextMessage({ company, progress, vote = "", seen = new Set(), genericPool = GENERIC_MESSAGES, allowInbox = true }) {
  const inbox = allowInbox ? pickInboxChapter({ company, progress, vote, seen }) : null;
  if (inbox) return { channel: "inbox", ...inbox };
  const suck = pickSuckMessage({ company, progress, seen });
  if (suck) return { channel: "suck", ...suck };
  const generic = pickGenericMessage({ seen, pool: genericPool });
  if (generic) return { channel: "random", message: generic, index: 0, key: `random:${generic.id}` };
  return null;
}

// 回覆只回傳原始加減值；金額換算（基礎收入 × 事件係數 × 壓力）留在 game.js，畫面顯示的數字就是實拿。
export function applyReply(reply) {
  return { money: Number(reply?.m || 0), pressure: Number(reply?.p || 0) };
}

// 樂觀削減壓力，回傳實際扣掉的值；壓力不會因此變負。
export function reliefPressure(pressure, delta) {
  const before = Math.max(0, Number(pressure) || 0);
  const after = Math.max(0, before + (Number(delta) || 0));
  return { pressure: after, delta: after - before };
}
