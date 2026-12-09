import assert from "node:assert/strict";
import test from "node:test";

const withRandom = async (values, run) => {
  const original = Math.random;
  let index = 0;
  Math.random = () => values[index++];
  try {
    return await run();
  } finally {
    Math.random = original;
  }
};

test("randNumber keeps the draw inside 1..max", async() => {
  const { randNumber } = await import("../js/common.js");

  assert.equal(await withRandom([0], () => randNumber(6)), 1);
  assert.equal(await withRandom([0.999999], () => randNumber(6)), 6);
  assert.equal(await withRandom([0.5], () => randNumber(6)), 4);
});

test("randNumber gives every id the same share", async() => {
  const { randNumber } = await import("../js/common.js?uniform");

  const samples = 6000;
  const counts = new Map();
  for (let i = 0; i < samples; i++) {
    const value = (i + 0.5) / samples;
    const id = await withRandom([value], () => randNumber(6));
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  assert.deepEqual([...counts.keys()].sort(), [1, 2, 3, 4, 5, 6]);
  for (const [id, count] of counts) {
    assert.equal(count, 1000, `id ${id} was drawn ${count} times`);
  }
});
