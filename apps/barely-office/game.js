(() => {
  "use strict";

  const SAVE_KEY = "barely-office.save.v1";
  const COFFEE_COST = 10;
  const COFFEE_GAIN = 20;
  const CAFFEINE_MS = 10000;
  const ENERGY_DRAIN = 0.15;
  const MONDAY_DRAIN_MULTIPLIER = 1.15;
  const PAT_HEAL = 1;
  const PAT_HEAL_COOLDOWN_MS = 6000;
  const FRIDAY_INCOME_MULTIPLIER = 1.5;
  const MONTH_END_EXTRA_COIN_CHANCE = 0.4;
  const BOSS_MIN_MS = 45000;
  const BOSS_MAX_MS = 60000;
  const BOSS_WINDOW_MS = 4000;
  const BOSS_IDLE_GRACE_MS = 20000;
  const CUSTOMER_STAY_MS = 3000;
  const CUSTOMER_MIN = 5000;
  const CUSTOMER_MAX = 8000;
  const MAX_COINS = 15;
  const MAX_SKY = 2;
  const COMPANY_UNLOCK_RESIGNS = 9;
  const RETIRE_THRESHOLD = 1000000;

  const CUSTOMERS = [
    { id: "parachute", company: 0, name: "空降主管", title: "PPT 戰神", emoji: "🪂", tone: "#94a3b8", desc: "不懂業務但很懂畫組織圖，第一天就帶來全新的加班制度。", quotes: ["我不懂技術，但我懂管理。", "辛苦了，這個今天下班前給我。"] },
    { id: "pm529", company: 0, name: "急件 PM", title: "5:29 壓線魔人", emoji: "💣", tone: "#f59e0b", desc: "每天下午五點二十九分，都會準時發現明天早上要交的急件。", quotes: ["很簡單吧？明天早上要。", "需求沒有變，只是全部重做。"] },
    { id: "copier", company: 1, name: "影印機殺手", title: "卡紙裝死王", emoji: "🖨️", tone: "#a3a3a3", desc: "影印機卡紙或缺紙時，他會用最優雅的步伐轉身離開。", quotes: ["咦？我剛印的時候還好好的。", "這台本來就壞了吧。"] },
    { id: "director", company: 1, name: "無結論總監", title: "對齊永動機", emoji: "🌀", tone: "#818cf8", desc: "開會兩小時講了八百個英文單字，唯一結論是下次再開會。", quotes: ["我們來對齊一下顆粒度。", "這題我們會後再 Sync。"] },
    { id: "groupbuy", company: 2, name: "團購慣犯", title: "飲料錢失憶症", emoji: "🧋", tone: "#f9a8d4", desc: "永遠記得加一跟吸管要粗的，永遠忘記轉帳這件事。", quotes: ["下次一起給你，我記著呢！", "咦？我以為我轉了？"] },
    { id: "keyboard", company: 2, name: "拆彈鄰座", title: "青軸重砲手", emoji: "⌨️", tone: "#64748b", desc: "敲鍵盤的力道與氣勢，像在拆除一顆剩三秒引爆的炸彈。", quotes: ["不好意思，這把紅軸算安靜了。", "我這樣敲比較有生產力。"] },
    { id: "areyoufree", company: 3, name: "有空嗎專員", title: "廢話起手式", emoji: "💬", tone: "#38bdf8", desc: "私訊永遠只傳「在嗎」，等你回覆後才開始打三百字長文。", quotes: ["你現在有空嗎？", "方便耽誤你一分鐘嗎？（一小時後）"] },
    { id: "vague", company: 3, name: "通靈許願池", title: "要那種感覺", emoji: "🔮", tone: "#fbbf24", desc: "說不出具體要什麼，但你做出來的每一版他都說「感覺不對」。", quotes: ["我要那種低調又奢華的感覺。", "你先做幾版讓我感覺一下。"] },
    { id: "read", company: 4, name: "已讀不回主管", title: "訊息黑洞", emoji: "👻", tone: "#60a5fa", desc: "你的急件訊息已送達，但他的靈魂永遠處於未讀狀態。", quotes: ["我看到再說。", "這件事我不是早就講過了嗎？"] },
    { id: "weekly", company: 4, name: "週報產生器", title: "Ctrl+V 大師", emoji: "📊", tone: "#34d399", desc: "每週五下午四點開始考古，複製上週的週報改個日期就交差。", quotes: ["這週進度：持續推進中。", "細節我們下週再展開。"] },
    { id: "clock", company: 5, name: "加班表演家", title: "最後一盞燈", emoji: "🦉", tone: "#fb923c", desc: "白天都在逛網拍，晚上六點準時開始敲鍵盤演給老闆看。", quotes: ["你先走，我留下來關燈。", "沒事，我習慣晚點回家。"] },
    { id: "meeting", company: 5, name: "會議室霸主", title: "預約到明年", emoji: "🚪", tone: "#a78bfa", desc: "唯一有窗戶的會議室永遠被他借走，走過去看卻只有他一個人在睡覺。", quotes: ["這間我借到六點喔。", "我在裡面進行一個腦力激盪。"] },
    { id: "scope", company: 6, name: "變更女王", title: "昨天的不算", emoji: "🔁", tone: "#f472b6", desc: "唯一不變的真理，就是她昨天剛簽核的需求今天又要改。", quotes: ["這個方向我們再微調一下。", "我覺得還是第一版比較好耶。"] },
    { id: "duty", company: 6, name: "責任制傳教士", title: "下班是原罪", emoji: "📜", tone: "#facc15", desc: "深信責任制可以治百病，尤其是你準時下班的壞習慣。", quotes: ["我們是責任制喔，要有彈性。", "事情做完才能走，這叫專業。"] },
    { id: "gossip", company: 7, name: "茶水間站長", title: "人形廣播電台", emoji: "☕", tone: "#2dd4bf", desc: "全公司誰要離職、誰在曖昧，都比人資公告早三天傳到他耳裡。", quotes: ["這件事我只跟你說，別傳出去。", "我也是聽別人說的啦！"] },
    { id: "taichi", company: 7, name: "太極宗師", title: "全自動甩鍋機", emoji: "☯️", tone: "#f87171", desc: "出事時推得比誰都乾淨，領功勞時站得比誰都前面。", quotes: ["這塊當初不是我負責的喔。", "我以為你有跟他們確認過？"] },
    { id: "remote", company: 8, name: "遠端消失術師", title: "訊號永遠不良", emoji: "🏠", tone: "#93c5fd", desc: "視訊會議永遠麥克風壞掉，但 Steam 遊戲上線時間非常穩定。", quotes: ["喂？我這邊訊號不太好……", "不好意思，剛剛有人說話嗎？"] },
    { id: "glass", company: 8, name: "玻璃心同事", title: "被害妄想症", emoji: "🫧", tone: "#f9a8d4", desc: "只是請他補個資料，他卻覺得全世界都在針對他。", quotes: ["好，都是我的錯可以了吧？", "你講話一定要這麼大聲嗎？"] },
    { id: "exboss", company: 9, name: "幽靈前老闆", title: "情勒召喚師", emoji: "🧟", tone: "#fca5a5", desc: "你都離職半年了，他還是覺得你欠公司一份免費售後服務。", quotes: ["這個你以前做的，順手改一下。", "當初我也滿照顧你的吧？"] },
    { id: "freeloader", company: 9, name: "免費仔客戶", title: "順便做一下", emoji: "🫠", tone: "#fcd34d", desc: "預算掛零但夢想很大，最喜歡用「以後長期合作」當作貨幣。", quotes: ["這個很簡單，應該不用收錢吧？", "先做一版看看，喜歡再談預算。"] },
  ];

  const GENERAL_COIN_WEIGHTS = [70, 25, 5];
  const HOME_COIN_WEIGHTS = [0, 55, 45];
  CUSTOMERS.forEach((customer) => {
    customer.coinWeights = [...GENERAL_COIN_WEIGHTS];
    customer.homeCoinWeights = [...HOME_COIN_WEIGHTS];
  });

  const J_STUDIO_IDS = new Set([
    "pm529",
    "areyoufree",
    "vague",
    "scope",
    "taichi",
    "remote",
    "glass",
    "exboss",
    "freeloader",
  ]);

  const CUSTOMER_ID_ALIASES = {
    simple: "vague",
    friday: "taichi",
    pie: "glass",
  };

  const QUOTES = [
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
    "我的血管裡流的不是血，是特大杯冰美式。",
    "理智線這種東西，每天早上打卡就已經斷一半了。",
    "週末值班的意義，就是證明公司沒我不行，但加薪可以。",
    "離職申請書早就寫好了，只差戶頭裡的幾個零。",
    "別跟我談格局，我的格局只剩這張辦公桌的大小。",
    "能用錢解決的事情都不是問題，問題是我沒錢。",
    "所謂的能者多勞，就是能幹的人被操到過勞。",
  ];

  const RECEIPT_COMMENTS = [
    "有上班就算贏，至少今天還沒遞辭呈。",
    "你的努力公司都看見了，只是假裝沒看見。",
    "薪水是精神賠償費，記得按時服用。",
    "今天也活著下班，值得一張收據。",
    "再撐一下，年終就在明年等你。",
    "這張收據不能報稅，但可以提醒你為什麼想離職。",
  ];

  const RAGE_COMMENTS = [
    "不是抗壓性低，是這份工作不值得你高血壓。",
    "理智線斷得很乾脆，像公司對你的承諾。",
    "你終於做出今天最有生產力的決定。",
    "休息不是逃避，是把靈魂從會議室救出來。",
    "這次沒有加薪，但至少加了一點勇氣。",
  ];

  const RANKS = [
    { min: 0, title: "試用期免洗筷", multiplier: 1.0, comment: "剛進公司眼裡還有光，還沒見識過人間險惡。" },
    { min: 1, title: "資深背鍋專員", multiplier: 1.2, comment: "以為換一間公司就會變好，結果只是換個地方繼續扛鍋。" },
    { min: 2, title: "茶水間地縛靈", multiplier: 1.4, comment: "每天在茶水間待的時間比座位還長，咖啡機是你的神主牌。" },
    { min: 3, title: "薪水小偷大師", multiplier: 1.6, comment: "帶薪拉屎時間精準控制在每日 45 分鐘的完美主義者。" },
    { min: 4, title: "帶薪拉屎專家", multiplier: 1.8, comment: "把廁所當辦公室，帶薪沉澱是每日最重要的專案。" },
    { min: 5, title: "準時下班刺客", multiplier: 2.0, comment: "18:00 一到就消失，主管回頭只剩一張空椅。" },
    { min: 6, title: "勞動部常客", multiplier: 2.2, comment: "勞基法倒背如流，HR 看到你的背影都會微微發抖。" },
    { min: 7, title: "資遣費精算師", multiplier: 2.4, comment: "資遣費、預告期、特休折現，全部算得比公司還清楚。" },
    { min: 8, title: "勞基法行走法典", multiplier: 2.6, comment: "你走進會議室，法務就開始冒冷汗。" },
    { min: 9, title: "一人血汗慣老闆", multiplier: 3.0, comment: "終於自己當老闆，才發現最血汗的老闆是自己。" },
  ];

  const COMPANIES = [
    { className: "company-0", short: "A 公司", name: "勉強科技", motto: "我們是大家庭", kpi: "KPI：活下去" },
    { className: "company-1", short: "B 公司", name: "共體生技", motto: "彈性工時", kpi: "KPI：共體時艱" },
    { className: "company-2", short: "C 公司", name: "幸福傳產", motto: "共體時艱", kpi: "KPI：幸福加班" },
    { className: "company-3", short: "D 公司", name: "深網科技", motto: "員工是最大資產", kpi: "KPI：資產活化" },
    { className: "company-4", short: "E 公司", name: "畫餅文創", motto: "給年輕人舞台", kpi: "KPI：吃餅充飢" },
    { className: "company-5", short: "F 公司", name: "責任制顧問", motto: "事做完就能走", kpi: "KPI：永遠做不完" },
    { className: "company-6", short: "G 公司", name: "佛系金融", motto: "功德無量", kpi: "KPI：用愛發電" },
    { className: "company-7", short: "H 公司", name: "狼性電商", motto: "擁抱變化", kpi: "KPI：凌晨回訊息" },
    { className: "company-8", short: "I 公司", name: "家族控股", motto: "老闆不會虧待你", kpi: "KPI：明年一定調薪" },
    { className: "company-9", short: "J 公司", name: "自己的工作室", motto: "終於自己當老闆", kpi: "KPI：努力壓榨自己" },
  ];

  const RANDOM_EVENTS = {
    weekday: [
      {
        id: "emp_wd_slacking",
        title: "正在摸魚時，主管突然出現在你背後！",
        desc: "倒數結束前，選一個切換手速。",
        soft: { role: "穩健派", action: "瞬間切回 Excel 假裝在核對報表", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "淡定說這是在幫公司做競品市場調查", reward: 90, energy: -15 },
      },
      {
        id: "emp_wd_potluck",
        title: "福委會發起每人自掏腰包 500 元幫主管慶生！",
        desc: "倒數結束前，選一個合群程度。",
        soft: { role: "穩健派", action: "默默轉帳五百元當作花錢消災", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "回覆「我最近吃土，精神上祝福主管生日快樂」", reward: 90, energy: -15 },
      },
      {
        id: "urgent_meeting",
        title: "PM 突然發起一個「簡單對齊一下」的會議！",
        desc: "倒數結束前，選一個應對態度。",
        soft: { role: "穩健派", action: "帶筆記本進去瘋狂點頭", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "直接問這件事不能打字嗎", reward: 90, energy: -15 },
      },
      {
        id: "groupchat",
        title: "雷包同事在群組 @你 幫忙收尾！",
        desc: "倒數結束前，選一個回應招式。",
        soft: { role: "穩健派", action: "禮貌回覆晚點再看", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "截圖證據直接甩回去", reward: 90, energy: -15 },
      },
      {
        id: "emp_wd_credit_steal",
        title: "開會時，隔壁部門主管把你的提案講成他的功勞！",
        desc: "倒數結束前，選一個反擊力道。",
        soft: { role: "穩健派", action: "會後私下把原始檔案寄給大老闆看", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "當場舉手發問「這跟我上週給你的版本一樣嗎？」", reward: 90, energy: -15 },
      },
    ],
    weekend: [
      {
        id: "weekend_msg",
        title: "在群組收到「在嗎？」的奪命連環敲！",
        desc: "倒數結束前，選一個反應速度。",
        soft: { role: "穩健派", action: "裝作沒看到等週一再回", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "貼出勞基法加班費計算公式", reward: 90, energy: -15 },
      },
      {
        id: "emp_we_teambuilding",
        title: "部門群組突然投票「下週六自願參加淨灘團建活動」！",
        desc: "倒數結束前，選一個表態方式。",
        soft: { role: "穩健派", action: "立刻投票說那天剛好有事", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "在群組詢問「請問算雙倍加班費還是補休？」", reward: 90, energy: -15 },
      },
      {
        id: "emp_we_ot_blame",
        title: "被拉進緊急群組，行銷部把出包責任全推給你們組！",
        desc: "倒數結束前，選一個甩鍋防禦。",
        soft: { role: "穩健派", action: "禮貌回覆「我們週一上班會再仔細核對流程」", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "直接把週五他們自己確認簽核的紀錄截圖置頂公告", reward: 90, energy: -15 },
      },
      {
        id: "emp_we_boss_idea",
        title: "老闆在群組丟了一篇長文連結並標記全員「大家有空看看，很有啟發」！",
        desc: "倒數結束前，選一個捧場姿勢。",
        soft: { role: "穩健派", action: "連點都沒點開就先回一排「謝謝老闆分享！受用無窮」", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "反問「請問這篇的重點跟我們下季調薪有關嗎？」", reward: 90, energy: -15 },
      },
      {
        id: "emp_we_survey",
        title: "福委會在群組催促「請大家今天內填完員工旅遊意願調查表」！",
        desc: "倒數結束前，選一個填寫方式。",
        soft: { role: "穩健派", action: "隨便勾選「不參加」然後默默潛水", reward: 45, energy: 8 },
        hard: { role: "硬漢派", action: "在備註欄填寫「可以把旅遊補助直接折現發薪水嗎？」", reward: 90, energy: -15 },
      },
    ],
  };

  const J_BOSS_SCENARIOS = [
    {
      id: "resignation",
      title: "員工拿著辭呈靠近你的辦公室！",
      desc: "倒數結束前，選一個留才話術。",
      soft: { role: "穩健派", action: "畫一張超大願景餅", reward: 45, energy: 8 },
      hard: { role: "硬漢派", action: "直接批准讓他走", reward: 90, energy: -15, note: "省下薪水但自己要加班" },
    },
    {
      id: "inspection",
      title: "勞動局稽查員已經到一樓大廳！",
      desc: "倒數結束前，選一個應對姿勢。",
      soft: { role: "穩健防守派", action: "火速藏好AB打卡表", reward: 45, energy: 8 },
      hard: { role: "硬漢正面剛", action: "硬拗這叫責任制彈性", reward: 90, energy: -15 },
    },
    {
      id: "database",
      title: "雷包員工把正式資料庫刪了！",
      desc: "倒數結束前，選一個危機處理。",
      soft: { role: "穩健派", action: "微笑說沒事重做就好", reward: 45, energy: 8 },
      hard: { role: "硬漢派", action: "當場開噴扣年終", reward: 90, energy: -15 },
    },
    {
      id: "office_ac",
      title: "下午兩點全辦公室冷氣突然壞掉，員工躁動中！",
      desc: "倒數結束前，選一個降溫對策。",
      soft: { role: "穩健派", action: "全體請喝十元麥香紅茶並宣導心靜自然涼", reward: 45, energy: 8 },
      hard: { role: "硬漢派", action: "宣布大家現在就當作免費在做三溫暖排毒", reward: 90, energy: -15 },
    },
    {
      id: "black_heart_post",
      title: "匿名靠北版出現爆料 J 公司的爆紅黑特文！",
      desc: "倒數結束前，選一個公關手段。",
      soft: { role: "穩健派", action: "派人資假裝成路人留言洗地護航", reward: 45, energy: 8 },
      hard: { role: "硬漢派", action: "全公司發信警告抓到爆料者直接法務見", reward: 90, energy: -15 },
    },
  ];

  const WEEKDAY_NOTES = [
    "明天\n記得\n帶面具",
    "開會\n記得\n閉嘴",
    "老闆\n說的\n都對",
    "不要\n眼神\n接觸",
    "裝忙\n眉頭\n皺緊",
    "力拼\n準時\n下班",
    "群組\n一律\n沒看到",
  ];

  const BOSS_WEEKDAY_NOTES = [
    "早會\n記得\n畫大餅",
    "成本\n還能\n再砍半",
    "加班\n是種\n福報啊",
    "晚上\n又要\n陪客戶",
    "下班\n前再\n改一版",
    "看看\n誰在\n偷懶中",
    "群組\n標記\n所有人",
  ];

  const SKY_TYPES = [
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

  const $ = (id) => document.getElementById(id);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const rand = (min, max) => Math.random() * (max - min) + min;
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const pick = (items) => items[Math.floor(Math.random() * items.length)];
  const toNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  const clampInt = (value, min, max) => Math.round(clamp(toNumber(value), min, max));
  const formatNumber = (value) => Math.round(toNumber(value)).toLocaleString("zh-TW");

  const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const clockTimeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const clockDateFormatter = new Intl.DateTimeFormat("zh-TW", {
    timeZone: "Asia/Taipei",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const clockPartsFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Taipei",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const taipeiDateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });

  function getDayKey(date = new Date()) {
    return dayKeyFormatter.format(date);
  }

  function getTaipeiParts(date = new Date()) {
    const parts = clockPartsFormatter.formatToParts(date);
    const get = (type) => Number(parts.find((part) => part.type === type)?.value || 0);
    return { hour: get("hour"), minute: get("minute") };
  }

  function getTaipeiDateInfo(date = new Date()) {
    const parts = taipeiDateFormatter.formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || "";
    const weekday = get("weekday");
    return {
      year: Number(get("year")),
      month: Number(get("month")),
      day: Number(get("day")),
      weekday,
      weekend: weekday === "Sat" || weekday === "Sun",
    };
  }

  let cachedDayKey = "";
  let cachedDayModifier = null;

  function getDayModifier(date = new Date()) {
    const key = getDayKey(date);
    if (key === cachedDayKey && cachedDayModifier) return cachedDayModifier;
    const { day, weekday, weekend } = getTaipeiDateInfo(date);
    const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
    const friday = weekday === "Fri";
    const monday = weekday === "Mon";
    const monthEnd = day >= 25;
    const labels = [];
    const shortLabels = [];
    if (friday) {
      labels.push("TGIF 收入×1.5");
      shortLabels.push("TGIF×1.5");
    }
    if (monday) {
      labels.push("MON 理智 ×1.15");
      shortLabels.push("MON×1.15");
    }
    if (monthEnd) {
      labels.push("月底 +1 金幣");
      shortLabels.push("月底+1");
    }
    let signText = "與其開會，不如直接下班。";
    if (friday && monthEnd) signText = "TGIF！再撐一下就放假 · 月底吃土加給中";
    else if (friday) signText = "TGIF！再撐一下就放假";
    else if (monday && monthEnd) signText = "Monday blue……月底吃土，拍肩加倍";
    else if (monday) signText = "Monday blue……拍肩打氣回復加倍";
    else if (monthEnd) signText = "月底吃土中……客人加給機率提升";
    let tone = "";
    if ((friday || monday) && monthEnd) tone = "mixed";
    else if (friday) tone = "friday";
    else if (monday) tone = "monday";
    else if (monthEnd) tone = "monthend";

    cachedDayKey = key;
    cachedDayModifier = {
      weekdayIndex,
      friday,
      monday,
      monthEnd,
      weekend,
      coinMultiplier: friday ? FRIDAY_INCOME_MULTIPLIER : 1,
      energyDrainMultiplier: monday ? MONDAY_DRAIN_MULTIPLIER : 1,
      patHealMultiplier: monday ? 2 : 1,
      extraCoinChance: monthEnd ? MONTH_END_EXTRA_COIN_CHANCE : 0,
      label: labels.join(" · "),
      shortLabel: shortLabels.join(" · "),
      signText,
      tone,
    };
    return cachedDayModifier;
  }

  function getCompanyPoolSize() {
    return state.resignCount >= COMPANY_UNLOCK_RESIGNS ? COMPANIES.length : COMPANY_UNLOCK_RESIGNS;
  }

  function getCompany(index = state.resignCount + state.rageQuitCount) {
    const safeIndex = Math.abs(Math.floor(toNumber(index))) % getCompanyPoolSize();
    return COMPANIES[safeIndex];
  }

  function isFinalCompany() {
    return activeCompanyIndex === COMPANIES.length - 1;
  }

  function isUnpaidLeaveToday() {
    return Boolean(state.today.unpaidLeave);
  }

  function markCompanyVisit(index) {
    state.companyVisits[index] = (state.companyVisits[index] || 0) + 1;
  }

  function markRankSeen(index) {
    const safeIndex = Math.min(Math.max(0, Math.floor(toNumber(index))), RANKS.length - 1);
    state.rankSeen[safeIndex] = true;
  }

  function addCompanyCustomers(index) {
    for (const customer of CUSTOMERS.filter((item) => item.company === index)) {
      if (!state.customerPool.includes(customer.id)) state.customerPool.push(customer.id);
    }
  }

  function getCompanyCustomers() {
    const unlockedPool = CUSTOMERS.filter((customer) => state.customerPool.includes(customer.id));
    const pool =
      activeCompanyIndex === COMPANIES.length - 1
        ? unlockedPool.filter((customer) => customer.company === COMPANIES.length - 1 || J_STUDIO_IDS.has(customer.id))
        : unlockedPool.filter((customer) => customer.company !== COMPANIES.length - 1);
    if (pool.length) return pool;
    const fallback = CUSTOMERS.filter((customer) => customer.company === activeCompanyIndex);
    return fallback.length ? fallback : CUSTOMERS;
  }

  function getCustomerCoinWeights(customer) {
    const atHome = customer.company === activeCompanyIndex;
    return (atHome ? customer.homeCoinWeights : customer.coinWeights) || GENERAL_COIN_WEIGHTS;
  }

  function rollCustomerCoins(customer) {
    const weights = getCustomerCoinWeights(customer);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let roll = Math.random() * total;
    for (let index = 0; index < weights.length; index += 1) {
      roll -= weights[index];
      if (roll < 0) return index + 1;
    }
    return 1;
  }

  function getRank(count) {
    const safeCount = Math.max(0, Math.floor(toNumber(count)));
    const base = RANKS[Math.min(safeCount, RANKS.length - 1)];
    const multiplier = safeCount >= 9 ? 3.0 + (safeCount - 9) * 0.2 : base.multiplier;
    return { ...base, multiplier };
  }

  function getResignThreshold(count) {
    const safeCount = Math.max(0, Math.floor(toNumber(count)));
    if (safeCount === 0) return 300;
    if (safeCount === 1) return 800;
    if (safeCount === 2) return 2000;
    return 2000 * Math.pow(2, safeCount - 2);
  }

  function isNightTime(hour, minute) {
    return (hour >= 18 && (hour > 18 || minute >= 30)) || hour < 6;
  }

  function isDeepNight(date = new Date()) {
    const { hour } = getTaipeiParts(date);
    return hour >= 23 || hour < 8;
  }

  function freshToday() {
    return {
      earned: 0,
      customerEarned: 0,
      skyEarned: 0,
      bossEarned: 0,
      served: 0,
      pats: 0,
      coffees: 0,
      dodged: 0,
      bossDodged: 0,
      bossStared: 0,
      bossCaught: 0,
      customers: [],
      unpaidLeave: false,
    };
  }

  function freshLifetime() {
    return {
      earned: 0,
      customerEarned: 0,
      skyEarned: 0,
      bossEarned: 0,
      served: 0,
      pats: 0,
      coffees: 0,
      dodged: 0,
      bossDodged: 0,
      bossStared: 0,
      bossCaught: 0,
      resigns: 0,
      rageQuits: 0,
    };
  }

  const validCustomerIds = new Set(CUSTOMERS.map((customer) => customer.id));

  function normalizeCustomerId(id) {
    return CUSTOMER_ID_ALIASES[id] || id;
  }

  function sanitizeUnlocked(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [rawKey, value] of Object.entries(raw)) {
      const key = normalizeCustomerId(rawKey);
      if (validCustomerIds.has(key) && value) output[key] = true;
    }
    return output;
  }

  function sanitizeVisits(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [rawKey, value] of Object.entries(raw)) {
      const key = normalizeCustomerId(rawKey);
      if (validCustomerIds.has(key)) output[key] = clampInt(value, 0, 99999);
    }
    return output;
  }

  function sanitizeCustomerList(raw) {
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.map(normalizeCustomerId).filter((id) => validCustomerIds.has(id)))];
  }

  function sanitizeCompanyVisits(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < COMPANIES.length) {
        output[index] = clampInt(value, 0, 99999);
      }
    }
    return output;
  }

  function sanitizeRankSeen(raw) {
    const output = {};
    if (!raw || typeof raw !== "object") return output;
    for (const [key, value] of Object.entries(raw)) {
      const index = Number(key);
      if (Number.isInteger(index) && index >= 0 && index < RANKS.length && value) output[index] = true;
    }
    return output;
  }

  function loadState() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    } catch {
      saved = null;
    }
    const source = saved && typeof saved === "object" ? saved : {};
    const todaySource = source.today && typeof source.today === "object" ? source.today : {};
    const lifetimeSource = source.lifetime && typeof source.lifetime === "object" ? source.lifetime : {};

    const merged = {
      coins: clampInt(source.coins ?? 0, 0, 99999999),
      energy: clamp(toNumber(source.energy ?? 100), 0, 100),
      unlocked: sanitizeUnlocked(source.unlocked),
      visits: sanitizeVisits(source.visits),
      companyVisits: sanitizeCompanyVisits(source.companyVisits),
      rankSeen: sanitizeRankSeen(source.rankSeen),
      muted: Boolean(source.muted),
      dayKey: typeof source.dayKey === "string" ? source.dayKey : "",
      today: {
        ...freshToday(),
        earned: clampInt(todaySource.earned, 0, 99999999),
        customerEarned: clampInt(todaySource.customerEarned, 0, 99999999),
        skyEarned: clampInt(todaySource.skyEarned, 0, 99999999),
        bossEarned: clampInt(todaySource.bossEarned, 0, 99999999),
        served: clampInt(todaySource.served, 0, 999999),
        pats: clampInt(todaySource.pats, 0, 999999),
        coffees: clampInt(todaySource.coffees, 0, 999999),
        dodged: clampInt(todaySource.dodged, 0, 999999),
        bossDodged: clampInt(todaySource.bossDodged, 0, 999999),
        bossStared: clampInt(todaySource.bossStared, 0, 999999),
        bossCaught: clampInt(todaySource.bossCaught, 0, 999999),
        customers: sanitizeCustomerList(todaySource.customers),
        unpaidLeave: Boolean(todaySource.unpaidLeave),
      },
      lifetime: {
        ...freshLifetime(),
        earned: clampInt(lifetimeSource.earned, 0, 99999999),
        customerEarned: clampInt(lifetimeSource.customerEarned, 0, 99999999),
        skyEarned: clampInt(lifetimeSource.skyEarned, 0, 99999999),
        bossEarned: clampInt(lifetimeSource.bossEarned, 0, 99999999),
        served: clampInt(lifetimeSource.served, 0, 9999999),
        pats: clampInt(lifetimeSource.pats, 0, 9999999),
        coffees: clampInt(lifetimeSource.coffees, 0, 9999999),
        dodged: clampInt(lifetimeSource.dodged, 0, 9999999),
        bossDodged: clampInt(lifetimeSource.bossDodged, 0, 9999999),
        bossStared: clampInt(lifetimeSource.bossStared, 0, 9999999),
        bossCaught: clampInt(lifetimeSource.bossCaught, 0, 9999999),
        resigns: clampInt(lifetimeSource.resigns, 0, 999999),
        rageQuits: clampInt(lifetimeSource.rageQuits, 0, 999999),
      },
      resignCount: clampInt(source.resignCount ?? 0, 0, 999),
      rageQuitCount: clampInt(source.rageQuitCount ?? 0, 0, 9999),
      companyIndex: clampInt(source.companyIndex ?? -1, -1, COMPANIES.length - 1),
      customerPool: sanitizeCustomerList(source.customerPool),
      retired: Boolean(source.retired),
      retiredAt: typeof source.retiredAt === "string" ? source.retiredAt : "",
    };

    if (!source.lifetime) {
      merged.lifetime.earned = clampInt(source.totalEarned, 0, 99999999);
      merged.lifetime.pats = clampInt(source.pats, 0, 9999999);
      merged.lifetime.coffees = clampInt(source.teas ?? source.coffees, 0, 9999999);
      merged.lifetime.served = clampInt(source.served, 0, 9999999);
    }

    const sourceTotal =
      merged.today.customerEarned + merged.today.skyEarned + merged.today.bossEarned;
    if (!sourceTotal && merged.today.earned) merged.today.customerEarned = merged.today.earned;
    const lifetimeSourceTotal =
      merged.lifetime.customerEarned + merged.lifetime.skyEarned + merged.lifetime.bossEarned;
    if (!lifetimeSourceTotal && merged.lifetime.earned) {
      merged.lifetime.customerEarned = merged.lifetime.earned;
    }

    const currentDayKey = getDayKey();
    const dayChanged = Boolean(merged.dayKey) && merged.dayKey !== currentDayKey;
    if (merged.dayKey !== currentDayKey) {
      merged.dayKey = currentDayKey;
      merged.today = freshToday();
      if (dayChanged) merged.energy = 100;
    } else if (isDeepNight() && getTaipeiParts().hour < 8) {
      merged.energy = 100;
    }

    return merged;
  }

  const state = loadState();

  let sanityRefillDayKey = state.dayKey;

  let activeCompanyIndex =
    state.companyIndex >= 0
      ? Math.min(state.companyIndex, getCompanyPoolSize() - 1)
      : (state.resignCount + state.rageQuitCount) % getCompanyPoolSize();
  state.companyIndex = activeCompanyIndex;
  state.companyVisits[activeCompanyIndex] = Math.max(1, state.companyVisits[activeCompanyIndex] || 0);
  for (const customer of CUSTOMERS) {
    if (state.unlocked[customer.id]) {
      state.companyVisits[customer.company] = Math.max(1, state.companyVisits[customer.company] || 0);
    }
  }
  for (let index = 0; index <= Math.min(state.resignCount, RANKS.length - 1); index += 1) {
    state.rankSeen[index] = true;
  }
  for (const id of Object.keys(state.unlocked)) {
    if (!state.customerPool.includes(id)) state.customerPool.push(id);
  }
  addCompanyCustomers(activeCompanyIndex);

  let incomeCarry = 0;
  let caffeineUntil = 0;
  let caffeineWord = "加班";
  let caffeineWordTimer = null;
  let patUntil = 0;
  let patWord = "還行";
  let patHealAt = 0;
  let bossFaceWord = "";
  let bossFaceUntil = 0;
  let freeWord = "";
  let isFree = false;
  let pendingResign = null;
  let customerTimer = null;
  let customerLeaveTimer = null;
  let skyTimer = null;
  let activeCustomer = null;
  let lastCustomerId = "";
  let toastTimer = null;
  let bubbleTimer = null;
  let saveTimer = null;
  let tickCount = 0;
  let lastTickAt = Date.now();
  let deepNightActive = null;
  let zeroAnnounced = false;
  let resignTimers = [];
  let modalReturnFocus = null;
  let resetting = false;
  let reportOpen = false;
  let collectionOpen = false;
  let resignOpen = false;
  let resignBusy = false;
  let bossOpen = false;
  let bossResolved = false;
  let bossTimer = null;
  let bossTimeout = null;
  let bossCountdownTimer = null;
  let bossDeadline = 0;
  let bossDuration = BOSS_WINDOW_MS;
  let bossReturnFocus = null;
  let activeBossScenario = null;
  let lastBossScenarioId = "";
  let lastInteractionAt = Date.now();

  const dom = {
    phone: $("phone"),
    stage: $("stage"),
    clockDate: $("clockDate"),
    clockTime: $("clockTime"),
    sign: $("sign"),
    signZh: $("signZh"),
    signEn: $("signEn"),
    signSubtitle: $("signSubtitle"),
    dayChip: $("dayChip"),
    posterNote: $("posterNote"),
    whiteboardKicker: $("whiteboardKicker"),
    whiteboardRank: $("whiteboardRank"),
    whiteboardMotto: $("whiteboardMotto"),
    muteButton: $("muteButton"),
    coinCount: $("coinCount"),
    wallet: $("wallet"),
    sanity: $("sanity"),
    sanityFill: $("sanityFill"),
    sanityText: $("sanityText"),
    rankChip: $("rankChip"),
    rankMultiplier: $("rankMultiplier"),
    deskRankTitle: $("deskRankTitle"),
    deskCoffeeFill: $("deskCoffeeFill"),
    resignButton: $("resignButton"),
    rageButton: $("rageButton"),
    employee: $("employee"),
    employeeButton: $("employeeButton"),
    employeeBubble: $("employeeBubble"),
    faceText: $("faceText"),
    skyLayer: $("skyLayer"),
    customerLayer: $("customerLayer"),
    coinLayer: $("coinLayer"),
    hearts: $("hearts"),
    modeChip: $("modeChip"),
    modeTime: $("modeTime"),
    coffeeButton: $("coffeeButton"),
    coffeeCost: $("coffeeCost"),
    patButton: $("patButton"),
    reportButton: $("reportButton"),
    deskReportButton: $("deskReportButton"),
    collectionButton: $("collectionButton"),
    deskFileStack: $("deskFileStack"),
    deskCalendar: $("deskCalendar"),
    calendarCountdown: $("calendarCountdown"),
    toast: $("toast"),
    liveRegion: $("liveRegion"),
    reportModal: $("reportModal"),
    reportClose: $("reportClose"),
    reportStats: $("reportStats"),
    reportItems: $("reportItems"),
    reportCompany: $("reportCompany"),
    reportDayNote: $("reportDayNote"),
    collectionModal: $("collectionModal"),
    collectionClose: $("collectionClose"),
    collectionProgress: $("collectionProgress"),
    collectionCustomerTabCount: $("collectionCustomerTabCount"),
    collectionCompanyTabCount: $("collectionCompanyTabCount"),
    collectionRankTabCount: $("collectionRankTabCount"),
    collectionCustomerCount: $("collectionCustomerCount"),
    collectionCompanyCount: $("collectionCompanyCount"),
    collectionRankCount: $("collectionRankCount"),
    collectionCustomerGrid: $("collectionCustomerGrid"),
    collectionCompanyGrid: $("collectionCompanyGrid"),
    collectionRankGrid: $("collectionRankGrid"),
    receiptPreview: $("receiptPreview"),
    receiptEmpty: $("receiptEmpty"),
    receiptImage: $("receiptImage"),
    makeReceiptButton: $("makeReceiptButton"),
    downloadReceipt: $("downloadReceipt"),
    resignModal: $("resignModal"),
    certificateKicker: $("certificateKicker"),
    certificateTitle: $("certificateTitle"),
    certificateNote: $("certificateNote"),
    certificateCanvas: $("certificateCanvas"),
    downloadCertificate: $("downloadCertificate"),
    rehireButton: $("rehireButton"),
    resignScene: $("resignScene"),
    resignPaperKicker: $("resignPaperKicker"),
    resignPaperTitle: $("resignPaperTitle"),
    resignPaperRank: $("resignPaperRank"),
    resignPaperReason: $("resignPaperReason"),
    resignStamp: $("resignStamp"),
    resignPaperDate: $("resignPaperDate"),
    resignFlash: $("resignFlash"),
    confettiLayer: $("confettiLayer"),
    bossRaid: $("bossRaid"),
    bossTitle: $("bossTitle"),
    bossDesc: $("bossDesc"),
    bossSoftRole: $("bossSoftRole"),
    bossHardRole: $("bossHardRole"),
    bossSoftAction: $("bossSoftAction"),
    bossHardAction: $("bossHardAction"),
    bossSoftReward: $("bossSoftReward"),
    bossHardReward: $("bossHardReward"),
    bossTime: $("bossTime"),
    bossBar: $("bossBar"),
    bossExcel: $("bossExcel"),
    bossStare: $("bossStare"),
  };

  function isCaffeine() {
    return caffeineUntil > Date.now();
  }

  function isPaused() {
    return document.hidden || reportOpen || collectionOpen || resignOpen || bossOpen || !dom.resignScene.hidden;
  }

  function getMultiplier() {
    return getRank(state.resignCount).multiplier;
  }

  function getIncome(base) {
    const caffeineBoost = isCaffeine() ? 2 : 1;
    const dayBoost = getDayModifier().coinMultiplier;
    const exact = base * getMultiplier() * caffeineBoost * dayBoost;
    const total = incomeCarry + exact;
    const whole = Math.floor(total);
    incomeCarry = total - whole;
    return Math.max(1, whole);
  }

  function queueSave() {
    if (saveTimer) return;
    saveTimer = window.setTimeout(() => {
      saveTimer = null;
      persist();
    }, 120);
  }

  function persist() {
    if (resetting) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      /* localStorage can be unavailable on file:// in some browsers */
    }
  }

  function announce(text) {
    if (dom.liveRegion) dom.liveRegion.textContent = text;
  }

  function showToast(text, duration = 2500) {
    if (toastTimer) window.clearTimeout(toastTimer);
    dom.toast.textContent = text;
    dom.toast.classList.add("show");
    announce(text);
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove("show");
      toastTimer = null;
    }, duration);
  }

  function showEmployeeBubble(text, duration = 4200) {
    if (bubbleTimer) window.clearTimeout(bubbleTimer);
    dom.employeeBubble.textContent = text;
    dom.employeeBubble.classList.add("show");
    bubbleTimer = window.setTimeout(() => {
      dom.employeeBubble.classList.remove("show");
      bubbleTimer = null;
    }, duration);
  }

  const Sound = {
    ctx: null,
    master: null,
    noiseBuffer: null,

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        return;
      }
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = state.muted ? 0 : 0.3;
      this.master.connect(this.ctx.destination);

      const length = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    },

    setMuted(muted) {
      if (!this.ctx || !this.master) return;
      this.master.gain.setTargetAtTime(muted ? 0 : 0.3, this.ctx.currentTime, 0.02);
    },

    tone({ freq = 440, to = freq, type = "sine", dur = 0.15, vol = 0.2, delay = 0, attack = 0.006 }) {
      if (!this.ctx || state.muted) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freq), start);
      if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    },

    noise({ dur = 0.15, vol = 0.2, filterFreq = 900, delay = 0 }) {
      if (!this.ctx || state.muted || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const start = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      source.connect(filter).connect(gain).connect(this.master);
      source.start(start);
      source.stop(start + dur + 0.02);
    },

    coin() {
      this.tone({ freq: 1318.5, type: "sine", dur: 0.08, vol: 0.16 });
      this.tone({ freq: 1760, type: "sine", dur: 0.12, vol: 0.14, delay: 0.055 });
      this.tone({ freq: 2093, type: "triangle", dur: 0.08, vol: 0.06, delay: 0.1 });
    },

    click() {
      this.tone({ freq: 620, to: 760, type: "triangle", dur: 0.06, vol: 0.1 });
    },

    pat() {
      this.tone({ freq: 190, to: 130, type: "sine", dur: 0.16, vol: 0.14 });
      this.noise({ dur: 0.05, vol: 0.05, filterFreq: 600 });
    },

    splat() {
      this.noise({ dur: 0.14, vol: 0.16, filterFreq: 700 });
      this.tone({ freq: 760, to: 220, type: "square", dur: 0.1, vol: 0.05 });
    },

    coffee() {
      this.noise({ dur: 0.42, vol: 0.12, filterFreq: 1300 });
      this.tone({ freq: 210, to: 520, type: "sawtooth", dur: 0.35, vol: 0.045 });
      this.tone({ freq: 880, to: 1320, type: "sine", dur: 0.12, vol: 0.06, delay: 0.34 });
    },

    stamp() {
      this.tone({ freq: 120, to: 42, type: "sine", dur: 0.34, vol: 0.32 });
      this.noise({ dur: 0.16, vol: 0.22, filterFreq: 260 });
      this.tone({ freq: 78, to: 38, type: "triangle", dur: 0.42, vol: 0.18, delay: 0.02 });
    },

    freedom() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, index) => {
        this.tone({ freq, type: "triangle", dur: 0.28, vol: 0.12, delay: 0.08 + index * 0.075 });
      });
    },

    error() {
      this.tone({ freq: 150, to: 105, type: "square", dur: 0.16, vol: 0.08 });
    },

    unlock() {
      this.tone({ freq: 880, type: "sine", dur: 0.1, vol: 0.1 });
      this.tone({ freq: 1174.7, type: "sine", dur: 0.14, vol: 0.1, delay: 0.08 });
    },

    customer() {
      this.tone({ freq: 740, type: "sine", dur: 0.09, vol: 0.08 });
      this.tone({ freq: 988, type: "sine", dur: 0.13, vol: 0.07, delay: 0.07 });
    },

    bossAlert() {
      this.tone({ freq: 880, type: "square", dur: 0.12, vol: 0.12 });
      this.tone({ freq: 660, type: "square", dur: 0.14, vol: 0.1, delay: 0.16 });
      this.tone({ freq: 880, type: "square", dur: 0.12, vol: 0.12, delay: 0.34 });
    },

    bossGood() {
      this.tone({ freq: 660, to: 990, type: "triangle", dur: 0.18, vol: 0.12 });
      this.tone({ freq: 1320, type: "sine", dur: 0.14, vol: 0.08, delay: 0.12 });
    },

    bossBad() {
      this.tone({ freq: 220, to: 120, type: "sawtooth", dur: 0.3, vol: 0.12 });
      this.noise({ dur: 0.18, vol: 0.1, filterFreq: 420 });
    },
  };

  let renderedDayKey = "";

  function renderDayTheme() {
    const day = getDayModifier();
    const key = `${getDayKey()}:${activeCompanyIndex}`;
    if (key === renderedDayKey) return;
    renderedDayKey = key;
    dom.signSubtitle.textContent = isDeepNight() ? "大門鎖了但你的筆電還沒關" : day.signText;
    const notes = isFinalCompany() ? BOSS_WEEKDAY_NOTES : WEEKDAY_NOTES;
    dom.posterNote.textContent = notes[day.weekdayIndex] || notes[0];
    dom.dayChip.hidden = false;
    dom.dayChip.textContent = day.shortLabel || (day.weekend ? "週末" : "平日");
    dom.dayChip.title = day.label || (day.weekend ? "週末值班" : "平日勉強中");
    dom.dayChip.dataset.tone = day.tone || (day.weekend ? "weekend" : "normal");
    dom.phone.classList.toggle("is-friday", day.friday);
    dom.phone.classList.toggle("is-monday", day.monday);
    dom.phone.classList.toggle("is-month-end", day.monthEnd);
  }

  function renderClock() {
    const now = new Date();
    dom.clockTime.textContent = clockTimeFormatter.format(now);
    dom.clockDate.textContent = clockDateFormatter.format(now).replace(/\s+/g, "");
    const { hour, minute } = getTaipeiParts(now);
    const night = isNightTime(hour, minute);
    const hourValue = hour + minute / 60;
    const afternoon = !night && hourValue >= 13 && hourValue < 17;
    const sunset = !night && hourValue >= 17 && hourValue < 18.5;
    const daypart = isDeepNight() ? "night" : hourValue < 11 ? "morning" : hourValue < 17 ? "noon" : "evening";
    dom.dayChip.dataset.night = night ? "true" : "false";
    dom.phone.dataset.daypart = daypart;
    dom.phone.classList.toggle("is-night", night);
    dom.phone.classList.toggle("is-afternoon", afternoon);
    dom.phone.classList.toggle("is-sunset", sunset);
    document.body.classList.toggle("is-night", night);
    renderDeskCalendar(now);
    renderDayTheme();
  }

  function renderDeskCalendar(now = new Date()) {
    if (!dom.calendarCountdown || !dom.deskCalendar) return;
    const { weekday } = getTaipeiDateInfo(now);
    const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday);
    let label = "週末值班中";
    let friday = false;
    if (weekdayIndex >= 1 && weekdayIndex <= 4) {
      label = `距離週五還有 ${5 - weekdayIndex} 天`;
    } else if (weekdayIndex === 5) {
      label = "今天就是週五 ♥";
      friday = true;
    }
    dom.calendarCountdown.textContent = label;
    dom.deskCalendar.classList.toggle("is-friday", friday);
  }

  function renderDeskProgress() {
    if (!dom.deskFileStack) return;
    const level = state.lifetime.dodged >= 30 ? 3 : state.lifetime.dodged >= 10 ? 2 : 1;
    dom.deskFileStack.dataset.level = String(level);
  }

  function renderCoins() {
    dom.coinCount.textContent = formatNumber(state.coins);
    const broke = state.coins < COFFEE_COST;
    dom.coffeeButton.classList.toggle("is-broke", broke);
    dom.coffeeCost.textContent = broke ? `還差 $${formatNumber(COFFEE_COST - state.coins)}` : `-$${COFFEE_COST}`;
    renderResign();
  }

  function renderSignMood(value) {
    const closed = isDeepNight();
    const mood = closed ? "closed" : value >= 70 ? "high" : value >= 30 ? "mid" : "low";
    const copy = closed
      ? ["公司已打烊", "CLOSED", "公司已打烊，大門鎖了但你的筆電還沒關"]
      : {
          high: ["勉強在職中", "ON DUTY", "勉強在職中，ON DUTY"],
          mid: ["靈魂已離線", "AFK", "靈魂已離線，AFK"],
          low: ["理智斷線中", "CRITICAL", "理智斷線中，CRITICAL"],
        }[mood];
    dom.sign.dataset.mood = mood;
    dom.signZh.textContent = copy[0];
    dom.signEn.textContent = copy[1];
    dom.signSubtitle.textContent = closed ? "大門鎖了但你的筆電還沒關" : getDayModifier().signText;
    dom.sign.setAttribute("aria-label", copy[2]);
  }

  function renderSanity() {
    const value = Math.round(clamp(state.energy, 0, 100));
    dom.sanityFill.style.width = `${clamp(state.energy, 0, 100)}%`;
    dom.sanityText.textContent = `${value}%`;
    dom.sanity.setAttribute("aria-valuenow", String(value));
    dom.sanity.dataset.level = value >= 70 ? "high" : value >= 30 ? "mid" : "low";
    const coffeeDrop = (1 - clamp(state.energy, 0, 100) / 100) * 24;
    dom.deskCoffeeFill?.setAttribute("transform", `translate(0 ${coffeeDrop.toFixed(1)})`);
    renderSignMood(value);
    dom.rageButton.hidden = state.energy > 0 || isDeepNight();
    refreshFace();
    renderResign();
  }

  function renderSleepControls() {
    const sleeping = isDeepNight();
    for (const button of [dom.coffeeButton, dom.patButton, dom.employeeButton]) {
      button.disabled = sleeping;
      button.setAttribute("aria-disabled", String(sleeping));
    }
  }

  function renderRank() {
    const rank = getRank(state.resignCount);
    const multiplier = `x${rank.multiplier.toFixed(1)}`;
    dom.deskRankTitle.textContent = rank.title;
    dom.rankMultiplier.textContent = multiplier;
    dom.rankChip.title = `${rank.title}：${rank.comment}｜收入加成 ×${rank.multiplier.toFixed(1)}`;
    dom.rankChip.setAttribute("aria-label", `收入加成 ${rank.multiplier.toFixed(1)} 倍，職稱 ${rank.title}`);
  }

  function renderCompany() {
    const company = getCompany(activeCompanyIndex);
    COMPANIES.forEach((item) => dom.phone.classList.toggle(item.className, item.className === company.className));
    dom.whiteboardKicker.textContent = `${company.short} · ${company.name}`;
    dom.whiteboardRank.textContent = company.kpi;
    dom.whiteboardMotto.textContent = company.motto;
  }

  function renderResign() {
    const atFinalCompany = isFinalCompany();
    const threshold = atFinalCompany ? RETIRE_THRESHOLD : getResignThreshold(state.resignCount);
    const diff = Math.max(0, threshold - state.coins);
    const ready = diff <= 0;
    const ragePriority = state.energy <= 0 && !isDeepNight();
    dom.resignButton.hidden = false;
    dom.resignButton.disabled = !ready;
    dom.resignButton.classList.toggle("ready", ready);
    if (atFinalCompany) {
      dom.resignButton.innerHTML = ready
        ? '<span>退休！</span>'
        : `退休申請書（還差 $${formatNumber(diff)}）`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以退休`
        : `退休需要 $${formatNumber(threshold)}`;
    } else {
      dom.resignButton.innerHTML = ready
        ? '<span class="resign-fire" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2c1.4 4.1-.5 5.5-1.6 7.1-1 1.4-1.3 2.7-.4 4.1.9-1.8 2.4-2.8 3.6-4.4 2 2.2 3.4 4.4 3.4 7.2A5 5 0 0 1 12 21a5 5 0 0 1-5-5c0-3.2 2-5.2 3.2-7.2C11.4 6.8 12.4 4.5 12 2Z" fill="#fb923c"/><path d="M12 10c.8 2-.2 2.7-.8 3.7-.6.9-.8 1.6-.2 2.5.5-1 1.3-1.5 1.9-2.4 1 1.2 1.7 2.4 1.7 3.9a3 3 0 0 1-6 0c0-1.7 1.1-2.8 1.8-3.9.7-1.1 1.4-2.2 1.6-3.8Z" fill="#fbbf24"/></svg></span><span>我不幹了！</span>'
        : `離職申請書（還差 $${formatNumber(diff)}）`;
      dom.resignButton.title = ready
        ? `已存到 $${formatNumber(threshold)}，可以光榮離職`
        : `第 ${state.resignCount + 1} 次離職需要 $${formatNumber(threshold)}`;
    }
    dom.rageButton.hidden = !ragePriority;
    if (atFinalCompany) {
      dom.rageButton.innerHTML = '<span>今日放無薪假</span>';
      dom.rageButton.title = "理智線歸零，今天剩下的收入停止";
    } else {
      dom.rageButton.innerHTML = "理智斷線！情緒性裸辭";
      dom.rageButton.title = "理智線歸零，情緒性裸辭";
    }
  }

  function renderMute() {
    dom.muteButton.setAttribute("aria-pressed", String(state.muted));
    dom.muteButton.textContent = state.muted ? "🔇" : "🔊";
    dom.muteButton.setAttribute("aria-label", state.muted ? "開啟音效" : "關閉音效");
  }

  function renderCoffeeChip() {
    if (!isCaffeine()) {
      dom.modeChip.hidden = true;
      return;
    }
    dom.modeChip.hidden = false;
    dom.modeTime.textContent = `${Math.max(1, Math.ceil((caffeineUntil - Date.now()) / 1000))}s`;
  }

  function refreshFace() {
    const caffeine = isCaffeine();
    const pat = !caffeine && !isFree && patUntil > Date.now();
    const bossFace = !isFree && bossFaceUntil > Date.now();
    const sleeping = isDeepNight();
    dom.employee.classList.toggle("is-low", state.energy < 30);
    dom.employee.classList.toggle("is-caffeine", caffeine);
    dom.employee.classList.toggle("is-pat", pat);
    dom.employee.classList.toggle("is-free", isFree);
    dom.employee.classList.toggle("is-sleeping", sleeping);

    if (isFree) {
      dom.faceText.textContent = freeWord || "自由";
    } else if (bossFace) {
      dom.faceText.textContent = bossFaceWord;
    } else if (sleeping) {
      dom.faceText.textContent = "…";
    } else if (caffeine) {
      dom.faceText.textContent = caffeineWord;
    } else if (pat) {
      dom.faceText.textContent = patWord;
    } else {
      dom.faceText.textContent = "社畜";
    }
  }

  function renderAll() {
    renderClock();
    renderCoins();
    renderSanity();
    renderRank();
    renderCompany();
    renderMute();
    renderCoffeeChip();
    renderDeskProgress();
    renderSleepControls();
  }

  function addCoins(amount, source = "other") {
    if (isUnpaidLeaveToday()) return 0;
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (!value) return 0;
    state.coins += value;
    state.today.earned += value;
    state.lifetime.earned += value;
    if (source === "customer") {
      state.today.customerEarned += value;
      state.lifetime.customerEarned += value;
    } else if (source === "sky") {
      state.today.skyEarned += value;
      state.lifetime.skyEarned += value;
    } else if (source === "boss") {
      state.today.bossEarned += value;
      state.lifetime.bossEarned += value;
    }
    renderCoins();
    queueSave();
    return value;
  }

  function spendCoins(amount) {
    const value = Math.max(0, Math.round(toNumber(amount)));
    if (state.coins < value) return false;
    state.coins -= value;
    renderCoins();
    queueSave();
    return true;
  }

  function spawnHearts(count = 1, mode = "heart") {
    const pool = mode === "fire" ? ["🔥", "💥", "✨", "❤️"] : ["❤️", "💛", "💖", "🩷", "✨"];
    for (let i = 0; i < count; i += 1) {
      const heart = document.createElement("span");
      heart.className = "heart";
      heart.textContent = pick(pool);
      heart.style.left = `${rand(24, 76)}%`;
      heart.style.bottom = `${rand(22, 52)}%`;
      heart.style.animationDelay = `${rand(0, 0.5)}s`;
      heart.style.fontSize = `${rand(14, 22)}px`;
      dom.hearts.appendChild(heart);
      window.setTimeout(() => heart.remove(), 2800);
    }
  }

  function patEmployee() {
    if (resignBusy || reportOpen || collectionOpen || resignOpen || isDeepNight()) return;
    dom.employeeButton.classList.remove("pat");
    void dom.employeeButton.offsetWidth;
    dom.employeeButton.classList.add("pat");
    window.setTimeout(() => dom.employeeButton.classList.remove("pat"), 620);

    state.today.pats += 1;
    state.lifetime.pats += 1;

    const now = Date.now();
    if (now >= patHealAt && state.energy < 100) {
      const heal = Math.round(PAT_HEAL * getDayModifier().patHealMultiplier);
      state.energy = Math.min(100, state.energy + heal);
      patHealAt = now + PAT_HEAL_COOLDOWN_MS;
      zeroAnnounced = false;
      renderSanity();
      const rect = dom.employeeButton.getBoundingClientRect();
      floatText(`+${heal} 理智`, rect.left + rect.width / 2, rect.top + 48);
    }

    if (!isCaffeine()) {
      patUntil = now + 500;
      patWord = pick(["還行", "忍住"]);
      refreshFace();
      window.setTimeout(refreshFace, 520);
    }

    const quote = pick(QUOTES);
    showEmployeeBubble(quote);
    announce(`社畜說：${quote}`);
    Sound.pat();
    spawnHearts(1);
    queueSave();
  }

  function drinkCoffee() {
    if (resignBusy || reportOpen || collectionOpen || resignOpen || isDeepNight()) return;
    if (!spendCoins(COFFEE_COST)) {
      Sound.error();
      showToast(`還差 $${formatNumber(COFFEE_COST - state.coins)}，先去收點精神賠償金。`, 2600);
      dom.coffeeButton.classList.remove("pulse");
      void dom.coffeeButton.offsetWidth;
      dom.coffeeButton.classList.add("pulse");
      return;
    }

    const wasCaffeine = isCaffeine();
    state.energy = Math.min(100, state.energy + COFFEE_GAIN);
    zeroAnnounced = false;
    state.today.coffees += 1;
    state.lifetime.coffees += 1;
    caffeineUntil = Date.now() + CAFFEINE_MS;
    caffeineWord = pick(["加班", "燃燒"]);

    if (caffeineWordTimer) window.clearInterval(caffeineWordTimer);
    caffeineWordTimer = window.setInterval(() => {
      if (!isCaffeine()) {
        window.clearInterval(caffeineWordTimer);
        caffeineWordTimer = null;
        return;
      }
      caffeineWord = pick(["加班", "燃燒"]);
      refreshFace();
    }, 1500);

    dom.modeChip.hidden = false;
    renderCoffeeChip();
    Sound.coffee();
    spawnHearts(10, "fire");
    showEmployeeBubble(
      wasCaffeine
        ? "續杯。今晚的肝，繼續為公司燃燒。"
        : "這杯下去，今晚的肝就交給公司了。",
      3200,
    );
    renderSanity();
    queueSave();
    showToast(wasCaffeine ? "續杯成功！咖啡因超載延長 10 秒。" : "咖啡因超載！10 秒內精神賠償金 ×2。", 2600);
  }

  function endCaffeine() {
    caffeineUntil = 0;
    if (caffeineWordTimer) {
      window.clearInterval(caffeineWordTimer);
      caffeineWordTimer = null;
    }
    dom.modeChip.hidden = true;
    refreshFace();
    renderSanity();
    Sound.tone({ freq: 520, to: 320, type: "sine", dur: 0.22, vol: 0.06 });
    showToast("咖啡因退了，人生依舊。", 2200);
    queueSave();
  }

  function syncMidnightSanity(now = new Date()) {
    const key = getDayKey(now);
    if (sanityRefillDayKey === key) return;
    sanityRefillDayKey = key;
    state.energy = 100;
    zeroAnnounced = false;
    renderSanity();
    queueSave();
    if (isDeepNight(now)) showToast("00:00 了，理智補滿，繼續睡。", 2800);
  }

  function syncDeepNight(now = new Date()) {
    const closed = isDeepNight(now);
    const previous = deepNightActive;
    if (closed === previous) return;
    deepNightActive = closed;
    dom.phone.classList.toggle("is-closed", closed);
    document.body.classList.toggle("is-closed", closed);

    if (closed) {
      if (bossTimer) {
        window.clearTimeout(bossTimer);
        bossTimer = null;
      }
      cancelBoss();
      if (skyTimer) {
        window.clearTimeout(skyTimer);
        skyTimer = null;
      }
      dom.skyLayer.innerHTML = "";
      if (customerTimer) {
        window.clearTimeout(customerTimer);
        customerTimer = null;
      }
      if (activeCustomer) {
        window.clearTimeout(customerLeaveTimer);
        customerLeaveTimer = null;
        dom.customerLayer.innerHTML = "";
        activeCustomer = null;
      }
    } else if (previous === true) {
      zeroAnnounced = false;
      renderSanity();
      if (!customerTimer && !activeCustomer) scheduleCustomer(1200);
      if (!skyTimer) scheduleSky(1600);
      if (!bossOpen && !bossTimer) scheduleBoss(randInt(BOSS_MIN_MS, BOSS_MAX_MS));
      showToast("08:00 了，該醒了。", 2800);
    }

    refreshFace();
    renderResign();
    renderSignMood(Math.round(state.energy));
    renderSleepControls();
  }

  function onSanityZero() {
    if (zeroAnnounced) return;
    zeroAnnounced = true;
    Sound.error();
    if (isFinalCompany()) {
      showToast("理智線歸零。今天可以放無薪假，或灌杯咖啡續命。", 4200);
      showEmployeeBubble("老闆……先……休……一天……", 4000);
    } else {
      showToast("理智線歸零。可以情緒性裸辭，或灌杯咖啡續命。", 4200);
      showEmployeeBubble("我……還……好……", 4000);
    }
    spawnHearts(2);
    queueSave();
  }

  function tick() {
    ensureDay();
    syncMidnightSanity();
    syncDeepNight();
    renderClock();
    const now = Date.now();
    const delta = Math.min(2, (now - lastTickAt) / 1000);
    lastTickAt = now;

    if (!isPaused() && !isDeepNight() && state.energy > 0) {
      const previous = state.energy;
      const drain = ENERGY_DRAIN * getDayModifier().energyDrainMultiplier;
      state.energy = Math.max(0, state.energy - drain * delta);
      if (Math.round(previous) !== Math.round(state.energy)) renderSanity();
      if (state.energy <= 0) onSanityZero();
    }
    if (state.energy > 0) zeroAnnounced = false;

    if (caffeineUntil && now >= caffeineUntil) endCaffeine();
    else if (caffeineUntil) renderCoffeeChip();

    tickCount += 1;
    if (tickCount % 6 === 0) queueSave();
  }

  function setupAudioUnlock() {
    const unlock = () => {
      lastInteractionAt = Date.now();
      Sound.init();
      Sound.setMuted(state.muted);
    };
    document.addEventListener("pointerdown", unlock, { capture: true });
    document.addEventListener("keydown", unlock, { capture: true });
    document.addEventListener("pointermove", () => {
      lastInteractionAt = Date.now();
    }, { passive: true });
  }

  function scheduleCustomer(delay) {
    if (customerTimer) window.clearTimeout(customerTimer);
    customerTimer = window.setTimeout(() => {
      customerTimer = null;
      bringCustomer();
    }, delay);
  }

  function bringCustomer() {
    if (isUnpaidLeaveToday()) return;
    if (document.hidden || reportOpen || collectionOpen || resignOpen || bossOpen || !dom.resignScene.hidden) {
      scheduleCustomer(1800);
      return;
    }
    if (isDeepNight()) {
      scheduleCustomer(30000);
      return;
    }
    if (activeCustomer) {
      scheduleCustomer(1600);
      return;
    }

    const customerPool = getCompanyCustomers();
    let customer = pick(customerPool);
    if (customerPool.length > 1) {
      while (customer.id === lastCustomerId) customer = pick(customerPool);
    }
    lastCustomerId = customer.id;

    const isNew = !state.unlocked[customer.id];
    state.unlocked[customer.id] = true;
    state.visits[customer.id] = (state.visits[customer.id] || 0) + 1;
    state.today.served += 1;
    state.lifetime.served += 1;
    if (!state.today.customers.includes(customer.id)) state.today.customers.push(customer.id);
    activeCustomer = customer;

    const element = document.createElement("div");
    element.className = "customer";
    element.setAttribute("role", "group");
    element.setAttribute("aria-label", `${customer.name} 來訪`);
    element.innerHTML = `
      <div class="customer-bubble"><strong>${customer.name}</strong>${pick(customer.quotes)}</div>
      <div class="customer-figure" style="--tone:${customer.tone}">
        <div class="customer-avatar"><span class="avatar-emoji" aria-hidden="true">${customer.emoji}</span></div>
        <span class="customer-name">${customer.name}</span>
      </div>`;
    dom.customerLayer.appendChild(element);
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add("in")));

    Sound.customer();
    if (isNew) {
      Sound.unlock();
      showToast(`圖鑑解鎖：${customer.name}`, 2400);
    }
    queueSave();

    customerLeaveTimer = window.setTimeout(leaveCustomer, CUSTOMER_STAY_MS);
  }

  function leaveCustomer() {
    if (!activeCustomer) return;
    const element = dom.customerLayer.querySelector(".customer");
    if (element) {
      element.classList.remove("in");
      element.classList.add("out");
      window.setTimeout(() => element.remove(), 780);
    }
    let count = rollCustomerCoins(activeCustomer);
    const day = getDayModifier();
    if (day.extraCoinChance && Math.random() < day.extraCoinChance) count += 1;
    spawnCoins(count);
    activeCustomer = null;
    scheduleCustomer(randInt(CUSTOMER_MIN, CUSTOMER_MAX));
    queueSave();
  }

  function spawnCoins(count) {
    const slots = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);
    const double = isCaffeine();

    for (let i = 0; i < count; i += 1) {
      if (dom.coinLayer.children.length >= MAX_COINS) {
        dom.coinLayer.firstElementChild?.remove();
      }
      const value = getIncome(1);
      const coin = document.createElement("button");
      coin.type = "button";
      coin.className = `coin${double ? " coin-double" : ""}`;
      coin.dataset.value = String(value);
      coin.style.left = `${slots[i % slots.length] * 12 + rand(0, 2.5)}%`;
      coin.style.bottom = `${rand(0, 6)}px`;
      coin.textContent = `$${value}`;
      coin.setAttribute("aria-label", `收取 $${value} 精神賠償金`);
      coin.addEventListener("mouseenter", () => collectCoin(coin));
      coin.addEventListener("focus", () => collectCoin(coin));
      coin.addEventListener("click", () => collectCoin(coin));
      coin.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") collectCoin(coin);
      });
      dom.coinLayer.appendChild(coin);
    }
  }

  function collectCoin(element) {
    if (!element || element.dataset.collected === "1") return;
    element.dataset.collected = "1";
    const value = Math.max(1, toNumber(element.dataset.value));
    addCoins(value, "customer");
    Sound.coin();
    const rect = element.getBoundingClientRect();
    floatText(`+$${formatNumber(value)}`, rect.left + rect.width / 2, rect.top);
    flyCoin(element);
    element.classList.add("collected");
    window.setTimeout(() => element.remove(), 300);
  }

  function flyCoin(element) {
    const start = element.getBoundingClientRect();
    const end = dom.wallet.getBoundingClientRect();
    const coin = document.createElement("div");
    coin.className = "flying-coin";
    coin.textContent = "$";
    coin.style.left = `${start.left + start.width / 2 - 11}px`;
    coin.style.top = `${start.top + start.height / 2 - 11}px`;
    document.body.appendChild(coin);

    if (typeof coin.animate === "function") {
      const dx = end.left + end.width / 2 - (start.left + start.width / 2);
      const dy = end.top + end.height / 2 - (start.top + start.height / 2);
      const animation = coin.animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0.25 },
        ],
        { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" },
      );
      animation.onfinish = () => coin.remove();
    }
    window.setTimeout(() => coin.remove(), 760);
  }

  function floatText(text, x, y) {
    const element = document.createElement("span");
    element.className = "float-text";
    element.textContent = text;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    document.body.appendChild(element);
    window.setTimeout(() => element.remove(), 900);
  }

  function setupCoinCollection() {
    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        const coin = target?.closest(".coin");
        if (coin) collectCoin(coin);
      },
      { passive: true },
    );

    document.addEventListener(
      "touchmove",
      (event) => {
        const touch = event.touches[0];
        if (!touch) return;
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        const coin = target?.closest(".coin");
        if (coin) collectCoin(coin);
      },
      { passive: true },
    );
  }

  function scheduleSky(delay) {
    if (skyTimer) window.clearTimeout(skyTimer);
    skyTimer = window.setTimeout(() => {
      skyTimer = null;
      spawnSkyObject();
    }, delay);
  }

  function spawnSkyObject() {
    if (isUnpaidLeaveToday()) return;
    if (document.hidden || reportOpen || collectionOpen || resignOpen || bossOpen || !dom.resignScene.hidden) {
      scheduleSky(2200);
      return;
    }
    if (isDeepNight()) {
      scheduleSky(30000);
      return;
    }
    if (dom.skyLayer.children.length >= MAX_SKY) {
      scheduleSky(1800);
      return;
    }

    const type = pick(SKY_TYPES);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sky-object";
    button.dataset.kind = type.id;
    button.setAttribute("aria-label", type.label);
    button.innerHTML = type.html;

    const stageHeight = dom.stage.clientHeight || 480;
    const top = rand(6, Math.max(24, stageHeight * 0.42 - 84));
    button.style.top = `${top}px`;
    button.style.animationDuration = `${rand(9, 14)}s`;
    button.addEventListener("click", () => hitSkyObject(button));
    button.addEventListener("animationend", (event) => {
      if (event.animationName === "skyDrift") button.remove();
    });
    dom.skyLayer.appendChild(button);
    scheduleSky(randInt(7000, 12000));
  }

  function hitSkyObject(button) {
    if (!button || button.dataset.hit === "1") return;
    button.dataset.hit = "1";
    const rect = button.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    spawnPoof(cx, cy);

    const reward = getIncome(10);
    addCoins(reward, "sky");
    state.today.dodged += 1;
    state.lifetime.dodged += 1;
    renderDeskProgress();
    Sound.splat();
    floatText(`+$${formatNumber(reward)}`, cx, cy);
    const messages = {
      pie: "大餅已完美閃避",
      meeting: "會議邀請已讀亂回",
      slack: "Slack 紅點已清除",
    };
    showToast(`${messages[button.dataset.kind] || "紅點已清除"}，+$${formatNumber(reward)} 精神賠償金。`, 2600);
    button.classList.add("poof");
    window.setTimeout(() => button.remove(), 320);
    queueSave();
  }

  function spawnPoof(x, y) {
    const colors = ["#fbbf24", "#f97316", "#ef4444", "#38bdf8", "#f8fafc"];
    for (let i = 0; i < 9; i += 1) {
      const dot = document.createElement("span");
      dot.className = "poof-dot";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.background = pick(colors);
      dot.style.setProperty("--dx", `${rand(-34, 34)}px`);
      dot.style.setProperty("--dy", `${rand(-42, 18)}px`);
      document.body.appendChild(dot);
      window.setTimeout(() => dot.remove(), 560);
    }
  }

  function openReport() {
    if (resignBusy || reportOpen || collectionOpen || bossOpen) return;
    modalReturnFocus = document.activeElement;
    reportOpen = true;
    renderReport();
    dom.reportModal.hidden = false;
    const body = dom.reportModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    if (dom.receiptPreview) dom.receiptPreview.scrollTop = 0;
    Sound.click();
    dom.reportClose.focus();
  }

  function closeReport() {
    if (!reportOpen) return;
    reportOpen = false;
    dom.reportModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function renderReport() {
    const company = getCompany(activeCompanyIndex);
    const day = getDayModifier();
    const bossSuccess = state.today.bossDodged + state.today.bossStared;
    const stats = [
      ["今日精神賠償金", `$${formatNumber(state.today.earned)}`, "元"],
      ["今日閃避雷包", formatNumber(state.today.served), "人次"],
      ["空襲攔截數", formatNumber(state.today.dodged), "個"],
      ["今日職場事件", `成功 ${bossSuccess}／錯過 ${state.today.bossCaught}`, "次"],
    ];
    if (!isFinalCompany()) {
      stats.push(
        ["光榮離職", formatNumber(state.resignCount), "次"],
        ["情緒性裸辭", formatNumber(state.rageQuitCount), "次"],
      );
    }

    dom.reportStats.innerHTML = stats
      .map(
        ([label, value, unit]) =>
          `<div class="stat-card"><span class="stat-label">${label}</span><strong class="stat-value">${value}<small>${unit}</small></strong></div>`,
      )
      .join("");

    if (dom.reportItems) {
      const items = [
        ["🥤", "特大杯冰美式", state.today.coffees, "杯"],
        ["🫳", "拍肩打氣", state.today.pats, "次"],
      ];
      const lifetimeItem = `<span class="report-item report-item-lifetime" title="累計精神賠償金：$${formatNumber(state.lifetime.earned)} 元" aria-label="累計賠償 $${formatNumber(state.lifetime.earned)} 元"><span class="report-item-icon" aria-hidden="true">💰</span><span class="report-item-label">累計賠償</span><strong>$${formatNumber(state.lifetime.earned)}</strong><small>元</small></span>`;
      dom.reportItems.innerHTML =
        items
          .map(
            ([icon, label, value, unit]) =>
              `<span class="report-item" title="${label}" aria-label="${label} ${formatNumber(value)} ${unit}"><span class="report-item-icon" aria-hidden="true">${icon}</span><strong>${formatNumber(value)}</strong><small>${unit}</small></span>`,
          )
          .join("") + lifetimeItem;
    }

    if (dom.reportCompany) dom.reportCompany.textContent = `${company.short} · ${company.name}`;
    if (dom.reportDayNote) {
      const rank = getRank(state.resignCount);
      const caffeineBoost = isCaffeine() ? 2 : 1;
      const incomeMultiplier = rank.multiplier * day.coinMultiplier * caffeineBoost;
      const multiplierParts = [`職稱 ×${rank.multiplier.toFixed(1)}`];
      if (day.coinMultiplier !== 1) multiplierParts.push(`TGIF ×${day.coinMultiplier.toFixed(1)}`);
      if (caffeineBoost !== 1) multiplierParts.push(`咖啡因 ×${caffeineBoost}`);
      const dayNotes = [];
      if (day.monday) dayNotes.push("星期一：理智消耗 ×1.15、拍肩回復 ×2");
      if (day.monthEnd) dayNotes.push("月底：客人 +1 金幣機率 40%");
      const total = `<strong class="report-mult-total">×${incomeMultiplier.toFixed(1)}</strong>`;
      const note =
        multiplierParts.length === 1
          ? `今日收入倍率：${total}<span class="report-mult-source">（職稱加成）</span>`
          : `今日收入倍率：${multiplierParts.join(" × ")} = ${total}`;
      dom.reportDayNote.innerHTML = dayNotes.length ? `${note}｜${dayNotes.join("｜")}` : note;
    }
  }

  function openCollection() {
    if (resignBusy || collectionOpen || reportOpen || resignOpen || bossOpen || !dom.resignScene.hidden) return;
    modalReturnFocus = document.activeElement;
    collectionOpen = true;
    renderCollection();
    dom.collectionModal.hidden = false;
    const body = dom.collectionModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    Sound.click();
    dom.collectionClose.focus();
  }

  function closeCollection() {
    if (!collectionOpen) return;
    collectionOpen = false;
    dom.collectionModal.hidden = true;
    Sound.click();
    if (modalReturnFocus && typeof modalReturnFocus.focus === "function") modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function switchCollectionTab(tab) {
    const tabs = [...dom.collectionModal.querySelectorAll("[data-collection-tab]")];
    if (!tabs.some((button) => button.dataset.collectionTab === tab)) return;
    tabs.forEach((button) => {
      const active = button.dataset.collectionTab === tab;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
    });
    dom.collectionModal.querySelectorAll(".collection-panel").forEach((panel) => {
      const active = panel.id === `collectionPanel${tab[0].toUpperCase()}${tab.slice(1)}`;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
    Sound.click();
  }

  function renderCollection() {
    const unlockedCustomers = CUSTOMERS.filter((customer) => state.unlocked[customer.id]).length;
    const seenCompanies = COMPANIES.filter((_, index) => (state.companyVisits[index] || 0) > 0).length;
    const seenRanks = RANKS.filter((_, index) => state.rankSeen[index]).length;
    const currentRankIndex = Math.min(state.resignCount, RANKS.length - 1);

    dom.collectionProgress.textContent = `雷包 ${unlockedCustomers} / ${CUSTOMERS.length} · 公司 ${seenCompanies} / ${COMPANIES.length} · 職稱 ${seenRanks} / ${RANKS.length}`;
    dom.collectionCustomerTabCount.textContent = `${unlockedCustomers}/${CUSTOMERS.length}`;
    dom.collectionCompanyTabCount.textContent = `${seenCompanies}/${COMPANIES.length}`;
    dom.collectionRankTabCount.textContent = `${seenRanks}/${RANKS.length}`;
    dom.collectionCustomerCount.textContent = `${unlockedCustomers} / ${CUSTOMERS.length}`;
    dom.collectionCompanyCount.textContent = `${seenCompanies} / ${COMPANIES.length}`;
    dom.collectionRankCount.textContent = `${seenRanks} / ${RANKS.length}`;

    dom.collectionCustomerGrid.innerHTML = CUSTOMERS.map((customer) => {
      if (!state.unlocked[customer.id]) {
        return `<article class="customer-card collection-card locked"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒遇見的職場雷包。繼續上班，總會遇到。</p></article>`;
      }
      const visits = state.visits[customer.id] || 0;
      return `<article class="customer-card collection-card"><div class="customer-card-top"><span class="customer-card-emoji">${customer.emoji}</span><span class="customer-card-name">${customer.name}</span></div><p class="customer-card-desc">${customer.title} — ${customer.desc}</p><span class="customer-card-visits">受害 ${formatNumber(visits)} 次</span></article>`;
    }).join("");

    dom.collectionCompanyGrid.innerHTML = COMPANIES.map((company, index) => {
      const visits = state.companyVisits[index] || 0;
      if (!visits) {
        return `<article class="customer-card collection-card locked"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒入職的公司。換幾次工作，總會輪到。</p></article>`;
      }
      const current = index === activeCompanyIndex;
      return `<article class="customer-card collection-card company-card${current ? " is-current" : ""}"><div class="customer-card-top"><span class="customer-card-emoji">🏢</span><span class="customer-card-name">${company.short} · ${company.name}</span></div><p class="customer-card-desc">${company.motto} · ${company.kpi}</p><span class="customer-card-visits">${current ? "目前任職 · " : ""}報到 ${formatNumber(visits)} 次</span></article>`;
    }).join("");

    dom.collectionRankGrid.innerHTML = RANKS.map((rank, index) => {
      if (!state.rankSeen[index]) {
        return `<article class="customer-card collection-card locked"><div class="customer-card-top"><span class="customer-card-emoji">？</span><span class="customer-card-name">？？？</span></div><p class="customer-card-desc">還沒解鎖的職稱。再離職幾次，就會看見。</p></article>`;
      }
      return `<article class="customer-card collection-card rank-card${index === currentRankIndex ? " is-current" : ""}"><div class="customer-card-top"><span class="customer-card-emoji">🏷️</span><span class="customer-card-name">${rank.title}</span></div><p class="customer-card-desc">收入加成 ×${rank.multiplier.toFixed(1)} — ${rank.comment}</p><span class="customer-card-visits">${index === currentRankIndex ? "目前職稱" : "已解鎖"}</span></article>`;
    }).join("");
  }

  async function generateReceipt() {
    if (dom.makeReceiptButton.disabled) return;
    dom.makeReceiptButton.disabled = true;
    dom.makeReceiptButton.textContent = "列印中……";
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 2160;
      const ctx = canvas.getContext("2d");
      drawReceipt(ctx, canvas);
      const url = canvas.toDataURL("image/jpeg", 0.92);
      dom.receiptImage.src = url;
      dom.receiptImage.hidden = false;
      dom.receiptEmpty.hidden = true;
      dom.downloadReceipt.href = url;
      dom.downloadReceipt.download = `barely-office-receipt-${getDayKey().replace(/-/g, "")}.jpg`;
      dom.downloadReceipt.hidden = false;
      dom.receiptPreview.scrollTop = 0;
      dom.makeReceiptButton.textContent = "重新生成收據";
      Sound.tone({ freq: 660, to: 990, type: "triangle", dur: 0.18, vol: 0.08 });
      showToast("收據已生成，可以下載了。", 2200);
    } catch {
      dom.makeReceiptButton.textContent = "生成今日精神賠償收據";
      showToast("收據生成失敗，請再試一次。", 2600);
    } finally {
      dom.makeReceiptButton.disabled = false;
    }
  }

  function formatDateTW(date = new Date()) {
    const parts = new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type)?.value || "";
    return `${get("year")}/${get("month")}/${get("day")}（${get("weekday")}）`;
  }

  function setCanvasFont(ctx, size, weight = 700) {
    ctx.font = `${weight} ${size}px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
  }

  function drawDashedLine(ctx, x1, y1, x2, y2, dash = [10, 8], color = "#94a3b8", width = 2) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
    const chars = [...text];
    const lines = [];
    let line = "";
    for (const char of chars) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = char;
        if (lines.length >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    lines.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
    return y + lines.length * lineHeight;
  }

  function drawZigzagPaper(ctx, width, height, tooth = 26) {
    ctx.beginPath();
    ctx.moveTo(0, tooth);
    for (let x = 0; x < width; x += tooth * 2) {
      ctx.lineTo(x + tooth, 0);
      ctx.lineTo(Math.min(width, x + tooth * 2), tooth);
    }
    ctx.lineTo(width, height - tooth);
    for (let x = width; x > 0; x -= tooth * 2) {
      ctx.lineTo(Math.max(0, x - tooth), height);
      ctx.lineTo(Math.max(0, x - tooth * 2), height - tooth);
    }
    ctx.closePath();
  }

  function drawBarcode(ctx, x, y, width, height, seedText) {
    const chars = String(seedText).replace(/\D/g, "") || "20261210";
    ctx.save();
    ctx.fillStyle = "#1f2937";
    let cursor = x;
    for (let i = 0; cursor < x + width; i += 1) {
      const unit = (chars.charCodeAt(i % chars.length) % 4) + 1;
      const barWidth = unit * 3;
      ctx.fillRect(cursor, y, barWidth, height);
      cursor += barWidth + 5;
    }
    ctx.restore();
  }

  function drawReceipt(ctx, canvas) {
    const W = canvas.width;
    const H = canvas.height;
    const margin = 100;
    const now = new Date();
    const rank = getRank(state.resignCount);
    const company = getCompany(activeCompanyIndex);
    const day = getDayModifier(now);
    const unlockedCount = Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length;
    const serial = `BW-${getDayKey().replace(/-/g, "")}-${randInt(1000, 9999)}`;
    const net = state.today.earned - state.today.coffees * COFFEE_COST;
    const bossSuccess = state.today.bossDodged + state.today.bossStared;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#f8f4e8";
    drawZigzagPaper(ctx, W, H);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawZigzagPaper(ctx, W, H);
    ctx.clip();
    ctx.fillStyle = "rgba(120, 90, 40, 0.035)";
    for (let y = 30; y < H; y += 5) ctx.fillRect(0, y, W, 1);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 60, 900);
    ctx.fillText("今日社畜生存明細", W / 2, 155);
    setCanvasFont(ctx, 24, 700);
    ctx.fillStyle = "#64748b";
    ctx.fillText("精神賠償收據 / MENTAL COMPENSATION RECEIPT", W / 2, 205);

    ctx.save();
    ctx.translate(W - 210, 190);
    ctx.rotate(-0.17);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.strokeRect(-92, -38, 184, 76);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("已核銷", 0, 11);
    ctx.restore();

    drawDashedLine(ctx, margin, 250, W - margin, 250, [12, 10], "#94a3b8", 3);

    let y = 305;
    const info = [
      ["日期", formatDateTW(now)],
      ["時間", clockTimeFormatter.format(now)],
      ["職稱 / 公司", `${rank.title} · ${company.short}`],
      ["收入加成", `x${rank.multiplier.toFixed(1)}`],
      ["今日收入倍率", `x${(rank.multiplier * day.coinMultiplier * (isCaffeine() ? 2 : 1)).toFixed(1)}`],
      ["圖鑑進度", `${unlockedCount} / ${CUSTOMERS.length}`],
      ["今日緣分", `${state.today.customers.length} 位奇葩客人`],
      ["單號", serial],
    ];
    for (const [label, value] of info) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 25, 700);
      ctx.fillText(label, margin, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1f2937";
      setCanvasFont(ctx, 26, 700);
      ctx.fillText(value, W - margin, y);
      y += 34;
    }

    drawDashedLine(ctx, margin, 560, W - margin, 560, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("今日明細", margin, 620);

    const items = [
      ["特大杯冰美式", `x${state.today.coffees}`, `-$${formatNumber(state.today.coffees * COFFEE_COST)}`],
      ["拍肩打氣", `x${state.today.pats}`, "$0"],
      ["閃避雷包", `x${state.today.served}`, `+$${formatNumber(state.today.customerEarned)}`],
      ["空襲攔截數", `x${state.today.dodged}`, `+$${formatNumber(state.today.skyEarned)}`],
      ["職場事件", `成功 ${bossSuccess}・錯過 ${state.today.bossCaught}`, `+$${formatNumber(state.today.bossEarned)}`],
      ["今日精神賠償金", "", `+$${formatNumber(state.today.earned)}`],
      ["咖啡因支出", "", `-$${formatNumber(state.today.coffees * COFFEE_COST)}`],
    ];

    y = 685;
    for (const [label, qty, amount] of items) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#334155";
      setCanvasFont(ctx, 27, 700);
      ctx.fillText(label, margin, y);
      ctx.textAlign = "center";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 23, 700);
      ctx.fillText(qty, W / 2, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1f2937";
      setCanvasFont(ctx, 27, 900);
      ctx.fillText(amount, W - margin, y);
      y += 48;
    }

    drawDashedLine(ctx, margin, 1040, W - margin, 1040, [12, 10], "#94a3b8", 3);

    ctx.fillStyle = "#fef3c7";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(margin, 1080, W - margin * 2, 92, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#78350f";
    setCanvasFont(ctx, 32, 900);
    ctx.fillText("今日淨賠償", margin + 28, 1140);
    ctx.textAlign = "right";
    setCanvasFont(ctx, 40, 900);
    ctx.fillText(`${net < 0 ? "-" : ""}$${formatNumber(Math.abs(net))}`, W - margin - 28, 1142);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(margin, 1220, W - margin * 2, 250, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText("老闆評語", margin + 26, 1266);
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 700);
    wrapText(ctx, pick(RECEIPT_COMMENTS), margin + 26, 1318, W - margin * 2 - 52, 44, 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText("理智線剩餘", margin, 1540);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(margin + 190, 1514, W - margin * 2 - 190, 36, 18);
    ctx.fill();
    const sanityWidth = Math.max(8, ((W - margin * 2 - 190) * clamp(state.energy, 0, 100)) / 100);
    ctx.fillStyle = state.energy >= 60 ? "#22c55e" : state.energy >= 30 ? "#f59e0b" : "#ef4444";
    ctx.beginPath();
    ctx.roundRect(margin + 190, 1514, sanityWidth, 36, 18);
    ctx.fill();
    ctx.textAlign = "right";
    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 26, 900);
    ctx.fillText(`${Math.round(state.energy)}%`, W - margin, 1542);

    drawBarcode(ctx, margin + 40, 1620, W - margin * 2 - 80, 130, serial);
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText(serial, W / 2, 1792);

    ctx.fillStyle = "#1f2937";
    setCanvasFont(ctx, 28, 900);
    ctx.fillText("辛苦了，明天也勉強在職中。", W / 2, 1900);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 700);
    ctx.fillText("本收據僅供心靈報帳使用，無法抵稅。", W / 2, 1950);
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(`統一編號 94879487 · 台灣時間 ${formatDateTW(now)}`, W / 2, 2005);
  }

  function installRoundRectPolyfill() {
    if (typeof CanvasRenderingContext2D === "undefined") return;
    if (CanvasRenderingContext2D.prototype.roundRect) return;
    CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, width, height, radius) {
      const r = Math.min(Math.abs(radius), width / 2, height / 2);
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + width, y, x + width, y + height, r);
      this.arcTo(x + width, y + height, x, y + height, r);
      this.arcTo(x, y + height, x, y, r);
      this.arcTo(x, y, x + width, y, r);
      this.closePath();
      return this;
    };
  }

  installRoundRectPolyfill();

  function drawCertificate(canvas, data) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext("2d");
    const isRage = data.type === "rage";
    const isRetire = data.type === "retire";
    const company = data.companyBefore || getCompany(activeCompanyIndex);
    const title = isRetire ? "退休證明" : "離職證明";
    const subtitle = isRetire
      ? "功成身退 · 本輪工作室營運結束。"
      : isRage
        ? "情緒性裸辭 · 非自願，但非常甘願。"
        : "光榮離職 · 自願性離職。";
    const stampText = isRetire
      ? "功成身退・核准"
      : isRage
        ? "精神崩潰・強制休養"
        : "老子不幹了・核准";

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(100, 116, 139, 0.035)";
    for (let y = 20; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 12;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.strokeRect(82, 82, W - 164, H - 164);

    ctx.textAlign = "center";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 72, 900);
    ctx.fillText(title, W / 2, 235);

    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 26, 700);
    ctx.fillText(subtitle, W / 2, 300);

    ctx.fillStyle = "#94a3b8";
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(`證明書編號：${data.serial}`, W / 2, 356);

    drawDashedLine(ctx, 130, 400, W - 130, 400, [12, 10], "#94a3b8", 3);

    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 34, 700);
    ctx.fillText(`茲證明 ${company.name} ${isRetire ? "老闆" : "員工"}`, 150, 500);

    const totalResigns = data.resignCount + data.rageQuitCount;
    const lines = isRetire
      ? [
          ["最終職稱", data.rank.title],
          ["工作室", company.name],
          ["最終存款", `NT$ ${formatNumber(data.amount)}`],
          ["雷包圖鑑進度", `${data.unlockedCount} / ${CUSTOMERS.length}`],
          ["職場事件紀錄", `成功 ${data.bossDodged + data.bossStared} 次・錯過 ${data.bossCaught} 次`],
          ["退休日期", formatDateTW(data.date)],
        ]
      : [
          ["職稱", data.rank.title],
          ["累計離職次數", `${totalResigns} 次`],
          ["光榮離職 / 情緒性裸辭", `${data.resignCount} / ${data.rageQuitCount} 次`],
          ["本次捲走精神賠償金", `NT$ ${formatNumber(data.amount)}`],
          ["雷包圖鑑進度", `${data.unlockedCount} / ${CUSTOMERS.length}`],
          ["永久精神賠償倍率（下一輪）", `x${data.multiplier.toFixed(1)}`],
          ["職場事件紀錄", `成功 ${data.bossDodged + data.bossStared} 次・錯過 ${data.bossCaught} 次`],
        ];

    let y = 585;
    for (const [label, value] of lines) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      setCanvasFont(ctx, 26, 700);
      ctx.fillText(label, 150, y);
      ctx.textAlign = "right";
      ctx.fillStyle = "#1e293b";
      setCanvasFont(ctx, 30, 900);
      ctx.fillText(value, W - 150, y);
      drawDashedLine(ctx, 150, y + 18, W - 150, y + 18, [4, 7], "#e2e8f0", 2);
      y += 62;
    }

    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(140, 1040, W - 280, 250, 14);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 22, 800);
    ctx.fillText(isRetire ? "退休感言" : isRage ? "理智線遺言" : "專屬厭世評語", 172, 1088);
    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 30, 700);
    wrapText(ctx, data.comment, 172, 1142, W - 344, 48, 3);

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 1450);
    ctx.lineTo(500, 1450);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(620, 1450);
    ctx.lineTo(880, 1450);
    ctx.stroke();
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.textAlign = "center";
    ctx.fillText("員工簽章", 325, 1490);
    ctx.fillText("HR 橡皮章", 750, 1490);

    ctx.save();
    ctx.translate(325, 1414);
    ctx.rotate(-0.08);
    ctx.fillStyle = "#1d4ed8";
    setCanvasFont(ctx, 44, 700);
    ctx.textAlign = "center";
    ctx.fillText("社畜", 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(760, 1385);
    ctx.rotate(-0.18);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 32, 900);
    ctx.textAlign = "center";
    ctx.fillText(isRetire ? "退休" : isRage ? "休養" : "核准", 0, -6);
    setCanvasFont(ctx, 20, 700);
    ctx.fillText("HR", 0, 34);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 24, 700);
    ctx.fillText(`台灣時間 ${formatDateTW(data.date)} ${clockTimeFormatter.format(data.date)}`, W / 2, 1600);

    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 4;
    ctx.strokeRect(350, 1660, 500, 74);
    ctx.fillStyle = "#dc2626";
    setCanvasFont(ctx, 30, 900);
    ctx.fillText(stampText, W / 2, 1708);

    drawBarcode(ctx, 220, 1790, W - 440, 100, data.serial);
    ctx.fillStyle = "#64748b";
    setCanvasFont(ctx, 20, 700);
    ctx.fillText(data.serial, W / 2, 1930);

    ctx.fillStyle = "#1e293b";
    setCanvasFont(ctx, 26, 900);
    ctx.fillText(
      isRetire
        ? "這次不是離職，是畢業。"
        : isRage
          ? "先休息，世界不會因此停止運轉。"
          : "祝你下一份工作，至少準時下班。",
      W / 2,
      2010,
    );
    ctx.fillStyle = "#94a3b8";
    setCanvasFont(ctx, 18, 700);
    ctx.fillText(
      isRetire
        ? "本證明僅供心靈退休使用，實際勞健保請洽 HR。"
        : "本證明僅供心靈離職使用，實際勞健保請洽 HR。",
      W / 2,
      2055,
    );
  }

  function stopLiveEvents() {
    if (bossTimer) {
      window.clearTimeout(bossTimer);
      bossTimer = null;
    }
    cancelBoss();
    if (skyTimer) {
      window.clearTimeout(skyTimer);
      skyTimer = null;
    }
    dom.skyLayer.innerHTML = "";
    if (customerTimer) {
      window.clearTimeout(customerTimer);
      customerTimer = null;
    }
    if (activeCustomer) {
      window.clearTimeout(customerLeaveTimer);
      customerLeaveTimer = null;
      dom.customerLayer.innerHTML = "";
      activeCustomer = null;
    }
  }

  function startUnpaidLeave() {
    if (resignBusy || reportOpen || collectionOpen || resignOpen || bossOpen || isDeepNight()) return;
    if (!isFinalCompany() || state.energy > 0 || isUnpaidLeaveToday()) return;
    state.today.unpaidLeave = true;
    state.energy = 100;
    zeroAnnounced = false;
    stopLiveEvents();
    renderSanity();
    renderResign();
    queueSave();
    Sound.bossBad();
    showToast("今日放無薪假。今天剩下的收入歸零，最起碼理智線回來了。", 4200);
    showEmployeeBubble("今天不營業。員工放假，老闆也放假。", 4200);
  }

  function getRetirementData() {
    const retiredAt = state.retiredAt ? new Date(state.retiredAt) : new Date();
    return {
      type: "retire",
      amount: state.coins,
      resignCount: state.resignCount,
      rageQuitCount: state.rageQuitCount,
      rank: getRank(state.resignCount),
      multiplier: getRank(state.resignCount).multiplier,
      unlockedCount: Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length,
      companyBefore: getCompany(COMPANIES.length - 1),
      bossDodged: state.lifetime.bossDodged,
      bossStared: state.lifetime.bossStared,
      bossCaught: state.lifetime.bossCaught,
      comment: "這次不是離職，是畢業。",
      date: retiredAt,
      serial: `BW-${getDayKey(retiredAt).replace(/-/g, "")}-${randInt(1000, 9999)}`,
    };
  }

  function startRetirement() {
    if (resignBusy || reportOpen || collectionOpen || resignOpen || bossOpen || isDeepNight()) return;
    if (!isFinalCompany() || state.retired || state.energy <= 0) return;
    if (state.coins < RETIRE_THRESHOLD) {
      showToast(`還差 $${formatNumber(RETIRE_THRESHOLD - state.coins)}，退休金還沒存夠。`, 3000);
      return;
    }

    resignBusy = true;
    state.retired = true;
    state.retiredAt = new Date().toISOString();
    pendingResign = getRetirementData();
    isFree = true;
    freeWord = "退休";
    caffeineUntil = 0;
    if (caffeineWordTimer) {
      window.clearInterval(caffeineWordTimer);
      caffeineWordTimer = null;
    }
    stopLiveEvents();
    dom.employee.classList.remove("is-caffeine", "is-pat");
    dom.modeChip.hidden = true;
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene("retire");
  }

  function startResign(type) {
    if (isFinalCompany()) return;
    if (type === "glory" && state.energy <= 0) return;
    if (resignBusy || reportOpen || collectionOpen || resignOpen || bossOpen) return;
    if (type === "glory" && state.coins < getResignThreshold(state.resignCount)) {
      showToast(`還差 $${formatNumber(getResignThreshold(state.resignCount) - state.coins)}，先別衝動。`, 2600);
      return;
    }
    if (type === "rage" && state.energy > 0) return;

    resignBusy = true;
    if (type === "glory") {
      state.resignCount += 1;
      state.lifetime.resigns += 1;
    } else {
      state.rageQuitCount += 1;
      state.lifetime.rageQuits += 1;
    }
    markRankSeen(state.resignCount);

    const rankBefore = getRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
    const rankAfter = getRank(state.resignCount);
    pendingResign = {
      type,
      amount: state.coins,
      resignCount: state.resignCount,
      rageQuitCount: state.rageQuitCount,
      rank: rankBefore,
      multiplier: rankAfter.multiplier,
      unlockedCount: Object.keys(state.unlocked).filter((id) => state.unlocked[id]).length,
      companyBefore: getCompany(activeCompanyIndex),
      bossDodged: state.lifetime.bossDodged,
      bossStared: state.lifetime.bossStared,
      bossCaught: state.lifetime.bossCaught,
      comment: type === "glory" ? rankBefore.comment : pick(RAGE_COMMENTS),
      date: new Date(),
      serial: `BW-${getDayKey().replace(/-/g, "")}-${randInt(1000, 9999)}`,
    };

    isFree = true;
    freeWord = type === "glory" ? "自由" : "登出";
    caffeineUntil = 0;
    if (caffeineWordTimer) {
      window.clearInterval(caffeineWordTimer);
      caffeineWordTimer = null;
    }
    dom.employee.classList.remove("is-caffeine");
    dom.modeChip.hidden = true;
    refreshFace();
    renderRank();
    renderResign();
    queueSave();
    runResignScene(type);
  }

  function runResignScene(type) {
    resignTimers.forEach((timer) => window.clearTimeout(timer));
    resignTimers = [];

    const isRetire = type === "retire";
    const rankBefore = getRank(type === "glory" ? Math.max(0, state.resignCount - 1) : state.resignCount);
    dom.resignScene.hidden = false;
    dom.resignScene.setAttribute("aria-hidden", "false");
    dom.resignScene.classList.remove("show", "stamped", "flash");
    dom.resignPaperKicker.textContent = isRetire ? "RETIREMENT FORM" : "EMPLOYEE EXIT FORM";
    dom.resignPaperTitle.textContent = isRetire
      ? "退休申請書"
      : type === "glory"
        ? "離職申請書"
        : "情緒性崩潰通報單";
    dom.resignPaperRank.textContent = rankBefore.title;
    dom.resignPaperReason.textContent = isRetire
      ? "，正式結束本輪工作室營運，申請退休。"
      : "，因個人職涯規劃（以及真的受不了），申請離職。";
    dom.resignStamp.textContent = isRetire
      ? "【功成身退・核准】"
      : type === "glory"
        ? "【老子不幹了・核准】"
        : "【精神崩潰・強制休養】";
    dom.resignFlash.textContent = isRetire ? "退休" : freeWord;
    dom.resignPaperDate.textContent = formatDateTW(new Date());
    dom.confettiLayer.innerHTML = "";

    requestAnimationFrame(() => dom.resignScene.classList.add("show"));

    resignTimers.push(
      window.setTimeout(() => {
        dom.resignScene.classList.add("stamped");
        Sound.stamp();
      }, 700),
    );
    resignTimers.push(
      window.setTimeout(() => {
        dom.resignScene.classList.add("flash");
        spawnConfetti();
        Sound.freedom();
      }, 1400),
    );
    resignTimers.push(
      window.setTimeout(() => {
        endResignScene();
      }, 3200),
    );
  }

  function spawnConfetti() {
    const colors = ["#fbbf24", "#f59e0b", "#ef4444", "#38bdf8", "#22c55e", "#f472b6", "#f8fafc"];
    for (let i = 0; i < 64; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = `${rand(2, 98)}%`;
      piece.style.background = pick(colors);
      piece.style.setProperty("--dx", `${rand(-150, 150)}px`);
      piece.style.setProperty("--rot", `${rand(240, 760)}deg`);
      piece.style.animationDelay = `${rand(0, 0.3)}s`;
      piece.style.width = `${rand(5, 10)}px`;
      piece.style.height = `${rand(9, 17)}px`;
      dom.confettiLayer.appendChild(piece);
      window.setTimeout(() => piece.remove(), 2600);
    }
  }

  function endResignScene() {
    resignTimers = [];
    dom.resignScene.hidden = true;
    dom.resignScene.setAttribute("aria-hidden", "true");
    dom.resignScene.classList.remove("show", "stamped", "flash");
    dom.confettiLayer.innerHTML = "";
    openCertificate();
  }

  async function openCertificate() {
    if (!pendingResign) return;
    const isRetire = pendingResign.type === "retire";
    resignOpen = true;
    dom.certificateKicker.textContent = isRetire ? "RETIREMENT COMPLETE" : "EXIT INTERVIEW COMPLETE";
    dom.certificateTitle.textContent = isRetire ? "退休證明" : "離職證明";
    dom.certificateNote.textContent = isRetire
      ? "這次不是離職，是畢業。下載後，記得把自由也一起存起來。"
      : "已為你蓋好章。下載後，記得把勇氣也一起存起來。";
    const multiplier = pendingResign.multiplier.toFixed(1);
    dom.rehireButton.textContent = isRetire
      ? "重新開始"
      : pendingResign.type === "rage"
        ? "存款見底，去新公司報到"
        : `財富自由失敗，去新公司報到（收入加成 x${multiplier}）`;
    dom.downloadCertificate.textContent = isRetire ? "下載退休證明 (JPG)" : "下載離職證明 (JPG)";
    dom.resignModal.dataset.resignType = pendingResign.type;
    dom.resignModal.hidden = false;
    drawCertificate(dom.certificateCanvas, pendingResign);
    try {
      await document.fonts.ready;
    } catch {
      /* canvas will fall back to system fonts */
    }
    drawCertificate(dom.certificateCanvas, pendingResign);
    const url = dom.certificateCanvas.toDataURL("image/jpeg", 0.95);
    dom.downloadCertificate.href = url;
    dom.downloadCertificate.download = `barely-office-${isRetire ? "retire" : "resign"}-${getDayKey().replace(/-/g, "")}.jpg`;
    const body = dom.resignModal.querySelector(".modal-body");
    if (body) body.scrollTop = 0;
    dom.rehireButton.focus();
  }

  function restartGame() {
    resetting = true;
    if (saveTimer) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* localStorage can be unavailable */
    }
    window.location.reload();
  }

  function rehire() {
    if (!pendingResign) return;
    if (pendingResign.type === "retire") {
      restartGame();
      return;
    }
    const resignType = pendingResign.type;
    cancelBoss();
    state.coins = 0;
    state.energy = 100;
    isFree = false;
    freeWord = "";
    patUntil = 0;
    patHealAt = 0;
    bossFaceUntil = 0;
    caffeineUntil = 0;
    if (caffeineWordTimer) {
      window.clearInterval(caffeineWordTimer);
      caffeineWordTimer = null;
    }
    dom.employee.classList.remove("is-free", "is-caffeine", "is-pat");
    dom.modeChip.hidden = true;
    dom.resignModal.hidden = true;
    dom.resignScene.hidden = true;
    resignOpen = false;
    resignBusy = false;
    pendingResign = null;
    activeCompanyIndex =
      resignType === "glory" && state.resignCount === COMPANY_UNLOCK_RESIGNS
        ? COMPANIES.length - 1
        : (state.resignCount + state.rageQuitCount) % getCompanyPoolSize();
    state.companyIndex = activeCompanyIndex;
    addCompanyCustomers(activeCompanyIndex);
    markCompanyVisit(activeCompanyIndex);
    markRankSeen(state.resignCount);
    lastCustomerId = "";
    incomeCarry = 0;

    renderAll();
    refreshFace();
    const company = getCompany(activeCompanyIndex);
    Sound.tone({ freq: 523, to: 784, type: "triangle", dur: 0.22, vol: 0.08 });
    if (!isDeepNight()) {
      showToast(`新公司報到：${company.short} · ${company.name}｜${getRank(state.resignCount).title}`, 3600);
      showEmployeeBubble(`歡迎加入新公司。${company.motto}，這次應該……會不一樣吧？`, 4200);
    }
    scheduleCustomer(2200);
    scheduleSky(2600);
    scheduleBoss(randInt(BOSS_MIN_MS, BOSS_MAX_MS));
    queueSave();
  }

  function ensureDay() {
    if (state.retired) return;
    const key = getDayKey();
    if (state.dayKey === key) return;
    if (reportOpen || collectionOpen || resignOpen || bossOpen || !dom.resignScene.hidden) return;
    state.dayKey = key;
    state.today = freshToday();
    incomeCarry = 0;
    if (dom.receiptImage) {
      dom.receiptImage.hidden = true;
      dom.receiptImage.removeAttribute("src");
      dom.receiptEmpty.hidden = false;
      dom.downloadReceipt.hidden = true;
      dom.downloadReceipt.removeAttribute("href");
      dom.makeReceiptButton.textContent = "生成今日精神賠償收據";
    }
    renderDayTheme();
    if (!isDeepNight()) showToast("新的一天，繼續勉強。", 2600);
    queueSave();
  }

  function scheduleBoss(delay = randInt(BOSS_MIN_MS, BOSS_MAX_MS)) {
    if (bossTimer) window.clearTimeout(bossTimer);
    bossTimer = window.setTimeout(() => {
      bossTimer = null;
      maybeStartBoss();
    }, Math.max(1000, delay));
  }

  function maybeStartBoss() {
    if (bossOpen) return;
    if (isDeepNight() || isUnpaidLeaveToday()) return;
    if (document.hidden || reportOpen || collectionOpen || resignOpen || !dom.resignScene.hidden) {
      scheduleBoss(10000);
      return;
    }
    if (state.energy <= 0) {
      scheduleBoss(15000);
      return;
    }
    if (activeCustomer) {
      scheduleBoss(6000);
      return;
    }
    if (Date.now() - lastInteractionAt > BOSS_IDLE_GRACE_MS) {
      scheduleBoss(8000);
      return;
    }
    startBoss();
  }

  function bossEnergyLabel(value) {
    return `理智 ${value > 0 ? "+" : ""}${value}`;
  }

  function bossRewardLabel(choice) {
    return `+$${choice.reward} · ${bossEnergyLabel(choice.energy)}${choice.note ? `（${choice.note}）` : ""}`;
  }

  function bossAriaLabel(choice) {
    const energy = choice.energy > 0 ? `理智加 ${choice.energy}` : `理智減 ${Math.abs(choice.energy)}`;
    return `${choice.role}：${choice.action}，獲得 $${choice.reward}，${energy}${choice.note ? `，${choice.note}` : ""}`;
  }

  function renderBossScenario(scenario) {
    dom.bossTitle.textContent = scenario.title;
    dom.bossDesc.textContent = scenario.desc;
    dom.bossSoftRole.textContent = scenario.soft.role;
    dom.bossHardRole.textContent = scenario.hard.role;
    dom.bossSoftAction.textContent = scenario.soft.action;
    dom.bossHardAction.textContent = scenario.hard.action;
    dom.bossSoftReward.textContent = bossRewardLabel(scenario.soft);
    dom.bossHardReward.textContent = bossRewardLabel(scenario.hard);
    dom.bossExcel.setAttribute("aria-label", bossAriaLabel(scenario.soft));
    dom.bossStare.setAttribute("aria-label", bossAriaLabel(scenario.hard));
  }

  function startBoss() {
    if (bossOpen || isDeepNight() || document.hidden || reportOpen || collectionOpen || resignOpen || !dom.resignScene.hidden) return;
    bossOpen = true;
    bossResolved = false;
    bossReturnFocus = document.activeElement;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    bossDuration = reducedMotion ? 6000 : BOSS_WINDOW_MS;
    bossDeadline = Date.now() + bossDuration;

    const pool = isFinalCompany()
      ? J_BOSS_SCENARIOS
      : RANDOM_EVENTS[getDayModifier().weekend ? "weekend" : "weekday"];
    const candidates = pool.length > 1 ? pool.filter((scenario) => scenario.id !== lastBossScenarioId) : pool;
    const scenario = pick(candidates);
    lastBossScenarioId = scenario.id;
    activeBossScenario = scenario;
    renderBossScenario(scenario);
    dom.bossTime.textContent = `${Math.ceil(bossDuration / 1000)}s`;
    dom.bossBar.style.width = "100%";
    dom.bossRaid.hidden = false;
    dom.phone.classList.add("is-boss");
    dom.bossExcel.focus();
    Sound.bossAlert();
    announce(`${scenario.title} ${scenario.desc}`);

    bossCountdownTimer = window.setInterval(updateBossCountdown, 100);
    bossTimeout = window.setTimeout(() => resolveBoss("caught"), bossDuration);
  }

  function updateBossCountdown() {
    const remaining = Math.max(0, bossDeadline - Date.now());
    dom.bossTime.textContent = `${Math.ceil(remaining / 1000)}s`;
    dom.bossBar.style.width = `${clamp((remaining / bossDuration) * 100, 0, 100)}%`;
    if (remaining <= 0) {
      window.clearInterval(bossCountdownTimer);
      bossCountdownTimer = null;
    }
  }

  function showBossFace(word) {
    bossFaceWord = word;
    bossFaceUntil = Date.now() + 1700;
    refreshFace();
    window.setTimeout(refreshFace, 1750);
  }

  function resolveBoss(action) {
    if (!bossOpen || bossResolved) return;
    bossResolved = true;
    window.clearTimeout(bossTimeout);
    window.clearInterval(bossCountdownTimer);
    bossTimeout = null;
    bossCountdownTimer = null;

    let reward = 0;
    let energyDelta = 0;
    let message = "";
    let face = "社畜";
    if (action === "excel" || action === "stare") {
      const choice = action === "excel" ? activeBossScenario.soft : activeBossScenario.hard;
      reward = choice.reward;
      energyDelta = choice.energy;
      if (action === "excel") {
        state.today.bossDodged += 1;
        state.lifetime.bossDodged += 1;
      } else {
        state.today.bossStared += 1;
        state.lifetime.bossStared += 1;
      }
      const outcome = choice.energy > 0 ? "危機暫時解除" : "場面有點僵";
      const note = choice.note ? `，${choice.note}` : "";
      message = `你${choice.action}${note}。${outcome}，+$${formatNumber(reward)}、${bossEnergyLabel(choice.energy)}。`;
      face = action === "excel" ? "心虛" : "挑釁";
      Sound.bossGood();
    } else {
      state.today.bossCaught += 1;
      state.lifetime.bossCaught += 1;
      message = "你來不及反應，這次獎金飛了。理智沒有受損。";
      face = "錯過";
      Sound.bossBad();
    }

    if (reward) addCoins(reward, "boss");
    state.energy = clamp(state.energy + energyDelta, 0, 100);
    if (state.energy > 0) zeroAnnounced = false;
    renderSanity();
    closeBoss();
    showBossFace(face);
    showToast(message, 3200);
    announce(message);
    queueSave();
    if (state.energy <= 0) window.setTimeout(onSanityZero, 1200);
  }

  function closeBoss() {
    bossOpen = false;
    activeBossScenario = null;
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    dom.bossBar.style.width = "100%";
    if (bossReturnFocus && typeof bossReturnFocus.focus === "function") bossReturnFocus.focus();
    bossReturnFocus = null;
    scheduleBoss(randInt(BOSS_MIN_MS, BOSS_MAX_MS));
  }

  function cancelBoss() {
    if (!bossOpen) return;
    bossOpen = false;
    activeBossScenario = null;
    bossResolved = true;
    window.clearTimeout(bossTimeout);
    window.clearInterval(bossCountdownTimer);
    bossTimeout = null;
    bossCountdownTimer = null;
    dom.bossRaid.hidden = true;
    dom.phone.classList.remove("is-boss");
    bossReturnFocus = null;
  }

  function handleKeydown(event) {
    if (bossOpen) {
      if (event.key === "1") {
        event.preventDefault();
        resolveBoss("excel");
        return;
      }
      if (event.key === "2") {
        event.preventDefault();
        resolveBoss("stare");
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        resolveBoss("caught");
        return;
      }
    }
    if (event.key === "Escape" && collectionOpen) {
      event.preventDefault();
      closeCollection();
      return;
    }
    if (event.key === "Escape" && reportOpen) {
      event.preventDefault();
      closeReport();
      return;
    }
    if (event.key !== "Tab" || (!reportOpen && !collectionOpen && !resignOpen && !bossOpen)) return;

    const modal = bossOpen ? dom.bossRaid : reportOpen ? dom.reportModal : collectionOpen ? dom.collectionModal : dom.resignModal;
    const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function init() {
    ensureDay();
    renderAll();
    syncDeepNight();
    setupAudioUnlock();
    setupCoinCollection();

    dom.coffeeButton.addEventListener("click", drinkCoffee);
    dom.patButton.addEventListener("click", patEmployee);
    dom.employeeButton.addEventListener("click", patEmployee);
    dom.deskFileStack.addEventListener("click", openCollection);
    dom.reportButton.addEventListener("click", openReport);
    dom.deskReportButton.addEventListener("click", openReport);
    dom.reportClose.addEventListener("click", closeReport);
    dom.reportModal.querySelector(".modal-backdrop")?.addEventListener("click", closeReport);
    dom.collectionButton.addEventListener("click", openCollection);
    dom.collectionClose.addEventListener("click", closeCollection);
    dom.collectionModal.querySelector(".modal-backdrop")?.addEventListener("click", closeCollection);
    dom.collectionModal.querySelectorAll("[data-collection-tab]").forEach((button) => {
      button.addEventListener("click", () => switchCollectionTab(button.dataset.collectionTab));
    });
    dom.makeReceiptButton.addEventListener("click", generateReceipt);
    dom.downloadReceipt.addEventListener("click", () => Sound.click());
    dom.downloadCertificate.addEventListener("click", () => Sound.click());
    dom.rehireButton.addEventListener("click", rehire);
    dom.resignButton.addEventListener("click", () => {
      if (isFinalCompany()) startRetirement();
      else startResign("glory");
    });
    dom.rageButton.addEventListener("click", () => {
      if (isFinalCompany()) startUnpaidLeave();
      else startResign("rage");
    });
    dom.bossExcel.addEventListener("click", () => resolveBoss("excel"));
    dom.bossStare.addEventListener("click", () => resolveBoss("stare"));
    dom.muteButton.addEventListener("click", () => {
      state.muted = !state.muted;
      Sound.setMuted(state.muted);
      renderMute();
      Sound.click();
      showToast(state.muted ? "音效已關閉。" : "音效已開啟。", 1600);
      queueSave();
    });

    if (state.retired) {
      pendingResign = getRetirementData();
      openCertificate();
      return;
    }

    document.addEventListener("keydown", handleKeydown);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelBoss();
        if (bossTimer) {
          window.clearTimeout(bossTimer);
          bossTimer = null;
        }
        persist();
      } else {
        lastTickAt = Date.now();
        if (!customerTimer && !activeCustomer) scheduleCustomer(1200);
        if (!skyTimer) scheduleSky(1600);
        if (!bossOpen && !bossTimer) scheduleBoss(8000);
      }
    });
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);

    window.setInterval(tick, 1000);
    scheduleCustomer(3600);
    scheduleSky(3200);
    scheduleBoss(randInt(BOSS_MIN_MS, BOSS_MAX_MS));

    const returning = state.lifetime.earned > 0 || Object.keys(state.unlocked).length > 0;
    const company = getCompany(activeCompanyIndex);
    window.setTimeout(() => {
      if (!reportOpen && !collectionOpen && !resignOpen && !bossOpen && !isDeepNight() && !isUnpaidLeaveToday()) showEmployeeBubble("今天也……勉強上班吧。", 2800);
    }, 600);
    window.setTimeout(() => {
      if (!reportOpen && !collectionOpen && !resignOpen && !bossOpen && !isDeepNight() && !isUnpaidLeaveToday()) {
        showToast(
          returning
            ? `歡迎加入新公司，${getRank(state.resignCount).title}。`
            : `開機成功。${company.short} 今天也勉強營業吧。`,
          2600,
        );
      }
    }, 1000);
  }

  init();
})();
