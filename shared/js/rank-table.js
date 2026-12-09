import { escapeHtml } from "./validation.js";

export const PAGE_SIZE = 10;

export const getPageCount = (total, pageSize = PAGE_SIZE) => {
  return Math.max(1, Math.ceil(total / pageSize));
};

export const getPageData = (data, page, pageSize = PAGE_SIZE) => {
  const safePage = Math.min(Math.max(1, page), getPageCount(data.length, pageSize));
  return data.slice((safePage - 1) * pageSize, safePage * pageSize);
};

export const getChevronHtml = () => {
  return `<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15.5 18 9.5"/></svg>`;
};

// rowsHtml is whatever the game puts behind the chevron; the button and the
// expanding panel are the same on every rank page.
export const getAccordionHtml = (rowsHtml, label) => {
  return `<button type="button" class="accordion" aria-expanded="false" aria-label="${escapeHtml(label)}">
            ${getChevronHtml()}
          </button>
          <div class="more">${rowsHtml}</div>`;
};

// Accepts either (page, totalPages) or the API meta object.
export const getPaginationHtml = (pageOrMeta, totalPages) => {
  const isMeta = typeof pageOrMeta === "object" && pageOrMeta !== null;
  const page = Math.max(1, Number(isMeta ? pageOrMeta.page : pageOrMeta) || 1);
  const total = Math.max(1, Number(isMeta ? pageOrMeta.totalPages : totalPages) || 1);
  if (total <= 1) {
    return "";
  }

  return `<nav class="rank-pagination" aria-label="排行榜分頁">
            <button type="button" class="page-btn" data-page="${page - 1}"
              aria-label="前一頁" ${page <= 1 ? "disabled" : ""}>‹</button>
            <span class="rank-page-info">第 ${page} / ${total} 頁</span>
            <button type="button" class="page-btn" data-page="${page + 1}"
              aria-label="下一頁" ${page >= total ? "disabled" : ""}>›</button>
          </nav>`;
};
