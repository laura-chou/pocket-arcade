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
