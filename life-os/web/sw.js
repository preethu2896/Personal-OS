// Cache only versioned local shell assets, never API calls or personal entries.
const cacheName = "life-today-shell-23";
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
  "./muse-settings.js",
  "./health.js",
  "./nutrition.js",
  "./nutrition.css",
  "./nutrition-core.js",
  "./nutrition-data.js",
  "./training.js",
  "./exercise-demo-map.js",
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
      for(const key of await caches.keys())if(key.startsWith('life-exercise-demos-')&&key!==demoCache)await caches.delete(key);
      await self.clients.claim();
    })(),
  );
const demoCache='life-exercise-demos-af19398-2',demoBudget=32*1024*1024;
let cacheWrites=Promise.resolve();
function cacheDemo(request,response){const copy=response.clone();const task=cacheWrites.then(async()=>{
 const cache=await caches.open(demoCache),indexUrl=new URL('/__life_demo_cache_index__',self.location.origin).href,old=await cache.match(indexUrl),index=old?await old.json():[];
 const bytes=(await copy.clone().arrayBuffer()).byteLength;if(bytes>demoBudget)return;
 const entries=index.filter(x=>x.url!==request.url);let used=entries.reduce((sum,x)=>sum+x.bytes,0);
 while(used+bytes>demoBudget&&entries.length){const evicted=entries.shift();used-=evicted.bytes;await cache.delete(evicted.url)}
 await cache.put(request,copy);entries.push({url:request.url,bytes});await cache.put(indexUrl,Response.json(entries));
 });cacheWrites=task.catch(()=>{});return task}
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  url.hash = "";
  // Provisioning is network-only; never substitute the app shell or cache it.
  if (url.origin === self.location.origin && url.pathname === '/settings/muse-credential-generator') return;
  if (e.request.method !== "GET") return;
  if(url.origin===self.location.origin&&(url.pathname.startsWith('/demos/talktofit-af19398/')||url.pathname==='/exercise-viewer.js'||url.pathname==='/demos/catalog.json')){
    e.respondWith((async()=>{const cache=await caches.open(demoCache),hit=await cache.match(e.request);if(hit)return hit;const response=await fetch(e.request);if(response.ok)e.waitUntil(cacheDemo(e.request,response));return response})());return;
  }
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
