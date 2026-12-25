/* The first thing the page runs. Three small jobs:
   1. every piece of HTML put on the page goes through one check, which takes out anything that could run as code;
   2. what goes wrong is written down, on this phone only, instead of disappearing;
   3. the time is the real time, even if the phone's clock is wrong, because the newest change wins when two phones disagree. */
(function(){
'use strict';
/* ---------- 1. one safe way in ---------- */
const ODD=/<\s*(script|iframe|object|embed|base|meta|link|form[^>]+action|style)\b|[\s"'/]on[a-z]{3,}\s*=|javascript\s*:|srcdoc|data\s*:\s*text\/html/i,
 BAN='script,iframe,object,embed,base,meta,link,style';
/* most strings hold nothing odd and pass straight through. The rest are taken apart in a document that cannot run anything, and only the harmless parts come back */
function clean(html){html=String(html);if(!ODD.test(html))return html;
  const d=new DOMParser().parseFromString(raw('<body>'+html),'text/html');
  d.querySelectorAll(BAN).forEach(e=>e.remove());
  for(const e of d.querySelectorAll('*'))for(const a of[...e.attributes]){const n=a.name.toLowerCase(),v=a.value.replace(/[\s\u0000-\u001f]+/g,'').toLowerCase();
    if(n.startsWith('on')||n==='srcdoc'||n==='formaction'||/^(href|src|xlink:href|action)$/.test(n)&&/^(javascript|vbscript|data:text)/.test(v))e.removeAttribute(a.name)}
  return d.body.innerHTML}
let raw=s=>s;
if(window.trustedTypes&&trustedTypes.createPolicy)try{
  const own=trustedTypes.createPolicy('safarnama',{createHTML:s=>s});raw=s=>own.createHTML(s);
  /* scripts may only come from this address */
  trustedTypes.createPolicy('default',{createHTML:clean,createScriptURL:u=>{const x=new URL(u,location.href);if(x.origin!==location.origin)throw new TypeError('a script from another address');return x.href},createScript:()=>{throw new TypeError('no loose scripts')}})}catch(e){}
else{for(const k of['innerHTML','outerHTML']){const o=Object.getOwnPropertyDescriptor(Element.prototype,k);if(o&&o.set)Object.defineProperty(Element.prototype,k,Object.assign({},o,{set(v){o.set.call(this,clean(v))}}))}
  const ia=Element.prototype.insertAdjacentHTML;Element.prototype.insertAdjacentHTML=function(w,h){return ia.call(this,w,clean(h))}}

/* ---------- 2. what went wrong ---------- */
const LOG='safarnama:errs',read=()=>{try{return JSON.parse(localStorage.getItem(LOG))||[]}catch(e){return[]}};
let last='';
function miss(e,where){try{const m=String(e&&(e.code||e.message)||e||'').slice(0,180),k=where+m;if(!m||k===last||/ResizeObserver loop|AbortError|aborted/i.test(m))return;last=k;const L=read();L.unshift({t:Date.now(),w:String(where||'').slice(0,40),m});localStorage.setItem(LOG,JSON.stringify(L.slice(0,40)))}catch(x){}}
addEventListener('error',e=>{if(e.message)miss(e.error||e.message,(e.filename||'').split('/').pop()+':'+(e.lineno||''))});
addEventListener('unhandledrejection',e=>miss(e.reason,'later'));
document.addEventListener('securitypolicyviolation',e=>miss(`${e.effectiveDirective} ${String(e.blockedURI).slice(0,90)}`,'blocked'));

/* ---------- 3. the real time ---------- */
let off=0;try{off=+sessionStorage.getItem('safarnama:off')||0}catch(e){}
(async()=>{if(!navigator.onLine||parent!==window)return;try{const t=Date.now(),r=await fetch('manifest.webmanifest?now='+t,{cache:'no-store'}),d=Date.parse(r.headers.get('date')||'');if(!d)return;const now=d+(+r.headers.get('age')||0)*1000,x=now-Date.now();off=Math.abs(x)>6e5?x:0;try{sessionStorage.setItem('safarnama:off',String(off))}catch(e){}}catch(e){}})();

/* ---------- 4. the shape of a record, checked before it is kept or sent and again when one arrives ---------- */
const PATH=/^[a-z][a-z0-9]{1,15}\/[^\u0000-\u001f<>"'\\]{1,220}$/i;
function plain1(v,d=0){if(v==null||typeof v==='boolean')return true;if(typeof v==='number')return isFinite(v);if(typeof v==='string')return v.length<=20000;if(d>6||typeof v!=='object')return false;const K=Object.keys(v);return K.length<=4000&&K.every(k=>k.length<=260&&k!=='__proto__'&&k!=='constructor'&&plain1(v[k],d+1))}
const fit=(p,r)=>typeof p==='string'&&PATH.test(p)&&!!r&&typeof r==='object'&&(r.v==null||typeof r.v==='object')&&(r.t==null||typeof r.t==='number'&&isFinite(r.t))&&plain1(r)&&JSON.stringify(r).length<9e5;
/* ---------- 5. a bad version can be called back: version.json names the ones to throw away, and what to clear ---------- */
const V=31;(async()=>{if(!navigator.onLine||parent!==window)return;try{const r=await fetch('version.json?at='+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();if(!Array.isArray(j.bad)||!j.bad.includes(V)||sessionStorage.getItem('safarnama:called')===String(V))return;sessionStorage.setItem('safarnama:called',String(V));
  if(window.caches)for(const k of await caches.keys())if(k.startsWith('safarnama-v'))await caches.delete(k);if(navigator.serviceWorker)for(const g of await navigator.serviceWorker.getRegistrations())if(/\/safarnama\/$/.test(g.scope))await g.unregister();location.reload()}catch(e){}})();
window.GUARD={V,fit,clean,miss,errors:read,forget(){try{localStorage.removeItem(LOG)}catch(e){}},now:()=>Date.now()+off,get off(){return off},
  /* a web address that is safe to make into a link: https and nothing else */
  web(u){try{const x=new URL(String(u||''));return x.protocol==='https:'?x.href:''}catch(e){return''}}};
})();
