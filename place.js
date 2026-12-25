/* One page for a place, whichever atlas it comes from, and the pages that hang off it: trips, settings and the rest. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,H=window.SHARE,U=window.UI,{$,$$,esc,num,listed,ic,row,shelf,card}=U;
const back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`;
const today=()=>A.ymd(new Date());
const NAMES={world:'The Great Atlas',india:'India Travel Atlas',near:'Radius',peaks:'Summits'};

async function open(p,o={}){
  if(!p)return;if(p.room==='edge')return QUEST(p,o);U.ref(p);p.rooms=p.rooms.filter(r=>r.id);
  const el=U.push('place',`${back}<div class="photo">${U.pic(p,960,'full')}</div><div class="body2"><h1>${esc(p.name)}</h1><p class="where">${esc(p.area)}</p>
    <div class="acts"><button class="act2" data-s="w" aria-pressed="${U.wanted(p)}">${ic('mine')}<span>Want to go</span></button><button class="act2" data-s="b" aria-pressed="${U.been(p)}">${ic('check')}<span>Been</span></button><button class="act2" data-addtrip>${ic('route')}<span>Add to trip</span></button>${p.lat!=null?`<a class="act2" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}">${ic('near')}<span>Directions</span></a>`:''}</div>
    <div id="visit"></div><div id="tell">${U.spin}</div><div id="close2"></div><div id="more2"></div></div>`,{label:p.name,fade:o.fade,tint:o.fade?document.documentElement:null,still:o.still});U.stack[U.stack.length-1].place=p;
  if(!o.fade)U.paint(el,null,p);U.urlOf(p,500).then(U.tintOf).then(t=>{if(el.isConnected)U.paint(el,t,p)});
  let E={s:'',d:'',r:0,n:''},D=[];
  const acts=()=>$$('[data-s]',el).forEach(b=>b.setAttribute('aria-pressed',E.s===b.dataset.s));
  const visit=async()=>{const e=$('#visit',el);if(E.s!=='b'){e.innerHTML='';return}const L=await photos(D);
    e.innerHTML=`<button class="visit2" data-visit><span class="starline" aria-label="${E.r?E.r+' out of 5':'No stars yet'}">${[1,2,3,4,5].map(i=>`<i class="${E.r>=i?'on':''}">${ic('star')}</i>`).join('')}</span><span>${E.d?`You went ${/^\d{4}-\d\d-/.test(E.d)?'on':'in'} ${U.onDay(E.d)}`:'When did you go?'}</span>${E.n?`<q>${esc(E.n)}</q>`:'<span class="soft">Add a note</span>'}</button>${L.length?`<div class="mypics" tabindex="0">${L.map(u=>`<img src="${u}" alt="Your photo of ${esc(p.name)}">`).join('')}</div>`:''}`};
  H.doors(p).then(async d=>{D=d;for(const q of d)if(!p.rooms.some(r=>r.id===q.room))p.rooms.push({id:q.room,key:q.key,link:q.link});E=await H.stateOf(p);acts();visit();
    /* what the atlases know about it */
    const[a,sky]=[await A.about(p),p.lat!=null?A.weekendSky(p).catch(()=>''):''],w=A.weekend(),sn=p.lat!=null&&U.inIndia(p)?A.sunAt(p,w.s):null,cut=U.trim(a.text),best=A.best(p)||A.best(d.find(x=>x.a||x.mo)||{});if(!el.isConnected)return;
    const F=[];const go=U.kmTo(p);if(go!=null)F.push(['From '+(A.from().live?'here':A.from().name),`${num(go)} km${U.inIndia(p)&&A.drive(A.from(),p)<=14?`, about ${A.hm(A.drive(A.from(),p))} by road`:U.inIndia(p)?' by road':' in a straight line'}`]);if(best)F.push(['Season',best]);for(const f of a.facts)F.push(f);if(sn)F.push(['Daylight',`${A.clock(sn[0])} to ${A.clock(sn[1])}`]);
    $('#tell',el).innerHTML=`${a.line?`<p class="line2">${esc(a.line.replace(/\.?$/,'.'))}</p>`:''}<p class="sky" id="sky"></p>${cut?`<p class="text">${esc(cut)}${cut.length<a.text.length?` <button class="lnk" data-full>Read more</button>`:''}</p>`:''}${a.know.length?`<div class="know"><h2>Before you go</h2>${a.know.map(([k,v])=>`<p><b>${esc(k)}</b> ${esc(v)}</p>`).join('')}${a.know.some(k=>/permit|registration|ticket|queue/i.test(k[0]))?'<p class="soft">Rules change, so check the official site before you travel.</p>':''}</div>`:''}<dl class="facts">${F.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    const full=$('[data-full]',el);if(full)full.onclick=()=>{full.parentElement.textContent=a.text};
    Promise.resolve(sky).then(t=>{const s=$('#sky',el);if(s&&t)s.textContent=`${w.len>2?'This long weekend':'This weekend'}: ${t[0].toLowerCase()+t.slice(1)}`});
    const cr=a.credit,src=[cr&&cr.file?`<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(cr.file.replace(/ /g,'_'))}" target="_blank" rel="noopener">Photo${cr.by?` by ${esc(cr.by)}`:''} on Wikimedia Commons${cr.lic?`, ${esc(cr.lic)}`:''}</a>`:'',a.url?`<a href="${esc(a.url)}" target="_blank" rel="noopener">Read about it on Wikipedia</a>`:'',a.web?`<a href="${esc(a.web)}" target="_blank" rel="noopener">Official website</a>`:''].filter(Boolean);
    $('#more2',el).innerHTML=`<section><h2>Go deeper</h2><ul class="rooms2">${D.map(q=>`<li><button data-go="${q.room}" data-link="${esc(q.link)}"><span><b>${NAMES[q.room]}</b><span>${({india:'Food, stays, phrases and what is around it',world:'Country guide, flights and the globe',peaks:'The mountain in 3D, trail and gear',near:'What else is within reach of it'})[q.room]}</span></span>${ic('go')}</button></li>`).join('')}</ul></section><p class="src">${src.join('')}</p>`;
    if(p.lat!=null){const T={icon:0,top:1,gem:2},near=(await A.india()).filter(x=>x.checked&&x.key!==(p.rooms.find(r=>r.id==='india')||{}).key&&Math.abs(x.lat-p.lat)<.6&&A.km(x,p)<=45&&A.nameOf(x)!==A.nameOf(p)).sort((x,y)=>T[x.tier]*12+A.km(x,p)-T[y.tier]*12-A.km(y,p)).slice(0,14);
      const here=await ADV.near(p).catch(()=>[]);
      if((near.length||here.length)&&el.isConnected){$('#close2',el).innerHTML=shelf('Adventures here',here.slice(0,12).map(x=>card(x,ADV.sub(x))).join(''))+shelf('Close by',near.map(x=>card(x,`${num(A.road(p,x))} km from here`)).join(''));U.wake(el)}}
  }).catch(()=>{const t=$('#tell',el);if(t)t.innerHTML='<p class="none">The details did not load. Try again when there is a signal.</p>'});
  const set=(s,v)=>{E=Object.assign({},E,{s},v||{});U.setMark(p,s);U.hearts();acts();visit();H.mark(p,s,v)};
  el.addEventListener('click',e=>{const s=e.target.closest('[data-s]');
    if(s){const v=E.s===s.dataset.s?'':s.dataset.s;set(v,v==='b'&&!E.d?{d:today()}:null);U.say(v==='w'?'Saved in '+listed(D.map(q=>NAMES[q.room])):v==='b'?'Marked as been':'Removed from your lists');if(v==='b')edit()}
    if(e.target.closest('[data-visit]'))edit();if(e.target.closest('[data-addtrip]'))trips(p,D)});
  function edit(){const mo=/^\d{4}-\d\d$/.test(E.d),b=U.panel(`<h2>Your visit</h2><form class="visit3"><div class="stars" role="group" aria-label="Stars">${[1,2,3,4,5].map(i=>`<button type="button" data-star="${i}" aria-pressed="${E.r>=i}" aria-label="${i} star${i>1?'s':''}">${ic('star')}</button>`).join('')}</div>
      <label>When<input type="${mo?'month':'date'}" name="d" value="${esc(E.d)}" max="${mo?today().slice(0,7):today()}"></label><label>Note<textarea name="n" rows="4" maxlength="2000" placeholder="What made it worth going?">${esc(E.n)}</textarea></label><button class="btn" type="button" data-done>Done</button></form>`,'Your visit');
    const f=$('form',b);f.onclick=x=>{const r=x.target.closest('[data-star]');if(r){const n=+r.dataset.star,v=E.r===n?0:n;set('b',{r:v});$$('[data-star]',f).forEach(q=>q.setAttribute('aria-pressed',+q.dataset.star<=v))}if(x.target.closest('[data-done]'))U.shut()};
    f.onsubmit=x=>x.preventDefault();f.d.onchange=()=>set('b',{d:f.d.value});b.addEventListener('close',()=>{const n=f.n.value.trim();if(n!==E.n)set('b',{n})},{once:true})}
}

/* photos you added in any atlas, if they are on this phone */
async function photos(D){const out=[];for(const q of D)try{
    if(q.room==='india')for(const k of(S.read('ita-v2',{}).photos||{})[q.key]||[])if(String(k).startsWith('l:'))out.push(await A.idb('ita-photos','p',o=>o.get(k)));
    if(q.room==='peaks')for(const j of await A.idb('summit-journal','j',o=>o.getAll())||[])if(j.id===q.key&&j.photo)out.push(j.photo);
    if(q.room==='near')out.push(await A.idb('radius','photos',o=>o.get(q.key)));
    if(q.room==='world'){const X=S.read('atlas10k-x',{}),ids=Object.keys(X).filter(k=>k.startsWith('f|')&&X[k][0]&&X[k][0].k===q.key).map(k=>k.slice(2)),j=(X['j|'+q.key]||[])[0];if(j&&j.ph)ids.push(j.ph);for(const i of ids)out.push(await A.idb('atlas-photos','thumb',o=>o.get(i)))}
  }catch(e){}return out.filter(x=>typeof x==='string'&&x.startsWith('data:image/')||x instanceof Blob).slice(0,12).map(x=>typeof x==='string'?x:URL.createObjectURL(x))}

/* add to a trip that lives in one of these atlases, or start one there */
async function trips(p,D){const ok=D.filter(q=>q.room==='india'||q.room==='world');if(!ok.length){U.say('Trips can hold places from India and The Great Atlas');return}
  const T=(await A.trips()).filter(t=>t.id&&ok.some(q=>q.room===t.room)),key=r=>ok.find(q=>q.room===r).key,b=U.panel(`<h2>Add to a trip</h2><ul class="rooms2">${T.map((t,i)=>{const on=(t.keys||[]).includes(key(t.room));return`<li><button data-t="${i}"${on?' disabled':''}><span><b>${esc(t.name)}</b><span>${on?'Already on it':[t.start?U.onDay(t.start):'',`${t.stops||0} stop${t.stops===1?'':'s'}`].filter(Boolean).join(', ')}</span></span>${ic(on?'check':'plus')}</button></li>`}).join('')}</ul><form class="newtrip"><input name="n" aria-label="New trip" placeholder="Name a new trip" maxlength="60" autocomplete="off"><button class="btn">Start it</button></form>`,'Add to a trip');
  b.onclick=e=>{const t=e.target.closest('[data-t]');if(!t)return;const x=T[+t.dataset.t];H.addTrip(x.room,x.id,key(x.room));U.shut();U.say(`Added to ${x.name}`)};
  $('form',b).onsubmit=e=>{e.preventDefault();const n=e.target.n.value.trim()||`${p.name} trip`,r=ok[0].room;H.addTrip(r,Date.now().toString(36),key(r),n);U.shut();U.say(`Started ${n}`)}}

async function trip(t){if(!t)return;const L=(t.places||(await Promise.all((t.keys||[]).map(k=>A.find(t.room,k))))).filter(Boolean);await U.marks();let km=0;for(let i=1;i<L.length;i++)if(L[i].lat!=null&&L[i-1].lat!=null)km+=A.road(L[i-1],L[i]);
  const face=L[0]||(t.trek?(await A.search(t.name))[0]:null),map=L.filter(p=>p.lat!=null).slice(0,10),pt=p=>`${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`,miss=t.stops-L.length;
  const el=U.push('list',`${back}<header class="mast">${face?U.pic(face,960,'full'):''}<div><h1>${esc(t.name)}</h1><p>${[t.start?U.onDay(t.start):t.month>=0?A.MON[t.month]:'No date yet',t.stops?`${t.stops} stop${t.stops===1?'':'s'}`:'',km&&t.room!=='world'?`about ${num(km)} km between them`:''].filter(Boolean).join(', ')}</p></div></header><div class="pad"><ol class="rows stops">${L.map((p,i)=>row(p,i&&p.lat!=null&&L[i-1].lat!=null&&t.room!=='world'?`${num(A.road(L[i-1],p))} km from the last stop`:null)).join('')}</ol>${miss>0&&L.length?`<p class="none">${miss} more stop${miss===1?'':'s'} show once ${NAMES[t.room]} has been opened here.</p>`:''}
    <div class="btns">${map.length>1&&t.room!=='world'?`<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${pt(map[0])}&destination=${pt(map[map.length-1])}${map.length>2?'&waypoints='+map.slice(1,-1).map(pt).join('%7C'):''}&travelmode=driving">Drive it in Google Maps</a>`:''}<button class="btn quiet" data-go="${t.room}" data-link="${esc(t.link||'')}">Edit in ${NAMES[t.room]}</button></div><div id="papers"></div><div id="bag"></div></div>`,{label:t.name});
  if(L.length||face){papers(L.length?L:[face],$('#papers',el)).catch(()=>{});bag(t,L.length?L:[face],$('#bag',el)).catch(()=>{})}
  U.paint(el,null,face);if(face)U.urlOf(face,500).then(U.tintOf).then(x=>U.paint(el,x,face))}

/* permits and bookings for the whole trip, gathered from its stops */
async function papers(L,e){const by=new Map();for(const p of L.slice(0,24)){const a=await A.about(p).catch(()=>null);for(const[k,v]of(a&&a.know)||[])if(/permit|registration|ticket|queue|trek|closure/i.test(k)){const x=by.get(k+v)||[k,v,[]];x[2].push(p.name);by.set(k+v,x)}}if(!by.size||!e.isConnected)return;
  e.innerHTML=`<div class="know"><h2>Sort out before you go</h2>${[...by.values()].map(([k,v,n])=>`<p><b>${esc(k)}</b> ${esc(v)} <span class="soft">For ${esc(listed(n.slice(0,4)))}${n.length>4?` and ${n.length-4} more`:''}.</span></p>`).join('')}<p class="soft">Rules change, so check the official site before you travel.</p></div>`}
/* one packing list for every kind of trip. It grows with the season, the height and what is on the way; ticks are kept in your account */
function packing(t,L,hi){const m=t.start?+t.start.slice(5,7):t.month>=0?t.month+1:0,has=f=>L.some(f),H=['ladakh','jammu-and-kashmir','himachal-pradesh','uttarakhand','sikkim','arunachal-pradesh'],hills=has(p=>H.includes(p.slug))||hi>2200,abroad=has(p=>!U.inIndia(p)),trek=has(p=>/Trek|Hike|trek|Peak/.test(p.cat||'')),edge=has(p=>p.room==='edge'),wet=m>=6&&m<=9&&!abroad&&!has(p=>/ladakh|rajasthan/.test(p.slug||'')),cold=hills&&(m>=10||m<=3||hi>3500||!m),hot=!hills&&!abroad&&m>=3&&m<=6,wild=has(p=>p.g==='wildlife'),sea=has(p=>p.g==='coast'||/Beach|Island/.test(p.cat||'')),pray=has(p=>p.g==='temple'||p.g==='buddhist');
  return[['Always',['ID card, and a photo of it on your phone','Phone charger and power bank','Some cash in small notes','Medicines you normally take','Water bottle',...(abroad?['Passport, with six months left on it','Visa and travel insurance','Plug adapter','A card that works abroad']:[])]],
   ['For the weather',[...(cold?['Warm jacket','Thermals','Cap, gloves and wool socks','Sunscreen and lip balm']:[]),...(wet?['Rain jacket or poncho','Quick-dry clothes','A dry bag for the phone']:[]),...(hot?['Sun hat and sunscreen','ORS sachets','Loose cotton clothes']:[]),...(!cold&&!wet&&!hot?['A light layer for the evening','Sunscreen']:[])]],
   ['For the places',[...(pray?['Clothes that cover shoulders and knees','A scarf','Socks for hot stone floors']:[]),...(sea?['Swimwear','Flip-flops','Towel']:[]),...(wild?['Clothes in dull colours','Binoculars','Safari booking and the ID used for it']:[]),...(has(p=>p.g==='caves')?['A torch']:[])]],
   ['On foot',trek?['Boots or shoes you have already walked in','Day pack with a rain cover','Head torch and spare batteries','Blister plasters and first aid','Two litres of water','Snacks',...(hi>3000?['Trekking poles','Sunglasses for glare','Ask a doctor about altitude medicine']:[]),...(wet?['Leech socks']:[])]:[]],['For the adventure',edge?['Fitness certificate if the operator asks','Insurance that covers it','Someone at home who has the plan']:[]]].filter(g=>g[1].length)}
async function bag(t,L,e){const M=await A.mountains().catch(()=>[]),hi=Math.max(0,...L.map(p=>p.high||(M.find(m=>A.nameOf(m)===A.nameOf(p)&&A.km(m,p)<20)||{}).high||0)),G=packing(t,L,hi),key='pack/'+t.room+'-'+(t.id||A.norm(t.name).replace(/ /g,'-')),all=G.flatMap(g=>g[1]),on=()=>ADV.one(key)||{},id=x=>A.norm(x).replace(/ /g,'_').slice(0,40);if(!e.isConnected)return;
  const n=()=>all.filter(x=>on()[id(x)]).length,say=()=>n()?`${n()} of ${all.length} packed`:`${all.length} things for this trip`;
  e.innerHTML=`<details class="bag"${n()&&n()<all.length?' open':''}><summary><span><b>What to pack</b><span data-n>${say()}</span></span>${ic('go')}</summary>${G.map(([k,a])=>`<h3>${k}</h3>${a.map(x=>`<label><input type="checkbox" data-p="${id(x)}"${on()[id(x)]?' checked':''}><span>${esc(x)}</span></label>`).join('')}`).join('')}</details>`;
  e.onchange=x=>{const b=x.target.closest('[data-p]');if(!b)return;ADV.put(key,Object.assign({},on(),{[b.dataset.p]:b.checked?1:0}));$('[data-n]',e).textContent=say();U.buzz()}}

/* where to go on a coming long weekend */
async function idea(w){const el=U.push('list',`${back}<div class="pad top2"><h1>${esc(w.names[0])} weekend</h1><p class="none">${VIEWS.span(w)}, ${w.len} days${w.leave?`, with ${U.wd(w.leave)} off`:''}.</p><div class="grid two">${U.spin}</div></div>`,{label:'Long weekend'}),L=await A.weekendPicks(A.from(),w).catch(()=>[]);if(!el.isConnected)return;$('.grid',el).innerHTML=L.map(x=>card(x.p,`${A.hm(x.h)} by road`)).join('')||'<p class="none">Nothing close enough in season then.</p>';U.wake(el)}

/* saves that are in one atlas and missing in its twin */
async function gaps(){const G=await H.gaps();if(!G.length)return;const b=U.panel(`<h2>${G.length===1?'One save':num(G.length)+' saves'} to copy across</h2><p class="none">These are in one atlas, and another lists the same place without your mark.</p><ul class="copyl">${G.slice(0,300).map(g=>`<li><b>${esc(g.name)}</b><span>${g.e.s==='b'?'Been':'Want to go'}, from ${NAMES[g.from]} to ${NAMES[g.to]}</span></li>`).join('')}</ul><div class="btns"><button class="btn" data-do="share">Copy ${G.length===1?'it':'all '+num(G.length)}</button><button class="btn quiet" data-do="leave">Leave ${G.length===1?'it':'them'}</button></div>`,'Copy saves across');
  b.onclick=async e=>{const d=e.target.closest('[data-do]');if(!d)return;d.disabled=true;if(d.dataset.do==='share'){await H.shareAll(G);U.say('Copied. You can undo it in Settings')}else H.leaveAll(G);U.shut();VIEWS.again()}}

const ago=t=>{const d=Math.round((A.day0()-A.day0(new Date(t)))/864e5),at=A.clock(new Date(t).getHours()+new Date(t).getMinutes()/60);return d<=0?'today at '+at:d===1?'yesterday at '+at:'on '+U.dm(new Date(t))};
async function settings(){const C=S.list(),n=S.passed(C),B=await H.backups(),c=B[B.length-1],l=H.lastBatch(),w=H.waiting()+ADV.waiting();
  const el=U.push('list',`${back}<div class="pad top2"><h1>Settings</h1>
   <ul class="rooms2 set2"><li>${VIEWS.origin('rowlike')}</li>
   <li><button data-backup><span><b>Save a backup file</b><span>${c?`A copy was also kept on this phone ${ago(c.t)}`:'Everything you have saved, in one file'}</span></span>${ic('share')}</button></li>
   ${l&&Date.now()-l.t<7*864e5?`<li><button data-undo><span><b>Undo the last copy</b><span>${l.n===1?'One save':num(l.n)+' saves'} copied across ${ago(l.t)}</span></span>${ic('x')}</button></li>`:''}
   ${w?`<li><p><span><b>${w===1?'One change':num(w)+' changes'} waiting</b><span>${(H.why||ADV.why)==='signin'?'Open The Great Atlas and sign in to send '+(w===1?'it':'them'):navigator.onLine?'Going out shortly':'Waiting for a signal'}</span></span></p></li>`:''}
   <li><button data-offline><span><b>Offline</b><span>${(S.read('safarnama:keep',{})).on?'Your list and trips are kept on this phone':'Keep your list and trips on this phone'}</span></span>${ic('go')}</button></li>
   <li><button data-key><span><b>Claude, for Ask and the coach</b><span>${ADV.key()?'On, with the key on this phone':'Off. It needs your own Claude API key'}</span></span>${ic('go')}</button></li>
   <li><button data-go="test"><span><b>Phone test</b><span>${n} of ${C.length} checks passed</span></span>${ic('go')}</button></li></ul>
   <p class="none">Save a place here or in any atlas and it goes to every atlas that lists it. Your own notes, dates and stars are never replaced by different ones. The original apps still work on their own.</p></div>`,{label:'Settings'});
  el.addEventListener('click',async e=>{if(e.target.closest('[data-key]'))key();if(e.target.closest('[data-offline]'))KEEPER.open();if(e.target.closest('[data-undo]')){H.undoAll();U.pop();U.say('Undone');VIEWS.again()}if(e.target.closest('[data-backup]')){const name=`safarnama-backup-${today()}.json`,file=new File([JSON.stringify({app:'safarnama',at:new Date().toISOString(),saves:H.snapshot()})],name,{type:'application/json'});
    try{if(navigator.canShare&&navigator.canShare({files:[file]})&&'ontouchend'in document)await navigator.share({files:[file],title:name});else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);U.say('Backup saved')}}catch(x){if(!x||x.name!=='AbortError')U.say('The file could not be made. Try again')}}})}

/* the coach runs on Claude, and outside claude.ai that takes a key of your own */
function key(){const on=!!ADV.key(),b=U.panel(`<h2>Claude, for Ask and the coach</h2><p class="none">Ask answers from your atlases without it. With a key, Ask can also pass a question to Claude, and Claude writes the coach, the Monday note and story drafts. Here that runs on your own Claude API key, and Anthropic bills you for what it uses. The key stays on this phone. It is not synced or put in a backup.</p><form class="visit3"><label>API key<input name="k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${on?'A key is saved. Paste a new one to replace it':'sk-ant-…'}"></label><div class="btns"><button class="btn">Save key</button>${on?'<button class="btn quiet" type="button" data-off>Remove key</button>':'<a class="btn quiet" href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Get a key</a>'}</div></form>`,'Claude key'),f=$('form',b);
  f.onsubmit=e=>{e.preventDefault();const k=f.k.value.trim();if(!/^sk-ant-/.test(k)){U.say('A Claude key starts with sk-ant-');return}ADV.setKey(k);U.shut();U.say('Claude is on')};f.onclick=e=>{if(e.target.closest('[data-off]')){ADV.setKey('');U.shut();U.say('Key removed')}}}

function want(p,on){U.setMark(p,on?'w':'');U.hearts();U.buzz();if('state'in p)p.state=on?'want':'';H.mark(p,on?'w':'').then(n=>{if(!n){U.setMark(p,on?'':'w');U.hearts();U.say('That could not be saved')}else U.say(on?'Saved to Want to go':'Removed from your list')})}
/* hold a place anywhere to act on it without opening it */
function quick(p){if(!p||p.own)return;const w=U.wanted(p),b=U.been(p),edge=p.room==='edge',b2=U.panel(`<div class="qhead">${U.pic(p,330,'sq')}<div><h2>${esc(p.name)}</h2><p class="none">${esc(edge?ADV.sub(p):[p.area,U.away(p)].filter(Boolean).join(', '))}</p></div></div>
  <ul class="rooms2 qk">${[['w','mine',w?'Remove from Want to go':'Want to go'],edge?['log','check','Done it']:['b','check',b?'Not been after all':'Been'],edge?['goal','flag','Set a goal']:['t','route','Add to a trip'],p.lat!=null?['d','near','Directions']:0,['s','share','Share']].filter(Boolean).map(([k,i,t])=>`<li><button data-k="${k}">${ic(i)}<b>${t}</b></button></li>`).join('')}</ul>`,p.name);
  b2.onclick=async e=>{const q=e.target.closest('[data-k]');if(!q)return;const k=q.dataset.k,at=p.lat!=null?`${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`:'';b2.onclick=null;U.shut();
    if(k==='w')want(p,!w);if(k==='b'){U.setMark(p,b?'':'b');U.hearts();U.buzz();H.mark(p,b?'':'b',b?null:{d:today()}).then(n=>U.say(n?b?'Removed from Been':'Marked as been today':'That could not be saved'))}
    if(k==='t')H.doors(p).then(D=>trips(p,D));if(k==='log'||k==='goal')SHELL.open('edge',`!${k}/${p.key}`);if(k==='d')window.open(`https://www.google.com/maps/dir/?api=1&destination=${at}`,'_blank','noopener');
    if(k==='s'){const url=at?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name+' '+at)}`:'';try{if(navigator.share)await navigator.share({title:p.name,text:`${p.name}, ${p.area}`,...(url?{url}:{})});else{await navigator.clipboard.writeText(`${p.name}, ${p.area} ${url}`.trim());U.say('Copied')}}catch(x){}}}}

/* taps on any place or heart, on any page */
document.addEventListener('click',e=>{const h=e.target.closest('[data-heart]'),o=e.target.closest('[data-place]');
  if(e.target.closest('[data-back]')){U.up();return}
  if(h){e.stopPropagation();want(U.at(+h.dataset.heart),h.getAttribute('aria-pressed')!=='true');return}
  if(o)open(U.at(+o.dataset.place),{fade:!!o.dataset.hero})});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(window.SHELL&&SHELL.now())SHELL.leave();else U.pop()}});
window.PLACE={quick,open,trip,idea,gaps,settings,key};
})();
