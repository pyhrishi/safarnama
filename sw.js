/* Safarnama's own files, kept on the phone so it opens without a signal.
   Each atlas has its own worker for its own files; this one never touches them. Change V when any file here changes. */
const V='safarnama-v1';
const FILES=['./','index.html','app.css','tests.js','shell.js','check.html','check.js','manifest.webmanifest','icons/icon-192.png','icons/apple-touch-icon.png',
  'fonts/khand-latin-600-normal.woff2','fonts/khand-devanagari-600-normal.woff2','fonts/mukta-latin-400-normal.woff2','fonts/mukta-latin-600-normal.woff2'];
const fill=()=>caches.open(V).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'}))));
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
/* the page asks for this when the copy has been cleared from outside */
self.addEventListener('message',e=>{if(e.data&&e.data.fill)e.waitUntil(fill().catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('safarnama-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* newest first when there is a signal, the saved copy when there is none or it is slow */
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x});
    if(!hit)return net;
    return Promise.race([net,new Promise(ok=>setTimeout(ok,2500,null))]).then(x=>x||hit).catch(()=>hit)})())});
