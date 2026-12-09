import { getEnemyData, isNullOrEmpty } from "../js/common.js";
import { createSubmissionId, isValidSubmissionId } from "../js/utils.js";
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

export const setPlayerScore = () => {
  let playerInfo = getPlayerInfo();
  playerInfo.score++;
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

export const setEnemyScore = () => {
  let enemyInfo = getEnemyInfo();
  enemyInfo.score++;
  $(".score span").eq(1).text(enemyInfo.score);
  setStoreItem("chess-enemy", JSON.stringify(enemyInfo));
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
  return new Promise((resolve) => {
    $.ajax({
      url: `${turnChessUrl}/top5`,
      method: "GET",
      dataType: "json",
      success: function (response) {
        resolve(response.data)
      },
      error: function () {
        resolve(null)
      }
    });
  });
};

export const getLeaderboardPage = ({ page = 1, limit = 10, q = "" } = {}) => {
  return new Promise((resolve) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit)
    });
    if (!isNullOrEmpty(q)) {
      params.set("q", q);
    }

    $.ajax({
      url: `${turnChessUrl}?${params.toString()}`,
      method: "GET",
      dataType: "json",
      success: function (response) {
        resolve({ ok: true, data: response.data })
      },
      error: function () {
        resolve({ ok: false })
      }
    });
  });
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

export const insertPlayer = (message) => {
  return new Promise((resolve) => {
    const player = getPlayerInfo();
    const data = {
      character: player.id,
      player: player.name,
      score: player.score,
      spentTime: getTime(),
      message: message,
      submissionId: getSubmissionId()
    };
    $.ajax({
      url: `${turnChessUrl}/create`,
      method: "POST",
      dataType: "json",
      contentType: "application/json",
      data: JSON.stringify(data),
      success: function (response) {
        clearSubmissionId();
        resolve(response)
      },
      error: function () {
        resolve(null)
      }
    });
  });
};

export const connectServer = () => {
  setStoreItem("connect", false);
  return new Promise((resolve) => {
    $.ajax({
      url: API_DOMAIN,
      method: "GET",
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
  sessionStorage.removeItem("connect");
  clearSubmissionId();
};