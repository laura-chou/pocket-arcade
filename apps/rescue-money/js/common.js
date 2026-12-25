import { accordionEffect } from "../../../shared/js/accordion.js";
import { ICONS } from "../../../shared/js/icons.js";
import { removeStorage } from "./store.js";
import { getBasePath, getLocalItem, setLocalItem } from "./utils.js";

export { escapeHtml, moneyFormat, parseMoney, randNumber, randNumberWithMin } from "./utils.js";

export const pathName = typeof window !== "undefined"
  ? getBasePath(window.location.pathname)
  : "/";

// History API 會改變 document base URL，讓 ../ 相對路徑的 favicon 重新解析到錯誤目錄。
export const syncFavicon = (file = "images/wallet.png") => {
  const icon = document.querySelector('link[rel="icon"]');
  if (icon) {
    icon.href = `${pathName}${file}`;
  }
};

const SOUND_KEY = "rescueMoneySound";

export const isSoundEnabled = () => getLocalItem(SOUND_KEY) !== "off";

export const setSoundEnabled = (enabled) => {
  setLocalItem(SOUND_KEY, enabled ? "on" : "off");
};

// Small per-effect pool: rapid clicks reuse a bounded set of Audio
// elements instead of stacking unbounded instances.
const AUDIO_POOL_SIZE = 4;
const AUDIO_THROTTLE_MS = 45;
const audioPools = new Map();

export const audioEffect = (src, rate = 1) => {
  if (!isSoundEnabled() || typeof Audio === "undefined") {
    return;
  }
  const now = Date.now();
  let pool = audioPools.get(src);
  if (!pool) {
    pool = { items: [], index: 0, lastAt: 0 };
    audioPools.set(src, pool);
  }
  if (now - pool.lastAt < AUDIO_THROTTLE_MS) {
    return;
  }
  pool.lastAt = now;

  let audio = pool.items[pool.index % AUDIO_POOL_SIZE];
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
    pool.items[pool.index % AUDIO_POOL_SIZE] = audio;
  }
  pool.index += 1;
  try {
    audio.pause();
    audio.src = `${pathName}music/${src}.mp3`;
    audio.playbackRate = Math.min(2.5, Math.max(0.5, Number(rate) || 1));
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {
    // Audio can be unavailable before the first user gesture.
  }
};

export const setParticles = (effect) => {
  particlesJS.load("particles-js", `${pathName}assets/${effect}-particles.json`);
};

export { accordionEffect };

export const redirectToHome = (isRedirect = true) => {
  removeStorage();
  if (isRedirect) {
    window.location.href = pathName;
  }
};

export const restartGame = () => {
  removeStorage();
  window.location.href = `${pathName}html/start.html`;
};

export const showDialog = (options = {}) => {
  const customClass = { popup: "app-popup", ...(options.customClass ?? {}) };
  return Swal.fire({ ...options, customClass });
};

// Non-blocking notice: offline play must never be trapped behind a modal.
export const showToast = (message, { tone = "info", duration = 4200 } = {}) => {
  if (typeof document === "undefined") {
    return null;
  }
  let region = document.querySelector(".app-toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "app-toast-region";
    region.setAttribute("aria-live", "polite");
    document.body.appendChild(region);
  }
  const toast = document.createElement("div");
  toast.className = `app-toast app-toast-${tone}`;
  toast.setAttribute("role", "status");
  toast.textContent = message;
  region.replaceChildren(toast);
  window.setTimeout(() => toast.remove(), duration);
  return toast;
};

export const serverError = async (isRedirect = false) => {
  showToast("伺服器暫時無法使用 遊戲可玩 成績會暫存", { tone: "warning" });
  if (isRedirect) {
    window.setTimeout(() => redirectToHome(), 900);
  }
};

const updateSoundButton = (button) => {
  const enabled = isSoundEnabled();
  button.innerHTML = enabled ? ICONS.soundOn : ICONS.soundOff;
  button.setAttribute("aria-pressed", String(enabled));
  button.setAttribute("aria-label", enabled ? "關閉音效" : "開啟音效");
};

// Unified page chrome: back button top-left, sound toggle top-right,
// both at least 44px. Existing #sound buttons are adopted, not duplicated.
export const setupPageChrome = ({ backLabel = "回首頁", onBack = null, showBack = true, backIcon = "back" } = {}) => {
  if (typeof document === "undefined") {
    return {};
  }
  let backButton = document.querySelector("[data-page-back]");
  if (showBack && !backButton) {
    backButton = document.createElement("button");
    backButton.type = "button";
    backButton.className = "page-chrome-btn page-back-btn";
    backButton.dataset.pageBack = "true";
    backButton.setAttribute("aria-label", backLabel);
    backButton.innerHTML = ICONS[backIcon] || ICONS.back;
    document.body.appendChild(backButton);
  }
  if (backButton) {
    backButton.setAttribute("aria-label", backLabel);
    backButton.addEventListener("click", () => {
      if (onBack) {
        onBack();
      } else {
        redirectToHome();
      }
    });
  }

  let soundButton = document.querySelector("#sound, [data-page-sound]");
  if (!soundButton) {
    soundButton = document.createElement("button");
    soundButton.type = "button";
    soundButton.id = "sound";
    soundButton.className = "page-chrome-btn page-sound-btn";
    soundButton.dataset.pageSound = "true";
    document.body.appendChild(soundButton);
  } else if (!soundButton.classList.contains("sound-toggle")) {
    soundButton.classList.add("page-chrome-btn", "page-sound-btn");
  }
  updateSoundButton(soundButton);
  if (!soundButton.dataset.chromeWired) {
    soundButton.dataset.chromeWired = "true";
    soundButton.addEventListener("click", () => {
      setSoundEnabled(!isSoundEnabled());
      updateSoundButton(soundButton);
      if (isSoundEnabled()) {
        audioEffect("money");
      }
    });
  }
  return { backButton, soundButton };
};
