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
(async()=>{if(!navigator.onLine||parent!==window)return;try{const t=Date.now(),r=await fetch('manifest.webmanifest?now='+t,{cache:'no-store'}),d=Date.parse(r.headers.get('date')||'');if(!d)return;const now=d+(+r.headers.get('age')||0)*1000,x=now-Date.now();off=Math.abs(x)>6e5?x:0;try{sessionStorage.setItem('safarnama:off',off)}catch(e){}}catch(e){}})();

window.GUARD={clean,miss,errors:read,forget(){try{localStorage.removeItem(LOG)}catch(e){}},now:()=>Date.now()+off,get off(){return off},
  /* a web address that is safe to make into a link: https and nothing else */
  web(u){try{const x=new URL(String(u||''));return x.protocol==='https:'?x.href:''}catch(e){return''}}};
})();
