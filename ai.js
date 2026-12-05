/* trip-kit — AI 接入层
 * 三种通道：
 *  1) pollinations  免密钥，浏览器直接 POST，开箱即用
 *  2) puter        免密钥，加载 js.puter.com 后调用
 *  3) openai       任何 OpenAI 兼容端点（DeepSeek / 智谱 / 硅基流动 / Ollama / 本地网关）
 * 全部在浏览器里跑，密钥只存本机 localStorage，不经过任何中间服务器。
 */
(function () {
  "use strict";

  const PRESETS = {
    pollinations: {
      label: "Pollinations（免密钥，开箱即用）",
      base: "https://text.pollinations.ai/openai",
      model: "openai-fast",
      needsKey: false
    },
    puter: {
      label: "Puter（免密钥，需能访问 js.puter.com）",
      base: "",
      model: "gpt-4o-mini",
      needsKey: false
    },
    openai: {
      label: "OpenAI 兼容（自填 base / model / key）",
      base: "https://api.deepseek.com/v1",
      model: "deepseek-chat",
      needsKey: true
    },
    manual: {
      label: "不联网：我自己粘贴 JSON",
      base: "", model: "", needsKey: false
    }
  };

  let puterLoading = null;
  function loadPuter() {
    if (window.puter) return Promise.resolve();
    if (puterLoading) return puterLoading;
    puterLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://js.puter.com/v2/";
      s.onload = () => resolve();
      s.onerror = () => { puterLoading = null; reject(new Error("Puter 脚本加载失败（可能被网络拦截）")); };
      document.head.appendChild(s);
    });
    return puterLoading;
  }

  function pickText(resp) {
    if (!resp) return "";
    if (typeof resp === "string") return resp;
    if (typeof resp.text === "string") return resp.text;
    if (resp.message && typeof resp.message.content === "string") return resp.message.content;
    if (resp.choices && resp.choices[0]) {
      const m = resp.choices[0].message || {};
      if (typeof m.content === "string") return m.content;
      if (Array.isArray(m.content)) return m.content.map(x => x.text || "").join("");
    }
    return "";
  }

  async function fetchJSON(url, opts, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 90000);
    try {
      const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
      const raw = await res.text();
      if (!res.ok) {
        let hint = "";
        try {
          const j = JSON.parse(raw);
          hint = (j.error && (j.error.message || j.error.code)) || "";
        } catch (e) { hint = raw.slice(0, 120); }
        const err = new Error((res.status === 402 || res.status === 429 || res.status === 503 ? "通道限流：" : "HTTP " + res.status + "：") + hint);
        err.status = res.status;
        throw err;
      }
      try { return JSON.parse(raw); } catch (e) { return { text: raw }; }
    } finally { clearTimeout(timer); }
  }

  async function chat(settings, messages, opts) {
    const provider = settings.provider || "pollinations";
    const model = settings.model || PRESETS[provider].model;
    if (provider === "pollinations") {
      const base = settings.base || PRESETS.pollinations.base;
      const tryOnce = async (mdl) => {
        const data = await fetchJSON(base, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: mdl, messages, temperature: 0.35, private: true, max_tokens: (opts && opts.maxTokens) || 4000 })
        }, opts && opts.timeout);
        return pickText(data);
      };
      const models = [...new Set([model || "openai-fast", "openai-fast"])];
      let lastErr = null;
      for (const mdl of models) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const text = await tryOnce(mdl);
            if (text) return text;
            lastErr = new Error("接口没有返回内容");
          } catch (e) {
            lastErr = e;
            const limited = e.status === 402 || e.status === 429 || e.status === 503 || /限流|limit|LIMIT/i.test(String(e.message));
            if (!limited) break;
            /* 免密钥通道按 IP 限速（约 45 秒一次），等一轮再试 */
            await new Promise(r => setTimeout(r, attempt === 0 ? 22000 : 15000));
          }
        }
      }
      throw new Error((lastErr && lastErr.message || "请求失败") + "（免密钥通道限速，可等 30 秒重试，或在设置里换成自己的 API）");
    }
    if (provider === "puter") {
      await loadPuter();
      if (!window.puter || !window.puter.ai) throw new Error("Puter 未就绪");
      const resp = await window.puter.ai.chat(messages, { model: model || "gpt-4o-mini" });
      const text = pickText(resp);
      if (!text) throw new Error("Puter 没有返回内容");
      return text;
    }
    if (provider === "openai") {
      if (!settings.base) throw new Error("请先填写接口地址（base URL）");
      if (!settings.key) throw new Error("请先填写 API Key");
      const url = settings.base.replace(/\/+$/, "") + "/chat/completions";
      const data = await fetchJSON(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + settings.key },
        body: JSON.stringify({ model: model || "gpt-4o-mini", messages, temperature: 0.35, max_tokens: (opts && opts.maxTokens) || 4000 })
      }, opts && opts.timeout);
      const text = pickText(data);
      if (!text) throw new Error((data && data.error && data.error.message) || "接口没有返回内容");
      return text;
    }
    throw new Error("当前是手动模式，请直接把 JSON 粘贴到下方");
  }

  /* 把被截断的 JSON 补齐：闭合字符串与括号，必要时回退到最后一个完整元素 */
  function closeAll(t) {
    let out = "", stack = [], inStr = false, esc = false;
    for (const ch of t) {
      if (inStr) {
        out += ch;
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; out += ch; continue; }
      if (ch === "{" || ch === "[") { stack.push(ch); out += ch; continue; }
      if (ch === "}" || ch === "]") { stack.pop(); out += ch; continue; }
      out += ch;
    }
    if (inStr) out += '"';
    out = out.replace(/,\s*$/, "");
    out = out.replace(/"([^"\\]|\\.)*"\s*:\s*$/, "");
    out = out.replace(/,\s*$/, "");
    while (stack.length) out += stack.pop() === "{" ? "}" : "]";
    return out;
  }

  function repairJSON(s) {
    let t = String(s || "");
    for (let i = 0; i < 30; i++) {
      try { return JSON.parse(closeAll(t)); } catch (e) { /* 继续回退 */ }
      const cut = Math.max(t.lastIndexOf(","), t.lastIndexOf("，"));
      if (cut < 2) break;
      t = t.slice(0, cut);
    }
    return null;
  }

  function extractJSON(text) {
    let s = String(text || "").trim();
    if (!s) throw new Error("模型返回为空");
    s = s.replace(/^```(?:json)?/i, "").replace(/```$/,"").trim();
    const start = s.indexOf("{");
    if (start > 0) s = s.slice(start);
    if (!s) throw new Error("模型没有返回 JSON");
    try { return JSON.parse(s); } catch (e) { /* next */ }
    const end = s.lastIndexOf("}");
    if (end > 0) { try { return JSON.parse(s.slice(0, end + 1)); } catch (e) { /* next */ } }
    const repaired = repairJSON(s);
    if (repaired) return repaired;
    throw new Error("返回的内容不是合法 JSON，可点「查看模型原始输出」排查");
  }

  async function test(settings) {
    const t0 = Date.now();
    const out = await chat(settings, [
      { role: "system", content: "You are a connectivity probe. Reply with exactly: OK" },
      { role: "user", content: "ping" }
    ], { timeout: 30000 });
    return { ms: Date.now() - t0, text: String(out).slice(0, 80) };
  }

  window.TKAI = { PRESETS, chat, test, extractJSON };
})();
