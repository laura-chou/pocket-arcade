# 象棋記憶大賽
### 遊戲玩法
玩家透過翻開象棋棋子，尋找相同的棋子進行配對，並與對手競爭分數。當所有象棋皆被成功配對並消除後，遊戲結束，分數較高者獲勝。

### 配對與得分機制
- 配對成功：
  - 獲得對應分數
  - 已配對的象棋會被消除
  - 玩家可繼續進行下一回合
- 配對失敗：
  - 象棋會重新翻回覆蓋狀態
  - 玩家失去本回合，輪到對手行動

### 開發
```bash
npm install          # 只有 eslint
npm test             # node --test（含 jsdom 的 DOM 行為測試）
npm run lint         # eslint
```

前端 api 網域預設為 `https://game-api.up.railway.app`，要指向本機服務時，
在頁面載入模組之前覆寫：

```html
<script>window.TURN_CHESS_API = "http://localhost:3000";</script>
```

### 音效
遊戲頁左上角的喇叭鈕可以開關音效，偏好存在 `localStorage`（`chess-sound`）。
關閉後 `playAudioEffect()` 直接跳過，不會建立 `Audio` 物件。

### 版面與可及性
- 排行榜改成伺服器分頁（`?page=&limit=&q=`），一次只抓一頁；分頁列黏在視窗底部，
  榜單比螢幕高的時候不用捲到底才看得到換頁。
- 動畫尊重 `prefers-reduced-motion`：翻牌、技能與背景竹葉會停用。
- 技能名稱的進場動畫是 `css/start.style.css` 的 `skill-bounce-in`，
  不再需要 animate.css 與 textillate。
- 技能／規則圖示與排行榜頭像可用鍵盤操作（Tab + Enter）。

### 樣式與資產
字型與圖示都放在 repo 裡或走 inline SVG，前端不再自帶大型 vendor 檔：

- 字型：**Noto Sans TC**（正文，400/700）與 **Iansui 芫荽**（標題、按鈕），
  由 `css/fonts.css` 以 `@font-face` 指向 `fonts/*.woff2`，執行期不連任何字型 CDN。
  Iansui 只有 400 一種字重，所以標題一律 `font-weight: 400`，
  層級靠字級而不是合成粗體。
- 字集：三個檔案都只留 Big5 常用字＋專案實際用到的字元（5636 字），
  合計約 3.4 MB；沒有的字（例如使用者輸入的罕見字）會落到系統字型。
- 字階：`css/common.style.css` 的 `--text-xs` … `--text-4xl` 共 9 級，
  各頁的 `font-size` 只引用變數，clamp 的上下限也取自同一組。
- 圖示：`css/base.css` 的 `.icon` 搭配 inline SVG，顏色跟著 `currentColor`。

CSS 檔案的分工：

| 檔案 | 負責 |
| --- | --- |
| `css/base.css` | box-sizing reset、`sr-only` 等通用樣式、`.icon`、popover 外觀 |
| `css/common.style.css` | 設計變數（顏色、字階、圓角）、彈窗外觀、跨頁共用的 `.player`／頭像 |
| `css/table.style.css` | 排行榜表格，排行榜頁與首頁名次彈窗共用 |
| `css/index.style.css` / `player.style.css` / `start.style.css` | 各頁專屬版面 |
| `css/rank.style.css` | 排行榜頁版面（表格樣式在 `table.style.css`，別再寫回來） |

背景竹葉由 `#doodle` 裡的 8 個 `.leaf` 以 CSS keyframe 飄落，不需要任何腳本。

字型要重做子集時（需要 `fonttools` 與 `brotli`）：

```bash
# 來源：google/fonts 的 NotoSansTC[wght].ttf 與 Iansui-Regular.ttf
pyftsubset NotoSansTC[wght].ttf --text-file=chars.txt --flavor=woff2 \
  --layout-features='*' --output-file=fonts/noto-sans-tc-400.woff2
```

可變字重要先 `fontTools.varLib.instancer` 固定到 400／700 再子集，否則會保留整條字重軸。

