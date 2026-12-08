import { pathName } from "./common.js";
import { escapeHtml, getCharacterId } from "./utils.js";

const getRank = (rank) => {
  if (rank == 1) {
    return `<i class="fa-solid fa-trophy trophy" aria-hidden="true"></i><span class="sr-only">第 1 名</span>`;
  }

  return escapeHtml(rank);
};

const getClass = (rank) => {
  return rank == 1 ? "top1" : "";
};

const getScoreField = (player, showScore) => {
  return showScore ? ` (${escapeHtml(player.score)})` : "";
};

const getPlayerRowHtml = (player, showScore, extraClass = "") => {
  return `<div class="player${extraClass}">
            <button type="button" class="avatar" data-bs-toggle="popover"
              data-bs-content="${escapeHtml(player.message)}" aria-label="查看 ${escapeHtml(player.player)} 的留言">
              <img src="${pathName}images/player${getCharacterId(player.character)}.webp" alt=""/>
            </button>
            <span>${escapeHtml(player.player)}${getScoreField(player, showScore)}</span>
          </div>`;
};

const getMorePlayers = (players, showScore) => {
  if (players.length > 0) {
    let html = "";
    for (const player of players) {
      html += getPlayerRowHtml(player, showScore, " mt-2");
    }
    return `<button class="accordion" type="button" aria-expanded="false" aria-label="顯示更多玩家">
              <i class="fa-solid fa-angle-down" aria-hidden="true"></i>
            </button>
            <div class="more">${html}</div>`;
  }
  return "";
};

const getPlayerHtml = (players, showScore) => {
  return `${getPlayerRowHtml(players[0], showScore)}
          ${getMorePlayers(players.slice(1), showScore)}`;
};

export const getPaginationHtml = (meta = {}) => {
  const page = Math.max(1, Number(meta.page) || 1);
  const totalPages = Math.max(1, Number(meta.totalPages) || 1);
  if (totalPages <= 1) {
    return "";
  }

  return `<nav class="rank-pagination" aria-label="排行榜分頁">
            <button type="button" class="page-btn" data-page="${page - 1}"
              aria-label="前一頁" ${page <= 1 ? "disabled" : ""}>‹</button>
            <span class="rank-page-info">第 ${page} / ${totalPages} 頁</span>
            <button type="button" class="page-btn" data-page="${page + 1}"
              aria-label="下一頁" ${page >= totalPages ? "disabled" : ""}>›</button>
          </nav>`;
};

const getInfoHtml = (datas, showScore) => {
  let info = "";

  for (const data of datas) {
    info += `<tr class="${getClass(data.rank)}">
              <td>${getRank(data.rank)}</td>
              <td style="position:relative;">
                ${getPlayerHtml(data.players, showScore)}
              </td>
              <td>${escapeHtml(data.spentTime)}</td>
            </tr>`;
  }

  return info;
};

export const getRankSkeletonHtml = (rows = 6) => {
  return `<div class="rank-skeleton" aria-hidden="true">${"<span></span>".repeat(rows)}</div>`;
};

export const getEmptyRankHtml = (emptyText = "暫無玩家") => {
  return `<div class="rank-empty">
            <p>${escapeHtml(emptyText)}</p>
          </div>`;
};

export const getRankHtml = (data, emptyText = "暫無玩家") => {
  const html = (data.length === 0)
    ? `<tr><td colspan="3">${escapeHtml(emptyText)}</td></tr>`
    : getInfoHtml(data, true);

  return `<table class="table">
            <thead>
              <tr>
                <th scope="col">排名</th>
                <th scope="col">姓名 (分數)</th>
                <th scope="col">時間</th>
              </tr>
            </thead>
            <tbody>${html}</tbody>
          </table>`;
};

export const getTopRankHtml = (data) => {
  const html = (data.length === 0) ? `<tr><td colspan="3">暫無玩家</td></tr>` : getInfoHtml(data, false);
  return `<table class="table">
            <thead>
              <tr>
                <th scope="col">排名</th>
                <th scope="col">姓名</th>
                <th scope="col">時間</th>
              </tr>
            </thead>
            <tbody>${html}</tbody>
          </table>`;
};
