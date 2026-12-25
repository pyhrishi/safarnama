/* The ten phone checks, worked out from what the app has seen so far.
   Used by the home page (for the count) and by check.html (for the list). Everything stays on this device. */
(function(){
'use strict';
const APPS=[['world','World'],['india','India'],['near','Near me'],['peaks','Outdoors']];
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
/* false when the phone would not take it. A full phone is said out loud, once (safe.js) */
let frozen=false;const write=(k,v)=>{if(frozen)return false;try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){if(window.GUARD)GUARD.miss(e,'saving '+k);if(e&&/quota/i.test(e.name+e.message))dispatchEvent(new Event('safarnama:full'));return false}};
const rooms=()=>read('safarnama:rooms',{});       // written by the shell: what happened when each room opened
const manual=()=>read('safarnama:checks',{});     // written by check.html: location, compass, camera, links
const left=ids=>{const n=APPS.filter(([k])=>!ids.includes(k)).map(a=>a[1]);return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]||''};
const secs=ms=>(ms/1000).toFixed(1)+' s';

function list(){
  const R=rooms(),M=manual(),r=R.r||{};
  const has=f=>APPS.filter(([k])=>r[k]&&f(r[k])).map(a=>a[0]);
  const opened=has(x=>x.ok),bad=has(x=>x.ok===false),shared=has(x=>x.shared),off=has(x=>x.off),offBad=has(x=>x.off===false);
  const people=[...new Set(APPS.map(([k])=>r[k]&&r[k].who).filter(Boolean))],signed=has(x=>x.who);
  const m=(k,todo,ok,no)=>({state:M[k]?(M[k].ok?'ok':'no'):'todo',detail:M[k]?(M[k].ok?(M[k].note||ok):(M[k].note||no)):todo});
  return[
    {id:'icon',title:'Opened from the Home Screen',state:R.icon?'ok':'todo',
      detail:R.icon?'Running as its own app.':'In Safari, tap Share, then Add to Home Screen. Open Safarnama from the new icon and carry on there.'},
    {id:'rooms',title:'All four rooms open',state:bad.length?'no':opened.length===4?'ok':'todo',
      detail:bad.length?`${bad.map(k=>APPS.find(a=>a[0]===k)[1]).join(', ')} did not open.`:opened.length===4?APPS.map(([k,n])=>`${n} ${secs(r[k].ms)}`).join(', ')+'.':opened.length?`Still to open: ${left(opened)}.`:'World and India open from Explore. Near me and Outdoors are at the top.'},
    {id:'signin',title:'One sign-in works in every room',state:people.length>1?'no':signed.length===4?'ok':'todo',
      detail:people.length>1?'Rooms are signed in to different accounts.':signed.length===4?'All four rooms see the same account.':signed.length?`Signed in. Now open ${left(signed)} for a few seconds each.`:'Sign in once in World with your email and password. The emailed link opens in Safari instead, so don’t use it here.'},
    {id:'shared',title:'Rooms can share what you save',state:opened.length&&opened.some(k=>r[k].shared===false)?'no':shared.length===4?'ok':'todo',
      detail:shared.length===4?'All four rooms read the same store.':'Checked by itself as you open the rooms.'},
    {id:'loc',title:'Location',...m('loc','Near me needs this, and so do distances in the other rooms.','Found you.','Location did not work.')},
    {id:'compass',title:'Compass',...m('compass','What am I looking at? needs this. Tap, then turn the phone a little.','The compass turns with you.','No reading from the compass.')},
    {id:'cam',title:'Camera',...m('cam','Names on the live camera need this. The picture is not saved.','The back camera works.','The camera did not start.')},
    {id:'sms',title:'Text message',...m('sms','Summits uses this to share where you are on a trek. It opens Messages with a draft and sends nothing.','Messages opened with the draft.','Messages did not open.')},
    {id:'maps',title:'Google Maps and back',...m('maps','Opens a map outside the app. Then come back here.','Maps opened and you got back.','Maps did not open, or you could not get back.')},
    {id:'off',title:'Rooms open without a signal',state:offBad.length?'no':off.length===4?'ok':'todo',
      detail:offBad.length?`${offBad.map(k=>APPS.find(a=>a[0]===k)[1]).join(', ')} did not open offline.`:off.length===4?'All four opened offline.':off.length?`Opened offline so far: ${off.length} of 4. Still to open: ${left(off)}.`:'Do this last. Turn on Airplane Mode with Wi-Fi off, close Safarnama fully, open it again, then open each room.'}
  ];
}
const kerb=L=>L.map(c=>`<i class="${c.state==='todo'?'':c.state}"></i>`).join('');
const passed=L=>L.filter(c=>c.state==='ok').length;
window.SAFAR={/* once a phone is being cleared, nothing may write itself back */freeze(){frozen=true},APPS,read,write,rooms,manual,list,kerb,passed};
})();
