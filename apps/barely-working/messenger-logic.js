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
// pending 是「已寄出、還躺在待回佇列」的章節：不重寄，也不讓後面的章節插隊。
export function pickInboxChapter({ company, progress, vote = "", seen = new Set(), pending = new Set() }) {
  const chapters = STORY_CHAPTERS_BY_COMPANY(company).sort((left, right) => left.chapter - right.chapter);
  for (const chapter of chapters) {
    if (seen.has(inboxKey(chapter))) continue;
    if (progress < chapter.minProgress) return null;
    if (pending.has(inboxKey(chapter))) return null;
    if (chapter.chapter === 1) return { chapter, branch: null, key: inboxKey(chapter) };
    const branch = getStoryBranch(chapter, vote);
    if (!branch) continue;
    return { chapter, branch, key: inboxKey(chapter) };
  }
  return null;
}

// Suck 逐「輪」解鎖：四位同事各出一則第 1 句，才一起進第 2 句。
// 循序掃描會讓排在後面的人永遠等不到出場，一輪只看得到第一位。
export function pickSuckMessage({ company, progress, seen = new Set() }) {
  const threads = SUCK_THREADS_BY_COMPANY(company);
  const depth = Math.max(0, ...threads.map((thread) => thread.messages.length));
  for (let index = 0; index < depth; index += 1) {
    for (const thread of threads) {
      const message = thread.messages[index];
      if (!message) continue;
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

// 主線只看存錢進度：progress 一到章節門檻就排最前面，不必先處理幾則同事訊息。
// skipInbox 讓兩封信之間至少夾一則一般訊息，進度一次跳很大時才不會連寄好幾章。
export function pickNextMessage({
  company,
  progress,
  vote = "",
  seen = new Set(),
  pending = new Set(),
  skipInbox = false,
  genericPool = GENERIC_MESSAGES,
}) {
  const inbox = skipInbox ? null : pickInboxChapter({ company, progress, vote, seen, pending });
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
