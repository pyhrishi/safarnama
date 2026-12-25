/* The three pages that belong to Safarnama itself: Today, Explore and Mine. They read; they never change an atlas. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS;
const page=document.getElementById('page');
const ROOM={world:'World',india:'India',near:'Near me',peaks:'Outdoors'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('en-IN');
const listed=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'';
const dm=d=>`${d.getDate()} ${A.MON[d.getMonth()]}`,wd=d=>d.toLocaleDateString('en-IN',{weekday:'long'});
const span=w=>w.s.getMonth()===w.e.getMonth()?`${w.s.getDate()} to ${dm(w.e)}`:`${dm(w.s)} to ${dm(w.e)}`;
const $=id=>document.getElementById(id);
const doorsOf=p=>p.rooms||[{id:p.room,key:p.key,link:p.link}];

/* the stone: its cap says which atlas, its number says how far */
/* by road inside India and for anything close; a straight line beyond that */
const byRoad=p=>p.room==='india'||/\bIndia$/.test(p.area||'')||(p.rooms||[]).some(r=>r.id==='india')||A.km(A.from(),p)<900;
const far=p=>p.lat==null?null:byRoad(p)?A.road(A.from(),p):Math.round(A.km(A.from(),p));
function stone(room,p){const d=far(Object.assign({room},p));return`<span class="ms ${room}" aria-hidden="true"><i></i>${d==null?'':`<b>${num(d)}</b><small>km</small>`}</span>`}
const go=(r,cls,html)=>`<button class="${cls}" data-go="${r.id}" data-link="${esc(r.link||'')}">${html}</button>`;
/* places on show, so a tap can find its place again */
let shown=[];const ref=p=>shown.push(p)-1;
const HEART='<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
const heart=(n,on,name)=>`<button class="heart" data-heart="${n}" aria-pressed="${on}" aria-label="Want to go to ${esc(name)}">${HEART}</button>`;
let WANT=new Set(),BEEN=new Set();                  // room:key of everything saved, so rows can show it
async function marks(){WANT=new Set();BEEN=new Set();for(const x of await A.saves())for(const r of x.rooms)(x.state==='been'?BEEN:WANT).add(r.id+':'+r.key)}
const has=(set,p)=>p.rooms.some(r=>set.has(r.id+':'+r.key));
function row(p,sub){const n=ref(p),a=p.rooms[0],been=p.state==='been'||has(BEEN,p),want=!been&&(p.state==='want'||has(WANT,p));
  return`<li class="row"><button class="main" data-place="${n}">${stone(a.id,p)}<span class="tx"><b>${esc(p.name)}</b><span>${esc(p.area)}</span>${sub?`<span class="sub">${sub}</span>`:''}</span></button>${been?(p.state==='been'?'':'<span class="was">Been</span>'):heart(n,want,p.name)}</li>`}
const rolling='<div class="loading" role="status"><span class="kerb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="vh">Working it out</span></div>';

/* where distances start: a plain phone picker inside the sentence */
function origin(id){const h=A.home(),here=A.here(),L=A.CITIES.some(c=>c.name===h.name)?A.CITIES:[h,...A.CITIES];
  return`<label class="from"><span>Distances from</span><b>${here?'where I am now':esc(h.name)}</b><select aria-label="Distances from" id="${id}" data-from><option value="here"${here?' selected':''}>where I am now</option>${L.map(c=>`<option${!here&&c.name===h.name?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label><p class="said" id="${id}Say" role="status"></p>`}
async function setFrom(el){const say=$(el.id+'Say'),v=el.value;
  if(v==='here'){say.textContent='Finding you';try{await A.locate();say.textContent='';again()}catch(e){el.value=A.home().name;say.textContent=e&&e.code===1?`Location is switched off for Safarnama, so distances stay from ${A.home().name}.`:`Your phone did not give a position. Distances stay from ${A.home().name}.`}return}
  const h=A.home(),c=v===h.name?h:A.CITIES.find(x=>x.name===v);if(c){A.setHome(c);again()}}

/* ---------- Today ---------- */
const T={key:'',weekend:null,i:0,now:null,j:0,own:null};
/* what the picks depend on: the hour, where he starts from, and how many places are saved, visited or planned */
const keyNow=()=>{const n=new Date(),f=A.from(),I=S.read('ita-v2',{}),c=o=>Object.keys(o||{}).length;
  return[A.ymd(n),n.getHours(),f.lat.toFixed(2),f.lng.toFixed(2),c(I.want),c(I.been),(I.trips||[]).map(t=>(t.start||'')+(t.stops||[]).length),c(S.read('atlas10k-marks')),c(S.read('summits-marks')),c(S.read('radius:saved')),c(S.read('radius:done')),c(S.read('radius:trips')),(S.read('next',{})||{}).start].join()};
function today(){
  const n=new Date(),w=A.weekend(n);
  page.innerHTML=`<header class="head"><h1>${wd(n)}, ${dm(n)}</h1>${origin('fromT')}</header>
   <section aria-labelledby="hw"><h2 id="hw">${w.len>2?'Long weekend':w.s<=n?'This weekend':n.getDay()===0?'Next weekend':'This weekend'}, ${span(w)}</h2><div id="wk">${rolling}</div></section>
   <section id="nowS" hidden></section><section id="ownS" hidden></section>
   <p class="foot">Drive times are estimates without traffic. Forecast from Open-Meteo.</p>`;
  const k=keyNow();if(k===T.key&&T.weekend){paintWeekend(w);paintNow();paintOwn();return}
  T.key=k;T.weekend=T.now=T.own=null;T.i=T.j=0;const o=A.from(),still=()=>T.key===k;
  marks().then(()=>A.weekendPicks(o,w)).then(L=>{if(!still())return;T.weekend=L;paintWeekend(w)}).catch(()=>{if(!still())return;T.key='';const e=$('wk');if(e)e.innerHTML=`<p class="none">${navigator.onLine?'The India atlas did not load, so there is no pick yet.':'There is no signal and no saved copy yet, so there is no pick.'}</p><button class="btn" data-act="retry">Try again</button>`});
  A.nowPick(o,n).then(r=>{if(still()){T.now=r;paintNow()}}).catch(()=>{});
  A.ownPick(o,n).then(r=>{if(still()){T.own=r;paintOwn()}}).catch(()=>{});
}
const fact=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
function paintWeekend(w){const e=$('wk');if(!e)return;const L=T.weekend;
  if(!L.length){e.innerHTML=`<p class="none">Nothing in the India atlas is a weekend’s drive from ${esc(A.from().name)}. Near me may still have something.</p><button class="btn" data-tab="near">Open Near me</button>`;return}
  const x=L[T.i%L.length],p=x.p;p.rooms=doorsOf(p);const n=ref(p);
  e.innerHTML=`<article class="board"><button class="pic" data-place="${n}" aria-label="About ${esc(p.name)}" hidden></button>
    <button class="who" data-place="${n}">${stone('india',p)}<span><b class="nm">${esc(p.name)}</b><span>${esc(p.area)}</span><span>About ${A.hm(x.h)} by road</span></span></button>
    <p class="why" id="why"></p>
    <dl>${fact('Forecast',esc(x.wx?x.wx.text:!navigator.onLine?'Needs a signal.':w.s-new Date()>14*864e5?'Not out yet.':'Could not be loaded just now.'))}${fact('Season',esc(A.best(p))+(x.off?', so this is not its best time':''))}${fact('Nearby',esc(listed(x.also.map(q=>q.name))))}</dl>
    <div class="btns">${go({id:'india',link:p.link},'btn','Open in India')}${L.length>1?'<button class="btn quiet" data-act="idea">Another idea</button>':''}${heart(n,has(WANT,p),p.name)}</div></article>`;
  const i=T.i;
  A.photo(p,960).then(u=>{const b=e.querySelector('.pic');if(!u||!b||T.i!==i)return;const m=new Image();m.alt='';m.onload=()=>{b.append(m);b.hidden=false;const f=decodeURIComponent(u.replace(/\/\d+px-[^/]+$/,'').split('/').pop());b.insertAdjacentHTML('afterend',`<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener">Photo: Wikimedia Commons</a>`)};m.src=u});
  A.why(p).then(t=>{const q=$('why');if(q&&T.i===i)q.textContent=t});
}
function small(room,p,title,text,btns,sky){p.rooms=doorsOf(p);const n=ref(p);return`<h2>${title}</h2><article class="small"><button class="who" data-place="${n}">${stone(room,p)}<span><b class="nm">${esc(p.name)}</b><span>${text}</span>${sky?`<span id="${sky}"></span>`:''}</span></button><div class="btns">${btns}${p.state==='want'?'':heart(n,has(WANT,p),p.name)}</div></article>`}
function paintNow(){const e=$('nowS'),r=T.now;if(!e)return;e.hidden=!r;if(!r)return;const x=r.list[T.j%r.list.length],p=x.p;
  const text=r.kind==='day'?`${esc(p.area)}. About ${A.hm(x.h)} away, and sunset is at ${A.clock(r.sunset)}. Allow ${esc(({'Half day':'half a day','Full day':'a full day',Evening:'an evening'})[p.time]||p.time.replace(/hrs/,'hours').replace(/hr$/,'hour'))} there.`
    :`${esc(p.area)}. Leave by ${A.clock(x.leave)} to be up there for sunrise at ${A.clock(x.rise)}. Check when the gate opens before you go.`;
  e.innerHTML=small('india',p,r.kind==='day'?'With the light left today':r.tomorrow?'Tomorrow’s sunrise':'This morning’s sunrise',text,go({id:'india',link:p.link},'btn quiet','Open in India')+(r.list.length>1?'<button class="btn quiet" data-act="now">Another idea</button>':''),'sky');
  if(r.kind==='rise'){const j=T.j;A.tomorrowSky(p,r.day).then(t=>{const q=$('sky');if(q&&t&&T.j===j)q.textContent=`Forecast for the day: ${t[0].toLowerCase()+t.slice(1)}.`})}}
const when=d=>d>1?`starts in ${d} days`:d===1?'starts tomorrow':d===0?'starts today':`is on day ${1-d}`;
function paintOwn(){const e=$('ownS'),r=T.own;if(!e)return;e.hidden=!r;if(!r)return;
  if(r.kind==='trip'){const t=r.trip;e.innerHTML=`<h2>Your trip ${when(t.d)}</h2><article class="small"><div class="who"><span class="ms ${t.room}" aria-hidden="true"><i></i>${t.d>0?`<b>${t.d}</b><small>${t.d===1?'day':'days'}</small>`:'<b>Now</b>'}</span><span><b class="nm">${esc(t.name)}</b><span>${dm(A.dOf(t.start))}${t.stops?`, ${t.stops} stop${t.stops===1?'':'s'}`:''}</span></span></div><div class="btns">${go({id:t.room,link:t.link},'btn quiet','Open in '+ROOM[t.room])}</div></article>`;return}
  if(r.kind==='want'){const x=r.item.x,d=r.item.last;e.innerHTML=small(x.room,x,'On your list, in season now',`${esc(x.area)}. ${d?`${A.MON[new Date().getMonth()]} is the last good month for it.`:esc(A.best(x)||'This is a good month for it')+'.'}`,x.rooms.map(q=>go(q,'btn quiet','Open in '+ROOM[q.id])).join('')+'<button class="btn quiet" data-tab="mine">See the list</button>');return}
  const b=r.win,p=r.pick.p;e.innerHTML=small('india',p,`Next long weekend, ${span(b)}`,`${esc(b.names[0])} gives you ${b.len} days${b.leave?` if you take ${wd(b.leave)} the ${b.leave.getDate()}${['th','st','nd','rd'][b.leave.getDate()%10>3||~~(b.leave.getDate()/10)===1?0:b.leave.getDate()%10]} off`:' with no leave'}. ${esc(p.name)} is about ${A.hm(r.pick.h)} by road and in season then.`,go({id:'india',link:p.link},'btn quiet','Open in India'))}

/* ---------- Explore ---------- */
let q='',ask=0;
function explore(){
  page.innerHTML=`<h1 class="vh">Explore</h1><form class="find" role="search"><input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search every atlas" aria-label="Search every atlas" value="${esc(q)}"></form>
   <div id="found" aria-live="polite"></div>
   <div id="shelf"><div class="stones"><button class="stone world" data-go="world" data-link=""><span class="cap">World</span><span class="far"><b>40,075<small>km</small></b><i>around the Earth</i></span></button>
    <button class="stone india" data-go="india" data-link=""><span class="cap">India</span><span class="far"><b>3,214<small>km</small></b><i>north to south</i></span></button>
    <a class="stone blr" href="https://bengaluru-atlas.pages.dev" target="_blank" rel="noopener"><span class="cap">Bengaluru</span><span class="far"><b>0<small>km</small></b><i>opens Canopy</i></span></a></div>
    <section aria-labelledby="ho"><h2 id="ho">Short seasons, open now</h2><ul class="rows" id="only"><li>${rolling}</li></ul></section></div>`;
  marks().then(()=>A.onlyNow()).then(L=>{const e=$('only');if(e)e.innerHTML=L.map(p=>row(Object.assign({},p,{rooms:[{id:'india',key:p.key,link:p.link}]}),esc(A.best(p)))).join('')||'<li class="none">Nothing with a short season is open this month.</li>'}).catch(()=>{const e=$('only');if(e)e.innerHTML='<li class="none">The India atlas did not load. Open India once with a signal.</li>'});
  if(q)find()}
async function find(){const n=++ask,v=q.trim(),f=$('found'),sh=$('shelf');if(!f)return;sh.hidden=v.length>1;if(v.length<2){f.innerHTML='';return}
  const L=await A.search(v),w=await A.world();await marks();if(n!==ask||!$('found'))return;
  f.innerHTML=(L.length?`<ul class="rows">${L.map(p=>row(p,p.cat?esc(p.cat):'')).join('')}</ul>`:`<p class="none">No atlas has “${esc(v)}”. Check the spelling, or try the district or country.</p>`)+(w.length?'':`<p class="none">The World places are not in this search yet. Open World once, signed in, and they join it.</p>`)}

/* ---------- Mine ---------- */
let seg='want',all=false,trips_=[];
const onDay=d=>!d?'':/^\d{4}-\d\d-\d\d/.test(d)?dm(A.dOf(d.slice(0,10)))+' '+d.slice(0,4):/^\d{4}-\d\d$/.test(d)?A.MON[+d.slice(5)-1]+' '+d.slice(0,4):'';
const ago=t=>{const d=Math.round((A.day0()-A.day0(new Date(t)))/864e5),at=A.clock(new Date(t).getHours()+new Date(t).getMinutes()/60);return d<=0?'today at '+at:d===1?'yesterday at '+at:`on ${dm(new Date(t))}`};
function waitLine(){const n=SHARE.waiting();if(!n)return'';const k=n===1?'One change is':num(n)+' changes are';
  return SHARE.why==='signin'?`${k} waiting. Sign in once in World with your email and password to send ${n===1?'it':'them'}.`:SHARE.why==='offline'||!navigator.onLine?`${k} waiting for a signal.`:SHARE.why==='later'?`${k} waiting for the other atlas. Trying again shortly.`:`${k} on the way to your other atlases.`}
async function mine(){
  const show=()=>page.dataset.view==='mine';
  if(!page.querySelector('.seg'))page.innerHTML=`<header class="head"><h1>Mine</h1></header>${rolling}`;
  const[L,Tr,G,copies]=await Promise.all([A.saves(),A.trips().catch(()=>[]),SHARE.gaps().catch(()=>[]),SHARE.backups()]);if(!show())return;await marks();shown=[];
  const o=A.from(),near=(a,b)=>(a.lat==null)-(b.lat==null)||(a.lat==null?0:A.km(o,a)-A.km(o,b)),want=L.filter(x=>x.state==='want').sort(near),been=L.filter(x=>x.state==='been').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.at-a.at||near(a,b));
  const m=new Date().getMonth()+1,tabs=[['want','Want to go',want.length],['been','Been',been.length],['trips','Trips',Tr.length]],src=seg==='want'?want:been,cut=all?src:src.slice(0,40);
  const sub=x=>seg==='want'?(A.inSeason(x,m)&&!A.allYear(x)?'<em>In season now</em>':esc(A.best(x))):[onDay(x.date),x.stars?x.stars+' out of 5':''].filter(Boolean).join(', ');
  const none={want:'Tap the heart on any place, in any atlas, and it shows up here.',been:'Mark a place as visited in any atlas and it shows up here.',trips:'Open any place and choose Add to a trip, or plan one in World, India or Near me.'}[seg];
  const body=seg==='trips'?((trips_=[],Tr.length)?`<ul class="rows">${Tr.map(t=>`<li class="row">${`<button class="main" data-trip="${trips_.push(t)-1}">`+(`<span class="ms ${t.room}" aria-hidden="true"><i></i>${t.stops?`<b>${t.stops}</b><small>stop${t.stops===1?'':'s'}</small>`:''}</span><span class="tx"><b>${esc(t.name)}</b><span>${t.start&&/^\d{4}-\d\d-\d\d/.test(t.start)?dm(A.dOf(t.start.slice(0,10)))+' '+t.start.slice(0,4):t.month>=0?A.MON[t.month]:'No date yet'}</span><span class="sub">${t.trek?'Your next trek, in Outdoors':'In '+ROOM[t.room]}</span></span>`)+'</button>'}</li>`).join('')}</ul>`:`<p class="none">${none}</p>`)
    :src.length?`<ul class="rows">${cut.map(x=>row(x,sub(x))).join('')}</ul>${cut.length<src.length?`<button class="btn quiet" data-act="all">Show all ${num(src.length)}</button>`:''}`:`<p class="none">${none}</p>`;
  const w=waitLine(),last=SHARE.last,batch=SHARE.lastBatch(),copy=copies[copies.length-1];
  const gone=A.absent(),C=S.list(),n=S.passed(C),y=scrollY;
  page.innerHTML=`<header class="head"><h1>Mine</h1></header>
   <div class="seg" role="group" aria-label="What to show">${tabs.map(([k,l,c])=>`<button data-seg="${k}" aria-pressed="${seg===k}">${l} <span>${num(c)}</span></button>`).join('')}</div>
   ${gone.length?`<div class="tell"><p>${listed(gone.map(k=>ROOM[k]))} ${gone.length>1?'have':'has'} nothing on this phone yet. Open ${gone.length>1?'each one':'it'} once, signed in, and what you saved there joins this page.</p><div class="btns">${gone.map(k=>go({id:k},'btn quiet','Open '+ROOM[k])).join('')}</div></div>`:''}
   ${w?`<p class="state" role="status">${w}</p>`:last&&Date.now()-last.t<6e5?`<p class="state" role="status">${esc(last.name)}: ${last.s?'also saved':'also removed'} in ${listed(last.to.map(k=>ROOM[k]))}.</p>`:''}
   ${G.length?`<div class="tell"><p>${G.length===1?'One save is':num(G.length)+' saves are'} in one atlas but missing in another that lists the same place.</p><details><summary>See ${G.length===1?'it':'them'}</summary><ul>${G.slice(0,200).map(g=>`<li>${esc(g.name)}<span>${g.e.s==='b'?'Been':'Want to go'}, ${ROOM[g.from]} to ${ROOM[g.to]}</span></li>`).join('')}</ul></details><div class="btns"><button class="btn" data-act="share">Copy ${G.length===1?'it':'all '+num(G.length)} across</button><button class="btn quiet" data-act="leave">${G.length===1?'Leave it':'Leave as they are'}</button></div></div>`
     :batch&&Date.now()-batch.t<864e5?`<div class="tell"><p>Copied ${batch.n===1?'one save':num(batch.n)+' saves'} across your atlases.</p><div class="btns"><button class="btn quiet" data-act="undo">Undo</button></div></div>`:''}
   ${body}
   <section class="set" aria-labelledby="hs"><h2 id="hs">Settings</h2>${origin('fromM')}
   <button class="testlink" data-go="test" data-link=""><span><b>Phone test</b><em>${n} of ${C.length} passed</em></span><span class="kerb" aria-hidden="true">${S.kerb(C)}</span></button>
   <div class="line"><div><b>Backup</b><p>${copy?`A copy of all four atlases’ saves was kept on this phone ${ago(copy.t)}.`:'No copy yet.'}</p></div><button class="btn quiet" data-act="backup">Save a file</button></div><p class="said" id="bkSay" role="status"></p>
   <p class="foot">Save a place in any atlas, or here, and it goes to every atlas that lists it under the same name. Your notes, dates and stars are never overwritten by different ones. The original apps are unchanged and still work on their own.</p></section>`;
  scrollTo(0,y)}

/* ---------- one page at a time ---------- */
const V={today,explore,mine},at={};let cur='';
/* coming back to the same page keeps it as it was, scroll and all, unless what it shows has moved on */
function show(v){const same=cur===v&&page.firstChild;cur=v;page.dataset.view=v;
  if(!same){page.innerHTML='';V[v]();scrollTo(0,0);return}
  if(v==='mine')mine();else if(v==='today'&&keyNow()!==T.key)today();
  scrollTo(0,at[v]||0)}
const again=()=>{if(cur)V[cur]()};
page.addEventListener('click',e=>{const a=e.target.closest('[data-act]'),s=e.target.closest('[data-seg]');
  if(s){seg=s.dataset.seg;all=false;mine();return}if(!a)return;const w=A.weekend();
  if(a.dataset.act==='idea'){T.i++;paintWeekend(w);page.querySelector('#wk [data-act]')?.focus({preventScroll:true})}
  if(a.dataset.act==='now'){T.j++;paintNow();page.querySelector('#nowS [data-act]')?.focus({preventScroll:true})}
  if(a.dataset.act==='retry'){T.key='';today()}
  if(a.dataset.act==='all'){all=true;mine()}
  if(a.dataset.act==='share'){a.disabled=true;SHARE.gaps().then(G=>SHARE.shareAll(G)).then(mine)}
  if(a.dataset.act==='leave')SHARE.gaps().then(G=>{SHARE.leaveAll(G);mine()});
  if(a.dataset.act==='undo'){SHARE.undoAll();mine()}
  if(a.dataset.act==='backup')saveFile(a)});
/* tapping a place opens its stone; tapping a heart saves it in every atlas that has it */
page.addEventListener('click',e=>{const h=e.target.closest('[data-heart]'),o=e.target.closest('[data-place]'),t=e.target.closest('[data-trip]');
  if(h){const p=shown[+h.dataset.heart],on=h.getAttribute('aria-pressed')!=='true';h.setAttribute('aria-pressed',on);for(const r of doorsOf(p))WANT[on?'add':'delete'](r.id+':'+r.key);const own='state'in p;if(own)p.state=on?'want':'';SHARE.mark(p,on?'w':'').then(n=>{if(!n){h.setAttribute('aria-pressed',!on);if(own)p.state=on?'':'want'}});return}
  if(o){PLACE.open(shown[+o.dataset.place]);return}if(t)PLACE.trip(trips_[+t.dataset.trip])});
async function saveFile(b){const say=$('bkSay'),name=`safarnama-backup-${A.ymd(new Date())}.json`,file=new File([JSON.stringify({app:'safarnama',at:new Date().toISOString(),saves:SHARE.snapshot()})],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})&&'ontouchend'in document)await navigator.share({files:[file],title:name});
    else{const l=document.createElement('a');l.href=URL.createObjectURL(file);l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000)}say.textContent='Backup file made.'}
  catch(e){if(!e||e.name!=='AbortError')say.textContent='The file could not be made here. Try again.'}}
/* the page catches up when a waiting change goes out */
let catchUp=0;SHARE.on(()=>{clearTimeout(catchUp);catchUp=setTimeout(()=>{if(cur==='mine'&&!page.hidden&&!document.querySelector('dialog[open]'))mine()},350)});
page.addEventListener('change',e=>{if(e.target.matches('[data-from]'))setFrom(e.target)});
let wait=0;page.addEventListener('input',e=>{if(e.target.id!=='q')return;q=e.target.value;clearTimeout(wait);wait=setTimeout(find,140)});
page.addEventListener('submit',e=>{e.preventDefault();$('q')?.blur()});
/* back after a while: the day, the light or the saves may have moved on */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!page.hidden&&cur==='today'&&keyNow()!==T.key)today()});
window.UI={byRoad,esc,num,listed,dm,stone,ROOM,HEART,onDay,ref,row,marks,reset(){shown=[]},shownAt:i=>shown[i]};
window.VIEWS={show,leave(){at[cur]=scrollY},again};
})();
