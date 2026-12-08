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
  `const cacheName='iks-turnaround-${version}';const files=${JSON.stringify(["./", "./index.html", ...assets])};
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('iks-turnaround-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.includes('/api/'))return;e.respondWith(caches.open(cacheName).then(async c=>{if(e.request.mode==='navigate')return (await c.match('./index.html',{ignoreVary:true}))||fetch(e.request);return (await c.match(e.request,{ignoreVary:true}))||fetch(e.request)}))});`,
);
