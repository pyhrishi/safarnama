/* A place, opened: the same stone for every atlas. Its cap is the atlas's colour, its face says what the place is,
   whether this weekend suits it, and what you have done there. Marks made here go to every atlas that lists it. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,H=window.SHARE,U=window.UI,{esc,listed,ROOM}=U;
const d=document.createElement('dialog');d.className='sheet';d.setAttribute('aria-labelledby','shT');document.body.append(d);
let P=null,E=null,D=[],changed=false,turn=0;
const $=s=>d.querySelector(s);
const CHECK='<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6 9.8 17.4 19.4 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CLOSE='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const head=(room,name,area)=>`<header class="lid ${room}"><button class="shut" data-shut aria-label="Close">${CLOSE}</button><h2 id="shT" tabindex="-1">${esc(name)}</h2><p>${esc(area)}</p></header>`;
const show=()=>{if(!d.open){d.showModal();d.scrollTop=0}const t=$('#shT');if(t)t.focus({preventScroll:true})};

async function open(p){
  const me=++turn;P=p;E=null;D=[];const room=p.rooms?p.rooms[0].id:p.room;
  d.innerHTML=head(room,p.name,p.area)+'<div class="face"><div class="loading"><span class="kerb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div></div>';show();
  const[doors,e]=await Promise.all([H.doors(p),H.stateOf(p)]);if(me!==turn)return;
  D=doors;E=e;const full=D.find(x=>x.room==='india')||D[0]||p,o=A.from(),near=p.lat!=null?A.km(o,p):null;
  const far=near==null?'':U.byRoad(Object.assign({room:full.room},p))?`${U.num(A.road(o,p))} km by road from ${esc(o.name)}${A.drive(o,p)<=14?`, about ${A.hm(A.drive(o,p))}`:''}`:`${U.num(near)} km from ${esc(o.name)} in a straight line`;
  $('.face').innerHTML=`${far?`<p class="far2">${far}</p>`:''}<p class="why" id="shW"></p>
   <div class="pick"><button data-s="w">${U.HEART}Want to go</button><button data-s="b">${CHECK}Been</button></div>
   <p class="kept" id="shK" role="status"></p>
   <form class="visit" id="shV" hidden></form>
   <div class="mine4" id="shP" hidden></div>
   <dl><div id="shWx" hidden><dt>This weekend</dt><dd></dd></div>${A.best(full)?`<div><dt>Season</dt><dd>${esc(A.best(full))}</dd></div>`:''}</dl>
   <div id="shT2"></div>
   <div class="btns">${D.map((q,i)=>`<button class="btn${i?' quiet':''}" data-go="${q.room}" data-link="${esc(q.link)}">Open in ${ROOM[q.room]}</button>`).join('')}</div>`;
  paint();trips();photos(me);
  if(D.some(x=>x.room==='india'))A.why(D.find(x=>x.room==='india')).then(t=>{if(me===turn&&t)$('#shW').textContent=t});
  if(p.lat!=null)A.weekendSky(p).then(t=>{if(me!==turn||!t)return;$('#shWx').hidden=false;$('#shWx dd').textContent=t}).catch(()=>{});
}
function paint(){
  d.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',E.s===b.dataset.s));
  const k=$('#shK'),n=D.map(q=>ROOM[q.room]);k.textContent=!n.length?'':E.s?`${n.length>1?'Saved in':'Kept in'} ${listed(n)}.`:n.length>1?`A save here goes to ${listed(n)}.`:'';
  const f=$('#shV');f.hidden=E.s!=='b';if(E.s!=='b'){f.innerHTML='';return}
  const month=/^\d{4}-\d\d$/.test(E.d);
  f.innerHTML=`<label>When<input type="${month?'month':'date'}" name="d" value="${esc(E.d)}" max="${month?A.ymd(new Date()).slice(0,7):A.ymd(new Date())}"></label>
   <div class="stars" role="group" aria-label="Stars">${[1,2,3,4,5].map(i=>`<button type="button" data-star="${i}" aria-pressed="${E.r>=i}" aria-label="${i} star${i>1?'s':''}"><svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1-5.4-3-5.4 3 1.1-6.1L3.2 9.6l6.1-.8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></button>`).join('')}</div>
   <label class="wide">Note<textarea name="n" rows="3" maxlength="2000" placeholder="What made it worth going?">${esc(E.n)}</textarea></label>`}
const set=(s,v)=>{E=Object.assign({},E,{s},v||{});changed=true;return H.mark(P,s,v)};

/* add to a trip that already lives in one of these atlases, or start one there */
async function trips(){const me=turn,ok=D.filter(q=>q.room==='india'||q.room==='world');if(!ok.length)return;const T=(await A.trips()).filter(t=>t.id&&ok.some(q=>q.room===t.room));if(me!==turn)return;
  const inn=T.filter(t=>(t.keys||[]).includes((ok.find(q=>q.room===t.room)||{}).key)),rest=T.filter(t=>!inn.includes(t));
  $('#shT2').innerHTML=`${inn.length?`<p class="kept">On ${listed(inn.map(t=>esc(t.name)))}.</p>`:''}<label class="trip"><span class="btn quiet">Add to a trip</span><select data-trip aria-label="Add to a trip"><option value="">Choose a trip</option>${rest.map(t=>`<option value="${t.room}|${esc(t.id)}">${esc(t.name)}, in ${ROOM[t.room]}</option>`).join('')}${ok.map(q=>`<option value="${q.room}|new">New trip in ${ROOM[q.room]}</option>`).join('')}</select></label>`}

/* photos you added in any atlas, if they are on this phone */
async function photos(me){const out=[];
  for(const q of D){try{
    if(q.room==='india')for(const k of(S.read('ita-v2',{}).photos||{})[q.key]||[])if(String(k).startsWith('l:'))out.push(await A.idb('ita-photos','p',o=>o.get(k)));
    if(q.room==='peaks')for(const j of await A.idb('summit-journal','j',o=>o.getAll())||[])if(j.id===q.key&&j.photo)out.push(j.photo);
    if(q.room==='near')out.push(await A.idb('radius','photos',o=>o.get(q.key)));
    if(q.room==='world'){const X=S.read('atlas10k-x',{}),ids=Object.keys(X).filter(k=>k.startsWith('f|')&&X[k][0]&&X[k][0].k===q.key).map(k=>k.slice(2)),j=(X['j|'+q.key]||[])[0];if(j&&j.ph)ids.push(j.ph);for(const i of ids)out.push(await A.idb('atlas-photos','thumb',o=>o.get(i)))}
  }catch(e){}}
  const L=out.filter(x=>x&&(typeof x==='string'||x instanceof Blob));if(me!==turn||!L.length)return;const b=$('#shP');b.hidden=false;
  for(const x of L.slice(0,12)){const i=new Image();i.alt='Your photo of '+P.name;i.src=typeof x==='string'?x:URL.createObjectURL(x);if(typeof x!=='string')i.onload=()=>URL.revokeObjectURL(i.src);b.append(i)}}

/* a trip, with every stop */
async function trip(t){const me=++turn;P=null;D=[];d.innerHTML=head(t.room,t.name,[t.start?U.onDay(t.start):t.month>=0?A.MON[t.month]:'No date yet','in '+ROOM[t.room]].join(', '))+'<div class="face"></div>';show();
  const L=t.places||(await Promise.all((t.keys||[]).map(k=>A.find(t.room,k)))).filter(Boolean);if(me!==turn)return;await U.marks();
  let km=0;for(let i=1;i<L.length;i++)if(L[i].lat!=null&&L[i-1].lat!=null)km+=A.road(L[i-1],L[i]);const missing=t.stops-L.length;
  const map=L.filter(p=>p.lat!=null).slice(0,10),pt=p=>`${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`;
  $('.face').innerHTML=`<p class="far2">${t.stops||'No'} stop${t.stops===1?'':'s'}${km&&t.room!=='world'?`, about ${U.num(km)} km between them by road`:''}</p>
   <ol class="rows stops">${L.map(p=>U.row(Object.assign({rooms:[{id:p.room,key:p.key,link:p.link}]},p))).join('')}</ol>${missing>0&&L.length?`<p class="kept">${missing} stop${missing===1?' is':'s are'} not on this phone. Open ${ROOM[t.room]} to see all of them.</p>`:''}
   <div class="btns">${map.length>1&&t.room!=='world'?`<a class="btn quiet" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${pt(map[0])}&destination=${pt(map[map.length-1])}${map.length>2?'&waypoints='+map.slice(1,-1).map(pt).join('%7C'):''}&travelmode=driving">Route in Google Maps</a>`:''}<button class="btn" data-go="${t.room}" data-link="${esc(t.link||'')}">Open in ${ROOM[t.room]}</button></div>`}

d.addEventListener('click',e=>{
  if(e.target===d||e.target.closest('[data-shut]')){d.close();return}
  if(e.target.closest('[data-go]')){changed=false;d.close();return}                          // the shell opens the room
  const s=e.target.closest('[data-s]'),r=e.target.closest('[data-star]'),o=e.target.closest('[data-place]'),h=e.target.closest('[data-heart]');
  if(o){open(U.shownAt(+o.dataset.place));return}
  if(h){const p=U.shownAt(+h.dataset.heart),on=h.getAttribute('aria-pressed')!=='true';h.setAttribute('aria-pressed',on);changed=true;H.mark(p,on?'w':'');return}
  if(s&&E){const v=E.s===s.dataset.s?'':s.dataset.s;set(v,v==='b'&&!E.d?{d:A.ymd(new Date())}:null);paint();$(`[data-s="${s.dataset.s}"]`).focus();return}
  if(r){const n=+r.dataset.star,v=E.r===n?0:n;set('b',{r:v});paint();$(`[data-star="${n}"]`).focus()}});
d.addEventListener('change',e=>{const t=e.target;
  if(t.name==='d')set('b',{d:t.value});
  if(t.name==='n')set('b',{n:t.value.trim()});
  if(t.matches('[data-trip]')&&t.value){const[room,id]=t.value.split(/\|(.*)/s),q=D.find(x=>x.room===room),nw=id==='new',tid=nw?Date.now().toString(36):id;H.addTrip(room,tid,q.key,nw?`${P.name} trip`:'');changed=true;trips()}});
d.addEventListener('submit',e=>e.preventDefault());
d.addEventListener('close',()=>{turn++;const n=d.querySelector('[name=n]');if(n&&E&&n.value.trim()!==E.n)set('b',{n:n.value.trim()});d.innerHTML='';if(changed){changed=false;VIEWS.again()}});
window.PLACE={open,trip};
})();
