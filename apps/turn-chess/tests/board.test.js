import assert from "node:assert/strict";
import test from "node:test";

const { buildDeck, getMatchKey, groupByMatchKey, pickMatchedPair, pickRandomPair, TOTAL_TILES } =
  await import("../js/board.js");

const fixedRandom = (values) => {
  let index = 0;
  return () => values[index++ % values.length];
};

const countByKey = (tiles) => {
  const counts = {};
  for (const tile of tiles) {
    const key = getMatchKey(tile);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};

test("a fresh deck holds sixteen pairs", async() => {
  const deck = buildDeck();

  assert.equal(deck.length, TOTAL_TILES);
  assert.deepEqual(countByKey(deck), {
    1: 2,
    2: 10,
    3: 2,
    4: 2,
    5: 2,
    6: 2,
    7: 2,
    8: 2,
    9: 2,
    10: 2,
    11: 2,
    12: 2
  });
});

test("shuffling keeps every tile", async() => {
  const deck = buildDeck();
  const sorted = [...deck].sort((a, b) => a - b);

  assert.deepEqual(sorted, [...buildDeck(32, fixedRandom([0]))].sort((a, b) => a - b));
});

test("1 and 2 pair up, and so do 13 and 14", async() => {
  assert.equal(getMatchKey(2), 1);
  assert.equal(getMatchKey(13), 2);
  assert.equal(getMatchKey(14), 2);
  assert.equal(getMatchKey(7), 7);
});

test("the enemy returns board positions even when some tiles are already open", async() => {
  const entries = [
    { index: 5, key: 3 },
    { index: 9, key: 3 },
    { index: 11, key: 7 }
  ];

  assert.deepEqual(pickMatchedPair(entries, 1, fixedRandom([0, 0])), [5, 9]);
});

test("a lucky enemy takes a pair and an unlucky one does not", async() => {
  const entries = [
    { index: 0, key: 4 },
    { index: 1, key: 4 }
  ];

  assert.deepEqual(pickMatchedPair(entries, 1, fixedRandom([0, 0])), [0, 1]);
  assert.equal(pickMatchedPair(entries, 0, fixedRandom([0, 0])), null);
});

test("the enemy has no pair to take on a board without duplicates", async() => {
  const entries = [
    { index: 0, key: 1 },
    { index: 1, key: 2 },
    { index: 2, key: 3 }
  ];

  assert.equal(pickMatchedPair(entries, 1), null);
});

test("the random fallback picks two different tiles", async() => {
  const entries = [0, 1, 2, 3].map((index) => ({ index: index * 2, key: index }));

  const picked = pickRandomPair(entries, fixedRandom([0.1, 0.7, 0.3]));

  assert.equal(picked.length, 2);
  assert.notEqual(picked[0], picked[1]);
  for (const index of picked) {
    assert.ok(entries.some((entry) => entry.index === index));
  }
});

test("groupByMatchKey keeps every index of a key", async() => {
  const groups = groupByMatchKey([
    { index: 2, key: 1 },
    { index: 7, key: 1 },
    { index: 4, key: 5 }
  ]);

  assert.deepEqual(groups, [
    { key: 1, indices: [2, 7] },
    { key: 5, indices: [4] }
  ]);
});

const { memoryCapacityFor, rememberTiles, forgetTiles,
  pickAiPair, pointsForMatch, COMBO_CAP } = await import("../js/board.js");

test("AI memory capacity follows opponent success rate", () => {
  assert.equal(memoryCapacityFor(0.1), 4);
  assert.equal(memoryCapacityFor(0.2), 8);
  assert.equal(memoryCapacityFor(0), 0);
  assert.equal(memoryCapacityFor(undefined), 0);
});

test("rememberTiles keeps only the most recent tiles within capacity", () => {
  const memory = rememberTiles(
    [{ index: 0, key: 3 }, { index: 1, key: 4 }],
    [{ index: 2, key: 5 }, { index: 0, key: 3 }],
    3
  );
  assert.deepEqual(memory, [
    { index: 1, key: 4 },
    { index: 2, key: 5 },
    { index: 0, key: 3 }
  ]);
  assert.deepEqual(rememberTiles(memory, [{ index: 9, key: 9 }], 0), []);
  assert.deepEqual(forgetTiles(memory, [1, 2]), [{ index: 0, key: 3 }]);
});

test("AI takes a pair it remembers seeing", () => {
  const entries = [
    { index: 0, key: 3 },
    { index: 1, key: 4 },
    { index: 2, key: 3 },
    { index: 3, key: 5 }
  ];
  const memory = [{ index: 0, key: 3 }, { index: 2, key: 3 }];
  // random() < 0.85 想得起來；成功率給 0，證明是靠記憶不是靠運氣
  assert.deepEqual(pickAiPair(entries, memory, 0, fixedRandom([0.1])), [0, 2]);
});

test("AI ignores remembered tiles that left the board", () => {
  const entries = [
    { index: 1, key: 4 },
    { index: 3, key: 5 }
  ];
  const memory = [{ index: 0, key: 3 }, { index: 2, key: 3 }];
  const picked = pickAiPair(entries, memory, 0, fixedRandom([0.1, 0.2, 0.3]));
  assert.deepEqual([...picked].sort(), [1, 3]);
});

test("rare pair and combo streak score extra points", () => {
  assert.equal(pointsForMatch(7, 1), 1);
  assert.equal(pointsForMatch(1, 1), 2);
  assert.equal(pointsForMatch(7, 2), 2);
  assert.equal(pointsForMatch(1, 3), 3);
  assert.equal(COMBO_CAP, 3);
});
