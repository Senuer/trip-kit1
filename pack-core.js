/* trip-kit — 数据包内核：注册、规范化、默认值
 * 一个「数据包」= 一个目的地/主题的全部内容 + 少量配置。
 * 页面本身不含任何国家信息，全部从这里来；AI 也可以在运行时新增数据包或往当前包追加功能模块。
 */
(function () {
  "use strict";

  window.TRIP_PACKS = window.TRIP_PACKS || [];

  const LANG_LABEL = {
    ar: "阿拉伯语", en: "英语", ja: "日语", ko: "韩语", th: "泰语", vi: "越南语",
    es: "西班牙语", fr: "法语", de: "德语", ru: "俄语", pt: "葡萄牙语", it: "意大利语",
    tr: "土耳其语", hi: "印地语", id: "印尼语", ms: "马来语", fa: "波斯语", he: "希伯来语"
  };
  const LANG_NATIVE = {
    ar: "العربية", en: "English", ja: "日本語", ko: "한국어", th: "ไทย", vi: "Tiếng Việt",
    es: "Español", fr: "Français", de: "Deutsch", ru: "Русский", pt: "Português",
    it: "Italiano", tr: "Türkçe", hi: "हिन्दी", id: "Bahasa Indonesia", ms: "Bahasa Melayu",
    fa: "فارسی", he: "עברית"
  };
  const LANG_SPEECH = {
    ar: "ar-SA", en: "en-US", ja: "ja-JP", ko: "ko-KR", th: "th-TH", vi: "vi-VN",
    es: "es-ES", fr: "fr-FR", de: "de-DE", ru: "ru-RU", pt: "pt-PT", it: "it-IT",
    tr: "tr-TR", hi: "hi-IN", id: "id-ID", ms: "ms-MY", fa: "fa-IR", he: "he-IL"
  };
  const OCR_CODE = {
    ar: "ara", en: "eng", ja: "jpn", ko: "kor", th: "tha", vi: "vie", es: "spa",
    fr: "fra", de: "deu", ru: "rus", pt: "por", it: "ita", tr: "tur", hi: "hin",
    id: "ind", ms: "msa", fa: "fas", he: "heb"
  };
  const RTL = ["ar", "fa", "he", "ur"];

  window.TRIP_LANG_META = { LANG_LABEL, LANG_NATIVE, LANG_SPEECH, OCR_CODE, RTL };

  function pad(n) { return String(n).padStart(2, "0"); }
  function dateAfter(days) {
    const d = new Date(Date.now() + days * 86400000);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* 空数据包也能跑：默认 30 天通用训练计划 */
  function defaultPlan(days) {
    const themes = ["建立发音基线", "问候与自我介绍", "交通与入境", "酒店入住", "数字与时间",
      "打车与问路", "餐厅点餐", "会议开场", "会议讨论", "谈判与议价",
      "日程安排", "翻译基本功", "电话沟通", "邮件与消息", "礼仪复习",
      "文化习惯", "场景串烧 1", "场景串烧 2", "影子跟读", "听辨训练",
      "长句拆分", "模拟会议", "模拟出行", "模拟宴请", "全真演练 1",
      "全真演练 2", "查漏补缺", "材料复核", "行李与证件", "出发前一天"];
    const out = [];
    for (let i = 0; i < days; i++) {
      out.push([
        themes[i % themes.length],
        "跟读 5 句场景口语并录音",
        "复习 10 个高频短语",
        "核对今日行前清单"
      ]);
    }
    return out;
  }

  function normalizeModule(m, i) {
    if (!m || typeof m !== "object") return null;
    const type = String(m.type || "").toLowerCase();
    const allow = ["checklist", "table", "text", "links", "phrases", "words", "app", "speaking"];
    if (allow.indexOf(type) < 0) return null;
    const out = {
      id: String(m.id || "m" + i + "_" + Math.random().toString(36).slice(2, 6)),
      type,
      title: String(m.title || "未命名模块"),
      icon: String(m.icon || "🧩"),
      note: String(m.note || ""),
      source: m.source || "local",
      items: Array.isArray(m.items) ? m.items : [],
      columns: Array.isArray(m.columns) ? m.columns.map(String) : [],
      rows: Array.isArray(m.rows) ? m.rows : [],
      body: String(m.body || ""),
      src: String(m.src || ""),
      height: Math.max(160, Math.min(720, Number(m.height) || 320)),
      config: (m.config && typeof m.config === "object") ? m.config : {},
      target: String(m.target || "")
    };
    if (type === "checklist") out.items = out.items.map(String);
    if (type === "phrases") out.items = out.items.map(x => typeof x === "string" ? { text: x, zh: "" } : {
      text: String(x.text || x.en || x.ar || ""), roman: String(x.roman || x.pinyin || ""), zh: String(x.zh || x.cn || "")
    });
    if (type === "links") out.items = out.items.map(x => ({ name: String(x.name || x.title || ""), url: String(x.url || ""), note: String(x.note || "") }));
    if (type === "table") out.rows = out.rows.map(r => Array.isArray(r) ? r.map(String) : [String(r)]);
    if (type === "words") out.items = out.items.map(x => typeof x === "string" ? { word: x, zh: "" } : {
      word: String(x.word || x.term || x.en || ""),
      ipa: String(x.ipa || x.phonetic || ""),
      zh: String(x.zh || x.cn || x.meaning || x.definition || ""),
      ex: String(x.ex || x.example || ""),
      exZh: String(x.exZh || x.exampleZh || "")
    }).filter(x => x.word);
    return out;
  }

  function normalizePack(raw) {
    const p = Object.assign({}, raw || {});
    p.id = String(p.id || "pack").toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 40) || "pack";
    p.appName = String(p.appName || p.name || "出行作战台");
    p.shortName = String(p.shortName || p.appName);
    p.flag = String(p.flag || "🌍");
    p.version = String(p.version || "1.0.0");
    p.destination = String(p.destination || "");
    p.tagline = String(p.tagline || "口语 · 翻译 · 指南 · 工具");
    p.departure = String(p.departure || dateAfter(30)).slice(0, 10);

    const lc = String((p.lang && p.lang.code) || "en").toLowerCase().slice(0, 2);
    const langMeta = {
      code: lc,
      name: LANG_LABEL[lc] || lc,
      native: LANG_NATIVE[lc] || lc,
      short: (LANG_LABEL[lc] || lc).replace("语", ""),
      speech: LANG_SPEECH[lc] || lc,
      ocr: OCR_CODE[lc] || "eng",
      dir: RTL.indexOf(lc) >= 0 ? "rtl" : "ltr"
    };
    p.lang = Object.assign({}, langMeta, p.lang || {});
    p.lang.code = lc;
    /* 模型经常把 speech / ocr 写成中文，这里强制回退到标准码 */
    if (!/^[a-z]{2}(-[a-z0-9]{2,8})?$/i.test(String(p.lang.speech || ""))) p.lang.speech = langMeta.speech;
    if (!/^[a-z]{3}$/i.test(String(p.lang.ocr || ""))) p.lang.ocr = langMeta.ocr;
    if (String(p.lang.short || "").trim().length < 2) p.lang.short = langMeta.short;
    p.lang.dir = RTL.indexOf(lc) >= 0 ? "rtl" : "ltr";

    p.currency = Object.assign({
      code: "USD", name: "美元", subunit: "", decimals: 2, target: "CNY", targetSymbol: "¥"
    }, p.currency || {});
    p.currency.code = String(p.currency.code || "USD").toUpperCase().slice(0, 3);
    p.currency.target = String(p.currency.target || "CNY").toUpperCase().slice(0, 3);
    p.currency.decimals = [0, 2, 3].indexOf(Number(p.currency.decimals)) >= 0 ? Number(p.currency.decimals) : 2;
    if (["JPY", "KRW", "VND", "CLP"].indexOf(p.currency.code) >= 0) p.currency.decimals = 0;
    if (String(p.currency.subunit || "").length > 12) p.currency.subunit = "";

    p.geo = Object.assign({ lat: null, lon: null, tz: "", label: "" }, p.geo || {});

    p.ocrLangs = Array.isArray(p.ocrLangs) && p.ocrLangs.length ? p.ocrLangs.map(String) : ["eng", "chi_sim"];

    p.emergency = Array.isArray(p.emergency) ? p.emergency : [];
    p.scenarios = Array.isArray(p.scenarios) ? p.scenarios : [];
    p.phraseGroups = Array.isArray(p.phraseGroups) ? p.phraseGroups : (Array.isArray(p.arabicGroups) ? p.arabicGroups : []);
    p.numbers = Array.isArray(p.numbers) ? p.numbers : (Array.isArray(p.arabicNumbers) ? p.arabicNumbers : []);
    p.alphabet = Array.isArray(p.alphabet) ? p.alphabet : [];
    p.quiz = Array.isArray(p.quiz) ? p.quiz : [];
    p.etiquetteQuiz = Array.isArray(p.etiquetteQuiz) ? p.etiquetteQuiz : [];
    p.guides = Array.isArray(p.guides) ? p.guides : [];
    p.habits = Array.isArray(p.habits) ? p.habits : [];
    p.assistant = p.assistant && typeof p.assistant === "object" ? p.assistant : null;
    p.cardPresets = Array.isArray(p.cardPresets) ? p.cardPresets : [];

    p.news = {
      rss: String(p.newsRss || (p.news && p.news.rss) || ""),
      sources: Array.isArray(p.newsSources) ? p.newsSources : ((p.news && p.news.sources) || [])
    };

    p.planSeed = Array.isArray(p.planSeed) && p.planSeed.length ? p.planSeed : defaultPlan(30);
    p.planDays = p.planSeed.length;

    p.modules = (Array.isArray(p.modules) ? p.modules : []).map(normalizeModule).filter(Boolean);

    p.builtin = !!p.builtin;
    p.remote = String(p.remote || "");   // 远程数据包地址，留空表示只读本地
    return p;
  }

  window.registerPack = function (raw) {
    const p = normalizePack(raw);
    window.TRIP_PACKS = window.TRIP_PACKS.filter(x => x.id !== p.id);
    window.TRIP_PACKS.push(p);
    return p;
  };
  window.normalizePack = normalizePack;
  window.normalizeModule = normalizeModule;
  window.tripLangMeta = { LANG_LABEL, LANG_NATIVE, LANG_SPEECH, OCR_CODE, RTL };
})();
