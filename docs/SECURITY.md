# 安全模型：你的 API Key 会不会被偷？

## 结论先说

**不会上传到本站，也没有「本站」可以上传。** 这是一个纯静态页面：托管方只提供 HTML/JS 文件，没有后端、没有数据库、没有代理接口。你自己填的 API Key 从浏览器**直连**你填的那个地址。

```
你的浏览器 ──── Authorization: Bearer sk-... ────▶ 你填的 API 端点
     ▲
     └── 只从静态托管下载 HTML/JS（不含你的密钥）
```

所以「传到网页上让别人盗用」这件事在架构上不成立——除非页面被 XSS 攻破，或者你主动把它存到本机后被别的脚本读到。下面就是对付这两种情况的。

## 具体做了什么

### 1. 密钥默认不落盘

- 加载时**丢弃**旧版本遗留在 `localStorage` 的 `key` 字段
- 密钥默认只存在当前标签页的内存里，**刷新即失效**
- 只有你勾选「记住密钥到本机」才写 `localStorage`，并明确提示风险
- 备份导出不包含密钥（`AI_KEY` 不在 `ALL_KEYS` 里）

### 2. 移除了唯一的第三方脚本

之前为了访问统计加了一个 CDN 脚本。它能以同等权限访问 `localStorage`，理论上能读到密钥。**已移除**，现在页面运行的脚本全部来自本站：

```
qrcode.min.js  pack-core.js  packs/*.js  ai.js（按需）  app.js
```

### 3. CSP 白名单

`index.html` 里有 Content-Security-Policy：

- `script-src 'self' https://js.puter.com 'wasm-unsafe-eval'`
- `connect-src 'self' https: http://localhost:* http://127.0.0.1:*`
- `object-src 'none'`，`base-uri 'self'`，`form-action 'none'`

含义：外部脚本只能来自白名单；网络请求只允许 https 或本机 http（给 Ollama）；禁止加载插件对象、禁止改 base 标签、禁止表单外发。

### 4. 接口地址校验

`safeEndpoint()` 只接受：

- `https://...`（任何公网 API）
- `http://localhost...` / `http://127.0.0.1...`（本机 Ollama）

`javascript:`、`file:`、内网 IP、混淆 URL 一律拒绝。远程数据包地址同样走这个校验。

### 5. 渲染层转义

数据包和 AI 生成的内容渲染前统一处理：

- 所有文本走 HTML 实体转义（`esc()`）
- 图标/emoji 字段额外截断到 8 字符（`tiny()`）
- 所有 `href` 走 `safeHref()`，只允许 `http(s)`，杜绝 `javascript:` 链接

这一层防的是「别人发你一个恶意数据包，打开就中招」的 stored XSS。

### 6. AI 只生成数据，不生成代码

模型返回的是受 schema 约束的 JSON，经过 `normalizePack()` / `normalizeModule()` 校验后才进入页面。**不会 `eval`、不会注入 `<script>`。** 这是最重要的一条边界。

## 我们防不住什么（说实话）

| 场景 | 风险 | 建议 |
| --- | --- | --- |
| 浏览器装了恶意扩展 | 扩展能读页面内存和 localStorage | 只装可信扩展；用专门的浏览器配置 |
| 设备本身中毒 | 键盘记录能拿到一切 | 不在公用电脑填密钥 |
| 你勾了「记住密钥」 | 任何页面脚本理论上可读 | 保持关闭，每次输入 |
| 填的 API 服务商本身不可信 | 它当然能看到你的密钥 | 用正规厂商 |
| 你导入了来路不明的数据包 | 即使转义了，钓鱼文案仍可能骗你 | 只用自己生成或可信来源的包 |
| Puter 通道 | 会加载 `js.puter.com` 的第三方脚本 | 填自己的 key 更稳 |

## 推荐做法

1. **最安全**：用本机 Ollama（`http://localhost:11434/v1`），零密钥、零外发。
2. **次选**：给这个用途单独申请一个 API Key，设好额度上限，别用主力 key。
3. **日常**：不勾「记住密钥」，刷新就要重填——麻烦几秒，换一个数量级的安全。
4. 定期轮换密钥；怀疑泄露立刻在服务商后台撤销。

## 验证方法

- 打开 DevTools → Application → Local Storage，填完密钥后刷新，应该看不到 `key` 字段
- DevTools → Network，确认请求的目标主机就是你填的那个 API，没有其他域名
- DevTools → Console， CSP 违规会直接报出来
