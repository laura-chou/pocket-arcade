import { getEnemyData, isNullOrEmpty } from "../js/common.js";
import { createSubmissionId, isValidSubmissionId } from "../js/utils.js";
import { request, requestData } from "../../../shared/js/api.js";
import { API_DOMAIN } from "./config.js";

const turnChessUrl = `${API_DOMAIN}/turn-chess`;

export const setStoreItem = (key, value) => {
  sessionStorage.setItem(key, value);
};

export const getStoreItem = (key) => {
  return sessionStorage.getItem(key);
};

export const getChessBoardStore = () => {
  const data = getStoreItem("chess-board");
  if (data == undefined) {
    return [];
  }
  return data.split(",").map(Number);
};

export const setChessBoardStore = () => {
  let chessData = [];
  for (let i = 0; i < $("td").length; i++) {
    const chessElement = $("td").eq(i).find(".chess");
    const data = chessElement.length > 0
                ? chessElement.data("image")
                : 0;
    chessData.push(data);
  }
  setStoreItem("chess-board", chessData.toString());
};

export const getPlayerInfo = () => {
  return JSON.parse(getStoreItem("chess-player"));
};

export const setPlayerInfo = (id, name) => {
  const player = {
    id: parseInt(id),
    name: name,
    score: 0
  };
  clearSubmissionId();
  setStoreItem("chess-player", JSON.stringify(player));
};

export const setPlayerScore = (points = 1) => {
  let playerInfo = getPlayerInfo();
  playerInfo.score += points;
  $(".score span").eq(0).text(playerInfo.score);
  setStoreItem("chess-player", JSON.stringify(playerInfo));
};

export const getEnemyInfo = () => {
  return JSON.parse(getStoreItem("chess-enemy"));
};

export const setEnemyInfo = async(id) => {
  const data = await getEnemyData(id);
  if (!data) {
    return null;
  }

  const enemyInfo = {
    id: id,
    name: data.name,
    score: 0,
    skill: data.skill,
    message: data.message,
    successRate: data.successRate
  };
  setStoreItem("chess-enemy",  JSON.stringify(enemyInfo));
  return enemyInfo;
};

export const getEnemySuccessRate = () => {
  return getEnemyInfo().successRate;
}

export const setEnemyScore = (points = 1) => {
  let enemyInfo = getEnemyInfo();
  enemyInfo.score += points;
  $(".score span").eq(1).text(enemyInfo.score);
  setStoreItem("chess-enemy", JSON.stringify(enemyInfo));
};

export const getStreak = () => {
  try {
    const data = JSON.parse(getStoreItem("streak"));
    return { player: data?.player | 0, enemy: data?.enemy | 0 };
  } catch {
    return { player: 0, enemy: 0 };
  }
};

export const setStreak = (streak) => {
  setStoreItem("streak", JSON.stringify(streak));
};

export const getAiMemory = () => {
  try {
    const data = JSON.parse(getStoreItem("ai-memory"));
    return Array.isArray(data)
      ? data.filter((item) => Number.isInteger(item?.index) && Number.isInteger(item?.key))
      : [];
  } catch {
    return [];
  }
};

export const setAiMemory = (memory) => {
  setStoreItem("ai-memory", JSON.stringify(memory));
};

export const getTime = () => {
  return getStoreItem("time");
};

export const setTime = (value) => {
  setStoreItem("time", value);
};

export const getActivateSkill = () => {
  let data = null;
  try {
    data = JSON.parse(getStoreItem("activate-skill"));
  } catch {
    data = null;
  }

  return {
    player: data?.player === true,
    enemy: data?.enemy === true
  };
};

export const resetActivateSkill = () => {
  setStoreItem("activate-skill", JSON.stringify({ player: false, enemy: false }));
};

export const markSkillUsed = (isPlayer) => {
  const activateSkill = getActivateSkill();
  if (isPlayer) {
    activateSkill.player = true;
  } else {
    activateSkill.enemy = true;
  }

  setStoreItem("activate-skill", JSON.stringify(activateSkill));
};

export const getAction = () => {
  return JSON.parse(getStoreItem("action"));
};

export const setAction = (isPlayer) => {
  setStoreItem("action", isPlayer);
};

export const getOpenChess = () => {
  const data = getStoreItem("open-chess");
  if (data == undefined || isNullOrEmpty(data)) {
    return [];
  }
  return data.split(",").map(Number);
};

export const setOpenChess = (openChess = []) => {
  setStoreItem("open-chess", openChess.toString());
};

export const getPerspective = () => {
  const data = getStoreItem("perspective");
  if (data == undefined || isNullOrEmpty(data)) {
    return [];
  }
  return data.split(",").map(Number);
};

export const setPerspective = (data = []) => {
  let indexArr = data;

  if (data.length == 0) {
    const chessElement = document.querySelectorAll("div.chess");
    chessElement.forEach((element, index) => {
      if (element.classList.contains("perspective")) {
        indexArr.push(index);
      }
    });
  }

  if (indexArr.length > 0) {
    setStoreItem("perspective", indexArr.toString());
  } else {
    sessionStorage.removeItem("perspective");
  }
};

export const getTopFivePlayers = () => {
  return requestData({ url: `${turnChessUrl}/top5`, method: "GET" });
};

export const getLeaderboardPage = ({ page = 1, limit = 10, q = "" } = {}) => {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit)
  });
  if (!isNullOrEmpty(q)) {
    params.set("q", q);
  }

  return request({ url: `${turnChessUrl}?${params.toString()}`, method: "GET" })
    .then(result => (result.ok ? { ok: true, data: result.data } : { ok: false }));
};

const getSubmissionId = () => {
  const stored = getStoreItem("submission-id");
  if (isValidSubmissionId(stored)) {
    return stored;
  }

  const created = createSubmissionId();
  setStoreItem("submission-id", created);
  return created;
};

export const clearSubmissionId = () => {
  sessionStorage.removeItem("submission-id");
};

const PENDING_SCORE_KEY = "chess-pending-score";

const pendingStore = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export const getPendingScore = () => {
  try {
    const raw = pendingStore()?.getItem(PENDING_SCORE_KEY);
    const data = raw ? JSON.parse(raw) : null;
    return data && typeof data === "object" && data.payload ? data : null;
  } catch {
    return null;
  }
};

export const clearPendingScore = () => {
  try {
    pendingStore()?.removeItem(PENDING_SCORE_KEY);
  } catch {
    // 存不了就算了，成績本來就是 best-effort
  }
};

const savePendingScore = (payload) => {
  try {
    pendingStore()?.setItem(
      PENDING_SCORE_KEY,
      JSON.stringify({ payload, savedAt: new Date().toISOString() })
    );
  } catch {
    // 同上
  }
};

export const insertScorePayload = async (payload) => {
  const result = await request({
    url: `${turnChessUrl}/create`,
    method: "POST",
    contentType: "application/json",
    data: JSON.stringify(payload)
  });

  if (!result.ok) {
    // 離線/伺服器掛掉時先把成績暫存，之後可補送，不讓玩家白打一局
    savePendingScore(payload);
    return null;
  }
  clearPendingScore();
  clearSubmissionId();
  return result.data;
};

export const retryPendingScore = async () => {
  const pending = getPendingScore();
  if (!pending) {
    return null;
  }
  return insertScorePayload(pending.payload);
};

export const insertPlayer = async (message) => {
  const player = getPlayerInfo();
  return insertScorePayload({
    character: player.id,
    player: player.name,
    score: player.score,
    spentTime: getTime(),
    message: message,
    submissionId: getSubmissionId()
  });
};

export const connectServer = async () => {
  setStoreItem("connect", false);
  const result = await request({ url: API_DOMAIN, method: "GET" });
  setStoreItem("connect", result.ok);
  return result.ok;
};

export const isPlayerExist = () => {
  return getPlayerInfo() != undefined;
};

export const removeStorage = () => {
  sessionStorage.removeItem("action");
  sessionStorage.removeItem("activate-skill");
  sessionStorage.removeItem("chess-board");
  sessionStorage.removeItem("chess-enemy");
  sessionStorage.removeItem("chess-player");
  sessionStorage.removeItem("open-chess");
  sessionStorage.removeItem("time");
  sessionStorage.removeItem("perspective");
  sessionStorage.removeItem("streak");
  sessionStorage.removeItem("ai-memory");
  sessionStorage.removeItem("connect");
  clearSubmissionId();
};