// Netz zuerst, damit Updates sofort ankommen; ohne Netz aus dem Cache.
const CACHE = "cabo-punkte-v1";
const DATEIEN = ["./", "index.html", "style.css", "regeln.js", "app.js", "manifest.webmanifest", "icon.svg", "icon.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN))));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const kopie = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, kopie))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
