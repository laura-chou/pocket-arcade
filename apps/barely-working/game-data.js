// Static content and balance data for Barely Working.
export const COMPANY_INCOME_PACE_MULTIPLIERS = [2, 2.55, 3.2, 4.44, 1.67];
export const FINAL_COMPANY_INCOME_MULTIPLIER = 14.8;
export const FINAL_COMPANY_STANCE_INCOME_MULTIPLIERS = { calm: 14.8, hustle: 12.4 };
export const STARTING_CAPITAL_CAP = 6900;
export const FINAL_VISITOR_INCOME_MULTIPLIER = 2;
export const FINAL_SKY_INCOME_MULTIPLIER = 0.85;
export const FINAL_BOSS_INCOME_MULTIPLIER = 0.92;
export const BOSS_FAIL_COST_PERCENT = 0.05;
export const BOSS_FAIL_COST_CAP = 4500;
export const WORKDAY_START_MINUTES = 8 * 60;
export const WORKDAY_END_MINUTES = 23 * 60;
export const WORKDAY_WINDOWS = [
  {
    id: "morning",
    start: 8 * 60,
    end: 10 * 60,
    label: "開工紅利",
    minMinutes: 0.5,
    maxMinutes: 4,
    signText: "開工紅利，先裝忙再說。",
  },
  {
    id: "evening",
    start: 20 * 60,
    end: 23 * 60,
    label: "收工衝刺",
    minMinutes: 0.75,
    maxMinutes: 72,
    signText: "再撐一下，收工加成來了。",
  },
];
export const NON_FINAL_INTERVAL_SPEED_MULTIPLIER = 2.5;
export const NON_FINAL_BOSS_INTERVAL_SPEED_MULTIPLIER = 1.5;
export const COMPANY_TIME_MULTIPLIERS = [
  { morning: 1.1, evening: 1.2 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
];
export const COMPANY_ESTIMATED_MINUTES = [3.5, 3.5, 4.5, 5, 13.5];
export const FINAL_STRETCH_PROGRESS = 0.95;
export const FINAL_STRETCH_BOSS_DELAY_MULTIPLIER = 0.85;
export const BOSS_MIN_MS = 45000;
export const BOSS_MAX_MS = 60000;
export const BOSS_WINDOW_MS = 10000;
export const FIRST_BOSS_WINDOW_MS = 12000;
export const BOSS_IDLE_GRACE_MS = 20000;
export const BOSS_PRESSURE_MAX = 100;
export const PRESSURE_HIGH_THRESHOLD = 80;
export const PRESSURE_HIGH_INCOME_MULTIPLIER = 0.88;
export const PRESSURE_HIGH_CUSTOMER_DELAY_MULTIPLIER = 1.25;
export const BOSS_PRESSURE_RELIEF = 20;
export const BOSS_HARD_SUCCESS_EXTRA_RELIEF = 10;
export const BOSS_DODGE_RELIEF = 10;
export const BOSS_TIMEOUT_PRESSURE = 5;
export const COFFEE_COOLDOWN_MS = 8000;
export const SKY_BASE_REWARD = 7;
export const FINAL_SKY_BASE_REWARD = 10;
export const BOSS_PRESSURE_PER_CUSTOMER = 6;
export const BOSS_PRESSURE_PER_SKY = 5;
export const BOSS_PRESSURE_PER_COFFEE = 32;
export const COFFEE_RELIEF_PER_COMPANY = 4;
export const FINAL_COFFEE_PRESSURE_RELIEF = 26;
export const FINAL_BOSS_PRESSURE_PER_CUSTOMER = 8;
export const FINAL_BOSS_PRESSURE_PER_SKY = 4;
export const FINAL_EVENT_SOFT_PRESSURE = -8;
export const FINAL_EVENT_HARD_PRESSURE = 10;
export const FINAL_EVENT_TIMEOUT_PRESSURE = 5;
export const PUBLIC_REST_PRESSURE_THRESHOLD = 60;
export const PUBLIC_REST_PRESSURE_RELIEF = 30;
export const PUBLIC_REST_INCOME_MULTIPLIER = 0.9;
export const VISITOR_STAY_MS = 3000;
export const VISITOR_MIN = 5000;
export const VISITOR_MAX = 8000;
export const SKY_MIN_MS = 7000;
export const SKY_MAX_MS = 12000;
export const MAX_COINS = 15;
export const MAX_SKY = 2;
export const COMPANY_UNLOCK_RESIGNS = 4;
export const RETIRE_THRESHOLD = 150000;

export const COMPANY_DRINKS = [
  { id: "instant-coffee", name: "即溶咖啡", cost: 10, icon: "instant-coffee.svg", tone: "#92400e", quote: "只要有咖啡因，口感只是細節。" },
  { id: "convenience-americano", name: "超商大冰美", cost: 20, icon: "convenience-americano.svg", tone: "#78350f", quote: "這杯下去，今晚的肝就交給公司了。" },
  { id: "convenience-latte", name: "超商大冰拿", cost: 35, icon: "convenience-latte.svg", tone: "#a16207", quote: "加了奶，是給靈魂最後的溫柔。" },
  { id: "cold-brew", name: "冷萃咖啡", cost: 70, icon: "cold-brew.svg", tone: "#1d4ed8", quote: "加班也要優雅，用時間換取清醒。" },
  { id: "pour-over", name: "手沖單品", cost: 300, icon: "pour-over.svg", tone: "#7c2d12", quote: "沖煮的三分鐘裡，辦公室我說了算。" },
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

export const GENERAL_COIN_WEIGHTS = [95, 5, 0];
export const HOME_COIN_WEIGHTS = [90, 10, 0];
export const FINAL_GENERAL_COIN_WEIGHTS = [70, 25, 5];
export const FINAL_HOME_COIN_WEIGHTS = [0, 55, 45];
  COLLEAGUES.forEach((customer) => {
    customer.coinWeights = [...GENERAL_COIN_WEIGHTS];
    customer.homeCoinWeights = [...HOME_COIN_WEIGHTS];
  });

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

export const COMPANY_RULES = {
  1: {
    label: "年輕人的舞台",
    desc: "配合公司，雷包與日常收入較高，突襲較少。",
    customerIncomeMultiplier: 1.15,
    skyIncomeMultiplier: 1.15,
    bossIntervalScale: 1.2,
    bossIncomeMultiplier: 0.9,
    pressureGainMultiplier: 0.9,
  },
  2: {
    label: "擁抱變化",
    desc: "站穩腳步，雷包與日常收入較高，突襲較少。",
    customerIncomeMultiplier: 1.15,
    skyIncomeMultiplier: 1.15,
    bossIntervalScale: 1.2,
    bossIncomeMultiplier: 0.9,
    pressureGainMultiplier: 0.9,
  },
  3: {
    label: "明年一定調薪",
    desc: "相信明年，雷包與日常收入較高，突襲較少，咖啡降壓更強。",
    customerIncomeMultiplier: 1.15,
    skyIncomeMultiplier: 1.15,
    bossIntervalScale: 1.2,
    bossIncomeMultiplier: 0.9,
    pressureGainMultiplier: 0.9,
    coffeePressureMultiplier: 1.3,
  },
  4: {
    label: "工作室經營方向",
    desc: "你要當哪種老闆？這會影響顧客、收入、壓力與突發事件。",
  },
};

export const COMPANY_STANCE_OPTIONS = {
  1: {
    label: "年輕人的舞台",
    desc: "有舞台、沒預算。你可以配合公司拿穩定收入，也可以拒絕畫餅、換取更高的突襲報酬。",
    options: [
      {
        id: "stage",
        title: "接受舞台",
        desc: "配合公司，雷包與日常收入較高，突襲較少。",
        effects: {
          customerIncomeMultiplier: 1.15,
          skyIncomeMultiplier: 1.15,
          bossIntervalScale: 1.2,
          bossIncomeMultiplier: 0.9,
          pressureGainMultiplier: 0.9,
        },
      },
      {
        id: "boundary",
        title: "拒絕畫餅",
        desc: "守住界線，日常收入較低，但突襲更多、突襲報酬更高。",
        effects: {
          customerIncomeMultiplier: 0.9,
          skyIncomeMultiplier: 0.9,
          bossIntervalScale: 0.85,
          bossIncomeMultiplier: 1.2,
          pressureGainMultiplier: 1.1,
        },
      },
    ],
  },
  2: {
    label: "擁抱變化",
    desc: "唯一不變的就是明天全部重來。你要跟著衝，還是站穩腳步？",
    options: [
      {
        id: "pivot",
        title: "擁抱變化",
        desc: "日常收入較低，但雷包來得更快、突襲更多、突襲報酬更高。",
        effects: {
          customerSpeedMultiplier: 1.15,
          customerIncomeMultiplier: 0.9,
          skyIncomeMultiplier: 0.9,
          bossIntervalScale: 0.85,
          bossIncomeMultiplier: 1.2,
          pressureGainMultiplier: 1.1,
        },
      },
      {
        id: "stable",
        title: "站穩腳步",
        desc: "站穩腳步，雷包與日常收入較高，突襲較少。",
        effects: {
          customerIncomeMultiplier: 1.15,
          skyIncomeMultiplier: 1.15,
          bossIntervalScale: 1.2,
          bossIncomeMultiplier: 0.9,
          pressureGainMultiplier: 0.9,
        },
      },
    ],
  },
  3: {
    label: "明年一定調薪",
    desc: "今年先共體時艱。咖啡降壓多寡，就看你信不信明年。",
    options: [
      {
        id: "loyal",
        title: "相信明年",
        desc: "相信明年，雷包與日常收入較高，突襲較少，咖啡降壓更強。",
        effects: {
          customerIncomeMultiplier: 1.15,
          skyIncomeMultiplier: 1.15,
          bossIntervalScale: 1.2,
          bossIncomeMultiplier: 0.9,
          pressureGainMultiplier: 0.9,
          coffeePressureMultiplier: 1.3,
        },
      },
      {
        id: "leave",
        title: "先顧自己",
        desc: "先顧自己，日常收入較低，但突襲更多、突襲報酬更高。",
        effects: {
          customerIncomeMultiplier: 0.9,
          skyIncomeMultiplier: 0.9,
          bossIntervalScale: 0.85,
          bossIncomeMultiplier: 1.2,
          pressureGainMultiplier: 1.1,
          coffeePressureMultiplier: 0.95,
        },
      },
    ],
  },
  4: {
    label: "工作室經營方向",
    desc: "你終於當上老闆。要當佛系老闆，還是慣老闆？這會影響員工、日常事件、收入、壓力與商戰事件。",
    options: [
      {
        id: "calm",
        title: "佛系老闆",
        kpi: "KPI：有呼吸就好",
        motto: "工作不是生活",
        desc: "員工慢一點、日常事件少一點、收入少一點，但壓力累積低，商戰事件也比較少。",
        effects: {
          customerSpeedMultiplier: 0.9,
          customerIncomeMultiplier: 0.9,
          skyIntervalScale: 1.2,
          skyIncomeMultiplier: 0.9,
          pressureGainMultiplier: 0.8,
          bossIntervalScale: 1.2,
        },
      },
      {
        id: "hustle",
        title: "慣老闆",
        kpi: "KPI：把公司當家",
        motto: "工作就是生活",
        desc: "員工快一點、日常事件多一些、收入高一點，但壓力累積高，商戰事件也更密集。",
        effects: {
          customerSpeedMultiplier: 1.15,
          customerIncomeMultiplier: 1.15,
          skyIntervalScale: 0.8,
          skyIncomeMultiplier: 1.15,
          pressureGainMultiplier: 1.2,
          bossIntervalScale: 0.9,
        },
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
    title: "客戶凌晨三點改稿：「這版感覺不對，早上要。」",
    desc: "倒數結束前，決定要接這份急件，還是把界線畫清楚。",
    soft: { role: "直接開噴", action: "回：「這不是改稿，是重生，請找別家。」", reward: 0, pressure: -12 },
    hard: { role: "加錢就改", action: "打開報價單：急件可以，先補加班費。", reward: 120, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_02",
    title: "客戶臨時追加：「順便再做一個版本，預算一樣。」",
    desc: "倒數結束前，決定要不要先收訂金再開工。",
    minProgress: 0.05,
    soft: { role: "收訂金再接", action: "先收訂金與追加費用，再排時程。", reward: 100, pressure: 10 },
    hard: { role: "不收訂金先做", action: "先做出來，賭客戶會認帳。", reward: 280, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 11 },
  }),
  createBusinessEvent({
    id: "g_biz_03",
    title: "奧客殺價：「你們工作室看起來很閒，算便宜一點啦！」",
    desc: "倒數結束前，決定要維持行情，還是先求開張。",
    minProgress: 0.15,
    soft: { role: "直接送客", action: "維持行情，請他去比價。", reward: 0, pressure: -8 },
    hard: { role: "含淚打折", action: "先求開張，打八折接案。", reward: 90, pressure: 8 },
  }),
  createBusinessEvent({
    id: "g_biz_04",
    title: "競爭對手削價競爭，還送免費保固",
    desc: "倒數結束前，決定要跟價，還是賭對手先倒。",
    minProgress: 0.35,
    soft: { role: "小幅跟價", action: "小幅跟價，保住基本盤。", reward: 80, pressure: 8 },
    hard: { role: "玩價格戰", action: "跟它玩價格戰，賭對手先倒。", reward: 280, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_05",
    title: "稅務突襲：「這筆發票看起來像小說。」",
    desc: "倒數結束前，決定要補件繳稅，還是硬拗週轉。",
    minProgress: 0.45,
    soft: { role: "乖乖補件繳稅", action: "先停下接案，把帳做乾淨。", reward: 0, pressure: -8 },
    hard: { role: "硬拗", action: "硬拗，省下補件費先拿去週轉。", reward: 60, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_biz_06",
    title: "百萬網紅想找你們合作，但要求「用曝光度抵費用」",
    desc: "倒數結束前，決定要照價收費，還是賭一波免費曝光。",
    minProgress: 0.7,
    soft: { role: "照價收費", action: "照價收費，拒絕白嫖。", reward: 100, pressure: 10 },
    hard: { role: "免費接案", action: "免費接案還倒貼贈品，賭一波曝光。", reward: 300, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 12 },
  }),
  createBusinessEvent({
    id: "g_biz_07",
    title: "投資人帶對賭合約上門，還要把狗寄養在你家",
    desc: "倒數結束前，決定要拒絕對賭，還是簽下去兼當保姆。",
    minProgress: 0.85,
    soft: { role: "拒絕對賭", action: "拒絕並把狗請走，守住主導權。", reward: 0, pressure: -8 },
    hard: { role: "簽下去兼保姆", action: "簽下對賭，順便當狗的保姆。", reward: 500, chance: 0.5, failReward: 0, failCostPercent: BOSS_FAIL_COST_PERCENT, pressure: 20 },
  }),
  createBusinessEvent({
    id: "g_biz_08",
    title: "業界巨頭上門談收購，開價卻只有「一台二手車的錢」",
    desc: "退休進度 95%，最後一次決定工作室的名字要留給誰。",
    minProgress: 0.95,
    finale: true,
    soft: { role: "賣掉", action: "接受收購，先拿一筆現金。", reward: 500, pressure: -8 },
    hard: { role: "拒絕收購", action: "拒絕收購，把壓力留到退休前。", reward: 0, pressure: 10 },
  }),
];

export const FINAL_CALM_BUSINESS_EVENTS = [
  createBusinessEvent({
    id: "g_calm_01",
    title: "工作室冷氣在最熱那天徹底罷工，員工集體中暑邊緣",
    desc: "佛系經營：先讓人舒服，還是先把維修費省下來？",
    minProgress: 0.55,
    soft: { role: "立刻急修", action: "叫師傅急件搶修，先讓團隊降溫。", reward: 0, pressure: -8 },
    hard: { role: "發扇子省錢", action: "發扇子心靜自然涼，省下維修費。", reward: 50, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_calm_02",
    title: "交件前十分鐘全公司大跳電，檔案完全沒存到",
    desc: "佛系經營：停下來救檔案，還是裝死拖交期？",
    minProgress: 0.65,
    soft: { role: "停下來救援", action: "先停下接案，把檔案救回來。", reward: 0, pressure: -8 },
    hard: { role: "裝網路斷線", action: "裝作網路斷線，省下救援費再拖交期。", reward: 50, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_calm_03",
    title: "員工想去進修，但課程會卡到旺季三個月",
    desc: "佛系經營：投資人，還是先撐過這一季？",
    minProgress: 0.5,
    soft: { role: "支持進修", action: "支持進修，調整排程，少接一點急件。", reward: 0, pressure: -10 },
    hard: { role: "先撐旺季", action: "拒絕進修，先撐過旺季再說。", reward: 60, pressure: 8 },
  }),
  createBusinessEvent({
    id: "g_calm_04",
    title: "離職員工在網路發文：「這間工作室只會用『共體時艱』當薪水。」",
    desc: "佛系經營：自己把話說清楚，還是讓團隊先好好睡一覺？",
    minProgress: 0.75,
    soft: { role: "自己寫聲明", action: "自己寫聲明，先安撫團隊，再把事情說清楚。", reward: 0, pressure: -8 },
    hard: { role: "自嘲玩梗", action: "自嘲玩梗，推出共體時艱周邊。", reward: 60, pressure: 6 },
  }),
  createBusinessEvent({
    id: "g_calm_05",
    title: "會計師提醒你，工作室的加班費好像從來沒進過帳",
    desc: "佛系經營：先補加班費，還是把帳做成「榮譽假」？",
    minProgress: 0.6,
    soft: { role: "補加班費", action: "先補加班費，重新算團隊獎金。", reward: 0, pressure: -10 },
    hard: { role: "換榮譽假", action: "把加班費換成榮譽假，帳面上先過關。", reward: 60, pressure: 8 },
  }),
  createBusinessEvent({
    id: "g_calm_06",
    title: "員工問能不能把會議室改成午睡室",
    desc: "佛系經營：讓大家睡一下，還是把空間拿去接案？",
    minProgress: 0.8,
    soft: { role: "改成午睡室", action: "把會議室改成午睡室，下午再開會。", reward: 0, pressure: -8 },
    hard: { role: "改成接案室", action: "改成接案室，午睡時間拿去談客戶。", reward: 60, pressure: 6 },
  }),
];

export const FINAL_HUSTLE_BUSINESS_EVENTS = [
  createBusinessEvent({
    id: "g_hustle_01",
    title: "對手用「每天準時下班」挖角你的王牌員工",
    desc: "慣老闆經營：花錢留人，還是收違約金放人？",
    minProgress: 0.25,
    soft: { role: "加薪留人", action: "加薪留人，先把戰力留在公司。", reward: 0, pressure: -10 },
    hard: { role: "收違約金放人", action: "收下違約金，順勢精簡人事。", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_02",
    title: "大客戶要求明天交件，團隊已經連續加班三天",
    desc: "慣老闆經營：補休留人，還是壓榨趕案？",
    minProgress: 0.55,
    soft: { role: "補休留人", action: "先補休，把團隊的極限算進去。", reward: 0, pressure: -8 },
    hard: { role: "壓榨趕案", action: "壓榨趕案，先把這筆現金收下來。", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_03",
    title: "銀行突然抽銀根，供應商要求全部改現金交易",
    desc: "慣老闆經營：談展延，還是砍掉低毛利案件？",
    minProgress: 0.8,
    soft: { role: "談展延", action: "拿訂單與報表談展延，先把現金流撐住。", reward: 0, pressure: -8 },
    hard: { role: "砍低毛利案", action: "砍掉低毛利案件，要求客戶預付。", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_04",
    title: "離職員工在網路發文：「這間工作室只會用『共體時艱』當薪水。」",
    desc: "慣老闆經營：找公關洗版面，還是自嘲玩梗賺流量？",
    minProgress: 0.75,
    soft: { role: "找公關公司", action: "找公關公司，先把版面洗乾淨。", reward: 0, pressure: -8 },
    hard: { role: "自嘲玩梗", action: "自嘲玩梗，推出共體時艱周邊。", reward: 60, pressure: 6 },
  }),
  createBusinessEvent({
    id: "g_hustle_05",
    title: "客戶說預算不變，但希望你順便包下競爭對手的年度活動",
    desc: "慣老闆經營：要求追加預算，還是先接再叫團隊通宵？",
    minProgress: 0.6,
    soft: { role: "要求追加", action: "要求追加預算，不然只做原合約範圍。", reward: 0, pressure: -8 },
    hard: { role: "先接再說", action: "先接再叫團隊通宵，現金先進來再說。", reward: 80, pressure: 10 },
  }),
  createBusinessEvent({
    id: "g_hustle_06",
    title: "員工在履歷網站更新狀態，你剛好看到",
    desc: "慣老闆經營：加薪留人，還是提前找替代人選？",
    minProgress: 0.85,
    soft: { role: "加薪留人", action: "約談留人，先開加薪與職稱。", reward: 0, pressure: -10 },
    hard: { role: "提前找人", action: "提前招聘替代人選，順便壓低薪資。", reward: 80, pressure: 10 },
  }),
];

export const FINAL_BUSINESS_EVENTS = [
  ...FINAL_SHARED_BUSINESS_EVENTS,
  ...FINAL_CALM_BUSINESS_EVENTS,
  ...FINAL_HUSTLE_BUSINESS_EVENTS,
];

const FINAL_SHARED_STANCE_TEXT = {
  calm: {
    g_biz_01: { hard: { action: "加錢改，但先排加班費，不讓團隊熬夜。" } },
    g_biz_06: { soft: { action: "照價收費，順便談長期合作。" } },
    g_biz_07: { soft: { action: "拒絕並把狗請走，介紹寵物旅館。" } },
  },
  hustle: {
    g_biz_01: { hard: { action: "加錢改，叫員工今晚留下。" } },
    g_biz_06: { soft: { action: "照價收費，先拿到現金再說。" } },
    g_biz_07: { soft: { action: "先把狗留下，再談對賭。" } },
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
        title: "老闆：「展覽零預算，但能累積神級作品集！」",
        desc: "倒數結束前，回應無預算曝光機會。",
        soft: { action: "點頭接下，先想辦法把資源湊出來。" },
        hard: { action: "攤開報價單：「請先付基本製作費。」" },
      }),
      createStanceEvent({
        id: "c_stage_02",
        title: "總監：「下週論壇缺講者，免費幫公司露臉吧！」",
        desc: "倒數結束前，決定是否接下免費講座。",
        soft: { action: "一口答應，說服自己這是難得曝光。" },
        hard: { action: "回覆：「代表公司演講，請給公假與車馬費。」" },
      }),
      createStanceEvent({
        id: "c_stage_03",
        title: "組長：「公司手頭緊，你的高階相機借團隊用一下？」",
        desc: "倒數結束前，面對被借用私人資源。",
        soft: { action: "心疼折舊，還是默默打包借出。" },
        hard: { action: "拿出租賃單：「私人器材按日計費，損壞照價賠。」" },
      }),
      createStanceEvent({
        id: "c_stage_04",
        title: "客戶：「免費多做三款主視覺，以後大單都給你！」",
        desc: "倒數結束前，評估這張未來大餅。",
        soft: { action: "硬著頭皮答應，先把主視覺完成。" },
        hard: { action: "禮貌打斷：「合約外項目請先簽追加報價單。」" },
      }),
      createStanceEvent({
        id: "c_stage_05",
        title: "老闆：「發布會主持人確診，你免費頂一下！」",
        desc: "倒數結束前，應對突如其來的免費主持。",
        soft: { action: "深呼吸說好，先把主持流程順過一遍。" },
        hard: { action: "雙手一攤：「沒有主持津貼，我上台會失聲。」" },
      }),
      createStanceEvent({
        id: "c_stage_wacky",
        wacky: true,
        title: "尾牙表演規定要模仿董事長，優勝者可獲得一天特休。",
        desc: "倒數結束前，決定要不要上台模仿老闆。",
        soft: { action: "上台模仿，還加碼學董事長咳嗽。" },
        hard: { action: "拒絕，問：「特休不是本來就有嗎？」" },
      }),
    ],
    boundary: [
      createStanceEvent({
        id: "c_boundary_01",
        title: "客戶：「提案檔先給我們內部參考，放心不會外流。」",
        desc: "倒數結束前，守住作品與資料邊界。",
        soft: { action: "只給 PDF 浮水印版，合約簽了才給原始檔。" },
        hard: { action: "「原始檔另外計價，先簽保密與授權。」" },
      }),
      createStanceEvent({
        id: "c_boundary_02",
        title: "同事：「你比較快，這份簡報順便幫我做完啦。」",
        desc: "倒數結束前，拒絕「順便」外包。",
        soft: { action: "回「我可以教你架構，但不能幫你做。」" },
        hard: { action: "「這是你的 KPI，不是我的順便。」" },
      }),
      createStanceEvent({
        id: "c_boundary_03",
        title: "主管：「把你私人 IG 借公司發業配，年輕人要挺公司。」",
        desc: "倒數結束前，守住私人帳號。",
        soft: { action: "說明帳號只作私人用途，建議開公司官方帳號。" },
        hard: { action: "「私人帳號不借，要發就給官方帳號權限。」" },
      }),
      createStanceEvent({
        id: "c_boundary_04",
        title: "PM 傍晚六點丟修改單：「客戶今晚要，不計工時衝一波！」",
        desc: "倒數結束前，守住下班時間。",
        soft: { action: "截圖紀錄時間，回覆「明早上班優先處理」。" },
        hard: { action: "貼出加班費公式：「現在起算加班，請先簽核。」" },
      }),
      createStanceEvent({
        id: "c_boundary_05",
        title: "老闆飯局微醺：「好好幹，年底包六位數紅包！」",
        desc: "倒數結束前，面對酒後口頭承諾。",
        soft: { action: "笑著敬酒，隔天發信請老闆與人資確認標準。" },
        hard: { action: "拿出手機：「請打字簽名並傳群組作證。」" },
      }),
      createStanceEvent({
        id: "c_boundary_wacky",
        wacky: true,
        title: "公司：「把你的臉做成 AI 分身，這樣你請假也能上班！」",
        desc: "倒數結束前，決定要不要賣出肖像權。",
        soft: { action: "要求先簽肖像授權、加班費與下架條款。" },
        hard: { action: "「分身可以，先付本尊三倍授權費。」" },
      }),
    ],
  },
  2: {
    pivot: [
      createStanceEvent({
        id: "e_pivot_01",
        title: "凌晨兩點，創辦人：「產品明天全面轉型！」",
        desc: "倒數結束前，應對深夜突襲轉型。",
        soft: { action: "爬起床搜尋新技術，準備明天跟上。" },
        hard: { action: "群組發問：「上月才轉型，舊版還沒上線又要改？」" },
      }),
      createStanceEvent({
        id: "e_pivot_02",
        title: "技術長：「下週全面導入 AI，效率必須翻三倍！」",
        desc: "倒數結束前，面對 AI 效率革命。",
        soft: { action: "立刻報名課程，下班後練習新工具。" },
        hard: { action: "舉手：「AI 錯誤率極高，誰負責品質把關？」" },
      }),
      createStanceEvent({
        id: "e_pivot_03",
        title: "PM 丟來新工具連結：「舊系統太慢，下午全搬過去！」",
        desc: "倒數結束前，應對頻繁更換工具。",
        soft: { action: "註冊帳號，先把必要檔案搬過去。" },
        hard: { action: "拒絕搬遷：「今年換第四套了，舊資料沒轉完我不換。」" },
      }),
      createStanceEvent({
        id: "e_pivot_04",
        title: "營運長：「電商模組放生，全員衝新社群功能！」",
        desc: "倒數結束前，看著心血專案被腰斬。",
        soft: { action: "壓下失落，立刻切換頻道投入新功能。" },
        hard: { action: "攤開進度表：「只差三天收尾，先結案再轉！」" },
      }),
      createStanceEvent({
        id: "e_pivot_05",
        title: "CEO：「每天上線一個新功能，快速迭代才是王道！」",
        desc: "倒數結束前，面對犧牲品質的指令。",
        soft: { action: "點頭記下，加快節奏並準備修 Bug。" },
        hard: { action: "冷靜打斷：「沒測試就上線，崩潰誰來扛？」" },
      }),
      createStanceEvent({
        id: "e_pivot_06",
        title: "創辦人宣布週六共識營，不參加就是不認同公司。",
        desc: "倒數結束前，面對用文化包裝的加班。",
        soft: { action: "先報名，再把活動時數登記為加班。" },
        hard: { action: "回：「共識營可以，請給補休或加班費。」" },
      }),
      createStanceEvent({
        id: "e_pivot_07",
        title: "KPI 改成每週翻倍，沒達標就上公開排行榜。",
        desc: "倒數結束前，面對狼性數字管理。",
        soft: { action: "先拆解數字，找出本週能守住的最低目標。" },
        hard: { action: "在會議上問：「目標怎麼算的？請公開公式。」" },
      }),
      createStanceEvent({
        id: "e_pivot_wacky",
        wacky: true,
        title: "客戶要 logo「像獨角獸、有國際感」，但預算只夠用小畫家畫。",
        desc: "倒數結束前，決定要不要接下這張夢幻大單。",
        soft: { action: "用小畫家畫一隻獨角獸，交稿時說這是極簡風。" },
        hard: { action: "報價專業繪圖，請客戶先補預算。" },
      }),
    ],
    stable: [
      createStanceEvent({
        id: "e_stable_01",
        title: "業務沒知會技術部，擅自答應客戶下週推出新功能。",
        desc: "倒數結束前，在混亂承諾中穩住陣腳。",
        soft: { action: "先列風險與工時清單，找業務和主管溝通。" },
        hard: { action: "直接拒絕：「沒經評估流程的承諾，工程部不接！」" },
      }),
      createStanceEvent({
        id: "e_stable_02",
        title: "後台頻繁異常，主管卻要你先做投資人看的新畫面。",
        desc: "倒數結束前，決定優先處理底層風險或表面功夫。",
        soft: { action: "寫信條列崩潰風險，建議至少撥兩天修復。" },
        hard: { action: "鎖住新功能：「地基都要垮了，先修好再說！」" },
      }),
      createStanceEvent({
        id: "e_stable_03",
        title: "新專案剛啟動，主管又要你兼任兩個實驗專案。",
        desc: "倒數結束前，面對不斷膨脹的職責。",
        soft: { action: "列出優先順序，請主管勾選哪項可延後。" },
        hard: { action: "直接拍桌：「一人當三人用只會爛尾，不補人不接！」" },
      }),
      createStanceEvent({
        id: "e_stable_04",
        title: "系統半年沒維護變慢，高層卻只想辦下一場導流活動。",
        desc: "倒數結束前，為日常維護爭取空間。",
        soft: { action: "提出負載數據，溝通活動前維護的必要性。" },
        hard: { action: "發出公告：「維護沒到位前嚴禁導流，後果自負。」" },
      }),
      createStanceEvent({
        id: "e_stable_05",
        title: "投資人來訪，CEO 喊：「手邊全停，立刻生 Demo！」",
        desc: "倒數結束前，面對高層亂衝指令。",
        soft: { action: "冷靜分析素材，提出風險最低的展示方案。" },
        hard: { action: "不動如山：「團隊在衝核心版本，這種亂衝我不配合。」" },
      }),
      createStanceEvent({
        id: "e_stable_06",
        title: "監控預算被砍，主管說出事再靠你通靈。",
        desc: "倒數結束前，為沒有預算的穩定性想辦法。",
        soft: { action: "先寫風險清單，爭取最低限度的告警。" },
        hard: { action: "回：「沒有監控就沒有 SLA，出事別找我通靈。」" },
      }),
      createStanceEvent({
        id: "e_stable_wacky",
        wacky: true,
        title: "客戶要 logo「像獨角獸、有國際感」，但指定要用 PowerPoint 內建圖案。",
        desc: "倒數結束前，決定要不要用 PPT 拯救品牌。",
        soft: { action: "用 PPT 拉一隻獨角獸，還加彩虹漸層。" },
        hard: { action: "寄報價單，註明「獨角獸另計」。" },
      }),
    ],
  },
  3: {
    loyal: [
      createStanceEvent({
        id: "f_loyal_05",
        title: "主管：「考績甲等都給老闆親戚，你委屈拿乙等，明年補你！」",
        desc: "倒數結束前，面對皇親國戚優先潛規則。",
        soft: { action: "先接受乙等，但把考績與承諾記錄下來。" },
        hard: { action: "拒簽：「我業績第一憑什麼拿乙等？請寫進補償協議！」" },
      }),
      createStanceEvent({
        id: "f_loyal_08",
        title: "表弟：「明年我接班一定罩你」，要你先交出客戶名單。",
        desc: "倒數結束前，面對一張明年才兌現的保護傘。",
        soft: { action: "先整理公開名單給他，順便留下交接紀錄。" },
        hard: { action: "回：「先把權限與保密條款簽好，再談名單。」" },
      }),
      createStanceEvent({
        id: "f_loyal_09",
        title: "二代空降特助，老闆：「先帶他跑客戶，明年升你當主管。」",
        desc: "倒數結束前，面對升遷的未來承諾。",
        soft: { action: "排好拜訪行程，把升遷承諾記進行事曆。" },
        hard: { action: "回：「請先公告升遷標準與生效日。」" },
      }),
      createStanceEvent({
        id: "f_loyal_10",
        title: "老臣退休宴上，老闆宣布退休金分十年給。",
        desc: "倒數結束前，面對資深員工的退休金。",
        soft: { action: "舉杯祝福，私下提醒老臣保留單據。" },
        hard: { action: "當場問：「退休金分期有無書面保證？」" },
      }),
      createStanceEvent({
        id: "f_loyal_11",
        title: "老闆娘：「公司只是短期周轉，先向你借五十萬，明年連本帶利還你。」",
        desc: "倒數結束前，面對未來的還款承諾。",
        soft: { action: "先借一部分，要求寫借據與還款日。" },
        hard: { action: "拒絕借款：「公司週轉不能拿員工的錢來補。」" },
      }),
      createStanceEvent({
        id: "f_loyal_12",
        title: "老闆要你陪二代應酬，說：「這單談成，明年獎金多給你一份。」",
        desc: "倒數結束前，面對用未來獎金換今晚的飯局。",
        soft: { action: "先擋兩杯，把獎金承諾記下來。" },
        hard: { action: "回：「擋酒可以，先把獎金比例寫進紙本。」" },
      }),
      createStanceEvent({
        id: "f_loyal_13",
        title: "二代接班第一刀砍老臣，說：「明年位置就是你的，今年先共體時艱。」",
        desc: "倒數結束前，面對接班與減薪的未來承諾。",
        soft: { action: "先接下位置，要求把明年調薪寫進合約。" },
        hard: { action: "在會議上要求公開資遣計算與交接名單。" },
        minProgress: 0.6,
        variantOf: "f_loyal_10",
      }),
      createStanceEvent({
        id: "f_loyal_wacky",
        wacky: true,
        title: "老闆娘要把公司吉祥物換成她的鸚鵡，還要幫鸚鵡保勞健保。",
        desc: "倒數結束前，決定要不要幫鸚鵡辦到職。",
        soft: { action: "幫鸚鵡辦到職，還準備專屬識別證。" },
        hard: { action: "問：「鸚鵡的勞退要提撥幾趴？」" },
      }),
    ],
    leave: [
      createStanceEvent({
        id: "f_self_01",
        title: "發薪日發現加班二十小時，全被老闆娘用「互相幫忙」勾銷。",
        desc: "倒數結束前，討回自己的辛苦錢。",
        soft: { action: "截圖出勤紀錄存證，開始更新履歷。" },
        hard: { action: "拿出勤表進財務室：「不給加班費就勞工局見。」" },
      }),
      createStanceEvent({
        id: "f_self_02",
        title: "下班時間已過，老闆小兒子：「幫我做完私人簡報再走。」",
        desc: "倒數結束前，拒絕家族成員公私不分使喚。",
        soft: { action: "委婉推說「晚上約了看診」，準時打卡離開。" },
        hard: { action: "直接拒絕：「合約只服務公司業務，作業請自己做。」" },
      }),
      createStanceEvent({
        id: "f_self_05",
        title: "老闆要調你去虧損子公司，薪水不變、職務降級。",
        desc: "倒數結束前，面對變相逼退調動。",
        soft: { action: "先說需要時間交接，拍照留證準備申請資遣費。" },
        hard: { action: "直接談條件：「加薪兩萬並簽保障約，否則依法資遣。」" },
      }),
      createStanceEvent({
        id: "f_self_06",
        title: "人資提醒：今年特休沒休完，明年歸零不補錢。",
        desc: "倒數結束前，把該休的假討回來。",
        soft: { action: "先排幾天休假，把該休的休完。" },
        hard: { action: "寄信要求特休折現，並副本勞工局。" },
      }),
      createStanceEvent({
        id: "f_self_08",
        title: "公司要你簽「自願放棄加班費」切結，否則考績乙等。",
        desc: "倒數結束前，拒絕簽下賣身條款。",
        soft: { action: "先不簽，要求帶回合約審閱。" },
        hard: { action: "拒絕簽署，寄出勞基法條文與申訴管道。" },
      }),
      createStanceEvent({
        id: "f_self_09",
        title: "薪資單投保級距被調低，勞保退休金跟著縮水。",
        desc: "倒數結束前，發現高薪低報。",
        soft: { action: "先截圖薪資單，寄信問人資計算方式。" },
        hard: { action: "要求補足差額，否則向勞保局檢舉。" },
      }),
      createStanceEvent({
        id: "f_self_13",
        title: "你檢舉高薪低報後，人資開始約談其他同事。",
        desc: "倒數結束前，面對秋後算帳。",
        soft: { action: "提醒同事保留薪資單，先不要集體簽名。" },
        hard: { action: "陪同同事一起進人資會議，全程錄音。" },
        minProgress: 0.65,
        variantOf: "f_self_09",
      }),
      createStanceEvent({
        id: "f_self_wacky",
        wacky: true,
        title: "人資宣布特休可以折換公司股票，但股票是老闆娘的手寫欠條。",
        desc: "倒數結束前，決定要不要把假換成一張紙。",
        soft: { action: "不換，特休留著真的休息。" },
        hard: { action: "換一張，說不定退休前會兌現。" },
      }),
    ],
  },
  4: {
    calm: buildFinalBusinessEvents("calm"),
    hustle: buildFinalBusinessEvents("hustle"),
  },

};

export const AUTO_COLLECT_INTERVAL_MS = 20000;
export const IDLE_INCOME_GRACE_MS = 6000;
export const IDLE_INCOME_INTERVAL_MS = 5000;
export const IDLE_INCOME_BASE = 1;
export const IDLE_INCOME_COMPANY_MULTIPLIERS = [3.4, 3.9, 2.6, 2.9, 3.5];
export const IDLE_INCOME_PACE_MULTIPLIERS = [2, 2.65, 3.66, 5.05, 2.2];
export const AI_SKY_INTERVAL_MS = 30000;
export const AI_SKY_REWARD_MULTIPLIER = 0.5;
export const AI_SKY_PRESSURE_MULTIPLIER = 0.5;
export const INTERN_UNLOCK_COMPANY_INDEX = 3;
export const INTERN_COLLECT_INTERVAL_MS = 60000;

export const RETIREMENT_MILESTONES = [0.25, 0.5, 0.75, 1];
export const OFFICE_LEVELS = [
  { level: 1, name: "極簡出租屋", theme: "冷灰牆 × 白板黑框 × 塑膠盆栽", multiplier: 1, cost: 0, revenue: 0, tradeoff: "無" },
  { level: 2, name: "北歐植栽風", theme: "鼠尾草綠牆 × 軟木佈告欄 × 龜背芋", multiplier: 1.15, cost: 10000, revenue: 8000, retireDiscount: 20000, coffeeCostMultiplier: 1.15, tradeoff: "咖啡貴 15%" },
  { level: 3, name: "英倫書齋風", theme: "奶茶牆 × 暖光燈箱板 × 黃金葛", multiplier: 1.3, cost: 25000, revenue: 20000, retireDiscount: 40000, bossPressureMultiplier: 1.25, tradeoff: "突發事件壓力 +25%", tradeoffNote: "取代 Lv2 咖啡 +15%", upgradeNote: "咖啡加價已解除，改為突發事件壓力 +25%。", colors: { wall: "#F3EFEA", boardBg: "#FFFFFF", boardBorder: "#C5A059", accent: "#2D5A36" } },
];

export const RANDOM_EVENTS = {
    weekday: [
      {
        id: "emp_wd_slacking",
        title: "正在摸魚時，主管突然出現在你背後！",
        desc: "倒數結束前，選一個切換手速。",
        soft: { role: "穩健派", action: "瞬間切回 Excel 假裝在核對報表", reward: 45 },
        hard: { role: "硬漢派", action: "淡定說是在做競品調查", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_potluck",
        title: "福委會發起每人自掏腰包 500 元幫主管慶生！",
        desc: "倒數結束前，選一個合群程度。",
        soft: { role: "穩健派", action: "默默轉帳五百元當作花錢消災", reward: 45 },
        hard: { role: "硬漢派", action: "回「吃土中，精神祝福」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "urgent_meeting",
        title: "PM 突然發起一個「簡單對齊一下」的會議！",
        desc: "倒數結束前，選一個應對態度。",
        soft: { role: "穩健派", action: "帶筆記本進去瘋狂點頭", reward: 45 },
        hard: { role: "硬漢派", action: "問「這件事不能打字嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "groupchat",
        title: "雷包同事在群組 @你 幫忙收尾！",
        desc: "倒數結束前，選一個回應招式。",
        soft: { role: "穩健派", action: "禮貌回覆晚點再看", reward: 45 },
        hard: { role: "硬漢派", action: "截圖證據直接甩回去", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_credit_steal",
        title: "開會時，隔壁部門主管把你的提案講成他的功勞！",
        desc: "倒數結束前，選一個反擊力道。",
        soft: { role: "穩健派", action: "會後私下把原始檔案寄給大老闆看", reward: 45 },
        hard: { role: "硬漢派", action: "問「這不是我上週版本嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_wacky_cup",
        wacky: true,
        title: "尾牙頭獎是董事長的二手保溫杯，抽到的人還要發表得獎感言。",
        desc: "倒數結束前，決定要不要上台感謝這份大禮。",
        soft: { role: "穩健派", action: "上台感謝，並稱讚保溫杯保溫效果很好。", reward: 45 },
        hard: { role: "硬漢派", action: "問：「這杯能折現嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_printer_resume",
        title: "影印機卡紙，吐出來的卻是隔壁同事的履歷！",
        desc: "倒數結束前，選一個處理方式。",
        soft: { role: "穩健派", action: "默默把紙抽掉，假裝沒看到", reward: 45 },
        hard: { role: "硬漢派", action: "拿去問他：「你要走了嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_lunch_meeting",
        title: "主管宣布中午開「便當會」，結果只有便當沒有會！",
        desc: "倒數結束前，選一個參與程度。",
        soft: { role: "穩健派", action: "準時拿便當，吃完立刻回座位", reward: 45 },
        hard: { role: "硬漢派", action: "問：「沒有會議紀錄，這算加班嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_timesheet",
        title: "人資要求填每半小時工時，你有一半時間在等系統轉圈！",
        desc: "倒數結束前，選一個填表策略。",
        soft: { role: "穩健派", action: "把「等待載入」寫成「跨部門協作」", reward: 45 },
        hard: { role: "硬漢派", action: "照實填，附上 47 張當機截圖", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_standup",
        title: "每日站立會議開了一小時，大家站到小腿抽筋！",
        desc: "倒數結束前，選一個會議生存法。",
        soft: { role: "穩健派", action: "靠牆偷偷拉筋，繼續點頭", reward: 45 },
        hard: { role: "硬漢派", action: "提議：「以後用文字同步就好。」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_aircon_remote",
        title: "冷氣出風口正對你，遙控器卻鎖在主管辦公室！",
        desc: "倒數結束前，選一個調節溫度的方式。",
        soft: { role: "穩健派", action: "穿外套加圍巾，假裝北歐風格", reward: 45 },
        hard: { role: "硬漢派", action: "拿紙箱做出個人風道，順便通報職安", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_old_cake",
        title: "公司慶生會端出上個月的蛋糕，蠟燭還是問號！",
        desc: "倒數結束前，選一個捧場方式。",
        soft: { role: "穩健派", action: "帶頭唱生日快樂歌，假裝沒看到日期", reward: 45 },
        hard: { role: "硬漢派", action: "問：「這蛋糕的保存期限也過太久了嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_ot_dinner",
        title: "加班訂晚餐，老闆說「這餐算公司的」，結果只付運費！",
        desc: "倒數結束前，選一個反應。",
        soft: { role: "穩健派", action: "摸摸鼻子吃完，把發票收好", reward: 45 },
        hard: { role: "硬漢派", action: "把運費明細貼群組，問：「公司是指運費嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_tool_switch",
        title: "群組公告「今天起改用新協作工具」，這已是本月第三個！",
        desc: "倒數結束前，選一個遷移姿勢。",
        soft: { role: "穩健派", action: "先註冊，然後繼續用原本的檔案", reward: 45 },
        hard: { role: "硬漢派", action: "回：「要不要先改用同一個窗口？」", reward: 80, chance: 0.7, failReward: 0 },
      },
    ],
    weekend: [
      {
        id: "weekend_msg",
        title: "在群組收到「在嗎？」的奪命連環敲！",
        desc: "倒數結束前，選一個反應速度。",
        soft: { role: "穩健派", action: "裝作沒看到等週一再回", reward: 45 },
        hard: { role: "硬漢派", action: "貼出勞基法加班費公式", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_teambuilding",
        title: "部門群組突然投票「下週六自願參加淨灘團建活動」！",
        desc: "倒數結束前，選一個表態方式。",
        soft: { role: "穩健派", action: "立刻投票說那天剛好有事", reward: 45 },
        hard: { role: "硬漢派", action: "問「算加班費還是補休？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_ot_blame",
        title: "被拉進緊急群組，行銷部把出包責任全推給你們組！",
        desc: "倒數結束前，選一個甩鍋防禦。",
        soft: { role: "穩健派", action: "禮貌回覆「我們週一上班會再仔細核對流程」", reward: 45 },
        hard: { role: "硬漢派", action: "截圖置頂公告", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_boss_idea",
        title: "老闆在群組丟了一篇長文連結並標記全員「大家有空看看，很有啟發」！",
        desc: "倒數結束前，選一個捧場姿勢。",
        soft: { role: "穩健派", action: "連點都沒點開就先回一排「謝謝老闆分享！受用無窮」", reward: 45 },
        hard: { role: "硬漢派", action: "反問「這跟調薪有關嗎？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_survey",
        title: "福委會在群組催促「請大家今天內填完員工旅遊意願調查表」！",
        desc: "倒數結束前，選一個填寫方式。",
        soft: { role: "穩健派", action: "隨便勾選「不參加」然後默默潛水", reward: 45 },
        hard: { role: "硬漢派", action: "備註「旅遊補助折現」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_online_family_day",
        title: "主管週五下班前宣布：週末家庭日改成線上參加！",
        desc: "倒數結束前，選一個出席方式。",
        soft: { role: "穩健派", action: "開鏡頭露臉五分鐘，之後關掉", reward: 45 },
        hard: { role: "硬漢派", action: "回：「家庭日算公假還是加班？」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_fold_dm",
        title: "公司寄來一箱文宣，要你週末在家摺 DM！",
        desc: "倒數結束前，選一個處理方式。",
        soft: { role: "穩健派", action: "邊看劇邊摺，摺完拍照交差", reward: 45 },
        hard: { role: "硬漢派", action: "把箱子原封不動寄回，備註「非工作範圍」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_sunday_visit",
        title: "客戶臨時約週日場勘，說「不會占用你太多時間」！",
        desc: "倒數結束前，選一個週末界線。",
        soft: { role: "穩健派", action: "還是去了，順便當散步", reward: 45 },
        hard: { role: "硬漢派", action: "回：「週日場勘請先報加班費與車馬費。」", reward: 80, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_only_you",
        title: "前同事私訊：「只有你會，可以遠端幫看一下嗎？」",
        desc: "倒數結束前，選一個幫忙尺度。",
        soft: { role: "穩健派", action: "開電腦看一下，順便懷舊", reward: 45 },
        hard: { role: "硬漢派", action: "貼出顧問報價單：「這次要收費。」", reward: 80, chance: 0.7, failReward: 0 },
      },
    ],
  };

export const J_BOSS_SCENARIOS = [
    {
      id: "resignation",
      title: "員工拿著辭呈靠近你的辦公室！",
      desc: "倒數結束前，選一個留才話術。",
      soft: { role: "穩健派", action: "畫一張超大願景餅", reward: 45 },
      hard: { role: "硬漢派", action: "直接批准讓他走", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "inspection",
      title: "勞動局稽查員已經到一樓大廳！",
      desc: "倒數結束前，選一個應對姿勢。",
      soft: { role: "穩健派", action: "火速藏好AB打卡表", reward: 45 },
      hard: { role: "硬漢派", action: "硬拗這叫責任制彈性", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "database",
      title: "雷包員工把正式資料庫刪了！",
      desc: "倒數結束前，選一個危機處理。",
      soft: { role: "穩健派", action: "微笑說沒事重做就好", reward: 45 },
      hard: { role: "硬漢派", action: "當場開噴扣年終", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "office_ac",
      title: "下午兩點全辦公室冷氣突然壞掉，員工躁動中！",
      desc: "倒數結束前，選一個降溫對策。",
      soft: { role: "穩健派", action: "全體請喝十元麥香紅茶並宣導心靜自然涼", reward: 45 },
      hard: { role: "硬漢派", action: "宣布現在開始三溫暖排毒", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "black_heart_post",
      title: "匿名靠北版出現爆料你工作室的爆紅黑特文！",
      desc: "倒數結束前，選一個公關手段。",
      soft: { role: "穩健派", action: "派人資假裝成路人留言洗地護航", reward: 45 },
      hard: { role: "硬漢派", action: "發信警告爆料者法務見", reward: 80, chance: 0.7, failReward: 0 },
    },
  ];


export const STORY_BOSS_WINDOW_MS = 18000;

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
    title: "前老闆傳來訊息：「你以前負責的那塊，現在沒人會。」",
    desc: "他說這次只是小忙，還附上一個你熟悉的加班貼圖。",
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
      help: "上次你幫他救火，他這次直接帶案子來。",
      refuse: "上次你拒絕他，他這次改用客戶身分回來。",
      missed: "上次你沒回，他這次直接出現在櫃台。",
    },
    soft: {
      role: "穩健派",
      action: "接案，先收訂金再排時程",
      reward: 70,
      pressure: 4,
      storyValue: "partner",
    },
    hard: {
      role: "硬漢派",
      action: "請他走正式窗口，你只報價不陪聊",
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
    title: "前老闆站在你工作室門口，說這是最後一次",
    desc: "他拿著一張已經過期的顧問合約，問你還願不願意簽。",
    recapByFlag: {
      help: "上次你幫他救火，他這次帶著合約堵在門口。",
      refuse: "上次你拒絕他，他這次親自來排隊。",
      partner: "上次你接了他的案子，他這次想直接簽長約。",
      boundary: "上次你把他擋在窗口外，他這次親自來排隊。",
      missed: "上次你沒表態，他這次帶著合約堵在門口。",
    },
    soft: {
      role: "穩健派",
      action: "簽顧問約，但把價格與界線寫清楚",
      reward: 90,
      pressure: 8,
      storyValue: "mentor",
    },
    hard: {
      role: "硬漢派",
      action: "這次真的已讀，請他去找現任負責人",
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
    title: "工讀生第一天報到，問你：「我是不是要先學會裝忙？」",
    desc: "他看起來很認真，讓你有點不忍心。",
    soft: {
      role: "穩健派",
      action: "先教他怎麼收幣，也教他怎麼準時下班",
      reward: 45,
      pressure: 2,
      storyValue: "teach",
    },
    hard: {
      role: "硬漢派",
      action: "直接把影印機、訂飲料、收幣全丟給他",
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
    title: "AI 代理上線，工讀生的桌子被移到影印機旁",
    desc: "AI 說它不會累，工讀生說他會學。",
    recapByFlag: {
      teach: "上次你教他收幣與下班，他這次主動說想留下來。",
      exploit: "上次你把雜事全丟給他，他這次問能不能只做有名字的工作。",
      missed: "上次你沒回應，他這次自己把桌子搬到影印機旁。",
    },
    soft: {
      role: "穩健派",
      action: "留下工讀生，讓 AI 當他的第二雙手",
      reward: 55,
      pressure: 3,
      storyValue: "keep",
    },
    hard: {
      role: "硬漢派",
      action: "全面 AI 化，工讀生轉去顧影印機",
      reward: 85,
      pressure: 6,
      storyValue: "replace",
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
    title: "工讀生和 AI 同時站在你面前，說要談未來",
    desc: "一個說想學，一個說不會累。你只能留下一個位置。",
    recapByFlag: {
      teach: "上次你留下他，他這次帶著自己的收幣紀錄來談判。",
      exploit: "上次你把他當雜工，他這次帶著別家的錄取通知來。",
      keep: "上次你留下他，他這次想和 AI 一起留下來。",
      replace: "上次你選了 AI，他這次回來問能不能再試一次。",
      missed: "上次你沒表態，他這次直接站到 AI 前面。",
    },
    soft: {
      role: "穩健派",
      action: "讓工讀生帶 AI，兩個人一起留下",
      reward: 95,
      pressure: 5,
      storyValue: "mentor",
    },
    hard: {
      role: "硬漢派",
      action: "只留 AI，把工讀生推薦給前東家",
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
    title: "公司買了 AI 工具，主管問你要不要讓它碰天空事件",
    desc: "AI 說它可以 24 小時處理，但沒人知道它會不會把急案也吃掉。",
    soft: {
      role: "穩健派",
      action: "讓 AI 接手天空事件，先跑一週",
      reward: 40,
      pressure: 2,
      storyValue: "adopt",
    },
    hard: {
      role: "硬漢派",
      action: "只讓 AI 寫草稿，最後一鍵自己按",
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
    title: "AI 代理要求更多權限：它想自己決定哪些事件先處理",
    desc: "它說這是效率，不是越權；你聽起來都一樣。",
    recapByFlag: {
      adopt: "上次你讓 AI 接手，它這次直接把排程表寄給你。",
      restrict: "上次你只讓 AI 寫草稿，它這次要求自己按下送出。",
      missed: "上次你沒回應，它這次自己開了權限申請單。",
    },
    soft: {
      role: "穩健派",
      action: "交出排程權，讓 AI 全權處理",
      reward: 60,
      pressure: 3,
      storyValue: "delegate",
    },
    hard: {
      role: "硬漢派",
      action: "保留人工抽查，AI 只能建議",
      reward: 80,
      pressure: 5,
      storyValue: "audit",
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
    title: "AI 要求成為合夥人：它說沒有它，你到不了退休",
    desc: "它附上一份股權協議，還貼心地把簽名欄標成黃色。",
    recapByFlag: {
      adopt: "上次你讓 AI 接手，它這次帶著成長報告來談股權。",
      restrict: "上次你限制它，它這次用效率報表證明自己值得。",
      delegate: "上次你把排程交給它，它這次要求連決策權一起給。",
      audit: "上次你保留抽查，它這次要求把抽查也自動化。",
      missed: "上次你沒回應，它這次自己把合夥人協議寄來了。",
    },
    soft: {
      role: "穩健派",
      action: "讓 AI 入股，變成共同經營者",
      reward: 100,
      pressure: 4,
      storyValue: "partner",
    },
    hard: {
      role: "硬漢派",
      action: "拔掉 AI，天空事件回到自己手上",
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
    walkaway: "已讀不回",
    missed: "沒有回應",
  },
  intern: {
    teach: "教他收幣與下班",
    exploit: "把雜事丟給他",
    keep: "留下工讀生",
    replace: "讓 AI 接手",
    mentor: "讓工讀生帶 AI",
    automate: "只留 AI",
    missed: "沒有回應",
  },
  ai: {
    adopt: "讓 AI 接手",
    restrict: "限制 AI 權限",
    delegate: "交出排程權",
    audit: "保留人工抽查",
    partner: "讓 AI 入股",
    unplug: "拔掉 AI",
    missed: "沒有回應",
  },
};

export const SECOND_RUN_STORY_VARIANTS = {
  story_old_boss_1: {
    title: "前老闆又傳訊息，這次附上你當年的辭職信",
    desc: "第二輪，他顯然記得你上次怎麼回。",
    soft: { role: "穩健派", action: "回他：這次先簽顧問約，再談救火", reward: 65, pressure: 6 },
    hard: { role: "硬漢派", action: "回：已讀，連貼圖都不給", reward: 20, pressure: 0 },
  },
  story_old_boss_2: {
    title: "前老闆帶著你的前同事一起來詢價",
    desc: "一個說懷念，一個說預算有限。",
    soft: { role: "穩健派", action: "接案，但把兩人分開報價", reward: 90, pressure: 3 },
    hard: { role: "硬漢派", action: "只回公版報價單，不陪敘舊", reward: 40, pressure: 0 },
  },
  story_old_boss_3: {
    title: "前老闆把過期合約換成新公司章",
    desc: "他說這次不會再倒，你想起上次那張紙。",
    soft: { role: "穩健派", action: "簽約，但把違約金寫到最高", reward: 120, pressure: 6 },
    hard: { role: "硬漢派", action: "這次連門口都不讓他進來", reward: 45, pressure: 0 },
  },
  story_intern_1: {
    title: "工讀生又來報到，履歷上寫著「已上過一輪職場」",
    desc: "他這次直接問有沒有勞健保。",
    soft: {
      role: "穩健派",
      action: "教他收幣，也教他怎麼拒絕加班",
      reward: 55,
      pressure: 2,
      effects: { internCollectMs: 30000 },
    },
    hard: {
      role: "硬漢派",
      action: "先丟三箱影印紙，測試他的極限",
      reward: 75,
      pressure: 5,
      effects: { internCollectMs: 75000 },
    },
  },
  story_intern_2: {
    title: "AI 代理升級，工讀生這次先舉手說要學",
    desc: "他說不想再被移到影印機旁。",
    soft: {
      role: "穩健派",
      action: "讓工讀生當 AI 的助理，一起收幣",
      reward: 70,
      pressure: 2,
      effects: { autoCollectMs: 14000 },
    },
    hard: {
      role: "硬漢派",
      action: "把工讀生調去管 AI 的電源線",
      reward: 100,
      pressure: 7,
      effects: { autoCollectMs: 22000 },
    },
  },
  story_intern_3: {
    title: "工讀生和 AI 一起遞出名片，說這次要談你的位子",
    desc: "一個說想升遷，一個說想入股。",
    soft: {
      role: "穩健派",
      action: "讓工讀生帶 AI，兩個都留",
      reward: 120,
      pressure: 3,
      effects: { autoCollectMs: 12000 },
    },
    hard: {
      role: "硬漢派",
      action: "只留 AI，把工讀生推薦給前東家",
      reward: 85,
      pressure: 1,
      effects: { autoCollectMs: 20000 },
    },
  },
  story_ai_1: {
    title: "AI 工具升級，這次它先寄了一份使用條款給你",
    desc: "條款裡有一行小字：人類需定期確認自己仍有權限。",
    soft: {
      role: "穩健派",
      action: "先讓 AI 接手一週，條款晚點再看",
      reward: 55,
      pressure: 4,
      effects: { aiRewardBonus: 0.05, aiPressureBonus: -0.05 },
    },
    hard: {
      role: "硬漢派",
      action: "只讓 AI 寫草稿，權限自己握著",
      reward: 45,
      pressure: 1,
      effects: { aiRewardBonus: -0.02, aiPressureBonus: 0.03 },
    },
  },
  story_ai_2: {
    title: "AI 代理要求管理權，附上一份沒有錯字的裁員建議",
    desc: "它說這是效率，不是越權；你想起上次它也是這樣說。",
    soft: {
      role: "穩健派",
      action: "交出排程權，讓 AI 全權處理",
      reward: 75,
      pressure: 5,
      effects: { aiRewardBonus: 0.08, aiPressureBonus: 0.05 },
    },
    hard: {
      role: "硬漢派",
      action: "保留人工抽查，順便把裁員建議退回",
      reward: 95,
      pressure: 2,
      effects: { aiRewardBonus: 0.03, aiPressureBonus: -0.03 },
    },
  },
  story_ai_3: {
    title: "AI 這次不是要合夥，它說要收購你的工作室",
    desc: "它附上估值，還把你的退休金算得比你清楚。",
    soft: {
      role: "穩健派",
      action: "接受入股，讓 AI 變成共同經營者",
      reward: 130,
      pressure: 6,
      effects: { aiRewardBonus: 0.1, aiPressureBonus: 0.1 },
    },
    hard: {
      role: "硬漢派",
      action: "拔掉 AI，把估價單印出來墊便當",
      reward: 75,
      pressure: 0,
      effects: { aiRewardBonus: -0.05, aiPressureBonus: -0.05 },
    },
  },
};

export const SECOND_RUN_BOSS_SCENARIOS = [
  {
    id: "run2_old_boss",
    requiresRuns: 1,
    secondRun: true,
    title: "前老闆傳訊息問你：「要不要回來救火？這次真的會改。」",
    desc: "第二輪限定。倒數結束前，選一個回覆方式。",
    soft: { role: "穩健派", action: "已讀，回一張目前薪資條", reward: 45 },
    hard: { role: "硬漢派", action: "回：「可以，先簽顧問約，時薪三倍。」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_groupchat",
    requiresRuns: 1,
    secondRun: true,
    title: "前公司的群組忘了踢你，還把你拉進新專案。",
    desc: "第二輪限定。倒數結束前，選一個退出方式。",
    soft: { role: "穩健派", action: "默默退出群組，順便關閉通知", reward: 45 },
    hard: { role: "硬漢派", action: "留言：「我已離職，請找現任負責人。」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_parrot",
    requiresRuns: 1,
    secondRun: true,
    title: "鸚鵡出現在新公司，說牠也被挖角了。",
    desc: "第二輪限定。倒數結束前，選一個打招呼的方式。",
    soft: { role: "穩健派", action: "假裝不認識，先確認牠的勞健保", reward: 45 },
    hard: { role: "硬漢派", action: "問牠：「這次是誰教你說共體時艱？」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_cleaner",
    requiresRuns: 1,
    secondRun: true,
    title: "掃地阿姨遞給你一張名片：「我現在是競爭對手的顧問。」",
    desc: "第二輪限定。倒數結束前，選一個回應。",
    soft: { role: "穩健派", action: "收下名片，約她下班後聊", reward: 45 },
    hard: { role: "硬漢派", action: "回：「那張影印機的退休證明，還算數嗎？」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_reference_check",
    requiresRuns: 1,
    secondRun: true,
    title: "新公司打給你前主管做 reference check，他第一句是「你確定要問我？」",
    desc: "第二輪限定。倒數結束前，選一個補救方式。",
    soft: { role: "穩健派", action: "先傳訊息拜託前主管手下留情", reward: 45 },
    hard: { role: "硬漢派", action: "回：「沒關係，他講什麼我都錄音了。」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_linkedin_hr",
    requiresRuns: 1,
    secondRun: true,
    title: "前公司 HR 在你的 LinkedIn 留言：「歡迎回鍋，薪資可以再談。」",
    desc: "第二輪限定。倒數結束前，選一個回覆方式。",
    soft: { role: "穩健派", action: "按讚後設為不顯示", reward: 45 },
    hard: { role: "硬漢派", action: "回：「先把上次的加班費匯來再說。」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_alumni_show",
    requiresRuns: 1,
    secondRun: true,
    title: "前公司尾牙邀請你回去表演，預算比照工讀生！",
    desc: "第二輪限定。倒數結束前，選一個演出條件。",
    soft: { role: "穩健派", action: "婉拒，說當天要陪家人", reward: 45 },
    hard: { role: "硬漢派", action: "回：「可以，照市場行情加急件費。」", reward: 80, chance: 0.7, failReward: 0 },
  },
  {
    id: "run2_glassdoor",
    requiresRuns: 1,
    secondRun: true,
    title: "前同事在匿名評論標註你，說新公司「換湯不換藥」！",
    desc: "第二輪限定。倒數結束前，選一個回應。",
    soft: { role: "穩健派", action: "假裝沒看到，先把手邊案子做好", reward: 45 },
    hard: { role: "硬漢派", action: "回覆：「至少這家的湯有換。」", reward: 80, chance: 0.7, failReward: 0 },
  },
];

export const J_LATE_BOSS_SCENARIOS = [
    {
      id: "g_late_01",
      minProgress: 0.5,
      title: "第一個員工提離職，說想去你以前待過的公司。",
      desc: "倒數結束前，選一個留才或放手的態度。",
      soft: { role: "穩健派", action: "坐下來聽完，開一張留才條件", reward: 45 },
      hard: { role: "硬漢派", action: "批准辭呈，順便把客戶名單收回來", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_02",
      minProgress: 0.65,
      title: "投資人想入股，條件是簽三年對賭與裁員條款。",
      desc: "倒數結束前，選一個資金與自主權的平衡。",
      soft: { role: "穩健派", action: "先拖住，要求修改合約再談", reward: 45 },
      hard: { role: "硬漢派", action: "拒絕入股，寧可慢慢賺", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_03",
      minProgress: 0.8,
      title: "前東家老闆來電：「你現在有空幫我免費看一下嗎？」",
      desc: "倒數結束前，選一個前老闆界線。",
      soft: { role: "穩健派", action: "說目前排滿，介紹付費顧問", reward: 45 },
      hard: { role: "硬漢派", action: "回：「可以，先簽顧問約與報價單。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_04",
      minProgress: 0.55,
      title: "房東看工作室賺錢，開口要漲租 50% 並簽五年。",
      desc: "倒數結束前，選一個房東談判策略。",
      soft: { role: "穩健派", action: "先談一年短約，爭取搬遷緩衝", reward: 45 },
      hard: { role: "硬漢派", action: "拒絕漲租：「五年約可以，先降回原價。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_05",
      minProgress: 0.7,
      title: "核心員工被前東家挖角，還帶走三個大客戶。",
      desc: "倒數結束前，選一個留人或反制策略。",
      soft: { role: "穩健派", action: "約談留人，開出分紅與彈性工時", reward: 45 },
      hard: { role: "硬漢派", action: "啟動競業與客戶合約，寄出存證信函", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_06",
      minProgress: 0.85,
      title: "銀行突然抽銀根，供應商要求全部改現金交易。",
      desc: "倒數結束前，選一個現金流急救方案。",
      soft: { role: "穩健派", action: "先談展延，拿訂單與報表爭取時間", reward: 45 },
      hard: { role: "硬漢派", action: "砍掉低毛利案件，要求客戶預付貨款", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_01",
      minProgress: 0.25,
      milestone: true,
      title: "第一位員工報到，第一句話就問勞健保。",
      desc: "退休進度 25%，工作室第一次有人來面試。",
      soft: { role: "穩健派", action: "依法投保，順便說明試用期規則", reward: 45 },
      hard: { role: "硬漢派", action: "回：「先簽約再談，勞健保一天都不少。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_02",
      minProgress: 0.5,
      milestone: true,
      title: "投資人帶著對賭合約上門，要你三年翻三倍。",
      desc: "退休進度 50%，工作室開始被當成標的。",
      soft: { role: "穩健派", action: "先拿合約回去，請會計師逐條看", reward: 45 },
      hard: { role: "硬漢派", action: "拒絕對賭：「要投就投，不簽個人保證。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_03",
      minProgress: 0.75,
      milestone: true,
      title: "同業開價收購工作室，條件是留下來當三年員工。",
      desc: "退休進度 75%，自由與現金第一次正面對決。",
      soft: { role: "穩健派", action: "先談顧問約，保留品牌與客戶關係", reward: 45 },
      hard: { role: "硬漢派", action: "回：「可以賣，但我不要再當員工。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_07",
      minProgress: 0.9,
      variantOf: "g_late_04",
      title: "房東帶仲介來看房，說不續約就下個月搬。",
      desc: "退休進度 90%，房東開始逼你表態。",
      soft: { role: "穩健派", action: "先簽短期續約，同時找備援辦公室", reward: 45 },
      hard: { role: "硬漢派", action: "拒絕看房：「合約還沒到，請尊重租約。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_08",
      minProgress: 0.9,
      variantOf: "g_late_05",
      title: "離職員工在對面開店，還掛出你的客戶名單。",
      desc: "退休進度 90%，挖角變成正面競爭。",
      soft: { role: "穩健派", action: "先發存證信函，要求撤下客戶名單", reward: 45 },
      hard: { role: "硬漢派", action: "直接提告競業與營業秘密，要求損害賠償", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_09",
      minProgress: 0.7,
      variantOf: "g_late_05",
      requiresPrev: { id: "g_late_05", choice: "hard" },
      title: "前員工提起競業訴訟，還找媒體爆料。",
      desc: "退休進度 80%，上一場挖角戰開始反噬。",
      soft: { role: "穩健派", action: "先談和解，換取撤告與保密條款", reward: 45 },
      hard: { role: "硬漢派", action: "公開合約與付款紀錄，反訴誣告", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_consequence_01",
      minProgress: 0.5,
      variantOf: "g_milestone_02",
      requiresPrev: { id: "g_milestone_02", choice: "hard" },
      title: "你拒絕對賭後，投資人到處說你「不敢承諾」。",
      desc: "退休進度 50%，拒絕的代價開始發酵。",
      soft: { role: "穩健派", action: "先發公開說明，強調現金流與長期經營", reward: 45 },
      hard: { role: "硬漢派", action: "直接公布對賭條款，讓市場評理", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_04",
      minProgress: 0.9,
      milestone: true,
      title: "退休前最後一關：銀行要求先清償週轉金。",
      desc: "退休進度 90%，終點前還有最後一筆帳。",
      soft: { role: "穩健派", action: "先談分期，拿退休現金流證明還款能力", reward: 45 },
      hard: { role: "硬漢派", action: "直接還清，要求銀行出具清償證明", reward: 80, chance: 0.7, failReward: 0 },
    },
  ];

export const J_FINALE_BOSS_SCENARIOS = [
    {
      id: "g_finale_01",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工要求入股分紅，說「一起打拚這麼久，該有名字了吧？」",
      desc: "退休進度 95%，最後一次留才談判。",
      soft: { role: "穩健派", action: "先談分紅上限與三年成熟期", reward: 45 },
      hard: { role: "硬漢派", action: "拒絕入股：「要分紅，先拿出對應業績。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_02",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "大客戶要求終身保固，還要把合約拉到十年。",
      desc: "退休進度 95%，最後一張大合約開始綁人。",
      soft: { role: "穩健派", action: "先談三年保固，超出範圍另計", reward: 45 },
      hard: { role: "硬漢派", action: "回：「終身保固可以，先把過去欠款結清。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_03",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "會計師發現最後一筆稅務缺口，退休前必須補齊。",
      desc: "退休進度 95%，終點前還有最後一張帳。",
      soft: { role: "穩健派", action: "先申請分期，補齊憑證與說明", reward: 45 },
      hard: { role: "硬漢派", action: "一次補齊，要求會計師出具結清證明", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_04",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "前東家反過來想收購工作室，條件是回去當員工。",
      desc: "退休進度 95%，你第一次站在買方與賣方的中間。",
      soft: { role: "穩健派", action: "先談品牌授權，不談回去上班", reward: 45 },
      hard: { role: "硬漢派", action: "回：「公司可以賣，我的自由不賣。」", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_05",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工集體提離職，要求你親自交接。",
      desc: "退休進度 95%，你才發現自己沒有接班人。",
      soft: { role: "穩健派", action: "加開留任獎金，安排一對一交接", reward: 45 },
      hard: { role: "硬漢派", action: "批准離職，自己接手所有客戶", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_06",
      minProgress: 0.98,
      finale: true,
      title: "退休前最後一單：客戶捧著現金，希望你再多做一年。",
      desc: "退休進度 98%，最後一個留下來的理由。",
      soft: { role: "穩健派", action: "推薦接班人，自己只當顧問", reward: 45 },
      hard: { role: "硬漢派", action: "收下訂單，但只做到這個月底", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_07",
      minProgress: 0.97,
      finale: true,
      title: "退休前最後一週，房東說店面要收回去給兒子開咖啡店。",
      desc: "退休進度 97%，最後一個要搬走的東西。",
      soft: { role: "穩健派", action: "談判續租，讓團隊先安頓", reward: 45 },
      hard: { role: "硬漢派", action: "把裝潢拆走，留給房東一張報價單", reward: 80, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_08",
      minProgress: 0.99,
      finale: true,
      title: "退休申請已經送出，客戶卻送來一張十年長約。",
      desc: "退休進度 99%，最後一個把自由留下來的選擇。",
      soft: { role: "穩健派", action: "推薦接班人，自己不簽", reward: 45 },
      hard: { role: "硬漢派", action: "簽一年顧問約，保留離開的權利", reward: 80, chance: 0.7, failReward: 0 },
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

export const SKY_TYPES = [
    {
      id: "pie",
      label: "老闆畫的大餅，點擊完美閃避",
      html: `<span class="sky-object-inner"><svg class="sky-pie" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="34" fill="#fbbf24" stroke="#92400e" stroke-width="3"/>
        <path d="M50 16 A34 34 0 0 1 81 62 L50 50 Z" fill="#f59e0b" opacity=".65"/>
        <path d="M16 50 Q50 34 84 50" stroke="#92400e" stroke-width="2" fill="none" stroke-dasharray="4 3"/>
        <text x="50" y="57" text-anchor="middle" font-size="15" font-weight="900" fill="#78350f">大餅</text>
      </svg></span>`,
    },
    {
      id: "meeting",
      label: "突發會議邀請，點擊已讀亂回",
      html: `<span class="sky-object-inner"><span class="sky-card meeting"><span>會議邀請</span><strong>緊急</strong><small>今天 17:59</small></span></span>`,
    },
    {
      id: "slack",
      label: "Slack 未讀紅點，點擊假裝沒看到",
      html: `<span class="sky-object-inner"><span class="sky-card slack"><span class="slack-icon">#</span><span class="slack-dot">99+</span><small>Slack</small></span></span>`,
    },
  ];

export const BOSS_SKY_TYPES = [
    {
      id: "raise",
      label: "員工提加薪申請，點擊啟動「共體時艱」畫大餅",
      rewardScale: 1.2,
      pressureScale: 1.1,
      html: `<span class="sky-object-inner"><svg class="sky-pie" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="34" fill="#f59e0b" stroke="#78350f" stroke-width="3"/>
        <path d="M50 16 A34 34 0 0 1 81 62 L50 50 Z" fill="#d97706" opacity=".75"/>
        <path d="M16 50 Q50 34 84 50" stroke="#78350f" stroke-width="2" fill="none" stroke-dasharray="4 3"/>
        <text x="50" y="56" text-anchor="middle" font-size="13" font-weight="900" fill="#ffffff">共體時艱</text>
      </svg></span>`,
    },
    {
      id: "daily_meeting",
      label: "員工準備下班，點擊召開下班前同步會議",
      rewardScale: 0.9,
      pressureScale: 1.3,
      html: `<span class="sky-object-inner"><span class="sky-card meeting"><strong>下班前同步會議</strong><small>很快十分鐘就好</small></span></span>`,
    },
    {
      id: "slack",
      label: "Slack 群組已讀不回，點擊 @all 奪命連環催",
      rewardScale: 1,
      pressureScale: 0.9,
      html: `<span class="sky-object-inner"><span class="sky-card slack"><span class="slack-icon">#</span><span class="slack-dot">已讀不回</span><small>@all 已送出</small></span></span>`,
    },
  ];

export const ZEN_BOSS_SKY_TYPES = [
    {
      id: "leave",
      label: "員工申請臨時休假，點擊准假並接手他的急案",
      rewardScale: 1,
      pressureScale: 0.7,
      html: `<span class="sky-object-inner"><svg class="sky-pie" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="20" y="24" width="60" height="52" rx="8" fill="#10b981" stroke="#065f46" stroke-width="3"/>
        <path d="M20 40 H80" stroke="#065f46" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="50" y="35" text-anchor="middle" font-size="9" font-weight="700" fill="#ecfdf5">佛系特休券</text>
        <text x="50" y="55" text-anchor="middle" font-size="14" font-weight="900" fill="#ffffff">准假去吧</text>
        <text x="50" y="68" text-anchor="middle" font-size="7.5" font-weight="700" fill="#d1fae5">案子我扛</text>
      </svg></span>`,
    },
    {
      id: "daily_meeting",
      label: "員工準備下班，點擊發送「準時回家」祝福",
      rewardScale: 0.8,
      pressureScale: 0.7,
      html: `<span class="sky-object-inner"><span class="sky-card meeting"><strong>會議取消</strong><small>時間到就回家</small></span></span>`,
    },
    {
      id: "slack",
      label: "Slack 訊息跳出通知，點擊自動切換「隨緣已讀」模式",
      rewardScale: 1.2,
      pressureScale: 1,
      html: `<span class="sky-object-inner"><span class="sky-card slack"><span class="slack-icon">#</span><span class="slack-dot">明天再說</span><small>施主請先休息</small></span></span>`,
    },
  ];


