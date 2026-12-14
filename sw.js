// Davul Hocam – çevrimdışı çalışma için service worker
const CACHE = "dh-v11";
const CORE = [
  "/kendi-ritmini-olustur.html",
  "/",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/favicon.ico"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Sayfalar: önce internet (her zaman güncel), yoksa kayıtlı kopya
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(url.pathname === "/index.html" ? "/" : url.pathname, copy));
        }
        return res;
      }).catch(() =>
        caches.match(url.pathname, { ignoreSearch: true })
          .then(r => r || caches.match("/kendi-ritmini-olustur.html"))
      )
    );
    return;
  }

  // Yazı tipleri: kayıtlıysa onu kullan, arkada güncelle
  if (url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(CACHE).then(c => c.match(req).then(hit => {
        const net = fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      }))
    );
    return;
  }

  // Sitenin kendi dosyaları (ikonlar vb.): kayıtlıysa hemen ver
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
});
