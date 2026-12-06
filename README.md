# 搶救荷包大作戰 v2

純前端（HTML/CSS/JavaScript + jQuery）的點擊小品遊戲。玩家在限時內點擊掉落的鈔票累積金額，時間到後可將成績送到排行榜。

## 遊戲玩法

- 在限定時間內點擊從天而降的鈔票，面額分為 100、500、1000。
- 時間歸零時結算，輸入暱稱後送出成績。
- 錢包歸零會提前結束。

## 特殊事件

- 時間加成：時鐘道具可延長 10 秒。
- 彩券掉落：點擊後依機率獲得獎金，並更新累積獎金池。
- 彩券也可在遊戲中購買。

## 專案結構

```
index.html            首頁
html/start.html       遊戲頁
html/settle.html      結算頁
html/rank.html        排行榜
js/common.js          共用 UI 工具（路徑、音效、粒子、錯誤提示）
js/config.js          API 位址與遊戲狀態常數
js/store.js           sessionStorage 與 API 存取
js/start.js           遊戲頁共用邏輯（彩券、金額格式）
js/rank.js            排行榜 HTML 產生
js/utils.js           純函式（轉義、數字格式、亂數）
css/                  各頁樣式與第三方樣式
images/ assets/ music/ webfonts/  靜態資源
tests/                Node 單元測試
```

## 本機執行

專案使用 ES modules，需透過 HTTP 伺服器開啟（直接開 `file://` 會因 CORS 失敗）：

```bash
python3 -m http.server 8000
# 開啟 http://localhost:8000
```

## API 設定

預設 API 位址為 `https://game-api.up.railway.app`，集中定義在 `js/config.js`。
可在載入模組前以全域變數覆寫（例如本機測試）：

```html
<script>window.RESCUE_MONEY_API = "http://localhost:3000";</script>
```

## 開發

```bash
npm install
npm test        # Node 內建測試
npm run lint    # ESLint
npm run format  # Prettier 格式化
```

CI（GitHub Actions）會在 push / PR 時執行 lint 與測試。

## 技術棧

- jQuery 3.7
- SweetAlert2
- particles.js
- BigNumber.js
- Bulma / DataTables（排行榜）

## 已知限制

- 成績金額由前端計算後送出，後端仍應驗證合理性與頻率，避免遭竄改刷榜。
- 第三方 API 無法使用時，遊戲會顯示「伺服器錯誤」並返回首頁。

## 授權

MIT，詳見 [LICENSE](LICENSE)。
