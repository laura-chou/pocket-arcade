import { moneyFormat, escapeHtml } from "./common.js";

const asRows = (data) => (Array.isArray(data) ? data : []);
const getPlayers = (item) => (Array.isArray(item?.players) ? item.players : []);

export const getPaginationHtml = (meta = {}) => {
  const page = Math.max(1, Number(meta.page) || 1);
  const totalPages = Math.max(1, Number(meta.totalPages) || 1);
  if (totalPages <= 1) {
    return "";
  }

  return `<nav class="rank-pagination" aria-label="排行榜分頁">
            <button type="button" class="page-btn" data-page="${page - 1}"
              aria-label="上一頁" ${page <= 1 ? "disabled" : ""}>‹</button>
            <span class="rank-page-info">第 ${page} / ${totalPages} 頁</span>
            <button type="button" class="page-btn" data-page="${page + 1}"
              aria-label="下一頁" ${page >= totalPages ? "disabled" : ""}>›</button>
          </nav>`;
};

export const getRankHtml = (data = []) => {
  return `<table class="table is-striped">
            <thead>
              <tr>
                <th>排名</th>
                <th>玩家</th>
                <th>身價</th>
              </tr>
            </thead>
            <tbody>${getInfoHtml(data)}</tbody>
          </table>`;
};

export const getTopRankHtml = (data = []) => {
  const rows = asRows(data);
  const html = rows.length === 0
    ? `<tr><td colspan="2">暫無富豪</td></tr>`
    : getInfoHtml(rows, true);
  return `<table class="table">
            <thead>
              <tr>
                <th>排名</th>
                <th>玩家</th>
              </tr>
            </thead>
            <tbody>${html}</tbody>
          </table>`;
};

const getInfoHtml = (data, isTopRank = false) => {
  let info = "";

  for (const item of asRows(data)) {
    const players = getPlayers(item);
    const moneyfield = isTopRank
      ? ""
      : `<td class="rank-money">$${moneyFormat(item?.money ?? 0)}</td>`;
    info += `<tr class="${getClass(item?.rank)}">
              <td class="rank-position">${getRank(item?.rank)}</td>
              <td class="rank-player" style="position:relative;">
                <span>${escapeHtml(players[0] || "匿名")}</span>
                ${getMorePlayers(players.slice(1))}
              </td>
              ${moneyfield}
            </tr>`;
  }

  return info;
};

const getMorePlayers = (players) => {
  if (players.length === 0) {
    return "";
  }
  return `<button class="accordion" type="button" aria-label="顯示其他 ${players.length} 位同分玩家" aria-expanded="false">
            <span class="accordion-count">+${players.length}</span>
            <i class="fa-solid fa-angle-up" aria-hidden="true"></i>
          </button>
          <div class="more">${players.map(escapeHtml).join("<br/>")}</div>`;
};

const getRank = (rank) => {
  const value = Number(rank);
  if (value === 1) {
    return `<span class="rank-medal rank-medal-1" aria-label="第 1 名"><i class="fa-solid fa-trophy" aria-hidden="true"></i></span>`;
  }
  if (value === 2 || value === 3) {
    return `<span class="rank-medal rank-medal-${value}" aria-label="第 ${value} 名"><i class="fa-solid fa-medal" aria-hidden="true"></i></span>`;
  }
  return `<span class="rank-number">${escapeHtml(rank)}</span>`;
};

const getClass = (rank) => {
  const value = Number(rank);
  return value >= 1 && value <= 3 ? `rank-row rank-row-${value}` : "rank-row";
};

export const getLatestWinnerHtml = (record) => {
  if (!record) {
    return "";
  }

  return `<div class="latest-winner">
            <div class="latest-winner-main">
              <i class="fa-solid fa-crown" aria-hidden="true"></i>
              <span class="latest-winner-label">最新得主：</span>
              <strong class="latest-winner-player">${escapeHtml(record?.player || "匿名")}</strong>
            </div>
            <div class="latest-winner-money">$${moneyFormat(record?.payout ?? 0)}</div>
          </div>`;
};

export const getJackpotPoolHtml = (value) => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) {
    return "";
  }

  return `<div class="jackpot-pool">
            <i class="fa-solid fa-sack-dollar" aria-hidden="true"></i>
            <span class="jackpot-pool-label">目前獎金池</span>
            <strong class="jackpot-pool-money">$${moneyFormat(amount)}</strong>
          </div>`;
};
