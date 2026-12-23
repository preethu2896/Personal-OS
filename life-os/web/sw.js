// Cache only versioned local shell assets, never API calls or personal entries.
const cacheName = "life-today-shell-16";
const assets = [
  "./",
  "./local.css",
  "./0.svg",
  "./land.svg",
  "./2.svg",
  "./1.svg",
  "./3.svg",
  "./wide.svg",
  "./coast.svg",
  "./narrow.svg",
  "./pages.js",
  "./health.js",
  "./training.js",
  "./training-core.js",
  "./training.css",
  "./projects.js",
  "./money.js",
  "./money.css",
  "./projects.css",
  "./health.css",
  "./planner.css",
  "./routes.css",
  "./today.js",
  "./store.js",
  "./device.js",
  "./app.webmanifest",
  "./sheets.js",
  "./sheets.css",
].map((x) => new URL(x, self.registration.scope).href);
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      for (const url of assets) {
        const response = await fetch(url, {
          cache: "reload",
          redirect: "error",
        });
        if (
          !response.ok ||
          (url === self.registration.scope &&
            (await response.clone().text()).includes('id="private-status"'))
        )
          throw Error("Shell unavailable");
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
  url.hash = "";
  if (e.request.method !== "GET") return;
  if (
    url.origin === self.location.origin &&
    [
      "/",
      "/index.html",
      "/today",
      "/health",
      "/planner",
      "/projects",
      "/money",
      "/settings",
    ].includes(url.pathname)
  )
    url.href = self.registration.scope;
  if (!assets.includes(url.href)) return;
  e.respondWith(
    fetch(e.request).catch(async () =>
      (await caches.open(cacheName)).match(url.href),
    ),
  );
};
