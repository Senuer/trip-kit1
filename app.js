/* trip-kit — 应用逻辑（内核，不含任何国家内容）
 * 目的地/主题内容全部来自 data pack；AI 可以在运行时往当前包追加功能模块。
 */
(function () {
  "use strict";

  /* 合并本机生成的数据包，再决定当前用哪一个 */
  (function resolvePacks() {
    let custom = [];
    try { custom = JSON.parse(localStorage.getItem("tripkit.custompacks.v1") || "[]"); } catch (e) { custom = []; }
    (custom || []).forEach(p => { if (p && p.id) window.registerPack(Object.assign({}, p, { builtin: false })); });
    /* 远程数据包的本机缓存：断网时也按上次拉到的版本渲染 */
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf("tripkit.remote.") !== 0) continue;
        const c = JSON.parse(localStorage.getItem(k) || "null");
        if (c && c.pack && c.pack.id) window.registerPack(Object.assign({}, c.pack));
      }
    } catch (e) { /* 缓存坏了就当没有 */ }
    let want = "";
    try {
      want = new URLSearchParams(location.search).get("pack") || "";
      if (!want) {
        const raw = localStorage.getItem("tripkit.activePack.v1");
        if (raw) { try { want = JSON.parse(raw); } catch (e) { want = raw.replace(/^"|"$/g, ""); } }
      }
    } catch (e) {}
    const prof = (() => { try { return localStorage.getItem("tripkit.profile.v1") || "share"; } catch (e) { return "share"; } })();
    const fallback = prof === "personal" ? "oman" : "template";
    window.ACTIVE_PACK = window.TRIP_PACKS.find(p => p.id === want) || window.TRIP_PACKS.find(p => p.id === fallback) || window.TRIP_PACKS[0];
  })();

  const PACK = window.ACTIVE_PACK;
  const L = PACK.lang.code;
  const LM = window.tripLangMeta;
  const PK = (n) => "tripkit." + PACK.id + "." + n + ".v1";

  const CFG_KEY = PK("config");
  const TASK_KEY = PK("tasks");
  const ASSIST_KEY = PK("assist");
  const HIST_KEY = PK("history");
  const LOG_KEY = PK("speaklog");
  const QUIZ_KEY = PK("quiz");
  const IT_KEY = PK("itinerary");
  const CT_KEY = PK("contacts");
  const NT_KEY = PK("notes");
  const EX_KEY = PK("expenses");
  const RV_KEY = PK("review");
  const FX_KEY = PK("fx");
  const MOD_KEY = PK("modules");
  const WORDS_KEY = PK("words");
  const AI_KEY = "tripkit.ai.v1";
  const ALL_KEYS = [CFG_KEY, TASK_KEY, ASSIST_KEY, HIST_KEY, LOG_KEY, QUIZ_KEY, IT_KEY, CT_KEY, NT_KEY, EX_KEY, RV_KEY, FX_KEY, MOD_KEY, WORDS_KEY];

  /* 从老版「阿曼行前作战台」无痛搬家：老键名去掉前缀即可 */
  (function migrate() {
    try {
      Object.keys(localStorage).forEach(k => {
        if (k.indexOf("omanReady.") !== 0) return;
        const nk = "tripkit.oman." + k.slice("omanReady.".length);
        if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
      });
    } catch (e) { /* 忽略 */ }
  })();

  const defaults = {
    departure: PACK.departure,
    rssProxy: "https://api.rss2json.com/v1/api.json?rss_url=",
    transEndpoint: "https://api.mymemory.translated.net/get?q={q}&langpair={pair}",
    name: ""
  };

  const store = {
    get(key, fallback) {
      try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 无痕模式忽略 */ }
    }
  };

  let cfg = Object.assign({}, defaults, store.get(CFG_KEY, {}));
  if (cfg.remote) PACK.remote = cfg.remote;
  let tasks = store.get(TASK_KEY, {});
  let assistChecks = store.get(ASSIST_KEY, {});
  let history = store.get(HIST_KEY, []);
  let speakLog = store.get(LOG_KEY, []);
  let quizState = store.get(QUIZ_KEY, { index: 0, correct: 0, answered: 0 });
  let currentScenario = 0;
  let currentAssistant = "translator";
  let habitIndex = 0;
  let recognizer = null;
  let convRecognizer = null;
  let transFinalText = "";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const decodeHtml = (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; };

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => toast("已复制到剪贴板")).catch(() => fallbackCopy(text));
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("已复制到剪贴板"); } catch (e) { toast("复制失败，请手动选择文本"); }
    document.body.removeChild(ta);
  }

  /* ---------- 语音 ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function speak(text, lang, rate) {
    if (!text) return;
    if (!("speechSynthesis" in window)) { toast("当前浏览器不支持语音朗读"); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || "en-US";
      u.rate = rate || 0.9;
      const voices = window.speechSynthesis.getVoices() || [];
      const base = u.lang.slice(0, 2).toLowerCase();
      const exact = voices.find(v => v.lang.replace("_", "-").toLowerCase() === u.lang.toLowerCase());
      const loose = voices.find(v => v.lang.toLowerCase().startsWith(base));
      if (exact) u.voice = exact; else if (loose) u.voice = loose;
      window.speechSynthesis.speak(u);
    } catch (e) { toast("朗读失败：" + e.message); }
  }

  function makeRecognizer(lang, continuous, onText, onStatus, onEnd) {
    if (!SR) { toast("当前浏览器不支持语音识别，请使用 Chrome / Edge / 安卓浏览器，或直接输入文字"); return null; }
    const r = new SR();
    r.lang = lang;
    r.continuous = continuous;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onstart = () => onStatus("正在聆听…", true);
    r.onend = () => { onStatus("麦克风已停止", false); if (onEnd) onEnd(); };
    r.onerror = (e) => {
      const map = { "not-allowed": "麦克风权限被拒绝，请在浏览器设置中允许", "no-speech": "没有听到声音，请再试一次", "network": "语音识别需要联网，请检查网络", "aborted": "已取消" };
      onStatus(map[e.error] || ("识别错误：" + e.error), false);
    };
    r.onresult = (e) => {
      let interim = "", final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t; else interim += t;
      }
      onText(final.trim(), interim.trim());
    };
    return r;
  }

  function stopRecognition(which) {
    if (which === "conv") { if (convRecognizer) { try { convRecognizer.stop(); } catch (e) {} convRecognizer = null; } }
    else if (recognizer) { try { recognizer.stop(); } catch (e) {} recognizer = null; }
  }

  /* ---------- 评分 ---------- */
  function words(s) {
    return String(s || "").toLowerCase().replace(/[^a-z\u0600-\u06ff\u4e00-\u9fa5\s']/g, " ").split(/\s+/).filter(Boolean);
  }
  function scoreSpeech(target, said) {
    const t = words(target), s = words(said);
    if (!t.length || !s.length) return { score: 0, missing: t.join(" ") };
    const pool = s.slice();
    let hit = 0;
    const missing = [];
    t.forEach(w => { const i = pool.indexOf(w); if (i >= 0) { hit++; pool.splice(i, 1); } else missing.push(w); });
    const lenPenalty = Math.max(0, (s.length - t.length) / Math.max(t.length, 1)) * 15;
    return { score: Math.max(0, Math.min(100, Math.round(hit / t.length * 100 - lenPenalty))), missing: missing.join(" ") };
  }

  /* ---------- 导航：4 个板块 + 二级子页 ---------- */
  const PROFILE_KEY = "tripkit.profile.v1";
  let profile = "share";
  try { profile = localStorage.getItem(PROFILE_KEY) || "share"; } catch (e) {}
  if (profile !== "personal") profile = "share";

  const GROUP_META = {
    today: ["🏠", "今日"], assistant: ["🧰", "助理"], feature: ["✨", "功能"],
    tools: ["🛠️", "工具"], settings: ["⚙️", "设置"]
  };
  const GROUPS_PERSONAL = {
    today: { def: "today", items: [] },
    assistant: { def: "speak", items: [["speak", "🎤 口语"], ["translate", "🌐 翻译"], ["lang", "🔤 外语"], ["assistant", "🧰 助理"], ["guides", "📋 指南"], ["live", "📰 动态"]] },
    tools: { def: "tools", items: [["tools", "🛠️ 工具箱"], ["modules", "🧩 扩展"], ["ai", "✨ AI"]] },
    settings: { def: "settings", items: [["feedback", "💬 反馈"]] }
  };
  const GROUPS_SHARE = {
    feature: { def: "speak", items: [["speak", "🎤 口语"], ["translate", "🌐 翻译"], ["lang", "🔤 外语"], ["guides", "📋 指南"], ["live", "📰 动态"], ["modules", "🧩 扩展"]] },
    tools: { def: "tools", items: [["tools", "🛠️ 工具箱"], ["ai", "✨ AI"]] },
    settings: { def: "settings", items: [["feedback", "💬 反馈"]] }
  };
  const GROUPS = profile === "personal" ? GROUPS_PERSONAL : GROUPS_SHARE;
  function renderNav() {
    const nav = document.querySelector(".tabbar");
    if (!nav) return;
    nav.innerHTML = Object.keys(GROUPS).map(g => {
      const m = GROUP_META[g] || ["📄", g];
      return `<button data-group="${g}" class="${g === (GROUPS[Object.keys(GROUPS)[0]] ? "" : "")}"><span>${m[0]}</span>${m[1]}</button>`;
    }).join("");
    nav.querySelectorAll("button").forEach(b => b.addEventListener("click", () => activateTab(GROUPS[b.dataset.group].def)));
  }

  const TAB_GROUP = {};
  Object.keys(GROUPS).forEach(g => { TAB_GROUP[g] = g; GROUPS[g].items.forEach(([t]) => TAB_GROUP[t] = g); });
  const VIEW_LABEL = {};
  Object.keys(GROUPS).forEach(g => GROUPS[g].items.forEach(([t, l]) => VIEW_LABEL[t] = l));

  let userHidden = [];
  try { userHidden = JSON.parse(localStorage.getItem("tripkit.hiddenViews.v1") || "[]") || []; } catch (e) {}
  const runtimeHidden = new Set();

  function viewAvailable(tab) {
    if (tab === "today") return profile === "personal";
    if (tab === "lang") return !!(PACK.alphabet.length || PACK.phraseGroups.length || PACK.numbers.length || PACK.quiz.length);
    if (tab === "assistant") return !!PACK.assistant;
    if (tab === "live") return !!(PACK.news.sources.length || PACK.news.rss);
    return true;
  }
  function isViewOn(tab) { return viewAvailable(tab) && !userHidden.includes(tab) && !runtimeHidden.has(tab); }

  function renderSubnav(group) {
    const el = $("subnav");
    if (!el) return;
    const g = GROUPS[group] ? group : Object.keys(GROUPS)[0];
    const items = GROUPS[g].items.filter(([t]) => isViewOn(t));
    if (!items.length) { el.hidden = true; el.innerHTML = ""; return; }
    el.hidden = false;
    el.innerHTML = items.map(([t, l]) => `<button data-sub="${t}">${l}</button>`).join("");
    el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => activateTab(b.dataset.sub)));
  }

  function renderViewToggles() {
    const wrap = $("viewToggles");
    if (!wrap) return;
    wrap.innerHTML = Object.keys(VIEW_LABEL).map(t =>
      `<label class="chip ${isViewOn(t) ? "active" : ""}" style="cursor:pointer">
        <input type="checkbox" data-view="${t}" ${isViewOn(t) ? "checked" : ""} ${viewAvailable(t) ? "" : "disabled"}> ${esc(VIEW_LABEL[t])}
      </label>`).join("");
    wrap.querySelectorAll("input[data-view]").forEach(cb => cb.addEventListener("change", () => {
      const t = cb.dataset.view;
      const on = cb.checked;
      if (on) userHidden = userHidden.filter(x => x !== t);
      else if (userHidden.indexOf(t) < 0) userHidden.push(t);
      try { localStorage.setItem("tripkit.hiddenViews.v1", JSON.stringify(userHidden)); } catch (e) {}
      applyViewVisibility();
      toast(on ? "板块已显示" : "板块已隐藏");
    }));
  }

  function applyViewVisibility() {
    Object.keys(VIEW_LABEL).forEach(t => { const p = $("tab-" + t); if (p) p.hidden = !isViewOn(t); });
    const todayPanel = $("tab-today");
    if (todayPanel) todayPanel.hidden = profile !== "personal";
    const topCount = $("topCountdown");
    if (topCount) topCount.hidden = profile !== "personal";
    renderViewToggles();
    const active = document.querySelector(".tab-panel.active");
    const cur = active && active.dataset.tab;
    renderSubnav(cur ? (TAB_GROUP[cur] || "today") : "today");
    document.querySelectorAll("#subnav button").forEach(b => b.classList.toggle("active", b.dataset.sub === cur));
  }

  function activateTab(name) {
    const group = TAB_GROUP[name] || "today";
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.dataset.tab === name));
    document.querySelectorAll(".tabbar button").forEach(b => b.classList.toggle("active", b.dataset.group === group));
    renderSubnav(group);
    document.querySelectorAll("#subnav button").forEach(b => b.classList.toggle("active", b.dataset.sub === name));
    window.scrollTo({ top: 0, behavior: "smooth" });
    try { store.set(PK("tab"), name); } catch (e) {}
  }
  document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => activateTab(b.dataset.goto)));

  /* ---------- 倒计时与今日 ---------- */
  function dayIndex() {
    const dep = new Date(cfg.departure + "T00:00:00");
    const now = new Date();
    const remain = Math.ceil((dep - now) / 86400000);
    const days = PACK.planDays || 30;
    return { remain: Math.max(0, remain), index: Math.max(0, Math.min(days - 1, days - remain)) };
  }
  function renderToday() {
    const { remain, index } = dayIndex();
    $("heroDays").innerHTML = remain + "<small>天</small>";
    $("topCountdown").textContent = "距出发 " + remain + " 天";
    $("heroDate").textContent = "出发日期：" + cfg.departure + (cfg.name ? " · " + cfg.name : "");
    const seed = PACK.planSeed[index % PACK.planSeed.length];
    $("todayFocus").textContent = "第 " + (index + 1) + "/" + (PACK.planDays || 30) + " 天 · " + seed[0];
    const done = tasks[index] || [];
    $("todayTasks").innerHTML = seed.slice(1).map((t, i) =>
      `<label class="task ${done[i] ? "done" : ""}"><input type="checkbox" data-task="${i}" ${done[i] ? "checked" : ""}><span>${esc(t)}</span></label>`
    ).join("");
    $("todayTasks").querySelectorAll("input").forEach(cb => cb.addEventListener("change", () => {
      const arr = tasks[index] || [];
      arr[Number(cb.dataset.task)] = cb.checked;
      tasks[index] = arr;
      store.set(TASK_KEY, tasks);
      renderToday(); renderProgress();
    }));
    renderProgress();

    $("emergencyList").innerHTML = PACK.emergency.map(e =>
      `<div class="emergency"><span>${esc(e.label)}<small>${esc(e.note)}</small></span><strong>${esc(e.value)}</strong></div>`
    ).join("");
    renderHabit();
  }
  function renderProgress() {
    const total = Object.values(tasks).reduce((n, arr) => n + (Array.isArray(arr) ? arr.filter(Boolean).length : 0), 0);
    const target = PACK.planSeed.reduce((n, d) => n + Math.max(1, d.length - 1), 0);
    $("planProgressText").textContent = total + " / " + target;
    $("planProgress").style.width = Math.min(100, target ? total / target * 100 : 0) + "%";
  }
  function renderHabit() {
    const list = PACK.habits.length ? PACK.habits : ["这个数据包还没有填「当地习惯」，可以在 AI 页让模型补一批。"];
    $("habitToday").textContent = list[habitIndex % list.length];
  }
  $("nextHabit").addEventListener("click", () => { habitIndex++; renderHabit(); });

  /* ---------- 口语 ---------- */
  function renderScenarioChips() {
    $("scenarioChips").innerHTML = PACK.scenarios.length ? PACK.scenarios.map((s, i) =>
      `<button class="chip ${i === currentScenario ? "active" : ""}" data-sc="${i}">${tiny(s.icon)} ${esc(s.title)}</button>`
    ).join("") : `<span class="muted">这个数据包还没有口语场景。到「AI」页描述你要练的场景，生成后会自动出现在这里。</span>`;
    $("scenarioChips").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      currentScenario = Number(b.dataset.sc);
      stopRecognition("main");
      renderScenarioChips(); renderScenario();
    }));
  }
  /* 模型经常把「目标语言」写进 en 字段，这里按字符集自动归位 */
  function isLatinOnly(t) { return /^[\x20-\x7E\s\u00A0-\u024F]*$/.test(String(t || "")); }
  function lineFields(l) {
    const code = PACK.lang.code;
    const en = String(l.en || ""), ar = String(l.ar || "");
    if (code === "en") return { target: "", english: en, roman: "" };
    if (en && !isLatinOnly(en) && (!ar || isLatinOnly(ar))) return { target: en, english: "", roman: ar };
    return { target: ar, english: isLatinOnly(en) ? en : "", roman: "" };
  }

  function renderScenario() {
    const s = PACK.scenarios[currentScenario] || { icon: "🗣️", title: "还没有场景", desc: "在 AI 页生成一批口语场景", lines: [] };
    $("scenarioTitle").textContent = s.icon + " " + s.title;
    $("scenarioDesc").textContent = s.desc + " · 共 " + s.lines.length + " 句";
    $("dialogueList").innerHTML = s.lines.map((l, i) => {
      const f = lineFields(l);
      return `<div class="line" data-line="${i}">
        <div class="en ${isRTLText(f.target) ? "ar" : ""}" dir="${isRTLText(f.target) ? "rtl" : "auto"}">${esc(f.target || f.english)}</div>
        ${f.target && f.english ? `<div class="muted">${esc(f.english)}</div>` : ""}
        ${f.roman ? `<div class="muted">读音：${esc(f.roman)}</div>` : ""}
        <div class="zh">${esc(l.zh)}</div>
        <div class="tip">提示：${esc(l.tip)}</div>
        <div class="line-actions">
          ${f.english ? `<button class="btn tiny ghost" data-act="en" data-i="${i}">🔊 英文</button>` : ""}
          ${f.target ? `<button class="btn tiny ghost" data-act="ar" data-i="${i}">🔊 ${esc(PACK.lang.short)}</button>` : ""}
          <button class="btn tiny ghost" data-act="target" data-i="${i}">🎯 跟读这句</button>
        </div>
      </div>`;
    }).join("");
    $("dialogueList").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const line = s.lines[Number(b.dataset.i)];
      const f = lineFields(line);
      const act = b.dataset.act;
      if (act === "target") {
        $("freeTarget").value = f.target || f.english;
        $("freeResult").textContent = "目标句已填入下方，点击下方「说这句」开始。";
        activateTab("speak");
        $("freeTarget").scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (act === "en") {
        speak(f.english, $("voiceAccent").value, Number($("ttsRate").value));
      } else {
        speak(f.target, PACK.lang.speech, Number($("ttsRate").value));
      }
    }));
  }
  $("ttsRate").addEventListener("input", e => $("rateValue").textContent = e.target.value);

  $("speakMic").addEventListener("click", () => {
    stopRecognition("main");
    const s = PACK.scenarios[currentScenario];
    const targets = s.lines.map(l => { const f = lineFields(l); return f.target || f.english; });
    const recLang = L === "en" ? $("voiceAccent").value : PACK.lang.speech;
    let idx = 0;
    recognizer = makeRecognizer(recLang, true,
      (finalText, interim) => {
        if (interim) $("speakStatus").textContent = "听到：" + interim;
        if (!finalText) return;
        const target = targets[idx % targets.length];
        const r = scoreSpeech(target, finalText);
        const item = { time: new Date().toISOString(), target, said: finalText, score: r.score };
        speakLog.unshift(item); speakLog = speakLog.slice(0, 60);
        store.set(LOG_KEY, speakLog);
        $("speakStatus").textContent = r.score >= 70 ? "很好！继续下一句" : "再试一次，注意漏掉的单词";
        renderSpeakLog();
        const el = $("dialogueList").querySelector(`[data-line="${idx % targets.length}"]`);
        if (el) { el.classList.add("active-line"); setTimeout(() => el.classList.remove("active-line"), 1200); }
        idx++;
      },
      (txt, live) => { $("speakStatus").textContent = txt; $("speakStatus").classList.toggle("live", live); },
      () => { recognizer = null; }
    );
    if (recognizer) recognizer.start();
  });
  $("speakStop").addEventListener("click", () => stopRecognition("main"));

  $("freeTts").addEventListener("click", () => speak($("freeTarget").value, $("voiceAccent").value, Number($("ttsRate").value)));
  $("freeMic").addEventListener("click", () => {
    const target = $("freeTarget").value.trim();
    if (!target) { toast("请先输入目标句"); return; }
    stopRecognition("main");
    recognizer = makeRecognizer(L === "en" ? $("voiceAccent").value : PACK.lang.speech, false,
      (finalText) => {
        if (!finalText) return;
        const r = scoreSpeech(target, finalText);
        $("freeResult").innerHTML = `<div class="score ${r.score < 70 ? "low" : ""}">${r.score} 分</div>
          <div>你说的是：${esc(finalText)}</div>
          ${r.missing ? `<div class="muted">需加强的词：${esc(r.missing)}</div>` : "<div>关键词都覆盖到了 👍</div>"}`;
        speakLog.unshift({ time: new Date().toISOString(), target, said: finalText, score: r.score });
        speakLog = speakLog.slice(0, 60); store.set(LOG_KEY, speakLog); renderSpeakLog();
      },
      (txt, live) => { $("speakStatus").textContent = txt; $("speakStatus").classList.toggle("live", live); },
      () => { recognizer = null; }
    );
    if (recognizer) recognizer.start();
  });
  function renderSpeakLog() {
    $("speakLog").innerHTML = speakLog.length ? speakLog.map(x =>
      `<div class="log-item"><div>${esc(x.said)}</div><div class="meta"><span>目标：${esc(x.target)}</span><span class="${x.score < 70 ? "bad" : ""}">${x.score} 分 · ${new Date(x.time).toLocaleString("zh-CN")}</span></div></div>`
    ).join("") : `<p class="muted">还没有记录，先跟读一句吧。</p>`;
  }
  $("clearSpeakLog").addEventListener("click", () => { speakLog = []; store.set(LOG_KEY, speakLog); renderSpeakLog(); toast("已清空跟读记录"); });

  /* ---------- 语言（随数据包变化） ---------- */
  const langName = { en: "英语 / English", zh: "中文 / 中文" };
  const langCode = { en: "en-US", zh: "zh-CN" };
  const pairCode = { en: "en", zh: "zh-CN" };
  if (L !== "en" && L !== "zh") {
    langName[L] = PACK.lang.name + " / " + PACK.lang.native;
    langCode[L] = PACK.lang.speech;
    pairCode[L] = L;
  }
  const LANGS = ["zh", "en"].indexOf(L) >= 0 ? ["zh", "en"] : ["zh", "en", L];
  const isRTL = (code) => LM.RTL.indexOf(code) >= 0;

  function buildTransOptions() {
    const sel = $("transPair");
    const prev = sel.value;
    const order = L === "ar" ? [["en", "ar"], ["ar", "en"], ["zh", "en"], ["en", "zh"], ["zh", "ar"], ["ar", "zh"]]
      : LANGS.flatMap(a => LANGS.filter(b => b !== a).map(b => [a, b]));
    sel.innerHTML = order.map(([a, b]) => `<option value="${a}-${b}">${langName[a].split(" / ")[0]} → ${langName[b].split(" / ")[0]}</option>`).join("");
    if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  }
  function buildConvOptions() {
    [["convLangA", "en"], ["convLangB", L]].forEach(([id, def]) => {
      const sel = $(id);
      const prev = sel.value;
      sel.innerHTML = LANGS.map(c => `<option value="${c}">${langName[c].split(" / ")[0]}</option>`).join("");
      sel.value = prev && LANGS.indexOf(prev) >= 0 ? prev : def;
    });
  }

  function currentPair() { return $("transPair").value; }
  function updateTransLabels() {
    const [a, b] = currentPair().split("-");
    $("sourceLabel").textContent = langName[a];
    $("targetLabel").textContent = langName[b];
  }
  $("transPair").addEventListener("change", updateTransLabels);

  const offlinePhrases = {
    "hello": ["مرحباً", "你好"], "thank you": ["شكراً", "谢谢"], "please": ["من فضلك", "请"],
    "yes": ["نعم", "是"], "no": ["لا", "不"], "good morning": ["صباح الخير", "早上好"],
    "sorry": ["عذراً", "抱歉"], "airport": ["المطار", "机场"], "hotel": ["الفندق", "酒店"],
    "مرحباً": ["hello", "你好"], "شكراً": ["thank you", "谢谢"], "نعم": ["yes", "是"],
    "你好": ["hello", "مرحباً"], "谢谢": ["thank you", "شكراً"], "请": ["please", "من فضلك"]
  };

  async function translateText(text, pair) {
    const [a, b] = pair.split("-");
    const key = text.trim().toLowerCase();
    if (offlinePhrases[key]) return { text: offlinePhrases[key][0], offline: true };
    try {
      const url = cfg.transEndpoint
        .replace("{q}", encodeURIComponent(text))
        .replace("{pair}", encodeURIComponent(pairCode[a] + "|" + pairCode[b]));
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const out = data && data.responseData && data.responseData.translatedText;
      if (!out || data.responseStatus !== 200) throw new Error("翻译服务未返回结果");
      const decoded = decodeHtml(out);
      if (decoded.toLowerCase().indexOf("quota") >= 0 || decoded.indexOf("INVALID") >= 0) throw new Error("接口限额或参数错误");
      return { text: decoded, offline: false };
    } catch (e) {
      return { text: "翻译失败：" + e.message + "（可检查网络，或在设置中更换翻译接口）", offline: false, error: true };
    }
  }

  function showTranslation(text, offline) {
    const [a, b] = currentPair().split("-");
    const el = $("transOutput");
    el.textContent = text;
    el.classList.toggle("ar", isRTL(b));
    $("transHint").textContent = offline ? "当前使用离线短语库（未联网）。完整翻译需要网络连接。" : "默认使用免费公共翻译接口；商务关键条款请人工复核。";
    if ($("autoSpeak").checked && !offline && !text.startsWith("翻译失败")) speak(text, langCode[b], Number($("ttsRate").value));
    return text;
  }

  async function doTranslate(text) {
    if (!text || !text.trim()) return;
    const r = await translateText(text, currentPair());
    showTranslation(r.text, r.offline);
  }

  $("transGo").addEventListener("click", () => doTranslate($("transInput").value.trim()));
  $("transClear").addEventListener("click", () => { $("transInput").value = ""; $("transOutput").textContent = "译文会显示在这里。"; transFinalText = ""; });
  $("transSpeak").addEventListener("click", () => speak($("transOutput").textContent, langCode[currentPair().split("-")[1]], Number($("ttsRate").value)));
  $("transCopy").addEventListener("click", () => copyText($("transOutput").textContent));
  $("transSave").addEventListener("click", () => {
    const src = $("transInput").value.trim(), out = $("transOutput").textContent;
    if (!src || out === "译文会显示在这里。") { toast("还没有可收藏的内容"); return; }
    history.unshift({ time: new Date().toISOString(), src, out, pair: currentPair() });
    history = history.slice(0, 80); store.set(HIST_KEY, history); renderHistory(); toast("已收藏");
  });

  $("transMic").addEventListener("click", () => {
    stopRecognition("main");
    const [a] = currentPair().split("-");
    transFinalText = $("transInput").value.trim();
    let timer = null;
    recognizer = makeRecognizer(langCode[a], true,
      (finalText, interim) => {
        if (finalText) {
          transFinalText = (transFinalText + " " + finalText).trim();
          $("transInput").value = transFinalText;
          clearTimeout(timer);
          timer = setTimeout(() => doTranslate(finalText), 500);
        } else if (interim) {
          $("transInput").value = (transFinalText + " " + interim).trim();
        }
      },
      (txt, live) => { $("speakStatus") && ($("speakStatus").textContent = txt); $("transHint").textContent = txt; },
      () => { recognizer = null; }
    );
    if (recognizer) recognizer.start();
  });
  $("transStop").addEventListener("click", () => stopRecognition("main"));

  function renderHistory() {
    $("transHistory").innerHTML = history.length ? history.map((h, i) =>
      `<div class="log-item"><div>${esc(h.src)}</div><div class="${isRTL((h.pair||"").split("-")[1]) ? "ar" : ""}" style="font-size:15px">${esc(h.out)}</div>
       <div class="meta"><span>${esc(h.pair)}</span><button class="btn tiny ghost" data-hcopy="${i}">复制</button></div></div>`
    ).join("") : `<p class="muted">还没有收藏记录。</p>`;
    $("transHistory").querySelectorAll("button").forEach(b => b.addEventListener("click", () => copyText(history[Number(b.dataset.hcopy)].out)));
  }
  $("clearTransHistory").addEventListener("click", () => { history = []; store.set(HIST_KEY, history); renderHistory(); toast("已清空"); });

  /* 双语对话 */
  function updateConvLabels() {
    document.querySelectorAll("#convLangA,#convLangB").forEach(sel => {
      const label = sel.closest("label").querySelector(".langName");
      if (label) label.textContent = langName[sel.value].split(" / ")[0];
    });
  }
  $("convLangA").addEventListener("change", updateConvLabels);
  $("convLangB").addEventListener("change", updateConvLabels);

  function appendConv(side, src, out) {
    const div = document.createElement("div");
    div.className = "conv-msg " + side;
    div.innerHTML = `<div>${esc(src)}</div><div class="sub">译文：</div><div>${esc(out)}</div>`;
    $("convLog").appendChild(div);
    $("convLog").scrollTop = $("convLog").scrollHeight;
  }
  function startConv(which) {
    stopRecognition("conv");
    const a = $("convLangA").value, b = $("convLangB").value;
    const from = which === "a" ? a : b;
    const to = which === "a" ? b : a;
    convRecognizer = makeRecognizer(langCode[from], false,
      async (finalText) => {
        if (!finalText) return;
        const r = await translateText(finalText, from + "-" + to);
        appendConv(which, finalText, r.text);
        if (!r.offline && !r.error) speak(r.text, langCode[to], Number($("ttsRate").value));
      },
      (txt, live) => { $("transHint").textContent = (which === "a" ? "我方" : "对方") + "：" + txt; },
      () => { convRecognizer = null; }
    );
    if (convRecognizer) convRecognizer.start();
  }
  $("convMicA").addEventListener("click", () => startConv("a"));
  $("convMicB").addEventListener("click", () => startConv("b"));
  $("convStop").addEventListener("click", () => stopRecognition("conv"));

  /* ---------- 截图翻译（本地 OCR） ---------- */
  let ocrFile = null;
  let ocrLangDetected = "en";
  let ocrWorker = null;
  let ocrWorkerKey = "";
  let tesseractPromise = null;

  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    if (tesseractPromise) return tesseractPromise;
    tesseractPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "./ocr/tesseract.min.js";
      s.onload = () => resolve();
      s.onerror = () => { tesseractPromise = null; reject(new Error("识别引擎加载失败")); };
      document.head.appendChild(s);
    });
    return tesseractPromise;
  }

  async function getOcrWorker(langs, onProgress) {
    const key = langs.join("+");
    if (ocrWorker && ocrWorkerKey !== key) {
      try { await ocrWorker.terminate(); } catch (e) {}
      ocrWorker = null;
    }
    if (!ocrWorker) {
      onProgress("正在加载识别引擎…");
      await loadTesseract();
      const statusMap = {
        "loading tesseract core": "加载核心",
        "initializing tesseract": "初始化引擎",
        "loading language traineddata": "加载语言包",
        "initializing api": "准备识别",
        "recognizing text": "识别中"
      };
      ocrWorker = await Tesseract.createWorker(langs, 1, {
        langPath: "./ocr/lang",
        workerPath: "./ocr/worker.min.js",
        cacheMethod: "write",
        logger: m => {
          if (!m) return;
          const pct = m.progress == null ? "" : " " + Math.round(m.progress * 100) + "%";
          onProgress((statusMap[m.status] || m.status || "处理中") + pct);
        }
      });
      ocrWorkerKey = key;
    }
    return ocrWorker;
  }

  function setOcrFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast("请选择图片文件"); return; }
    if (file.size > 20 * 1024 * 1024) { toast("图片太大，请压缩到 20MB 以内"); return; }
    ocrFile = file;
    $("ocrPreview").src = URL.createObjectURL(file);
    $("ocrPreviewWrap").hidden = false;
    $("ocrText").value = "";
    $("ocrOutput").textContent = "译文会显示在这里。";
    $("ocrProgress").textContent = "图片已就绪，点击「识别并翻译」";
  }

  $("ocrDrop").addEventListener("click", () => $("ocrFile").click());
  $("ocrFile").addEventListener("change", e => setOcrFile(e.target.files && e.target.files[0]));
  $("ocrCamera").addEventListener("click", () => $("ocrCameraInput").click());
  $("ocrCameraInput").addEventListener("change", e => setOcrFile(e.target.files && e.target.files[0]));
  ["dragenter", "dragover"].forEach(t => $("ocrDrop").addEventListener(t, e => { e.preventDefault(); $("ocrDrop").classList.add("drag"); }));
  ["dragleave", "drop"].forEach(t => $("ocrDrop").addEventListener(t, e => { e.preventDefault(); $("ocrDrop").classList.remove("drag"); }));
  $("ocrDrop").addEventListener("drop", e => { const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) setOcrFile(f); });
  document.addEventListener("paste", e => {
    if (!$("tab-translate").classList.contains("active")) return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    for (const it of items) {
      if (it.type && it.type.indexOf("image/") === 0) {
        const f = it.getAsFile();
        if (f) { setOcrFile(f); e.preventDefault(); toast("已粘贴截图"); break; }
      }
    }
  });

  const OCR_LABEL = { eng: "英文", ara: "阿拉伯语", chi_sim: "中文", jpn: "日语", kor: "韩语", rus: "俄语", deu: "德语", fra: "法语", spa: "西班牙语", tha: "泰语", hin: "印地语", por: "葡萄牙语", ita: "意大利语", tur: "土耳其语", vie: "越南语", ind: "印尼语" };
  function ocrAutoLangs() {
    const base = PACK.lang.ocr && PACK.ocrLangs.indexOf(PACK.lang.ocr) >= 0 ? [PACK.lang.ocr] : [];
    return [...new Set([...base, "eng"])];
  }
  function buildOcrOptions() {
    const sel = $("ocrLang");
    const prev = sel.value;
    const auto = ocrAutoLangs();
    sel.innerHTML = `<option value="auto">自动（${auto.map(c => OCR_LABEL[c] || c).join(" + ")}）</option>` +
      PACK.ocrLangs.map(c => `<option value="${c}">${OCR_LABEL[c] || c}</option>`).join("");
    if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  }
  function guessLang(text, mode) {
    if (mode !== "auto") return mode;
    const ar = (text.match(/[\u0600-\u06ff]/g) || []).length;
    const zh = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const ja = (text.match(/[\u3040-\u30ff]/g) || []).length;
    const ko = (text.match(/[\uac00-\ud7af]/g) || []).length;
    const th = (text.match(/[\u0e00-\u0e7f]/g) || []).length;
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    if (zh > ar && zh > latin) return "zh";
    if (ja > 3) return "ja";
    if (ko > 3) return "ko";
    if (th > 3) return "th";
    if (ar > 5 && ar > latin * 0.5) return "ar";
    return "en";
  }

  function chunkText(text, max) {
    const lines = String(text).split(/\n+/);
    const out = [];
    let cur = "";
    for (let line of lines) {
      line = line.trim();
      if (!line) continue;
      while (line.length > max) {
        let cut = line.lastIndexOf(" ", max);
        if (cut < max / 2) cut = max;
        out.push(line.slice(0, cut).trim());
        line = line.slice(cut).trim();
      }
      if (line && (cur + "\n" + line).trim().length > max) { if (cur) out.push(cur); cur = line; }
      else cur = cur ? cur + "\n" + line : line;
    }
    if (cur) out.push(cur);
    return out.length ? out : [""];
  }

  async function doOcrTranslate() {
    const text = $("ocrText").value.trim();
    if (!text) { toast("请先识别或输入文字"); return; }
    if (ocrLangDetected === "zh") {
      $("ocrOutput").textContent = text;
      $("ocrProgress").textContent = "原文已是中文，无需翻译";
      return;
    }
    const pair = ocrLangDetected === "zh" ? "en-zh" : ocrLangDetected + "-zh";
    $("ocrProgress").textContent = "翻译中…";
    const chunks = chunkText(text, 450);
    const results = [];
    for (const c of chunks) {
      const r = await translateText(c, pair);
      if (r.error) { $("ocrOutput").textContent = r.text; return; }
      results.push(r.text);
    }
    const out = results.join("\n");
    $("ocrOutput").textContent = out;
    $("ocrProgress").textContent = "译文 · " + (langName[ocrLangDetected] || OCR_LABEL[ocrLangDetected] || ocrLangDetected) + " → 中文";
    if ($("autoSpeak").checked) speak(out, "zh-CN", Number($("ttsRate").value));
  }

  $("ocrRun").addEventListener("click", async () => {
    if (!ocrFile) { toast("请先选择一张截图"); return; }
    const mode = $("ocrLang").value;
    const langs = mode === "auto" ? ocrAutoLangs() : [mode];
    $("ocrRun").disabled = true;
    try {
      const worker = await getOcrWorker(langs, t => { $("ocrProgress").textContent = t; });
      const { data: { text } } = await worker.recognize(ocrFile);
      const clean = String(text || "").replace(/\n{3,}/g, "\n\n").trim();
      if (!clean) {
        $("ocrText").value = "";
        $("ocrOutput").textContent = "没有识别到文字，请换一张更清晰的截图。";
        $("ocrProgress").textContent = "未识别到文字";
        return;
      }
      $("ocrText").value = clean;
      ocrLangDetected = guessLang(clean, mode);
      $("ocrProgress").textContent = "识别完成：" + (langName[ocrLangDetected] || OCR_LABEL[ocrLangDetected] || ocrLangDetected);
      if ($("ocrAutoTranslate").checked) await doOcrTranslate();
    } catch (e) {
      $("ocrProgress").textContent = "识别失败";
      $("ocrOutput").textContent = "识别失败：" + e.message + "。首次使用需要联网加载引擎核心；也可以把截图直接发给 WorkBuddy 让我处理。";
    } finally { $("ocrRun").disabled = false; }
  });
  $("ocrTranslate").addEventListener("click", () => doOcrTranslate());
  $("ocrSpeak").addEventListener("click", () => speak($("ocrOutput").textContent, "zh-CN", Number($("ttsRate").value)));
  $("ocrCopy").addEventListener("click", () => copyText($("ocrOutput").textContent));
  $("ocrSave").addEventListener("click", () => {
    const src = $("ocrText").value.trim(), out = $("ocrOutput").textContent;
    if (!src || out === "译文会显示在这里。") { toast("还没有可收藏的结果"); return; }
    history.unshift({ time: new Date().toISOString(), src, out, pair: "截图·" + (langName[ocrLangDetected] || OCR_LABEL[ocrLangDetected] || ocrLangDetected) + "→中文" });
    history = history.slice(0, 80); store.set(HIST_KEY, history); renderHistory(); toast("已收藏");
  });
  $("ocrClear").addEventListener("click", () => {
    ocrFile = null;
    $("ocrFile").value = "";
    $("ocrPreview").removeAttribute("src");
    $("ocrPreviewWrap").hidden = true;
    $("ocrText").value = "";
    $("ocrOutput").textContent = "译文会显示在这里。";
    $("ocrProgress").textContent = "等待图片";
  });

  /* ---------- 阿语 ---------- */
  function renderAlphabet() {
    $("alphabetGrid").innerHTML = PACK.alphabet.map(a =>
      `<button class="alpha-cell" data-ar="${esc(a[3])}" data-name="${esc(a[1])}">
        <div class="big">${esc(a[0])}</div><div class="nm">${esc(a[2])}</div><div class="ex">${esc(a[3])}</div>
      </button>`).join("");
    $("alphabetGrid").querySelectorAll("button").forEach(b => b.addEventListener("click", () => speak(b.dataset.ar, PACK.lang.speech, 0.7)));
  }
  function renderPhrases() {
    $("phraseGroups").innerHTML = PACK.phraseGroups.map((g, gi) =>
      `<div class="group-title">${esc(g.title)}</div><div class="phrase-list">${g.items.map((it, i) =>
        `<div class="${isRTL(L) ? "ar" : ""}">${esc(it[0])}</div><div class="tr">${esc(it[1])}</div><div class="zh">${esc(it[2])}</div>
          <div class="line-actions"><button class="btn tiny ghost" data-p="${gi}-${i}" data-act="say">🔊 听</button>
          <button class="btn tiny ghost" data-p="${gi}-${i}" data-act="save">⭐ 收藏</button></div></div>`).join("")}</div>`).join("");
    $("phraseGroups").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const [gi, i] = b.dataset.p.split("-").map(Number);
      const it = PACK.phraseGroups[gi].items[i];
      if (b.dataset.act === "say") speak(it[0], PACK.lang.speech, 0.75);
      else { history.unshift({ time: new Date().toISOString(), src: it[1], out: it[0] + "（" + it[2] + "）", pair: "phrase" }); store.set(HIST_KEY, history); renderHistory(); toast("已收藏到翻译历史"); }
    }));
  }
  function renderNumbers() {
    $("numbersGrid").innerHTML = PACK.numbers.map(n =>
      `<button class="num-cell" data-num="${esc(n[1])}"><span class="n">${esc(n[0])}</span><span class="a">${esc(n[1])}</span><small>${esc(n[2])}</small></button>`
    ).join("");
    $("numbersGrid").querySelectorAll("button").forEach(b => b.addEventListener("click", () => speak(b.dataset.num, PACK.lang.speech, 0.7)));
  }
  function renderQuiz() {
    if (!PACK.quiz.length) { $("quizCard").innerHTML = `<span class="muted">这个数据包还没有字母/词汇测验。</span>`; return; }
    const q = PACK.quiz[quizState.index % PACK.quiz.length];
    $("quizScore").textContent = `得分 ${quizState.correct} / ${quizState.answered}`;
    $("quizCard").innerHTML = `<div class="quiz-q">${esc(quizState.index + 1)}. ${esc(q.q)}</div>
      <div class="quiz-options">${q.options.map((o, i) => `<button class="quiz-opt" data-opt="${i}">${esc(o)}</button>`).join("")}</div>
      <div class="quiz-note" id="quizNote">${quizState.answered ? "上一题提示：" + esc(quizState.lastNote || "") : "选择一个答案。"}</div>`;
    $("quizCard").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const pick = Number(b.dataset.opt);
      if (quizState.answered > 0 && $("quizNote").dataset.done === "1") return;
      const ok = pick === q.answer;
      b.classList.add(ok ? "correct" : "wrong");
      quizState.answered++; if (ok) quizState.correct++;
      quizState.lastNote = q.note;
      $("quizNote").dataset.done = "1";
      $("quizNote").textContent = (ok ? "✅ 正确！" : "❌ 正确答案：" + q.options[q.answer]) + " " + q.note;
      $("quizScore").textContent = `得分 ${quizState.correct} / ${quizState.answered}`;
      store.set(QUIZ_KEY, quizState);
    }));
  }
  $("quizNext").addEventListener("click", () => { if (!PACK.quiz.length) return; quizState.index = (quizState.index + 1) % PACK.quiz.length; store.set(QUIZ_KEY, quizState); renderQuiz(); });
  $("quizReset").addEventListener("click", () => { quizState = { index: 0, correct: 0, answered: 0 }; store.set(QUIZ_KEY, quizState); renderQuiz(); toast("已重置测验"); });

  /* ---------- 助理 ---------- */
  function renderAssistant() {
    if (!PACK.assistant) { hideTab("assistant"); return; }
    $("assistantTabs").innerHTML = [
      ["translator", "🗣️ 翻译助理"], ["driver", "🚗 司机助理"], ["chef", "👨‍🍳 厨师助理"]
    ].map(x => `<button class="chip ${x[0] === currentAssistant ? "active" : ""}" data-a="${x[0]}">${x[1]}</button>`).join("");
    $("assistantTabs").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { currentAssistant = b.dataset.a; renderAssistant(); }));
    const a = PACK.assistant[currentAssistant];
    $("assistIntro").textContent = a.intro;
    const done = assistChecks[currentAssistant] || [];
    $("assistChecklist").innerHTML = a.checklist.map((c, i) =>
      `<label class="task ${done[i] ? "done" : ""}"><input type="checkbox" data-ac="${i}" ${done[i] ? "checked" : ""}><span>${esc(c)}</span></label>`).join("");
    $("assistChecklist").querySelectorAll("input").forEach(cb => cb.addEventListener("change", () => {
      const arr = assistChecks[currentAssistant] || [];
      arr[Number(cb.dataset.ac)] = cb.checked;
      assistChecks[currentAssistant] = arr; store.set(ASSIST_KEY, assistChecks); renderAssistant();
    }));
    $("assistTemplates").innerHTML = a.templates.map((t, i) =>
      `<div class="template"><strong>${esc(t.title)}</strong><pre>${esc(t.body)}</pre><button class="btn tiny ghost" data-t="${i}">复制模板</button></div>`).join("");
    $("assistTemplates").querySelectorAll("button").forEach(b => b.addEventListener("click", () => copyText(a.templates[Number(b.dataset.t)].body)));
    $("assistGlossary").innerHTML = a.glossary.map(g => `<tr><td>${esc(g[0])}</td><td>${esc(g[1])}</td><td>${esc(g[2])}</td></tr>`).join("");
  }

  /* ---------- 指南 ---------- */
  function renderGuides() {
    $("guideList").innerHTML = !PACK.guides.length ? `<p class="muted">这个数据包还没有指南内容。到「AI」页输入「补一份当地礼仪和安全须知」，生成后会自动接上。</p>` : PACK.guides.map(g =>
      `<details class="guide"><summary>${tiny(g.icon)} ${esc(g.title)}</summary><div class="body">
        ${g.blocks.map(b => b.t === "ul" ? `<ul>${b.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : `<p>${esc(b.text)}</p>`).join("")}
      </div></details>`).join("");
  }

  /* ---------- 动态 ---------- */
  const weatherText = { 0: "晴朗", 1: "大致晴朗", 2: "局部多云", 3: "阴", 45: "有雾", 48: "雾凇", 51: "小毛毛雨", 53: "毛毛雨", 55: "大毛毛雨", 61: "小雨", 63: "中雨", 65: "大雨", 71: "小雪", 73: "中雪", 75: "大雪", 80: "阵雨", 81: "较强阵雨", 82: "强阵雨", 95: "雷阵雨", 96: "雷暴伴冰雹", 99: "强雷暴" };

  async function loadWeather() {
    const g = PACK.geo;
    const title = (g.label || PACK.shortName) + "实时天气";
    if (g.lat == null || g.lon == null) {
      $("weatherCard").innerHTML = `<div class="card-head"><h2>${esc(title)}</h2></div><div class="loading">这个数据包没有设置坐标。在「AI」页让模型补上 geo，或直接改数据包文件。</div>`;
      return;
    }
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${g.lat}&longitude=${g.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=${encodeURIComponent(g.tz || "auto")}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      const c = d.current;
      $("weatherCard").innerHTML = `<div class="card-head"><h2>${esc(title)}</h2><span class="muted">${esc(c.time)} 当地</span></div>
        <div class="weather-main"><div class="weather-temp">${c.temperature_2m}°C</div><div>
        <strong>${esc(weatherText[c.weather_code] || "天气代码 " + c.weather_code)}</strong>
        <div class="muted">湿度 ${c.relative_humidity_2m}% · 风速 ${c.wind_speed_10m} km/h</div></div></div>
        <p class="hint">数据来自公开气象接口，出行当天请以当地预报为准。</p>`;
    } catch (e) { $("weatherCard").innerHTML = `<div class="card-head"><h2>${esc(title)}</h2></div><div class="loading">获取失败：${esc(e.message)}<br>请检查网络后刷新。</div>`; }
  }
  async function loadFx() {
    const C = PACK.currency;
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/" + encodeURIComponent(C.code));
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      if (d.result !== "success" || !d.rates) throw new Error("接口返回异常");
      const fxRate = Number(d.rates[C.target] || d.rates.CNY);
      store.set(FX_KEY, { rate: fxRate, rates: d.rates, time: new Date().toISOString() });
      $("fxCard").innerHTML = `<div class="card-head"><h2>汇率参考</h2><span class="muted">${esc(String(d.time_last_update_utc || "").slice(0, 16))}</span></div>
        <div class="fx-main">1 ${esc(C.code)} ≈ ${fxRate.toFixed(2)} ${esc(C.target)}</div>
        <div class="muted">${C.subunit ? `1 ${esc(C.code)} = 1000 ${esc(C.subunit)} · ` : ""}参考汇率，实际以兑换点为准</div>`;
    } catch (e) { $("fxCard").innerHTML = `<div class="card-head"><h2>汇率参考</h2></div><div class="loading">获取失败：${esc(e.message)}</div>`; }
  }
  async function loadNews() {
    const fallbackRss = PACK.news.rss || "https://news.google.com/rss";
    const url = cfg.rssProxy + encodeURIComponent($("rssUrl").value.trim() || fallbackRss);
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      const items = (d.items || []).slice(0, 10);
      if (!items.length) throw new Error("没有返回新闻条目");
      $("rssList").innerHTML = items.map(it =>
        `<a class="news-item" href="${safeHref(it.link)}" target="_blank" rel="noopener noreferrer"><strong>${esc(it.title)}</strong><div class="date">${esc(String(it.pubDate || "").slice(0, 16))}</div></a>`
      ).join("");
    } catch (e) {
      $("rssList").innerHTML = `<p class="muted">RSS 读取失败：${esc(e.message)}。请使用下方官方链接直接查看，或在设置中更换 RSS 代理。</p>`;
    }
    $("liveUpdated").textContent = "最近刷新：" + new Date().toLocaleString("zh-CN");
  }
  function renderSources() {
    $("newsSources").innerHTML = PACK.news.sources.map(s =>
      `<a class="source-item" href="${safeHref(s.url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(s.name)}</strong><small>${esc(s.note)}</small></a>`
    ).join("");
  }
  function refreshLive() { loadWeather(); loadFx(); loadNews(); }
  $("refreshLive").addEventListener("click", refreshLive);

  /* ---------- 工具箱 ---------- */
  const TOOL_VIEWS = [
    ["itinerary", "📅 行程"], ["contacts", "📇 地址簿"], ["card", "🪪 双语卡"],
    ["notes", "🎙️ 速记"], ["expense", "💰 记账"], ["convert", "💱 换算"], ["backup", "💾 备份"], ["review", "🧠 复习"]
  ];
  let currentTool = "itinerary";
  let itinerary = store.get(IT_KEY, []);
  let contacts = store.get(CT_KEY, []);
  let notes = store.get(NT_KEY, []);
  let expenses = store.get(EX_KEY, []);
  let reviewState = store.get(RV_KEY, { cards: [], stats: { answered: 0, known: 0 }, et: { index: 0, correct: 0, answered: 0 } });
  let qrOpenId = "";
  let noteRecorder = null, noteStream = null, noteRecognizer = null, noteAudioUrl = "";
  let currentReviewCard = null;

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const todayStr = () => new Date().toISOString().slice(0, 10);
  function downloadText(name, text, mime) {
    const blob = new Blob(["\ufeff" + text], { type: mime || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function escIcs(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }

  function renderToolTabs() {
    $("toolTabs").innerHTML = TOOL_VIEWS.map(v =>
      `<button class="chip ${v[0] === currentTool ? "active" : ""}" data-tool="${v[0]}">${v[1]}</button>`
    ).join("");
    $("toolTabs").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      currentTool = b.dataset.tool;
      renderToolTabs();
      TOOL_VIEWS.forEach(v => { const el = $("tool-" + v[0]); if (el) el.hidden = v[0] !== currentTool; });
    }));
  }

  // 行程
  function renderItinerary() {
    const list = itinerary.slice().sort((a, b) => String(a.date + a.time).localeCompare(String(b.date + b.time)));
    $("itList").innerHTML = list.length ? list.map(e =>
      `<div class="log-item"><div><strong>${esc(e.time || "--:--")} ${esc(e.title)}</strong></div>
       <div class="muted">${esc(e.date)} ${esc(e.place || "")} ${esc(e.note || "")}</div>
       <div class="log-actions"><button class="btn tiny ghost" data-itdel="${esc(e.id)}">删除</button></div></div>`
    ).join("") : `<p class="muted">还没有日程，添加后可按日期排序并导出到手机日历。</p>`;
    $("itList").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      itinerary = itinerary.filter(x => x.id !== b.dataset.itdel);
      store.set(IT_KEY, itinerary); renderItinerary(); toast("已删除日程");
    }));
  }
  $("itAdd").addEventListener("click", () => {
    const title = $("itTitle").value.trim();
    if (!title) { toast("请填写事项"); return; }
    itinerary.push({ id: uid(), date: $("itDate").value || todayStr(), time: $("itTime").value || "09:00", title, place: $("itPlace").value.trim(), note: $("itNote").value.trim() });
    store.set(IT_KEY, itinerary);
    $("itTitle").value = ""; $("itNote").value = "";
    renderItinerary(); toast("已添加日程");
  });
  $("itIcs").addEventListener("click", () => {
    if (!itinerary.length) { toast("还没有日程可导出"); return; }
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//trip-kit//CN", "CALSCALE:GREGORIAN"];
    itinerary.forEach(e => {
      const dt = String(e.date || todayStr()).replace(/-/g, "") + "T" + String(e.time || "09:00").replace(":", "") + "00";
      lines.push("BEGIN:VEVENT", "UID:" + e.id + "@tripkit", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
        "DTSTART:" + dt, "SUMMARY:" + escIcs(e.title), "LOCATION:" + escIcs(e.place), "DESCRIPTION:" + escIcs(e.note), "END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    downloadText(PACK.id + "-itinerary.ics", lines.join("\r\n"), "text/calendar;charset=utf-8");
    toast("日历文件已导出");
  });

  // 地址簿
  function makeQr(text) {
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(text); qr.make();
      return qr.createSvgTag(4, 2);
    } catch (e) { return `<span class="muted">二维码生成失败</span>`; }
  }
  function makeVcard(c) {
    return ["BEGIN:VCARD", "VERSION:3.0", "FN:" + escIcs(c.name), "ORG:" + escIcs(c.role), "TEL;TYPE=CELL:" + escIcs(c.phone),
      "ADR;TYPE=WORK:;;" + escIcs(c.en || c.zh || c.ar) + ";;;;",
      "NOTE:" + escIcs([c.zh, c.en, c.ar, c.note].filter(Boolean).join(" | ")), "END:VCARD"].join("\r\n");
  }
  function renderContacts() {
    $("ctList").innerHTML = contacts.length ? contacts.map(c =>
      `<div class="log-item"><div><strong>${esc(c.name)}</strong> <span class="muted">${esc(c.role || "")}</span></div>
       <div>中文：${esc(c.zh || "—")}</div><div>EN: ${esc(c.en || "—")}</div>
       <div class="${isRTL(L) ? "ar" : ""}" style="direction:${isRTL(L) ? "rtl" : "ltr"};text-align:${isRTL(L) ? "right" : "left"}">${esc(c.ar || "—")}</div>
       <div class="muted">${esc(c.phone || "")}</div>
       <div class="log-actions">
         <button class="btn tiny ghost" data-ct="copy" data-id="${esc(c.id)}">复制地址</button>
         <button class="btn tiny ghost" data-ct="qr" data-id="${esc(c.id)}">二维码</button>
         <button class="btn tiny ghost" data-ct="vcard" data-id="${esc(c.id)}">vCard</button>
         <button class="btn tiny ghost" data-ct="del" data-id="${esc(c.id)}">删除</button>
       </div>${qrOpenId === c.id ? `<div class="qr-box">${makeQr([c.zh, c.en, c.ar].filter(Boolean).join("\n"))}</div>` : ""}</div>`
    ).join("") : `<p class="muted">保存客户、酒店、使馆的三语地址，方便直接给司机看。</p>`;
    $("ctList").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const c = contacts.find(x => x.id === b.dataset.id);
      if (!c) return;
      const act = b.dataset.ct;
      if (act === "copy") copyText([c.zh, c.en, c.ar].filter(Boolean).join("\n"));
      else if (act === "qr") { qrOpenId = qrOpenId === c.id ? "" : c.id; renderContacts(); }
      else if (act === "vcard") { downloadText((c.name || "contact").replace(/[^\w\u4e00-\u9fa5-]/g, "") + ".vcf", makeVcard(c), "text/vcard;charset=utf-8"); toast("vCard 已导出"); }
      else if (act === "del") { contacts = contacts.filter(x => x.id !== c.id); store.set(CT_KEY, contacts); renderContacts(); toast("已删除"); }
    }));
  }
  $("ctAdd").addEventListener("click", () => {
    const name = $("ctName").value.trim();
    if (!name) { toast("请填写姓名/公司"); return; }
    contacts.push({ id: uid(), name, role: $("ctRole").value.trim(), zh: $("ctZh").value.trim(), en: $("ctEn").value.trim(), ar: $("ctAr").value.trim(), phone: $("ctPhone").value.trim() });
    store.set(CT_KEY, contacts);
    ["ctName", "ctRole", "ctZh", "ctEn", "ctAr", "ctPhone"].forEach(id => $(id).value = "");
    renderContacts(); toast("已保存地址");
  });

  // 双语大卡片
  const cardPresets = [
    ["Could you repeat that, please?", "请您重复一遍好吗？"],
    ["I am the chairman's assistant.", "我是董事长助理。"],
    ["Please take me to the airport.", "请送我去机场。"],
    ["No pork, please. Is this halal?", "请不要猪肉，这是清真吗？"],
    ["I have lost my passport.", "我的护照丢了。"],
    ["Assalamu alaikum", "愿平安降临于你"]
  ];
  function isRTLText(t) { return /[\u0600-\u06ff\u0590-\u05ff\u0750-\u077f]/.test(String(t || "")); }
  function scriptLang(t) {
    const s = String(t || "");
    if (/[\u0600-\u06ff]/.test(s)) return "ar";
    if (/[\u3040-\u30ff]/.test(s)) return "ja";
    if (/[\uac00-\ud7af]/.test(s)) return "ko";
    if (/[\u0e00-\u0e7f]/.test(s)) return "th";
    if (/[\u4e00-\u9fff]/.test(s)) return "zh";
    return "en";
  }
  function renderCardPresets() {
    $("cardPresets").innerHTML = cardPresets.map((p, i) => `<button class="chip" data-cp="${i}">${esc(p[1])}</button>`).join("");
    $("cardPresets").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const p = cardPresets[Number(b.dataset.cp)];
      $("cardText").value = p[0]; $("cardZh").value = p[1]; buildCard();
    }));
  }
  function buildCard() {
    const t = $("cardText").value.trim(), z = $("cardZh").value.trim();
    if (!t) { toast("请先输入外语原文"); return null; }
    $("cardPreview").innerHTML = `<div class="main ${isRTLText(t) ? "ar" : ""}" dir="${isRTLText(t) ? "rtl" : "auto"}">${esc(t)}</div><div class="sub">${esc(z)}</div>`;
    return { t, z };
  }
  $("cardMake").addEventListener("click", () => { if (buildCard()) toast("卡片已生成"); });
  $("cardSpeak").addEventListener("click", () => speak($("cardText").value.trim(), isRTLText($("cardText").value) ? PACK.lang.speech : "en-US", Number($("ttsRate").value)));
  $("cardFull").addEventListener("click", () => {
    const c = buildCard(); if (!c) return;
    $("bigcardLabel").textContent = langName[scriptLang(c.t)] || PACK.lang.name;
    $("bigcardMain").textContent = c.t;
    $("bigcardMain").classList.toggle("ar", isRTLText(c.t));
    $("bigcardMain").setAttribute("dir", isRTLText(c.t) ? "rtl" : "auto");
    $("bigcardSub").textContent = c.z;
    $("bigcardOverlay").hidden = false;
  });
  $("bigcardClose").addEventListener("click", () => { $("bigcardOverlay").hidden = true; });
  $("bigcardSpeak").addEventListener("click", () => speak($("bigcardMain").textContent, isRTLText($("bigcardMain").textContent) ? PACK.lang.speech : "en-US", Number($("ttsRate").value)));
  $("bigcardOverlay").addEventListener("click", e => { if (e.target === $("bigcardOverlay")) $("bigcardOverlay").hidden = true; });

  // 会议速记
  function renderNotes() {
    $("noteList").innerHTML = notes.length ? notes.map(n =>
      `<div class="log-item"><div><strong>${esc(n.title || "速记")}</strong></div><div>${esc(n.text || "")}</div>
       <div class="meta"><span>${new Date(n.time).toLocaleString("zh-CN")}</span><button class="btn tiny ghost" data-ntdel="${esc(n.id)}">删除</button></div></div>`
    ).join("") : `<p class="muted">还没有速记记录。</p>`;
    $("noteList").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      notes = notes.filter(x => x.id !== b.dataset.ntdel); store.set(NT_KEY, notes); renderNotes(); toast("已删除");
    }));
  }
  $("noteStart").addEventListener("click", async () => {
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error("浏览器不支持录音");
      noteStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      noteRecorder = new MediaRecorder(noteStream);
      const chunks = [];
      noteRecorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      noteRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: noteRecorder.mimeType || "audio/webm" });
        if (noteAudioUrl) URL.revokeObjectURL(noteAudioUrl);
        noteAudioUrl = URL.createObjectURL(blob);
        $("noteAudio").src = noteAudioUrl; $("noteAudio").hidden = false;
      };
      noteRecorder.start();
      noteRecognizer = makeRecognizer($("voiceAccent").value, true,
        final => { if (final) $("noteText").value = ($("noteText").value + " " + final).trim(); },
        (t, live) => { $("noteStatus").textContent = t; $("noteStatus").classList.toggle("live", live); },
        () => { noteRecognizer = null; });
      if (noteRecognizer) noteRecognizer.start();
      $("noteStatus").textContent = "录音转写中…"; $("noteStatus").classList.add("live");
    } catch (e) { $("noteStatus").textContent = "无法录音：" + e.message; }
  });
  $("noteStop").addEventListener("click", () => {
    if (noteRecorder && noteRecorder.state !== "inactive") noteRecorder.stop();
    if (noteStream) noteStream.getTracks().forEach(t => t.stop());
    if (noteRecognizer) { try { noteRecognizer.stop(); } catch (e) {} noteRecognizer = null; }
    $("noteStatus").textContent = "已停止"; $("noteStatus").classList.remove("live");
  });
  $("noteSave").addEventListener("click", () => {
    const text = $("noteText").value.trim();
    if (!text) { toast("请先输入或转写内容"); return; }
    notes.unshift({ id: uid(), time: new Date().toISOString(), title: $("noteTitle").value.trim() || "速记", text });
    store.set(NT_KEY, notes); renderNotes(); toast("速记已保存");
  });
  $("noteMd").addEventListener("click", () => {
    const text = $("noteText").value.trim();
    if (!text) { toast("没有可导出的内容"); return; }
    downloadText((($("noteTitle").value.trim() || "会议纪要").replace(/[\\/:*?"<>|]/g, "")) + ".md",
      "# " + ($("noteTitle").value.trim() || "会议纪要") + "\n\n日期：" + todayStr() + "\n\n" + text + "\n", "text/markdown;charset=utf-8");
    toast("Markdown 已导出");
  });

  // 费用记账
  const CUR = PACK.currency;
  const CUR_DEC = Number.isInteger(CUR.decimals) ? CUR.decimals : 2;
  const CUR_UNIT = CUR.targetSymbol || "";
  function getFxRate() { const f = store.get(FX_KEY, null); return f && f.rate ? Number(f.rate) : 0; }
  function renderExpenses() {
    const total = expenses.reduce((n, e) => n + Number(e.amount || 0), 0);
    const rate = getFxRate();
    $("exSummary").textContent = `共 ${expenses.length} 笔，合计 ${total.toFixed(CUR_DEC)} ${CUR.code}` +
      (rate ? ` ≈ ${CUR_UNIT}${(total * rate).toFixed(2)}（参考汇率 1 ${CUR.code} ≈ ${rate.toFixed(2)} ${CUR.target}）` : "（尚未取到汇率，可到「动态」页刷新）");
    $("exList").innerHTML = expenses.length ? expenses.slice().reverse().map(e =>
      `<div class="log-item"><div><strong>${esc(e.item)}</strong> <span class="muted">${esc(e.cat || "")}</span></div>
       <div>${Number(e.amount).toFixed(CUR_DEC)} ${esc(CUR.code)}${getFxRate() ? ` ≈ ${CUR_UNIT}${(Number(e.amount) * getFxRate()).toFixed(2)}` : ""} <span class="muted">${esc(e.date)} ${esc(e.note || "")}</span></div>
       <div class="log-actions"><button class="btn tiny ghost" data-exdel="${esc(e.id)}">删除</button></div></div>`
    ).join("") : `<p class="muted">还没有账目。</p>`;
    $("exList").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      expenses = expenses.filter(x => x.id !== b.dataset.exdel); store.set(EX_KEY, expenses); renderExpenses(); toast("已删除");
    }));
  }
  $("exAdd").addEventListener("click", () => {
    const item = $("exItem").value.trim(), amount = Number($("exAmount").value);
    if (!item || !amount || amount <= 0) { toast("请填写项目和金额"); return; }
    expenses.push({ id: uid(), date: $("exDate").value || todayStr(), item, amount, cat: $("exCat").value, note: $("exNote").value.trim() });
    store.set(EX_KEY, expenses); $("exItem").value = ""; $("exAmount").value = ""; $("exNote").value = "";
    renderExpenses(); toast("已记账");
  });
  $("exCsv").addEventListener("click", () => {
    if (!expenses.length) { toast("没有账目可导出"); return; }
    const rows = [["日期", "项目", "类别", CUR.code, CUR.target + "估算", "备注"], ...expenses.map(e => [e.date, e.item, e.cat, e.amount, (Number(e.amount) * getFxRate()).toFixed(2), e.note || ""])];
    downloadText(PACK.id + "-expenses.csv", rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv;charset=utf-8");
    toast("CSV 已导出");
  });

  // 汇率换算
  async function ensureFxRates() {
    let f = store.get(FX_KEY, null);
    if (f && f.rates && f.rates[CUR.code] && f.rates[CUR.target]) return f;
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/" + encodeURIComponent(CUR.code));
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      if (d.result !== "success" || !d.rates) throw new Error("接口返回异常");
      f = { rate: Number(d.rates.CNY), rates: d.rates, time: new Date().toISOString() };
      store.set(FX_KEY, f);
      return f;
    } catch (e) { return null; }
  }
  async function doConvert() {
    const amount = Number($("cvAmount").value);
    if (!isFinite(amount) || amount < 0) { toast("请输入有效金额"); return; }
    const from = $("cvFrom").value, to = $("cvTo").value;
    $("cvResult").textContent = "换算中…";
    const f = await ensureFxRates();
    if (!f) { $("cvResult").textContent = "无法获取汇率，请检查网络，或先打开「动态」页刷新。"; return; }
    const rf = Number(f.rates[from]), rt = Number(f.rates[to]);
    if (!rf || !rt) { $("cvResult").textContent = "缺少该币种汇率。"; return; }
    const val = amount / rf * rt;
    $("cvResult").innerHTML = `<div class="fx-main">${amount} ${from} ≈ ${val.toFixed(2)} ${to}</div><div class="muted">1 ${from} = ${(rt / rf).toFixed(4)} ${to}</div>`;
    $("cvUpdated").textContent = "汇率时间：" + new Date(f.time).toLocaleString("zh-CN") + "（参考值，实际以兑换点为准）";
  }
  $("cvGo").addEventListener("click", doConvert);
  $("cvSwap").addEventListener("click", () => {
    const a = $("cvFrom").value; $("cvFrom").value = $("cvTo").value; $("cvTo").value = a; doConvert();
  });

  // 备份
  $("bkExport").addEventListener("click", () => {
    const payload = { app: "阿曼行前作战台", version: PACK.version, exportedAt: new Date().toISOString(), data: {} };
    ALL_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v) { try { payload.data[k] = JSON.parse(v); } catch (e) {} } });
    downloadText(PACK.id + "-backup.json", JSON.stringify(payload, null, 2), "application/json");
    $("bkInfo").textContent = "已导出 " + Object.keys(payload.data).length + " 组数据：" + new Date().toLocaleString("zh-CN");
    toast("备份文件已导出");
  });
  $("bkImportBtn").addEventListener("click", () => $("bkImport").click());
  $("bkImport").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      if (!obj || !obj.data || typeof obj.data !== "object") throw new Error("格式不正确");
      if (!confirm("导入会覆盖本机现有的训练进度、日程、地址、速记和账目，确定继续吗？")) return;
      ALL_KEYS.forEach(k => { if (Object.prototype.hasOwnProperty.call(obj.data, k)) localStorage.setItem(k, JSON.stringify(obj.data[k])); });
      toast("导入成功，即将刷新"); setTimeout(() => location.reload(), 800);
    } catch (err) { toast("导入失败：" + err.message); }
    e.target.value = "";
  });

  // 间隔重复复习
  const SRS_DAYS = [0, 1, 2, 4, 7, 15];
  function seedReview() {
    const out = [];
    PACK.phraseGroups.forEach(g => g.items.slice(0, 5).forEach(it => out.push({ front: it[1], back: it[0] + "（" + it[2] + "）", lang: "ar" })));
    PACK.emergency.slice(0, 5).forEach(e => out.push({ front: e.label, back: e.value, lang: "zh" }));
    return out.map((s, i) => ({ id: "seed" + i, front: s.front, back: s.back, lang: s.lang, box: 0, due: 0 }));
  }
  if (!reviewState.cards || !reviewState.cards.length) { reviewState.cards = seedReview(); store.set(RV_KEY, reviewState); }
  if (!reviewState.stats) reviewState.stats = { answered: 0, known: 0 };
  if (!reviewState.et) reviewState.et = { index: 0, correct: 0, answered: 0 };
  function renderReview() {
    const now = Date.now();
    const due = reviewState.cards.filter(c => !c.due || c.due <= now);
    const card = due[0] || reviewState.cards[0];
    currentReviewCard = card || null;
    $("rvProgress").textContent = `待复习 ${due.length} / 共 ${reviewState.cards.length} · 已答 ${reviewState.stats.answered}`;
    $("reviewCard").innerHTML = card
      ? `<div class="quiz-q">${esc(card.front)}</div><div class="muted">点击「记住了」或「忘了」查看背面并记录进度。</div><div id="rvBackDisplay" class="quiz-note" hidden>${esc(card.back)}</div>`
      : `<span class="muted">还没有卡片，可在下方添加。</span>`;
  }
  function rateReview(known) {
    const c = currentReviewCard; if (!c) return;
    const back = $("rvBackDisplay"); if (back) back.hidden = false;
    if (known) { c.box = Math.min(SRS_DAYS.length - 1, (c.box || 0) + 1); reviewState.stats.known++; }
    else { c.box = 0; }
    c.due = Date.now() + SRS_DAYS[c.box] * 86400000;
    reviewState.stats.answered++;
    store.set(RV_KEY, reviewState);
    setTimeout(() => { renderReview(); toast(known ? `记住了，${SRS_DAYS[c.box]} 天后再见` : "已重置，稍后会再出现"); }, 700);
  }
  $("rvKnown").addEventListener("click", () => rateReview(true));
  $("rvAgain").addEventListener("click", () => rateReview(false));
  $("rvSpeak").addEventListener("click", () => { if (currentReviewCard) speak(currentReviewCard.front, isRTL(currentReviewCard.lang) ? PACK.lang.speech : "en-US", 0.85); });
  $("rvAdd").addEventListener("click", () => {
    const front = $("rvFront").value.trim(), back = $("rvBackInput").value.trim();
    if (!front || !back) { toast("请填写正面和背面"); return; }
    reviewState.cards.push({ id: uid(), front, back, lang: "en", box: 0, due: 0 });
    store.set(RV_KEY, reviewState); $("rvFront").value = ""; $("rvBackInput").value = "";
    renderReview(); toast("已添加卡片");
  });
  function renderEtQuiz() {
    if (!PACK.etiquetteQuiz.length) {
      $("etQuizCard").innerHTML = `<span class="muted">这个数据包还没有礼仪测验题。</span>`;
      return;
    }
    const q = PACK.etiquetteQuiz[reviewState.et.index % PACK.etiquetteQuiz.length];
    $("etQuizCard").innerHTML = `<div class="quiz-q">${reviewState.et.index + 1}. ${esc(q.q)}</div>
      <div class="quiz-options">${q.options.map((o, i) => `<button class="quiz-opt" data-et="${i}">${esc(o)}</button>`).join("")}</div>
      <div class="quiz-note" id="etNote">已答 ${reviewState.et.answered} 题，答对 ${reviewState.et.correct} 题。</div>`;
    $("etQuizCard").querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const pick = Number(b.dataset.et), ok = pick === q.answer;
      b.classList.add(ok ? "correct" : "wrong");
      reviewState.et.answered++; if (ok) reviewState.et.correct++;
      store.set(RV_KEY, reviewState);
      $("etNote").textContent = (ok ? "✅ 正确！" : "❌ 正确答案：" + q.options[q.answer]) + " " + q.note;
    }));
  }
  $("etNext").addEventListener("click", () => { reviewState.et.index = (reviewState.et.index + 1) % PACK.etiquetteQuiz.length; store.set(RV_KEY, reviewState); renderEtQuiz(); });
  $("etReset").addEventListener("click", () => { reviewState.et = { index: 0, correct: 0, answered: 0 }; store.set(RV_KEY, reviewState); renderEtQuiz(); toast("测验已重置"); });

  renderToolTabs();
  renderItinerary(); renderContacts(); renderCardPresets(); renderNotes(); renderExpenses();
  renderReview(); renderEtQuiz();

  /* ================= 扩展模块（AI 生成 / 本地生成，热加载） ================= */
  let moduleState = store.get(MOD_KEY, {});

  function modState(id) {
    if (!moduleState[id]) moduleState[id] = { checks: [], words: {}, index: 0, mode: "word2zh", stats: { seen: 0, known: 0 } };
    const st = moduleState[id];
    if (!st.words) st.words = {};
    if (!st.stats) st.stats = { seen: 0, known: 0 };
    if (!st.mode) st.mode = "word2zh";
    return st;
  }
  function saveModState() { store.set(MOD_KEY, moduleState); }

  const SRS_DAYS2 = [0, 1, 2, 4, 7, 15];

  function wordsDue(m, st) {
    const now = Date.now();
    return m.items.filter((w, i) => {
      const s = st.words[w.word || i];
      return !s || !s.due || s.due <= now;
    });
  }

  function speakingState(id) {
    const st = modState(id);
    if (!st.speaking) st.speaking = { i: 0, results: [], running: false };
    return st.speaking;
  }

  function practiceAdvice(results) {
    if (!results.length) return "先读一遍，系统会指出没读准的词。";
    const avg = Math.round(results.reduce((n, r) => n + r.score, 0) / results.length);
    const weak = {};
    results.forEach(r => String(r.missing || "").split(/\s+/).filter(Boolean).forEach(w => { weak[w] = (weak[w] || 0) + 1; }));
    const top = Object.keys(weak).sort((a, b) => weak[b] - weak[a]).slice(0, 6);
    const out = ["平均得分 " + avg + " 分"];
    if (top.length) out.push("重点补这些词：" + top.join("、"));
    if (avg >= 85) out.push("发音整体不错，接下来练连读和句子节奏，不要一个词一个词蹦。");
    else if (avg >= 60) out.push("先慢速跟读 3 遍，把每个词的尾音读完整，再提速。");
    else out.push("先逐词听标准发音，重点练漏掉的单词，再连成句子。");
    return out.join("　·　");
  }

  function renderSpeakingModule(m) {
    const sp = speakingState(m.id);
    const items = m.items || [];
    const total = items.length;
    const idx = Math.min(sp.i, Math.max(0, total - 1));
    const cur = items[idx] || { en: "", zh: "" };
    const last = sp.results[sp.results.length - 1];
    const done = sp.results.length >= total && total > 0;
    return `<div class="card" data-mod="${esc(m.id)}">
      <div class="card-head"><h2>${tiny(m.icon)} ${esc(m.title)}</h2><span class="pill">${sp.results.length} / ${total} 句</span></div>
      ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
      ${done
        ? `<div class="speaking-report">
             <div class="quiz-q">复盘完成</div>
             <p>${esc(practiceAdvice(sp.results))}</p>
             <div class="word-progress"><div class="progress"><div class="progress-fill" style="width:${Math.round(sp.results.reduce((n,r)=>n+r.score,0)/Math.max(1,total))}%"></div></div></div>
             <div class="spell-result">${sp.results.map((r, i) => `<div>${i + 1}. ${esc(items[i].en)} → ${r.score} 分${r.missing ? "　漏：" + esc(r.missing) : ""}</div>`).join("")}</div>
           </div>
           <div class="speak-toolbar"><button class="btn" data-sreset="1">重新练一遍</button></div>`
        : `<div class="speaking-line">
             <div class="en">${esc(cur.en)}</div>
             <div class="zh">${esc(cur.zh)}</div>
             ${cur.tip ? `<div class="tip">提示：${esc(cur.tip)}</div>` : ""}
           </div>
           <div class="speak-toolbar">
             <button class="btn primary" data-srec="1">${sp.running ? "停止并评分" : "🎤 读这句"}</button>
             <button class="btn ghost" data-splay="1">🔊 听标准</button>
             <button class="btn ghost" data-sskip="1">跳过</button>
           </div>
           <div class="muted" data-sstatus="1">${sp.running ? "正在聆听…" : "点「读这句」开始，说完自动评分"}</div>
           <div class="spell-result" data-sresult="1">${last ? "上一句：" + last.score + " 分" + (last.missing ? "，漏词：" + esc(last.missing) : "") : ""}</div>
           <div class="word-progress"><div class="progress"><div class="progress-fill" style="width:${Math.round(sp.results.length / Math.max(1, total) * 100)}%"></div></div></div>`}
    </div>`;
  }

  function renderWordsModule(m) {
    const st = modState(m.id);
    const total = m.items.length;
    const learned = m.items.filter(w => (st.words[w.word] || {}).box > 0).length;
    const due = wordsDue(m, st).length;
    const modeName = { word2zh: "看词记义", zh2word: "看义想词", listen: "听音拼写" }[st.mode] || "看词记义";
    const idx = Math.abs(st.index || 0) % Math.max(1, total);
    const w = m.items[idx] || { word: "", zh: "" };
    const hideFront = st.mode === "zh2word";
    return `
      <div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${m.icon || "📚"} ${esc(m.title)}</h2><span class="pill">${total} 词 · 已学 ${learned}</span></div>
        <p class="muted">${esc(m.note || "点卡片翻面；按「认识 / 模糊 / 不认识」安排下次复习。")}</p>
        <div class="word-card" data-flip="1" tabindex="0">
          <div class="word-front ${hideFront ? "hidden-word" : ""}">${esc(hideFront ? "？？？" : w.word)}</div>
          <div class="word-ipa">${esc(w.ipa || "")}</div>
          <div class="word-back" hidden>
            <div class="word-zh">${esc(w.zh || "")}</div>
            ${w.ex ? `<div class="word-ex">${esc(w.ex)}</div>` : ""}
            ${w.exZh ? `<div class="word-exzh">${esc(w.exZh)}</div>` : ""}
          </div>
          <div class="word-tip muted">点一下看答案</div>
        </div>
        <div class="speak-toolbar">
          <button class="btn primary" data-wrate="known">认识</button>
          <button class="btn" data-wrate="fuzzy">模糊</button>
          <button class="btn ghost" data-wrate="unknown">不认识</button>
          <button class="btn ghost" data-wspeak="1">🔊 发音</button>
          <button class="btn ghost" data-wmode="1">切换：${modeName}</button>
        </div>
        <div class="spell-box" ${st.mode === "listen" ? "" : "hidden"}>
          <label class="field">听发音，把单词拼出来
            <input id="spellInput" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入你听到的单词">
          </label>
          <div class="speak-toolbar">
            <button class="btn" data-wcheck="1">检查</button>
            <button class="btn ghost" data-wplay="1">再听一遍</button>
          </div>
          <div class="spell-result" id="spellResult"></div>
        </div>
        <div class="word-progress">
          <div class="progress"><div class="progress-fill" style="width:${total ? learned / total * 100 : 0}%"></div></div>
          <div class="muted">已掌握 ${learned} / ${total} · 今日待复习 ${due}</div>
        </div>
      </div>`;
  }

  /* 只允许内嵌本站 apps/ 下的页面；外链应用需要单独白名单，不在此开放 */
  function appSrc(u) {
    const v = String(u || "").trim();
    return /^\.\/apps\/[A-Za-z0-9_\-\/]+\.html$/.test(v) ? v : "";
  }
  function appStatus(m) {
    return `<div class="muted" data-appstatus="1">等待子应用连接…</div>`;
  }

  function renderModuleCard(m) {
    const st = modState(m.id);
    if (m.type === "speaking") return renderSpeakingModule(m);
    if (m.type === "app") {
      const src = appSrc(m.src);
      if (!src) return `<div class="card" data-mod="${esc(m.id)}"><div class="card-head"><h2>${tiny(m.icon)} ${esc(m.title)}</h2></div><p class="muted">内嵌地址不合法，只允许 ./apps/*.html</p></div>`;
      return `<div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${tiny(m.icon)} ${esc(m.title)}</h2><span class="pill">内嵌应用</span></div>
        ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
        <iframe class="app-frame" src="${esc(src)}" sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer" style="height:${m.height}px" data-appframe="1" title="${esc(m.title)}"></iframe>
        ${appStatus(m)}
      </div>`;
    }
    if (m.type === "words") return renderWordsModule(m);
    if (m.type === "checklist") {
      return `<div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${m.icon || "✅"} ${esc(m.title)}</h2><span class="muted">${st.checks.filter(Boolean).length} / ${m.items.length}</span></div>
        ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
        <div class="task-list">${m.items.map((it, i) => `<label class="task ${st.checks[i] ? "done" : ""}"><input type="checkbox" data-mcheck="${i}" ${st.checks[i] ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}</div>
      </div>`;
    }
    if (m.type === "table") {
      return `<div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${m.icon || "📊"} ${esc(m.title)}</h2></div>
        ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
        <div class="table-wrap"><table><thead><tr>${m.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${m.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      </div>`;
    }
    if (m.type === "links") {
      return `<div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${m.icon || "🔗"} ${esc(m.title)}</h2></div>
        ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
        <div class="source-list">${m.items.map(x => `<a class="source-item" href="${safeHref(x.url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(x.name)}</strong><small>${esc(x.note || x.url)}</small></a>`).join("")}</div>
      </div>`;
    }
    if (m.type === "phrases") {
      return `<div class="card" data-mod="${esc(m.id)}">
        <div class="card-head"><h2>${m.icon || "💬"} ${esc(m.title)}</h2></div>
        ${m.note ? `<p class="muted">${esc(m.note)}</p>` : ""}
        <div class="phrase-list">${m.items.map((it, i) => `<div class="phrase"><div class="${isRTLText(it.text) ? "ar" : ""}">${esc(it.text)}</div>${it.roman ? `<div class="tr">${esc(it.roman)}</div>` : ""}<div class="zh">${esc(it.zh || "")}</div>
          <div class="line-actions"><button class="btn tiny ghost" data-mpspeak="${i}">🔊 听</button></div></div>`).join("")}</div>
      </div>`;
    }
    return `<div class="card" data-mod="${esc(m.id)}">
      <div class="card-head"><h2>${m.icon || "📝"} ${esc(m.title)}</h2></div>
      <div class="module-text">${String(m.body || m.note || "").split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join("")}</div>
    </div>`;
  }

  function bindModule(m) {
    const root = document.querySelector(`[data-mod="${m.id}"]`);
    if (!root) return;
    const st = modState(m.id);
    const save = () => saveModState();

    root.querySelectorAll("[data-mcheck]").forEach(cb => cb.addEventListener("change", () => {
      st.checks[Number(cb.dataset.mcheck)] = cb.checked;
      save(); renderModules();
    }));

    if (m.type === "phrases") {
      root.querySelectorAll("[data-mpspeak]").forEach(b => b.addEventListener("click", () => {
        const it = m.items[Number(b.dataset.mpspeak)];
        speak(it.text, isRTLText(it.text) ? PACK.lang.speech : "en-US", 0.8);
      }));
    }
    if (m.type === "speaking") {
      const sp = speakingState(m.id);
      const items = m.items || [];
      const cur = items[Math.min(sp.i, Math.max(0, items.length - 1))] || {};
      let finalText = "";
      const statusEl = root.querySelector("[data-sstatus]");
      const resultEl = root.querySelector("[data-sresult]");
      const say = () => speak(cur.en, "en-US", 0.85);
      const play = root.querySelector("[data-splay]");
      if (play) play.addEventListener("click", say);
      const skip = root.querySelector("[data-sskip]");
      if (skip) skip.addEventListener("click", () => {
        sp.results.push({ score: 0, missing: cur.en || "" });
        sp.i++; saveModState(); renderModules();
      });
      const reset = root.querySelector("[data-sreset]");
      if (reset) reset.addEventListener("click", () => {
        sp.i = 0; sp.results = []; sp.running = false; saveModState(); renderModules();
      });
      const rec = root.querySelector("[data-srec]");
      if (rec) rec.addEventListener("click", () => {
        if (sp.running) { stopRecognition("main"); return; }
        finalText = "";
        sp.running = true; saveModState(); renderModules();
        const r = makeRecognizer(L === "en" ? $("voiceAccent").value : PACK.lang.speech, false,
          (final) => { if (final) finalText = final; },
          (msg) => { const el = document.querySelector(`[data-mod="${m.id}"] [data-sstatus]`); if (el) el.textContent = msg; },
          () => {
            const s = speakingState(m.id);
            s.running = false;
            const res = scoreSpeech(cur.en, finalText);
            s.results.push(res); s.i++;
            saveModState(); renderModules();
          });
        if (r) { recognizer = r; try { r.start(); } catch (e) { toast("麦克风启动失败：" + e.message); } }
      });
      return;
    }
    if (m.type === "app") {
      const frame = root.querySelector("[data-appframe]");
      const statusEl = root.querySelector("[data-appstatus]");
      if (frame && statusEl) {
        if (!window.__tkAppFrames) window.__tkAppFrames = new WeakMap();
        window.__tkAppFrames.set(frame.contentWindow, { status: statusEl });
        frame.addEventListener("load", () => {
          try { frame.contentWindow.postMessage({ type: "tripkit:init", words: (m.config && m.config.words) || [] }, location.origin); }
          catch (e) { statusEl.textContent = "初始化失败：" + e.message; }
        });
      }
      return;
    }
    if (m.type !== "words") return;

    const card = root.querySelector("[data-flip]");
    const reveal = () => {
      const back = root.querySelector(".word-back");
      if (back) back.hidden = false;
      const tip = root.querySelector(".word-tip");
      if (tip) tip.textContent = "再点「认识 / 模糊 / 不认识」继续";
    };
    if (card) card.addEventListener("click", reveal);

    const cur = m.items[Math.abs(st.index || 0) % Math.max(1, m.items.length)] || {};
    const say = () => speak(cur.word, "en-US", 0.85);
    const sp = root.querySelector("[data-wspeak]");
    if (sp) sp.addEventListener("click", say);

    const modeBtn = root.querySelector("[data-wmode]");
    if (modeBtn) modeBtn.addEventListener("click", () => {
      const order = ["word2zh", "zh2word", "listen"];
      st.mode = order[(order.indexOf(st.mode) + 1) % order.length];
      st.index = Math.abs(st.index || 0) + 1;
      save(); renderModules();
    });

    root.querySelectorAll("[data-wrate]").forEach(b => b.addEventListener("click", () => {
      const key = cur.word || String(st.index);
      const s = st.words[key] || { box: 0 };
      const kind = b.dataset.wrate;
      if (kind === "known") s.box = Math.min(SRS_DAYS2.length - 1, (s.box || 0) + 1);
      else if (kind === "fuzzy") s.box = Math.max(0, (s.box || 1) - 1);
      else s.box = 0;
      s.due = Date.now() + SRS_DAYS2[s.box] * 86400000;
      st.words[key] = s;
      st.stats.seen++;
      if (kind === "known") st.stats.known++;
      st.index = Math.abs(st.index || 0) + 1;
      save(); renderModules();
      toast(kind === "known" ? `记住了，${SRS_DAYS2[s.box]} 天后再见` : kind === "fuzzy" ? "标记为模糊，明天再过一遍" : "已回到第一格，稍后会再出现");
    }));

    const check = () => {
      const input = root.querySelector("#spellInput");
      const out = root.querySelector("#spellResult");
      if (!input || !out) return;
      const ok = input.value.trim().toLowerCase() === String(cur.word || "").toLowerCase();
      out.innerHTML = ok
        ? `<div class="ok">✅ 拼对了：${esc(cur.word)}</div>`
        : `<div class="bad">❌ 正确拼写：<strong>${esc(cur.word)}</strong>　你写的是：${esc(input.value.trim() || "（空）")}</div>`;
      const key = cur.word || String(st.index);
      const s = st.words[key] || { box: 0 };
      s.box = ok ? Math.min(SRS_DAYS2.length - 1, (s.box || 0) + 1) : 0;
      s.due = Date.now() + SRS_DAYS2[s.box] * 86400000;
      st.words[key] = s;
      st.stats.seen++; if (ok) st.stats.known++;
      save();
    };
    const cb = root.querySelector("[data-wcheck]");
    if (cb) cb.addEventListener("click", check);
    const inp = root.querySelector("#spellInput");
    if (inp) {
      inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
      if (st.mode === "listen") setTimeout(() => { say(); inp.focus(); }, 250);
    }
    const wp = root.querySelector("[data-wplay]");
    if (wp) wp.addEventListener("click", say);
  }

  function renderModules() {
    const wrap = $("moduleList");
    if (!wrap) return;
    const mods = PACK.modules || [];
    if (!mods.length) {
      wrap.innerHTML = `<div class="card"><div class="card-head"><h2>还没有扩展功能</h2></div>
        <p class="muted">这个页面是空的，正好用来演示「输入需求 → 现场搭载」。</p>
        <ol class="steps">
          <li>去「AI」页，输入你想要的功能，比如「英语单词速记，50 个商务高频词」。</li>
          <li>点「生成并搭载」，确认后这里就会出现单词卡。</li>
          <li>生成的内容会存在本机，断网也能继续用。</li>
        </ol>
        <div class="speak-toolbar"><button class="btn primary" data-goto="ai">去 AI 页加功能</button></div></div>`;
      wrap.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => activateTab(b.dataset.goto)));
      return;
    }
    wrap.innerHTML = mods.map(renderModuleCard).join("");
    mods.forEach(bindModule);
  }

  /* ================= AI：现场生成功能 / 新数据包 ================= */
  /* AI 是增量包：首屏不加载 ai.js，第一次用到时才注入 */
  const AI_PRESETS = {
    pollinations: { base: "https://text.pollinations.ai/openai", model: "openai-fast" },
    puter: { base: "", model: "gpt-4o-mini" },
    openai: { base: "https://api.deepseek.com/v1", model: "deepseek-chat" },
    manual: { base: "", model: "" }
  };
  let aiPromise = null;
  function ensureAI() {
    if (window.TKAI) return Promise.resolve();
    if (aiPromise) return aiPromise;
    aiPromise = new Promise((resolve, reject) => {
      if ($("aiStatus")) setAiStatus("正在载入 AI 模块…", true);
      const el = document.createElement("script");
      el.src = "ai.js?v=" + Date.now();
      el.onload = () => resolve();
      el.onerror = () => { aiPromise = null; reject(new Error("AI 模块加载失败，请检查网络")); };
      document.head.appendChild(el);
    });
    return aiPromise;
  }

  const aiStored = store.get(AI_KEY, {});
  /* 安全策略：API Key 默认不落盘。旧版本遗留在 localStorage 的密钥直接丢弃。 */
  delete aiStored.key;
  try { localStorage.removeItem(AI_KEY); } catch (e) {}
  const aiCfg = Object.assign({
    provider: "pollinations",
    base: AI_PRESETS.pollinations.base,
    model: AI_PRESETS.pollinations.model,
    key: ""
  }, aiStored, { key: "" });
  if (aiCfg.provider === "pollinations" && (!aiCfg.model || aiCfg.model === "openai")) aiCfg.model = AI_PRESETS.pollinations.model;
  let aiRememberKey = false;   // 默认只在当前标签页内存里，不写磁盘

  let aiLastResult = null;
  let aiBusy = false;
  let aiLastRaw = "";

  function saveAiCfg() {
    const out = Object.assign({}, aiCfg);
    out.key = aiRememberKey ? aiCfg.key : "";
    store.set(AI_KEY, out);
  }

  /* 只接受 https，或本机的 http（Ollama） */
  function safeEndpoint(u) {
    const str = String(u || "").trim();
    if (!str) return "";
    try {
      const url = new URL(str, location.href);
      if (url.protocol === "https:") return str;
      if (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].indexOf(url.hostname) >= 0) return str;
    } catch (e) { /* 非法 URL */ }
    return "";
  }
  function safeHref(u) {
    const v = String(u || "").trim();
    return /^https?:\/\//i.test(v) ? v : "#";
  }
  function tiny(v, n) { return esc(v == null ? "" : v).slice(0, n || 8); }

  function aiSettings() {
    return { provider: aiCfg.provider, base: safeEndpoint(aiCfg.base), model: aiCfg.model, key: aiCfg.key };
  }

  function syncAiForm() {
    $("aiProvider").value = aiCfg.provider;
    $("aiBase").value = aiCfg.base || "";
    $("aiModel").value = aiCfg.model || "";
    $("aiKey").value = aiCfg.key || "";
    const custom = aiCfg.provider === "openai";
    $("aiCustomRow").hidden = !custom;
    $("aiKeyRow").hidden = !custom;
    $("aiManualRow").hidden = aiCfg.provider !== "manual";
    const hint = {
      pollinations: "免密钥通道，浏览器直连。被限流时换 Puter 或自填 OpenAI 兼容端点。",
      puter: "免密钥通道，需要能加载 js.puter.com。首次调用会弹一次授权窗口。",
      openai: "任何 OpenAI 兼容接口：DeepSeek、智谱、硅基流动、Ollama（http://localhost:11434/v1）等。密钥只存本机。",
      manual: "完全离线：把别处生成好的 JSON 粘进来，或者用下面的「文本转单词卡」本地生成。"
    }[aiCfg.provider] || "";
    $("aiProviderHint").textContent = hint;
  }

  function packSummaryForPrompt() {
    const lines = [];
    lines.push("appName: " + PACK.appName);
    lines.push("destination: " + PACK.destination);
    lines.push("lang: " + PACK.lang.name + " (" + PACK.lang.code + ")");
    lines.push("currency: " + PACK.currency.code);
    lines.push("已有 scenarios: " + PACK.scenarios.map(s => s.title).join("、") || "无");
    lines.push("已有 guides: " + (PACK.guides.map(g => g.title).join("、") || "无"));
    lines.push("已有 modules: " + (PACK.modules.map(m => m.title).join("、") || "无"));
    return lines.join("\n");
  }

  const SCHEMA_HINT = `可用字段（只返回需要新增的部分，不要重复已有内容）：
{
  "modules": [
    {"type":"words","title":"英语单词速记","icon":"📚","note":"说明","items":[{"word":"agenda","ipa":"/əˈdʒendə/","zh":"议程","ex":"例句","exZh":"例句翻译"}]},
    {"type":"checklist","title":"清单名","icon":"✅","items":["条目1","条目2"]},
    {"type":"table","title":"表格名","icon":"📊","columns":["列1","列2"],"rows":[["a","b"]]},
    {"type":"text","title":"说明","icon":"📝","body":"段落，用换行分隔"},
    {"type":"links","title":"链接","icon":"🔗","items":[{"name":"名称","url":"https://...","note":"备注"}]},
    {"type":"phrases","title":"短语","icon":"💬","items":[{"text":"外语","roman":"读音","zh":"中文"}]}
  ],
  "scenarios": [{"id":"airport","icon":"✈️","title":"机场入境","desc":"值机海关","lines":[{"en":"英文句子","zh":"中文","ar":"目标语言（没有就留空）","tip":"提示"}]}],
  "phraseGroups": [{"title":"高频短语","items":[["外语","读音","中文"]]}],
  "guides": [{"icon":"📋","title":"标题","blocks":[{"t":"ul","items":["要点"]},{"t":"p","text":"段落"}]}],
  "habits": ["当地习惯一条"],
  "emergency": [{"label":"报警","value":"999","note":"说明"}],
  "etiquetteQuiz": [{"q":"题干","options":["A","B","C"],"answer":0,"note":"解析"}]
}`;

  function buildPatchPrompt(req) {
    return `你是一个「功能搭载」助手。用户在用 ${PACK.appName}，这是一个纯前端 PWA，内容全部由 JSON 数据包驱动。
当前数据包概况：
${packSummaryForPrompt()}

用户需求：${req}

请只输出一个 JSON 对象（不要解释、不要 markdown 代码块），给当前数据包追加内容。
${SCHEMA_HINT}

硬性要求：
1. 只返回 JSON，键名必须与上面一致。
2. 数量适中，必须一次能输出完：模块 1–2 个，单词 20 个以内，场景最多 3 个（每个 5 句），清单 5–10 条。
3. 目标语言是 ${PACK.lang.name}；如果目标语言是英语，ar 字段留空字符串。
4. 中文翻译要准确自然，不要机翻腔。
5. 不要输出与已有内容重复的标题。`;
  }

  const PROFILE_HINT = {
    auto: "先判断这是旅游、留学、外派工作、商务出差还是探亲，再按对应场景组织内容。",
    travel: "这是旅游：重点是签证/入境、交通、住宿、点餐、购物、景点、安全与当地礼仪。",
    study: "这是留学：重点是学生签证与面签问题、申请材料清单、学校注册、住宿/租房、银行开户、保险、手机卡、打工与居留规定、校园生活与选课、安全与求助渠道。",
    work: "这是外派工作：重点是工作签证与劳工证、税号/社保、租房与通勤、银行与汇款、医疗与保险、子女教育、当地职场文化与合规。",
    business: "这是商务出差：重点是商务签证、机场与酒店、会议与谈判、名片与礼仪、报价与合同术语、支付与发票。",
    family: "这是探亲/长住：重点是探亲签证、长期住宿、医疗、日常采购、社区与交通。"
  };

  const PLAN_THEMES = {
    travel: ["证件与签证", "机票与行李", "住宿确认", "机场入境问答", "交通与打车", "点餐与忌口", "景点与门票", "购物与退税", "安全与骗局", "紧急电话"],
    study: ["确认录取与注册", "签证材料清单", "面签问答演练", "住宿与租房", "银行开户", "保险与体检", "手机卡与网络", "选课与校园资源", "打工与居留规定", "文化适应"],
    work: ["工作签证与劳工证", "入职材料", "税号与社保", "租房与通勤", "银行与汇款", "医疗保险", "子女教育", "职场文化与合规", "驾照与出行", "应急联系人"],
    business: ["商务签证", "行程与议程", "名片与自我介绍", "谈判口语", "报价与付款术语", "合同要点", "客户宴请礼仪", "着装与礼物", "时区与通讯", "应急方案"],
    family: ["探亲签证", "长期住宿", "医疗保险", "日常采购", "社区与交通", "孩子入学", "银行与汇款", "手机与网络", "安全提醒", "返程安排"]
  };
  function localPlan(purpose, days) {
    const themes = PLAN_THEMES[purpose] || PLAN_THEMES.travel;
    const out = [];
    for (let i = 0; i < days; i++) {
      out.push([themes[i % themes.length], "跟读 5 句相关口语", "复习 10 个高频短语", "核对今日清单"]);
    }
    return out;
  }

  /* 一次调用能返回的体积有限（免密钥通道约 2800 字符），所以只要求精简但可用的一套 */
  function buildPackPrompt(req, profile) {
    return `为下面的需求生成一个数据包 JSON。只输出 JSON，不要解释，不要 markdown。
需求：${req}
场景类型：${PROFILE_HINT[profile] || PROFILE_HINT.auto}

按这个顺序输出字段（重要的放前面，后面写不下可以少写）：
{
  "id":"germany-study","appName":"德国留学作战台","shortName":"德国留学","flag":"🇩🇪",
  "destination":"柏林 / 德国","tagline":"硕士 · 签证 · 落地指南","departure":"2027-04-01",
  "lang":{"code":"de","name":"德语","native":"Deutsch","short":"德语","speech":"de-DE","ocr":"deu","dir":"ltr"},
  "currency":{"code":"EUR","name":"欧元","subunit":"","decimals":2,"target":"CNY","targetSymbol":"¥"},
  "geo":{"lat":52.52,"lon":13.405,"tz":"Europe/Berlin","label":"柏林"},
  "ocrLangs":["eng","chi_sim"],
  "emergency":[{"label":"报警","value":"110","note":"说明"}],
  "habits":["当地习惯"],
  "modules":[
    {"type":"checklist","title":"落地办理顺序","icon":"✅","items":["第 1 天：...","第 2 天：..."]},
    {"type":"words","title":"高频词","icon":"📚","items":[{"word":"Anmeldung","zh":"住址登记","ex":"例句"}]}
  ],
  "guides":[{"icon":"📋","title":"学生签证","blocks":[{"t":"ul","items":["要点"]}]}],
  "scenarios":[{"id":"visa","icon":"🛂","title":"签证面谈","desc":"面签问答","lines":[{"en":"英文","zh":"中文","ar":"目标语言","tip":"提示"}]}],
  "phraseGroups":[{"title":"高频短语","items":[["目标语言","读音","中文"]]}]
}

严格限制（超过就会被截断，宁可少写也要保证 modules 完整）：
- modules：checklist 5 条（按时间顺序，写清第几天办什么）+ words 8 个词。这两个必须写完整。
- guides 1 篇、3 条要点；scenarios 1 个、4 句；phraseGroups 1 组、4 条。
- emergency 2 条，habits 2 条。不要输出 planSeed。
- 目标语言是目的地语言；英语国家 ar 留空字符串。中文自然准确。`;
  }

  function setAiStatus(text, live) {
    $("aiStatus").textContent = text;
    $("aiStatus").classList.toggle("live", !!live);
  }

  async function runAI(prompt, silent) {
    if (aiCfg.provider === "manual") throw new Error("当前是手动模式，请直接粘贴 JSON");
    await ensureAI();
    if (!silent) setAiStatus("AI 生成中…（首次可能要 10–30 秒）", true);
    const text = await TKAI.chat(aiSettings(), [
      { role: "system", content: "你是严谨的数据生成器，只输出合法 JSON，不输出任何解释。" },
      { role: "user", content: prompt }
    ], { timeout: 150000, maxTokens: 4000 });
    aiLastRaw = text;
    return text;
  }

  const MERGE_ARRAYS = ["scenarios", "phraseGroups", "guides", "etiquetteQuiz", "modules", "emergency", "habits", "newsSources"];
  function mergeStage(base, extra) {
    MERGE_ARRAYS.forEach(k => {
      if (Array.isArray(extra[k]) && extra[k].length) {
        base[k] = (Array.isArray(base[k]) ? base[k] : []).concat(extra[k]);
      }
    });
    if (!base.planSeed || !base.planSeed.length) {
      if (Array.isArray(extra.planSeed) && extra.planSeed.length) base.planSeed = extra.planSeed;
    }
    Object.keys(extra).forEach(k => {
      if (!(k in base) && !Array.isArray(extra[k])) base[k] = extra[k];
    });
    return base;
  }

  function mergePatch(patch) {
    const added = { modules: 0, scenarios: 0, phrases: 0, guides: 0, words: 0 };
    if (Array.isArray(patch.modules)) {
      patch.modules.forEach((raw, i) => {
        const m = window.normalizeModule(raw, i);
        if (!m) return;
        m.id = m.id || "ai_" + Math.random().toString(36).slice(2, 7);
        m.source = "ai";
        if (m.type === "words") added.words += m.items.length;
        PACK.modules.push(m);
        added.modules++;
      });
    }
    if (Array.isArray(patch.scenarios)) { patch.scenarios.forEach(s => PACK.scenarios.push(s)); added.scenarios += patch.scenarios.length; }
    if (Array.isArray(patch.phraseGroups)) { patch.phraseGroups.forEach(g => PACK.phraseGroups.push(g)); added.phrases += patch.phraseGroups.length; }
    if (Array.isArray(patch.guides)) { patch.guides.forEach(g => PACK.guides.push(g)); added.guides += patch.guides.length; }
    if (Array.isArray(patch.habits)) patch.habits.forEach(h => PACK.habits.push(h));
    if (Array.isArray(patch.emergency)) patch.emergency.forEach(e => PACK.emergency.push(e));
    if (Array.isArray(patch.etiquetteQuiz)) patch.etiquetteQuiz.forEach(q => PACK.etiquetteQuiz.push(q));
    if (Array.isArray(patch.quiz)) patch.quiz.forEach(q => PACK.quiz.push(q));
    if (Array.isArray(patch.numbers)) patch.numbers.forEach(q => PACK.numbers.push(q));
    if (Array.isArray(patch.alphabet)) patch.alphabet.forEach(q => PACK.alphabet.push(q));
    return added;
  }

  function persistPatch(patch) {
    const key = PK("patch");
    const list = store.get(key, []);
    list.push({ time: new Date().toISOString(), patch });
    store.set(key, list.slice(-10));
  }

  function applyPatch(patch) {
    const added = mergePatch(patch);
    persistPatch(patch);
    renderAll();
    const bits = [];
    if (added.modules) bits.push(added.modules + " 个模块");
    if (added.words) bits.push(added.words + " 个单词");
    if (added.scenarios) bits.push(added.scenarios + " 个场景");
    if (added.guides) bits.push(added.guides + " 篇指南");
    if (added.phrases) bits.push(added.phrases + " 组短语");
    toast("已搭载：" + (bits.join("、") || "内容"));
    activateTab(added.modules ? "modules" : added.scenarios ? "speak" : "guides");
  }

  function undoPatch() {
    const key = PK("patch");
    const list = store.get(key, []);
    if (!list.length) { toast("没有可撤销的 AI 变更"); return; }
    const last = list.pop();
    store.set(key, list);
    // 重新加载本机数据包快照（保留其余变更）
    const base = window.TRIP_PACKS.find(p => p.id === PACK.id);
    if (base) window.ACTIVE_PACK = base;
    location.reload();
  }

  function applyPatchAtBoot() {
    const list = store.get(PK("patch"), []);
    list.forEach(item => { if (item && item.patch) mergePatch(item.patch); });
  }

  /* 手动模式：把「word 中文」文本直接变成单词卡，完全不联网 */
  function parseWordText(text) {
    const items = [];
    String(text || "").split(/\n+/).forEach(line => {
      line = line.trim().replace(/^[-*•\d.、\s]+/, "");
      if (!line) return;
      /* 优先按「中文起点」切：boarding pass 登机牌 */
      const cjk = line.search(/[\u4e00-\u9fff]/);
      if (cjk > 0) {
        const word = line.slice(0, cjk).replace(/[\s|,，:：\-–—\t]+$/, "").trim();
        const zh = line.slice(cjk).trim();
        if (/^[A-Za-z]/.test(word) && word.length <= 48 && zh) {
          items.push({ word, zh, ex: "", exZh: "" });
          return;
        }
      }
      const m = line.match(/^([A-Za-z][A-Za-z'’\- ]{1,40}?)\s*(?:[|,\t]|\s{2,}|\s-\s)\s*(.+)$/);
      if (m) items.push({ word: m[1].trim(), zh: m[2].trim(), ex: "", exZh: "" });
    });
    return items;
  }

  function localWordsModule() {
    const text = $("aiReq").value.trim();
    const items = parseWordText(text);
    if (items.length < 3) { toast("至少要有 3 行「单词 中文」格式的内容"); return; }
    const patch = { modules: [{ type: "words", title: "我的单词卡（本地生成）", icon: "📚", note: "完全离线生成，已存本机。", items }] };
    applyPatch(patch);
    $("aiOut").textContent = JSON.stringify(patch, null, 2);
  }

  async function aiGenerate() {
    if (aiBusy) return;
    const req = $("aiReq").value.trim();
    if (!req) { toast("先写一句你想要什么功能"); return; }
    const mode = $("aiMode").value;
    aiBusy = true;
    $("aiGenerate").disabled = true;
    try {
      if (mode === "local") { localWordsModule(); return; }
      const profile = $("aiProfile").value;
      let obj;
      if (mode === "pack") {
        const raw = await runAI(buildPackPrompt(req, profile));
        obj = TKAI.extractJSON(raw);
        if ($("aiRaw")) { $("aiRaw").textContent = raw; $("aiRawWrap").hidden = false; }
        if (!obj.appName) throw new Error("没有拿到 appName，请重试或换通道");
        if (!obj.planSeed || !obj.planSeed.length) obj.planSeed = localPlan(profile === "auto" ? "travel" : profile, 14);
        if (!obj.id) obj.id = String(obj.appName).replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, "").slice(0, 12) || "my-pack";
        if (!obj.departure) obj.departure = PACK.departure;
        $("aiOut").textContent = JSON.stringify(obj, null, 2);
      } else {
        const raw = await runAI(buildPatchPrompt(req));
        obj = TKAI.extractJSON(raw);
        $("aiOut").textContent = JSON.stringify(obj, null, 2);
        if ($("aiRaw")) { $("aiRaw").textContent = raw; $("aiRawWrap").hidden = false; }
      }
      aiLastResult = { mode, obj };
      if (mode === "pack") {
        if (!obj.appName) throw new Error("生成结果缺少 appName");
        $("aiApply").textContent = "搭载为新数据包";
        setAiStatus("已生成数据包草稿：" + obj.appName + "，点「搭载为新数据包」应用");
      } else {
        $("aiApply").textContent = "搭载到当前页面";
        setAiStatus("已生成，点「搭载到当前页面」立即生效");
      }
      $("aiApply").hidden = false;
      $("aiPreviewWrap").hidden = false;
      $("aiOut").textContent = JSON.stringify(obj, null, 2);
    } catch (e) {
      setAiStatus("失败：" + e.message);
      $("aiOut").textContent = aiLastRaw ? aiLastRaw : String(e.message);
      if ($("aiRaw")) { $("aiRaw").textContent = aiLastRaw; $("aiRawWrap").hidden = !aiLastRaw; }
      $("aiPreviewWrap").hidden = false;
    } finally {
      aiBusy = false;
      $("aiGenerate").disabled = false;
    }
  }

  function aiApply() {
    if (!aiLastResult) { toast("先生成一次"); return; }
    let mode = aiLastResult.mode;
    let obj = aiLastResult.obj;
    const edited = $("aiOut") && $("aiOut").value.trim();
    if (edited) {
      try {
        const parsed = JSON.parse(edited);
        obj = parsed;
        if (parsed && parsed.appName && parsed.id) mode = "pack";
      } catch (e) { toast("生成结果不是合法 JSON，已按原结果搭载"); }
    }
    if (mode === "pack") {
      const p = window.normalizePack(Object.assign({}, obj, { builtin: false }));
      if (window.TRIP_PACKS.some(x => x.id === p.id)) p.id = p.id + "-" + Math.random().toString(36).slice(2, 5);
      const custom = store.get("tripkit.custompacks.v1", []);
      custom.push(p);
      store.set("tripkit.custompacks.v1", custom.slice(-20));
      store.set("tripkit.activePack.v1", p.id);
      toast("数据包已保存到本机，正在切换…");
      setTimeout(() => location.reload(), 700);
      return;
    }
    applyPatch(obj);
    $("aiApply").hidden = true;
  }

  function renderAiPackList() {
    const wrap = $("aiPackList");
    const wrap2 = $("setPackList");
    if (!wrap) return;
    wrap.innerHTML = window.TRIP_PACKS.map(p => {
      const active = p.id === PACK.id;
      return `<div class="pack-row ${active ? "active" : ""}">
        <div><strong>${tiny(p.flag)} ${esc(p.appName)}</strong>
        <div class="muted">${esc(p.destination || p.tagline)} · ${p.modules.length} 个扩展模块${p.builtin ? " · 内置" : " · 本机生成"}</div></div>
        <div class="log-actions">
          ${active ? `<span class="pill">当前</span>` : `<button class="btn tiny" data-pack="${esc(p.id)}">切换</button>`}
          <button class="btn tiny ghost" data-export="${esc(p.id)}">导出</button>
          ${p.builtin ? "" : `<button class="btn tiny ghost" data-delpack="${esc(p.id)}">删除</button>`}
        </div>
      </div>`;
    }).join("");
    wrap.querySelectorAll("[data-pack]").forEach(b => b.addEventListener("click", () => switchPack(b.dataset.pack)));
    wrap.querySelectorAll("[data-export]").forEach(b => b.addEventListener("click", () => {
      const p = window.TRIP_PACKS.find(x => x.id === b.dataset.export);
      if (!p) return;
      downloadText(p.id + ".pack.json", JSON.stringify(p, null, 2), "application/json");
      toast("数据包已导出，可离线导入到别的设备");
    }));
    if (wrap2) {
      wrap2.innerHTML = window.TRIP_PACKS.map(p => `<div class="pack-row ${p.id === PACK.id ? "active" : ""}">
        <div><strong>${tiny(p.flag)} ${esc(p.appName)}</strong></div>
        <div class="log-actions">${p.id === PACK.id ? `<span class="pill">当前</span>` : `<button class="btn tiny" data-spack="${esc(p.id)}">切换</button>`}</div>
      </div>`).join("");
      wrap2.querySelectorAll("[data-spack]").forEach(b => b.addEventListener("click", () => switchPack(b.dataset.spack)));
    }
    wrap.querySelectorAll("[data-delpack]").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.delpack;
      if (!confirm("删除这个本机数据包？生成的内容会一起删掉。")) return;
      const custom = store.get("tripkit.custompacks.v1", []).filter(x => x.id !== id);
      store.set("tripkit.custompacks.v1", custom);
      if (PACK.id === id) { store.set("tripkit.activePack.v1", "oman"); }
      location.reload();
    }));
  }

  function switchPack(id) {
    if (id === PACK.id) return;
    store.set("tripkit.activePack.v1", id);
    toast("正在切换到「" + (window.TRIP_PACKS.find(p => p.id === id) || {}).appName + "」…");
    setTimeout(() => location.reload(), 400);
  }

  function importPackFile(file) {
    if (!file) return;
    file.text().then(txt => {
      const obj = JSON.parse(txt);
      const p = window.normalizePack(Object.assign({}, obj, { builtin: false }));
      if (window.TRIP_PACKS.some(x => x.id === p.id)) p.id = p.id + "-" + Math.random().toString(36).slice(2, 5);
      const custom = store.get("tripkit.custompacks.v1", []);
      custom.push(p);
      store.set("tripkit.custompacks.v1", custom);
      store.set("tripkit.activePack.v1", p.id);
      toast("导入成功，正在打开…");
      setTimeout(() => location.reload(), 600);
    }).catch(e => toast("导入失败：" + e.message));
  }

  /* ================= AI 面板绑定 ================= */
  const AI_EXAMPLES = [
    ["🇩🇪 德国留学", "pack", "study", "德国留学，读硕士，2027 年 4 月入学。需要面签问题、APS 材料清单、租房和银行开户流程、当地打工与居留规定。"],
    ["🇯🇵 日本旅游", "pack", "travel", "日本旅游 8 天，东京进大阪出。需要点餐、轨道交通、温泉礼仪、购物退税和应急电话。"],
    ["🇦🇪 迪拜外派", "pack", "work", "迪拜外派工作一年。需要工作签证、租房、银行开户、医疗保险、当地职场礼仪和子女入学信息。"],
    ["📚 单词速记", "patch", "auto", "在当前页面加一个英语单词速记模块，50 个商务高频词，带音标、例句和中文翻译。"],
    ["🇹🇭 泰国商务", "pack", "business", "泰国商务出差 5 天，见客户、看工厂。需要谈判口语、名片礼仪、报价与付款术语。"],
    ["🎓 英国留学", "pack", "study", "英国留学读一年制硕士，2027 年 9 月入学。需要 CAS 与签证流程、住宿申请、银行开户、GP 注册。"],
    ["🇸🇬 新加坡外派", "pack", "work", "新加坡外派两年，带家属。需要 EP 签证、租房、学校申请、医疗和税务。"],
    ["🗣️ 加口语场景", "patch", "auto", "给当前数据包再加 3 个高频口语场景：打车、药店买药、手机卡办理，每个 6 句，带中文和提示。"]
  ];

  function renderProfileChips() {
    const wrap = $("profileChips");
    if (!wrap) return;
    wrap.innerHTML = [
      ["share", "通用作战台（功能 / 工具 / 设置）"],
      ["personal", "我的完整版（含阿曼专属）"]
    ].map(([p, l]) => `<button class="chip ${profile === p ? "active" : ""}" data-prof="${p}">${l}</button>`).join("");
    wrap.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
      const p = b.dataset.prof;
      try {
        localStorage.setItem(PROFILE_KEY, p);
        localStorage.setItem("tripkit.activePack.v1", JSON.stringify(p === "personal" ? "oman" : "template"));
      } catch (e) {}
      toast("正在切换模式…");
      setTimeout(() => location.reload(), 500);
    }));
  }

  function renderAiExamples() {
    const wrap = $("aiExamples");
    if (!wrap) return;
    wrap.innerHTML = AI_EXAMPLES.map((x, i) => `<button class="chip" data-ex="${i}">${x[0]}</button>`).join("");
    wrap.querySelectorAll("[data-ex]").forEach(b => b.addEventListener("click", () => {
      const x = AI_EXAMPLES[Number(b.dataset.ex)];
      $("aiReq").value = x[3];
      $("aiMode").value = x[1];
      $("aiProfile").value = x[2];
      $("aiReq").focus();
      toast("已填入示例，可直接点「生成并搭载」");
    }));
  }

  function bindAiPanel() {
    renderAiExamples();
    const pv = $("aiProvider");
    if (!pv) return;
    pv.addEventListener("change", () => {
      aiCfg.provider = pv.value;
      const preset = AI_PRESETS[aiCfg.provider];
      if (preset) { aiCfg.base = preset.base; aiCfg.model = preset.model; }
      saveAiCfg(); syncAiForm();
    });
    ["aiBase", "aiModel", "aiKey"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("change", () => {
        if (id === "aiBase") {
          const v = el.value.trim();
          const ok = safeEndpoint(v);
          if (v && !ok) { toast("接口地址只接受 https 或本机 http（localhost / 127.0.0.1）"); el.value = aiCfg.base || ""; return; }
          aiCfg.base = ok;
        } else if (id === "aiModel") {
          aiCfg.model = el.value.trim();
        } else {
          aiCfg.key = el.value.trim();
        }
        saveAiCfg();
      });
    });
    const remember = $("aiRememberKey");
    if (remember) remember.addEventListener("change", () => {
      aiRememberKey = !!remember.checked;
      saveAiCfg();
      toast(aiRememberKey ? "密钥已存到本机：能运行页面的脚本都可能读到" : "密钥只留在当前页面内存，刷新即失效");
    });
    $("aiTest").addEventListener("click", async () => {
      $("aiTestOut").textContent = "测试中…";
      try {
        await ensureAI();
        const r = await TKAI.test(aiSettings());
        $("aiTestOut").textContent = "连通 · " + r.ms + "ms · " + r.text.replace(/\s+/g, " ").slice(0, 40);
      } catch (e) { $("aiTestOut").textContent = "失败：" + e.message; }
    });
    $("aiGenerate").addEventListener("click", aiGenerate);
    const undo = $("aiUndo");
    if (undo) undo.addEventListener("click", undoPatch);
    $("aiApply").addEventListener("click", aiApply);
    $("aiManualApply").addEventListener("click", async () => {
      try {
        await ensureAI();
        const obj = TKAI.extractJSON($("aiManualJson").value);
        if (obj.appName && obj.id) {
          const p = window.normalizePack(Object.assign({}, obj, { builtin: false }));
          if (window.TRIP_PACKS.some(x => x.id === p.id)) p.id = p.id + "-" + Math.random().toString(36).slice(2, 5);
          const custom = store.get("tripkit.custompacks.v1", []);
          custom.push(p); store.set("tripkit.custompacks.v1", custom);
          store.set("tripkit.activePack.v1", p.id);
          toast("数据包已保存，正在切换…"); setTimeout(() => location.reload(), 600);
        } else {
          aiLastResult = { mode: "patch", obj };
          applyPatch(obj);
        }
      } catch (e) { toast("JSON 解析失败：" + e.message); }
    });
    const impBtn = $("setImportPack");
    if (impBtn) impBtn.addEventListener("click", () => $("setImportFile").click());
    const impFile = $("setImportFile");
    if (impFile) impFile.addEventListener("change", e => importPackFile(e.target.files && e.target.files[0]));
  }
  bindAiPanel();

  /* ================= 远程数据包（联网更新内容，断网用缓存） ================= */
  function setRemoteStatus(t) { if ($("remoteStatus")) $("remoteStatus").textContent = t || ""; }

  async function checkRemoteUpdates(silent) {
    const targets = window.TRIP_PACKS.filter(p => p.remote);
    if (!targets.length) {
      if (!silent) { toast("还没有填远程数据包地址"); setRemoteStatus("未设置"); }
      return { updated: 0, failed: 0, total: 0 };
    }
    let updated = 0, failed = 0, lastErr = "";
    for (const p of targets) {
      try {
        const base = safeEndpoint(p.remote);
        if (!base) continue;
        const url = base + (base.indexOf("?") >= 0 ? "&" : "?") + "_t=" + Date.now();
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const obj = await res.json();
        if (!obj || obj.id !== p.id) throw new Error("数据包 id 不匹配");
        if (obj.version === p.version) continue;
        store.set("tripkit.remote." + p.id, { version: obj.version, at: Date.now(), pack: obj });
        const fresh = window.normalizePack(Object.assign({}, obj, { builtin: p.builtin, remote: p.remote }));
        window.registerPack(fresh);
        updated++;
        if (p.id === PACK.id) { Object.assign(PACK, fresh); renderAll(); }
      } catch (e) {
        failed++; lastErr = e.message;
      }
    }
    if (updated) {
      if (!silent) { toast("数据包已更新：" + updated + " 个"); setRemoteStatus("已更新到 v" + PACK.version); }
    } else if (!failed) {
      if (!silent) { toast("已是最新版本"); setRemoteStatus("已是最新 v" + PACK.version); }
    } else {
      setRemoteStatus(failed === targets.length ? "拉取失败：" + lastErr + "（继续用本地缓存）" : "部分更新失败：" + lastErr);
      if (!silent) toast("拉取失败，已用本地缓存");
    }
    return { updated, failed, total: targets.length };
  }

  /* ================= 页面元信息 / 渲染调度 ================= */
  function hideTab(name) { runtimeHidden.add(name); const p = $("tab-" + name); if (p) p.hidden = true; }
  function showTab(name, label, icon) { runtimeHidden.delete(name); const p = $("tab-" + name); if (p) p.hidden = false; }

  function applyPackMeta() {
    const displayName = profile === "personal" ? PACK.appName : "作战台";
    document.title = displayName;
    $("brandFlag").textContent = profile === "personal" ? PACK.flag : "🧭";
    $("brandTitle").textContent = displayName;
    $("brandSub").textContent = profile === "personal" ? PACK.tagline : "属于你的工具 · 口语 · 翻译 · 模块";
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", displayName + "，" + $("brandSub").textContent);
    $("setDeparture").value = cfg.departure;

    // 语言页
    const hasLangContent = PACK.alphabet.length || PACK.phraseGroups.length || PACK.numbers.length || PACK.quiz.length;
    if (hasLangContent) showTab("lang", PACK.lang.short || "外语", "🔤");
    else hideTab("lang");
    const alphaCard = $("alphabetGrid") && $("alphabetGrid").closest(".card");
    if (alphaCard) alphaCard.hidden = !PACK.alphabet.length;
    const numCard = $("numbersGrid") && $("numbersGrid").closest(".card");
    if (numCard) numCard.hidden = !PACK.numbers.length;
    const quizCard = $("quizCard") && $("quizCard").closest(".card");
    if (quizCard) quizCard.hidden = !PACK.quiz.length;

    // 助理 / 动态 / 扩展
    if (PACK.assistant) showTab("assistant"); else hideTab("assistant");
    const hasNews = PACK.news.sources.length || PACK.news.rss;
    if (hasNews) showTab("live"); else hideTab("live");
    if (PACK.modules.length) showTab("modules"); else showTab("modules");

    // 翻译/OCR/换算里的动态文案
    buildOcrOptions();
    $("ocrLangHint").textContent = PACK.ocrLangs.length ? "可用语言包：" + PACK.ocrLangs.join(" / ") : "未配置语言包";
    if (!$("rssUrl").value) $("rssUrl").value = PACK.news.rss || "";
    if ($("exCurrency")) $("exCurrency").textContent = PACK.currency.code;
    if ($("exAmount")) $("exAmount").step = CUR_DEC > 2 ? "0.001" : "0.01";
    const rssHint = $("rssHint");
    if (rssHint) rssHint.textContent = PACK.news.rss ? "默认读取：" + PACK.news.rss : "当前数据包没有默认 RSS，可自行填入";
    buildCurrencyOptions();
    syncAiForm();
    renderAiPackList();
  }

  const CURRENCY_LIST = [
    ["CNY", "人民币"], ["USD", "美元"], ["EUR", "欧元"], ["GBP", "英镑"], ["JPY", "日元"],
    ["OMR", "阿曼里亚尔"], ["AED", "迪拉姆"], ["SAR", "里亚尔"], ["THB", "泰铢"], ["SGD", "新加坡元"],
    ["KRW", "韩元"], ["HKD", "港币"], ["RUB", "卢布"], ["TRY", "土耳其里拉"], ["INR", "印度卢比"]
  ];
  function buildCurrencyOptions() {
    const list = CURRENCY_LIST.slice();
    if (!list.some(x => x[0] === PACK.currency.code)) list.unshift([PACK.currency.code, PACK.currency.name]);
    if (!list.some(x => x[0] === PACK.currency.target)) list.push([PACK.currency.target, PACK.currency.target]);
    const html = list.map(([c, n]) => `<option value="${c}">${c} ${n}</option>`).join("");
    const from = $("cvFrom"), to = $("cvTo");
    if (!from || !to) return;
    const pf = from.value, pt = to.value;
    from.innerHTML = html; to.innerHTML = html;
    from.value = pf && list.some(x => x[0] === pf) ? pf : PACK.currency.code;
    to.value = pt && list.some(x => x[0] === pt) ? pt : PACK.currency.target;
  }

  function renderAll() {
    applyPackMeta();
    renderToday();
    renderScenarioChips(); renderScenario();
    renderSpeakLog();
    buildTransOptions(); updateTransLabels();
    buildConvOptions(); updateConvLabels();
    renderHistory();
    renderAlphabet(); renderPhrases(); renderNumbers(); renderQuiz();
    renderAssistant(); renderGuides(); renderSources();
    renderModules();
    renderToolTabs(); renderItinerary(); renderContacts(); renderCardPresets();
    renderNotes(); renderExpenses(); renderReview(); renderEtQuiz();
    applyViewVisibility();
  }

  /* ---------- 反馈 ---------- */
  $("fbGenerate").addEventListener("click", () => {
    const type = $("fbType").value, title = $("fbTitle").value.trim(), desc = $("fbDesc").value.trim();
    if (!title && !desc) { toast("请至少填写标题或详细描述"); return; }
    const env = {
      app: PACK.appName, pack: PACK.id, version: PACK.version, time: new Date().toISOString(),
      userAgent: navigator.userAgent, screen: `${window.innerWidth}x${window.innerHeight}`,
      url: location.href, currentTab: document.querySelector(".tab-panel.active") ? document.querySelector(".tab-panel.active").id : ""
    };
    const text = `# ${PACK.appName} — ${type === "bug" ? "Bug 修复" : type === "feature" ? "新功能" : type === "content" ? "内容更新" : "体验优化"}请求

## 标题
${title || "（未填写）"}

## 详细描述
${desc || "（未填写）"}

## 复现步骤
${$("fbSteps").value.trim() || "（无）"}

## 运行环境
\`\`\`json
${JSON.stringify(env, null, 2)}
\`\`\`

## 数据包
当前数据包：\`${PACK.id}\`（${PACK.appName}）

## 给 AI 的指令
请在项目目录 \`trip-kit\` 中定位并修改相关文件：界面 \`index.html\` / \`styles.css\`，逻辑 \`app.js\`，内核 \`pack-core.js\` / \`ai.js\`，内容在 \`packs/${PACK.id}.js\`。修复或实现上面的需求；完成后本地验证，${$("fbAutoPublish").checked ? "改完直接上线发布，无需再询问我是否同步；发布后把线上链接回复给我。" : "并询问我是否同步更新线上分享链接。"}`;
    $("fbOutput").textContent = text;
    toast("报告已生成，可复制发给 AI");
  });
  $("fbCopy").addEventListener("click", () => {
    if ($("fbOutput").textContent.startsWith("填写")) { toast("请先生成报告"); return; }
    copyText($("fbOutput").textContent);
  });

  /* ---------- 设置 ---------- */
  function openSettings() {
    $("setDeparture").value = cfg.departure;
    $("setRssProxy").value = cfg.rssProxy;
    $("setTransEndpoint").value = cfg.transEndpoint;
    $("setName").value = cfg.name;
    if ($("setRemote")) $("setRemote").value = cfg.remote || PACK.remote || "";
    setRemoteStatus(PACK.remote ? "已配置" : "未配置");
    activateTab("settings");
  }
  $("btnSettings").addEventListener("click", openSettings);
  if ($("btnRemoteCheck")) $("btnRemoteCheck").addEventListener("click", () => {
    PACK.remote = $("setRemote").value.trim();
    cfg.remote = PACK.remote;
    store.set(CFG_KEY, cfg);
    setRemoteStatus("检查中…");
    checkRemoteUpdates(false);
  });
  $("saveSettings").addEventListener("click", () => {
    cfg = {
      departure: $("setDeparture").value || cfg.departure,
      rssProxy: $("setRssProxy").value.trim() || defaults.rssProxy,
      transEndpoint: $("setTransEndpoint").value.trim() || defaults.transEndpoint,
      name: $("setName").value.trim(),
      remote: $("setRemote") ? $("setRemote").value.trim() : (cfg.remote || "")
    };
    store.set(CFG_KEY, cfg);
    PACK.remote = cfg.remote || "";
    renderToday(); toast("设置已保存");
  });
  $("resetData").addEventListener("click", () => {
    if (!confirm("确定清空本机的训练勾选、收藏、跟读记录和设置吗？此操作不可撤销。")) return;
    ALL_KEYS.forEach(k => localStorage.removeItem(k));
    location.reload();
  });

  /* ---------- PWA ---------- */
  let installEvent = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvent = e; $("btnInstall").hidden = false; });
  $("btnInstall").addEventListener("click", async () => {
    if (!installEvent) { toast("请用浏览器菜单中的「添加到主屏幕」安装"); return; }
    installEvent.prompt();
    const r = await installEvent.userChoice;
    if (r.outcome === "accepted") toast("已添加到主屏幕");
    installEvent = null; $("btnInstall").hidden = true;
  });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  /* 内嵌应用回传通道：只接同源、只认注册过的 iframe */
  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin) return;
    const d = e.data || {};
    const info = window.__tkAppFrames && window.__tkAppFrames.get(e.source);
    if (!info) return;
    if (d.type === "tripkit:hello") info.status.textContent = "子应用已连接";
    if (d.type === "tripkit:result") info.status.textContent = "子应用返回：得分 " + d.score + " / " + d.total;
  });

  /* ---------- 启动 ---------- */
  applyPatchAtBoot();
  renderAll();
  if (PACK.news.sources.length || PACK.news.rss) refreshLive();
  else hideTab("live");
  setTimeout(() => checkRemoteUpdates(true), 1500);
  renderNav();
  renderProfileChips();
  applyViewVisibility();
  const savedTab = store.get(PK("tab"), profile === "personal" ? "today" : "speak");
  if (savedTab && $("tab-" + savedTab) && TAB_GROUP[savedTab] && isViewOn(savedTab)) activateTab(savedTab);
  else {
    const first = Object.keys(GROUPS)[0];
    activateTab(GROUPS[first].def);
  }
  if (SpeechSynthesisUtterance && window.speechSynthesis) window.speechSynthesis.getVoices();
})();
