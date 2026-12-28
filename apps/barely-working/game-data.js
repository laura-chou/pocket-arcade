// Static content and balance data for Barely Working.
export const STARTING_CAPITAL_CAP = 4500;
// 固定公式：
// 基礎收入 = 公司基底 × 立場檔位；放置產出 = 基礎收入（E 公司強制公休時 0）。
// 事件獎勵 = 基礎收入 × 事件係數 × 選項獎勵值。
// 事件係數由舊 EVENT_REWARD_SCALES × 0.55 ÷ 公司基底換算，並折入舊壓力倍率平均約 ×1.15，
// 使各公司事件收入量級接近舊制；實際套用時再乘立場事件因子 ÷ 立場檔位（見 game.js）。
export const EVENT_COEFFICIENTS = [0.744, 0.717, 0.644, 0.665, 0.784];
export const BOSS_FAIL_COST_PERCENT = 0.05;
export const BOSS_FAIL_COST_CAP = 4500;
export const WORKDAY_START_MINUTES = 8 * 60;
export const WORKDAY_END_MINUTES = 23 * 60;
export const WORKDAY_WINDOWS = [
  {
    id: "morning",
    start: 8 * 60,
    end: 10 * 60,
    label: "開工時段",
    minMinutes: 0.5,
    maxMinutes: 4,
    signText: "開工了，先裝忙再說。",
  },
  {
    id: "evening",
    start: 20 * 60,
    end: 23 * 60,
    label: "收工時段",
    minMinutes: 0.75,
    maxMinutes: 72,
    signText: "再撐一下，快收工了。",
  },
];
export const NON_FINAL_INTERVAL_SPEED_MULTIPLIER = 2.5;
export const COMPANY_ESTIMATED_MINUTES = [3.5, 4, 5, 6, 11];
export const FINAL_STRETCH_PROGRESS = 0.95;
export const FINAL_STRETCH_BOSS_DELAY_MULTIPLIER = 0.85;
export const BOSS_MIN_MS = 30000;
export const BOSS_MAX_MS = 45000;
export const FIRST_BOSS_MIN_MS = 30000;
export const BOSS_PRESSURE_MAX = 100;
export const PRESSURE_HIGH_THRESHOLD = 80;
export const PRESSURE_GAIN_PER_SECOND = [0.55, 0.6, 0.65, 0.7, 0.75];
export const FORCED_REST_MS = 25000;
export const AUTO_COFFEE_DEFAULT_THRESHOLD = 70;
export const AUTO_COFFEE_THRESHOLDS = [50, 60, 70, 80, 90];
export const BOSS_PRESSURE_RELIEF = 10;
export const BOSS_HARD_SUCCESS_EXTRA_RELIEF = 10;
export const BOSS_DODGE_RELIEF = 10;
export const BOSS_TIMEOUT_PRESSURE = 5;
export const COFFEE_COOLDOWN_MS = 8000;
export const BOSS_PRESSURE_PER_COFFEE = 32;
export const COFFEE_RELIEF_PER_COMPANY = 4;
export const FINAL_COFFEE_PRESSURE_RELIEF = 26;
export const FINAL_EVENT_SOFT_PRESSURE = -8;
export const FINAL_EVENT_HARD_PRESSURE = 10;
export const FINAL_EVENT_TIMEOUT_PRESSURE = 5;
export const FINAL_EVENT_DODGE_PRESSURE = -10;
export const PUBLIC_REST_PRESSURE_THRESHOLD = 60;
export const PUBLIC_REST_PRESSURE_RELIEF = 30;
export const VISITOR_STAY_MS = 3000;
export const VISITOR_MIN = 5000;
export const VISITOR_MAX = 8000;
export const MAX_COINS = 15;
// 公司基底（$/秒）：基礎收入 = 公司基底 × 立場檔位，放置產出即基礎收入。
export const COMPANY_BASE_INCOME = [1.7, 2.7, 4.4, 7.6, 24];
export const COMPANY_UNLOCK_RESIGNS = 4;
export const RETIRE_THRESHOLD = 34000;

export const COMPANY_DRINKS = [
  { id: "instant-coffee", name: "即溶咖啡", cost: 10, icon: "instant-coffee.svg", tone: "#92400e", quote: "只要有咖啡因，口感只是細節。" },
  { id: "convenience-americano", name: "超商大冰美", cost: 20, icon: "convenience-americano.svg", tone: "#78350f", quote: "這杯下去，今晚的肝就交給公司了。" },
  { id: "convenience-latte", name: "超商大冰拿", cost: 35, icon: "convenience-latte.svg", tone: "#a16207", quote: "加了奶，是給靈魂最後的溫柔。" },
  { id: "cold-brew", name: "冷萃咖啡", cost: 70, icon: "cold-brew.svg", tone: "#1d4ed8", quote: "加班也要優雅，用時間換取清醒。" },
  { id: "pour-over", name: "手沖單品", cost: 100, icon: "pour-over.svg", tone: "#7c2d12", quote: "沖煮的三分鐘裡，辦公室我說了算。" },
];

export const COLLEAGUES = [
    { id: "pm459", company: 0, name: "急件 PM", title: "4:59 壓線魔人", emoji: "💣", tone: "#f59e0b", desc: "每天下午四點五十九分，都會準時發現明天早上要交的急件。", quotes: ["很簡單吧？明天早上要。", "需求沒有變，只是全部重做。", "客戶剛剛才提的，我也沒辦法啊。"] },
    { id: "spaghetti", company: 0, name: "祖傳代碼師", title: "離職留炸彈", emoji: "🍝", tone: "#94a3b8", desc: "寫完程式從不留註解，離職前還順手刪光了測試環境的資料庫。", quotes: ["這段不要動，動了整個系統會崩潰。", "在我電腦上明明可以跑啊！", "那不是 Bug，那是系統的隱藏特色。"] },
    { id: "keyboard", company: 0, name: "拆彈工程師", title: "青軸重砲手", emoji: "⌨️", tone: "#64748b", desc: "敲鍵盤的力道與氣勢，像在拆除一顆剩三秒引爆的炸彈。", quotes: ["不好意思，這把紅軸算安靜了。", "我這樣敲比較有生產力。", "段落感沒出來，我寫不出邏輯。"] },
    { id: "copier", company: 0, name: "紙本守舊派", title: "卡紙裝死王", emoji: "🖨️", tone: "#a3a3a3", desc: "堅持所有公文都要印出來蓋章，影印機卡紙時就優雅轉身離開。", quotes: ["電腦檔案會不見，印出來才安全。", "咦？我剛印的時候還好好的。", "這個要跑實體簽呈，電子檔不算數。"] },
    { id: "vague", company: 1, name: "通靈許願池", title: "要那種感覺", emoji: "🔮", tone: "#fbbf24", desc: "說不出具體要什麼，但你做出來的每一版他都說「感覺不對」。", quotes: ["我要那種五彩斑斕的黑。", "你先做幾版讓我感覺一下。", "再大氣一點，但不要太浮誇，懂吧？"] },
    { id: "scope", company: 1, name: "改稿女王", title: "昨天的不算", emoji: "🔁", tone: "#f472b6", desc: "唯一不變的真理，就是她昨天剛簽核的視覺設計今天又要打掉重來。", quotes: ["這個方向我們再微調一下。", "我覺得還是第一版比較好耶。", "字體再放大一點，但留白不能少喔。"] },
    { id: "areyoufree", company: 1, name: "有空嗎企劃", title: "廢話起手式", emoji: "💬", tone: "#38bdf8", desc: "私訊永遠只傳「在嗎」，等你回覆後才開始丟三百字臨時改案需求。", quotes: ["你現在有空嗎？", "方便耽誤你一分鐘嗎？（一小時後）", "先別管原本的了，我們來聊個新點子！"] },
    { id: "gossip", company: 1, name: "總機八卦王", title: "人形廣播電台", emoji: "☕", tone: "#2dd4bf", desc: "全公司誰要離職、誰在曖昧，都比人資公告早三天傳到他耳裡。", quotes: ["這件事我只跟你說，別傳出去。", "我也是聽別人說的啦！", "你沒發現他們最近常一起去茶水間嗎？"] },
    { id: "director", company: 2, name: "無結論總監", title: "對齊永動機", emoji: "🌀", tone: "#818cf8", desc: "開會兩小時講了八百個英文單字，唯一結論是下次再開會。", quotes: ["我們來對齊一下顆粒度。", "這題我們會後再 Sync。", "這個痛點我們要找一個抓手來賦能。"] },
    { id: "clock", company: 2, name: "加班表演家", title: "最後一盞燈", emoji: "🦉", tone: "#fb923c", desc: "白天都在逛網拍，晚上六點準時開始敲鍵盤演給老闆看。", quotes: ["你先走，我留下來關燈。", "沒事，我習慣晚點回家。", "老闆還沒走，我怎麼好意思先撤？"] },
    { id: "remote", company: 2, name: "遠端消失術師", title: "訊號永遠不良", emoji: "🏠", tone: "#93c5fd", desc: "視訊會議永遠麥克風壞掉，但 Steam 遊戲上線時間非常穩定。", quotes: ["喂？我這邊訊號不太好……", "不好意思，剛剛有人說話嗎？", "抱歉我剛剛去開門拿個外送。"] },
    { id: "duty", company: 2, name: "責任制傳教士", title: "下班是原罪", emoji: "📜", tone: "#facc15", desc: "深信責任制可以治百病，尤其是你準時下班的壞習慣。", quotes: ["我們是責任制喔，要有彈性。", "事情做完才能走，這叫專業。", "這麼早走，今天工作量不飽和嗎？"] },
    { id: "nephew", company: 3, name: "老闆表弟", title: "空降皇親國戚", emoji: "👑", tone: "#fbbf24", desc: "每天下午三點才進公司喝茶，但年終獎金永遠領得比你多三倍。", quotes: ["這件事我直接跟表哥說一聲就好。", "年輕人不要計較這麼多，多學點經驗。", "我來公司不是為了領薪水，是來體驗生活的。"] },
    { id: "groupbuy", company: 3, name: "團購慣犯", title: "飲料錢失憶症", emoji: "🧋", tone: "#f9a8d4", desc: "永遠記得加一跟吸管要粗的，永遠忘記轉帳這件事。", quotes: ["下次一起給你，我記著呢！", "咦？我以為我轉了？", "我今天剛好沒帶零錢，先幫我墊一下！"] },
    { id: "meeting", company: 3, name: "會議室霸主", title: "預約到明年", emoji: "🚪", tone: "#a78bfa", desc: "唯一有窗戶的會議室永遠被他借走，走過去看卻只有他一個人在睡覺。", quotes: ["這間我借到六點喔。", "我在裡面進行一個腦力激盪。", "外面的座位太吵，我需要安靜的空間思考。"] },
    { id: "weekly", company: 3, name: "週報產生器", title: "Ctrl+V 大師", emoji: "📊", tone: "#38bdf8", desc: "每週五下午四點開始考古，複製上週的週報改個日期就交差。", quotes: ["這週進度：持續推進中。", "細節我們下週再展開。", "本週重點：跨部門資源整合與溝通。"] },
    { id: "exboss", company: 4, name: "前老闆工讀生", title: "情勒召喚師", emoji: "🧟", tone: "#fca5a5", desc: "以前是你老闆，現在是你的員工，但還是覺得你欠他一份免費售後服務。", quotes: ["這個你以前做的，順手改一下。", "當初我也滿照顧你的吧？", "我現在雖然是工讀生，但格局還是在的。"] },
    { id: "freeloader", company: 4, name: "免費仔員工", title: "順便做一下", emoji: "🫠", tone: "#fcd34d", desc: "把公司當免費資源，最喜歡用「以後一起努力」當作努力工作的替代品。", quotes: ["公司冷氣這麼涼，我多待一小時順便幫行動電源充電。", "這個專案太簡單了，交給新人練手就好，我負責精神支持！", "這包零食大家一起分，反正公司預算還有吧？"] },
    { id: "boomerang", company: 4, name: "薪水小偷學徒", title: "帶薪拉屎傳人", emoji: "🚽", tone: "#38bdf8", desc: "把你當年摸魚的絕學全套學走，每天準時進廁所帶薪沉澱四十五分鐘。", quotes: ["老闆，我在裡面思考公司未來的商業模式。", "剛喝了冰美式，這是生理不可抗力。", "這些技巧都是你以前在茶水間教我的啊！"] },
    { id: "taichi", company: 4, name: "太極宗師", title: "全自動甩鍋機", emoji: "☯️", tone: "#f87171", desc: "在老闆面前永遠一臉無辜，出事時把鍋推給大環境，有功勞時第一個跑來報告。", quotes: ["老闆，我是完全照你上次說的方向做的耶，是不是我會錯意了？", "這塊我一直有在盯，主要是其他部門那邊沒有配合好。", "這次客戶會滿意真的好險，還好我最後一刻有跳下來救火。"] },
  ];


export const COLLEAGUE_ID_ALIASES = {
    simple: "vague",
    friday: "taichi",
    pm529: "pm459",
  };

export const QUOTES = [
    "薪水是精神賠償費，不是勞動報酬。",
    "我愛工作，工作使我媽快樂，但我媽不快樂。",
    "已讀不回是我的溫柔，已讀亂回是我的極限。",
    "每天都在離職與忍耐之間反覆橫跳。",
    "上班如上墳，下班如重生。",
    "我不是在加班，我是在練習一個人關燈。",
    "老闆畫的大餅，吃到現在還沒消化。",
    "開會的目的是決定下次開會的時間。",
    "責任制的意思是：責任是你的，制度是他的。",
    "同事不是家人，是共同被告。",
    "我的夢想是準時下班，但夢想總是遙不可及。",
    "工作不會背叛你，因為它根本沒愛過你。",
    "今天也要用最少的力氣，撐出最大的努力感。",
    "薪水沒漲，血壓倒是很有成長。",
    "我不是抗壓性低，我只是對低薪過敏。",
    "上班第一天想離職，第一百天還在打卡。",
    "別問我人生規劃，我的規劃就是下班。",
    "牆上寫著員工是最大資產，但我只覺得自己是耗材。",
    "會議室裡的空氣，比我的前途還稀薄。",
    "撐下去不是因為勇敢，是因為負債。",
    "我的血管裡流的不是血，是大冰美。",
    "耐心這種東西，通常在打開公司信箱的那一秒就歸零了。",
    "週一早會的意義，就是把上週沒解決的問題換個名字再講一遍。",
    "離職申請書早就寫好了，只差戶頭裡的幾個零。",
    "別跟我談格局，我的格局只剩這張辦公桌的大小。",
    "能用錢解決的事情都不是問題，問題是我沒錢。",
    "所謂的能者多勞，就是能幹的人被操到過勞。",
  ];

export const BOSS_QUOTES = [
    "別人的公司是賺錢，我的公司是在做慈善與燃燒現金。",
    "我愛創業，創業讓我擁有每個月發薪日準時心悸的權利。",
    "公司就是一個大家庭，既然是家人，談加班費就太傷感情了。",
    "每天都在『改變世界』與『收攤算了』之間反覆橫跳。",
    "現在是公司轉型的關鍵期，大家先共體時艱，明年一定不會虧待你們。",
    "我不是在加班，我是在幫大家確認冷氣和電燈有沒有關。",
    "自己畫的大餅，含著淚也要在簡報上講完。",
    "開會的目的是為了讓投資人相信我們還有方向。",
    "彈性工時的意思是：員工準時下班，我 24 小時待命。",
    "合夥人不是家人，是同一條船上的共同債務人。",
    "年輕人不要只看眼前的薪水，公司給你的舞台與歷練才是無價的。",
    "市場不會背叛你，因為它根本沒注意到你。",
    "今天也要用最從容的微笑，掩飾帳面只剩三個月現金流。",
    "營收沒漲，我的白頭髮和血壓倒是很有成長。",
    "我不是格局小，我只是對『沒產出的燒錢』過敏。",
    "創業第一天想上市，第一百天還在算這期勞健保要繳多少。",
    "別問我五年規劃，我的規劃就是撐過下個月發薪日。",
    "牆上寫著以人為本，但我每天都在算人力成本。",
    "多做一點都是幫自己累積經驗，能者多勞，老闆都看在眼裡。",
    "撐下去不是因為有遠見，是因為違約金賠不起。",
    "我的血管裡流的不是血，是濃縮美式加胃藥。",
    "理智線這種東西，每天看一眼銀行餘額就已經斷一半了。",
    "週末看報表的意義，就是提醒自己：員工放假有薪水，我放假照樣燒錢。",
    "把公司當成自己的事業來拚，你現在吃的苦，以後都會變成我的跑車。",
    "別跟我談 work-life balance，我的 life 就是看著公司 burn rate。",
    "能用錢解決的事情都不是問題，問題是融資還沒進帳。",
    "公司沒賺錢大家一起扛，公司有賺錢……我們再繼續擴大投資！",
  ];

export const RECEIPT_COMMENTS = [
    "有上班就算贏，至少今天還沒遞辭呈。",
    "你的努力公司都看見了，只是假裝沒看見。",
    "薪水是精神賠償費，記得按時服用。",
    "今天也活著下班，值得一張收據。",
    "再撐一下，年終就在明年等你。",
    "這張收據不能報稅，但可以提醒你為什麼想離職。",
  ];

export const STUDIO_RECEIPT_COMMENTS = [
    "今天也勉強營業，員工只有我，績效自己打。",
    "老闆親自坐鎮，決策很快，責任也全是自己的。",
    "營收還沒起飛，至少工作室的燈還亮著。",
    "自己當老闆的好處：開會不用等別人，壞處也是。",
    "今天的 KPI 是有呼吸就好，明天再談成長。",
    "沒有人催我進度，除了房租和我自己。",
  ];

export const RAGE_COMMENTS = [
    "不是抗壓性低，是這份工作不值得你高血壓。",
    "理智線斷得很乾脆，像公司對你的承諾。",
    "你終於做出今天最有生產力的決定。",
    "休息不是逃避，是把靈魂從會議室救出來。",
    "這次沒有加薪，但至少加了一點勇氣。",
  ];

export const RANKS = [
    { min: 0, title: "試用期免洗筷", multiplier: 1.0, comment: "剛進公司眼裡還有光，還沒見識過人間險惡。" },
    { min: 1, title: "專業背鍋俠", multiplier: 1.2, comment: "以為換一間公司就會變好，結果只是換個地方繼續扛鍋。" },
    { min: 2, title: "帶薪拉屎大師", multiplier: 1.4, comment: "把廁所當辦公室，每日精準帶薪沉澱 45 分鐘。" },
    { min: 3, title: "準時下班刺客", multiplier: 1.8, comment: "18:00 一到就消失，主管回頭只剩一張空椅。" },
    { min: 4, title: "血汗慣老闆", multiplier: 3.0, comment: "終於自己當老闆，現在換你說「我們是大家庭」了。" },
  ];

export const FINAL_RANK_VARIANTS = {
  calm: {
    min: 4,
    title: "隨緣系創辦人",
    multiplier: 3.0,
    comment: "緣分到了案子自然會結，準時下班才是無量功德。",
  },
  hustle: {
    min: 4,
    title: "大家庭創辦人",
    multiplier: 3.0,
    comment: "終於自己當老闆，現在換你說「我們是大家庭」了。",
  },
};

export const COMPANIES = [
    { className: "company-0", short: "A 公司", name: "勉強科技", motto: "我們是大家庭", kpi: "KPI：活下去" },
    { className: "company-2", short: "B 公司", name: "畫餅文創", motto: "給年輕人舞台", kpi: "KPI：吃餅充飢" },
    { className: "company-4", short: "C 公司", name: "狼性新創", motto: "擁抱變化", kpi: "KPI：凌晨回訊息" },
    { className: "company-5", short: "D 公司", name: "家族實業", motto: "老闆不會虧待你", kpi: "KPI：明年一定調薪" },
    { className: "company-6", short: "E 公司", name: "自己的工作室", motto: "終於當老闆", kpi: "KPI：壓榨員工" },
  ];

// 立場檔位（穩健 1.10、硬派 0.90）決定基礎收入；事件因子（穩健 0.90、硬派 1.20）折入事件係數。
export const COMPANY_RULES = {
  1: {
    label: "年輕人的舞台",
    desc: "接受舞台。",
    incomeTier: 1.1,
    eventFactor: 0.9,
  },
  2: {
    label: "擁抱變化",
    desc: "擁抱變化。",
    incomeTier: 1.1,
    eventFactor: 0.9,
  },
  3: {
    label: "明年一定調薪",
    desc: "相信明年。",
    incomeTier: 1.1,
    eventFactor: 0.9,
  },
  4: {
    label: "工作室經營方向",
    desc: "你要當哪種老闆？",
  },
};

export const COMPANY_STANCE_OPTIONS = {
  1: {
    label: "年輕人的舞台",
    desc: "有舞台、沒預算。",
    options: [
      {
        id: "stage",
        title: "接受舞台",
        desc: "穩健：接受舞台",
        effects: { incomeTier: 1.1, eventFactor: 0.9 },
      },
      {
        id: "boundary",
        title: "拒絕畫餅",
        desc: "硬派：拒絕畫餅",
        effects: { incomeTier: 0.9, eventFactor: 1.2 },
      },
    ],
  },
  2: {
    label: "擁抱變化",
    desc: "唯一不變的就是明天全部重來。",
    options: [
      {
        id: "pivot",
        title: "擁抱變化",
        desc: "穩健：擁抱變化",
        effects: { incomeTier: 1.1, eventFactor: 0.9 },
      },
      {
        id: "stable",
        title: "站穩腳步",
        desc: "硬派：站穩腳步",
        effects: { incomeTier: 0.9, eventFactor: 1.2 },
      },
    ],
  },
  3: {
    label: "明年一定調薪",
    desc: "今年先共體時艱。",
    options: [
      {
        id: "loyal",
        title: "相信明年",
        desc: "穩健：相信明年",
        effects: { incomeTier: 1.1, eventFactor: 0.9 },
      },
      {
        id: "leave",
        title: "先顧自己",
        desc: "硬派：先顧自己",
        effects: { incomeTier: 0.9, eventFactor: 1.2 },
      },
    ],
  },
  4: {
    label: "工作室經營方向",
    desc: "你終於當上老闆。要當佛系老闆，還是慣老闆？",
    options: [
      {
        id: "calm",
        title: "佛系老闆",
        kpi: "KPI：有呼吸就好",
        motto: "工作不是生活",
        desc: "穩健：佛系老闆",
        effects: { incomeTier: 1.1, eventFactor: 0.9 },
      },
      {
        id: "hustle",
        title: "慣老闆",
        kpi: "KPI：把公司當家",
        motto: "工作就是生活",
        desc: "硬派：慣老闆",
        effects: { incomeTier: 0.9, eventFactor: 1.2 },
      },
    ],
  },
};

const createStanceEvent = (event) => ({
  ...event,
  soft: { role: "穩健派", reward: 45, ...event.soft },
  hard: { role: "硬漢派", reward: 80, chance: 0.7, failReward: 0, ...event.hard },
});

const createBusinessEvent = (event) => ({
  ...event,
  soft: { role: "穩健派", reward: 0, chance: null, ...event.soft },
  hard: { role: "硬漢派", reward: 0, chance: null, ...event.hard },
});

export const FINAL_SHARED_BUSINESS_EVENTS = [
  createBusinessEvent({
    id: "g_biz_01",
    title: "客戶凌晨三點要改稿早上交",
    soft: { role: "直接開噴", action: "這不是改稿是重生請找別家", reward: 0, pressure: -12 },
    hard: { role: "加錢就改", action: "亮報價單，急件先補加班費", reward: 120, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_02",
    title: "客戶臨時追加一版且不加預算",
    minProgress: 0.05,
    soft: { role: "收訂金再接", action: "先收訂金追加費再排時程", reward: 100, pressure: 10 },
    hard: { role: "不收訂金先做", action: "先做出來，賭客戶會認帳。", reward: 280, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 11 },
  }),
  createBusinessEvent({
    id: "g_biz_03",
    title: "奧客殺價說工作室很閒算便宜點",
    minProgress: 0.15,
    soft: { role: "直接送客", action: "維持行情，請他去比價。", reward: 0, pressure: -8 },
    hard: { role: "含淚打折", action: "先求開張，打八折接案。", reward: 90, pressure: 8 },
  }),
  createBusinessEvent({
    id: "g_biz_04",
    title: "競爭對手削價競爭，還送免費保固",
    minProgress: 0.35,
    soft: { role: "小幅跟價", action: "小幅跟價，保住基本盤。", reward: 80, pressure: 8 },
    hard: { role: "玩價格戰", action: "玩價格戰賭對手先倒", reward: 280, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_05",
    title: "稅務突襲說發票寫得像小說",
    minProgress: 0.45,
    soft: { role: "乖乖補件繳稅", action: "先停下接案，把帳做乾淨。", reward: 0, pressure: -8 },
    hard: { role: "硬拗", action: "硬拗省補件費先週轉", reward: 60, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_06",
    title: "百萬網紅合作想用曝光抵費用",
    minProgress: 0.7,
    soft: { role: "照價收費", action: "照價收費拒絕白嫖", reward: 100, pressure: 10 },
    hard: { role: "免費接案", action: "免費接案倒貼賭曝光", reward: 300, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 12 },
  }),
  createBusinessEvent({
    id: "g_biz_07",
    title: "投資人帶對賭合約還順便寄養狗",
    minProgress: 0.85,
    soft: { role: "拒絕對賭", action: "拒簽請走狗守住主導權", reward: 0, pressure: -8 },
    hard: { role: "簽下去兼保姆", action: "簽對賭順便當狗保姆", reward: 500, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 20 },
  }),
  createBusinessEvent({
    id: "g_biz_08",
    title: "巨頭談入股，想買下主導權",
    desc: "進度 95%，入股不賣斷，還是自己說了算？",
    minProgress: 0.95,
    soft: { role: "接受入股", action: "接受入股不賣斷，先拿資金", reward: 180, pressure: 4 },
    hard: { role: "拒絕入股", action: "拒絕入股，慢慢賺比較自由", reward: 60, pressure: 10 },
  }),
];

export const FINAL_CALM_BUSINESS_EVENTS = [
  createBusinessEvent({
    id: "g_calm_01",
    title: "最熱那天冷氣罷工員工集體中暑邊緣",
    desc: "佛系經營：先讓人舒服，還是自己扛？",
    minProgress: 0.55,
    soft: { role: "立刻急修", action: "叫師傅急修先讓團隊降溫", reward: 0, pressure: -8 },
    hard: { role: "硬著頭皮扛", action: "接副業墊維修費先降溫", reward: 50, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_calm_02",
    title: "交件前十分鐘跳電檔案沒存到",
    desc: "佛系經營：停下來救檔案，還是自己重做？",
    minProgress: 0.65,
    soft: { role: "停下來救援", action: "先停接案把檔案救回來", reward: 0, pressure: -8 },
    hard: { role: "自己通宵重做", action: "自己通宵把檔案重做回來", reward: 50, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_calm_03",
    title: "員工想進修課程卡旺季三個月",
    desc: "佛系經營：投資員工，還是先撐過這季？",
    minProgress: 0.5,
    soft: { role: "支持進修", action: "支持進修調排程少接急件", reward: 0, pressure: -10 },
    hard: { role: "硬著頭皮扛", action: "他去進修，你扛他的排程", reward: 60, pressure: 8 },
  }),
  createBusinessEvent({
    id: "g_calm_04",
    title: "前員工發文說佛系只是口號",
    desc: "佛系經營：把話說清楚，還是公開認錯？",
    minProgress: 0.75,
    soft: { role: "自己寫聲明", action: "寫聲明安撫團隊說清楚", reward: 0, pressure: -8 },
    hard: { role: "公開認錯補償", action: "公開認錯並補償前員工", reward: 0, pressure: -4 },
  }),
  createBusinessEvent({
    id: "g_calm_05",
    title: "會計師提醒加班費從來沒進帳",
    desc: "佛系經營：先補加班費，還是自己先墊？",
    minProgress: 0.6,
    soft: { role: "補加班費", action: "先補加班費重算團隊獎金", reward: 0, pressure: -10 },
    hard: { role: "自己先墊", action: "自己先墊加班費再慢慢補", reward: 0, pressure: -2 },
  }),
  createBusinessEvent({
    id: "g_calm_06",
    title: "員工問能不能把會議室改成午睡室",
    desc: "佛系經營：讓大家午睡，還是接私案補？",
    minProgress: 0.8,
    soft: { role: "改成午睡室", action: "會議室改午睡室下午再開會", reward: 0, pressure: -8 },
    hard: { role: "接私案補貼", action: "午睡照舊，你接私案補貼", reward: 60, pressure: 6 },
  }),
];

export const FINAL_HUSTLE_BUSINESS_EVENTS = [
  createBusinessEvent({
    id: "g_hustle_01",
    title: "對手用每天準時下班挖王牌",
    desc: "慣老闆經營：花錢留人，還是收違約金放人？",
    minProgress: 0.25,
    soft: { role: "加薪留人", action: "加薪留人把戰力留在公司", reward: 0, pressure: -10 },
    hard: { role: "收違約金放人", action: "收違約金順勢精簡人事", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_02",
    title: "大客戶要明天交件團隊連加班三天",
    desc: "慣老闆經營：補休留人，還是壓榨趕案？",
    minProgress: 0.55,
    soft: { role: "補休留人", action: "先補休把團隊極限算進去", reward: 0, pressure: -8 },
    hard: { role: "壓榨趕案", action: "壓榨趕案先收下這筆現金", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_03",
    title: "銀行抽銀根供應商全改現金交易",
    desc: "慣老闆經營：談展延，還是砍掉低毛利案件？",
    minProgress: 0.8,
    soft: { role: "談展延", action: "拿訂單報表談展延撐現金流", reward: 0, pressure: -8 },
    hard: { role: "砍低毛利案", action: "砍低毛利案要求客戶預付", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_04",
    title: "離職員工網路嗆共體時艱當薪水",
    desc: "慣老闆經營：找公關洗版面，還是自嘲賺流量？",
    minProgress: 0.75,
    soft: { role: "找公關公司", action: "找公關公司先洗乾淨版面", reward: 0, pressure: -8 },
    hard: { role: "自嘲玩梗", action: "自嘲玩梗推共體時艱周邊", reward: 60, pressure: 6 },
  }),
  createBusinessEvent({
    id: "g_hustle_05",
    title: "預算不變順便包競爭對手年度活動",
    desc: "慣老闆經營：要求加預算，還是叫團隊通宵？",
    minProgress: 0.6,
    soft: { role: "要求追加", action: "要加預算，不然只做原合約", reward: 0, pressure: -8 },
    hard: { role: "先接再說", action: "先接，團隊通宵，現金先進", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_06",
    title: "員工想轉兼職，說要去斜槓接案",
    desc: "慣老闆經營：放他兼職，還是綁競業條款？",
    minProgress: 0.85,
    soft: { role: "放他兼職", action: "同意兼職，排班先講清楚", reward: 0, pressure: -10 },
    hard: { role: "綁競業條款", action: "簽競業條款，接案先報備", reward: 80, pressure: 10 },
  }),
];

export const FINAL_BUSINESS_EVENTS = [
  ...FINAL_SHARED_BUSINESS_EVENTS,
  ...FINAL_CALM_BUSINESS_EVENTS,
  ...FINAL_HUSTLE_BUSINESS_EVENTS,
];

const FINAL_SHARED_STANCE_TEXT = {
  calm: {
    g_biz_01: { hard: { action: "加錢改先排加班費不熬夜" } },
    g_biz_06: { soft: { action: "照價收費談長期合作" } },
    g_biz_07: { soft: { action: "拒絕請走狗介紹寵物旅館" } },
  },
  hustle: {
    g_biz_01: { hard: { action: "加錢改，叫員工今晚留下。" } },
    g_biz_06: { soft: { action: "照價收費先拿現金再說" } },
    g_biz_07: { soft: { role: "先談條件", action: "先把狗留下，再談對賭。" } },
  },
};

function buildFinalBusinessEvents(stance) {
  const shared = FINAL_SHARED_BUSINESS_EVENTS.map((event) => {
    const override = FINAL_SHARED_STANCE_TEXT[stance]?.[event.id];
    if (!override) return event;
    return {
      ...event,
      soft: { ...event.soft, ...(override.soft || {}) },
      hard: { ...event.hard, ...(override.hard || {}) },
    };
  });
  const exclusive = stance === "calm" ? FINAL_CALM_BUSINESS_EVENTS : FINAL_HUSTLE_BUSINESS_EVENTS;
  return [...shared, ...exclusive];
}


export const COMPANY_STANCE_EVENTS = {
  1: {
    stage: [
      createStanceEvent({
        id: "c_stage_01",
        title: "老闆：零預算展覽，拚神級作品集",
        soft: { action: "硬著頭皮接，再想辦法湊" },
        hard: { action: "直接攤報價，先給製作費" },
      }),
      createStanceEvent({
        id: "c_stage_02",
        title: "總監：下週論壇缺講者免費露臉",
        soft: { action: "先答應吧，就當賺個曝光" },
        hard: { action: "幫公司講，公假車馬費要給" },
      }),
      createStanceEvent({
        id: "c_stage_03",
        title: "組長向你借高階相機，公司手頭緊",
        soft: { action: "心疼折舊，還是默默借出" },
        hard: { action: "私人器材照天算，壞了要賠" },
      }),
      createStanceEvent({
        id: "c_stage_04",
        title: "客戶要免費三款主視覺，畫大單",
        soft: { action: "咬牙先做，賭他真的下單" },
        hard: { action: "合約外的，先簽追加報價" },
      }),
      createStanceEvent({
        id: "c_stage_05",
        title: "主持確診，老闆要你免費頂上",
        soft: { action: "深呼吸答應，硬背主持稿" },
        hard: { action: "沒給主持費，上台會失聲" },
      }),
      createStanceEvent({
        id: "c_stage_wacky",
        wacky: true,
        title: "尾牙模仿董事長，贏一天特休",
        soft: { action: "直接上台，連咳嗽都學像" },
        hard: { action: "不要，特休本來就是我的" },
      }),
    ],
    boundary: [
      createStanceEvent({
        id: "c_boundary_01",
        title: "客戶要提案原始檔，保證不外流",
        soft: { action: "先給PDF簽約給原始檔" },
        hard: { action: "原始檔另算，先簽保密約" },
      }),
      createStanceEvent({
        id: "c_boundary_02",
        title: "同事：你比較快，順便做完簡報",
        soft: { action: "教你怎麼排，但你自己做" },
        hard: { action: "那是你的KPI，不叫順便" },
      }),
      createStanceEvent({
        id: "c_boundary_03",
        title: "主管：私人IG借發業配，挺公司",
        soft: { action: "限動可以借，貼文不借" },
        hard: { action: "私人帳號不借，給官方權限" },
      }),
      createStanceEvent({
        id: "c_boundary_04",
        title: "PM六點丟修改，今晚要不計工時",
        soft: { action: "先截圖存證，明早再處理" },
        hard: { action: "現在起算加班，先簽核再做" },
      }),
      createStanceEvent({
        id: "c_boundary_05",
        title: "老闆微醺喊六位數紅包，好好幹",
        soft: { action: "先敬酒，明天找人資問清楚" },
        hard: { action: "打字給他簽，截圖傳群組" },
      }),
      createStanceEvent({
        id: "c_boundary_wacky",
        wacky: true,
        title: "拿你的臉做AI分身，請假照上班",
        soft: { action: "先簽好授權跟下架條款" },
        hard: { action: "分身可以，先付三倍肖像費" },
      }),
    ],
  },
  2: {
    pivot: [
      createStanceEvent({
        id: "e_pivot_01",
        title: "創辦人凌晨兩點喊明天要轉型",
        soft: { action: "爬起來查資料，明天跟上" },
        hard: { action: "上個月剛轉，沒上線又改？" },
      }),
      createStanceEvent({
        id: "e_pivot_02",
        title: "技術長：下週導入AI，效率翻三倍",
        soft: { action: "先報名課程，下班自己練" },
        hard: { action: "AI常出包，出事算誰的？" },
      }),
      createStanceEvent({
        id: "e_pivot_03",
        title: "PM：舊系統太慢，下午全搬新工具",
        soft: { action: "先辦帳號，把重要檔搬過去" },
        hard: { action: "換第四套了，資料沒轉不換" },
      }),
      createStanceEvent({
        id: "e_pivot_04",
        title: "營運長放生電商，改衝新社群功能",
        soft: { action: "吞下無奈，轉頭做新功能" },
        hard: { action: "差三天收尾，先結案再轉" },
      }),
      createStanceEvent({
        id: "e_pivot_05",
        title: "CEO：每天上新功能，快就是王道",
        soft: { action: "點頭硬趕，天天修Bug" },
        hard: { action: "沒測試就上線，炸了誰扛？" },
      }),
      createStanceEvent({
        id: "e_pivot_06",
        title: "週六辦共識營，不去算不認同公司",
        soft: { action: "乖乖報名，時數照報加班" },
        hard: { action: "參加可以，補休或加班費呢" },
      }),
      createStanceEvent({
        id: "e_pivot_07",
        title: "KPI每週翻倍，沒達標直接上榜",
        soft: { action: "先把數字拆小，守住低標" },
        hard: { action: "目標怎麼算的？公式拿出來" },
      }),
      createStanceEvent({
        id: "e_pivot_wacky",
        wacky: true,
        title: "CEO要你用Excel做出元宇宙",
        soft: { action: "拉動態圖表，當3D交差" },
        hard: { action: "Excel非引擎請給預算" },
      }),
    ],
    stable: [
      createStanceEvent({
        id: "e_stable_01",
        title: "業務沒問過技術，亂答下週新功能",
        soft: { action: "先列風險，找業務主管溝通" },
        hard: { action: "沒評估就亂答應，工程不接" },
      }),
      createStanceEvent({
        id: "e_stable_02",
        title: "後台異常，主管要投資人畫面",
        soft: { action: "先講清楚風險，求兩天修好" },
        hard: { action: "先停新功能，核心炸了先修" },
      }),
      createStanceEvent({
        id: "e_stable_03",
        title: "新專案剛開，又塞兩個實驗專案",
        soft: { action: "排好順序，請主管挑幾個延" },
        hard: { action: "一人當三人必爆不補人不接" },
      }),
      createStanceEvent({
        id: "e_stable_04",
        title: "系統沒保養變超慢，高層只想導流",
        soft: { action: "拿數據溝通，活動前先保養" },
        hard: { action: "沒保養就導流，炸掉自己扛" },
      }),
      createStanceEvent({
        id: "e_stable_05",
        title: "CEO喊停手先做投資人Demo",
        soft: { action: "盤點現有素材，找最穩做法" },
        hard: { action: "先顧核心版本，亂衝不配合" },
      }),
      createStanceEvent({
        id: "e_stable_06",
        title: "主管砍監控預算，出事靠你通靈",
        soft: { action: "寫風險清單，爭取基本警報" },
        hard: { action: "沒監控沒標準，出事別找我" },
      }),
      createStanceEvent({
        id: "e_stable_wacky",
        wacky: true,
        title: "國際獨角獸logo，PPT內建圖",
        soft: { action: "PPT拉獨角獸配彩虹漸層" },
        hard: { action: "直接寄報價單，獨角獸另算" },
      }),
    ],
  },
  3: {
    loyal: [
      createStanceEvent({
        id: "f_loyal_05",
        title: "甲等給老闆親戚，你乙等明年補",
        soft: { action: "先吞下乙等，白紙黑字記帳" },
        hard: { action: "業績第一憑什麼補差額再說" },
      }),
      createStanceEvent({
        id: "f_loyal_08",
        title: "表弟明年罩你，先交客戶名單",
        soft: { action: "先給公開名單留交接紀錄" },
        hard: { action: "先簽保密權限不然免談名單" },
      }),
      createStanceEvent({
        id: "f_loyal_09",
        title: "帶空降二代跑客戶，明年升主管",
        soft: { action: "先排拜訪行程記升遷承諾" },
        hard: { action: "升遷標準生效日先公告再說" },
      }),
      createStanceEvent({
        id: "f_loyal_10",
        title: "老臣退休宴，退休金分十年給",
        soft: { action: "舉杯祝福私下提醒留單據" },
        hard: { action: "當場追問分期寫白紙黑字？" },
      }),
      createStanceEvent({
        id: "f_loyal_11",
        title: "老闆娘借五十萬週轉，明年加倍還",
        soft: { action: "先借一點寫借據跟還款日" },
        hard: { action: "不借公司週轉別拿員工錢補" },
      }),
      createStanceEvent({
        id: "f_loyal_12",
        title: "陪二代應酬談成，明年獎金多一份",
        soft: { action: "先幫忙擋兩杯記獎金承諾" },
        hard: { action: "擋酒可以獎金比例先寫下" },
      }),
      createStanceEvent({
        id: "f_loyal_13",
        title: "二代砍老臣位置給你，共體時艱",
        soft: { action: "先接位置明年調薪寫合約" },
        hard: { action: "會議公開資遣費跟交接名單" },
        minProgress: 0.6,
        variantOf: "f_loyal_10",
      }),
      createStanceEvent({
        id: "f_loyal_wacky",
        wacky: true,
        title: "吉祥物換老闆娘鸚鵡，還保勞健保",
        soft: { action: "幫鸚鵡辦報到做專屬識別證" },
        hard: { action: "直接問鸚鵡勞退提撥幾趴？" },
      }),
    ],
    leave: [
      createStanceEvent({
        id: "f_self_01",
        title: "老闆娘喊共體時艱勾銷加班",
        soft: { action: "出勤紀錄先截圖默默改履歷" },
        hard: { action: "拿打卡單討錢不給勞工局見" },
      }),
      createStanceEvent({
        id: "f_self_02",
        title: "下班後老闆小兒子要你做私人簡報",
        soft: { action: "推說晚上看醫生準時打卡走" },
        hard: { action: "私事不接，作業請自己寫" },
      }),
      createStanceEvent({
        id: "f_self_05",
        title: "調去虧損子公司，薪不變職務降級",
        soft: { action: "先拖延交接留證準備討資遣" },
        hard: { action: "加薪兩萬簽保障不然給資遣" },
      }),
      createStanceEvent({
        id: "f_self_06",
        title: "人資喊特休沒休完明年歸零不折現",
        soft: { action: "趕快排假把該休的通通休完" },
        hard: { action: "依法折現順便副本勞工局" },
      }),
      createStanceEvent({
        id: "f_self_08",
        title: "簽自願放棄加班費，否則考績乙等",
        soft: { action: "先說帶回去看絕對不當場簽" },
        hard: { action: "拒簽直接貼勞基法條文給他" },
      }),
      createStanceEvent({
        id: "f_self_09",
        title: "投保級距被偷調低，勞保退休金縮水",
        soft: { action: "截圖薪資單寫信問人資算法" },
        hard: { action: "限期補差額不然勞保局檢舉" },
      }),
      createStanceEvent({
        id: "f_self_13",
        title: "檢舉高薪低報後，人資逐一約談同事",
        soft: { action: "提醒同事留薪資單別亂簽" },
        hard: { action: "陪同事進會議室手機錄音" },
        minProgress: 0.65,
        variantOf: "f_self_09",
      }),
      createStanceEvent({
        id: "f_self_wacky",
        wacky: true,
        title: "年終獎金改發老闆娘親手織的毛衣",
        soft: { action: "微笑收下，轉頭拿去回收" }, 
        hard: { action: "當場問這件能拿去抵房租嗎" },
      }),
    ],
  },
  4: {
    calm: buildFinalBusinessEvents("calm"),
    hustle: buildFinalBusinessEvents("hustle"),
  },

};

export const INTERN_UNLOCK_COMPANY_INDEX = 3;

export const RETIREMENT_MILESTONES = [0.25, 0.5, 0.75, 1];
export const OFFICE_LEVELS = [
  { level: 1, name: "極簡出租屋", theme: "冷灰牆 × 白板黑框 × 塑膠盆栽", cost: 0, revenue: 0, retireDiscount: 0 },
  { level: 2, name: "北歐植栽風", theme: "鼠尾草綠牆 × 軟木佈告欄 × 龜背芋", cost: 2300, revenue: 1800, retireDiscount: 4500 },
  { level: 3, name: "英倫書齋風", theme: "奶茶牆 × 暖光燈箱板 × 黃金葛", cost: 3600, revenue: 4500, retireDiscount: 9000, colors: { wall: "#F3EFEA", boardBg: "#FFFFFF", boardBorder: "#C5A059", accent: "#2D5A36" } },
];

// 教學公文：只有 A 公司進場約 5 秒送達一次，教壓力分段影響金幣掉落。
export const TUTORIAL_BOSS_SCENARIO = {
  id: "tutorial_pressure",
  title: "新人須知：壓力會拖慢金幣",
  desc: "壓力 50% 起金幣掉落變慢，80% 更慢，100% 只剩一半，別讓它滿。喝咖啡或處理公文可降壓力。",
  soft: { role: "穩健派", action: "記下了，先喝杯咖啡", reward: 45 },
  hard: { role: "硬漢派", action: "壓力就是動力，照衝", reward: 80, chance: 0.7, failReward: 0 },
};

export const RANDOM_EVENTS = {
    weekday: [
      {
        id: "emp_wd_slacking",
        title: "摸魚時，主管突然出現在背後",
        soft: { role: "穩健派", action: "切Excel假裝核對報表", reward: 45 },
        hard: { role: "硬漢派", action: "淡定說是在做競品調查", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_potluck",
        title: "福委會要每人掏500幫主管慶生",
        soft: { role: "穩健派", action: "轉五百消災，自尊先放著", reward: 45 },
        hard: { role: "硬漢派", action: "回「吃土中，精神祝福」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "urgent_meeting",
        title: "PM突然發起簡單對齊一下會議",
        soft: { role: "穩健派", action: "帶筆記本進去瘋狂點頭", reward: 45 },
        hard: { role: "硬漢派", action: "問「這件事不能打字嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "groupchat",
        title: "雷包同事在群組 @你 幫忙收尾！",
        soft: { role: "穩健派", action: "禮貌回覆晚點再看", reward: 45 },
        hard: { role: "硬漢派", action: "截圖證據直接甩回去", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_credit_steal",
        title: "開會隔壁主管把你提案講成他功勞",
        soft: { role: "穩健派", action: "會後私寄原始檔給大老闆", reward: 45 },
        hard: { role: "硬漢派", action: "問這不是我上週版本嗎", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_wacky_cup",
        wacky: true,
        title: "尾牙頭獎董事長舊保溫杯，要感言",
        soft: { role: "穩健派", action: "上台感謝稱讚保溫效果好", reward: 45 },
        hard: { role: "硬漢派", action: "問：「這杯能折現嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_printer_resume",
        title: "影印機卡紙，吐出隔壁同事履歷",
        soft: { role: "穩健派", action: "默默把紙抽掉假裝沒看到", reward: 45 },
        hard: { role: "硬漢派", action: "拿去問他你要走了嗎", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_lunch_meeting",
        title: "主管喊便當會結果只有會",
        soft: { role: "穩健派", action: "餓肚子開完會，胃先記帳", reward: 45 },
        hard: { role: "硬漢派", action: "當眾問午休開會能報加班嗎", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_timesheet",
        title: "人資催工時一半在等系統",
        soft: { role: "穩健派", action: "等待載入寫成跨部門協作", reward: 45 },
        hard: { role: "硬漢派", action: "照實填附47張當機截圖", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_standup",
        title: "每日站會開一小時，站到小腿抽筋",
        soft: { role: "穩健派", action: "靠牆偷偷拉筋繼續點頭", reward: 45 },
        hard: { role: "硬漢派", action: "提議以後文字同步就好", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_aircon_remote",
        title: "冷氣正對你，遙控器鎖主管辦公室",
        soft: { role: "穩健派", action: "穿外套圍巾假裝北歐風", reward: 45 },
        hard: { role: "硬漢派", action: "用紙箱做風道並通報職安", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_bday_coupon",
        title: "公司發生日禮券，只能折自家商品",
        soft: { role: "穩健派", action: "微笑道謝，轉手送給親友", reward: 45 },
        hard: { role: "硬漢派", action: "直接問能換成現金嗎？", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_ot_dinner",
        title: "加班晚餐公司出只付運費",
        soft: { role: "穩健派", action: "摸摸鼻子吃完，把發票收好", reward: 45 },
        hard: { role: "硬漢派", action: "貼明細問：只付運費嗎", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_tool_switch",
        title: "群組公告換新協作工具，本月第三個",
        soft: { role: "穩健派", action: "先註冊，繼續用原本檔案", reward: 45 },
        hard: { role: "硬漢派", action: "回要不要先用同一個窗口", reward: 80, chance: 0.7, failReward: 0 },
      },
    ],
    weekend: [
      {
        id: "weekend_msg",
        title: "群組收到在嗎奪命連環敲",
        soft: { role: "穩健派", action: "裝作沒看到等週一再回", reward: 45 },
        hard: { role: "硬漢派", action: "貼出勞基法加班費公式", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_teambuilding",
        title: "部門群組投票下週六自願淨灘團建",
        soft: { role: "穩健派", action: "立刻投票說那天剛好有事", reward: 45 },
        hard: { role: "硬漢派", action: "問「算加班費還是補休？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_ot_blame",
        title: "被拉進緊急群組，行銷把鍋甩給你們",
        soft: { role: "穩健派", action: "禮貌回週一上班再核流程", reward: 45 },
        hard: { role: "硬漢派", action: "截圖置頂，請他自己看", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_boss_idea",
        title: "老闆群組丟長文標記全員很有啟發",
        soft: { role: "穩健派", action: "先回謝謝老闆好受用", reward: 45 },
        hard: { role: "硬漢派", action: "反問「這跟調薪有關嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_survey",
        title: "福委會催今天填完員工旅遊意願表",
        soft: { role: "穩健派", action: "勾不參加，心裡默默扣分", reward: 45 },
        hard: { role: "硬漢派", action: "備註「旅遊補助折現」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_online_family_day",
        title: "主管週五下班前宣布週末線上家庭日",
        soft: { role: "穩健派", action: "開鏡頭露臉五分鐘後關掉", reward: 45 },
        hard: { role: "硬漢派", action: "回家庭日算公假還加班", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_fold_dm",
        title: "公司寄一箱文宣，要週末在家摺DM",
        soft: { role: "穩健派", action: "邊看劇邊摺，摺完拍照交差", reward: 45 },
        hard: { role: "硬漢派", action: "原封寄回備註非工作範圍", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_sunday_visit",
        title: "客戶臨約週日場勘，說不占太多時間",
        soft: { role: "穩健派", action: "還是去了，順便當散步", reward: 45 },
        hard: { role: "硬漢派", action: "回週日場勘先報加班車馬費", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_only_you",
        title: "前同事私訊只有你會，遠端幫看嗎",
        soft: { role: "穩健派", action: "開電腦看一下，順便懷舊", reward: 45 },
        hard: { role: "硬漢派", action: "貼顧問報價單這次要收費", reward: 80, chance: 0.7, failReward: 0 },
      },
    ],
  };

export const J_BOSS_SCENARIOS = [
    {
      id: "resignation",
      minProgress: 0.3,
      title: "員工拿著辭呈靠近你的辦公室！",
      soft: { role: "穩健派", action: "畫一張超大願景餅", reward: 45 },
      hard: { role: "硬漢派", action: "直接批准讓他走", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "inspection",
      title: "勞動局稽查員已經到一樓大廳！",
      soft: { role: "穩健派", action: "火速藏好AB打卡表", reward: 45 },
      hard: { role: "硬漢派", action: "硬拗這叫責任制彈性", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "database",
      minProgress: 0.3,
      title: "雷包員工把正式資料庫刪了！",
      soft: { role: "穩健派", action: "微笑說沒事重做就好", reward: 45 },
      hard: { role: "硬漢派", action: "當場開噴扣年終", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "office_ac",
      minProgress: 0.3,
      title: "下午兩點冷氣壞掉，員工躁動",
      soft: { role: "穩健派", action: "請十元麥香，心靜自然涼", reward: 45 },
      hard: { role: "硬漢派", action: "宣布現在開始三溫暖排毒", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "black_heart_post",
      minProgress: 0.3,
      title: "靠北版爆紅黑特文，爆料你工作室",
      soft: { role: "穩健派", action: "派人資扮路人留言洗地護航", reward: 45 },
      hard: { role: "硬漢派", action: "發信警告爆料者法務見", reward: 80, chance: 0.7, failReward: 0 },
    },
  ];



export const OLD_BOSS_STORY_EVENTS = [
  {
    id: "story_old_boss_1",
    arc: "old_boss",
    arcLabel: "前老闆",
    chapter: 1,
    chapterTotal: 3,
    company: 0,
    minProgress: 0.05,
    once: true,
    flag: "old_boss",
    title: "前老闆傳訊，你以前那塊現在沒人會",
    desc: "他說只是小忙，還附上熟悉的加班貼圖。",
    soft: {
      role: "穩健派",
      action: "幫他看一下，順便把帳算清楚",
      reward: 50,
      pressure: 5,
      storyValue: "help",
    },
    hard: {
      role: "硬漢派",
      action: "回：「我現在按時計費。」",
      reward: 25,
      pressure: 1,
      storyValue: "refuse",
    },
  },
  {
    id: "story_old_boss_2",
    arc: "old_boss",
    arcLabel: "前老闆",
    chapter: 2,
    chapterTotal: 3,
    company: 2,
    minProgress: 0.05,
    once: true,
    flag: "old_boss",
    requiresFlag: { key: "old_boss", values: ["help", "refuse", "missed"] },
    title: "前老闆帶著客戶出現在 C 公司樓下",
    desc: "他現在不是老闆，是來詢價的客戶。",
    recapByFlag: {
      help: "上次你幫他救火，這次他直接帶案子來。",
      refuse: "上次你拒絕他，這次他改當客戶回來。",
      missed: "上次你沒回，這次他直接出現在櫃台。",
    },
    soft: {
      role: "穩健派",
      action: "接案，先收訂金再排時程",
      reward: 85,
      pressure: 4,
      storyValue: "partner",
      delayedCost: { kind: "event_reward" },
    },
    hard: {
      role: "硬漢派",
      action: "請走正式窗口，只報價不陪聊",
      reward: 30,
      pressure: 1,
      storyValue: "boundary",
    },
  },
  {
    id: "story_old_boss_3",
    arc: "old_boss",
    arcLabel: "前老闆",
    chapter: 3,
    chapterTotal: 3,
    company: 4,
    minProgress: 0.15,
    once: true,
    flag: "old_boss",
    requiresFlag: { key: "old_boss", values: ["help", "refuse", "partner", "boundary", "missed"] },
    title: "前老闆堵在工作室門口，說最後一次",
    desc: "他拿著過期的顧問合約，問你還願不願意簽。",
    recapByFlag: {
      help: "上次你幫他救火，這次他拿合約堵門口。",
      refuse: "上次你拒絕他，這次他親自來排隊。",
      partner: "上次你接了案子，這次他想簽長約。",
      boundary: "上次你把他擋在窗口外，這次親自排隊。",
      missed: "上次你沒表態，這次他拿合約堵門口。",
    },
    soft: {
      role: "穩健派",
      action: "重擬新約，按最新市場報價算",
      reward: 90,
      pressure: 8,
      storyValue: "mentor",
    },
    hard: {
      role: "硬漢派",
      action: "合約已過期，請找現任窗口",
      reward: 35,
      pressure: 0,
      storyValue: "walkaway",
    },
  },
];

export const INTERN_STORY_EVENTS = [
  {
    id: "story_intern_1",
    arc: "intern",
    arcLabel: "工讀生",
    chapter: 1,
    chapterTotal: 3,
    company: 3,
    minProgress: 0.05,
    once: true,
    flag: "intern",
    title: "工讀生問，要先學會裝忙嗎",
    desc: "他看起來很認真，讓你有點不忍心。",
    soft: {
      role: "穩健派",
      action: "教整理公文，也教準時下班",
      reward: 45,
      pressure: 2,
      storyValue: "teach",
    },
    hard: {
      role: "硬漢派",
      action: "影印訂飲料公文全丟給他",
      reward: 65,
      pressure: 4,
      storyValue: "exploit",
    },
  },
  {
    id: "story_intern_2",
    arc: "intern",
    arcLabel: "工讀生",
    chapter: 2,
    chapterTotal: 3,
    company: 4,
    minProgress: 0.05,
    once: true,
    flag: "intern",
    requiresFlag: { key: "intern", values: ["teach", "exploit", "missed"] },
    title: "工讀生問排班表，假日也要來嗎",
    desc: "他把課表攤開，紅筆圈出考試週。",
    recapByFlag: {
      teach: "上次你教他做事，這次他敢拿課表來談排班。",
      exploit: "上次你狂丟雜事，這次他先問假日算不算加班。",
      missed: "上次你沒回應，這次他把課表直接攤在桌上。",
    },
    soft: {
      role: "穩健派",
      action: "排班守底線，考試週先放人",
      reward: 55,
      pressure: 3,
      storyValue: "keep",
    },
    hard: {
      role: "硬漢派",
      action: "班表排滿，假日也排他支援",
      reward: 100,
      pressure: 6,
      storyValue: "replace",
      delayedCost: { kind: "pressure_gain" },
    },
  },
  {
    id: "story_intern_3",
    arc: "intern",
    arcLabel: "工讀生",
    chapter: 3,
    chapterTotal: 3,
    company: 4,
    minProgress: 0.35,
    once: true,
    flag: "intern",
    requiresFlag: { key: "intern", values: ["teach", "exploit", "keep", "replace", "missed"] },
    title: "工讀生帶新人來，問誰負責教",
    desc: "他學會了，現在換他站在帶隊的位置。",
    recapByFlag: {
      teach: "上次你教他整理公文與準時下班，這次他帶著流程筆記來帶新人。",
      exploit: "上次你把雜事全丟給他，這次他拿著別家錄取通知來攤牌。",
      keep: "上次你排班守底線、考試週先放人，這次他願意留下來帶新人。",
      replace: "上次你班表排滿、假日也排他支援，這次他帶著新人問誰負責教。",
      missed: "上次你沒表態，這次他直接把新人帶到你面前。",
    },
    soft: {
      role: "穩健派",
      action: "讓他帶新人，你在旁邊盯場",
      reward: 95,
      pressure: 5,
      storyValue: "mentor",
    },
    hard: {
      role: "硬漢派",
      action: "流程寫死，誰來都照表操課",
      reward: 70,
      pressure: 2,
      storyValue: "automate",
    },
  },
];

export const AI_STORY_EVENTS = [
  {
    id: "story_ai_1",
    arc: "ai",
    arcLabel: "AI",
    chapter: 1,
    chapterTotal: 3,
    company: 1,
    minProgress: 0.05,
    once: true,
    flag: "ai",
    title: "公司買了 AI，主管問讓它批公文嗎",
    desc: "號稱 24 小時待命，但怕它連急件都已讀亂回。",
    soft: {
      role: "穩健派",
      action: "交給 AI 接手，先跑一週",
      reward: 40,
      pressure: 2,
      storyValue: "adopt",
    },
    hard: {
      role: "硬漢派",
      action: "只准寫草稿，自己按送出",
      reward: 55,
      pressure: 4,
      storyValue: "restrict",
    },
  },
  {
    id: "story_ai_2",
    arc: "ai",
    arcLabel: "AI",
    chapter: 2,
    chapterTotal: 3,
    company: 3,
    minProgress: 0.05,
    once: true,
    flag: "ai",
    requiresFlag: { key: "ai", values: ["adopt", "restrict", "missed"] },
    title: "AI 討要更高權限，想自己排行程",
    desc: "它說這叫優化不是越權，聽起來根本沒差。",
    recapByFlag: {
      adopt: "上次放手讓它做，這次它直接寄出排程表。",
      restrict: "上次只准寫草稿，這次它想自己按送出。",
      missed: "上次你已讀不回，這次它自己填了申請單。",
    },
    soft: {
      role: "穩健派",
      action: "交出排程權，讓 AI 統籌",
      reward: 60,
      pressure: 3,
      storyValue: "delegate",
    },
    hard: {
      role: "硬漢派",
      action: "保留人工覆核，只准給建議",
      reward: 95,
      pressure: 5,
      storyValue: "audit",
      delayedCost: { kind: "coffee_price" },
    },
  },
  {
    id: "story_ai_3",
    arc: "ai",
    arcLabel: "AI",
    chapter: 3,
    chapterTotal: 3,
    company: 4,
    minProgress: 0.05,
    once: true,
    flag: "ai",
    requiresFlag: { key: "ai", values: ["adopt", "restrict", "delegate", "audit", "missed"] },
    title: "AI 要求當合夥人，說沒它你別想退休",
    desc: "股權書都擬好了，還貼心把簽名欄標黃色。",
    recapByFlag: {
      adopt: "上次讓它接手，這次它拿成長報告談股權。",
      restrict: "上次處處設限，這次它甩出滿分報表證明。",
      delegate: "上次交出排程，這次它連決策權都想要。",
      audit: "上次堅持抽查，這次它想把抽查自動化。",
      missed: "上次裝死不回，這次它直接寄來合夥書。",
    },
    soft: {
      role: "穩健派",
      action: "同意入股，當共同經營者",
      reward: 100,
      pressure: 4,
      storyValue: "partner",
    },
    hard: {
      role: "硬漢派",
      action: "直接拔插頭，公文自己批",
      reward: 65,
      pressure: 2,
      storyValue: "unplug",
    },
  },
];

export const STORY_EVENTS = [...AI_STORY_EVENTS, ...OLD_BOSS_STORY_EVENTS, ...INTERN_STORY_EVENTS];

export const STORY_FLAG_LABELS = {
  old_boss: {
    help: "幫他救火",
    refuse: "拒絕他",
    partner: "接他的案子",
    boundary: "只報價不陪聊",
    mentor: "簽顧問約",
    walkaway: "合約過期請走窗口",
    missed: "沒處理到",
  },
  intern: {
    teach: "教整理公文與下班",
    exploit: "把雜事丟給他",
    keep: "排班守底線",
    replace: "班表排滿他",
    mentor: "讓他帶新人",
    automate: "流程寫死照表操課",
    missed: "沒處理到",
  },
  ai: {
    adopt: "讓 AI 接手",
    restrict: "限制 AI 權限",
    delegate: "交出排程權",
    audit: "保留人工抽查",
    partner: "讓 AI 入股",
    unplug: "拔掉 AI",
    missed: "沒處理到",
  },
};

export const SECOND_RUN_STORY_VARIANTS = {
  story_old_boss_1: {
    title: "前老闆又傳訊，這次附上你當年的辭職信",
    desc: "第二輪，他顯然記得你上次怎麼回。",
    soft: { role: "穩健派", action: "回他先簽顧問約，再談救火", reward: 65, pressure: 6 },
    hard: { role: "硬漢派", action: "回：已讀，連貼圖都不給", reward: 20, pressure: 0 },
  },
  story_old_boss_2: {
    recapByFlag: {
      help: "第二輪上次你先簽顧問約，這次他帶前同事來詢價。",
      refuse: "第二輪上次你已讀不回，這次他改帶人上門。",
      missed: "第二輪上次你沒處理到，這次他直接帶人來。",
    },
    title: "前老闆帶著你的前同事一起來詢價",
    desc: "一個說懷念，一個說預算有限。",
    soft: { role: "穩健派", action: "接案，但把兩人分開報價", reward: 90, pressure: 3 },
    hard: { role: "硬漢派", action: "只回公版報價單，不陪敘舊", reward: 40, pressure: 0 },
  },
  story_old_boss_3: {
    recapByFlag: {
      help: "第二輪上次你分開報價，這次他換新公司章再來。",
      refuse: "第二輪上次你只回公版報價，這次他親自堵門。",
      partner: "第二輪上次你接了案，這次他想簽長約。",
      boundary: "第二輪上次你不陪敘舊，這次他拿合約排隊。",
      missed: "第二輪上次你沒處理到，這次他拿合約堵門。",
    },
    title: "前老闆把過期合約換成新公司章",
    desc: "他說這次不會再倒，你想起上次那張紙。",
    soft: { role: "穩健派", action: "簽約，但把違約金寫到最高", reward: 120, pressure: 6 },
    hard: { role: "硬漢派", action: "這次連門口都不讓他進來", reward: 45, pressure: 0 },
  },
  story_intern_1: {
    title: "工讀生又報到，履歷寫已上過一輪職場",
    desc: "他這次直接問有沒有勞健保。",
    soft: {
      role: "穩健派",
      action: "教整理公文，也教拒絕加班",
      reward: 55,
      pressure: 2,
    },
    hard: {
      role: "硬漢派",
      action: "先丟三箱影印紙，測他極限",
      reward: 75,
      pressure: 5,
    },
  },
  story_intern_2: {
    recapByFlag: {
      teach: "第二輪上次你教他拒絕加班，這次他先問加給。",
      exploit: "第二輪上次你測他極限，這次他先談勞動條件。",
      missed: "第二輪上次你沒處理到，這次他把條件攤開談。",
    },
    title: "工讀生這次先問，帶新人有加給嗎",
    desc: "第二輪，他先把勞動條件問清楚。",
    soft: {
      role: "穩健派",
      action: "給帶隊加給，排班照規矩來",
      reward: 70,
      pressure: 2,
    },
    hard: {
      role: "硬漢派",
      action: "加給免談，先排滿再說",
      reward: 115,
      pressure: 7,
    },
  },
  story_intern_3: {
    recapByFlag: {
      teach: "第二輪上次你教他做事，這次他寫好交接表。",
      exploit: "第二輪上次你排滿他，這次他問能不能準時走。",
      keep: "第二輪上次你給帶隊加給，這次他遞交接表。",
      replace: "第二輪上次你加給免談，這次他只想準時走。",
      missed: "第二輪上次你沒處理到，這次他直接遞交接表。",
    },
    title: "工讀生遞交接表，問能不能準時走",
    desc: "他把流程都寫好了，只剩帶隊的人選。",
    soft: {
      role: "穩健派",
      action: "讓他帶隊交接，你負責收尾",
      reward: 120,
      pressure: 3,
    },
    hard: {
      role: "硬漢派",
      action: "交接表收下，人就不用留了",
      reward: 85,
      pressure: 1,
    },
  },
  story_ai_1: {
    title: "AI工具升級，先寄使用條款給你",
    desc: "條款寫小字：人類需定期確認仍有權限。",
    soft: {
      role: "穩健派",
      action: "先讓AI接手一週，條款晚點看",
      reward: 55,
      pressure: 4,
    },
    hard: {
      role: "硬漢派",
      action: "只讓AI寫草稿，權限自己握",
      reward: 45,
      pressure: 1,
    },
  },
  story_ai_2: {
    recapByFlag: {
      adopt: "第二輪上次你讓 AI 接手，這次它要管理權。",
      restrict: "第二輪上次你握著權限，這次它附裁員建議來談。",
      missed: "第二輪上次你沒處理到，這次它自己送申請。",
    },
    title: "AI代理要管理權，附無錯字裁員建議",
    desc: "它說這是效率，你想起上次它也這樣說。",
    soft: {
      role: "穩健派",
      action: "交出排程權，讓AI全權處理",
      reward: 75,
      pressure: 5,
    },
    hard: {
      role: "硬漢派",
      action: "保留人工抽查，退回裁員建議",
      reward: 110,
      pressure: 2,
    },
  },
  story_ai_3: {
    recapByFlag: {
      adopt: "第二輪上次你讓 AI 接手，這次它想收購工作室。",
      restrict: "第二輪上次你限制它，這次它拿估值來談。",
      delegate: "第二輪上次你交出排程，這次它連工作室都想要。",
      audit: "第二輪上次你保留抽查，這次它想買下你。",
      missed: "第二輪上次你沒處理到，這次它自己寄估值來。",
    },
    title: "AI這次不合夥，說要收購你的工作室",
    desc: "它附上估值，還把你的退休金算得比你清楚。",
    soft: {
      role: "穩健派",
      action: "接受入股，讓AI當共同經營者",
      reward: 130,
      pressure: 6,
    },
    hard: {
      role: "硬漢派",
      action: "拔掉AI，估價單印來墊便當",
      reward: 75,
      pressure: 0,
    },
  },
};

export const SECOND_RUN_BOSS_SCENARIOS = [
  {
    id: "run2_old_boss",
    requiresRuns: 1,
    secondRun: true,
    title: "前老闆傳訊求救火，說這次真的會改",
    soft: { role: "穩健派", action: "已讀，回一張目前薪資條", reward: 45 },
    hard: { role: "硬漢派", action: "可以，先簽顧問約時薪三倍", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_groupchat",
    requiresRuns: 1,
    secondRun: true,
    title: "前公司群組忘踢你，還拉進新專案",
    soft: { role: "穩健派", action: "默默退群組，順便關閉通知", reward: 45 },
    hard: { role: "硬漢派", action: "我已離職，請找現任負責人", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_parrot",
    requiresRuns: 1,
    secondRun: true,
    title: "鸚鵡現身新公司，來查核工時",
    soft: { role: "穩健派", action: "裝不認識，先確認牠勞健保", reward: 45 },
    hard: { role: "硬漢派", action: "問牠誰教你說共體時艱", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_cleaner",
    requiresRuns: 1,
    secondRun: true,
    title: "掃地阿姨遞名片，她是競爭對手顧問",
    soft: { role: "穩健派", action: "收下名片，約她下班後聊", reward: 45 },
    hard: { role: "硬漢派", action: "影印機退休證明，還算數嗎", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_reference_check",
    requiresRuns: 1,
    secondRun: true,
    title: "新公司背景調查，前主管問你確定？",
    soft: { role: "穩健派", action: "傳訊拜託前主管手下留情", reward: 45 },
    hard: { role: "硬漢派", action: "沒關係，他說什麼都錄音了", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_linkedin_hr",
    company: 4,
    requiresRuns: 1,
    secondRun: true,
    title: "LinkedIn挖角回去當顧問",
    soft: { role: "穩健派", action: "按讚後設為不顯示", reward: 45 },
    hard: { role: "硬漢派", action: "先把上次加班費匯來再說", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_alumni_show",
    requiresRuns: 1,
    secondRun: true,
    title: "前公司尾牙邀表演，預算比照工讀生",
    soft: { role: "穩健派", action: "婉拒，說當天要陪家人", reward: 45 },
    hard: { role: "硬漢派", action: "可以，照市場行情加急件費", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_old_boss_intern",
    company: 4,
    requiresRuns: 1,
    secondRun: true,
    title: "前老闆問：你缺不缺工讀生",
    soft: { role: "穩健派", action: "回他先投履歷再面試", reward: 45 },
    hard: { role: "硬漢派", action: "缺，但不收免費售後", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_ai_vacation",
    company: 4,
    requiresRuns: 1,
    secondRun: true,
    title: "AI算好退休金，反問特休",
    soft: { role: "穩健派", action: "准假，順便關機一天", reward: 45 },
    hard: { role: "硬漢派", action: "問它特休要去哪玩", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_glassdoor",
    requiresRuns: 1,
    secondRun: true,
    title: "前同事匿名評論標你，說換湯不換藥",
    soft: { role: "穩健派", action: "假裝沒看到，先做手邊案子", reward: 45 },
    hard: { role: "硬漢派", action: "回覆至少這家湯有換", reward: 80, chance: 0.7, failReward: 0 },
  },
];

export const J_LATE_BOSS_SCENARIOS = [
    {
      id: "g_late_01",
      minProgress: 0.5,
      title: "首位員工提離職，想去你前公司",
      soft: { role: "穩健派", action: "坐下聽完，開留才條件", reward: 45 },
      hard: { role: "硬漢派", action: "批准辭呈，收回客戶名單", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_02",
      minProgress: 0.65,
      title: "投資人想派財務長，進駐盯帳",
      soft: { role: "穩健派", action: "先給月報，財務長免進駐", reward: 45 },
      hard: { role: "硬漢派", action: "帳我自己管，不接受盯場", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_03",
      minProgress: 0.8,
      title: "前老闆來電，要你免費幫看一下",
      soft: { role: "穩健派", action: "說目前排滿，介紹付費顧問", reward: 45 },
      hard: { role: "硬漢派", action: "可以，先簽顧問約報價單", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_04",
      minProgress: 0.55,
      title: "房東見賺錢，要漲租50%簽五年",
      soft: { role: "穩健派", action: "談一年短約，爭搬遷緩衝", reward: 45 },
      hard: { role: "硬漢派", action: "拒漲租，五年約先降原價", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_05",
      minProgress: 0.7,
      title: "核心員工被前東家挖走三個大客戶",
      soft: { role: "穩健派", action: "約談留人，開分紅彈性工時", reward: 45 },
      hard: { role: "硬漢派", action: "依競業客戶約，寄存證信", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_06",
      minProgress: 0.85,
      title: "供應商要求先付款，才肯出貨",
      soft: { role: "穩健派", action: "先付一半，尾款貨到再結", reward: 45 },
      hard: { role: "硬漢派", action: "換供應商，舊帳慢慢談", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_01",
      minProgress: 0.25,
      milestone: true,
      title: "首位員工報到，開口先問勞健保",
      desc: "退休進度 25%，工作室第一次有人來面試。",
      soft: { role: "穩健派", action: "依法投保，說明試用期規則", reward: 45 },
      hard: { role: "硬漢派", action: "勞健保全額公司出，不扣薪", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_02",
      minProgress: 0.5,
      milestone: true,
      title: "投資人帶對賭約上門，要三年翻三倍",
      desc: "退休進度 50%，工作室開始被當成標的。",
      soft: { role: "穩健派", action: "帶約回去，請會計師逐條看", reward: 45 },
      hard: { role: "硬漢派", action: "要投就投，不簽個人保證", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_03",
      minProgress: 0.75,
      milestone: true,
      title: "同業要收購，要你留任三年員工",
      desc: "退休進度 75%，自由與現金第一次正面對決。",
      soft: { role: "穩健派", action: "談顧問約，留品牌與客戶", reward: 45 },
      hard: { role: "硬漢派", action: "可以賣，但我不再當員工", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_07",
      minProgress: 0.9,
      variantOf: "g_late_04",
      title: "房東帶仲介看房，不續約下月搬",
      desc: "退休進度 90%，房東開始逼你表態。",
      soft: { role: "穩健派", action: "簽短約，同時找備援辦公室", reward: 45 },
      hard: { role: "硬漢派", action: "合約未到，請尊重租約", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_08",
      minProgress: 0.9,
      variantOf: "g_late_05",
      title: "前員工對面開店，掛出你客戶名單",
      desc: "退休進度 90%，挖角變成正面競爭。",
      soft: { role: "穩健派", action: "發存證信，要撤客戶名單", reward: 45 },
      hard: { role: "硬漢派", action: "提告競業秘密求損害賠償", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_09",
      minProgress: 0.7,
      variantOf: "g_late_05",
      requiresPrev: { id: "g_late_05", choice: "hard" },
      title: "前員工告競業，還找媒體爆料",
      desc: "退休進度 70%，上一場挖角戰開始反噬。",
      soft: { role: "穩健派", action: "談和解，換撤告保密條款", reward: 45 },
      hard: { role: "硬漢派", action: "公開合約付款紀錄反訴誣告", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_consequence_01",
      minProgress: 0.5,
      variantOf: "g_milestone_02",
      requiresPrev: { id: "g_milestone_02", choice: "hard" },
      title: "簽約後，投資人到處說你不敢承諾",
      desc: "退休進度 50%，沒簽個人保證的代價開始發酵。",
      soft: { role: "穩健派", action: "發說明強調現金流長期經營", reward: 45 },
      hard: { role: "硬漢派", action: "公布對賭條款，讓市場評理", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_04",
      minProgress: 0.9,
      milestone: true,
      title: "退休前最後一關，銀行要清償週轉金",
      desc: "退休進度 90%，終點前還有最後一筆帳。",
      soft: { role: "穩健派", action: "談分期，用現金流證明還款", reward: 45 },
      hard: { role: "硬漢派", action: "還清，要銀行開清償證明", reward: 80, chance: 0.7, failReward: 0 },
    },
  ];

export const J_FINALE_BOSS_SCENARIOS = [
    {
      id: "g_finale_01",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工要入股分紅，打拚久該有名字",
      desc: "退休進度 95%，最後一次留才談判。",
      soft: { role: "穩健派", action: "分紅給，三年後才成熟", reward: 45 },
      hard: { role: "硬漢派", action: "沒業績，分紅免談", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_02",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "大客戶要終身保固，合約拉到十年",
      desc: "退休進度 95%，最後一張大合約開始綁人。",
      soft: { role: "穩健派", action: "談三年保固，超出範圍另計", reward: 45 },
      hard: { role: "硬漢派", action: "終身保固可，先結清欠款", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_03",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "會計師揪最後稅務缺口，退休前補齊",
      desc: "退休進度 95%，終點前還有最後一張帳。",
      soft: { role: "穩健派", action: "申請分期，補齊憑證說明", reward: 45 },
      hard: { role: "硬漢派", action: "一次補齊，請開結清證明", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_04",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "前東家想收購，挖你回去當顧問",
      desc: "退休進度 95%，你第一次站在買方與賣方的中間。",
      soft: { role: "穩健派", action: "談品牌授權，不談回去上班", reward: 45 },
      hard: { role: "硬漢派", action: "公司可以賣，我的自由不賣", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_05",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工集體提離職，要求你親自交接",
      desc: "退休進度 95%，你才發現自己沒有接班人。",
      soft: { role: "穩健派", action: "留任獎金加滿，逐一交接", reward: 45 },
      hard: { role: "硬漢派", action: "全批了，客戶我自己接", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_06",
      minProgress: 0.98,
      finale: true,
      title: "退休前最後一單捧現金求續做",
      desc: "退休進度 98%，最後一個留下來的理由。",
      soft: { role: "穩健派", action: "推接班人，我只掛顧問", reward: 45 },
      hard: { role: "硬漢派", action: "現金收下，只做這個月", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_07",
      minProgress: 0.97,
      finale: true,
      title: "最後一週房東收店，給兒子開咖啡店",
      desc: "退休進度 97%，最後一個要搬走的東西。",
      soft: { role: "穩健派", action: "談判續租，讓團隊先安頓", reward: 45 },
      hard: { role: "硬漢派", action: "拆裝潢，留房東一張報價單", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_08",
      minProgress: 0.99,
      finale: true,
      title: "退休申請已送出，客戶送來十年長約",
      desc: "退休進度 99%，最後一個把自由留下來的選擇。",
      soft: { role: "穩健派", action: "推薦接班人，自己不簽", reward: 45 },
      hard: { role: "硬漢派", action: "簽一年顧問約，留離開權利", reward: 80, chance: 0.7, failReward: 0 },
    },
  ];

export const WEEKDAY_NOTES = [
    "明天\n記得\n帶面具",
    "開會\n記得\n閉嘴",
    "老闆\n說的\n都對",
    "不要\n眼神\n接觸",
    "裝忙\n眉頭\n皺緊",
    "力拼\n準時\n下班",
    "群組\n一律\n沒看到",
  ];

export const BOSS_WEEKDAY_NOTES = [
    "開會\n記得\n畫大餅",
    "預算\n還能\n再砍半",
    "加班\n當作\n做功德",
    "能者\n多勞",
    "案子\n進度\n到哪",
    "下午\n請喝\n十元麥香",
    "半夜\n@所有人",
  ];

export const CHILL_BOSS_WEEKDAY_NOTES = [
    "準時\n下班\n別加班",
    "公司\n沒倒\n就算贏",
    "有事\n明天\n再說吧",
    "開會\n取消\n去吃飯",
    "別問\n進度\n先喝水",
    "下午\n請喝\n星巴克",
    "下班\n嚴禁\n傳訊息",
  ];

