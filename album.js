/* Your own photos, from every place and every adventure, in one place. Each atlas keeps the photos you gave it; this page only reads
   them. Photos added here are kept with your adventures' photos: on this phone, and in your account once you are signed in. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,H=window.SHARE,{$,$$,esc,num,ic,shelf}=U;
const back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`,NAMES=U.ROOM,isPic=x=>x instanceof Blob||typeof x==='string'&&x.startsWith('data:image/');
const all=async(db,st)=>{const l=await A.idb(db,st,o=>o.getAll());return Array.isArray(l)?l:[]},keys=async(db,st)=>{const l=await A.idb(db,st,o=>o.getAllKeys());return new Set(Array.isArray(l)?l:[])};

/* pictures The Great Atlas has in your account but not on this phone: asked for one at a time, and the small one is kept here */
const shelfDb=()=>new Promise((ok,no)=>{const q=indexedDB.open('safarnama-album',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const kept=async(k,v)=>{try{const d=await shelfDb();return await new Promise(ok=>{const t=d.transaction('p',v?'readwrite':'readonly'),q=v?t.objectStore('p').put(v,k):t.objectStore('p').get(k);t.oncomplete=()=>{d.close();ok(q.result)};t.onerror=()=>{d.close();ok(null)}})}catch(e){return null}};
async function cloud(id,small){const k=(small?'t_':'')+id,h=small&&await kept(k);if(h)return h;if(!navigator.onLine)return'';try{const{fs}=await H.connect();if(!H.user)return'';const s=await fs.collection('users').doc(H.user.uid).collection('photos').doc(k).get(),d=s.exists?s.data().d:'';if(d&&small)kept(k,d);return d||''}catch(e){return''}}

/* ---------- gathering: {id, room, key, d, small(), big(), own} ---------- */
let missing=0;
const FROM={
  async india(){const M=S.read('ita-v2',{}),P=M.photos||{},V=M.visits||{},here=await keys('ita-photos','p'),o=[];for(const k in P)for(const i of P[k]||[]){if(!String(i).startsWith('l:'))continue;if(!here.has(i)){missing++;continue}const get=()=>A.idb('ita-photos','p',s=>s.get(i));o.push({id:i,room:'india',key:k,d:(V[k]||{}).date||'',small:get,big:get})}return o},
  async world(){const X=S.read('atlas10k-x',{}),o=[],seen=new Set(),add=(id,k,d,c)=>{if(seen.has(id))return;seen.add(id);const at=(st)=>A.idb('atlas-photos',st,s=>s.get(id));o.push({id,room:'world',key:k,d:d||'',c:c||'',small:async()=>await at('thumb')||await at('full')||await cloud(id,true),big:async()=>await at('full')||await cloud(id)||await at('thumb')})};
    for(const x in X){const v=X[x]&&X[x][0];if(!v)continue;if(x.startsWith('f|')&&v.k)add(x.slice(2),v.k,v.d||(((X['j|'+v.k]||[])[0]||{}).d),v.c)}for(const x in X){const v=X[x]&&X[x][0];if(v&&x.startsWith('j|')&&v.ph)add(v.ph,x.slice(2),v.d)}return o},
  async peaks(){return(await all('summit-journal','j')).filter(j=>isPic(j.photo)).map(j=>({id:'j:'+j.k,room:'peaks',key:j.id,d:j.date||'',small:async()=>j.photo,big:async()=>j.photo}))},
  async near(){const D=S.read('radius:done',{}),o=[];for(const k of await keys('radius','photos')){const get=()=>A.idb('radius','photos',s=>s.get(k)),e=D[k]||{};o.push({id:'r:'+k,room:'near',key:k,d:e.on||(e.at?A.ymd(new Date(e.at)):''),small:get,big:get})}return o},
  async edge(){const o=[];for(const l of ADV.rows('logs'))for(const i of l.photos||[])if(/^[\w-]+$/.test(i))o.push({id:i,room:'edge',key:l.adv||'log:'+l.id,name:l.title,d:l.date||'',small:()=>ADV.HOST.picture(i),big:()=>ADV.HOST.picture(i)});return o},
  async own(){return ADV.rows('pics').map(r=>({id:r.id,room:r.r||'',key:r.k||'',name:r.n||'',area:r.a||'',d:r.d||'',c:r.c||'',own:1,small:()=>ADV.HOST.picture(r.id),big:async()=>await kept('o_'+r.id)||ADV.HOST.picture(r.id)}))}
};
const seenD=d=>/^\d{4}(-\d\d){0,2}/.test(d||'')?d.slice(0,10):'';
async function gather(){missing=0;await ADV.list().catch(()=>{});const L=(await Promise.all(Object.keys(FROM).map(k=>FROM[k]().catch(()=>[])))).flat();
  for(const x of L){x.d=seenD(x.d);x.p=x.room==='edge'?ADV.get(x.key):x.room?await A.find(x.room,x.key):null;x.name=x.p?x.p.name:x.name||(x.room==='world'?x.key.slice(0,x.key.lastIndexOf('|')):'');x.area=x.p?x.p.area:x.area||''}
  {const c={};for(const x of L)if(x.room&&x.key)c[x.room+':'+x.key]=(c[x.room+':'+x.key]||0)+1;S.write('safarnama:shots',c)}
  return L.sort((a,b)=>b.d.localeCompare(a.d)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id))}
/* the photos of one place, whichever atlas they are in */
async function of(D){const L=await gather();return L.filter(x=>D.some(q=>q.room===x.room&&q.key===x.key))}

/* a picture is read when it is about to be seen, and let go of when its page closes */
const urls=new Map();
async function src(x,big){const k=x.id+(big?'+':'');if(urls.has(k))return urls.get(k);const v=await(big?x.big():x.small()).catch(()=>null);if(!isPic(v))return'';const u=typeof v==='string'?v:URL.createObjectURL(v);urls.set(k,u);if(urls.size>400){const o=urls.keys().next().value,w=urls.get(o);urls.delete(o);if(w.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(w),3e4)}return u}
let shown=[];const cell=(x,L,cls='')=>`<button class="shot ${cls}" data-shot="${shown.push([x,L])-1}" aria-label="Your photo${x.name?' of '+esc(x.name):''}${x.d?', '+esc(U.onDay(x.d)):''}"></button>`;
const eye=new IntersectionObserver(E=>{for(const e of E){if(!e.isIntersecting)continue;eye.unobserve(e.target);const b=e.target,s=shown[+b.dataset.shot];if(s)src(s[0]).then(u=>{if(!u){b.classList.add('lost');b.innerHTML=ic('open');return}const i=new Image();i.alt='';i.onload=()=>{b.append(i);requestAnimationFrame(()=>b.classList.add('in'))};i.src=u})}},{rootMargin:'400px'});
const wake=r=>$$('.shot:not(.on)',r).forEach(b=>{b.classList.add('on');eye.observe(b)});

/* ---------- the page ---------- */
const picker=(t,cls='btn')=>`<label class="${cls} pick">${ic('plus')}<span>${t}</span><input type="file" accept="image/*" multiple data-files></label>`;
async function open(){const el=U.push('list album',`${back}<div class="pad top2"><h1>Your photos</h1><div id="phIn">${U.spin}</div></div><div id="phG"></div>`,{label:'Your photos'});let y='';
  const draw=async()=>{const L=await gather();if(!el.isConnected)return;const e=$('#phIn',el),places=new Set(L.filter(x=>x.name).map(x=>A.nameOf(x))).size,Y=[...new Set(L.map(x=>x.d.slice(0,4)))],G=[];if(y&&!Y.includes(y))y='';
    for(const x of L){if(y&&x.d.slice(0,4)!==y)continue;const k=(x.name?A.nameOf(x):'')+'/'+x.d.slice(0,7),g=G.find(g=>g.k===k);if(g)g.L.push(x);else G.push({k,L:[x]})}
    const flat=G.flatMap(g=>g.L);
    e.innerHTML=`${L.length?`<p class="line2">${num(L.length)} ${L.length===1?'photo':'photos'}${places?` from ${num(places)} ${places===1?'place':'places'}`:''}, from every place and every adventure.</p>`:'<p class="line2">Nothing here yet. Add photos from your trips and Safarnama files them under the right place and day.</p>'}
     <div class="btns">${picker('Add photos')}${L.length?'<button class="btn quiet" data-dy="map">On a map</button>':''}</div><label class="tick"><input type="checkbox" data-full${S.read('safarnama:full',0)?' checked':''}><span>Also keep full-size copies on this phone. Otherwise photos are made smaller, and the originals stay in your phone’s own library</span></label>${missing?`<button class="notice" data-go="india"><span>${num(missing)} more ${missing===1?'photo shows':'photos show'} once India Travel Atlas has been opened here</span>${ic('go')}</button>`:''}
     ${Y.length>1?`<div class="chips" role="group" aria-label="Year">${['',...Y.filter(Boolean),...(Y.includes('')?['none']:[])].filter(k=>k!=='none').map(k=>`<button data-y="${k}" aria-pressed="${k===y}">${k||'All'}</button>`).join('')}</div>`:''}`;
    shown=[];$('#phG',el).innerHTML=G.map(g=>{const x=g.L[0],p=x.p;return`<section class="visit4"><div class="vh4">${x.name?`<button ${p?`data-place="${U.ref(Object.assign({},p))}"`:'disabled'}><b>${esc(x.name)}</b></button>`:'<b>No place yet</b>'}<span>${esc(U.onDay([...g.L].map(z=>z.d).sort().pop())||'No date')}</span></div><div class="mos n${Math.min(g.L.length,3)}">${g.L.map(z=>cell(z,flat)).join('')}</div></section>`}).join('');wake(el)};
  await draw();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(b){y=b.dataset.y;draw()}});
  el.addEventListener('change',e=>{if(e.target.matches('[data-full]')){S.write('safarnama:full',e.target.checked?1:0);return}if(e.target.matches('[data-files]')&&e.target.files.length){sort([...e.target.files],draw);e.target.value=''}});
  el.redraw=draw}

/* one photo at a time, filling the phone; slide for the next */
function view(x,L){const at=Math.max(0,L.indexOf(x)),el=U.push('viewer',`${back}<div class="reel" tabindex="0" aria-label="Your photos">${L.map((_,i)=>`<div class="frame" data-i="${i}"></div>`).join('')}</div><div class="under4"></div>`,{label:''}),R=$('.reel',el),foot=$('.under4',el);let cur=-1;
  const load=i=>{const f=R.children[i],z=L[i];if(!f||f.firstChild||!z)return;const i1=new Image();i1.alt=`Your photo${z.name?' of '+z.name:''}`;f.append(i1);src(z).then(u=>{if(u&&!i1.src)i1.src=u});src(z,true).then(u=>{if(u)i1.src=u;else if(!i1.src)f.innerHTML='<p class="none">This photo is not on this phone. It shows when there is a signal.</p>'})};
  const turn=i=>{if(i===cur||!L[i])return;cur=i;for(const k of[i,i+1,i-1])load(k);const z=L[i];foot.innerHTML=`<div><b>${esc(z.name||'No place yet')}</b><span>${esc([U.onDay(z.d),z.own?'':z.room==='edge'?'from your logbook':'from '+NAMES[z.room]].filter(Boolean).join(', '))}</span>${z.c?`<span>${esc(z.c)}</span>`:''}</div><span class="ends">${z.p?`<button class="iconb" data-place="${U.ref(Object.assign({},z.p))}" aria-label="Open ${esc(z.name)}">${ic('explore')}</button>`:''}${z.own?`<button class="iconb" data-more4 aria-label="Change or remove">${ic('pencil')}</button>`:''}<button class="iconb" data-share4 aria-label="Share">${ic('share')}</button></span>`};
  R.scrollLeft=at*R.clientWidth;turn(at);let t=0;R.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>turn(Math.round(R.scrollLeft/R.clientWidth)),50)},{passive:true});
  el.addEventListener('click',async e=>{const z=L[cur];if(e.target.closest('[data-share4]')){try{const v=await z.big(),b=typeof v==='string'?await(await fetch(v)).blob():v,f=new File([b],`${A.norm(z.name||'photo').replace(/ /g,'-')}.jpg`,{type:b.type||'image/jpeg'});if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()}}catch(x){if(!x||x.name!=='AbortError')U.say('This photo could not be shared')}}
    if(e.target.closest('[data-more4]')){const b=U.panel(`<h2>${esc(z.name||'No place yet')}</h2><ul class="rooms2 qk"><li><button data-k="p">${ic('explore')}<b>${z.name?'Change the place':'Choose the place'}</b></button></li><li><button data-k="x">${ic('x')}<b>Remove this photo</b></button></li></ul><form class="visit3"><label>Taken on<input type="date" name="d" value="${/^\d{4}-\d\d-\d\d$/.test(z.d)?z.d:''}" max="${A.ymd(new Date())}"></label><label>Caption<input name="c" maxlength="200" autocomplete="off" value="${esc(z.c||'')}"></label></form>`,'This photo');$('form',b).c.onchange=q=>{z.c=q.target.value.trim();edit(z,{c:z.c});cur=-1;turn(L.indexOf(z))};$('form',b).onsubmit=q=>{q.preventDefault();U.shut()};
      $('form',b).d.onchange=q=>{edit(z,{d:q.target.value});cur=-1;turn(L.indexOf(z))};
      b.onclick=async q=>{const k=q.target.closest('[data-k]');if(!k)return;if(k.dataset.k==='p'){U.shut();const p=await choose();if(p){edit(z,at2(p));Object.assign(z,{p,name:p.name,area:p.area,room:p.room,key:p.key});cur=-1;turn(L.indexOf(z));again()}}
        else if(k.dataset.sure){U.shut();ADV.put('pics/'+z.id,null);ADV.unpic(z.id);U.say('Removed');U.pop();again()}else{k.dataset.sure=1;k.querySelector('b').textContent='Tap again to remove it for good'}}}})}
const again=()=>{for(const s of U.stack)if(s.el.redraw)s.el.redraw()};
const at2=p=>({r:p.room,k:p.key,n:p.name,a:p.area||''}),edit=(z,v)=>ADV.put('pics/'+z.id,Object.assign({},ADV.one('pics/'+z.id),v));
document.addEventListener('click',e=>{const b=e.target.closest('[data-shot]');if(b){const s=shown[+b.dataset.shot];if(s)view(s[0],s[1]||[s[0]])}
  if(e.target.closest('[data-act="photos"]'))open()});

/* ---------- adding ---------- */
/* the day and the spot the camera wrote into the picture (the same reading The Great Atlas does) */
async function exif(file){try{const b=new Uint8Array(await file.slice(0,524288).arrayBuffer());let p=-1;for(let i=0;i<b.length-12;i++)if(b[i]===0x45&&b[i+1]===0x78&&b[i+2]===0x69&&b[i+3]===0x66&&!b[i+4]&&!b[i+5]&&((b[i+6]===0x49&&b[i+7]===0x49)||(b[i+6]===0x4d&&b[i+7]===0x4d))){p=i+6;break}if(p<0)return{};
  const v=new DataView(b.buffer,p),le=b[p]===0x49,u2=o=>v.getUint16(o,le),u4=o=>v.getUint32(o,le),dir=o=>{const m={},n=u2(o);for(let i=0;i<n;i++){const e=o+2+i*12;m[u2(e)]=[u2(e+2),u4(e+4),e+8]}return m},str=x=>{let s='',o=x[1]>4?u4(x[2]):x[2];for(let i=0;i<x[1]-1;i++)s+=String.fromCharCode(v.getUint8(o+i));return s},rat=x=>{const o=u4(x[2]);return[0,1,2].map(i=>u4(o+i*8)/(u4(o+i*8+4)||1))};
  const m=dir(u4(4)),o={},ex=m[0x8769]&&dir(u4(m[0x8769][2])),t=ex&&(ex[0x9003]||ex[0x9004])||m[0x132];if(t){const q=/^(\d{4}):(\d\d):(\d\d)/.exec(str(t));if(q&&+q[1]>1970)o.d=`${q[1]}-${q[2]}-${q[3]}`}
  const g=m[0x8825]&&dir(u4(m[0x8825][2]));if(g&&g[2]&&g[4]){const a=rat(g[2]),c=rat(g[4]);let lat=a[0]+a[1]/60+a[2]/3600,lng=c[0]+c[1]/60+c[2]/3600;if(g[1]&&str(g[1])[0]==='S')lat=-lat;if(g[3]&&str(g[3])[0]==='W')lng=-lng;if((lat||lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180)Object.assign(o,{lat,lng})}return o}catch(e){return{}}}
/* store the pictures under a place; a visit without a date takes the day of the first photo */
async function add(files,p,tell=()=>{},metas){let n=0,bad=0,first='';add.stop=0;for(const[i,f]of files.entries()){if(add.stop)break;tell(i+1,files.length);const m=metas?metas[i]:await exif(f);try{const{id}=await ADV.HOST.use('assets').upload(f);ADV.put('pics/'+id,Object.assign({at:Date.now()},p?at2(p):{},m.d?{d:m.d}:{}));n++;if(S.read('safarnama:full',0)&&f.size<4e7)kept('o_'+id,f);if(m.d&&(!first||m.d<first))first=m.d}catch(e){bad++}}return{n,bad,first}}
const told=r=>U.say(r.bad?r.n?`${num(r.n)} added. ${num(r.bad)} could not be read`:'That could not be read as a photo':`${num(r.n)} ${r.n===1?'photo':'photos'} added`);
/* from a place's own page */
async function addTo(p,files,s){const t=$('#say');const r=await add(files,p,(i,n)=>n>1?U.say(`Adding ${i} of ${n}`,()=>{add.stop=1},'Stop'):U.say('Adding your photo'));told(r);return r}

/* photos picked with no place in mind: put each where the camera says it was, or where you were that day, and let you correct it */
async function sort(files,done){const el=U.push('list album',`${back}<div class="pad top2"><h1>Where were these?</h1><div id="soIn">${U.spin}</div></div>`,{label:'Where were these?',onclose:done}),e=$('#soIn',el);
  const M=[];for(const f of files)M.push(await exif(f));const been=(await A.saves()).filter(x=>x.state==='been'&&x.room!=='edge'),one=M.some(m=>m.lat!=null)?await A.joined().catch(()=>[]):[],W=M.some(m=>m.lat!=null)?await A.world():[],T={icon:0,top:1,gem:2};
  const guess=m=>{if(m.lat!=null){let hit=null,w=1e9;for(const[L,r,off]of[[been,8,-1.5],[one,3,0],[W,6,.6]])for(const p of L){if(p.lat==null||Math.abs(p.lat-m.lat)>.1)continue;const d=A.km(p,m),s=d+off+(T[p.tier]??1)*.4;if(d<=r&&s<w){w=s;hit=p}}return hit}
    if(!m.d)return null;const day=been.filter(x=>x.date===m.d);if(day.length===1)return day[0];const mo=been.filter(x=>(x.date||'').slice(0,7)===m.d.slice(0,7));return!day.length&&mo.length===1?mo[0]:null};
  let G=[];files.forEach((f,i)=>{const p=guess(M[i]),k=p?A.idOf(p):'',g=G.find(g=>g.k===k);if(g)g.i.push(i);else G.push({k,p,i:[i]})});G.sort((a,b)=>!a.p-!b.p);const U1=files.map(f=>URL.createObjectURL(f)),isBeen=p=>been.some(x=>x.rooms.some(r=>r.id===p.room&&r.key===p.key));if(!el.isConnected)return;
  const draw=()=>{e.innerHTML=`<p class="none">${G.some(g=>g.p)?'Placed by the day and spot in each photo. Change any that are wrong.':'These photos do not say where they were taken, so choose the place.'}</p>${G.map((g,j)=>{const D=g.i.map(i=>M[i].d).filter(Boolean).sort();return`<section class="put"><div class="mypics" tabindex="0">${g.i.slice(0,12).map(i=>`<img src="${U1[i]}" alt="Photo ${i+1}">`).join('')}</div><button class="slab" data-g="${j}"><span><b>${g.p?esc(g.p.name):'Choose the place'}</b><span>${[g.p?esc(g.p.area||''):'',D.length?U.onDay(D[0]):'',`${g.i.length} ${g.i.length===1?'photo':'photos'}`].filter(Boolean).join(', ')}${g.p&&!isBeen(g.p)?'. Adding these marks it as been':''}</span></span>${ic('go')}</button></section>`}).join('')}<div class="btns"><button class="btn" data-put>Add ${files.length===1?'the photo':`${num(files.length)} photos`}</button></div>`};draw();
  el.addEventListener('click',async q=>{const g=q.target.closest('[data-g]'),b=q.target.closest('[data-put]');if(g){const x=G[+g.dataset.g],p=await choose();if(p){x.p=p;x.k=A.idOf(p);const same=G.find(y=>y!==x&&y.k===x.k);if(same){same.i.push(...x.i);G=G.filter(y=>y!==x)}draw()}}
    if(b){b.disabled=true;let n=0,bad=0,c=0;for(const x of G){const r=await add(x.i.map(i=>files[i]),x.p,()=>{b.textContent=`Adding ${++c} of ${files.length}`},x.i.map(i=>M[i]));n+=r.n;bad+=r.bad;if(x.p&&r.n&&!isBeen(x.p))await H.mark(x.p,'b',r.first?{d:r.first}:{})}
      U1.forEach(u=>URL.revokeObjectURL(u));told({n,bad});U.pop();U.marks().then(U.hearts)}})}

/* choose a place: where you have been comes first, and the box searches every atlas */
function choose(){return new Promise(async ok=>{const been=(await A.saves()).filter(x=>x.state==='been'&&x.room!=='edge').sort((a,b)=>(b.date||'').localeCompare(a.date||''));let L=been,done=false;
  const b=U.panel(`<h2>Which place?</h2><input type="search" class="which" placeholder="Search every place" aria-label="Search for a place" autocomplete="off" autocorrect="off"><ul class="rooms2 pl"></ul>`,'Which place?'),i=$('.which',b),u=$('.pl',b);
  const draw=()=>{u.innerHTML=L.slice(0,30).map((p,j)=>`<li><button data-w="${j}"><span><b>${esc(p.name)}</b><span>${esc([p.area,U.onDay(p.date||'')].filter(Boolean).join(', '))}</span></span></button></li>`).join('')||'<li><p>Nothing by that name.</p></li>'};draw();
  let t=0;i.oninput=()=>{clearTimeout(t);t=setTimeout(async()=>{const q=i.value.trim();L=q.length>1?await A.search(q):been;draw()},160)};
  b.onclick=e=>{const w=e.target.closest('[data-w]');if(!w)return;done=true;const p=L[+w.dataset.w];U.shut();ok(p)};b.addEventListener('close',()=>{if(!done)ok(null)},{once:true})})}

/* ---------- on Mine, and on a year's page ---------- */
async function strip(e,test,title='Your photos'){const L=(await gather()).filter(test||(()=>true));if(!e.isConnected)return;if(!L.length){e.innerHTML=test?'':`<button class="slab phc" data-act="photos"><span><b>Your photos</b><span>Add some, and they are filed under the place and day</span></span>${ic('plus')}</button>`;return}
  e.innerHTML=shelf(title,L.slice(0,14).map(x=>cell(x,L,'tall')).join(''),test?'':`<button class="lnk" data-act="photos">See all ${num(L.length)}</button>`);wake(e)}
window.ALBUM={choose,src,open,of,gather,strip,cell,wake,add:addTo,picker,view,exif};
})();
