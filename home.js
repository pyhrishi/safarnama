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
function origin(cls=''){const h=A.home(),here=A.here(),alt=!here&&A.alt(),H2=ADV.rows('home2'),L=A.CITIES.some(c=>c.name===h.name)?A.CITIES:[h,...A.CITIES];
  return`<label class="from ${cls}${here?' live':''}">${ic(here?'here':'near')}<span>${here?'Where I am':esc(alt?alt.name:h.name)}</span><select data-from aria-label="Distances from"><option value="here"${here?' selected':''}>Where I am now</option>${H2.map(x=>`<option value="alt:${esc(x.id)}"${alt&&alt.id===x.id?' selected':''}>${esc(x.name)}</option>`).join('')}${L.map(c=>`<option value="${esc(c.name)}"${!here&&!alt&&c.name===h.name?' selected':''}>${esc(c.name)}</option>`).join('')}<option value="more">Another start…</option></select></label>`}
/* a second home, or anywhere else a trip may start from */
async function another(){const p=await ALBUM.choose(true);if(!p||p.lat==null)return;const b=U.panel(`<h2>What do you call it?</h2><form class="visit3"><label>Name<input name="n" maxlength="30" value="${esc(p.name.replace(/\s*\(.*?\)/g,''))}" autocomplete="off"></label><div class="btns"><button class="btn">Start from here</button></div><p class="none sm">Trips can start from it, on this app only. Your home city stays ${esc(A.home().name)}.</p></form>`,'Another start');$('form',b).onsubmit=e=>{e.preventDefault();const id=Date.now().toString(36),r={name:e.target.n.value.trim()||p.name,lat:p.lat,lng:p.lng};ADV.put('home2/'+id,r);A.setAlt(Object.assign({id},r));U.shut();moved(r.name)}}
const moved=n=>{U.say(`Distances now start from ${n}`);for(const k in made)made[k]='';TODAY.reset();draw(cur);if(PLACE.homeRow)PLACE.homeRow()};
async function setFrom(el){const v=el.value,h=A.home();if(v==='more'){el.value=h.name;return another()}if(v.startsWith('alt:')){const r=ADV.one('home2/'+v.slice(4));if(r){if(A.here())S.write('safarnama:here',false);A.setAlt(Object.assign({id:v.slice(4)},r));moved(r.name)}return}
  if(v==='here'){U.say('Finding you');try{await A.locate()}catch(e){el.value=h.name;U.say(e&&e.code===1?'Location is switched off for Safarnama':'Your phone did not give a position');return}}
  else{const c=v===h.name?h:A.CITIES.find(x=>x.name===v);if(c){H.city(c);SHELL.close('edge')}}
  U.say(v==='here'?'Distances now start from where you are':`Home is ${v} everywhere in the app`);for(const k in made)made[k]='';TODAY.reset();draw(cur);if(PLACE.homeRow)PLACE.homeRow()}

/* ---------- Explore ---------- */
const tag=(...t)=>p=>t.some(x=>(' '+p.tags+' ').includes(' '+x+' ')),is=(...c)=>p=>c.includes(p.cat);
const KINDS=[['Forts',p=>p.cat==='Fort'||p.cat==='Heritage'&&/\b(fort|qila|kila|killa)\b/i.test(p.name)],['Waterfalls',is('Waterfall')],['Beaches',is('Beach','Island')],['Hill stations',tag('hillstn')],['Tiger country',tag('tiger','tigerres')],['Palaces',p=>p.cat==='Palace'||p.cat==='Haveli'||p.cat==='Heritage'&&/\b(palace|mahal)\b/i.test(p.name)],['Lakes',is('Lake','Backwater')],['Monasteries',p=>p.cat==='Monastery'||p.g==='buddhist'&&tag('monastery')(p)],['Caves',is('Cave','Caves')],['World Heritage',tag('unesco')],['Stepwells',tag('stepwell')],['Tea country',tag('tea')]];
let pics=null;const photoKeys=async()=>pics||(pics=(await fetch('/india-travel-atlas/data/photos.json').then(r=>r.json()).catch(()=>({p:{}}))).p);
const lead=(L,K,seed)=>{const C=L.filter(p=>K[p.key]&&p.checked&&p.tier==='icon'),D=C.length?C:L.filter(p=>K[p.key]);return D[seed%Math.max(1,D.length)]};
async function explore(){
  const v=V.explore;v.innerHTML=`<div class="pad top"><h1>Explore</h1><form class="find" role="search">${ic('search')}<input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search, or ask a question" aria-label="Search every place, or ask a question"></form></div><div id="found" class="pad"></div><div id="shelf">${spin}</div>`;
  await U.marks();const e=$('#shelf',v);let L,K;try{[L,K]=await Promise.all([A.india(),photoKeys()])}catch(x){e.innerHTML=`<div class="pad">${offline()}</div>`;return}
  const day=Math.floor(Date.now()/6048e5),by=new Map();for(const p of L){const a=by.get(p.slug)||[];a.push(p);by.set(p.slug,a)}
  const tile=(name,p,attr,n)=>`<button class="tile" ${attr}>${p?U.pic(p,330):''}<b>${esc(name)}</b>${n?`<span>${n}</span>`:''}</button>`,M=await A.mountains().catch(()=>[]);
  const everest=M.find(m=>m.name==='Mount Everest'),W=await A.world();
  const seenL=await RECENT.places(10);e.innerHTML=(seenL.length>1?shelf('Looked at lately',seenL.map(p=>card(p)).join('')):'')+shelf('What are you in the mood for?',KINDS.map(([n,f],i)=>tile(n,lead(L.filter(f),K,day),`data-kind="${i}"`)).join(''))
   +(W.length?shelf('Around the world, in season',W.filter(p=>p.tier==='icon'&&p.mo!==4095&&A.inSeason(p,month())&&!/\|India$/.test(p.key)).sort((a,b)=>((a.key.length*7+day*13)%11)-((b.key.length*7+day*13)%11)).slice(0,14).map(p=>card(p,esc(p.area))).join('')):'')
   +`<section class="pad"><h2>States of India</h2><ul class="states">${[...by].map(([s,a])=>[s,a[0].state,a]).sort((a,b)=>a[1].localeCompare(b[1])).map(([s,n,a])=>`<li><button data-state="${s}">${U.pic(lead(a,K,day)||a[0],250,'sq')}<span><b>${esc(n)}</b><span data-count="${s}">${num(a.filter(p=>p.checked).length)} places</span></span></button></li>`).join('')}</ul></section>
   <section class="pad"><h2>The full apps</h2><p class="none">Maps, guides, passports and planners, each in its own room.</p><ul class="rooms2">
    ${[['world','The Great Atlas','The globe, countries, trips and photo memories'],['india','India Travel Atlas','The state map, history, festivals and phrases'],['peaks','Summits','3D mountains, GPS treks and names on the camera'],['near','Radius','Everything within 300 km, scanned live']].map(([r,n,t])=>`<li><button data-go="${r}"><span><b>${n}</b><span>${t}</span></span>${ic('go')}</button></li>`).join('')}
    <li><a href="https://bengaluru-atlas.pages.dev" target="_blank" rel="noopener"><span><b>Canopy</b><span>Bengaluru, in its own app</span></span>${ic('open')}</a></li></ul></section>`;
  U.wake(e);A.joined().then(J=>{const n={};for(const p of J){const s=A.stateAt(p);n[s]=(n[s]||0)+1}$$('[data-count]',e).forEach(x=>{if(n[x.dataset.count])x.textContent=num(n[x.dataset.count])+' places'})}).catch(()=>{})}
let q='';
async function find(){const x=q.trim(),f=$('#found'),sh=$('#shelf');if(!f)return;sh.hidden=x.length>1;await ASK.run(q,f);if(x.length>1){const n=$$('[data-place]',f).length;U.tell(n?`${n} result${n===1?'':'s'}`:'Nothing found');clearTimeout(find.t);find.t=setTimeout(()=>{if(q.trim()===x)RECENT.asked(x)},2500)}}

/* a page of one kind of place, or one state */
async function collection(title,filter,o={}){const L=(o.state?await A.joined():(await A.india()).filter(p=>p.checked)).filter(filter),m=month(),near=(a,b)=>A.km(A.from(),a)-A.km(A.from(),b),T=p=>({icon:0,top:1,gem:2})[p.tier]??(p.top===1?0:1);let sort='best',n=40;
  const first=[...L].sort((a,b)=>T(a)-T(b)||near(a,b)),K=await photoKeys(),face=first.find(p=>K[p.key])||first[0];
  const el=U.push('list',`<button class="back" data-back aria-label="Back">${ic('back')}</button><header class="mast">${face?U.pic(face,960,'full'):''}<div><h1>${esc(title)}</h1><p>${num(L.length)} places${o.state?'':' across India'}</p></div></header><div class="pad"><div class="chips" role="group" aria-label="Order">${[['best','Best known'],['near','Nearest'],['now','In season now']].map(([k,t])=>`<button data-sort="${k}" aria-pressed="${k===sort}">${t}</button>`).join('')}</div><ul class="rows"></ul><button class="btn quiet" data-more hidden>Show more</button></div>`,{label:title});
  if(o.state)U.paint(el,LOOK.tint(A.stateAt(face)),face);else if(face)U.urlOf(face,960).then(U.tintOf).then(t=>U.paint(el,t,face));
  const drawL=()=>{const S2=sort==='best'?first:(sort==='now'?L.filter(p=>A.inSeason(p,m)):[...L]).sort(near);$('.rows',el).innerHTML=S2.slice(0,n).map(p=>row(p,`${esc(p.room==='peaks'&&p.range||p.area.split(', ')[0])}, ${away(p)}`)).join('')||'<li class="none">Nothing here is in season this month.</li>';$('[data-more]',el).hidden=S2.length<=n;U.wake(el)};drawL();
  el.addEventListener('click',e=>{const s=e.target.closest('[data-sort]');if(s){sort=s.dataset.sort;n=40;$$('[data-sort]',el).forEach(b=>b.setAttribute('aria-pressed',b===s));drawL()}if(e.target.closest('[data-more]')){n+=60;drawL()}})}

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

/* ---------- moving between tabs ---------- */
const trips_=[],DRAW={today:()=>TODAY.draw(V.today),explore,near:()=>NEAR.draw(V.near),outdoors,mine:()=>MINE.draw(V.mine)},made={};let cur='';
const sig=k=>k==='explore'?'1':[A.ymd(new Date()),k==='today'?new Date().getHours():'',A.from().lat,A.from().lng].join();
const when={},draw=k=>{made[k]=sig(k);when[k]=Date.now();return DRAW[k]()};
function show(k){const same=cur===k,top=same&&V[k].scrollTop<6;cur=k;for(const x in V)V[x].hidden=x!==k;$$('#tabs [data-tab]').forEach(b=>b.dataset.tab===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(top&&k==='explore'&&$('#q'))$('#q').focus();else if(same)V[k].scrollTo({top:0,behavior:U.calm()?'auto':'smooth'});else if(made[k]!==sig(k)||k==='mine'&&Date.now()-(when[k]||0)>1500)draw(k);else{U.marks().then(U.hearts);if(k==='near')NEAR.fit()}
  U.title();if(U.ontab)U.ontab(k)}
/* a tab about to slide in is drawn before it is seen; the quiet ones are made ready once Today has settled */
const ready=k=>{if(made[k]!==sig(k))draw(k)};
setTimeout(()=>{const n=navigator.connection;if(cur==='today'&&!document.hidden&&!PREFS.thin()&&!(n&&/2g|3g/.test(n.effectiveType||''))){ready('explore');setTimeout(()=>ready('outdoors'),1200)}},5000);
let later=0;const again=()=>{clearTimeout(later);later=setTimeout(async()=>{if(cur==='mine')MINE.draw(V.mine);else{await U.marks();U.hearts()}},250)};
H.on(again);ADV.on(again);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cur==='today'&&!U.stack.length&&made.today!==sig('today'))draw('today')});
document.addEventListener('change',e=>{if(e.target.matches('[data-from]'))setFrom(e.target)});
let typing=0;document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;clearTimeout(typing);typing=setTimeout(find,140)}});
document.addEventListener('submit',e=>{if(e.target.matches('.find')){e.preventDefault();const i=$('#q');if(i)i.blur()}});
document.addEventListener('click',e=>{const c=s=>e.target.closest(s);let b;
  if(cur==='mine'&&!U.stack.length&&MINE.click(e))return;
  if(b=c('[data-kind]')){const[n,f]=KINDS[+b.dataset.kind];collection(n,f)}
  else if(b=c('[data-state]')){A.india().then(L=>collection(L.find(p=>p.slug===b.dataset.state).state,p=>A.stateAt(p)===b.dataset.state,{state:1}))}
  else if(b=c('[data-area]')){ladder(b.dataset.area)}
  else if(b=c('[data-adv]')){ADV.list().then(()=>PLACE.open(ADV.get(b.dataset.adv)))}
  else if(b=c('[data-side]')){if(side!==b.dataset.side){side=b.dataset.side;outdoors()}}
  else if(b=c('[data-trip]')){if(b.tagName==='BUTTON')TRIPS.open(trips_[+b.dataset.trip])}
  else if(b=c('[data-act]')){const a=b.dataset.act;
    if(a==='retry')draw(cur);if(a==='settings')SETTINGS.open();if(a==='account')ACCOUNT.open();if(a==='gaps')PLACE.gaps();if(a==='ask')ASK.open();if(a==='surprise')ASK.surprise();if(a==='passport')PASS.open();if(a==='same')PAIRS.open();
    if(a==='break'){const w=A.nextBreak(TODAY.win.e);PLACE.idea(w)}}});
window.VIEWS={order:['today','explore','near','outdoors','mine'],el:k=>V[k],ready,show,again,get cur(){return cur},origin,span,redraw(){for(const k in made)made[k]='';draw(cur)},get win(){return TODAY.win},offline,turn:d=>TODAY.step(d),tref:t=>trips_.push(t)-1};
})();
