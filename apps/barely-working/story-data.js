// 故事與訊息資料。
//
// 三個通路：
//   STORY_CHAPTERS  信箱主線：每家公司 3 章，第 1 章的選擇決定立場票，第 2、3 章依票分歧。
//   SUCK_THREADS    Suck 訊息：每位同事 3 則系列訊息，每則兩個回覆。
//   GENERIC_MESSAGES 通用頻道：#random-摸魚閒聊，低權重緩衝。
//
// 回覆格式：{ t: 文字, m: 選項獎勵值, p: 壓力加減 }；m 由 game.js 乘上公司基底、事件係數與壓力倍率。
// 章節選項格式：{ id, t, m, p }，id 同時是立場票值。

import { COLLEAGUES } from "./game-data.js";

// 名單只有一份（game-data.js 的 COLLEAGUES），圖鑑與訊息流共用，避免兩邊名字各自漂移。
export const COLLEAGUE_PROFILES = COLLEAGUES.map(({ id, company, name, title, emoji, tone }) => ({
  id,
  company,
  name,
  title,
  emoji,
  tone,
}));

export const STORY_CHAPTERS = [
  {
    id: "a_1",
    company: 0,
    chapter: 1,
    minProgress: 0.15,
    title: "離職前輩留下祖傳程式碼山",
    body: "老闆拍著你肩膀說：「我們是大家庭，一起撐過去！」",
    options: [
      { id: "fix", t: "硬著頭皮通宵打補丁，先讓系統活下去。", m: 0, p: -2 },
      { id: "refuse", t: "貼出系統風險警告信，拒絕當家人背鍋。", m: 60, p: 2 },
    ],
  },
  {
    id: "a_2_fix",
    company: 0,
    chapter: 2,
    minProgress: 0.5,
    branch: { fix: {
      title: "系統奇蹟活下來，但你要 24 小時顧主機",
      body: "程式碼靠土法煉鋼跑通了，老闆說主機也是家庭成員。",
      options: [
        { id: "a_2_fix_a", t: "設每 10 分鐘鬧鐘，洗澡也帶防水袋幫主機按 Enter。", m: 90, p: 3 },
        { id: "a_2_fix_b", t: "哭訴主機半夜說它好孤單，要求報銷乖乖與香氛蠟燭。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "a_2_refuse",
    company: 0,
    chapter: 2,
    minProgress: 0.5,
    branch: { refuse: {
      title: "老闆決定全公司改用 Excel 當資料庫",
      body: "老闆聽了你的警告，決定廢掉程式，改建 50 人共編的 Excel。",
      options: [
        { id: "a_2_refuse_a", t: "貼出 Excel 列數上限，問第 104 萬筆要寫在牆上嗎。", m: 90, p: 3 },
        { id: "a_2_refuse_b", t: "換超靜音鍵盤並錄影存證自己「輕輕按」還是當機。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "a_3_fix",
    company: 0,
    chapter: 3,
    minProgress: 0.85,
    branch: { fix: {
      title: "你正式升任全公司人體伺服器",
      body: "老闆以「家人就要住一起」為由，把你的桌子搬進機房。",
      options: [
        { id: "a_3_fix_a", t: "穿羽絨衣在機房搭帳篷，履歷加註「主機心理輔導」。", m: 150, p: 4 },
        { id: "a_3_fix_b", t: "把機房冷氣調成 28 度暖氣，讓主機感受家的溫暖。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "a_3_refuse",
    company: 0,
    chapter: 3,
    minProgress: 0.85,
    branch: { refuse: {
      title: "公司發起家人手寫備份運動",
      body: "共用 Excel 徹底毀損，老闆下令全體用原子筆手抄當日資料。",
      options: [
        { id: "a_3_refuse_a", t: "成立手寫稽核部，規定老闆改需求要用毛筆寫正楷三份。", m: 150, p: 4 },
        { id: "a_3_refuse_b", t: "用處方箋級潦草字跡抄寫，讓全公司沒人看得懂備份。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "b_1",
    company: 1,
    chapter: 1,
    minProgress: 0.15,
    title: "零預算的神級舞台",
    body: "老闆接了零預算大案，說這是「給年輕人發光發熱的神級舞台」。",
    options: [
      { id: "stage", t: "接受舞台，咬牙免費做出三版提案。", m: 0, p: -2 },
      { id: "boundary", t: "拒絕畫餅，先亮出報價單才肯動工。", m: 60, p: 2 },
    ],
  },
  {
    id: "b_2_stage",
    company: 1,
    chapter: 2,
    minProgress: 0.5,
    branch: { stage: {
      title: "客戶要求「五彩斑斕的黑」還要再改十版",
      body: "Vivian：「我要那種感覺，你再做幾版讓我感覺一下！」",
      options: [
        { id: "b_2_stage_a", t: "在純黑圖層疊 50 種透明度霓虹色，宣稱這是賽博龐克黑。", m: 90, p: 3 },
        { id: "b_2_stage_b", t: "回覆客戶：這個黑要心靈純淨的人在滿月時才看得見。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "b_2_boundary",
    company: 1,
    chapter: 2,
    minProgress: 0.5,
    branch: { boundary: {
      title: "老闆嫌你太計較，決定自己用小畫家改稿",
      body: "老闆打開小畫家：「設計沒那麼難吧？」",
      options: [
        { id: "b_2_boundary_a", t: "把老闆的彩虹漸層作品設成全公司桌布，還鼓勵他報名國際設計獎。", m: 90, p: 3 },
        { id: "b_2_boundary_b", t: "發正式信件聲明該作品絕非設計部產出，保住自己的作品集。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "b_3_stage",
    company: 1,
    chapter: 3,
    minProgress: 0.85,
    branch: { stage: {
      title: "提案大獲好評，客戶決定付你「感恩的心」",
      body: "客戶：「錢沒有，但你們的才華無價！」",
      options: [
        { id: "b_3_stage_a", t: "把無私奉獻獎狀裱框掛床頭，拿去問房東能不能折抵房租。", m: 150, p: 4 },
        { id: "b_3_stage_b", t: "回敬一張最佳夢想贊助商獎狀，通知免費售後已燃燒殆盡。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "b_3_boundary",
    company: 1,
    chapter: 3,
    minProgress: 0.85,
    branch: { boundary: {
      title: "老闆開設「小畫家美學講座」逼你買票上課",
      body: "講師：老闆本人。票價：員工價 800。",
      options: [
        { id: "b_3_boundary_a", t: "自費買票坐第一排，用專業術語舉手發問到老闆當場當機。", m: 150, p: 4 },
        { id: "b_3_boundary_b", t: "把老闆的小畫家作品做成貼圖上架，靠版稅賺回雙倍薪水。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "c_1",
    company: 2,
    chapter: 1,
    minProgress: 0.15,
    title: "凌晨兩點的 AI 區塊鏈元宇宙",
    body: "創辦人凌晨兩點 @所有人，明天轉型，要你立刻生出數據。",
    options: [
      { id: "pivot", t: "擁抱變化，連夜把舊圖表改個名字衝估值。", m: 0, p: -2 },
      { id: "stable", t: "站穩腳步，在群組貼出真實留存率警告。", m: 60, p: 2 },
    ],
  },
  {
    id: "c_2_pivot",
    company: 2,
    chapter: 2,
    minProgress: 0.5,
    branch: { pivot: {
      title: "簡報吹太大，你被指派為「人工智慧本尊」",
      body: "投資人下週來看 Demo，公司沒有人工智慧，只有你。",
      options: [
        { id: "c_2_pivot_a", t: "喝三罐能量飲料練盲打，回覆夾雜亂碼假裝 AI 在深度學習。", m: 90, p: 3 },
        { id: "c_2_pivot_b", t: "假裝 AI 覺醒，回客戶：系統過熱，打賞珍奶解鎖進階回答。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "c_2_stable",
    company: 2,
    chapter: 2,
    minProgress: 0.5,
    branch: { stable: {
      title: "創辦人宣布改走「宇宙能量路線」",
      body: "新策略：把機房風水調好，演算法自然會跑得快。",
      options: [
        { id: "c_2_stable_a", t: "拿羅盤在機房測方位，提交《伺服器五行缺水報告》。", m: 90, p: 3 },
        { id: "c_2_stable_b", t: "把風水師報價單和 AWS 帳單放一起，請創辦人算 ROI。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "c_3_pivot",
    company: 2,
    chapter: 3,
    minProgress: 0.85,
    branch: { pivot: {
      title: "投資人突襲，要你表演「AI 腦波點外送」",
      body: "投資人：「不用滑手機，用想的就好，開始。」",
      options: [
        { id: "c_3_pivot_a", t: "躲桌下憋氣十分鐘完成下單，順便幫自己點一碗滷肉飯報公帳。", m: 150, p: 4 },
        { id: "c_3_pivot_b", t: "從桌下鑽出來握手：你好，我就是價值十億美金的演算法。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "c_3_stable",
    company: 2,
    chapter: 3,
    minProgress: 0.85,
    branch: { stable: {
      title: "公司轉型直銷，第一個 KPI 是買三顆能量水晶",
      body: "創辦人：「這不是直銷，是能量變現。」",
      options: [
        { id: "c_3_stable_a", t: "撿三顆鵝卵石塗指甲油，宣稱限量暗物質原石賣回給創辦人。", m: 150, p: 4 },
        { id: "c_3_stable_b", t: "把水晶直播錄影打包寄給勞工局與公平交易委員會。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "d_1",
    company: 3,
    chapter: 1,
    minProgress: 0.15,
    title: "老闆表弟空降當你的主管",
    body: "他下午三點才來喝茶，開口就要你的大客戶名單。老闆說：「不會虧待你！」",
    options: [
      { id: "loyal", t: "相信明年一定調薪，交出名單並貼心附上話術。", m: 0, p: -2 },
      { id: "leave", t: "先顧自己，鎖死權限並且要求先簽交接責任書。", m: 60, p: 2 },
    ],
  },
  {
    id: "d_2_loyal",
    company: 3,
    chapter: 2,
    minProgress: 0.5,
    branch: { loyal: {
      title: "表弟把大客戶約去網咖談合約，還叫你買單",
      body: "包廂費、豪華泡麵、飲料，帳單遞到你面前。",
      options: [
        { id: "d_2_loyal_a", t: "默默刷卡付掉，客戶離席後再傳訊息道歉挽回。", m: 90, p: 3 },
        { id: "d_2_loyal_b", t: "把收據和客戶氣炸的截圖做成表弟業務開發週報抄送老闆。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "d_2_leave",
    company: 3,
    chapter: 2,
    minProgress: 0.5,
    branch: { leave: {
      title: "表弟跑去跟老闆娘告狀，派金剛鸚鵡監督你",
      body: "鸚鵡站在螢幕上方，你一動鍵盤牠就叫。",
      options: [
        { id: "d_2_leave_a", t: "每天自費買高級堅果賄賂鸚鵡，教牠喊表弟都在偷懶。", m: 90, p: 3 },
        { id: "d_2_leave_b", t: "每次對視都要求鸚鵡在簽核單蓋腳印，堅持非人類主管不可口頭交辦。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "d_3_loyal",
    company: 3,
    chapter: 3,
    minProgress: 0.85,
    branch: { loyal: {
      title: "客戶全跑光，老闆決定扣你年終當「精神撫慰金」",
      body: "老闆：「共體時艱，你的犧牲公司都看在眼裡。」",
      options: [
        { id: "d_3_loyal_a", t: "微笑接受零元年終，問明年調薪是不是從負數往上加。", m: 150, p: 4 },
        { id: "d_3_loyal_b", t: "聯絡被表弟氣跑的大客戶，宣布自己出來單幹並給八折。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "d_3_leave",
    company: 3,
    chapter: 3,
    minProgress: 0.85,
    branch: { leave: {
      title: "老闆娘的鸚鵡正式升任你的直屬副理",
      body: "人事公告：即日起鸚鵡負責審核你的所有簽呈。",
      options: [
        { id: "d_3_leave_a", t: "學會鸚鵡叫聲，每天用嘎嘎嘎向副理匯報工作進度。", m: 150, p: 4 },
        { id: "d_3_leave_b", t: "寫信檢舉副理上班不穿衣服且隨地大小便，要求啟動調查。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "e_1",
    company: 4,
    chapter: 1,
    minProgress: 0.15,
    title: "第一批員工問：有無限量零食和帶薪午睡嗎",
    body: "你終於當老闆了，第一件事是回答員工的福利問題。",
    options: [
      { id: "calm", t: "放棄壓榨 KPI，全數答應並把會議室改成午睡床。", m: 0, p: -2 },
      { id: "hustle", t: "貫徹壓榨精神，畫大餅要求大家共體時艱。", m: 60, p: 2 },
    ],
  },
  {
    id: "e_2_calm",
    company: 4,
    chapter: 2,
    minProgress: 0.5,
    branch: { calm: {
      title: "員工把工作室當成副業基地，開直播賣水餃",
      body: "補光燈架在你的會議桌上，冷凍庫塞滿高麗菜豬肉水餃。",
      options: [
        { id: "e_2_calm_a", t: "默默幫員工調補光燈角度，親自下場試吃喊刷一波 666。", m: 90, p: 3 },
        { id: "e_2_calm_b", t: "公告：直播可以，冷氣與冷凍庫電費用水餃折抵。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "e_2_hustle",
    company: 4,
    chapter: 2,
    minProgress: 0.5,
    branch: { hustle: {
      title: "員工成立「反老闆地下工會」，貼滿帶薪拉屎 SOP",
      body: "廁所門上多了一張 A3 彩色流程圖，還護貝。",
      options: [
        { id: "e_2_hustle_a", t: "在廁所門口裝計時器，超過五分鐘播放《共體時艱》進行曲。", m: 90, p: 3 },
        { id: "e_2_hustle_b", t: "在茶水間貼更大的海報：《老闆的格局：五點五十九分站在門口》。", m: 0, p: -2 },
      ],
    } },
  },
  {
    id: "e_3_calm",
    company: 4,
    chapter: 3,
    minProgress: 0.85,
    branch: { calm: {
      title: "員工直播爆單，順手使喚你這個老闆去超商寄包裹",
      body: "三十箱冷凍水餃堆在門口，員工說：「老闆，你比較閒吧？」",
      options: [
        { id: "e_3_calm_a", t: "抱著水餃衝超商，一邊寄貨一邊檢討要不要去考堆高機執照。", m: 150, p: 4 },
        { id: "e_3_calm_b", t: "把招牌拆掉，正式轉型水餃直播物流中心，自己當寄貨部長。", m: 0, p: -3 },
      ],
    } },
  },
  {
    id: "e_3_hustle",
    company: 4,
    chapter: 3,
    minProgress: 0.85,
    branch: { hustle: {
      title: "員工用你的話術要求你「共體時艱幫他們加班」",
      body: "員工：「老闆，這是你教我們的，機會是留給願意多做的自己。」",
      options: [
        { id: "e_3_hustle_a", t: "一邊哭一邊幫員工做報表，嘴裡說謝謝你們給我突破的機會。", m: 150, p: 4 },
        { id: "e_3_hustle_b", t: "把股權轉讓書拍桌上：明天起公司送你們，換我站門口。", m: 0, p: -3 },
      ],
    } },
  },
];

export const STORY_CHAPTERS_BY_COMPANY = (company) =>
  STORY_CHAPTERS.filter((chapter) => chapter.company === company);

export function getChapter(company, chapter) {
  return STORY_CHAPTERS.find((entry) => entry.company === company && entry.chapter === chapter) || null;
}

export function getStoryBranch(chapter, vote = "") {
  if (!chapter?.branch) return null;
  return chapter.branch[vote] || null;
}

export const SUCK_THREADS = [
  {
    id: "a_pm459",
    company: 0,
    castId: "pm459",
    messages: [
      {
        minProgress: 0,
        t: "在嗎？很簡單吧，客戶剛剛才提的，需求沒有變只是全部重做，明天早上要喔～💣",
        replies: [
          { t: "David，我今晚加班看看 🙏", m: 0, p: -2 },
          { t: "David，需求變更單老闆簽了嗎？🤔", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "剛開會又微調了一下，方向跟早上完全相反，今天下班前給我可以嗎？💣",
        replies: [
          { t: "好，我先把手邊的事放著改 😅", m: 0, p: -2 },
          { t: "這算新需求，排進下週時程喔 📅", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "客戶說還是第一版比較好，順便幫我做個簡報明天跟老闆報告喔！💣",
        replies: [
          { t: "收到，我連夜把第一版挖出來 💾", m: 0, p: -2 },
          { t: "簡報不是 PM 的工作嗎？🎤", m: 55, p: 2 },
        ],
      },
    ],
  },
  {
    id: "a_spaghetti",
    company: 0,
    castId: "spaghetti",
    messages: [
      {
        minProgress: 0,
        t: "兄弟，測試庫我順手清乾淨了，那段祖傳代碼不要動喔，在我電腦明明可以跑！🍝",
        replies: [
          { t: "阿宏哥，我找找舊備份重建 😅", m: 0, p: -2 },
          { t: "我剛把刪庫日誌貼群組了 📸", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "那不是 Bug，那是系統的隱藏特色，你硬改整個後台會跟著崩潰喔！🍝",
        replies: [
          { t: "好，那我先繞過這段不碰 🚧", m: 0, p: -2 },
          { t: "沒有註解還敢說是隱藏特色？💣", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我要去環島了，交接文件我寫在腦袋裡，有問題再心電感應問我吧！🍝",
        replies: [
          { t: "祝你旅途愉快，我自己慢慢通靈 🔮", m: 0, p: -2 },
          { t: "沒寫完交接文件別想拿離職單 🛑", m: 50, p: 2 },
        ],
      },
    ],
  },
  {
    id: "a_keyboard",
    company: 0,
    castId: "keyboard",
    messages: [
      {
        minProgress: 0,
        t: "（答答答答答——！）不好意思，這把青軸算安靜了，沒這段落感我寫不出邏輯！⌨️",
        replies: [
          { t: "Leo 沒關係，我戴耳機就好 🎧", m: 0, p: -2 },
          { t: "桌上有靜音鍵盤，送你用 🎁", m: -30, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "我剛剛靈感爆發連敲兩小時，你們怎麼都在揉太陽穴？這叫生產力的交響樂！⌨️",
        replies: [
          { t: "哈哈，你這手速真的很有氣勢 👏", m: 0, p: -2 },
          { t: "再敲下去我要報職災耳鳴了 🩺", m: 35, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我又買了一把更脆的綠軸放公司，明天開始雙鍵盤同步輸出，效率翻倍！⌨️",
        replies: [
          { t: "太猛了，我先去買副耳塞 🔇", m: 0, p: -2 },
          { t: "你要不要搬去機房裡面敲？🚪", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "a_copier",
    company: 0,
    castId: "copier",
    messages: [
      {
        minProgress: 0,
        t: "電子檔不算數啦！咦？影印機卡紙了？我剛印的時候還好好的，你順便弄一下～🖨️",
        replies: [
          { t: "淑芬姐，我順手過去清一下 📄", m: 0, p: -2 },
          { t: "誰印卡紙誰負責修喔 🛑", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這份報帳單格式不對，你重印十份拿來蓋章，碳粉好像沒了你順便換一下～🖨️",
        replies: [
          { t: "好，我去倉庫搬碳粉匣過來 📦", m: 0, p: -3 },
          { t: "總務採購不是你的業務嗎？📋", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "公司規定請假要跑實體紙本簽呈，你昨天請病假沒印出來，先算曠職喔！🖨️",
        replies: [
          { t: "我馬上補印十張拿去給主管簽 ✍️", m: -20, p: -2 },
          { t: "我把勞基法請假規定印給你了 📖", m: 60, p: 3 },
        ],
      },
    ],
  },
  {
    id: "b_vague",
    company: 1,
    castId: "vague",
    messages: [
      {
        minProgress: 0,
        t: "我要那種五彩斑斕的黑，再大氣一點但不要太浮誇，你先做幾版讓我感覺一下！🔮",
        replies: [
          { t: "Vivian，我做五版讓你感覺 🎨", m: 0, p: -2 },
          { t: "麻煩先發三張參考圖再動工 📐", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "字體再放大一點，但留白不能少，要讓人一眼看到又不會覺得太滿，懂吧？🔮",
        replies: [
          { t: "收到，我微調一下比例試試 📏", m: 0, p: -2 },
          { t: "又要大又要空，這違反物理定律吧 🤯", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "老闆說這個視覺缺了一點「靈魂的溫度」，你今晚幫它注入一點靈魂好嗎？🔮",
        replies: [
          { t: "好，我加班幫它多加點濾鏡 ✨", m: 0, p: -2 },
          { t: "加班費給到位，靈魂馬上就有了 💸", m: 60, p: 2 },
        ],
      },
    ],
  },
  {
    id: "b_scope",
    company: 1,
    castId: "scope",
    messages: [
      {
        minProgress: 0,
        t: "昨天簽核那版我們再微調一下，整個色系打掉重練……算了，我覺得還是第一版好！🔁",
        replies: [
          { t: "Chloe，馬上調出第一版存檔 💾", m: 0, p: -2 },
          { t: "超過三次改稿要照表加價喔 💸", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這個排版我看膩了，趁客戶還沒看之前，我們主動幫他全部推翻重做一版吧！🔁",
        replies: [
          { t: "好，今晚陪總監一起重畫 🖌️", m: 0, p: -2 },
          { t: "客戶都點頭了就別自己找事做了吧 🙅", m: 55, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "這版檔案命名怎麼叫「最終定稿_v18_真的不改了」？太不專業了，再改一版叫 v19！🔁",
        replies: [
          { t: "是，我馬上改存成 v19_最終版 📁", m: 0, p: -2 },
          { t: "再改下去硬碟都要被你改滿了 💾", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "b_areyoufree",
    company: 1,
    castId: "areyoufree",
    messages: [
      {
        minProgress: 0,
        t: "在嗎？（過了十分鐘）方便耽誤一分鐘嗎？先別管原本的了，我們來聊個三百字新點子！💬",
        replies: [
          { t: "小宇先寄信，下週幫你排程 📅", m: 40, p: -2 },
          { t: "（兩小時後）剛在忙，沒空 🚫", m: 0, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "有個超急的小忙，只要五分鐘就好！（結果丟來一份五十頁的簡報要你全改）💬",
        replies: [
          { t: "我先看前面幾頁，其他明天弄 👀", m: 0, p: -2 },
          { t: "這叫五分鐘？你手錶壞了吧 ⌚", m: 55, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "明天提案的架構我剛全部推翻了，你今晚睡前順便幫我把新架構的圖做完喔～💬",
        replies: [
          { t: "好，我盡量在十二點前生出來 🌙", m: 0, p: -2 },
          { t: "你推翻的架構你自己畫圖吧 🖍️", m: 50, p: 2 },
        ],
      },
    ],
  },
  {
    id: "b_gossip",
    company: 1,
    castId: "gossip",
    messages: [
      {
        minProgress: 0,
        t: "我只跟你說別傳出去喔！聽說這波裁員名單有你，老闆最近常找人資去茶水間耶～☕",
        replies: [
          { t: "Amy 謝謝關心，我心裡有數 🙂", m: 0, p: -2 },
          { t: "聽說你上個月考績拿丙等？🍵", m: 35, p: 3 },
        ],
      },
      {
        minProgress: 0.35,
        t: "你昨天是不是準時六點就走了？全公司都在傳你最近是不是準備要跳槽了耶！☕",
        replies: [
          { t: "沒有啦，剛好家裡有事早點走 🏠", m: 0, p: -2 },
          { t: "準時下班叫正常，加班才不正常 ⏰", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我剛幫老闆泡咖啡偷看到薪資表，原來新來的實習生領得跟你差不多耶，真替你不值～☕",
        replies: [
          { t: "哈哈，沒關係我做好分內事就好 😌", m: 0, p: -3 },
          { t: "偷看薪資表違反保密條款喔 Amy 👀", m: 60, p: 3 },
        ],
      },
    ],
  },
  {
    id: "c_director",
    company: 2,
    castId: "director",
    messages: [
      {
        minProgress: 0,
        t: "剛開會兩小時我們來對齊一下顆粒度，這個痛點要找抓手賦能，細節會後再 Sync！🌀",
        replies: [
          { t: "Alex，我整理一下會議紀錄 📝", m: 0, p: -2 },
          { t: "所以今天到底決議了什麼？❓", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這個功能的底層邏輯還沒閉環，我們下午再開三個小時腦力激盪把賽道打通！🌀",
        replies: [
          { t: "好，我先把會議室預約下來 🗓️", m: 0, p: -2 },
          { t: "再不寫程式，產品就要直接閉環了 💀", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我剛想到一個顛覆產業的 Buzzword，你把全站文案的按鈕全部改成「一鍵賦能」吧！🌀",
        replies: [
          { t: "收到，馬上把按鈕文字全換掉 🔄", m: 0, p: -2 },
          { t: "使用者按下去根本不知道會發生什麼 😵", m: 55, p: 2 },
        ],
      },
    ],
  },
  {
    id: "c_clock",
    company: 2,
    castId: "clock",
    messages: [
      {
        minProgress: 0,
        t: "你先走吧，我留下來幫老闆關燈，老闆還沒走我怎麼好意思先撤呢～🦉",
        replies: [
          { t: "Eric 辛苦了，那我先下班囉 👋", m: 0, p: -3 },
          { t: "你白天逛網拍沒做完嗎？👀", m: 35, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "（凌晨一點在群組發辦公室夜景照）新創就是要熱血！大家晚安，我還在幫客戶改提案！🦉",
        replies: [
          { t: "（按一個讚貼圖繼續睡覺）👍", m: 0, p: -2 },
          { t: "螢幕反光看得出你在看追劇網喔 📺", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "老闆剛剛稱讚我最有狼性，你要不要也每天留到十點，我順便幫你在老闆面前美言幾句？🦉",
        replies: [
          { t: "謝謝好意，我白天效率比較高 ⚡", m: 0, p: -2 },
          { t: "演戲記得領演員費，別做白工 🎭", m: 50, p: 2 },
        ],
      },
    ],
  },
  {
    id: "c_remote",
    company: 2,
    castId: "remote",
    messages: [
      {
        minProgress: 0,
        t: "喂？我這邊訊號不良麥克風壞了，剛剛有人說話嗎？（Steam 顯示：正在遊玩柏德之門）🏠",
        replies: [
          { t: "Ken 網路不穩用打字的就好 💻", m: 0, p: -2 },
          { t: "（貼出他 Steam 上線中截圖）🎮", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "不好意思我剛去樓下拿外送，你們剛分配的緊急 Bug 先放我這，我晚點……明天再看！🏠",
        replies: [
          { t: "好，那我先幫你頂著修一下 🛠️", m: 0, p: -3 },
          { t: "外送拿了三個小時你是走去產地拿嗎 🛵", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我家裡停電了無法連線，今天進度全數順延，大家加油！（IG 限動顯示正在日本滑雪）🏠",
        replies: [
          { t: "注意安全，停電記得點蠟燭 🕯️", m: 0, p: -2 },
          { t: "北海道停電嗎？雪景不錯喔 Ken ⛷️", m: 55, p: 2 },
        ],
      },
    ],
  },
  {
    id: "c_duty",
    company: 2,
    castId: "duty",
    messages: [
      {
        minProgress: 0,
        t: "六點就走？我們是責任制喔，事情做完才能走這叫專業，今天工作量不飽和嗎？📜",
        replies: [
          { t: "Linda，我回家用筆電繼續想 💼", m: 0, p: -2 },
          { t: "勞基法規定責任制也要給加班費 📖", m: 45, p: 3 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這週六公司辦「自願性共識營」，不去雖然不扣薪，但年終考核會看大家的向心力喔！📜",
        replies: [
          { t: "收到，我這週六準時報到 🙋", m: 0, p: -3 },
          { t: "算加班費還是補休？先寫清楚 📝", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "大家要學會把公司當成自己的事業來拚，不要整天計較上下班打卡時間！📜",
        replies: [
          { t: "是，我會努力向營運長看齊 💪", m: 0, p: -2 },
          { t: "那公司賺錢會分我股份嗎？📈", m: 60, p: 2 },
        ],
      },
    ],
  },
  {
    id: "d_nephew",
    company: 3,
    castId: "nephew",
    messages: [
      {
        minProgress: 0,
        t: "我剛進公司喝茶，這份季度報告你順便幫我寫一下，年輕人不要計較，多學點經驗！👑",
        replies: [
          { t: "Jason 副理，模板寄你信箱了 📧", m: 0, p: -2 },
          { t: "表弟你是主管，這題你比較懂 🫡", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這件事我直接跟表哥說一聲就好，流程不用跑那麼麻煩，你先幫我把款項撥出來！👑",
        replies: [
          { t: "好，請表哥傳個訊息確認我就撥 💬", m: 0, p: -3 },
          { t: "沒簽核就撥款，出事你幫我坐牢嗎 🔒", m: 55, p: 3 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我明天要帶女友出國玩一週，我的業務全部交給你代理，回來請你喝珍奶喔！👑",
        replies: [
          { t: "祝副理旅途愉快，我會盯著的 ✈️", m: 0, p: -2 },
          { t: "代理津貼先匯進我戶頭再出發 💰", m: 50, p: 2 },
        ],
      },
    ],
  },
  {
    id: "d_groupbuy",
    company: 3,
    castId: "groupbuy",
    messages: [
      {
        minProgress: 0,
        t: "我要大杯珍奶加椰果、吸管要粗的！咦？我以為我轉帳了？今天沒帶零錢先幫我墊！🧋",
        replies: [
          { t: "小美沒事，這是我的收款碼 📱", m: -40, p: -2 },
          { t: "下次訂飲料直接跳過你囉 ✂️", m: 0, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這批文具採購單我多報了兩萬塊預算，多的拿去當部門下午茶基金，你幫我蓋個章吧！🧋",
        replies: [
          { t: "這不太好吧，照實報帳比較安全 🧾", m: 0, p: -2 },
          { t: "你想貪污別拉我當墊背喔 🚫", m: 60, p: 3 },
        ],
      },
      {
        minProgress: 0.7,
        t: "你上次幫我墊的五杯飲料錢，我用公司發的過期中秋禮券折抵給你，夠意思吧！🧋",
        replies: [
          { t: "謝謝，我自己留著慢慢吃 🥮", m: 0, p: -2 },
          { t: "過期禮券你留著自己補身體吧 🗑️", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "d_meeting",
    company: 3,
    castId: "meeting",
    messages: [
      {
        minProgress: 0,
        t: "唯一有窗戶的會議室我借到六點喔，我在裡面進行腦力激盪（其實在吹冷氣睡覺）～🚪",
        replies: [
          { t: "志明經理，我去走廊角落開會 🚶", m: 0, p: -2 },
          { t: "大老闆等下要借這間視訊喔 🚪", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "外面的座位太吵了，我把公司唯一的投影機也搬進會議室鎖起來了，你們先用白板畫圖吧！🚪",
        replies: [
          { t: "好，我們拿白板筆手繪簡報 🖊️", m: 0, p: -3 },
          { t: "你乾脆把床墊也搬進去睡算了 🛏️", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我在會議室裡想到一個絕妙點子，不過剛睡醒忘記了，你們幫我把會議紀錄補寫一下！🚪",
        replies: [
          { t: "沒問題，我幫經理潤飾一下內容 📝", m: 0, p: -2 },
          { t: "打呼聲要不要也寫進會議紀錄？💤", m: 50, p: 2 },
        ],
      },
    ],
  },
  {
    id: "d_weekly",
    company: 3,
    castId: "weekly",
    messages: [
      {
        minProgress: 0,
        t: "本週重點：持續推進中、跨部門資源整合。（直接複製上週週報改日期，還把你名字打錯）📊",
        replies: [
          { t: "雅婷，私訊提醒我名字寫錯囉 ✏️", m: 0, p: -2 },
          { t: "這跟上週週報一模一樣耶 🔍", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "主管問起上個月延遲的專案，我在週報寫「主要卡在技術端配合度」，你不會介意吧？📊",
        replies: [
          { t: "下次先跟我對一下進度再寫比較好 🤝", m: 0, p: -3 },
          { t: "我剛把你的已讀不回截圖回信了 📨", m: 55, p: 3 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我這個月請假去旅遊，週報你順便幫我 Ctrl+C 貼上改個日期寄給老闆就好，謝啦！📊",
        replies: [
          { t: "好，幫你代寄一次，玩得開心 🏖️", m: 0, p: -2 },
          { t: "連 Ctrl+V 都要外包，你真天才 🏆", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_exboss",
    company: 4,
    castId: "exboss",
    messages: [
      {
        minProgress: 0,
        t: "這個案子你以前做的，順手免費幫我改一下吧？當初在舊公司我也滿照顧你的吧？🧟",
        replies: [
          { t: "老王，看在舊情份上指點你兩句 💡", m: 0, p: -2 },
          { t: "這是工作室最新急件報價單 🧾", m: 60, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "我現在雖然是工讀生，但格局還是在的，這個專案我覺得你應該聽我的方向重做！🧟",
        replies: [
          { t: "謝謝建議，不過現在我才是老闆 😎", m: 0, p: -2 },
          { t: "你先把影印紙補滿再來談格局 📄", m: 50, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "老闆，我以前當老闆都沒像你這麼小氣，冷氣開 26 度太熱了，調到 18 度啦！🧟",
        replies: [
          { t: "好，調低兩度讓大家涼快一點 ❄️", m: -30, p: -2 },
          { t: "電費你出嗎？嫌熱去茶水間扇風 🪭", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_freeloader",
    company: 4,
    castId: "freeloader",
    messages: [
      {
        minProgress: 0,
        t: "公司冷氣好涼，我多待一小時順便幫行動電源充電，茶水間零食我全打包帶走囉～🫠",
        replies: [
          { t: "豪豪喜歡就好，明天我再補貨 🍪", m: -20, p: -2 },
          { t: "公告：請遵守公司資源使用公約 📋", m: 0, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "老闆，我把家裡要洗的衣服帶來用工作室洗衣機順便洗一下，反正水電費都包在房租裡吧？🫠",
        replies: [
          { t: "下不為例喔，別影響到其他人 🧺", m: 0, p: -2 },
          { t: "工作室哪來的洗衣機？那是洗碗機！🍽️", m: 35, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "這個專案太簡單了，交給新來的工讀生練手就好，我負責在旁邊給予精神支持！🫠",
        replies: [
          { t: "好，那你負責盯好他的進度 👀", m: 0, p: -2 },
          { t: "精神支持的話，薪水也改發精神獎金 🏅", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_boomerang",
    company: 4,
    castId: "boomerang",
    messages: [
      {
        minProgress: 0,
        t: "老闆，我在廁所帶薪沉澱 45 分鐘思考商業模式，剛喝了大冰美這是生理不可抗力！🚽",
        replies: [
          { t: "阿哲腸胃不舒服早點出來交進度 🧻", m: 0, p: -3 },
          { t: "我剛把廁所 Wi-Fi 訊號關掉了 📵", m: 40, p: 2 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這些帶薪摸魚技巧都是你以前在茶水間教我的啊！青出於藍，老闆應該覺得很驕傲吧？🚽",
        replies: [
          { t: "哈哈，但工作還是要準時交差 😅", m: 0, p: -2 },
          { t: "我現在是老闆，這招對我無效 🚫", m: 45, p: 2 },
        ],
      },
      {
        minProgress: 0.7,
        t: "我剛在廁所馬桶上幫公司想到一個絕妙 Slogan，這算加班費還是專利授權費？🚽",
        replies: [
          { t: "講來聽聽，好用的話請你喝咖啡 ☕", m: 0, p: -2 },
          { t: "算你佔用茅坑的場地清潔費 🧹", m: 40, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_taichi",
    company: 4,
    castId: "taichi",
    messages: [
      {
        minProgress: 0,
        t: "老闆，我是照你上次說的方向做的耶，出事主要是其他部門沒配合好，是不是我會錯意了？☯️",
        replies: [
          { t: "Jessica，先說說下一步怎麼解 🔧", m: 0, p: -2 },
          { t: "（甩出任務指派對話紀錄截圖）📌", m: 50, p: 3 },
        ],
      },
      {
        minProgress: 0.35,
        t: "這次客戶會滿意真的好險，還好我最後一刻有跳下來救火，年終獎金是不是該加碼了？☯️",
        replies: [
          { t: "辛苦了，年底會一併納入考核 📊", m: 0, p: -3 },
          { t: "火不就是你前天放的嗎？🔥", m: 55, p: 3 },
        ],
      },
      {
        minProgress: 0.7,
        t: "這個案子進度落後主要是大環境不景氣，加上水星逆行，我已經盡力協調了喔！☯️",
        replies: [
          { t: "好，那這週我們一起追一下進度 🏃", m: 0, p: -2 },
          { t: "水星逆行也寫進檢討報告嗎？🪐", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_client_night",
    company: 4,
    castId: "",
    sender: {"name": "客戶 王董", "title": "深夜改稿", "emoji": "🌙", "tone": "#6366f1"},
    messages: [
      {
        minProgress: 0.1,
        t: "凌晨三點想到一個小改動，你們應該還沒睡吧？",
        replies: [
          { t: "王董，明天早上九點前給您 🕘", m: 0, p: -2 },
          { t: "深夜改稿加收 50% 急件費 🧾", m: 70, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_client_kol",
    company: 4,
    castId: "",
    sender: {"name": "百萬網紅", "title": "曝光抵費用", "emoji": "📣", "tone": "#f472b6"},
    messages: [
      {
        minProgress: 0.2,
        t: "我有一百萬追蹤，這次合作就用曝光抵費用，你們賺到聲量。",
        replies: [
          { t: "好，我們先拍一版試水溫 📸", m: 0, p: -2 },
          { t: "報價單在這，曝光可以折 10% 📄", m: 65, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_labor",
    company: 4,
    castId: "",
    sender: {"name": "勞動局稽查員", "title": "接到檢舉", "emoji": "🕵️", "tone": "#dc2626"},
    messages: [
      {
        minProgress: 0.4,
        t: "一樓大廳，請負責人下來，我們接到檢舉。",
        replies: [
          { t: "馬上下去，資料都備好了 📂", m: 0, p: 3 },
          { t: "先聯絡律師再一起下去 📞", m: -40, p: -2 },
        ],
      },
    ],
  },
  {
    id: "e_client_owing",
    company: 4,
    castId: "",
    sender: {"name": "老客戶 陳太太", "title": "尾款週轉中", "emoji": "💳", "tone": "#f59e0b"},
    messages: [
      {
        minProgress: 0.55,
        t: "尾款要等我們週轉過來，先幫我開下一期的發票。",
        replies: [
          { t: "好，我先開票 🧾", m: 0, p: -3 },
          { t: "開票可以，先付三成訂金 💰", m: 55, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_channel",
    company: 4,
    castId: "",
    sender: {"name": "通路商", "title": "上架費調漲", "emoji": "🏬", "tone": "#0ea5e9"},
    messages: [
      {
        minProgress: 0.75,
        t: "上架費調漲 30%，不然下個月幫你們下架。",
        replies: [
          { t: "先吞下來保住曝光 📈", m: -60, p: -2 },
          { t: "算一下自建通路的成本 📊", m: 45, p: 2 },
        ],
      },
    ],
  },
  {
    id: "e_landlord",
    company: 4,
    castId: "",
    sender: {"name": "房東", "title": "漲租通知", "emoji": "🏠", "tone": "#a3a3a3"},
    messages: [
      {
        minProgress: 0.9,
        t: "工作室租金下個月漲 5000，還有你們水餃味太重。",
        replies: [
          { t: "好，我月底前匯款 🏠", m: -50, p: -2 },
          { t: "合約還在，漲租得先談 🖊️", m: 55, p: 2 },
        ],
      },
    ],
  },
];

export const SUCK_THREADS_BY_COMPANY = (company) =>
  SUCK_THREADS.filter((thread) => thread.company === company);

export const GENERIC_MESSAGES = [
  {
    id: "g_potluck",
    t: "福委會：一人 500，主管蛋糕不能省，今天下班前交。",
    replies: [
      { t: "好，我轉帳 🍰", m: -50, p: -2 },
      { t: "這個月我沒空參加 🚫", m: 45, p: 2 },
    ],
  },
  {
    id: "g_aircon",
    t: "冷氣正對你頭頂，遙控器鎖在主管抽屜裡。",
    replies: [
      { t: "自己去搬位子 🪑", m: 0, p: -2 },
      { t: "去敲主管的門要遙控器 🚪", m: 30, p: 2 },
    ],
  },
  {
    id: "g_family_day",
    t: "週五下班前宣布：這週末線上家庭日，鏡頭要開。",
    replies: [
      { t: "好，我準時開鏡頭 📷", m: 0, p: -3 },
      { t: "先問這個算不算加班 ⏰", m: 50, p: 2 },
    ],
  },
  {
    id: "g_printer",
    t: "共用印表機跳出「碳粉匣剩餘量 1%」，全公司的眼睛同時看向你。",
    replies: [
      { t: "默默去倉庫搬新碳粉 📦", m: -20, p: -2 },
      { t: "貼公告：請各部門自備碳粉 📄", m: 40, p: 2 },
    ],
  },
  {
    id: "g_birthday",
    t: "今天有三個同事生日，蛋糕錢 AA，主辦人已經先刷卡了。",
    replies: [
      { t: "馬上轉帳並附上祝福 🎂", m: -40, p: -2 },
      { t: "我上個月生日怎麼沒蛋糕 🎈", m: 35, p: 2 },
    ],
  },
  {
    id: "g_group_chat",
    t: "主管在群組轉貼雞湯文，並 @你：「看完寫 300 字心得。」",
    replies: [
      { t: "馬上回覆：收穫滿滿 🙏", m: 0, p: -3 },
      { t: "貼回去一篇更長的雞湯文 📚", m: 55, p: 2 },
    ],
  },
  {
    id: "g_dress_code",
    t: "公司宣布明天起實施新的服裝規範，週五便服日取消。",
    replies: [
      { t: "把衣櫃重新整理一遍 👔", m: 0, p: -2 },
      { t: "寄信問這條的依據是什麼 📧", m: 40, p: 2 },
    ],
  },
  {
    id: "g_reimburse",
    t: "差旅報帳系統改版，舊單據全部要重新登打一次。",
    replies: [
      { t: "慢慢一筆一筆補登 🧾", m: 0, p: -3 },
      { t: "申請紙本流程沿用 📑", m: 35, p: 2 },
    ],
  },
  {
    id: "g_training",
    t: "週六早上九點「高效能人士講座」，出席率列入考核。",
    replies: [
      { t: "準時報到抄筆記 ✍️", m: 0, p: -3 },
      { t: "回覆：已安排家庭行程 🙅", m: 50, p: 2 },
    ],
  },
  {
    id: "g_flu",
    t: "辦公室三分之一的人感冒，主管說「輕症不要請假」。",
    replies: [
      { t: "戴口罩硬撐 💊", m: 0, p: -3 },
      { t: "直接請病假回家 🛌", m: 0, p: 2 },
    ],
  },
];
