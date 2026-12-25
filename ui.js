/* The look and the movement: photos, the colour a photo lends the page, and pages that slide over one another. */
(function(){
'use strict';
const A=window.ATLAS,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('en-IN'),listed=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'';
const dm=d=>`${d.getDate()} ${A.MON[d.getMonth()]}`,wd=d=>d.toLocaleDateString('en-IN',{weekday:'long'});
const onDay=d=>!d?'':/^\d{4}-\d\d-\d\d/.test(d)?dm(A.dOf(d.slice(0,10)))+' '+d.slice(0,4):/^\d{4}-\d\d$/.test(d)?A.MON[+d.slice(5)-1]+' '+d.slice(0,4):'';
const ic=(n,c)=>`<svg class="ic${c?' '+c:''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ROOM={world:'The Great Atlas',india:'India Travel Atlas',near:'Radius',peaks:'Summits',edge:'Adventures'};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- distance, in one voice ---------- */
const inIndia=p=>p.land||p.room==='india'||/\bIndia$/.test(p.area||'')||(p.rooms||[]).some(r=>r.id==='india');
const kmTo=p=>p.lat==null?null:inIndia(p)||A.km(A.from(),p)<700?A.road(A.from(),p):Math.round(A.km(A.from(),p));
function away(p){const d=kmTo(p);if(d==null)return'';const h=A.drive(A.from(),p);return(inIndia(p)||d<700)&&h<=9?`${A.hm(h)} away`:`${num(d)} km away`}

/* ---------- places on show ---------- */
let shown=[];const ref=p=>{if(!p.rooms)p.rooms=[{id:p.room,key:p.key,link:p.link}];return shown.push(p)-1},at=i=>shown[i];
let WANT=new Set(),BEEN=new Set();
async function marks(){const w=new Set(),b=new Set();for(const x of await A.saves())for(const r of x.rooms)(x.state==='been'?b:w).add(r.id+':'+r.key);WANT=w;BEEN=b}
const isIn=(set,p)=>(p.rooms||[{id:p.room,key:p.key}]).some(r=>set.has(r.id+':'+r.key)),wanted=p=>isIn(WANT,p),been=p=>isIn(BEEN,p);
function setMark(p,s){for(const r of p.rooms){WANT.delete(r.id+':'+r.key);BEEN.delete(r.id+':'+r.key);if(s==='w')WANT.add(r.id+':'+r.key);if(s==='b')BEEN.add(r.id+':'+r.key)}}

/* ---------- photos: asked for only when they are about to be seen ---------- */
const HUE={temple:45,heritage:65,buddhist:85,hills:150,water:232,coast:205,wildlife:135,caves:285,culture:20},hueOf=p=>p.hue||HUE[p.g]||(p.room==='peaks'?250:p.room==='near'?170:215);
const AICON={water:'water',coast:'coast',mount:'hills',snow:'hills',climb:'hills',wild:'wildlife',spect:'wildlife',under:'caves',culture:'culture'};
const kind=p=>p.room==='edge'?AICON[p.aid]||'feet':p.g&&HUE[p.g]?p.g:p.room==='peaks'?(p.cat==='Trek'?'feet':'hills'):p.room==='world'?'world':'near';
const pic=(p,w,cls='')=>`<span class="ph ${cls}" data-ph="${ref(p)}" data-w="${w}" style="--h:${hueOf(p)}">${ic(kind(p))}</span>`;
const urls=new Map(),urlOf=(p,w)=>{const k=(p.rooms||[{id:p.room,key:p.key}])[0],id=k.id+k.key+'@'+w;if(!urls.has(id))urls.set(id,A.photo(p,w));return urls.get(id)};
async function fill(el){const p=at(+el.dataset.ph),w=+el.dataset.w;el.removeAttribute('data-ph');if(!p)return;let u=await urlOf(p,w);if(!u||!el.isConnected)return;const i=new Image();i.alt='';i.decoding='async';
  i.onload=()=>{el.append(i);requestAnimationFrame(()=>el.classList.add('in'))};
  i.onerror=()=>{const s=ADV.smaller(i.src);if(s)i.src=s};i.src=u}                     // no copy at that size: a smaller one will do
const eye=new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){eye.unobserve(e.target);fill(e.target)}},{rootMargin:'300px 400px'});
const wake=(r=document)=>$$('[data-ph]',r).forEach(e=>eye.observe(e));

/* ---------- the page takes its colour from the photo ---------- */
const tints=new Map();
function tintOf(u){if(!u)return Promise.resolve(null);if(tints.has(u))return tints.get(u);const t=new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onerror=()=>ok(null);i.onload=()=>{try{
    const n=18,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,n,n);const d=x.getImageData(0,0,n,n).data;let a=0,b=0,w=0;const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
    for(let k=0;k<d.length;k+=4){const y=(k/4/n|0)/n,R=f(d[k]),G=f(d[k+1]),B=f(d[k+2]),l=Math.cbrt(.4122*R+.5363*G+.0515*B),m=Math.cbrt(.2119*R+.6807*G+.1074*B),s=Math.cbrt(.0883*R+.2817*G+.6300*B),A1=1.978*l-2.4286*m+.4506*s,B1=.0259*l+.7828*m-.8087*s,q=(.4+y)*(.3+Math.hypot(A1,B1)*8);a+=A1*q;b+=B1*q;w+=q}
    a/=w;b/=w;ok({c:Math.hypot(a,b),h:(Math.atan2(b,a)*180/Math.PI+360)%360})}catch(e){ok(null)}};i.src=u});tints.set(u,t);return t}
function paint(el,t,p){const c=Math.min(.058,Math.max(.02,(t?t.c:.05)*.75)),h=t?t.h:p?hueOf(p):170,o=(l,k)=>`oklch(${l} ${(c*k).toFixed(4)} ${h.toFixed(1)})`;
  for(const[k,v]of[['--bg',o(.235,1)],['--deep',o(.18,1)],['--raise',o(.305,1.05)],['--line',o(.38,1)],['--mute',o(.81,.45)]])el.style.setProperty(k,v)}

/* ---------- pieces ---------- */
const heart=(p,cls='')=>`<button class="heart ${cls}" data-heart="${ref(p)}" aria-pressed="${wanted(p)}" aria-label="Want to go to ${esc(p.name)}">${ic('mine')}</button>`;
const flag=p=>been(p)?`<span class="flag">${ic('check')}</span>`:wanted(p)?`<span class="flag on">${ic('mine')}</span>`:'';
const card=(p,sub,cls='')=>`<button class="card ${cls}" data-place="${ref(p)}">${pic(p,cls==='big'?500:330)}${flag(p)}<b>${esc(p.name)}</b><span>${sub==null?esc(away(p)):sub}</span></button>`;
const row=(p,sub,end)=>`<li class="row"><button class="main" data-place="${ref(p)}">${pic(p,250,'sq')}<span class="tx"><b>${esc(p.name)}</b><span>${sub==null?esc(p.area):sub}</span></span></button>${end==null?(been(p)?`<span class="done">${ic('check')}<span class="vh">Been</span></span>`:heart(p)):end}</li>`;
const shelf=(title,items,more)=>items?`<section class="shelf"><div class="sh"><h2>${title}</h2>${more||''}</div><div class="strip2">${items}</div></section>`:'';
const spin='<div class="spin" role="status"><i></i><span class="vh">Loading</span></div>';

/* ---------- pages slide over one another ---------- */
const stack=[];const roomOn=()=>!!(window.SHELL&&SHELL.now()),top=()=>stack[stack.length-1];
/* what a new page slides over: the last page, or a room that is open on top of it */
const under=()=>roomOn()&&!(top()&&top().over)?$('#room'):top()?top().el:$('.view:not([hidden])');
function push(cls,html,o={}){const was=document.activeElement,below=under(),el=document.createElement('div');el.className='layer '+cls+(roomOn()?' atop':'');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');if(o.label)el.setAttribute('aria-label',o.label);el.innerHTML=html+`<div class="cap3" aria-hidden="true">${esc(o.label||'')}</div><i class="edge"></i>`;
  el.addEventListener('scroll',()=>el.classList.toggle('scrolled',el.scrollTop>(cls==='place'?el.clientHeight*.5:130)),{passive:true});
  if(o.tint)for(const k of['--bg','--deep','--raise','--line','--mute'])el.style.setProperty(k,o.tint.style.getPropertyValue(k)||getComputedStyle(o.tint).getPropertyValue(k));
  document.body.append(el);const L={el,below,was,onclose:o.onclose,fade:o.fade,over:roomOn()};stack.push(L);below.inert=true;$('#tabs').inert=true;
  if(!calm()){el.classList.add(o.fade?'from-fade':'from-right');el.getBoundingClientRect();el.classList.add('go');requestAnimationFrame(()=>{el.classList.remove('from-fade','from-right');if(!o.fade)below.classList.add('under')})}
  swipe(L);wake(el);const h=$('h1',el);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}return el}
function pop(quick){const L=stack.pop();if(!L)return;const{el,below,was}=L;below.inert=false;if(!stack.length&&!roomOn())$('#tabs').inert=false;below.classList.add('go');below.classList.remove('under');
  if(quick||calm())el.remove();else{el.classList.add('go',L.fade&&!L.swiped?'from-fade':'from-right');el.style.transform='';setTimeout(()=>el.remove(),340)}
  setTimeout(()=>below.classList.remove('go'),360);if(L.onclose)L.onclose();if(was&&was.isConnected)was.focus({preventScroll:true})}
const popAll=()=>{if(!stack.length)return;const first=stack[0];while(stack.length){const L=stack.pop();L.el.remove();if(L.onclose)L.onclose()}$$('.under,.view').forEach(e=>{e.classList.remove('under','go');e.inert=false});$('#tabs').inert=false;first.below.inert=false};
/* a heart tapped in one place is true everywhere it is drawn */
const hearts=()=>$$('[data-heart]').forEach(h=>{const p=at(+h.dataset.heart);if(p)h.setAttribute('aria-pressed',wanted(p))});
/* drag from the left edge to go back, as everywhere else on the phone */
function swipe(L){const e=$('.edge',L.el);let x0=0,t0=0,on=false;const mv=x=>{L.el.classList.remove('go');L.el.style.transform=`translateX(${Math.max(0,x-x0)}px)`;L.below.style.transform=`translateX(${-22+22*Math.max(0,x-x0)/innerWidth}%)`};
  e.addEventListener('touchstart',v=>{v.preventDefault();x0=v.touches[0].clientX;t0=Date.now();on=true;L.below.classList.remove('go')},{passive:false});
  e.addEventListener('touchmove',v=>{if(on)mv(v.touches[0].clientX)},{passive:true});
  const end=v=>{if(!on)return;on=false;const d=v.changedTouches[0].clientX-x0,fast=d/(Date.now()-t0)>.5;L.below.style.transform='';if(d>innerWidth*.33||fast&&d>30){L.swiped=true;pop()}else{L.el.classList.add('go');L.el.style.transform=''}};
  e.addEventListener('touchend',end);e.addEventListener('touchcancel',end)}

/* a small panel from the foot of the screen */
const box=document.createElement('dialog');box.className='panel';document.body.append(box);
function panel(html,label){box.setAttribute('aria-label',label||'');box.innerHTML='<div class="grip"></div>'+html;const t=under();for(const k of['--bg','--raise','--line','--mute'])box.style.setProperty(k,getComputedStyle(t).getPropertyValue(k));if(!box.open)box.showModal();wake(box);return box}
const shut=()=>box.open&&box.close();
box.addEventListener('click',e=>{if(e.target===box||e.target.closest('[data-shut]'))shut()});
let quiet=0;function say(t){const b=$('#say');b.textContent=t;b.classList.add('in');clearTimeout(quiet);quiet=setTimeout(()=>b.classList.remove('in'),2600)}

/* the first few sentences: up to the last full stop that fits, or whole words */
const trim=t=>{if(t.length<=340)return t;const e=[...t.slice(0,380).matchAll(/[a-z0-9)\]”’"]\. (?=[A-Z])/g)].filter(m=>!/\b(Mrs?|Ms|Drs?|Sts?|Mt|Rev|Fr|Lt|Col|Gen|Capt|Maj|Prof|Smt|Sri|Shri|Pt|Jr|Sr|No|Nos|c|ca|lit|approx|vs|etc|Govt|Dist|Rs|Ave|ft|sq)$/.test(t.slice(0,m.index+1))).pop();return e&&e.index>110?t.slice(0,e.index+2):t.slice(0,320).replace(/[\s,;:(]+\S*$/,'')+'…'};
/* pages lying over a room go when the room turns to something else */
const popOver=()=>{while(top()&&top().over)pop(stack.length>1&&stack[stack.length-2].over)};
window.UI={popOver,trim,$,$$,esc,num,listed,dm,wd,onDay,ic,ROOM,kmTo,away,inIndia,ref,at,marks,wanted,been,setMark,pic,urlOf,wake,tintOf,paint,heart,card,row,shelf,spin,push,pop,popAll,hearts,stack,panel,shut,say,calm,kind};
})();
