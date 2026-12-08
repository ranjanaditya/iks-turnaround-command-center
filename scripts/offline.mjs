import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const assets = (await readdir("dist/assets"))
  .sort()
  .map((p) => "./assets/" + p);
const html = await readFile("dist/index.html", "utf8");
const version = createHash("sha256")
  .update(html + assets.join())
  .digest("hex")
  .slice(0, 12);
await writeFile(
  "dist/sw.js",
  `const prefix = "iks-turnaround-";
const cacheName = prefix + "${version}";
const files = ${JSON.stringify(["./index.html", ...assets])};
const root = new URL(self.registration.scope);
const index = new URL("./index.html", root).href;
const assetPath = new URL("./assets/", root).pathname;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(file => new Request(new URL(file, root), {cache: "reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // An open rehearsal may still need lazy-loaded chunks from the previous build.
    const older = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
    await Promise.all(older.slice(0, -1).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== root.origin) return;
  if (request.mode === "navigate" && (url.pathname === root.pathname || url.pathname === new URL(index).pathname)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, {cache: "no-cache"});
        if (response.status < 500) return response;
        return (await caches.match(index, {cacheName, ignoreVary: true})) || response;
      } catch (error) {
        const saved = await caches.match(index, {cacheName, ignoreVary: true});
        if (saved) return saved;
        throw error;
      }
    })());
  } else if (url.pathname.startsWith(assetPath)) {
    event.respondWith((async () =>
      (await caches.match(request, {ignoreVary: true})) || fetch(request))());
  }
});
`,
);
