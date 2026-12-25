/* Your records: a backup you can save and bring back, a month of history to put things back from, more than one visit to a place,
   files other apps can read, and places brought in from Google. Nothing here writes to an atlas directly: a restore goes through the
   same queue as a tap (share.js), so it reaches every phone and never fights with sync. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,H=window.SHARE,G=window.GUARD,{$,$$,esc,num,listed,ic}=U;
const back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`,ROOMS=['india','world','peaks','near'],J=JSON.stringify,DAY=864e5;
const today=()=>A.ymd(new Date());

/* ---------- what changed lately, kept for thirty days ---------- */
const HK='safarnama:hist',hist=()=>S.read(HK,[]).filter(x=>x&&Date.now()-x.t<30*DAY),plain=e=>({s:e&&e.s||'',d:e&&e.d||'',r:e&&e.r||0,n:e&&e.n||''});
/* note a change you made, and hand back a way to undo it */
function did(p,was,is){was=plain(was);is=plain(is);if(J(was)===J(is))return()=>{};const L=hist(),e={t:Date.now(),name:p.name,area:p.area||'',room:p.room,key:p.key,lat:p.lat,lng:p.lng,R:(p.rooms||[{id:p.room,key:p.key,link:p.link}]).map(r=>({id:r.id,key:r.key,link:r.link})),was,is};
  /* typing a note is one change, not fifty */
  const l=L[0];if(l&&l.room===e.room&&l.key===e.key&&l.is.s===e.is.s&&Date.now()-l.t<12e4){l.is=is;l.t=e.t}else L.unshift(e);S.write(HK,L.slice(0,200));return()=>putBack(e)}
function putBack(e){const p={room:e.room,key:e.key,name:e.name,area:e.area,lat:e.lat,lng:e.lng,rooms:e.R.map(r=>Object.assign({},r))},w=e.was;U.ref(p);U.setMark(p,w.s);U.hearts();H.mark(p,w.s,w.s==='b'?{d:w.d,r:w.r,n:w.n}:null);did(p,e.is,w);for(const s of U.stack)if(s.el.remark)s.el.remark();U.say(w.s?`${e.name} is back as it was`:`${e.name} is off your lists again`)}
/* ask before taking away something with your own words or stars on it */
function sure(p,e,go){const has=[e.r?`${e.r} star${e.r===1?'':'s'}`:'',e.n?'your note':'',e.pics?`${num(e.pics)} photo${e.pics===1?'':'s'}`:''].filter(Boolean);if(!has.length)return go();
  const b=U.panel(`<h2>Take ${esc(p.name)} off Been?</h2><p class="none">It has ${esc(listed(has))}. ${e.pics?'Photos stay in Your photos. ':''}You can put it back for 30 days, in Settings, under Your records.</p><div class="btns"><button class="btn" data-shut>Keep it</button><button class="btn quiet" data-yes>Take it off</button></div>`,'Take it off?');b.onclick=x=>{if(x.target.closest('[data-yes]')){b.onclick=null;U.shut();go()}}}
const word=e=>e.s==='b'?`Been${e.d?', '+U.onDay(e.d):''}${e.r?`, ${e.r} star${e.r===1?'':'s'}`:''}`:e.s==='w'?'Want to go':'not on your lists';
function history(){const el=U.push('list',`${back}<div class="pad top2"><h1>What changed</h1><p class="none">Everything you changed in Safarnama in the last 30 days, on this phone. Tap one to put it back as it was.</p><ul class="rooms2 hist"></ul></div>`,{label:'What changed'});
  const draw=()=>{const L=hist();$('.hist',el).innerHTML=L.map((e,i)=>`<li><button data-h="${i}"><span><b>${esc(e.name)}</b><span>${esc(U.onDay(A.ymd(new Date(e.t))))}: from ${esc(word(e.was))} to ${esc(word(e.is))}</span></span><span class="lnk3">Put back</span></button></li>`).join('')||'<li><p>Nothing has changed.</p></li>'};draw();
  el.addEventListener('click',x=>{const b=x.target.closest('[data-h]');if(b){putBack(hist()[+b.dataset.h]);draw()}})}

/* ---------- more than one visit ---------- 
   The atlases hold one date for a place. The latest visit lives there; earlier ones are kept here, as visits/<place> with one entry each. */
const vids=D=>['india','world','peaks','near'].map(r=>D.find(q=>q.room===r||q.id===r)).filter(Boolean).map(q=>(q.room&&q.key?q.room:q.id)+':'+q.key);
const vkey=D=>{const k=vids(D);return k.find(x=>ADV.one('visits/'+x))||k[0]||''};
const visitsOf=D=>{const r=ADV.one('visits/'+vkey(D))||{};return{y:r.y||'',L:Object.entries(r.v||{}).filter(x=>x[1]).map(([id,v])=>Object.assign({id},v)).sort((a,b)=>String(b.d).localeCompare(String(a.d)))}};
function keepVisit(D,e){const k='visits/'+vkey(D),r=ADV.one(k)||{};ADV.put(k,Object.assign({},r,{v:Object.assign({},r.v,{['v'+Date.now().toString(36)]:{d:e.d||'',r:e.r||0,n:e.n||''}})}))}
function dropVisit(D,id){const k='visits/'+vkey(D),r=ADV.one(k)||{},v=Object.assign({},r.v),was=v[id];delete v[id];ADV.put(k,Object.assign({},r,{v}));return()=>ADV.put(k,Object.assign({},ADV.one(k)||{},{v:Object.assign({},(ADV.one(k)||{}).v,{[id]:was})}))}
/* when you remember only the year */
function yearOnly(D,y){const k='visits/'+vkey(D),r=ADV.one(k)||{};if((r.y||'')!==y)ADV.put(k,Object.assign({},r,{y}))}

/* ---------- locking a file with words you choose ---------- */
const enc=new TextEncoder(),b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const keyOf=async(w,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:6e5},await crypto.subtle.importKey('raw',enc.encode(w.normalize('NFKC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
async function lock(text,w){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),d=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(w,salt),enc.encode(text));return J({app:'safarnama',v:2,locked:1,salt:b64(salt),iv:b64(iv),d:b64(new Uint8Array(d))})}
async function unlock(o,w){return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(o.iv)},await keyOf(w,un64(o.salt)),un64(o.d)))}

/* hand a file to the phone's share sheet, or download it */
async function give(name,text,type){const file=new File([text],name,{type});try{if(navigator.canShare&&navigator.canShare({files:[file]})&&'ontouchend'in document){await navigator.share({files:[file],title:name});return true}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return true}catch(e){if(!e||e.name!=='AbortError'){G.miss(e,'saving a file');U.say('The file could not be made. Try again')}return false}}

/* ---------- saving ---------- */
const SAVED='safarnama:saved',since=()=>{const t=S.read(SAVED,0);return t?Math.floor((Date.now()-t)/DAY):null};
async function make({photos,words}={}){const o={app:'safarnama',v:2,at:new Date().toISOString(),saves:H.snapshot()};if(photos){o.photos={};for(const p of await ADV.allPics())if(typeof p.d==='string')o.photos[p.id]=p.d}const t=J(o);return words?lock(t,words):t}
async function saveFile(){const P=await ADV.allPics(),mb=P.reduce((n,p)=>n+String(p.d||'').length,0)/1e6;
  const b=U.panel(`<h2>Save a backup</h2><p class="none">One file with your list, visits, trips, notes and adventures. Keep it somewhere other than this phone.</p><form class="visit3">
   ${P.length?`<label class="tick"><input type="checkbox" name="p" checked><span>Include ${num(P.length)} photo${P.length===1?'':'s'}, about ${mb<1?'1':num(mb)} MB</span></label>`:''}
   <label>Lock it with a passphrase, if you like<input name="w" type="password" autocomplete="new-password" maxlength="200" placeholder="Leave empty for no lock"></label><p class="none sm">There is no way to open a locked file without its passphrase.</p><div class="btns"><button class="btn">Save the file</button></div></form>`,'Save a backup'),f=$('form',b);
  f.onsubmit=async e=>{e.preventDefault();const w=f.w.value,go=$('.btn',f);if(w&&w.length<8){U.say('Use at least 8 characters');return}go.disabled=true;go.textContent=w?'Locking':'Getting it ready';
    try{const t=await make({photos:f.p&&f.p.checked,words:w}),n=`safarnama-backup-${today()}${w?'-locked':''}.json`;U.shut();if(await give(n,t,'application/json')){S.write(SAVED,Date.now());U.say('Backup saved');redraw()}}catch(x){G.miss(x,'backup');U.say('The backup could not be made. Try again');go.disabled=false;go.textContent='Save the file'}}}

/* ---------- bringing one back ---------- */
const OPEN=new Set(H.KEYS),reader=v=>k=>{if(!OPEN.has(k)||typeof v[k]!=='string')return null;try{return JSON.parse(v[k])}catch(e){return null}};
/* what a backup holds that this phone does not, and the other way round. Nothing is changed by looking */
async function compare(v){const g=reader(v),R=[];for(const room of ROOMS){/* changes that were still on their way when the backup was made count as made */
    const late=g('safarnama:out')||{};let B=await A.readRoom(room,g);if(!B&&!late[room])continue;B=H.over(room,B||{},late);const N=H.over(room,await A.readRoom(room)||{});
    for(const k of new Set([...Object.keys(B),...Object.keys(N)])){const b=H.blank(B[k]),n=H.blank(N[k]);if(H.same(b,n))continue;const p=await A.find(room,k),place=room==='near'?((g('radius:saved')||{})[k]||(g('radius:done')||{})[k]||{}).place:undefined;
      R.push({room,k,b,n,place,name:p?p.name:place?place.name:room==='world'?k.split('|')[0]:'',add:H.RANK[b.s]>H.RANK[n.s]||b.s==='b'&&n.s==='b'&&['d','r','n'].some(f=>b[f]&&!n[f])})}}
  const BA=g('safarnama:adv')||{},P=[];for(const p of new Set([...Object.keys(BA),...ADV.paths()])){if(/^(dev|picks|state)\//.test(p)||!/^[a-z]+\//.test(p))continue;const b=BA[p]&&BA[p].v||null,n=ADV.one(p);if(J(b)!==J(n))P.push({p,b,n})}
  const have=new Set((await A.trips()).map(t=>t.room+t.id)),T=[];for(const t of(g('ita-v2')||{}).trips||[])if(t&&t.id&&!have.has('india'+t.id))T.push({room:'india',id:String(t.id),name:String(t.name||'Trip'),start:t.start||'',keys:t.stops||[]});
  const X=g('atlas10k-x')||{};for(const k in X)if(k.startsWith('t|')&&X[k]&&X[k][0]&&!have.has('world'+k.slice(2))){const t=X[k][0];T.push({room:'world',id:k.slice(2),name:String(t.n||'Trip'),start:t.d||'',keys:t.p||[]})}
  return{R,P,T}}
async function bring(D,all,photos){await H.backup('before a restore').catch(()=>{});let n=0;
  for(const x of D.R){if(!all&&!x.add)continue;const c=all?{op:'put',s:x.b.s,d:['',x.b.d],r:['',x.b.r],n:['',x.b.n]}:{op:'raise',s:x.b.s};if(!all&&x.b.s==='b')for(const f of['d','r','n'])if(x.b[f])c[f]=['',x.b[f]];if(x.place)c.place=x.place;H.queue(x.room,x.k,c);n++}
  for(const x of D.P){if(!all&&(x.n||!x.b))continue;ADV.put(x.p,x.b);n++}
  for(const t of D.T){for(const k of t.keys)if(typeof k==='string')H.addTrip(t.room,t.id,k,t.name,t.start);n++}
  if(photos){const here=new Set((await ADV.allPics()).map(p=>p.id));for(const id in photos)if(/^[\w-]{3,40}$/.test(id)&&!here.has(id)&&/^data:image\/(jpeg|png|webp);base64,/.test(photos[id])){await ADV.putPic(id,photos[id]).catch(()=>{});n++}}
  await U.marks();U.hearts();VIEWS.redraw();ADV.hello();return n}
const some=L=>{const n=L.map(x=>x.name).filter(Boolean);return n.length?`: ${esc(listed(n.slice(0,3)))}${n.length>3?` and ${num(n.length-3)} more`:''}`:''};
/* the page that says what a restore would do, before it does it */
async function preview(o,what){const el=U.push('list',`${back}<div class="pad top2"><h1>Bring back</h1><div id="rsIn">${U.spin}</div></div>`,{label:'Bring back'}),e=$('#rsIn',el);let D;try{D=await compare(o.saves)}catch(x){G.miss(x,'restore');e.innerHTML='<p class="none">This file could not be read. Nothing was changed.</p>';return}
  if(!el.isConnected)return;const add=D.R.filter(x=>x.add),newP=D.P.filter(x=>x.b&&!x.n),ph=o.photos?Object.keys(o.photos).length:0,off=D.R.filter(x=>x.n.s&&!x.b.s),diff=D.R.filter(x=>!x.add&&x.b.s),gone=D.P.filter(x=>!x.b),nAdd=add.length+newP.length+D.T.length+ph,nAll=D.R.length+D.P.length+D.T.length+ph;
  const li=[[add.length,`${num(add.length)} place${add.length===1?'':'s'} to add or fill in${some(add)}`],[D.T.length,`${num(D.T.length)} trip${D.T.length===1?'':'s'}: ${esc(listed(D.T.slice(0,3).map(t=>t.name)))}`],[newP.length,`${num(newP.length)} note${newP.length===1?'':'s'}, logs and adventure records`],[ph,`${num(ph)} photo${ph===1?'':'s'}, skipping any already here`]].filter(x=>x[0]);
  e.innerHTML=`<p class="line2">${what}. Nothing has changed yet.</p>${nAdd?`<section><h2>Add what is missing</h2><ul class="plainl">${li.map(x=>`<li>${x[1]}</li>`).join('')}</ul><p class="none sm">What you have now stays as it is.</p><div class="btns"><button class="btn" data-r="add">Add these</button></div></section>`:'<p class="none">Everything in it is already here.</p>'}
   ${nAll>nAdd||off.length?`<section><h2>Make it match exactly</h2><ul class="plainl">${[off.length?`${num(off.length)} place${off.length===1?'':'s'} you have now would come off${some(off)}`:'',diff.length?`${num(diff.length)} would go back to older dates, stars or notes${some(diff)}`:'',gone.length?`${num(gone.length)} newer notes and records would go`:''].filter(Boolean).map(t=>`<li>${t}</li>`).join('')}</ul><p class="none sm">A copy of how things are now is kept on this phone first. Trips are only ever added.</p><div class="btns"><button class="btn quiet" data-r="all">Go back to this copy</button></div></section>`:''}`;
  el.addEventListener('click',async x=>{const b=x.target.closest('[data-r]');if(!b)return;if(b.dataset.r==='all'&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to go back to it';return}$$('[data-r]',el).forEach(q=>q.disabled=true);b.textContent='Bringing it back';const n=await bring(D,b.dataset.r==='all',o.photos);U.pop();U.say(`${num(n)} thing${n===1?'':'s'} brought back`);redraw()})}
/* read a file you picked: ours, whole, and nothing else gets through */
async function read(file){if(!file)return;if(file.size>25e7){U.say('That file is too large to be a backup');return}let o;try{o=JSON.parse(await file.text())}catch(e){U.say('That is not a Safarnama backup');return}
  if(!o||o.app!=='safarnama'||!o.locked&&(!o.saves||typeof o.saves!=='object')){U.say('That is not a Safarnama backup');return}
  const go=z=>preview(z,`From the backup of ${U.onDay(String(z.at||'').slice(0,10))||'an unknown day'}`);if(!o.locked)return go(o);
  const b=U.panel(`<h2>This backup is locked</h2><form class="visit3"><label>Passphrase<input name="w" type="password" autocomplete="off" maxlength="200"></label><p class="err" role="alert"></p><div class="btns"><button class="btn">Open it</button></div></form>`,'Passphrase'),f=$('form',b);f.w.focus();
  f.onsubmit=async e=>{e.preventDefault();const d=$('.btn',f);d.disabled=true;d.textContent='Opening';try{const z=JSON.parse(await unlock(o,f.w.value));U.shut();go(z)}catch(x){$('.err',f).textContent='That passphrase does not open it.';d.disabled=false;d.textContent='Open it'}}}

/* ---------- files other apps can read ---------- */
const cell=v=>{v=String(v==null?'':v);if(/^[=+\-@\t]/.test(v)&&!/^-?\d+(\.\d+)?$/.test(v))v="'"+v;return/[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v};
async function sheet(){const L=(await A.saves()).filter(x=>x.state==='been'),R=[['Place','Area','Date','Stars','Note','Latitude','Longitude']];for(const x of L){R.push([x.name,x.area,x.date,x.stars||'',x.note,x.lat,x.lng]);for(const v of visitsOf(x.rooms).L)R.push([x.name,x.area,v.d,v.r||'',v.n,x.lat,x.lng])}
  if(await give(`safarnama-visits-${today()}.csv`,'\ufeff'+R.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv'))U.say(`${num(R.length-1)} visit${R.length===2?'':'s'} in the file`)}
const xml=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
async function stopsOf(){const T=[];for(const t of await A.trips()){const L=(t.places||await Promise.all((t.keys||[]).map(k=>A.find(t.room,k)))).filter(p=>p&&p.lat!=null);if(L.length)T.push([t,L])}return T}
async function mapFile(kind){const L=(await A.saves()).filter(x=>x.lat!=null),T=await stopsOf(),W=L.filter(x=>x.state==='want'),B=L.filter(x=>x.state==='been');let t;
  if(kind==='gpx')t=`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Safarnama" xmlns="http://www.topografix.com/GPX/1/1">\n${L.map(p=>`<wpt lat="${p.lat}" lon="${p.lng}"><name>${xml(p.name)}</name><desc>${xml(p.area)}</desc><type>${p.state==='been'?'Been':'Want to go'}</type></wpt>`).join('\n')}\n${T.map(([z,P])=>`<rte><name>${xml(z.name)}</name>${P.map(p=>`<rtept lat="${p.lat}" lon="${p.lng}"><name>${xml(p.name)}</name></rtept>`).join('')}</rte>`).join('\n')}\n</gpx>`;
  else{const mark=p=>`<Placemark><name>${xml(p.name)}</name><description>${xml([p.area,p.date?U.onDay(p.date):'',p.note].filter(Boolean).join('. '))}</description><Point><coordinates>${p.lng},${p.lat}</coordinates></Point></Placemark>`,fold=(n,P)=>P.length?`<Folder><name>${xml(n)}</name>${P.join('')}</Folder>`:'';
    t=`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Safarnama</name>${fold('Want to go',W.map(mark))}${fold('Been',B.map(mark))}${T.map(([z,P])=>fold(z.name,[...P.map(mark),P.length>1?`<Placemark><name>${xml(z.name)}</name><LineString><coordinates>${P.map(p=>p.lng+','+p.lat).join(' ')}</coordinates></LineString></Placemark>`:''])).join('')}</Document></kml>`}
  if(await give(`safarnama-${today()}.${kind}`,t,kind==='gpx'?'application/gpx+xml':'application/vnd.google-earth.kml+xml'))U.say(`${num(L.length)} places and ${num(T.length)} trip${T.length===1?'':'s'} in the file`)}

/* ---------- places from Google: saved places and Timeline, from Takeout or from the phone ---------- */
function csv(t){const R=[];let r=[],v='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===','){r.push(v);v=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(v);v='';if(r.some(Boolean))R.push(r);r=[]}else v+=c}r.push(v);if(r.some(Boolean))R.push(r);return R}
const spot=s=>{const m=/(-?\d+(?:\.\d+)?)°?\s*,\s*(-?\d+(?:\.\d+)?)/.exec(String(s||''));return m?{lat:+m[1],lng:+m[2]}:null};
/* {kind:'saved'|'line', L:[{name,lat,lng,d}]} whichever of Google's shapes the file has */
function google(text,name){const t=text.replace(/^\ufeff/,'');if(/\.csv$/i.test(name)||!/^\s*[[{]/.test(t)){const R=csv(t),h=R.findIndex(r=>/^(title|name)$/i.test(r[0]||''));if(h<0)return null;return{kind:'saved',L:R.slice(h+1).map(r=>{const u=r.find(x=>/google\.[a-z.]+\/maps/.test(x))||'',m=/!3d(-?[\d.]+)!4d(-?[\d.]+)/.exec(u);return Object.assign({name:r[0],note:r[1]||''},m?{lat:+m[1],lng:+m[2]}:{})}).filter(x=>x.name)}}
  const o=JSON.parse(t);if(Array.isArray(o.features))return{kind:'saved',L:o.features.map(f=>{const p=f.properties||{},l=p.location||p.Location||{},c=(f.geometry||{}).coordinates||[];return{name:l.name||l['Business Name']||p.Title||p.name||'',lat:+c[1]||null,lng:+c[0]||null}}).filter(x=>x.name||x.lat)};
  const V=[],put=(at,when)=>{const s=typeof at==='string'?spot(at.replace(/^geo:/,'')):at;if(s&&when)V.push(Object.assign({d:String(when).slice(0,10)},s))};
  const seg=Array.isArray(o)?o:o.semanticSegments||[];for(const s of seg){const v=s&&s.visit&&s.visit.topCandidate;if(v)put(typeof v.placeLocation==='string'?v.placeLocation:(v.placeLocation||{}).latLng,s.startTime)}
  for(const s of o.timelineObjects||[]){const v=s.placeVisit,l=v&&v.location;if(l&&l.latitudeE7!=null)put({lat:l.latitudeE7/1e7,lng:l.longitudeE7/1e7},(v.duration||{}).startTimestamp||'')}
  return V.length?{kind:'line',L:V}:null}
async function match(g){const pool=[...(await A.joined()),...(await A.world()).filter(p=>p.lat!=null&&!A.landAt(p))],cellK=(a,b)=>Math.floor(a*5)+','+Math.floor(b*5),grid=new Map(),by=new Map(),T={icon:0,top:1,gem:2};for(const p of pool){if(p.lat==null)continue;const k=cellK(p.lat,p.lng);(grid.get(k)||grid.set(k,[]).get(k)).push(p);const n=A.nameOf(p);(by.get(n)||by.set(n,[]).get(n)).push(p)}
  const near=(s,r)=>{const o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of grid.get(cellK(s.lat+i*.2,s.lng+j*.2))||[]){const d=A.km(s,p);if(d<=r)o.push([d,p])}return o.sort((a,b)=>a[0]-b[0])},out=new Map(),lost=[];
  for(const x of g.L){let hit=null;if(g.kind==='saved'){const n=A.canon(x.name),E=(by.get(n)||[]).filter(p=>x.lat==null||A.km(x,p)<25);hit=x.lat!=null?E.sort((a,b)=>A.km(x,a)-A.km(x,b))[0]:E.length===1?E[0]:null;if(!hit&&x.lat!=null){const w=n.split(' ').filter(q=>q.length>3),c=near(x,6).find(([,p])=>{const m=A.nameOf(p);return m.includes(n)||n.includes(m)||w.length&&w.every(q=>m.includes(q))});hit=c&&c[1]}}
    else{const c=near(x,1.3).filter(([d,p])=>d<.5||T[p.tier]<2||p.top===1).sort((a,b)=>a[0]+(T[a[1].tier]??1)*.35-b[0]-(T[b[1].tier]??1)*.35);hit=c[0]&&c[0][1]}
    if(!hit){if(g.kind==='saved')lost.push(x.name);continue}const k=A.idOf(hit),o=out.get(k);if(o){o.n++;if(x.d&&x.d>o.d)o.d=x.d}else out.set(k,{p:hit,n:1,d:x.d||''})}
  return{L:[...out.values()],lost}}
async function fromGoogle(file){if(!file)return;const el=U.push('list',`${back}<div class="pad top2"><h1>From Google</h1><div id="gIn">${U.spin}<p class="none">Matching your places. This stays on your phone.</p></div></div>`,{label:'From Google'}),e=$('#gIn',el);let g=null,M;try{g=google(await file.text(),file.name);if(!g)throw 0;M=await match(g)}catch(x){e.innerHTML='<p class="none">This does not look like a file of saved places or a Timeline export. Nothing was changed.</p>';return}
  const line=g.kind==='line',home=A.home(),S2=await A.saves(),has=p=>S2.find(x=>x.rooms.some(r=>r.id===p.room&&r.key===p.key)),L=M.L.filter(x=>{const h=has(x.p);return!h||line&&h.state==='want'}).sort((a,b)=>line?b.d.localeCompare(a.d):a.p.name.localeCompare(b.p.name)).slice(0,400);if(!el.isConnected)return;
  const on=new Set(L.map((x,i)=>i).filter(i=>!line||A.km(home,L[i].p)>30));
  const say=()=>{const b=$('[data-in]',el);if(b){b.disabled=!on.size;b.textContent=on.size?`Add ${num(on.size)} to ${line?'Been':'Want to go'}`:'Nothing ticked'}};
  e.innerHTML=L.length?`<p class="line2">${num(L.length)} place${L.length===1?'':'s'} ${line?'you seem to have been to':'found'}. ${line?'Places close to home start unticked.':''} Untick any that are wrong.</p><div class="btns stick"><button class="btn" data-in></button></div><ul class="certain">${L.map((x,i)=>`<li><label><input type="checkbox" data-c="${i}"${on.has(i)?' checked':''}><span><b>${esc(x.p.name)}</b><span>${esc([x.p.area,line?`${U.onDay(x.d)}${x.n>1?`, ${x.n} times`:''}`:''].filter(Boolean).join('. '))}</span></span></label></li>`).join('')}</ul>${M.lost.length?`<p class="none">${num(M.lost.length)} not found in the atlases: ${esc(listed(M.lost.slice(0,12)))}${M.lost.length>12?' and others':''}.</p>`:''}`:`<p class="none">Nothing new was found${M.lost.length?`. ${num(M.lost.length)} are not in the atlases, such as ${esc(listed(M.lost.slice(0,5)))}`:''}.</p>`;say();
  el.addEventListener('change',x=>{const c=x.target.closest('[data-c]');if(c){c.checked?on.add(+c.dataset.c):on.delete(+c.dataset.c);say()}});
  el.addEventListener('click',async x=>{if(!x.target.closest('[data-in]'))return;await H.backup('before adding from Google').catch(()=>{});for(const i of on){const q=L[i];await H.mark(q.p,line?'b':'w',line?{d:q.d}:null)}await U.marks();U.pop();U.say(`${num(on.size)} added`);VIEWS.redraw()})}

/* ---------- a phone that is full, or a save that will not open ---------- */
let told=0;addEventListener('safarnama:full',()=>{if(Date.now()-told<6e4)return;told=Date.now();setTimeout(()=>{const b=U.panel(`<h2>This phone is full</h2><p class="none">Your last change may not be kept. Free some space, then make it again.</p><div class="btns"><button class="btn" data-free>Clear saved photos</button><button class="btn quiet" data-shut>Not now</button></div><p class="none sm">This removes only copies that can be downloaded again. Your lists and your own photos stay.</p>`,'This phone is full');b.onclick=async e=>{if(!e.target.closest('[data-free]'))return;b.onclick=null;for(const k of['safarnama-pics','safarnama-keep'])await caches.delete(k).catch(()=>{});for(const k of['safarnama:wiki','safarnama:wx','safarnama:hours','safarnama:roads'])localStorage.removeItem(k);U.shut();U.say('Cleared')}},50)});
/* on opening: every record must still open. One that does not is put back from the newest good copy, and the broken one is kept aside */
async function mend(){const bad=H.KEYS.filter(k=>{let v;try{v=localStorage.getItem(k);if(v==null)return false;JSON.parse(v);return false}catch(e){return v!=null}});if(!bad.length)return;const C=(await H.backups()).reverse();let n=0;
  for(const k of bad){const g=C.map(c=>c.v[k]).find(v=>{try{return v!=null&&!!JSON.parse(v)}catch(e){return false}});try{localStorage.setItem('safarnama:broken',localStorage.getItem(k).slice(0,2e5));if(g!=null){localStorage.setItem(k,g);n++}else localStorage.removeItem(k)}catch(e){}G.miss('a damaged record: '+k,'opening')}
  if(bad.includes('safarnama:adv'))ADV.reload();if(n)U.say('Some saves were damaged, so they were put back from yesterday’s copy');VIEWS.redraw()}
setTimeout(()=>mend().catch(e=>G.miss(e,'mend')),600);
/* ask the phone not to clear this app's storage when space runs low */
async function hold(){try{if(!navigator.storage||!navigator.storage.persist)return null;return await navigator.storage.persisted()||await navigator.storage.persist()}catch(e){return null}}
setTimeout(async()=>{if((await A.saves().catch(()=>[])).length)hold()},9000);

async function cloudPage(){const el=U.push('list',`${back}<div class="pad top2"><h1>Copies in your account</h1><div id="clIn">${U.spin}</div></div>`,{label:'Copies in your account'}),e=$('#clIn',el);let L=[];try{L=await H.cloudCopies()}catch(x){G.miss(x,'account copies');if(el.isConnected)e.innerHTML='<p class="none">They did not load. Try again when there is a signal.</p>';return}
  if(el.isConnected)e.innerHTML=L.length?`<ul class="rooms2">${L.map((c,i)=>`<li><button data-cc="${i}"><span><b>${esc(U.onDay(c.d))}</b><span>${num(Object.keys(c.v).length)} records</span></span>${ic('go')}</button></li>`).join('')}</ul>`:'<p class="none">None yet. The first is made within a day.</p>';
  el.addEventListener('click',x=>{const b=x.target.closest('[data-cc]');if(b)preview({saves:L[+b.dataset.cc].v},`From your account’s copy of ${U.onDay(L[+b.dataset.cc].d)}`)})}

/* ---------- the page ---------- */
let redraw=()=>{};
async function open(){const el=U.push('list',`${back}<div class="pad top2"><h1>Your records</h1><p class="none">Your list, visits, trips and notes are on this phone${H.user?' and in your account':''}. This is where you copy them, bring them back and take them elsewhere.</p><div id="rcIn"></div></div>`,{label:'Your records'}),e=$('#rcIn',el);
  const file=(k,acc)=>`<input type="file" data-f="${k}" accept="${acc}" aria-label="Choose a file">`;
  const draw=async()=>{const C=(await H.backups()).slice().reverse(),d=since(),kept=await(navigator.storage&&navigator.storage.persisted?navigator.storage.persisted().catch(()=>false):false),h=hist().length;if(!el.isConnected)return;
    e.innerHTML=`<section><h2>Backup</h2><ul class="rooms2"><li><button data-k="save"><span><b>Save a backup file</b><span>${d==null?'You have not saved one yet':d===0?'Last saved today':`Last saved ${d===1?'yesterday':num(d)+' days ago'}`}</span></span>${ic('share')}</button></li>
      <li><label class="pick2"><span><b>Bring a backup back</b><span>See what it would change first</span></span>${ic('plus')}${file('back','.json,application/json')}</label></li>
      <li><button data-k="hist"><span><b>What changed lately</b><span>${h?`${num(h)} change${h===1?'':'s'} in 30 days. Put any of them back`:'Nothing in the last 30 days'}</span></span>${ic('go')}</button></li></ul></section>
     ${C.length?`<section><h2>Copies on this phone</h2><p class="none">Made by themselves, once a day when something has changed.</p><ul class="rooms2">${C.map((c,i)=>`<li><button data-c="${C.length-1-i}"><span><b>${esc(U.onDay(A.ymd(new Date(c.t))))}</b><span>${A.clock(new Date(c.t).getHours()+new Date(c.t).getMinutes()/60)}${c.note&&c.note!=='daily'?`, ${esc(c.note)}`:''}</span></span>${ic('go')}</button></li>`).join('')}</ul></section>`:''}
     ${H.user||S.read('safarnama:uid','')?`<ul class="rooms2 set3"><li><button data-k="cloud"><span><b>Copies in your account</b><span>The last seven days, for when a phone is lost</span></span>${ic('go')}</button></li></ul>`:''}
     <section><h2>Take it elsewhere</h2><ul class="rooms2"><li><button data-k="csv"><span><b>Visits as a spreadsheet</b><span>Date, place, stars and note</span></span>${ic('share')}</button></li><li><button data-k="kml"><span><b>List and trips as a map</b><span>A KML file, for Google Maps and Google Earth</span></span>${ic('share')}</button></li><li><button data-k="gpx"><span><b>The same for a GPS watch</b><span>A GPX file</span></span>${ic('share')}</button></li></ul></section>
     <section><h2>Bring in from Google</h2><p class="none">Download your data from Google Takeout, or export Timeline from the Google Maps app, then choose the file here. It is read on this phone and not sent anywhere.</p><ul class="rooms2"><li><label class="pick2"><span><b>Saved places or Timeline</b><span>You choose what to add</span></span>${ic('plus')}${file('goog','.json,.csv,application/json,text/csv')}</label></li></ul></section>
     <p class="none sm">${kept?'This phone has agreed not to clear Safarnama when space runs low.':'This phone may clear Safarnama if space runs very low, so keep a backup file.'}</p>`};
  redraw=()=>{if(el.isConnected)draw()};await draw();
  el.addEventListener('change',x=>{const i=x.target.closest('[data-f]');if(!i||!i.files.length)return;const f=i.files[0];i.value='';i.dataset.f==='back'?read(f):fromGoogle(f)});
  el.addEventListener('click',async x=>{const c=x.target.closest('[data-c]'),k=(x.target.closest('[data-k]')||{dataset:{}}).dataset.k;if(c){const z=(await H.backups())[+c.dataset.c];if(z)preview({saves:z.v},`From this phone’s copy of ${U.onDay(A.ymd(new Date(z.t)))}`)}
    if(k==='save')saveFile();if(k==='cloud')cloudPage();if(k==='hist')history();if(k==='csv')sheet();if(k==='kml'||k==='gpx')mapFile(k)})}
window.SAFE={open,did,putBack,sure,hist,history,visitsOf,keepVisit,dropVisit,yearOnly,vkey,since,read,compare,bring,make,lock,unlock,google,match,csv,cell,sheet,mapFile,mend,hold,give};
})();
