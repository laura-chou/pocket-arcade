import { pathName } from "../js/common.js";

const SOUND_KEY = "monster-sound";

export const SPEAKER_ON = `<svg class="icon-speaker" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>
  </svg>`;

export const SPEAKER_OFF = `<svg class="icon-speaker" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4Z"/><path d="M15.5 10l4.5 4.5M20 10l-4.5 4.5"/>
  </svg>`;

export const isSoundOn = () => sessionStorage.getItem(SOUND_KEY) !== "off";

export const setSoundOn = (isOn) => {
  sessionStorage.setItem(SOUND_KEY, isOn ? "on" : "off");
};

export const playAudioEffect = (src) => {
  if (!isSoundOn()) {
    return;
  }
  const audio = new Audio();
  audio.src = `${pathName}music/${src}.mp3`;
  audio.play().catch(() => {});
};

export const calcLifePercent = (currentLife, originLife) => {
  return Math.max(0, Math.min(100, (currentLife / originLife) * 100));
}

export const isPlayerWin = (monsterLife) => {
  return monsterLife === 0;
}

export const getGameRules = () => {
  return `
    <ul class="nav nav-pills nav-fill rules-tabs">
      <li class="nav-item">
        <button class="nav-link active"
          data-bs-toggle="tab"
          data-bs-target="#tab-ui">
          介面說明
        </button>
      </li>
      <li class="nav-item">
        <button class="nav-link"
          data-bs-toggle="tab"
          data-bs-target="#tab-rule">
          遊戲規則
        </button>
      </li>
      <li class="nav-item">
        <button class="nav-link"
          data-bs-toggle="tab"
          data-bs-target="#tab-result">
          勝負條件
        </button>
      </li>
    </ul>
    <div class="tab-content">
      <div class="tab-pane fade show active" id="tab-ui">
        <div class="rule-list">
          <div class="rule-row">
            <img class="icon" src="${pathName}images/heart.png" alt="">
            生命值
          </div>
          <div class="rule-row">
            <img class="icon" src="${pathName}images/punching.png" alt="">
            你的攻擊力
          </div>
          <div class="rule-row">
            <img class="icon" src="${pathName}images/claw.png" alt="">
            怪獸攻擊力
          </div>
          <div class="rule-row">
            <img class="icon" src="${pathName}images/monster1.png" alt="">
            怪獸出現次數
          </div>
        </div>
      </div>

      <div class="tab-pane fade" id="tab-rule">
        <div class="rule-board" aria-hidden="true">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<span>${n}</span>`).join("")}
        </div>
        <ul class="rule-points">
          <li>
            <strong>關卡總數：</strong>5
          </li>
          <li>
            <strong>記住順序：</strong>
            怪獸會依照出現次數，依序出現在九宮格內，例如：3 → 7 → 1
          </li>
          <li>
            <strong>依序點擊：</strong>
            怪獸出現後，按照順序點擊九宮格。
          </li>
        </ul>
      </div>

      <div class="tab-pane fade" id="tab-result">
        <ul class="rule-points">
          <li>
            <strong>正確攻擊：</strong>
            順序完全正確可攻擊怪獸一次。
          </li>
          <li>
            <strong>錯誤反擊：</strong>
            點錯順序會被怪獸攻擊一次。
          </li>
          <li>
            <strong>死亡重來：</strong>
            如果生命值歸零，遊戲將直接結束。
          </li>
        </ul>
      </div>
    </div>
  `
}