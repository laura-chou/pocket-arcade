import { isSoundEnabled, toggleSound } from "./audio.js";
import { ICONS, applyIcons } from "../../../shared/js/icons.js";

// 各頁共用的角落導覽：左上返回、右上音效。HTML 裡放
// <button class="nav-btn js-back" data-icon="back" data-href="..."> 與
// <button class="nav-btn js-sound">，呼叫 initCornerNav() 即可。
export const syncSoundButtons = (enabled = isSoundEnabled()) => {
  document.querySelectorAll(".js-sound, #sound").forEach((button) => {
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "關閉音效" : "開啟音效");
    button.innerHTML = enabled ? ICONS.soundOn : ICONS.soundOff;
  });
};

export const initCornerNav = () => {
  applyIcons();
  syncSoundButtons();
  document.querySelectorAll(".js-sound").forEach((button) => {
    button.addEventListener("click", () => syncSoundButtons(toggleSound()));
  });
  document.querySelectorAll(".js-back").forEach((button) => {
    button.addEventListener("click", () => {
      const href = button.dataset.href;
      if (href) {
        window.location.href = href;
      }
    });
  });
};
