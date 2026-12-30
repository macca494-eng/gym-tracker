const CACHE="reptrace-gym-8.15.0";
const ASSETS=[
  "./",
  "index.html",
  "manifest.json",
  "anatomy-front.webp",
  "anatomy-back.webp",
  "reptrace-icon-192.png",
  "reptrace-icon-512.png",
  "reptrace-apple-touch-icon.png",
  "anatomy-female-front.webp",
  "anatomy-female-back.webp",
  "athlete-male-front.webp",
  "athlete-male-back.webp",
  "athlete-female-front.webp",
  "athlete-female-back.webp",
  "styles.css?v=gym-8.15.0",
  "flow-local.css?v=gym-8.15.0",
  "flow-wizard.css?v=gym-8.15.0",
  "flow-extras.css?v=gym-8.15.0",
  "anatomy-data.js?v=gym-8.15.0",
  "athlete-data.js?v=gym-8.15.0",
  "anatomy-ui.js?v=gym-8.15.0",
  "grit-consistency.js?v=gym-8.15.0",
  "flow-wizard.js?v=gym-8.15.0",
  "exercise-demo-media.js?v=gym-8.15.0",
  "flow-extras.js?v=gym-8.15.0",
  "app.js?v=gym-8.15.0",
  "gym-local.js?v=gym-8.15.0",
  "gym-install.js?v=gym-8.15.0"
];
self.addEventListener("install", e=>e.waitUntil((async()=>{
  await (await caches.open(CACHE)).addAll(ASSETS.map(u=>new Request(u,{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", e=>e.waitUntil((async()=>{
  for (const name of await caches.keys()) {
    if(name!==CACHE&&(name.startsWith("reptrace-gym-")||name==="reptrace-v8-9"))await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", e=>{
  const r=e.request, u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||r.headers.has("range"))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(r.mode==="navigate"){
      try{const res=await fetch(r,{cache:"no-cache"});if(res.ok)return res;}catch{}
      return (await c.match("index.html"))||Response.error();
    }
    const hit=await c.match(r);
    if(hit)return hit;
    const res=await fetch(r);
    if(res.ok&&res.status===200)await c.put(r,res.clone()).catch(()=>{});
    return res;
  })());
});
