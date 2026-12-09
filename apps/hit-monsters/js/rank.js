import { escapeHtml } from "./utils.js";

export const PAGE_SIZE = 10;

const CROWN_SVG = `<svg class="crown-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 18h16l1.4-9.6-5.1 3.3L12 5.2 7.7 11.7 2.6 8.4 4 18Z"/>
  </svg><span class="sr-only">第 1 名</span>`;

const getRank = (rank) => {
  return rank == 1 ? CROWN_SVG : escapeHtml(rank);
};

const getClass = (rank) => {
  return rank == 1 ? "top1" : "";
};

const getMorePlayers = (players) => {
  if (players.length === 0) {
    return "";
  }

  const rows = players
    .map(player => `<div class="player"><span>${escapeHtml(player)}</span></div>`)
    .join("");

  return `<button type="button" class="accordion" aria-expanded="false" aria-label="顯示同時抵達的勇者">
            <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15.5 18 9.5"/></svg>
          </button>
          <div class="more">${rows}</div>`;
};

const getPlayerHtml = (players) => {
  return `<span>${escapeHtml(players[0])}</span>${getMorePlayers(players.slice(1))}`;
};

const getRowsHtml = (data, emptyText) => {
  if (data.length === 0) {
    return `<tr><td colspan="3" class="empty">${escapeHtml(emptyText)}</td></tr>`;
  }

  return data.map(data => `<tr class="${getClass(data.rank)}">
              <td>${getRank(data.rank)}</td>
              <td>${escapeHtml(data.spentTime)}</td>
              <td style="position:relative;">${getPlayerHtml(data.players)}</td>
            </tr>`).join("");
};

export const getRankHtml = (data, emptyText = "暫無勇者") => {
  return `<table class="table">
            <thead>
              <tr>
                <th>排名</th>
                <th>時間</th>
                <th>勇者</th>
              </tr>
            </thead>
            <tbody>${getRowsHtml(data, emptyText)}</tbody>
          </table>`;
};

export const getPageCount = (total, pageSize = PAGE_SIZE) => {
  return Math.max(1, Math.ceil(total / pageSize));
};

export const getPageData = (data, page, pageSize = PAGE_SIZE) => {
  const safePage = Math.min(Math.max(1, page), getPageCount(data.length, pageSize));
  return data.slice((safePage - 1) * pageSize, safePage * pageSize);
};

export const getPaginationHtml = (page, totalPages) => {
  if (totalPages <= 1) {
    return "";
  }

  return `<button type="button" class="page-btn" data-page="${page - 1}"
            aria-label="上一頁" ${page <= 1 ? "disabled" : ""}>‹</button>
          <span class="page-info">第 ${page} / ${totalPages} 頁</span>
          <button type="button" class="page-btn" data-page="${page + 1}"
            aria-label="下一頁" ${page >= totalPages ? "disabled" : ""}>›</button>`;
};
