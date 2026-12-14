import fs from "node:fs";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => fs.statSync("dist/" + x).isFile())
  .map((x) => "./" + x.replaceAll("\\", "/"));
fs.writeFileSync(
  "dist/sw.js",
  `const prefix='kasstay:'+self.registration.scope+':',key=prefix+'${Date.now()}';self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}))));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith(prefix)&&x!==key).map(x=>caches.delete(x)))).then(()=>clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(async c=>await c.match(e.request.mode==='navigate'?'./index.html':e.request,{ignoreVary:true})||fetch(e.request)))})`,
);
