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

/* the stone: its cap says which atlas, its number says how far */
const far=p=>p.lat==null?null:p.room==='india'||A.km(A.from(),p)<900?A.road(A.from(),p):Math.round(A.km(A.from(),p));
function stone(room,p){const d=far(Object.assign({room},p));return`<span class="ms ${room}" aria-hidden="true"><i></i>${d==null?'':`<b>${num(d)}</b><small>km</small>`}</span>`}
const go=(r,cls,html)=>`<button class="${cls}" data-go="${r.id}" data-link="${esc(r.link||'')}">${html}</button>`;
function row(p,sub){const[a,...more]=p.rooms;return`<li class="row">${go(a,'main',`${stone(a.id,p)}<span class="tx"><b>${esc(p.name)}</b><span>${esc(p.area)}</span>${sub?`<span class="sub">${sub}</span>`:''}</span>`)}${more.map(r=>go(r,'also',ROOM[r.id])).join('')}</li>`}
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
  A.weekendPicks(o,w).then(L=>{if(!still())return;T.weekend=L;paintWeekend(w)}).catch(()=>{if(!still())return;T.key='';const e=$('wk');if(e)e.innerHTML=`<p class="none">${navigator.onLine?'The India atlas did not load, so there is no pick yet.':'There is no signal and no saved copy yet, so there is no pick.'}</p><button class="btn" data-act="retry">Try again</button>`});
  A.nowPick(o,n).then(r=>{if(still()){T.now=r;paintNow()}}).catch(()=>{});
  A.ownPick(o,n).then(r=>{if(still()){T.own=r;paintOwn()}}).catch(()=>{});
}
const fact=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
function paintWeekend(w){const e=$('wk');if(!e)return;const L=T.weekend;
  if(!L.length){e.innerHTML=`<p class="none">Nothing in the India atlas is a weekend’s drive from ${esc(A.from().name)}. Near me may still have something.</p><button class="btn" data-tab="near">Open Near me</button>`;return}
  const x=L[T.i%L.length],p=x.p;
  e.innerHTML=`<article class="board"><button class="pic" data-go="india" data-link="${esc(p.link)}" aria-label="Open ${esc(p.name)}" hidden></button>
    <div class="who">${stone('india',p)}<div><h3>${esc(p.name)}</h3><p>${esc(p.area)}</p><p>About ${A.hm(x.h)} by road</p></div></div>
    <p class="why" id="why"></p>
    <dl>${fact('Forecast',esc(x.wx?x.wx.text:!navigator.onLine?'Needs a signal.':w.s-new Date()>14*864e5?'Not out yet.':'Could not be loaded just now.'))}${fact('Season',esc(A.best(p))+(x.off?', so this is not its best time':''))}${fact('Nearby',esc(listed(x.also.map(q=>q.name))))}${x.want?fact('Yours','On your want to go list'):''}</dl>
    <div class="btns">${go({id:'india',link:p.link},'btn','Open in India')}${L.length>1?'<button class="btn quiet" data-act="idea">Another idea</button>':''}</div></article>`;
  const i=T.i;
  A.photo(p,960).then(u=>{const b=e.querySelector('.pic');if(!u||!b||T.i!==i)return;const m=new Image();m.alt='';m.onload=()=>{b.append(m);b.hidden=false;const f=decodeURIComponent(u.replace(/\/\d+px-[^/]+$/,'').split('/').pop());b.insertAdjacentHTML('afterend',`<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener">Photo: Wikimedia Commons</a>`)};m.src=u});
  A.why(p).then(t=>{const q=$('why');if(q&&T.i===i)q.textContent=t});
}
function small(room,p,title,text,btns,sky){return`<h2>${title}</h2><article class="small"><div class="who">${stone(room,p)}<div><h3>${esc(p.name)}</h3><p>${text}</p>${sky?`<p id="${sky}"></p>`:''}</div></div><div class="btns">${btns}</div></article>`}
function paintNow(){const e=$('nowS'),r=T.now;if(!e)return;e.hidden=!r;if(!r)return;const x=r.list[T.j%r.list.length],p=x.p;
  const text=r.kind==='day'?`${esc(p.area)}. About ${A.hm(x.h)} away, and sunset is at ${A.clock(r.sunset)}. Allow ${esc(({'Half day':'half a day','Full day':'a full day',Evening:'an evening'})[p.time]||p.time.replace(/hrs/,'hours').replace(/hr$/,'hour'))} there.`
    :`${esc(p.area)}. Leave by ${A.clock(x.leave)} to be up there for sunrise at ${A.clock(x.rise)}. Check when the gate opens before you go.`;
  e.innerHTML=small('india',p,r.kind==='day'?'With the light left today':r.tomorrow?'Tomorrow’s sunrise':'This morning’s sunrise',text,go({id:'india',link:p.link},'btn quiet','Open in India')+(r.list.length>1?'<button class="btn quiet" data-act="now">Another idea</button>':''),'sky');
  if(r.kind==='rise'){const j=T.j;A.tomorrowSky(p,r.day).then(t=>{const q=$('sky');if(q&&t&&T.j===j)q.textContent=`Forecast for the day: ${t[0].toLowerCase()+t.slice(1)}.`})}}
const when=d=>d>1?`starts in ${d} days`:d===1?'starts tomorrow':d===0?'starts today':`is on day ${1-d}`;
function paintOwn(){const e=$('ownS'),r=T.own;if(!e)return;e.hidden=!r;if(!r)return;
  if(r.kind==='trip'){const t=r.trip;e.innerHTML=`<h2>Your trip ${when(t.d)}</h2><article class="small"><div class="who"><span class="ms ${t.room}" aria-hidden="true"><i></i>${t.d>0?`<b>${t.d}</b><small>${t.d===1?'day':'days'}</small>`:'<b>Now</b>'}</span><div><h3>${esc(t.name)}</h3><p>${dm(A.dOf(t.start))}${t.stops?`, ${t.stops} stop${t.stops===1?'':'s'}`:''}</p></div></div><div class="btns">${go({id:t.room,link:t.link},'btn quiet','Open in '+ROOM[t.room])}</div></article>`;return}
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
  A.onlyNow().then(L=>{const e=$('only');if(e)e.innerHTML=L.map(p=>row(Object.assign({},p,{rooms:[{id:'india',link:p.link}]}),esc(A.best(p)))).join('')||'<li class="none">Nothing with a short season is open this month.</li>'}).catch(()=>{const e=$('only');if(e)e.innerHTML='<li class="none">The India atlas did not load. Open India once with a signal.</li>'});
  if(q)find()}
async function find(){const n=++ask,v=q.trim(),f=$('found'),sh=$('shelf');if(!f)return;sh.hidden=v.length>1;if(v.length<2){f.innerHTML='';return}
  const L=await A.search(v),w=await A.world();if(n!==ask||!$('found'))return;
  f.innerHTML=(L.length?`<ul class="rows">${L.map(p=>row(p,p.cat?esc(p.cat):'')).join('')}</ul>`:`<p class="none">No atlas has “${esc(v)}”. Check the spelling, or try the district or country.</p>`)+(w.length?'':`<p class="none">The World places are not in this search yet. Open World once, signed in, and they join it.</p>`)}

/* ---------- Mine ---------- */
let seg='want',all=false;
async function mine(){
  const show=()=>page.dataset.view==='mine';
  if(!page.querySelector('.seg'))page.innerHTML=`<header class="head"><h1>Mine</h1></header>${rolling}`;
  const[L,Tr]=await Promise.all([A.saves(),A.trips().catch(()=>[])]);if(!show())return;
  const o=A.from(),near=(a,b)=>(a.lat==null)-(b.lat==null)||(a.lat==null?0:A.km(o,a)-A.km(o,b)),want=L.filter(x=>x.state==='want').sort(near),been=L.filter(x=>x.state==='been').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.at-a.at||near(a,b));
  const m=new Date().getMonth()+1,tabs=[['want','Want to go',want.length],['been','Been',been.length],['trips','Trips',Tr.length]],src=seg==='want'?want:been,cut=all?src:src.slice(0,40);
  const sub=x=>seg==='want'?(A.inSeason(x,m)&&!A.allYear(x)?'<em>In season now</em>':esc(A.best(x))):[x.date&&/^\d{4}-\d\d-\d\d/.test(x.date)?dm(A.dOf(x.date.slice(0,10)))+' '+x.date.slice(0,4):'',x.stars?x.stars+' out of 5':''].filter(Boolean).join(', ');
  const none={want:'Tap the heart on any place, in any atlas, and it shows up here.',been:'Mark a place as visited in any atlas and it shows up here.',trips:'Plan a trip in World, India or Near me and it shows up here.'}[seg];
  const body=seg==='trips'?(Tr.length?`<ul class="rows">${Tr.map(t=>`<li class="row">${go({id:t.room,link:t.link},'main',`<span class="ms ${t.room}" aria-hidden="true"><i></i>${t.stops?`<b>${t.stops}</b><small>stop${t.stops===1?'':'s'}</small>`:''}</span><span class="tx"><b>${esc(t.name)}</b><span>${t.start&&/^\d{4}-\d\d-\d\d/.test(t.start)?dm(A.dOf(t.start.slice(0,10)))+' '+t.start.slice(0,4):t.month>=0?A.MON[t.month]:'No date yet'}</span><span class="sub">${t.trek?'Your next trek, in Outdoors':'In '+ROOM[t.room]}</span></span>`)}</li>`).join('')}</ul>`:`<p class="none">${none}</p>`)
    :src.length?`<ul class="rows">${cut.map(x=>row(x,sub(x))).join('')}</ul>${cut.length<src.length?`<button class="btn quiet" data-act="all">Show all ${num(src.length)}</button>`:''}`:`<p class="none">${none}</p>`;
  const gone=A.absent(),C=S.list(),n=S.passed(C),y=scrollY;
  page.innerHTML=`<header class="head"><h1>Mine</h1></header>
   <div class="seg" role="group" aria-label="What to show">${tabs.map(([k,l,c])=>`<button data-seg="${k}" aria-pressed="${seg===k}">${l} <span>${num(c)}</span></button>`).join('')}</div>
   ${gone.length?`<div class="tell"><p>${listed(gone.map(k=>ROOM[k]))} ${gone.length>1?'have':'has'} nothing on this phone yet. Open ${gone.length>1?'each one':'it'} once, signed in, and what you saved there joins this page.</p><div class="btns">${gone.map(k=>go({id:k},'btn quiet','Open '+ROOM[k])).join('')}</div></div>`:''}
   ${body}
   <section class="set" aria-labelledby="hs"><h2 id="hs">Settings</h2>${origin('fromM')}
   <button class="testlink" data-go="test" data-link=""><span><b>Phone test</b><em>${n} of ${C.length} passed</em></span><span class="kerb" aria-hidden="true">${S.kerb(C)}</span></button>
   <p class="foot">Safarnama only reads your saves. To change one, open it in its atlas. The original apps are untouched and still work on their own.</p></section>`;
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
  if(a.dataset.act==='all'){all=true;mine()}});
page.addEventListener('change',e=>{if(e.target.matches('[data-from]'))setFrom(e.target)});
let wait=0;page.addEventListener('input',e=>{if(e.target.id!=='q')return;q=e.target.value;clearTimeout(wait);wait=setTimeout(find,140)});
page.addEventListener('submit',e=>{e.preventDefault();$('q')?.blur()});
/* back after a while: the day, the light or the saves may have moved on */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!page.hidden&&cur==='today'&&keyNow()!==T.key)today()});
window.VIEWS={show,leave(){at[cur]=scrollY},again};
})();
