/* 数据包：英语单词速记（内置，纯离线）
 * 这个包证明一件事：这套壳子不是只能做出行，换成「单词速记」也照样跑，而且断网可用。
 */
registerPack({
  id: "vocab",
  appName: "英语单词速记",
  shortName: "单词",
  flag: "📚",
  tagline: "单词卡 · 间隔重复 · 听音拼写 · 全离线",
  builtin: true,
  lang: { code: "en", name: "英语", native: "English", short: "英语", speech: "en-US", ocr: "eng", dir: "ltr" },
  currency: { code: "USD", name: "美元", subunit: "cent", decimals: 2, target: "CNY", targetSymbol: "¥" },
  geo: { lat: null, lon: null, tz: "", label: "" },
  ocrLangs: ["eng", "chi_sim"],
  departure: "2027-01-01",
  destination: "商务英语 / 通用高频词",
  newsRss: "",
  emergency: [
    { label: "每日目标", value: "20 词", note: "新词 10 + 复习 10，比一次背 50 个更牢" },
    { label: "复习节奏", value: "1 / 2 / 4 / 7 / 15 天", note: "忘了就回到第 1 天，别硬撑" },
    { label: "检验方式", value: "听音拼写", note: "能拼出来才算真的会" }
  ],

  planSeed: [
    ["建立基线", "过一遍 48 个词，标记眼熟的", "听音拼写 10 个", "把不会的词记到速记本"],
    ["商务高频 1", "背 10 个会议/谈判词", "看义想词 10 个", "跟读例句 5 句"],
    ["商务高频 2", "背 10 个报价/合同词", "听音拼写 10 个", "默写昨天的错词"],
    ["出行高频", "背 10 个机场/酒店词", "看词记义 10 个", "朗读例句"],
    ["数字与时间", "背 8 个数字/日期词", "听写数字", "复习错词"],
    ["动词短语", "背 8 个高频动词短语", "造句 5 句", "听音拼写"],
    ["形容词", "背 8 个评价类形容词", "看义想词", "复习错词"],
    ["场景串烧", "机场 + 酒店 + 会议各 5 词", "听音拼写 15 个", "整理仍不熟的词"],
    ["弱项攻坚", "只练标记为「不认识」的词", "拼写 20 个", "复述例句"],
    ["全量自测", "48 词随机测 30 个", "记录正确率", "错词进明日清单"],
    ["查漏补缺", "重练所有错词", "听音拼写", "朗读例句 10 句"],
    ["输出练习", "用 10 个词写一段工作汇报", "口头复述", "录音回听"],
    ["巩固", "复习全部错词", "限时拼写 30 个", "整理个人词表"],
    ["收尾", "过一遍全部单词", "自测正确率 ≥ 90%", "导出词表备份"]
  ],

  scenarios: [
    {
      id: "meeting", icon: "💼", title: "会议用语", desc: "用单词串成句子",
      lines: [
        { en: "Let's go through the agenda item by item.", zh: "我们逐项过一遍议程。", ar: "", tip: "go through = 逐项过；item by item 逐条" },
        { en: "Could you clarify the delivery schedule?", zh: "能明确一下交付时间吗？", ar: "", tip: "clarify 比 explain 更正式" },
        { en: "We need to negotiate the payment terms.", zh: "我们需要谈一下付款条件。", ar: "", tip: "negotiate + 具体条款，别只说 price" },
        { en: "Let me confirm the figure: 1.5 million dollars.", zh: "我确认一下数字：150 万美元。", ar: "", tip: "数字必须复述确认" },
        { en: "I'll follow up with a written summary.", zh: "我会随后发一份书面纪要。", ar: "", tip: "follow up with = 后续跟进" }
      ]
    }
  ],

  phraseGroups: [
    {
      title: "会议高频", items: [
        ["agenda", "议程", "go through the agenda 过议程"],
        ["clarify", "澄清；明确", "Could you clarify that?"],
        ["negotiate", "谈判；协商", "negotiate the price"],
        ["confirm", "确认", "confirm the figure"],
        ["deadline", "截止时间", "meet the deadline"]
      ]
    },
    {
      title: "出行高频", items: [
        ["boarding pass", "登机牌", "show your boarding pass"],
        ["layover", "中转停留", "a two-hour layover"],
        ["reservation", "预订", "I have a reservation."],
        ["receipt", "收据", "Could I have a receipt?"],
        ["itinerary", "行程单", "a detailed itinerary"]
      ]
    }
  ],
  numbers: [],
  alphabet: [],
  quiz: [],
  etiquetteQuiz: [],
  assistant: null,
  guides: [
    {
      icon: "🧠", title: "怎么用这个包", blocks: [
        { t: "ul", items: [
          "「扩展」页是单词卡：正面英文，点开看中文和例句。",
          "「认识 / 模糊 / 不认识」会按 1、2、4、7、15 天自动安排下次复习。",
          "切到「听音拼写」，听发音把单词拼出来，这是最有效的检验。",
          "全部数据存在本机，断网、飞行模式下都能背。"
        ] },
        { t: "p", text: "想要自己的词表：在「AI」页输入「把这 50 个词做成单词卡：…」，生成后点「搭载」，同样会存到本机离线可用。" }
      ]
    }
  ],
  habits: [
    "背单词的关键是「回想」而不是「重读」：先遮住中文，想 3 秒再看。",
    "一个词至少要在 3 个不同场景见过，才算真的记住。",
    "拼写错一次，就把这个词的例句抄一遍，比重复读 10 遍有用。",
    "每天 20 个词、连续 14 天，比周末突击 200 个词效果好得多。",
    "听音拼写正确率低于 80% 的词，说明只是「眼熟」，不是「会」。"
  ],
  newsSources: [],

  modules: [
    {
      type: "words",
      title: "英语单词速记 · 商务出行 48 词",
      icon: "📚",
      note: "点卡片翻面；认识/模糊/不认识会按间隔重复安排复习。",
      items: [
        { word: "agenda", ipa: "/əˈdʒendə/", zh: "议程；议事日程", ex: "Let's go through the agenda.", exZh: "我们过一遍议程。" },
        { word: "negotiate", ipa: "/nɪˈɡəʊʃieɪt/", zh: "谈判；协商", ex: "We need to negotiate the price.", exZh: "我们需要谈价格。" },
        { word: "clarify", ipa: "/ˈklærəfaɪ/", zh: "澄清；使明确", ex: "Could you clarify the deadline?", exZh: "能明确一下截止时间吗？" },
        { word: "confirm", ipa: "/kənˈfɜːm/", zh: "确认；证实", ex: "Please confirm the figure.", exZh: "请确认这个数字。" },
        { word: "quotation", ipa: "/kwəʊˈteɪʃn/", zh: "报价单；引文", ex: "Here is our quotation.", exZh: "这是我们的报价单。" },
        { word: "invoice", ipa: "/ˈɪnvɔɪs/", zh: "发票；开票", ex: "We'll issue the invoice today.", exZh: "我们今天开票。" },
        { word: "contract", ipa: "/ˈkɒntrækt/", zh: "合同", ex: "Both sides signed the contract.", exZh: "双方签署了合同。" },
        { word: "delivery", ipa: "/dɪˈlɪvəri/", zh: "交付；送货", ex: "The delivery is scheduled for May.", exZh: "交付安排在五月。" },
        { word: "deadline", ipa: "/ˈdedlaɪn/", zh: "截止时间", ex: "We must meet the deadline.", exZh: "我们必须赶上截止时间。" },
        { word: "schedule", ipa: "/ˈʃedjuːl/", zh: "日程；安排", ex: "The schedule is tight.", exZh: "日程很紧。" },
        { word: "budget", ipa: "/ˈbʌdʒɪt/", zh: "预算", ex: "It's within our budget.", exZh: "这在我们预算内。" },
        { word: "payment terms", ipa: "/ˈpeɪmənt tɜːmz/", zh: "付款条件", ex: "What are the payment terms?", exZh: "付款条件是什么？" },
        { word: "deposit", ipa: "/dɪˈpɒzɪt/", zh: "定金；押金", ex: "We need a 30% deposit.", exZh: "我们需要 30% 定金。" },
        { word: "discount", ipa: "/ˈdɪskaʊnt/", zh: "折扣", ex: "Could you offer a discount?", exZh: "能给个折扣吗？" },
        { word: "quantity", ipa: "/ˈkwɒntəti/", zh: "数量", ex: "The quantity is too small.", exZh: "数量太少了。" },
        { word: "sample", ipa: "/ˈsɑːmpl/", zh: "样品", ex: "Can I see a sample?", exZh: "我能看看样品吗？" },
        { word: "warranty", ipa: "/ˈwɒrənti/", zh: "保修；质保", ex: "Two-year warranty included.", exZh: "含两年质保。" },
        { word: "shipment", ipa: "/ˈʃɪpmənt/", zh: "装运；货物", ex: "The shipment arrived on time.", exZh: "货物按时到达。" },
        { word: "customs", ipa: "/ˈkʌstəmz/", zh: "海关", ex: "It's stuck at customs.", exZh: "货卡在海关了。" },
        { word: "warehouse", ipa: "/ˈweəhaʊs/", zh: "仓库", ex: "Ship it to our warehouse.", exZh: "发到我们仓库。" },
        { word: "passport", ipa: "/ˈpɑːspɔːt/", zh: "护照", ex: "May I see your passport?", exZh: "可以看下您的护照吗？" },
        { word: "visa", ipa: "/ˈviːzə/", zh: "签证", ex: "I applied for a business visa.", exZh: "我申请了商务签证。" },
        { word: "boarding pass", ipa: "/ˈbɔːdɪŋ pɑːs/", zh: "登机牌", ex: "Here is my boarding pass.", exZh: "这是我的登机牌。" },
        { word: "luggage", ipa: "/ˈlʌɡɪdʒ/", zh: "行李", ex: "My luggage is missing.", exZh: "我的行李不见了。" },
        { word: "layover", ipa: "/ˈleɪəʊvə/", zh: "中转停留", ex: "I have a two-hour layover.", exZh: "我中转停留两小时。" },
        { word: "terminal", ipa: "/ˈtɜːmɪnl/", zh: "航站楼", ex: "Which terminal is it?", exZh: "是哪个航站楼？" },
        { word: "reservation", ipa: "/ˌrezəˈveɪʃn/", zh: "预订", ex: "I have a reservation under Chen.", exZh: "我用陈的名字预订了。" },
        { word: "check-in", ipa: "/ˈtʃek ɪn/", zh: "入住；值机", ex: "Check-in starts at 2 pm.", exZh: "下午两点开始入住。" },
        { word: "itinerary", ipa: "/aɪˈtɪnərəri/", zh: "行程单", ex: "Please send me the itinerary.", exZh: "请把行程单发我。" },
        { word: "receipt", ipa: "/rɪˈsiːt/", zh: "收据；小票", ex: "Could I have a receipt?", exZh: "能给我张收据吗？" },
        { word: "currency", ipa: "/ˈkʌrənsi/", zh: "货币", ex: "What currency do you accept?", exZh: "你们收什么货币？" },
        { word: "exchange rate", ipa: "/ɪksˈtʃeɪndʒ reɪt/", zh: "汇率", ex: "The exchange rate is fair.", exZh: "汇率还算公道。" },
        { word: "halal", ipa: "/həˈlɑːl/", zh: "清真的", ex: "Is this halal?", exZh: "这是清真的吗？" },
        { word: "allergy", ipa: "/ˈælədʒi/", zh: "过敏", ex: "I have a nut allergy.", exZh: "我对坚果过敏。" },
        { word: "vegetarian", ipa: "/ˌvedʒəˈteəriən/", zh: "素食的", ex: "Do you have vegetarian options?", exZh: "有素食吗？" },
        { word: "appointment", ipa: "/əˈpɔɪntmənt/", zh: "预约；会面", ex: "I have an appointment at 10.", exZh: "我十点有个会面。" },
        { word: "colleague", ipa: "/ˈkɒliːɡ/", zh: "同事", ex: "This is my colleague, Mr. Li.", exZh: "这是我同事李先生。" },
        { word: "department", ipa: "/dɪˈpɑːtmənt/", zh: "部门", ex: "Which department are you in?", exZh: "你在哪个部门？" },
        { word: "responsibility", ipa: "/rɪˌspɒnsəˈbɪləti/", zh: "职责", ex: "That's my responsibility.", exZh: "那是我的职责。" },
        { word: "priority", ipa: "/praɪˈɒrəti/", zh: "优先事项", ex: "Safety is our top priority.", exZh: "安全是我们的首要任务。" },
        { word: "approve", ipa: "/əˈpruːv/", zh: "批准", ex: "The manager approved it.", exZh: "经理批准了。" },
        { word: "proposal", ipa: "/prəˈpəʊzl/", zh: "方案；提案", ex: "We reviewed your proposal.", exZh: "我们看了你的方案。" },
        { word: "feasible", ipa: "/ˈfiːzəbl/", zh: "可行的", ex: "Is that feasible?", exZh: "那可行吗？" },
        { word: "postpone", ipa: "/pəˈspəʊn/", zh: "推迟", ex: "Let's postpone the meeting.", exZh: "我们把会议推迟吧。" },
        { word: "follow up", ipa: "/ˈfɒləʊ ʌp/", zh: "跟进", ex: "I'll follow up by email.", exZh: "我会邮件跟进。" },
        { word: "summary", ipa: "/ˈsʌməri/", zh: "摘要；纪要", ex: "Here is a short summary.", exZh: "这是简短纪要。" },
        { word: "urgent", ipa: "/ˈɜːdʒənt/", zh: "紧急的", ex: "It's urgent, please hurry.", exZh: "很急，请快点。" },
        { word: "available", ipa: "/əˈveɪləbl/", zh: "有空的；可用的", ex: "Are you available tomorrow?", exZh: "你明天有空吗？" }
      ]
    },
    {
      type: "app",
      title: "内嵌小应用 · 单词快测",
      icon: "🧪",
      note: "iframe 沙箱 + postMessage 双向通信演示：父页面把词表传进去，子应用把得分传回来。",
      src: "./apps/word-quiz.html",
      height: 300,
      config: { words: [
        { w: "resilience", z: "韧性" }, { w: "stakeholder", z: "利益相关方" },
        { w: "compliance", z: "合规" }, { w: "negotiate", z: "谈判" }, { w: "deadline", z: "截止时间" }
      ] }
    },
    {
      type: "checklist",
      title: "每日背词流程",
      icon: "✅",
      items: [
        "先复习昨天的错词（5 分钟）",
        "新词 10 个：看词 → 猜义 → 看答案",
        "遮住中文，回想一遍（不要重读）",
        "听音拼写 10 个，错的单独标记",
        "用 3 个新词各造一句",
        "睡前快速过一遍今日错词"
      ]
    }
  ]
});
