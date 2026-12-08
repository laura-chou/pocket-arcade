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
- 排行榜改成伺服器分頁（`?page=&limit=&q=`），一次只抓一頁。
- 動畫尊重 `prefers-reduced-motion`：翻牌、技能與背景竹子會停用。
- 技能名稱的進場動畫是 `css/start.style.css` 的 `skill-bounce-in`，
  不再需要 animate.css 與 textillate。
- 技能／規則圖示與排行榜頭像可用鍵盤操作（Tab + Enter）。

