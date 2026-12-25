/* The mind: what Safarnama has learned about you, and how it chooses for you.
   It learns from your stars, visits and saves, the taste test, "Not for me", and what you say after a trip.
   All of it is worked out on this phone. What you tell it is kept with your other records (adventures.js), so it follows you
   to your other devices and goes nowhere else. Every conclusion keeps the places it came from, so it can always say why. */
(function(){
'use strict';
const A=window.ATLAS,DAY=864e5,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TIER={icon:3,top:2,gem:1};
const has=(p,...t)=>t.some(x=>(' '+(p.tags||'')+' ').includes(' '+x+' ')),idOf=p=>{const r=(p.rooms||[]).find(r=>r.id==='india')||(p.rooms||[])[0]||{id:p.room,key:p.key};return r.id+':'+r.key};

/* ---------- what a place is like ----------
   one, many, the family it belongs to, how the India atlas marks it, and what to look for in another atlas's name and line */
const KIND={
 fort:['fort','forts','history',p=>/Fort/.test(p.cat)||has(p,'fort')&&p.g==='heritage'||p.g==='heritage'&&/\b(fort|qila|kila|killa)\b/i.test(p.name),/\b(fort|fortress|castle|citadel)\b/i],
 palace:['palace','palaces','history',p=>/Palace|Haveli/.test(p.cat)||p.g==='heritage'&&/\b(palace|mahal)\b/i.test(p.name),/\b(palace|haveli)\b/i],
 ruins:['old monument','ruins','history',p=>/^(Heritage|Monument|Buddhist site|Sacred tank)$/.test(p.cat)&&!/\b(fort|qila|kila|killa|palace|mahal)\b/i.test(p.name),/\b(ruins?|ancient|monument|archaeolog\w*|temples of|rose-red|tombs?|pyramids?)\b/i],
 cave:['cave','caves','history',p=>p.g==='caves'||/Cave/.test(p.cat),/\bcaves?\b/i],
 stepwell:['stepwell','stepwells','history',p=>has(p,'stepwell')||p.cat==='Stepwell',/stepwell/i],
 museum:['museum','museums','history',p=>/Museum|Planetarium|Memorial/.test(p.cat),/\b(museum|gallery)\b/i],
 temple:['temple','temples','sacred',p=>p.g==='temple'&&!/Church|Mosque|Dargah|Gurdwara|Synagogue/.test(p.cat),/\b(temples?|shrine)\b/i],
 church:['church, mosque or gurdwara','churches and mosques','sacred',p=>/Church|Mosque|Dargah|Gurdwara|Synagogue/.test(p.cat),/\b(church|cathedral|basilica|mosque|gurdwara)\b/i],
 monastery:['monastery','monasteries','sacred',p=>p.cat==='Monastery'||p.g==='buddhist'&&has(p,'monastery'),/\b(monaster(y|ies)|gompa|stupa|pagoda)\b/i],
 waterfall:['waterfall','waterfalls','water',p=>/Waterfall/.test(p.cat)||p.g==='water'&&has(p,'falls','fall'),/\b(falls?|waterfalls?|cascades?)\b/i],
 lake:['lake','lakes','water',p=>/Lake|Backwater|Dam/.test(p.cat),/\b(lakes?|lagoon|backwaters?|reservoir)\b/i],
 river:['river','rivers','water',p=>/River|Ghat|Hot spring/.test(p.cat),/\b(river|canyon|gorge)\b/i],
 beach:['beach','beaches','coast',p=>/Beach|Promenade/.test(p.cat)||has(p,'beach'),/\b(beach(es)?|coast|bay|sands)\b/i],
 island:['island','islands','coast',p=>/Island|Lighthouse/.test(p.cat),/\b(islands?|isle|atoll|archipelago)\b/i],
 hillstn:['hill station','hill stations','hills',p=>has(p,'hillstn')||p.cat==='Hill station',/hill station/i],
 tea:['tea or coffee estate','tea country','hills',p=>has(p,'tea')||/\b(tea|coffee|spice)\b/i.test(p.cat+' '+p.name),/\b(tea|coffee) (estate|garden|plantation|hill)/i],
 view:['viewpoint','viewpoints','hills',p=>/Viewpoint|^Hill$/.test(p.cat),/\b(viewpoint|lookout|hill)\b/i],
 trek:['trek','treks','hills',p=>/Trek|Hike|trek/.test(p.cat)||has(p,'trek'),/\b(trek|hike|trail)\b/i],
 peak:['high mountain','high mountains','hills',p=>/Peak|Pass|Glacier|Meadow|Valley/.test(p.cat),/\b(mount|mountain|peak|volcano|glacier|pass)\b/i],
 drive:['drive','scenic drives','hills',p=>has(p,'drive','rail')||/drive|Rail/.test(p.cat),/\b(scenic drive|highway|railway)\b/i],
 desert:['desert','deserts','hills',p=>/\b(dunes?|desert|rann)\b/i.test(p.name+' '+p.cat),/\b(desert|dunes?)\b/i],
 wildlife:['wildlife reserve','wildlife','wild',p=>/National park|Wildlife|Tiger|Forest|Zoo|Nature/.test(p.cat)||p.g==='wildlife'&&!has(p,'bird','ramsar'),/\b(wildlife|safari|national park|jungle)\b/i],
 bird:['place for birds','birding spots','wild',p=>/Bird|etland/.test(p.cat)||has(p,'bird','ramsar'),/\bbirds?\b/i],
 garden:['garden','gardens','wild',p=>/Garden|^Park|Farm/.test(p.cat),/\b(gardens?|park)\b/i],
 food:['place to eat','food','life',p=>has(p,'eat')||/Food|Restaurant|Caf|Tiffin|Sweet|Snack|Dhaba/.test(p.cat),/\b(food|cuisine|restaurant)\b/i],
 craft:['craft village','craft villages','life',p=>/Craft/.test(p.cat)||has(p,'gi'),/\b(craft|weav|pottery)/i],
 town:['old town','old towns','life',p=>/Town|Village|Neighbourhood|Market/.test(p.cat),/\b(old town|village|market)\b/i],
 culture:['place for culture','local culture','life',p=>/Culture|Festival|Satra/.test(p.cat)||has(p,'art'),/\b(culture|festival|art)\b/i],
 active:['adventure','adventure sports','act',()=>false,/$^/],snow:['snowy place','snow','act',()=>false,/\b(snow|ski)\b/i],stars:['night sky','night skies','act',p=>has(p,'sky'),/\b(aurora|stargaz|dark sky)/i]};
const FAMILY={history:'history',sacred:'sacred places',water:'fresh water',coast:'the coast',hills:'the hills',wild:'the wild',life:'towns, food and craft',act:'adventure'};
const MANNER={quiet:'quiet, lesser-known places',famous:'famous sights',walk:'places you walk to'};
const AID={water:['active'],air:['active'],mount:['trek','peak'],snow:['snow'],wild:['wildlife'],endur:['active'],wheels:['drive'],under:['cave'],sky:['stars'],culture:['culture'],solo:['town'],inner:['monastery'],climb:['active'],coast:['beach'],spect:['wildlife']};
const memo=new WeakMap();
function traits(p){if(p.tr)return p.tr;let t=memo.get(p);if(t)return t;const k=new Set();
  if(p.room==='edge')(AID[p.aid]||[]).forEach(x=>k.add(x));else if(p.room==='peaks'&&!p.g)k.add(p.cat==='Trek'?'trek':'peak');
  else if(p.g||p.slug){for(const id in KIND)if(KIND[id][3](p))k.add(id);
    /* filed under two kinds, or an unusual one: read the words, then fall back on the family */
    if(/ \/ /.test(p.cat||''))for(const c of p.cat.split(' / '))for(const id in KIND)if(KIND[id][3](Object.assign({},p,{cat:c.replace(/^Hills$/,'Hill').replace(/^Spiritual$/,'Temple'),g:/Temple|Spiritual/.test(c)?'temple':/Heritage/.test(c)?'heritage':/Buddhist/.test(c)?'buddhist':''})))k.add(id);
    if(!k.size){const c=p.cat||'';if(/Temple|Shrine/.test(c))k.add('temple');if(/Heritage|Archaeolog|Tomb|Rock art|Architecture/.test(c))k.add('ruins');if(/Stupa|Buddhist/.test(c))k.add('monastery');if(/Adventure|Ropeway|Diving|Amusement/.test(c))k.add('active');if(/village|town|City/i.test(c))k.add('town');if(!k.size)k.add({water:'river',hills:'view',coast:'beach',heritage:'ruins',temple:'temple',buddhist:'monastery',wildlife:'wildlife',caves:'cave'}[p.g]||'culture')}}
  else{const s=p.name+' '+(p.hook||p.line||'')+' '+(p.cat||'');for(const id in KIND)if(KIND[id][4].test(s))k.add(id);if(!k.size&&p.wc){const w={B:'beach',S:'temple',W:'wildlife',M:'peak',C:'town',H:'ruins',L:'ruins',X:'culture'}[p.wc];if(w)k.add(w)}}
  t={k:[...k],f:[...new Set([...k].map(x=>KIND[x][2]))],m:[p.tier==='gem'?'quiet':'',p.tier==='icon'?'famous':'',k.has('trek')||k.has('peak')&&p.room!=='world'?'walk':''].filter(Boolean)};memo.set(p,t);return t}
const all=t=>[...t.k,...t.f,...t.m];
let rate=null;                                          // how common each trait is in the atlas, so liking temples means more than there being many of them
let few=0;const fewer=()=>{if(few)return;few=1;fetch('vetted.json').then(r=>r.json()).then(v=>{for(const k in v.p){if(v.p[k].few!=null)FEW.set(k,v.p[k].few);if(v.p[k].fee!=null)FEE.set(k,v.p[k].fee)}}).catch(()=>{few=0})};
async function base(){fewer();if(rate)return rate;const L=(await A.india()).filter(p=>p.checked),c={};for(const p of L)for(const x of all(traits(p)))c[x]=(c[x]||0)+1;for(const x in c)c[x]/=L.length;return rate=c}
/* how much climbing: 0 little, 1 some, 2 a lot. What you or a checked source said comes first; the rest is a guess from the kind of place */
const FEW=new Map(),FEE=new Map();function climb(p){for(const r of p.rooms||[{id:p.room,key:p.key}]){const a=ADV.one('access/'+(r.id||r.room)+':'+r.key);if(a&&a.steps!=null)return+a.steps}if(FEW.has(p.key))return FEW.get(p.key);if(p.room==='edge')return p.level>1?2:1;const k=traits(p).k,h=x=>k.includes(x);return h('trek')||h('peak')||h('cave')||h('stepwell')||h('fort')&&!/palace/i.test(p.name)||/\bhills?\b|betta|giri\b|gudda|\bdurga\b/i.test(p.name)&&(h('temple')||h('monastery'))||/walk|climb|steps/i.test(p.time||'')?2:h('ruins')||h('waterfall')||h('view')||h('temple')||h('monastery')||h('beach')||h('island')?1:0}
/* what your company needs, kept as words with commas: steps, chair, wc, shade, calm */
const needs=()=>String(one('mind/me').need||'').split(',').filter(Boolean);
const STAFFED=/Museum|Palace|Garden|Park|Zoo|Planetarium|Memorial/;
function ease(p,N){if(!N.length)return 0;const c=climb(p),t=traits(p),x=n=>N.includes(n);let s=0;if(x('chair')&&c>0||x('steps')&&c>1)return-99;if(x('steps')&&c===1)s-=.5;if(x('wc'))s+=p.tier==='icon'||STAFFED.test(p.cat||'')?.35:-.55;if(x('shade'))s+=t.k.some(k=>['garden','museum','palace','tea','hillstn','wildlife','cave'].includes(k))?.35:t.k.some(k=>['ruins','beach','desert','view'].includes(k))?-.5:0;if(x('calm'))s+=p.tier==='gem'?.45:p.tier==='icon'?-.5:0;return s}
const idf=x=>Math.log(1/Math.max(.004,(rate||{})[x]||.004));
/* how alike two places are, 0 to 1: rare things in common count for more than common ones */
function alike(a,b){const x=traits(a),y=traits(b),w=k=>KIND[k]?idf(k):idf(k)*.5,sum=L=>L.reduce((t,k)=>t+w(k),0),X=[...x.k,...x.f],Y=[...y.k,...y.f],both=X.filter(k=>Y.includes(k)),u=sum(X)+sum(Y)-sum(both);return u?clamp(sum(both)/u,0,1)*(a.tier===b.tier?1:.93):0}

/* ---------- what you have told it ---------- */
const one=k=>ADV.one(k)||{},me=()=>Object.assign({much:2,who:1,far:'mid',by:'car',night:'mid'},one('mind/me')),answered=()=>!!ADV.one('mind/me'),setMe=(k,v)=>{ADV.put('mind/me',Object.assign({},one('mind/me'),{[k]:v}));stale()};
const NO={kind:'Not my kind of place',far:'Too far',crowd:'Too crowded',been:'I have been there',later:'Not this time'};
function no(p,why){ADV.put('no/'+idOf(p),{y:why,n:p.name,at:Date.now()});stale()}
const unno=p=>{ADV.put('no/'+idOf(p),null);stale()};
/* v: 1 more of this, -1 less of this, 0 forget what you worked out about it, null back to normal */
function tune(t,v){ADV.put('mind/tune',Object.assign({},one('mind/tune'),{[t]:v,[t+'_at']:Date.now()}));stale()}
const test=(p,y)=>{ADV.put('test/'+idOf(p),{y,at:Date.now()});stale()};

/* ---------- what it makes of that ---------- */
let known=null,at=0;const stale=()=>{known=null};
async function know(){if(known&&Date.now()-at<4000)return known;await base();const[I,W,SV]=await Promise.all([A.india(),A.world().catch(()=>[]),A.saves()]),peaks=SV.some(x=>(x.rooms||[]).some(r=>r.id==='peaks'))||ADV.rows('no').concat(ADV.rows('test')).some(r=>r.id.startsWith('peaks:')),M=peaks?await A.mountains().catch(()=>[]):[];
  const ix=new Map();for(const p of I)ix.set('india:'+p.key,p);const more=()=>{if(!ix.w){ix.w=1;for(const p of W)ix.set('world:'+p.key,p);for(const p of M)ix.set('peaks:'+p.key,p)}},whole=x=>{const r=(x.rooms||[]).find(r=>r.id==='india');if(r&&ix.has('india:'+r.key))return ix.get('india:'+r.key);more();for(const r of x.rooms||[])if(ix.has(r.id+':'+r.key))return ix.get(r.id+':'+r.key);return x};
  const D={},tn=one('mind/tune'),now=Date.now(),loved=[],been=new Set(),beenId=new Set(),E=[];let n=0;
  const add=(t,y,w,p,how,when)=>{if(tn[t]===0&&(!when||when<(tn[t+'_at']||0)))return;const d=D[t]||(D[t]={s:0,w:0,ev:[]});d.s+=y*w;d.w+=w;d.ev.push({p,y,how,w})};
  const learn=(p,y,w,how,when)=>{n++;const old=when?Math.pow(.5,(now-when)/(540*DAY)):1,x=traits(p);w*=Math.max(.25,old);const share=1/Math.sqrt(Math.max(1,x.k.length));x.k.forEach(t=>add(t,y,w*share,p,how,when));x.f.forEach(t=>add(t,y,w*.5,p,how,when));x.m.forEach(t=>add(t,y,w*.6,p,how,when));if(y>=.45)loved.push({p,y,how})};
  /* stars, against your own average, so someone who gives everything five is still understood */
  const R=SV.filter(x=>x.state==='been'&&x.stars),mean=(R.reduce((t,x)=>t+x.stars,0)+3.6*3)/(R.length+3);
  /* trips that were not your choice, such as an office outing, teach it nothing */
  const skip=new Set(ADV.rows('outs').filter(r=>r.off).map(r=>r.r+':'+r.k));const seen=new Set();for(const x of SV){const p=whole(x);if(x.state==='been'){been.add(A.nameOf(x));for(const r of x.rooms||[])beenId.add(r.id+':'+r.key)}
    if(x.stars&&!skip.has(x.rooms?x.rooms.map(r=>r.id+':'+r.key).find(k=>skip.has(k)):'')){const y=clamp((x.stars-mean)/1.6+(x.stars>=4?.25:x.stars<=2?-.25:0),-1,1);learn(p,y,1,x.stars+' star'+(x.stars>1?'s':''),x.date&&x.date.length>9?A.dOf(x.date.slice(0,10)).getTime():0);seen.add(p)}
    if(x.alive)learn(p,(x.alive-6)/4,.8,`alive ${x.alive}/10`,x.date?A.dOf(x.date.slice(0,10)).getTime():0)}
  /* where you go and what you save, against how common each kind is */
  const G=SV.filter(x=>!x.stars&&!x.alive).map(x=>[whole(x),x.state]),c={};for(const[p,s]of G)for(const t of all(traits(p)))(c[t]=c[t]||[]).push([p,s]);
  if(G.length>=3)for(const t of new Set([...Object.keys(c),...Object.keys(rate)])){const L=c[t]||[],e=G.length*(rate[t]||.004),y=Math.tanh(Math.log((L.length+1.5)/(e+1.5))*.75),w=Math.min(2.2,L.length*.3+(y<0?e*.1:0));if(w>.15&&Math.abs(y)>.08&&!(tn[t]===0)){const d=D[t]||(D[t]={s:0,w:0,ev:[]});d.s+=y*w;d.w+=w;for(const[p,s]of L.slice(0,30))d.ev.push({p,y,how:s==='been'?'been':'saved',w:w/L.length})}}
  n+=G.length*.34;for(const[p,s]of G)if(s==='want')loved.push({p,y:.3,how:'saved'});
  const PX=SAFAR.read('safarnama:shots',{});for(const x of SV){const n1=Math.max(0,...(x.rooms||[]).map(r=>PX[r.id+':'+r.key]||0));if(n1>2&&x.state==='been')learn(whole(x),.45,Math.min(.6,n1*.06),`${n1} photos`,0)}
  const no=new Map();let farN=0;for(const r of ADV.rows('no')){no.set(r.id,r);const p=ix.get(r.id)||(more(),ix.get(r.id));if(r.y==='far')farN++;if(!p)continue;if(r.y==='kind')learn(p,-.9,1,'not for you',r.at);if(r.y==='crowd'){n++;add('quiet',.7,.8,p,'too crowded',r.at);add('famous',-.6,.7,p,'too crowded',r.at)}}
  for(const r of ADV.rows('test')){const p=ix.get(r.id)||(more(),ix.get(r.id));if(p)learn(p,r.y?.75:-.75,.65,r.y?'yes in the taste test':'no in the taste test',r.at)}
  const outs=ADV.rows('outs').sort((a,b)=>a.id<b.id?1:-1);let longest=0;for(const r of outs){const p=ix.get(r.r+':'+r.k);if(r.st==='went'){longest=Math.max(longest,r.h||0);if(p&&r.good)for(const g in r.good)if(r.good[g]){n++;const T={view:['view'],walk:['walk','trek'],water:['water'],history:['history'],quiet:['quiet'],food:['food','life'],animals:['wild'],sacred:['sacred']}[g]||[];T.forEach(t=>add(t,.8,.8,p,'you said so after the trip',r.at))}}if(r.st==='no'&&r.why==='far')farN++}
  const m={};for(const t in D){const d=D[t];m[t]={v:clamp(d.s/(d.w+1.1),-1,1),c:d.w/(d.w+1.1),ev:d.ev}}
  for(const t in tn)if(!/_at$/.test(t)&&(tn[t]===1||tn[t]===-1))m[t]={v:tn[t]*.95,c:.95,ev:(m[t]||{ev:[]}).ev,own:tn[t]};
  /* how far you will drive: what you said, nudged by what you turned down and where you really went */
  const I2=me(),far=clamp(({near:.72,mid:1,far:1.42}[I2.far]||1)*Math.pow(.93,Math.min(5,farN))*(longest>5.2?1.12:1),.5,1.7);
  at=Date.now();return known={m,n:Math.round(n),loved:loved.sort((a,b)=>b.y-a.y),no,been,beenId,far,me:I2,outs,rated:R.length,saved:SV.filter(x=>x.state==='want').length,unrated:SV.filter(x=>x.state==='been'&&!x.stars&&!x.alive),visits:SV.filter(x=>x.state==='been'),want:new Set(SV.filter(x=>x.state==='want').flatMap(x=>x.rooms.map(r=>r.id+':'+r.key)))}}
/* -1 to 1: how much of your kind of place this is */
function taste(p,K){const t=traits(p);let s=0,w=0;for(const[L,a]of[[t.k,1],[t.f,.4]])for(const x of L){const m=K.m[x],b=a*(.45+(m?m.c:0));w+=b;if(m)s+=m.v*b}let v=w?s/w:0;for(const x of t.m){const m=K.m[x];if(m)v+=m.v*.3}return clamp(v,-1,1)}
const sure=(p,K)=>{const L=traits(p).k.map(x=>K.m[x]?K.m[x].c:0);return L.length?Math.max(...L):0};
/* the place you liked that is most like this one */
function like(p,K){let b=null,bs=.6;const mine=traits(p).k;for(const l of K.loved){if(l.y<.45||l.p===p||A.nameOf(l.p)===A.nameOf(p)||!traits(l.p).k.some(k=>mine.includes(k)))continue;const s=alike(p,l.p)*(.8+l.y*.2);if(s>bs){bs=s;b=l}}return b}

/* ---------- how busy it will be: an estimate from how known the place is, how near a big city, and the dates ---------- */
const BIG=['Bengaluru','Mumbai','Delhi','Chennai','Hyderabad','Pune','Kolkata','Ahmedabad'];
function crowd(p,win){const t=traits(p),n=win.len||1,m=win.s.getMonth()+1,d=win.s.getDate(),peak=m===12&&d>=23||m===1&&d<=3,why=[],city=A.CITIES.filter(c=>BIG.includes(c.name)).map(c=>[c,A.km(c,p)*1.3/48]).sort((a,b)=>a[1]-b[1])[0];
  let s={icon:1.5,top:.8,gem:.05}[p.tier]??.8;if(p.tier==='icon')why.push('it is one of the best-known places');if(peak){s+=.9;why.push('it is the Christmas and New Year week')}else if(n>2){s+=.9;why.push('it is a long weekend')}else if(n===2||win.s.getDay()%6===0)s+=.35;else s-=.4;
  if(m>3&&m<6&&t.f.includes('hills')){s+=.4;why.push('the hills fill up in summer')}if(t.k.some(x=>['hillstn','beach','waterfall'].includes(x)))s+=.3;if(city[1]<3.2){s+=.3;why.push(`${city[0].name} is close`)}if(t.k.includes('temple')&&p.tier!=='gem')s+=.2;if(t.m.includes('walk'))s-=.3;
  const l=s<=.75?0:s<=1.55?1:s<=2.55?2:3;return{l,s,t:['Quiet','Some company','Busy','Packed'][l],why:why.slice(0,2)}}

/* ---------- what it will cost: a rough range in rupees ----------
   Petrol and cab rates are what Bengaluru paid in December 2026, buses a little above the lowest KSRTC fares.
   Rooms, food and tickets are my own round figures for simple, comfortable and smart. The room figure then moves with the place and the
   dates: down where it is quiet or out of season, up where the crowd estimate is high. */
const RATE={petrol:112,cab:[13,16],driver:400,min:250,bus:[1.5,2.8],room:{low:[900,1800],mid:[2200,4200],high:[6000,11000]},food:{low:[450,700],mid:[700,1200],high:[1500,2800]},see:[50,250],at:'December 2026'};
const BY={car:'your own car',bike:'motorbike',cab:'a cab with a driver',bus:'bus'},r100=x=>Math.round(x/100)*100;
/* how far from the usual a room costs, on these dates */
function roomRate(p,win){if(!win||!win.s)return 1;const m=win.s.getMonth()+1,d=win.s.getDate(),xmas=m===12&&d>=23||m===1&&d<=3,l=crowd(p,win).l,off=p.a&&!A.allYear(p)&&!A.inSeason(p,m);return xmas&&l>1?1.6:off&&l<3?.75:[.85,1,1.2,1.4][l]}
function cost(p,o,win,x={}){let k=1;const M=Object.assign(me(),x),n=Math.max(1,M.who),d=Math.max(1,x.days||win&&win.len||2),nights=x.nights!=null?x.nights:d-1,far=A.road(o,p)*2+(M.by==='bus'?0:18*d),R=[],cars=Math.ceil(n/(M.by==='bike'?2:4));
  const fly=A.drive(o,p)>14;if(fly){R.push(['Flights or trains',4500*n,13000*n]);R.push(['Getting around there',1200*d*cars,2600*d*cars])}
  else if(M.by==='car')R.push(['Fuel and tolls',far*(RATE.petrol/17)*cars,far*(RATE.petrol/13+1.3)*cars]);else if(M.by==='bike')R.push(['Fuel',far*(RATE.petrol/45)*cars,far*(RATE.petrol/32)*cars]);
  else if(M.by==='cab'){const k=Math.max(far,RATE.min*d);R.push(['Cab and driver',(k*RATE.cab[0]+RATE.driver*d)*cars,(k*RATE.cab[1]*1.08+RATE.driver*d+k*.9)*cars])}
  else{R.push(['Buses there and back',far*RATE.bus[0]*n,far*RATE.bus[1]*n]);R.push(['Autos and local rides',300*d,800*d])}
  if(nights>0){const q=RATE.room[M.night]||RATE.room.mid,rooms=Math.ceil(n/2);k=roomRate(p,win);R.push([`${rooms>1?rooms+' rooms':'Room'}, ${nights} night${nights>1?'s':''}`,q[0]*k*nights*rooms,q[1]*k*nights*rooms])}
  const f=RATE.food[M.night]||RATE.food.mid;R.push(['Food',f[0]*n*d,f[1]*n*d],FEE.has(p.key)&&p.room==='india'?[FEE.get(p.key)?`Ticket at ₹${FEE.get(p.key)} each, and guides`:'Free to enter. Guides and extras',FEE.get(p.key)*n+(d-1)*RATE.see[0]*n,FEE.get(p.key)*n+RATE.see[1]*n*d]:['Tickets and guides',RATE.see[0]*n*d,RATE.see[1]*n*d]);
  const lo=r100(R.reduce((t,r)=>t+r[1],0)),hi=r100(R.reduce((t,r)=>t+r[2],0));return{lo,hi,mid:r500((lo+hi)/2),rows:R.map(r=>[r[0],r100(r[1]),r100(r[2])]),n,by:fly?'flight or train':BY[M.by],days:d,nights,fly,rate:k}}
const r500=n=>n<3000?r100(n):Math.round(n/500)*500,rs=n=>'₹'+Math.round(n).toLocaleString('en-IN'),money=c=>`${rs(c.lo)} to ${c.hi.toLocaleString('en-IN')}`;

/* ---------- choosing ---------- */
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0},nudge=(seed,p)=>hash(seed+p.key)%1000/1000;
const reach=(win,K)=>{const n=win.len,k=K.far;return n<=1?{min:.35,ideal:1.6*Math.min(1.2,k),max:2.8*Math.min(1.25,k)}:n===2?{min:1.2,ideal:2.8*k,max:4.7*k}:n===3?{min:1.4,ideal:4*k,max:6.2*k}:{min:1.8,ideal:5.6*k,max:8.6*k}};
const SNOOZE={later:42,far:120,crowd:120,kind:99999,been:99999},barred=(p,K,now=Date.now())=>{const r=K.no.get('india:'+p.key);return!!r&&now-r.at<(SNOOZE[r.y]||42)*DAY};
/* what earlier weeks showed, fading over a couple of months, so the same few places do not keep coming back */
function before(week){const m=new Map(),t=A.dOf(week).getTime();for(const r of ADV.rows('picks')){const w=(t-A.dOf(r.id).getTime())/(7*DAY);if(w<.5||w>60)continue;(r.l||[]).forEach((k,i)=>m.set(k,(m.get(k)||0)+(i===0?2.4:1.1)*Math.exp(-w/8)))}return m}
/* a weekend is a trip to an area, not to one gate: where you were lately, and what led lately, counts for everything around it */
function lately(week,L,K){const t=A.dOf(week).getTime(),R=[],by=new Map(L.map(p=>[p.key,p]));for(const r of ADV.rows('picks')){const w=(t-A.dOf(r.id).getTime())/(7*DAY),p=by.get((r.l||[])[0]);if(p&&w>=.5&&w<40)R.push([p,w<3.5?3.4:2*Math.exp(-w/6)])}
  for(const v of K.visits)if(v.lat!=null&&v.date&&v.date.length>9){const w=(t-A.dOf(v.date.slice(0,10)).getTime())/(7*DAY);if(w>0&&w<60)R.push([v,1.7*Math.exp(-w/14)])}
  return p=>{let s=0;for(const[q,a]of R)if(Math.abs(q.lat-p.lat)<.45&&A.km(q,p)<38)s+=a;return Math.min(3.4,s)}}
/* worth the trip in itself, or something you see because you are there anyway */
const worth=p=>{const h=A.STAY[p.time]||(/day|night/i.test(p.time||'')?7:2);return(h>=4?.35:h>=2?.1:h<=1?-.4:0)-(/Museum|Memorial|Market|Church|Zoo|Monument|Lighthouse|Planetarium|Stadium/.test(p.cat)&&p.tier!=='icon'?.45:/Museum|Memorial|Market|Zoo/.test(p.cat)?.3:0)}
/* one long list, scored; then a short one that does not say the same thing six times.
   x: {n how many, only: a filter, mood: extra points for a place, any: past season is fine, seed, live: false to leave the forecast out, stay: places to keep first} */
async function decide(o,win,x={}){const[L,K,F,E]=await Promise.all([A.india(),know(),A.photoKeys().catch(()=>({})),A.shows().catch(()=>null)]),R=x.reach||reach(win,K),m=win.s.getMonth()+1,nx=m%12+1,week=A.ymd(win.s),seed=x.seed||week,old=x.past===false?new Map():before(week),near=x.past===false?()=>0:lately(week,L,K),hush=(K.m.quiet?K.m.quiet.v:0)-(K.m.famous?K.m.famous.v*.5:0)+(x.hush||0);
  /* how surprising to be (0 to 2), and how far the year's money has run down (0 to 1) */
  const NE=needs();const wild=me().wild==null?1:[.25,1,2.2][me().wild]||1,tight=window.MATE?MATE.tight():0;const last=K.visits.filter(v=>v.date&&v.date.length>9).sort((a,b)=>a.date<b.date?1:-1)[0],lastK=last?traits(L.find(p=>(last.rooms||[]).some(r=>r.id==='india'&&r.key===p.key))||last).k:[];
  const free=p=>p.checked&&(x.again||!K.been.has(A.nameOf(p))&&!K.beenId.has('india:'+p.key))&&!barred(p,K,x.now)&&!/viewpoints/.test(p.time)&&(!x.only||x.only(p))&&!(NE.length&&ease(p,NE)<-9),span=R.max/2;
  const score=(p,h)=>{const T=taste(p,K),want=K.want.has('india:'+p.key),c=crowd(p,win),seas=A.inSeason(p,m)&&!A.allYear(p),on=E?A.onAt(E,p,win):null;
    return{T,want,c,on,s:(on?on.rare?1.3:.6:0)+{icon:1.7,top:1.05,gem:-.15+Math.max(0,hush)*.9}[p.tier]+(F[p.key]?.35:0)+T*2.8+(want?1.05:0)-Math.abs(h-R.ideal)*(x.near?.75:.36)+(seas?A.inSeason(p,nx)?.18:.5:0)-c.l*(.16+.4*Math.max(0,hush))-Math.max(Math.min(2.7,old.get(p.key)||0),near(p))+(win.len>1?worth(p):0)+nudge(seed,p)*(.45+.5*(1-sure(p,K)))*wild+(wild>1?(1-sure(p,K))*.5-T*.7:wild<1?T*.7:0)-tight*Math.min(2,h*.28)-(lastK.length&&traits(p).k.some(k=>lastK.includes(k))?.3:0)+(x.mood?x.mood(p,h):0)+(NE.length?ease(p,NE):0)}};
  const first=ok=>L.filter(p=>ok(p)&&Math.abs(p.lat-o.lat)<span+1&&Math.abs(p.lng-o.lng)<span+1.2).map(p=>({p,h:A.drive(o,p)})).filter(y=>y.h>=R.min&&y.h<=R.max*1.2).map(y=>Object.assign(y,score(y.p,y.h))).sort((a,b)=>b.s-a.s);
  const gather=async ok=>{let C=first(ok).slice(0,90);if(x.live!==false&&await A.within2(A.roads(o,C.map(y=>y.p)),x.quick?1500:2600,false))C.forEach(y=>{y.h=A.drive(o,y.p);Object.assign(y,score(y.p,y.h))});C=C.filter(y=>y.h>=R.min&&y.h<=R.max).sort((a,b)=>b.s-a.s).slice(0,60);
    for(const y of C){y.also=around(L,y.p,K,q=>ok(q),win.len>2?58:35);if(win.len>2)y.s+=Math.min(6,y.also.length)*.13-(y.also.length<3?.7:0);y.s+=y.also.slice(0,3).reduce((t,q)=>t+(q.tier==='icon'?.2:.12)*(1+taste(q,K)),0)}
    return C.filter(y=>y.want||x.lone||win.len<=1||y.also.length>1).sort((a,b)=>b.s-a.s)};
  const inS=p=>free(p)&&(x.any||A.inSeason(p,m));let C=await gather(inS);
  /* in the rains little is at its best: fill up with places that are open but past their season, and say so */
  if(C.length<(x.n||6)&&!x.any){const more=(await gather(free)).filter(y=>!C.some(z=>z.p===y.p));more.forEach(y=>{y.off=!A.inSeason(y.p,m);y.s-=2.4});C=C.concat(more)}
  if(x.live!==false){const top=C.slice(0,24),wx=await A.within2(A.forecasts(top.map(y=>y.p),win),x.quick?1700:3200,[]);top.forEach((y,i)=>{y.wx=wx[i];if(y.wx)y.s-=y.wx.bad*1.1});C.sort((a,b)=>b.s-a.s)}
  const N=x.n||6,out=[],far=y=>!out.some(z=>A.km(z.p,y.p)<(x.gap??45));
  while(out.length<N){let b=null,bv=-99;for(const y of C){if(out.includes(y)||!far(y)||!out.length&&y.p.tier==='gem'&&!y.want&&hush<.25&&!x.only)continue;const v=y.s-(out.length?.95*Math.max(...out.map(z=>alike(z.p,y.p))):0);if(v>bv){bv=v;b=y}}if(!b)break;out.push(b);
    /* the fourth is on purpose something you have not shown an opinion on yet: that is how it learns, and how you find a new favourite */
    if(out.length===3&&!x.only&&N>4){const f=new Set(out.flatMap(z=>traits(z.p).f)),q=C.filter(y=>!out.includes(y)&&far(y)&&y.p.tier!=='gem'&&!y.want&&sure(y.p,K)<.3&&taste(y.p,K)>-.12&&!traits(y.p).f.some(t=>f.has(t)))[0];if(q){q.fresh=K.n>5;out.push(q)}}}
  await Promise.all(out.map(async y=>{y.why=reasons(y,K,win);if(x.live!==false)y.line=await A.why(y.p).catch(()=>'')}));return out}
const around=(L,p,K,ok,r=35)=>L.filter(q=>q!==p&&q.tier!=='gem'&&Math.abs(q.lat-p.lat)<r/70&&Math.abs(q.lng-p.lng)<r/70&&ok(q)&&A.km(q,p)<=r).map(q=>({q,s:TIER[q.tier]*.6+taste(q,K)*1.4-A.km(q,p)*.025})).sort((a,b)=>b.s-a.s).slice(0,r>35?10:6).map(y=>y.q);

/* ---------- saying why, from the same numbers that chose it ---------- */
const kinds=(p,K)=>traits(p).k.map(k=>[k,K.m[k]]).filter(x=>x[1]).sort((a,b)=>b[1].v-a[1].v);
function reasons(y,K,win){const p=y.p,R=[],m=win.s.getMonth()+1,l=like(p,K),k=kinds(p,K)[0],until=()=>{const b=A.best(p);return/ to (\w+)$/.test(b)?/ to (\w+)$/.exec(b)[1]:''};
  if(y.on)R.push([y.on.rare?2.4:1.35,y.on.t]);
  if(y.want)R.push([1.2,'It is on your list']);
  if(l&&l.how!=='saved')R.push([1.5*l.y,`It is like ${short(l.p)}, ${/star/.test(l.how)?'which you gave '+l.how:/alive/.test(l.how)?'where you felt '+l.how:'which you liked'}`]);
  if(k&&k[1].v>.22){const e=k[1].ev.filter(e=>e.y>0),st=e.filter(e=>/star/.test(e.how)),sv=e.filter(e=>e.how==='saved');R.push([k[1].v*1.3-(l&&l.how!=='saved'?.7:0),k[1].own?`You asked for more ${KIND[k[0]][1]}`:st.length>1?`You rate ${KIND[k[0]][1]} above most things`:sv.length>2?`You have saved ${sv.length} ${KIND[k[0]][1]}`:`You lean towards ${KIND[k[0]][1]}`])}
  if(y.fresh)R.push([2,`Something different: you have not tried ${traits(p).k[0]?KIND[traits(p).k[0]][1]:'one like it'} yet`]);
  if(!y.off&&A.inSeason(p,m)&&!A.allYear(p)){const u=until();if(u)R.push([A.inSeason(p,m%12+1)?.55:1.15,A.inSeason(p,m%12+1)?`At its best until ${u}`:`This is the last month of its season`])}
  if(y.c.l===0)R.push([.62+(K.m.quiet?K.m.quiet.v:0),win.len>2?'It should stay quiet, even on a long weekend':'It should be quiet']);
  if(y.h<=2.2&&win.len<=2)R.push([.5,'It is an easy drive']);
  if(y.also&&y.also.length>2)R.push([.42,`${short(y.also[0])} and ${y.also.length-1} more good places are close by`]);
  if(K.m.quiet&&K.m.quiet.v>.3&&p.tier==='gem')R.push([.9,'You like the lesser-known ones']);
  if(!R.length)R.push([0,p.tier==='icon'?'It is one of the best-known places within reach':'It is one of the better places within reach']);
  return R.sort((a,b)=>b[0]-a[0]).slice(0,4).map(r=>r[1])}
const short=p=>p.name.replace(/\s*\(.*?\)/g,'');

/* the days that are really left: once the morning has gone, that day has gone too */
function left(w,now=new Date()){if(w.len>1&&A.ymd(w.s)===A.ymd(now)&&now.getHours()>=9)return Object.assign({},w,{s:A.add(w.s,1),len:w.len-1,whole:w.len});return w}

/* ---------- the week: decided once, then left alone unless you or the weather change it ---------- */
async function week(o,win){const E=await A.shows().catch(()=>null);const now=A.weekend();if(A.ymd(win.e)!==A.ymd(now.e))return decide(o,win);
  const id=A.ymd(win.e),K=await know(),was=ADV.one('picks/'+id),L=await A.india(),sig=K.n+Object.keys(one('mind/tune')).length*2+(K.far*10|0)*3;let keep=[];
  if(was&&was.o===o.name&&(was.n||win.len)===win.len&&Math.abs((was.k||0)-sig)<4)keep=(was.l||[]).map(k=>L.find(p=>p.key===k)).filter(p=>p&&p.checked&&!K.been.has(A.nameOf(p))&&!K.beenId.has('india:'+p.key)&&!barred(p,K)&&ease(p,needs())>-9);
  let P;if(keep.length>=6||keep.length&&keep.length===(was.l||[]).length){const m=win.s.getMonth()+1;await A.within2(A.roads(o,keep),2000,false);const wx=await A.within2(A.forecasts(keep,win),3200,[]);P=keep.map((p,i)=>{const y={p,h:A.drive(o,p),want:K.want.has('india:'+p.key),c:crowd(p,win),wx:wx[i],off:!A.inSeason(p,m),fresh:(was.f||'')===p.key,on:E?A.onAt(E,p,win):null};y.also=around(L,p,K,q=>q.checked&&A.inSeason(q,m)&&!K.beenId.has('india:'+q.key),win.len>2?58:35);y.why=reasons(y,K,win);return y});
    if(P[0].wx&&P[0].wx.bad>=3){const i=P.findIndex(y=>!y.wx||y.wx.bad<2);if(i>0){P.unshift(...P.splice(i,1))}}}
  else{const N=await decide(o,win,{only:keep.length?p=>!keep.includes(p):null,n:keep.length?8:6});if(keep.length){const wx=await A.within2(A.forecasts(keep,win),3200,[]),m=win.s.getMonth()+1;P=keep.map((p,i)=>{const y={p,h:A.drive(o,p),want:K.want.has('india:'+p.key),c:crowd(p,win),wx:wx[i],off:!A.inSeason(p,m),on:E?A.onAt(E,p,win):null};y.also=around(L,p,K,q=>q.checked&&A.inSeason(q,m),win.len>2?58:35);y.why=reasons(y,K,win);return y}).concat(N.filter(y=>keep.every(q=>A.km(q,y.p)>30)).slice(0,6-keep.length))}else P=N}
  await Promise.all(P.map(async y=>{if(y.line==null)y.line=await A.why(y.p).catch(()=>'')}));const l=P.map(y=>y.p.key);if(l.length&&(!was||JSON.stringify(was.l)!==JSON.stringify(l)||was.o!==o.name||was.n!==win.len))ADV.put('picks/'+id,{l,o:o.name,n:win.len,k:sig,f:(P.find(y=>y.fresh)||{p:{key:''}}).p.key});return P}

/* ---------- a plan for the days: when to leave, what to see in what light, and when to start back ----------
   A day with nothing left to see is not padded out: the plan ends sooner, and says so. */
const HILL=/Viewpoint|Hill|Peak|Trek|Hike|Beach|Lake|Fort/,SUNSET=/Viewpoint|Hill|Beach|Lake|Dam/,r10=t=>Math.round(t*6)/6;
function plan(y,win,o){const p=y.p,h=y.h,sat=win.s,max=h<=2.4&&win.len<=2||win.len===1?1:Math.min(win.len,4),stay=q=>clamp(A.STAY[q.time]||2,.5,5),D=[],[rise,set]=A.sunAt(p,sat),dawn=max===1&&HILL.test(p.cat)&&h<=2.2;
  const leave=r10(dawn?rise-h-(/Trek|Hike/.test(p.cat)?.9:.35):h>4.6?5.5:h>3?6:max===1?6.75:6.5),also=(y.also||[]).filter(q=>!/viewpoints/.test(q.time)).slice(),need=Math.min(max,1+Math.ceil(Math.max(0,also.slice(0,9).reduce((t,q)=>t+stay(q)+.6,0)-3)/6.5)),n=Math.max(1,max>1&&h>2.4?Math.max(2,need):need);let t=leave,here=o;
  const sunset=n>1&&!SUNSET.test(p.cat)?also.find(q=>SUNSET.test(q.cat)&&A.km(q,p)<=30):null;if(sunset)also.splice(also.indexOf(sunset),1);
  const eat=a=>{if(!a.lunch&&t>=12.4&&t<15.5){a.lunch=1;a.push([r10(t),'Lunch',null]);t+=.9}},go=(q,a)=>{a.push([r10(t),q.name,q]);t+=stay(q);here=q};
  /* the nearest good one each time, so the day does not criss-cross */
  const near=()=>{let b=-1,bs=1e9;also.forEach((q,i)=>{const s=A.km(here,q)+i*3.5;if(s<bs){bs=s;b=i}});return b};
  for(let i=0;i<n;i++){const a=[];if(i){t=8;here=p}else{a.push([leave,o.live?'Leave':`Leave ${o.name}`,null]);t+=h+(h>3.2?.75:h>1.8&&!dawn?.4:0);eat(a);go(p,a)}
    const last=i===n-1,end=last?Math.max(20.4-h-(h>3.2?.6:0),12):i===0&&sunset?set-1.6:set-.1;
    while(also.length&&a.filter(x=>x[2]).length<4){eat(a);const k=near(),q=also[k],mv=Math.max(.25,A.km(here,q)*1.3/36);if(t+mv+stay(q)>end+.01)break;also.splice(k,1);t+=mv;go(q,a)}
    if(i===0&&sunset){eat(a);t=Math.max(t+.3,set-1);a.push([r10(t),`${sunset.name}, for the last light`,sunset]);here=sunset;t=set+.4}
    if(last){eat(a);t=Math.max(t+.15,i?9.5:t);a.push([r10(t),`Start back, home by about ${A.clock(r10(t+h+(h>3.2?.6:0)))}`,null])}else a.push([r10(Math.max(t+.4,19)),`Sleep near ${short(here===p||A.km(here,p)<25?p:here)}`,null]);
    D.push({d:A.add(sat,i),a})}
  return{days:D,leave,n,friday:h>5&&win.len===2,home:t+h+(h>3.2?.6:0),spare:n<win.len&&win.len>1?win.len-n:0}}

/* ---------- getting out: how often you go, against how often you said you want to ---------- */
async function rhythm(now=new Date()){const K=await know(),t0=A.day0(now),D=new Set();for(const v of K.visits)if(v.date&&/^\d{4}-\d\d-\d\d/.test(v.date))D.add(v.date.slice(0,10));for(const r of K.outs)if(r.st==='went')D.add(r.id);
  const L=[...D].map(d=>A.dOf(d)).filter(d=>d<=t0).sort((a,b)=>b-a),mon=x=>{const d=A.add(x,-((x.getDay()+6)%7));return A.ymd(d)},W=new Set(L.map(mon)),w=[];for(let i=11;i>=0;i--)w.push(W.has(mon(A.add(t0,-7*i))));
  const trips=[...W].length,mth=[...new Set(L.filter(d=>d.getMonth()===t0.getMonth()&&d.getFullYear()===t0.getFullYear()).map(mon))].length;return{w,n:w.filter(Boolean).length,month:mth,goal:K.me.much,since:L[0]?Math.round((t0-L[0])/DAY):null,trips,any:L.length}}
/* what you said yes to: the one ahead or under way, and the one that is over and not yet talked about */
const outs=()=>ADV.rows('outs').filter(r=>r.st==='go').sort((a,b)=>a.id<b.id?-1:1);
const going=(now=new Date())=>outs().find(r=>r.e>=A.ymd(now)&&!(r.e===A.ymd(now)&&now.getHours()>=19))||null;
const over=(now=new Date())=>outs().filter(r=>(r.e<A.ymd(now)||r.e===A.ymd(now)&&now.getHours()>=19)&&(now-A.dOf(r.e))<24*DAY).pop()||null;
function go(y,win,trip){ADV.put('outs/'+A.ymd(win.s),{st:'go',r:'india',k:y.p.key,n:y.p.name,a:y.p.area,e:A.ymd(win.e),h:Math.round(y.h*10)/10,t:trip||'',at:Date.now()});stale()}
const say=(id,v)=>{const r=ADV.one('outs/'+id);if(r){ADV.put('outs/'+id,Object.assign({},r,v,{at:Date.now()}));stale()}},drop=id=>{ADV.put('outs/'+id,null);stale()};

/* ---------- the next six months: one good reason to go in each, built round the long weekends ---------- */
async function ahead(o,now=new Date()){const K=await know(),L=await A.india(),E=await A.shows().catch(()=>null),wk=ADV.one('picks/'+A.ymd(A.weekend(now).e)),used=L.filter(p=>p.key===((wk||{}).l||[])[0]||K.outs.some(r=>r.st==='go'&&r.k===p.key)),out=[],G=going(now),W0=A.weekend(now);
  for(let i=0;i<8&&out.length<6;i++){const first=new Date(now.getFullYear(),now.getMonth()+i,1),end=new Date(now.getFullYear(),now.getMonth()+i+1,0),from=i?first:A.add(W0.e,1);let best=null;
    for(let d=from,g=0;d<=end&&g<9;g++){const w=A.weekend(d),b=A.nextBreak(A.add(d,-1));for(const x of[w,b])if(x&&x.s>=from&&x.s<=end&&(!best||x.len>best.len))best=x;d=A.add(w.e,1)}
    if(!best)continue;const m=best.s.getMonth()+1,long=best.len>=4,big=new Set(used.flatMap(p=>traits(p).f));
    const x={n:1,live:false,past:false,seed:'ahead'+A.ymd(best.s),only:p=>!used.some(q=>A.km(p,q)<70),mood:p=>-(traits(p).f.some(f=>big.has(f))?.55:0)+(A.allYear(p)?-.35:.35)};
    let r=(await decide(o,best,x))[0];
    /* four days or more is enough to fly somewhere, so the far places compete too */
    if(long){const far=L.filter(p=>p.checked&&p.tier==='icon'&&A.inSeason(p,m)&&!A.allYear(p)&&A.km(o,p)>600&&!K.beenId.has('india:'+p.key)&&!barred(p,K)&&!used.some(q=>A.km(p,q)<200)).map(p=>({p,on:E?A.onAt(E,p,best):null,s:taste(p,K)*2.3+(K.want.has('india:'+p.key)?1.2:0)+(z=>z?z.rare?1.6:.8:0)(E?A.onAt(E,p,best):null)+nudge('fly'+m,p)*.7+(big.size&&traits(p).f.some(f=>big.has(f))?-.4:0)})).sort((a,b)=>b.s-a.s)[0];if(far&&(!r||far.s>r.T*2.3+.35)){const y={p:far.p,h:A.drive(o,far.p),want:K.want.has('india:'+far.p.key),c:crowd(far.p,best),fly:1,on:far.on};y.also=around(L,far.p,K,q=>q.checked&&A.inSeason(q,m),58);y.why=reasons(y,K,best);r=y}}
    if(r){used.push(r.p);out.push({win:best,y:r,name:(best.names||[])[0]||''})}}
  return out}

window.MIND={climb,ease,needs,KIND,FAMILY,MANNER,NO,BY,RATE,traits,alike,base,know,taste,sure,like,crowd,cost,money,rs,reach,left,decide,week,reasons,plan,rhythm,going,over,go,say,drop,ahead,me,setMe,answered,no,unno,barred,tune,test,stale,idOf,short,around,kinds};
ADV.on(stale);SHARE.on(stale);
})();
