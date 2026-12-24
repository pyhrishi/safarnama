/* The phone test. Runs inside a frame, like an atlas does, because that is the thing being tested. */
(function(){
'use strict';
const S=window.SAFAR,$=id=>document.getElementById(id);
const MARK={
  ok:'<svg width="26" height="26" viewBox="0 0 26 26" role="img" aria-label="Passed"><circle cx="13" cy="13" r="12" fill="#f6bd1e"/><path d="M7.5 13.5l3.8 3.8 7.4-8" fill="none" stroke="#191b1e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no:'<svg width="26" height="26" viewBox="0 0 26 26" role="img" aria-label="Failed"><circle cx="13" cy="13" r="12" fill="#ff9d8a"/><path d="M9 9l8 8M17 9l-8 8" stroke="#191b1e" stroke-width="2.6" stroke-linecap="round"/></svg>',
  todo:'<svg width="26" height="26" viewBox="0 0 26 26" role="img" aria-label="To do"><circle cx="13" cy="13" r="11" fill="none" stroke="#767d85" stroke-width="2"/></svg>'};
const BTN={loc:'Find me',compass:'Read the compass',cam:'Start the camera',sms:'Open a draft message',maps:'Open Google Maps'};
const busy={},asking={};let stream=null;
const set=(k,ok,note)=>{const M=S.manual();M[k]={ok,note:note||''};S.write('safarnama:checks',M);delete busy[k];delete asking[k];draw()};

function draw(){
  const L=S.list(),n=S.passed(L);
  $('lede').textContent=n===L.length?'Everything works on this phone.':'Ten checks on your own iPhone. Some tick themselves as you use the rooms, others need a tap here.';
  $('kerb').innerHTML=S.kerb(L);
  $('checks').innerHTML=L.map(c=>{
    let act='';
    if(asking[c.id])act=`<div class="act"><button class="btn" data-yes="${c.id}">Yes, it worked</button><button class="btn quiet" data-no="${c.id}">No</button></div>`;
    else if(BTN[c.id])act=`<div class="act"><button class="btn${c.state==='todo'?'':' quiet'}" data-run="${c.id}"${busy[c.id]?' disabled':''}>${busy[c.id]||(c.state==='todo'?BTN[c.id]:'Try again')}</button></div>`;
    return`<li class="${c.state}">${MARK[c.state]}<div><h2>${c.title}</h2><p>${asking[c.id]||c.detail}</p></div>${act}${c.id==='cam'?'<video id="vid" playsinline muted hidden></video>':''}</li>`}).join('');
  $('fin').textContent=`${n} of ${L.length} passed. Copy the results and paste them into the chat with Claude, even if some failed.`;
  if(stream){const v=$('vid');v.hidden=false;v.srcObject=stream;v.play().catch(()=>{})}
}

const why=e=>e&&(e.name==='NotAllowedError'||e.code===1)?'Permission was refused. Allow it in Settings, then try again.':'';
const RUN={
  loc(){busy.loc='Looking…';draw();
    if(!navigator.geolocation)return set('loc',false,'This browser has no location.');
    navigator.geolocation.getCurrentPosition(p=>set('loc',true,`Found you, accurate to ${Math.round(p.coords.accuracy)} m.`),e=>set('loc',false,why(e)||'No position within 20 seconds.'),{enableHighAccuracy:true,timeout:20000})},
  async compass(){
    const D=window.DeviceOrientationEvent;if(!D)return set('compass',false,'This device has no compass.');
    try{if(D.requestPermission&&await D.requestPermission()!=='granted')return set('compass',false,'Permission was refused. Close Safarnama fully, open it and try again.')}
    catch(e){return set('compass',false,'The phone would not ask for permission inside a room.')}
    busy.compass='Turn the phone…';draw();
    const got=e=>{const h=typeof e.webkitCompassHeading==='number'?e.webkitCompassHeading:e.absolute&&e.alpha!=null?360-e.alpha:null;
      if(h==null||h<0)return;stop();set('compass',true,`Reading ${Math.round(h)}°.`)};
    const kinds=['deviceorientation','deviceorientationabsolute'],stop=()=>{clearTimeout(t);kinds.forEach(k=>removeEventListener(k,got))};
    const t=setTimeout(()=>{stop();set('compass',false,'No reading within 6 seconds.')},6000);
    kinds.forEach(k=>addEventListener(k,got))},
  async cam(){busy.cam='Starting…';draw();
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});draw();
      setTimeout(()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;set('cam',true)},2500)}
    catch(e){stream=null;set('cam',false,why(e)||'The camera did not start.')}},
  sms(){asking.sms='Did Messages open with a draft? You can delete the draft.';draw();
    location.href='sms:?&body='+encodeURIComponent('Safarnama phone test. Please ignore.')},
  maps(){asking.maps='Did Google Maps open, and could you get back here?';draw();
    const a=document.createElement('a');a.href='https://www.google.com/maps/search/?api=1&query=Nandi+Hills+Karnataka';a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove()}
};

/* no account, email or position goes into the results */
function results(){
  const L=S.list(),w={ok:'passed',no:'FAILED',todo:'not done'};
  return['Safarnama phone test, '+new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}),
    ...L.map((c,i)=>`${i+1}. ${c.title}: ${w[c.state]}${c.state==='todo'?'':'. '+c.detail}`),
    `Screen ${screen.width} x ${screen.height}`,navigator.userAgent].join('\n')}

document.addEventListener('click',async e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.run)return RUN[d.run]();
  if(d.yes)return set(d.yes,true);
  if(d.no)return set(d.no,false);
  if(t.id==='copy'){const o=$('out');o.value=results();
    try{await navigator.clipboard.writeText(o.value);$('msg').textContent='Copied. Paste it into the chat.'}
    catch(x){o.hidden=false;o.focus();o.select();$('msg').textContent='Copying is blocked here. Select the text below and copy it.'}
    return}
  if(t.id==='reset'){const R=S.rooms();S.write('safarnama:rooms',{icon:R.icon});S.write('safarnama:checks',{});for(const k in asking)delete asking[k];$('msg').textContent='Cleared. Your atlases are not touched.';draw()}
});
addEventListener('storage',e=>{if(/^safarnama:/.test(e.key||''))draw()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
draw();
})();
