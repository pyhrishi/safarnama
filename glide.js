/* Moving around by hand. One rule everywhere: slide right to go back, slide left to go on to the next thing.
     on the five tabs     back is the tab to the left, next is the tab to the right
     on a page            back is the page before, next is the next place in the list you opened it from
     in a room            back is one step back inside it and then out of it, next is the next room in the list
   From either edge it always works. From the middle of a page it works too, unless your finger is on something that scrolls sideways. */
(function(){
'use strict';
const U=window.UI,V=window.VIEWS,S=window.SAFAR,$=U.$,$$=U.$$,W=()=>innerWidth,tabs=$('#tabs'),room=$('#room'),frames=$('#frames'),puck=$('#puck'),peek=$('#peek');
const EDGE=22,EASE=t=>1-Math.pow(1-t,3);

/* ---------- which list a page came from ---------- */
const KEYS=['data-place','data-kind','data-state','data-area','data-trip','data-go'],BOX='#rungs,#oIn .pad,.strip2,.rows,.states,.grid,.tripl,.rooms2,.cards,.pager';
const host=document.createElement('div');host.id='kin';host.hidden=true;document.body.append(host);
document.addEventListener('click',e=>{if(e.target.closest('#kin'))return;U.kin=U.src=null;if(e.target.closest('[data-heart]'))return;
  const k=KEYS.find(k=>e.target.closest(`button[${k}]`)),b=k&&e.target.closest(`button[${k}]`),box=b&&(k==='data-go'&&b.closest('#oIn')||b.closest('.hits')||b.closest(BOX));if(!b)return;
  if(box){const L=$$(`button[${k}]`,box).map(x=>x.cloneNode(false));U.kin={k,list:L,i:$$(`button[${k}]`,box).indexOf(b),names:$$(`button[${k}]`,box).map(x=>{const t=x.querySelector('b')||x;return t.textContent.trim()})}}
  if(k==='data-place'&&!b.dataset.hero)U.src=b.querySelector('.ph')},true);
const after=kin=>kin&&kin.list[kin.i+1]?kin.i+1:-1;
/* open the next one exactly as a tap on it would */
function go(kin,i){U.kin={...kin,i};U.src=null;const b=kin.list[i].cloneNode(false);host.append(b);b.click();b.remove()}

/* ---------- each way of moving ---------- */
const set=(el,x)=>{el.style.transform=x?`translate3d(${x}px,0,0)`:''},still=el=>{el.classList.remove('go');el.style.removeProperty('--glide')},flow=(el,ms)=>{el.style.setProperty('--glide',ms+'ms');el.classList.add('go')};
/* nothing there: the page gives a little and comes back */
const rubber=el=>({move:d=>{still(el);set(el,Math.sign(d)*W()*.14*(1-Math.exp(-Math.abs(d)/150)))},end(){flow(el,300);set(el,0);setTimeout(()=>still(el),320)},never:true});
function backPage(L){const{el,below}=L;U.cover(below,false);still(below);
  return{move(d){d=Math.max(0,d);still(el);set(el,d);below.style.transform=`translate3d(${-22+22*d/W()}%,0,0)`},
    end(ok,ms){flow(el,ms);flow(below,ms);below.style.transform='';if(ok){L.swiped=true;U.pop();done('page')}else{set(el,0);U.cover(below,true);setTimeout(()=>{still(el);still(below)},ms+30)}}}}
function nextPage(L){const i=after(L.kin);if(i<0)return rubber(L.el);let N=null,x=0,ok=null,ms=300;const from=L.el;
  const land=()=>{flow(N.el,ms);flow(from,ms);if(ok){N.sib=true;from.inert=true;set(N.el,0);from.style.transform='';from.classList.add('under');U.cover(from,true);setTimeout(()=>{still(N.el);still(from)},ms+30);done('next')}else{from.style.transform='';N.swiped=true;U.pop()}};
  U.drag=n=>{N=n;still(N.el);set(N.el,W()+x);if(ok!==null)requestAnimationFrame(land)};go(L.kin,i);setTimeout(()=>{if(!N)U.drag=null},2500);
  return{move(d){x=Math.min(0,d);still(from);from.style.transform=`translate3d(${22*x/W()}%,0,0)`;if(N){still(N.el);set(N.el,W()+x)}},
    end(yes,t){ok=yes;ms=t;if(N)land();else{flow(from,t);from.style.transform='';if(!yes)U.drag=n=>{n.swiped=true;U.pop(true)}}}}}
const drift=h=>{const s=h.scrollLeft;return{move(d){h.scrollLeft=s-d},end(){},never:true}};
let settle=null;
function tab(dir){const O=V.order,i=O.indexOf(V.cur),k=O[i-dir],a=V.el(V.cur);if(!k)return rubber(a);const b=V.el(k),off=-dir*W();still(a);still(b);b.hidden=false;set(b,off);V.ready(k);
  return{move(d){d=dir>0?Math.max(0,d):Math.min(0,d);still(a);still(b);set(a,d);set(b,off+d)},
    end(ok,ms){flow(a,ms);flow(b,ms);set(a,ok?-off:0);set(b,ok?0:off);if(ok){$$('[data-tab]',tabs).forEach(t=>t.dataset.tab===k?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'));tabs.classList.remove('low');done('tab')}
      const t=setTimeout(()=>settle&&settle(),ms+20);settle=()=>{clearTimeout(t);settle=null;for(const e of[a,b]){still(e);e.style.transform=''}if(ok)V.show(k);else b.hidden=true}}}}
/* leaving a room: the whole of it slides away */
function out(){const b=SHELL.wrap.below;U.cover(b,false);still(b);return{move(d){d=Math.max(0,d);still(room);set(room,d);b.style.transform=`translate3d(${-22+22*d/W()}%,0,0)`},
    end(ok,ms){flow(room,ms);flow(b,ms);b.style.transform='';if(ok){SHELL.leave(true);done('room')}else{set(room,0);U.cover(b,true);setTimeout(()=>{still(room);still(b)},ms+30)}}}}
/* one step back inside a room: an arrow comes out of the edge and fills when letting go will do it */
function inside(step,y){puck.style.top=Math.max(90,Math.min(innerHeight-90,y))+'px';puck.classList.add('on');let armed=false;
  return{move(d){const p=Math.min(1,Math.max(0,d)/76);puck.style.transform=`translate3d(${-52+EASE(p)*72}px,-50%,0)`;const a=d>62;if(a!==armed){armed=a;puck.classList.toggle('full',a);if(a)U.buzz()}},
    end(ok){puck.classList.remove('on','full');puck.style.transform='';if(ok){step();done('room')}},near:62}}
function nextRoom(kin){const i=after(kin);if(i<0)return rubber(frames);const b=kin.list[i];peek.innerHTML=`<h2>${U.esc(b.dataset.go==='edge'?kin.names[i]:SHELL.name(b.dataset.go)||kin.names[i])}</h2>${U.spin}`;peek.hidden=false;peek.classList.remove('gone');
  return{move(d){d=Math.min(0,d);still(peek);still(frames);set(peek,W()+d);frames.style.transform=`translate3d(${22*d/W()}%,0,0)`},
    end(ok,ms){flow(peek,ms);flow(frames,ms);if(ok){peek.style.transform='translate3d(0,0,0)';setTimeout(()=>{still(frames);set(frames,0);go(kin,i);setTimeout(()=>{peek.classList.add('gone');setTimeout(()=>{peek.hidden=true;still(peek);set(peek,0)},300)},140)},ms);done('next')}
      else{set(peek,W());set(frames,0);setTimeout(()=>{peek.hidden=true;still(peek);still(frames);set(peek,0)},ms+20)}}}}

/* ---------- the finger ---------- */
const top=()=>U.stack[U.stack.length-1],place=()=>{const t=top();return SHELL.now()&&!(t&&t.over)?'room':t?'page':'tab'};
const sideways=el=>{for(;el&&el!==document.body&&el.nodeType===1;el=el.parentElement){if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return el}return null};
let g=null,glideT=0;
function plan(dir,g){const p=place();
  if(p==='room'){if(g.side==='R')return dir<0?nextRoom(SHELL.kin()):null;if(g.side!=='L'||dir<0)return null;const s=SHELL.step();return s?inside(s,g.y0):out()}
  /* an edge always means moving on or back; from the middle, whatever scrolls sideways under the finger keeps it */
  const h=sideways(g.el),more=h&&(dir<0?h.scrollLeft<h.scrollWidth-h.clientWidth-3:h.scrollLeft>3),none=p==='tab'&&!V.order[V.order.indexOf(V.cur)-dir];
  if(h&&g.side&&more&&none)return g.own?drift(h):null;if(h&&!g.side&&(more||!h.classList.contains('pager')))return null;
  if(!g.side&&g.el.closest('#map,.leaflet-container,input,textarea,select'))return null;
  return p==='page'?dir>0?backPage(top()):nextPage(top()):tab(dir)}
document.addEventListener('touchstart',e=>{if(settle)settle();if(!PREFS.get('edges'))return;if(g&&e.touches.length>1){finish(false);return}if(e.touches.length>1||document.querySelector('dialog[open]'))return;
  const t=e.touches[0],x=t.clientX,p=place(),strip=e.target.closest&&e.target.closest('#eL,#eR,#leave'),side=p==='room'?strip?strip.id==='eR'?'R':'L':'':x<EDGE?'L':x>W()-EDGE?'R':'';
  if(p==='room'&&!side||e.target.closest&&e.target.closest('input[type=range]'))return;
  /* at the very edge the phone would start a slide of its own, so there the tap and the scroll are done by hand */
  const own=!!strip||x<16||x>W()-14&&history.length>1;if(own&&e.cancelable)e.preventDefault();
  g={x0:x,y0:t.clientY,x,y:t.clientY,t0:e.timeStamp,side,own,strip,el:e.target,lock:'',run:null,P:[[e.timeStamp,x,t.clientY]]};
  if(own){cancelAnimationFrame(glideT);g.under=p==='room'?SHELL.behind(x,t.clientY):{el:document.elementFromPoint(x,t.clientY),scroller:e.target.closest('.view,.layer')}}},{passive:false,capture:true});
document.addEventListener('touchmove',e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x0,dy=t.clientY-g.y0,ax=Math.abs(dx),ay=Math.abs(dy);
  if(!g.lock){if(ax<6&&ay<6){if(g.side&&ax>ay&&e.cancelable)e.preventDefault();return}
    if(ax>ay*(g.side?1:1.9)&&(e.cancelable||g.own)){g.run=plan(dx>0?1:-1,g);if(!g.run){if(!g.own){g=null;return}g.lock='none';return}g.lock='h';g.x0+=dx>0?6:-6;hush()}
    else if(g.own&&ay>=ax)g.lock='v';else if(ay>10||ax>14){g=null;return}else return}
  if(e.cancelable)e.preventDefault();g.P.push([e.timeStamp,t.clientX,t.clientY]);while(g.P.length>2&&e.timeStamp-g.P[0][0]>90)g.P.shift();
  if(g.lock==='h')g.run.move(t.clientX-g.x0);else if(g.lock==='v'&&g.under&&g.under.scroller)g.under.scroller.scrollTop-=t.clientY-g.y;g.x=t.clientX;g.y=t.clientY},{passive:false,capture:true});
const speed=i=>{const a=g.P[0],b=g.P[g.P.length-1];return b[0]>a[0]?(b[i]-a[i])/(b[0]-a[0]):0};
function finish(ok,e){const q=g;if(!q)return;if(q.lock==='h'){const d=q.x-q.x0,v=speed(1),dir=Math.sign(d)||1,far=Math.abs(d),fast=v*dir;const yes=ok&&!q.run.never&&(q.run.near?far>q.run.near&&fast>-.15:far>W()*.34&&fast>-.25||fast>.32&&far>18);
      const left=yes?W()-far:far;q.run.end(yes,Math.round(Math.max(150,Math.min(320,left/Math.max(1.15,Math.abs(v))))))}
  else if(q.lock==='v'&&q.under&&q.under.scroller&&ok){let v=-speed(2)*16,s=q.under.scroller;const roll=()=>{if(Math.abs(v)<.4)return;s.scrollTop+=v;v*=.955;glideT=requestAnimationFrame(roll)};roll()}
  else if(!q.lock&&q.own&&ok&&e&&e.timeStamp-q.t0<600){if(q.strip&&q.strip.id==='leave')SHELL.leave();else{let el=q.under&&q.under.el;el=el&&(el.closest('button,a,label,input,select,textarea,[role=button]')||el);if(el){if(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))el.focus();if(el.click)el.click();else el.dispatchEvent(new MouseEvent('click',{bubbles:true}))}}}
  g=null}
document.addEventListener('touchend',e=>finish(true,e),{capture:true});document.addEventListener('touchcancel',()=>finish(false),{capture:true});

/* ---------- reading: the bars step aside on the way down and come back on the way up ---------- */
const clock=$('#clock');
const bars=(s,on)=>{if(s.classList.contains('view'))tabs.classList.toggle('low',on);else s.classList.toggle('read',on)};
document.addEventListener('scroll',e=>{const s=e.target;if(!s.classList||!(s.classList.contains('view')||s.classList.contains('layer')))return;const raw=s.scrollTop,max=s.scrollHeight-s.clientHeight,y=Math.max(0,Math.min(raw,max)),d=y-(s._y||0);s._y=y;
  /* pull down past the top and the photo stretches to fill the gap */
  const ph=s._ph===undefined?s._ph=s.querySelector('.photo,.mast,.hero'):s._ph;if(ph&&ph.isConnected){if(raw<0||s._pull){s._pull=raw<0;ph.style.setProperty('--pull',raw<0?1+-raw/ph.offsetHeight:1)}}else s._ph=undefined;
  clock.classList.toggle('on',y>30);if(!d)return;if(d>0!==s._a>0)s._a=0;s._a+=d;
  if(s._a>30&&y>110&&max-y>40)bars(s,true);else if(s._a<-14||y<50||max-y<24)bars(s,false)},{capture:true,passive:true});
tabs.addEventListener('focusin',()=>{if(tabs.matches(':has(:focus-visible)'))tabs.classList.remove('low')});
const face=()=>{const s=top()&&place()==='page'?top().el:V.el(V.cur);clock.classList.toggle('on',place()!=='room'&&s.scrollTop>30)};
U.ontab=U.onpop=()=>{tabs.classList.remove('low');face()};U.onroom=()=>{clock.classList.remove('on');hint('room','Slide from the left edge to go back')};

/* ---------- the next place waits at the foot of a page ---------- */
U.onpush=L=>{face();const i=after(L.kin);if(i<0||L.kin.k!=='data-place'||!L.el.classList.contains('place'))return;const p=U.at(+L.kin.list[i].dataset.place);if(!p)return;
  const b=document.createElement('button');b.className='nextup';b.innerHTML=`${U.pic(p,250,'sq')}<span><span>Next, ${i+1} of ${L.kin.list.length}</span><b>${U.esc(p.name)}</b></span>${U.ic('go')}`;b.addEventListener('click',e=>{e.stopPropagation();go(L.kin,i);const n=top();if(n&&n!==L)n.sib=true});L.el.append(b);U.wake(b)};

/* ---------- hold a card for the quick actions ---------- */
let hold=0,held=null,deaf=0;const hush=()=>{clearTimeout(hold);if(held)held.classList.remove('held');held=null};
document.addEventListener('touchstart',e=>{hush();if(e.touches.length>1)return;const b=e.target.closest&&e.target.closest('button[data-place]');if(!b||e.target.closest('[data-heart]'))return;const x=e.touches[0].clientX,y=e.touches[0].clientY;held=b;b._at=[x,y];
  hold=setTimeout(()=>{const p=U.at(+b.dataset.place);hush();if(!p)return;g=null;deaf=Infinity;done('hold');PLACE.quick(p)},480);setTimeout(()=>{if(held===b)b.classList.add('held')},160)},{passive:true});
document.addEventListener('touchmove',e=>{if(held){const t=e.touches[0];if(Math.hypot(t.clientX-held._at[0],t.clientY-held._at[1])>9)hush()}},{passive:true});
for(const k of['touchend','touchcancel'])document.addEventListener(k,()=>{hush();if(deaf===Infinity)deaf=Date.now()+400},{passive:true,capture:true});
document.addEventListener('click',e=>{if(Date.now()<deaf){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest&&e.target.closest('button[data-place]')){e.preventDefault();if(!document.querySelector('dialog[open]')&&!('ontouchstart'in window)){const p=U.at(+e.target.closest('button[data-place]').dataset.place);if(p)PLACE.quick(p)}}});

/* ---------- panels from the foot of the screen follow the finger down and close ---------- */
const box=$('dialog.panel');let q=null;
box.addEventListener('touchstart',e=>{const t=e.touches[0],el=e.target;q=null;if(e.touches.length>1||el===box&&t.clientY<box.getBoundingClientRect().top)return;let s=el;for(;s&&s!==box;s=s.parentElement)if(s.scrollTop>0)return;if(box.scrollTop>0&&!el.closest('.grip'))return;q={x:t.clientX,y:t.clientY,on:false,P:[[e.timeStamp,t.clientY]]}},{passive:true});
box.addEventListener('touchmove',e=>{if(!q)return;const t=e.touches[0],dy=t.clientY-q.y;if(!q.on){if(Math.abs(dy)<7)return;if(dy<0||Math.abs(t.clientX-q.x)>dy){q=null;return}q.on=true;q.y+=7;box.classList.remove('go')}
  if(e.cancelable)e.preventDefault();q.P.push([e.timeStamp,t.clientY]);while(q.P.length>2&&e.timeStamp-q.P[0][0]>90)q.P.shift();box.style.transform=`translate3d(0,${Math.max(0,t.clientY-q.y)}px,0)`},{passive:false});
const let0=()=>{if(!q||!q.on){q=null;return}const a=q.P[0],b=q.P[q.P.length-1],v=b[0]>a[0]?(b[1]-a[1])/(b[0]-a[0]):0,d=b[1]-q.y;q=null;box.classList.add('go');if((d>box.offsetHeight*.3||v>.45&&d>16)&&!(U.leaving&&U.leaving())){box.style.transform='translate3d(0,100%,0)';setTimeout(()=>{U.shut();box.style.transform='';box.classList.remove('go')},220)}else box.style.transform=''};
box.addEventListener('touchend',let0);box.addEventListener('touchcancel',let0);

/* ---------- say it once or twice, then never again ---------- */
const HINTS='safarnama:hints',H=()=>S.read(HINTS,{});
function hint(k,t){if(!matchMedia('(pointer:coarse)').matches)return;const h=H();if(h[k]==='done'||(h[k]||0)>=3)return;setTimeout(()=>{const h=H();if(h[k]==='done'||k==='room'&&!SHELL.now()||k==='tab'&&place()!=='tab')return;h[k]=(h[k]||0)+1;S.write(HINTS,h);U.say(t)},1400)}
let opened=0;const onpush0=U.onpush;U.onpush=L=>{onpush0(L);if(L.el.classList.contains('place')&&++opened===3)hint('hold','Press and hold any place for quick actions')};
function done(k){U.buzz();const h=H();if(h[k]!=='done'){h[k]='done';S.write(HINTS,h)}}
/* Android's Back button, and a browser's, step back one page instead of leaving. One entry in the history stands for "something is open".
   iPhones have no such button, and their own edge slide would fight with ours, so they are left out */
if(!/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform))){let on=false,skip=false;const any=()=>U.stack.length>0||!!SHELL.now()||!!document.querySelector('dialog[open]'),sync=()=>setTimeout(()=>{const a=any();if(a&&!on){on=true;history.pushState({saf:1},'')}else if(!a&&on){on=false;skip=true;history.back()}},380);
  addEventListener('popstate',()=>{if(skip){skip=false;return}on=false;if(document.querySelector('dialog[open]')){if(!U.leaving())U.shut()}else if(SHELL.now()&&!(top()&&top().over))SHELL.leave();else if(U.stack.length)U.pop();setTimeout(()=>{if(any()&&!on){on=true;history.pushState({saf:1},'')}},420)});
  document.addEventListener('click',sync,true);document.addEventListener('touchend',sync,true);addEventListener('keyup',sync)}
/* the pages behind this one: hold the back button to see them and jump */
let hb=0;document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('.back');clearTimeout(hb);if(!b||U.stack.length<2)return;hb=setTimeout(()=>{deaf=Infinity;U.buzz();const L=U.stack.slice(0,-1).map((x,i)=>[i,x.label||'Page']).reverse(),b2=U.panel(`<h2>Go back to</h2><ul class="rooms2 qk">${L.map(([i,t])=>`<li><button data-to="${i}"><b>${U.esc(t)}</b></button></li>`).join('')}<li><button data-to="-1"><b>The tab you started from</b></button></li></ul>`,'Go back to');b2.onclick=x=>{const t=x.target.closest('[data-to]');if(!t)return;b2.onclick=null;U.shut();const n=+t.dataset.to;while(U.stack.length>n+2)U.pop(true);U.pop()}},520)});
document.addEventListener('pointerup',()=>{clearTimeout(hb);if(deaf===Infinity)deaf=Date.now()+350});document.addEventListener('pointercancel',()=>clearTimeout(hb));
/* arrow keys do what slides do */
document.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,textarea,select,.stars,.strip2,.chips,.cards,#map,dialog,[role=radiogroup]'))return;const p=place();
  if(p==='tab'){if(V.cur==='today'&&V.turn&&V.turn(d))e.preventDefault();else{const k=V.order[V.order.indexOf(V.cur)+d];if(k){e.preventDefault();V.show(k)}}}
  else if(p==='page'){const L=top();if(d<0){e.preventDefault();U.pop()}else{const i=after(L.kin);if(i>=0){e.preventDefault();go(L.kin,i);const n=top();if(n&&n!==L)n.sib=true}}}});
setTimeout(()=>hint('tab','Slide from either edge to move between tabs'),2600);
})();
