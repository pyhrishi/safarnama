/* The adventure rooms: planner, map, trails, goals, field mode, logbook, DNA, comfort zone, skills and coach.
   This is the Edge app's own code, brought over whole. Safarnama gives it its look, its photos, its storage (HOST, which is
   ../adventures.js) and its pages: an adventure opens as one of Safarnama's own pages. */
{
/* ===== brain (Phase 4) ===== */
// Safarnama brain: places, connections between adventures, short "why" lines, the map and the You model.
// Loaded before the main script; everything here runs only when called, so it can use the main script's globals.
const ACOL={water:'#7FC4E8',air:'#9C8CF0',mount:'#FF7A3D',snow:'#DCE7F0',wild:'#8FBF7F',endur:'#E5484D',wheels:'#F2C14E',under:'#B08968',sky:'#8FA6D8',culture:'#C08BE0',solo:'#4FC1B8',inner:'#E8A0BF',climb:'#D9774A',coast:'#3FB6C9',spect:'#B7D36B'};
const CITY=HOST.home(),HOME=[CITY.lat,CITY.lng];
function coordOf(x){if(x.region!=='IN')return null;const d=(window.DOSS||{})[x.id];return d&&d.c?d.c:(window.COORD||{})[x.id]||null}
function km(a,b){const R=6371,r=Math.PI/180,dl=(b[0]-a[0])*r,dg=(b[1]-a[1])*r,h=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const kmTxt=d=>d<15?`In ${CITY.name}`:d<1000?`${Math.round(d/10)*10} km away`:`${(d/1000).toFixed(1).replace('.0','')}k km away`;
function dnaCos(a,b){let s=0,na=0,nb=0;for(const k of TK){const x=a[k]||0,y=b[k]||0;s+=x*y;na+=x*x;nb+=y*y}return na&&nb?s/Math.sqrt(na*nb):0}
const sharedTraits=(a,b)=>TK.filter(k=>(a[k]||0)>=2&&(b[k]||0)>=2).map(k=>TRAITS[k]);

// ---------- connections ----------
function links(x){
const c=coordOf(x);
const next=all.filter(z=>z.area===x.area&&z.level===x.level+1).map(z=>({z,why:`L${z.level} in ${z.areaName}: the step after this`}));
const prev=all.filter(z=>z.area===x.area&&z.level===x.level-1).map(z=>({z,why:logs.some(l=>l.adv===z.id)?'Done: you\'re ready':`L${z.level}: builds the base for this`}));
const similar=all.filter(z=>z.area!==x.area&&Math.abs(z.level-x.level)<=1).map(z=>({z,s:dnaCos(x.dna,z.dna)+(z.region===x.region?.04:0)+(z.level===x.level?.03:0)})).sort((p,q)=>q.s-p.s).slice(0,3).map(({z})=>{const t=sharedTraits(x.dna,z.dna);return {z,why:t.length?`Same pull: ${t.join(' and ')}`:'A similar feel in a different world'}});
let combine=[];
if(c)combine=all.filter(z=>z.id!==x.id&&z.area!==x.area).map(z=>{const cz=coordOf(z);if(!cz)return null;const d=km(c,cz),m=x.months.filter(k=>z.months.includes(k));return d<=160&&m.length&&z.days<=Math.max(3,x.days)?{z,d,m}:null}).filter(Boolean).sort((p,q)=>p.d-q.d).slice(0,3).map(({z,d,m})=>({z,why:`${d<10?'Same place':Math.round(d)+' km apart'}, both good in ${monthsTxt(m)}`}));
return {prev:prev.slice(0,2),next:next.slice(0,3),similar,combine};
}
// ---------- short why line for cards ----------
let _topT=null;
function topTraits(){if(_topT)return _topT;try{const {scores}=dnaScores();_topT=TK.slice().sort((a,b)=>scores[b]-scores[a]).slice(0,3)}catch(e){_topT=[]}return _topT}
function whyShort(x){
if(logs.some(l=>l.adv===x.id))return '';
const r=[];const dl=doneLevel(x.area);
if(dl>0&&x.level===dl+1)r.push(`Your next step in ${x.areaName}`);
else if(dl>0&&x.level<=dl)r.push(`At your level in ${x.areaName}`);
const t=topTraits().filter(k=>(x.dna[k]||0)>=2);if(t.length&&dnaState&&dnaState.answers)r.push(`Feeds your ${TRAITS[t[0]]}`);
if(inSeason(x)&&!x.months.includes((NOW+1)%12))r.push('Last month of its season');
else if(!inSeason(x)&&x.months.includes((NOW+1)%12))r.push(`Season opens in ${MON[(NOW+1)%12]}`);
const c=coordOf(x);if(c&&r.length<2){const d=km(HOME,c);if(d<500)r.push(d<15?'In the city':`${Math.round(d/10)*10} km from home`)}
return r.slice(0,2).join(', ');
}

// ---------- map ----------
const mapState={m:null,area:'',trails:false};
const PX=c=>[(c[1]-68)*11.2+10,(37.5-c[0])*11.2*1.04+6];
const INDIA='M83 12 L120 29 L139 61 L131 82 L148 90 L157 93 L188 110 L212 118 L235 118 L243 125 L254 129 L280 129 L301 121 L317 113 L336 114 L326 128 L315 140 L308 149 L303 166 L293 175 L290 187 L282 167 L275 176 L278 161 L261 149 L254 141 L244 136 L241 154 L244 169 L241 184 L223 192 L221 204 L202 216 L189 230 L170 246 L148 258 L147 287 L143 309 L142 323 L132 336 L116 348 L105 339 L100 323 L92 305 L84 282 L77 261 L70 246 L64 221 L64 201 L62 192 L32 201 L21 183 L14 168 L32 157 L44 155 L36 142 L32 127 L54 118 L70 95 L84 83 L77 65 L92 61 L75 42Z';
function renderMap(){
const box=$('mapBox');if(!box)return;if(mapState.m==null)mapState.m=NOW;
const m=mapState.m,A=mapState.area;
const pts=all.filter(x=>x.region==='IN').map(x=>({x,c:coordOf(x)})).filter(p=>p.c&&(!A||p.x.area===A));
const on=pts.filter(p=>p.x.months.includes(m)),off=pts.filter(p=>!p.x.months.includes(m));
// spread dots that share a spot
const seen={};const place=p=>{const [px,py]=PX(p.c);const k=Math.round(px/3)+','+Math.round(py/3);const i=seen[k]=(seen[k]||0)+1;if(i===1)return [px,py];const a=i*2.4,r=3.4*Math.sqrt(i-1);return [px+Math.cos(a)*r,py+Math.sin(a)*r]};
const H=PX(HOME),pxKm=11.2*1.04/111;
const ring=(d,l)=>`<circle cx="${H[0]}" cy="${H[1]}" r="${d*pxKm}" fill="none" stroke="var(--line)" stroke-dasharray="2 4"/><text x="${H[0]+d*pxKm*.71+3}" y="${H[1]-d*pxKm*.71-3}" font-size="7.5" fill="var(--mute)" font-family="Hanken, sans-serif">${l}</text>`;
let trails='';
if(mapState.trails&&A){trails=EDGE.filter(a=>a.id===A).map(a=>{const st=[1,2,3,4,5].map(lv=>{const z=all.filter(y=>y.area===a.id&&y.level===lv&&y.region==='IN'&&coordOf(y)).sort((p,q)=>km(HOME,coordOf(p))-km(HOME,coordOf(q)))[0];return z?PX(coordOf(z)):null}).filter(Boolean);return st.length>1?`<path d="${st.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')}" fill="none" stroke="${ACOL[a.id]}" stroke-width="1.6" stroke-dasharray="4 3" opacity=".9"/>`:''}).join('')}
const offDots=off.map(p=>{const [x,y]=place(p);return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="var(--dim)" data-id3="${p.x.id}" class="md"><title>${esc(p.x.name)} (not in season)</title></circle>`}).join('');
const onDots=on.sort((p,q)=>p.x.level-q.x.level).map(p=>{const [x,y]=place(p);return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${2.6+p.x.level*.7}" fill="${ACOL[p.x.area]}" stroke="var(--bg)" stroke-width="1.2" data-id3="${p.x.id}" class="md on"><title>${esc(p.x.name)}, level ${p.x.level}, ${esc(p.x.place)}</title></circle>`}).join('');
const svg=`<svg viewBox="0 0 350 365" role="img" aria-label="Map of India: ${on.length} adventures in season in ${MON[m]}"><path d="${INDIA}" fill="var(--raise)" stroke="var(--dim)" stroke-width="1.1" stroke-linejoin="round"/><g fill="var(--raise)" stroke="var(--dim)"><circle cx="288" cy="296" r="2"/><circle cx="290" cy="303" r="2.5"/><circle cx="291" cy="312" r="2"/></g>${ring(300,'300 km')}${ring(1000,'1,000 km')}${trails}${offDots}${onDots}<circle cx="${H[0]}" cy="${H[1]}" r="3.2" fill="var(--bg)" stroke="#fff" stroke-width="1.5"/><text x="${H[0]+6}" y="${H[1]+3}" font-size="8" fill="#fff" font-family="Hanken, sans-serif" font-weight="700">Home</text></svg>`;
const list=on.map(p=>({x:p.x,d:km(HOME,p.c)})).sort((p,q)=>p.d-q.d);
const world=all.filter(x=>x.region==='W'&&x.months.includes(m)&&(!A||x.area===A));
const cnt=MON.map((n,i)=>all.filter(x=>x.region==='IN'&&x.months.includes(i)&&(!A||x.area===A)&&coordOf(x)).length),cmax=Math.max(1,...cnt);
const months=MON.map((n,i)=>{const c=cnt[i];return `<button type="button" data-mm="${i}" class="${i===m?'on':''}${i===NOW?' now':''}" aria-pressed="${i===m}" aria-label="${n}: ${c} in season"><i style="height:${(3+22*c/cmax).toFixed(1)}px"></i>${n[0]}<span>${n}</span></button>`}).join('');
box.innerHTML=`<div class="mhead"><div><span class="k">Explore by place</span><h2>${on.length} adventures in season in ${LONG[m]}${A?`: ${esc(SHORT[A]||areaName(A))}`:''}</h2><p class="k">${m===NOW?'This month. ':''}Slide through the year to see the country change. Dots in colour are in season; grey ones are waiting for theirs.</p></div></div>
<div class="mscrub" role="group" aria-label="Month">${months}</div>
<div class="mchips" role="group" aria-label="Area"><button type="button" data-ma="" class="${A?'':'on'}" aria-pressed="${!A}">All</button>${EDGE.map(a=>`<button type="button" data-ma="${a.id}" class="${A===a.id?'on':''}" aria-pressed="${A===a.id}"><i style="background:${ACOL[a.id]}"></i>${esc(SHORT[a.id]||a.name)}</button>`).join('')}<button type="button" data-mt="1" class="tr ${mapState.trails?'on':''}" aria-pressed="${mapState.trails}">Trails</button></div>
<div class="mgrid"><div class="mapwrap">${svg}${mapState.trails?`<p class="k mnote">${A?`The trail joins the nearest L1 to L5 in ${esc(areaName(A))}: the shortest way up the ladder from home.`:'Pick an area above to see its trail from L1 to L5.'}</p>`:''}</div>
<div class="mlist"><h3>Closest first</h3>${list.length?list.slice(0,mapState.full?999:12).map(({x,d})=>`<button type="button" class="ml" data-id3="${x.id}"><i style="background:${ACOL[x.area]}"></i><span><b>${esc(x.name)}</b><small>${esc(x.place)}, ${kmTxt(d)}</small></span><em>L${x.level}</em></button>`).join('')+(list.length>12&&!mapState.full?`<button type="button" class="btn ghost" data-mf="1" style="width:100%">Show all ${list.length}</button>`:''):'<p class="k">Nothing in this area is in season this month. Try another month.</p>'}
${world.length?`<h3 style="margin-top:18px">Beyond India in ${MON[m]}</h3><div class="mworld">${world.map(x=>`<button type="button" data-id3="${x.id}"><i style="background:${ACOL[x.area]}"></i>${esc(x.name)}</button>`).join('')}</div>`:''}</div></div>`;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mapBox button');if(!b)return;
if(b.dataset.mm!=null){mapState.m=+b.dataset.mm;mapState.full=false;renderMap();const n=document.querySelector(`#mapBox [data-mm="${mapState.m}"]`);if(n)n.focus()}
else if(b.dataset.ma!=null){mapState.area=b.dataset.ma;renderMap()}
else if(b.dataset.mf){mapState.full=true;renderMap()}
else if(b.dataset.mt){mapState.trails=!mapState.trails;renderMap()}});

// ---------- You model ----------
function youModelHtml(){
const n=logs.length,mode_=(arr)=>{const c={};arr.forEach(v=>{if(v!=null&&v!=='')c[v]=(c[v]||0)+1});const e=Object.entries(c).sort((a,b)=>b[1]-a[1]);return e.length?e[0]:null};
const basis=k=>k?`From ${k} log${k===1?'':'s'}`:'Not enough logs yet';
const lv=EDGE.map(a=>[a,doneLevel(a.id)]).filter(([,l])=>l>0).sort((p,q)=>q[1]-p[1]);
const advs=logs.map(l=>byId[l.adv]).filter(Boolean);
const mo=mode_(logs.map(l=>l.date?+String(l.date).slice(5,7)-1:null));
const w=mode_(logs.map(l=>l.with));
const days=advs.map(x=>x.days).sort((a,b)=>a-b),md=days.length?days[Math.floor(days.length/2)]:null;
const cost=advs.map(x=>x.cost).sort((a,b)=>a-b),mc=cost.length?cost[Math.floor(cost.length/2)]:null;
const fl=logs.filter(l=>l.fearBefore!=null&&l.fearAfter!=null),fd=fl.length?fl.reduce((s,l)=>s+(l.fearBefore-l.fearAfter),0)/fl.length:null;
const top=topTraits();
const conf=Math.min(100,Math.round((dnaState&&dnaState.answers?25:0)+n*7.5));
const tiles=[
['Highest level',lv.length?lv.slice(0,2).map(([a,l])=>`L${l} ${SHORT[a.id]||a.name}`).join(', '):'Starting fresh',lv.length?`${EDGE.length-lv.length} areas still untouched`:'Every area is open at L1'],
['Usually goes',w?w[0]:'—',basis(w?w[1]:0)],
['Typical length',md!=null?lenTxt(md):'—',basis(days.length)],
['Typical spend',mc!=null?COST[mc-1]:'—',basis(cost.length)],
['Favourite month',mo?MON[mo[0]]:'—',basis(mo?mo[1]:0)],
['Fear drop per trip',fd!=null?(fd>0?'−':'+')+Math.abs(fd).toFixed(1)+' points':'—',basis(fl.length)]];
return `<div class="panel ym"><div class="ymh"><div><h3>What Safarnama knows about you</h3><p class="k" style="margin:0">Everything Safarnama recommends comes from this. Each line says where it came from.</p></div><div class="conf" aria-label="Confidence ${conf}%"><b>${conf}%</b><small>confidence</small><i><u style="width:${conf}%"></u></i></div></div>
<div class="ymg">${tiles.map(([k,v,b])=>`<div><small>${k}</small><b>${esc(v)}</b><em>${esc(b)}</em></div>`).join('')}</div>
<p class="k" style="margin:12px 0 0">${n<3?`Log ${3-n} more adventure${3-n===1?'':'s'} and Safarnama starts comparing what makes you feel most alive.`:'Safarnama updates this every time you log an adventure.'}</p></div>`;
}

/* ===== year planner + training (Phase 5) ===== */
const BAND_COST=[1500,6000,25000,100000,300000];
const estCost=x=>{const d=(window.DOSS||{})[x.id];return d&&d.cost&&d.cost.length?d.cost.reduce((s,c)=>s+c[1],0):BAND_COST[x.cost-1]};
const inrK=n=>n>=100000?'₹'+(n/100000).toFixed(n%100000?1:0)+'L':'₹'+Math.round(n/1000)+'k';
function yearStart(){const y=profile.year||{};if(y.start)return y.start;const d=new Date();if(d.getDate()>15)d.setMonth(d.getMonth()+1,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`}
const ymOf=(start,i)=>{const [y,m]=start.split('-').map(Number);const t=y*12+m-1+i;return [Math.floor(t/12),t%12]};
function leaveFor(x,y,m,lws){const T=Math.min(x.days,60)+overhead(x);if(T<=2)return 0;let best=T-2;for(const w of lws){const d=new Date(w.from+'T00:00:00');if(d.getFullYear()===y&&d.getMonth()===m)best=Math.min(best,Math.max(0,T-w.len)+w.leave)}return best}
function buildYear(){
const Y=profile.year||{},start=yearStart(),B=+profile.budget||150000,LV=profile.leave!=null?+profile.leave:24;
const lock=Y.lock||{},skip=Y.skip||{},{scores}=dnaScores(),FM=fearMap(),lws=longWeekends();
const lvl={};EDGE.forEach(a=>lvl[a.id]=doneLevel(a.id));
const used=new Set(logs.map(l=>l.adv)),out=Array(12).fill(null);let spent=0,leave=0;const areaN={};
const take=(i,x,why,locked)=>{const [y,m]=ymOf(start,i);const c=estCost(x),lv=leaveFor(x,y,m,lws);out[i]={x,cost:c,leave:lv,why,locked,y,m};spent+=c;leave+=lv;used.add(x.id);lvl[x.area]=Math.max(lvl[x.area],x.level);areaN[x.area]=(areaN[x.area]||0)+1};
for(const i in lock){const x=byId[lock[i]];if(x&&!logs.some(l=>l.adv===x.id))take(+i,x,['You locked this in'],true)}
for(const g of goals.filter(g=>!g.done&&byId[g.adv]&&!used.has(g.adv))){const [ty,tm]=String(g.target).split('-').map(Number);const [sy,sm]=start.split('-').map(Number);const i=(ty*12+tm-1)-(sy*12+sm-1);if(i>=0&&i<12&&!out[i])take(i,byId[g.adv],['One of your goals, on its target month'],true)}
for(let i=0;i<12;i++){if(out[i])continue;const [y,m]=ymOf(start,i);const prev=out[i-1]&&out[i-1].x.area;
const left=B-spent,pace=B*(i+1)/12*1.5-spent,leftLeave=LV-leave;
const c=[];for(const x of all){if(used.has(x.id)||x.days>=30||!x.months.includes(m))continue;
const cap=Math.max(lvl[x.area]+1,FM[x.area].target||1);if(x.level>cap)continue;
const fc=FM[x.area].cells[x.level-1];if(FM[x.area].rated&&fc.z==='p')continue;
const cost=estCost(x);if(cost>left||cost>Math.max(pace,B*.25))continue;
const lv=leaveFor(x,y,m,lws);if(lv>leftLeave)continue;
let s=0,w=0;for(const k in x.dna){s+=x.dna[k]*scores[k];w+=x.dna[k]}let fit=w?s/w:50;const why=[];
if(lvl[x.area]>0&&x.level===lvl[x.area]+1){fit+=14;why.push(`Steps you up to L${x.level} in ${x.areaName}`)}
if(FM[x.area].target===x.level){fit+=10;why.push('Your stretch target')}
if(!lvl[x.area]&&!areaN[x.area]){fit+=6;why.push(`A new area: ${x.areaName}`)}
if(saved.includes(x.id)){fit+=6;why.push('On your saved list')}
if(!x.months.includes((m+1)%12)&&x.months.length<12){fit+=4;why.push(`Last chance this season`)}
fit+=x.level*3*(i/11);if(x.region==='IN')fit+=4;
if(prev===x.area)fit-=15;fit-=(areaN[x.area]||0)*7;fit-=lv*1.5;
const top=TK.slice().sort((a,b)=>scores[b]-scores[a]).slice(0,3),fed=Object.keys(x.dna).filter(k=>top.includes(k)&&x.dna[k]>=2);if(fed.length)why.push(`Feeds your ${fed.map(k=>TRAITS[k]).join(' and ')}`);
why.push(lv?`${lv} day${lv===1?'':'s'} of leave`:'Fits a weekend, no leave');
c.push({x,fit,why})}
c.sort((a,b)=>b.fit-a.fit);if(!c.length)continue;const k=(skip[i]||0)%Math.min(c.length,8);take(i,c[k].x,c[k].why,false)}
return {start,out,spent,leave,B,LV};
}
function trailSvg(P){
const W=1000,H=250,X=i=>40+i*(W-80)/11,Yl=l=>H-48-(l||0)*30;
const pts=P.out.map((p,i)=>[X(i),Yl(p?p.x.level:0)]);
let d=`M0 ${H-40} L${pts[0][0]-30} ${H-46}`;pts.forEach((p,i)=>{const q=pts[i-1]||[p[0]-30,H-46];const mx=(q[0]+p[0])/2;d+=` C${mx} ${q[1]} ${mx} ${p[1]} ${p[0]} ${p[1]}`});d+=` L${W} ${H-40}`;
const ridge=d,fill=d+` L${W} ${H} L0 ${H}Z`;
const cur=0;
return `<svg viewBox="0 0 ${W} ${H}" class="trail" role="img" aria-label="Your year as a trail: ${P.out.filter(Boolean).length} adventures across 12 months">
<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--tone)" stop-opacity=".35"/><stop offset="1" stop-color="var(--tone)" stop-opacity="0"/></linearGradient></defs>
${[1,2,3,4,5].map(l=>`<line x1="0" x2="${W}" y1="${Yl(l)}" y2="${Yl(l)}" stroke="var(--line)"/><text x="4" y="${Yl(l)-4}" font-size="10" fill="var(--mute)" font-family="Hanken, sans-serif">L${l}</text>`).join('')}
<path d="${fill}" fill="url(#tg)"/><path d="${ridge}" fill="none" stroke="var(--tone)" stroke-width="2.4" stroke-dasharray="7 5" stroke-linecap="round"/>
${P.out.map((p,i)=>{const [x,y]=pts[i];const [yy,mm]=ymOf(P.start,i);return `<text x="${x}" y="${H-12}" text-anchor="middle" font-size="12" fill="${i===cur?'#fff':'var(--mute)'}" font-family="Hanken, sans-serif">${MON[mm]}${mm===0||i===0?` ’${String(yy).slice(2)}`:''}</text>`+(p?`<g data-id3="${p.x.id}" class="tp"><circle cx="${x}" cy="${y}" r="${7+p.x.level}" fill="${ACOL[p.x.area]}" stroke="var(--bg)" stroke-width="3"/>${p.locked?`<circle cx="${x}" cy="${y}" r="${12+p.x.level}" fill="none" stroke="${ACOL[p.x.area]}" stroke-width="1.2"/>`:''}<text x="${i===0?x-10:i===11?x+10:x}" y="${y-16-p.x.level-(i%2?14:0)}" text-anchor="${i===0?'start':i===11?'end':'middle'}" font-size="11.5" fill="#fff" font-family="Hanken, sans-serif" font-weight="600">${esc(p.x.name.length>20?p.x.name.slice(0,19)+'…':p.x.name)}</text></g>`:`<circle cx="${x}" cy="${y}" r="3" fill="var(--dim)"/>`)}).join('')}
</svg>`}
// ---------- training engine ----------
const AREA_TRAIN={
mount:{a:['Zone 2 cardio',40],b:['Legs and core',35],c:['Stairs or hill repeats',30],l:['Loaded hike, 8–12 kg',180]},
snow:{a:['Zone 2 cardio',45],b:['Legs and core',35],c:['Stairs with a pack',35],l:['Long loaded hike',240]},
water:{a:['Pool swim',35],b:['Core and shoulders',30],c:['Breath-hold practice',15],l:['Long swim or open water',45]},
endur:{a:['Easy run or ride',45],b:['Strength',30],c:['Intervals',35],l:['Long run or ride',120]},
air:{a:['Easy cardio',30],b:['Core and neck',25],c:['Breathwork for fear',15],l:['Active outing',90]},
wheels:{a:['Easy cardio',30],b:['Neck, back and core',25],c:['Bike maintenance practice',30],l:['Long ride',180]},
under:{a:['Easy cardio',30],b:['Mobility and core',30],c:['Breathwork',15],l:['Scramble or rock hike',120]},
wild:{a:['Brisk walk',40],b:['Mobility',20],c:['Bird or track ID practice',20],l:['Dawn walk in a park',90]},
sky:{a:['Brisk walk',30],b:['Mobility',20],c:['Learn 3 constellations',20],l:['Night out of the city',180]},
culture:{a:['Brisk walk',30],b:['Mobility',20],c:['Language practice',20],l:['A new neighbourhood on foot',120]},
solo:{a:['Brisk walk',30],b:['Strength',25],c:['Plan-free practice day',30],l:['Solo day trip',300]},
inner:{a:['Brisk walk',30],b:['Yoga',30],c:['Sit in silence',20],l:['Phone-free half day',240]},
climb:{a:['Easy cardio',30],b:['Pull, core and fingers',35],c:['Gym bouldering technique',60],l:['Day on real rock',240]},
coast:{a:['Swim laps',35],b:['Core and shoulders',30],c:['Breath-hold or paddle practice',20],l:['Open-water swim or paddle',90]},
spect:{a:['Brisk walk',30],b:['Mobility',20],c:['Learn 5 birds or flowers by sight',20],l:['Dawn walk at a lake or hill',120]}};
function trainingFor(P){
const today_=today(),up=P.out.map((p,i)=>p&&{...p,i}).filter(Boolean);
if(!up.length)return null;
const nearHard=up.slice(0,6).sort((a,b)=>(b.x.fit-a.x.fit)||(a.i-b.i))[0];
const t=nearHard,date=`${t.y}-${String(t.m+1).padStart(2,'0')}-15`,W=weeksTo(date);
const myFit=+profile.fitness||0,gap=Math.max(0,t.x.fit-(myFit||2));
const phases=W>=10?[['Base',Math.round(W*.45)],['Build',Math.round(W*.35)],['Peak',Math.max(1,W-Math.round(W*.45)-Math.round(W*.35)-1)],['Taper',1]]:W>=4?[['Build',W-2],['Peak',1],['Taper',1]]:[['Sharpen',Math.max(1,W-1)],['Taper',1]];
const phase=phases[0][0];
const T=AREA_TRAIN[t.x.area]||AREA_TRAIN.culture;
const k={Base:1,Build:1.25,Peak:1.4,Taper:.6,Sharpen:1.15}[phase]*(1+gap*.12);
const mins=n=>Math.round(n*k/5)*5;
const sk=skillsFor(t.x).find(s=>skLevel(s.id)<s.req);
const week=[['Mon',T.a[0],mins(T.a[1]),'Builds the aerobic base everything else sits on'],['Tue',T.b[0],mins(T.b[1]),'Strength protects knees and back on the day'],['Wed','Rest or walk',20,'Adaptation happens on rest days'],['Thu',T.c[0],mins(T.c[1]),'The specific demand of this adventure'],['Fri',sk?`Dojo: ${SKBY[sk.id][1]}`:'Mobility',sk?30:20,sk?`Next step: ${SKBY[sk.id][3][skLevel(sk.id)]}`:'Keeps you loose for the weekend'],['Sat',T.l[0],mins(T.l[1]),'Your key session: rehearses the real day'],['Sun','Rest',0,'Sleep 8 hours; this is when you get fitter']];
if(phase==='Taper')week[5]=['Sat','Short easy outing',45,'Stay fresh for the trip'];
return {t,W,phase,phases,week,gap,myFit,total:week.reduce((s,d)=>s+d[2],0)};
}
function renderYear(){
const box=$('yBox');if(!box)return;
const P=buildYear(),tr=trainingFor(P);
const n=P.out.filter(Boolean).length,areas=new Set(P.out.filter(Boolean).map(p=>p.x.area)),newA=[...areas].filter(a=>!doneLevel(a)).length;
const ups=EDGE.map(a=>{const from=doneLevel(a.id),to=Math.max(from,...P.out.filter(p=>p&&p.x.area===a.id).map(p=>p.x.level));return to>from?`${SHORT[a.id]} ${from?'L'+from:'new'}→L${to}`:null}).filter(Boolean);
const pct=(a,b)=>Math.min(100,Math.round(a/Math.max(1,b)*100));
box.innerHTML=`<div class="yhero"><div class="yh"><span class="k">Your next 12 months</span><h2>${n} adventures, ${areas.size} areas${newA?`, ${newA} new`:''}</h2><p class="k">Built from your DNA, your levels, the seasons, long weekends, your budget and your leave. Lock what you love, swap what you don't; the rest re-plans itself as you log.</p></div>
<div class="tscroll" tabindex="0" role="region" aria-label="The trail. Scroll sideways">${trailSvg(P)}</div>
<div class="ystats"><div><small>Budget</small><b>${inrK(P.spent)} <em>of ${inrK(P.B)}</em></b><i><u style="width:${pct(P.spent,P.B)}%"></u></i></div><div><small>Leave</small><b>${P.leave} <em>of ${P.LV} days</em></b><i><u style="width:${pct(P.leave,P.LV)}%"></u></i></div><div><small>Levels up</small><b style="font-size:14px">${ups.length?esc(ups.slice(0,3).join(', ')):'—'}</b></div></div>
<div class="yset"><label>Yearly budget (₹)<input type="number" id="yBudget" min="10000" step="10000" value="${P.B}"></label><label>Leave days for adventure<input type="number" id="yLeave" min="0" max="60" value="${P.LV}"></label><button type="button" class="btn ghost" data-yreset="1">Re-plan from scratch</button></div></div>
<div class="ymonths">${P.out.map((p,i)=>{const [y,m]=ymOf(P.start,i);return p?`<div class="ymc ${p.locked?'lk':''}"><div class="ymt"><b>${MON[m]} ${y}</b><span>${p.cost?inrK(p.cost):''}${p.leave?`, ${p.leave}d leave`:''}</span></div><button type="button" class="ymn" data-id3="${p.x.id}"><i style="background:${ACOL[p.x.area]}"></i><span><b>${esc(p.x.name)}</b><small>${esc(p.x.areaName)}, level ${p.x.level}, ${esc(p.x.place)}</small></span></button><p class="why">${esc(p.why.slice(0,2).join('. '))}.</p><div class="yma"><button type="button" data-ylock="${i}" data-yid="${p.x.id}" aria-pressed="${p.locked}">${p.locked?'Locked ✓':'Lock'}</button>${p.locked?'':`<button type="button" data-yswap="${i}">Swap</button>`}<button type="button" data-goal="${p.x.id}">Goal</button></div></div>`:`<div class="ymc empty"><div class="ymt"><b>${MON[m]} ${y}</b></div><p class="k">Nothing fits this month's season, budget and leave. A rest month.</p></div>`}).join('')}</div>
${tr?`<div class="panel tr"><div class="trh"><div><span class="k">Training engine</span><h3>Training for ${esc(tr.t.x.name)}</h3><p class="k" style="margin:0">${tr.W} weeks away. Needs fitness ${tr.t.x.fit}/5, you're ${tr.myFit||'unrated'}${tr.myFit?'':' (set it in Expeditions)'}. ${tr.gap?`a gap of ${tr.gap}, so sessions run longer`:'no fitness gap: this keeps you there'}.</p></div><div class="tphase"><b>${tr.phase}</b><small>this block, ${Math.round(tr.total/60*10)/10} h this week</small></div></div>
<div class="tblocks">${tr.phases.map(([nm,w])=>`<div style="flex:${w}" class="${nm===tr.phase?'on':''}"><b>${nm}</b><small>${w} wk</small></div>`).join('')}<div class="tgoal"><b>Trip</b></div></div>
<div class="tweek">${tr.week.map(([d,s,mn,why])=>`<div class="${mn?'':'rest'}"><small>${d}</small><b>${esc(s)}</b><em>${mn?mn+' min':'—'}</em><p>${esc(why)}</p></div>`).join('')}</div></div>`:''}`;
}
function saveYear(y){profile=Object.assign({},profile,{year:Object.assign({start:yearStart()},profile.year||{},y)});saveProfile()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#yBox button');if(!b)return;const Y=profile.year||{};
if(b.dataset.yswap!=null){const s=Object.assign({},Y.skip||{});s[b.dataset.yswap]=(s[b.dataset.yswap]||0)+1;saveYear({skip:s})}
else if(b.dataset.ylock!=null){const l=Object.assign({},Y.lock||{});if(l[b.dataset.ylock])delete l[b.dataset.ylock];else l[b.dataset.ylock]=b.dataset.yid;saveYear({lock:l})}
else if(b.dataset.yreset){profile=Object.assign({},profile,{year:{start:yearStart()}});saveProfile()}});
document.addEventListener('change',e=>{if(e.target.id==='yBudget'){const v=Math.max(10000,+e.target.value||0);profile=Object.assign({},profile,{budget:v});saveProfile()}else if(e.target.id==='yLeave'){const v=Math.max(0,Math.min(60,+e.target.value||0));profile=Object.assign({},profile,{leave:v});saveProfile()}});

/* ===== coach, Monday brief, predictions (Phase 6) ===== */
const BAND=['under ₹2k','₹2k–10k','₹10k–50k','₹50k–2L','over ₹2L'];
const advBrief=x=>({id:x.id,name:x.name,area:x.areaName,level:x.level,place:x.place,abroad:x.region==='W',best_months:monthsTxt(x.months),cost:BAND[x.cost-1],days:x.days,fitness_needed:x.fit,risk:x.risk,done:logs.some(l=>l.adv===x.id),saved:saved.includes(x.id)});
function meSummary(){
const {scores}=dnaScores(),FM=fearMap();
return {answered_dna:!!(dnaState&&dnaState.answers),traits:Object.fromEntries(TK.map(k=>[TRAITS[k],Math.round(scores[k])])),
levels:Object.fromEntries(EDGE.map(a=>[a.name,doneLevel(a.id)])),stretch_targets:Object.fromEntries(EDGE.filter(a=>FM[a.id].target).map(a=>[a.name,'L'+FM[a.id].target])),
fitness:profile.fitness?`${profile.fitness}/5 (${FIT_TXT[profile.fitness-1]})`:'not set',budget_per_year:+profile.budget||150000,leave_days:profile.leave!=null?+profile.leave:24,
recent_logs:sortedLogs().slice(0,10).map(l=>({name:(byId[l.adv]||{}).name||l.title,date:l.date,aliveness:l.alive,with:l.with,fear_before:l.fearBefore,fear_after:l.fearAfter,notes:String(l.note||l.notes||'').slice(0,200)})),
goals:goals.filter(g=>!g.done&&byId[g.adv]).map(g=>{const r=readiness(g);return {name:byId[g.adv].name,target:g.target,readiness:r?r.total+'%':null,capped_by:r?r.gates:[]}}),
saved:saved.slice(0,15).map(id=>(byId[id]||{}).name).filter(Boolean),findings:findings()}}
const COACH_TOOLS=[
{name:'search_adventures',description:'Search Safarnama\'s library of adventures. All filters optional. Returns up to 12 matches with ids.',inputSchema:{type:'object',properties:{query:{type:'string',description:'Words to match in name, place or note'},area:{type:'string',enum:EDGE.map(a=>a.id)},month:{type:'integer',minimum:1,maximum:12,description:'Must be in season this month'},max_level:{type:'integer',minimum:1,maximum:5},region:{type:'string',enum:['IN','W']},max_cost_band:{type:'integer',minimum:1,maximum:5,description:'1 under ₹2k … 5 over ₹2L'},max_days:{type:'integer'}}},
execute:i=>{const q=String(i.query||'').toLowerCase();return all.filter(x=>(!q||(x.name+' '+x.place+' '+x.note+' '+x.areaName).toLowerCase().includes(q))&&(!i.area||x.area===i.area)&&(!i.month||x.months.includes(i.month-1))&&(!i.max_level||x.level<=i.max_level)&&(!i.region||x.region===i.region)&&(!i.max_cost_band||x.cost<=i.max_cost_band)&&(!i.max_days||x.days<=i.max_days)).slice(0,12).map(advBrief)}},
{name:'get_adventure',description:'Full details for one adventure by id: researched guide if there is one, how well it fits the user, and connected adventures.',inputSchema:{type:'object',properties:{id:{type:'string'}},required:['id']},
execute:i=>{const x=byId[i.id];if(!x)throw new Error('No adventure with that id');const d=(window.DOSS||{})[x.id],fy=forYou(x),L=links(x);
return {...advBrief(x),note:x.note,needs:x.needs,for_user:{predicted_aliveness:fy.alive,predicted_fear:fy.fear,readiness_today:fy.ready+'%',why:fy.why},
guide:d?{source_checked:!!d.v,why_season:d.why,experience:d.exp,getting_there:d.get,cost_inr:d.cost,permits:d.permit,prepare:d.prep,safety:d.risk}:null,
prepares:L.prev.map(z=>z.z.id),unlocks:L.next.map(z=>z.z.id),combine_nearby:L.combine.map(z=>z.z.id),similar:L.similar.map(z=>z.z.id)}}},
{name:'get_me',description:'The user\'s profile: DNA traits (0–100), level reached per area, stretch targets, fitness, budget, leave, recent logs, goals, saved list and findings.',inputSchema:{type:'object',properties:{}},execute:()=>meSummary()},
{name:'get_year_plan',description:'The user\'s current 12-month plan from the Year tab, with cost and leave per month and the training block.',inputSchema:{type:'object',properties:{}},
execute:()=>{const P=buildYear(),t=trainingFor(P);return {budget_used:P.spent,budget:P.B,leave_used:P.leave,leave:P.LV,months:P.out.map((p,i)=>{const [y,m]=ymOf(P.start,i);return {month:`${MON[m]} ${y}`,adventure:p?p.x.name:null,id:p?p.x.id:null,locked:p?p.locked:false,cost_inr:p?p.cost:0,leave_days:p?p.leave:0}}),training:t?{for:t.t.x.name,weeks_away:t.W,phase:t.phase,this_week:t.week.map(d=>`${d[0]}: ${d[1]} ${d[2]?d[2]+' min':''}`)}:null}}},
{name:'best_for_window',description:'Rank adventures for a free window: how many days the user has, which month it starts in, and the maximum cost band.',inputSchema:{type:'object',properties:{days:{type:'integer',minimum:1},month:{type:'integer',minimum:1,maximum:12},max_cost_band:{type:'integer',minimum:1,maximum:5}},required:['days']},
execute:i=>{const m=i.month?i.month-1:NOW,y=m<NOW?YEAR+1:YEAR;return engine({days:i.days,budget:i.max_cost_band||3,start:`${y}-${String(m+1).padStart(2,'0')}-10`}).slice(0,6).map(r=>({...advBrief(r.x),why:r.why}))}},
{name:'long_weekends',description:'Upcoming long weekends in the next year (Indian/Karnataka holidays) and the user\'s own free windows.',inputSchema:{type:'object',properties:{}},execute:()=>longWeekends().slice(0,10)}];
let coach={msgs:null,busy:false,ctl:null,err:''};
function coachLoad(){if(!coach.msgs)coach.msgs=[]}
function coachSave(){if(mode==='cloud'&&db)db.doc('state/coach').set({json:JSON.stringify(coach.msgs.slice(-30)),at:Date.now()}).catch(()=>{})}
function coachSystem(){return `You are the coach inside Safarnama, the user's travel and adventure app. The user lives in ${CITY.name}, India. Today is ${today()}.
Your job: help them choose, prepare for and grow through adventures, using their own data. Call get_me before giving personal advice. Use search_adventures, get_adventure, best_for_window, get_year_plan and long_weekends to ground every recommendation in Safarnama's library and their plan. Never invent prices, dates or permits: use the tools, and if a guide is marked source_checked false, say the details need confirming.
When you mention an adventure from the library, write its id in double brackets right after the name, like Kudremukh trek [[mount-6]], so the app can turn it into a button. Only use ids you got from a tool.
Style: warm, direct and short. The user reads on a phone. Lead with the answer, then at most 4 short bullet points or 3 short paragraphs. Use plain words. Give one clear pick when they ask what to do. Be honest about risk and readiness: if they aren't ready for something, say what to do first. For anything medical, say to check with a doctor.`}
function coachMd(t){let h=esc(t);h=h.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
h=h.replace(/\[\[([a-z]+-\d+)\]\]/g,(m,id)=>byId[id]?`<button type="button" class="cchip" data-id3="${id}"><i style="background:${ACOL[byId[id].area]}"></i>Open</button>`:'');
return h.split(/\n{2,}/).map(p=>/^\s*[-•] /m.test(p)?`<ul>${p.split('\n').filter(s=>s.trim()).map(s=>`<li>${s.replace(/^\s*[-•]\s*/,'')}</li>`).join('')}</ul>`:`<p>${p.replace(/\n/g,'<br>')}</p>`).join('')}
const COACH_STARTS=['What should I do this weekend?','Plan a 4-day trip in January under ₹20k','Am I ready for my next goal?','What\'s holding me back from levelling up?','Build me a 6-week plan for my first Himalayan trek'];
function openCoach(q){coachLoad();lastFocus=document.activeElement;sheetFor=null;
$('sheetBox').innerHTML=`<div class="coach"><div class="cohead"><div><h2 id="dTitle">Ask the coach</h2></div>${coach.msgs.length?'<button type="button" class="edit" id="cClear">New chat</button>':''}</div>
<div class="cmsgs" id="cMsgs" aria-live="polite"></div>
<form class="cform" id="cForm"><textarea id="cIn" rows="1" placeholder="Ask about a trip, your plan, fear, training…" aria-label="Message"></textarea><button class="btn" type="submit" id="cSend">Send</button></form></div>`;
$('sheet').classList.add('on');$('sheet').scrollTop=0;coachDraw();
$('cForm').addEventListener('submit',e=>{e.preventDefault();coachSend($('cIn').value)});
$('cIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();coachSend($('cIn').value)}});
const cl=$('cClear');if(cl)cl.addEventListener('click',()=>{if(coach.ctl)coach.ctl.abort();coach.msgs=[];coachSave();openCoach()});
if(q)coachSend(q)}
function coachDraw(){const box=$('cMsgs');if(!box)return;
box.innerHTML=coach.msgs.length?coach.msgs.map(m=>`<div class="cm ${m.role}">${m.role==='user'?`<p>${esc(m.content)}</p>`:coachMd(m.content||'…')}</div>`).join('')+(coach.err?`<p class="cerr">${esc(coach.err)}</p>`:''):`<div class="cempty"><p>Your coach knows your DNA, levels, fears, goals, budget and plan, and Safarnama's whole library. Ask anything.</p><div class="cstarts">${COACH_STARTS.map(s=>`<button type="button" data-cq="${esc(s)}">${esc(s)}</button>`).join('')}</div>${sampler?'':'<p class="k">The coach is Claude, and here it runs on your own Claude API key. Add one to switch it on; it stays on this phone.</p><button type="button" class="btn" data-key="1">Add a key</button>'}</div>`;
box.scrollTop=box.scrollHeight;const s=$('cSend');if(s){s.disabled=coach.busy||!sampler;s.textContent=coach.busy?'…':'Send'}}
async function coachSend(text){text=String(text||'').trim();if(!text||coach.busy||!sampler)return;
coach.err='';coach.msgs.push({role:'user',content:text});const a={role:'assistant',content:''};coach.msgs.push(a);coach.busy=true;if($('cIn'))$('cIn').value='';coachDraw();
const input=coach.msgs.slice(0,-1).slice(-12).filter(m=>m.content).map(m=>({role:m.role,content:m.content}));while(input.length&&input[0].role!=='user')input.shift();
input[0]={role:'user',content:coachSystem()+'\n\n---\n\nUser: '+input[0].content};
coach.ctl=new AbortController();
try{const r=await sampler(input,{signal:coach.ctl.signal,cache:false,tools:COACH_TOOLS,modelTier:'default',onText:({text})=>{a.content=text;coachDraw()}});a.content=(r.text||'').trim()||'I couldn\'t find an answer to that. Try asking it another way.';if(r.truncated)a.content+='\n\n(Cut short.)'}
catch(e){a.content=e.text||'';const m={cancelled:'Stopped.',not_granted:'Your Claude key was not accepted. Check it in Settings.',rate_limited:'Too many requests right now. Try again in a minute.',capped:'That is today’s limit for Claude. It starts again tomorrow.',refused:'The coach couldn\'t answer that one.'};coach.err=m[e.code]||'Couldn\'t reach the coach right now. Try again later.';if(!a.content)coach.msgs.pop();if(e.code==='not_granted'||e.code==='sampling_disabled')sampler=null}
coach.busy=false;coachSave();coachDraw()}
document.addEventListener('click',e=>{const q=e.target.closest&&e.target.closest('[data-cq]');if(q){if($('cMsgs'))coachSend(q.dataset.cq);else openCoach(q.dataset.cq);return}const o=e.target.closest&&e.target.closest('[data-coach]');if(o)openCoach()});

// ---------- Monday brief ----------
function weekKey(){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)}
function weekBriefHtml(){
const wk=weekKey(),P=buildYear(),tr=trainingFor(P),items=[];
const nxt=P.out.find(Boolean);if(nxt)items.push(['Next on your trail',`${nxt.x.name}, ${MON[nxt.m]} ${nxt.y}`,nxt.x.id]);
if(tr){const key=tr.week.find(d=>d[0]==='Sat');items.push(['Training this week',`${tr.phase} block for ${tr.t.x.name}: ${Math.round(tr.total/60*10)/10} h, key session ${key[1].toLowerCase()} on Saturday`,null])}
const lw=longWeekends().find(w=>daysUntil(w.from)>=0&&daysUntil(w.from)<=60);if(lw)items.push(['Long weekend ahead',`${lw.name}: ${fmtDate(lw.from)} to ${fmtDate(lw.to)} (${lw.len} days${lw.leave?`, ${lw.leave} day${lw.leave>1?'s':''} of leave`:''})`,null]);
const closing=saved.map(id=>byId[id]).filter(x=>x&&inSeason(x)&&!x.months.includes((NOW+1)%12)&&!logs.some(l=>l.adv===x.id))[0];if(closing)items.push(['Season closing',`${closing.name} is out of season after ${MON[NOW]}`,closing.id]);

const B=(profile.brief||{});const note=B.week===wk?B.text:'';
return `<div class="card brief"><div class="rdh two2"><b>Monday brief</b><span>Week of ${fmtDate(wk)}</span></div>
<ul class="blist">${items.map(([k,v,id])=>`<li><small>${esc(k)}</small>${id?`<button type="button" data-id3="${id}">${esc(v)}</button>`:`<span>${esc(v)}</span>`}</li>`).join('')}</ul>
${note?`<div class="bnote">${coachMd(note)}</div>`:''}
<div class="row" style="margin-top:12px">${sampler?`<button class="btn ghost" type="button" id="bWrite">${note?'Rewrite the coach\'s note':'Get the coach\'s note for this week'}</button>`:''}<button class="btn ghost" type="button" data-coach="1">Ask the coach</button></div><p class="k" id="bMsg" style="margin:8px 0 0"></p></div>`}
document.addEventListener('click',async e=>{if(!(e.target&&e.target.id==='bWrite')||!sampler)return;const b=e.target;b.disabled=true;b.textContent='Writing…';
try{const r=await sampler(`You are the coach inside Safarnama, a travel and adventure app. Write this user's Monday note for the week of ${weekKey()}: 3 or 4 short sentences, warm and specific, no greeting line, no headings. Pick the one thing that matters most this week (training, a booking deadline, a season closing, a long weekend, or a fear to work on) and say exactly what to do. Mention at most two adventures, each followed by its id in double brackets like [[mount-6]]. Use only facts below.\n\nUSER DATA:\n${JSON.stringify(meSummary())}\n\nYEAR PLAN:\n${JSON.stringify(COACH_TOOLS[3].execute())}\n\nLONG WEEKENDS:\n${JSON.stringify(longWeekends().slice(0,4))}`,{cache:false,modelTier:'quick'});
profile=Object.assign({},profile,{brief:{week:weekKey(),text:r.text.trim()}});saveProfile()}
catch(err){b.disabled=false;b.textContent='Try again';const m=$('bMsg');if(m)m.textContent=err.code==='rate_limited'?'Too many requests right now. Try again in a while.':'Couldn\'t write it right now.';if(err.code==='not_granted')sampler=null}});

// ---------- predictions ----------
function predAlive(x,exclude){const {scores}=dnaScores();let s=0,w=0;for(const k in x.dna){s+=x.dna[k]*scores[k];w+=x.dna[k]}const fit=w?s/w:50;let a=Math.min(10,Math.max(1,3.5+fit/100*6));const al=logs.filter(l=>l.area===x.area&&l.id!==exclude);if(al.length>=2)a=(a+al.reduce((t,l)=>t+(+l.alive||0),0)/al.length)/2;return a}
function predictHtml(){
const pts=logs.filter(l=>byId[l.adv]&&l.alive).map(l=>({l,x:byId[l.adv],p:predAlive(byId[l.adv],l.id),a:+l.alive}));
if(pts.length<2)return `<div class="panel"><h3>How well Safarnama predicts you</h3><p class="k" style="margin:0">Every adventure shows a predicted aliveness score. After 2 logs, Safarnama checks those predictions against how alive you actually felt and shows where it's wrong about you (${pts.length} of 2 so far).</p></div>`;
const mae=pts.reduce((s,p)=>s+Math.abs(p.a-p.p),0)/pts.length;
const by={};pts.forEach(p=>(by[p.x.area]=by[p.x.area]||[]).push(p.a-p.p));
const ins=Object.entries(by).map(([a,d])=>[a,d.reduce((s,v)=>s+v,0)/d.length,d.length]).filter(([,v])=>Math.abs(v)>=1).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1])).slice(0,3).map(([a,v,n])=>`${areaName(a)} lands ${v>0?'+':'−'}${Math.abs(v).toFixed(1)} ${v>0?'above':'below'} prediction across ${n} log${n>1?'s':''}: ${v>0?'it lights you up more than your DNA suggests':'it does less for you than your DNA suggests'}.`);
const sur=pts.slice().sort((p,q)=>(q.a-q.p)-(p.a-p.p))[0];if(sur&&sur.a-sur.p>=1.5)ins.push(`Biggest surprise: ${sur.x.name} (felt ${sur.a}, predicted ${sur.p.toFixed(1)}).`);
const S=200,P=v=>18+(v-1)/9*(S-30);
return `<div class="panel pred"><div class="ymh" style="display:flex;justify-content:space-between;gap:12px"><div><h3>How well Safarnama predicts you</h3><p class="k" style="margin:0">Each dot is a logged adventure: what Safarnama predicts versus how alive you felt. On the line means Safarnama read you right.</p></div><div class="conf"><b>±${mae.toFixed(1)}</b><small>average miss, out of 10</small></div></div>
<div class="pgrid"><svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Predicted versus felt aliveness for ${pts.length} adventures"><rect x="18" y="12" width="${S-30}" height="${S-30}" fill="none" stroke="var(--line)"/><line x1="${P(1)}" y1="${S-P(1)}" x2="${P(10)}" y2="${S-P(10)}" stroke="var(--dim)" stroke-dasharray="3 3"/>
${pts.map(p=>`<circle cx="${P(p.p).toFixed(1)}" cy="${(S-P(p.a)).toFixed(1)}" r="5" fill="${ACOL[p.x.area]}" stroke="var(--bg)" stroke-width="1.5"><title>${esc(p.x.name)}: predicted ${p.p.toFixed(1)}, felt ${p.a}</title></circle>`).join('')}
<text x="${S/2}" y="${S-1}" text-anchor="middle" font-size="8.5" fill="var(--mute)" font-family="Hanken, sans-serif">predicted →</text><text x="7" y="${S/2}" font-size="8.5" fill="var(--mute)" font-family="Hanken, sans-serif" transform="rotate(-90 7 ${S/2})" text-anchor="middle">felt →</text></svg>
<ul class="finds">${ins.length?ins.map(t=>`<li>${esc(t)}</li>`).join(''):'<li>No big misses yet: Safarnama reads you within a point in every area so far.</li>'}<li>Safarnama already blends your logged aliveness into future predictions for each area, so these misses shrink as you log.</li></ul></div></div>`}

/* ===== app ===== */
const LEVELS=['First taste','Building','Stretch','Serious','Lifetime peak'];
const LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const COST=['Under ₹2k','₹2k–10k','₹10k–50k','₹50k–2L','Over ₹2L'];
const TRAITS={T:'Thrill',A:'Awe',S:'Solitude',O:'Social',M:'Mastery',E:'Endurance',D:'Discomfort',N:'Novelty'};
const WITH=['Solo','Friends','Partner','Family','Group or club'];
const FIRSTS=['New place','New food','New skill','Faced a fear','New people'];
const REPEAT=['Yes','Maybe','No'];
const NOW=new Date().getMonth(),YEAR=new Date().getFullYear();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const all=[];
for(const a of EDGE)a.items.forEach((t,i)=>{const months=t[4]==='*'?[0,1,2,3,4,5,6,7,8,9,10,11]:[...t[4]].map(c=>c.charCodeAt(0)-97);const dna={};(t[10].match(/[A-Z]\d/g)||[]).forEach(p=>dna[p[0]]=+p[1]);all.push({id:a.id+'-'+(i+1),area:a.id,areaName:a.name,name:t[0],level:t[1],place:t[2],region:t[3],months,cost:t[5],days:t[6],fit:t[7],risk:t[8],needs:t[9],dna,note:t[11]})});
const byId=Object.fromEntries(all.map(x=>[x.id,x]));
const areaName=id=>(EDGE.find(a=>a.id===id)||{}).name||'';
const lenOf=d=>d<=1?'day':d<=3?'wk':d<=30?'exp':'long';
const lenTxt=d=>d<=1?'1 day':d>=365?'A year':d+' days';
const inSeason=x=>x.months.includes(NOW);
const fmtDate=s=>{const p=String(s||'').split('-');return p.length===3?`${+p[2]} ${HOST.month(+p[1]-1)} ${p[0]}`:''};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};

// ---------- state + storage ----------
let saved=[],logs=[],db=null,assets=null,mode='loading',dnaState=null,dnaLoaded=false,fearState=null,fearLoaded=false,snaps=null,snapsLoaded=false,goals=[],skills={levels:{},practice:{}},profile={},trips=[],book={};
const local={get(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function setSync(t){$('sync').textContent=t}

async function initStore(){
db=HOST.use('db');assets=HOST.use('assets');sampler=HOST.use('sample');mode='cloud';
const tell=()=>setSync(HOST.status());HOST.on(tell);tell();
let first=11,ready;const up=new Promise(r=>ready=r),got=()=>{if(first>0&&--first===0){renderAll();ready()}else if(first<=0)renderAll()};
db.doc('state/coach').onSnapshot(s=>{if(!coach.busy&&s.exists)try{const m=JSON.parse(s.data().json||'[]');if(Array.isArray(m)){coach.msgs=m;if($('cMsgs'))coachDraw()}}catch(e){}got()});
db.collection('logs').onSnapshot(s=>{logs=s.docs.map(d=>Object.assign({id:d.id},d.data()));got()});
db.collection('goals').onSnapshot(s=>{goals=s.docs.map(d=>Object.assign({id:d.id},d.data()));got()});
db.collection('trips').onSnapshot(s=>{trips=s.docs.map(d=>Object.assign({id:d.id},d.data()));got()});
db.doc('state/dna').onSnapshot(s=>{dnaState=s.exists?s.data():null;dnaLoaded=true;got()});
db.doc('state/fear').onSnapshot(s=>{fearState=s.exists?s.data():null;fearLoaded=true;got()});
db.doc('state/snaps').onSnapshot(s=>{snaps=s.exists?(s.data().q||{}):{};snapsLoaded=true;got()});
db.doc('state/skills').onSnapshot(s=>{skills=Object.assign({levels:{},practice:{}},s.exists?s.data():{});got()});
db.doc('state/book').onSnapshot(s=>{book=s.exists?s.data():{};got()});
db.doc('state/profile').onSnapshot(s=>{profile=s.exists?s.data():{};got()});
db.doc('state/saved').onSnapshot(s=>{saved=(s.exists&&s.data().ids||[]).filter(id=>byId[id]);got()});
return up}
async function writeSaved(){if(mode==='cloud'){try{await db.doc('state/saved').set({ids:saved})}catch(e){}}else local.set('edge-saved',saved)}
async function writeLog(obj){if(mode==='cloud')await db.collection('logs').doc(obj.id).set(obj);else{const i=logs.findIndex(l=>l.id===obj.id);if(i<0)logs.push(obj);else logs[i]=obj;local.set('edge-logs',logs);renderAll()}}
async function removeLog(id){if(mode==='cloud')await db.collection('logs').doc(id).delete();else{logs=logs.filter(l=>l.id!==id);local.set('edge-logs',logs);renderAll()}}

// ---------- helpers on logs ----------
const sortedLogs=()=>logs.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const logsFor=(area,level)=>logs.filter(l=>l.area===area&&+l.level===level);
const doneLevel=area=>Math.max(0,...logs.filter(l=>l.area===area).map(l=>+l.level||0));

// ---------- tree ----------
function drawTree(){
let h='<div></div>'+LEVELS.map((l,i)=>`<div class="th"><b>L${i+1}</b><span>${l}</span></div>`).join('');
for(const a of EDGE){
const top=doneLevel(a.id),next=Math.min(5,top+1),n=logs.filter(l=>l.area===a.id).length;
h+=`<div class="area">${esc(a.name)}${n?`<small>${n} logged</small>`:''}</div>`;
for(let lv=1;lv<=5;lv++){
const items=all.filter(x=>x.area===a.id&&x.level===lv);
const done=logsFor(a.id,lv).length>0,sv=items.some(x=>saved.includes(x.id)),ns=items.some(inSeason);
h+=`<div class="cell ${lv<=top?'lit':''}"><button class="node ${done?'done':''} ${!done&&lv===next?'next':''}" type="button" data-a="${a.id}" data-l="${lv}" aria-label="${esc(a.name)} level ${lv}${done?', done':''}">${lv}${ns?'<span class="dot"></span>':''}${sv?'<span class="sv">★</span>':''}</button></div>`}}
$('tree').innerHTML=h;
const n=all.filter(inSeason).length;
$('seasonTitle').textContent=`In season in ${MON[NOW]}`;
$('seasonText').textContent=`${n} of ${all.length} adventures are at their best this month, ${all.filter(x=>inSeason(x)&&x.level<=2).length} of them at Level 1–2.`;
}
$('tree').addEventListener('click',e=>{const b=e.target.closest('.node');if(!b)return;clearF();$('fArea').value=b.dataset.a;$('fLevel').value=b.dataset.l;go('library');renderList()});
$('seasonBtn').addEventListener('click',()=>{clearF();$('fMonth').value=String(NOW);go('library');renderList()});

// ---------- library ----------
$('fArea').innerHTML='<option value="">All areas</option>'+EDGE.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
$('fLevel').innerHTML+=LEVELS.map((l,i)=>`<option value="${i+1}">L${i+1} ${l}</option>`).join('');
$('fMonth').innerHTML+=MON.map((m,i)=>`<option value="${i}">${m}${i===NOW?' (now)':''}</option>`).join('');
const F=['q','fArea','fLevel','fMonth','fRegion','fLen'];
function clearF(){F.forEach(id=>$(id).value='')}
F.forEach(id=>$(id).addEventListener('input',renderList));
$('reset').addEventListener('click',()=>{clearF();renderList()});
function card(x){
const on=saved.includes(x.id),done=logs.some(l=>l.adv===x.id);
return `<div class="card" data-id="${x.id}"><div class="cpc">${pcCached(x,320,120)}</div><button class="star ${on?'on':''}" type="button" data-star="${x.id}" aria-label="${on?'Remove from':'Save to'} saved" aria-pressed="${on}">${on?'★':'☆'}</button>
<span class="k">${esc(x.areaName)}</span><h3><button type="button" class="cbtn">${esc(x.name)}</button></h3><span class="k">${esc(x.place)}</span>
<div class="facts">${done?'<span class="chip done">Done</span>':''}${(window.DOSS||{})[x.id]?'<span class="chip w">Full guide</span>':''}<span class="chip lv">L${x.level} ${LEVELS[x.level-1]}</span>${x.region==='W'?'<span class="chip w">Abroad</span>':''}<span class="chip">${lenTxt(x.days)}</span><span class="chip">${COST[x.cost-1]}</span>${inSeason(x)?'<span class="chip w">In season</span>':''}</div>${(w=>w?`<p class="why">${esc(w)}</p>`:'')(whyShort(x))}</div>`}
function renderGuides(){const g=$('guides');if(!g||g.dataset.done)return;g.dataset.done='1';g.innerHTML=`<div class="gh"><b>Area guides</b><span class="k">${Object.keys(window.GUIDES||{}).length} of ${EDGE.length} ready</span></div><div class="gt">${EDGE.map(a=>{const ok=(window.GUIDES||{})[a.id];const x=all.find(z=>z.area===a.id&&z.level===3);return `<button type="button" class="gtile ${ok?'':'soon'}" ${ok?`data-guide="${a.id}"`:'disabled'}><span class="gpc">${pcCached(x,200,90)}</span><span class="gn">${esc(a.name)}</span><small>${ok?'Read the guide':'Coming soon'}</small></button>`}).join('')}</div>`}
function renderList(){renderGuides();
const q=$('q').value.trim().toLowerCase(),a=$('fArea').value,l=$('fLevel').value,m=$('fMonth').value,r=$('fRegion').value,len=$('fLen').value;
const res=all.filter(x=>(!q||(x.name+' '+x.place+' '+x.areaName+' '+x.note).toLowerCase().includes(q))&&(!a||x.area===a)&&(!l||x.level===+l)&&(m===''||x.months.includes(+m))&&(!r||x.region===r)&&(!len||lenOf(x.days)===len));
res.sort((p,q2)=>p.level-q2.level||p.region.localeCompare(q2.region)||p.cost-q2.cost);
$('count').textContent=`${res.length} adventure${res.length===1?'':'s'}`;
$('list').innerHTML=res.length?res.map(card).join(''):'<div class="empty">Nothing matches these filters. Try a different month or clear the filters.</div>';
}
function renderSaved(){
const res=saved.map(id=>byId[id]).filter(Boolean).sort((p,q)=>p.level-q.level);
$('savedList').innerHTML=res.length?res.map(card).join(''):'<div class="empty">Nothing saved yet. Tap the star on any adventure to start your list.</div>';
}
function toggle(id){const i=saved.indexOf(id);if(i<0)saved.push(id);else saved.splice(i,1);writeSaved();renderAll();if(sheetFor)openSheet(sheetFor)}

// ---------- logbook ----------
function renderLogbook(){
const L=sortedLogs();
const areas=new Set(logs.map(l=>l.area)).size;
const avg=logs.length?(logs.reduce((s,l)=>s+(+l.alive||0),0)/logs.length).toFixed(1):'–';
const ym=`${YEAR}-${String(NOW+1).padStart(2,'0')}`;
const firstsMonth=logs.filter(l=>String(l.date).startsWith(ym)).reduce((s,l)=>s+((l.firsts||[]).length),0);
const fearLogs=logs.filter(l=>l.fearBefore!=null&&l.fearAfter!=null);
const drop=fearLogs.length?(fearLogs.reduce((s,l)=>s+(l.fearBefore-l.fearAfter),0)/fearLogs.length).toFixed(1):'–';
$('stats').innerHTML=[[logs.length,'adventures logged'],[`${areas}/${EDGE.length}`,'areas explored'],[avg,'average aliveness'],[firstsMonth,`firsts in ${MON[NOW]}`],[drop==='–'?'–':(drop>0?'−':'')+Math.abs(drop),'average fear drop']].map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${s}</span></div>`).join('');
const n=Math.min(10,logs.length);
$('disc').innerHTML=n<10?`<p><strong>Discovery phase: ${n} of 10.</strong> Your first 10 adventures teach Safarnama what makes you feel alive. Spread them across different areas: so far you've tried ${areas} of ${EDGE.length}.</p><div class="track">${Array.from({length:10},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`:`<p><strong>Discovery phase complete.</strong> Safarnama now has enough of your logs to start reading your adventure DNA.</p><div class="track">${'<i class="on"></i>'.repeat(10)}</div>`;
$('entries').innerHTML=L.length?(()=>{let last='';return L.map(l=>{const k=String(l.date).slice(0,7),mh=k!==last?`<h3 class="emon">${MON[+k.slice(5)-1]||''} ${k.slice(0,4)}</h3>`:'';last=k;return mh+entry(l)}).join('')})():`<div class="empty">Your logbook is empty. Your first adventure goes here: even a sunrise at Nandi Hills counts.<div class="row" style="justify-content:center;margin-top:14px"><button class="btn" type="button" data-new="1">Log your first adventure</button></div></div>`;
}
function entry(l){
const x=byId[l.adv];
const title=x?x.name:l.title,place=l.place||(x?x.place:'');
const photos=(l.photos||[]).filter(p=>typeof p==='string'&&/^[\w-]+$/.test(p));
return `<article class="entry">${x?`<button type="button" class="epc" data-id2="${x.id}" aria-label="Open ${esc(title)}">${pcCached(x,320,200)}<span class="ealive"><b>${esc(l.alive)}</b><small>/10 alive</small></span></button>`:`<div class="alive"><b>${esc(l.alive)}</b><span>out of 10 for feeling alive</span></div>`}<div>
<span class="k">${esc(fmtDate(l.date))}${l.days>1?`, ${esc(l.days)} days`:''}${l.area&&areaName(l.area)?', ':''}${l.area&&areaName(l.area)?esc(areaName(l.area)):''}${l.level?`, level ${esc(l.level)}`:''}</span>
<h3>${esc(title)}</h3><div class="k">${[place,l.with].filter(Boolean).map(esc).join(', ')}</div>
${l.moment?`<p class="moment">“${esc(l.moment)}”</p>`:''}
<div class="facts" style="margin-top:6px">${l.fearBefore!=null&&l.fearAfter!=null?`<span class="fear">Fear <b>${esc(l.fearBefore)}</b> before → <b>${esc(l.fearAfter)}</b> after</span>`:''}${l.repeat?`<span class="chip">Again? ${esc(l.repeat)}</span>`:''}${(l.firsts||[]).map(f=>`<span class="chip lv">${esc(f)}</span>`).join('')}</div>
${l.notes?`<p class="notes">${esc(l.notes)}</p>`:''}
${photos.length?`<div class="thumbs">${photos.map(p=>`<img data-blob="${p}" alt="Photo from ${esc(title)}" loading="lazy">`).join('')}</div>`:''}
${l.debrief&&l.debrief.q&&l.debrief.q[4]?`<p class="notes"><strong style="color:var(--ink)">Bringing back:</strong> ${esc(l.debrief.q[4])}</p>`:''}
<div class="row" style="margin-top:4px">${!l.debrief?`<button class="btn" type="button" data-debrief="${esc(l.id)}" style="min-height:38px;padding:6px 14px">${daysUntil(String(l.date))>=-7?'Debrief while it\'s fresh':'Debrief'}</button>`:`<button class="edit" type="button" data-debrief="${esc(l.id)}" style="margin:0">Debrief ✓</button>`}<button class="edit" type="button" data-story="${esc(l.id)}" style="margin:0">${l.story?'Read story':'Write story'}</button><button class="edit" type="button" data-edit="${esc(l.id)}" style="margin:0">Edit</button></div></div></article>`}

// ---------- log form ----------
function advOptions(sel){return '<option value="">Choose from the library…</option><option value="custom"'+(sel==='custom'?' selected':'')+'>My own adventure (not in the library)</option>'+EDGE.map(a=>`<optgroup label="${esc(a.name)}">${all.filter(x=>x.area===a.id).map(x=>`<option value="${x.id}" ${x.id===sel?'selected':''}>Level ${x.level}, ${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}
let editing=null,pendingFiles=[];
function openForm(opts){
const l=opts.log||{};editing=opts.log&&!opts.fresh?l.id:null;pendingFiles=[];
const adv=l.adv||opts.adv||'',custom=!!(opts.log&&!l.adv);
const radio=(name,list,val)=>`<div class="seg">${list.map(v=>`<label><input type="radio" name="${name}" value="${esc(v)}" ${v===val?'checked':''}>${esc(v)}</label>`).join('')}</div>`;
const range=(id,label,hint,val)=>`<label for="${id}"><span class="rv"><span>${label} <small>${hint}</small></span><output id="${id}o">${val}</output></span><input type="range" id="${id}" min="1" max="10" value="${val}"></label>`;
$('sheetBox').innerHTML=`<span class="k">${editing?'Edit entry':'New logbook entry'}</span><h2 id="dTitle">${editing?'Edit this adventure':'Log an adventure'}</h2>
<form class="log" id="logForm" novalidate>
<label>Adventure<select id="lgAdv">${advOptions(custom?'custom':adv)}</select></label>
<div id="customBox" style="display:${custom?'grid':'none'};gap:12px">
<label>What did you do?<input id="lgTitle" value="${esc(l.title||'')}" placeholder="e.g. Sunrise ride to Avalabetta"></label>
<div class="two"><label>Area<select id="lgArea">${EDGE.map(a=>`<option value="${a.id}" ${a.id===l.area?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
<label>Level<select id="lgLevel">${LEVELS.map((n,i)=>`<option value="${i+1}" ${+l.level===i+1?'selected':''}>L${i+1} ${n}</option>`).join('')}</select></label></div>
</div>
<div class="two"><label>Date<input type="date" id="lgDate" value="${esc(l.date||today())}" max="${today()}"></label>
<label>Days<input type="number" id="lgDays" min="1" max="400" value="${esc(l.days||(byId[adv]?Math.min(byId[adv].days,60):1))}"></label></div>
<label>Where exactly? <small>optional</small><input id="lgPlace" value="${esc(l.place||'')}" placeholder="Town, trail or spot"></label>
<fieldset><legend>Who with</legend>${radio('lgWith',WITH,l.with||'Solo')}</fieldset>
${range('lgAlive','How alive did you feel?','1 flat, 10 most alive ever',l.alive||7)}
${range('lgFb','Fear before','1 calm, 10 terrified',l.fearBefore||5)}
${range('lgFa','Fear after','how scary would it feel now?',l.fearAfter||3)}
<fieldset><legend>Would you do it again?</legend>${radio('lgRep',REPEAT,l.repeat||'Yes')}</fieldset>
<label>Most alive moment <small>one line</small><input id="lgMoment" maxlength="200" value="${esc(l.moment||'')}" placeholder="The second the raft dropped into the first rapid"></label>
<fieldset><legend>Firsts on this trip</legend><div class="seg">${FIRSTS.map(f=>`<label><input type="checkbox" name="lgFirst" value="${esc(f)}" ${(l.firsts||[]).includes(f)?'checked':''}>${esc(f)}</label>`).join('')}</div></fieldset>
<label>Notes <small>what happened, what you learned</small><textarea id="lgNotes" rows="4">${esc(l.notes||'')}</textarea></label>
${mode==='cloud'&&assets?`<label>Photos <small>${(l.photos||[]).length?`${(l.photos||[]).length} attached; new ones are added`:'up to 6'}</small><input type="file" id="lgPhotos" accept="image/*" multiple></label>`:''}
<p class="err" id="lgErr" role="alert"></p>
<div class="row"><button class="btn" type="submit" id="lgSave">${editing?'Save changes':'Save to logbook'}</button><button class="btn ghost" type="button" id="close">Cancel</button>${editing?'<button class="btn danger" type="button" id="lgDel">Delete</button>':''}</div>
</form>`;
showSheet(null);
const sync=()=>{for(const id of ['lgAlive','lgFb','lgFa'])$(id+'o').textContent=$(id).value};
['lgAlive','lgFb','lgFa'].forEach(id=>$(id).addEventListener('input',sync));
$('lgAdv').addEventListener('change',()=>{const v=$('lgAdv').value;$('customBox').style.display=v==='custom'?'grid':'none';if(byId[v])$('lgDays').value=Math.min(byId[v].days,60)});
const ph=$('lgPhotos');if(ph)ph.addEventListener('change',()=>{pendingFiles=[...ph.files].slice(0,6)});
$('logForm').addEventListener('submit',e=>{e.preventDefault();saveForm(l)});
const del=$('lgDel');if(del)del.addEventListener('click',async()=>{if(del.dataset.sure){del.disabled=true;try{await removeLog(editing);closeSheet()}catch(err){$('lgErr').textContent='Couldn\'t delete right now. Try again.';del.disabled=false}}else{del.dataset.sure='1';del.textContent='Tap again to delete'}});
}
function shrink(file){return new Promise(res=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),'image/jpeg',.85)};img.onerror=()=>{URL.revokeObjectURL(u);res(file)};img.src=u})}
async function saveForm(prev){
const adv=$('lgAdv').value,err=$('lgErr');err.textContent='';
if(!adv){err.textContent='Choose an adventure, or pick "My own adventure".';return}
const x=byId[adv];
if(adv==='custom'&&!$('lgTitle').value.trim()){err.textContent='Give your adventure a name.';return}
const date=$('lgDate').value;if(!date){err.textContent='Add the date.';return}
const btn=$('lgSave');btn.disabled=true;btn.textContent='Saving…';
const obj={id:editing||('log-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),
adv:x?adv:null,title:x?x.name:$('lgTitle').value.trim(),area:x?x.area:$('lgArea').value,level:x?x.level:+$('lgLevel').value,
date,days:Math.max(1,+$('lgDays').value||1),place:$('lgPlace').value.trim(),
with:(document.querySelector('input[name=lgWith]:checked')||{}).value||'Solo',
alive:+$('lgAlive').value,fearBefore:+$('lgFb').value,fearAfter:+$('lgFa').value,
repeat:(document.querySelector('input[name=lgRep]:checked')||{}).value||'',
moment:$('lgMoment').value.trim(),notes:$('lgNotes').value.trim(),
firsts:[...document.querySelectorAll('input[name=lgFirst]:checked')].map(i=>i.value),
photos:(prev.photos||[]).slice(),created:prev.created||new Date().toISOString(),updated:new Date().toISOString()};
try{
if(pendingFiles.length&&assets){for(const f of pendingFiles){btn.textContent=`Uploading photo ${obj.photos.length+1}…`;const r=await assets.upload(await shrink(f));if(r&&r.id)obj.photos.push(r.id)}}
await writeLog(obj);if(finishingTrip){const tt=trips.find(z=>z.id===finishingTrip);finishingTrip=null;if(tt){try{await writeTrip(Object.assign({},tt,{status:'done'}))}catch(e){}}}for(const g of goals.filter(g=>g.adv&&g.adv===obj.adv&&!g.done)){try{await writeGoal(Object.assign({},g,{done:true,doneOn:obj.date}))}catch(e){}}

if(task){closeSheet();HOST.say('Logged')}else{closeSheet();go('logbook')}
}catch(e){err.textContent=e&&e.code==='quota_exceeded'?'Your storage is full. Remove some photos or entries.':'Couldn\'t save right now. Check your connection and try again.';btn.disabled=false;btn.textContent=editing?'Save changes':'Save to logbook'}
}

// ---------- detail sheet ----------
let lastFocus=null,sheetFor=null;
function openSheet(id){HOST.adventure(id)}
function showSheet(id){sheetFor=null;$('sheet').classList.add('on');$('sheet').scrollTop=0}
function closeSheet(){if(coach.ctl)coach.ctl.abort();$('sheet').classList.remove('on');if(task){task='';if(trail.length)route();else HOST.leave()}sheetFor=null;openGoalId=null;finishingTrip=null;editing=null;if(lastFocus&&document.contains(lastFocus))lastFocus.focus()}
document.addEventListener('click',e=>{
const s=e.target.closest('[data-star]');if(s){e.stopPropagation();toggle(s.dataset.star);return}
const i3=e.target.closest('[data-id3]');if(i3){openSheet(i3.dataset.id3);return}
const gd=e.target.closest('[data-guide]');if(gd){lastFocus=gd;openGuide(gd.dataset.guide);return}
const dbb=e.target.closest('[data-debrief]');if(dbb){lastFocus=dbb;openDebrief(dbb.dataset.debrief);return}
const sty=e.target.closest('[data-story]');if(sty&&!e.target.closest('#bBox')){lastFocus=sty;openStory(sty.dataset.story);return}
const ptr=e.target.closest('[data-plantrip]');if(ptr){openTrip(null,ptr.dataset.plantrip);return}
const gl=e.target.closest('[data-goal]');if(gl){const ex=goals.find(g=>g.adv===gl.dataset.goal&&!g.done);if(ex)openGoal(ex.id);else openNewGoal(gl.dataset.goal);return}
const la=e.target.closest('[data-logadv]');if(la){openForm({adv:la.dataset.logadv});return}
const ed=e.target.closest('[data-edit]');if(ed){lastFocus=ed;const l=logs.find(z=>z.id===ed.dataset.edit);if(l)openForm({log:l});return}
if(e.target.closest('[data-new]')||e.target.id==='newLog'){lastFocus=e.target;openForm({});return}
if(e.target.id==='close'||e.target.id==='sheet'){closeSheet();return}
const c=e.target.closest('.card');if(c){lastFocus=c.querySelector('.cbtn')||c;openSheet(c.dataset.id)}});
document.addEventListener('keydown',e=>{
if(e.key==='Escape'&&$('sheet').classList.contains('on'))closeSheet();
const c=e.target.closest&&e.target.closest('.card');if(c&&(e.key==='Enter'||e.key===' ')&&e.target===c){e.preventDefault();lastFocus=c;openSheet(c.dataset.id)}});

// ---------- adventure DNA ----------
const TK=['T','A','S','O','M','E','D','N'];
const QS=[
['T','I\'d jump at the chance to skydive or bungee jump.'],
['A','Big landscapes, like mountains, oceans and night skies, move me deeply.'],
['S','I recharge best when I\'m alone.'],
['O','The best memories are the ones I share with people.'],
['M','I enjoy practising something until I\'m genuinely good at it.'],
['E','Long, hard physical efforts leave me satisfied, not just tired.'],
['D','Being cold, wet or hungry for a while doesn\'t put me off.'],
['N','I\'d rather try somewhere new than return to a favourite.'],
['T','Speed and adrenaline make me feel most awake.'],
['A','A sunrise is worth waking up at 4 AM for.'],
['S','A trip on my own sounds exciting, not lonely.'],
['O','I love meeting strangers when I travel.'],
['M','Earning a certificate or licence for a skill motivates me.'],
['E','I\'d rather finish something exhausting than do something easy.'],
['D','I\'m fine travelling with no bookings and no plan.'],
['N','Unfamiliar food, languages and customs excite me.'],
['T','Heights and deep water excite me more than they scare me.'],
['A','I\'d travel far just to see one beautiful thing.'],
['O','I\'d love to join a group expedition with a team.'],
['N','I get restless when life becomes routine.']];
const LIK=['Strongly disagree','Disagree','Not sure','Agree','Strongly agree'];
const AREA_TAGS={water:{T:2,A:2},air:{T:3,A:2},mount:{A:3,E:2},snow:{A:2,N:2},wild:{A:3,N:2},endur:{E:3,M:2},wheels:{A:2,N:2},under:{N:3,D:2},sky:{A:3,S:2},culture:{N:3,O:2},solo:{S:3,N:2},inner:{S:3,D:2}};
const TRAIT_TXT={T:'speed, height and adrenaline',A:'scale, beauty and wonder',S:'time alone and quiet',O:'shared moments and new people',M:'building real skill',E:'long, hard efforts',D:'roughing it and the unplanned',N:'firsts and the unknown'};
let quiz=null;
function tagsOf(l){const x=byId[l.adv];if(x)return x.dna;const t=Object.assign({},AREA_TAGS[l.area]||{});if(l.with==='Solo')t.S=Math.max(t.S||0,2);else t.O=Math.max(t.O||0,1);return t}
function dnaScores(){
const base={};
for(const k of TK){const idx=QS.map((q,i)=>q[0]===k?i:-1).filter(i=>i>=0);const v=idx.map(i=>dnaState&&dnaState.answers?dnaState.answers[i]:null).filter(n=>n!=null);base[k]=v.length?(v.reduce((s,n)=>s+n,0)/v.length-1)/4*100:50}
const L=sortedLogs(),out={},ev={};
for(const k of TK){let num=0,den=0,n=0;L.forEach((l,r)=>{const w=(tagsOf(l)[k]||0)*Math.pow(.9,r);if(!w)return;num+=w*((+l.alive||5)-1)/9*100;den+=w;n+=(tagsOf(l)[k]||0)/3});
const fromLogs=den?num/den:null;out[k]=fromLogs==null?base[k]:(base[k]*3+fromLogs*n)/(3+n);ev[k]=n}
return {scores:out,base,ev};
}
function findings(){
const f=[];if(logs.length<3)return f;
const avg=a=>a.reduce((s,l)=>s+(+l.alive||0),0)/a.length;
const cmp=(a,b,ta,tb)=>{if(a.length>=2&&b.length>=2){const d=avg(a)-avg(b);if(Math.abs(d)>=1)f.push(d>0?`${ta} (${avg(a).toFixed(1)} vs ${avg(b).toFixed(1)}).`:`${tb} (${avg(b).toFixed(1)} vs ${avg(a).toFixed(1)}).`)}};
cmp(logs.filter(l=>l.with==='Solo'),logs.filter(l=>l.with&&l.with!=='Solo'),'You feel more alive on your own than with company','You feel more alive with company than on your own');
cmp(logs.filter(l=>l.fearBefore>=6),logs.filter(l=>l.fearBefore<=4),'Your scariest adventures leave you the most alive','You come alive more in calmer adventures than scary ones');
cmp(logs.filter(l=>+l.days>1),logs.filter(l=>+l.days<=1),'Multi-day trips beat single days for you','Single-day adventures beat longer trips for you');
cmp(logs.filter(l=>+l.level>=3),logs.filter(l=>+l.level<=2),'Harder, higher-level adventures make you feel more alive','Easier levels are giving you more aliveness than harder ones right now');
const byArea={};logs.forEach(l=>(byArea[l.area]=byArea[l.area]||[]).push(l));
const ranked=Object.entries(byArea).filter(([,a])=>a.length>=2).map(([k,a])=>[k,avg(a)]).sort((p,q)=>q[1]-p[1]);
if(ranked.length>=2)f.push(`Your strongest area so far is ${areaName(ranked[0][0])} (${ranked[0][1].toFixed(1)} average aliveness).`);
const fearLogs=logs.filter(l=>l.fearBefore-l.fearAfter>=3);if(fearLogs.length)f.push(`${fearLogs.length} adventure${fearLogs.length===1?'':'s'} cut your fear by 3 points or more: those fears are moving toward your comfort zone.`);
return f;
}
function picks(scores){
const FM=fearMap();return all.filter(x=>!logs.some(l=>l.adv===x.id)&&x.level<=Math.min(5,doneLevel(x.area)+1)).map(x=>{let s=0,w=0;for(const k in x.dna){s+=x.dna[k]*scores[k];w+=x.dna[k]}let fit=w?s/w:0;if(inSeason(x))fit+=8;const fm=FM[x.area];if(fm.target===x.level)fit+=10;else if(fm.rated&&fm.cells[x.level-1].z==='p')fit-=25;if(x.region==='IN')fit+=3;return {x,fit}}).sort((a,b)=>b.fit-a.fit).slice(0,6);
}
function radarDraw(scores){
const box=$('radar');if(!box)return;const W=box.clientWidth,H=box.clientHeight;if(!W)return;const cx=W/2,cy=H/2,R=Math.min(W,H)/2-(W<420?74:88),fz=W<420?11.5:13;
const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/8;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]};
let g='';for(const f of [.25,.5,.75,1])g+=`<polygon points="${TK.map((k,i)=>pt(i,R*f).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`;
TK.forEach((k,i)=>{const [x,y]=pt(i,R);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`});
const poly=TK.map((k,i)=>pt(i,R*Math.max(.04,scores[k]/100)).join(',')).join(' ');
g+=`<polygon points="${poly}" fill="color-mix(in oklab,var(--tone) 22%,transparent)" stroke="var(--tone)" stroke-width="2.5" stroke-linejoin="round"/>`;
TK.forEach((k,i)=>{const [x,y]=pt(i,R*Math.max(.04,scores[k]/100));g+=`<circle cx="${x}" cy="${y}" r="4" fill="var(--tone)"/>`;const [lx,ly]=pt(i,R+12);const anc=Math.abs(lx-cx)<8?'middle':lx>cx?'start':'end';const dy=Math.abs(lx-cx)<8?(ly<cy?-12:12):0;g+=`<text x="${lx}" y="${ly+dy}" text-anchor="${anc}" style="font-size:${fz}px"><tspan x="${lx}" dy="-0.2em">${TRAITS[k]}</tspan><tspan x="${lx}" dy="1.15em" style="fill:var(--mute)">${Math.round(scores[k])}</tspan></text>`});
box.querySelector('svg').innerHTML=g;
}
let radarObs=null;
function renderDna(){
const box=$('dnaBox');
if(mode==='cloud'&&!dnaLoaded){box.innerHTML='<div class="empty">Loading your adventure DNA…</div>';return}
if(quiz){const i=quiz.i,q=QS[i];box.innerHTML=`<div class="quiz"><div class="row" style="justify-content:space-between;margin:0 0 8px"><span class="k">Question ${i+1} of ${QS.length}</span>${i>0?'<button class="edit" type="button" data-qback="1" style="margin:0">← Back</button>':'<button class="edit" type="button" data-qcancel="1" style="margin:0">Cancel</button>'}</div><div class="qbar"><i style="width:${i/QS.length*100}%"></i></div><div class="q">${esc(q[1])}</div><div class="likert">${LIK.map((t,n)=>`<button type="button" data-ans="${n+1}" class="${quiz.a[i]===n+1?'on':''}">${t}</button>`).join('')}</div></div>`;const b=box.querySelector('.likert button');if(b)b.focus();return}
if(!dnaState||!dnaState.answers){box.innerHTML=`<div class="quiz"><span class="k">Adventure DNA</span><div class="q">What kind of adventurer are you?</div><p style="color:var(--mute);margin:0 0 18px">Twenty quick statements set your starting profile across 8 traits: thrill, awe, solitude, social, mastery, endurance, discomfort and novelty. After that, every adventure you log reshapes it based on how alive you actually felt. Takes about 3 minutes.</p><button class="btn" type="button" data-qstart="1">Start the 20 questions</button></div>`;return}
const {scores,ev}=dnaScores();
const top=TK.slice().sort((a,b)=>scores[b]-scores[a]);
const evTotal=logs.length;
const fs=findings(),pk=picks(scores);
box.innerHTML=`<div class="dhead"><div class="radar" id="radar"><svg role="img" aria-label="Adventure DNA radar"></svg></div>
<div class="tops"><span class="k">Your adventure DNA</span><h2>${TRAITS[top[0]]}, ${TRAITS[top[1]]} and ${TRAITS[top[2]]} lead</h2>
<p>You're drawn most to ${TRAIT_TXT[top[0]]}, then ${TRAIT_TXT[top[1]]}. ${evTotal?`Built from your 20 answers and ${evTotal} logged adventure${evTotal===1?'':'s'}; logs count for more as you add them.`:'Right now this comes only from your answers. Your logs will start reshaping it from the first entry.'}</p>
<div class="bars">${top.map(k=>`<div><span>${TRAITS[k]}</span><b><i style="width:${scores[k]}%"></i></b><span>${Math.round(scores[k])}</span></div>`).join('')}</div>
<div class="row" style="margin-top:14px"><button class="btn ghost" type="button" data-qstart="1">Retake the questions</button></div></div></div>
${youModelHtml()}${predictHtml()}<div class="panel"><h3>What makes you feel alive</h3>${fs.length?`<ul class="finds">${fs.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:`<p class="k" style="margin:0">${logs.length>=3?'No clear pattern yet: findings need at least 2 logs on each side of a comparison.':`Findings appear after 3 logged adventures (you have ${logs.length}).`} Safarnama compares your aliveness ratings by company, fear, trip length, level and area.</p>`}</div>
<div class="panel"><h3>Picks for your DNA</h3><p class="k" style="margin:0 0 12px">Ranked by how well each fits your top traits, at or one step above your level in its area, with a boost for what's in season now.</p><div class="grid">${pk.map(p=>card(p.x)).join('')}</div></div>`;
if(radarObs)radarObs.disconnect();radarObs=new ResizeObserver(()=>radarDraw(scores));radarObs.observe($('radar'));
}
async function saveDna(answers){
const obj={answers,at:new Date().toISOString()};
dnaState=obj;
if(mode==='cloud'){try{await db.doc('state/dna').set(obj)}catch(e){}}else local.set('edge-dna',obj);
}
$('dnaBox').addEventListener('click',e=>{
const t=e.target.closest('button');if(!t)return;
if(t.dataset.qstart){quiz={i:0,a:(dnaState&&dnaState.answers?dnaState.answers.slice():[])};renderDna();return}
if(t.dataset.qcancel){quiz=null;renderDna();return}
if(t.dataset.qback){quiz.i=Math.max(0,quiz.i-1);renderDna();return}
if(t.dataset.ans){quiz.a[quiz.i]=+t.dataset.ans;if(quiz.i<QS.length-1){quiz.i++;renderDna()}else{const a=quiz.a.slice(0,QS.length);quiz=null;saveDna(a).then(renderAll);renderDna()}}
});

// ---------- comfort-zone map ----------
const SHORT={water:'Water',air:'Air',mount:'Peaks',snow:'Snow',wild:'Wild',endur:'Endurance',wheels:'Wheels',under:'Caves',sky:'Sky',culture:'Culture',solo:'Solo',inner:'Inner',climb:'Climb',coast:'Coast',spect:'Spectacles'};
const ZNAME={c:'Comfort',s:'Stretch',p:'Panic',n:'Not rated'};
/* panic is striped as well as red, so it can be told from stretch without seeing red */
const ZFILL={c:'var(--tone)',s:'color-mix(in oklab,var(--tone) 34%,var(--bg))',p:'#6d3a3a',n:'var(--raise)'};
const DEF=[2,4,6,8,9];
const zoneOf=f=>f<=3?'c':f<=6?'s':'p';
const quarter=()=>`${YEAR}-Q${Math.floor(NOW/3)+1}`;
const monthsAgo=d=>{const p=String(d||'').split('-');if(p.length<2)return 0;return (YEAR-+p[0])*12+(NOW+1-+p[1])};
function fearMap(){
const R=(fearState&&fearState.ratings)||{},out={};
for(const a of EDGE){
const rated=Array.isArray(R[a.id])?R[a.id]:null,cells=[],al=logs.filter(l=>l.area===a.id);
const last=al.map(l=>l.date).sort().pop(),idle=last?monthsAgo(last):0,shrink=idle>=6?Math.floor(idle/6):0;
let carry=0;
for(let lv=1;lv<=5;lv++){
const ll=al.filter(l=>+l.level===lv).sort((p,q)=>String(q.date).localeCompare(String(p.date)));
let f,src;
if(ll.length&&ll[0].fearAfter!=null){f=+ll[0].fearAfter;src='logged';if(f<=4)f=Math.min(f,3);if(shrink){f=Math.min(rated?rated[lv-1]:10,f+shrink);src='fading'}
const r=rated?rated[lv-1]:+ll[0].fearBefore||f;carry=Math.max(carry,(r-f)/2)}
else if(rated){f=Math.max(1,Math.round(rated[lv-1]-carry));src=carry>=1?'predicted':'rated';carry=carry/2}
else{f=null;src='none'}
cells.push({lv,f,src,z:f==null?'n':zoneOf(f)})}
let top=0;for(const c of cells){if(c.z==='c')top=c.lv;else break}
let target=null;
if(cells.some(c=>c.z!=='n')){const st=cells.find(c=>c.z==='s'&&c.lv>top);target=st&&st.lv<=top+2?st.lv:(top<5?top+1:null)}
out[a.id]={cells,top,target,rated:!!rated,idle,shrink,logged:al.length}}
return out;
}
function sector(cx,cy,r0,r1,a0,a1){const p=(r,a)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];const [x0,y0]=p(r1,a0),[x1,y1]=p(r1,a1),[x2,y2]=p(r0,a1),[x3,y3]=p(r0,a0);const lg=a1-a0>Math.PI?1:0;return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${lg} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r0} ${r0} 0 ${lg} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`}
function wheel(W,H,map,labels){
const cx=W/2,cy=H/2,R=Math.min(W,H)/2-(labels?(W<420?50:78):4),r0=R*.16,bw=(R-r0)/5,n=EDGE.length,gap=labels?.012:.02;let g='';
EDGE.forEach((a,i)=>{const a0=-Math.PI/2+i*2*Math.PI/n+gap,a1=-Math.PI/2+(i+1)*2*Math.PI/n-gap;const m=map[a.id];
m.cells.forEach(c=>{const ri=r0+(c.lv-1)*bw+(labels?1.2:.6),ro=r0+c.lv*bw-(labels?1.2:.6);g+=`<path d="${sector(cx,cy,ri,ro,a0,a1)}" fill="${m.rated||c.src!=='none'?ZFILL[c.z]:ZFILL.n}" ${labels&&m.target===c.lv?'stroke="var(--save)" stroke-width="2.5"':''} data-carea="${a.id}"><title>${esc(a.name)}, level ${c.lv}: ${ZNAME[c.z]}${c.f!=null?` (fear ${c.f})`:''}</title></path>`;
if(c.z==='p'&&(m.rated||c.src!=='none')){const q=(ri+ro)/2,A=a0+.015,B=a1-.015;g+=`<path d="M${(cx+Math.cos(A)*q).toFixed(1)} ${(cy+Math.sin(A)*q).toFixed(1)}A${q.toFixed(1)} ${q.toFixed(1)} 0 0 1 ${(cx+Math.cos(B)*q).toFixed(1)} ${(cy+Math.sin(B)*q).toFixed(1)}" fill="none" stroke="#e6b3aa" stroke-width="${(ro-ri).toFixed(1)}" stroke-dasharray="1.6 4.6" pointer-events="none"/>`}});
if(labels){const am=(a0+a1)/2,lx=cx+Math.cos(am)*(R+(W<420?10:16)),ly=cy+Math.sin(am)*(R+(W<420?10:16));const anc=Math.abs(lx-cx)<10?'middle':lx>cx?'start':'end';g+=`<text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="${anc}" style="font-size:${W<420?11:12.5}px">${SHORT[a.id]}</text>`}});
if(labels)g+=`<circle cx="${cx}" cy="${cy}" r="${r0-3}" fill="var(--bg)"/><text x="${cx}" y="${cy+4}" text-anchor="middle" style="font-size:${W<420?10:11.5}px;fill:var(--mute)">YOU</text>`;
return g;
}
let cObs=null,rateQueue=null;
function renderComfort(){
const box=$('cBox');
if(mode==='cloud'&&!fearLoaded){box.innerHTML='<div class="empty">Loading your comfort-zone map…</div>';return}
const map=fearMap(),ratedN=EDGE.filter(a=>map[a.id].rated).length;
const comfortCells=EDGE.reduce((s,a)=>s+map[a.id].cells.filter(c=>c.z==='c').length,0),stretchCells=EDGE.reduce((s,a)=>s+map[a.id].cells.filter(c=>c.z==='s').length,0);
const fading=EDGE.filter(a=>map[a.id].shrink>0);
if(!ratedN&&!logs.length){box.innerHTML=`<div class="quiz"><span class="k">Comfort-zone map</span><div class="q">Where does fear start for you?</div><p style="color:var(--mute);margin:0 0 18px">For each of the 15 areas, rate how scary each of its 5 levels feels right now, from 1 (calm) to 10 (terrified). Safarnama then draws your map in three rings: comfort (1–3), stretch (4–6) and panic (7–10). It always aims you at the stretch ring, never more than 2 levels past your comfort zone. About 4 minutes for all 15.</p><button class="btn" type="button" data-rateall="1">Rate all 15 areas</button></div>`;return}
box.innerHTML=`<div class="chead"><div class="cmap" id="cmap"><svg role="img" aria-label="Comfort-zone map: ${EDGE.length} areas, levels 1 to 5 from the centre out"></svg></div>
<div class="tops"><span class="k">Your comfort zone: ${ratedN} of ${EDGE.length} areas rated</span><h2>${comfortCells} level${comfortCells===1?'':'s'} in comfort, ${stretchCells} in stretch</h2>
<p>Each slice is an area, and the rings run from Level 1 at the centre to Level 5 at the edge. Yellow outlines mark your stretch target in each area: the next level worth going for. Tap a slice to re-rate it.</p>
<div class="zl"><span><i style="background:${ZFILL.c}"></i>Comfort (1–3)</span><span><i style="background:${ZFILL.s}"></i>Stretch (4–6)</span><span><i class="hz"></i>Panic (7–10)</span><span><i style="background:transparent;outline:2px solid var(--tone)"></i>Stretch target</span></div>
<div class="row">${ratedN<EDGE.length?`<button class="btn" type="button" data-rateall="1">Rate the ${EDGE.length-ratedN} remaining area${EDGE.length-ratedN===1?'':'s'}</button>`:'<button class="btn ghost" type="button" data-rateall="1">Re-rate all areas</button>'}</div></div></div>
${fading.length?`<div class="panel warn"><h3>Courage fading</h3><p class="k" style="margin:0">${fading.map(a=>`${esc(a.name)} (${map[a.id].idle} months idle)`).join(', ')}. Areas you don't use for 6 months slowly slide back toward fear. One small adventure resets them.</p></div>`:''}
<div class="alist">${EDGE.map(a=>{const m=map[a.id];const t=m.target?all.filter(x=>x.area===a.id&&x.level===m.target&&!logs.some(l=>l.adv===x.id)).sort((p,q)=>(inSeason(q)-inSeason(p))||p.cost-q.cost)[0]:null;
return `<div class="arow"><h3>${esc(a.name)}<button class="edit" type="button" data-rate="${a.id}" style="margin:0">${m.rated?'Re-rate':'Rate'}</button></h3>
<div class="strip">${m.cells.map(c=>`<span class="z-${m.rated||c.src!=='none'?c.z:'n'} ${m.target===c.lv?'tg':''}" title="${ZNAME[c.z]}">L${c.lv}${c.f!=null?`, ${c.f}`:''}</span>`).join('')}</div>
${m.rated||m.logged?`<p>${m.top?`Comfort up to <strong>L${m.top}</strong>. `:'Nothing in comfort yet. '}${m.target?`Stretch target: <strong>L${m.target} ${LEVELS[m.target-1]}</strong>${t?`, for example ${esc(t.name)}${inSeason(t)?' (in season)':''}.`:'.'}`:'Every level is in comfort. You\'ve mastered this area.'}</p>`:`<p>Not rated yet.</p>`}</div>`}).join('')}</div>
<div class="panel" style="margin-top:14px"><h3>Time-lapse</h3><div id="minis"></div></div>`;
const minis=Object.keys(snaps||{}).sort();
$('minis').innerHTML=minis.length?`<p class="k" style="margin:0 0 10px">A snapshot is saved every quarter so you can watch your comfort zone grow.</p><div class="minis">${minis.map(q=>`<figure><svg viewBox="0 0 120 120" aria-label="Snapshot ${esc(q)}">${wheel(120,120,decodeSnap(snaps[q]),false)}</svg>${esc(q.replace('-',' '))}</figure>`).join('')}</div>`:'<p class="k" style="margin:0">Your first snapshot is saved this quarter. A new one is added every quarter.</p>';
if(cObs)cObs.disconnect();cObs=new ResizeObserver(()=>{const b=$('cmap');if(!b||!b.clientWidth)return;b.querySelector('svg').innerHTML=wheel(b.clientWidth,b.clientHeight,map,true)});cObs.observe($('cmap'));
maybeSnap(map);
}
function encodeSnap(map){const o={};for(const a of EDGE){const m=map[a.id];if(m.rated||m.logged)o[a.id]=m.cells.map(c=>c.z).join('')}return o}
function decodeSnap(o){const m={};for(const a of EDGE){const s=(o&&o[a.id])||'nnnnn';m[a.id]={rated:!!(o&&o[a.id]),cells:[...s].map((z,i)=>({lv:i+1,z,src:z==='n'?'none':'rated'})),target:null}}return m}
let snapBusy=false;
function maybeSnap(map){
if(!snapsLoaded||snapBusy)return;const enc=encodeSnap(map);if(!Object.keys(enc).length)return;const q=quarter();
if(JSON.stringify((snaps||{})[q])===JSON.stringify(enc))return;
snaps=Object.assign({},snaps,{[q]:enc});snapBusy=true;
const done=()=>{snapBusy=false};
if(mode==='cloud')db.doc('state/snaps').set({q:snaps}).then(done,done);else{local.set('edge-snaps',snaps);done()}
}
function openRate(areaId){
const a=EDGE.find(z=>z.id===areaId),cur=(fearState&&fearState.ratings&&fearState.ratings[areaId])||DEF;
const left=rateQueue?rateQueue.length:0;
$('sheetBox').innerHTML=`<span class="k">${rateQueue?`Area ${EDGE.length-left} of ${EDGE.length}, `:''}Comfort-zone rating</span><h2 id="dTitle">${esc(a.name)}</h2>
<p class="place" style="margin:4px 0 8px">How scary does each level feel right now? 1 is calm, 10 is terrified. Think about the examples, not the label.</p>
${[1,2,3,4,5].map(lv=>{const ex=all.filter(x=>x.area===areaId&&x.level===lv).slice(0,2).map(x=>x.name).join(', ');return `<div class="frow"><label for="fr${lv}"><b>L${lv} ${LEVELS[lv-1]}</b><small>${esc(ex)}</small></label><output id="fr${lv}o">${cur[lv-1]}</output><input type="range" id="fr${lv}" min="1" max="10" value="${cur[lv-1]}" aria-label="Fear for level ${lv}"></div>`}).join('')}
<p class="err" id="frErr" role="alert"></p>
<div class="row" style="margin-top:14px"><button class="btn" type="button" id="frSave">${rateQueue&&left>0?'Save and next area':'Save'}</button><button class="btn ghost" type="button" id="close">${rateQueue?'Stop for now':'Cancel'}</button></div>`;
showSheet(null);
for(let lv=1;lv<=5;lv++){const r=$('fr'+lv);r.addEventListener('input',()=>{$('fr'+lv+'o').textContent=r.value})}
$('frSave').addEventListener('click',async()=>{
const vals=[1,2,3,4,5].map(lv=>+$('fr'+lv).value);
const ratings=Object.assign({},(fearState&&fearState.ratings)||{},{[areaId]:vals});
fearState={ratings,at:new Date().toISOString()};
const b=$('frSave');b.disabled=true;
try{if(mode==='cloud')await db.doc('state/fear').set(fearState);else local.set('edge-fear',fearState)}catch(e){$('frErr').textContent='Couldn\'t save right now. Try again.';b.disabled=false;return}
if(rateQueue&&rateQueue.length){openRate(rateQueue.shift());renderAll()}else{rateQueue=null;closeSheet();renderAll()}});
$('fr1').focus();
}
$('cBox').addEventListener('click',e=>{
const ra=e.target.closest('[data-rateall]');if(ra){const R=(fearState&&fearState.ratings)||{};const ids=EDGE.map(a=>a.id);const todo=ids.filter(id=>!R[id]);rateQueue=(todo.length?todo:ids).slice();lastFocus=ra;openRate(rateQueue.shift());return}
const r=e.target.closest('[data-rate]');if(r){rateQueue=null;lastFocus=r;openRate(r.dataset.rate);return}
const p=e.target.closest('[data-carea]');if(p){rateQueue=null;openRate(p.dataset.carea)}});

// ---------- skills dojo ----------
const SK_LV=['Not started','Basic','Practised','Confident'];
const SKILLS=[
['swim','Swimming','Water',['Swim 50 m without stopping','Swim 300 m continuously and tread water 5 min','Swim 800 m and stay calm in open water']],
['paddle','Paddling and river sense','Water',['Learn paddle strokes on flat water','Read rapids and follow guide commands','Self-rescue: swim position and getting back in the raft']],
['canopy','Air-sports basics','Air',['Learn body position and landing roll on the ground','Ground-handle a paraglider wing for 2 hours','Understand wind, thermals and launch decisions']],
['cardio','Aerobic base','Body',['Walk or jog 30 min, 3 times a week','Run 5 km or hike 4 hours comfortably','Run 10 km or hike 7 hours with climbing']],
['strength','Leg and core strength','Body',['20 bodyweight squats and a 45-second plank','Squats with weight, step-ups and lunges twice a week','Climb 1,000 m in a day with a 10 kg pack']],
['breath','Breathwork and fear control','Body',['Box breathing: 4 rounds of 4-4-4-4','Use slow breathing to calm down in a scary moment','Stay steady and decide clearly under real fear']],
['cold','Cold tolerance','Body',['Finish showers with 30 s of cold water','A night outdoors near 5 °C with the right layers','Several days below freezing, managing layers well']],
['pack','Packing and load carrying','Mountains',['Pack a day bag with the essentials','Pack a 40–60 L bag for a multi-day trek','Carry 12 kg for 6 hours and repack in the dark']],
['nav','Map and compass navigation','Mountains',['Read contour lines and follow a marked trail on an offline map','Navigate a route with map and compass','Find your way in mist or off-trail']],
['altitude','Altitude and acclimatisation','Mountains',['Know the symptoms of AMS, HAPE and HACE','Follow "climb high, sleep low" on a trek','Make turn-back decisions for yourself and others']],
['crampon','Crampons and ice axe','Mountains',['Fit crampons and walk on hard snow','Self-arrest with an ice axe on a practice slope','Move roped on a glacier']],
['scramble','Scrambling and rock basics','Mountains',['Use three points of contact on easy rock','Climb a grade 4–5 route on top rope','Rappel safely with supervision']],
['rope','Knots and rope work','Mountains',['Tie a figure-eight, bowline and clove hitch','Tie them blind and build a simple anchor','Set up a haul or rescue system']],
['firstaid','First aid','Safety',['Learn CPR and recovery position','Treat sprains, cuts, burns and blisters','Complete a certified first-aid course']],
['wfa','Wilderness first aid','Safety',['Know what to do when help is hours away','Improvise splints and manage hypothermia','Complete a wilderness first-aid course']],
['weather','Reading the weather','Safety',['Read a mountain or marine forecast','Spot signs of storms and changing weather','Make go or no-go calls from the weather']],
['camp','Camping','Camp',['Pitch a tent and set up a sleeping system','Camp a night alone and leave no trace','Camp in rain or cold and stay dry and warm']],
['cook','Outdoor cooking and water','Camp',['Use a camping stove safely','Plan and cook meals for a 3-day trip','Purify water from streams with 2 methods']],
['survival','Survival basics','Camp',['Pack a survival kit and know each item','Light a fire and build an emergency shelter','Spend a night out with minimal gear']],
['ride','Motorcycle riding in hills','Wheels',['Handle a heavy bike on city roads','Ride ghats and hairpins with confidence','Ride gravel, water crossings and high passes']],
['bikemaint','Motorcycle maintenance','Wheels',['Check tyres, chain and oil','Fix a puncture and adjust the chain','Handle common breakdowns on the road']],
['cyclefix','Bicycle repair','Wheels',['Fix a flat tube','Adjust brakes and gears','Replace a chain and true a wheel']],
['solo','Solo travel skills','Mind',['Plan a solo day trip by public transport','Handle a solo weekend: stays, safety, money','Improvise a trip with no bookings']],
['lang','Basic phrases abroad','Mind',['Learn 20 phrases for your next country','Order food and ask directions','Hold a simple conversation with a local']],
['meditation','Meditation','Mind',['Sit 10 minutes a day for a week','Sit 30 minutes daily for a month','Complete a residential retreat']],
['photo','Adventure photography','Mind',['Shoot good sunrise photos on your phone','Tell a trip story in 10 photos','Shoot in hard conditions: night, rain, motion']]];
const SKBY=Object.fromEntries(SKILLS.map(s=>[s[0],s]));
const AREA_SKILLS={water:['swim','paddle','breath'],air:['breath','canopy'],mount:['cardio','strength','pack','nav','altitude'],snow:['cold','strength','crampon','altitude'],wild:['camp','firstaid'],endur:['cardio','strength'],wheels:['ride','bikemaint'],under:['scramble','firstaid','breath'],sky:['camp','cold'],culture:['lang','solo'],solo:['solo','firstaid'],inner:['meditation'],climb:['scramble','strength'],coast:['swim','paddle','breath'],spect:['camp']};
const REQ_LV=[0,0,1,2,3,3];
const skLevel=id=>+((skills.levels||{})[id]||0);
async function writeSkills(){if(mode==='cloud'){try{await db.doc('state/skills').set(skills)}catch(e){}}else{local.set('edge-skills',skills);renderAll()}}
function skillsFor(x){
const ids=new Set(AREA_SKILLS[x.area]||[]);const n=(x.needs||'').toLowerCase();
if(n.includes('swim'))ids.add('swim');if(n.includes('crampon')||n.includes('glacier'))ids.add('crampon');if(n.includes('camping'))ids.add('camp');if(n.includes('altitude'))ids.add('altitude');if(n.includes('rides'))ids.add('ride');
if(x.days>2&&(x.area==='mount'||x.area==='snow'))ids.add('camp');
const req=REQ_LV[x.level];
return [...ids].map(id=>({id,req:id==='swim'&&x.area==='water'?Math.max(1,req):req})).filter(s=>s.req>0);
}
function renderDojo(){
const need={};for(const g of goals.filter(g=>!g.done)){const x=byId[g.adv];if(!x)continue;for(const s of skillsFor(x))if(skLevel(s.id)<s.req)(need[s.id]=need[s.id]||[]).push(`${x.name} needs ${SK_LV[s.req]}`)}
const groups=[...new Set(SKILLS.map(s=>s[2]))];
const total=SKILLS.reduce((t,s)=>t+skLevel(s[0]),0);
let focus=[];try{const P=buildYear();const seen=new Set();for(const p of P.out.filter(Boolean).slice(0,4))for(const q of skillsFor(p.x))if(skLevel(q.id)<q.req&&!seen.has(q.id)){seen.add(q.id);focus.push([q.id,p.x,q.req])}}catch(e){}
focus=focus.slice(0,4);const pct=Math.round(total/(SKILLS.length*3)*100);
$('kBox').innerHTML=`<div class="lhead"><div><h2>Skills dojo</h2><div class="sync">${SKILLS.length} skills, 3 levels each. ${total} of ${SKILLS.length*3} levels earned. The ones your goals need say so.</div></div></div>
<div class="panel skfocus"><div class="skring" aria-label="${pct}% of skill levels earned"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="40" cy="40" r="34" fill="none" stroke="var(--tone)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(pct/100*213.6).toFixed(1)} 213.6" transform="rotate(-90 40 40)"/></svg><b>${pct}%</b></div>
<div style="flex:1;min-width:0"><h3>Focus for your next adventures</h3>${focus.length?`<div class="skf">${focus.map(([id,x,req])=>`<div><b>${esc(SKBY[id][1])}</b><small>${esc(x.name)} needs ${esc(SK_LV[req])}, next: ${esc(SKBY[id][3][skLevel(id)])}</small></div>`).join('')}</div>`:'<p class="k" style="margin:0">Nothing in your year plan needs a skill you don\'t have yet. Pick any skill below to get ahead.</p>'}</div></div>
${groups.map(gr=>`<div class="gsec"><h3>${gr}</h3></div><div class="skgrid">${SKILLS.filter(s=>s[2]===gr).sort((a,b)=>(need[b[0]]?1:0)-(need[a[0]]?1:0)).map(s=>{const lv=skLevel(s[0]),pr=(skills.practice||{})[s[0]]||{};
return `<div class="sk"><h3>${s[1]}</h3><div class="pips">${[1,2,3].map(i=>`<i class="${i<=lv?'on':''}"></i>`).join('')}</div>
<p>${SK_LV[lv]}${pr.n?`, practised ${pr.n} time${pr.n===1?'':'s'}, last ${esc(fmtDate(pr.last))}`:''}</p>
${need[s[0]]?`<span class="need">${esc(need[s[0]].join('; '))}</span>`:''}
${lv<3?`<p><strong>Next:</strong> ${esc(s[3][lv])}</p>`:'<p><strong>Mastered.</strong> Keep it fresh with practice.</p>'}
<div class="row"><button class="btn ghost sm" type="button" data-prac="${s[0]}">Practised today</button>${lv<3?`<button class="btn ghost sm" type="button" data-skup="${s[0]}">I can do this</button>`:''}${lv>0?`<button class="edit" type="button" data-skdown="${s[0]}" style="margin:0">Undo level</button>`:''}</div>
<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(s[1]+' '+(lv<3?s[3][lv]:'')+' tutorial')}" target="_blank" rel="noopener">Watch how on YouTube</a></div>`}).join('')}</div>`).join('')}`;
}
$('kBox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
const lv=Object.assign({},skills.levels||{}),pr=Object.assign({},skills.practice||{});
if(b.dataset.skup){lv[b.dataset.skup]=Math.min(3,skLevel(b.dataset.skup)+1)}
else if(b.dataset.skdown){lv[b.dataset.skdown]=Math.max(0,skLevel(b.dataset.skdown)-1)}
else if(b.dataset.prac){const id=b.dataset.prac,p=pr[id]||{n:0};if(p.last===today())return;pr[id]={n:(p.n||0)+1,last:today()}}else return;
skills={levels:lv,practice:pr};writeSkills();renderDojo()});

// ---------- readiness engine ----------
const WEIGHTS=[['fitness','Fitness',25],['skills','Skills',20],['certs','Certificates and experience',10],['health','Health clearance',10],['gear','Gear',10],['money','Money',10],['logistics','Logistics',10],['season','Season',5]];
const COST_MID=[1000,6000,30000,125000,300000];
const FIT_TXT=['Rarely active','Walks and light exercise','Exercise 2–3 times a week','Train 4+ times a week; can hike 6 hours','Athletic; endurance events'];
const GEAR={water:['Quick-dry clothes','Water shoes or sandals','Reef-safe sunscreen','Dry bag'],air:['Closed shoes with grip','Wind jacket','Sunglasses'],mount:['Trekking shoes, broken in','Backpack 40–60 L','Rain jacket','Fleece and down layers','Headlamp','Trekking poles'],snow:['Waterproof boots','Thermal base layers','Down jacket','Gloves, cap and buff','Gaiters','UV400 sunglasses'],wild:['Neutral-coloured clothes','Binoculars','Insect repellent'],endur:['Proper running or riding shoes','Hydration vest or bottles','Energy gels or snacks'],wheels:['Riding jacket and gloves','Full-face helmet','Rain cover','Tool and puncture kit'],under:['Helmet with headlamp','Clothes that can get muddy','Shoes with grip'],sky:['Warm layer','Red-light torch','Camping mat'],culture:['Respectful clothing','Cash in small notes'],solo:['Power bank','Offline maps','Copies of ID'],inner:['Loose, comfortable clothes','Notebook'],climb:['Climbing shoes (hire first)','Chalk bag','Harness and helmet (operator provides)','Finger tape','Light layers'],coast:['Rash guard','Reef-safe sunscreen','Dry bag','Water shoes','Mask and snorkel (optional)'],spect:['Binoculars','Rain jacket','Headlamp with red light','Warm layer for dawn']};
const PREREQ_LOGS={'open water cert':['water-6'],'advanced cert':['water-8'],'tandem skydive':['air-8'],'prior rafting':['water-4','water-5','water-9'],'marathon':['endur-7'],'sprint tri':['endur-6'],'olympic tri':['endur-9'],'70.3 finish':['endur-11'],'high-altitude trek':['mount-7','mount-8','mount-9'],'mountaineering course':['mount-12'],'100 km rides':['endur-5'],'p2 licence':['air-10'],'long rides':['wheels-7','wheels-8','wheels-9'],'prior':[]};
function classify(x){
const parts=(x.needs||'').split(',').map(s=>s.trim()).filter(Boolean),certs=[],logi=[],health=[];
for(const p of parts){const l=p.toLowerCase();
if(/permit|passport|visa/.test(l))logi.push(p);
else if(/medical|fitness test/.test(l))health.push(p);
else if(/swim|crampon|altitude prep|camping|guide|helmet|bicycle|road bike|licence$|^licence/.test(l)&&!/p2|skydiv/.test(l)){if(/guide|helmet|bicycle|road bike/.test(l))logi.push(p)}
else if(/training/.test(l)){}
else certs.push(p)}
if(!health.length&&(x.risk>=3&&['mount','snow','water','air','under','endur'].includes(x.area)||x.fit>=4))health.push(x.area==='water'?'Dive or swim medical check':(x.area==='mount'||x.area==='snow')?'Doctor\'s OK for altitude and cold':'General health check with a doctor');
if(x.region==='W'){if(!logi.some(s=>/passport/i.test(s)))logi.push('Passport valid 6+ months');logi.push('Visa or entry rules checked')}
return {certs,logi,health};
}
function autoCert(c){const k=Object.keys(PREREQ_LOGS).find(k=>c.toLowerCase().includes(k));if(!k)return false;return PREREQ_LOGS[k].some(id=>logs.some(l=>l.adv===id))}
const weeksTo=d=>Math.max(1,Math.ceil((Date.parse(d)-Date.now())/6048e5));
function readiness(g){
const x=byId[g.adv];if(!x)return null;
const c=classify(x),sc={},det={};
const myFit=+profile.fitness||0;sc.fitness=myFit?Math.min(1,myFit/x.fit):0;
const sk=skillsFor(x);sc.skills=sk.length?sk.reduce((t,s)=>t+Math.min(1,skLevel(s.id)/s.req),0)/sk.length:1;det.skills=sk;
const certDone=c.certs.map(n=>!!((g.certs||{})[n])||autoCert(n));sc.certs=c.certs.length?certDone.filter(Boolean).length/c.certs.length:1;det.certs=c.certs.map((n,i)=>({n,done:certDone[i],auto:autoCert(n)}));
sc.health=c.health.length?(c.health.filter(h=>(g.health||{})[h]).length/c.health.length):1;det.health=c.health;
const gl=(GEAR[x.area]||[]).concat(x.days>1?['First-aid kit']:[]);const gs=g.gear||{};sc.gear=gl.length?gl.filter(i=>gs[i]==='own'||gs[i]==='rent').length/gl.length:1;det.gear=gl;
const cost=COST_MID[x.cost-1];sc.money=Math.min(1,(+g.saved||0)/cost);det.cost=cost;
const ll=['Time off or leave sorted','Travel booked','Operator or stay booked'].concat(c.logi);sc.logistics=ll.filter(i=>(g.logi||{})[i]).length/ll.length;det.logi=ll;
const m=+String(g.target).slice(5,7)-1;sc.season=x.months.includes(m)?1:(x.months.includes((m+1)%12)||x.months.includes((m+11)%12))?.5:0;
let total=WEIGHTS.reduce((t,[k,,w])=>t+sc[k]*w,0);
const gates=[];if(sc.certs<1)gates.push('certificates or experience still missing');if(sc.health<1)gates.push('health clearance not done');
const fm=fearMap()[x.area];if(fm.rated&&fm.cells[x.level-1].z==='p'&&fm.cells[x.level-1].src!=='logged')gates.push('this level is in your panic zone; build up through the level below first');
if(gates.length&&total>60)total=60;
return {x,sc,det,total:Math.round(total),gates,myFit,c};
}
function ring(p){const r=52,c=2*Math.PI*r;return `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--tone)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c*p/100} ${c}"/></svg><b>${p}%<small>ready</small></b></div>`}
function renderGoals(){
const act=goals.filter(g=>!g.done&&byId[g.adv]).sort((a,b)=>String(a.target).localeCompare(String(b.target)));
const f=+profile.fitness||0;
$('gBox').innerHTML=`<div class="lhead"><div><h2>Goals and readiness</h2><div class="sync">Each goal gets a readiness score from 8 parts and a week-by-week plan to close the gaps.</div></div><button class="btn" type="button" data-addgoal="1">Add a goal</button></div>
<div class="fitrow"><strong>Your fitness today</strong><div class="seg">${FIT_TXT.map((t,i)=>`<button type="button" class="${f===i+1?'on':''}" data-fit="${i+1}" title="${t}">${i+1}</button>`).join('')}</div><span class="k">${f?esc(FIT_TXT[f-1]):'Pick one so readiness can score fitness.'}</span></div>
<div class="entries">${act.length?act.map(g=>{const r=readiness(g);const w=weeksTo(g.target);return `<button class="goal" type="button" data-opengoal="${esc(g.id)}">${ring(r.total)}<div><span class="k">${esc(r.x.areaName)}, level ${r.x.level}, ${esc(fmtDate(g.target))}, ${w} week${w===1?'':'s'} away</span><h3 style="font-size:26px;margin:4px 0">${esc(r.x.name)}</h3>
<div class="parts">${WEIGHTS.map(([k,n])=>`<div>${n} ${Math.round(r.sc[k]*100)}%<i><em style="width:${r.sc[k]*100}%"></em></i></div>`).join('')}</div>
${r.gates.length?`<div class="gate">Capped at 60%: ${esc(r.gates.join('; '))}.</div>`:''}</div></button>`}).join(''):`<div class="empty">No goals yet. Open any adventure and tap Set a goal, or add one here. Your stretch targets on the Comfort zone page are good first goals.</div>`}</div>
${goals.some(g=>g.done)?`<p class="k" style="margin-top:16px">${goals.filter(g=>g.done).length} goal${goals.filter(g=>g.done).length===1?'':'s'} completed.</p>`:''}`;
}
async function writeGoal(g){if(mode==='cloud')await db.collection('goals').doc(g.id).set(g);else{const i=goals.findIndex(z=>z.id===g.id);if(i<0)goals.push(g);else goals[i]=g;local.set('edge-goals',goals);renderAll()}}
async function deleteGoal(id){if(mode==='cloud')await db.collection('goals').doc(id).delete();else{goals=goals.filter(g=>g.id!==id);local.set('edge-goals',goals);renderAll()}}
function suggestDate(x){const d=new Date();d.setDate(d.getDate()+56);for(let i=0;i<14;i++){if(x.months.includes(d.getMonth()))break;d.setMonth(d.getMonth()+1,1)}return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function openNewGoal(adv){
$('sheetBox').innerHTML=`<span class="k">New goal</span><h2 id="dTitle">Set a goal</h2>
<form class="log" id="gForm" novalidate><label>Adventure<select id="gAdv">${advOptions(adv||'').replace(/<option value="custom"[^>]*>[^<]*<\/option>/,'')}</select></label>
<label>Target date <small>Safarnama suggests the first in-season date at least 8 weeks out</small><input type="date" id="gDate" min="${today()}" value="${adv&&byId[adv]?suggestDate(byId[adv]):''}"></label>
<p class="err" id="gErr" role="alert"></p><div class="row"><button class="btn" type="submit">Create goal</button><button class="btn ghost" type="button" id="close">Cancel</button></div></form>`;
showSheet(null);
$('gAdv').addEventListener('change',()=>{const x=byId[$('gAdv').value];if(x)$('gDate').value=suggestDate(x)});
$('gForm').addEventListener('submit',async e=>{e.preventDefault();const a=$('gAdv').value,d=$('gDate').value;if(!byId[a]){$('gErr').textContent='Choose an adventure.';return}if(!d){$('gErr').textContent='Pick a target date.';return}
const g={id:'goal-'+Date.now().toString(36),adv:a,target:d,certs:{},health:{},gear:{},logi:{},saved:0,done:false,created:new Date().toISOString()};
try{await writeGoal(g);openGoal(g.id);go('goals')}catch(err){$('gErr').textContent='Couldn\'t save right now. Try again.'}});
}
function planFor(g,r){
const W=weeksTo(g.target),x=r.x,b=Math.max(1,Math.round(W*.4)),m=Math.max(b,Math.round(W*.8));
const P={base:[],build:[],final:[]};
const gap=x.fit-(r.myFit||1);
if(gap>0||!r.myFit){P.base.push(`3 aerobic sessions a week, 30–45 minutes (fitness ${r.myFit||'?'} → ${x.fit} needed)`);
if(['mount','snow'].includes(x.area))P.build.push('2 loaded hikes a month with 10–12 kg, adding 200 m of climb each time','Stairs or hill repeats once a week');
else if(x.area==='endur')P.build.push('One long session each weekend, adding about 10% a week','One easy recovery week every fourth week');
else if(x.area==='water')P.build.push('2 pool swims a week, building to 30 minutes non-stop');
else P.build.push('Keep 3 sessions a week and add one longer outing a fortnight');}
else P.base.push('Fitness is already enough: keep 2–3 sessions a week to hold it');
for(const s of r.det.skills)if(skLevel(s.id)<s.req)(skLevel(s.id)<s.req-1?P.base:P.build).push(`Dojo: ${SKBY[s.id][1]} up to ${SK_LV[s.req]}. Next step: ${SKBY[s.id][3][skLevel(s.id)]}`);
for(const c of r.det.certs)if(!c.done){P.base.push(`Book: ${c.n}`);P.build.push(`Finish: ${c.n}`)}
for(const h of r.det.health)if(!(g.health||{})[h])P.base.push(`Book: ${h}`);
const need=r.det.gear.filter(i=>!['own','rent'].includes((g.gear||{})[i]));if(need.length)P.build.push(`Buy or arrange to rent: ${need.join(', ')}`);
const left=r.det.cost-(+g.saved||0);if(left>0)P.base.push(`Set aside about ₹${Math.ceil(left/W/100)*100} a week (₹${left.toLocaleString('en-IN')} still to go)`);
const lg=r.det.logi.filter(i=>!(g.logi||{})[i]);if(lg.length){P.base.push(...lg.filter(i=>/leave|passport|visa|permit/i.test(i)).map(i=>`Sort out: ${i}`));P.build.push(...lg.filter(i=>!/leave|passport|visa|permit/i.test(i)).map(i=>`Sort out: ${i}`))}
if(r.sc.season<1)P.base.unshift(`Your date is ${r.sc.season?'at the edge of':'outside'} the best season (${x.months.map(i=>MON[i]).join(', ')}). Consider moving it.`);
P.final.push('Ease off training: short, easy sessions and 8 hours of sleep','Pack and test every piece of gear','Check the forecast and confirm with your operator','Share your trip plan and check-in times with your trusted contact');
const wk=(a,z)=>a===z?`Week ${a}`:`Weeks ${a}–${z}`;
const out=[];if(W<=2)out.push([`${wk(1,W)}: everything now`,[...P.base,...P.build,...P.final]]);else{out.push([`${wk(1,b)}: base`,P.base]);if(m>b)out.push([`${wk(b+1,m)}: build`,P.build.length?P.build:['Keep the base routine going']]);else P.base.push(...P.build);out.push([`${wk(m+1,W)}: final prep`,P.final])}
return out;
}
function openGoal(id){
const g=goals.find(z=>z.id===id);if(!g)return;const r=readiness(g);if(!r)return;const x=r.x;
const plan=planFor(g,r);
const sec=(k,n,inner)=>`<div class="gsec"><h3>${n}</h3><span>${Math.round(r.sc[k]*100)}%</span></div>${inner}`;
$('sheetBox').innerHTML=`<span class="k">Goal, ${esc(fmtDate(g.target))}, ${weeksTo(g.target)} weeks away</span><h2 id="dTitle">${esc(x.name)}</h2>
<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:10px 0">${ring(r.total)}<div style="flex:1;min-width:200px">${r.gates.length?`<p class="gate" style="margin:0 0 6px">Capped at 60%: ${esc(r.gates.join('; '))}.</p>`:'<p class="k" style="margin:0 0 6px">No safety gates blocking you.</p>'}<label class="k">Target date <input type="date" id="gd" value="${esc(g.target)}" min="${today()}" style="margin-left:6px"></label></div></div>
<div class="lbl" style="margin-top:12px">Your plan</div><div class="plan">${plan.map(([h,t])=>`<section><h4>${esc(h)}</h4><ul>${t.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}</div>
<div class="row"><button class="btn ghost" type="button" id="gCopy">Copy plan</button><span class="k" id="gCopied"></span></div>
${sec('fitness','Fitness',`<p class="k" style="margin:4px 0">Needs ${x.fit}/5. You're at ${r.myFit||'not set'}${r.myFit?'/5':''}; change it at the top of the Goals tab.</p>`)}
${sec('skills','Skills',r.det.skills.length?r.det.skills.map(s=>`<div class="ck"><span style="flex:1">${SKBY[s.id][1]}<small>Need ${SK_LV[s.req]}, you're ${SK_LV[skLevel(s.id)]}</small></span>${skLevel(s.id)>=s.req?'<span class="chip done">Ready</span>':''}</div>`).join('')+'<p class="k">Level skills up in the Dojo tab.</p>':'<p class="k">No special skills needed.</p>')}
${sec('certs','Certificates and experience',r.det.certs.length?r.det.certs.map(c=>`<label class="ck"><input type="checkbox" data-gk="certs" data-item="${esc(c.n)}" ${c.done?'checked':''} ${c.auto?'disabled':''}><span>${esc(c.n)}${c.auto?'<small>Ticked automatically from your logbook</small>':''}</span></label>`).join(''):'<p class="k">None needed.</p>')}
${sec('health','Health clearance',r.det.health.length?r.det.health.map(h=>`<label class="ck"><input type="checkbox" data-gk="health" data-item="${esc(h)}" ${(g.health||{})[h]?'checked':''}><span>${esc(h)}</span></label>`).join(''):'<p class="k">None needed.</p>')}
${sec('gear','Gear',r.det.gear.map(i=>`<div class="gearrow"><span>${esc(i)}</span><select data-gear="${esc(i)}" aria-label="${esc(i)}">${[['','Need it'],['own','Own it'],['rent','Renting']].map(([v,t])=>`<option value="${v}" ${((g.gear||{})[i]||'')===v?'selected':''}>${t}</option>`).join('')}</select></div>`).join(''))}
${sec('money','Money',`<label class="k" style="display:grid;gap:6px;margin-top:4px">Saved so far for this (rough cost ₹${r.det.cost.toLocaleString('en-IN')})<input type="number" id="gSaved" min="0" step="500" value="${+g.saved||0}"></label>`)}
${sec('logistics','Logistics',r.det.logi.map(i=>`<label class="ck"><input type="checkbox" data-gk="logi" data-item="${esc(i)}" ${(g.logi||{})[i]?'checked':''}><span>${esc(i)}</span></label>`).join(''))}
${sec('season','Season',`<p class="k" style="margin:4px 0">Best months: ${x.months.map(i=>MON[i]).join(', ')}.</p>`)}
<p class="err" id="gErr2" role="alert"></p>
<div class="row" style="margin-top:16px"><button class="btn ghost" type="button" id="close">Close</button><button class="btn ghost" type="button" data-plantrip="${x.id}">Plan the trip</button><button class="btn ghost" type="button" data-logadv="${x.id}" id="gDone">I did it: log it</button><button class="btn danger" type="button" id="gDel">Remove goal</button></div>`;
showSheet(null);openGoalId=id;
const save=async patch=>{const ng=Object.assign({},goals.find(z=>z.id===id),patch);try{await writeGoal(ng)}catch(e){$('gErr2').textContent='Couldn\'t save that change.'}};
$('sheetBox').querySelectorAll('[data-gk]').forEach(cb=>cb.addEventListener('change',()=>{const k=cb.dataset.gk,o=Object.assign({},(goals.find(z=>z.id===id)||{})[k]||{});o[cb.dataset.item]=cb.checked;save({[k]:o})}));
$('sheetBox').querySelectorAll('[data-gear]').forEach(sel=>sel.addEventListener('change',()=>{const o=Object.assign({},(goals.find(z=>z.id===id)||{}).gear||{});o[sel.dataset.gear]=sel.value;save({gear:o})}));
$('gSaved').addEventListener('change',()=>save({saved:Math.max(0,+$('gSaved').value||0)}));
$('gd').addEventListener('change',()=>{if($('gd').value)save({target:$('gd').value})});
$('gCopy').addEventListener('click',async()=>{const t=`${x.name} by ${fmtDate(g.target)}\n\n`+plan.map(([h,l])=>h+'\n'+l.map(i=>'- '+i).join('\n')).join('\n\n');try{await navigator.clipboard.writeText(t);$('gCopied').textContent='Copied.'}catch(e){$('gCopied').textContent='Copy isn\'t allowed here.'}});
const del=$('gDel');del.addEventListener('click',async()=>{if(del.dataset.sure){try{await deleteGoal(id);closeSheet()}catch(e){$('gErr2').textContent='Couldn\'t remove right now.'}}else{del.dataset.sure='1';del.textContent='Tap again to remove'}});
$('gDone').addEventListener('click',()=>{pendingGoalDone=id});
}
let openGoalId=null,pendingGoalDone=null;
$('gBox').addEventListener('click',e=>{
const f=e.target.closest('[data-fit]');if(f){profile=Object.assign({},profile,{fitness:+f.dataset.fit});if(mode==='cloud')db.doc('state/profile').set(profile).catch(()=>{});else{local.set('edge-profile',profile)}renderAll();return}
if(e.target.closest('[data-addgoal]')){lastFocus=e.target;openNewGoal('');return}
const og=e.target.closest('[data-opengoal]');if(og){lastFocus=og;openGoal(og.dataset.opengoal)}});

// ---------- opportunity radar ----------
const EVENTS=[
['2026-12-01','2026-12-10','Hornbill Festival','Kohima, Nagaland','culture-7',0],
['2026-12-13','2026-12-14','Geminids meteor shower peak','Dark skies near Bengaluru','sky-4',0],
['2027-01-03','2027-01-04','Quadrantids meteor shower peak','Dark skies near Bengaluru','sky-1',0],
['2027-04-01','2027-04-30','Bengaluru Karaga','Bengaluru','culture-2',1],
['2027-04-15','2027-06-10','Bioluminescence season','Coastal Karnataka','sky-5',1],
['2027-05-01','2027-05-31','World 10K Bengaluru','Bengaluru','endur-1',1],
['2027-05-15','2027-06-10','Firefly season','Bhandardara, Maharashtra','wild-3',1],
['2027-07-15','2027-09-30','Nashik Kumbh Mela','Nashik, Maharashtra','culture-10',1],
['2027-08-02','2027-08-02','Total solar eclipse','Luxor, Egypt','sky-13',0],
['2027-08-12','2027-08-13','Perseids meteor shower peak','Ladakh, above the monsoon','sky-8',0],
['2027-10-01','2027-10-31','Mysuru Dasara','Mysuru','culture-5',1],
['2027-11-01','2027-11-30','Pushkar Camel Fair','Pushkar, Rajasthan','culture-8',1],
['2027-12-01','2027-12-10','Hornbill Festival','Kohima, Nagaland','culture-7',0],
['2027-12-13','2027-12-14','Geminids meteor shower peak','Dark skies near Bengaluru','sky-4',0],
['2028-07-22','2028-07-22','Total solar eclipse','Australia','sky-14',0]];
const HOLIDAYS=[['01-01','New Year\'s Day (off at many workplaces)'],['01-26','Republic Day'],['05-01','May Day'],['08-15','Independence Day'],['10-02','Gandhi Jayanti'],['11-01','Karnataka Rajyotsava'],['12-25','Christmas']];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return iso(d)};
const daysUntil=s=>Math.round((Date.parse(s+'T00:00:00')-Date.parse(today()+'T00:00:00'))/864e5);
const FAR=/himachal|uttarakhand|ladakh|kashmir|sikkim|assam|nagaland|meghalaya|arunachal|rajasthan|gujarat|west bengal|uttar pradesh|andaman|tibet|zanskar|nepal/i;
const MID=/kerala|tamil|goa|andhra|puducherry|maharashtra|mumbai|chennai|araku|kurnool|wayanad/i;
const overhead=x=>x.region==='W'?2:FAR.test(x.place)?2:MID.test(x.place)?1:0;
function longWeekends(){
const out=[],t=today();
for(const y of [YEAR,YEAR+1])for(const [md,n] of HOLIDAYS){const s=`${y}-${md}`;const dd=daysUntil(s);if(dd<0||dd>365)continue;const w=new Date(s+'T00:00:00').getDay();
let from=null,len=0,leave=0;
if(w===5){from=s;len=3}else if(w===1){from=addDays(s,-2);len=3}else if(w===4){from=s;len=4;leave=1}else if(w===2){from=addDays(s,-3);len=4;leave=1}else if(w===3){from=addDays(s,-4);len=5;leave=2}
if(from)out.push({from,to:addDays(from,len-1),len,leave,name:n,day:WD[w]})}
for(const wd of (profile.windows||[]))if(wd.to>=t)out.push({from:wd.from,to:wd.to,len:daysUntil(wd.to)-daysUntil(wd.from)+1,leave:0,name:wd.label||'Your free window',mine:true});
return out.sort((a,b)=>a.from.localeCompare(b.from));
}
function engine(o){
const start=o.start||today(),m=+start.slice(5,7)-1,{scores}=dnaScores(),FM=fearMap(),top=TK.slice().sort((a,b)=>scores[b]-scores[a]);
const res=[];
for(const x of all){
if(logs.some(l=>l.adv===x.id))continue;if(x.cost>o.budget)continue;
const ov=overhead(x),need=Math.min(x.days,60)+ov;if(need>o.days||x.days>o.days)continue;
if(!x.months.includes(m))continue;
const fm=FM[x.area],cap=Math.max(doneLevel(x.area)+1,fm.target||1);if(x.level>cap)continue;
if(fm.rated&&fm.cells[x.level-1].z==='p'&&fm.cells[x.level-1].src!=='logged')continue;
const g=goals.find(g=>g.adv===x.id&&!g.done);if(g){const r=readiness(g);if(r&&r.gates.length&&!r.gates.every(t=>t.includes('panic')))continue}
let s=0,w=0;for(const k in x.dna){const mult=o.focus&&k===o.focus?2:1;s+=x.dna[k]*scores[k]*mult;w+=x.dna[k]*mult}let fit=w?s/w:0;
const why=[];
why.push(`Fits your ${o.days} day${o.days===1?'':'s'}: ${lenTxt(x.days)}${ov?` plus about ${ov} day${ov===1?'':'s'} of travel`:', close to Bengaluru'}`);
why.push(`In season in ${MON[m]}`);
if(fm.target===x.level){fit+=15;why.push(`Your stretch target in ${x.areaName} (L${x.level})`)}
const fed=Object.keys(x.dna).filter(k=>top.slice(0,3).includes(k)&&x.dna[k]>=2);if(fed.length)why.push(`Feeds your top trait${fed.length>1?'s':''}: ${fed.map(k=>TRAITS[k]).join(' and ')}`);
if(o.focus&&x.dna[o.focus])why.push(`Strong on ${TRAITS[o.focus]}, as you asked`);
if(!logs.some(l=>l.area===x.area)){fit+=10;why.push(`A new area for you: ${x.areaName}`)}
if(saved.includes(x.id)){fit+=5;why.push('On your saved list')}
if(g){fit+=12;why.push('One of your goals')}
if(x.region==='IN')fit+=4;fit-=x.cost*2;fit+=Math.min(1,need/o.days)*10;
why.push(`Rough cost ${COST[x.cost-1]}`);
res.push({x,fit,why})}
return res.sort((a,b)=>b.fit-a.fit);
}
function nextSat(){const d=new Date();d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));return iso(d)}
let engOpts=null;
function firstsByMonth(){const o={};logs.forEach(l=>{const k=String(l.date).slice(0,7);o[k]=(o[k]||0)+((l.firsts||[]).length)});return o}
function nudges(){
const N=[];
for(const g of goals.filter(g=>!g.done&&byId[g.adv])){const w=weeksTo(g.target),r=readiness(g);if(r&&w<=4&&r.total<60)N.push({ic:'!',t:`${r.x.name} is ${w} week${w===1?'':'s'} away and only ${r.total}% ready`,p:r.gates.length?`Blocked by: ${r.gates.join('; ')}.`:'Open the plan and close the biggest gaps first.',btn:['Open the goal',`data-opengoal2="${esc(g.id)}"`],rank:1})}
const fresh=logs.filter(l=>!l.debrief&&daysUntil(String(l.date))>=-2).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
if(fresh)N.push({ic:'✎',t:`Debrief ${logTitle(fresh)} while it's fresh`,p:'Five questions, five minutes. Then Claude can draft its story for your Book of Adventures.',btn:['Start the debrief',`data-debrief="${esc(fresh.id)}"`],rank:1.5});
const fl=logs.filter(l=>(l.firsts||[]).length).map(l=>l.date).sort().pop();
const micro=engine({days:1,budget:2,start:nextSat()}).filter(r=>r.x.days<=1&&overhead(r.x)===0)[0];
if(!logs.length&&micro)N.push({ic:'1',t:'Your logbook is empty. Start small this weekend',p:`${micro.x.name}: ${micro.x.note}`,btn:['See it',`data-id2="${micro.x.id}"`],rank:2});
else if(logs.length&&micro){const since=fl?-daysUntil(fl):999;if(since>=21)N.push({ic:'↻',t:fl?`${since} days without a first. Life is going routine`:'No firsts logged yet',p:`A micro-adventure fixes it: ${micro.x.name}.`,btn:['See it',`data-id2="${micro.x.id}"`],rank:2})}
const ev=EVENTS.map(e=>({e,d:daysUntil(e[0]),end:daysUntil(e[1])})).filter(o=>o.end>=0&&o.d<=45&&!logs.some(l=>l.adv===o.e[4])).sort((a,b)=>a.d-b.d)[0];
if(ev)N.push({ic:'✦',t:ev.d<=0?`${ev.e[2]} is on now`:`${ev.e[2]} in ${ev.d} day${ev.d===1?'':'s'}`,p:`${ev.e[3]}, ${fmtDate(ev.e[0])}${ev.e[0]!==ev.e[1]?` to ${fmtDate(ev.e[1])}`:''}${ev.e[5]?' (dates approximate)':''}.`,btn:['See the adventure',`data-id2="${ev.e[4]}"`],rank:3});
const lw=longWeekends().filter(w=>daysUntil(w.from)>=0&&daysUntil(w.from)<=60)[0];
if(lw){const pk=engine({days:lw.len,budget:3,start:lw.from})[0];if(pk)N.push({ic:'⌂',t:`${lw.mine?lw.name:`Long weekend: ${lw.name}`}, ${fmtDate(lw.from)} to ${fmtDate(lw.to)}`,p:`${lw.len} days${lw.leave?` with ${lw.leave} day${lw.leave===1?'':'s'} of leave`:''}. The pick: ${pk.x.name} (${pk.x.place}).`,btn:['See it',`data-id2="${pk.x.id}"`],rank:4})}
return N.sort((a,b)=>a.rank-b.rank).slice(0,3);
}
function renderRadar(){
const box=$('rBox');const N=nudges();if(!engOpts)engOpts={start:nextSat(),days:2,budget:2,focus:''};
const res=engine(engOpts),pk=res[0];
const fbm=firstsByMonth(),ym=today().slice(0,7),target=+profile.firstsTarget||6,thisM=fbm[ym]||0;
const last6=Array.from({length:6},(_,i)=>{const d=new Date(YEAR,NOW-5+i,1);return iso(d).slice(0,7)});const mx=Math.max(target,...last6.map(k=>fbm[k]||0));
const lws=longWeekends().filter(w=>daysUntil(w.to)>=0).slice(0,6);
const cal=Array.from({length:12},(_,i)=>{const d=new Date(YEAR,NOW+i,1);const mi=d.getMonth(),y=d.getFullYear();
const ok=all.filter(x=>x.months.includes(mi)&&!logs.some(l=>l.adv===x.id)&&x.level<=Math.max(doneLevel(x.area)+1,2));
const short=ok.filter(x=>x.months.length<=3&&!EVENTS.some(e=>e[4]===x.id)).sort((a,b)=>a.level-b.level||a.cost-b.cost).slice(0,4);
const evs=EVENTS.filter(e=>{const a=e[0].slice(0,7),b=e[1].slice(0,7),k=`${y}-${String(mi+1).padStart(2,'0')}`;return a<=k&&b>=k});
return {mi,y,n:ok.length,short,evs}});
box.innerHTML=`<div class="lhead"><div><h2>Opportunity radar</h2><div class="sync">Safarnama watches your time, the seasons and rare events, and brings the right adventure to you.</div></div></div>
${N.length?`<div class="nudges">${N.map(n=>`<div class="nudge"><span class="ic">${n.ic}</span><div><b>${esc(n.t)}</b><p>${esc(n.p)}</p><button class="btn ghost" type="button" ${n.btn[1]} style="min-height:38px;padding:6px 14px">${n.btn[0]}</button></div></div>`).join('')}</div>`:''}
<div class="panel"><h3>Next Adventure engine</h3><div class="engine">
<form id="engF"><label>Starting<input type="date" id="eStart" value="${esc(engOpts.start)}" min="${today()}"></label>
<label>Days you have<select id="eDays">${[1,2,3,4,5,7,10,14,21,30].map(d=>`<option value="${d}" ${engOpts.days===d?'selected':''}>${d} day${d===1?'':'s'}</option>`).join('')}</select></label>
<label>Budget up to<select id="eBud">${COST.map((c,i)=>`<option value="${i+1}" ${engOpts.budget===i+1?'selected':''}>${c}</option>`).join('')}</select></label>
<label>In the mood for<select id="eFocus"><option value="">Anything that fits me</option>${TK.map(k=>`<option value="${k}" ${engOpts.focus===k?'selected':''}>${TRAITS[k]}</option>`).join('')}</select></label></form>
<div>${pk?`<div class="pick"><span class="k">The pick: ${esc(pk.x.areaName)}, level ${pk.x.level}</span><h3>${esc(pk.x.name)}</h3><div class="place">${esc(pk.x.place)}</div><ul>${pk.why.map(w=>`<li>${esc(w)}</li>`).join('')}</ul><div class="row"><button class="btn" type="button" data-id2="${pk.x.id}">See details</button><button class="btn ghost" type="button" data-goal="${pk.x.id}">Make it a goal</button></div></div>
${res.length>1?`<div class="alts">${res.slice(1,3).map(r=>`<button type="button" data-id2="${r.x.id}"><b>${esc(r.x.name)}</b><span>${esc(r.x.place)}, ${esc(r.why[r.why.length>3?2:1])}</span></button>`).join('')}</div>`:''}`:`<div class="empty">Nothing fits those settings. Try more days, a higher budget or another start date.</div>`}
<p class="k" style="margin-top:10px">Considers ${all.length} adventures: season on your date, travel time from Bengaluru, your budget, your DNA, your stretch targets, and skips anything in your panic zone or blocked by a safety gate.</p></div></div></div>
<div class="rrow"><div class="panel"><h3>Long weekends and free windows</h3>
<div class="wk">${lws.length?lws.map(w=>`<div><span><b>${esc(w.name)}</b><small>${WD[new Date(w.from+'T00:00:00').getDay()]} ${esc(fmtDate(w.from))} to ${WD[new Date(w.to+'T00:00:00').getDay()]} ${esc(fmtDate(w.to))}, ${w.len} days${w.leave?`, ${w.leave} day${w.leave===1?'':'s'} of leave`:''}</small></span><button class="btn ghost" type="button" data-plan="${w.from}|${w.len}" style="min-height:38px;padding:6px 12px">Plan it</button></div>`).join(''):'<p class="k">No long weekends found.</p>'}</div>
<p class="k" style="margin:10px 0 6px">Holidays are national days plus Karnataka Rajyotsava; check your own leave calendar. Add a free window of your own:</p>
<form id="winF" class="row" style="margin:0"><input type="date" id="wFrom" aria-label="From" min="${today()}"><input type="date" id="wTo" aria-label="To" min="${today()}"><input id="wLab" placeholder="Label (optional)" aria-label="Label" style="flex:1;min-width:140px"><button class="btn ghost" type="submit" style="min-height:44px">Add window</button></form>
${(profile.windows||[]).length?`<div class="facts" style="margin-top:8px">${profile.windows.map((w,i)=>`<span class="chip">${esc(w.label||'Free window')}: ${esc(fmtDate(w.from))}–${esc(fmtDate(w.to))} <button type="button" data-delwin="${i}" aria-label="Remove" style="background:none;border:0;color:var(--mute);cursor:pointer">×</button></span>`).join('')}</div>`:''}</div>
<div class="panel"><h3>Novelty: ${thisM} of ${target} firsts in ${MON[NOW]}</h3><p class="k" style="margin:0">Firsts are the ones you tick when you log an adventure: new place, food, skill, fear faced or new people. Monthly target: <select id="fTarget" aria-label="Monthly firsts target" style="min-height:34px;padding:2px 8px">${[2,4,6,8,10,12].map(n=>`<option ${n===target?'selected':''}>${n}</option>`).join('')}</select></p>
<div class="nov">${last6.map(k=>`<div><span>${fbm[k]||0}</span><i style="height:${((fbm[k]||0)/mx)*70}px;${k===ym?'':'opacity:.55'}"></i><span>${MON[+k.slice(5)-1]}</span></div>`).join('')}</div></div></div>
<div class="panel"><h3>Season calendar</h3><p class="k" style="margin:0 0 10px">What's open to you each month (up to one level past where you are), with short-window adventures and rare events called out.</p>
<div class="cal">${cal.map(c=>`<div class="mon"><h4>${MON[c.mi]} ${c.y}<span>${c.n} open</span></h4><ul>${c.evs.map(e=>`<li class="ev"><button type="button" data-id2="${e[4]}" style="color:var(--tone)">✦ ${esc(e[2])}</button></li>`).join('')}${c.short.map(x=>`<li><button type="button" data-id2="${x.id}">${esc(x.name)}</button></li>`).join('')}${!c.evs.length&&!c.short.length?'<li class="k">No short-window adventures</li>':''}</ul></div>`).join('')}</div></div>`;
}
$('todayBox').addEventListener('click',e=>{const og=e.target.closest('[data-opengoal2]');if(og){lastFocus=og;openGoal(og.dataset.opengoal2);return}const c=e.target.closest('[data-id2]');if(c){lastFocus=c;openSheet(c.dataset.id2)}});
$('rBox').addEventListener('change',e=>{
if(['eStart','eDays','eBud','eFocus'].includes(e.target.id)){engOpts={start:$('eStart').value||today(),days:+$('eDays').value,budget:+$('eBud').value,focus:$('eFocus').value};renderRadar();return}
if(e.target.id==='fTarget'){profile=Object.assign({},profile,{firstsTarget:+e.target.value});saveProfile()}});
$('rBox').addEventListener('submit',e=>{if(e.target.id!=='winF')return;e.preventDefault();const f=$('wFrom').value,t=$('wTo').value;if(!f||!t||t<f)return;profile=Object.assign({},profile,{windows:(profile.windows||[]).concat([{from:f,to:t,label:$('wLab').value.trim().slice(0,40)}])});saveProfile()});
$('rBox').addEventListener('click',e=>{
const p=e.target.closest('[data-plan]');if(p){const [f,l]=p.dataset.plan.split('|');engOpts=Object.assign({},engOpts,{start:f,days:+l});renderRadar();$('engF').scrollIntoView({behavior:'smooth',block:'start'});return}
const dw=e.target.closest('[data-delwin]');if(dw){const ws=(profile.windows||[]).slice();ws.splice(+dw.dataset.delwin,1);profile=Object.assign({},profile,{windows:ws});saveProfile();return}
const og=e.target.closest('[data-opengoal2]');if(og){openGoal(og.dataset.opengoal2);return}
const c=e.target.closest('[data-id2]');if(c){lastFocus=c;openSheet(c.dataset.id2)}});
function saveProfile(){if(mode==='cloud')db.doc('state/profile').set(profile).catch(()=>{});else local.set('edge-profile',profile);renderAll()}

// ---------- field mode ----------
const BRIEF={
water:{r:['Drowning and strong currents','Sunburn and dehydration','Ear and sinus injury when diving'],s:['Cramps or panic in the water','Ear pain on descent','Feeling cold and clumsy after long immersion'],d:['Wear your life jacket and helmet the whole time on a raft','If you fall in a rapid: on your back, feet downstream and up','Never dive deeper or longer than your training allows','Don\'t fly within 24 hours of diving']},
air:{r:['Hard landings','Sudden wind changes','Equipment problems'],s:['Gusty or strengthening wind','A pilot or operator who rushes the safety briefing'],d:['Fly only with a certified operator; ask about the pilot\'s experience','Listen to the landing instructions twice','It\'s fine to cancel if the wind feels wrong']},
mount:{r:['Acute mountain sickness (AMS), HAPE and HACE above 2,500 m','Falls and twisted ankles','Fast weather changes'],s:['Headache with nausea or poor sleep (AMS)','Breathless at rest or a wet cough (HAPE)','Confusion or stumbling (HACE): descend immediately'],d:['Climb high, sleep low; above 3,000 m add about 300–500 m of sleeping height a day','Never go higher with symptoms; go down if they get worse','Drink 3–4 L of water a day','Altitude medicine only on a doctor\'s advice']},
snow:{r:['Hypothermia and frostbite','Snow blindness','Avalanches and hidden crevasses'],s:['Shivering you can\'t stop, slurred words','White, hard or numb fingers and toes','Gritty, painful eyes after sun on snow'],d:['Dress in layers and stay dry; change out of sweaty layers','UV400 sunglasses all day on snow','Walk in the guide\'s track; never go off alone']},
wild:{r:['Close animal encounters','Insect bites and leeches','Getting lost off trail'],s:['An animal changing its behaviour: ears back, mock charge','Swelling or fever after a bite'],d:['Stay in the vehicle on safari and keep your voice down','Keep your distance; never feed animals','Follow the ranger or guide at all times']},
endur:{r:['Heat exhaustion and heatstroke','Over-drinking water without salt','Overuse injuries'],s:['Dizziness, confusion or no longer sweating','Chest pain or a racing heart that won\'t settle'],d:['Start slower than you want to','Drink to thirst and take electrolytes','Stop at once for chest pain, fainting or confusion']},
wheels:{r:['Crashes on ghat roads','Fatigue','Breakdowns far from help'],s:['Drifting focus, heavy eyelids','Strange noises or handling from the bike'],d:['Full gear every ride; no riding ghats at night','Rest every 2 hours','Carry the tool and puncture kit, and know the nearest mechanic']},
under:{r:['Flash flooding in caves','Getting lost','Falls and cold water'],s:['Rising water or sudden rain outside','Lights dimming'],d:['Never cave without a local guide','Check the rain forecast first','Carry three light sources']},
sky:{r:['Driving tired at night','Cold at altitude after dark','Wildlife at night'],s:['Shivering, sleepiness at the wheel'],d:['Tell someone where you\'ll be','Pack an extra warm layer','Park somewhere safe and legal']},
culture:{r:['Crowd crush at big gatherings','Theft and scams','Getting separated'],s:['Crowd pressure building, people pushed from behind'],d:['Agree a meeting point','Keep valuables in a front pocket','Move to the edge of a crowd if it surges']},
solo:{r:['Scams and overcharging','Getting stranded','Nobody knowing where you are'],s:['Pressure to decide fast, offers that seem too good'],d:['Share your live location with your trusted contact','Keep emergency cash and a charged power bank','Trust your instincts and leave early']},
inner:{r:['Emotional intensity during long silence','Strain from long sitting'],s:['Feeling unsafe or overwhelmed'],d:['Tell the teachers if you\'re struggling; it\'s allowed','Stretch between sittings']},
climb:{r:['Falls from a missed clip or a bad belay','Rockfall','Finger and shoulder strain'],s:['A knot or harness nobody has checked','Wet or crumbling rock','Pumped arms and shaky legs'],d:['Partner-check harness, knot and belay device before every climb','Wear a helmet outdoors','Never climb or canyon after heavy rain','Rest when your fingers hurt; tendons heal slowly']},
coast:{r:['Rip currents and rough sea','Capsizing far from shore','Sunburn and dehydration'],s:['Ferries or boats cancelling','Locals not swimming at a beach','Feeling cold, dizzy or seasick'],d:['Wear a life jacket on every small boat','Swim only where locals swim','Never freedive or snorkel alone','Tell someone your return time before paddling out']},
spect:{r:['Crowds and stampedes at viewpoints','Slippery rocks near waterfalls','Disturbing wildlife'],s:['Barriers or closures at falls','Rising water after rain','Animals changing behaviour because of people'],d:['Never cross barriers at waterfalls','No lights or flash on nesting turtles or roosting birds','Book capped-entry sites early','Keep a few days flexible: nature runs on its own clock']}};
let dict=null,dictOn=false;
const phoneDigits=p=>String(p||'').replace(/[^\d]/g,'');
const wa=(phone,text)=>`https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent(text)}`;
const fmtDT=s=>{if(!s)return '';const [d,t]=String(s).split('T');return `${fmtDate(d)}${t?`, ${t.slice(0,5)}`:''}`};
const nowLocal=()=>{const d=new Date();return `${iso(d)}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const tripName=t=>byId[t.adv]?byId[t.adv].name:(t.title||'Trip');
const tripArea=t=>byId[t.adv]?byId[t.adv].area:(t.area||'solo');
function activeTrip(){const n=today();return trips.find(t=>t.status!=='done'&&t.start<=n&&t.end>=n)||trips.find(t=>t.status==='active')}
function planText(t){const c=t.contact||{};return `Hi ${c.name||'there'}, here's my trip plan.\n\nAdventure: ${tripName(t)}\nWhere: ${t.where||(byId[t.adv]||{}).place||''}\nDates: ${fmtDate(t.start)} to ${fmtDate(t.end)}\n${t.operator?`Operator or guide: ${t.operator}${t.operatorPhone?` (${t.operatorPhone})`:''}\n`:''}${t.stay?`Staying at: ${t.stay}\n`:''}${t.route?`Route: ${t.route}\n`:''}${t.hospital?`Nearest hospital: ${t.hospital}\n`:''}\nI'll check in at:\n${(t.checkins||[]).map(c=>`- ${fmtDT(c.at)}${c.label?` (${c.label})`:''}`).join('\n')}\n\nIf you don't hear from me within 2 hours of a check-in: 1) call me, 2) call the operator, 3) call 112 and read them this plan.`}
function sosText(t){const last=(t.checkins||[]).filter(c=>c.done).map(c=>c.doneAt).sort().pop();return `SOS. I need help. I'm on ${tripName(t)} near ${t.where||(byId[t.adv]||{}).place||'my planned route'}. ${last?`Last check-in ${fmtDT(last)}. `:''}${t.operator?`Operator: ${t.operator}${t.operatorPhone?` ${t.operatorPhone}`:''}. `:''}Please call me now. If I don't answer, call 112. I'm sharing my live location next.`}
async function writeTrip(t){if(mode==='cloud')await db.collection('trips').doc(t.id).set(t);else{const i=trips.findIndex(z=>z.id===t.id);if(i<0)trips.push(t);else trips[i]=t;local.set('edge-trips',trips);renderAll()}}
async function deleteTrip(id){if(mode==='cloud')await db.collection('trips').doc(id).delete();else{trips=trips.filter(t=>t.id!==id);local.set('edge-trips',trips);renderAll()}}
function briefHtml(area){const b=BRIEF[area]||BRIEF.solo;return `<div class="brief"><div class="lbl">Main risks</div><ul>${b.r.map(i=>`<li>${esc(i)}</li>`).join('')}</ul><div class="lbl">Warning signs</div><ul>${b.s.map(i=>`<li>${esc(i)}</li>`).join('')}</ul><div class="lbl">What to do</div><ul>${b.d.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`}
function renderField(){
const box=$('fBox');if(!box)return;const keep=$('fnText')?{t:$('fnText').value,f:$('fnFear').value,a:$('fnAlive').value}:null;const t=activeTrip(),up=trips.filter(z=>z.status!=='done'&&z!==t&&z.end>=today()).sort((a,b)=>a.start.localeCompare(b.start));
const plan='<button class="btn" type="button" data-newtrip="1">Plan a trip</button>',red=`<div class="row redr"><button class="btn ghost" type="button" data-red aria-pressed="${HOST.red()}">${HOST.red()?'Back to normal colours':'Red screen for the night'}</button></div>`;
let h=t?'<div class="lhead"><div><h2>Field mode</h2></div></div>':`<div class="lhead"><div><h2>Field mode</h2><div class="sync">Plan a trip, share it with your trusted contact, then check in, log and stay calm while you're out there.</div></div>${plan}</div>`;
if(t){const ar=tripArea(t),now=nowLocal(),ci=(t.checkins||[]).slice().sort((a,b)=>a.at.localeCompare(b.at)),nx=ci.find(c=>!c.done),day=Math.max(1,daysUntil(today())-daysUntil(t.start)+1),len=daysUntil(t.end)-daysUntil(t.start)+1;
const tx=byId[t.adv];
h+=`<div class="trip"><div class="fhero">${tx?pcCached(tx,900,300):''}<div class="fcap"><span class="k2">Active trip, day ${day} of ${len}</span><h3>${esc(tripName(t))}</h3><div class="place">${esc(t.where||(tx||{}).place||'')}</div><div class="fprog" aria-hidden="true">${Array.from({length:Math.min(len,30)},(_,i)=>`<i class="${i<day?'on':''}"></i>`).join('')}</div></div></div>
${nx?`<p style="margin-top:16px;margin-bottom:0">${nx.at<now?`<strong style="color:#ffb0a4">Check-in overdue since ${esc(fmtDT(nx.at))}.</strong> Check in now so ${esc((t.contact||{}).name||'your contact')} doesn't worry.`:`Next check-in: <strong>${esc(fmtDT(nx.at))}</strong>${nx.label?` (${esc(nx.label)})`:''}`}</p>`:'<p style="margin-top:16px;margin-bottom:0" class="k">All check-ins done. Send a quick "I\'m OK" whenever you like.</p>'}
<div class="bigrow"><button class="btn sos" type="button" data-sos="${esc(t.id)}" aria-label="SOS. Call 112 or send for help">SOS</button>${nx?`<a class="btn" style="text-align:center;text-decoration:none;display:grid;place-items:center" href="${wa((t.contact||{}).phone,`Checking in from ${tripName(t)}: all good. ${fmtDT(now)}`)}" target="_blank" rel="noopener" data-checkin="${esc(t.id)}|${esc(nx.at)}">Check in now</a>`:`<a class="btn" style="text-align:center;text-decoration:none;display:grid;place-items:center" href="${wa((t.contact||{}).phone,`Quick update from ${tripName(t)}: I'm OK. ${fmtDT(now)}`)}" target="_blank" rel="noopener">Send "I'm OK"</a>`}<button class="btn ghost" type="button" id="calmGo">Calm: 60-second breathing</button></div>${red}
<div class="lbl">Field note</div>
<form id="fnF" class="log"><div class="row" style="margin:0"><textarea id="fnText" rows="3" placeholder="What's happening right now?" style="flex:1;min-width:0;width:100%"></textarea>${dict?`<button class="btn ghost mic ${dictOn?'on':''}" type="button" id="micBtn" aria-label="Dictate">${dictOn?'■':'🎤'}</button>`:''}</div>
<div class="two"><label for="fnFear"><span class="rv"><span>Fear right now</span><output id="fnFearO">5</output></span><input type="range" id="fnFear" min="1" max="10" value="5"></label><label for="fnAlive"><span class="rv"><span>Aliveness right now</span><output id="fnAliveO">7</output></span><input type="range" id="fnAlive" min="1" max="10" value="7"></label></div>
${mode==='cloud'&&assets?'<label>Photo <small>optional</small><input type="file" id="fnPhoto" accept="image/*"></label>':''}
<p class="err" id="fnErr" role="alert"></p><div class="row" style="margin:0"><button class="btn" type="submit" id="fnSave">Add note</button></div></form>
${(t.notes||[]).length?`<div style="margin-top:10px">${(t.notes||[]).slice().reverse().map(n=>`<div class="fn"><small>${esc(fmtDT(n.at))}, fear ${esc(n.fear)}, alive ${esc(n.alive)}</small>${n.text?`<p>${esc(n.text)}</p>`:''}${n.photo&&/^[\w-]+$/.test(n.photo)?`<div class="thumbs"><img data-blob="${n.photo}" alt="Field photo"></div>`:''}</div>`).join('')}</div>`:''}
${ci.length?`<div class="gsec"><h3>Check-ins</h3><span>${ci.filter(c=>c.done).length} of ${ci.length} done</span></div>`:''}
${ci.map(c=>`<div class="ci ${c.done?'done':c.at<now?'over':''}"><span><span class="t">${esc(fmtDT(c.at))}</span><small class="k" style="display:block">${esc(c.label||'')}${c.done?`, checked in ${esc(fmtDT(c.doneAt))}`:''}</small></span>${c.done?'':`<button class="edit" type="button" data-cimark="${esc(t.id)}|${esc(c.at)}" style="margin:0">Mark done</button>`}</div>`).join('')}
<details class="fold"><summary>Safety briefing: ${esc(areaName(ar)||'this trip')}</summary>${briefHtml(ar)}</details>
<p class="k">Emergency in India: <strong style="color:var(--ink)">112</strong> (all services), ambulance <strong style="color:var(--ink)">108</strong>. Abroad: <strong style="color:var(--ink)">112</strong> works in Europe and many other countries.</p>
<div class="row"><button class="btn" type="button" data-finish="${esc(t.id)}">Finish trip and log it</button><button class="btn ghost" type="button" data-edittrip="${esc(t.id)}">Edit trip</button><button class="btn ghost" type="button" data-card="${esc(t.id)}">Save offline trip card</button></div><p class="err" id="cardMsg" role="status"></p></div>`}
if(t)h+=`<div class="row">${plan.replace('class="btn"','class="btn ghost"').replace('Plan a trip','Plan another trip')}</div>`;
h+=up.length?`<div class="gsec"><h3>Upcoming trips</h3></div><div class="entries">${up.map(z=>`<div class="arow"><h3>${esc(tripName(z))}<button class="edit" type="button" data-edittrip="${esc(z.id)}" style="margin:0">Edit</button></h3><p>${esc(fmtDate(z.start))} to ${esc(fmtDate(z.end))}, ${(z.checkins||[]).length} check-ins, contact: ${esc((z.contact||{}).name||'not set')}</p>
<div class="row"><a class="btn" style="text-decoration:none" href="${wa((z.contact||{}).phone,planText(z))}" target="_blank" rel="noopener">Send plan on WhatsApp</a><button class="btn ghost" type="button" data-copyplan="${esc(z.id)}">Copy plan</button><button class="btn ghost" type="button" data-card="${esc(z.id)}">Save offline trip card</button><button class="btn ghost" type="button" data-startnow="${esc(z.id)}">Start now</button></div></div>`).join('')}</div><p class="err" id="cardMsg2" role="status"></p>`:(t?'':`<div class="empty">No trips planned. Plan one before your next adventure: Safarnama builds the safety briefing, check-in times and a plan to send your trusted contact.</div>`);
h+=`<p class="k" style="margin-top:16px">Safarnama can't send alerts on its own while it's closed. Your safety net is the plan you send your trusted contact, plus live-location sharing on your phone. Check-ins and SOS open WhatsApp with the message ready.</p>`;
box.innerHTML=h;
if(keep&&$('fnText')){$('fnText').value=keep.t;$('fnFear').value=keep.f;$('fnFearO').textContent=keep.f;$('fnAlive').value=keep.a;$('fnAliveO').textContent=keep.a}
const fF=$('fnF');if(fF){['fnFear','fnAlive'].forEach(id=>$(id).addEventListener('input',()=>{$(id+'O').textContent=$(id).value}));fF.addEventListener('submit',e=>{e.preventDefault();addNote(t)})}
const mb=$('micBtn');if(mb)mb.addEventListener('click',()=>{if(dictOn){dict.stop().catch(()=>{});return}dict.start().catch(err=>{const fe=$('fnErr');if(fe)fe.textContent=err&&err.code==='not_granted'?'Dictation is switched off. You can still type.':'Dictation isn\'t available right now.'})});
const cg=$('calmGo');if(cg)cg.addEventListener('click',startCalm);
}
async function addNote(t){
const text=$('fnText').value.trim(),f=$('fnPhoto'),file=f&&f.files[0];if(!text&&!file){$('fnErr').textContent='Write a note or add a photo.';return}
const b=$('fnSave');b.disabled=true;b.textContent='Saving…';
try{let photo=null;if(file&&assets){const r=await assets.upload(await shrink(file));photo=r&&r.id}
const cur=trips.find(z=>z.id===t.id)||t;const fear=+$('fnFear').value,alive=+$('fnAlive').value;$('fnText').value='';await writeTrip(Object.assign({},cur,{status:'active',notes:(cur.notes||[]).concat([{at:nowLocal(),text,fear,alive,photo}])}))}
catch(e){if($('fnText')&&!$('fnText').value)$('fnText').value=text;const fe=$('fnErr');if(fe)fe.textContent='Couldn\'t save the note. Check your signal and try again.';b.disabled=false;b.textContent='Add note'}}
function markCheckin(id,at){const t=trips.find(z=>z.id===id);if(!t)return;writeTrip(Object.assign({},t,{status:'active',checkins:(t.checkins||[]).map(c=>c.at===at?Object.assign({},c,{done:true,doneAt:nowLocal()}):c)})).catch(()=>{})}
function defaultCheckins(start,end){const out=[{at:`${start}T09:00`,label:'Leaving'}];let d=start;let i=0;while(d<=end&&i<40){out.push({at:`${d}T20:00`,label:d===end?'Back safe':'Evening check-in'});d=addDays(d,1);i++}return out}
function openTrip(id,adv){
const t=id?trips.find(z=>z.id===id):null;const c=(t&&t.contact)||profile.contact||{name:'',phone:''};
const x=byId[(t&&t.adv)||adv];const st=(t&&t.start)||(goals.find(g=>g.adv===adv&&!g.done)||{}).target||nextSat();
const en=(t&&t.end)||addDays(st,Math.max(0,Math.min(x?x.days:1,30)-1));
const ci=(t&&t.checkins)||defaultCheckins(st,en);
$('sheetBox').innerHTML=`<span class="k">${t?'Edit trip':'New trip'}</span><h2 id="dTitle">${t?'Edit trip plan':'Plan a trip'}</h2>
<form class="log" id="tF" novalidate>
<label>Adventure<select id="tAdv">${advOptions((t&&!t.adv)?'custom':((t&&t.adv)||adv||''))}</select></label>
<label id="tTitleL" style="display:${t&&!t.adv?'grid':'none'}">Trip name<input id="tTitle" value="${esc((t&&t.title)||'')}"></label>
<div class="two"><label>Start<input type="date" id="tStart" value="${esc(st)}"></label><label>End<input type="date" id="tEnd" value="${esc(en)}"></label></div>
<label>Exactly where <small>town, trail or base</small><input id="tWhere" value="${esc((t&&t.where)||'')}" placeholder="${esc(x?x.place:'')}"></label>
<div class="two"><label>Operator or guide<input id="tOp" value="${esc((t&&t.operator)||'')}"></label><label>Their phone<input id="tOpP" type="tel" value="${esc((t&&t.operatorPhone)||'')}"></label></div>
<label>Staying at<input id="tStay" value="${esc((t&&t.stay)||'')}"></label>
<label>Route or day plan<textarea id="tRoute" rows="2">${esc((t&&t.route)||'')}</textarea></label>
<label>Nearest hospital or clinic<input id="tHosp" value="${esc((t&&t.hospital)||'')}" placeholder="Look this up before you go"></label>
<div class="two"><label>Trusted contact<input id="tCN" value="${esc(c.name||'')}"></label><label>Their WhatsApp number <small>with country code, e.g. +91</small><input id="tCP" type="tel" value="${esc(c.phone||'')}"></label></div>
<fieldset><legend>Check-in times</legend><div id="tCis">${ci.map((k,i)=>`<div class="row" style="margin:0 0 6px"><input type="datetime-local" data-ci="${i}" value="${esc(k.at)}" style="flex:1;min-width:0"><input data-cil="${i}" value="${esc(k.label||'')}" placeholder="Label" style="flex:1;min-width:0"><button class="edit" type="button" data-cidel="${i}" style="margin:0" aria-label="Remove">×</button></div>`).join('')}</div>
<div class="row" style="margin:0"><button class="btn ghost" type="button" id="tCiAdd" style="min-height:38px;padding:6px 12px">Add a check-in</button><button class="btn ghost" type="button" id="tCiAuto" style="min-height:38px;padding:6px 12px">Reset to daily 8 PM</button></div></fieldset>
<p class="err" id="tErr" role="alert"></p>
<div class="row"><button class="btn" type="submit">Save trip</button><button class="btn ghost" type="button" id="close">Cancel</button>${t?'<button class="btn danger" type="button" id="tDel">Delete</button>':''}</div></form>`;
showSheet(null);
let cis=ci.map(k=>Object.assign({},k)),own=!!t;                      // until you touch the check-ins, they follow the dates
const follow=()=>{const s=$('tStart').value,e=$('tEnd').value;if(!own&&s&&e>=s){cis=defaultCheckins(s,e);drawCis()}};
$('tStart').addEventListener('change',()=>{if($('tEnd').value<$('tStart').value)$('tEnd').value=$('tStart').value;follow()});$('tEnd').addEventListener('change',follow);$('tCis').addEventListener('input',()=>{own=true});
const readCis=()=>{cis=cis.map((k,i)=>{const a=$('sheetBox').querySelector(`[data-ci="${i}"]`),l=$('sheetBox').querySelector(`[data-cil="${i}"]`);return Object.assign({},k,{at:a?a.value:k.at,label:l?l.value:k.label})})};
const drawCis=()=>{$('tCis').innerHTML=cis.map((k,i)=>`<div class="row" style="margin:0 0 6px"><input type="datetime-local" data-ci="${i}" value="${esc(k.at)}" style="flex:1;min-width:0"><input data-cil="${i}" value="${esc(k.label||'')}" placeholder="Label" style="flex:1;min-width:0"><button class="edit" type="button" data-cidel="${i}" style="margin:0" aria-label="Remove">×</button></div>`).join('')};
$('tCis').addEventListener('click',e=>{const d=e.target.closest('[data-cidel]');if(d){readCis();cis.splice(+d.dataset.cidel,1);drawCis()}});
$('tCiAdd').addEventListener('click',()=>{readCis();cis.push({at:`${$('tStart').value||today()}T12:00`,label:''});drawCis()});
$('tCiAuto').addEventListener('click',()=>{cis=defaultCheckins($('tStart').value||today(),$('tEnd').value||$('tStart').value||today());drawCis()});
$('tAdv').addEventListener('change',()=>{const v=$('tAdv').value;$('tTitleL').style.display=v==='custom'?'grid':'none';const xx=byId[v];if(xx&&!t){$('tEnd').value=addDays($('tStart').value,Math.max(0,Math.min(xx.days,30)-1));cis=defaultCheckins($('tStart').value,$('tEnd').value);drawCis()}});
$('tF').addEventListener('submit',async e=>{e.preventDefault();readCis();const a=$('tAdv').value,s=$('tStart').value,en2=$('tEnd').value,err=$('tErr');
if(!a){err.textContent='Choose an adventure, or "My own adventure".';return}if(a==='custom'&&!$('tTitle').value.trim()){err.textContent='Name your trip.';return}if(!s||!en2||en2<s){err.textContent='Check the start and end dates.';return}
const contact={name:$('tCN').value.trim(),phone:$('tCP').value.trim()};
const obj=Object.assign({},t||{id:'trip-'+Date.now().toString(36),notes:[],status:'planned',created:new Date().toISOString()},{adv:byId[a]?a:null,title:byId[a]?byId[a].name:$('tTitle').value.trim(),area:byId[a]?byId[a].area:'solo',start:s,end:en2,where:$('tWhere').value.trim(),operator:$('tOp').value.trim(),operatorPhone:$('tOpP').value.trim(),stay:$('tStay').value.trim(),route:$('tRoute').value.trim(),hospital:$('tHosp').value.trim(),contact,checkins:cis.filter(k=>k.at).sort((p,q)=>p.at.localeCompare(q.at))});
try{await writeTrip(obj);if(contact.name&&JSON.stringify(contact)!==JSON.stringify(profile.contact||{})){profile=Object.assign({},profile,{contact});saveProfile()}closeSheet();go('field')}catch(x2){err.textContent='Couldn\'t save the trip. Try again.'}});
const del=$('tDel');if(del)del.addEventListener('click',async()=>{if(del.dataset.sure){try{await deleteTrip(t.id);closeSheet()}catch(x3){$('tErr').textContent='Couldn\'t delete right now.'}}else{del.dataset.sure='1';del.textContent='Tap again to delete'}});
}
function openSos(id){const t=trips.find(z=>z.id===id);if(!t)return;const c=t.contact||{};
$('sheetBox').innerHTML=`<span class="k" style="color:#ffb0a4">Emergency</span><h2 id="dTitle">SOS</h2>
<div class="sosb"><button class="btn sos" type="button" data-call="tel:112"><b>Call 112</b><span>Police, fire or ambulance</span></button>
<button class="btn ghost" type="button" data-call="tel:108"><b>Call 108</b><span>Ambulance in most states</span></button>
<button class="btn ghost" type="button" data-call="sms"><b>Text ${esc(c.name||'my contact')}</b><span>Works on a weak signal, without data</span></button>
<a class="btn ghost" id="sosWa" href="${wa(c.phone,sosText(t))}" target="_blank" rel="noopener"><b>WhatsApp ${esc(c.name||'my contact')}</b><span>Needs data</span></a>
${c.phone?`<button class="btn ghost" type="button" data-call="tel:${esc(c.phone)}"><b>Call ${esc(c.name||'my contact')}</b></button>`:''}</div>
<p class="blurb" id="sosAt" role="status">Finding where you are.</p>
<p class="k">If a call does not start, dial 112 from your phone app. It works on any network, even without your own signal.</p>
<div class="lbl">Your trip details</div><pre style="white-space:pre-wrap;background:var(--raise2);padding:12px;border-radius:10px;font:calc(16*var(--t,1px))/1.5 var(--say)">${esc(planText(t))}</pre>
<div class="sosb"><button class="btn ghost" type="button" id="close"><b>Close</b></button></div>`;showSheet(null);const h=$('dTitle');h.tabIndex=-1;h.focus();
let at='';$('sheetBox').onclick=e=>{const b=e.target.closest('[data-call]');if(!b)return;const k=b.dataset.call;HOST.call(k==='sms'?`sms:${String(c.phone||'').replace(/[^\d+]/g,'')}?&body=${encodeURIComponent(sosText(t)+at)}`:k)};
/* the position goes into the message, and nowhere else */
const say=x=>{const e=$('sosAt');if(e)e.textContent=x};if(!navigator.geolocation)return say('This phone does not give its position. Say where you are in the message.');
navigator.geolocation.getCurrentPosition(p=>{const a=p.coords.latitude.toFixed(5),b=p.coords.longitude.toFixed(5),m=Math.round(p.coords.accuracy);at=` My position: ${a}, ${b}, within ${m} m. https://maps.google.com/?q=${a},${b}`;const w=$('sosWa');if(w)w.href=wa(c.phone,sosText(t)+at);say(`You are at ${a}, ${b}, within ${m} metres. This is in both messages. Read it out if you call.`)},()=>say('Your position could not be read. Say where you are in the message.'),{enableHighAccuracy:true,timeout:25000,maximumAge:60000})}
function tripCard(t){const x=byId[t.adv],b=BRIEF[tripArea(t)]||BRIEF.solo,gear=(GEAR[tripArea(t)]||[]).concat(['First-aid kit','Power bank','Copies of ID']);
const L=a=>a.map(i=>`<li>${esc(i)}</li>`).join('');
return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trip card: ${esc(tripName(t))}</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:0 auto;padding:20px;color:#111}h1{font-size:28px;margin:0}h2{font-size:18px;margin:20px 0 6px;border-bottom:2px solid #ff7a3d}.sos{background:#d93a40;color:#fff;padding:12px;border-radius:8px;font-size:18px}pre{white-space:pre-wrap;font:inherit;background:#f4f4f4;padding:12px;border-radius:8px}</style></head><body>
<h1>${esc(tripName(t))}</h1><p>${esc(t.where||(x||{}).place||'')}, ${esc(fmtDate(t.start))} to ${esc(fmtDate(t.end))}</p>
<p class="sos">Emergency: 112 (all services), Ambulance 108, ${esc((t.contact||{}).name||'Contact')}: ${esc((t.contact||{}).phone||'')}${t.operatorPhone?`, Operator: ${esc(t.operatorPhone)}`:''}</p>
<h2>Plan shared with ${esc((t.contact||{}).name||'my contact')}</h2><pre>${esc(planText(t))}</pre>
<h2>Main risks</h2><ul>${L(b.r)}</ul><h2>Warning signs</h2><ul>${L(b.s)}</ul><h2>What to do</h2><ul>${L(b.d)}</ul>
<h2>Gear checklist</h2><ul>${L(gear)}</ul><p style="color:#666;font-size:13px">Saved from Safarnama. Works offline.</p></body></html>`}
let calmTimer=null;
function startCalm(){const c=$('calm'),o=$('orb'),T=$('calmT'),N=$('calmN');c.classList.add('on');$('calmX').focus();const ph=[['Breathe in',1.6],['Hold',1.6],['Breathe out',1],['Hold',1]];let i=0,n=0;
const step=()=>{const [t,sc]=ph[i%4];T.textContent=t;o.style.transform=`scale(${sc})`;N.textContent=`${Math.max(0,60-n*4)} seconds left`;i++;n++;if(n>15){T.textContent='Well done. Notice how you feel.';o.style.transform='scale(1)';N.textContent='';clearInterval(calmTimer);calmTimer=null}};
step();clearInterval(calmTimer);calmTimer=setInterval(step,4000)}
$('calmX').addEventListener('click',()=>{clearInterval(calmTimer);calmTimer=null;$('calm').classList.remove('on')});
let finishingTrip=null;
$('fBox').addEventListener('click',async e=>{
if(e.target.closest('[data-newtrip]')){lastFocus=e.target;openTrip(null,'');return}
const et=e.target.closest('[data-edittrip]');if(et){lastFocus=et;openTrip(et.dataset.edittrip);return}
const rd=e.target.closest('[data-red]');if(rd){const on=HOST.red(!HOST.red());rd.setAttribute('aria-pressed',on);rd.textContent=on?'Back to normal colours':'Red screen for the night';return}
const so=e.target.closest('[data-sos]');if(so){openSos(so.dataset.sos);return}
const ck=e.target.closest('[data-checkin]');if(ck){const [id,at]=ck.dataset.checkin.split('|');markCheckin(id,at);return}
const cm=e.target.closest('[data-cimark]');if(cm){const [id,at]=cm.dataset.cimark.split('|');markCheckin(id,at);return}
const sn=e.target.closest('[data-startnow]');if(sn){const t=trips.find(z=>z.id===sn.dataset.startnow);if(t)writeTrip(Object.assign({},t,{status:'active',start:t.start>today()?today():t.start})).catch(()=>{});return}
const cp=e.target.closest('[data-copyplan]');if(cp){const t=trips.find(z=>z.id===cp.dataset.copyplan);try{await navigator.clipboard.writeText(planText(t));cp.textContent='Copied'}catch(x){cp.textContent='Copy not allowed here'}return}
const cd=e.target.closest('[data-card]');if(cd){const t=trips.find(z=>z.id===cd.dataset.card);const msg=$('cardMsg')||$('cardMsg2');let dl=null;try{dl=HOST.use('downloads')}catch(x){dl=null}
if(!dl){if(msg)msg.textContent='Saving files isn\'t available here. Use Copy plan instead.';return}
try{await dl.save({filename:`Safarnama trip card - ${tripName(t).replace(/[^\w\- ]/g,'')}.html`,data:tripCard(t)});if(msg){msg.style.color='var(--mute)';msg.textContent='Saved. Open it from your Files app when you\'re offline.'}}catch(x){if(msg)msg.textContent=x&&x.code==='declined'?'Not saved.':'Couldn\'t save the file here. Try from a browser.'}return}
const fi=e.target.closest('[data-finish]');if(fi){const t=trips.find(z=>z.id===fi.dataset.finish);if(!t)return;const ns=t.notes||[];const best=ns.slice().sort((a,b)=>b.alive-a.alive)[0];
finishingTrip=t.id;openForm({fresh:true,log:{id:'log-'+Date.now().toString(36),adv:t.adv,title:t.title,area:tripArea(t),level:byId[t.adv]?byId[t.adv].level:1,date:t.start,days:daysUntil(t.end)-daysUntil(t.start)+1,place:t.where,alive:best?best.alive:7,fearBefore:ns.length?ns[0].fear:5,fearAfter:ns.length?ns[ns.length-1].fear:3,moment:best&&best.text?best.text.slice(0,200):'',notes:ns.map(n=>`${fmtDT(n.at)}: ${n.text||'(photo)'}`).join('\n'),photos:ns.map(n=>n.photo).filter(Boolean)}})}});

// ---------- integration: debrief, story, book ----------
let sampler=null,storyCtl=null,bookYear=null;
const DQ=['When did you feel most alive, and why?','What scared you, and what did you do with that fear?','What surprised you about yourself?','What would you do differently?','What\'s one thing you\'re bringing back into everyday life?'];
const logTitle=l=>byId[l.adv]?byId[l.adv].name:(l.title||'Adventure');
const logPlace=l=>l.place||(byId[l.adv]||{}).place||'';
function regionOf(l){const x=byId[l.adv];const p=logPlace(l).split(',').map(s=>s.trim()).filter(Boolean);const last=p[p.length-1]||'';if(x&&x.region==='W')return {country:last,state:null};if(/bengaluru/i.test(last)||!last)return {country:'India',state:'Karnataka'};return {country:'India',state:last}}
async function patchLog(id,patch){const l=logs.find(z=>z.id===id);if(!l)return;await writeLog(Object.assign({},l,patch))}
function openDebrief(id){
const l=logs.find(z=>z.id===id);if(!l)return;const d=l.debrief||{q:[]};
$('sheetBox').innerHTML=`<span class="k">Debrief, ${esc(fmtDate(l.date))}</span><h2 id="dTitle">${esc(logTitle(l))}</h2>
<p class="place" style="margin:4px 0 10px">Five minutes, while it's fresh. Honest beats polished.</p>
<form class="log" id="dbF">${DQ.map((q,i)=>`<label>${i+1}. ${esc(q)}<textarea id="dq${i}" rows="3">${esc(d.q[i]||'')}</textarea></label>`).join('')}
<fieldset><legend>Numbers for your lifetime stats <small style="font-weight:400;color:var(--mute)">optional</small></legend><div class="two"><label>Distance covered (km)<input type="number" id="dKm" min="0" step="0.1" value="${esc(l.distanceKm??'')}"></label><label>Highest point (m)<input type="number" id="dAlt" min="0" value="${esc(l.altM??'')}"></label></div><label>Deepest dive (m)<input type="number" id="dDep" min="0" value="${esc(l.depthM??'')}"></label></fieldset>
<p class="err" id="dbErr" role="alert"></p><div class="row"><button class="btn" type="submit">Save debrief</button><button class="btn ghost" type="button" id="close">Cancel</button></div></form>`;
showSheet(null);$('dq0').focus();
$('dbF').addEventListener('submit',async e=>{e.preventDefault();const q=DQ.map((_,i)=>$('dq'+i).value.trim());if(!q.some(Boolean)){$('dbErr').textContent='Answer at least one question.';return}
const num=id=>{const v=$(id).value;return v===''?null:Math.max(0,+v)};
try{await patchLog(id,{debrief:{q,at:new Date().toISOString()},distanceKm:num('dKm'),altM:num('dAlt'),depthM:num('dDep')});closeSheet();openStory(id)}catch(x){$('dbErr').textContent='Couldn\'t save. Try again.'}});
}
function storyPrompt(l){const d=(l.debrief&&l.debrief.q)||[];
return `Write a short first-person story (180 to 260 words) about this adventure, for my personal yearly Book of Adventures. Write it as me, in plain, vivid, honest English: concrete details, no clichés, no hashtags, no emoji, no title, no moral at the end. Use ONLY the facts below; do not invent events, people, dialogue, weather or numbers that aren't given. If details are thin, keep it short rather than padding.

Adventure: ${logTitle(l)}
Where: ${logPlace(l)}
Date: ${fmtDate(l.date)}${l.days>1?`, ${l.days} days`:''}
With: ${l.with||'not said'}
How alive I felt: ${l.alive}/10
Fear before: ${l.fearBefore}/10, fear after: ${l.fearAfter}/10
Firsts: ${(l.firsts||[]).join(', ')||'none noted'}
Most alive moment: ${l.moment||'not noted'}
My notes: ${(l.notes||'none').slice(0,3000)}
${DQ.map((q,i)=>d[i]?`${q} ${d[i]}`:'').filter(Boolean).join('\n')}`}
function openStory(id){
const l=logs.find(z=>z.id===id);if(!l)return;
$('sheetBox').innerHTML=`<span class="k">Story, ${esc(fmtDate(l.date))}</span><h2 id="dTitle">${esc(logTitle(l))}</h2>
<p class="place" style="margin:4px 0 10px">${sampler?'Claude can draft it from your log and debrief, using only what you wrote. Then make it yours.':'Write the story of this adventure in your own words.'}</p>
<textarea class="storyta" id="stT" placeholder="${l.debrief?'':'Tip: do the debrief first and the story will be much richer.'}">${esc(l.story||'')}</textarea>
<p class="err" id="stErr" role="status"></p>
<div class="row">${sampler?`<button class="btn ghost" type="button" id="stGen">${l.story?'Redraft with Claude':'Draft with Claude'}</button><button class="btn ghost" type="button" id="stStop" style="display:none">Stop</button>`:''}<button class="btn" type="button" id="stSave">Save story</button><button class="btn ghost" type="button" id="close">Close</button></div>`;
showSheet(null);
const g=$('stGen');if(g)g.addEventListener('click',async()=>{
if($('stT').value.trim()&&!g.dataset.sure&&l.story){g.dataset.sure='1';g.textContent='Tap again to replace your story';return}
storyCtl=new AbortController();g.disabled=true;$('stStop').style.display='';$('stErr').style.color='var(--mute)';$('stErr').textContent='Thinking…';
try{const r=await sampler(storyPrompt(l),{signal:storyCtl.signal,cache:false,onText:({text})=>{$('stT').value=text;$('stErr').textContent=''}});$('stT').value=r.text.trim();$('stErr').textContent=r.truncated?'Cut short. Edit it, then save.':'Drafted. Edit anything that isn\'t quite you, then save.'}
catch(e){if(e.text&&$('stT'))$('stT').value=e.text;const m={cancelled:'Stopped.',not_granted:'Your Claude key was not accepted. You can still write it yourself.',rate_limited:'Too many requests right now. Try again in a while.',capped:'That is today’s limit for Claude. It starts again tomorrow.',refused:'Claude couldn\'t write this one. Try writing it yourself.'};$('stErr').style.color='';$('stErr').textContent=m[e.code]||'Couldn\'t draft it right now. Try again later.';if(e.code==='not_granted'||e.code==='sampling_disabled'){sampler=null}}
finally{if($('stGen')){g.disabled=false;delete g.dataset.sure;g.textContent='Redraft with Claude'}if($('stStop'))$('stStop').style.display='none'}});
const st=$('stStop');if(st)st.addEventListener('click',()=>storyCtl&&storyCtl.abort());
$('stSave').addEventListener('click',async()=>{try{await patchLog(id,{story:$('stT').value.trim()});$('stErr').style.color='var(--mute)';$('stErr').textContent='Saved to your Book of Adventures.'}catch(e){$('stErr').textContent='Couldn\'t save. Try again.'}});
}
function lifetime(L){
const regs=L.map(regionOf);const states=new Set(regs.filter(r=>r.state).map(r=>r.state)),countries=new Set(regs.map(r=>r.country));
const mx=k=>Math.max(0,...L.map(l=>+l[k]||0));
return [[L.length,'adventures'],[L.reduce((t,l)=>t+(+l.days||1),0),'days out there'],[L.reduce((t,l)=>t+Math.max(0,(+l.days||1)-1),0),'nights away'],[new Set(L.map(l=>l.area)).size+'/'+EDGE.length,'areas'],[L.reduce((t,l)=>t+(l.firsts||[]).length,0),'firsts'],[states.size,`Indian state${states.size===1?'':'s'}`],[countries.size,`countr${countries.size===1?'y':'ies'}`],[L.length?'L'+Math.max(...L.map(l=>+l.level||1)):'–','highest level'],[Math.round(L.reduce((t,l)=>t+(+l.distanceKm||0),0))+' km','covered on foot, wheels or water'],[mx('altM')?mx('altM').toLocaleString('en-IN')+' m':'–','highest point'],[mx('depthM')?mx('depthM')+' m':'–','deepest dive']];
}
function ledger(L){return L.filter(l=>l.fearBefore!=null&&l.fearBefore>=4).sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
const ZTAG=z=>`<span class="ztag z-${z}">${ZNAME[z]}</span>`;
function renderBook(){
const box=$('bBox');if(!box)return;const keepNote=$('bkNote')&&document.activeElement===$('bkNote')?$('bkNote').value:null;
const years=[...new Set(logs.map(l=>String(l.date).slice(0,4)))].sort().reverse();if(!years.includes(String(YEAR)))years.unshift(String(YEAR));
if(!bookYear||!years.includes(bookYear))bookYear=years[0];
const L=logs.filter(l=>String(l.date).startsWith(bookYear)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
const st=lifetime(L).slice(0,8),best=L.slice().sort((a,b)=>(b.alive||0)-(a.alive||0))[0];
const qs=Object.keys(snaps||{}).filter(q=>q.startsWith(bookYear)).sort();
const firsts=L.flatMap(l=>(l.firsts||[]).map(f=>[f,l]));
const led=ledger(logs);
const note=((book.notes||{})[bookYear])||'';
box.innerHTML=`<div class="lhead"><div><h2>Book of Adventures</h2><div class="sync">One volume a year: your stories, your map of firsts, and how your comfort zone grew.</div></div>
<div class="row" style="margin:0"><select id="bkY" aria-label="Year">${years.map(y=>`<option ${y===bookYear?'selected':''}>${y}</option>`).join('')}</select><button class="btn ghost" type="button" id="bkDl">Save as file</button></div></div><p class="err" id="bkMsg" role="status"></p>
<div class="vol"><span class="k">Volume ${years.length-years.indexOf(bookYear)}</span><h2>The year of <span class="yr">${esc(bookYear)}</span></h2>
${L.length?`<p class="place" style="margin:8px 0 14px">${L.length} adventure${L.length===1?'':'s'}${best?`. Most alive: ${esc(logTitle(best))} (${esc(best.alive)}/10)`:''}.</p><div class="stats">${st.map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>`:'<p class="place" style="margin:8px 0">This volume is still blank. Its first chapter is your next logged adventure.</p>'}
${qs.length?`<div class="lbl" style="margin-top:8px">Your comfort zone this year</div><div class="minis">${qs.map(q=>`<figure><svg viewBox="0 0 120 120">${wheel(120,120,decodeSnap(snaps[q]),false)}</svg>${esc(q.slice(5))}</figure>`).join('')}</div>`:''}
${firsts.length?`<div class="lbl" style="margin-top:14px">Firsts</div><div class="facts">${firsts.map(([f,l])=>`<span class="chip lv">${esc(f)}: ${esc(logTitle(l))}</span>`).join('')}</div>`:''}
${L.length?`<div class="lbl" style="margin-top:18px">Chapters</div>${L.map((l,i)=>{const ph=(l.photos||[]).filter(p=>/^[\w-]+$/.test(p)).slice(0,3);return `<div class="chap"><span class="n">${i+1}</span><div><span class="k">${[fmtDate(l.date),logPlace(l)].filter(Boolean).map(esc).join(', ')}</span><h3>${esc(logTitle(l))}</h3>${l.moment?`<p class="moment" style="font-style:italic;margin:6px 0">“${esc(l.moment)}”</p>`:''}${l.story?`<p class="story">${esc(l.story)}</p>`:`<p class="k">No story yet. <button class="edit" type="button" data-story="${esc(l.id)}" style="margin:0;padding:0;min-height:0">Write it</button></p>`}${ph.length?`<div class="thumbs">${ph.map(p=>`<img data-blob="${p}" alt="Photo from ${esc(logTitle(l))}" loading="lazy">`).join('')}</div>`:''}</div></div>`}).join('')}`:''}
<div class="lbl" style="margin-top:18px">A note to your future self</div>
<textarea id="bkNote" rows="4" style="width:100%" placeholder="What do you want to remember about this year? What do you hope next year's volume holds?">${esc(note)}</textarea>
<div class="row"><button class="btn ghost" type="button" id="bkNoteSave">Save note</button><span class="k" id="bkNoteMsg"></span></div></div>
<div class="panel"><h3>Fear ledger</h3><p class="k" style="margin:0 0 10px">Every fear of 4 or more that you've faced, newest first, with where it sat before and after.</p>
${led.length?`<div class="scroll"><table class="ledger"><thead><tr><th>Adventure</th><th>Date</th><th style="text-align:right">Fear</th><th>Moved</th></tr></thead><tbody>${led.map(l=>`<tr><td>${esc(logTitle(l))}</td><td style="white-space:nowrap">${esc(fmtDate(l.date))}</td><td class="num">${esc(l.fearBefore)} → ${esc(l.fearAfter)}</td><td>${ZTAG(zoneOf(l.fearBefore))} → ${ZTAG(zoneOf(l.fearAfter))}${l.fearBefore>=7&&l.fearAfter<=3?' <strong style="color:var(--tone)">Beaten</strong>':''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="k" style="margin:0">Nothing yet. Fears you face will be recorded here.</p>'}</div>
<div class="panel"><h3>Lifetime</h3><div class="stats" style="margin:0">${lifetime(logs).map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div><p class="k" style="margin:10px 0 0">Distance, highest point and deepest dive come from the optional numbers in each debrief.</p></div>`;
if(keepNote!=null){$('bkNote').value=keepNote;$('bkNote').focus()}
}
function bookHtml(){
const L=logs.filter(l=>String(l.date).startsWith(bookYear)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Book of Adventures ${esc(bookYear)}</title><style>body{font:17px/1.65 Georgia,serif;max-width:680px;margin:0 auto;padding:32px 20px;color:#1b1b1b}h1{font:700 44px/1.05 system-ui,sans-serif;margin:0}h1 span{color:#e8642a}h2{font:700 26px/1.15 system-ui,sans-serif;margin:36px 0 4px}.m{color:#666;font:14px system-ui,sans-serif}blockquote{font-style:italic;margin:10px 0;color:#444}.n{color:#e8642a}
</style></head><body>
<h1>Book of Adventures <span>${esc(bookYear)}</span></h1><p class="m">${L.length} adventures, ${lifetime(L).slice(1,7).map(([b,s])=>`${esc(b)} ${esc(s)}`).join(', ')}</p>
${L.map((l,i)=>`<h2><span class="n">${i+1}.</span> ${esc(logTitle(l))}</h2><p class="m">${[fmtDate(l.date),logPlace(l)].filter(Boolean).map(esc).join(', ')}, ${esc(l.alive)}/10 alive, fear ${esc(l.fearBefore)} → ${esc(l.fearAfter)}</p>${l.moment?`<blockquote>“${esc(l.moment)}”</blockquote>`:''}${l.story?`<p>${esc(l.story).replace(/\n+/g,'</p><p>')}</p>`:''}`).join('')}
${((book.notes||{})[bookYear])?`<h2>A note to my future self</h2><p>${esc(book.notes[bookYear]).replace(/\n+/g,'</p><p>')}</p>`:''}
<p class="m" style="margin-top:40px">Made with Safarnama.</p></body></html>`}
$('bBox').addEventListener('change',e=>{if(e.target.id==='bkY'){bookYear=e.target.value;renderBook()}});
$('bBox').addEventListener('click',async e=>{
const sb=e.target.closest('[data-story]');if(sb){lastFocus=sb;openStory(sb.dataset.story);return}
if(e.target.id==='bkNoteSave'){const notes=Object.assign({},book.notes||{},{[bookYear]:$('bkNote').value.trim()});book=Object.assign({},book,{notes});try{if(mode==='cloud')await db.doc('state/book').set(book);else local.set('edge-book',book);$('bkNoteMsg').textContent='Saved.'}catch(x){$('bkNoteMsg').textContent='Couldn\'t save.'}return}
if(e.target.id==='bkDl'){let dl=null;try{dl=HOST.use('downloads')}catch(x){dl=null}if(!dl){$('bkMsg').textContent='Saving files isn\'t available here.';return}try{await dl.save({filename:`Book of Adventures ${bookYear}.html`,data:bookHtml()});$('bkMsg').style.color='var(--mute)';$('bkMsg').textContent='Saved.'}catch(x){$('bkMsg').textContent=x&&x.code==='declined'?'Not saved.':'Couldn\'t save the file here.'}}});

// ---------- photos ----------
function postcard(x,W,H,opts){return `<span class="pho" data-adv="${esc(x.id)}" data-w="${W>500?960:W>320?500:330}">${(opts||{}).fade?'<i class="phf"></i>':''}</span>`}
const pcCache={};function pcCached(x,W,H){const k=x.id+W+'x'+H;return pcCache[k]||(pcCache[k]=postcard(x,W,H))}
function monthsTxt(m){if(m.length===12)return 'All year';const r=[];let a=null,prev=null;const ms=m.slice().sort((p,q)=>p-q);for(const i of ms){if(a===null){a=i}else if(i!==prev+1){r.push([a,prev]);a=i}prev=i}r.push([a,prev]);if(r.length>1&&r[0][0]===0&&r[r.length-1][1]===11){const f=r.shift();r[r.length-1][1]=f[1]}return r.map(([p,q])=>p===q?MON[p]:`${MON[p]}–${MON[q]}`).join(', ')}
function forYou(x){
const {scores}=dnaScores();let s=0,w=0;for(const k in x.dna){s+=x.dna[k]*scores[k];w+=x.dna[k]}const fit=w?s/w:50;
const al=logs.filter(l=>l.area===x.area);let alive=Math.min(10,Math.max(1,3.5+fit/100*6));if(al.length>=2)alive=(alive+al.reduce((t,l)=>t+(+l.alive||0),0)/al.length)/2;
const fm=fearMap()[x.area],cell=fm.cells[x.level-1];const fear=cell.f!=null?cell.f:DEF[x.level-1];
const g=goals.find(z=>z.adv===x.id&&!z.done)||{adv:x.id,target:suggestDate(x)};const rd=readiness(g);
const top=TK.slice().sort((a,b)=>scores[b]-scores[a]).slice(0,3);const fed=Object.keys(x.dna).filter(k=>top.includes(k)&&x.dna[k]>=2).map(k=>TRAITS[k]);
const why=[fed.length?`feeds ${fed.join(' and ')}, among your strongest traits`:'a change from your usual traits',fm.rated?`${ZNAME[cell.z].toLowerCase()} zone for you at this level`:null,inSeason(x)?'in season now':`best in ${monthsTxt(x.months)}`,al.length>=2?`based on your DNA and ${al.length} logs in ${x.areaName}`:'based on your DNA so far'].filter(Boolean).join('; ');
const route=[];for(let lv=1;lv<x.level;lv++){const d=all.find(z=>z.area===x.area&&z.level===lv&&logs.some(l=>l.adv===z.id));const c=d||all.filter(z=>z.area===x.area&&z.level===lv).sort((a,b)=>(inSeason(b)-inSeason(a))||a.cost-b.cost)[0];if(c)route.push({name:c.name,level:lv,done:!!d})}
const unlocks=all.filter(z=>z.area===x.area&&z.level===x.level+1).slice(0,2).map(z=>z.name);
return {alive:alive.toFixed(1),fear,ready:rd?rd.total:0,why,zone:fm.rated||cell.src!=='none'?cell.z:null,route,unlocks};
}

function openGuide(area){const G=(window.GUIDES||{})[area];if(!G)return;const a=EDGE.find(z=>z.id===area);
$('sheetBox').innerHTML=`<div class="dhero" style="height:auto;min-height:220px;padding-top:80px;display:flex;align-items:flex-end"><div class="pc">${postcard(all.find(x=>x.area===area&&x.level===3),720,260,{fade:true})}</div><div class="hcap" style="position:relative;bottom:auto;padding:0 0 20px"><span class="k2">Area guide: ${esc(a.name)}</span><h2 id="dTitle" style="font-size:clamp(30px,6vw,44px)">${esc(G.title)}</h2></div></div>
<p class="blurb">${esc(G.lead)}</p>${G.sections.map(([h,t])=>`<h3 class="dh">${esc(h)}</h3><p class="dp">${esc(t)}</p>`).join('')}
<h3 class="dh">Best place to start at each level</h3><div class="rt">${G.picks.map(([lv,id])=>`<div class="${logs.some(l=>l.adv===id)?'done':''}"><i></i><span><button class="edit" type="button" data-id3="${id}" style="margin:0;padding:0;min-height:0;text-align:left">${esc(byId[id].name)}</button></span><small>L${lv}</small></div>`).join('')}</div>`;
showSheet(null)}

// ---------- Today ----------
function readinessRoute(r){
const camps=[['Fitness',r.sc.fitness],['Skills',Math.min(r.sc.skills,r.sc.certs)],['Gear',r.sc.gear],['Logistics',Math.min(r.sc.logistics,r.sc.money)]];
const xs=[60,140,220,290],ys=[44,36,26,16],pct=r.total/100;
const path=`M6 52 L${xs[0]} ${ys[0]} L${xs[1]} ${ys[1]} L${xs[2]} ${ys[2]} L${xs[3]} ${ys[3]} L334 6`;
const mx=6+pct*328;
return `<div class="route"><svg viewBox="0 0 340 60" width="100%" height="60" aria-hidden="true"><path d="${path}" fill="none" stroke="var(--line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><clipPath id="rc"><rect width="${mx}" height="60"/></clipPath><path d="${path}" fill="none" stroke="var(--tone)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" clip-path="url(#rc)"/>${camps.map((c,i)=>`<circle cx="${xs[i]}" cy="${ys[i]}" r="5.5" fill="${c[1]>=1?'#a5d6a0':'var(--raise)'}" stroke="${c[1]>=1?'#a5d6a0':'#ff948a'}" stroke-width="2"/>`).join('')}<path d="M328 0 l7 9 h-14z" fill="#fff"/></svg>
<div class="camps">${camps.map(c=>`<span class="${c[1]>=1?'ok':'gap'}">${c[0]} ${c[1]>=1?'✓':Math.round(c[1]*100)+'%'}</span>`).join('')}</div></div>`}
function todayTask(g,r){
if(!dnaState||!dnaState.answers)return {t:'Answer the 20 adventure DNA questions',p:'Three minutes. Safarnama uses them to pick adventures that fit you until your logs take over.',href:'#dna',cta:'Start'};
if(!(fearState&&fearState.ratings&&Object.keys(fearState.ratings).length))return {t:'Draw your comfort-zone map',p:'Rate how scary each level feels in every area. It sets your stretch targets.',href:'#comfort',cta:'Rate areas'};
if(!profile.fitness)return {t:'Set your fitness level',p:'One tap. Readiness and training plans depend on it.',href:'#goals',cta:'Set it'};
if(g&&r){const plan=planFor(g,r),first=(plan[0]||[,[]])[1][0];if(first)return {t:first,p:`Part of your plan for ${r.x.name}. ${plan[0][0]}.`,goal:g.id,cta:'Open the plan'}}
if(!logs.length){const m=engine({days:1,budget:2,start:nextSat()}).filter(z=>overhead(z.x)===0)[0];if(m)return {t:`Log your first adventure: ${m.x.name}`,p:m.x.note,id:m.x.id,cta:'See it'}}
const m=engine({days:2,budget:2,start:nextSat()})[0];if(m)return {t:`This weekend: ${m.x.name}`,p:m.why.slice(0,2).join('. ')+'.',id:m.x.id,cta:'See it'};
return null;
}
function renderToday(){
const box=$('todayBox');if(!box)return;
const d=new Date(),dayName=d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'});
const trip=activeTrip();
const g=goals.filter(z=>!z.done&&byId[z.adv]&&z.target>=today()).sort((a,b)=>a.target.localeCompare(b.target))[0];
const r=g?readiness(g):null;
let hero;
if(g&&r){const n=daysUntil(g.target);hero=`<button class="hero" type="button" data-opengoal2="${esc(g.id)}"><div class="pc">${postcard(r.x,720,300,{fade:true})}</div><div class="hcap"><span class="k2">${n} day${n===1?'':'s'} to go</span><h2>${esc(r.x.name)}</h2><span class="mono">${esc(r.x.areaName)}, level ${r.x.level}, ${esc(r.x.place)}</span></div></button>
<div class="card rd"><div class="rdh"><span>Readiness</span><b>${r.total}%</b></div>${readinessRoute(r)}${r.gates.length?`<p class="gate">Capped at 60%: ${esc(r.gates[0])}.</p>`:''}</div>`}
else{const pk=engine({days:2,budget:2,start:nextSat()})[0];hero=pk?`<button class="hero" type="button" data-id2="${pk.x.id}"><div class="pc">${postcard(pk.x,720,300,{fade:true})}</div><div class="hcap"><span class="k2">The pick for this weekend</span><h2>${esc(pk.x.name)}</h2><span class="mono">${esc(pk.x.areaName)}, level ${pk.x.level}, ${esc(pk.x.place)}</span></div></button><p class="why">Why: ${esc(pk.why.slice(0,3).join('. '))}.</p>`:''}
const task=todayTask(g,r);
const steps=[['Answer the DNA questions',!!(dnaState&&dnaState.answers),'#dna'],['Rate your comfort zone',!!(fearState&&fearState.ratings&&Object.keys(fearState.ratings).length),'#comfort'],['Set your fitness',!!profile.fitness,'#goals'],['Set your first goal',goals.length>0,'#library'],['Log an adventure',logs.length>0,'#logbook']];
const doneN=steps.filter(s=>s[1]).length;
const hr=new Date().getHours(),greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
const YP=buildYear(),nxt=YP.out.find(Boolean),areasT=new Set(logs.map(l=>l.area)).size;
const status=g&&r?`${r.x.name} is ${daysUntil(g.target)} days away and ${r.total}% ready.`:nxt?`Next on your trail: ${nxt.x.name} in ${LONG[nxt.m]}.`:'Safarnama has a pick for your weekend.';
box.innerHTML=`<div class="tgreet"><div><span class="k">${esc(dayName)}</span><h1>${greet}.</h1><p>${esc(status)}</p></div><div class="tstats"><div><b>${logs.length}</b><small>logged</small></div><div><b>${areasT}<em>/${EDGE.length}</em></b><small>areas</small></div><div><b>${saved.length}</b><small>saved</small></div></div></div>
${trip?`<a class="card tripbar" href="#field"><b>You're on ${esc(tripName(trip))}</b><span>Open Field mode: check-ins, SOS and notes</span></a>`:''}
<div class="tgrid"><div class="tmain">${hero}</div><div class="tside">
${task?`<div class="card task"><span class="k3">Today's task</span><h3>${esc(task.t)}</h3><p>${esc(task.p)}</p>${task.href?`<a class="btn" href="${task.href}">${task.cta}</a>`:task.goal?`<button class="btn" type="button" data-opengoal2="${esc(task.goal)}">${task.cta}</button>`:`<button class="btn" type="button" data-id2="${task.id}">${task.cta}</button>`}</div>`:''}
${doneN<steps.length?`<div class="card setup"><div class="rdh"><span>Get set up</span><b class="mono">${doneN}/${steps.length}</b></div><div class="steps">${steps.map(s=>`<a href="${s[2]}" class="${s[1]?'done':''}"><i>${s[1]?'✓':''}</i>${s[0]}</a>`).join('')}</div></div>`:''}</div></div>
${weekBriefHtml()}`;
}

// ---------- routing: the shell's own bar names each page and holds the one Back button ----------
const VIEWS={today:'What next',library:'All adventures',map:'Map by month',tree:'Trails',saved:'Saved',year:'Your year',goals:'Expeditions',field:'Field mode',logbook:'Logbook',book:'Book of Adventures',dna:'Adventure DNA',comfort:'Comfort zone',dojo:'Skills'};
let trail=[],task='';
function route(){const v=trail[trail.length-1]||'';for(const k in VIEWS)$('v-'+k).classList.toggle('on',k===v);document.querySelector('.note').hidden=!v;HOST.title(VIEWS[v]||'Adventures');window.scrollTo(0,0)}
function go(v){task='';if(trail[trail.length-1]===v){window.scrollTo(0,0);return}const i=trail.indexOf(v);if(i>=0)trail.length=i+1;else trail.push(v);route()}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();const v=a.getAttribute('href').slice(1);if(VIEWS[v]){if($('sheet').classList.contains('on'))closeSheet();go(v)}},true);
/* photos: the same ones, at the same address, as the rest of Safarnama */
const eye=new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){eye.unobserve(e.target);fill(e.target)}},{rootMargin:'300px 200px'});
async function fill(el){if(el.dataset.blob){const u=await HOST.picture(el.dataset.blob);if(u)el.src=u;else el.remove();return}
const u=await HOST.photo(el.dataset.adv,+el.dataset.w);if(!u)return;const i=new Image();i.alt='';i.decoding='async';i.onload=()=>{el.prepend(i);requestAnimationFrame(()=>el.classList.add('in'))};HOST.mend(i,u)}
const look=r=>r.querySelectorAll('[data-adv],img[data-blob]').forEach(e=>{if(!e.dataset.seen){e.dataset.seen='1';eye.observe(e)}});
new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches('[data-adv],img[data-blob]'))look(n.parentNode);else look(n)}}).observe(document.body,{childList:true,subtree:true});
function renderAll(){_topT=null;renderToday();renderMap();renderYear();drawTree();renderList();renderSaved();renderLogbook();if(!quiz)renderDna();renderComfort();renderGoals();renderDojo();renderRadar();renderField();renderBook();if(openGoalId&&$('sheet').classList.contains('on')&&$('gd'))openGoal(openGoalId);if(sheetFor&&$('sheet').classList.contains('on'))openSheet(sheetFor)}

/* what the shell and Safarnama's own pages ask this room for */
const ROOMAPI={
show(v){task='';if($('sheet').classList.contains('on')){$('sheet').classList.remove('on')}trail=[];go(VIEWS[v]?v:'today')},
/* one job from an adventure's page: log it, make it a goal, plan the trip, read the area guide, ask the coach */
do(k,id,stay){if(!stay)trail=[];if(!trail.length)route();task=k;if(k==='log')openForm({adv:id});if(k==='goal'){const g=goals.find(z=>z.adv===id&&!z.done);if(g)openGoal(g.id);else openNewGoal(id)}if(k==='plan')openTrip(null,id);if(k==='guide')openGuide(id);if(k==='coach')openCoach();
HOST.title({log:'Log it',goal:'Goal',plan:'Plan a trip',guide:'Area guide',coach:'Coach'}[k]||'')},
back(){if($('calm').classList.contains('on')){$('calmX').click();return true}if($('sheet').classList.contains('on')){const t=task;closeSheet();return !t||trail.length>0}if(trail.length>1){trail.pop();route();return true}return false},
deep:()=>trail.length>1||$('sheet').classList.contains('on')&&!task||$('calm').classList.contains('on'),
key(){sampler=HOST.use('sample');if($('cMsgs'))coachDraw();renderToday()},
fit(id){const x=byId[id],f=forYou(x),L=links(x),t=a=>a.map(z=>({id:z.z.id,why:z.why}));return{alive:f.alive,fear:f.fear,ready:f.ready,why:f.why,zone:f.zone?ZNAME[f.zone]:'',goal:!!goals.find(g=>g.adv===id&&!g.done),logs:logs.filter(l=>l.adv===id).map(l=>({date:l.date,alive:l.alive})),prev:t(L.prev),next:t(L.next),combine:t(L.combine),similar:t(L.similar)}},
picks(){const t=activeTrip(),n=t&&(t.checkins||[]).filter(c=>!c.done).sort((a,b)=>a.at.localeCompare(b.at))[0],w=engine({days:2,budget:2,start:nextSat()}).slice(0,1)[0],set=!!(dnaState&&dnaState.answers);
return{trip:t?{name:tripName(t),adv:t.adv,next:n?n.at:'',late:n?n.at<nowLocal():false}:null,week:w?{id:w.x.id,why:w.why}:null,dna:set,nudge:nudges().filter(z=>z.rank<=1.5||z.rank===3).map(z=>({t:z.t,p:z.p,id:(/data-id2="([^"]+)"/.exec(z.btn[1])||[])[1]||''}))[0]||null}},
/* the best for you this month, a mix of areas */
month(){const seen={},out=[];for(const r of engine({days:4,budget:3,start:today()})){if((seen[r.x.area]=(seen[r.x.area]||0)+1)>1)continue;out.push(r.x.id);if(out.length>=12)break}return out},
year(){const P=buildYear();return{n:P.out.filter(Boolean).length,next:(P.out.find(Boolean)||{x:{}}).x.name||''}}
};
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-key]'))HOST.askKey()});
initStore().then(()=>{look(document.body);window.EDGEROOM=ROOMAPI;HOST.ready()});

}
