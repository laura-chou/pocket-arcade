export const TOTAL_TILES = 32;

// 1 與 2 是同圖案不同顏色，13 與 14 也是，配對時要當成同一種
export const getMatchKey = (num) => {
  if (num === 2) {
    return 1;
  }
  if (num === 13 || num === 14) {
    return 2;
  }
  return num;
};

export const shuffle = (items, random = Math.random) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

// 32 張：1、2 各一張（互為一對），3–12 各兩張，13、14 各五張（彼此互配）
export const buildDeck = (total = TOTAL_TILES, random = Math.random) => {
  const tiles = [1, 2];

  for (let i = 3; i <= 12; i++) {
    tiles.push(i, i);
  }

  for (let i = 0; i < 5; i++) {
    tiles.push(13, 14);
  }

  return shuffle(tiles.slice(0, total), random);
};

// entries 是 [{ index, key }]，index 是棋盤上的位置，key 是比對用的圖案
export const groupByMatchKey = (entries) => {
  const groups = new Map();

  for (const { index, key } of entries) {
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(index);
  }

  return [...groups.entries()].map(([key, indices]) => ({ key, indices }));
};

// 電腦先挑一組「有機會配對」的牌，再依成功率決定要不要真的配對
export const pickMatchedPair = (entries, rate, random = Math.random) => {
  const candidates = groupByMatchKey(entries).filter((group) => group.indices.length >= 2);

  if (candidates.length === 0) {
    return null;
  }

  const group = candidates[Math.floor(random() * candidates.length)];
  return random() < rate ? group.indices.slice(0, 2) : null;
};

export const pickRandomPair = (entries, random = Math.random) => {
  return shuffle(entries.map(({ index }) => index), random).slice(0, 2);
};

// ---- AI 有限記憶 ----
// capacity 是記得住的牌數；記住的牌被消除或位置被交換後要清掉，否則會翻到空氣。
export const memoryCapacityFor = (successRate) =>
  Math.round((Number(successRate) || 0) * 40);

export const rememberTiles = (memory, entries, capacity) => {
  if (capacity <= 0) return [];
  const next = [...memory];
  for (const entry of entries) {
    const existing = next.findIndex((item) => item.index === entry.index);
    if (existing >= 0) next.splice(existing, 1);
    next.push({ index: entry.index, key: entry.key });
  }
  return next.slice(-capacity);
};

export const forgetTiles = (memory, indices) => {
  const gone = new Set(indices);
  return memory.filter((item) => !gone.has(item.index));
};

// AI 挑牌順序：先用記憶裡的已知配對（85% 想得起來），再靠成功率幸運命中，
// 最後隨機翻，隨機時優先帶一張記得的牌去探另一張。
export const pickAiPair = (entries, memory, rate, random = Math.random) => {
  const onBoard = new Map(entries.map((entry) => [entry.index, entry.key]));
  const known = memory.filter((item) => onBoard.get(item.index) === item.key);
  const knownPair = groupByMatchKey(known).find((group) => group.indices.length >= 2);
  if (knownPair && random() < 0.85) {
    return knownPair.indices.slice(0, 2);
  }
  const lucky = pickMatchedPair(entries, rate, random);
  if (lucky) return lucky;
  if (known.length > 0 && entries.length > 1) {
    const first = known[Math.floor(random() * known.length)].index;
    const rest = entries.filter((entry) => entry.index !== first);
    const second = rest[Math.floor(random() * rest.length)].index;
    return [first, second];
  }
  return pickRandomPair(entries, random);
};

// ---- 計分 ----
// 稀有對（1/2 互配，全盤只有一對）值 2 分；連莊第 2 對起每對多 +1，
// 讓排行榜分數能區分「穩穩清台」與「連莊清台」。分數仍是整數，送分欄位相容。
export const COMBO_CAP = 3;

export const pointsForMatch = (matchKey, streak) => {
  const base = matchKey === 1 ? 2 : 1;
  const comboBonus = streak >= 2 ? 1 : 0;
  return base + comboBonus;
};
