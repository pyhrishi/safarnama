/* The five tabs. Each keeps its own page and its own place on it, so moving between them is instant. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,H=window.SHARE,U=window.UI,{$,$$,esc,num,listed,dm,wd,ic,card,row,shelf,spin,away}=U;
const V={};for(const k of['today','explore','near','outdoors','mine'])V[k]=$('#v-'+k);
const month=()=>new Date().getMonth()+1,MON=A.MON;
const span=w=>w.s.getMonth()===w.e.getMonth()?`${w.s.getDate()} to ${dm(w.e)}`:`${dm(w.s)} to ${dm(w.e)}`;
const offline=()=>`<p class="none">${navigator.onLine?'The places did not load.':'There is no signal, and no saved copy of the places yet.'}</p><button class="btn" data-act="retry">Try again</button>`;

/* the one search and question box, a tap away on every tab */
const askB=`<button class="iconb" data-act="ask" aria-label="Search or ask a question">${ic('search')}</button>`;
/* where distances start: the phone's own picker, under a plain label */
function origin(cls=''){const h=A.home(),here=A.here(),L=A.CITIES.some(c=>c.name===h.name)?A.CITIES:[h,...A.CITIES];
  return`<label class="from ${cls}">${ic(here?'here':'near')}<span>${here?'Where I am':esc(h.name)}</span><select data-from aria-label="Distances from"><option value="here"${here?' selected':''}>Where I am now</option>${L.map(c=>`<option${!here&&c.name===h.name?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`}
async function setFrom(el){const v=el.value,h=A.home();
  if(v==='here'){U.say('Finding you');try{await A.locate()}catch(e){el.value=h.name;U.say(e&&e.code===1?'Location is switched off for Safarnama':'Your phone did not give a position');return}}
  else{const c=v===h.name?h:A.CITIES.find(x=>x.name===v);if(c){H.city(c);SHELL.close('edge')}}
  U.say(v==='here'?'Distances now start from where you are':`Home is ${v} in every atlas`);for(const k in made)made[k]='';draw(cur);if(PLACE.homeRow)PLACE.homeRow()}

/* ---------- Today ---------- */
let P=[],win=null,picked=0,about=null;
async function today(){
  const v=V.today,n=new Date(),w=win=MIND.left(A.weekend(n),n),o=A.from();
  if(!v.firstChild)v.innerHTML=`<div class="hero load">${spin}</div>`;
  await U.marks().catch(()=>{});
  /* three moments: you are back from a trip, you have said yes to one, or it is time to choose */
  const back=MIND.over(n),out=MIND.going(n),soon=out&&A.dOf(out.id)<=w.e,mode=back&&S.read('safarnama:askl','')!==A.ymd(n)?'back':soon?'out':'pick';let H1=null;
  try{if(mode==='pick')P=await A.weekendPicks(o,w);else{H1=await(mode==='back'?PICK.overHero(back):PICK.goingHero(out));P=H1.x.map(p=>({p}))}}catch(e){v.innerHTML=`<div class="pad top">${offline()}</div>`;return}
  about=mode==='back'?back:mode==='out'?out:null;const later=w.s>n&&n.getDay()===0;
  const head=`<div class="over"><p class="date">${(wd(n)+dm(n)).length>17?wd(n).slice(0,3):wd(n)}, ${dm(n)}</p><span class="ends">${origin('glass')}<button class="glass round2" data-act="ask" aria-label="Search or ask a question">${ic('search')}</button></span></div>`;
  v.innerHTML=(P.length?`<div class="hero">${head}<div class="pager" tabindex="0" aria-label="Ideas for the weekend">${H1?H1.html:P.map((x,i)=>PICK.slide(x,i,w,later)).join('')}</div>
    <div class="under2"><div class="dots" aria-hidden="true">${P.length>1?P.map((_,i)=>`<i${i?'':' class="on"'}></i>`).join(''):''}</div><span class="ends2">${mode==='pick'?'<button class="lnk" data-pick="no">Not for me</button>':''}<span id="heroHeart"></span></span></div></div>`
    :`<div class="pad top">${head}<h1>Nowhere close enough</h1><p class="none">Nothing in the India atlas is a weekend’s drive from ${esc(o.name)}. Near me may still have something.</p></div>`)+`<div id="tBeat"></div><div id="tOut"></div><div id="tNow"></div><div id="tAdv"></div><div id="tOwn"></div><div id="tList"></div><div id="tOnly"></div><div id="tGuess"></div><section class="one"><button class="slab" data-act="surprise"><span><b>Surprise me</b><span>Somewhere good this month. Slide left for another</span></span>${ic('dice')}</button></section><p class="foot">Drive times and costs are estimates. Roads from OpenStreetMap through OSRM, forecast from Open-Meteo, photos from Wikimedia Commons.</p>`;
  U.wake(v);turn(0);PICK.rhythm($('#tBeat')).catch(()=>{});
  const pg=$('.pager',v);if(pg){let t=0;pg.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const i=Math.round(pg.scrollLeft/pg.clientWidth);if(i!==picked)turn(i)},60)},{passive:true})}
  A.nowPick(o,n).then(async r=>{if(!r)return;const x=r.list[0],p=x.p,e=$('#tNow');if(!e)return;
    const t=r.kind==='day'?`Leave now: ${A.hm(x.h)} away, and the light lasts until ${A.clock(r.sunset)}.`:`Leave by ${A.clock(x.leave)} for sunrise at ${A.clock(x.rise)}. Check when the gate opens.`;
    e.innerHTML=`<section class="one"><h2>${r.kind==='day'?'Before dark today':r.tomorrow?'Tomorrow’s sunrise':'This morning’s sunrise'}</h2><button class="wide" data-place="${U.ref(p)}">${U.pic(p,500,'band')}<span><b>${esc(p.name)}</b><span>${t}</span></span></button></section>`;U.wake(e)}).catch(()=>{});
  A.trips().then(T=>{const t0=A.day0(n),t=T.filter(t=>/^\d{4}-\d\d-\d\d$/.test(t.start||'')).map(t=>Object.assign(t,{d:Math.round((A.dOf(t.start)-t0)/864e5)})).filter(t=>t.d<=30&&t.d>=-Math.max(1,Math.ceil(t.stops/3))).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d))[0],e=$('#tOwn');if(!e)return;
    if(t)e.innerHTML=`<section class="one"><h2>Your trip ${t.d>1?`is in ${t.d} days`:t.d===1?'is tomorrow':t.d===0?'starts today':`, day ${1-t.d}`}</h2><button class="slab" data-trip="${trips_.push(t)-1}"><span><b>${esc(t.name)}</b><span>${dm(A.dOf(t.start))}${t.stops?`, ${t.stops} stop${t.stops===1?'':'s'}`:''}</span></span>${ic('go')}</button></section>`;
    else{const b=A.nextBreak(w.e);if(b)e.innerHTML=`<section class="one"><h2>Next long weekend</h2><button class="slab" data-act="break"><span><b>${span(b)}</b><span>${esc(b.names[0])}, ${b.len} days${b.leave?` if you take ${wd(b.leave)} off`:' with no leave'}</span></span>${ic('go')}</button></section>`}}).catch(()=>{});
  A.saves().then(L=>{const m=month(),nx=m%12+1,W=L.filter(x=>x.state==='want'&&A.inSeason(x,m)&&!A.allYear(x)).sort((a,b)=>(A.inSeason(a,nx)-A.inSeason(b,nx))||(a.lat==null)-(b.lat==null)||(a.lat==null?0:A.km(o,a)-A.km(o,b))).slice(0,12),e=$('#tList');
    if(e&&W.length){e.innerHTML=shelf('On your list, in season now',W.map(x=>card(x)).join(''),'<button class="lnk" data-tab="mine">See all</button>');U.wake(e)}}).catch(()=>{});
  setTimeout(()=>dare().catch(()=>{}),900);setTimeout(()=>guess().catch(()=>{}),1300);
  A.onlyNow().then(L=>{const e=$('#tOnly');if(e&&L.length){e.innerHTML=shelf('Short seasons, open now',L.map(p=>card(p,`Until ${MON[p.b-1]}`)).join(''));U.wake(e)}}).catch(()=>{});
}
/* one adventure for the days ahead, chosen by the adventure room from what suits you; and the trip you are on, if you are on one */
async function dare(){const R=await ADV.brain(),x=R.picks(),e=$('#tAdv'),t=$('#tOut');if(!e)return;await ADV.list();
  t.innerHTML=x.trip?`<section class="one"><button class="slab" data-go="edge" data-link="#field"><span><b>You are on ${esc(x.trip.name)}</b><span>${x.trip.next?`${x.trip.late?'Check-in overdue since':'Next check-in'} ${esc(soonAt(x.trip.next))}`:'Check-ins, SOS and field notes'}</span></span>${ic('go')}</button></section>`:'';
  const p=x.week&&ADV.get(x.week.id);if(!p){e.innerHTML='';return}
  e.innerHTML=`<section class="one"><h2>An adventure to try</h2><button class="wide" data-place="${U.ref(p)}">${U.pic(p,500,'band')}<span><b>${esc(p.name)}</b><span>${esc(ADV.sub(p))}, ${esc(p.area)}</span></span></button>${x.dna?'':'<button class="lnk" data-go="edge" data-link="#dna">Answer 20 questions and these will suit you better</button>'}${x.nudge?`<button class="slab under3" ${x.nudge.id?`data-adv="${x.nudge.id}"`:'data-go="edge" data-link="#today"'}><span><b>${esc(x.nudge.t)}</b><span>${esc(x.nudge.p)}</span></span>${ic('go')}</button>`:''}</section>`;U.wake(e)}
/* one photo a day to put a name to, from the best-known places in both atlases */
const GKEY='safarnama:guess';
async function guess(){const e=$('#tGuess');if(!e)return;const d=A.ymd(new Date()),day=Math.floor(A.day0().getTime()/864e5+.5),[I,K,W]=await Promise.all([A.india(),A.photoKeys(),A.world()]),pool=I.filter(p=>p.tier==='icon'&&p.checked&&K[p.key]&&!/Memorial|Statue|Culture|Food|Market|Craft/.test(p.cat)).sort((a,b)=>a.key<b.key?-1:1);if(pool.length<8)return;
  const n=k=>{let h=(day*2654435761+k*40503)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;return(h^h>>>13)>>>0},p=pool[n(1)%pool.length],like=pool.filter(x=>x!==p&&x.g===p.g&&x.state!==p.state&&A.nameOf(x)!==A.nameOf(p)),opts=[p];for(let k=2;opts.length<4&&k<60;k++){const x=(like.length>5?like:pool)[n(k)%(like.length>5?like:pool).length];if(!opts.some(o=>A.nameOf(o)===A.nameOf(x)))opts.push(x)}
  opts.sort((a,b)=>n(a.key.length+a.name.charCodeAt(0)*7)-n(b.key.length+b.name.charCodeAt(0)*7));
  const draw=()=>{const G=S.read(GKEY,{}),done=G.d===d?G.pick:'',ok=done===p.key;e.innerHTML=`<section class="one guess"><h2>Where is this?</h2>${done?`<button class="wide" data-place="${U.ref(p)}">${U.pic(p,500,'band')}<span><b>${ok?'Yes, '+esc(p.name):'It is '+esc(p.name)}</b><span>${esc(p.area)}. ${G.run>1?`${G.run} right in a row`:ok?'A new photo tomorrow':`You said ${esc((opts.find(o=>o.key===done)||{}).name||'something else')}`}</span></span></button>`:`<div class="wide">${U.pic(p,500,'band')}</div><div class="four2">${opts.map(o=>`<button data-gu="${o.key}">${esc(o.name.replace(/\s*\(.*?\)/g,''))}</button>`).join('')}</div>`}</section>`;U.wake(e)};
  e.onclick=x=>{const b=x.target.closest('[data-gu]');if(!b)return;const G=S.read(GKEY,{}),ok=b.dataset.gu===p.key,y=A.ymd(A.add(new Date(),-1));S.write(GKEY,{d,pick:b.dataset.gu,run:ok?(G.d===y?G.run||0:0)+1:0,best:Math.max(G.best||0,ok?(G.d===y?G.run||0:0)+1:0)});U.buzz();draw()};draw()}
const soonAt=s=>{const[d,t]=s.split('T'),n=A.ymd(new Date());return`${d===n?'today':U.onDay(d).replace(/ \d{4}$/,'')} at ${A.clock(+t.slice(0,2)+(+t.slice(3,5))/60)}`};
async function turn(i){picked=i;const x=P[i];if(!x)return;$$('.dots i',V.today).forEach((d,j)=>d.classList.toggle('on',j===i));const h=$('#heroHeart');if(h)h.innerHTML=U.heart(x.p,'round');
  const t=await U.tintOf(await U.urlOf(x.p,500));if(picked===i)U.paint(document.documentElement,t,x.p)}

/* ---------- Explore ---------- */
const tag=(...t)=>p=>t.some(x=>(' '+p.tags+' ').includes(' '+x+' ')),is=(...c)=>p=>c.includes(p.cat);
const KINDS=[['Forts',p=>p.cat==='Fort'||p.cat==='Heritage'&&/\b(fort|qila|kila|killa)\b/i.test(p.name)],['Waterfalls',is('Waterfall')],['Beaches',is('Beach','Island')],['Hill stations',tag('hillstn')],['Tiger country',tag('tiger','tigerres')],['Palaces',p=>p.cat==='Palace'||p.cat==='Haveli'||p.cat==='Heritage'&&/\b(palace|mahal)\b/i.test(p.name)],['Lakes',is('Lake','Backwater')],['Monasteries',p=>p.cat==='Monastery'||p.g==='buddhist'&&tag('monastery')(p)],['Caves',is('Cave','Caves')],['World Heritage',tag('unesco')],['Stepwells',tag('stepwell')],['Tea country',tag('tea')]];
let pics=null;const photoKeys=async()=>pics||(pics=(await fetch('/india-travel-atlas/data/photos.json').then(r=>r.json()).catch(()=>({p:{}}))).p);
const lead=(L,K,seed)=>{const C=L.filter(p=>K[p.key]&&p.checked&&p.tier==='icon'),D=C.length?C:L.filter(p=>K[p.key]);return D[seed%Math.max(1,D.length)]};
async function explore(){
  const v=V.explore;v.innerHTML=`<div class="pad top"><h1>Explore</h1><form class="find" role="search">${ic('search')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search, or ask a question" aria-label="Search every atlas, or ask a question"></form></div><div id="found" class="pad" aria-live="polite"></div><div id="shelf">${spin}</div>`;
  await U.marks();const e=$('#shelf',v);let L,K;try{[L,K]=await Promise.all([A.india(),photoKeys()])}catch(x){e.innerHTML=`<div class="pad">${offline()}</div>`;return}
  const day=Math.floor(Date.now()/6048e5),by=new Map();for(const p of L){const a=by.get(p.slug)||[];a.push(p);by.set(p.slug,a)}
  const tile=(name,p,attr,n)=>`<button class="tile" ${attr}>${p?U.pic(p,330):''}<b>${esc(name)}</b>${n?`<span>${n}</span>`:''}</button>`,M=await A.mountains().catch(()=>[]);
  const everest=M.find(m=>m.name==='Mount Everest'),W=await A.world();
  e.innerHTML=shelf('What are you in the mood for?',KINDS.map(([n,f],i)=>tile(n,lead(L.filter(f),K,day),`data-kind="${i}"`)).join(''))
   +(W.length?shelf('Around the world, in season',W.filter(p=>p.tier==='icon'&&p.mo!==4095&&A.inSeason(p,month())&&!/\|India$/.test(p.key)).sort((a,b)=>((a.key.length*7+day*13)%11)-((b.key.length*7+day*13)%11)).slice(0,14).map(p=>card(p,esc(p.area))).join('')):'')
   +`<section class="pad"><h2>States of India</h2><ul class="states">${[...by].map(([s,a])=>[s,a[0].state,a]).sort((a,b)=>a[1].localeCompare(b[1])).map(([s,n,a])=>`<li><button data-state="${s}">${U.pic(lead(a,K,day)||a[0],250,'sq')}<span><b>${esc(n)}</b><span data-count="${s}">${num(a.filter(p=>p.checked).length)} places</span></span></button></li>`).join('')}</ul></section>
   <section class="pad"><h2>The full atlases</h2><p class="none">Maps, guides, passports and planners, each in its own room.</p><ul class="rooms2">
    ${[['world','The Great Atlas','The globe, countries, trips and photo memories'],['india','India Travel Atlas','The state map, history, festivals and phrases'],['peaks','Summits','3D mountains, GPS treks and names on the camera'],['near','Radius','Everything within 300 km, scanned live']].map(([r,n,t])=>`<li><button data-go="${r}"><span><b>${n}</b><span>${t}</span></span>${ic('go')}</button></li>`).join('')}
    <li><a href="https://bengaluru-atlas.pages.dev" target="_blank" rel="noopener"><span><b>Canopy</b><span>Bengaluru, in its own app</span></span>${ic('open')}</a></li></ul></section>`;
  U.wake(e);A.joined().then(J=>{const n={};for(const p of J){const s=A.stateAt(p);n[s]=(n[s]||0)+1}$$('[data-count]',e).forEach(x=>{if(n[x.dataset.count])x.textContent=num(n[x.dataset.count])+' places'})}).catch(()=>{})}
let q='';
async function find(){const x=q.trim(),f=$('#found'),sh=$('#shelf');if(!f)return;sh.hidden=x.length>1;await ASK.run(q,f)}

/* a page of one kind of place, or one state */
async function collection(title,filter,o={}){const L=(o.state?await A.joined():(await A.india()).filter(p=>p.checked)).filter(filter),m=month(),near=(a,b)=>A.km(A.from(),a)-A.km(A.from(),b),T=p=>({icon:0,top:1,gem:2})[p.tier]??(p.top===1?0:1);let sort='best',n=40;
  const first=[...L].sort((a,b)=>T(a)-T(b)||near(a,b)),K=await photoKeys(),face=first.find(p=>K[p.key])||first[0];
  const el=U.push('list',`<button class="back" data-back aria-label="Back">${ic('back')}</button><header class="mast">${face?U.pic(face,960,'full'):''}<div><h1>${esc(title)}</h1><p>${num(L.length)} places${o.state?'':' across India'}</p></div></header><div class="pad"><div class="chips" role="group" aria-label="Order">${[['best','Best known'],['near','Nearest'],['now','In season now']].map(([k,t])=>`<button data-sort="${k}" aria-pressed="${k===sort}">${t}</button>`).join('')}</div><ul class="rows"></ul><button class="btn quiet" data-more hidden>Show more</button></div>`,{label:title});
  if(face)U.urlOf(face,960).then(U.tintOf).then(t=>U.paint(el,t,face));
  const drawL=()=>{const S2=sort==='best'?first:(sort==='now'?L.filter(p=>A.inSeason(p,m)):[...L]).sort(near);$('.rows',el).innerHTML=S2.slice(0,n).map(p=>row(p,`${esc(p.room==='peaks'&&p.range||p.area.split(', ')[0])}, ${away(p)}`)).join('')||'<li class="none">Nothing here is in season this month.</li>';$('[data-more]',el).hidden=S2.length<=n;U.wake(el)};drawL();
  el.addEventListener('click',e=>{const s=e.target.closest('[data-sort]');if(s){sort=s.dataset.sort;n=40;$$('[data-sort]',el).forEach(b=>b.setAttribute('aria-pressed',b===s));drawL()}if(e.target.closest('[data-more]')){n+=60;drawL()}})}

/* ---------- Near me: a map you can thumb through ---------- */
let map=null,pins=[],NL=[],nk='all',nr=60;
const NK=[['all','Everything'],['hills','Hills',p=>p.g==='hills'||p.room==='peaks'],['water','Water',p=>p.g==='water'||p.g==='coast'],['heritage','Heritage',p=>p.g==='heritage'||p.g==='caves'],['temple','Temples',p=>p.g==='temple'||p.g==='buddhist'],['wildlife','Wildlife',p=>p.g==='wildlife'],['culture','Culture',p=>p.g==='culture']];
const lib=()=>window.L?Promise.resolve():new Promise((ok,no)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='vendor/leaflet.css';document.head.append(c);const s=document.createElement('script');s.src='vendor/leaflet.js';s.onload=ok;s.onerror=no;document.head.append(s)});
async function near(){const v=V.near,o=A.from();
  if(!$('#map',v))v.innerHTML=`<div id="map"></div><div class="ntop"><div class="nrow"><h1>Near me</h1><span class="ends">${origin('glass')}<button class="glass round2" data-act="ask" aria-label="Search or ask a question">${ic('search')}</button></span></div><div class="chips glassy" role="group" aria-label="Kind of place">${NK.map(([k,t])=>`<button data-nk="${k}" aria-pressed="${k===nk}">${t}</button>`).join('')}</div></div><div class="nfoot"><div class="cards" tabindex="0" aria-label="Places near you"></div></div>`;
  else $('.from',v).outerHTML=origin('glass');
  await U.marks();const T={icon:0,top:1,gem:2},f=(NK.find(x=>x[0]===nk)||[])[2]||(()=>true);let all=[];try{const[I,Pk,W]=await Promise.all([A.india(),A.peaks().catch(()=>[]),A.world()]);all=[...I.filter(p=>p.checked),...Pk,...W]}catch(e){$('.cards',v).innerHTML=`<div class="pad">${offline()}</div>`;return}
  nr=60;const box=r=>{const seen=A.sorter(15),out=[];for(const p of all){if(p.lat==null||Math.abs(p.lat-o.lat)>r/110||!f(p))continue;const d=A.km(o,p);if(d>r)continue;const old=seen.hit(p);seen.add(p,old||p);if(old)continue;p.d=d;out.push(p)}return out};
  while((NL=box(nr)).length<18&&nr<300)nr*=1.6;NL=NL.sort((a,b)=>(T[a.tier]??1)*nr*.35+a.d-((T[b.tier]??1)*nr*.35+b.d)).slice(0,60).sort((a,b)=>a.d-b.d);
  const c=$('.cards',v);c.innerHTML=NL.map((p,i)=>`<button class="mini" data-place="${U.ref(p)}" data-n="${i}">${U.pic(p,330)}<span><b>${esc(p.name)}</b><span>${esc(p.cat||'Place')}, ${away(p)}</span></span></button>`).join('')+`<button class="mini scan" data-go="near" data-link="?around=${o.lat.toFixed(4)},${o.lng.toFixed(4)},${encodeURIComponent(o.live?'Here':o.name)}">${ic('here')}<span><b>Look for more</b><span>Radius scans everything within 300 km</span></span></button>`;c.scrollLeft=0;U.wake(c);
  try{await lib()}catch(e){return}
  if(!map){map=L.map('map',{zoomControl:false,attributionControl:true});map.attributionControl.setPrefix('');L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
    let t=0;c.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const w=c.firstElementChild?c.firstElementChild.offsetWidth+12:1;spot(Math.round(c.scrollLeft/w),true)},90)},{passive:true})}
  pins.forEach(x=>x.remove());pins=NL.map((p,i)=>L.marker([p.lat,p.lng],{icon:L.divIcon({className:'pin',iconSize:[34,34]}),keyboard:false,title:p.name}).addTo(map).on('click',()=>{const m=c.children[i];if(m)c.scrollTo({left:m.offsetLeft-20,behavior:U.calm()?'auto':'smooth'});spot(i)}));
  pins.push(L.marker([o.lat,o.lng],{icon:L.divIcon({className:'me',iconSize:[20,20]}),interactive:false,keyboard:false}).addTo(map));
  setTimeout(()=>{map.invalidateSize();const b=L.latLngBounds([[o.lat,o.lng],...NL.slice(0,14).map(p=>[p.lat,p.lng])]);map.fitBounds(b,{paddingTopLeft:[30,150],paddingBottomRight:[30,250],animate:false,maxZoom:12});spot(0)},30)}
function spot(i,move){pins.forEach((x,j)=>{const e=x.getElement();if(e)e.classList.toggle('on',j===i)});const p=NL[i];if(p&&move&&map){const y=map.getSize().y,pt=map.latLngToContainerPoint([p.lat,p.lng]);if(pt.x<30||pt.x>map.getSize().x-30||pt.y<150||pt.y>y-260)map.panTo(map.containerPointToLatLng([pt.x,pt.y+60]),{animate:!U.calm()})}if(pins[i]&&NL[i])pins[i].setZIndexOffset(1000)}

/* ---------- Outdoors ---------- */
const HARD=['','Easy','Moderate','Hard','Very hard','For experts'];
let side='adv',drawn=0;
const PLAN=[['#year','Your year','Twelve months planned around season, budget and leave'],['#goals','Expeditions','Bigger goals: how ready you are, the gear and the training'],['#field','Field mode','Check-ins, SOS, field notes and a plan to send home'],['#today','What next','This weekend’s pick, long weekends and rare events']],
 FIND=[['#map','Map by month','What is in season, and where'],['#tree','Trails','Five levels in each of the 15 kinds'],['#library','All 375, with filters','By month, length, level and region']],
 SELF=[['#dna','Adventure DNA','Twenty questions that shape what you are shown'],['#comfort','Comfort zone','Where fear starts for you, and how it moves'],['#dojo','Skills','26 skills, and what to practise next'],['!coach','Coach','Ask Claude about any of it, on your own key']];
const doorsTo=L=>`<ul class="rooms2">${L.map(([h,n,t])=>`<li><button data-go="edge" data-link="${h}"><span><b>${n}</b><span>${t}</span></span>${ic('go')}</button></li>`).join('')}</ul>`;
async function outdoors(){const v=V.outdoors,me=++drawn;v.onclick=null;
  if(!$('#oIn',v))v.innerHTML=`<div class="pad top"><div class="nrow"><h1>Outdoors</h1>${askB}</div><div class="seg" role="group" aria-label="What to show">${[['adv','Adventures'],['mtn','Mountains']].map(([k,t])=>`<button data-side="${k}">${t}</button>`).join('')}</div></div><div id="oIn"></div>`;
  $$('[data-side]',v).forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===side));$('#oIn',v).innerHTML=spin;await U.marks();if(me!==drawn)return;
  return side==='adv'?dares($('#oIn',v),me):mountains($('#oIn',v),me)}
async function dares(v,me){const m=month();let L,K;try{[L,K]=await Promise.all([ADV.list(),ADV.areas()])}catch(e){v.innerHTML=`<div class="pad" style="padding-top:20px">${offline()}</div>`;return}if(me!==drawn)return;
  const face=a=>L.find(p=>p.aid===a&&p.level===3);
  v.innerHTML=`<div id="oNow"><section class="shelf"><div class="sh"><h2>Good for you in ${MON[m-1]}</h2></div><div class="strip2 hold">${spin}</div></section></div>
   ${shelf('What kind of adventure?',K.map(a=>`<button class="tile" data-area="${a.id}">${U.pic(face(a.id),330)}<b>${esc(a.name)}</b></button>`).join(''))}
   <section class="pad"><h2>Plan it</h2>${doorsTo(PLAN)}</section><section class="pad"><h2>Look around</h2>${doorsTo(FIND)}</section><section class="pad"><h2>Know yourself</h2>${doorsTo(SELF)}</section>
   <p class="foot">Costs are rough, for one person from Bengaluru. Check dates and safety with a certified operator.</p>`;U.wake(v);
  let ids=[];try{ids=(await ADV.brain()).month()}catch(e){}if(me!==drawn)return;
  let P=ids.map(ADV.get).filter(Boolean);if(P.length<4){const one=new Set();P=L.filter(p=>p.level<3&&p.land&&A.inSeason(p,m)&&p.lat!=null).sort((a,b)=>a.level-b.level||A.km(A.from(),a)-A.km(A.from(),b)).filter(p=>!one.has(p.aid)&&one.add(p.aid)).slice(0,12)}
  const e=$('#oNow',v);if(e){e.innerHTML=shelf(`Good for you in ${MON[m-1]}`,P.map(p=>card(p,ADV.sub(p),'big')).join(''));U.wake(e)}}
/* every adventure of one kind, as a ladder */
async function ladder(a){const L=(await ADV.list()).filter(p=>p.aid===a),m=month(),K=(await ADV.areas()).find(x=>x.id===a),face=L.find(p=>p.level===3),o=A.from(),far=p=>p.lat==null?9e4:A.km(o,p)+(p.land?0:2e4);let f='';
  const el=U.push('list',`<button class="back" data-back aria-label="Back">${ic('back')}</button><header class="mast">${U.pic(face,960,'full')}<div><h1>${esc(K.name)}</h1><p>${L.length} adventures, from a first taste to a lifetime peak</p></div></header><div class="pad"><div class="chips" role="group" aria-label="Show">${[['','All'],['now','In season now'],...ADV.LEVELS.map((t,i)=>[String(i+1),t])].map(([k,t])=>`<button data-f="${k}" aria-pressed="${k===f}">${t}</button>`).join('')}</div><div id="rungs"></div><button class="btn quiet" data-go="edge" data-link="!guide/${a}">Read the ${esc(K.name.toLowerCase())} guide</button></div>`,{label:K.name});
  U.urlOf(face,500).then(U.tintOf).then(t=>U.paint(el,t,face));
  const drawL=()=>{const G=L.filter(p=>!f||(f==='now'?A.inSeason(p,m):p.level===+f)).sort((x,y)=>x.level-y.level||far(x)-far(y));let h='',lv=0;for(const p of G){if(p.level!==lv){h+=`${lv?'</ul>':''}<h2 class="group">${ADV.LEVELS[p.level-1]}</h2><ul class="rows">`;lv=p.level}h+=row(p,`${esc(p.area)}. ${ADV.lenOf(p.days).replace(/^./,c=>c.toUpperCase())}${A.inSeason(p,m)?', in season':''}`)}$('#rungs',el).innerHTML=h?h+'</ul>':'<p class="none">Nothing of this kind is in season this month.</p>';U.wake(el)};drawL();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){f=b.dataset.f;$$('[data-f]',el).forEach(x=>x.setAttribute('aria-pressed',x===b));drawL()}})}
async function mountains(v,me){const m=month(),o=A.from();let M,I;try{[M,I]=await Promise.all([A.mountains(),A.india()])}catch(e){v.innerHTML=`<div class="pad" style="padding-top:20px">${offline()}</div>`;return}if(me!==drawn)return;
  const T=M.filter(p=>p.cat==='Trek'),now=T.filter(t=>!t.shut&&t.mo!==4095&&t.mo>>(m-1)&1).sort((a,b)=>(!!b.pid)-(!!a.pid)||(/India/.test(b.area)-/India/.test(a.area))||A.km(o,a)-A.km(o,b)),hikes=I.filter(p=>p.checked&&/^(Hike|Trek|Peak|Hill)$/.test(p.cat)&&A.inSeason(p,m)&&A.drive(o,p)<=6).sort((a,b)=>A.km(o,a)-A.km(o,b)).slice(0,16),big=M.filter(p=>p.cat==='Peak'&&p.pid).sort((a,b)=>b.high-a.high).slice(0,16);
  const td=t=>`${t.days===1?'One day':t.days+' days'}, ${HARD[t.hard].toLowerCase()}`;let lvl=0,more=12;
  v.innerHTML=`${shelf(`Treks at their best in ${MON[m-1]}`,now.slice(0,14).map(t=>card(t,td(t),'big')).join(''))}${shelf(`Hikes a drive from ${o.live?'here':esc(o.name)}`,hikes.map(p=>card(p)).join(''))}${shelf('The highest on Earth',big.map(p=>card(p,num(p.high)+' m')).join(''))}
   <section class="pad"><h2>Every trek</h2><div class="chips" role="group" aria-label="How hard">${['Any',...HARD.slice(1)].map((t,i)=>`<button data-lvl="${i}" aria-pressed="${i===0}">${t}</button>`).join('')}</div><ul class="rows" id="trk"></ul><button class="btn quiet" data-act="treks" hidden>Show more</button></section>
   <section class="pad"><button class="slab" data-go="peaks"><span><b>Open Summits</b><span>3D mountains, trail maps, live GPS and names on the camera</span></span>${ic('go')}</button></section>`;
  const list=()=>{const L=T.filter(t=>!lvl||t.hard===lvl).sort((a,b)=>A.km(o,a)-A.km(o,b));$('#trk',v).innerHTML=L.slice(0,more).map(t=>row(t,`${esc(t.area)}. ${td(t)}, up to ${num(t.high)} m`)).join('');$('[data-act=treks]',v).hidden=L.length<=more;U.wake(v)};list();
  v.onclick=e=>{const l=e.target.closest('[data-lvl]');if(l){lvl=+l.dataset.lvl;more=12;$$('[data-lvl]',v).forEach(b=>b.setAttribute('aria-pressed',b===l));list()}if(e.target.closest('[data-act=treks]')){more+=40;list()}}}

/* ---------- Mine ---------- */
let seg='want',all=false,trips_=[],twice=0;
async function mine(){const v=V.mine;if(!v.firstChild)v.innerHTML=`<div class="pad top"><h1>Mine</h1></div>${spin}`;
  const[L,T,G]=await Promise.all([A.saves(),A.trips().catch(()=>[]),H.gaps().catch(()=>[])]);await U.marks();const o=A.from(),nr=(a,b)=>(a.lat==null)-(b.lat==null)||(a.lat==null?0:A.km(o,a)-A.km(o,b)),m=month();
  const want=L.filter(x=>x.state==='want').sort((a,b)=>nr(a,b)),went=L.filter(x=>x.state==='been').sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.at-a.at),src=seg==='want'?want:went,cut=all?src:src.slice(0,60),y=v.scrollTop;
  const sub=x=>x.room==='edge'&&seg==='want'?(A.inSeason(x,m)&&!A.allYear(x)?'<em>In season now</em>':esc(ADV.sub(x))):x.alive?`${U.onDay(x.date)} <em>Alive ${x.alive}/10</em>`:seg==='want'?(A.inSeason(x,m)&&!A.allYear(x)?'<em>In season now</em>':esc(away(x)||x.area)):[U.onDay(x.date),x.stars?`<em>${'★'.repeat(x.stars)}</em>`:''].filter(Boolean).join(' ')||esc(x.area);
  const none={want:['Nothing saved yet','Tap the heart on any place and it lands here.'],been:['No visits yet','Open a place you have been to and tap Been.'],trips:['No trips yet','Open any place and tap Add to trip.']}[seg];
  const empty=`<div class="empty"><h2>${none[0]}</h2><p>${none[1]}</p><button class="btn" data-tab="explore">Find a place</button></div>`,n=H.waiting()+ADV.waiting(),gone=A.absent(),off=H.why||ADV.why;
  const wait=n&&off==='signin'?`<button class="notice" data-act="account"><span>${n===1?'One save is':n+' saves are'} waiting for you to sign in</span>${ic('go')}</button>`:n&&(off==='offline'||!navigator.onLine)?`<p class="notice"><span>${n===1?'One save goes':n+' saves go'} to your account when there is a signal</span></p>`:'';
  const book=went.some(x=>x.room==='edge')?`<ul class="rooms2 set3"><li><button data-go="edge" data-link="#logbook"><span><b>Logbook</b><span>Every adventure, how alive it felt and what the fear did</span></span>${ic('go')}</button></li><li><button data-go="edge" data-link="#book"><span><b>Book of Adventures</b><span>A volume a year, in your own words</span></span>${ic('go')}</button></li></ul>`:'';
  v.innerHTML=`<div class="pad top"><div class="nrow"><h1>Mine</h1><span class="ends">${askB}<button class="iconb" data-act="settings" aria-label="Settings">${ic('gear')}</button></span></div>
   <div class="seg" role="group" aria-label="What to show">${[['want','Want to go',want.length],['been','Been',went.length],['trips','Trips',T.length]].map(([k,t,c])=>`<button data-seg="${k}" aria-pressed="${seg===k}">${t}${c?` <span>${num(c)}</span>`:''}</button>`).join('')}</div>
   ${wait}${G.length?`<button class="notice" data-act="gaps"><span>${G.length===1?'One save':num(G.length)+' saves'} to copy between your atlases</span>${ic('go')}</button>`:''}
   <div id="mSame"></div>${gone.length&&!L.length?`<button class="notice" data-go="${gone[0]}"><span>Bring in what you saved before: open ${U.ROOM[gone[0]]} once, signed in</span>${ic('go')}</button>`:''}
   ${seg==='trips'?(trips_=[],T.length)?`<ul class="tripl">${T.map(t=>`<li><button data-trip="${trips_.push(t)-1}"><span class="col3" data-stops="${trips_.length-1}"></span><span><b>${esc(t.name)}</b><span>${[t.start?U.onDay(t.start):t.month>=0?MON[t.month]:'No date yet',t.stops?`${t.stops} stop${t.stops===1?'':'s'}`:'',t.trek?'your next trek':''].filter(Boolean).join(', ')}</span></span></button></li>`).join('')}</ul>`:empty
     :src.length?`${seg==='been'?'<div id="mPass"></div><div id="mPics"></div>'+book:''}<div class="grid">${cut.map(x=>card(x,sub(x))).join('')}</div>${cut.length<src.length?`<button class="btn quiet" data-act="all">Show all ${num(src.length)}</button>`:''}`:empty}</div>`;
  v.scrollTop=y;U.wake(v);if($('#mPass',v))passport().catch(()=>{});if($('#mPics',v))ALBUM.strip($('#mPics',v)).catch(()=>{});
  if(seg!=='trips'&&src.length)setTimeout(()=>{if(cur!=='mine'||SHELL.now())return;PAIRS.find().then(P=>{const n=P.filter(x=>x.mine).length,e=$('#mSame',v);if(e&&n)e.innerHTML=`<button class="notice" data-act="same"><span>${n===1?'One place':num(n)+' places'} on your lists may be listed twice</span>${ic('go')}</button>`}).catch(()=>{})},twice?60:2600);twice=1;
  $$('[data-stops]',v).forEach(async e=>{const t=trips_[+e.dataset.stops],L=(t.places||(await Promise.all((t.keys||[]).slice(0,3).map(k=>A.find(t.room,k))))).filter(Boolean).slice(0,3);if(L.length){e.innerHTML=L.map(p=>U.pic(p,250)).join('');U.wake(e)}})}

async function passport(){const[t,G]=[await PASS.tally(),await A.geo().catch(()=>null)],e=$('#mPass');if(!e)return;e.innerHTML=`<button class="slab passc" data-act="passport">${await PASS.mini(t).catch(()=>'')}<span><b>Passport</b><span>${[t.states.size?`${t.states.size} of 36 states`:'',t.nations.size>1?`${t.nations.size} countries`:'',(n=>n?`${n} badge${n===1?'':'s'}`:'')(PASS.badges(t).filter(b=>b.got).length)].filter(Boolean).join(', ')}</span></span>${ic('go')}</button>`}

/* ---------- moving between tabs ---------- */
const DRAW={today,explore,near,outdoors,mine},made={};let cur='';
const sig=k=>k==='explore'?'1':[A.ymd(new Date()),k==='today'?new Date().getHours():'',A.from().lat,A.from().lng].join();
const when={},draw=k=>{made[k]=sig(k);when[k]=Date.now();return DRAW[k]()};
function show(k){const same=cur===k,top=same&&V[k].scrollTop<6;cur=k;for(const x in V)V[x].hidden=x!==k;$$('#tabs [data-tab]').forEach(b=>b.dataset.tab===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(top&&k==='explore'&&$('#q'))$('#q').focus();else if(same)V[k].scrollTo({top:0,behavior:U.calm()?'auto':'smooth'});else if(made[k]!==sig(k)||k==='mine'&&Date.now()-(when[k]||0)>1500)draw(k);else{U.marks().then(U.hearts);if(k==='near'&&map)setTimeout(()=>map.invalidateSize(),30)}
  document.title=k==='mine'?'Mine in Safarnama':'Safarnama';if(U.ontab)U.ontab(k)}
/* a tab about to slide in is drawn before it is seen; the quiet ones are made ready once Today has settled */
const ready=k=>{if(made[k]!==sig(k))draw(k)};
setTimeout(()=>{if(cur==='today'&&!document.hidden){ready('explore');setTimeout(()=>ready('outdoors'),1200)}},5000);
let later=0;const again=()=>{clearTimeout(later);later=setTimeout(async()=>{if(cur==='mine')mine();else{await U.marks();U.hearts()}},250)};
H.on(again);ADV.on(again);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cur==='today'&&!U.stack.length&&made.today!==sig('today'))draw('today')});
document.addEventListener('change',e=>{if(e.target.matches('[data-from]'))setFrom(e.target)});
let typing=0;document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;clearTimeout(typing);typing=setTimeout(find,140)}});
document.addEventListener('submit',e=>{if(e.target.matches('.find')){e.preventDefault();const i=$('#q');if(i)i.blur()}});
document.addEventListener('click',e=>{const c=s=>e.target.closest(s);let b;
  if(b=c('[data-pick]')){const k=b.dataset.pick,x=P[+(b.dataset.n||picked)];if(k==='go'){PICK.yes(x,win);PICK.plan(x,win)}if(k==='plan')PICK.plan(x,win);if(k==='no')PICK.no(P[picked].p,()=>draw('today'));if(k==='me')PICK.mePanel();if(k==='ahead')PICK.months();if(k==='test')PICK.test();if(k==='rate')PICK.rate();
    if(about){const w={s:A.dOf(about.id),e:A.dOf(about.e),names:[]};w.len=Math.round((w.e-w.s)/864e5)+1;if(k==='mine')PICK.plan({p:P[0].p},w);if(k==='star')PICK.how(about,+b.dataset.n);if(k==='missed'||k==='off')PICK.missed(about);if(k==='wait'){S.write('safarnama:askl',A.ymd(new Date()));draw('today')}}return}
  if(b=c('[data-kind]')){const[n,f]=KINDS[+b.dataset.kind];collection(n,f)}
  else if(b=c('[data-state]')){A.india().then(L=>collection(L.find(p=>p.slug===b.dataset.state).state,p=>A.stateAt(p)===b.dataset.state,{state:1}))}
  else if(b=c('[data-area]')){ladder(b.dataset.area)}
  else if(b=c('[data-adv]')){ADV.list().then(()=>PLACE.open(ADV.get(b.dataset.adv)))}
  else if(b=c('[data-side]')){if(side!==b.dataset.side){side=b.dataset.side;outdoors()}}
  else if(b=c('[data-nk]')){nk=b.dataset.nk;$$('[data-nk]').forEach(x=>x.setAttribute('aria-pressed',x===b));near()}
  else if(b=c('[data-seg]')){seg=b.dataset.seg;all=false;V.mine.scrollTop=0;mine()}
  else if(b=c('[data-trip]')){if(b.tagName==='BUTTON')PLACE.trip(trips_[+b.dataset.trip])}
  else if(b=c('[data-act]')){const a=b.dataset.act;
    if(a==='retry')draw(cur);if(a==='all'){all=true;mine()}if(a==='settings')SETTINGS.open();if(a==='account')ACCOUNT.open();if(a==='gaps')PLACE.gaps();if(a==='ask')ASK.open();if(a==='surprise')ASK.surprise();if(a==='passport')PASS.open();if(a==='same')PAIRS.open();
    if(a==='break'){const w=A.nextBreak(win.e);PLACE.idea(w)}}});
window.VIEWS={order:['today','explore','near','outdoors','mine'],el:k=>V[k],ready,show,again,get cur(){return cur},origin,span,redraw(){for(const k in made)made[k]='';draw(cur)},get win(){return win}};
})();
