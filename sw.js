/* Safarnama's own files, kept on the phone so it opens without a signal.
   Each atlas has its own worker for its own files; this one never touches them. Change V when any file here changes. */
const V='safarnama-v34';
const FILES=['./','index.html','app.css','guard.js','seal.js','tests.js','prefs.js','safe.js','account.js','settings.js','atlas.js','share.js','adventures.js','ui.js','look.js','tongue.js','words/hi.json','words/mr.json','words/kn.json','home.js','place.js','quest.js','rooms.js','glide.js','ask.js','passport.js','keep.js','pairs.js','album.js','mind.js','pick.js','sense.js','facts.js','maps.js','near.js','mine.js','trips.js','finds.js','skye.js','abroad.js','start.js','diary.js','page.js','vetted.js','vetted.json','swap.json','today.js','more.js','mate.js','lock.js','checked.json','adventures/','adventures/boot.js','adventures/edge.css','adventures/room.css','adventures/room.js','adventures/list.json','adventures/guides.json','vendor/leaflet.js','vendor/leaflet.css','vendor/firebase-12.14.0.js','check.html','check.js','manifest.webmanifest','icons/logo.svg','icons/sunrise-192.png','icons/sunrise-180.png','icons/tab.svg',
  'fonts/eczar-latin-wght-normal.woff2','fonts/eczar-devanagari-wght-normal.woff2','fonts/hanken-grotesk-latin-wght-normal.woff2'];
const fill=()=>caches.open(V).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'}))));
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
/* the page asks for this when the copy has been cleared from outside */
self.addEventListener('message',e=>{if(e.data&&e.data.fill)e.waitUntil(fill().catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('safarnama-v')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* the atlases' own place lists, which Today, Explore and Mine read: the saved copy at once, a newer one fetched behind it */
const DATA='safarnama-data',isData=p=>/^\/india-travel-atlas\/data\//.test(p)||/^\/great-atlas\/(summits|geo|in-states|guide|safety)\.json$/.test(p)||p==='/summit-atlas/data/summits-data.json';
/* mountain photos come from Summits, on this same address: keep the last couple of hundred */
const PICS='safarnama-pics',isPic=p=>p.startsWith('/summit-atlas/ph/')||/^\/safarnama\/pics\/[\w-]+\.jpg$/.test(p);
/* photos you asked to keep (Settings, Offline). With no signal, another size of the same photo will do */
const KEEP='safarnama-keep',stem=u=>decodeURIComponent(u).replace(/^https:\/\/[a-z]+\.wikimedia\.org\/wikipedia\/([a-z-]+)\/(thumb\/)?([0-9a-f]\/[0-9a-f]{2}\/[^/]+).*$/,'$1/$3').replace('/ph/s/','/ph/');
async function kept(r,get){const c=await caches.open(KEEP),hit=await c.match(r.url);if(hit)return hit;try{return await get()}catch(e){const s=stem(r.url),k=(await c.keys()).find(k=>stem(k.url)===s);if(k)return c.match(k);throw e}}
/* newest first when there is a signal, the saved copy when there is none or it is slow */
self.addEventListener('fetch',e=>{const r=e.request;const u=new URL(r.url);if(r.method!=='GET'||u.pathname.endsWith('/version.json'))return;if(u.hostname==='upload.wikimedia.org'){e.respondWith(kept(r,()=>fetch(r)));return}if(u.origin!==location.origin)return;
  if(isPic(u.pathname)){e.respondWith(kept(r,async()=>{const c=await caches.open(PICS),hit=await c.match(r);if(hit)return hit;const x=await fetch(r);if(x.ok){await c.put(r,x.clone());const k=await c.keys();for(const o of k.slice(0,Math.max(0,k.length-200)))c.delete(o)}return x}));return}
  if(isData(u.pathname)){e.respondWith((async()=>{const c=await caches.open(DATA),hit=await c.match(r),net=fetch(r,{cache:'no-cache'}).then(async x=>{if(x.ok)await c.put(r,x.clone());return x});if(!hit)return net;e.waitUntil(net.catch(()=>{}));return hit})());return}
  e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    if(!hit)return net;
    return Promise.race([net,new Promise(ok=>setTimeout(ok,2500,null))]).then(x=>x||hit).catch(()=>hit)})())});
