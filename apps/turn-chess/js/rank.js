import { pathName } from "./common.js";
import { escapeHtml, getCharacterId } from "./utils.js";

const getRank = (rank) => {
  if (rank == 1) {
    return `<svg class="icon trophy" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4.5a5 5 0 0 1-10 0V4Z"/><path d="M7 5.5H4.5V7a3.5 3.5 0 0 0 3 3.46"/><path d="M17 5.5h2.5V7a3.5 3.5 0 0 1-3 3.46"/><path d="M12 13.5V17"/><path d="M9 20h6"/><path d="M9.8 17h4.4l.6 3H9.2l.6-3Z"/></svg><span class="sr-only">第 1 名</span>`;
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
              <svg class="icon chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15.5 18 9.5"/></svg>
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
