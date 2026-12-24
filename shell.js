/* Safarnama shell: opens the live atlases as rooms inside one app.
   The atlases are separate sites on the same address (pyhrishi.github.io), so they keep their own code, their own
   offline copy and their own saved data, and share one sign-in. Nothing here changes them. */
(function(){
'use strict';
const S=window.SAFAR,$=id=>document.getElementById(id);
const ROOMS={
  world:{name:'World',path:'/great-atlas/',copy:/^app-atlas-/},
  india:{name:'India',path:'/india-travel-atlas/',copy:/^ita-(?!photos|img)/},
  near:{name:'Near me',path:'/radius/',copy:/^radius-v/},
  peaks:{name:'Peaks',path:'/summit-atlas/',copy:/^summit-shell/},
  test:{name:'Phone test',path:new URL('check.html',location.href).pathname}
};
const ALLOW='geolocation; camera; microphone; accelerometer; gyroscope; magnetometer; fullscreen; web-share; clipboard-write; autoplay; screen-wake-lock';
const KEEP=2;                       // atlases kept open at once: the maps are heavy, and a phone has limited memory
const GIVE_UP=20000;
const live=new Map();               // room id -> {frame, ready, t0, timer}
let now=null;

/* ---------- what the phone test records ---------- */
const PING='safarnama:ping',ping=String(Date.now());
try{localStorage.setItem(PING,ping)}catch(e){}
function note(id,patch){const R=S.rooms();R.r=R.r||{};R.r[id]=Object.assign({},R.r[id],patch);S.write('safarnama:rooms',R)}
const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
if(standalone()){const R=S.rooms();if(!R.icon){R.icon=true;S.write('safarnama:rooms',R)}}

function home(){const L=S.list(),n=S.passed(L);$('testN').textContent=`${n} of ${L.length} passed`;$('testK').innerHTML=S.kerb(L)}

/* ---------- opening a room ---------- */
function open(id,url){
  const R=ROOMS[id];if(!R)return;
  if(url&&live.has(id))drop(id);
  let L=live.get(id);
  if(!L){
    L={frame:document.createElement('iframe'),ready:false,t0:performance.now(),timer:0};
    L.frame.title=R.name;L.frame.allow=ALLOW;L.frame.setAttribute('allowfullscreen','');
    L.frame.addEventListener('load',()=>settle(id));
    L.frame.src=url||R.path;
    live.set(id,L);$('rooms').appendChild(L.frame);
    L.timer=setInterval(()=>settle(id),200);
  }else{live.delete(id);live.set(id,L)}   // most recently used goes last
  now=id;
  $('home').hidden=true;$('inside').hidden=false;
  for(const[k,x]of live){x.frame.classList.toggle('off',k!==id);x.frame.inert=k!==id}
  document.querySelectorAll('.tab').forEach(b=>b.dataset.room===id?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  document.title=id==='test'?'Phone test':R.name+' in Safarnama';
  const apps=[...live.keys()].filter(k=>k!=='test'&&k!==id);
  while(apps.length>KEEP-1)drop(apps.shift());
  wait(id);foot();
}
function drop(id){const L=live.get(id);if(!L)return;clearInterval(L.timer);L.frame.remove();live.delete(id)}
function goHome(){now=null;$('inside').hidden=true;$('home').hidden=false;document.title='Safarnama';home();scrollTo(0,0)}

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
const seen=new WeakSet();
function links(d){
  if(seen.has(d))return;seen.add(d);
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

/* ---------- every two seconds: is this room signed in, and has its colour changed? ---------- */
setInterval(()=>{
  if(!now||document.hidden)return;foot();
  if(now==='test')return;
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
    if(mine&&mine.active&&!keys.some(k=>k.startsWith('safarnama-')))mine.active.postMessage({fill:1});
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
  const b=e.target.closest('[data-room]');if(b){open(b.dataset.room);return}
  if(e.target.closest('#goHome')){goHome();return}
  if(e.target.closest('[data-again]')){const id=now;drop(id);open(id)}
});
window.SHELL={open,goHome};
home();
const first=location.hash.slice(1);if(ROOMS[first])open(first);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>setTimeout(heal,3000)).catch(()=>{});
})();
