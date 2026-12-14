const version = "partyverse-shell-v4";
const staticAsset = (url) =>
  url.origin === self.location.origin &&
  url.pathname.startsWith("/_next/static/");
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(["/", "/icon.svg", "/manifest.webmanifest"]),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      for (const key of keys)
        if (/^partyverse-shell-v[23]$/.test(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (!Array.isArray(event.data?.assets)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      const assets = [...new Set(event.data.assets)].filter((x) =>
        staticAsset(new URL(x)),
      );
      await Promise.all(
        assets.map(async (x) => {
          if (!(await cache.match(x))) await cache.add(x);
        }),
      );
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate" && url.pathname === "/") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(version);
        try {
          const response = await fetch(req);
          if (
            !url.search &&
            response.ok &&
            response.headers.get("content-type")?.includes("text/html")
          )
            await cache.put("/", response.clone());
          return response;
        } catch {
          return cache.match("/");
        }
      })(),
    );
  } else if (
    staticAsset(url) ||
    ["/icon.svg", "/manifest.webmanifest"].includes(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(version);
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) await cache.put(req, res.clone());
        return res;
      })(),
    );
  }
});
