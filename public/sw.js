// Service worker: red primero, caché solo como red de seguridad.
// Antes servía una copia vieja de la app y eso hacía que los arreglos del
// acceso no llegaran nunca al navegador. Ahora cada carga pide lo nuevo.
const CACHE = "aurora-v22";
const BASE = ["./", "./index.html", "./base.css", "./premium.css", "./simple.css", "./simple.js", "./base.js", "./planta.js", "./base-ui.js", "./avatares.js", "./audio.js", "./voz.js", "./perfil.js", "./sesion.js", "./acceso.js", "./onboarding.js", "./firebase-config.ejemplo.js", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "saltar-espera") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/capturas/") || url.pathname.startsWith("/adjuntos/")) return;
  // nunca se cachea el documento principal ni los módulos: cambian seguido
  const esCodigo = /\.(?:js|html)$/i.test(url.pathname) || url.pathname === "/";
  e.respondWith(
    fetch(e.request, esCodigo ? { cache: "no-store" } : undefined)
      .then((r) => {
        if (r.ok && !esCodigo) {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {});
        }
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
