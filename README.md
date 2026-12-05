# Trip Kit

**A PWA that grows features on demand.** Type "Germany study" or "Japan trip" and it assembles a workspace — phrases, checklists, key-info tables, flashcards, official links, a 14-day plan. Generated content is stored locally and keeps working offline.

[中文说明](README.zh-CN.md) · MIT licensed

![Today](docs/screenshot-today.png)

## Why it is different

Most "AI travel apps" are chat windows. This is a **runtime for declarative data packs**:

- **L0 — Kernel** (`app.js`): speech, translation, local OCR, storage and a handful of module renderers. Grows slowly.
- **L1 — Data packs** (`packs/*.js`): all destination content and feature modules. Plain data, no code. Grows without touching the kernel.
- **L2 — AI module** (`ai.js`, ~8 KB): **lazy-loaded** only when you ask it to generate something. Demo mode never downloads it.

Think of a browser and web pages: adding a page never makes the browser bigger. Adding a destination adds a data pack, not kernel code. A genuinely new interaction (say live voice conversation) means adding one renderer to the kernel — a one-time cost every later module reuses.

![Modules](docs/screenshot-modules.png)

## A personal tool, not a fixed product

The bottom bar has only four sections — **今日 / 助理 / 工具 / 设置**. Each section has a secondary bar that shows only what your current pack actually provides (for example, the Arabic and chairman-assistant pages disappear with a study pack).

In **设置 → 使用模式** there are two profiles:

- **通用作战台** (default for new visitors): three sections 功能 / 工具 / 设置, blank template pack, no countdown, no destination-specific content.
- **我的完整版**: four sections including 今日, with the Oman pack and all personal pages.

In **设置 → 板块显示** you can switch any sub-page on or off; the choice is stored locally. Swap packs and the whole tool reshapes itself. Someone else generating their own pack gets their own tool — nothing is shared between users.

## Demo mode (default, no AI needed)

```bash
python -m http.server 8080
# open http://localhost:8080
```

Everything below works with **zero network calls**:

- 30-day countdown and daily training tasks
- Speech shadowing with keyword scoring
- Local screenshot OCR (English / Arabic / Chinese traineddata bundled)
- Itinerary → `.ics`, vCard contacts + QR, big bilingual cards
- Audio notes, expense tracking, currency conversion, spaced-repetition review
- 48-word offline vocabulary deck with listen-and-spell mode

Built-in packs: **Oman** (the full original app), **Vocabulary**, **Japan travel**, **Template**.

## AI add-on (loaded on demand)

Open the **AI** tab and describe what you want. The page injects `ai.js` on first use (~8 KB), generates a pack or a module patch, then persists it to `localStorage`. No request goes through an intermediary server.

![AI](docs/screenshot-ai.png)

| Provider | Key | Notes |
| --- | --- | --- |
| Pollinations | no | Default, browser-direct. ~1 request / 45 s, ~2.8k chars per reply |
| Puter | no | Loads `js.puter.com`; may prompt for sign-in once |
| OpenAI-compatible | yes | DeepSeek / Zhipu / SiliconFlow / Ollama (`http://localhost:11434/v1`) |
| Manual | no | Paste JSON yourself, or convert a word list offline |

**Security:** your key is never uploaded to this site (static, no backend) and is kept in memory only by default. See [docs/SECURITY.md](docs/SECURITY.md).

**Offline behaviour:** AI is only needed at generation time. Once generated, content is local. The service worker caches the shell and packs; `*.json` packs are fetched network-first with a cache fallback.

## Architecture in practice

A module is just data. The kernel currently understands six types:

```js
{ type: "words",     title: "高频词", items: [{ word, ipa, zh, ex, exZh }] }
{ type: "checklist", title: "落地清单", items: ["..."] }
{ type: "table",     title: "关键信息", columns: ["事项","地点"], rows: [["签证","使馆"]] }
{ type: "links",     title: "官方信息源", items: [{ name, url, note }] }
{ type: "phrases",   title: "短语", items: [{ text, roman, zh }] }
{ type: "text",      title: "说明", body: "..." }
```

Switch destinations by editing one file in `packs/`. No build step, no framework, only two vendored libraries.

## Remote pack updates

```bash
node export_pack.js oman        # writes packs/oman.json
```

Host that JSON anywhere and put the URL in **Settings → Remote pack URL** (the built-in Oman pack defaults to `./packs/oman.json`). On startup the app renders from cache first, then checks for a newer `version` in the background. A failed fetch never breaks the app.

## Deploy

Static site, no build. Either:

- GitHub repo → **Settings → Pages → Deploy from branch → main / root**
- Or drag this folder onto any static host

Suggested repo topics: `pwa`, `offline-first`, `travel`, `language-learning`, `localstorage`, `speech-recognition`, `tesseract`, `ai-tools`, `no-build`, `chinese`.

## Files

| File | Role |
| --- | --- |
| `index.html` | UI shell, all copy comes from packs |
| `app.js` | Kernel: speech, translation, OCR, tools, module renderers, AI hook |
| `pack-core.js` | Pack registry, defaults, language-code repair |
| `ai.js` | Optional AI provider layer + truncated-JSON repair (lazy-loaded) |
| `packs/*.js` | Data packs |
| `export_pack.js` | Export a pack to JSON for remote updates |
| `apps/` | Same-origin mini-apps embeddable as `app` modules — see [docs/EMBEDDING.md](docs/EMBEDDING.md) |
| `make_pack.py` | CLI pack generator (`--ai` fills content via a free endpoint) |
| `sw.js` | Offline cache (network-first for `.json`) |
| `prepare_deploy.py` | Add a version to local asset URLs before publishing (the share host caches by path) |
| `ocr/` | Local OCR engine and language packs |

## First load on the WorkBuddy share link

The share-link host serves files at roughly **12 KB/s without compression**. A cold first visit downloads about 270 KB, so expect **~20 seconds** before the app becomes interactive (you will see the layout immediately, with placeholders filling in as scripts arrive).

This is a property of that host, not of the app. After the first visit the service worker caches the shell and subsequent opens are instant, including offline. A local server, GitHub Pages or Cloudflare Pages loads in about a second. Installing to the home screen also avoids the issue.

## Limits

- Free AI endpoints are rate-limited and truncate long output; use your own key for full-generation runs.
- Speech recognition uses the browser Web Speech API (best on Chrome / Edge / Android).
- OCR languages are limited to the `.traineddata.gz` files in `ocr/lang/`.
- Data lives in `localStorage` and is not synced across devices — export/import to move it.
- Visa, safety and flight information changes; always verify with official sources.

MIT — see [LICENSE](LICENSE).
