/* How things look, beyond the plain styles: what a photo needs so its subject is never cut off, a colour and a drawn stamp for each
   state, the stamp that lands when you mark a place as been, and figures such as 3 h 25 min, which stay on one line and are read out
   in full words. */
(function(){
'use strict';
const A=window.ATLAS,{$,$$,esc}=window.UI;
/* ---------- a photo's subject and brightness, read once from the photo itself ---------- */
const N=28,memo=new Map();
function read(i){const u=i.currentSrc||i.src;if(memo.has(u))return memo.get(u);let r=null;try{const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,N,N);const d=x.getImageData(0,0,N,N).data,L=[],R=[0,0,0];for(let k=0;k<d.length;k+=4){L.push((.3*d[k]+.59*d[k+1]+.11*d[k+2])/255);R[0]+=d[k];R[1]+=d[k+1];R[2]+=d[k+2]}
    const n=N*N,m=R.map(v=>v/n),lum=L.reduce((a,b)=>a+b,0)/n;let sx=0,sy=0,sw=0;for(let y=1;y<N-1;y++)for(let q=1;q<N-1;q++){const k=y*N+q,g=Math.abs(L[k-1]-L[k+1])+Math.abs(L[k-N]-L[k+N]),o=Math.hypot(d[k*4]-m[0],d[k*4+1]-m[1],d[k*4+2]-m[2])/255,mid=1-.55*Math.hypot(q/N-.5,y/N-.5),w=(g*1.6+o)**2*mid;sx+=w*q;sy+=w*y;sw+=w}
    r={l:lum,x:sw?sx/sw/(N-1):.5,y:sw?sy/sw/(N-1):.5}}catch(e){}if(memo.size>400)memo.delete(memo.keys().next().value);memo.set(u,r);return r}
/* keep the subject in the frame, and pull very pale and very dark cards towards the middle so one does not shout along a row */
function settle(el,i){const f=read(i);if(!f||!i.naturalWidth)return;const b=el.getBoundingClientRect(),k=Math.max(b.width/i.naturalWidth,b.height/i.naturalHeight),W=i.naturalWidth*k,H=i.naturalHeight*k,at=(c,box,all)=>all-box<2?50:Math.max(0,Math.min(100,(c*all-box/2)/(all-box)*100)),full=el.classList.contains('full');
  const X=at(f.x,b.width,W),Y=at(full?Math.min(.8,f.y+.12):f.y,b.height,H);i.style.objectPosition=`${(50+(X-50)*.8).toFixed(0)}% ${(50+(Y-50)*.7).toFixed(0)}%`;if(!full){const g=Math.max(.84,Math.min(1.16,.44/Math.max(.05,f.l)));if(Math.abs(g-1)>.03)i.style.filter=`brightness(${g.toFixed(2)})`}}

/* ---------- each state's own colour, by hand: the land it is known for ---------- */
const HUE={'rajasthan':62,'gujarat':78,'maharashtra':40,'goa':32,'karnataka':20,'kerala':150,'tamil-nadu':350,'andhra-pradesh':52,'telangana':330,'odisha':25,'west-bengal':95,'sikkim':300,'assam':135,'meghalaya':170,'arunachal-pradesh':158,'nagaland':10,'manipur':345,'mizoram':142,'tripura':120,'bihar':70,'jharkhand':112,'chhattisgarh':128,'madhya-pradesh':86,'uttar-pradesh':48,'uttarakhand':195,'himachal-pradesh':255,'jammu-and-kashmir':285,'ladakh':235,'punjab':88,'haryana':100,'delhi':15,'chandigarh':275,'puducherry':55,'lakshadweep':205,'andaman-and-nicobar-islands':188,'dadra-and-nagar-haveli-and-daman-and-diu':215};
const hue=s=>HUE[s]!=null?HUE[s]:[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7),tint=s=>({c:.06,h:hue(s)});
/* ---------- a stamp drawn from the outline ---------- */
const ring=(t,c)=>t==='Polygon'?c:c.flat(1);let G=null;
async function outline(name,slug){G=G||await A.geo().catch(()=>null);if(!G)return'';const f=slug?G.st.find(x=>x.s===slug):G.co.find(x=>x.n===name||x.n.replace(/ of America| Republic$/,'')===name);if(!f)return'';let R=ring(f.type||f.t,f.coordinates||f.c);const area=r=>{let a=0;for(let i=1;i<r.length;i++)a+=r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1];return Math.abs(a)},top=Math.max(...R.map(area));R=R.filter(r=>area(r)>top*.03);let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const r of R)for(const[x,y]of r){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
  const q=Math.cos((c+d)/2*Math.PI/180),k=Math.min(92/((b-a)*q||1),92/((d-c)||1)),ox=60-(b-a)*q*k/2,oy=62-(d-c)*k/2;return R.map(r=>r.map(([x,y],i)=>(i?'L':'M')+(ox+(x-a)*q*k).toFixed(1)+' '+(oy+(d-y)*k).toFixed(1)).join('')+'Z').join('')}
async function art(name,slug){const d=await outline(name,slug),h=hue(slug||name),o=(l,c)=>`oklch(${l} ${c} ${h})`;return`<svg class="sart" viewBox="0 0 120 131" aria-hidden="true"><rect width="120" height="131" fill="${o(.86,.075)}"/><circle cx="91" cy="27" r="13" fill="${o(.97,.03)}"/>${d?`<path d="${d}" fill="none" stroke="${o(.8,.085)}" stroke-width="17" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${o(.74,.095)}" stroke-width="8" stroke-linejoin="round"/><path d="${d}" fill="${o(.4,.1)}"/>`:`<path d="M0 131V92L34 58l20 22 24-34 42 48v37Z" fill="${o(.4,.1)}"/>`}</svg>`}
/* the stamp that lands in the panel when a place is marked as been. With motion turned off it is simply there */
async function land(p,box){if(!p.area)return;const s=UI.inIndia(p)?A.stateAt(p):'',n=s?(await A.india()).find(x=>x.slug===s)?.state||s:(p.area||'').split(', ').pop();$$('.landing').forEach(x=>x.remove());const e=document.createElement('div');e.className='landing';e.setAttribute('aria-hidden','true');e.innerHTML=`<span class="perf">${await art(n,s)}<b>${esc(n)}</b><i>${A.MO[new Date().getMonth()]} ${new Date().getFullYear()}</i></span>`;const h=box&&box.open&&$('h2',box);if(h)h.before(e)}

/* ---------- figures that hold together and are read out in full ---------- */
const FIG=/(\d[\d:,.]*) (h|min|km\/h|km|mm|m|am|pm)(?: (\d+) (min))?(?![\w°/])/g,WORD={h:['hour','hours'],min:['minute','minutes'],km:['kilometre','kilometres'],m:['metre','metres'],'km/h':['kilometres an hour','kilometres an hour'],mm:['millimetre','millimetres']},say=(n,u)=>u==='am'||u==='pm'?`${n} ${u}`:`${n} ${WORD[u][n==='1'?0:1]}`;
const SKIP='script,style,svg,textarea,input,select,option,title,.fig,.vh,[data-raw],[contenteditable],.leaflet-container';
function figures(root){if(!root||root.nodeType!==1||root.closest(SKIP))return;const W=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.data.length>3&&/\d (h|min|km|m|am|pm|mm)\b/.test(t.data)&&!t.parentElement.closest(SKIP)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),T=[];while(W.nextNode())T.push(W.currentNode);
  for(const t of T){const f=document.createDocumentFragment();let i=0,hit=false;for(const m of t.data.matchAll(FIG)){hit=true;if(m.index>i)f.append(t.data.slice(i,m.index));const s=document.createElement('span');s.className='fig';const words=say(m[1],m[2])+(m[3]?` ${say(m[3],m[4])}`:'');if(/^(am|pm)$/.test(m[2]))s.textContent=m[0];else{s.dataset.say=words;s.setAttribute('role','text');s.setAttribute('aria-label',words);s.textContent=m[0]}f.append(s);i=m.index+m[0].length}if(hit){f.append(t.data.slice(i));t.replaceWith(f)}}}
let Q=new Set(),due=0;const go=()=>{due=0;const L=[...Q];Q=new Set();for(const n of L)if(n.isConnected){if(window.TONGUE&&TONGUE.on())TONGUE.wear(n);figures(n)}};
new MutationObserver(M=>{for(const m of M){for(const n of m.addedNodes){const e=n.nodeType===1?n:n.nodeType===3?m.target:null;if(e&&!e.classList?.contains('fig'))Q.add(e)}}if(Q.size&&!due){due=1;requestAnimationFrame(go)}}).observe(document.body,{childList:true,subtree:true});
/* names of any length: the size steps down twice, then stops at three lines */
const size=n=>n.length>46?' n3':n.length>26?' n2':'';
/* ---------- a dim red screen, for field mode at night ----------
   Red light leaves your eyes used to the dark. One sheet over everything lets only the red of the page through. It goes when you leave */
let sheet=null,watch=0;function red(on){if(on===undefined)return!!sheet;const f=document.querySelector('iframe[data-room=edge]');try{f.contentDocument.documentElement.classList.toggle('red',!!on)}catch(e){}if(!on){clearInterval(watch);if(sheet)sheet.remove();sheet=null;return false}
  if(sheet)return true;sheet=document.createElement('div');sheet.id='red';if('popover'in sheet)sheet.popover='manual';sheet.setAttribute('aria-hidden','true');document.body.append(sheet);if(sheet.showPopover)sheet.showPopover();watch=setInterval(()=>{if(window.SHELL&&SHELL.now()!=='edge')red(false)},800);return true}
window.LOOK={red,settle,read,hue,tint,art,land,figures,size};
})();
