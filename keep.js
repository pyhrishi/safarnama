/* Offline: what opens without a signal, how much room it takes, and a button to keep your own list and trips on this phone. */
(function(){
'use strict';
const A=window.ATLAS,U=window.UI,S=window.SAFAR,{$,esc,num,ic}=U,BOX='safarnama-keep',KEY='safarnama:keep';
const mb=b=>b>=1e9?(b/1e9).toFixed(1)+' GB':b>=1e6?Math.round(b/1e6)+' MB':b?'under 1 MB':'',mem=()=>S.read(KEY,{});
/* everything you want to go to, and every stop on a trip */
async function mine(){const L=(await A.saves()).filter(x=>x.state==='want'),seen=new Set(L.flatMap(x=>x.rooms.map(r=>r.id+':'+r.key)));for(const t of await A.trips().catch(()=>[]))for(const p of t.places||await Promise.all((t.keys||[]).map(k=>A.find(t.room,k))))if(p&&!seen.has(p.room+':'+p.key)){seen.add(p.room+':'+p.key);L.push(p)}return L}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
/* the lists every tab reads. The very first visit can finish before the offline helper is awake, so anything it missed is asked for again */
async function base(){const c=await caches.open('safarnama-data');await Promise.all(A.FILES.map(async u=>{if(!await c.match(u))await fetch(u)}))}
let job=null;
/* two sizes of photo a place, and the facts of its state; what is no longer on the list goes */
function fill(tell=()=>{}){return job||(job=(async()=>{await base().catch(()=>{});const L=await mine(),c=await caches.open(BOX),want=new Set(),slugs=new Set();let n=0,bad=0;const Q=L.slice();
    const one=async p=>{for(const r of p.rooms||[{id:p.room,key:p.key}])if(r.id==='india')slugs.add(String(r.key).split(':')[0]);
      for(const w of[960,330]){const u=await A.photo(p,w);if(!u)continue;const url=new URL(u,location.href).href;want.add(url);if(await c.match(url))continue;let r=null;for(let i=0;i<4;i++){try{r=await fetch(url,{mode:'cors',credentials:'omit'})}catch(e){r=null}if(r&&r.status===429){await pause(2500*(i+1));continue}break}if(r&&r.ok)await c.put(url,r);else bad++}
      tell(++n,L.length)};
    await Promise.all([0,1,2,3].map(async()=>{while(Q.length&&navigator.onLine)await one(Q.shift())}));if(Q.length)throw new Error('offline');
    for(const s of slugs)await Promise.all(['places','facts'].map(k=>fetch(`/india-travel-atlas/data/${k}/${s}.json`).catch(()=>{bad++})));
    if(!bad)for(const k of await c.keys())if(!want.has(k.url))await c.delete(k);
    S.write(KEY,{on:1,t:Date.now(),n:L.length,bad});return{n:L.length,bad}})().finally(()=>{job=null}))}
async function off(){S.write(KEY,{});await caches.delete(BOX)}
const size=async name=>{let b=0;try{const c=await caches.open(name);for(const r of await c.matchAll())b+=+r.headers.get('content-length')||0}catch(e){}return b};
/* once a day, and after Radius has cleared the shelves, the copy is brought up to date by itself */
async function topup(){const m=mem();if(!navigator.onLine||!window.caches)return;await base().catch(()=>{});if(!m.on)return;const here=(await caches.keys()).includes(BOX);if(!here||Date.now()-m.t>864e5||m.bad)await fill().catch(()=>{})}
setTimeout(topup,15000);

const ROOMS=[['world','The Great Atlas','It can also keep the photos of your list',/^(app-)?atlas-|^photos-|^wiki-/],['india','India Travel Atlas','It can also keep whole states',/^ita-/],['peaks','Summits','It can also keep a trek with its trail map',/^summit-/],['near','Radius','It can also keep an area with its street map',/^radius-/]];
async function open(){const el=U.push('list',`<button class="back" data-back aria-label="Back">${ic('back')}</button><div class="pad top2"><h1>Offline</h1><div id="kIn">${U.spin}</div></div>`,{label:'Offline'}),e=$('#kIn',el);
  const draw=async()=>{const m=mem(),L=await mine(),K=window.caches?await caches.keys():[],est=navigator.storage&&navigator.storage.estimate?await navigator.storage.estimate().catch(()=>({})):{},own=await size(BOX),R=await Promise.all(ROOMS.map(async([id,n,t,re])=>{const k=K.filter(x=>re.test(x));let b=0;for(const x of k)b+=await size(x);return[id,n,t,k.length>0,b]}));if(!el.isConnected)return;
    e.innerHTML=`<p class="line2">Safarnama opens with no signal: the places, your list, the adventures and Ask all work. What needs a signal is photos, the forecast and street maps.</p>
     <div class="know keepb"><h2>Your list and trips</h2><p>${m.on?`${num(m.n)} ${m.n===1?'place is':'places are'} kept with photos and facts${own?`, ${mb(own)}`:''}. ${L.length!==m.n?`Your list has changed since, and catches up once a day.`:'New ones join once a day.'}`:L.length?`Keep the photos and facts of ${num(L.length)} ${L.length===1?'place':'places'} on this phone. About ${mb(Math.max(1e6,L.length*22e4))}, so use Wi-Fi.`:'Save a place or start a trip and you can keep it here.'}</p><p class="soft" id="kSay" role="status">${m.on&&m.bad?`${num(m.bad)} photos did not arrive. They are tried again tomorrow.`:''}</p>${L.length||m.on?`<div class="btns"><button class="btn" data-keepall>${m.on?'Bring up to date':'Keep them'}</button>${m.on?'<button class="btn quiet" data-drop2>Remove</button>':''}</div>`:''}</div>
     <section><h2>The full atlases</h2><p class="none">Each opens without a signal once it has been opened on this phone, and can keep more of its own.</p><ul class="rooms2">${R.map(([id,n,t,on,b])=>`<li><button data-go="${id}"><span><b>${n}</b><span>${on?`Opens offline${b?`, ${mb(b)} here`:''}`:'Not on this phone yet. Open it once'}. ${t}</span></span>${ic('go')}</button></li>`).join('')}</ul></section>
     ${est.usage?`<p class="none sm">Everything from these apps takes ${mb(est.usage)} on this phone.</p>`:''}`};
  await draw();
  el.addEventListener('click',async x=>{const b=x.target.closest('[data-keepall]');if(b){if(!navigator.onLine){U.say('This needs a signal');return}b.disabled=true;const s=$('#kSay',el);s.textContent='Starting';try{const r=await fill((n,t)=>{if(s.isConnected)s.textContent=`${num(n)} of ${num(t)}`});U.say(r.bad?'Kept, but some photos did not arrive':'Kept on this phone')}catch(e){U.say('The signal went. Try again and it carries on from there')}draw()}
    if(x.target.closest('[data-drop2]')){await off();U.say('Removed from this phone');draw()}})}
window.KEEPER={open,fill,topup};
})();
