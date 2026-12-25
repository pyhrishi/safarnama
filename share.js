/* Save once. A mark made in one atlas is passed to the others that list the same place.
   Safarnama never edits an atlas's code, and never writes to the atlas on screen. It writes to your account the way
   another of your devices would, in the exact form each atlas already syncs, so every atlas picks the change up by itself.
   Rules: a note, date or rating of yours is never overwritten by a different one, only blanks are filled; and a mark is
   taken away elsewhere only when you were seen taking it away here. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS;
const RANK={'':0,w:1,b:2};
const raw=k=>{try{return localStorage.getItem(k)}catch(e){return null}},S2=()=>GUARD.now();
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const box=()=>S.read('safarnama:out',{}),keep=o=>{S.write('safarnama:out',o);tell()};
const listeners=[];const tell=()=>listeners.forEach(f=>{try{f()}catch(e){}});
const blank=e=>({s:e&&e.s||'',d:e&&e.d||'',r:e&&e.r||0,n:e&&e.n||''});

/* ---------- what a waiting change does to an entry ----------
   raise: want or been, never a step down.  set: only if the entry still is what it was.  put: you said so in Safarnama itself. */
function merge(cur,c){const e=blank(cur),o=Object.assign({},e);
  if(c.op==='put')o.s=c.s;else if(c.op==='raise'){if(RANK[c.s]>RANK[e.s])o.s=c.s}else if(c.op==='set'&&e.s===c.was)o.s=c.s;
  if(o.s==='b')for(const f of['d','r','n']){const v=c[f];if(!v)continue;const[was,is]=v;
    if(c.op==='put'||!e[f]||e[f]===was||(f==='d'&&was&&e.d===String(was).slice(0,e.d.length)))o[f]=is}
  return o}
const same=(a,b)=>a.s===b.s&&(a.s!=='b'||(a.d===b.d&&a.r===b.r&&a.n===b.n));
/* a room's saves with the changes still on their way laid over them */
function over(room,O,o=box()){const c=o[room];if(!c)return O;O=Object.assign({},O);for(const k in c)if(k[0]!=='@')O[k]=Object.assign({at:c[k].t},O[k],merge(O[k],c[k]));return O}

/* ---------- queueing ---------- */
function queue(room,key,c){const o=box(),R=o[room]||(o[room]={}),old=R[key];c.t=Date.now();
  if(old&&c.op==='raise'&&old.op!=='set'){const m=Object.assign({},old,{t:c.t});if(RANK[c.s]>RANK[old.s])m.s=c.s;for(const f of['d','r','n'])if(c[f])m[f]=[old[f]?old[f][0]:c[f][0],c[f][1]];R[key]=m}
  else if(old&&c.op==='put'){R[key]=Object.assign({},old,c)}
  else R[key]=c;
  keep(o);soon()}
let last=null;                                      // the last thing shared, for the note at the foot of the screen
/* a change seen in one atlas goes to its twins */
async function pass(room,key,was,is){const p=await A.find(room,key);if(!p)return;const to=[];
  const f={};if(is.s==='b')for(const k of['d','r','n'])if(is[k]&&is[k]!==was[k])f[k]=[was.s==='b'?was[k]:'',is[k]];
  for(const q of await A.twins(p)){const now=over(q.room,await A.readRoom(q.room));if(now===null&&q.room!=='world')continue;const cur=blank((now||{})[q.key]);
    const c=RANK[is.s]>RANK[was.s]?Object.assign({op:'raise',s:is.s},f):is.s===was.s?Object.assign({op:'raise',s:is.s},f):{op:'set',was:was.s,s:is.s};
    if(same(merge(cur,c),cur))continue;queue(q.room,q.key,c);to.push(q.room)}
  if(to.length){last={name:p.name,s:is.s,to,t:Date.now()};tell()}}

/* ---------- one home city ----------
   Set it here and it goes to India, The Great Atlas and Radius, each in its own form. Set it in India or The Great Atlas and it
   comes back here and goes on to the others. The Great Atlas knows only the cities below, so it gets the closest. Radius keeps to
   your live position if that is how you use it. Summits measures from Bengaluru in its own code, so it is left alone. */
const HOMES=[['Bengaluru',12.97,77.59],['Mumbai',19.08,72.88],['Delhi',28.61,77.21],['Chennai',13.08,80.27],['Hyderabad',17.39,78.49],['Kolkata',22.57,88.36],['Pune',18.52,73.86],['Ahmedabad',23.02,72.57],['Kochi',9.93,76.27],['Goa',15.38,73.83],['Jaipur',26.91,75.79],['Lucknow',26.85,80.95],['Chandigarh',30.73,76.78],['Guwahati',26.14,91.74],['Thiruvananthapuram',8.52,76.94],['Bhubaneswar',20.3,85.82],['Indore',22.72,75.86],['Nagpur',21.15,79.09],['Coimbatore',11.02,76.96],['Mangaluru',12.91,74.86],['Visakhapatnam',17.69,83.22],['Patna',25.59,85.14],['Varanasi',25.32,82.97],['Srinagar',34.08,74.8]];
const inWorld=c=>HOMES.reduce((b,h)=>{const d=A.km(c,{lat:h[1],lng:h[2]});return d<b.d?{n:h[0],d}:b},{n:'',d:1e9}).n,inIndia=c=>c.name==='Panaji'?'Panaji (Goa)':c.name;
const HAS={india:'ita-v2',world:'atlas10k-marks',near:'radius:pref:onboarded'},set=r=>raw(HAS[r])!=null;
const said={india:()=>(S.read('ita-v2',{}).home||{}).name||'',world:()=>(S.read('atlas10k-x',{}).home||[])[0]||'Bengaluru',near:()=>{const l=S.read('radius:pref:last',null);return l&&l.mode==='gps'?'gps':l&&l.label?String(l.label).replace(/^Around /,''):''}};
const fits=(r,n,c)=>r==='near'?n==='gps'||n===c.name:n===(r==='india'?inIndia(c):inWorld(c)),coming=r=>((box()[r]||{})['@home']||{}).home;
/* does this atlas use that city, counting a change still on its way? */
const agrees=(r,c)=>coming(r)?coming(r).name===c.name:fits(r,said[r](),c);
function city(c,except){A.setHome(c);for(const r in HAS)if(set(r)&&r!==except&&!agrees(r,c))queue(r,'@home',{home:{name:c.name,lat:c.lat,lng:c.lng}});tell()}
/* you changed it inside an atlas: that becomes the home everywhere */
function heed(r){if(r!=='india'&&r!=='world'||!set(r))return;const n=said[r](),seen=S.read('safarnama:homes',{}),was=seen[r],own=S.read('safarnama:home',null);if(n===was)return;seen[r]=n;S.write('safarnama:homes',seen);if(was===undefined||!n||own&&fits(r,n,own))return;
  const o=box();if((o[r]||{})['@home']){delete o[r]['@home'];keep(o)}
  const h=r==='india'?S.read('ita-v2',{}).home:null,w=HOMES.find(x=>x[0]===n),c=h?A.cityAt(h):A.cityBy(n)||w&&{name:n,lat:w[1],lng:w[2]};if(c)city(c,r)}
const homes=()=>{const c=A.home();return Object.keys(HAS).filter(set).map(r=>({room:r,at:coming(r)?coming(r).name:said[r](),want:r==='world'?inWorld(c):c.name,ok:r==='near'||agrees(r,c)}))};      // Radius opens where you last looked, so another place there is not a disagreement

/* ---------- noticing what you do in the atlas on screen ---------- */
const base=()=>S.read('safarnama:base',{});
const RAWS={india:['ita-v2'],world:['atlas10k-marks','atlas10k-x'],peaks:['summits-marks','climbed'],near:['radius:saved','radius:done','radius:journal']};
/* was this change made here just now, rather than arriving by sync? */
function fresh(room,key,moved){const near=t=>t&&Date.now()-t<20000,cs=(a,...k)=>{const T=S.read('cs:'+a+':t',{}),I=S.read('cs:'+a+':it',{});return k.some(x=>near(T[x]))||(a==='summits'&&Object.keys(I).some(x=>near(I[x])))};
  if(room==='world'){const m=S.read('atlas10k-mt',{})[key],x=S.read('atlas10k-x',{})['j|'+key];return near((moved?m:x)&&(moved?m:x)[1])}
  if(room==='india')return cs('india-atlas','ita-v2');
  if(room==='peaks')return cs('summits','summits-marks','climbed');
  return cs('radius','radius:saved','radius:done')||!moved}                              // Radius keeps visit notes on the phone only, so a changed note was always made here
let looking=Promise.resolve();const sawRaw={};
function look(room,live,again){
  const sig=RAWS[room].map(raw).join('\u0001');if(live&&!again&&sawRaw[room]===sig)return looking;sawRaw[room]=sig;
  return looking=looking.then(async()=>{heed(room);
  const now=await A.readRoom(room);if(!now)return;const B=base(),b=B[room],slim={};for(const k in now)slim[k]=blank(now[k]);
  if(b&&JSON.stringify(b)===JSON.stringify(slim))return;
  const ch=b?[...new Set([...Object.keys(b),...Object.keys(slim)])].filter(k=>!same(blank(b[k]),blank(slim[k]))):[];
  B[room]=slim;S.write('safarnama:base',B);if(ch.length)tell();
  if(!live||!ch.length||ch.length>4)return;         // many at once is a sync or a restore, not a tap
  for(const k of ch)if(fresh(room,k,blank(b[k]).s!==blank(slim[k]).s))await pass(room,k,blank(b[k]),blank(slim[k]));
}).catch(()=>{})}

/* ---------- saved in one atlas, missing in its twin ---------- */
async function gaps(){const skip=S.read('safarnama:skip',{}),R={},out=[],seen=new Set();for(const r of Object.keys(A.LISTS))R[r]=over(r,await A.readRoom(r));
  for(const r in R){if(!R[r])continue;for(const k in R[r]){const e=blank(R[r][k]);if(!e.s)continue;const p=await A.find(r,k);if(!p)continue;
    for(const q of await A.twins(p)){if(!R[q.room])continue;const cur=blank(R[q.room][q.key]);if(RANK[cur.s]>=RANK[e.s])continue;const id=q.room+':'+q.key;if(RANK[skip[id]]>=RANK[e.s]||seen.has(id+e.s))continue;seen.add(id+e.s);
      const up=out.find(x=>x.id===id);if(up){if(RANK[e.s]>RANK[up.e.s])Object.assign(up,{e,from:r});continue}out.push({id,name:p.name,from:r,to:q.room,key:q.key,e,cur})}}}
  return out}
async function shareAll(L){await backup('before sharing');const undo=[];for(const g of L){const f={};if(g.e.s==='b')for(const k of['d','r','n'])if(g.e[k])f[k]=['',g.e[k]];undo.push([g.to,g.key,g.cur,g.e.s]);queue(g.to,g.key,Object.assign({op:'raise',s:g.e.s},f))}
  S.write('safarnama:last',{t:Date.now(),n:L.length,undo});tell()}
const leaveAll=L=>{const s=S.read('safarnama:skip',{});for(const g of L)s[g.id]=g.e.s;S.write('safarnama:skip',s);tell()};
function undoAll(){const l=S.read('safarnama:last',null);if(!l)return;const s=S.read('safarnama:skip',{});for(const[r,k,c,was]of l.undo){queue(r,k,{op:'put',s:c.s,d:['',c.d],r:['',c.r],n:['',c.n]});s[r+':'+k]=was}S.write('safarnama:skip',s);S.write('safarnama:last',null);tell()}

/* ---------- marking a place in Safarnama itself: every atlas that lists it gets the mark ---------- */
async function doors(p){const L=[],add=q=>{if(q&&!L.some(x=>x.room===q.room&&x.key===q.key))L.push(q)};
  for(const r of p.rooms||[{id:p.room,key:p.key}])add(await A.find(r.id,r.key||p.key)||(r.id===p.room&&p.lat==null?Object.assign({},p,{room:r.id,key:r.key||p.key}):null));
  for(const q of L.slice())for(const t of await A.twins(q))add(t);return L}
async function mark(p,s,v){if(p.room==='edge'){ADV.want(p.key,s==='w');return 1}const L=await doors(p);for(const q of L){const c={op:'put',s};for(const f of['d','r','n'])if(v&&f in v)c[f]=['',v[f]];queue(q.room,q.key,c)}return L.length}                       // 0: nothing was saved, so the heart goes back
async function stateOf(p){let e=blank();for(const q of await doors(p)){const O=over(q.room,await A.readRoom(q.room)||{}),x=blank(O[q.key]);if(RANK[x.s]>RANK[e.s])e.s=x.s;if(x.s==='b'){if(x.d.length>e.d.length)e.d=x.d;e.r=e.r||x.r;e.n=e.n||x.n}}return e}

/* ---------- your account ---------- */
const CFG={apiKey:'AIzaSyAIetvQqp9Q6oaC3UA1UivE-VfOQrB9QcM',authDomain:'world-atlas-7587a.firebaseapp.com',projectId:'world-atlas-7587a',storageBucket:'world-atlas-7587a.firebasestorage.app',messagingSenderId:'135854011627',appId:'1:135854011627:web:e6f653947ff85e39ecbaae'};
let up=null,user=null,other=null,known=false,why='';            // why: '' | 'offline' | 'signin' | 'later'
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('sign-in library'))};document.head.append(s)});
function connect(){return up||(up=(async()=>{/* the newer, smaller library first. If it does not load, or keeps failing here, this phone goes back to the older one */
  if(!window.firebase&&S.read('safarnama:fire','')!=='old')await script('vendor/firebase-12.14.0.js').catch(()=>S.write('safarnama:fire','old'));
  for(const n of['app','auth','firestore'])if(!window.firebase||(n!=='app'&&!firebase[n]))await script(`vendor/firebase-${n}-compat-10.12.2.js`);
  const app=firebase.apps.length?firebase.app():firebase.initializeApp(CFG),au=app.auth();
  /* a phone holds one person's saves. Someone else signing in waits at the door until the phone has been cleared (account.js) */
  await new Promise(ok=>au.onAuthStateChanged(u=>{const had=S.read('safarnama:uid','');other=u&&had&&had!==u.uid?u:null;user=other?null:u;if(user)S.write('safarnama:uid',user.uid);known=true;ok();tell();if(user)soon()}));return{fs:app.firestore(),au}})().catch(e=>{up=null;throw e}))}

/* ---------- a copy of everything, kept on this phone before the first change and once a day after that ---------- */
const KEYS=['safarnama:home','ita-v2','atlas10k-marks','atlas10k-mt','atlas10k-x','summits-marks','climbed','next','radius:saved','radius:done','radius:journal','radius:trips','safarnama:adv','safarnama:out'];
const own=()=>new Promise((ok,no)=>{const q=indexedDB.open('safarnama',1);q.onupgradeneeded=()=>q.result.createObjectStore('backup',{keyPath:'t'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const bk=async(mode,f)=>{const d=await own();return new Promise((ok,no)=>{const t=d.transaction('backup',mode),q=f(t.objectStore('backup'));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}})};
const snapshot=()=>{const v={};for(const k of KEYS){const x=raw(k);if(x!=null)v[k]=x}return v};
async function backup(note){const L=await bk('readonly',o=>o.getAll()),l=L[L.length-1],v=snapshot();if(l&&JSON.stringify(l.v)===JSON.stringify(v))return;
  await bk('readwrite',o=>o.put({t:Date.now(),note:note||'',v}));for(const x of L.slice(1,-6))await bk('readwrite',o=>o.delete(x.t))}   // the very first one is never dropped
const backups=()=>bk('readonly',o=>o.getAll()).catch(()=>[]);
async function daily(){const L=await backups(),l=L[L.length-1];if(!l||Date.now()-l.t>864e5)await backup('daily')}

/* the same copy in your account, one for each day of the week, so a lost phone does not take them with it */
async function cloudCopy(){const d=A.ymd(new Date());if(S.read('safarnama:cc','')===d||!user)return false;const{fs}=await connect(),c=fs.collection('users').doc(user.uid).collection('apps').doc('safarnama').collection('copies'),w=new Date().getDay(),v=snapshot();for(const k in v)if(v[k].length<9e5){const y=/^safarnama:(adv|out)$/.test(k)?await SEAL.text(v[k]):{v:v[k]};if(SEAL.on()&&!SEAL.has()&&/^safarnama:/.test(k))continue;await c.doc(w+'_'+esc(k)).set(Object.assign({k,v:y.v,d,t:Date.now()},y.x?{x:1}:{}))}S.write('safarnama:cc',d);return true}
async function cloudCopies(){const{fs}=await connect();if(!user)return[];const q=await fs.collection('users').doc(user.uid).collection('apps').doc('safarnama').collection('copies').get(),by={};for(const x of q.docs){const r=x.data();if(!r||typeof r.v!=='string'||!KEYS.includes(r.k))continue;const y=await SEAL.untext(r);if(y==null)continue;const b=by[r.d]||(by[r.d]={d:r.d,t:r.t,v:{}});b.v[r.k]=y}return Object.values(by).sort((a,b)=>b.d.localeCompare(a.d))}

/* ---------- sending ---------- */
const wait=m=>Object.assign(new Error(m),{later:true});
const esc=k=>encodeURIComponent(k).replace(/\./g,'%2E');
/* a failure that is the library's own, not the signal's or the account's, three times over: use the older library from the next start */
function trouble(e){const c=String(e&&e.code||'').replace(/^.*\//,'');if(!window.firebase||!firebase.SDK||/^(unavailable|offline|locked|later|aborted|cancelled|deadline-exceeded|permission-denied|unauthenticated|resource-exhausted|network-request-failed|too-many-requests|invalid-credential|wrong-password|user-not-found)$/.test(c)||e&&e.later)return;const n=S.read('safarnama:firebad',0)+1;S.write('safarnama:firebad',n);if(n>2){S.write('safarnama:fire','old');S.write('safarnama:firebad',0)}}
/* India, Summits and Radius keep each list as one record in the account, with the time it last changed */
const APPROOM={'india-atlas':'india',summits:'peaks',radius:'near'};
async function record(fs,app,k,change){
  const ref=fs.collection('users').doc(user.uid).collection('apps').doc(app).collection('kv').doc('k_'+esc(k));let done=null;
  await fs.runTransaction(async tx=>{done=null;const sn=await tx.get(ref),r=sn.exists?sn.data():null,loc=raw(k),lt=S.read('cs:'+app+':t',{})[k]||0,pend=S.read('cs:'+app+':p',{})[k],rt=r&&r.t||0;
    if(r&&loc!=null&&loc!==r.v&&(lt<=1||rt<=1))throw wait('this atlas has not joined your account on this phone yet');
    const v=r&&r.v!=null&&!pend&&rt>=lt?r.v:loc!=null?loc:r&&r.v;if(v==null&&app==='india-atlas')throw wait('nothing saved in India yet');
    const n=change(v==null?{}:JSON.parse(v));if(!n)return;const j=JSON.stringify(n);if(j.length>9e5)throw wait('too large');
    const t=Math.max(Date.now(),rt+1,lt+1);tx.set(ref,{k,v:j,t});done={v:j,t}});
  /* if you opened that atlas meanwhile, leave this phone's copy to it: it is listening, and will take the change in itself */
  if(done&&raw(k)!=null&&!(window.SHELL&&SHELL.live(APPROOM[app]))){put(k,done.v);const T=S.read('cs:'+app+':t',{}),P=S.read('cs:'+app+':p',{});T[k]=done.t;delete P[k];S.write('cs:'+app+':t',T);S.write('cs:'+app+':p',P)}}
const SEND={
  async india(fs,C){await record(fs,'india-atlas','ita-v2',M=>{let ch=false;const now=Date.now();for(const x of['want','been','visits','notes'])M[x]=M[x]||{};
    for(const k in C){const c=C[k];if(k==='@home'){const n=inIndia(c.home);if((M.home||{}).name!==n){M.home={name:n,lat:c.home.lat,lng:c.home.lng};ch=true}continue}if(k[0]==='@'){ch=tripIndia(M,c,now)||ch;continue}
      const v=M.visits[k]||{},cur={s:M.been[k]?'b':M.want[k]?'w':'',d:v.date||'',r:v.rating||0,n:[v.line,M.notes[k]].filter(Boolean).join('\n')},n=merge(cur,c);if(same(n,cur))continue;
      if(n.s!==cur.s){if(n.s==='b')M.been[k]=now;else{delete M.been[k];if(n.s==='w')M.want[k]=M.want[k]||now;else delete M.want[k]}ch=true}
      if(n.s==='b'){const w=M.visits[k]=Object.assign({date:'',rating:0},M.visits[k]);
        if(n.d!==cur.d&&/^(\d{4}-\d\d-\d\d)?$/.test(n.d)){w.date=n.d;ch=true}                 // India needs a full day; a bare month stays out
        if(n.r!==cur.r){w.rating=n.r;ch=true}
        if(n.n!==cur.n){if(!w.line){if(n.n)M.notes[k]=n.n;else delete M.notes[k];ch=true}else if(!M.notes[k]&&n.n.length<=90){if(n.n)w.line=n.n;else delete w.line;ch=true}
          else if(c.op==='put'){delete w.line;if(n.n)M.notes[k]=n.n;else delete M.notes[k];ch=true}}}}
    if(!ch)return null;M.t=now;return M})},
  async peaks(fs,C){const J=await A.idb('summit-journal','j',o=>o.getAll())||[],add=[];
    await record(fs,'summits','summits-marks',M=>{let ch=false;add.length=0;for(const k in C){if(k[0]==='@')continue;const j=J.find(x=>x.id===k),cur={s:M[k]||'',d:j&&j.date||'',r:0,n:j&&j.notes||''},n=merge(cur,C[k]);
      if(n.s!==cur.s){if(n.s)M[k]=n.s;else delete M[k];ch=true}
      if(n.s==='b'&&/^\d{4}-\d\d-\d\d$/.test(n.d)&&(!j||(C[k].op==='put'&&String(j.k).startsWith('saf-')))&&(n.d!==cur.d||n.n!==cur.n))add.push({k:'saf-'+k,id:k,date:n.d,notes:n.n,photo:null})}return ch?M:null});
    for(const v of add){const id='summit-journal|j|s:'+v.k,t=Date.now();await fs.collection('users').doc(user.uid).collection('apps').doc('summits').collection('idb').doc('r_'+esc(id)).set({id,db:'summit-journal',store:'j',key:v.k,kt:'s',j:JSON.stringify(v),del:false,t})}},
  async near(fs,C){if(C['@home']){const h=C['@home'].home;await record(fs,'radius','radius:pref:last',M=>M&&(M.mode==='gps'||M.label==='Around '+h.name)?null:{origin:{lat:h.lat,lng:h.lng},label:'Around '+h.name,mode:'place'})}
    const sv=S.read('radius:saved',{}),dn=S.read('radius:done',{}),Jr=S.read('radius:journal',{}),plan={};
    for(const k in C){if(k[0]==='@')continue;const j=Jr[k]||{},cur={s:dn[k]?'b':sv[k]?'w':'',d:(dn[k]||{}).on||'',r:j.rating||0,n:j.line||''},place=((sv[k]||dn[k])||C[k]).place;if(!place)continue;const n=merge(cur,C[k]);if(!same(n,cur))plan[k]={n,cur,place}}
    const now=S2();if(!Object.keys(plan).length)return;
    await record(fs,'radius','radius:saved',M=>{let ch=false;for(const k in plan){const{n,place}=plan[k];if(n.s==='w'&&!M[k]){M[k]={place,savedAt:now};ch=true}if(n.s===''&&M[k]){delete M[k];ch=true}}return ch?M:null});
    await record(fs,'radius','radius:done',M=>{let ch=false;for(const k in plan){const{n,place}=plan[k];if(n.s==='b'){const on=/^\d{4}-\d\d-\d\d$/.test(n.d)?n.d:undefined;if(!M[k]){M[k]={place,at:now,on};ch=true}else if(on&&M[k].on!==on){M[k].on=on;ch=true}}else if(M[k]){delete M[k];ch=true}}return ch?M:null});
    let jc=false;for(const k in plan){const{n,cur}=plan[k];if(n.s==='b'&&(n.r!==cur.r||n.n!==cur.n)){Jr[k]=Object.assign({mood:'',photo:false},Jr[k],{line:n.n.replace(/\s+/g,' ').slice(0,200),rating:n.r,at:(Jr[k]||{}).at||now});jc=true}}if(jc)S.write('radius:journal',Jr)},
  async world(fs,C){const ref=fs.collection('users').doc(user.uid);let m,x;
    await fs.runTransaction(async tx=>{m={};x={};const sn=await tx.get(ref),d=sn.exists?sn.data():{};if(!d.m&&d.marks)throw wait('open World once first');
      const mt=S.read('atlas10k-mt',{}),lx=S.read('atlas10k-x',{}),newer=(a,b)=>!Array.isArray(b)?a:Array.isArray(a)&&a[1]>b[1]?a:b,now=Date.now();
      for(const k in C){const c=C[k];if(k==='@home'){const e=newer(lx.home,(d.x||{}).home),n=inWorld(c.home);if(!e||e[0]!==n)x.home=[n,Math.max(now,(e&&e[1]||0)+1)];continue}if(k[0]==='@'){tripWorld(c,id=>newer(lx['t|'+id],(d.x||{})['t|'+id]),x,now);continue}
        const a=newer(mt[k],(d.m||{})[k]),j=newer(lx['j|'+k],(d.x||{})['j|'+k]),v=j&&j[0]||{},cur={s:a&&a[0]||'',d:v.d||'',r:v.r||0,n:v.n||''},n=merge(cur,c);if(n.d)n.d=n.d.slice(0,7);
        if(n.s!==cur.s)m[k]=[n.s,Math.max(now,(a&&a[1]||0)+1)];
        if(n.s==='b'&&(n.d!==cur.d||n.r!==cur.r||n.n!==cur.n))x['j|'+k]=[Object.assign({},v,{d:n.d,r:n.r,n:n.n.slice(0,2000)}),Math.max(now,(j&&j[1]||0)+1)]}
      if(Object.keys(m).length||Object.keys(x).length){const doc={at:firebase.firestore.FieldValue.serverTimestamp()};if(Object.keys(m).length)doc.m=m;if(Object.keys(x).length)doc.x=x;tx.set(ref,doc,{merge:true})}});
    if(raw('atlas10k-marks')==null)return;const mt=S.read('atlas10k-mt',{}),W=S.read('atlas10k-marks',{}),X=S.read('atlas10k-x',{});
    for(const k in m){mt[k]=m[k];if(m[k][0])W[k]=m[k][0];else delete W[k]}Object.assign(X,x);S.write('atlas10k-mt',mt);S.write('atlas10k-marks',W);S.write('atlas10k-x',X)}
};
/* a place added to a trip, in the atlas that trip belongs to */
function tripIndia(M,c,now){M.trips=M.trips||[];let t=M.trips.find(x=>x.id===c.trip);
  if(c.set){const z=c.set;if(z.gone){if(!t)return false;M.trips=M.trips.filter(x=>x!==t);if(M.tripId===c.trip){M.tripId='';M.trip=[]}return true}if(!t){if(!z.name)return false;t={id:c.trip,t:now,name:z.name,stops:[],start:'',budget:0,note:''};M.trips.unshift(t)}if('name'in z)t.name=z.name;if('start'in z)t.start=z.start;if(z.stops)t.stops=z.stops.slice();t.u=now;if(M.tripId===t.id){M.trip=[...t.stops];if('name'in z)M.tripName=z.name;if('start'in z)M.tripStart=z.start}return true}if(!t){if(!c.name)return false;t={id:c.trip,t:now,name:c.name,stops:[],start:c.start||'',budget:0,note:''};M.trips.unshift(t)}
  if((t.stops||[]).includes(c.key))return false;t.stops=[...(t.stops||[]),c.key];t.u=now;if(M.tripId===t.id)M.trip=[...t.stops];return true}
function tripWorld(c,get,x,now){const e=x['t|'+c.trip]||get(c.trip);let t=e&&e[0];
  if(c.set){const z=c.set,at=Math.max(now,(e&&e[1]||0)+1);if(z.gone){if(t)x['t|'+c.trip]=[null,at];return}if(!t&&!z.name)return;t=Object.assign({n:'Trip',m:-1,p:[],c:now},t);if('name'in z)t.n=z.name;if('start'in z){if(z.start)t.d=z.start;else delete t.d}if(z.stops)t.p=z.stops.slice();x['t|'+c.trip]=[t,at];return}if(!t){if(!c.name)return;t=Object.assign({n:c.name,m:-1,p:[],c:now},c.start?{d:c.start}:{})}if((t.p||[]).includes(c.key))return;x['t|'+c.trip]=[Object.assign({},t,{p:[...(t.p||[]),c.key]}),Math.max(now,(e&&e[1]||0)+1)]}
const addTrip=(room,trip,key,name,start)=>queue(room,'@'+trip+'|'+key,{trip,key,name:name||'',start:start||''});
/* change a trip: any of name, start and stops, or gone. One waiting change a trip, the later words winning */
function setTrip(room,trip,v){const k='@set|'+trip,old=((box()[room]||{})[k]||{}).set||{},o=box();
  /* stops named outright replace any that were still being added one by one */
  if(v.stops||v.gone){for(const x in o[room]||{})if(x.startsWith('@'+trip+'|')){const c=o[room][x];if(c.name&&!('name'in v)&&!old.name)v=Object.assign({name:c.name,start:c.start||''},v);delete o[room][x]}S.write('safarnama:out',o)}
  queue(room,k,{trip,set:v.gone?{gone:1}:Object.assign({},old.gone?{}:old,v)})}
/* trips with the places still on their way counted in */
function overTrips(L){const o=box();for(const r in o)for(const k in o[r]){if(k[0]!=='@'||k==='@home')continue;const c=o[r][k],t=L.find(x=>x.room===r&&x.id===c.trip);if(c.set){const z=c.set;if(z.gone){if(t)L.splice(L.indexOf(t),1);continue}const y=t||(z.name?{room:r,id:c.trip,name:z.name,stops:0,keys:[],start:'',at:c.t}:null);if(!y)continue;if(!t)L.unshift(y);if('name'in z)y.name=z.name;if('start'in z)y.start=z.start;if(z.stops){y.keys=z.stops.slice();y.stops=y.keys.length}continue}if(t){if(!(t.keys||[]).includes(c.key)){t.keys=[...(t.keys||[]),c.key];t.stops=t.keys.length}}else if(c.name)L.unshift({room:r,id:c.trip,name:c.name,stops:1,keys:[c.key],start:c.start||'',at:c.t})}return L}

let busy=false,again=false,timer=0,gap=0;
const soon=(ms=900)=>{clearTimeout(timer);timer=setTimeout(flush,ms)};
const waiting=()=>Object.values(box()).reduce((n,c)=>n+Object.keys(c).length,0);
async function flush(){
  if(busy){again=true;return}const o=box(),rooms=Object.keys(o).filter(r=>Object.keys(o[r]).length&&SEND[r]);if(!rooms.length){why='';return}
  if(!navigator.onLine){why='offline';tell();return}
  busy=true;again=false;let left=false;
  try{const{fs}=await connect();if(!user){why='signin';return}await daily().catch(()=>{});
    for(const r of rooms){
      if(r!=='world'&&window.SHELL&&SHELL.now()===r&&SHELL.live(r)){left=true;continue}           // never write under an atlas you are looking at; World listens entry by entry, so it can take one
      if(r!=='world'&&window.SHELL&&SHELL.close(r))await new Promise(ok=>setTimeout(ok,1500));   // let go of an open copy first, and give its own last save time to land
      const C=o[r];
      try{await SEND[r](fs,C);const n=box();for(const k in C)if(n[r]&&n[r][k]&&n[r][k].t===C[k].t)delete n[r][k];if(n[r]&&!Object.keys(n[r]).length)delete n[r];S.write('safarnama:out',n);await look(r,false);gap=0;why=''}
      catch(e){trouble(e);left=true;why=e&&e.later?'later':navigator.onLine?'later':'offline';note(r,e)}}
  }catch(e){trouble(e);left=true;why=navigator.onLine?'later':'offline';note('account',e)}
  finally{busy=false;tell();if(again)soon();else if(left){gap=Math.min((gap||15e3)*2,3e5);soon(gap)}}}
/* before a room opens: let a change meant for it land first, for a few seconds at most */
async function ahead(r,ms=4000){const t=Date.now();await looking;while(box()[r]&&navigator.onLine&&why!=='signin'&&Date.now()-t<ms){if(busy)await new Promise(ok=>setTimeout(ok,80));else{clearTimeout(timer);await flush();if(box()[r])return}}}
const note=(r,e)=>S.write('safarnama:err',{r,m:String(e&&(e.code||e.message)||e).slice(0,160),t:Date.now()});
addEventListener('online',()=>{gap=0;soon(400)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&waiting()){gap=0;soon(600)}});

window.SHARE={trouble,setTrip,cloudCopy,cloudCopies,queue,readAt:A.readRoom,over1:(a,b)=>merge(a,b),same,blank,RANK,city,homes,connect,ahead,over,overTrips,look,gaps,shareAll,leaveAll,undoAll,mark,stateOf,doors,addTrip,flush,soon,waiting,backup,backups,daily,snapshot,KEYS,merge,
  on:f=>listeners.push(f),get last(){return last},clearLast(){last=null},get why(){return why},get user(){return user},get other(){return other},get known(){return known},lastBatch:()=>S.read('safarnama:last',null)};
/* first look: remember how things stand, so only what you do from now on counts as a change */
(async()=>{for(const r of Object.keys(A.LISTS))await look(r,false);await daily().catch(()=>{});if(waiting())soon(2500)})();
})();
