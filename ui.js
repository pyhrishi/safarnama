/* The look and the movement: photos, the colour a photo lends the page, and pages that slide over one another. */
(function(){
'use strict';
const A=window.ATLAS,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('en-IN'),listed=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]||'';
const dm=d=>`${d.getDate()} ${A.MON[d.getMonth()]}`,wd=d=>d.toLocaleDateString('en-IN',{weekday:'long'});
/* one long way to write a date (12 January 2027), and one short way for tickets and stamps (12 Jan) */
const onDay=d=>!d?'':/^\d{4}-\d\d-\d\d/.test(d)?dm(A.dOf(d.slice(0,10)))+' '+d.slice(0,4):/^\d{4}-\d\d$/.test(d)?A.MON[+d.slice(5)-1]+' '+d.slice(0,4):/^\d{4}$/.test(d)?d:'';
/* a calendar file keeps its lines short: 75 bytes, and a space where one goes on */
const fold=t=>t.split('\r\n').map(l=>{const o=[];let s='',n=0;for(const ch of l){const b=new TextEncoder().encode(ch).length;if(n+b>74){o.push(s);s=' ';n=1}s+=ch;n+=b}o.push(s);return o.join('\r\n')}).join('\r\n');
const ic=(n,c)=>`<svg class="ic${c?' '+c:''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ROOM={world:'The Great Atlas',india:'India Travel Atlas',near:'Radius',peaks:'Summits',edge:'Adventures'};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||!!PREFS.get('still');

/* ---------- distance, in one voice ---------- */
const dist=k=>PREFS.get('miles')?`${num(k/1.609)} mile${Math.round(k/1.609)===1?'':'s'}`:`${num(k)} km`;
const inIndia=p=>p.land||p.room==='india'||/\bIndia$/.test(p.area||'')||(p.rooms||[]).some(r=>r.id==='india');
const kmTo=p=>p.lat==null?null:inIndia(p)||A.km(A.from(),p)<700?A.road(A.from(),p):Math.round(A.km(A.from(),p));
function away(p){const d=kmTo(p);if(d==null)return'';const h=A.drive(A.from(),p);return(inIndia(p)||d<700)&&h<=9?`${A.hm(h)} away`:`${dist(d)} away`}

/* ---------- places on show ---------- */
let shown=[];const ref=p=>{if(!p.rooms)p.rooms=[{id:p.room,key:p.key,link:p.link}];return shown.push(p)-1},at=i=>shown[i];
let WANT=new Set(),BEEN=new Set();
async function marks(){const w=new Set(),b=new Set();for(const x of await A.saves())for(const r of x.rooms)(x.state==='been'?b:w).add(r.id+':'+r.key);WANT=w;BEEN=b}
const isIn=(set,p)=>(p.rooms||[{id:p.room,key:p.key}]).some(r=>set.has(r.id+':'+r.key)),wanted=p=>isIn(WANT,p),been=p=>isIn(BEEN,p);
function setMark(p,s){for(const r of p.rooms){WANT.delete(r.id+':'+r.key);BEEN.delete(r.id+':'+r.key);if(s==='w')WANT.add(r.id+':'+r.key);if(s==='b')BEEN.add(r.id+':'+r.key)}}

/* ---------- photos: asked for only when they are about to be seen ---------- */
const HUE={temple:45,heritage:65,buddhist:85,hills:150,water:232,coast:205,wildlife:135,caves:285,culture:20},hueOf=p=>p.hue||HUE[p.g]||(p.room==='peaks'?250:p.room==='near'?170:215);
const AICON={water:'water',coast:'coast',mount:'hills',snow:'hills',climb:'hills',wild:'wildlife',spect:'wildlife',under:'caves',culture:'culture'};
const TICON={fort:'heritage',palace:'palace',ruins:'ruins',cave:'caves',stepwell:'steps',museum:'museum',temple:'temple',church:'church',monastery:'buddhist',waterfall:'falls',lake:'lake',river:'water',beach:'beach',island:'isle',hillstn:'hillstn',tea:'tea',view:'view',trek:'feet',peak:'peak',drive:'car',desert:'sunny',wildlife:'wildlife',bird:'bird',garden:'garden',food:'food1',craft:'craft',town:'town',culture:'culture',active:'boat',snow:'snow',stars:'stars'},iconOf=p=>{try{return TICON[MIND.traits(p).k[0]]}catch(e){return''}};
const kind=p=>p.room==='edge'?AICON[p.aid]||'feet':iconOf(p)||kind0(p),kind0=p=>p.g&&HUE[p.g]?p.g:p.room==='peaks'?(p.cat==='Trek'?'feet':'hills'):p.room==='world'?'world':'near';
const idOf=p=>{const k=(p.rooms||[{id:p.room,key:p.key}])[0]||{};return k.id+k.key},seen=new Map();      // the largest copy of each photo that has arrived
const pic=(p,w,cls='')=>{const i=ref(p),had=w>600&&seen.get(idOf(p));return`<span class="ph ${cls}${had?' seed':''}" data-ph="${i}" data-w="${w}" style="--h:${hueOf(p)}${had?`;background-image:url(&quot;${esc(had.u)}&quot;)`:''}">${ic(kind(p))}</span>`};
const urls=new Map(),forget=p=>{const k=(p.rooms||[{id:p.room,key:p.key}])[0];for(const x of urls.keys())if(x.startsWith(k.id+k.key+'@'))urls.delete(x);seen.delete(k.id+k.key)},urlOf=(p,w)=>{const k=(p.rooms||[{id:p.room,key:p.key}])[0],id=k.id+k.key+'@'+w;if(!urls.has(id))urls.set(id,own(p).then(u=>u||A.photo(p,w)));return urls.get(id)};
/* places you have been lead with your own photo, if you chose one */
async function own(p){const c=window.ADV&&ADV.one&&(p.rooms||[{id:p.room,key:p.key}]).map(r=>ADV.one('cover/'+(r.id||r.room)+':'+r.key)).find(Boolean);if(!c)return'';try{const x=(await ALBUM.gather()).find(z=>z.id===c.id);return x?await ALBUM.src(x,true):''}catch(e){return''}}
/* what a photo shows, in words. Inside a button the button already says the name, so there the picture stays silent */
const KW={temple:'temple',heritage:'monument',buddhist:'Buddhist site',hills:'hills',water:'water',coast:'coast',wildlife:'wild country',caves:'caves',culture:'place'};
/* 'wildlife' and 'heritage' are not things there is one of */
const sort=c=>/(wildlife|heritage|nature|culture|food|history|art|nightlife|shopping|architecture|craft|unesco|viewpoints?|spiritual|scenic|trekking|adventure)$/.test(c)&&!/viewpoint$/.test(c)?`a place for ${c}`:/[^s]s$/.test(c)?c:`${/^[aeiou]/.test(c)?'an':'a'} ${c}`;
const altOf=p=>`Photo of ${p.name}${p.cat&&!A.norm(p.name).includes(A.norm(p.cat))?`, ${sort(p.cat.toLowerCase())}`:''}${p.area?` in ${p.area}`:''}`;
async function fill(el){const p=at(+el.dataset.ph);let w=+el.dataset.w;el.removeAttribute('data-ph');if(!p||PREFS.get('words'))return;if(PREFS.thin()&&w>500)w=500;else if(w>600&&innerWidth*Math.min(2,devicePixelRatio||1)>1500)w=1280;let u=await urlOf(p,w);if(!u||!el.isConnected)return;const i=new Image(),said=el.closest('button,a,.quiet1');i.alt=said?'':altOf(p);i.decoding='async';if(/^https:\/\/upload\.wikimedia\.org\//.test(u))i.crossOrigin='anonymous';if(w>=500&&!el.classList.contains('seed')&&/wikimedia/.test(u))urlOf(p,120).then(s=>{if(s&&!el.classList.contains('in')){el.style.backgroundImage=`url("${s.replace(/"/g,'%22')}")`;el.classList.add('seed')}}).catch(()=>{});if(el.classList.contains('full')&&el.parentElement)tintOf(u).then(t=>{if(t&&t.up)el.parentElement.style.setProperty('--dt',t.up.toFixed(2))});
  i.onload=()=>{const k=idOf(p),h=seen.get(k);if(!h||h.w<w)seen.set(k,{u:i.src,w});el.append(i);if(window.LOOK)LOOK.settle(el,i);requestAnimationFrame(()=>el.classList.add('in'))};
  ADV.mend(i,u)}
const eye=new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){eye.unobserve(e.target);fill(e.target)}},{rootMargin:'300px 400px'});
const wake=(r=document)=>$$('[data-ph]',r).forEach(e=>eye.observe(e));

/* ---------- the page takes its colour from the photo ---------- */
const tints=new Map();
function tintOf(u){if(!u)return Promise.resolve(null);if(tints.has(u))return tints.get(u);const t=new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onerror=()=>ok(null);i.onload=()=>{try{
    const n=18,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,n,n);const d=x.getImageData(0,0,n,n).data;let a=0,b=0,w=0;const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
    for(let k=0;k<d.length;k+=4){const y=(k/4/n|0)/n,R=f(d[k]),G=f(d[k+1]),B=f(d[k+2]),l=Math.cbrt(.4122*R+.5363*G+.0515*B),m=Math.cbrt(.2119*R+.6807*G+.1074*B),s=Math.cbrt(.0883*R+.2817*G+.6300*B),A1=1.978*l-2.4286*m+.4506*s,B1=.0259*l+.7828*m-.8087*s,q=(.4+y)*(.3+Math.hypot(A1,B1)*8);a+=A1*q;b+=B1*q;w+=q}
    const up=[];for(let k=0;k<n*5*4;k+=4)up.push(.3*d[k]+.59*d[k+1]+.11*d[k+2]);up.sort((x,y)=>x-y);const V=up[Math.floor(up.length*.92)]||0;
    a/=w;b/=w;ok({up:Math.min(.66,Math.max(.22,1-108/Math.max(1,V))),c:Math.hypot(a,b),h:(Math.atan2(b,a)*180/Math.PI+360)%360})}catch(e){ok(null)}};i.src=u});tints.set(u,t);return t}
function paint(el,t,p){const sun=PREFS.get('sun'),c=Math.min(.058,Math.max(.02,(t?t.c:.05)*.75)),h=(x=>x>12&&x<82?168:x)(t&&t.c>.012?t.h:p?hueOf(p):168),o=(l,k)=>`oklch(${l} ${(c*k).toFixed(4)} ${h.toFixed(1)})`;
  for(const[k,v]of sun?[['--bg',o(.968,.32)],['--deep',o(.945,.4)],['--raise',o(.918,.5)],['--line',o(.82,.6)],['--mute',o(.42,.8)]]:[['--bg',o(.225,.92)],['--deep',o(.175,.95)],['--raise',o(.312,1)],['--line',o(.4,.95)],['--mute',o(.82,.45)]])el.style.setProperty(k,v)}

/* ---------- pieces ---------- */
const heart=(p,cls='')=>`<button class="heart ${cls}" data-heart="${ref(p)}" aria-pressed="${wanted(p)}" aria-label="Want to go to ${esc(p.name)}">${ic('mine')}</button>`;
const flag=p=>been(p)?`<span class="flag">${ic('check')}</span>`:wanted(p)?`<span class="flag on">${ic('mine')}</span>`:'';
const card=(p,sub,cls='')=>{const i=ref(p);return`<div class="cardw ${cls}"><button class="card ${cls}" data-place="${i}">${pic(p,cls==='big'?500:330)}${flag(p)}<b>${esc(p.name)}</b><span>${sub==null?esc(away(p)):sub}</span></button><button class="more1" data-menu="${i}" aria-label="More for ${esc(p.name)}">${ic('dots')}</button></div>`};
const row=(p,sub,end)=>`<li class="row"><button class="main" data-place="${ref(p)}">${pic(p,250,'sq')}<span class="tx"><b>${esc(p.name)}</b><span>${sub==null?esc(p.area):sub}</span></span></button>${end==null?(been(p)?`<span class="done">${ic('check')}<span class="vh">Been</span></span>`:heart(p)):end}</li>`;
const shelf=(title,items,more)=>items?`<section class="shelf"><div class="sh"><h2>${title}</h2>${more||''}</div><div class="strip2" role="group" aria-label="${esc(String(title).replace(/<[^>]*>/g,''))}, ${(items.match(/<b[ >]/g)||[]).length} in this row">${items}</div></section>`:'';
/* stars: one choice of five, so a screen reader says "4 of 5"; a finger can also slide across them */
const stars=(n,attr,cls='',label='Stars')=>`<div class="stars ${cls}" role="radiogroup" aria-label="${esc(label)}">${[1,2,3,4,5].map(i=>`<button type="button" role="radio" ${attr}="${i}" data-sn="${i}" class="${i<=n?'on':''}" aria-checked="${i===n}" tabindex="${i===(n||1)?0:-1}" aria-label="${i} of 5">${ic('star')}</button>`).join('')}</div>`;
const setStars=(e,n)=>$$('[data-sn]',e).forEach(b=>{const i=+b.dataset.sn;b.classList.toggle('on',i<=n);b.setAttribute('aria-checked',i===n);b.tabIndex=i===(n||1)?0:-1});
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('.stars [data-sn]');if(!b)return;const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(!d)return;const n=Math.max(1,Math.min(5,+b.dataset.sn+d)),t=$(`[data-sn="${n}"]`,b.parentElement);if(t){e.preventDefault();t.focus();if(t!==b)t.click()}});
let slide5=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.stars [data-sn]');slide5=b?{e:b.parentElement,n:+b.dataset.sn,from:+b.dataset.sn,x:e.clientX}:null},true);
document.addEventListener('pointermove',e=>{if(!slide5||Math.abs(e.clientX-slide5.x)<14&&!slide5.on)return;slide5.on=true;const r=slide5.e.getBoundingClientRect(),n=Math.max(1,Math.min(5,Math.ceil((e.clientX-r.left)/r.width*5)));if(n!==slide5.n){slide5.n=n;setStars(slide5.e,n);buzz()}},true);
document.addEventListener('pointerup',()=>{const s=slide5;slide5=null;if(s&&s.on&&s.n!==s.from){const t=$(`[data-sn="${s.n}"]`,s.e);if(t)setTimeout(()=>t.click(),0)}},true);
const spin='<div class="spin" role="status"><i></i><span class="vh">Loading</span></div>';

/* ---------- pages slide over one another ---------- */
const stack=[];const roomOn=()=>!!(window.SHELL&&SHELL.now()),top=()=>stack[stack.length-1];
/* what a new page slides over: the last page, or a room that is open on top of it */
const under=()=>roomOn()&&!(top()&&top().over)?$('#room'):top()?top().el:$('.view:not([hidden])');
/* a page fully covered by another is not drawn at all, so a long chain of pages stays light on the phone */
const cover=(b,on)=>{clearTimeout(b.hid);if(on)b.hid=setTimeout(()=>{if(b.classList.contains('under'))b.classList.add('gone')},420);else b.classList.remove('gone')};
function push(cls,html,o={}){const was=document.activeElement,below=under(),el=document.createElement('div');el.className='layer '+cls+(roomOn()?' atop':'');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');if(o.label)el.setAttribute('aria-label',o.label);el.innerHTML=html;
  /* the back button and the small name ride with the page, and step aside while you read */
  const bar=document.createElement('div');bar.className='bar3';bar.innerHTML=`<div class="cap3" aria-hidden="true">${esc(o.label||'')}</div>`;const bk=$('.back',el);if(bk)bar.append(bk);el.prepend(bar);
  el.addEventListener('scroll',()=>el.classList.toggle('scrolled',el.scrollTop>(cls==='place'?el.clientHeight*.5:130)),{passive:true});
  if(o.tint)for(const k of['--bg','--deep','--raise','--line','--mute'])el.style.setProperty(k,o.tint.style.getPropertyValue(k)||getComputedStyle(o.tint).getPropertyValue(k));
  document.body.append(el);const L={el,below,was,onclose:o.onclose,fade:o.fade,over:roomOn(),kin:UI.kin,from:UI.src};UI.kin=UI.src=null;stack.push(L);L.label=o.label||'';title();if(UI.onopen)UI.onopen();below.inert=!UI.drag;$('#tabs').inert=true;
  if(UI.drag){const d=UI.drag;UI.drag=null;L.from=null;d(L)}                      // a finger is pulling this page in: glide.js moves it
  else if(calm()||o.still){below.classList.add('under');cover(below,true)}
  else if(!(cls==='place'&&!o.fade&&grow(L))){el.classList.add(o.fade?'from-fade':'from-right');el.getBoundingClientRect();el.classList.add('go');requestAnimationFrame(()=>{el.classList.remove('from-fade','from-right');below.classList.add(...(o.fade?['under']:['go','under']));cover(below,true)})}
  wake(el);if(UI.onpush)UI.onpush(L);const h=$('h1',el);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}return el}
/* the photo you tapped grows into the photo of its page, and shrinks back into its place when you leave */
const spot=(ph,hero)=>{const a=ph.getBoundingClientRect(),b=hero.getBoundingClientRect();if(a.width<40||a.bottom<20||a.top>innerHeight-20||a.right<20||a.left>innerWidth-20)return null;
  const k=Math.max(a.width/b.width,a.height/b.height),x=(b.width-a.width/k)/2,y=(b.height-a.height/k)/2,r=parseFloat(getComputedStyle(ph).borderTopLeftRadius)||0;
  return[{transform:`translate(${a.left+a.width/2-b.left-b.width/2}px,${a.top+a.height/2-b.top-b.height/2}px) scale(${k})`,clipPath:`inset(${y}px ${x}px round ${r/k}px)`,'--melt':0},{transform:'translate(0px,0px) scale(1)',clipPath:'inset(0px 0px round 0px)','--melt':1}]};
const SPRING='cubic-bezier(.3,.9,.28,1)';
function grow(L){const ph=L.from,hero=$('.photo .ph',L.el);if(!ph||!hero||!ph.isConnected||!$('img',ph)||!hero.animate)return false;const K=spot(ph,hero);if(!K)return false;
  const{el,below}=L;el.classList.add('grow');below.classList.add('go','dim');ph.style.visibility='hidden';
  hero.animate(K,{duration:400,easing:SPRING});setTimeout(()=>{ph.style.visibility='';el.classList.remove('grow');if(stack.includes(L)){below.classList.remove('go','dim');below.classList.add('under');cover(below,true)}},430);return true}
function shrink(L){const{el,below,from:ph}=L,hero=$('.photo .ph',el);if(!ph||!hero||!ph.isConnected||!hero.animate||el.scrollTop>el.clientHeight*.4)return false;
  below.classList.remove('go','under','dim');const K=spot(ph,hero);if(!K){below.classList.add('under');below.getBoundingClientRect();return false}
  ph.style.visibility='hidden';el.classList.add('shrink');hero.animate([K[1],K[0]],{duration:300,easing:'cubic-bezier(.4,.1,.2,1)',fill:'forwards'});setTimeout(()=>{ph.style.visibility='';el.remove()},295);return true}
function pop(quick){const L=stack.pop();if(!L)return;const{el,below,was}=L;cover(below,false);below.inert=false;if(!stack.length&&!roomOn())$('#tabs').inert=false;
  if(quick||calm()){below.classList.remove('under','dim');el.remove()}
  else if(L.swiped||L.fade||!shrink(L)){below.classList.add('go');below.classList.remove('under','dim');el.classList.add('go',L.fade&&!L.swiped?'from-fade':'from-right');el.style.transform='';setTimeout(()=>el.remove(),340);setTimeout(()=>{below.classList.remove('go');below.style.removeProperty('--glide')},360)}
  if(L.onclose)L.onclose();title();if(UI.onpop)UI.onpop();if(was&&was.isConnected)was.focus({preventScroll:true})}
/* the back button leaves the whole run of pages you slid through sideways; a slide goes back one */
function up(){const T=stack.pop();if(!T)return;let B=T;while(B.sib&&stack.length){B=stack.pop();B.el.remove();if(B.onclose)B.onclose()}if(B!==T){T.below=B.below;T.was=B.was;T.from=B.from;T.sib=false}stack.push(T);pop()}
const popAll=()=>{if(!stack.length)return;const first=stack[0];while(stack.length){const L=stack.pop();L.el.remove();if(L.onclose)L.onclose()}$$('.under,.dim,.view').forEach(e=>{cover(e,false);e.classList.remove('under','dim','go');e.style.transform='';e.inert=false});$('#tabs').inert=false;first.below.inert=false;cover(first.below,false);if(UI.onpop)UI.onpop()};
/* a heart tapped in one place is true everywhere it is drawn */
const hearts=()=>$$('[data-heart]').forEach(h=>{const p=at(+h.dataset.heart);if(p)h.setAttribute('aria-pressed',wanted(p))});
/* spoken, not shown */
let hushed=0;function tell(t){const e=$('#live');if(!e||!t)return;clearTimeout(hushed);e.textContent='';hushed=setTimeout(()=>e.textContent=t,60)}
/* the browser's title follows the page */
const NAMED={today:'Today',explore:'Explore',near:'Near me',outdoors:'Outdoors',mine:'Mine'};
function title(){const L=top(),t=L&&L.label||NAMED[window.VIEWS&&VIEWS.cur]||'';document.title=t?`${t}, Safarnama`:'Safarnama'}
/* directions in the map app you prefer */
const wayUrl=p=>PREFS.get('maps')==='apple'?`https://maps.apple.com/?daddr=${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}&dirflg=d`:`https://www.google.com/maps/dir/?api=1&destination=${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`,way=p=>`target="_blank" rel="noopener noreferrer" href="${wayUrl(p)}"`;
/* the sunrise from the logo, for pages with nothing on them yet */
const dawn='<svg class="dawn" viewBox="0 0 120 70" aria-hidden="true"><svg x="0" y="0" width="120" height="49" viewBox="0 0 120 49"><path d="M34 50a26 26 0 0 1 52 0z"/></svg><path d="M4 50h112" class="ln"/></svg>';
/* the shape of a page while it is being made */
const shapes=k=>`<div class="shapes ${k}" role="status"><span class="vh">Loading</span>${'<i></i>'.repeat(k==='grid'?4:k==='rows'?6:3)}</div>`;
/* a small panel from the foot of the screen */
const box=document.createElement('dialog');box.className='panel';document.body.append(box);
/* a small tap in the hand: iPhones give it through a switch, other phones through the vibrator */
let tick=null;function buzz(){if(!PREFS.get('buzz'))return;try{if(navigator.vibrate){navigator.vibrate(8);return}if(!tick){tick=document.createElement('label');tick.setAttribute('aria-hidden','true');tick.style.cssText='position:fixed;left:-99px;opacity:0;pointer-events:none';tick.innerHTML='<input type="checkbox" switch tabindex="-1">';document.body.append(tick)}tick.click()}catch(e){}}
function panel(html,label){dirty=null;box.style.transform='';box.classList.remove('go');box.onclick=null;box.setAttribute('aria-label',label||'');box.innerHTML='<div class="grip"></div><button class="px" data-shut aria-label="Close">'+ic('x')+'</button>'+html;const t=under();for(const k of['--bg','--raise','--line','--mute'])box.style.setProperty(k,getComputedStyle(t).getPropertyValue(k));if(!box.open)box.showModal();const h=$('h2',box);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}box.scrollTop=0;wake(box);return box}
const shut=()=>box.open&&box.close();
/* a form with a Save button, changed and not saved: closing the panel asks once. Forms that save as you type are left alone */
let dirty=null;box.addEventListener('input',e=>{const f=e.target.closest('form');const sb=f&&$('.btns .btn:not([type=button])',f);if(sb&&/^(Save|Add|Start|Done)/.test(sb.textContent.trim())&&!e.target.matches('[type=file],[type=search]'))dirty=f});box.addEventListener('submit',()=>{dirty=null},true);
const leaving=()=>{if(!dirty||!dirty.isConnected||!box.contains(dirty)||$('.leaveq',box))return false;const f=dirty,d=document.createElement('div');d.className='leaveq';d.setAttribute('role','alertdialog');d.setAttribute('aria-label','Not saved yet');d.innerHTML='<b>Not saved yet</b><div class="btns"><button class="btn" type="button" data-lsave>Save</button><button class="btn quiet" type="button" data-lgo>Leave it</button></div>';box.append(d);d.onclick=e=>{if(e.target.closest('[data-lsave]')){d.remove();f.requestSubmit()}if(e.target.closest('[data-lgo]')){dirty=null;shut()}};$('.btn',d).focus();return true};
box.addEventListener('cancel',e=>{if(leaving())e.preventDefault()});box.addEventListener('close',()=>{dirty=null});
box.addEventListener('click',e=>{if((e.target===box||e.target.closest('.px'))&&leaving())return;if(e.target===box||e.target.closest('[data-shut]'))shut()});
/* a short message at the foot of the screen. It stays as long as it takes to read, and longer when it carries an Undo */
let quiet=0,undo=null;const hush=()=>{$('#say').classList.remove('in','act');undo=null};
function say(t,back,word='Undo'){const b=$('#say');undo=typeof back==='function'?back:null;b.innerHTML=`<span>${esc(t)}</span>${undo?`<button data-undo1>${esc(word)}</button>`:''}`;b.classList.toggle('act',!!undo);const z=window.visualViewport;b.style.cssText=z&&z.scale>1.08?`left:${z.offsetLeft+z.width/2}px;bottom:auto;top:${z.offsetTop+z.height-90}px;max-width:${z.width-24}px`:'';b.classList.add('in');clearTimeout(quiet);quiet=setTimeout(hush,undo?8000:Math.max(2800,1300+String(t).length*70))}
document.addEventListener('click',e=>{if(e.target.closest('[data-undo1]')&&undo){const f=undo;clearTimeout(quiet);hush();buzz();f()}});

/* the first few sentences: up to the last full stop that fits, or whole words */
const trim=t=>{if(t.length<=340)return t;const e=[...t.slice(0,380).matchAll(/[a-z0-9)\]”’"]\. (?=[A-Z])/g)].filter(m=>!/\b(Mrs?|Ms|Drs?|Sts?|Mt|Rev|Fr|Lt|Col|Gen|Capt|Maj|Prof|Smt|Sri|Shri|Pt|Jr|Sr|No|Nos|c|ca|lit|approx|vs|etc|Govt|Dist|Rs|Ave|ft|sq)$/.test(t.slice(0,m.index+1))).pop();return e&&e.index>110?t.slice(0,e.index+2):t.slice(0,320).replace(/[\s,;:(]+\S*$/,'')+'…'};
/* pages lying over a room go when the room turns to something else */
const popOver=()=>{while(top()&&top().over)pop(stack.length>1&&stack[stack.length-2].over)};
window.UI={leaving,TICON,forget,fill,nl:s=>s.replace(/\n/g,'<br>'),tell,title,way,wayUrl,dawn,shapes,dist,altOf,stars,setStars,kin:null,src:null,drag:null,up,cover,buzz,popOver,trim,$,$$,esc,num,listed,dm,wd,onDay,fold,ic,ROOM,kmTo,away,inIndia,ref,at,marks,wanted,been,setMark,pic,urlOf,wake,tintOf,paint,heart,card,row,shelf,spin,push,pop,popAll,hearts,stack,panel,shut,say,calm,kind};
})();

/* what every page needs, however it was made: links that leave the app say so, and a row brings what you reach into view */
(function(){'use strict';const mark=r=>{const L=r.matches&&r.matches('a[target=_blank]')?[r]:r.querySelectorAll?r.querySelectorAll('a[target=_blank]:not([data-o])'):[];for(const a of L){a.dataset.o=1;const s=document.createElement('span');s.className='vh';s.textContent=', opens outside Safarnama';a.append(s)}};
new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1)mark(n)}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('focusin',e=>{const s=e.target.closest&&e.target.closest('.strip2,.cards,.chips');if(s&&e.target.matches(':focus-visible'))e.target.scrollIntoView({block:'nearest',inline:'nearest',behavior:UI.calm()?'auto':'smooth'})});
document.addEventListener('click',e=>{const m=e.target.closest('[data-menu]');if(m){e.stopPropagation();const p=UI.at(+m.dataset.menu);if(p)PLACE.quick(p)}if(e.target.closest('[data-skip]')){const t=UI.stack[UI.stack.length-1],h=(t?t.el:VIEWS.el(VIEWS.cur)).querySelector('h1');if(h){h.tabIndex=-1;h.focus()}}},true)})();
