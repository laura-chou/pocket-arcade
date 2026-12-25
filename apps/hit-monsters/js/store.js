import { requestData } from "../../../shared/js/api.js";
import { getMonsterData, getRandomMonsters, convertToBool } from "../js/common.js";
import { API_DOMAIN } from "./config.js";

const hitMonstersUrl = `${API_DOMAIN}/hit-monsters`;

const setStoreItem = (key, value) => {
  sessionStorage.setItem(key, value);
};

const getStoreItem = (key) => {
  return sessionStorage.getItem(key);
};

const getMonsterId = (rank) => {
  const level = getStoreItem("level").split(",");
  return level[rank - 1];
}

export const connectServer = () => {
  setStoreItem("connect", false);
  return new Promise((resolve) => {
    $.ajax({
      url: API_DOMAIN,
      method: "GET",
      timeout: 4000,
      success: function () {
        setStoreItem("connect", true)
        resolve(true)
      },
      error: function () {
        resolve(false)
      }
    });
  });
};

export const getTime = () => {
  return getStoreItem("time");
};

export const setTime = (value) => {
  setStoreItem("time", value);
};

export const setPlayerInfo = (data) => {
  let playerInfo = data;
  if (!playerInfo) {
    playerInfo = {
      rank: 1,
      currentLife: 100,
      originLife: 100,
      originAttack: 20,
      settle: true
    };
  }
  if (playerInfo.currentLife < 0) playerInfo.currentLife = 0;
  setStoreItem("player-info", JSON.stringify(playerInfo));
};

export const getPlayerInfo = () => {
  try {
    return JSON.parse(getStoreItem("player-info"));
  } catch {
    return null;
  }
};

export const isPlayerExist = () => {
  return getPlayerInfo() != null;
};

export const setMonsterInfo = (data) => {
  let monsterInfo = data;
  if (!monsterInfo) {
    const data = getMonsterData(getPlayerInfo().rank);
    monsterInfo = {
      id: getMonsterId(data.rank),
      currentLife: data.life,
      originLife: data.life,
      originAttack: data.attack,
      times: data.times
    };
  }
  if (monsterInfo.currentLife < 0) monsterInfo.currentLife = 0;
  setStoreItem("monster-info", JSON.stringify(monsterInfo));
};

export const getMonsterInfo = () => {
  try {
    return JSON.parse(getStoreItem("monster-info"));
  } catch {
    return null;
  }
};

export const setLevelMonsters = () => {
  setStoreItem("level", getRandomMonsters().toString());
};

export const removeStorage = () => {
  sessionStorage.removeItem("player-info");
  sessionStorage.removeItem("monster-info");
  sessionStorage.removeItem("level");
  sessionStorage.removeItem("time");
  sessionStorage.removeItem("connect");
};

export const checkConnect = () => {
  return !convertToBool(getStoreItem("connect"));
}

export const getTopFivePlayers = () => {
  return requestData({ url: `${hitMonstersUrl}/top5`, method: "GET" });
};

export const getAllPlayers = () => {
  return requestData({ url: hitMonstersUrl, method: "GET" });
};

export const insertPlayer = (playerName, spentTime = getTime()) => {
  const data = {
    player: playerName,
    spentTime
  };
  return requestData({
    url: `${hitMonstersUrl}/create`,
    method: "POST",
    contentType: "application/json",
    data: JSON.stringify(data)
  });
};

// 通關成績暫存：送分失敗時先存 localStorage，回首頁或下次開啟自動補送，
// 不讓打了四分鐘的成績因為 API 掛掉就消失。
const PENDING_SCORE_KEY = "monster-pending-score";

export const savePendingScore = (player, spentTime) => {
  try {
    localStorage.setItem(PENDING_SCORE_KEY, JSON.stringify({ player, spentTime }));
  } catch {
    /* localStorage 不可用時就只能靠當下重試 */
  }
};

export const getPendingScore = () => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_SCORE_KEY));
    return pending && pending.player && pending.spentTime ? pending : null;
  } catch {
    return null;
  }
};

export const clearPendingScore = () => {
  try {
    localStorage.removeItem(PENDING_SCORE_KEY);
  } catch {
    /* ignore */
  }
};
