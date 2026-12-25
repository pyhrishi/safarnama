/* Your account, on Safarnama's own page: signing in and out, the devices that use it, clearing a phone, and deleting your travel data.
   It is the sign-in every atlas here already shares, so doing it once is enough for all of them. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,H=window.SHARE,G=window.GUARD,{$,$$,esc,num,ic}=U;
const back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`;
/* what the travel apps keep on a phone. Only these are ever cleared: other projects on this address are left alone */
const MINE=/^(safarnama:|atlas-boot$|atlas10k-|ita-|summits-|radius:|cs:(india-atlas|summits|radius):|(fit|climbed|finder|ladopt|next|tmlay|cardk)$|(pack|chk|train|trainw|trk):)/,
 DBS=['safarnama','safarnama-adventures','safarnama-album','safarnama-lock','atlas-local','atlas-photos','ita-photos','summit-journal','radius','firestore/[DEFAULT]/world-atlas-7587a/main'],APPS=['india-atlas','summits','radius','safarnama'],COLS=['kv','idb','adv','advpics','copies'];
const left=()=>H.waiting()+ADV.waiting();

/* ---------- plain words for what can go wrong ---------- */
const nice=e=>{const c=String(e&&e.code||'').replace('auth/','');return{'wrong-password':'That email and password do not match.','user-not-found':'That email and password do not match.','invalid-credential':'That email and password do not match.','invalid-login-credentials':'That email and password do not match.','invalid-email':'That does not look like an email address.','too-many-requests':'Too many tries. Wait a few minutes, or reset the password.','network-request-failed':'There is no signal.','user-disabled':'This account is switched off.','requires-recent-login':'Enter your password again first.'}[c]||'That did not work. Try again in a moment.'};
const gone=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- this device, and the others ---------- */
const DK='safarnama:dev';let id='';try{id=localStorage.getItem(DK)||'';if(!id){id=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(36)).join('').slice(0,10);localStorage.setItem(DK,id)}}catch(e){id='here'}
const kind=()=>{const u=navigator.userAgent,n=/iPad|Macintosh.*Mobile/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?'iPad':/iPhone/.test(u)?'iPhone':/Android/.test(u)?'Android phone':/Windows/.test(u)?'Windows computer':/Mac/.test(u)?'Mac':'Computer';return n+(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches?', from the Home Screen':', in the browser')};
function here(){if(!H.user)return;const d=ADV.one('dev/'+id);if(d&&d.out)return leaveNow();if(!d||G.now()-(d.t||0)>216e5||d.n!==kind())ADV.put('dev/'+id,{n:kind(),t:G.now()})}
let going=false;async function leaveNow(){if(going)return;going=true;U.say('This device was signed out from another one');ADV.put('dev/'+id,null);await gone(3500);await out(true)}
ADV.on(()=>{const d=ADV.one('dev/'+id);if(d&&d.out)leaveNow()});
const ago=t=>{const h=(G.now()-t)/36e5;return h<1?'in the last hour':h<24?'today':h<48?'yesterday':'on '+U.onDay(A.ymd(new Date(t)))};

/* ---------- clearing this phone ---------- */
async function clear(){S.freeze();for(const r of['world','india','near','peaks','edge'])try{SHELL.close(r)}catch(e){}
  const k=[];for(let i=0;i<localStorage.length;i++)k.push(localStorage.key(i));const wipe=()=>{for(const x of k)if(MINE.test(x))localStorage.removeItem(x)};wipe();
  for(const n of DBS)await Promise.race([new Promise(ok=>{let q;try{q=indexedDB.deleteDatabase(n)}catch(e){return ok()}q.onsuccess=q.onerror=q.onblocked=()=>ok()}),gone(1500)]);
  if(window.caches)for(const n of['safarnama-keep','safarnama-pics'])await caches.delete(n).catch(()=>{});wipe()}
async function out(wipe){try{const{au}=await H.connect();await au.signOut()}catch(e){G.miss(e,'signing out')}if(wipe)await clear();else try{localStorage.removeItem('safarnama:uid')}catch(e){}location.replace(location.pathname)}
function askOut(){const n=left(),b=U.panel(`<h2>Sign out</h2>${n?`<p class="none">${n===1?'One change has':num(n)+' changes have'} not reached your account yet. ${navigator.onLine?'Wait a moment and it goes by itself.':'It goes when there is a signal.'} If you clear this phone now, ${n===1?'it is':'they are'} lost.</p>`:'<p class="none">Your saves stay in your account.</p>'}<ul class="rooms2 qk"><li><button data-o="wipe"><b>Sign out and clear this phone</b></button></li><li><button data-o="keep"><b>Sign out, and leave the saves here</b></button></li><li><button data-shut><b>Stay signed in</b></button></li></ul>`,'Sign out');
  b.onclick=e=>{const o=e.target.closest('[data-o]');if(!o)return;if(o.dataset.o==='wipe'&&n&&!o.dataset.sure){o.dataset.sure=1;o.firstChild.textContent='Tap again to lose what has not been sent';return}b.onclick=null;U.shut();U.say('Signing out');out(o.dataset.o==='wipe')}}

/* ---------- deleting ---------- */
async function wipeCloud(fs,uid,tell){const u=fs.collection('users').doc(uid);let n=0;const all=async c=>{const q=await c.get();for(const d of q.docs){await c.doc(d.id).delete();tell(++n)}};
  for(const a of APPS)for(const c of COLS)await all(u.collection('apps').doc(a).collection(c));await all(u.collection('photos'));await u.delete();return n}
function askDelete(){const b=U.panel(`<h2>Delete my travel data</h2><p class="none">This removes your lists, visits, trips, notes, photos and adventures from your account and from this phone. It covers Safarnama, The Great Atlas, India Travel Atlas, Summits and Radius. It cannot be undone.</p><p class="none">Your sign-in itself stays, because your other apps use it too.</p>
  <form class="visit3"><div class="btns"><button class="btn quiet" type="button" data-bk>Save a backup first</button></div><label>Password<input name="p" type="password" autocomplete="current-password" maxlength="200"></label><label>Type DELETE to go on<input name="d" autocomplete="off" autocapitalize="characters" maxlength="10"></label><p class="err" role="alert"></p><div class="btns"><button class="btn">Delete it all</button><button class="btn quiet" type="button" data-shut>Keep everything</button></div></form>`,'Delete my travel data'),f=$('form',b),err=$('.err',f);
  $('[data-bk]',f).onclick=async()=>{SAFE.give(`safarnama-backup-${A.ymd(new Date())}.json`,await SAFE.make({photos:true}),'application/json')};
  f.onsubmit=async e=>{e.preventDefault();if(f.d.value.trim().toUpperCase()!=='DELETE'){err.textContent='Type DELETE in the second box.';return}const go=$('.btn:not(.quiet)',f);go.disabled=true;go.textContent='Checking';err.textContent='';
    try{const{fs,au}=await H.connect(),u=au.currentUser;await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,f.p.value));await wipeCloud(fs,u.uid,n=>go.textContent=`Deleted ${num(n)}`);U.shut();await out(true)}catch(x){G.miss(x,'deleting');err.textContent=nice(x);go.disabled=false;go.textContent='Delete it all'}}}

/* ---------- the page ---------- */
async function open(){const el=U.push('list',`${back}<div class="pad top2"><h1>Your account</h1><div id="acIn">${U.spin}</div></div>`,{label:'Your account'}),e=$('#acIn',el);let last='';
  const draw=()=>{if(!el.isConnected)return;const u=H.user,o=H.other,n=left(),D=u?ADV.rows('dev').sort((a,b)=>(b.id===id)-(a.id===id)||b.t-a.t):[],sig=JSON.stringify([u&&u.uid,o&&o.uid,n,D,navigator.onLine]);if(sig===last)return;last=sig;
    if(o){e.innerHTML=`<p class="line2">This phone holds someone else’s saves.</p><p class="none">You signed in as ${esc(o.email||'another account')}. To keep the two apart, this phone has to be cleared first. The other person’s saves stay in their own account.</p><div class="btns"><button class="btn" data-a="swap">Clear this phone and carry on</button><button class="btn quiet" data-a="undo">Sign back out</button></div>`;return}
    if(!u){e.innerHTML=`<p class="none">Sign in and your list, visits and trips are the same on every device, in Safarnama and in the four apps it brings together. Without it, everything still works and stays on this phone.</p>
      <form class="visit3" id="inF"><label>Email<input name="e" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="200" required></label><label>Password<input name="p" type="password" autocomplete="current-password" maxlength="200" required></label><p class="err" role="alert"></p><div class="btns"><button class="btn">Sign in</button><button class="btn quiet" type="button" data-a="forgot">Forgot password</button></div></form>${n?`<p class="none">${n===1?'One change is':num(n)+' changes are'} waiting here, and ${n===1?'goes':'go'} to your account once you sign in.</p>`:''}`;return}
    e.innerHTML=`<p class="line2">Signed in as ${esc(u.email||'you')}.</p><p class="none">${n?`${n===1?'One change is':num(n)+' changes are'} on the way to your account.`:'Everything here is in your account.'}</p>
      <section><h2>Your devices</h2><ul class="rooms2">${D.map(d=>`<li>${d.id===id?`<p><span><b>${esc(d.n)}</b><span>This one</span></span></p>`:`<button data-out="${esc(d.id)}"><span><b>${esc(d.n)}</b><span>Last here ${esc(ago(d.t))}</span></span><span class="lnk3">${d.out?'Signing out':'Sign out'}</span></button>`}</li>`).join('')||'<li><p>This one shows here in a moment.</p></li>'}</ul></section>
      <div class="btns"><button class="btn quiet" data-a="out">Sign out</button><button class="btn quiet" data-a="del">Delete my travel data</button></div>`};
  const off=()=>{e.innerHTML=`<p class="none">${navigator.onLine?'The sign-in did not load.':'There is no signal, so signing in has to wait. Everything you do is kept on this phone until then.'}</p><div class="btns"><button class="btn" data-a="again">Try again</button></div>`},start=async()=>{e.innerHTML=U.spin;last='';try{await H.connect();here();draw()}catch(x){G.miss(x,'sign-in');off()}};
  H.on(()=>{if(el.isConnected&&H.known){here();draw()}});ADV.on(()=>{if(el.isConnected&&H.user)draw()});start();
  el.addEventListener('submit',async x=>{const f=x.target.closest('#inF');if(!f)return;x.preventDefault();const b=$('.btn',f),er=$('.err',f);b.disabled=true;b.textContent='Signing in';er.textContent='';try{const{au}=await H.connect();await au.signInWithEmailAndPassword(f.e.value.trim().toLowerCase(),f.p.value);f.p.value='';await gone(250);if(H.user){U.say('Signed in');ADV.hello();H.flush();VIEWS.again()}draw()}catch(z){er.textContent=nice(z);b.disabled=false;b.textContent='Sign in';f.p.select()}});
  el.addEventListener('click',async x=>{const d=x.target.closest('[data-out]');if(d){const r=ADV.one('dev/'+d.dataset.out);if(r){ADV.put('dev/'+d.dataset.out,Object.assign({},r,{out:1}));U.say('It signs out the next time it is opened')}return}
    const k=(x.target.closest('[data-a]')||{dataset:{}}).dataset.a;if(k==='again')start();if(k==='out')askOut();if(k==='del')askDelete();if(k==='undo'){U.say('Signing out');out(false)}
    if(k==='swap'){await clear();location.replace(location.pathname)}
    /* the same answer whether or not there is such an account */
    if(k==='forgot'){const f=$('#inF',el),m=f.e.value.trim().toLowerCase(),er=$('.err',f);if(!/^\S+@\S+\.\S+$/.test(m)){er.textContent='Enter your email first.';f.e.focus();return}try{const{au}=await H.connect();await au.sendPasswordResetEmail(m)}catch(z){if(/network|too-many/.test(z&&z.code||'')){er.textContent=nice(z);return}}er.textContent='';U.say('If that address has an account, a reset link is on its way')}})}
/* once a day, if you are signed in, a copy of everything goes to your account as well: seven days, then it goes round again */
async function daily(){if(!navigator.onLine||!S.read('safarnama:uid',''))return;await H.connect().catch(()=>{});if(!H.user)return;here();await H.cloudCopy().catch(e=>G.miss(e,'daily copy'))}
setTimeout(()=>daily().catch(()=>{}),12000);
window.ACCOUNT={open,out,clear,wipeCloud,id:()=>id,daily,MINE,DBS,nice};
})();
