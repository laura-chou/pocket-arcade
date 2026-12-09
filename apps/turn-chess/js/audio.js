import { pathName } from "./common.js";

const SOUND_KEY = "chess-sound";

const getStore = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export const isSoundEnabled = () => {
  const store = getStore();
  if (!store) {
    return true;
  }

  try {
    return store.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
};

export const setSoundEnabled = (enabled) => {
  const store = getStore();
  if (!store) {
    return;
  }

  try {
    store.setItem(SOUND_KEY, enabled ? "on" : "off");
  } catch {
    // Private mode can reject writes; the toggle simply does not persist.
  }
};

export const toggleSound = () => {
  const enabled = !isSoundEnabled();
  setSoundEnabled(enabled);
  return enabled;
};

export const playAudioEffect = (src, rate = 1) => {
  if (!isSoundEnabled() || typeof Audio === "undefined") {
    return;
  }

  const audio = new Audio();
  audio.src = `${pathName}music/${src}.mp3`;
  audio.playbackRate = rate;

  const played = audio.play();
  if (played && typeof played.catch === "function") {
    played.catch(() => {});
  }
};
