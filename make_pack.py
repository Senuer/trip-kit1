#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_pack.py — 一行命令造一个新的「作战台」数据包

用法：
    python make_pack.py brief.json              # 生成骨架（离线，不用联网）
    python make_pack.py brief.json --ai         # 顺手调用免密钥 AI 把内容填满
    python make_pack.py --list                  # 看看现有数据包
    python make_pack.py --check                 # 检查所有数据包的关键字段

brief.json 最小写法：
    {"id": "germany-study", "appName": "德国留学作战台", "destination": "柏林 / 德国",
     "purpose": "study", "lang": "de", "currency": "EUR", "departure": "2027-04-01"}

生成后会：
    1. 写 packs/<id>.js
    2. 自动把 <script src="packs/<id>.js"> 插到 index.html
    3. 自动把文件加进 sw.js 的离线缓存清单
"""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
PACK_DIR = os.path.join(ROOT, "packs")

LANG = {
    "en": ("英语", "English", "en-US", "eng", "ltr"),
    "de": ("德语", "Deutsch", "de-DE", "deu", "ltr"),
    "fr": ("法语", "Français", "fr-FR", "fra", "ltr"),
    "ja": ("日语", "日本語", "ja-JP", "jpn", "ltr"),
    "ko": ("韩语", "한국어", "ko-KR", "kor", "ltr"),
    "th": ("泰语", "ไทย", "th-TH", "tha", "ltr"),
    "es": ("西班牙语", "Español", "es-ES", "spa", "ltr"),
    "it": ("意大利语", "Italiano", "it-IT", "ita", "ltr"),
    "ru": ("俄语", "Русский", "ru-RU", "rus", "ltr"),
    "ar": ("阿拉伯语", "العربية", "ar-SA", "ara", "rtl"),
    "tr": ("土耳其语", "Türkçe", "tr-TR", "tur", "ltr"),
    "vi": ("越南语", "Tiếng Việt", "vi-VN", "vie", "ltr"),
}
CURRENCY = {
    "EUR": ("欧元", "", 2), "USD": ("美元", "cent", 2), "GBP": ("英镑", "penny", 2),
    "JPY": ("日元", "", 0), "KRW": ("韩元", "", 0), "CNY": ("人民币", "分", 2),
    "THB": ("泰铢", "satang", 2), "AED": ("迪拉姆", "fils", 2), "SGD": ("新加坡元", "cent", 2),
    "OMR": ("阿曼里亚尔", "baisa", 3), "SAR": ("沙特里亚尔", "halala", 2),
}
PURPOSE_HINT = {
    "travel": "旅游：签证入境、交通住宿、点餐购物、景点与安全",
    "study": "留学：学生签证与面签、申请材料、注册、租房、银行开户、保险、打工规定",
    "work": "外派：工作签证、税号社保、租房通勤、医疗、子女教育、职场合规",
    "business": "商务：商务签证、会议谈判、名片礼仪、报价合同术语",
    "family": "探亲长住：探亲签证、长期住宿、医疗、日常采购",
}

PLAN_THEMES = {
    "study": ["确认入学与 CAS/录取", "签证材料清单", "面签问答演练", "住宿与租房", "银行开户与汇款",
              "保险与体检", "手机卡与网络", "学校注册与选课", "打工与居留规定", "校园资源与社团",
              "交通月票", "超市与日常采购", "就医流程", "安全与求助", "文化适应"],
    "work": ["工作签证与劳工证", "入职材料", "税号与社保", "租房与通勤", "银行与汇款",
             "医疗保险", "子女教育", "当地职场文化", "商务礼仪", "应急联系人",
             "驾照与出行", "生活采购", "社区与宗教习惯", "安全提醒", "合同与合规"],
    "travel": ["证件与签证", "机票与行李", "住宿确认", "机场入境问答", "交通与打车",
               "点餐与忌口", "景点与门票", "购物与退税", "安全与骗局", "紧急电话"],
    "business": ["商务签证", "行程与会议议程", "名片与自我介绍", "谈判口语", "报价与付款术语",
                 "合同要点", "客户宴请礼仪", "着装与礼物", "时区与通讯", "应急方案"],
    "family": ["探亲签证", "长期住宿", "医疗保险", "日常采购", "社区与交通"],
}


def js(obj, indent=0):
    """把 Python 对象写成 JS 字面量（保持中文不转义）。"""
    pad = "  " * indent
    inner = "  " * (indent + 1)
    if isinstance(obj, dict):
        if not obj:
            return "{}"
        items = []
        for k, v in obj.items():
            key = k if re.match(r"^[A-Za-z_$][\w$]*$", str(k)) else json.dumps(k, ensure_ascii=False)
            items.append(f"{inner}{key}: {js(v, indent + 1)}")
        return "{\n" + ",\n".join(items) + "\n" + pad + "}"
    if isinstance(obj, (list, tuple)):
        if not obj:
            return "[]"
        flat = all(not isinstance(x, (dict, list, tuple)) for x in obj)
        if flat and len(json.dumps(obj, ensure_ascii=False)) < 120:
            return json.dumps(obj, ensure_ascii=False)
        return "[\n" + ",\n".join(inner + js(x, indent + 1) for x in obj) + "\n" + pad + "]"
    return json.dumps(obj, ensure_ascii=False)


def build_plan(days, purpose):
    themes = PLAN_THEMES.get(purpose, PLAN_THEMES["travel"])
    out = []
    for i in range(days):
        t = themes[i % len(themes)]
        out.append([t, "跟读 5 句相关口语", "复习 10 个高频短语", "核对今日清单"])
    return out


def build_pack(brief):
    pid = re.sub(r"[^a-z0-9_-]", "-", str(brief.get("id") or "new-pack").lower())
    lang = brief.get("lang", "en")
    name, native, speech, ocr, direction = LANG.get(lang, LANG["en"])
    cur = brief.get("currency", "USD")
    cur_name, subunit, dec = CURRENCY.get(cur, (cur, "", 2))
    purpose = brief.get("purpose", "travel")
    days = int(brief.get("days", 21))
    dest = brief.get("destination", "待填写")

    pack = {
        "id": pid,
        "appName": brief.get("appName") or f"{dest.split('/')[0].strip()}作战台",
        "shortName": brief.get("shortName") or dest.split("/")[0].strip(),
        "flag": brief.get("flag", "🌍"),
        "tagline": brief.get("tagline") or f"{name} · 口语 · 清单 · 指南",
        "builtin": False,
        "lang": {"code": lang, "name": name, "native": native, "short": name.replace("语", ""),
                 "speech": speech, "ocr": ocr, "dir": direction},
        "currency": {"code": cur, "name": cur_name, "subunit": subunit, "decimals": dec,
                     "target": "CNY", "targetSymbol": "¥"},
        "geo": brief.get("geo") or {"lat": None, "lon": None, "tz": "", "label": ""},
        "ocrLangs": ["eng", "chi_sim"],   # 只有 ocr/lang/ 里放了语言包才能加别的
        "departure": brief.get("departure", "2027-01-01"),
        "destination": dest,
        "newsRss": brief.get("newsRss", ""),
        "newsSources": brief.get("newsSources", []),
        "emergency": brief.get("emergency") or [
            {"label": "当地紧急号码", "value": "112", "note": "出发前核实当地报警/急救号码"},
            {"label": "外交部全球领保", "value": "+86-10-12308", "note": "24 小时应急热线"},
        ],
        "planSeed": build_plan(days, purpose),
        "scenarios": brief.get("scenarios") or [],
        "phraseGroups": brief.get("phraseGroups") or [],
        "numbers": [],
        "alphabet": [],
        "quiz": [],
        "etiquetteQuiz": [],
        "assistant": None,
        "guides": brief.get("guides") or [
            {"icon": "📋", "title": "出发前核对", "blocks": [{"t": "ul", "items": [
                "护照有效期 6 个月以上",
                "签证类型与行程一致",
                "保险覆盖医疗与紧急转运",
                "证件拍照存云端",
            ]}]},
        ],
        "habits": brief.get("habits") or [],
        "modules": brief.get("modules") or [
            {"type": "checklist", "title": "落地 72 小时要办的事", "icon": "✅",
             "items": ["连上网（电话卡/eSIM）", "确认住处", "换少量现金", "把地址发给家人", "试一次本地交通"]},
            {"type": "table", "title": "关键信息对照", "icon": "📊",
             "columns": ["事项", "地点", "材料", "备注"],
             "rows": [["签证", "待填", "待填", "以官方为准"], ["银行开户", "待填", "护照+住址证明", "预约制"]]},
        ],
    }
    if brief.get("modules_extra"):
        pack["modules"].extend(brief["modules_extra"])
    return pack


PROMPT = """为「{dest}」（用途：{purpose}）生成一个数据包 JSON。只输出 JSON，不要解释，不要 markdown。
字段顺序（写不下可以少写后面的，但 modules 必须完整）：
{{"id":"x","appName":"...","shortName":"...","flag":"🌍","destination":"{dest}","tagline":"...","departure":"{departure}",
"lang":{{"code":"{lang}","name":"...","native":"...","short":"...","speech":"...","ocr":"...","dir":"ltr"}},
"currency":{{"code":"{currency}","name":"...","subunit":"","decimals":2,"target":"CNY","targetSymbol":"¥"}},
"geo":{{"lat":0,"lon":0,"tz":"","label":""}},
"emergency":[{{"label":"报警","value":"112","note":"说明"}}],
"habits":["当地习惯"],
"modules":[{{"type":"checklist","title":"落地办理顺序","icon":"✅","items":["第 1 天：..."]}},
           {{"type":"words","title":"高频词","icon":"📚","items":[{{"word":"...","zh":"...","ex":"..."}}]}}],
"guides":[{{"icon":"📋","title":"...","blocks":[{{"t":"ul","items":["要点"]}}]}}],
"scenarios":[{{"id":"a","icon":"✈️","title":"...","desc":"...","lines":[{{"en":"...","zh":"...","ar":"...","tip":"..."}}]}}],
"phraseGroups":[{{"title":"高频短语","items":[["目标语言","读音","中文"]]}}]}}

限制：modules 为 checklist 5 条 + words 8 个；guides 1 篇 3 条；scenarios 1 个 4 句；phraseGroups 1 组 4 条；emergency 2 条；habits 2 条。
目标语言：{lang_name}。中文自然准确。"""


def repair_json(text):
    """把被截断的 JSON 补齐（闭合字符串/括号，必要时回退到最后一个完整元素）。"""
    s = text[text.find("{"):] if "{" in text else text
    for _ in range(30):
        out, stack, in_str, esc = [], [], False, False
        for ch in s:
            if in_str:
                out.append(ch)
                if esc:
                    esc = False
                elif ch == "\\":
                    esc = True
                elif ch == '"':
                    in_str = False
                continue
            if ch == '"':
                in_str = True
                out.append(ch)
            elif ch in "{[":
                stack.append(ch)
                out.append(ch)
            elif ch in "}]":
                if stack:
                    stack.pop()
                out.append(ch)
            else:
                out.append(ch)
        cand = "".join(out)
        if in_str:
            cand += '"'
        cand = re.sub(r",\s*$", "", cand)
        cand = re.sub(r'"[^"\\]*(?:\\.[^"\\]*)*"\s*:\s*$', "", cand)
        cand = re.sub(r",\s*$", "", cand)
        while stack:
            cand += "}" if stack.pop() == "{" else "]"
        try:
            return json.loads(cand)
        except Exception:
            cut = max(s.rfind(","), s.rfind("，"))
            if cut < 2:
                break
            s = s[:cut]
    return None


def ai_fill(pack, brief, timeout=180):
    prompt = PROMPT.format(dest=brief.get("destination", ""), purpose=brief.get("purpose", "travel"),
                           days=brief.get("days", 21), lang=pack["lang"]["code"],
                           lang_name=pack["lang"]["name"], departure=pack["departure"],
                           currency=pack["currency"]["code"])
    body = json.dumps({
        "model": "openai",
        "messages": [
            {"role": "system", "content": "你是严谨的数据生成器，只输出合法 JSON。"},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.35,
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://text.pollinations.ai/openai",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8", "replace"))
    text = data.get("choices", [{}])[0].get("message", {}).get("content", "") or data.get("text", "")
    text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    start, end = text.find("{"), text.rfind("}")
    if start < 0 or end < 0:
        raise ValueError("AI 没有返回 JSON")
    try:
        obj = json.loads(text[start:end + 1])
    except Exception:
        obj = repair_json(text)
        if not obj:
            raise ValueError("AI 返回的 JSON 不完整，可稍后重试")
    merged = dict(pack)
    for k, v in obj.items():
        if v:
            merged[k] = v
    # 关键字段以 brief 为准：AI 经常把 lang.speech 写成「日语语音」这种
    for k in ("id", "appName", "shortName", "flag", "destination", "departure", "geo"):
        if pack.get(k):
            merged[k] = pack[k]
    merged["builtin"] = False
    lang = dict(pack["lang"])
    ai_lang = obj.get("lang") or {}
    if ai_lang.get("name"):
        lang["name"] = ai_lang["name"]
    if ai_lang.get("native"):
        lang["native"] = ai_lang["native"]
    merged["lang"] = lang
    cur = dict(pack["currency"])
    ai_cur = obj.get("currency") or {}
    if ai_cur.get("name"):
        cur["name"] = ai_cur["name"]
    merged["currency"] = cur
    return merged


def write_pack(pack):
    os.makedirs(PACK_DIR, exist_ok=True)
    path = os.path.join(PACK_DIR, pack["id"] + ".js")
    with open(path, "w", encoding="utf-8") as f:
        f.write("/* 由 make_pack.py 生成：%s */\nregisterPack(%s);\n" % (pack.get("destination", ""), js(pack)))
    return path


def wire_index(pid):
    idx = os.path.join(ROOT, "index.html")
    with open(idx, encoding="utf-8") as f:
        html = f.read()
    tag = f'<script src="packs/{pid}.js"></script>'
    if tag in html:
        return False
    marker = '<script src="ai.js"></script>'
    if marker not in html:
        return False
    html = html.replace(marker, tag + "\n" + marker, 1)
    with open(idx, "w", encoding="utf-8") as f:
        f.write(html)
    return True


def wire_sw(pid):
    path = os.path.join(ROOT, "sw.js")
    with open(path, encoding="utf-8") as f:
        sw = f.read()
    item = f'"./packs/{pid}.js"'
    if item in sw:
        return False
    sw = re.sub(r'("\./packs/[^"]+\.js")', lambda m: m.group(1) + ", " + item, sw, count=1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(sw)
    return True


def list_packs():
    if not os.path.isdir(PACK_DIR):
        print("还没有 packs 目录")
        return
    for fn in sorted(os.listdir(PACK_DIR)):
        if not fn.endswith(".js"):
            continue
        text = open(os.path.join(PACK_DIR, fn), encoding="utf-8").read()
        pid = re.search(r'\bid:\s*"([^"]+)"', text)
        name = re.search(r'\bappName:\s*"([^"]+)"', text)
        print(f"  {fn:28s} id={pid.group(1) if pid else '?':20s} {name.group(1) if name else ''}")


def check():
    bad = 0
    for fn in sorted(os.listdir(PACK_DIR)):
        if not fn.endswith(".js"):
            continue
        text = open(os.path.join(PACK_DIR, fn), encoding="utf-8").read()
        problems = []
        if "registerPack(" not in text:
            problems.append("没有调用 registerPack")
        for field in ("id", "appName", "lang", "currency"):
            if not re.search(r'\b%s\s*:' % field, text):
                problems.append("缺少 " + field)
        if problems:
            bad += 1
            print(f"✗ {fn}: " + "；".join(problems))
        else:
            print(f"✓ {fn}")
    print("全部通过" if not bad else f"{bad} 个文件有问题")


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    if args[0] == "--list":
        list_packs()
        return
    if args[0] == "--check":
        check()
        return

    brief_path = args[0]
    with open(brief_path, encoding="utf-8") as f:
        brief = json.load(f)
    pack = build_pack(brief)

    if "--ai" in args:
        try:
            print("调用免密钥 AI 填充内容…（可能要 30–120 秒）")
            pack = ai_fill(pack, brief)
            print("AI 填充完成")
        except Exception as e:  # noqa: BLE001
            print(f"AI 填充失败，保留骨架：{e}")
            print("可以稍后在网页的「AI」页里生成，或检查网络后重试。")

    path = write_pack(pack)
    wired = wire_index(pack["id"])
    swired = wire_sw(pack["id"])
    print(f"已生成 {path}")
    print(f"index.html 已接入：{'是' if wired else '已存在，跳过'}")
    print(f"sw.js 离线清单已更新：{'是' if swired else '已存在，跳过'}")
    print("\n下一步：")
    print("  python -m http.server 8080")
    print(f"  浏览器打开 http://localhost:8080/?pack={pack['id']}")
    print("  或者直接打开首页，在「AI」页 / 设置里切换数据包")


if __name__ == "__main__":
    main()
