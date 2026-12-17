import { accordionEffect } from "../../../shared/js/accordion.js";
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

export const audioEffect = (src, rate = 1) => {
  if (!isSoundEnabled()) {
    return;
  }
  const audio = new Audio();
  audio.src = `${pathName}music/${src}.mp3`;
  audio.playbackRate = rate;
  audio.play().catch(() => {});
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

export const serverError = async (isRedirect = true) => {
  await showDialog({
    icon: "error",
    title: "伺服器錯誤",
    html: `<h3>請稍後再試</h3>`,
    timer: 3000,
    showConfirmButton: false,
    allowOutsideClick: false,
    willClose: () => {
      if (isRedirect) {
        redirectToHome();
      }
    }
  });
};
