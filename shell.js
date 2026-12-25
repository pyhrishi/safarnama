/* Safarnama shell: five tabs, and the live atlases opened as rooms inside them.
   The atlases are separate sites on the same address (pyhrishi.github.io), so they keep their own code, their own
   offline copy and their own saved data, and share one sign-in. Nothing here changes them. */
(function(){
'use strict';
const S=window.SAFAR,V=window.VIEWS,$=id=>document.getElementById(id);
const ROOMS={
  world:{name:'World',path:'/great-atlas/',copy:/^app-atlas-/},
  india:{name:'India',path:'/india-travel-atlas/',copy:/^ita-(?!photos|img)/},
  near:{name:'Near me',path:'/radius/',copy:/^radius-v/},
  peaks:{name:'Outdoors',path:'/summit-atlas/',copy:/^summit-shell/},
  test:{name:'Phone test',path:new URL('check.html',location.href).pathname}
};
const ALLOW='geolocation; camera; microphone; accelerometer; gyroscope; magnetometer; fullscreen; web-share; clipboard-write; autoplay; screen-wake-lock';
const KEEP=2;                       // atlases kept open at once: the maps are heavy, and a phone has limited memory
const GIVE_UP=20000;
const live=new Map();               // room id -> {frame, ready, t0, timer}
let now=null;                       // the room on screen, or null when one of Safarnama's own pages is
/* tabs: two are rooms themselves; the others are pages, and remember a room opened from them */
const TAB={world:'explore',india:'explore',near:'near',peaks:'outdoors',test:'mine'},ROOT={near:'near',outdoors:'peaks'},PAGES=['today','explore','mine'];
const NAME={today:'Today',explore:'Explore',near:'Near me',outdoors:'Outdoors',mine:'Mine'};
let tab='today';const inside={};

/* ---------- what the phone test records ---------- */
const PING='safarnama:ping',ping=String(Date.now());
try{localStorage.setItem(PING,ping)}catch(e){}
function note(id,patch){const R=S.rooms();R.r=R.r||{};R.r[id]=Object.assign({},R.r[id],patch);S.write('safarnama:rooms',R)}
const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
if(standalone()){const R=S.rooms();if(!R.icon){R.icon=true;S.write('safarnama:rooms',R)}}

/* ---------- the tabs ---------- */
function bar(){document.querySelectorAll('.tab').forEach(b=>{const t=b.dataset.tab,r=!ROOT[t]&&(t===tab?now:live.has(inside[t])&&inside[t]),back=!!(r&&t===tab);
  b.textContent=r&&r!=='test'?ROOMS[r].name:NAME[t];b.classList.toggle('back',back);
  if(back)b.setAttribute('aria-label',`${ROOMS[r].name}. Back to ${NAME[t]}`);else b.removeAttribute('aria-label');
  t===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
function goTab(t){
  if(ROOT[t])return open(ROOT[t]);
  if(t===tab){if(now)inside[t]=null;else return scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(inside[t]&&live.has(inside[t]))return open(inside[t]);
  page(t)}
function page(t){if(now)seen(now);tab=t;now=null;for(const x of live.values()){x.frame.classList.add('off');x.frame.inert=true}
  $('rooms').hidden=false;$('rooms').classList.add('away');$('wait').hidden=true;$('page').hidden=false;$('strip').style.background='';document.title=NAME[t]+' in Safarnama';V.show(t);bar()}

/* ---------- opening a room ---------- */
function open(id,url){
  const R=ROOMS[id];if(!R)return;
  if(now&&now!==id)seen(now);
  let L=live.get(id);
  if(url&&L){                                     // the room is already open: a #link moves it on the spot, anything else reloads it
    if(url[0]==='#'&&L.ready){try{const w=L.frame.contentWindow;if(w.location.hash===url)w.history.replaceState(null,'',w.location.pathname+w.location.search);w.location.hash=url}catch(e){drop(id);L=null}}
    else{drop(id);L=null}}
  if(url&&!/^\//.test(url))url=R.path+url;
  if(!L){
    L={frame:document.createElement('iframe'),ready:false,t0:performance.now(),timer:0};
    L.frame.title=R.name;L.frame.allow=ALLOW;L.frame.setAttribute('allowfullscreen','');
    L.frame.addEventListener('load',()=>settle(id));
    live.set(id,L);L.held=true;
    const start=()=>{if(live.get(id)!==L)return;L.held=false;L.t0=performance.now();L.frame.src=url||R.path;$('rooms').appendChild(L.frame);L.timer=setInterval(()=>settle(id),200)};
    if(id==='test'||!window.SHARE)start();else Promise.race([SHARE.ahead(id),new Promise(ok=>setTimeout(ok,4500))]).then(start,start);
  }else{live.delete(id);live.set(id,L)}   // most recently used goes last
  if(!now)V.leave();
  now=id;tab=TAB[id];if(!ROOT[tab])inside[tab]=id;
  $('page').hidden=true;$('rooms').classList.remove('away');
  for(const[k,x]of live){x.frame.classList.toggle('off',k!==id);x.frame.inert=k!==id}
  document.title=id==='test'?'Phone test':R.name+' in Safarnama';
  const apps=[...live.keys()].filter(k=>k!=='test'&&k!==id);
  while(apps.length>KEEP-1)drop(apps.shift());
  wait(id);foot();bar();
}
function drop(id){const L=live.get(id);if(!L)return;clearInterval(L.timer);L.frame.remove();live.delete(id)}

const docOf=L=>{try{const d=L.frame.contentDocument;return d&&d.location.href!=='about:blank'?d:null}catch(e){return null}};
function settle(id){
  const L=live.get(id);if(!L)return;
  const d=docOf(L);
  if(d&&d.readyState!=='loading'&&d.body)links(d);
  if(L.ready)return;
  const ms=performance.now()-L.t0;
  let ok=false;
  try{ok=!!(d&&d.readyState!=='loading'&&d.body&&d.body.innerText.trim().length>30)}catch(e){}
  if(ok){
    L.ready=true;clearInterval(L.timer);
    if(id!=='test'){
      let shared=null;try{shared=L.frame.contentWindow.localStorage.getItem(PING)===ping}catch(e){shared=false}
      const p={ok:true,ms:Math.round(ms),shared};if(!navigator.onLine)p.off=true;
      note(id,p);setTimeout(heal,5000);
    }
    wait(id);foot();
  }else if(ms>GIVE_UP){
    clearInterval(L.timer);L.failed=true;
    if(id!=='test')note(id,navigator.onLine?{ok:false}:{off:false});
    wait(id);
  }
}
function wait(id){
  if(id!==now)return;
  const L=live.get(id),w=$('wait'),R=ROOMS[id];
  if(!L||L.ready){w.hidden=true;return}
  w.hidden=false;w.className='wait'+(L.failed?'':' busy');
  w.innerHTML=L.failed
    ?`<h2>${R.name} did not open</h2><p>${navigator.onLine?'It took longer than 20 seconds. Try again, or open it outside Safarnama.':'There is no signal, and this room has no offline copy yet. Open it once with a signal first.'}</p><div class="btns"><button class="btn" data-again>Try again</button><a class="btn quiet" href="${R.path}" target="_blank" rel="noopener">Open it on its own</a></div>`
    :`<h2>Opening ${R.name}</h2><span class="kerb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`;
}

/* ---------- links between atlases open the matching room, not a browser window ---------- */
const linked=new WeakSet();
function links(d){
  if(linked.has(d))return;linked.add(d);
  d.addEventListener('click',e=>{
    const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
    let u;try{u=new URL(a.href,d.location.href)}catch(x){return}
    if(u.origin!==location.origin)return;
    const id=Object.keys(ROOMS).find(k=>k!=='test'&&u.pathname.startsWith(ROOMS[k].path));
    if(!id||id===now)return;
    e.preventDefault();e.stopPropagation();open(id,u.pathname+u.search+u.hash);
  },true);
}

/* ---------- the strip under a room, beside the iPhone's home bar, takes the room's own colour ---------- */
function foot(){
  if(!now)return;const L=live.get(now),d=L&&docOf(L),s=$('strip');
  let c='';
  try{let el=d.elementFromPoint(d.documentElement.clientWidth/2,d.documentElement.clientHeight-2);
    for(;el;el=el.parentElement){const b=d.defaultView.getComputedStyle(el).backgroundColor;if(b&&!/^(transparent|rgba\(.*, ?0(\.\d+)?\))$/.test(b)){c=b;break}}}catch(e){}
  s.style.background=c||'';
}

/* a last look at a room as you leave it, so a mark made a moment ago is not missed */
function seen(id){if(id!=='test'&&window.SHARE)SHARE.look(id,true,true).then(()=>SHARE.soon())}
addEventListener('storage',()=>{if(now&&now!=='test'&&window.SHARE)SHARE.look(now,true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&now)seen(now)});

/* ---------- every two seconds: is this room signed in, and has its colour changed? ---------- */
setInterval(()=>{
  if(!now||document.hidden)return;foot();
  if(now==='test')return;
  if(window.SHARE)SHARE.look(now,true);
  const L=live.get(now);if(!L||!L.ready)return;
  try{const f=L.frame.contentWindow.firebase,u=f&&f.apps&&f.apps.length&&f.auth().currentUser,who=u?(u.email||u.uid):'';
    if(who&&((S.rooms().r||{})[now]||{}).who!==who)note(now,{who})}catch(e){}
},2000);

/* ---------- offline copies ----------
   When Radius installs or updates, its worker clears every offline copy on this address, not only its own. So after a room
   opens, look for copies that have gone missing and have them made again: ours, and those of the rooms not on screen. */
let healing=false;
async function heal(){
  if(healing||!navigator.onLine||!('serviceWorker'in navigator)||!window.caches)return;healing=true;
  try{
    const keys=await caches.keys(),mine=await navigator.serviceWorker.getRegistration('./');
    if(mine&&mine.active&&!keys.some(k=>/^safarnama-v/.test(k)))mine.active.postMessage({fill:1});
    if(!keys.includes('safarnama-data'))for(const u of window.ATLAS.FILES)fetch(u).catch(()=>{});
    for(const[id,R]of Object.entries(ROOMS)){
      if(!R.copy||id===now||keys.some(k=>R.copy.test(k)))continue;
      const g=await navigator.serviceWorker.getRegistration(R.path);
      if(!g||!g.active||g.installing||new URL(g.scope).pathname!==R.path)continue;   // never opened yet, or being made right now
      drop(id);await g.unregister();
      await navigator.serviceWorker.register(R.path+'sw.js',{scope:R.path,updateViaCache:'none'});
    }
  }catch(e){}finally{healing=false}
}

document.addEventListener('click',e=>{
  const g=e.target.closest('[data-go]');if(g){open(g.dataset.go,g.dataset.link||undefined);return}
  const t=e.target.closest('[data-tab]');if(t){goTab(t.dataset.tab);return}
  if(e.target.closest('[data-again]')){const id=now;drop(id);open(id)}
});
/* what sharing needs to know: the room on screen, whether a room is open at all, and a way to let go of one that is not on screen */
window.SHELL={open,goTab,now:()=>now,live:id=>live.has(id)&&!live.get(id).held,close(id){if(id===now||!live.has(id))return false;drop(id);bar();return true}};
/* open on Today, or on what the address asks for: #india, #mine and so on */
const first=location.hash.slice(1);if(ROOMS[first])open(first);else if(NAME[first]&&first!=='today')goTab(first);else page('today');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>setTimeout(heal,3000)).catch(()=>{});
})();
