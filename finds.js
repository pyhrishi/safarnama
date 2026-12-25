/* Two small things for Mine: questions kept as living lists, and finding your true top ten by comparing two visits at a time. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,{$,$$,esc,num,ic}=U,back=`<button class="back" data-back aria-label="Back">${ic('back')}</button>`;
/* a kept question is asked again each time it is opened, so its answer is always today's */
const rows=()=>ADV.rows('ask').sort((a,b)=>b.at-a.at);
const block=()=>{const R=rows();return R.length?`<section class="grp"><h2>Questions you keep</h2><p class="none">Asked again each time you open one, so the answer is always up to date.</p><ul class="rooms2">${R.map(r=>`<li><button data-kq="${esc(r.id)}"><span><b>${esc(r.q)}</b></span>${ic('go')}</button></li>`).join('')}</ul></section>`:''};
function keep(q){const id=A.norm(q).replace(/ /g,'-').slice(0,60),was=ADV.one('ask/'+id);ADV.put('ask/'+id,was?null:{q:q.slice(0,160),at:Date.now()});U.say(was?'No longer kept':'Kept in Mine, under Lists',()=>ADV.put('ask/'+id,was||null))}
const kept=q=>!!ADV.one('ask/'+A.norm(q).replace(/ /g,'-').slice(0,60));
document.addEventListener('click',e=>{const b=e.target.closest('[data-kq]');if(b){const r=ADV.one('ask/'+b.dataset.kq);if(r)ASK.open(r.q)}});
/* an ordinary chess rating: each choice moves both places, by how surprising it was. Stars give the start */
async function best(){const L=(await A.saves()).filter(x=>x.state==='been'),k=x=>MINE.idOf(x),R=Object.assign({},(ADV.one('best/now')||{}).r),n=Object.assign({},(ADV.one('best/now')||{}).n),el=U.push('list',`${back}<div class="pad top2"><h1>Your true top ten</h1><div id="btIn"></div></div>`,{label:'Your true top ten'}),e=$('#btIn',el),of=x=>R[k(x)]??(1000+((x.stars||3)-3)*60);if(L.length<3){e.innerHTML='<p class="none">Mark a few more places as been, then come back.</p>';return}
  let pair=null,done=0;const next=()=>{const P=L.slice().sort((a,b)=>(n[k(a)]||0)-(n[k(b)]||0)||Math.random()-.5),a=P[0],b=P.slice(1,14).sort((x,y)=>Math.abs(of(x)-of(a))-Math.abs(of(y)-of(a))+(Math.random()-.5)*60)[0];return[a,b]};
  const draw=()=>{pair=next();const T=L.slice().sort((a,b)=>of(b)-of(a)).slice(0,10);e.innerHTML=`<p class="none">Which would you go back to first?</p><div class="two2">${pair.map((x,i)=>`<button data-w="${i}">${U.pic(x,330)}<b>${esc(x.name)}</b><span>${esc(U.onDay(x.date)||x.area)}</span></button>`).join('')}</div><button class="lnk" data-w="skip">Too close to call</button>${done>2||Object.keys(n).length>5?`<section><h2>So far</h2><ol class="topten">${T.map(x=>`<li>${esc(x.name)}</li>`).join('')}</ol></section>`:''}`;U.wake(e)};draw();
  el.addEventListener('click',x=>{const b=x.target.closest('[data-w]');if(!b)return;if(b.dataset.w!=='skip'){const w=pair[+b.dataset.w],l=pair[1-b.dataset.w],s=32*(1-1/(1+10**((of(l)-of(w))/400))),W=of(w)+s,Z=of(l)-s;R[k(w)]=Math.round(W);R[k(l)]=Math.round(Z);n[k(w)]=(n[k(w)]||0)+1;n[k(l)]=(n[k(l)]||0)+1;done++;ADV.put('best/now',{r:R,n});U.buzz()}draw()})}
window.FINDS={block,keep,kept,best,rows};
})();
