/* export_pack.js — 把 packs/*.js 导出成 JSON，供远程更新使用
 *
 *   node export_pack.js            # 导出全部
 *   node export_pack.js oman       # 只导出 oman
 *
 * 产物：packs/<id>.json
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

global.window = {};
require("./pack-core.js");

const dir = path.join(__dirname, "packs");
const only = process.argv[2];

const files = fs.readdirSync(dir).filter(f => f.endsWith(".js") && !f.startsWith("_"));
for (const f of files) {
  const ctx = { registerPack: global.window.registerPack, console };
  vm.createContext(ctx);
  try {
    vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f });
  } catch (e) {
    console.error("skip " + f + ": " + e.message);
  }
}

const packs = global.window.TRIP_PACKS.filter(p => !only || p.id === only);
if (!packs.length) {
  console.error("没有可导出的数据包" + (only ? "：" + only : ""));
  process.exit(1);
}

for (const p of packs) {
  const out = path.join(dir, p.id + ".json");
  fs.writeFileSync(out, JSON.stringify(p, null, 2) + "\n", "utf8");
  const kb = (fs.statSync(out).size / 1024).toFixed(1);
  console.log(`exported ${p.id}.json  v${p.version}  ${kb} KB  (${p.modules.length} modules)`);
}
