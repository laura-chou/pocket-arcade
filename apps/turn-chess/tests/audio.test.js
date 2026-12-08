import test from "node:test";
import assert from "node:assert/strict";

import { isSoundEnabled, playAudioEffect, setSoundEnabled, toggleSound } from "../js/audio.js";

const installStorage = (entries = {}) => {
  const values = new Map(Object.entries(entries));
  globalThis.localStorage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value))
  };
  return values;
};

test("sound is enabled when nothing is stored", (t) => {
  t.after(() => delete globalThis.localStorage);
  installStorage();

  assert.equal(isSoundEnabled(), true);
});

test("stored preference wins over the default", (t) => {
  t.after(() => delete globalThis.localStorage);
  installStorage({ "chess-sound": "off" });

  assert.equal(isSoundEnabled(), false);
});

test("setSoundEnabled writes the preference", (t) => {
  t.after(() => delete globalThis.localStorage);
  const values = installStorage();

  setSoundEnabled(false);
  assert.equal(values.get("chess-sound"), "off");
  assert.equal(isSoundEnabled(), false);

  setSoundEnabled(true);
  assert.equal(isSoundEnabled(), true);
});

test("toggleSound returns the state it just stored", (t) => {
  t.after(() => delete globalThis.localStorage);
  installStorage();

  assert.equal(toggleSound(), false);
  assert.equal(toggleSound(), true);
});

test("a storage that throws is treated as enabled", (t) => {
  t.after(() => delete globalThis.localStorage);
  globalThis.localStorage = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    }
  };

  assert.equal(isSoundEnabled(), true);
  assert.doesNotThrow(() => setSoundEnabled(false));
  assert.equal(toggleSound(), false);
});

test("playAudioEffect stays silent when sound is off", (t) => {
  const played = [];
  t.after(() => {
    delete globalThis.localStorage;
    delete globalThis.Audio;
  });
  installStorage({ "chess-sound": "off" });
  globalThis.Audio = function Audio() {
    this.play = () => {
      played.push(this.src);
      return Promise.resolve();
    };
  };

  playAudioEffect("flip");

  assert.deepEqual(played, []);
});

test("playAudioEffect plays the matching file when sound is on", (t) => {
  const played = [];
  t.after(() => {
    delete globalThis.localStorage;
    delete globalThis.Audio;
  });
  installStorage();
  globalThis.Audio = function Audio() {
    this.play = () => {
      played.push(this.src);
      return Promise.resolve();
    };
  };

  playAudioEffect("victory");

  assert.deepEqual(played, ["/music/victory.mp3"]);
});
