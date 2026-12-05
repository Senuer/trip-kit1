const CACHE = "trip-kit-v20261206022027";
const SHELL = [
  "./", "./index.html", "./styles.css?v=20261206022027", "./app.js?v=20261206022027", "./pack-core.js?v=20261206022027", "./ai.js?v=20261206022027",
  "./packs/oman.js?v=20261206022027", "./packs/japan-travel.js?v=20261206022027", "./packs/vocab.js?v=20261206022027", "./packs/template.js?v=20261206022027", "./apps/word-quiz.html",
  "./manifest.webmanifest?v=20261206022027", "./icon-192.png?v=20261206022027", "./icon-512.png?v=20261206022027",
  "./ocr/tesseract.min.js?v=20261206022027", "./ocr/worker.min.js?v=20261206022027", "./lib/qrcode.min.js?v=20261206022027"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  /* 远程数据包：网络优先，拿到就更新缓存；断网回退缓存 */
  if (url.pathname.endsWith(".json")) {
    e.respondWith(
      fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  /* 应用外壳与语言包：缓存优先，断网直接命中 */
  e.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
