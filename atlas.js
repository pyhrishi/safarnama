/* What Safarnama knows, read from the atlases themselves. Nothing here writes to them.
   Places come from each atlas's own published files; saves come from each room's own store on this phone.
   Drive times come from real roads once they have been looked up (roads, below), and until then are straight line x 1.3 at 48 km/h. */
(function(){
'use strict';
const S=window.SAFAR;
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'],MO=MON.map(m=>m.slice(0,3));
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const km=(a,b)=>{const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(x)))};
/* real roads, once they have been looked up: kilometres and hours from a city to a place. Anything else is the straight-line estimate */
const RKEY='safarnama:roads',spotK=p=>p.lat.toFixed(3)+','+p.lng.toFixed(3),fromK=p=>p.lat.toFixed(2)+','+p.lng.toFixed(2);let RD=S.read(RKEY,{});
const real=(a,b)=>{const o=a&&a.lat!=null&&b&&b.lat!=null&&RD[fromK(a)];return o&&o.r[spotK(b)]||null};
const road=(a,b)=>{const r=real(a,b);return r?r[0]:Math.round(km(a,b)*1.3)},drive=(a,b)=>{const r=real(a,b);return r?r[1]:km(a,b)*1.3/48};
/* asks OSRM (OpenStreetMap's roads, no key) for up to 90 places at once. It assumes an empty road, so half as long again is added for traffic, towns and stops,
   which is about what the drives out of Bengaluru really take. True when something new was learned */
/* a service that has just failed is left alone for a minute, so nobody waits for it twice */
const down={};const isDown=k=>Date.now()-(down[k]||0)<6e4;
async function roads(o,places){if(isDown('road'))return false;const need=places.filter(p=>p.lat!=null&&!real(o,p)&&km(o,p)<900).slice(0,90);if(!need.length||!navigator.onLine)return false;
  const c=new AbortController(),t=setTimeout(()=>c.abort(),4500);try{const dp=o.live||o.soft?2:5,at=[o,...need].map((p,i)=>(+p.lng).toFixed(i?5:dp)+','+(+p.lat).toFixed(i?5:dp)).join(';')/* where you are standing is rounded to about a kilometre before it leaves the phone */,r=await fetch(`https://router.project-osrm.org/table/v1/driving/${at}?sources=0&annotations=duration,distance`,{signal:c.signal});if(!r.ok)return false;const j=await r.json(),T=j.durations&&j.durations[0],K=j.distances&&j.distances[0];if(!T||!K)return false;
    const k=fromK(o),old=RD[k]&&Date.now()-RD[k].t<9e9?RD[k]:{t:Date.now(),r:{}};let n=0;need.forEach((p,i)=>{const h=T[i+1],d=K[i+1];if(!(h>0)||!(d>0)||d/1000>km(o,p)*4+30)return;old.r[spotK(p)]=[Math.round(d/1000),Math.round(h/3600*1.5*20)/20];n++});
    RD=Object.assign({},RD,{[k]:old});for(const x of Object.keys(RD).sort((a,b)=>RD[b].t-RD[a].t).slice(4))if(x!==k)delete RD[x];S.write(RKEY,RD);return n>0}catch(e){down.road=Date.now();return false}finally{clearTimeout(t)}}
const hm=h=>{let m=Math.max(5,Math.round(h*12)*5);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const clock=h=>{let H=Math.floor(h),m=Math.round((h-H)*60);if(m===60){H++;m=0}H=(H+24)%24;if(window.PREFS&&PREFS.get('h24'))return`${H}:${String(m).padStart(2,'0')}`;return`${H%12||12}:${String(m).padStart(2,'0')} ${H>=12?'pm':'am'}`};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day0=(d=new Date())=>new Date(d.getFullYear(),d.getMonth(),d.getDate()),add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),dOf=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);return r.json()};
const once=f=>{let p;return()=>p||(p=f().catch(e=>{p=null;throw e}))};

/* ---------- where distances start ---------- */
const CITIES=[['Bengaluru',12.9716,77.5946],['Mumbai',19.076,72.8777],['Delhi',28.6139,77.209],['Chennai',13.0827,80.2707],['Hyderabad',17.385,78.4867],['Kolkata',22.5726,88.3639],['Pune',18.5204,73.8567],['Ahmedabad',23.0225,72.5714],['Jaipur',26.9124,75.7873],['Lucknow',26.8467,80.9462],['Kochi',9.9312,76.2673],['Chandigarh',30.7333,76.7794],['Bhubaneswar',20.2961,85.8245],['Guwahati',26.1445,91.7362],['Visakhapatnam',17.6868,83.2185],['Indore',22.7196,75.8577],['Bhopal',23.2599,77.4126],['Patna',25.5941,85.1376],['Nagpur',21.1458,79.0882],['Thiruvananthapuram',8.5241,76.9366],['Coimbatore',11.0168,76.9558],['Mysuru',12.2958,76.6394],['Panaji',15.4909,73.8278],['Dehradun',30.3165,78.0322],['Srinagar',34.0837,74.7973],['Shillong',25.5788,91.8933],['Raipur',21.2514,81.6296],['Ranchi',23.3441,85.3096],['Madurai',9.9252,78.1198],['Vijayawada',16.5062,80.648],['Tirupati',13.6288,79.4192],['Mangaluru',12.9141,74.856],['Varanasi',25.3176,82.9739],['Dibrugarh',27.4728,94.912],['Itanagar',27.0844,93.6053]].map(c=>({name:c[0],lat:c[1],lng:c[2]}));
let here=null;
function home(){
  const own=S.read('safarnama:home',null);if(own&&own.lat!=null)return own;
  const ind=S.read('ita-v2',{}).home;if(ind&&ind.lat!=null)return cityAt(ind);
  return cityBy((S.read('atlas10k-x',{}).home||[])[0])||CITIES[0]}
/* the atlases do not all spell a city the same way */
const cityBy=n=>CITIES.find(c=>c.name===n)||(/^(Goa|Panaji)/.test(n||'')?CITIES.find(c=>c.name==='Panaji'):null)||null,cityAt=o=>cityBy(o.name)||CITIES.find(c=>km(c,o)<12)||{name:o.name,lat:o.lat,lng:o.lng};
/* another place your trips can start from, such as your parents' town. It changes distances here and nothing in the atlases */
let alt=S.read('safarnama:alt',null);const setAlt=h=>{alt=h;S.write('safarnama:alt',h)};
/* soft: a place of your own, such as your parents' house. Like the spot you stand on, it is rounded to about a kilometre before it is sent anywhere */
const from=()=>here||(alt?Object.assign({soft:1},alt):null)||home();
const setHome=c=>{S.write('safarnama:home',c);S.write('safarnama:here',false);here=null;setAlt(null)};
function locate(){return new Promise((ok,no)=>{if(!navigator.geolocation)return no(new Error('none'));
  navigator.geolocation.getCurrentPosition(p=>{setAlt(null);here={name:'where you are',lat:p.coords.latitude,lng:p.coords.longitude,live:true};S.write('safarnama:here',true);ok(here)},no,{enableHighAccuracy:false,timeout:12000,maximumAge:6e5})})}

/* ---------- places ---------- */
const TIER={icon:3,top:2,gem:1.4};
const inMonths=(m,a,b)=>a<=b?m>=a&&m<=b:m>=a||m<=b;
/* the best-known places the India atlas had no article for, checked by hand for Safarnama, and places that are shut for now */
const checks=once(()=>get('checked.json').catch(()=>({p:{},hold:[]})));
const holdOn=(ck,n,lat,lng)=>ck.hold.find(h=>lat>h.at[0]&&lat<h.at[1]&&lng>h.at[2]&&lng<h.at[3]&&new RegExp(h.r).test(n))||null;
const india=once(async()=>{
  const[ix,un,st,ck]=await Promise.all([get('/india-travel-atlas/data/index.json'),get('/india-travel-atlas/data/facts/_unverified.json').catch(()=>[]),get('/india-travel-atlas/data/states.json'),checks()]);
  /* never suggest: Hasanamba opens for about two weeks around Deepavali, though the India atlas lists it from October to April */
  const bad=new Set((Array.isArray(un)?un:[]).map(u=>u&&u.k).filter(k=>!ck.p[k]||ck.p[k].hold).concat('karnataka:325')),name={};st.forEach(s=>name[s.slug]=s.name);const L=[],ok=new Set(ADV.rows('okp').map(r=>r.id)),shut=k=>k==='karnataka:325'||!!(ck.p[k]&&ck.p[k].hold);
  /* take only what is the right shape: a record that is not a list with a name and a position is left out, not trusted */
  const good=p=>Array.isArray(p)&&typeof p[1]==='string'&&p[1].length>0&&p[1].length<200&&(p[5]==null||isFinite(p[5])&&Math.abs(p[5])<=90&&isFinite(p[6])&&Math.abs(p[6])<=180)&&[2,3,4,7].every(i=>p[i]==null||typeof p[i]==='string');
  for(const s in ix)for(const p of(ix[s]&&Array.isArray(ix[s].p)?ix[s].p:[]).filter(good))L.push({room:'india',key:s+':'+p[0],slug:s,name:p[1],area:p[2]+', '+(name[s]||s),state:name[s]||s,cat:p[3],g:p[4],lat:p[5],lng:p[6],tier:p[7],a:p[8],b:p[9],time:p[10],tags:p[11],held:shut(s+':'+p[0])||!!holdOn(ck,p[1],p[5],p[6]),checked:(!bad.has(s+':'+p[0])||ok.has(s+':'+p[0])&&!shut(s+':'+p[0]))&&!holdOn(ck,p[1],p[5],p[6]),link:'#'+s+'-'+p[0]});
  return L});
const photos=once(()=>get('/india-travel-atlas/data/photos.json'));
const swaps=once(()=>get('swap.json').catch(()=>({p:{},wet:{}})));
const credits=once(()=>get('/india-travel-atlas/data/photo-credits.json'));
/* Wikimedia serves only certain widths */
const wide=(u,w)=>{const s=[120,250,330,500,960,1280].find(x=>x>=w)||1280;if(u.includes('/thumb/'))return u.replace('//thumb.wikimedia.org/','//upload.wikimedia.org/').split('?')[0].replace(/\/\d+px-([^/]+)$/,`/${s}px-$1`);
  const m=/^(https:\/\/[a-z]+\.wikimedia\.org\/wikipedia\/[a-z-]+)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+\.(?:jpe?g|png|webp))$/i.exec(u);return m?`${m[1]}/thumb/${m[2]}/${m[3]}/${s}px-${m[3]}`:u};
/* the mountains in full: heights, days, difficulty, photos */
const mountains=once(async()=>{const[d,ck]=await Promise.all([get('/summit-atlas/data/summits-data.json'),checks()]),L=[];
  for(const p of d.peaks)L.push({room:'peaks',key:'p'+hash(p.n+'|'+p.lat.toFixed(2)).toString(36),name:p.n,area:p.c,range:p.r,cat:'Peak',lat:p.lat,lng:p.lon,high:p.e,line:p.d,text:p.x||'',wiki:p.w,pid:p.ph?p.pid:0,file:p.pf||p.pimg||'',top:p.t,link:'#go='+encodeURIComponent(p.n+'@'+p.lat+','+p.lon)});
  for(const t of d.treks){const e=t.pts[t.pts.length-1];L.push({room:'peaks',key:'t'+hash(t.n).toString(36),name:t.n,area:t.c,range:t.r,cat:'Trek',lat:e[0],lng:e[1],high:t.e,days:t.days,walk:t.km,hard:t.dif,mo:mask(t.m),shut:!!holdOn(ck,t.n,e[0],e[1]),line:t.d,text:t.x||'',wiki:t.w,pid:t.ph?t.pid:0,file:t.pf||t.pimg||'',top:t.t,link:'#go='+encodeURIComponent(t.n+'@'+e[0]+','+e[1])})}
  return L});
const mountain=async p=>{const L=await mountains().catch(()=>[]);return L.find(x=>x.key===p.key)||L.find(x=>x.name===p.name&&km(x,p)<20)||null};
/* places the World atlas names are looked up on Wikipedia, fifty at a time, and only believed when the article is about the same spot */
const W={};let wq=new Map(),wt=0;try{Object.assign(W,JSON.parse(localStorage.getItem('safarnama:wiki')||'{}'))}catch(e){}
function wiki(p){const k=p.key;if(W[k])return Promise.resolve(W[k]);if(!navigator.onLine)return Promise.resolve(null);
  return new Promise(ok=>{const o=wq.get(k)||{p,w:[]};o.w.push(ok);wq.set(k,o);clearTimeout(wt);wt=setTimeout(ask,60)})}
async function ask(){const Q=[...wq.values()];wq=new Map();for(let i=0;i<Q.length;i+=20){const part=Q.slice(i,i+20);let j=null;
    try{j=await fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|coordinates|extracts&exintro=1&explaintext=1&exlimit=20&colimit=max&piprop=thumbnail&pilimit=50&pithumbsize=960&titles='+encodeURIComponent(part.map(q=>q.p.wiki||q.p.name).join('|'))).then(r=>r.json())}catch(e){}
    const P=j&&j.query?Object.values(j.query.pages||{}):[],to={};for(const x of[...(j&&j.query&&j.query.normalized||[]),...(j&&j.query&&j.query.redirects||[])])to[x.from]=x.to;
    for(const q of part){let t=q.p.wiki||q.p.name,n=0;while(to[t]&&n++<4)t=to[t];const x=P.find(y=>y.title===t),c=x&&x.coordinates&&x.coordinates[0],far=c&&q.p.lat!=null?km(q.p,{lat:c.lat,lng:c.lon}):null;
      const ok=x&&x.missing===undefined&&(q.p.wiki||far!=null&&far<80),v=ok?{i:x.thumbnail?x.thumbnail.source:'',x:(x.extract||'').slice(0,900),u:'https://en.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_'))}:{};
      if(j){W[q.p.key]=v;}q.w.forEach(f=>f(v))}}
  const ks=Object.keys(W);for(const k of ks.slice(0,Math.max(0,ks.length-400)))delete W[k];try{localStorage.setItem('safarnama:wiki',JSON.stringify(W))}catch(e){}}
/* one picture for a place, whichever atlas it comes from */
async function photo0(p,w){try{
    if(p.room==='edge')return await ADV.photo(p.key,w);
    const rooms=p.rooms||[{id:p.room,key:p.key}],ind=rooms.find(r=>r.id==='india'),pk=rooms.find(r=>r.id==='peaks'),wo=rooms.find(r=>r.id==='world');
    /* a better photo, picked by eye: swap.json. In the monsoon some places have a green one of their own */
    if(ind){const x=await swaps(),m=new Date().getMonth(),v=m>4&&m<9&&x.wet[ind.key]||x.p[ind.key];if(v)return wide('https://upload.wikimedia.org/wikipedia/commons/'+v.u.split('/').map(encodeURIComponent).join('/'),w)}
    if(ind){const j=await photos();let u=j.p[ind.key];if(u){if(!/^https:/.test(u))u=j.base+u;return wide(u,w)}}
    if(ind){const v=(await checks()).p[ind.key];if(v&&v.pic)return wide('https://upload.wikimedia.org/wikipedia/commons/'+v.pic.u.split('/').map(encodeURIComponent).join('/'),w)}
    if(pk){const m=p.pid!==undefined&&p.room==='peaks'?p:await mountain({key:pk.key,name:p.name,lat:p.lat,lng:p.lng});if(m&&m.pid)return`/summit-atlas/ph/${w<=420?'s/':''}${m.pid}.webp`}
    if(wo||(p.room==='world')){const x=await wiki({key:'w:'+(wo?wo.key:p.key),name:p.name,lat:p.lat,lng:p.lng});if(x&&x.i)return wide(x.i,w)}
    if(ind){const f=(await facts(ind.key))||{};if(f.img)return wide(f.img,w)}
    if(!ind&&!pk&&!wo&&p.name&&p.lat!=null){const x=await wiki({key:'n:'+p.key,name:p.name,lat:p.lat,lng:p.lng});if(x&&x.i)return wide(x.i,w)}
  }catch(e){}return''}
/* the photos seen most often have copies here, made by the Photos job on GitHub, so Wikimedia does not see each one you open */
const copies=once(()=>get('pics/list.json').then(j=>j.p||{}).catch(()=>({}))),onCommons=u=>{const m=/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?([0-9a-f]\/[0-9a-f]{2}\/[^/]+)/.exec(u||'');try{return m?decodeURIComponent(m[1]):''}catch(e){return''}};
async function photo(p,w){const u=await photo0(p,w),f=w<=960?onCommons(u):'',id=f&&(await copies())[f];return id&&/^[0-9a-f]{12}$/.test(id)?`pics/${id}-${w<=330?330:960}.jpg`:u}
const FACTS={};const facts=k=>{const[s,n]=String(k).split(':');return(FACTS[s]=FACTS[s]||get(`/india-travel-atlas/data/facts/${s}.json`).catch(()=>({}))).then(f=>f[n]||null)};
const PLACES={};const full=k=>{const[s,n]=String(k).split(':');return(PLACES[s]=PLACES[s]||get(`/india-travel-atlas/data/places/${s}.json`).catch(()=>({places:[]}))).then(f=>f.places.find(x=>String(x.n)===n)||null)};
const why=async p=>p.room==='india'?((await full(p.key))||{}).why||'':'';
/* everything worth saying about a place, from whichever atlases know it */
/* What to sort out or watch for before going: permits (the India atlas's own rules, for Indian visitors), closures and warnings. */
const PERMITS=[
 {s:"arunachal-pradesh",t:"Inner Line Permit",w:"Indian visitors",h:"Apply online on the Arunachal e-ILP portal before you travel; carry a printout and ID."},
 {s:"nagaland",t:"Inner Line Permit",w:"Indian visitors",h:"Apply online on the Nagaland ILP portal; Dimapur entry also needs it."},
 {s:"mizoram",t:"Inner Line Permit",w:"Indian visitors",h:"Apply online or get it at Lengpui airport or the entry gates."},
 {s:"manipur",t:"Inner Line Permit",w:"Indian visitors",h:"Apply on the Manipur ILP portal or at the Imphal airport counter."},
 {s:"lakshadweep",t:"Entry permit",w:"Everyone, including Indian citizens",h:"Apply through the Lakshadweep administration's e-permit portal or your package operator, with a police clearance certificate."},
 {s:"sikkim",r:/Lachen|Lachung|Gurudongmar|Yumthang|Zero Point|Thangu|Chopta Valley|Tsomgo|Changu|Nathu ?La|Baba Mandir|Zuluk|Kupup|Old Silk|Dzongu|Goecha|Dzongri|Kyongnosla|Gnathang|Nathang/i,t:"Protected area permit",w:"Everyone",h:"Arranged through a registered Sikkim tour operator; carry ID and photos. Nathu La is for Indian citizens only."},
 {s:"ladakh",r:/Nubra|Diskit|Hunder|Turtuk|Panamik|Pangong|Tangtse|Merak|Chushul|Tso Moriri|Korzok|Tso Kar|Hanle|Dha Hanu|Khardung|Chang La|Wari La|Umling|Shyok|Yarab|Sumur/i,t:"Ladakh protected-area permit",w:"Everyone",h:"Apply on the Leh district online permit portal and pay the environment fee; carry printouts for check posts."},
 {s:"uttarakhand",r:/^(Kedarnath Temple|Badrinath Temple|Gangotri Temple|Yamunotri Temple|Hemkund Sahib)$/,t:"Yatra registration",w:"Everyone",h:"Register on the Uttarakhand tourism registration portal before the yatra; Kedarnath helicopter seats are booked separately."},
 {s:"uttarakhand",r:/Nelong|Jadung|Gartang/i,t:"Inner Line Permit",w:"Indian citizens only",h:"Issued by the Uttarkashi district office or at Bhaironghati."},
 {s:"uttarakhand",r:/Adi Kailash|Om Parvat|Gunji|Kalapani|Jolingkong|Kuti/i,t:"Inner Line Permit",w:"Indian citizens only",h:"Issued by the SDM office in Dharchula, with medical certificate and police verification."},
 {s:"uttarakhand",r:/Valley of Flowers/i,t:"Forest entry ticket",w:"Everyone",h:"Bought at the Ghangaria forest check post; the park is open roughly June to October."},
 {s:"himachal-pradesh",r:/Rohtang/i,t:"Rohtang vehicle permit",w:"Anyone driving up",h:"Book online for the day; numbers are capped and Tuesdays are usually closed. The Atal Tunnel needs no permit."},
 {s:"jammu-and-kashmir",r:/Amarnath/i,t:"Yatra registration",w:"Everyone",h:"Register with the Shri Amarnathji Shrine Board; a compulsory health certificate is required."},
 {s:"kerala",r:/Agasthyakoodam|Agasthyarkoodam|Agastyakoodam/i,t:"Forest trek permit",w:"Everyone",h:"Booked online with the Kerala forest department in the short trekking season (about January–February)."},
 {s:"kerala",r:/Sabarimala/i,t:"Virtual queue booking",w:"Everyone",h:"Book a darshan slot on the Sabarimala online portal."},
];
function before(k,a){const s=String(k).split(':')[0],nm=a.name+' '+(a.district||''),L=PERMITS.filter(r=>r.s===s&&(!r.r||r.r.test(r.r.source[0]==='^'?a.name:nm))).map(r=>[r.t,r.h]);
  if(a.trek&&a.trek.permit&&!L.length)L.push(['For the trek',a.trek.permit]);
  if(a.park&&a.park.closed)L.push(['Closures',a.park.closed]);
  const W=[];for(const v of Object.values(a))if(v&&typeof v==='object'&&typeof v.warn==='string'&&!W.includes(v.warn)&&!(L.length&&/permit/i.test(v.warn)&&v.warn.length<60))W.push(v.warn);
  if(W.length)L.push(['Watch for',W.join('. ')]);return L.map(([t,x])=>[t,x.replace(/\.?$/,'.')])}
async function about(p){const o=await about0(p),R=(p.rooms||[{id:p.room,key:p.key}]).find(r=>r.id==='india');if(R){const x=await swaps(),m=new Date().getMonth(),v=m>4&&m<9&&x.wet[R.key]||x.p[R.key];if(v)o.credit={file:v.f,by:v.a,lic:v.l}}return o}
async function about0(p){const R=p.rooms||[{id:p.room,key:p.key}],id=r=>R.find(x=>x.id===r),o={line:'',text:'',url:'',facts:[],know:[],credit:null},ck=await checks(),hold=p.lat!=null&&holdOn(ck,p.name,p.lat,p.lng);
  const I=id('india');if(I){const[a,f,c]=await Promise.all([full(I.key),facts(I.key),credits().catch(()=>({}))]);
    if(a){o.know=before(I.key,a);o.line=a.why||'';if(a.time)o.facts.push(['Time there',a.time.replace(/hrs/,'hours').replace(/hr$/,'hour')]);if(a.stay&&a.stay.how)o.facts.push(['Staying over',a.stay.how])}
    if(f){o.text=f.x||'';o.url=f.u||'';if(f.el)o.facts.push(['Height',Math.round(f.el).toLocaleString('en-IN')+' m above the sea']);if(f.web)o.web=f.web}
    const v=ck.p[I.key];if(v){if(v.hold)o.know.unshift(['Closed for now',v.hold]);if(v.u){o.url='';o.src=[v.s,v.u]}else if(!o.url){const x=v.about===0?null:await wiki({key:'c:'+I.key,wiki:v.w,name:p.name,lat:p.lat});o.text=o.text||x&&x.x||'';o.url='https://en.wikipedia.org/wiki/'+encodeURIComponent(v.w.replace(/ /g,'_'))}}
    const k=c[I.key]||v&&v.pic;if(k)o.credit={by:k.a,lic:k.l,file:k.f}}
  if(hold){o.know.unshift(['Closed for now',hold.t]);o.news=hold.u}
  const K=id('peaks');if(K){const m=await mountain({key:K.key,name:p.name,lat:p.lat,lng:p.lng});if(m){o.line=o.line||m.line||'';o.text=o.text||m.text;if(!o.url&&m.wiki)o.url='https://en.wikipedia.org/wiki/'+encodeURIComponent(m.wiki.replace(/ /g,'_'));
      if(m.days)o.facts.unshift(['On foot',`${m.days===1?'One day':m.days+' days'}, ${m.walk} km`],['How hard',['','Easy','Moderate','Hard','Very hard','For experts'][m.hard]||'']);o.facts=o.facts.filter(f=>f[0]!=='Height');o.facts.push([m.days?'Highest point':'Height',m.high.toLocaleString('en-IN')+' m']);if(m.range)o.facts.push(['Range',m.range]);o.credit=o.credit||(m.file?{file:m.file}:null)}}
  if(!o.text&&id('world')){const x=await wiki({key:'w:'+id('world').key,name:p.name,lat:p.lat,lng:p.lng});if(x){o.text=x.x||'';o.url=x.u||''}}
  if(!o.line&&id('world')){const w=(await world()).find(x=>x.key===id('world').key);if(w&&w.hook)o.line=w.hook}
  o.text=o.text.replace(/\(\s*[;,]?\s*\)/g,'').replace(/ +([.,;])/g,'$1').replace(/ {2,}/g,' ').trim();
  if(o.text&&!/[.!?…"'”’)]$/.test(o.text)){const e=o.text.lastIndexOf('. ');o.text=e>160?o.text.slice(0,e+1):o.text.replace(/\s+\S*$/,'')+'…'}
  return o}
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const peaks=once(async()=>(await get('/great-atlas/summits.json')).map(p=>({room:'peaks',key:p[4]==='t'?'t'+hash(p[0]).toString(36):'p'+hash(p[0]+'|'+p[2].toFixed(2)).toString(36),name:p[0],area:p[1],cat:p[4]==='t'?'Trek':'Peak',lat:p[2],lng:p[3],link:'#go='+encodeURIComponent(p[0]+'@'+p[2]+','+p[3])})));
/* The Great Atlas keeps its list in his account. Once World has been opened and signed in, a copy sits on this phone. */
const mask=s=>{let m=0;for(const part of String(s||'').split(',')){const t=[...part.matchAll(/Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/g)].map(x=>MO.indexOf(x[0]));if(t.length>=2){for(let i=t[0];;i=(i+1)%12){m|=1<<i;if(i===t[t.length-1])break}}else t.forEach(i=>m|=1<<i)}return m||4095};
async function idb(name,store,fn){if(!window.indexedDB)return null;
  if(indexedDB.databases){const l=await indexedDB.databases().catch(()=>null);if(l&&!l.some(d=>d.name===name))return null}else return null;
  return new Promise(res=>{const q=indexedDB.open(name);q.onerror=()=>res(null);q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains(store)){d.close();return res(null)}
    try{const r=fn(d.transaction(store).objectStore(store));r.onsuccess=()=>{d.close();res(r.result)};r.onerror=()=>{d.close();res(null)}}catch(e){d.close();res(null)}}})}
let worldL=null;
async function world(){if(worldL)return worldL;const s=await idb('atlas-local','kv',o=>o.get('boot'));if(!s||!s.N||!s.a)return[];
  const N=s.N.split('\n'),H=String(s.H||'').split('\n'),a=s.a,L=[];for(let i=0;i<s.n;i++){const c=s.co[a.co[i]]||[''],has=a.f[i]&4;L.push({room:'world',key:N[i]+'|'+c[0],name:N[i],hook:H[i]||'',area:(s.st[a.st[i]]?s.st[a.st[i]]+', ':'')+c[0],lat:has?a.la[i]:null,lng:has?a.lo[i]:null,mo:mask(s.s[a.s[i]]),tier:{L:'icon',I:'top',G:'gem'}[String.fromCharCode(a.t[i])],wc:a.c?String.fromCharCode(a.c[i]):'',tg:a.tg&&s.tg?s.tg[a.tg[i]]||'':'',ct:c[1]||'',link:'#p='+encodeURIComponent(N[i]+'|'+c[0])})}
  return worldL=L}
const allYear=p=>p.a?(p.b-p.a+12)%12===11:p.mo===4095;
const inSeason=(p,m)=>p.a?inMonths(m,p.a,p.b):p.mo!=null?!!(p.mo>>(m-1)&1):null;
const best=p=>{if(allYear(p))return'Good all year';
  if(!p.a&&p.mo){const on=i=>p.mo>>((i+12)%12)&1,st=[...Array(12).keys()].filter(i=>on(i)&&!on(i-1));if(st.length!==1)return'';let e=st[0];while(on(e+1))e++;return e===st[0]?`Best in ${MON[e]}`:`Best from ${MON[st[0]]} to ${MON[e%12]}`}
  if(p.a)return p.a===p.b?`Best in ${MON[p.a-1]}`:`Best from ${MON[p.a-1]} to ${MON[p.b-1]}`;return''};

/* ---------- the same place in two atlases ---------- */
/* old and new names of cities, so Mysore Palace and Mysuru Palace are one place */
const OLD=[['bangalore','bengaluru'],['mysore','mysuru'],['bombay','mumbai'],['madras','chennai'],['calcutta','kolkata'],['banaras','varanasi'],['benares','varanasi'],['pondicherry','puducherry'],['cochin','kochi'],['calicut','kozhikode'],['alleppey','alappuzha'],['trivandrum','thiruvananthapuram'],['tanjore','thanjavur'],['trichy','tiruchirappalli'],['mangalore','mangaluru'],['belgaum','belagavi'],['hampi ruins','hampi'],['simla','shimla'],['poona','pune'],['baroda','vadodara'],['orissa','odisha']];
const canon=x=>{let n=' '+norm(x)+' ';for(const[a,b]of OLD)n=n.replace(' '+a+' ',' '+b+' ');return n.trim()};
const nameOf=p=>p.cn||(p.cn=canon(p.name));
/* two entries you have said are the same place, or are not (Settings, Same place, two names). Kept with your other notes, as same/all */
const idOf=p=>p.room+':'+p.key,pairId=(a,b)=>[idOf(a),idOf(b)].sort().join('\n');
let TIE={g:new Map(),no:new Set(),v:0,n:0},from1;
function ties(){const R=window.ADV&&ADV.one('same/all')||null;if(R===from1)return TIE;from1=R;const g=new Map(),no=new Set(),L=R&&R.p||{};let n=0;
  for(const k in L){const[a,b]=k.split('\n');if(!b)continue;if(L[k]===0){no.add(k);continue}if(L[k]!==1)continue;n++;const x=g.get(a)||[a],y=g.get(b)||[b];if(x===y)continue;const z=[...x,...y];for(const m of z)g.set(m,z)}
  return TIE={g,no,n,v:TIE.v+1}}
/* say how two entries stand: 1 the same, 0 different, null not decided */
function tie(L){const p=Object.assign({},(ADV.one('same/all')||{}).p);for(const[a,b,v]of L){const k=pairId(a,b);if(v===null)delete p[k];else p[k]=v}ADV.put('same/all',{p})}
const kin=p=>ties().g.get(idOf(p))||null;
/* a list being put together without repeats: hit() finds the entry a place already has, add() files it under its name and its pair */
function sorter(far){const by=new Map(),close=(a,b)=>a.lat==null||b.lat==null||(far?km(a,b)<far:near2(a,b));
  return{hit(p){const G=kin(p);if(G)for(const k of G){const e=by.get(k);if(e)return e[0][1]}const c=by.get('='+nameOf(p));if(!c)return null;const x=c.find(([q])=>close(p,q)&&!ties().no.has(pairId(p,q)));return x?x[1]:null},
    add(p,e){for(const k of[idOf(p),'='+nameOf(p)]){const c=by.get(k);if(c)c.push([p,e]);else by.set(k,[[p,e]])}}}}
const within=(a,b)=>a.cat==='Trek'||b.cat==='Trek'?15:10;                          // a trek is pinned at one end, so it gets more room
const near2=(a,b)=>a.lat!=null&&b.lat!=null&&km(a,b)<=within(a,b);
const nearPlace=(k,p)=>({room:'near',key:k,name:p.name,area:'Found by Radius',lat:+p.lat,lng:+p.lng,link:`?around=${(+p.lat).toFixed(4)},${(+p.lng).toFixed(4)},${encodeURIComponent(p.name)}`});
const nearList=()=>{const o=Object.assign({},S.read('radius:saved',{}),S.read('radius:done',{}));return Object.keys(o).filter(k=>o[k]&&o[k].place&&o[k].place.name).map(k=>nearPlace(k,o[k].place))};
const LISTS={india,peaks,world,near:async()=>nearList()};
const idx={};                                       // room -> {n, key: Map, name: Map}
async function index(room){const L=await LISTS[room]().catch(()=>[]);if(idx[room]&&idx[room].n===L.length&&room!=='near')return idx[room];
  const key=new Map(),name=new Map();for(const p of L){key.set(p.key,p);const n=nameOf(p),a=name.get(n);if(a)a.push(p);else name.set(n,[p])}
  if(room==='peaks')for(const p of L)if(p.cat==='Peak')for(const d of[.01,-.01]){const k='p'+hash(p.name+'|'+(p.lat+d).toFixed(2)).toString(36);if(!key.has(k))key.set(k,p)}   // published positions are rounded, so a peak can carry a second id
  return idx[room]={n:L.length,key,name}}
const find=async(room,k)=>(await index(room)).key.get(k)||null;
/* the entry for this place in another atlas: same name, close by, and only one such entry. Anything less certain is left alone. */
async function twin(p,room){if(p.room===room)return null;const G=kin(p);if(G)for(const k of G)if(k.startsWith(room+':')){const q=await find(room,k.slice(room.length+1));if(q)return q}
  if(p.lat==null)return null;const L=((await index(room)).name.get(nameOf(p))||[]).filter(q=>near2(p,q)&&!ties().no.has(pairId(p,q)));if(!L.length||L.some(q=>q!==L[0]&&(!kin(q)||kin(q)!==kin(L[0]))))return null;
  const Q=kin(L[0]);return Q&&Q.some(k=>k.startsWith(p.room+':')&&k!==idOf(p))?null:L[0]}
async function twins(p){const G=kin(p),own=G?await Promise.all(G.filter(k=>k.startsWith(p.room+':')&&k!==idOf(p)).map(k=>find(p.room,k.slice(p.room.length+1)))):[];
  return[...own,...await Promise.all(Object.keys(LISTS).filter(r=>r!==p.room).map(r=>twin(p,r)))].filter(Boolean)}
/* one list of places in India: the India atlas's checked ones first, then what only The Great Atlas or Summits has. A place two of them list appears once */
let ONE=null,oneK='';async function joined(){await geo().catch(()=>{});const[I,W,P]=await Promise.all([india(),world(),mountains().catch(()=>[])]),k=[I.length,W.length,P.length,ties().v].join();if(ONE&&oneK===k)return ONE;
  const b=sorter(),L=[],home=p=>/\bIndia\b/.test(p.area)&&p.lat!=null&&stateAt(p);for(const[l,f]of[[I,p=>p.checked],[W,home],[P,p=>home(p)&&!p.shut]])for(const p of l){if(!f(p))continue;const e=b.hit(p);b.add(p,e||p);if(!e)L.push(p)}
  oneK=k;return ONE=L}

/* ---------- what you have saved, from every room ---------- */
async function idbAll(name,store){const l=await idb(name,store,o=>o.getAll());return Array.isArray(l)?l:[]}
/* one room's saves as plain facts: s is w (want to go) or b (been), d the date, r the stars, n the note. null when that atlas has nothing on this phone. */
async function readRoom(room,from){const raw=from||(k=>S.read(k,null)),O={};
  if(room==='india'){const I=raw('ita-v2');if(!I)return null;const V=I.visits||{},N=I.notes||{};
    for(const k in I.want||{})O[k]={s:'w',at:+I.want[k]||0};
    for(const k in I.been||{}){const v=V[k]||{};O[k]={s:'b',at:+I.been[k]||0,d:v.date||'',r:v.rating||0,n:[v.line,N[k]].filter(Boolean).join('\n')}}return O}
  if(room==='world'){const W=raw('atlas10k-marks');if(!W)return null;const X=raw('atlas10k-x')||{},T=raw('atlas10k-mt')||{};
    for(const k in W){if(W[k]!=='w'&&W[k]!=='b')continue;const t=T[k],e=O[k]={s:W[k],at:Array.isArray(t)?t[1]:0};if(W[k]==='b'){const j=(X['j|'+k]||[])[0]||{};e.d=j.d||'';e.r=j.r||0;e.n=j.n||''}}return O}
  if(room==='peaks'){const M=raw('summits-marks');if(!M)return null;const C=raw('climbed')||{},J=from?[]:await idbAll('summit-journal','j');
    for(const k in M){if(M[k]!=='w'&&M[k]!=='b')continue;const e=O[k]={s:M[k],at:0};if(M[k]==='b'){const j=J.filter(x=>x.id===k).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];e.d=j&&j.date||C[k]||'';e.r=0;e.n=j&&j.notes||''}}return O}
  const A=raw('radius:saved'),D=raw('radius:done');if(!A&&!D)return null;const Jr=raw('radius:journal')||{};
  for(const k in A||{})O[k]={s:'w',at:A[k].savedAt||0};
  for(const k in D||{})O[k]={s:'b',at:D[k].at||0,d:D[k].on||'',r:(Jr[k]||{}).rating||0,n:(Jr[k]||{}).line||''};return O}
async function saves(){
  const out=[];
  for(const room of Object.keys(LISTS)){let O=await readRoom(room);if(window.SHARE)O=SHARE.over(room,O||{});if(!O||!Object.keys(O).length)continue;const ix=await index(room);
    for(const k in O){const e=O[k];if(!e.s)continue;let p=ix.key.get(k);
      if(!p){if(room!=='world')continue;const c=k.lastIndexOf('|');p={room,key:k,name:k.slice(0,c),area:k.slice(c+1),lat:null,link:'#p='+encodeURIComponent(k)}}
      out.push({name:p.name,area:p.area,cat:p.cat,lat:p.lat,lng:p.lng,tier:p.tier,a:p.a,b:p.b,mo:p.mo,key:p.key,slug:p.slug,g:p.g,room,state:e.s==='b'?'been':'want',at:e.at,stars:e.r||0,date:e.d||'',note:e.n||'',rooms:[{id:room,key:p.key,link:p.link}]})}}
  /* the same place saved in two rooms is one entry with two doors; having been there wins over wanting to go */
  const L=[],by=sorter();for(const x of out.sort((a,b)=>(b.lat!=null)-(a.lat!=null))){const t=by.hit(x);by.add(x,t||x);
    if(!t){x.n=nameOf(x);L.push(x);continue}
    if(!t.rooms.some(r=>r.id===x.room&&r.key===x.key))t.rooms.push(x.rooms[0]);if(x.state==='been')t.state='been';t.at=Math.max(t.at,x.at);t.stars=t.stars||x.stars;if((x.date||'').length>t.date.length)t.date=x.date;t.note=t.note||x.note;if(t.a==null)t.a=x.a,t.b=x.b;if(t.mo==null)t.mo=x.mo}
  /* a visit you remember only by its year */
  if(window.ADV&&window.SAFE)for(const x of L)if(x.state==='been'&&!x.date){const y=SAFE.visitsOf(x.rooms).y;if(y)x.date=y}
  /* adventures are things to do, not places, so they stand beside the places and are never joined to one */
  if(window.ADV)try{L.push(...await ADV.saves())}catch(e){}
  return L}
async function trips(){
  const I=S.read('ita-v2',{}),X=S.read('atlas10k-x',{}),R=S.read('radius:trips',[]),N=S.read('next',null),L=[];
  const seen=new Set();for(const t of I.trips||[]){seen.add(t.id);if((t.stops||[]).length||t.start)L.push({room:'india',name:t.name||'Trip',stops:(t.stops||[]).length,start:t.start||'',keys:t.stops||[],id:t.id,at:t.u||t.t||0})}
  if((I.trip||[]).length&&!seen.has(I.tripId))L.push({room:'india',name:I.tripName||'Trip in India',stops:I.trip.length,start:I.tripStart||'',keys:I.trip,at:I.t||0});
  for(const k in X)if(k.startsWith('t|')&&X[k]&&X[k][0]){const t=X[k][0];L.push({room:'world',name:t.n||'Trip',stops:(t.p||[]).length,keys:t.p||[],id:k.slice(2),start:t.d||'',month:t.m>=0?t.m:-1,at:X[k][1]||t.c||0})}
  for(const t of Array.isArray(R)?R:[])L.push({room:'near',name:t.title||t.name||'Trip',stops:(t.stops||[]).length,places:(t.stops||[]).filter(x=>x&&x.name&&x.lat!=null).map(x=>nearPlace(x.id||x.name,x)),start:t.date||'',at:t.at||0});
  if(N&&N.id){const p=(await peaks().catch(()=>[])).find(x=>x.key===N.id);if(p)L.push({room:'peaks',name:p.name,stops:0,start:N.start||'',link:p.link,at:0,trek:1})}
  if(window.SHARE)SHARE.overTrips(L);if(window.TRIPS)await TRIPS.join(L);
  const t0=ymd(day0());return L.sort((a,b)=>((b.start>=t0)-(a.start>=t0))||(a.start>=t0?a.start.localeCompare(b.start):b.at-a.at))}

/* ---------- sun, for any place and day, in Indian time ---------- */
function sun(lat,lng,d){const r=Math.PI/180,N=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,0))/864e5),g=2*Math.PI/365*(N-1);
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const ha=Math.acos(Math.cos(90.833*r)/(Math.cos(lat*r)*Math.cos(dec))-Math.tan(lat*r)*Math.tan(dec))/r,t=s=>((720-4*(lng+s)-eq)/60+5.5+24)%24;return[t(ha),t(-ha)]}

/* ---------- forecast (Open-Meteo, free, no key) ---------- */
const SKY={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Cloudy',45:'Foggy',48:'Freezing fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',73:'Snow',75:'Heavy snow',80:'Showers',81:'Heavy showers',82:'Violent showers',95:'Thunderstorms',96:'Thunderstorms with hail',99:'Thunderstorms with hail'};
const WX='safarnama:wx',wxMem=new Map(Object.entries(S.read(WX,{})).filter(([,v])=>v&&Date.now()-v.t<108e5));
async function weather(pts){const k=p=>p.lat.toFixed(2)+','+p.lng.toFixed(2),need=[...new Set(pts.map(k))].filter(x=>!(wxMem.get(x)&&Date.now()-wxMem.get(x).t<108e5));
  if(need.length&&!isDown('sky'))try{const c=new AbortController(),t=setTimeout(()=>c.abort(),6500);
    let j=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${need.map(x=>x.split(',')[0])}&longitude=${need.map(x=>x.split(',')[1])}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=16`,{signal:c.signal}).then(r=>{if(!r.ok)throw 0;return r.json()});clearTimeout(t);
    if(!Array.isArray(j))j=[j];j.forEach((o,i)=>{const d=o.daily,D={};d.time.forEach((x,n)=>D[x]={c:d.weather_code[n],hi:d.temperature_2m_max[n],lo:d.temperature_2m_min[n],pp:d.precipitation_probability_max[n],mm:d.precipitation_sum[n],w:d.wind_speed_10m_max[n]});wxMem.set(need[i],{t:Date.now(),D})});const keep=[...wxMem].sort((a,b)=>b[1].t-a[1].t).slice(0,60);S.write(WX,Object.fromEntries(keep))}catch(e){down.sky=Date.now()}
  return pts.map(p=>(wxMem.get(k(p))||{}).D||null)}
const rough=d=>[65,67,75,82,86,95,96,99].includes(d.c)||d.mm>=25||d.w>=55||d.hi>=43?2:[63,81,73].includes(d.c)||d.mm>=8||d.pp>=50||d.mm>=2||d.hi>=39?1:0;
function forecast(D,win){if(!D)return null;const ds=[];for(let i=0;i<win.len;i++){const x=D[ymd(add(win.s,i))];if(x)ds.push([add(win.s,i),x])}if(!ds.length)return null;
  const wet=ds.filter(([,x])=>rough(x)),hi=Math.round(Math.max(...ds.map(([,x])=>x.hi))),lo=Math.round(Math.min(...ds.map(([,x])=>x.lo))),dn=d=>d.toLocaleDateString('en-IN',{weekday:'long'});
  const mi=n=>String(n).replace('-','−'),t=`${mi(hi)}° by day, ${mi(lo)}° at night`,all=win.len===2?' on both days':win.len===1?'':` on all ${['','','','three','four','five','six'][win.len]||win.len} days`;
  return{d:ds.map(([d,x])=>({d,k:/^(0|1)$/.test(x.c)?'sunny':x.c<49&&x.c>=2?'cloud':'rain',hi:Math.round(x.hi),pp:x.pp})),bad:wet.reduce((a,[,x])=>a+rough(x),0),text:wet.length?`${SKY[wet[0][1].c]||'Unsettled'}${wet.length===win.len&&all?all:' on '+wet.map(([d])=>dn(d)).join(', ').replace(/, ([^,]*)$/,' and $1')}. ${t}.`:ds.length<win.len?`Dry so far. ${t}.`:`Dry${all}. ${t}.`}}

/* ---------- days off: Saturdays, Sundays and central government holidays (DoPT list, as in the India atlas) ----------
   For 2028 only the four with fixed dates are here. The government names the rest in the middle of 2027 */
const HOL=[['2026-12-25','Christmas'],['2027-01-26','Republic Day'],['2027-03-10','Id-ul-Fitr'],['2027-03-23','Holi'],['2027-03-26','Good Friday'],['2027-04-15','Ram Navami'],['2027-04-19','Mahavir Jayanti'],['2027-05-17','Bakrid'],['2027-05-20','Buddha Purnima'],['2027-06-16','Muharram'],['2027-08-15','Independence Day'],['2027-08-25','Janmashtami'],['2027-10-02','Gandhi Jayanti'],['2027-10-09','Dussehra'],['2027-10-29','Diwali'],['2027-11-14','Guru Nanak Jayanti'],['2027-12-25','Christmas'],['2028-01-26','Republic Day'],['2028-08-15','Independence Day'],['2028-10-02','Gandhi Jayanti'],['2028-12-25','Christmas']];
const holOf=new Map(HOL),off=d=>d.getDay()%6===0||holOf.has(ymd(d));
function weekend(now=new Date()){const t=day0(now),w=t.getDay();let sat=w===6?(now.getHours()<15?t:add(t,7)):w===0?add(t,6):add(t,6-w),s=sat,e=add(sat,1);
  while(off(add(s,-1))&&add(s,-1)>=t)s=add(s,-1);while(off(add(e,1)))e=add(e,1);
  const names=[];for(let d=s;d<=e;d=add(d,1))if(holOf.has(ymd(d)))names.push(holOf.get(ymd(d)));return{s,e,len:Math.round((e-s)/864e5)+1,names}}
function nextBreak(after){for(const[k,name]of HOL){const h=dOf(k);if(h<=after||h.getDay()%6===0)continue;let s=h,e=h,leave=null;
    if(h.getDay()===2){leave=add(h,-1);s=leave}else if(h.getDay()===4){leave=add(h,1);e=leave}else if(h.getDay()===3)continue;
    while(off(add(s,-1)))s=add(s,-1);while(off(add(e,1)))e=add(e,1);const len=Math.round((e-s)/864e5)+1;if(len>=3)return{s,e,len,names:[name],leave}}return null}

/* ---------- choosing ---------- */
/* a small nudge that stays put for a week (or a day), so the same place is not first every time */
const nudge=(seed,p)=>hash(seed+p.key)%1000/1000;
const STAY={'15 min':.25,'20 min':.35,'30 min':.5,'45 min':.75,'1 hr':1,'1–2 hrs':1.5,'2 hrs':2,'2–3 hrs':2.5,'3 hrs':3,'Half day':4,'Evening':2,'Full day':7,'1 day':7};
/* the forecast over a run of days, for several places at once; null where it does not reach that far */
const forecasts=async(L,win)=>(await weather(L)).map(D=>forecast(D,win));
/* wait this long and no longer: a late answer is still kept for next time */
const within2=(p,ms,or)=>Promise.race([p,new Promise(ok=>setTimeout(ok,ms,or))]);
/* why there is no forecast: too far ahead, or it did not load */
const noSky=win=>(win.s-day0())/864e5>14?'It opens about two weeks ahead':'It did not load';
/* up to six places worth a weekend. The choosing is in mind.js */
const weekendPicks=(o,win)=>MIND.week(o,win);
/* what is on: festivals by month, seasons of nature, and rare events with dates, from the India atlas */
const shows=once(async()=>{const[f,r,m]=await Promise.all(['festivals','rare','mag'].map(x=>get('/india-travel-atlas/data/'+x+'.json').catch(()=>null)));return{fest:f||[],rare:(r&&r.events||[]).filter(e=>/^\d{4}-\d\d-\d\d$/.test(e.start||'')&&e.sure==='set'),wild:m&&m.nature||[]}});
/* what is on at a place during a run of days */
function onAt(E,p,win){const a=ymd(win.s),b=ymd(win.e),m=win.s.getMonth()+1,r=E.rare.find(e=>e.ids&&e.ids.includes(p.key)&&e.start<=b&&(e.end||e.start)>=a);if(r)return{rare:1,t:`${r.name} is on, ${r.every?r.every[0].toLowerCase()+r.every.slice(1):'a rare one'}`};const w=E.wild.find(e=>e.ids&&e.ids.includes(p.key)&&inMonths(m,e.m[0],e.m[1]));return w?{t:`It is the season for this: ${w.name}`}:null}
/* when a place is open on a day, where OpenStreetMap has it. Radius already has the reader for these, on this same address */
const HK='safarnama:hours';
async function hours(p,day=new Date()){if(p.lat==null)return'';const M=S.read(HK,{}),k=p.room+':'+p.key;let h=M[k]&&Date.now()-M[k].t<26e8?M[k].h:null;
  if(h==null){if(!navigator.onLine)return'';const n=nameOf(p).split(' ').filter(w=>w.length>3),q=`[out:json][timeout:10];nwr(around:450,${p.lat.toFixed(5)},${p.lng.toFixed(5)})[opening_hours][name];out tags 40;`;let j=null;
    for(const b of['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter']){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(b,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'content-type':'application/x-www-form-urlencoded'},signal:c.signal});if(r.ok){j=await r.json();break}}catch(e){}finally{clearTimeout(t)}}
    if(!j)return'';const best=(j.elements||[]).map(e=>{const w=norm((e.tags.name||'')+' '+(e.tags['name:en']||''));return[n.filter(x=>w.includes(x)).length/Math.max(1,n.length),e.tags.opening_hours]}).sort((a,b)=>b[0]-a[0])[0];h=best&&best[0]>=.5?best[1]:'';M[k]={h,t:Date.now()};const K=Object.keys(M);if(K.length>300)delete M[K[0]];S.write(HK,M)}
  if(!h)return'';const H=await import('/radius/js/hours.js').catch(()=>null),R=H&&H.parseHours(h);if(!R)return'';const g=day.getDay();let r=null;for(const x of R)if(x.days.has(g))r=x.off?[]:x.ranges;const w=day.toLocaleDateString('en-IN',{weekday:'long'}),tm=m=>clock(m/60);
  if(!r||!r.length)return`Closed on ${w}s`;if(r.length===1&&r[0][0]===0&&r[0][1]>=1440)return`Open all day on ${w}s`;return`${r.map(x=>tm(x[0])+' to '+tm(x[1])).join(', ')} on ${w}s`}
/* something to do with the light that is left today, or the next sunrise */
async function nowPick(o,now=new Date()){now=new Date(now.getTime()+(330+now.getTimezoneOffset())*6e4);/* every pick is in India, so count in Indian time wherever the phone is */
  const L=await india(),h=now.getHours()+now.getMinutes()/60,[r,s]=sun(o.lat,o.lng,now),m=now.getMonth()+1,today=ymd(now);
  const near=L.filter(p=>p.checked&&Math.abs(p.lat-o.lat)<1.6&&Math.abs(p.lng-o.lng)<1.6&&inMonths(m,p.a,p.b)).map(p=>({p,h:drive(o,p),stay:STAY[p.time]||2}));
  if(h>=r-.5&&h<s-2){const left=s-h,C=near.filter(x=>x.h>=.2&&x.h+x.stay<=left-.25&&x.h<=2.2).sort((a,b)=>(TIER[b.p.tier]+nudge(today,b.p)-b.h*.8)-(TIER[a.p.tier]+nudge(today,a.p)-a.h*.8));
    if(C.length)return{kind:'day',list:C.slice(0,8),sunset:s}}
  const tomorrow=h>r-.6,d=tomorrow?add(now,1):now,high=/hill|peak|viewpoint|trek|hike|fort|beach|lake|summit|pass|dam|wetland/i;
  const C=near.filter(x=>high.test(x.p.cat)&&x.h>=.25&&x.h<=2.2&&!/museum|garden/i.test(x.p.cat)).map(x=>{const rise=sun(x.p.lat,x.p.lng,d)[0];return Object.assign(x,{rise,leave:rise-x.h-(/trek|hike|summit/i.test(x.p.cat)?1.2:.4)})}).filter(x=>tomorrow||x.leave>h+.3)
    .sort((a,b)=>(TIER[b.p.tier]+nudge(today,b.p)*1.3+(/viewpoint|hill|peak/i.test(b.p.cat)?1:0)-b.h*.9)-(TIER[a.p.tier]+nudge(today,a.p)*1.3+(/viewpoint|hill|peak/i.test(a.p.cat)?1:0)-a.h*.9));
  return C.length?{kind:'rise',list:C.slice(0,8),tomorrow,day:d}:null}
/* one of your own: a trip that is on or close, else a wanted place in its season */
async function ownPick(o,now=new Date()){const t0=day0(now),T=(await trips()).filter(t=>t.start&&/^\d{4}-\d\d-\d\d$/.test(t.start)).map(t=>Object.assign(t,{d:Math.round((dOf(t.start)-t0)/864e5)})).filter(t=>t.d<=21&&t.d>=-Math.max(1,Math.ceil(t.stops/3))).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d));
  if(T.length)return{kind:'trip',trip:T[0]};
  const m=now.getMonth()+1,nx=m%12+1,W=(await saves()).filter(x=>x.state==='want'&&inSeason(x,m)&&!allYear(x)).map(x=>({x,last:!inSeason(x,nx),d:x.lat!=null?km(o,x):9e3})).sort((a,b)=>b.last-a.last||a.d-b.d);
  if(W.length)return{kind:'want',item:W[Math.floor(t0/864e5)%Math.min(5,W.length)]};
  const w=weekend(now),b=nextBreak(w.e);if(b){const L=await weekendPicks(o,b);if(L.length)return{kind:'break',win:b,pick:L[0]}}
  return null}

/* ---------- one search over every atlas ---------- */
async function search(q){const n=norm(q);if(n.length<2)return[];const lists=await Promise.all([india(),peaks(),world()].map(p=>p.catch(()=>[]))),words=n.split(' '),R=[];
  for(const L of lists)for(const p of L){const a=p.n||(p.n=norm(p.name));let s=a===n?100:a.startsWith(n)?80:words.every(w=>(' '+a).includes(' '+w))?60:0;if(!s){const z=p.z||(p.z=' '+a+' '+norm(p.area+' '+(p.cat||'')));if(words.every(w=>z.includes(' '+w)))s=30;else if(n.length>3&&a.includes(n))s=20}if(s)R.push({p,s:s+(TIER[p.tier]||1.5)-a.length/60})}
  R.sort((a,b)=>b.s-a.s);const out=[],by=sorter(25);for(const{p}of R){const t=by.hit(p);if(t){by.add(p,t);if(!t.rooms.some(r=>r.id===p.room))t.rooms.push({id:p.room,key:p.key,link:p.link});continue}
    if(out.length>=40)break;const e={n:p.n,name:p.name,area:p.area,cat:p.cat,lat:p.lat,lng:p.lng,a:p.a,b:p.b,mo:p.mo,slug:p.slug,room:p.room,key:p.key,rooms:[{id:p.room,key:p.key,link:p.link}]};out.push(e);by.add(p,e)}
  return out}

/* nature with a short season that is open now (festival sites are left out, their dates move every year): one a state, the shortest seasons first */
async function onlyNow(now=new Date()){const m=now.getMonth()+1,L=await india(),been=new Set((await saves()).filter(x=>x.state==='been').map(x=>norm(x.name))),span=p=>(p.b-p.a+12)%12+1,left=p=>(p.b-m+12)%12;
  const C=L.filter(p=>p.checked&&p.tier!=='gem'&&span(p)<=5&&inMonths(m,p.a,p.b)&&(now.getDate()<20||left(p)>0)&&/hills|water|coast|wildlife/.test(p.g)&&!been.has(norm(p.name))).sort((a,b)=>span(a)-span(b)||TIER[b.tier]-TIER[a.tier]||left(a)-left(b)),st=new Set(),out=[];
  for(const p of C){if(st.has(p.state))continue;st.add(p.state);out.push(p);if(out.length>=8)break}return out}
const weekendSky=async p=>{const w=weekend(),f=forecast((await weather([p]))[0],w);return f?f.text:''};
const tomorrowSky=async(p,d)=>{const D=(await weather([p]))[0],x=D&&D[ymd(d)];return x?`${SKY[x.c]||'Unsettled'}, ${Math.round(x.lo)}° to ${Math.round(x.hi)}°`:''};
/* which rooms have not brought their saves to this phone */
const HAS={world:'atlas10k-marks',india:'ita-v2',near:'radius:saved',peaks:'summits-marks'};
const absent=()=>Object.keys(HAS).filter(k=>{if(((S.rooms().r||{})[k]||{}).who)return false;   // opened and signed in: an empty room is just empty
  try{return localStorage.getItem(HAS[k])==null}catch(e){return true}});

const FILES=['/india-travel-atlas/data/index.json','/india-travel-atlas/data/facts/_unverified.json','/india-travel-atlas/data/states.json','/india-travel-atlas/data/photos.json','/great-atlas/summits.json','/great-atlas/geo.json','/great-atlas/in-states.json','/summit-atlas/data/summits-data.json','/india-travel-atlas/data/photo-credits.json'];
const states=once(()=>get('/india-travel-atlas/data/states.json'));
/* which state or country a point is in, from the outlines The Great Atlas draws its maps with */
let GEO=null;const geo=once(async()=>{const[a,b,s]=await Promise.all([get('/great-atlas/in-states.json'),get('/great-atlas/geo.json'),states()]),by=new Map(s.map(x=>[norm(x.name),x.slug])),name={};s.forEach(x=>name[x.slug]=x.name);
  const box=f=>{let q=[1e9,1e9,-1e9,-1e9];for(const r of f.r)for(const[x,y]of r)q=[Math.min(q[0],x),Math.min(q[1],y),Math.max(q[2],x),Math.max(q[3],y)];f.b=q;return f},rs=(t,c)=>t==='Polygon'?c:c.flat(1);
  a.forEach(f=>{f.s=by.get(norm(f.n))||'';f.r=rs(f.type,f.coordinates);box(f)});b.f.forEach(f=>{f.r=rs(f.t,f.c);box(f)});return GEO={st:a,co:b.f,name}});
const inside=(f,x,y,m=0)=>{if(x<f.b[0]-m||x>f.b[2]+m||y<f.b[1]-m||y>f.b[3]+m)return false;let c=false;for(const r of f.r)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const edge=(f,x,y)=>{let d=1e9;for(const r of f.r)for(const[a,b]of r)d=Math.min(d,(a-x)**2+(b-y)**2);return Math.sqrt(d)};
/* the outlines are simplified, so a beach or an island just outside counts for the nearest one */
const spotIn=(L,p,far)=>{const x=+p.lng,y=+p.lat;let f=L.find(f=>inside(f,x,y));if(!f){let b=far;for(const g of L){if(x<g.b[0]-far||x>g.b[2]+far||y<g.b[1]-far||y>g.b[3]+far)continue;const d=edge(g,x,y);if(d<b){b=d;f=g}}}return f||null};
function stateAt(p){if(p.slug)return p.slug;if(!GEO||p.lat==null)return'';if(p._st===undefined){const c=spotIn(GEO.co,p,.3);p._st=c&&c.i!=='IN'?'':(spotIn(GEO.st,p,.35)||{}).s||''}return p._st}
const countryAt=p=>{if(!GEO||p.lat==null)return'';return(spotIn(GEO.co,p,.6)||{}).n||''},landAt=p=>!!stateAt(p),stateBy=t=>GEO?(GEO.st.find(f=>String(t||'').includes(f.n))||{}).s||'':'';
const stateIs=(p,s)=>GEO&&GEO.name[s]&&(p.area||'').includes(GEO.name[s])||stateAt(p)===s;
const photoKeys=()=>photos().then(j=>j.p).catch(()=>({}));
window.ATLAS={setAlt,alt:()=>alt,holiday:k=>holOf.get(k)||'',cityBy,cityAt,checks,ties,tie,twin,kin,sorter,joined,idOf,pairId,near2,within,canon,facts,geo,stateAt,stateIs,stateBy,countryAt,landAt,photoKeys,STAY,states,twinsOf:p=>twins(p),mountains,about,credits,sunAt:(p,d)=>sun(p.lat,p.lng,d||new Date()),weekendSky,idb,readRoom,find,twins,nameOf,LISTS,FILES,absent,allYear,onlyNow,tomorrowSky,norm,MON,MO,CITIES,home,from,setHome,locate,here:()=>here,km,road,drive,roads,forecasts,hours,shows,onAt,within2,noSky,hm,clock,ymd,day0,add,dOf,india,world,peaks,photo,why,best,inSeason,saves,trips,weekend,nextBreak,weekendPicks,nowPick,ownPick,search,sun};
})();
