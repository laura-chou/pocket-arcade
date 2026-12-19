// Static content and balance data for Barely Working.
export const PAT_HEAL_COOLDOWN_MS = 20000;
export const MOTIVATION_BASE_HEAL = 2;
export const COMPANY_INCOME_PACE_MULTIPLIERS = [2, 2.55, 2.65, 2.8, 3, 3.55, 2];
export const FINAL_COMPANY_INCOME_MULTIPLIER = 14.1;
export const FINAL_VISITOR_INCOME_MULTIPLIER = 2;
export const FINAL_SKY_INCOME_MULTIPLIER = 0.85;
export const FINAL_BOSS_INCOME_MULTIPLIER = 0.92;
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
export const COMPANY_TIME_MULTIPLIERS = [
  { morning: 1.1, evening: 1.2 },
  { morning: 1.1, evening: 1.2 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
  { morning: 1.2, evening: 1.5 },
];
export const COMPANY_ESTIMATED_MINUTES = [2, 3, 6, 7, 10, 15, 17];
export const FINAL_STRETCH_PROGRESS = 0.95;
export const FINAL_STRETCH_BOSS_DELAY_MULTIPLIER = 0.85;
export const SANITY_PER_GAME_HOUR = 4;
export const SANITY_PER_CUSTOMER = 0.5;
export const SANITY_PER_BOSS = 2;
export const BOSS_MIN_MS = 45000;
export const BOSS_MAX_MS = 60000;
export const BOSS_WINDOW_MS = 10000;
export const FIRST_BOSS_WINDOW_MS = 12000;
export const BOSS_IDLE_GRACE_MS = 20000;
export const BOSS_PRESSURE_MAX = 100;
export const BOSS_PRESSURE_PER_CUSTOMER = 14;
export const BOSS_PRESSURE_PER_SKY = 8;
export const BOSS_PRESSURE_PER_COFFEE = 12;
export const FINAL_BOSS_PRESSURE_PER_CUSTOMER = 10;
export const FINAL_BOSS_PRESSURE_PER_SKY = 5;
export const VISITOR_STAY_MS = 3000;
export const VISITOR_MIN = 5000;
export const VISITOR_MAX = 8000;
export const MAX_COINS = 15;
export const MAX_SKY = 2;
export const COMPANY_UNLOCK_RESIGNS = 6;
export const RETIRE_THRESHOLD = 160000;

export const COMPANY_DRINKS = [
  { id: "instant-coffee", name: "即溶咖啡", cost: 10, gain: 20, icon: "instant-coffee.svg", tone: "#92400e", quote: "只要有咖啡因，口感只是細節。" },
  { id: "convenience-americano", name: "超商大冰美", cost: 30, gain: 30, icon: "convenience-americano.svg", tone: "#78350f", quote: "這杯下去，今晚的肝就交給公司了。" },
  { id: "convenience-latte", name: "超商大冰拿", cost: 60, gain: 32, icon: "convenience-latte.svg", tone: "#a16207", quote: "加了奶，是給靈魂最後的溫柔。" },
  { id: "energy-drink", name: "能量飲", cost: 100, gain: 34, icon: "energy-drink.svg", tone: "#0f766e", quote: "喝的不是能量，是生命。" },
  { id: "wellness-tea", name: "養生熱茶", cost: 150, gain: 35, icon: "wellness-tea.svg", tone: "#15803d", quote: "喝的不是提神，是血壓的平靜。" },
  { id: "cold-brew", name: "冷萃咖啡", cost: 200, gain: 30, icon: "cold-brew.svg", tone: "#1d4ed8", quote: "加班也要優雅，用時間換取清醒。" },
  { id: "pour-over", name: "手沖單品", cost: 300, gain: 45, icon: "pour-over.svg", tone: "#7c2d12", quote: "沖煮的三分鐘裡，辦公室我說了算。" },
];

export const COLLEAGUES = [
    { id: "pm459", company: 0, name: "急件 PM", title: "4:59 壓線魔人", emoji: "💣", tone: "#f59e0b", desc: "每天下午四點五十九分，都會準時發現明天早上要交的急件。", quotes: ["很簡單吧？明天早上要。", "需求沒有變，只是全部重做。"] },
    { id: "spaghetti", company: 0, name: "祖傳代碼師", title: "離職留炸彈", emoji: "🍝", tone: "#94a3b8", desc: "寫完程式從不留註解，離職前還順手刪光了測試環境的資料庫。", quotes: ["這段不要動，動了整個系統會崩潰。", "在我電腦上明明可以跑啊！"] },
    { id: "keyboard", company: 0, name: "拆彈工程師", title: "青軸重砲手", emoji: "⌨️", tone: "#64748b", desc: "敲鍵盤的力道與氣勢，像在拆除一顆剩三秒引爆的炸彈。", quotes: ["不好意思，這把紅軸算安靜了。", "我這樣敲比較有生產力。"] },
    { id: "copier", company: 1, name: "紙本守舊派", title: "卡紙裝死王", emoji: "🖨️", tone: "#a3a3a3", desc: "堅持所有公文都要印出來蓋章，影印機卡紙時就優雅轉身離開。", quotes: ["電腦檔案會不見，印出來才安全。", "咦？我剛印的時候還好好的。"] },
    { id: "penny", company: 1, name: "耗材糾察隊", title: "文具守門員", emoji: "📎", tone: "#34d399", desc: "連你多抽兩張擦手紙或拿一支新原子筆，都要寫報表向上呈報。", quotes: ["公司共體時艱，便利貼請撕一半用。", "這支筆還有墨水，幹嘛領新的？"] },
    { id: "gossip", company: 1, name: "總機八卦王", title: "人形廣播電台", emoji: "☕", tone: "#2dd4bf", desc: "全公司誰要離職、誰在曖昧，都比人資公告早三天傳到他耳裡。", quotes: ["這件事我只跟你說，別傳出去。", "我也是聽別人說的啦！"] },
    { id: "vague", company: 2, name: "通靈許願池", title: "要那種感覺", emoji: "🔮", tone: "#fbbf24", desc: "說不出具體要什麼，但你做出來的每一版他都說「感覺不對」。", quotes: ["我要那種五彩斑斕的黑。", "你先做幾版讓我感覺一下。"] },
    { id: "scope", company: 2, name: "改稿女王", title: "昨天的不算", emoji: "🔁", tone: "#f472b6", desc: "唯一不變的真理，就是她昨天剛簽核的視覺設計今天又要打掉重來。", quotes: ["這個方向我們再微調一下。", "我覺得還是第一版比較好耶。"] },
    { id: "areyoufree", company: 2, name: "有空嗎企劃", title: "廢話起手式", emoji: "💬", tone: "#38bdf8", desc: "私訊永遠只傳「在嗎」，等你回覆後才開始丟三百字臨時改案需求。", quotes: ["你現在有空嗎？", "方便耽誤你一分鐘嗎？（一小時後）"] },
    { id: "duty", company: 3, name: "責任制傳教士", title: "下班是原罪", emoji: "📜", tone: "#facc15", desc: "深信責任制可以治百病，尤其是你準時下班的壞習慣。", quotes: ["我們是責任制喔，要有彈性。", "事情做完才能走，這叫專業。"] },
    { id: "taichi", company: 3, name: "太極宗師", title: "全自動甩鍋機", emoji: "☯️", tone: "#f87171", desc: "專案出事時推得比誰都乾淨，向客戶領功勞時站得比誰都前面。", quotes: ["這塊當初不是我負責的喔。", "我以為你有跟客戶確認過？"] },
    { id: "weekly", company: 3, name: "週報產生器", title: "Ctrl+V 大師", emoji: "📊", tone: "#38bdf8", desc: "每週五下午四點開始考古，複製上週的週報改個日期就交差。", quotes: ["這週進度：持續推進中。", "細節我們下週再展開。"] },
    { id: "director", company: 4, name: "無結論總監", title: "對齊永動機", emoji: "🌀", tone: "#818cf8", desc: "開會兩小時講了八百個英文單字，唯一結論是下次再開會。", quotes: ["我們來對齊一下顆粒度。", "這題我們會後再 Sync。"] },
    { id: "clock", company: 4, name: "加班表演家", title: "最後一盞燈", emoji: "🦉", tone: "#fb923c", desc: "白天都在逛網拍，晚上六點準時開始敲鍵盤演給老闆看。", quotes: ["你先走，我留下來關燈。", "沒事，我習慣晚點回家。"] },
    { id: "remote", company: 4, name: "遠端消失術師", title: "訊號永遠不良", emoji: "🏠", tone: "#93c5fd", desc: "視訊會議永遠麥克風壞掉，但 Steam 遊戲上線時間非常穩定。", quotes: ["喂？我這邊訊號不太好……", "不好意思，剛剛有人說話嗎？"] },
    { id: "nephew", company: 5, name: "老闆表弟", title: "空降皇親國戚", emoji: "👑", tone: "#fbbf24", desc: "每天下午三點才進公司喝茶，但年終獎金永遠領得比你多三倍。", quotes: ["這件事我直接跟表哥說一聲就好。", "年輕人不要計較這麼多，多學點經驗。"] },
    { id: "groupbuy", company: 5, name: "團購慣犯", title: "飲料錢失憶症", emoji: "🧋", tone: "#f9a8d4", desc: "永遠記得加一跟吸管要粗的，永遠忘記轉帳這件事。", quotes: ["下次一起給你，我記著呢！", "咦？我以為我轉了？"] },
    { id: "meeting", company: 5, name: "會議室霸主", title: "預約到明年", emoji: "🚪", tone: "#a78bfa", desc: "唯一有窗戶的會議室永遠被他借走，走過去看卻只有他一個人在睡覺。", quotes: ["這間我借到六點喔。", "我在裡面進行一個腦力激盪。"] },
    { id: "exboss", company: 6, name: "前老闆工讀生", title: "情勒召喚師", emoji: "🧟", tone: "#fca5a5", desc: "以前是你老闆，現在是你的員工，但還是覺得你欠他一份免費售後服務。", quotes: ["這個你以前做的，順手改一下。", "當初我也滿照顧你的吧？"] },
    { id: "freeloader", company: 6, name: "免費仔員工", title: "順便做一下", emoji: "🫠", tone: "#fcd34d", desc: "把公司當免費資源，最喜歡用「以後一起努力」當作努力工作的替代品。", quotes: ["公司冷氣這麼涼，我多待一小時順便幫行動電源充電。", "這個專案太簡單了，交給新人練手就好，我負責精神支持！"] },
    { id: "boomerang", company: 6, name: "薪水小偷學徒", title: "帶薪拉屎傳人", emoji: "🚽", tone: "#38bdf8", desc: "把你當年摸魚的絕學全套學走，每天準時進廁所帶薪沉澱四十五分鐘。", quotes: ["老闆，我在裡面思考公司未來的商業模式。", "剛喝了冰美式，這是生理不可抗力。"] },
  ];

export const GENERAL_COIN_WEIGHTS = [70, 25, 5];
export const HOME_COIN_WEIGHTS = [0, 55, 45];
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
    { min: 2, title: "茶水間地縛靈", multiplier: 1.4, comment: "每天在茶水間待的時間比座位還長，咖啡機是你的神主牌。" },
    { min: 3, title: "帶薪拉屎大師", multiplier: 1.6, comment: "把廁所當辦公室，每日精準帶薪沉澱 45 分鐘。" },
    { min: 4, title: "準時下班刺客", multiplier: 1.8, comment: "18:00 一到就消失，主管回頭只剩一張空椅。" },
    { min: 5, title: "資遣費精算師", multiplier: 2.0, comment: "資遣費、預告期、特休折現，全部算得比公司還清楚。" },
    { min: 6, title: "血汗慣老闆", multiplier: 3.0, comment: "終於自己當老闆，現在換你說「我們是大家庭」了。" },
  ];

export const COMPANIES = [
    { className: "company-0", short: "A 公司", name: "勉強科技", motto: "我們是大家庭", kpi: "KPI：活下去" },
    { className: "company-1", short: "B 公司", name: "幸福傳產", motto: "能者多勞", kpi: "KPI：幸福加班" },
    { className: "company-2", short: "C 公司", name: "畫餅文創", motto: "給年輕人舞台", kpi: "KPI：吃餅充飢" },
    { className: "company-3", short: "D 公司", name: "責任制顧問", motto: "事做完就能走", kpi: "KPI：永遠做不完" },
    { className: "company-4", short: "E 公司", name: "狼性新創", motto: "擁抱變化", kpi: "KPI：凌晨回訊息" },
    { className: "company-5", short: "F 公司", name: "家族實業", motto: "老闆不會虧待你", kpi: "KPI：明年一定調薪" },
    { className: "company-6", short: "G 公司", name: "自己的工作室", motto: "終於當老闆", kpi: "KPI：壓榨員工" },
  ];

export const COMPANY_RULES = {
  2: {
    label: "年輕人的舞台",
    desc: "雷包來得更快，但單筆收入較低。",
    customerSpeedMultiplier: 1.3,
    customerIncomeMultiplier: 0.85,
  },
  3: {
    label: "責任制",
    desc: "突發事件更常出現、獎勵更高，但咖啡恢復較少。",
    bossIntervalScale: 0.8,
    bossIncomeMultiplier: 1.25,
    coffeeGainMultiplier: 0.8,
  },
  4: {
    label: "擁抱變化",
    desc: "雷包速度與理智消耗同時加快，收入加成提高，高風險高報酬。",
    customerSpeedMultiplier: 1.25,
    customerIncomeMultiplier: 1.25,
    energyDrainMultiplier: 1.2,
  },
  5: {
    label: "明年一定調薪",
    desc: "雷包收入打折，但喝咖啡恢復的理智大幅提升。",
    customerIncomeMultiplier: 0.8,
    coffeeGainMultiplier: 1.3,
  },
};

export const COMPANY_STANCE_OPTIONS = {
  2: {
    label: "年輕人的舞台",
    desc: "有舞台、沒預算。雷包來得更快，你可以接受畫餅，也可以把舞台還給公司。",
    options: [
      {
        id: "stage",
        title: "接受舞台",
        desc: "雷包來得更快，但單筆收入較低。",
        effects: { customerSpeedMultiplier: 1.3, customerIncomeMultiplier: 0.85 },
      },
      {
        id: "boundary",
        title: "拒絕畫餅",
        desc: "雷包少一點、收入高一點，但突發事件更常來。",
        effects: { customerSpeedMultiplier: 0.95, customerIncomeMultiplier: 1.05, bossIntervalScale: 0.9 },
      },
    ],
  },
  3: {
    label: "責任制",
    desc: "責任是你的，制度是他的。突發事件更常來，簽下去還是把合約推回去？",
    options: [
      {
        id: "sign",
        title: "簽下責任制",
        desc: "突發事件更常出現、獎勵更高，但咖啡恢復較少。",
        effects: { bossIntervalScale: 0.8, bossIncomeMultiplier: 1.25, coffeeGainMultiplier: 0.8 },
      },
      {
        id: "refuse",
        title: "拒絕責任制",
        desc: "突發事件少一點、獎勵低一點，但咖啡恢復更多。",
        effects: { bossIntervalScale: 1.15, bossIncomeMultiplier: 0.95, coffeeGainMultiplier: 1.15 },
      },
    ],
  },
  4: {
    label: "擁抱變化",
    desc: "唯一不變的就是明天全部重來。雷包與理智消耗一起加速，你要跟著衝還是站穩？",
    options: [
      {
        id: "pivot",
        title: "擁抱變化",
        desc: "雷包速度與理智消耗同時加快，收入加成更高，高風險高報酬。",
        effects: { customerSpeedMultiplier: 1.25, customerIncomeMultiplier: 1.25, energyDrainMultiplier: 1.2 },
      },
      {
        id: "stable",
        title: "站穩腳步",
        desc: "雷包慢一點、收入略低，但理智消耗較少。",
        effects: { customerSpeedMultiplier: 0.95, customerIncomeMultiplier: 1.05, energyDrainMultiplier: 0.85 },
      },
    ],
  },
  5: {
    label: "明年一定調薪",
    desc: "今年先共體時艱。咖啡恢復多寡，就看你信不信明年。",
    options: [
      {
        id: "loyal",
        title: "相信明年",
        desc: "雷包收入打折，但喝咖啡恢復的理智大幅提升。",
        effects: { customerIncomeMultiplier: 0.8, coffeeGainMultiplier: 1.3 },
      },
      {
        id: "leave",
        title: "先顧自己",
        desc: "雷包收入高一點，但咖啡恢復較少，突發事件也更多。",
        effects: { customerIncomeMultiplier: 1.05, coffeeGainMultiplier: 0.95, bossIntervalScale: 0.9 },
      },
    ],
  },
};

const createStanceEvent = (event) => ({
  ...event,
  soft: { role: "穩健派", reward: 45, energy: 4, ...event.soft },
  hard: { role: "硬漢派", reward: 80, energy: 8, chance: 0.7, failReward: 0, failEnergy: -5, ...event.hard },
});

export const COMPANY_STANCE_EVENTS = {
  2: {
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
    ],
    boundary: [
      createStanceEvent({
        id: "c_boundary_01",
        title: "業務：「大企業要先免費比稿，贏了再簽年約！」",
        desc: "倒數結束前，應對無償提案要求。",
        soft: { action: "以排程已滿婉拒，只給過往案例並截圖存檔。" },
        hard: { action: "直接回絕：「不免費比稿，提案費先付五萬。」" },
      }),
      createStanceEvent({
        id: "c_boundary_02",
        title: "外部單位：「來上六堂課，沒講師費但發感謝狀！」",
        desc: "倒數結束前，拒絕感謝狀誘惑。",
        soft: { action: "以時間無法配合婉拒，保留往來信件。" },
        hard: { action: "回覆：「感謝狀不能繳房租，一堂鐘點費三千。」" },
      }),
      createStanceEvent({
        id: "c_boundary_03",
        title: "製作人：「先開工，合約下個月再補簽！」",
        desc: "倒數結束前，面對口頭開工指令。",
        soft: { action: "先寄信確認報價留底，收到回信再啟動。" },
        hard: { action: "闔上電腦：「沒有合約與訂金，一個字都不打。」" },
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
    ],
  },
  3: {
    sign: [
      createStanceEvent({
        id: "d_sign_01",
        title: "晚上十點，合夥人傳訊：「明早董事會報表辛苦收尾。」",
        desc: "倒數結束前，面對深夜加班指令。",
        soft: { action: "嘆氣回「好的」，默默對數字到一個段落。" },
        hard: { action: "回訊：「超出工時，核准夜間加班費後繼續。」" },
      }),
      createStanceEvent({
        id: "d_sign_02",
        title: "週六總監來電：「週一提案，這兩天回公司集訓。」",
        desc: "倒數結束前，面對假日強制召回。",
        soft: { action: "先回公司準備簡報，並記錄工時。" },
        hard: { action: "電話表態：「今天是休息日，進公司請給加班費。」" },
      }),
      createStanceEvent({
        id: "d_sign_03",
        title: "主管宣布：「展現敏捷度，手機 24 小時 on-call！」",
        desc: "倒數結束前，回應全天候待命要求。",
        soft: { action: "把鈴聲調到最大，先撐過這季。" },
        hard: { action: "舉手：「待機津貼怎麼算？沒給錢下班就開飛航。」" },
      }),
      createStanceEvent({
        id: "d_sign_04",
        title: "客戶晚上八點：「明早九點給我新方案！」",
        desc: "倒數結束前，處理臨時大改需求。",
        soft: { action: "安撫客戶說盡力，掛電話後重做。" },
        hard: { action: "告知：「臨時變更需重估費用，明早只能給大綱。」" },
      }),
      createStanceEvent({
        id: "d_sign_05",
        title: "經理：「顧問業哪有在算下班？扛起來才叫責任感！」",
        desc: "倒數結束前，面對責任制心靈雞湯。",
        soft: { action: "點頭說受教，轉身繼續趕報告。" },
        hard: { action: "冷靜回應：「專業不是無償賣命，拒絕無限責任制。」" },
      }),
    ],
    refuse: [
      createStanceEvent({
        id: "d_refuse_01",
        title: "報到第一天，HR：「薪資含加班費同意書順便簽一下。」",
        desc: "倒數結束前，面對入職責任制條款。",
        soft: { action: "禮貌微笑：「合約我先帶回家審閱。」" },
        hard: { action: "指著條款：「薪資結構不符法定標準，我不簽。」" },
      }),
      createStanceEvent({
        id: "d_refuse_02",
        title: "主管：「顧問職適用 84-1 責任制，沒有加班費。」",
        desc: "倒數結束前，應對搬出法條壓人的話術。",
        soft: { action: "先說「我再了解規定」，拖延簽署切結書。" },
        hard: { action: "反問：「有送勞工局核備嗎？請出示公文！」" },
      }),
      createStanceEvent({
        id: "d_refuse_03",
        title: "月底結算，超過八小時的打卡紀錄全被歸零。",
        desc: "倒數結束前，針對異常工時紀錄反應。",
        soft: { action: "先截圖實際進出紀錄，寫信請 HR 確認。" },
        hard: { action: "走到 HR 櫃台：「調出原始紀錄，依法核實加班！」" },
      }),
      createStanceEvent({
        id: "d_refuse_04",
        title: "HR 約談：「全公司只有你沒簽彈性工時，很難做人耶。」",
        desc: "倒數結束前，頂住同儕壓力。",
        soft: { action: "微笑說「最近家裡忙，過幾天再研究」。" },
        hard: { action: "看著 HR：「別用團體壓力逼我放棄權益。」" },
      }),
      createStanceEvent({
        id: "d_refuse_05",
        title: "助理發信：「今天下班前補簽放棄加班費聲明書。」",
        desc: "倒數結束前，面對違法補簽要求。",
        soft: { action: "轉寄私人信箱備份，裝作沒看到繼續拖。" },
        hard: { action: "回覆全員信：「此聲明違法，我拒絕簽署。」" },
      }),
    ],
  },
  4: {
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
    ],
  },
  5: {
    loyal: [
      createStanceEvent({
        id: "f_loyal_01",
        title: "總經理：「三節獎金暫停，明年雙倍發！」",
        desc: "倒數結束前，展現對家族企業的信任。",
        soft: { action: "帶頭點頭表示理解，決定一起撐過去。" },
        hard: { action: "舉手：「請把『明年雙倍發』寫進員工手冊！」" },
      }),
      createStanceEvent({
        id: "f_loyal_02",
        title: "HR 阿姨：「今年景氣不好，調薪延到明年中再評估。」",
        desc: "倒數結束前，面對一延再延的調薪。",
        soft: { action: "笑著說沒關係，把委屈吞下去繼續工作。" },
        hard: { action: "追問：「去年也說延到今年中，請給確切日期！」" },
      }),
      createStanceEvent({
        id: "f_loyal_03",
        title: "尾牙上董事長大喊：「明年達標，全體帶眷屬去歐洲！」",
        desc: "倒數結束前，面對酒精催化下的豪邁承諾。",
        soft: { action: "跟著全場歡呼，真心相信明年能去歐洲。" },
        hard: { action: "起鬨：「請財務長公布達標標準並發正式公告！」" },
      }),
      createStanceEvent({
        id: "f_loyal_04",
        title: "老闆娘：「我們都把你當自己人，這份新合約先簽吧！」",
        desc: "倒數結束前，面對「自己人」感情牌。",
        soft: { action: "不好意思拒絕熱情，先帶回合約審閱。" },
        hard: { action: "放下筆：「自己人更要把福利寫清楚。」" },
      }),
      createStanceEvent({
        id: "f_loyal_05",
        title: "主管：「考績甲等都給老闆親戚，你委屈拿乙等，明年補你！」",
        desc: "倒數結束前，面對皇親國戚優先潛規則。",
        soft: { action: "先接受乙等，但把考績與承諾記錄下來。" },
        hard: { action: "拒簽：「我業績第一憑什麼拿乙等？請寫進補償協議！」" },
      }),
      createStanceEvent({
        id: "f_loyal_06",
        title: "老闆：「今年共體時艱，明年調薪一定補回來！」",
        desc: "倒數結束前，面對又一次口頭調薪。",
        soft: { action: "點頭說理解，先把今年專案收乾淨。" },
        hard: { action: "回問：「調薪公式與時間表可以先公告嗎？」" },
      }),
      createStanceEvent({
        id: "f_loyal_07",
        title: "尾牙最大獎是「與董事長共進早餐」，全場安靜。",
        desc: "倒數結束前，面對尷尬的尾牙獎項。",
        soft: { action: "鼓掌說榮幸，先把場面撐過去。" },
        hard: { action: "舉手問：「可以折現或換特休嗎？」" },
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
        id: "f_self_03",
        title: "董事長夫人拿名牌包發票：「幫我報在公司文具雜支。」",
        desc: "倒數結束前，面對違法做帳指示。",
        soft: { action: "推說「國稅局查得緊刷不過」，保留對話紀錄。" },
        hard: { action: "推回發票：「這是違法做假帳，請夫人自己蓋章。」" },
      }),
      createStanceEvent({
        id: "f_self_04",
        title: "副總私下找你選邊，要你監視總經理。",
        desc: "倒數結束前，在家族內鬥中保護自己。",
        soft: { action: "打太極說「基層不懂高層的事」，加快面試腳步。" },
        hard: { action: "直接表態：「我領薪水做事，不參與家族內鬥。」" },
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
        id: "f_self_07",
        title: "老闆要你週末陪客戶打高爾夫，說「這是建立人脈」。",
        desc: "倒數結束前，拒絕週末人情加班。",
        soft: { action: "委婉說家裡有事，推薦其他同事。" },
        hard: { action: "回覆：「週末屬私人時間，請給加班費。」" },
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
        id: "f_self_10",
        title: "離職前，公司拿出兩年競業禁止，卻說沒有補償。",
        desc: "倒數結束前，面對空白競業條款。",
        soft: { action: "先不簽，要求帶回審閱並註記日期。" },
        hard: { action: "退回文件：「沒有補償的競業禁止，我不簽。」" },
      }),
      createStanceEvent({
        id: "f_self_11",
        title: "親戚空降當你的新主管，第一天就要你交出客戶名單。",
        desc: "倒數結束前，面對空降主管。",
        soft: { action: "先給公開客戶資料，私人名單先保留。" },
        hard: { action: "回：「客戶名單屬公司資產，請走正式交接。」" },
      }),
      createStanceEvent({
        id: "f_self_12",
        title: "公司把員工旅遊改成平日，還要員工自費一半。",
        desc: "倒數結束前，面對假福利真省錢。",
        soft: { action: "先報名，再把費用明細留下來。" },
        hard: { action: "拒絕自費：「員工旅遊不該變相扣薪。」" },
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
    ],
  },
};

export const AUTO_COLLECT_INTERVAL_MS = 20000;
export const AI_SKY_INTERVAL_MS = 30000;
export const AI_SKY_REWARD_MULTIPLIER = 0.5;
export const INTERN_UNLOCK_COMPANY_INDEX = 5;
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
        soft: { role: "穩健派", action: "瞬間切回 Excel 假裝在核對報表", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "淡定說是在做競品調查", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_potluck",
        title: "福委會發起每人自掏腰包 500 元幫主管慶生！",
        desc: "倒數結束前，選一個合群程度。",
        soft: { role: "穩健派", action: "默默轉帳五百元當作花錢消災", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "回「吃土中，精神祝福」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "urgent_meeting",
        title: "PM 突然發起一個「簡單對齊一下」的會議！",
        desc: "倒數結束前，選一個應對態度。",
        soft: { role: "穩健派", action: "帶筆記本進去瘋狂點頭", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "問「這件事不能打字嗎？」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "groupchat",
        title: "雷包同事在群組 @你 幫忙收尾！",
        desc: "倒數結束前，選一個回應招式。",
        soft: { role: "穩健派", action: "禮貌回覆晚點再看", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "截圖證據直接甩回去", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_credit_steal",
        title: "開會時，隔壁部門主管把你的提案講成他的功勞！",
        desc: "倒數結束前，選一個反擊力道。",
        soft: { role: "穩健派", action: "會後私下把原始檔案寄給大老闆看", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "問「這不是我上週版本嗎？」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
    ],
    weekend: [
      {
        id: "weekend_msg",
        title: "在群組收到「在嗎？」的奪命連環敲！",
        desc: "倒數結束前，選一個反應速度。",
        soft: { role: "穩健派", action: "裝作沒看到等週一再回", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "貼出勞基法加班費公式", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_teambuilding",
        title: "部門群組突然投票「下週六自願參加淨灘團建活動」！",
        desc: "倒數結束前，選一個表態方式。",
        soft: { role: "穩健派", action: "立刻投票說那天剛好有事", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "問「算加班費還是補休？」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_ot_blame",
        title: "被拉進緊急群組，行銷部把出包責任全推給你們組！",
        desc: "倒數結束前，選一個甩鍋防禦。",
        soft: { role: "穩健派", action: "禮貌回覆「我們週一上班會再仔細核對流程」", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "截圖置頂公告", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_boss_idea",
        title: "老闆在群組丟了一篇長文連結並標記全員「大家有空看看，很有啟發」！",
        desc: "倒數結束前，選一個捧場姿勢。",
        soft: { role: "穩健派", action: "連點都沒點開就先回一排「謝謝老闆分享！受用無窮」", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "反問「這跟調薪有關嗎？」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_survey",
        title: "福委會在群組催促「請大家今天內填完員工旅遊意願調查表」！",
        desc: "倒數結束前，選一個填寫方式。",
        soft: { role: "穩健派", action: "隨便勾選「不參加」然後默默潛水", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "備註「旅遊補助折現」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
      },
    ],
  };

export const J_BOSS_SCENARIOS = [
    {
      id: "resignation",
      title: "員工拿著辭呈靠近你的辦公室！",
      desc: "倒數結束前，選一個留才話術。",
      soft: { role: "穩健派", action: "畫一張超大願景餅", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "直接批准讓他走", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "inspection",
      title: "勞動局稽查員已經到一樓大廳！",
      desc: "倒數結束前，選一個應對姿勢。",
      soft: { role: "穩健派", action: "火速藏好AB打卡表", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "硬拗這叫責任制彈性", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "database",
      title: "雷包員工把正式資料庫刪了！",
      desc: "倒數結束前，選一個危機處理。",
      soft: { role: "穩健派", action: "微笑說沒事重做就好", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "當場開噴扣年終", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "office_ac",
      title: "下午兩點全辦公室冷氣突然壞掉，員工躁動中！",
      desc: "倒數結束前，選一個降溫對策。",
      soft: { role: "穩健派", action: "全體請喝十元麥香紅茶並宣導心靜自然涼", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "宣布現在開始三溫暖排毒", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "black_heart_post",
      title: "匿名靠北版出現爆料你工作室的爆紅黑特文！",
      desc: "倒數結束前，選一個公關手段。",
      soft: { role: "穩健派", action: "派人資假裝成路人留言洗地護航", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "發信警告爆料者法務見", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
  ];

export const J_LATE_BOSS_SCENARIOS = [
    {
      id: "g_late_01",
      minProgress: 0.5,
      title: "第一個員工提離職，說想去你以前待過的公司。",
      desc: "倒數結束前，選一個留才或放手的態度。",
      soft: { role: "穩健派", action: "坐下來聽完，開一張留才條件", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "批准辭呈，順便把客戶名單收回來", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_02",
      minProgress: 0.65,
      title: "投資人想入股，條件是簽三年對賭與裁員條款。",
      desc: "倒數結束前，選一個資金與自主權的平衡。",
      soft: { role: "穩健派", action: "先拖住，要求修改合約再談", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "拒絕入股，寧可慢慢賺", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_03",
      minProgress: 0.8,
      title: "前東家老闆來電：「你現在有空幫我免費看一下嗎？」",
      desc: "倒數結束前，選一個前老闆界線。",
      soft: { role: "穩健派", action: "說目前排滿，介紹付費顧問", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "回：「可以，先簽顧問約與報價單。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_04",
      minProgress: 0.55,
      title: "房東看工作室賺錢，開口要漲租 50% 並簽五年。",
      desc: "倒數結束前，選一個房東談判策略。",
      soft: { role: "穩健派", action: "先談一年短約，爭取搬遷緩衝", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "拒絕漲租：「五年約可以，先降回原價。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_05",
      minProgress: 0.7,
      title: "核心員工被前東家挖角，還帶走三個大客戶。",
      desc: "倒數結束前，選一個留人或反制策略。",
      soft: { role: "穩健派", action: "約談留人，開出分紅與彈性工時", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "啟動競業與客戶合約，寄出存證信函", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_06",
      minProgress: 0.85,
      title: "銀行突然抽銀根，供應商要求全部改現金交易。",
      desc: "倒數結束前，選一個現金流急救方案。",
      soft: { role: "穩健派", action: "先談展延，拿訂單與報表爭取時間", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "砍掉低毛利案件，要求客戶預付貨款", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_01",
      minProgress: 0.25,
      milestone: true,
      title: "第一位員工報到，第一句話就問勞健保。",
      desc: "退休進度 25%，工作室第一次有人來面試。",
      soft: { role: "穩健派", action: "依法投保，順便說明試用期規則", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "回：「先簽約再談，勞健保一天都不少。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_02",
      minProgress: 0.5,
      milestone: true,
      title: "投資人帶著對賭合約上門，要你三年翻三倍。",
      desc: "退休進度 50%，工作室開始被當成標的。",
      soft: { role: "穩健派", action: "先拿合約回去，請會計師逐條看", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "拒絕對賭：「要投就投，不簽個人保證。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_03",
      minProgress: 0.75,
      milestone: true,
      title: "同業開價收購工作室，條件是留下來當三年員工。",
      desc: "退休進度 75%，自由與現金第一次正面對決。",
      soft: { role: "穩健派", action: "先談顧問約，保留品牌與客戶關係", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "回：「可以賣，但我不要再當員工。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_07",
      minProgress: 0.9,
      variantOf: "g_late_04",
      title: "房東帶仲介來看房，說不續約就下個月搬。",
      desc: "退休進度 90%，房東開始逼你表態。",
      soft: { role: "穩健派", action: "先簽短期續約，同時找備援辦公室", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "拒絕看房：「合約還沒到，請尊重租約。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_08",
      minProgress: 0.9,
      variantOf: "g_late_05",
      title: "離職員工在對面開店，還掛出你的客戶名單。",
      desc: "退休進度 90%，挖角變成正面競爭。",
      soft: { role: "穩健派", action: "先發存證信函，要求撤下客戶名單", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "直接提告競業與營業秘密，要求損害賠償", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_late_09",
      minProgress: 0.7,
      variantOf: "g_late_05",
      requiresPrev: { id: "g_late_05", choice: "hard" },
      title: "前員工提起競業訴訟，還找媒體爆料。",
      desc: "退休進度 80%，上一場挖角戰開始反噬。",
      soft: { role: "穩健派", action: "先談和解，換取撤告與保密條款", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "公開合約與付款紀錄，反訴誣告", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_consequence_01",
      minProgress: 0.5,
      variantOf: "g_milestone_02",
      requiresPrev: { id: "g_milestone_02", choice: "hard" },
      title: "你拒絕對賭後，投資人到處說你「不敢承諾」。",
      desc: "退休進度 50%，拒絕的代價開始發酵。",
      soft: { role: "穩健派", action: "先發公開說明，強調現金流與長期經營", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "直接公布對賭條款，讓市場評理", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_milestone_04",
      minProgress: 0.9,
      milestone: true,
      title: "退休前最後一關：銀行要求先清償週轉金。",
      desc: "退休進度 90%，終點前還有最後一筆帳。",
      soft: { role: "穩健派", action: "先談分期，拿退休現金流證明還款能力", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "直接還清，要求銀行出具清償證明", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
  ];

export const J_FINALE_BOSS_SCENARIOS = [
    {
      id: "g_finale_01",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工要求入股分紅，說「一起打拚這麼久，該有名字了吧？」",
      desc: "退休進度 95%，最後一次留才談判。",
      soft: { role: "穩健派", action: "先談分紅上限與三年成熟期", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "拒絕入股：「要分紅，先拿出對應業績。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_02",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "大客戶要求終身保固，還要把合約拉到十年。",
      desc: "退休進度 95%，最後一張大合約開始綁人。",
      soft: { role: "穩健派", action: "先談三年保固，超出範圍另計", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "回：「終身保固可以，先把過去欠款結清。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_03",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "會計師發現最後一筆稅務缺口，退休前必須補齊。",
      desc: "退休進度 95%，終點前還有最後一張帳。",
      soft: { role: "穩健派", action: "先申請分期，補齊憑證與說明", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "一次補齊，要求會計師出具結清證明", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_04",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "前東家反過來想收購工作室，條件是回去當員工。",
      desc: "退休進度 95%，你第一次站在買方與賣方的中間。",
      soft: { role: "穩健派", action: "先談品牌授權，不談回去上班", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "回：「公司可以賣，我的自由不賣。」", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_05",
      minProgress: FINAL_STRETCH_PROGRESS,
      finale: true,
      title: "員工集體提離職，要求你親自交接。",
      desc: "退休進度 95%，你才發現自己沒有接班人。",
      soft: { role: "穩健派", action: "加開留任獎金，安排一對一交接", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "批准離職，自己接手所有客戶", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
    },
    {
      id: "g_finale_06",
      minProgress: 0.98,
      finale: true,
      title: "退休前最後一單：客戶捧著現金，希望你再多做一年。",
      desc: "退休進度 98%，最後一個留下來的理由。",
      soft: { role: "穩健派", action: "推薦接班人，自己只當顧問", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "收下訂單，但只做到這個月底", reward: 80, energy: 8, failEnergy: -5, chance: 0.7, failReward: 0 },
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
      html: `<span class="sky-object-inner"><span class="sky-card meeting"><strong>下班前同步會議</strong><small>很快十分鐘就好</small></span></span>`,
    },
    {
      id: "slack",
      label: "Slack 群組已讀不回，點擊 @all 奪命連環催",
      html: `<span class="sky-object-inner"><span class="sky-card slack"><span class="slack-icon">#</span><span class="slack-dot">已讀不回</span><small>@all 已送出</small></span></span>`,
    },
  ];
