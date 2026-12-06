import { randNumberWithMin } from "./common.js";
import { API_DOMAIN, GAME_STATE } from "./config.js";

const domain = API_DOMAIN;
const rescueMoneyUrl = `${domain}/rescue-money`;
const jackpotUrl = `${domain}/jackpot`;

const request = (settings) => {
  return new Promise((resolve) => {
    $.ajax({
      dataType: "json",
      ...settings,
      success: (response) => resolve(response),
      error: (xhr) => {
        console.error(`[api] ${settings.method || "GET"} ${settings.url} failed`, xhr?.status);
        resolve(null);
      }
    });
  });
};

export const getTimer = () => {
  let time = getStoreItem("time");
  if (time != undefined) {
    return parseInt(time);
  }
  return 30;
};

export const getWalletMoney = () => {
  let money = getStoreItem("wallet");
  if (money != undefined) {
    return parseInt(money);
  }
  return 0;
};

export const getClockInfo = () => {
  let info = getStoreItem("clock");
  if (info != undefined) {
    return JSON.parse(info);
  }
  const defaultInfo = { fallTime: randNumberWithMin(10, getTimer()-1), isCatch: false, isFall: false };
  setStoreItem("clock", JSON.stringify(defaultInfo));
  return defaultInfo;
};

export const getLottoInfo = () => {
  let info = getStoreItem("lotto");
  if (info != undefined) {
    return JSON.parse(info);
  }
  const defaultInfo = [{ id: 1, fallTime: randNumberWithMin(10, getTimer()-1), isCatch: false, isFall: false, isChoose: false }];
  setStoreItem("lotto", JSON.stringify(defaultInfo));
  return defaultInfo;
};

export const getProcess = () => {
  let process = getStoreItem("process");
  if (process != undefined) {
    return parseInt(process);
  }
  process = GAME_STATE.PLAYING;
  setStoreItem("process", process);
  return process;
};

export const setStoreItem = (key, value) => {
  sessionStorage.setItem(key, value);
};

export const getStoreItem = (key) => {
  return sessionStorage.getItem(key);
};

export const removeStorage = (process) => {
  switch (process) {
    case GAME_STATE.ROUND_ENDED:
      sessionStorage.removeItem("time");
      sessionStorage.removeItem("deadline");
      sessionStorage.removeItem("lotto");
      sessionStorage.removeItem("clock");
      break;
    default:
      sessionStorage.removeItem("process");
      sessionStorage.removeItem("time");
      sessionStorage.removeItem("deadline");
      sessionStorage.removeItem("lotto");
      sessionStorage.removeItem("clock");
      sessionStorage.removeItem("wallet");
      sessionStorage.removeItem("connect");
      break;
  }
};

export const getJackpot = async () => {
  const response = await request({ url: jackpotUrl, method: "GET" });
  return response ?? 0;
};

export const updateJackpot = async (isWin) => {
  const response = await request({
    url: `${jackpotUrl}/update`,
    method: "PATCH",
    contentType: "application/json",
    data: JSON.stringify({ win: isWin })
  });
  return response ?? 0;
};

export const insertPlayer = async (player, money) => {
  return await request({
    url: `${rescueMoneyUrl}/create`,
    method: "POST",
    contentType: "application/json",
    data: JSON.stringify({ player: player, money: money })
  });
};

export const getAllPlayers = async () => {
  const response = await request({ url: rescueMoneyUrl, method: "GET" });
  return response?.data ?? null;
};

export const getTopFivePlayers = async () => {
  const response = await request({ url: `${rescueMoneyUrl}/top5`, method: "GET" });
  return response?.data ?? null;
};

export const connectServer = () => {
  setStoreItem("connect", false);
  return new Promise((resolve, reject) => {
    $.ajax({
      url: domain,
      method: "GET",
      success: function () {
        setStoreItem("connect", true)
        resolve(true);
      },
      error: function () {
        resolve(false);
      }
    });
  });
};
