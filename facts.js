/* Small things worth knowing about a place, from data the India atlas already publishes: its name in its own script, useful phrases,
   the dish it is known for, the nearest station and airport. And what is around a spot on the map right now, from OpenStreetMap. */
(function(){
'use strict';
const A=window.ATLAS,S=window.SAFAR,G=window.GUARD,D='/india-travel-atlas/data/';
const once=f=>{let p;return()=>p||(p=f().catch(e=>{p=null;throw e}))},get=async u=>{const r=await fetch(D+u);if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const local=once(()=>get('local.json')),phr=once(()=>get('phrases.json')),food=once(()=>get('food.json')),reach=once(()=>get('reach.json'));
const inKey=p=>{const r=(p.rooms||[{id:p.room,key:p.key}]).find(r=>r.id==='india');return r?String(r.key).split(':'):p.slug?[p.slug,'']:null};
/* {t: the name in the script used there, l: its language code, hi: the name in Hindi} */
async function nameIn(p){const k=inKey(p);if(!k)return null;const L=(await local())[k[0]];if(!L)return null;const x=(L.p||{})[k[1]];if(!x)return null;return{l:L.l||'hi',t:x[0]||x[1]||'',hi:x[1]||''}}
async function phrases(p){const k=inKey(p);if(!k)return null;const[L,P]=[(await local())[k[0]],await phr()],c=L&&L.l&&P[L.l]?L.l:'hi',x=P[c];return x&&x.t?{n:x.n,v:x.v,l:c,L:P.en.map((e,i)=>({en:e.replace('{L}',x.n),t:x.t[i],r:(x.r||[])[i]||''})).filter(y=>y.t)}:null}
/* what the place is known for eating: the district's own dish first, then the state's */
async function dishes(p){const k=inKey(p);if(!k)return[];const L=(await food())[k[0]]||[],d=String(p.area||'').split(', ')[0];return[...L.filter(x=>x[2]&&x[2].split('|').includes(d)),...L.filter(x=>!x[2])].slice(0,4).map(x=>({n:x[0],w:x[1],own:!!x[2]}))}
/* the nearest railway station with regular trains, and the nearest airport with flights */
async function gates(p){const k=inKey(p);if(!k)return null;const R=await reach(),P=Array.isArray(R.p)?Object.fromEntries(R.p):R.p,x=(P[k[0]]||{})[k[1]];if(!x)return null;const s=R.st[x[0]],a=R.ap[x[2]];return{st:s&&{n:s[0],c:s[1],km:x[1],lat:s[2],lng:s[3]},ap:a&&{n:a[0],c:a[1],km:x[3],lat:a[2],lng:a[3]}}}

/* ---------- plain words ---------- */
const SHORT=[['ILP','Inner Line Permit'],['ASI','Archaeological Survey of India'],['RTO','regional transport office'],['KSTDC','Karnataka’s state tourism company'],['GMVN','Garhwal’s state guest houses'],['KMVN','Kumaon’s state guest houses'],['SDM','sub-divisional magistrate'],['BRO','Border Roads Organisation'],['PAP','Protected Area Permit']];
/* the first time a short form appears, say what it stands for; and drop phonetic codes, which nobody reads */
function plain(t){t=String(t||'').replace(/\s*\(([^()]*?)\)/g,(m,x)=>{if(!/[\u0250-\u02af\u02b0-\u02ff]|\bIPA\b|\bpronunciation\b/i.test(x))return m;const keep=x.split(/[;,]\s*/).filter(y=>y&&!/[\u0250-\u02af\u02b0-\u02ff]|IPA|pronunciation|^\s*\[/i.test(y)).map(y=>y.replace(/\s*:\s*$/,'').trim()).filter(y=>y.length>2&&!/^(Kannada|Hindi|Marathi|Tamil|Telugu|Malayalam|English|or)$/i.test(y));return keep.length?` (${keep.join(', ')})`:''}).replace(/\s*\[[^\]]*[\u0250-\u02af][^\]]*\]/g,'').replace(/ {2,}/g,' ').replace(/ ([,.;])/g,'$1');
  for(const[a,b]of SHORT){const re=new RegExp(`\\b${a}\\b`);if(re.test(t)&&!t.toLowerCase().includes(b.toLowerCase()))t=t.replace(re,`${a} (${b})`)}return t}
/* words in an Indian script are marked with their language, so they are spoken properly */
const SCRIPT=[[/[\u0900-\u097f][\u0900-\u097f\s\u200c\u200d]*/g,'hi'],[/[\u0c80-\u0cff][\u0c80-\u0cff\s\u200c\u200d]*/g,'kn'],[/[\u0b80-\u0bff][\u0b80-\u0bff\s]*/g,'ta'],[/[\u0c00-\u0c7f][\u0c00-\u0c7f\s]*/g,'te'],[/[\u0d00-\u0d7f][\u0d00-\u0d7f\s\u200c\u200d]*/g,'ml'],[/[\u0980-\u09ff][\u0980-\u09ff\s]*/g,'bn'],[/[\u0a80-\u0aff][\u0a80-\u0aff\s]*/g,'gu'],[/[\u0a00-\u0a7f][\u0a00-\u0a7f\s]*/g,'pa'],[/[\u0b00-\u0b7f][\u0b00-\u0b7f\s]*/g,'or']];
function mixed(t){let h=esc(t);if(!/[\u0900-\u0d7f]/.test(h))return h;for(const[re,l]of SCRIPT)h=h.replace(re,m=>`<span lang="${l}">${m.trimEnd()}</span>${m.slice(m.trimEnd().length)}`);return h}
/* height and heat, said once, with who should ask a doctor. The CDC puts the start of altitude illness at about 2,500 metres */
function body(p,high,hi){const L=[];if(high>=2500)L.push(['Height',`At ${Math.round(high).toLocaleString('en-IN')} m thin air can make anyone ill. Go up over days, not hours, and come down if a headache gets worse. The CDC counts the risk from about 2,500 m. With heart or lung trouble, or a baby on the way, ask a doctor first.`]);if(hi>=38)L.push(['Heat',`Days reach about ${Math.round(hi)}°. See things before 11 and after 4, carry more water than you think, and ask a doctor first if you have heart trouble.`]);return L}

/* ---------- what is around, right now (OpenStreetMap, through Overpass) ---------- */
const WANT={food:'["amenity"~"^(restaurant|cafe|fast_food)$"]["name"]',fuel:'["amenity"="fuel"]',charge:'["amenity"="charging_station"]',toilet:'["amenity"="toilets"]',stay:'["tourism"~"^(hotel|guest_house|hostel|resort|chalet|camp_site)$"]["name"]',hospital:'["amenity"~"^(hospital|clinic)$"]["name"]',police:'["amenity"="police"]',water:'["amenity"="drinking_water"]',atm:'["amenity"~"^(atm|bank)$"]'};
/* where you stand, and places of your own, go out rounded to about a kilometre */
const dp=p=>p.live||p.soft?2:4;
const OK='safarnama:osm',HOSTS=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
/* pts: one spot, or a line of them; r in metres. Kept a week. Null when it could not be asked */
async function around(kind,pts,r=3000,max=40){const P=(Array.isArray(pts)?pts:[pts]).filter(p=>p&&p.lat!=null).slice(0,40);if(!P.length)return[];const id=kind+r+P.map(p=>(+p.lat).toFixed(2)+(+p.lng).toFixed(2)).join('').slice(0,160),M=S.read(OK,{});if(M[id]&&Date.now()-M[id].t<6e8)return M[id].l;if(!navigator.onLine)return null;
  const q=`[out:json][timeout:18];nwr${WANT[kind]}(around:${r},${P.map(p=>`${(+p.lat).toFixed(dp(p))},${(+p.lng).toFixed(dp(p))}`).join(',')});out center tags ${max*3};`;
  for(const h of HOSTS){const c=new AbortController(),t=setTimeout(()=>c.abort(),14000);try{const x=await fetch(h,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'content-type':'application/x-www-form-urlencoded'},signal:c.signal});if(!x.ok)continue;const j=await x.json();if(!j||!Array.isArray(j.elements))continue;
      const l=j.elements.map(e=>{const g=e.tags||{},la=e.lat!=null?e.lat:e.center&&e.center.lat,ln=e.lon!=null?e.lon:e.center&&e.center.lon;return{n:String(g['name:en']||g.name||g.brand||g.operator||'').slice(0,80),lat:+la,lng:+ln,k:String(g.cuisine||g.tourism||'').replace(/[_;]/g,' ').slice(0,40),tel:String(g['contact:phone']||g.phone||'').replace(/[^\d+ ]/g,'').slice(0,18),web:G.web(g.website||g['contact:website']),st:String(g.stars||'').slice(0,3),w:g.wheelchair==='yes'?1:0,o:String(g.opening_hours||'').slice(0,60)}}).filter(e=>Number.isFinite(e.lat)&&Number.isFinite(e.lng)).slice(0,max*2);
      M[id]={t:Date.now(),l};const K=Object.keys(M).sort((a,b)=>M[a].t-M[b].t);while(K.length>24)delete M[K.shift()];S.write(OK,M);return l}catch(e){}finally{clearTimeout(t)}}
  return null}
/* the road between two places as a thin list of points, for drawing and for looking along */
const RK=new Map();async function line(P){P=P.filter(p=>p&&p.lat!=null).slice(0,20);if(P.length<2)return null;const id=P.map(p=>(+p.lat).toFixed(2)+','+(+p.lng).toFixed(2)).join(';');if(RK.has(id))return RK.get(id);if(!navigator.onLine)return null;const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${P.map(p=>`${(+p.lng).toFixed(dp(p))},${(+p.lat).toFixed(dp(p))}`).join(';')}?overview=simplified&geometries=geojson`,{signal:c.signal});if(!r.ok)return null;const j=await r.json(),x=j.routes&&j.routes[0];if(!x||!x.geometry||!Array.isArray(x.geometry.coordinates))return null;const L=x.geometry.coordinates.filter(q=>Number.isFinite(q[0])&&Number.isFinite(q[1])).map(q=>({lat:q[1],lng:q[0]})),o={L,km:Math.round(x.distance/1000),h:x.duration/3600*1.5};RK.set(id,o);return o}catch(e){return null}finally{clearTimeout(t)}}
/* points along a line, about so many kilometres apart */
function along(L,step=25){const o=[];let d=step;for(let i=0;i<L.length;i++){if(i){const a=L[i-1],b=L[i],k=A.km(a,b),n=Math.floor(k/step);for(let j=1;j<n;j++)o.push({lat:a.lat+(b.lat-a.lat)*j/n,lng:a.lng+(b.lng-a.lng)*j/n});d=n>1?step:d+k}if(d>=step){o.push(L[i]);d=0}}return o}
window.FACTS={nameIn,phrases,dishes,gates,plain,mixed,body,around,line,along,WANT};
})();
