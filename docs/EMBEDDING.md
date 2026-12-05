# 应用嵌套：可行性与边界

## 结论

可行，但要分清「嵌套」的四种形态。风险和可做的事完全不同。

| 形态 | 例子 | 隔离性 | 能否通信 | 适合 |
| --- | --- | --- | --- | --- |
| A. 同源 iframe | 本站 `apps/*.html` | 沙箱可配 | postMessage，双向 | 自己写的小工具，最稳 |
| B. 跨域 iframe | 嵌入公开网页 | 浏览器同源策略 | postMessage（受限） | 多数大站会拒绝被嵌 |
| C. Web Component / 内联模块 | 第三方 UI 组件 | 较弱，脚本同权 | 直接共享变量 | 深度集成，但等于引入第三方代码 |
| D. 声明式「小应用」 | 用现有渲染器拼出带表单的应用 | 最强（纯数据） | 无需通信 | 首选，最符合本架构 |

## 实测（2026-12-06）

### A. 同源 iframe + postMessage —— 通过

原型：`apps/word-quiz.html`，作为 `vocab` 包里的 `app` 模块运行。

- 内核渲染 `<iframe sandbox="allow-scripts allow-same-origin" referrerpolicy="no-referrer">`
- 父页面在 iframe load 后发 `{type:'tripkit:init', words:[...]}`
- 子应用点 5 次「记住了」后回传 `{type:'tripkit:result', score:5, total:5}`
- 父页面状态栏显示「子应用返回：得分 5 / 5」
- CSP 无违规、控制台无报错

安全约束：内核只接受 `./apps/*.html` 形式的地址，数据包的 `src` 字段无法指向任意同源页面；消息监听只认 `event.origin === location.origin` 且只认注册过的 iframe。

### B. 跨域 iframe —— 有条件

抓包看目标站响应头：

| 站点 | 结果 |
| --- | --- |
| example.com / wikipedia / github / baidu | 未发现 `frame-ancestors` / `X-Frame-Options`，可被嵌 |
| MDN | `X-Frame-Options: DENY`，不可嵌 |
| 知乎 | `frame-ancestors *.zhihu.com ...` + `XFO: SAMEORIGIN`，不可嵌 |

结论：跨域嵌入取决于对方是否允许，不能作为核心能力依赖。当前 CSP 的 `frame-src` 沿用 `default-src 'self'`，**默认禁止跨域嵌入**；要放开需要显式改 CSP，并承担对应风险。

### C. Web Component —— 可行但不推荐

技术上可以把第三方脚本作为模块加载，但它与页面同权，能读 localStorage（包括密钥）。在安全模型下不开放。

### D. 声明式小应用 —— 推荐方向

用已有渲染器（清单、表格、单词卡、链接、文字）组合出「看起来像一个应用」的模块，全是数据、零外部代码、天然离线。内核不长大，安全边界最强。

## 判断顺序

1. 能用 D 解决？→ 用 D
2. 必须是独立 UI？→ A（自己写的同源小应用，走 `app` 模块）
3. 必须嵌第三方的页面？→ B，先查对方的 `frame-ancestors`
4. 需要深度共享状态？→ C，但等于引入第三方代码，慎之又慎
