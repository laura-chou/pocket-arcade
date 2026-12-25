// 三個遊戲共用的介面圖示。只放會重複用到的箭頭、房子、音效、清除與搜尋；
// 各遊戲自己的裝飾（獎盃、皇冠、角色圖）留在原處。
const wrap = (body, className = "icon") =>
  `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
  back: wrap('<path d="M15 5l-7 7 7 7"/>'),
  home: wrap('<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
  soundOn: wrap(
    '<path class="sound-body" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="sound-waves" d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11"/>',
    "icon icon-speaker"
  ),
  soundOff: wrap(
    '<path class="sound-body" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="sound-slash" d="M5 5l14 14"/>',
    "icon icon-speaker"
  ),
  close: wrap('<path d="M6 6l12 12M18 6L6 18"/>')
};

// 把 HTML 裡的 <button data-icon="back"> 填成共用 SVG。
export const applyIcons = (root = document) => {
  root.querySelectorAll("[data-icon]").forEach((element) => {
    const markup = ICONS[element.dataset.icon];
    if (markup) {
      element.innerHTML = markup;
    }
  });
};
