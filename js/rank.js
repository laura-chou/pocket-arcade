import { moneyFormat, escapeHtml } from "./common.js";

const asRows = (data) => (Array.isArray(data) ? data : []);
const getPlayers = (item) => (Array.isArray(item?.players) ? item.players : []);

export const getRankSummaryHtml = (data = [], meta = {}) => {
  const rows = asRows(data);
  const computedPlayers = rows.reduce((total, item) => total + getPlayers(item).length, 0);
  const totalPlayers = Number.isFinite(Number(meta.totalPlayers))
    ? Number(meta.totalPlayers)
    : computedPlayers;
  const topMoney = meta.highestMoney ?? rows[0]?.money ?? 0;
  return `<div class="rank-summary">
            <span><strong>${totalPlayers}</strong> 位玩家</span>
            <span>最高身價 <strong>$${moneyFormat(topMoney)}</strong></span>
          </div>`;
};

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

export const getPodiumHtml = (data = []) => {
  const rows = asRows(data).slice(0, 3);
  if (rows.length === 0) {
    return "";
  }

  return `<div class="rank-podium" aria-label="前三名">${rows.map((item, index) => {
    const players = getPlayers(item);
    const extra = players.length - 1;
    return `<article class="podium-card podium-${index + 1}">
              <div class="podium-rank">${getRank(item?.rank ?? index + 1)}</div>
              <div class="podium-name">
                ${escapeHtml(players[0] || "匿名")}
                ${extra > 0 ? `<span class="podium-extra">+${extra}</span>` : ""}
              </div>
              <div class="podium-money">$${moneyFormat(item?.money ?? 0)}</div>
            </article>`;
  }).join("")}</div>`;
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

const formatDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
};

export const getJackpotHistoryHtml = (data) => {
  const records = asRows(data);
  if (records.length === 0) {
    return `<p class="jackpot-history-empty">暫無得主</p>`;
  }

  const rows = records.map((item) => `<tr>
    <td>${escapeHtml(item?.player)}</td>
    <td>$${moneyFormat(item?.payout ?? 0)}</td>
    <td>${formatDate(item?.date)}</td>
  </tr>`).join("");

  return `<table class="jackpot-history-table">
    <thead>
      <tr><th>玩家</th><th>獎金</th><th>時間</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
};
