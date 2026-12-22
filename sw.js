// Sin conexión: la app se abre desde el teléfono y, si hay internet, siempre trae la versión más nueva.
var V = "remesas-v1";
var BASE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(BASE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var propio = url.origin === location.origin;
  var lib = url.hostname === "cdnjs.cloudflare.com";
  if (!propio && !lib) return; // fuentes y demás: sin tocar
  if (lib) { // generador de PDF: de caché si ya se usó, y se actualiza en segundo plano
    e.respondWith(caches.open(V).then(function (c) {
      return c.match(req).then(function (hit) {
        var red = fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
        return hit || red;
      });
    }));
    return;
  }
  // archivos propios: primero la red (versión nueva), si no hay internet, la copia guardada
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.ok) { var copia = r.clone(); caches.open(V).then(function (c) { c.put(req, copia); }); }
    return r;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("./index.html"); });
  }));
});
