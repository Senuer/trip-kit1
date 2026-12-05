#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""prepare_deploy.py — 发布前给本地资源加缓存版本，避免托管/CDN 发旧文件。

每次发布前运行一次：
    python prepare_deploy.py

它会：
1. index.html 里所有本地 css/js/png/webmanifest 地址加 ?v=<时间戳>
2. sw.js 的 CACHE 名改成 trip-kit-v<时间戳>，SHELL 里的地址同步加版本号
3. 输出本次版本号

为什么需要：分享链接的托管按路径缓存，同名文件重新发布后仍可能拿到旧内容。
"""
import io
import os
import re
from datetime import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
VER = datetime.now().strftime("%Y%m%d%H%M%S")

LOCAL_EXT = (".css", ".js", ".png", ".webmanifest", ".json")


def bump(url, ver):
    if not url or url.startswith(("http://", "https://", "data:", "#", "mailto:")):
        return url
    if not url.lower().split("?")[0].endswith(LOCAL_EXT):
        return url
    return re.sub(r"\?v=\d+", "", url) + "?v=" + ver


def main():
    # index.html
    idx = os.path.join(ROOT, "index.html")
    html = io.open(idx, encoding="utf-8").read()
    html = re.sub(
        r'(href|src)="([^"]+)"',
        lambda m: '%s="%s"' % (m.group(1), bump(m.group(2), VER)),
        html,
    )
    io.open(idx, "w", encoding="utf-8").write(html)

    # sw.js
    swp = os.path.join(ROOT, "sw.js")
    sw = io.open(swp, encoding="utf-8").read()
    sw = re.sub(r'const CACHE = "[^"]+";', 'const CACHE = "trip-kit-v%s";' % VER, sw, count=1)
    sw = re.sub(
        r'"(\./[^"]+)"',
        lambda m: '"%s"' % bump(m.group(1), VER),
        sw,
    )
    io.open(swp, "w", encoding="utf-8").write(sw)

    # app.js 里懒加载的 ai.js 也加版本
    ap = os.path.join(ROOT, "app.js")
    a = io.open(ap, encoding="utf-8").read()
    a = a.replace('el.src = "ai.js";', 'el.src = "ai.js?v=" + Date.now();')
    io.open(ap, "w", encoding="utf-8").write(a)

    print("asset version:", VER)


if __name__ == "__main__":
    main()
