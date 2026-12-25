/* One adventure, on a page like any place's: what it is, whether it suits you, how to do it, and where it leads. */
(function(){
'use strict';
const A=window.ATLAS,U=window.UI,{$,$$,esc,num,ic,card,shelf}=U;
const rs=n=>'₹'+num(n),cap=s=>s.replace(/^./,c=>c.toUpperCase()),dot=s=>String(s||'').trim().replace(/[.!?]?$/,m=>m||'.');
window.QUEST=async function(p,o={}){
  if(p.own){SHELL.open('edge','#logbook');return}
  const id=p.key,mine=ADV.get(id)||p,act=(k,i,t,on)=>`<button class="act2" data-q="${k}"${on==null?'':` aria-pressed="${on}"`}>${ic(i)}<span>${t}</span></button>`;p=mine;
  let stop=()=>{};
  const el=U.push('place',`<button class="back" data-back aria-label="Back">${ic('back')}</button><div class="photo">${U.pic(p,960,'full')}</div><div class="body2"><h1>${esc(p.name)}</h1><p class="where">${esc(p.area)}. ${esc(p.cat)}, level ${p.level} of 5: ${ADV.LEVELS[p.level-1].toLowerCase()}</p>
    <div class="acts" id="qActs"></div><div id="qLog"></div><div id="tell"><p class="line2">${esc(dot(p.line))}</p><p class="sky" id="sky"></p><div id="qFit"></div><div id="qGuide">${U.spin}</div></div><div id="qLinks"></div><div id="more2"></div></div>`,{label:p.name,fade:o.fade,tint:o.fade?document.documentElement:null,onclose:()=>stop(),still:o.still});U.stack[U.stack.length-1].place=p;
  if(!o.fade)U.paint(el,null,p);U.urlOf(p,500).then(U.tintOf).then(t=>{if(el.isConnected)U.paint(el,t,p)});
  const acts=()=>{const done=ADV.rows('logs').some(l=>l.adv===id),goal=ADV.rows('goals').some(g=>g.adv===id&&!g.done);
    $('#qActs',el).innerHTML=act('want','mine','Want to go',ADV.saved(id)).replace('data-q="want"','data-q="want" data-s="w"')+act('log','check',done?'Log again':'Done it',done)+act('goal','flag',goal?'Your goal':'Set a goal',goal)+(p.lat!=null?`<a class="act2" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">${ic('near')}<span>Directions</span></a>`:act('plan','route','Plan a trip'));
    const l=ADV.rows('logs').filter(l=>l.adv===id).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
    $('#qLog',el).innerHTML=l?`<button class="visit2" data-go="edge" data-link="#logbook"><span>You did this on ${U.onDay(l.date)}</span><span class="soft">Alive ${l.alive}/10, fear ${l.fearBefore} before and ${l.fearAfter} after</span>${l.moment?`<q>${esc(l.moment)}</q>`:''}</button>`:''};acts();
  el.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const k=b.dataset.q;if(k==='want'){const on=!ADV.saved(id);ADV.want(id,on);U.setMark(p,on?'w':'');U.hearts();U.say(on?'Saved to Want to go':'Removed from your list')}else SHELL.open('edge',`!${k}/${k==='guide'?p.aid:id}`)});
  /* how high each day goes, for the walks that climb */
  const climb=it=>{const P=it.filter(r=>typeof r[2]==='number'&&r[2]>0);if(P.length<3)return'';const W=340,H=120,lo=Math.min(...P.map(q=>q[2])),hi=Math.max(...P.map(q=>q[2])),x=i=>22+i*(W-44)/(P.length-1),y=a=>H-20-(hi===lo?.5:(a-lo)/(hi-lo))*(H-52),l=P.map((q,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(q[2]).toFixed(1)}`).join(' '),top=P.findIndex(q=>q[2]===hi);
    return`<svg class="climb" viewBox="0 0 ${W} ${H}" role="img" aria-label="Height by day, highest ${num(hi)} metres"><path d="${l} L${x(P.length-1)} ${H-8} L${x(0)} ${H-8}Z" class="hill"/><path d="${l}" class="ridge"/>${P.map((q,i)=>`<circle cx="${x(i).toFixed(1)}" cy="${y(q[2]).toFixed(1)}" r="${i===top?5:3}"/>${i===top||i===0||i===P.length-1?`<text x="${x(i).toFixed(1)}" y="${(y(q[2])+(i===0&&i!==top?19:-11)).toFixed(1)}" text-anchor="${i===0?'start':i===P.length-1?'end':'middle'}">${num(q[2])} m</text>`:''}`).join('')}</svg>`};
  const months=()=>{const n=new Date().getMonth();return`<ol class="months" aria-label="${esc(A.best(p)||'Months in season')}">${A.MON.map((m,i)=>`<li class="${p.mo>>i&1?'on':''}${i===n?' now':''}">${m[0]}</li>`).join('')}</ol>`};
  const fit=async()=>{const R=await ADV.brain(),f=R.fit(id);if(!el.isConnected)return;
    $('#qFit',el).innerHTML=`<dl class="fit"><div><dd>${f.alive}</dd><dt>how alive you should feel, out of 10</dt></div><div><dd>${f.fear}</dd><dt>fear to expect, out of 10</dt></div><div><dd>${f.ready}%</dd><dt>ready for it today</dt></div></dl><p class="none why">${esc(cap(f.why.replace(/; /g,', ')))}.</p>`;
    const S=(t,L)=>shelf(t,L.map(x=>[ADV.get(x.id),x.why]).filter(x=>x[0]).map(([q,w])=>card(q,esc(w.replace(/^L(\d) in ([^:]+): the step after this$/,(_,l)=>ADV.LEVELS[l-1]).replace(/^L(\d): builds the base for this$/,(_,l)=>ADV.LEVELS[l-1]).replace(/ · /g,', ')))).join(''));
    const e=$('#qLinks',el);if(!e.firstChild){e.innerHTML=S('Do this first',f.prev)+S('Where it leads',f.next)+S('On the same trip',f.combine)+S('If you like this',f.similar);U.wake(e)}};
  fit().catch(()=>{});stop=ADV.on(()=>{if(el.isConnected){acts();fit().catch(()=>{})}});
  if(p.land&&p.lat!=null&&A.inSeason(p,new Date().getMonth()+1))A.weekendSky(p).then(t=>{const s=$('#sky',el);if(s&&t)s.textContent=`${A.weekend().len>2?'This long weekend':'This weekend'}: ${t[0].toLowerCase()+t.slice(1)}`}).catch(()=>{});
  let d=null,h=null;try{[d,h]=await Promise.all([ADV.guide(id),ADV.shows(id)])}catch(e){}if(!el.isConnected)return;
  if(!d){$('#qGuide',el).innerHTML='<p class="none">The guide did not load. Try again when there is a signal.</p>';return}
  const km=U.kmTo(p),tot=d.cost.reduce((t,c)=>t+c[1],0),F=[];
  if(km!=null)F.push(['From '+(A.from().live?'here':A.from().name),km<12?'Close to home':`${num(km)} km${p.land?A.drive(A.from(),p)<=14?`, about ${A.hm(A.drive(A.from(),p))} by road`:' by road':' in a straight line'}`]);
  F.push(['Season',/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(d.why||'')?dot(d.why):dot(A.best(p)||'More than one season')+' '+dot(d.why)],['Time',cap(ADV.lenOf(p.days))+(d.dur&&p.days<=1&&!/^(1|one|a) day\.?$/i.test(d.dur)?`. ${cap(d.dur)}`:'')]);if(d.dist)F.push(['Distance',d.dist]);if(d.alt)F.push(['Highest point',num(d.alt)+' m']);
  F.push(['Cost',`About ${rs(tot)} for one person`],['Fitness',`${p.fit} out of 5`],['Risk',`${p.risk} out of 5`]);
  const know=[['Safety',d.risk],['Permits and booking',d.permit],['What you need',p.needs?cap(p.needs):'Nothing special. A first-timer can do this'],['How to prepare',d.prep]].filter(x=>x[1]&&!/^none\.?$/i.test(x[1].trim()));
  $('#qGuide',el).innerHTML=`<p class="text">${esc(d.exp)}</p><div class="know"><h2>Before you go</h2>${know.map(([k,v])=>`<p><b>${k}</b> ${esc(dot(v))}</p>`).join('')}</div><dl class="facts">${F.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}${k==='Season'?months():''}</dd></div>`).join('')}</dl>
   <section><h2>How it goes</h2>${climb(d.itin)}<ol class="days">${d.itin.map(r=>`<li><b>${esc(r[0])}</b><span>${esc(r[1])}${r[2]?`<i>${num(r[2])} m</i>`:''}</span></li>`).join('')}</ol></section>
   <section><h2>Getting there from Bengaluru</h2><p class="text">${esc(d.get)}</p></section>
   <section><h2>What it costs</h2><dl class="bill">${d.cost.map(c=>`<div><dt>${esc(c[0])}</dt><dd>${rs(c[1])}</dd></div>`).join('')}<div class="sum"><dt>Roughly, for one person</dt><dd>${rs(tot)}</dd></div></dl></section>
   ${d.ops.length?`<section><h2>Who runs it</h2><ul class="rooms2">${d.ops.map(x=>`<li><a href="${esc(x[1])}" target="_blank" rel="noopener"><span><b>${esc(x[0])}</b></span>${ic('open')}</a></li>`).join('')}</ul></section>`:''}`;
  $('#more2',el).innerHTML=`<section><h2>Go deeper</h2><ul class="rooms2">${[['goal','Make it a goal','How ready you are, the gear and a training plan'],['plan','Plan the trip','Check-in times and a plan to send to someone at home'],['guide',`The ${p.cat.toLowerCase()} guide`,'How the levels work, schools and where to start']].map(([k,n,t])=>`<li><button data-q="${k}"><span><b>${esc(n)}</b><span>${t}</span></span>${ic('go')}</button></li>`).join('')}</ul></section>
   <p class="src">${d.v&&d.src.length?`<span>Checked against these pages in November 2026:</span>${d.src.map(s=>`<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join('')}`:'<span>This guide has not been checked against a source yet. Treat the figures as approximate.</span>'}${h?`<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(h.f)}" target="_blank" rel="noopener">Photo from Wikimedia Commons, showing ${esc(h.t.replace(/^(A|An|The) /,c=>c.toLowerCase()))}</a>`:''}</p>`;
};
})();
