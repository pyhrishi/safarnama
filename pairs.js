/* One list of places. The atlases were made apart, so some places sit in two of them under different names: Phugtal Gompa and Phuktal
   Monastery, City Palace Udaipur and Udaipur City Palace. This finds the likely ones by name and distance and asks you about them.
   Your answer joins the two entries in Safarnama, or keeps them apart. Nothing in any atlas changes, and any answer can be taken back. */
(function(){
'use strict';
const A=window.ATLAS,U=window.UI,{$,$$,esc,num,ic}=U,NAMES=Object.assign({},U.ROOM);
const back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`;

/* ---------- how alike two names are ----------
   Words that say what kind of place it is are set aside and must not disagree: a fort is not the lake below it. */
const WORDS={t:'temple mandir kovil koil gudi devasthanam devasthan math matha shrine temples',g:'gurudwara gurdwara',f:'fort fortress qila quila kila killa citadel forts',p:'palace mahal haveli palaces havelis',l:'lake tal taal sarovar jheel tso talab lakes',r:'reservoir dam',w:'falls fall waterfall waterfalls',b:'beach beaches',i:'island islands',n:'national park wildlife sanctuary reserve tiger bird biosphere np',h:'hill hills peak mount mountain betta parvat',c:'caves cave',m:'monastery gompa monasteries',x:'church basilica cathedral churches',q:'mosque masjid',d:'dargah',o:'tomb mausoleum maqbara tombs',u:'museum museums',k:'market bazaar bazar markets',e:'garden gardens',s:'pass la',v:'valley',z:'river',y:'stepwell vav baoli baori',j:'trek circuit',a:'glacier',1:'ghat ghats',2:'stupa stupas',3:'railway train',4:'viewpoint',5:'festival mela',6:'zoo',7:'bridge setu',8:'lighthouse',9:'memorial statue',B:'camp base'},KIND={};
for(const k in WORDS)for(const w of WORDS[k].split(' '))KIND[w]=k;
const FILL=new Set('the of and in at to a an by sri shri shree sree st saint holy old ancient great grand city town village heritage site sites ruins remains group monuments monument complex area region station view point famous royal world unesco archaeological jain hindu buddhist'.split(' ')),ROMAN={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7},SIDE=/^(north|south|east|west|upper|lower|central|main|new|old|base)$/;
const fold=w=>w.replace(/[aeiou]*y$/,'i').replace(/ee|ea/g,'i').replace(/oo|ou/g,'u').replace(/aa/g,'a').replace(/ck|q/g,'k').replace(/w/g,'v').replace(/x/g,'ks').replace(/z/g,'j').replace(/ph/g,'f').replace(/([bcdgjklmnprst])h/g,'$1').replace(/y/g,'i').replace(/c(?=[eik])/g,'s').replace(/c/g,'k').replace(/(.)\1+/g,'$1').replace(/^(.{3,}?)[aeiou]+$/,'$1');
const lev=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const cut=s=>{const k=new Set(),w=[],n=[],o=[],T=A.canon(s).split(' ').filter(Boolean);T.forEach((x,i)=>{if(KIND[x])k.add(KIND[x]);else if(/^\d+$/.test(x))n.push(+x);else if(i&&i===T.length-1&&ROMAN[x])n.push(ROMAN[x]);else if(!FILL.has(x)){w.push(fold(x));o.push(x)}});return{raw:o,o:o.slice().sort().join(''),k,w:[...new Set(w)],j:w.join(''),n:n.sort().join(),side:T.filter(x=>SIDE.test(x)).sort().join()}};
const parts=p=>{if(p._pt)return p._pt;const s=String(p.name).replace(/['’]/g,''),M=cut(s.replace(/\([^)]*\)/g,' '));M.alt=[...s.matchAll(/\(([^)]*)\)/g)].map(m=>cut(m[1])).filter(x=>x.w.length);M.here=cut(String(p.area||'').replace(/, [^,]*$/,'')).w;let m=0;for(const x of[M,...M.alt])for(const w of x.w)m|=1<<(w.charCodeAt(0)-97&31);M.m=m;return p._pt=M};
const eq=(a,b)=>a===b||a[0]===b[0]&&Math.min(a.length,b.length)>=4&&lev(a,b)<=(Math.max(a.length,b.length)>=8?2:1);
function like(a,b){if(!a.w.length||!b.w.length||a.n&&b.n&&a.n!==b.n)return 0;if(a.k.size&&b.k.size&&![...a.k].some(x=>b.k.has(x)))return 0;
  const[s,l]=a.w.length<=b.w.length?[a,b]:[b,a],left=l.w.slice();let hit=0,all=0,ok=0;for(const w of l.w)all+=w.length;for(const w of s.w){const i=left.findIndex(x=>eq(w,x));if(i>=0){hit+=left[i].length;left.splice(i,1);ok++}}
  const j=1-lev(a.j,b.j)/Math.max(a.j.length,b.j.length),k=!a.k.size===!b.k.size?0:.06;return ok===s.w.length?Math.max(j,.72+.28*hit/all)-k:j>=.8?j-k:0}
/* a town in the name that the other atlas keeps in the address: Red Fort Delhi, and Red Fort in Old Delhi */
const bare=(x,here)=>{const w=x.w.filter(t=>!here.some(h=>eq(t,h)));return w.length&&w.length<x.w.length?Object.assign({},x,{w,j:w.join(''),o:x.raw.filter(t=>w.includes(fold(t))).sort().join('')}):x};
const best=(a,b)=>{let m=like(a,b);for(const x of[a,...a.alt])for(const y of[b,...b.alt])if(x!==a||y!==b)m=Math.max(m,like(Object.assign({},x,{k:x.k.size?x.k:a.k,n:a.n}),Object.assign({},y,{k:y.k.size?y.k:b.k,n:b.n}))-.03);return m};
function score(p,q){const a=parts(p),b=parts(q);if(!(a.m&b.m))return 0;const m=best(a,b),h=[...a.here,...b.here];return m>=.97||!h.length?m:Math.max(m,best(bare(a,h),b)-.01,best(a,bare(b,h))-.01)}
/* certain: the whole of both names agrees, spelt nearly alike before the ironing too (Coorg is never taken for Curdi without asking), on the
   same spot. A word such as park, trek or falls left out of one name changes nothing; fort, palace or museum may well be another place */
const near1=(x,y)=>{const n=Math.min(x.length,y.length),d=1-lev(x,y)/Math.max(x.length,y.length);return d>=(n<7?.85:.65)},whole=(a,b)=>{if(!a.w.length||a.w.length!==b.w.length)return a.j.length>5&&1-lev(a.j,b.j)/Math.max(a.j.length,b.j.length)>=.9;const l=b.w.slice();return a.w.every(w=>{const i=l.findIndex(x=>eq(w,x));if(i>=0)l.splice(i,1);return i>=0})&&near1(a.o,b.o)};
const SOFT=/^[njwv]$/,sure=(p,q,s,d)=>{if(p.room===q.room||s<.93||d==null||d>(p.cat==='Trek'||q.cat==='Trek'?12:6))return false;const a=parts(p),b=parts(q),h=[...a.here,...b.here],hill=p.room==='peaks'||q.room==='peaks',odd=[...a.k].filter(k=>!b.k.has(k)).concat([...b.k].filter(k=>!a.k.has(k)));
  return a.n===b.n&&a.side===b.side&&odd.every(k=>SOFT.test(k)&&!(k==='v'&&d>3)||k==='h'&&hill)&&(whole(a,b)||whole(bare(a,h),b)||whole(a,bare(b,h)))};

/* ---------- finding them ---------- */
let found=null,key='';const rest=()=>new Promise(r=>setTimeout(r,0));
async function find(){const R={};for(const r of['india','world','peaks','near'])R[r]=await A.LISTS[r]().catch(()=>[]);const k=Object.values(R).map(l=>l.length).join()+':'+A.ties().v;if(found&&key===k)return found;
  const no=A.ties().no,out=[],cell=(p,i=0,j=0)=>(Math.floor(p.lat/.15)+i)+','+(Math.floor(p.lng/.2)+j),grid={},name={};let n=0,t=performance.now();
  for(const r in R){const g=grid[r]=new Map(),m=name[r]=new Map();for(const p of R[r]){if(p.lat!=null){const c=cell(p),a=g.get(c);if(a)a.push(p);else g.set(c,[p])}const o=A.nameOf(p),a=m.get(o);if(a)a.push(p);else m.set(o,[p])}}
  const tied=(p,q)=>{const G=A.kin(p);return!!(G&&G.includes(A.idOf(q)))||no.has(A.pairId(p,q))};
  /* between two atlases */
  const rooms=Object.keys(R);for(let i=1;i<rooms.length;i++)for(const p of R[rooms[i]])for(let j=0;j<i;j++){const r=rooms[j];
    if(performance.now()-t>24){await rest();t=performance.now()}
    if(p.lat==null){const L=name[r].get(A.nameOf(p))||[];if(L.length===1&&/\|India$/.test(p.key)===(r==='india'||/India/.test(L[0].area))&&!tied(p,L[0]))out.push([p,L[0],.98,null]);continue}
    for(let y=-1;y<2;y++)for(let x=-1;x<2;x++)for(const q of grid[r].get(cell(p,y,x))||[]){const d=A.km(p,q);if(d>A.within(p,q))continue;const s=A.nameOf(p)===A.nameOf(q)?1:score(p,q);if(s>=.78&&!tied(p,q))out.push([p,q,s,d])}}
  /* twice in the same atlas, under one name in two spellings or in two states */
  for(const r of['india','world']){const by=new Map();for(const p of R[r]){if(p.lat==null)continue;const x=parts(p);if(!x.j)continue;const c=x.w.slice().sort().join(' ')+'/'+[...x.k].sort().join('')+'/'+x.n+x.side,a=by.get(c);if(a)a.push(p);else by.set(c,[p]);if(performance.now()-t>24){await rest();t=performance.now()}}
    for(const L of by.values())for(let i=0;i<L.length;i++)for(let j=0;j<i;j++){const d=A.km(L[i],L[j]);if(d<=5&&!tied(L[i],L[j]))out.push([L[j],L[i],.9,d])}}
  /* the closest match first, and one partner for each atlas; the next best is offered only if you turn the first one down */
  out.sort((a,b)=>b[2]-a[2]||(a[3]??9)-(b[3]??9));const used=new Set(),L=[];
  for(const[p,q,s,d]of out){const a=A.idOf(p)+'>'+q.room,b=A.idOf(q)+'>'+p.room;if(used.has(a)||used.has(b))continue;if(p.room!==q.room&&p.lat!=null&&(await A.twin(p,q.room)||await A.twin(q,p.room))){used.add(a);used.add(b);continue}
    used.add(a);used.add(b);const[x,y]=rooms.indexOf(p.room)<=rooms.indexOf(q.room)?[p,q]:[q,p];L.push({a:x,b:y,s,d,sure:sure(p,q,s,d)})}
  const was=await A.saves().catch(()=>[]),mine=new Set(was.flatMap(x=>x.rooms.map(r=>r.id+':'+r.key)));for(const x of L)x.mine=mine.has(A.idOf(x.a))||mine.has(A.idOf(x.b));
  L.sort((a,b)=>b.mine-a.mine||b.s-a.s);key=k;return found=L}

/* ---------- asking ---------- */
const T={icon:0,top:1,gem:2},where=p=>p.room==='near'?'Radius':NAMES[p.room],far=d=>d==null?'The Great Atlas has no position for it':d<.15?'On the same spot':d<1?`${Math.round(d*1000/50)*50} m apart`:`${d<10?d.toFixed(1).replace('.0',''):Math.round(d)} km apart`;
async function open(){const el=U.push('list same',`${back}<div class="pad top2"><h1>Same place, two names</h1><div id="sIn">${U.spin}</div></div>`,{label:'Same place?'}),e=$('#sIn',el),later=new Set(),off=new Set();let L=[],all=false,last=null;
  const id=x=>A.pairId(x.a,x.b);
  const draw=async()=>{L=await find().catch(()=>[]);if(!el.isConnected)return;const S1=L.filter(x=>x.sure),Q=L.filter(x=>!x.sure&&!later.has(id(x))),wait=L.filter(x=>!x.sure&&later.has(id(x))).length,t=A.ties(),x=Q[0];
    const W=await A.world();if(!el.isConnected)return;
    e.innerHTML=`<p class="none">Some places are listed twice, under different names. Join them, and a save, a date or a photo in one counts for both. Nothing is removed from any app, and you can undo any answer.</p>
     ${W.length?'':`<button class="notice" data-go="world"><span>The Great Atlas has not been opened on this phone, so its places are not in this list yet</span>${ic('go')}</button>`}
     ${S1.length?`<section><h2>${S1.length===1?'One looks':num(S1.length)+' look'} certain</h2><p class="none">The names agree and they are close together. Untick any that are wrong.</p><ul class="certain">${S1.slice(0,all?1e4:8).map((x,i)=>`<li><label><input type="checkbox" data-c="${i}"${off.has(id(x))?'':' checked'}><span><b>${esc(x.a.name)}</b><span>${esc(x.b.name)}, ${esc(where(x.b))}. ${far(x.d)}</span></span></label></li>`).join('')}</ul>${S1.length>8&&!all?`<button class="lnk" data-all>Show all ${num(S1.length)}</button>`:''}<div class="btns"><button class="btn" data-join>${S1.length===1?'Join it':`Join ${num(S1.filter(x=>!off.has(id(x))).length)}`}</button></div></section>`:''}
     ${x?`<section class="ask2"><h2>Are these the same?</h2><p class="none sm">${num(Q.length)} to decide${wait?`, ${num(wait)} left for later`:''}</p><div class="two2">${[x.a,x.b].map(p=>`<button data-place="${U.ref(p)}">${U.pic(p,500,'band')}<b>${esc(p.name)}</b><span>${esc([where(p),p.cat].filter(Boolean).join(', '))}</span><span data-line></span></button>`).join('')}</div><p class="apart">${far(x.d)}<span id="art"></span></p>
       <div class="btns"><button class="btn" data-is="1">Same place</button><button class="btn quiet" data-is="0">Different</button><button class="btn quiet" data-is="">Later</button></div></section>`:''}
     ${!L.length?`<div class="empty"><h2>All sorted</h2><p>${t.n?`${num(t.n)} ${t.n===1?'pair':'pairs'} joined.`:'No likely repeats found.'}</p></div>`:''}
     ${last||t.n||t.no.size?`<section><h2>Your answers</h2><ul class="rooms2">${last?`<li><button data-undo><span><b>Undo the last answer</b><span>${esc(last.t)}</span></span>${ic('x')}</button></li>`:''}<li><button data-list><span><b>${num(t.n)} joined, ${num(t.no.size)} kept apart</b><span>See them, or change one</span></span>${ic('go')}</button></li></ul></section>`:''}`;
    U.wake(e);if(x)Promise.all([x.a,x.b].map(p=>A.about(Object.assign({},p,{rooms:[{id:p.room,key:p.key}]})).catch(()=>null))).then(([m,n])=>{const B=$$('[data-line]',e);[m,n].forEach((v,i)=>{const t=v&&(v.line||U.trim(v.text||'').split('. ')[0]);if(B[i]&&t)B[i].textContent=t.replace(/\.?$/,'.')});if(m&&n&&m.url&&m.url===n.url&&$('#art',e))$('#art',e).textContent='. Both lead to the same Wikipedia article'})};
  const say=(P,t)=>{A.tie(P);last={P,t};U.buzz();return draw()};
  el.addEventListener('click',async v=>{const c=s=>v.target.closest(s);let b;const S1=L.filter(x=>x.sure);
    if(b=c('[data-is]')){const x=L.filter(x=>!x.sure&&!later.has(id(x)))[0];if(!x)return;if(b.dataset.is===''){later.add(id(x));return draw()}const y=+b.dataset.is;return say([[x.a,x.b,y]],y?`${x.a.name} and ${x.b.name} joined`:`${x.a.name} and ${x.b.name} kept apart`)}
    if(c('[data-all]')){all=true;return draw()}
    if(c('[data-join]')){const P=S1.filter(x=>!off.has(id(x)));if(!P.length)return;for(const x of S1)if(off.has(id(x)))later.add(id(x));await say(P.map(x=>[x.a,x.b,1]).concat(S1.filter(x=>off.has(id(x))).map(x=>[x.a,x.b,0])),`${num(P.length)} ${P.length===1?'pair':'pairs'} joined`);U.say(`${num(P.length)} ${P.length===1?'pair':'pairs'} joined`);return}
    if(c('[data-undo]')&&last){A.tie(last.P.map(([a,b])=>[a,b,null]));last=null;U.say('Undone');return draw()}
    if(c('[data-list]'))answers(draw)});
  el.addEventListener('change',v=>{const b=v.target.closest('[data-c]');if(!b)return;const S1=L.filter(x=>x.sure),x=S1[+b.dataset.c];b.checked?off.delete(id(x)):off.add(id(x));const j=$('[data-join]',e);if(j)j.textContent=`Join ${num(S1.filter(x=>!off.has(id(x))).length)}`});
  /* the page is drawn at once, and the looking starts a moment later so it does not hold up the slide */
  setTimeout(draw,360)}
/* every answer given, newest questions gone, each with its own way back */
async function answers(done){const P=(ADV.one('same/all')||{}).p||{},el=U.push('list',`${back}<div class="pad top2"><h1>Your answers</h1><div id="aIn">${U.spin}</div></div>`,{label:'Your answers',onclose:done}),e=$('#aIn',el),get=k=>{const i=k.indexOf(':');return A.find(k.slice(0,i),k.slice(i+1))};
  const L=(await Promise.all(Object.keys(P).map(async k=>{const[a,b]=await Promise.all(k.split('\n').map(get));return a&&b?{k,a,b,v:P[k]}:null}))).filter(Boolean).sort((x,y)=>y.v-x.v||x.a.name.localeCompare(y.a.name));if(!el.isConnected)return;
  e.innerHTML=[['Joined',1],['Kept apart',0]].map(([t,v])=>{const l=L.filter(x=>x.v===v);return l.length?`<h2 class="group">${t}</h2><ul class="certain">${l.map(x=>`<li><span><b>${esc(x.a.name)}</b><span>${esc(x.b.name)}, ${esc(where(x.b))}</span></span><button class="iconb" data-un="${L.indexOf(x)}" aria-label="Take back the answer for ${esc(x.a.name)}">${ic('x')}</button></li>`).join('')}</ul>`:''}).join('')||'<p class="none">No answers yet.</p>';
  el.addEventListener('click',v=>{const b=v.target.closest('[data-un]');if(!b)return;const x=L[+b.dataset.un];A.tie([[x.a,x.b,null]]);b.closest('li').remove();U.say('Taken back')})}
window.PAIRS={open,find,score};
})();
