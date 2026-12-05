/* 数据包模板（空白起步）
 * 用法：
 *   1) 复制这个文件为 packs/你的id.js
 *   2) 改 id / appName / lang / currency / geo
 *   3) 往 scenarios / guides / modules 里填内容；不想手写就让 AI 页生成
 *   4) 在 index.html 里加一行 <script src="packs/你的id.js"></script>
 * 或者直接跑：python make_pack.py brief.json
 */
registerPack({
  id: "template",
  appName: "我的出行作战台",
  shortName: "出行",
  flag: "🌍",
  tagline: "口语 · 翻译 · 清单 · 工具",
  builtin: true,

  /* 目的地语言：code 用 ISO 639-1（en / ja / de / th ...）
     speech 用于朗读，ocr 用于识别语言包，dir 决定是否从右往左 */
  lang: { code: "en", name: "英语", native: "English", short: "英语", speech: "en-US", ocr: "eng", dir: "ltr" },

  /* 当地货币：decimals 是小数位（日元 0，第纳尔 3） */
  currency: { code: "USD", name: "美元", subunit: "cent", decimals: 2, target: "CNY", targetSymbol: "¥" },

  /* 天气坐标；留空则不显示天气 */
  geo: { lat: null, lon: null, tz: "", label: "" },

  /* 截图翻译可用的语言包，必须在 ocr/lang/ 里有对应 .traineddata.gz */
  ocrLangs: ["eng", "chi_sim"],

  departure: "2027-06-01",
  destination: "待填写",
  newsRss: "",
  newsSources: [],

  emergency: [
    { label: "当地报警", value: "112", note: "多数国家通用紧急号码，出发前核实" },
    { label: "外交部全球领保", value: "+86-10-12308", note: "24 小时应急热线" }
  ],

  planSeed: [
    ["建立基线", "过一遍所有口语场景", "把证件扫描件存好", "确认航班与住宿"],
    ["证件与签证", "核对签证类型与有效期", "打印行程单和保险", "把使馆电话存进手机"],
    ["落地第一件事", "办电话卡/网络", "换少量现金", "确认住处地址"],
    ["交通与通勤", "学会买票/打车说法", "存离线地图", "记下末班车时间"],
    ["吃饭与忌口", "练点餐 5 句", "写清过敏与忌口", "找 2 家备选餐厅"],
    ["安全与求助", "记住紧急电话", "了解常见骗局", "设置紧急联系人"]
  ],

  scenarios: [
    {
      id: "arrival", icon: "✈️", title: "入境与到达", desc: "海关、行李、接机",
      lines: [
        { en: "I'm here for tourism. I'll stay for one week.", zh: "我是来旅游的，待一周。", ar: "", tip: "tourism / business / study 三种目的要说清" },
        { en: "Where can I get a taxi?", zh: "哪里可以打车？", ar: "", tip: "taxi stand / ride-hailing app" },
        { en: "Could you take me to this address?", zh: "能送我去这个地址吗？", ar: "", tip: "把地址写成大字给对方看" }
      ]
    }
  ],

  phraseGroups: [],
  numbers: [],
  alphabet: [],
  quiz: [],
  etiquetteQuiz: [],
  assistant: null,
  guides: [
    {
      icon: "📋", title: "出发前核对", blocks: [
        { t: "ul", items: ["护照有效期 6 个月以上", "签证类型与行程一致", "保险覆盖医疗与紧急转运", "把证件拍照存云端并发自己一份"] }
      ]
    }
  ],
  habits: ["到任何国家，先学会「你好 / 谢谢 / 对不起」三句话。"],

  /* 扩展模块：AI 生成的内容也长这样 */
  modules: [
    {
      type: "speaking",
      title: "口语复盘 · 轻量版",
      icon: "🎙️",
      note: "逐句朗读，系统指出漏掉或没读准的词，最后给一份练习建议。只在本机分析，不上传音频。",
      items: [
        { en: "Could you repeat that, please?", zh: "请您重复一遍好吗？", tip: "repeat 的重音在第二个音节" },
        { en: "I have a reservation under Chen.", zh: "我用陈的名字预订了。", tip: "under 要轻读，不要拖长" },
        { en: "Where is the nearest station?", zh: "最近的车站在哪里？", tip: "nearest 的尾音 t 要收住" },
        { en: "No pork, please. Is this halal?", zh: "请不要猪肉，这是清真吗？", tip: "halal 两个音节都要读清" },
        { en: "I'll follow up by email.", zh: "我会用邮件跟进。", tip: "follow up 连读成 follow-wup" }
      ]
    },
    {
      type: "checklist",
      title: "落地 24 小时清单",
      icon: "✅",
      items: ["连上网（电话卡或 eSIM）", "确认住处与钥匙", "买水和小额现金", "把地址发给家人", "试一次本地交通"]
    }
  ]
});
