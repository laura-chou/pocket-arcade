// Static content and balance data for Barely Working.
export const COFFEE_COST = 10;
export const COFFEE_GAIN = 30;
export const PAT_HEAL_COOLDOWN_MS = 20000;
export const MOTIVATION_BASE_HEAL = 2;
export const MOTIVATION_BOOSTED_HEAL = 4;
export const FRIDAY_INCOME_MULTIPLIER = 1.5;
export const MONDAY_INCOME_MULTIPLIER = 1.2;
export const FINAL_COMPANY_INCOME_MULTIPLIER = 2.4;
export const FINAL_CUSTOMER_INCOME_MULTIPLIER = 2;
export const FINAL_SKY_INCOME_MULTIPLIER = 0.85;
export const FINAL_BOSS_INCOME_MULTIPLIER = 0.92;
export const WEEKDAY_DRAIN_INTERVAL_MS = 6000;
export const MONDAY_DRAIN_INTERVAL_MS = 5000;
export const BOSS_MIN_MS = 45000;
export const BOSS_MAX_MS = 60000;
export const BOSS_WINDOW_MS = 10000;
export const BOSS_IDLE_GRACE_MS = 20000;
export const CUSTOMER_STAY_MS = 3000;
export const CUSTOMER_MIN = 5000;
export const CUSTOMER_MAX = 8000;
export const MAX_COINS = 15;
export const MAX_SKY = 2;
export const COMPANY_UNLOCK_RESIGNS = 6;
export const RETIRE_THRESHOLD = 600000;

export const CUSTOMERS = [
    { id: "parachute", company: 0, name: "空降主管", title: "PPT 戰神", emoji: "🪂", tone: "#94a3b8", desc: "不懂業務但很懂畫組織圖，第一天就帶來全新的加班制度。", quotes: ["我不懂技術，但我懂管理。", "辛苦了，這個今天下班前給我。"] },
    { id: "pm459", company: 0, name: "急件 PM", title: "4:59 壓線魔人", emoji: "💣", tone: "#f59e0b", desc: "每天下午四點五十九分，都會準時發現明天早上要交的急件。", quotes: ["很簡單吧？明天早上要。", "需求沒有變，只是全部重做。"] },
    { id: "copier", company: 0, name: "影印機殺手", title: "卡紙裝死王", emoji: "🖨️", tone: "#a3a3a3", desc: "影印機卡紙或缺紙時，他會用最優雅的步伐轉身離開。", quotes: ["咦？我剛印的時候還好好的。", "這台本來就壞了吧。"] },
    { id: "director", company: 1, name: "無結論總監", title: "對齊永動機", emoji: "🌀", tone: "#818cf8", desc: "開會兩小時講了八百個英文單字，唯一結論是下次再開會。", quotes: ["我們來對齊一下顆粒度。", "這題我們會後再 Sync。"] },
    { id: "groupbuy", company: 1, name: "團購慣犯", title: "飲料錢失憶症", emoji: "🧋", tone: "#f9a8d4", desc: "永遠記得加一跟吸管要粗的，永遠忘記轉帳這件事。", quotes: ["下次一起給你，我記著呢！", "咦？我以為我轉了？"] },
    { id: "keyboard", company: 1, name: "拆彈鄰座", title: "青軸重砲手", emoji: "⌨️", tone: "#64748b", desc: "敲鍵盤的力道與氣勢，像在拆除一顆剩三秒引爆的炸彈。", quotes: ["不好意思，這把紅軸算安靜了。", "我這樣敲比較有生產力。"] },
    { id: "areyoufree", company: 2, name: "有空嗎專員", title: "廢話起手式", emoji: "💬", tone: "#38bdf8", desc: "私訊永遠只傳「在嗎」，等你回覆後才開始打三百字長文。", quotes: ["你現在有空嗎？", "方便耽誤你一分鐘嗎？（一小時後）"] },
    { id: "vague", company: 2, name: "通靈許願池", title: "要那種感覺", emoji: "🔮", tone: "#fbbf24", desc: "說不出具體要什麼，但你做出來的每一版他都說「感覺不對」。", quotes: ["我要那種低調又奢華的感覺。", "你先做幾版讓我感覺一下。"] },
    { id: "read", company: 2, name: "已讀不回主管", title: "訊息黑洞", emoji: "👻", tone: "#60a5fa", desc: "你的急件訊息已送達，但他的靈魂永遠處於未讀狀態。", quotes: ["我看到再說。", "這件事我不是早就講過了嗎？"] },
    { id: "weekly", company: 3, name: "週報產生器", title: "Ctrl+V 大師", emoji: "📊", tone: "#34d399", desc: "每週五下午四點開始考古，複製上週的週報改個日期就交差。", quotes: ["這週進度：持續推進中。", "細節我們下週再展開。"] },
    { id: "clock", company: 3, name: "加班表演家", title: "最後一盞燈", emoji: "🦉", tone: "#fb923c", desc: "白天都在逛網拍，晚上六點準時開始敲鍵盤演給老闆看。", quotes: ["你先走，我留下來關燈。", "沒事，我習慣晚點回家。"] },
    { id: "meeting", company: 3, name: "會議室霸主", title: "預約到明年", emoji: "🚪", tone: "#a78bfa", desc: "唯一有窗戶的會議室永遠被他借走，走過去看卻只有他一個人在睡覺。", quotes: ["這間我借到六點喔。", "我在裡面進行一個腦力激盪。"] },
    { id: "scope", company: 4, name: "變更女王", title: "昨天的不算", emoji: "🔁", tone: "#f472b6", desc: "唯一不變的真理，就是她昨天剛簽核的需求今天又要改。", quotes: ["這個方向我們再微調一下。", "我覺得還是第一版比較好耶。"] },
    { id: "duty", company: 4, name: "責任制傳教士", title: "下班是原罪", emoji: "📜", tone: "#facc15", desc: "深信責任制可以治百病，尤其是你準時下班的壞習慣。", quotes: ["我們是責任制喔，要有彈性。", "事情做完才能走，這叫專業。"] },
    { id: "gossip", company: 4, name: "茶水間站長", title: "人形廣播電台", emoji: "☕", tone: "#2dd4bf", desc: "全公司誰要離職、誰在曖昧，都比人資公告早三天傳到他耳裡。", quotes: ["這件事我只跟你說，別傳出去。", "我也是聽別人說的啦！"] },
    { id: "taichi", company: 5, name: "太極宗師", title: "全自動甩鍋機", emoji: "☯️", tone: "#f87171", desc: "出事時推得比誰都乾淨，領功勞時站得比誰都前面。", quotes: ["這塊當初不是我負責的喔。", "我以為你有跟他們確認過？"] },
    { id: "remote", company: 5, name: "遠端消失術師", title: "訊號永遠不良", emoji: "🏠", tone: "#93c5fd", desc: "視訊會議永遠麥克風壞掉，但 Steam 遊戲上線時間非常穩定。", quotes: ["喂？我這邊訊號不太好……", "不好意思，剛剛有人說話嗎？"] },
    { id: "glass", company: 5, name: "玻璃心同事", title: "被害妄想症", emoji: "🫧", tone: "#f9a8d4", desc: "只是請他補個資料，他卻覺得全世界都在針對他。", quotes: ["好，都是我的錯可以了吧？", "你講話一定要這麼大聲嗎？"] },
    { id: "exboss", company: 6, name: "前老闆工讀生", title: "情勒召喚師", emoji: "🧟", tone: "#fca5a5", desc: "以前是你老闆，現在是你的員工，但還是覺得你欠他一份免費售後服務。", quotes: ["這個你以前做的，順手改一下。", "當初我也滿照顧你的吧？"] },
    { id: "freeloader", company: 6, name: "免費仔員工", title: "順便做一下", emoji: "🫠", tone: "#fcd34d", desc: "把公司當免費資源，最喜歡用「以後一起努力」當作努力工作的替代品。", quotes: ["公司冷氣這麼涼，我多待一小時順便幫行動電源充電。", "這個專案太簡單了，交給新人練手就好，我負責精神支持！"] },
  ];

export const GENERAL_COIN_WEIGHTS = [70, 25, 5];
export const HOME_COIN_WEIGHTS = [0, 55, 45];
  CUSTOMERS.forEach((customer) => {
    customer.coinWeights = [...GENERAL_COIN_WEIGHTS];
    customer.homeCoinWeights = [...HOME_COIN_WEIGHTS];
  });

export const STUDIO_IDS = new Set([
    "pm459",
    "areyoufree",
    "vague",
    "scope",
    "taichi",
    "remote",
    "glass",
    "exboss",
    "freeloader",
  ]);

export const CUSTOMER_ID_ALIASES = {
    simple: "vague",
    friday: "taichi",
    pie: "glass",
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
    { min: 1, title: "資深背鍋專員", multiplier: 1.2, comment: "以為換一間公司就會變好，結果只是換個地方繼續扛鍋。" },
    { min: 2, title: "茶水間地縛靈", multiplier: 1.4, comment: "每天在茶水間待的時間比座位還長，咖啡機是你的神主牌。" },
    { min: 3, title: "薪水小偷大師", multiplier: 1.6, comment: "帶薪拉屎時間精準控制在每日 45 分鐘的完美主義者。" },
    { min: 4, title: "帶薪拉屎專家", multiplier: 1.8, comment: "把廁所當辦公室，帶薪沉澱是每日最重要的專案。" },
    { min: 5, title: "準時下班刺客", multiplier: 2.0, comment: "18:00 一到就消失，主管回頭只剩一張空椅。" },
    { min: 6, title: "血汗慣老闆", multiplier: 3.0, comment: "終於自己當老闆，現在換你說「我們是大家庭」了。" },
  ];

export const COMPANIES = [
    { className: "company-0", short: "A 公司", name: "勉強科技", motto: "我們是大家庭", kpi: "KPI：活下去" },
    { className: "company-1", short: "B 公司", name: "共體生技", motto: "彈性工時", kpi: "KPI：共體時艱" },
    { className: "company-2", short: "C 公司", name: "幸福傳產", motto: "能者多勞", kpi: "KPI：幸福加班" },
    { className: "company-3", short: "D 公司", name: "深網科技", motto: "員工是最大資產", kpi: "KPI：資產活化" },
    { className: "company-4", short: "E 公司", name: "畫餅文創", motto: "給年輕人舞台", kpi: "KPI：吃餅充飢" },
    { className: "company-5", short: "F 公司", name: "責任制顧問", motto: "事做完就能走", kpi: "KPI：永遠做不完" },
    { className: "company-9", short: "G 公司", name: "自己的工作室", motto: "終於自己當老闆", kpi: "KPI：壓榨員工" },
  ];

export const COMPANY_RULES = {
  3: {
    label: "資產活化",
    desc: "顧客收入 +20%，但理智消耗 +15%。",
    customerIncomeMultiplier: 1.2,
    energyDrainMultiplier: 1.15,
  },
  4: {
    label: "年輕人的舞台",
    desc: "顧客來得更快，但單筆收入較低。",
    customerSpeedMultiplier: 1.3,
    customerIncomeMultiplier: 0.85,
  },
  5: {
    label: "責任制",
    desc: "Boss 更常出現、獎勵更高，但咖啡恢復較少。",
    bossIntervalScale: 0.8,
    bossIncomeMultiplier: 1.25,
    coffeeGainMultiplier: 0.8,
  },
};

export const COMPANY_SIGNATURE_EVENTS = {
  3: {
    id: "deepweb_asset",
    title: "人資把你列進「員工資產活化」簡報！",
    desc: "倒數結束前，選一個證明自己還有產值的方式。",
    soft: { role: "穩健派", action: "主動補上報表，證明自己不是閒置資產", reward: 45, energy: 4 },
    hard: { role: "硬漢派", action: "反問人資：所以資產可以提折舊嗎？", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
  },
  4: {
    id: "young_stage",
    title: "老闆給你一個「年輕人的舞台」，但沒有預算！",
    desc: "倒數結束前，選一個接受舞台的方式。",
    soft: { role: "穩健派", action: "默默接下，當作練功", reward: 45, energy: 4 },
    hard: { role: "硬漢派", action: "問「舞台有附加班費嗎？」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
  },
  5: {
    id: "responsibility_friday",
    title: "週五 17:59，客戶說「這個很簡單，下週一早上要」！",
    desc: "倒數結束前，選一個下班前的求生姿勢。",
    soft: { role: "穩健派", action: "微笑答應，週末再來想辦法", reward: 45, energy: 4 },
    hard: { role: "硬漢派", action: "回覆「責任制不是無限制，週一上班處理」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
  },
};

export const AUTO_COLLECT_INTERVAL_MS = 20000;
export const INTERN_UNLOCK_COMPANY_INDEX = 4;
export const INTERN_COLLECT_INTERVAL_MS = 60000;

export const OFFICE_LEVELS = [
  { level: 1, name: "極簡出租屋", theme: "冷灰牆 × 白板黑框 × 塑膠盆栽", multiplier: 1, cost: 0, revenue: 0 },
  { level: 2, name: "北歐植栽風", theme: "鼠尾草綠牆 × 軟木佈告欄 × 龜背芋", multiplier: 1.15, cost: 20000, revenue: 20000, retireDiscount: 25000 },
  { level: 3, name: "英倫書齋風", theme: "奶茶牆 × 暖光燈箱板 × 黃金葛", multiplier: 1.3, cost: 40000, revenue: 60000, retireDiscount: 50000 },
  { level: 4, name: "科技未來城", theme: "冰川霧藍牆 × 磨砂玻璃板 × 仙人掌", multiplier: 1.5, cost: 70000, revenue: 120000, retireDiscount: 100000, colors: { wall: "#DCE6F2", boardBg: "#FFFFFF", boardBorder: "#0284C7", accent: "#528B66" } },
  { level: 5, name: "白金輕奢風", theme: "暖白石紋牆 × 黑金框公告欄 × 琴葉榕", multiplier: 1.8, cost: 120000, revenue: 200000, retireDiscount: 330000, colors: { wall: "#F3EFEA", boardBg: "#FFFFFF", boardBorder: "#C5A059", accent: "#2D5A36" } },
];

export const RANDOM_EVENTS = {
    weekday: [
      {
        id: "emp_wd_slacking",
        title: "正在摸魚時，主管突然出現在你背後！",
        desc: "倒數結束前，選一個切換手速。",
        soft: { role: "穩健派", action: "瞬間切回 Excel 假裝在核對報表", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "淡定說這是在幫公司做競品市場調查", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_potluck",
        title: "福委會發起每人自掏腰包 500 元幫主管慶生！",
        desc: "倒數結束前，選一個合群程度。",
        soft: { role: "穩健派", action: "默默轉帳五百元當作花錢消災", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "回覆「我最近吃土，精神上祝福主管生日快樂」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "urgent_meeting",
        title: "PM 突然發起一個「簡單對齊一下」的會議！",
        desc: "倒數結束前，選一個應對態度。",
        soft: { role: "穩健派", action: "帶筆記本進去瘋狂點頭", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "直接問這件事不能打字嗎", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "groupchat",
        title: "雷包同事在群組 @你 幫忙收尾！",
        desc: "倒數結束前，選一個回應招式。",
        soft: { role: "穩健派", action: "禮貌回覆晚點再看", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "截圖證據直接甩回去", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_wd_credit_steal",
        title: "開會時，隔壁部門主管把你的提案講成他的功勞！",
        desc: "倒數結束前，選一個反擊力道。",
        soft: { role: "穩健派", action: "會後私下把原始檔案寄給大老闆看", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "當場舉手發問「這跟我上週給你的版本一樣嗎？」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
    ],
    weekend: [
      {
        id: "weekend_msg",
        title: "在群組收到「在嗎？」的奪命連環敲！",
        desc: "倒數結束前，選一個反應速度。",
        soft: { role: "穩健派", action: "裝作沒看到等週一再回", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "貼出勞基法加班費計算公式", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_teambuilding",
        title: "部門群組突然投票「下週六自願參加淨灘團建活動」！",
        desc: "倒數結束前，選一個表態方式。",
        soft: { role: "穩健派", action: "立刻投票說那天剛好有事", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "在群組詢問「請問算雙倍加班費還是補休？」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_ot_blame",
        title: "被拉進緊急群組，行銷部把出包責任全推給你們組！",
        desc: "倒數結束前，選一個甩鍋防禦。",
        soft: { role: "穩健派", action: "禮貌回覆「我們週一上班會再仔細核對流程」", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "直接把週五他們自己確認簽核的紀錄截圖置頂公告", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_boss_idea",
        title: "老闆在群組丟了一篇長文連結並標記全員「大家有空看看，很有啟發」！",
        desc: "倒數結束前，選一個捧場姿勢。",
        soft: { role: "穩健派", action: "連點都沒點開就先回一排「謝謝老闆分享！受用無窮」", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "反問「請問這篇的重點跟我們下季調薪有關嗎？」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
      {
        id: "emp_we_survey",
        title: "福委會在群組催促「請大家今天內填完員工旅遊意願調查表」！",
        desc: "倒數結束前，選一個填寫方式。",
        soft: { role: "穩健派", action: "隨便勾選「不參加」然後默默潛水", reward: 45, energy: 4 },
        hard: { role: "硬漢派", action: "在備註欄填寫「可以把旅遊補助直接折現發薪水嗎？」", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
      },
    ],
  };

export const J_BOSS_SCENARIOS = [
    {
      id: "resignation",
      title: "員工拿著辭呈靠近你的辦公室！",
      desc: "倒數結束前，選一個留才話術。",
      soft: { role: "穩健派", action: "畫一張超大願景餅", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "直接批准讓他走", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0, note: "省下薪水但自己要加班" },
    },
    {
      id: "inspection",
      title: "勞動局稽查員已經到一樓大廳！",
      desc: "倒數結束前，選一個應對姿勢。",
      soft: { role: "穩健防守派", action: "火速藏好AB打卡表", reward: 45, energy: 4 },
      hard: { role: "硬漢正面剛", action: "硬拗這叫責任制彈性", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
    },
    {
      id: "database",
      title: "雷包員工把正式資料庫刪了！",
      desc: "倒數結束前，選一個危機處理。",
      soft: { role: "穩健派", action: "微笑說沒事重做就好", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "當場開噴扣年終", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
    },
    {
      id: "office_ac",
      title: "下午兩點全辦公室冷氣突然壞掉，員工躁動中！",
      desc: "倒數結束前，選一個降溫對策。",
      soft: { role: "穩健派", action: "全體請喝十元麥香紅茶並宣導心靜自然涼", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "宣布大家現在就當作免費在做三溫暖排毒", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
    },
    {
      id: "black_heart_post",
      title: "匿名靠北版出現爆料你工作室的爆紅黑特文！",
      desc: "倒數結束前，選一個公關手段。",
      soft: { role: "穩健派", action: "派人資假裝成路人留言洗地護航", reward: 45, energy: 4 },
      hard: { role: "硬漢派", action: "全公司發信警告抓到爆料者直接法務見", reward: 70, energy: 8, failEnergy: -8, chance: 0.7, failReward: 0 },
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
        <text x="50" y="56" text-anchor="middle" font-size="15" font-weight="900" fill="#ffffff">加薪</text>
      </svg></span>`,
    },
    {
      id: "daily_meeting",
      label: "五點準備下班，點擊召開同步會議",
      html: `<span class="sky-object-inner"><span class="sky-card meeting"><span>17:00</span><strong>順便開個會</strong><small>很快十分鐘就好</small></span></span>`,
    },
    {
      id: "slack",
      label: "Slack 群組已讀不回，點擊 @all 奪命連環催",
      html: `<span class="sky-object-inner"><span class="sky-card slack"><span class="slack-icon">#</span><span class="slack-dot">已讀不回</span><small>3 分鐘前</small></span></span>`,
    },
  ];
