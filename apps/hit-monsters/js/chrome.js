import { isSoundOn, setSoundOn, SPEAKER_ON, SPEAKER_OFF } from "./start.js";
import { ICONS } from "../../../shared/js/icons.js";

// 三頁統一的頁首工具列：左上返回、右上音效開關，觸控目標一律 44px。
// 遊戲頁已有自己的離開/音效鈕，不用這個。
// backLabel 仍作為無障礙名稱；showLabel=false 時只留圖示。
export const mountPageChrome = ({ backHref, backLabel, backIcon = "back", showLabel = true }) => {
  const bar = document.createElement("nav");
  bar.className = "page-chrome";
  bar.innerHTML = `
    <a class="chrome-btn chrome-back" href="${backHref}" aria-label="${backLabel}">
      ${ICONS[backIcon] || ICONS.back}
      ${showLabel ? `<span>${backLabel}</span>` : ""}
    </a>
    <button type="button" class="chrome-btn chrome-sound" id="chrome-sound"></button>
  `;
  document.body.appendChild(bar);

  const soundButton = bar.querySelector("#chrome-sound");
  const render = () => {
    const isOn = isSoundOn();
    soundButton.setAttribute("aria-pressed", String(isOn));
    soundButton.setAttribute("aria-label", isOn ? "關閉音效" : "開啟音效");
    soundButton.innerHTML = isOn ? SPEAKER_ON : SPEAKER_OFF;
  };
  soundButton.addEventListener("click", () => {
    setSoundOn(!isSoundOn());
    render();
  });
  render();
  return bar;
};
