// Cache only versioned local shell assets, never API calls or personal entries.
const cacheName = "life-today-shell-local-3";
const assets = ["./", "./local.css", "./today.js", "./store.js","./sheets.js","./sheets.css"].map(
  (x) => new URL(x, self.registration.scope).href,
);
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      for (const url of assets) {
        const response = await fetch(url, {
          cache: "reload",
          redirect: "error",
        });
        if (!response.ok) throw Error("Shell unavailable");
        await cache.put(url, response);
      }
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("life-today-shell-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.href === self.registration.scope + "index.html")
    url.href = self.registration.scope;
  if (!assets.includes(url.href)) return;
  e.respondWith(
    fetch(e.request).catch(async () =>
      (await caches.open(cacheName)).match(url.href),
    ),
  );
};
