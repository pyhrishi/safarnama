/* Safarnama's own files, kept on the phone so it opens without a signal.
   Each atlas has its own worker for its own files; this one never touches them. Change V when any file here changes. */
const V='safarnama-v17';
const FILES=['./','index.html','app.css','tests.js','atlas.js','share.js','adventures.js','ui.js','home.js','place.js','quest.js','rooms.js','glide.js','adventures/','adventures/edge.css','adventures/room.css','adventures/room.js','adventures/list.json','adventures/guides.json','vendor/leaflet.js','vendor/leaflet.css','vendor/firebase-app-compat-10.12.2.js','vendor/firebase-auth-compat-10.12.2.js','vendor/firebase-firestore-compat-10.12.2.js','check.html','check.js','manifest.webmanifest','icons/icon-192.png','icons/apple-touch-icon.png',
  'fonts/eczar-latin-wght-normal.woff2','fonts/eczar-devanagari-wght-normal.woff2','fonts/hanken-grotesk-latin-wght-normal.woff2'];
const fill=()=>caches.open(V).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'}))));
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
/* the page asks for this when the copy has been cleared from outside */
self.addEventListener('message',e=>{if(e.data&&e.data.fill)e.waitUntil(fill().catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('safarnama-v')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* the atlases' own place lists, which Today, Explore and Mine read: the saved copy at once, a newer one fetched behind it */
const DATA='safarnama-data',isData=p=>/^\/india-travel-atlas\/data\//.test(p)||p==='/great-atlas/summits.json'||p==='/summit-atlas/data/summits-data.json';
/* mountain photos come from Summits, on this same address: keep the last couple of hundred */
const PICS='safarnama-pics',isPic=p=>p.startsWith('/summit-atlas/ph/');
/* newest first when there is a signal, the saved copy when there is none or it is slow */
self.addEventListener('fetch',e=>{const r=e.request;const u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  if(isPic(u.pathname)){e.respondWith((async()=>{const c=await caches.open(PICS),hit=await c.match(r);if(hit)return hit;const x=await fetch(r);if(x.ok){await c.put(r,x.clone());const k=await c.keys();for(const o of k.slice(0,Math.max(0,k.length-200)))c.delete(o)}return x})());return}
  if(isData(u.pathname)){e.respondWith((async()=>{const c=await caches.open(DATA),hit=await c.match(r),net=fetch(r,{cache:'no-cache'}).then(async x=>{if(x.ok)await c.put(r,x.clone());return x});if(!hit)return net;e.waitUntil(net.catch(()=>{}));return hit})());return}
  e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    if(!hit)return net;
    return Promise.race([net,new Promise(ok=>setTimeout(ok,2500,null))]).then(x=>x||hit).catch(()=>hit)})())});
