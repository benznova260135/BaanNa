const build="otop-031-02", files=[
 "js/processing.js",
 "js/market.js",
 "js/irrigation.js",
 "js/skills.js",
 "js/items.js",
 "js/wildgrow.js",
 "js/computer.js",
 "assets/banana31.webp",
 "js/tabs.js",
 "assets/stump30.webp",
 "assets/pond30.webp",
 "assets/meadow30.webp","assets/wild30.webp",
 "js/studioArt.js",
 "assets/hero-c.webp",
 "assets/rice-jar.webp",
 "assets/life-pets.webp",
 "assets/life-elder.webp",
 "assets/life-teen.webp",
 "assets/life-young.webp",
 "assets/animals.png",
 "assets/buildings.png",
 "assets/farmer.png",
 "assets/icon-180.png",
 "assets/icon-192.png",
 "assets/icon-512.png",
 "assets/joy.webp",
 "assets/meadow.webp",
 "assets/rooms.png",
 "assets/scratch.webp",
 "assets/views.webp",
 "assets/walking.png",
 "css/game.css",
 "index.html",
 "js/animalMotion.js",
 "js/animals.js",
 "js/barn.js",
 "js/builder.js",
 "js/companion.js",
 "js/controls.js",
 "js/craft.js",
 "js/equipment.js",
 "js/extensions.js",
 "js/farming.js",
 "js/furniture.js",
 "js/garden.js",
 "js/graphics.js",
 "js/harvestFx.js",
 "js/herd.js",
 "js/jar.js", "js/hud.js",
 "js/install.js",
 "js/inventory.js",
 "js/canopy.js","js/main.js",
 "js/motion.js",
 "js/petStride.js",
 "js/pig.js",
 "js/play.js",
 "js/portrait.js",
 "js/resources.js",
 "js/restore.js",
 "js/rooms.js",
 "js/state.js","js/seasons.js",
 "js/terrain.js",
 "js/toolMotion.js",
 "js/wild.js",
 "js/yard.js",
 "manifest.webmanifest"
];
const base=self.registration.scope;
const prefix="baanna:"+base+"@",cacheName=prefix+build;
const urls=files.map(name=>new URL(name,base).href);
const known=new Set(urls);
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);url.search="";url.hash="";
 const key=url.href===base?base+"index.html":url.href;
 if(!known.has(key))return;
 event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(key))||fetch(event.request)));
});

