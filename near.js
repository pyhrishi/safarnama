/* Near me: a map you can thumb through, or the same places as a list. It starts from home or from where you are, and can start from
   anywhere you move it to. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,P=window.PREFS,G=window.GUARD,{$,$$,esc,num,ic}=U;
const KINDS=[['all','Everything'],['hills','Hills',p=>p.g==='hills'||p.room==='peaks'],['water','Water',p=>p.g==='water'||p.g==='coast'],['heritage','Heritage',p=>p.g==='heritage'||p.g==='caves'],['temple','Temples',p=>p.g==='temple'||p.g==='buddhist'],['wildlife','Wildlife',p=>p.g==='wildlife'],['culture','Culture',p=>p.g==='culture']];
const FAR=[[0,'Any distance'],[.5,'30 min'],[1,'1 hour'],[3,'3 hours']],MEM='safarnama:near';
let v=null,map=null,L1=null,pins=[],NL=[],on=0,spotAt=null,m=Object.assign({k:'all',h:0,now:0,new:0,list:0},S.read(MEM,{})),run=0;
const keep=()=>S.write(MEM,{k:m.k,h:m.h,now:m.now,new:m.new,list:m.list}),from=()=>spotAt||A.from(),month=()=>new Date().getMonth()+1;
const lib=()=>window.L?Promise.resolve():new Promise((ok,no)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='vendor/leaflet.css';document.head.append(c);const s=document.createElement('script');s.src='vendor/leaflet.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const hours=p=>A.drive(from(),p),away=p=>{const h=hours(p);return h<=9?A.hm(h)+' away':U.dist(A.road(from(),p))+' away'};

function shell(){const chip=(a,k,t,p)=>`<button data-${a}="${k}" aria-pressed="${p}">${t}</button>`;
  v.innerHTML=`<div id="map" role="group" aria-label="Map. The places on it are listed below, nearest first"></div>
   <div class="ntop"><div class="nrow"><h1>Near me</h1><span class="ends">${VIEWS.origin('glass')}<button class="glass round2" data-act="ask" aria-label="Search or ask a question">${ic('search')}</button></span></div>
    <div class="chips glassy" role="group" aria-label="Kind of place">${KINDS.map(([k,t])=>chip('nk',k,t,k===m.k)).join('')}</div>
    <div class="chips glassy thin" role="group" aria-label="How far, and which">${FAR.map(([h,t])=>chip('nh',h,t,h===m.h)).join('')}${chip('nt','now','In season',!!m.now)}${chip('nt','new','Not been yet',!!m.new)}</div></div>
   <button class="glass here2" data-n1="area" hidden>Search this part of the map</button>
   <div class="nbtn" role="group" aria-label="Map"><button class="glass round2" data-n1="in" aria-label="Zoom in">${ic('plus')}</button><button class="glass round2" data-n1="out" aria-label="Zoom out">${ic('minus')}</button><button class="glass round2" data-n1="back" aria-label="Back to where distances start">${ic('here')}</button><button class="glass round2" data-n1="hill" aria-label="Show the shape of the hills" aria-pressed="false">${ic('hills')}</button><button class="glass round2" data-n1="list" aria-label="Show as a list" aria-pressed="${!!m.list}">${ic('list')}</button></div>
   <div class="nfoot"><p class="spotn" hidden></p><div class="cards" tabindex="0" role="group" aria-label="Places near you"></div></div><div class="nlist" hidden></div>`;
  v.onclick=click;const c=$('.cards',v);let t=0;c.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const w=c.firstElementChild?c.firstElementChild.offsetWidth+12:1;pick(Math.round(c.scrollLeft/w),true)},90)},{passive:true})}

function click(e){const q=s=>e.target.closest(s);let b;
  if(b=q('[data-nk]')){m.k=b.dataset.nk;$$('[data-nk]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(b=q('[data-nh]')){m.h=+b.dataset.nh;$$('[data-nh]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(b=q('[data-nt]')){const k=b.dataset.nt;m[k]=m[k]?0:1;b.setAttribute('aria-pressed',!!m[k])}
  else if(b=q('[data-n1]')){const k=b.dataset.n1;
    if(k==='in'||k==='out'){if(map)map[k==='in'?'zoomIn':'zoomOut']();return}
    if(k==='area'){const c=map.getCenter();spotAt={name:'the middle of the map',lat:c.lat,lng:c.lng,moved:1};b.hidden=true;return fill(true)}
    if(k==='back'){spotAt=null;return fill()}
    if(k==='hill'){const y=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',y);hills(y);return}
    if(k==='list'){m.list=m.list?0:1;b.setAttribute('aria-pressed',!!m.list);keep();show();return}return}
  else return;U.buzz();keep();fill()}

/* the shape of the land, laid over the streets */
let shade=null;function hills(y){if(!map)return;if(shade){shade.remove();shade=null}if(y)shade=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',{maxZoom:16,opacity:.55,className:'shade',attribution:'Hills: Esri'}).addTo(map)}

async function pool(){const[I,K,W]=await Promise.all([A.india(),A.peaks().catch(()=>[]),A.world()]);return[...I.filter(p=>p.checked),...K,...W]}
async function fill(stay){const me=++run,o=from(),T={icon:0,top:1,gem:2},f=(KINDS.find(x=>x[0]===m.k)||[])[2]||(()=>true);await U.marks();let all;try{all=await pool()}catch(e){$('.cards',v).innerHTML='<p class="none">The places did not load. Try again when there is a signal.</p>';return}if(me!==run)return;
  const ok=p=>f(p)&&(!m.now||A.inSeason(p,month()))&&(!m.new||!U.been(p)),box=r=>{const seen=A.sorter(15),out=[];for(const p of all){if(p.lat==null||Math.abs(p.lat-o.lat)>r/110||!ok(p))continue;const d=A.km(o,p);if(d>r)continue;const old=seen.hit(p);seen.add(p,old||p);if(old)continue;out.push({p,d})}return out};
  /* a time limit is a promise, so it is kept by the clock and not by the crow */
  let r=m.h?m.h*62:60;NL=box(r);if(m.h)NL=NL.filter(x=>A.drive(o,x.p)<=m.h);else while(NL.length<18&&r<300)NL=box(r*=1.6);
  NL=NL.sort((a,b)=>(T[a.p.tier]??1)*r*.35+a.d-((T[b.p.tier]??1)*r*.35+b.d)).slice(0,60).sort((a,b)=>a.d-b.d).map(x=>x.p);
  const c=$('.cards',v),say=$('.spotn',v);say.hidden=!o.moved;say.innerHTML=o.moved?'From the middle of the map. <button class="lnk" data-n1="back">Start from home again</button>':'';
  c.innerHTML=NL.map((p,i)=>`<div class="mini"><button class="mm" data-place="${U.ref(p)}" data-n="${i}">${U.pic(p,330)}<span><b>${esc(p.name)}</b><span>${esc(p.cat||'Place')}, ${esc(away(p))}</span></span></button><a class="go2" ${U.way(p)} aria-label="Directions to ${esc(p.name)}">${ic('near')}</a></div>`).join('')+(NL.length?'':`<div class="mini"><p class="none">${m.h||m.now||m.new?'Nothing fits all of that here. Loosen one of the filters.':'Nothing here. Move the map or start from somewhere else.'}</p></div>`)+`<div class="mini"><button class="mm scan" data-go="near" data-link="?around=${o.lat.toFixed(4)},${o.lng.toFixed(4)},${encodeURIComponent(o.live?'Here':o.name)}">${ic('here')}<span><b>Look for more</b><span>Scan everything within 300 km</span></span></button></div>`;c.scrollLeft=0;U.wake(c);
  $('.nlist',v).innerHTML=`<ul class="rows">${NL.map(p=>U.row(p,`${esc(p.cat||'Place')}, ${esc(away(p))}`)).join('')||'<li class="none">Nothing fits all of that here.</li>'}</ul>`;U.tell(`${NL.length} place${NL.length===1?'':'s'}, nearest first`);show();
  try{await lib()}catch(e){return}if(me!==run)return;draw(stay)}
function show(){$('.nlist',v).hidden=!m.list;$('.nfoot',v).hidden=!!m.list;v.classList.toggle('listed',!!m.list);if(m.list)U.wake($('.nlist',v));else if(map)setTimeout(()=>map.invalidateSize(),30)}

/* ---------- pins ---------- */
const look=p=>U.been(p)?'been':U.wanted(p)?'want':'';
const icon=(p,i)=>L.divIcon({className:`pin2 ${look(p)}${i===on?' on':''}`,iconSize:[44,44],html:`<i>${ic(look(p)==='been'?'check':look(p)==='want'?'mine':U.kind(p))}</i>`});
function draw(stay){const o=from();
  if(!map){map=L.map('map',{zoomControl:false,attributionControl:true,zoomAnimation:!U.calm(),fadeAnimation:!U.calm()});map.attributionControl.setPrefix('');L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);L1=L.layerGroup().addTo(map);
    map.on('zoomend',group);let moved=0;map.on('dragstart',()=>moved=1);map.on('moveend',()=>{if(!moved)return;moved=0;const c=map.getCenter(),f=from(),b=$('[data-n1=area]',v),w=map.getBounds();if(b)b.hidden=A.km(f,{lat:c.lat,lng:c.lng})<A.km({lat:w.getNorth(),lng:c.lng},{lat:w.getSouth(),lng:c.lng})*.22})}
  $('[data-n1=area]',v).hidden=true;on=0;map.invalidateSize();
  if(!stay){const b=L.latLngBounds([[o.lat,o.lng],...NL.slice(0,14).map(p=>[p.lat,p.lng])]);map.fitBounds(b,{paddingTopLeft:[34,210],paddingBottomRight:[60,190],animate:false,maxZoom:12})}
  group();pick(0)}
/* pins that would cover one another are one pin with a number; tapping it goes closer */
function group(){if(!map)return;L1.clearLayers();pins=[];const o=from();
  /* rings: about how far an hour, two and four take you, by road */
  for(const h of[1,2,4]){const r=h*37000;L.circle([o.lat,o.lng],{radius:r,interactive:false,className:'ring'}).addTo(L1);L.marker([o.lat+r/111320,o.lng],{interactive:false,keyboard:false,icon:L.divIcon({className:'ringt',iconSize:[70,18],html:h===1?'1 hour':h+' hours'})}).addTo(L1)}
  const C=[];NL.forEach((p,i)=>{const q=map.latLngToLayerPoint([p.lat,p.lng]),c=C.find(c=>Math.hypot(c.q.x-q.x,c.q.y-q.y)<30);if(c)c.i.push(i);else C.push({q,i:[i]})});
  C.forEach((c,n)=>{const i=c.i.includes(on)?on:c.i[0],p=NL[i],many=c.i.length>1&&!c.i.includes(on);
    const mk=L.marker([p.lat,p.lng],{keyboard:false,riseOnHover:true,zIndexOffset:i===on?1000:0,icon:many?L.divIcon({className:'pin2 many',iconSize:[44,44],html:`<i>${c.i.length}</i>`}):icon(p,i)}).addTo(L1);
    if(!U.calm()){const e=mk.getElement();if(e)e.style.setProperty('--n',Math.min(n,18))}
    if(i===on&&!many)mk.bindTooltip(esc(p.name),{permanent:true,direction:'top',offset:[0,-20],className:'pint'}).openTooltip();
    mk.on('click',()=>{if(many&&map.getZoom()<15)return map.fitBounds(L.latLngBounds(c.i.map(k=>[NL[k].lat,NL[k].lng])),{padding:[70,120],maxZoom:15,animate:!U.calm()});const card=$('.cards',v).children[i];if(card)$('.cards',v).scrollTo({left:card.offsetLeft-20,behavior:U.calm()?'auto':'smooth'});pick(i)});pins[i]=mk});
  L.marker([o.lat,o.lng],{icon:L.divIcon({className:o.moved?'me mid':'me',iconSize:[20,20]}),interactive:false,keyboard:false}).addTo(L1)}
function pick(i,move){if(!NL[i]||!map)return;const was=on;on=i;if(was!==i||!move)group();const p=NL[i];if(move){const s=map.getSize(),q=map.latLngToContainerPoint([p.lat,p.lng]);if(q.x<30||q.x>s.x-60||q.y<200||q.y>s.y-190)map.panTo([p.lat,p.lng],{animate:!U.calm()})}}

async function draw0(el){v=el;if(!$('#map',v)){shell();spotAt=null}else $('.from',v).outerHTML=VIEWS.origin('glass');spotAt=null;await fill()}
window.NEAR={draw:draw0,fit(){if(map)setTimeout(()=>map.invalidateSize(),30)},again:()=>v&&$('#map',v)&&group(),lib};
})();
