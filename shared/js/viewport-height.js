// 內建瀏覽器（例如 LINE）回報的視窗高度常和實際可見區域不同。
// 取回報值中最小的一個寫進 --app-height，讓滿版頁面與棋盤不會被工具列蓋住。
(() => {
  const root = document.documentElement;
  const sync = () => {
    const heights = [window.innerHeight, root.clientHeight, window.visualViewport?.height]
      .filter((height) => Number.isFinite(height) && height > 0);
    if (heights.length === 0) {
      return;
    }
    root.style.setProperty("--app-height", `${Math.min(...heights)}px`);
  };

  sync();
  window.addEventListener("resize", sync, { passive: true });
  window.addEventListener("orientationchange", sync, { passive: true });
  window.visualViewport?.addEventListener("resize", sync, { passive: true });
})();
