import { pathName } from "../js/common.js";
import { ICONS } from "../../../shared/js/icons.js";

const SOUND_KEY = "monster-sound";

export const SPEAKER_ON = ICONS.soundOn;
export const SPEAKER_OFF = ICONS.soundOff;

// 音效偏好存 localStorage 跨次保留；讀取時相容舊版 sessionStorage 的值並搬移。
export const isSoundOn = () => {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    if (saved !== null) {
      return saved !== "off";
    }
    const legacy = sessionStorage.getItem(SOUND_KEY);
    if (legacy !== null) {
      localStorage.setItem(SOUND_KEY, legacy);
      return legacy !== "off";
    }
  } catch {
    /* storage 不可用時預設開啟 */
  }
  return true;
};

export const setSoundOn = (isOn) => {
  try {
    localStorage.setItem(SOUND_KEY, isOn ? "on" : "off");
  } catch {
    sessionStorage.setItem(SOUND_KEY, isOn ? "on" : "off");
  }
};

// 同一種音效共用一小池 Audio 物件並節流，連點不會疊出十幾個 press 音。
const AUDIO_POOL_SIZE = 3;
const AUDIO_THROTTLE_MS = 60;
const audioPool = new Map();
const lastPlayedAt = new Map();

export const playAudioEffect = (src) => {
  if (!isSoundOn()) {
    return;
  }
  const now = Date.now();
  if (now - (lastPlayedAt.get(src) || 0) < AUDIO_THROTTLE_MS) {
    return;
  }
  lastPlayedAt.set(src, now);
  const pool = audioPool.get(src) || [];
  let audio = pool.find((item) => item.paused === true || item.ended);
  if (!audio && pool.length < AUDIO_POOL_SIZE) {
    audio = new Audio();
    audio.src = `${pathName}music/${src}.mp3`;
    pool.push(audio);
    audioPool.set(src, pool);
  }
  if (!audio) {
    audio = pool[0];
  }
  try {
    audio.currentTime = 0;
  } catch {
    /* 尚未載入時忽略 */
  }
  audio.play().catch(() => {});
};

// 序列顯示間隔隨關卡縮短：1000 → 700ms，後段不拖沓。
export const getSequenceInterval = (rank) => {
  const intervals = [1000, 925, 850, 775, 700];
  return intervals[Math.min(Math.max(rank, 1), intervals.length) - 1];
};

// 全有全無：順序全部正確才能攻擊怪獸（全額傷害、零反擊）；
// 只要有一步錯就不造成傷害，怪獸全額反擊（護盾可完全抵擋並反彈，見 start.html）。
export const calcRoundOutcome = (playerAttack, monsterAttack, appearIndex, selectIndex) => {
  const perfect =
    selectIndex.length === appearIndex.length &&
    appearIndex.every((padIndex, i) => selectIndex[i] === padIndex);
  return {
    perfect,
    damage: perfect ? playerAttack : 0,
    counter: perfect ? 0 : monsterAttack
  };
};

export const calcLifePercent = (currentLife, originLife) => {
  return Math.max(0, Math.min(100, (currentLife / originLife) * 100));
}

export const MAX_SHIELD = 2;

// 護盾擋下反擊時，反彈一半的傷害（向下取整）。
export const SHIELD_REFLECT_RATIO = 0.5;

export const getShieldReflectDamage = (monsterAttack) => {
  return Math.floor(Math.max(0, Number(monsterAttack) || 0) * SHIELD_REFLECT_RATIO);
};

// 準備迎戰的護盾預覽：選生命獎勵會多一層，滿了就維持上限。
export const getShieldPreview = (shield, pickedLife) => {
  const current = Math.max(0, Number(shield) || 0);
  return pickedLife ? Math.min(MAX_SHIELD, current + 1) : current;
};

export const getShieldBadgeLabel = (shield) => {
  if (shield >= MAX_SHIELD) {
    return "MAX";
  }
  return shield > 0 ? `×${shield}` : "";
};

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
            順序全部正確才能攻擊怪獸一次，造成全額傷害。
          </li>
          <li>
            <strong>錯誤反擊：</strong>
            只要有一步點錯就無法攻擊，怪獸會全額反擊；有護盾時改為護盾反擊。
          </li>
          <li>
            <strong>退回重選：</strong>
            按「退回」可以取消最後一格，重新選擇。
          </li>
          <li>
            <strong>護盾：</strong>
            選擇生命獎勵除了提高生命上限，還會獲得一層護盾。護盾會完全抵擋一次反擊，並反彈 ${SHIELD_REFLECT_RATIO * 100}% 反擊傷害給怪獸；反彈傷害也能擊倒怪獸。護盾最多 ${MAX_SHIELD} 層，滿了再選生命只會提高生命上限。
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