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

// 每種音效共用一個 Audio 實例：連點同一音效只會重播，不會堆疊出好幾個聲音；
// 不同音效（翻牌＋抵銷）仍可同時響。
const audioPool = new Map();

export const playAudioEffect = (src, rate = 1) => {
  if (!isSoundEnabled() || typeof Audio === "undefined") {
    return;
  }

  let audio = audioPool.get(src);
  if (!audio) {
    audio = new Audio();
    audioPool.set(src, audio);
  }
  audio.src = `${pathName}music/${src}.mp3`;
  audio.playbackRate = rate;
  try {
    audio.currentTime = 0;
  } catch {
    // 尚未載入 metadata 時設定 currentTime 可能丟錯，忽略即可
  }

  const played = audio.play();
  if (played && typeof played.catch === "function") {
    played.catch(() => {});
  }
};
