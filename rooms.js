/* The full atlases, opened as rooms. Each is its own live site on this address, unchanged: it keeps its own code, offline copy
   and saved data, and shares one sign-in. Here it fills the whole phone, with no bar of ours above or below it: a slide from the
   left edge goes back, a step at a time (glide.js has the finger; this file knows what a step back is in each atlas). */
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
/* each atlas may ask only for what it uses */
const ALLOW={world:'geolocation; camera; fullscreen; web-share; clipboard-write',india:'geolocation; camera; fullscreen; web-share; clipboard-write; autoplay',near:'geolocation; fullscreen; web-share; clipboard-write',peaks:'geolocation; camera; accelerometer; gyroscope; magnetometer; fullscreen; web-share; clipboard-write; screen-wake-lock',edge:'geolocation; camera; microphone; fullscreen; web-share; clipboard-write; screen-wake-lock',test:'geolocation; camera; accelerometer; gyroscope; magnetometer; fullscreen; web-share'};
const KEEP=2,GIVE_UP=20000;          // atlases kept open at once: the maps are heavy, and a phone has limited memory
const live=new Map(),wrap=$('room');  // room id -> {frame, ready, t0, timer, held}
let now=null,was=null;
const PING='safarnama:ping',ping=String(Date.now());try{localStorage.setItem(PING,ping)}catch(e){}
function note(id,patch){const R=S.rooms();R.r=R.r||{};R.r[id]=Object.assign({},R.r[id],patch);S.write('safarnama:rooms',R)}
if(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches){const R=S.rooms();if(!R.icon){R.icon=true;S.write('safarnama:rooms',R)}}

/* one of Safarnama's own rooms: '#year' shows a page of it, '!log/mount-2' opens one job in it */
function make(id,url){const R=ROOMS[id],L={frame:document.createElement('iframe'),ready:false,held:true,t0:performance.now(),timer:0};L.frame.title=R.name;L.frame.dataset.room=id;L.frame.allow=ALLOW[id]||'';L.frame.setAttribute('allowfullscreen','');if(id==='edge')L.frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads');L.frame.addEventListener('load',()=>settle(id));live.set(id,L);
  const start=()=>{if(live.get(id)!==L)return;L.held=false;L.t0=performance.now();L.frame.src=url||R.path;$('frames').append(L.frame);L.timer=setInterval(()=>settle(id),R.own?60:200)};
  if(id==='test'||R.own)start();else Promise.race([SHARE.ahead(id),new Promise(ok=>setTimeout(ok,4500))]).then(start,start);return L}
const warm=id=>{if(live.has(id))return;const L=make(id);L.frame.classList.add('off');L.frame.inert=true};
const mind=()=>{const L=live.get(now);try{return L&&ROOMS[now].own&&L.frame.contentWindow.EDGEROOM||null}catch(e){return null}};
function run(){const L=live.get(now),R=mind();if(!R||!L.cmd)return;const c=L.cmd;L.cmd='';L.last=c;const from=getComputedStyle(wrap.below||document.documentElement),to=[L.frame.contentDocument.documentElement,wrap];
  for(const k of['--bg','--deep','--raise','--line','--mute'])for(const e of to)e.style.setProperty(k,from.getPropertyValue(k));fit(now);
  if(c[0]==='#')R.show(c.slice(1));else{const[k,i]=c.slice(1).split('/');R.do(k,i,L.stay)}}
function open(id,url){
  const R=ROOMS[id];if(!R)return;if(now&&now!==id)last(now);U.popOver();
  let L=live.get(id);
  if(R.own){L=L||make(id);L.cmd=url||'#today';L.stay=now===id;url=''}
  if(url&&L){                                     // already open: a #link moves it on the spot, anything else reloads it
    if(url[0]==='#'&&L.ready){try{const w=L.frame.contentWindow;if(w.location.hash===url)w.history.replaceState(null,'',w.location.pathname+w.location.search);w.location.hash=url}catch(e){drop(id);L=null}}
    else{drop(id);L=null}}
  if(url&&!/^\//.test(url))url=R.path+url;
  if(!L)L=make(id,url);else{live.delete(id);live.set(id,L)}L.linked=!!url;L.base=null;
  const first=!now;now=id;L.kin=U.kin&&U.kin.k==='data-go'?U.kin:first?null:L.kin||null;U.kin=null;$('roomT').textContent=R.own?'':R.name;$('eR').hidden=!(L.kin&&L.kin.list[L.kin.i+1]);
  for(const[k,x]of live){x.frame.classList.toggle('off',k!==id);x.frame.inert=k!==id}
  if(first){was=document.activeElement;wrap.hidden=false;const b=U.stack.length?U.stack[U.stack.length-1].el:document.querySelector('.view:not([hidden])');wrap.below=b;b.inert=true;if(R.own)run();else for(const k of['--bg','--deep','--raise','--line','--mute'])wrap.style.removeProperty(k);$('tabs').inert=true;
    if(!U.calm()){wrap.classList.add('away');wrap.getBoundingClientRect();wrap.classList.add('go');b.classList.add('go');requestAnimationFrame(()=>{wrap.classList.remove('away');b.classList.add('under');U.cover(b,true)})}else wrap.classList.remove('away');
    wrap.focus({preventScroll:true});U.tell(`${R.name} is open. The first button goes back to Safarnama`);if(U.onroom)U.onroom(id)}
  run();const apps=[...live.keys()].filter(k=>k!=='test'&&k!==id&&!ROOMS[k].own);while(apps.length>KEEP-1)drop(apps.shift());
  wait(id);colour()}
function leave(sure){if(!now)return;if(sure!==true){const m=mind();if(m){if(m.back())return}else{const f=step();if(f){f();return}}if(!now)return}last(now);U.popOver();now=null;const b=wrap.below;U.cover(b,false);b.inert=false;if(!U.stack.length)$('tabs').inert=false;b.classList.add('go');b.classList.remove('under');wrap.classList.add('go','away');wrap.style.transform=b.style.transform='';for(const x of live.values())x.frame.inert=true;
  setTimeout(()=>{if(now)return;for(const e of[wrap,b]){e.classList.remove('go');e.style.removeProperty('--glide')}for(const x of live.values())x.frame.classList.add('off')},U.calm()?0:340);if(was&&was.isConnected)was.focus({preventScroll:true});if(U.onpop)U.onpop();V.again()}
function drop(id){const L=live.get(id);if(!L)return;clearInterval(L.timer);L.frame.remove();live.delete(id)}
const docOf=L=>{try{const d=L.frame.contentDocument;return d&&d.location.href!=='about:blank'?d:null}catch(e){return null}};
function settle(id){const L=live.get(id);if(!L)return;const d=docOf(L);if(d&&d.readyState!=='loading'&&d.body)links(d);if(L.ready)return;const ms=performance.now()-L.t0;let ok=false;
  try{ok=ROOMS[id].own?!!L.frame.contentWindow.EDGEROOM:!!(d&&d.readyState!=='loading'&&d.body&&d.body.innerText.trim().length>30)}catch(e){}
  if(ok){L.ready=true;clearInterval(L.timer);fit(id);quieten(id,d);if(id===now)run();if(id!=='test'&&!ROOMS[id].own){let shared=null;try{shared=L.frame.contentWindow.localStorage.getItem(PING)===ping}catch(e){shared=false}const p={ok:true,ms:Math.round(ms),shared};if(!navigator.onLine)p.off=true;note(id,p);setTimeout(heal,5000)}wait(id);colour()}
  else if(ms>GIVE_UP){clearInterval(L.timer);L.failed=true;if(id!=='test'&&!ROOMS[id].own)note(id,navigator.onLine?{ok:false}:{off:false});wait(id)}}
function wait(id){if(id!==now)return;const L=live.get(id),w=$('wait'),R=ROOMS[id];if(L&&L.ready){w.classList.add('gone');return}w.classList.remove('gone');
  w.innerHTML=L&&L.failed?`<h2>${R.name} did not open</h2><p>${navigator.onLine?'It took longer than 20 seconds.':'There is no signal, and it has not been opened on this phone before.'}</p><div class="btns"><button class="btn" data-again>Try again</button><a class="btn quiet" href="${R.path}" target="_blank" rel="noopener">Open it on its own</a></div>`:R.own?U.spin:`<h2>${R.name}</h2>${U.spin}`}

/* Escape inside an atlas steps back, as it does everywhere else */
const esc1=d=>d.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!d.querySelector('dialog[open]'))leave()});
/* links between atlases open the matching room, not a browser window */
const linked=new WeakSet();
function links(d){if(linked.has(d))return;linked.add(d);esc1(d);d.addEventListener('click',e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;let u;try{u=new URL(a.href,d.location.href)}catch(x){return}if(u.origin!==location.origin)return;
  const id=Object.keys(ROOMS).find(k=>k!=='test'&&u.pathname.startsWith(ROOMS[k].path));if(!id||id===now)return;e.preventDefault();e.stopPropagation();open(id,u.pathname+u.search+u.hash)},true)}

/* An atlas already leaves room for the clock and the home bar when the phone tells it how much. If this phone does not pass that on
   to a page inside a page, the room is moved clear of the clock instead, and the strips take its own colours. */
const pad=d=>{const i=d.createElement('i');i.style.cssText='position:fixed;visibility:hidden;width:0;height:0;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';d.body.append(i);const c=d.defaultView.getComputedStyle(i),r=[parseFloat(c.paddingTop)||0,parseFloat(c.paddingBottom)||0];i.remove();return r};
function fit(id){const L=live.get(id),d=L&&docOf(L);if(!d||!d.body)return;try{const o=pad(document);
    if(ROOMS[id].own){const n=(parseFloat(getComputedStyle(document.documentElement).fontSize)||17)/17*(PREFS.get('size')||1);d.documentElement.style.setProperty('--t',n+'px');d.documentElement.style.setProperty('--tn',n);d.documentElement.style.setProperty('--sat',o[0]+'px');d.documentElement.style.setProperty('--sab',o[1]+'px');return}
    const blind=o[0]>1&&pad(d)[0]<o[0]-1;L.frame.style.top=blind?o[0]+'px':'';L.frame.style.height=blind?`calc(100% - ${o[0]+Math.max(0,o[1]-10)}px)`:'';L.blind=blind;if(id===now)wrap.classList.toggle('blind',blind)}catch(e){}}
addEventListener('resize',()=>{for(const id of live.keys())fit(id)});
function at(d,y){let c='';try{let el=d.elementFromPoint(d.documentElement.clientWidth/2,y);for(;el;el=el.parentElement){const b=d.defaultView.getComputedStyle(el).backgroundColor;if(b&&!/^(transparent|rgba\(.*, ?0(\.\d+)?\))$/.test(b)){c=b;break}}}catch(e){}return c}
function colour(){if(!now)return;const L=live.get(now),d=L&&L.ready&&docOf(L);wrap.classList.toggle('blind',!!(L&&L.blind));if(!d||!L.blind)return;const t=at(d,3),f=at(d,d.documentElement.clientHeight-2);wrap.style.setProperty('--foot',f||'');const m=/(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(t),lum=m?(.3*m[1]+.59*m[2]+.11*m[3])/255:0;
  /* the phone's clock is white, so a pale room gets a darker cap of its own colour */
  wrap.style.setProperty('--cap',m&&lum>.45?`rgb(${m.slice(1,4).map(v=>Math.round(v*.16+8)).join()})`:t||'')}

/* while you read down an atlas its own menu slides off the screen, and the first touch upwards brings it back */
const FLOAT='transition:transform .32s cubic-bezier(.22,.8,.24,1),width .25s ease,padding .25s!important',GONE='transform:translate(-50%,calc(100% + 60px))!important';
const MENU={world:['.dock',`.dock{${FLOAT}}html.sf-read .dock{${GONE}}`],peaks:['.dock',`.dock{${FLOAT}}html.sf-read .dock{${GONE}}`],near:['.tabs',`.tabs{${FLOAT}}html.sf-read .tabs{${GONE}}`],
  india:['nav','@media(max-width:899px){nav{transition:transform .32s cubic-bezier(.22,.8,.24,1)}html.sf-read{--tabh:0px!important}html.sf-read nav{transform:translateY(120px)}}']};
function quieten(id,d){const m=MENU[id];if(!m||!d||d.sfRead)return;d.sfRead=true;d.addEventListener('pointerdown',()=>{const L=live.get(id);if(L&&L.linked&&L.base==null)L.base=sign(d)},true);const st=d.createElement('style');st.textContent=m[1];d.head.append(st);const root=d.documentElement;
  d.addEventListener('scroll',e=>{const x=e.target===d?d.scrollingElement:e.target;if(!x||x.clientHeight<d.defaultView.innerHeight*.45)return;const y=Math.max(0,Math.min(x.scrollTop,x.scrollHeight-x.clientHeight)),q=y-(x.sfY||0);x.sfY=y;if(!q)return;
    if(q>0!==x.sfA>0)x.sfA=0;x.sfA+=q;const busy=d.activeElement&&d.activeElement.closest&&d.activeElement.closest(m[0])&&/INPUT/.test(d.activeElement.tagName);
    if(x.sfA>36&&y>90&&!busy)root.classList.add('sf-read');else if(x.sfA<-14||y<40||y>x.scrollHeight-x.clientHeight-24)root.classList.remove('sf-read')},{capture:true,passive:true})}

/* one step back inside a room: close what is open on top, then step out of a state or country; nothing left means leave the room */
const seen=e=>!!(e&&!e.hidden&&e.getClientRects().length&&e.ownerDocument.defaultView.getComputedStyle(e).visibility!=='hidden');
const CLOSE='[data-close],[data-act="close"],[aria-label^="Close"],[aria-label^="Exit"],[aria-label^="Back"],.close,.x';
const one=(d,q)=>[...d.querySelectorAll(q)].filter(seen)[0];
function lid(d){const w=d.defaultView,L=[...d.querySelectorAll('dialog[open]')];let e=d.elementFromPoint(w.innerWidth/2,w.innerHeight*.62),t=e&&e.closest('dialog[open]')||L[L.length-1];
  if(!t)for(;e&&e!==d.body;e=e.parentElement){if(w.getComputedStyle(e).position!=='fixed')continue;const r=e.getBoundingClientRect();if(r.width>w.innerWidth*.9&&r.height>w.innerHeight*.45){t=e;break}}
  if(!t)return null;const b=[...t.querySelectorAll(CLOSE)].filter(seen)[0];if(b)return()=>b.click();return t.tagName==='DIALOG'?()=>t.close():null}
const press=b=>b?()=>b.click():null;
const STEP={world:lid,peaks:lid,india:d=>lid(d)||press(one(d,'#bk'))||press(one(d,'#up')),near:d=>press(one(d,'#sheet [data-act="close"]'))||lid(d)||press(one(d,'[data-act="exback"]'))};
/* a room opened at one place goes straight back to the page it came from, unless you wandered further inside it */
const sign=d=>[...d.querySelectorAll('dialog[open]')].map(x=>x.id+((x.querySelector('h1,h2,h3')||{}).textContent||''))+'|'+d.location.hash+'|'+!!d.querySelector('#bk');
function step(){const m=mind();if(m)return m.deep()?()=>leave():null;const L=live.get(now),d=L&&L.ready&&docOf(L);try{if(!d||L.linked&&(L.base==null||sign(d)===L.base))return null;return STEP[now]?STEP[now](d):null}catch(e){return null}}
/* the page behind the glass: what is under a finger that landed on the edge, for a tap or a scroll meant for the atlas */
function behind(x,y){const L=live.get(now),d=L&&L.ready&&docOf(L);if(!d)return null;const r=L.frame.getBoundingClientRect(),el=d.elementFromPoint(x-r.left,y-r.top);let s=el;for(;s&&s!==d.body;s=s.parentElement){const o=d.defaultView.getComputedStyle(s).overflowY;if((o==='auto'||o==='scroll')&&s.scrollHeight>s.clientHeight+2)break}
  return{el,scroller:s&&s!==d.body?s:d.scrollingElement}}

setInterval(()=>{if(!now||document.hidden)return;colour();if(now==='test'||ROOMS[now].own)return;SHARE.look(now,true);const L=live.get(now);if(!L||!L.ready)return;
  try{const f=L.frame.contentWindow.firebase,u=f&&f.apps&&f.apps.length&&f.auth().currentUser,who=u?(u.email||u.uid):'';if(who&&((S.rooms().r||{})[now]||{}).who!==who)note(now,{who})}catch(e){}},2000);
/* a last look at a room as you leave it, so a mark made a moment ago is not missed */
function last(id){if(id!=='test'&&!ROOMS[id].own)SHARE.look(id,true,true).then(()=>SHARE.soon())}
addEventListener('storage',()=>{if(now&&now!=='test'&&!ROOMS[now].own)SHARE.look(now,true)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&now)last(now)});

/* A phone short of room can drop an offline copy (and until December 2026 Radius cleared them all when it updated). So after a room
   opens, look for copies that have gone missing and have them made again: ours, and those of the rooms not on screen. */
let healing=false;
async function heal(){if(healing||!navigator.onLine||!('serviceWorker'in navigator)||!window.caches)return;healing=true;try{const keys=await caches.keys(),mine=await navigator.serviceWorker.getRegistration('./');
    if(mine&&mine.active&&!keys.some(k=>/^safarnama-v/.test(k)))mine.active.postMessage({fill:1});if(!keys.includes('safarnama-data'))for(const u of A.FILES)fetch(u).catch(()=>{});
    for(const[id,R]of Object.entries(ROOMS)){if(!R.copy||id===now||keys.some(k=>R.copy.test(k)))continue;const g=await navigator.serviceWorker.getRegistration(R.path);if(!g||!g.active||g.installing||new URL(g.scope).pathname!==R.path)continue;
      drop(id);await g.unregister();await navigator.serviceWorker.register(R.path+'sw.js',{scope:R.path,updateViaCache:'none'})}}catch(e){}finally{healing=false}}

document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){U.shut();open(g.dataset.go,g.dataset.link||undefined);return}
  const t=e.target.closest('[data-tab]');if(t){U.popAll();V.show(t.dataset.tab);return}
  if(e.target.closest('#leave')){leave();return}if(e.target.closest('[data-again]')){const id=now,c=(live.get(id)||{}).cmd;drop(id);open(id,c)}});
window.SHELL={open,leave,warm,step,behind,fit,wrap,kin:()=>{const L=live.get(now);return L&&L.kin},link:()=>{const L=live.get(now);if(!L||now==='test')return'';if(ROOMS[now].own)return L.last||'';try{return L.frame.contentWindow.location.hash}catch(e){return''}},name:id=>ROOMS[id]&&ROOMS[id].name,title:t=>{if(now&&ROOMS[now].own)$('roomT').textContent=t;const L=live.get('edge'),h=L&&docOf(L)&&docOf(L).getElementById('rTitle');if(h)h.textContent=t},goTab:t=>{leave(true);U.popAll();V.show(t)},now:()=>now,live:id=>live.has(id)&&!live.get(id).held,close(id){if(id===now||!live.has(id))return false;drop(id);return true}};
/* Phones close an app like this behind your back. Come back within the hour and it opens where you were. */
const WAS='safarnama:where',app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
function jot(){if(!app)return;const T=U.stack.filter(L=>L.place).pop(),v=document.getElementById('v-'+V.cur);try{localStorage.setItem(WAS,JSON.stringify({t:Date.now(),tab:V.cur,y:v?v.scrollTop:0,page:T?[T.place.room,T.place.key]:null,room:now&&now!=='test'?[now,window.SHELL.link()]:null}))}catch(e){}}
addEventListener('pagehide',jot);document.addEventListener('visibilitychange',()=>{if(document.hidden)jot()});
/* a link to one place (#p=india:karnataka:1) or to a trip someone shared (#trip=...) */
async function follow(h){try{if(h.startsWith('p=')){const r=decodeURIComponent(h.slice(2)),p=await TRIPS.find(r);if(p)PLACE.open(p,{still:true});else U.say('That place could not be found')}else if(h.startsWith('list='))await TRIPS.compare(h.slice(5));else await TRIPS.shared(h.slice(5));history.replaceState(null,'',location.pathname+location.search)}catch(e){GUARD.miss(e,'a link')}}
/* the shortcuts on an Android icon, and something shared to Safarnama from another app */
if(location.hash==='#ask'){history.replaceState(null,'',location.pathname);setTimeout(()=>ASK.open(),300)}
if(location.hash==='#trip'){history.replaceState(null,'','#mine');setTimeout(async()=>{const T=await TRIPS.all(),t=T.find(t=>t.g===0)||T[0];if(t)TRIPS.open(t);else{MINE.go('trips')}},400)}
{const q=new URLSearchParams(location.search),x=[q.get('title'),q.get('text'),q.get('url')].filter(Boolean).join(' ').trim();if(x){history.replaceState(null,'',location.pathname+'#today');setTimeout(()=>TAKE.open(x),400)}}
const LINK=/^(p|trip|list)=/;addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(LINK.test(h)){U.popAll();follow(h)}});
if(LINK.test(location.hash.slice(1)))setTimeout(()=>follow(location.hash.slice(1)),60);
const TABS=['today','explore','near','outdoors','mine'],want=location.hash.slice(1),old=app&&!want?S.read(WAS,null):null,back=old&&Date.now()-old.t<(PREFS.get('day')?864e5:36e5)?old:null;
V.show(TABS.includes(want)?want:back&&TABS.includes(back.tab)?back.tab:TABS.includes(PREFS.get('tab'))?PREFS.get('tab'):'today');if(want!=='near'&&ROOMS[want])open(want);
if(back){let n=0;const v=document.getElementById('v-'+back.tab),go=setInterval(()=>{if(++n>40||v.scrollTop>4||U.stack.length||now)return clearInterval(go);if(back.y>4&&v.scrollHeight-v.clientHeight>=back.y){v.scrollTop=back.y;clearInterval(go)}},100);
  (async()=>{if(back.page&&back.page[1]){const p=back.page[0]==='edge'?(await ADV.list(),ADV.get(back.page[1])):await A.find(back.page[0],back.page[1]);if(p&&!U.stack.length&&!now)PLACE.open(p,{still:true})}if(back.room&&ROOMS[back.room[0]]&&!now)open(back.room[0],back.room[1]||undefined)})().catch(()=>{})}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>setTimeout(heal,3000)).catch(()=>{});
})();
