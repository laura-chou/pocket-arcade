// LINE 內建瀏覽器改用系統預設瀏覽器（Safari / Chrome）開啟。
// LINE 官方參數 openExternalBrowser=1 只在「從 LINE 點連結進來」時生效，
// 所以只在偵測到 LINE 內建瀏覽器時導頁一次，其餘狀況把殘留的參數清掉。
(() => {
  const PARAM = "openExternalBrowser";

  let url;
  try {
    url = new URL(window.location.href);
  } catch {
    return;
  }

  if (!/Line\//i.test(navigator.userAgent)) {
    if (url.searchParams.has(PARAM)) {
      url.searchParams.delete(PARAM);
      try {
        window.history.replaceState(null, "", url.href);
      } catch {
        // 部分內建瀏覽器不允許改寫網址，忽略即可。
      }
    }
    return;
  }

  if (url.searchParams.has(PARAM)) {
    return;
  }

  url.searchParams.set(PARAM, "1");
  window.location.replace(url.href);
})();
