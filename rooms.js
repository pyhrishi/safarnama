/* The full atlases, opened as rooms. Each is its own live site on this address, unchanged: it keeps its own code, offline copy
   and saved data, and shares one sign-in. Here it slides in like any other page, and its colour runs up under the clock. */
(function(){
'use strict';
const S=window.SAFAR,U=window.UI,V=window.VIEWS,A=window.ATLAS,$=id=>document.getElementById(id);
const ROOMS={
  world:{name:'The Great Atlas',path:'/great-atlas/',copy:/^app-atlas-/},
  india:{name:'India Travel Atlas',path:'/india-travel-atlas/',copy:/^ita-(?!photos|img)/},
  near:{name:'Radius',path:'/radius/',copy:/^radius-v/},
  peaks:{name:'Summits',path:'/summit-atlas/',copy:/^summit-shell/},
  edge:{name:'Adventures',path:new URL('adventures/',location.href).pathname,own:true},     // part of Safarnama, not another site
  test:{name:'Phone test',path:new URL('check.html',location.href).pathname}
};
const ALLOW='geolocation; camera; microphone; accelerometer; gyroscope; magnetometer; fullscreen; web-share; clipboard-write; autoplay; screen-wake-lock';
const KEEP=2,GIVE_UP=20000;          // atlases kept open at once: the maps are heavy, and a phone has limited memory
const live=new Map(),wrap=$('room');  // room id -> {frame, ready, t0, timer, held}
let now=null,was=null;
const PING='safarnama:ping',ping=String(Date.now());try{localStorage.setItem(PING,ping)}catch(e){}
function note(id,patch){const R=S.rooms();R.r=R.r||{};R.r[id]=Object.assign({},R.r[id],patch);S.write('safarnama:rooms',R)}
if(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches){const R=S.rooms();if(!R.icon){R.icon=true;S.write('safarnama:rooms',R)}}

/* one of Safarnama's own rooms: '#year' shows a page of it, '!log/mount-2' opens one job in it */
function make(id,url){const R=ROOMS[id],L={frame:document.createElement('iframe'),ready:false,held:true,t0:performance.now(),timer:0};L.frame.title=R.name;L.frame.dataset.room=id;L.frame.allow=ALLOW;L.frame.setAttribute('allowfullscreen','');L.frame.addEventListener('load',()=>settle(id));live.set(id,L);
  const start=()=>{if(live.get(id)!==L)return;L.held=false;L.t0=performance.now();L.frame.src=url||R.path;$('frames').append(L.frame);L.timer=setInterval(()=>settle(id),R.own?60:200)};
  if(id==='test'||R.own)start();else Promise.race([SHARE.ahead(id),new Promise(ok=>setTimeout(ok,4500))]).then(start,start);return L}
const warm=id=>{if(live.has(id))return;const L=make(id);L.frame.classList.add('off');L.frame.inert=true};
const mind=()=>{const L=live.get(now);try{return L&&ROOMS[now].own&&L.frame.contentWindow.EDGEROOM||null}catch(e){return null}};
function run(){const L=live.get(now),R=mind();if(!R||!L.cmd)return;const c=L.cmd;L.cmd='';const from=getComputedStyle(wrap.below||document.documentElement),to=[L.frame.contentDocument.documentElement,wrap];
  for(const k of['--bg','--deep','--raise','--line','--mute'])for(const e of to)e.style.setProperty(k,from.getPropertyValue(k));
  if(c[0]==='#')R.show(c.slice(1));else{const[k,i]=c.slice(1).split('/');R.do(k,i,L.stay)}}
function open(id,url){
  const R=ROOMS[id];if(!R)return;if(now&&now!==id)last(now);U.popOver();
  let L=live.get(id);
  if(R.own){L=L||make(id);L.cmd=url||'#today';L.stay=now===id;url=''}
  if(url&&L){                                     // already open: a #link moves it on the spot, anything else reloads it
    if(url[0]==='#'&&L.ready){try{const w=L.frame.contentWindow;if(w.location.hash===url)w.history.replaceState(null,'',w.location.pathname+w.location.search);w.location.hash=url}catch(e){drop(id);L=null}}
    else{drop(id);L=null}}
  if(url&&!/^\//.test(url))url=R.path+url;
  if(!L)L=make(id,url);else{live.delete(id);live.set(id,L)}
  const first=!now;now=id;$('roomT').textContent=R.own?'':R.name;$('rEdge').hidden=!R.own;
  for(const[k,x]of live){x.frame.classList.toggle('off',k!==id);x.frame.inert=k!==id}
  if(first){was=document.activeElement;wrap.hidden=false;const b=U.stack.length?U.stack[U.stack.length-1].el:document.querySelector('.view:not([hidden])');wrap.below=b;b.inert=true;if(R.own)run();else for(const k of['--bg','--deep','--raise','--line','--mute'])wrap.style.removeProperty(k);$('tabs').inert=true;
    if(!U.calm()){wrap.classList.add('away');wrap.getBoundingClientRect();wrap.classList.add('go');b.classList.add('go');requestAnimationFrame(()=>{wrap.classList.remove('away');b.classList.add('under')})}else wrap.classList.remove('away');
    $('leave').focus({preventScroll:true})}
  run();const apps=[...live.keys()].filter(k=>k!=='test'&&k!==id&&!ROOMS[k].own);while(apps.length>KEEP-1)drop(apps.shift());
  wait(id);colour()}
function leave(sure){if(!now)return;if(sure!==true){const m=mind();if(m&&m.back())return;if(!now)return}last(now);U.popOver();now=null;const b=wrap.below;b.inert=false;if(!U.stack.length)$('tabs').inert=false;b.classList.remove('under');wrap.classList.add('go','away');for(const x of live.values())x.frame.inert=true;
  setTimeout(()=>{if(now)return;wrap.classList.remove('go');b.classList.remove('go');for(const x of live.values())x.frame.classList.add('off')},U.calm()?0:340);if(was&&was.isConnected)was.focus({preventScroll:true});V.again()}
function drop(id){const L=live.get(id);if(!L)return;clearInterval(L.timer);L.frame.remove();live.delete(id)}
const docOf=L=>{try{const d=L.frame.contentDocument;return d&&d.location.href!=='about:blank'?d:null}catch(e){return null}};
function settle(id){const L=live.get(id);if(!L)return;const d=docOf(L);if(d&&d.readyState!=='loading'&&d.body)links(d);if(L.ready)return;const ms=performance.now()-L.t0;let ok=false;
  try{ok=ROOMS[id].own?!!L.frame.contentWindow.EDGEROOM:!!(d&&d.readyState!=='loading'&&d.body&&d.body.innerText.trim().length>30)}catch(e){}
  if(ok){L.ready=true;clearInterval(L.timer);if(id===now)run();if(id!=='test'&&!ROOMS[id].own){let shared=null;try{shared=L.frame.contentWindow.localStorage.getItem(PING)===ping}catch(e){shared=false}const p={ok:true,ms:Math.round(ms),shared};if(!navigator.onLine)p.off=true;note(id,p);setTimeout(heal,5000)}wait(id);colour()}
  else if(ms>GIVE_UP){clearInterval(L.timer);L.failed=true;if(id!=='test'&&!ROOMS[id].own)note(id,navigator.onLine?{ok:false}:{off:false});wait(id)}}
function wait(id){if(id!==now)return;const L=live.get(id),w=$('wait'),R=ROOMS[id];if(L&&L.ready){w.classList.add('gone');return}w.classList.remove('gone');
  w.innerHTML=L&&L.failed?`<h2>${R.name} did not open</h2><p>${navigator.onLine?'It took longer than 20 seconds.':'There is no signal, and it has not been opened on this phone before.'}</p><div class="btns"><button class="btn" data-again>Try again</button><a class="btn quiet" href="${R.path}" target="_blank" rel="noopener">Open it on its own</a></div>`:R.own?U.spin:`<h2>${R.name}</h2>${U.spin}`}

/* links between atlases open the matching room, not a browser window */
const linked=new WeakSet();
function links(d){if(linked.has(d))return;linked.add(d);d.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;let u;try{u=new URL(a.href,d.location.href)}catch(x){return}if(u.origin!==location.origin)return;
  const id=Object.keys(ROOMS).find(k=>k!=='test'&&u.pathname.startsWith(ROOMS[k].path));if(!id||id===now)return;e.preventDefault();e.stopPropagation();open(id,u.pathname+u.search+u.hash)},true)}

/* the bar above a room and the strip below it take the room's own colours, so there is no seam */
function at(d,y){let c='';try{let el=d.elementFromPoint(d.documentElement.clientWidth/2,y);for(;el;el=el.parentElement){const b=d.defaultView.getComputedStyle(el).backgroundColor;if(b&&!/^(transparent|rgba\(.*, ?0(\.\d+)?\))$/.test(b)){c=b;break}}}catch(e){}return c}
function colour(){if(!now)return;const L=live.get(now),d=L&&L.ready&&docOf(L);if(!d)return;const t=at(d,3),f=at(d,d.documentElement.clientHeight-2);wrap.style.setProperty('--foot',f||'');const m=/(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(t),lum=m?(.3*m[1]+.59*m[2]+.11*m[3])/255:0;
  /* the phone's clock is white, so a pale room gets a darker cap of its own colour */
  wrap.style.setProperty('--cap',m&&lum>.45?`rgb(${m.slice(1,4).map(v=>Math.round(v*.16+8)).join()})`:t||'')}

setInterval(()=>{if(!now||document.hidden)return;colour();if(now==='test'||ROOMS[now].own)return;SHARE.look(now,true);const L=live.get(now);if(!L||!L.ready)return;
  try{const f=L.frame.contentWindow.firebase,u=f&&f.apps&&f.apps.length&&f.auth().currentUser,who=u?(u.email||u.uid):'';if(who&&((S.rooms().r||{})[now]||{}).who!==who)note(now,{who})}catch(e){}},2000);
/* a last look at a room as you leave it, so a mark made a moment ago is not missed */
function last(id){if(id!=='test'&&!ROOMS[id].own)SHARE.look(id,true,true).then(()=>SHARE.soon())}
addEventListener('storage',()=>{if(now&&now!=='test'&&!ROOMS[now].own)SHARE.look(now,true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&now)last(now)});

/* When Radius installs or updates, its worker clears every offline copy on this address, not only its own. So after a room
   opens, look for copies that have gone missing and have them made again: ours, and those of the rooms not on screen. */
let healing=false;
async function heal(){if(healing||!navigator.onLine||!('serviceWorker'in navigator)||!window.caches)return;healing=true;try{const keys=await caches.keys(),mine=await navigator.serviceWorker.getRegistration('./');
    if(mine&&mine.active&&!keys.some(k=>/^safarnama-v/.test(k)))mine.active.postMessage({fill:1});if(!keys.includes('safarnama-data'))for(const u of A.FILES)fetch(u).catch(()=>{});
    for(const[id,R]of Object.entries(ROOMS)){if(!R.copy||id===now||keys.some(k=>R.copy.test(k)))continue;const g=await navigator.serviceWorker.getRegistration(R.path);if(!g||!g.active||g.installing||new URL(g.scope).pathname!==R.path)continue;
      drop(id);await g.unregister();await navigator.serviceWorker.register(R.path+'sw.js',{scope:R.path,updateViaCache:'none'})}}catch(e){}finally{healing=false}}

document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){U.shut();open(g.dataset.go,g.dataset.link||undefined);return}
  const t=e.target.closest('[data-tab]');if(t){U.popAll();V.show(t.dataset.tab);return}
  if(e.target.closest('#leave')){leave();return}if(e.target.closest('[data-again]')){const id=now,c=(live.get(id)||{}).cmd;drop(id);open(id,c)}});
/* swipe from the left edge steps back in Safarnama's own rooms too; other atlases keep that edge for their maps */
{const e=$('rEdge');let x0=0,t0=0,on=false,far=false;e.addEventListener('touchstart',v=>{v.preventDefault();const m=mind();x0=v.touches[0].clientX;t0=Date.now();on=true;far=!(m&&m.deep());wrap.classList.remove('go');wrap.below.classList.remove('go')},{passive:false});
  e.addEventListener('touchmove',v=>{if(!on||!far)return;const d=Math.max(0,v.touches[0].clientX-x0);wrap.style.transform=`translateX(${d}px)`;wrap.below.style.transform=`translateX(${-22+22*d/innerWidth}%)`},{passive:true});
  const end=v=>{if(!on)return;on=false;const d=v.changedTouches[0].clientX-x0,go=d>innerWidth*.33||d>30&&d/(Date.now()-t0)>.5;wrap.classList.add('go');wrap.style.transform=wrap.below.style.transform='';if(go)leave()};e.addEventListener('touchend',end);e.addEventListener('touchcancel',end)}
window.SHELL={open,leave,warm,title:t=>{if(now&&ROOMS[now].own)$('roomT').textContent=t},goTab:t=>{leave(true);U.popAll();V.show(t)},now:()=>now,live:id=>live.has(id)&&!live.get(id).held,close(id){if(id===now||!live.has(id))return false;drop(id);return true}};
const want=location.hash.slice(1);V.show(['today','explore','near','outdoors','mine'].includes(want)?want:'today');if(want!=='near'&&ROOMS[want])open(want);
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>setTimeout(heal,3000)).catch(()=>{});
})();
