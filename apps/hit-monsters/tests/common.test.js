import "./setup.js";

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  accordionEffect,
  convertToBool,
  getMonsterData,
  getRandomsNoConsecutive,
  getRewardData,
  isNullOrEmpty,
  randNumberWithMin
} from "../js/common.js";

const makeAccordion = () => {
  const panel = { style: { maxHeight: "" }, scrollHeight: 42 };
  const classes = new Set();
  const element = {
    classList: {
      toggle: (name) => (classes.has(name) ? classes.delete(name) : classes.add(name))
    },
    nextElementSibling: panel,
    attributes: {},
    setAttribute(name, value) {
      this.attributes[name] = value;
    }
  };
  return { element, panel, classes };
};

test("convertToBool only accepts the documented truthy strings", () => {
  assert.equal(convertToBool("true"), true);
  assert.equal(convertToBool("TRUE"), true);
  assert.equal(convertToBool("1"), true);
  assert.equal(convertToBool("false"), false);
  assert.equal(convertToBool(null), false);
  assert.equal(convertToBool(undefined), false);
});

test("isNullOrEmpty treats blank input as empty", () => {
  assert.equal(isNullOrEmpty(null), true);
  assert.equal(isNullOrEmpty(undefined), true);
  assert.equal(isNullOrEmpty("  "), true);
  assert.equal(isNullOrEmpty("勇者"), false);
});

test("randNumberWithMin stays inside the requested range", () => {
  for (let i = 0; i < 200; i++) {
    const value = randNumberWithMin(1, 10);
    assert.equal(Number.isInteger(value), true);
    assert.equal(value >= 1 && value <= 10, true);
  }
});

test("getRandomsNoConsecutive never repeats a neighbour", () => {
  for (let i = 0; i < 50; i++) {
    const result = getRandomsNoConsecutive(6, 8);
    assert.equal(result.length, 6);
    result.forEach((value, index) => {
      assert.equal(value >= 0 && value <= 8, true);
      if (index > 0) {
        assert.notEqual(value, result[index - 1]);
      }
    });
  }
});

test("monster and reward data are looked up by rank", () => {
  assert.equal(getMonsterData(1).life, 100);
  assert.equal(getMonsterData("5").attack, 40);
  assert.equal(getRewardData(2).life, 20);
  assert.equal(getMonsterData(99), undefined);
});

test("accordionEffect opens, reports the state and closes again", () => {
  const { element, panel, classes } = makeAccordion();

  accordionEffect(element);
  assert.equal(classes.has("active"), true);
  assert.equal(panel.style.maxHeight, "42px");
  assert.equal(element.attributes["aria-expanded"], "true");

  accordionEffect(element);
  assert.equal(classes.has("active"), false);
  assert.equal(panel.style.maxHeight, null);
  assert.equal(element.attributes["aria-expanded"], "false");
});
