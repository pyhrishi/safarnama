/* Things that keep your notes yours: a face or fingerprint check before them, a view to hand to someone else, and the yearly tidy-up of
   what no longer needs keeping. The check is a curtain in front of the page, not a safe: it asks the phone who is there. */
(function(){
'use strict';
const S=window.SAFAR,A=window.ATLAS,U=window.UI,{$,$$,esc,ic}=U,K='safarnama:face',DAY=864e5,root=document.documentElement;
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),rnd=()=>crypto.getRandomValues(new Uint8Array(32)),can=async()=>{try{return!!window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch(e){return false}};
let open=0;const on=()=>!!S.read(K,null),free=()=>!on()&&!guest()||Date.now()<open;
async function set(){const c=await navigator.credentials.create({publicKey:{challenge:rnd(),rp:{name:'Safarnama'},user:{id:rnd(),name:'Safarnama on this phone',displayName:'Safarnama'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:6e4}});S.write(K,{id:b64(c.rawId)});open=Date.now()+6e5}
async function ask(){const k=S.read(K,null);if(!k){open=Date.now()+6e5;return true}try{await navigator.credentials.get({publicKey:{challenge:rnd(),allowCredentials:[{type:'public-key',id:un(k.id),transports:['internal']}],userVerification:'required',timeout:6e4}});open=Date.now()+6e5;wear();return true}catch(e){return false}}
/* a guest sees places and maps, and nothing you wrote */
const guest=()=>{try{return sessionStorage.getItem('safarnama:guest')==='1'}catch(e){return false}};
function wear(){root.classList.toggle('guest',guest());root.classList.toggle('shy',on()&&Date.now()>=open);let b=$('#guestb');if(guest()&&!b){b=document.createElement('button');b.id='guestb';b.innerHTML=`${ic('lock')}<span>Guest view. Tap to end</span>`;b.onclick=async()=>{if(!on()||await ask()){sessionStorage.removeItem('safarnama:guest');wear();VIEWS.redraw()}};document.body.append(b)}else if(!guest()&&b)b.remove()}
function hand(){sessionStorage.setItem('safarnama:guest','1');open=0;U.popAll();wear();VIEWS.show('explore');U.say('Your notes, visits, photos and settings are out of sight')}
/* anything private goes through here first */
async function pass(f){if(free())return f();if(await ask())return f();U.say('That stays closed')}
const PRIV='[data-seg=been],[data-act=passport],[data-act=photos],[data-dy],[data-act=settings],[data-act=account],[data-visit],[data-shot]';
document.addEventListener('click',async e=>{if(free())return;const b=e.target.closest(PRIV);if(!b)return;e.preventDefault();e.stopImmediatePropagation();if(guest()){U.say('Out of sight in guest view');return}if(await ask())b.click()},true);
async function toggle(){if(on()){if(await ask()){S.write(K,null);wear();U.say('No check any more')}return}if(!await can()){U.say('This phone or browser does not offer it');return}try{await set();wear();U.say('Your phone will ask before notes, visits and photos open')}catch(e){U.say('It was not switched on')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(on())open=Math.min(open,Date.now()+12e4)}else wear()});
wear();
/* ---------- what need not be kept: picks shown over a year ago, and who to call on trips long over ---------- */
setTimeout(()=>{try{const y=A.ymd(A.add(new Date(),-365)),w=A.ymd(A.add(new Date(),-7));for(const r of ADV.rows('picks'))if(r.id<y)ADV.put('picks/'+r.id,null);for(const r of ADV.rows('trips'))if(r.end&&r.end<w&&(r.contact||(r.checkins||[]).length)){const c=Object.assign({},r);delete c.contact;delete c.checkins;delete c.id;ADV.put('trips/'+r.id,Object.assign(c,{id:r.id}))}}catch(e){GUARD.miss(e,'the yearly tidy-up')}},9000);
window.LOCK={on,free,pass,toggle,hand,guest,can,wear};
})();
