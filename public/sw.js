const PREFIX = "habitx-" + self.registration.scope + "-";
const CACHE = PREFIX + "BUILD_HASH";
const files = [
  "./",
  "./index.html",
  "./icon.svg",
  "./favicon.svg",
  "./manifest.json",
  "./favicon-32x32.png",
  "./pwa-192x192.png",
  "./pwa-512x512.png",
  "./apple-touch-icon.png", "__PRECACHE__",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        files.map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(PREFIX) && name !== CACHE)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (req.mode === "navigate") {
        try {
          return await fetch(req);
        } catch {
          return cache.match("./index.html");
        }
      }
      const hit = await cache.match(req, { ignoreVary: true });
      if (hit) return hit;
      const result = await fetch(req);
      if (result.ok && req.url.startsWith(self.registration.scope + "scan/"))
        await cache.put(req, result.clone()).catch(() => {});
      return result;
    })(),
  );
});
