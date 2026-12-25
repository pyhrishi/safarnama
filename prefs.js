/* How you like to see and use the app. Kept on this phone, and set on the page before anything is drawn.
   Most of these are off by default and follow the phone's own settings where it has one. */
(function(){
'use strict';
const S=window.SAFAR,KEY='safarnama:prefs',root=document.documentElement;
/* name: [what a missing value means] */
const BASE={size:1,heavy:0,sun:0,easy:0,plain:0,left:0,edges:1,buzz:1,words:0,saver:0,day:0,still:0,taps:0,miles:0,h24:0,tab:'today',maps:'google',map:'auto',lang:'',wide:0,hide:'',order:''};
let P=Object.assign({},BASE,S.read(KEY,{}));
const FLAGS=['heavy','sun','easy','plain','left','words','still','taps','wide'];
function wear(){for(const k of FLAGS)root.classList.toggle('p-'+k,!!P[k]);if(!P.edges)root.classList.add('p-taps');root.style.setProperty('--tx',P.size);root.style.colorScheme=P.sun?'light':'dark';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=P.sun?'#f3f1ec':'#1c2622'}
const ears=[];
window.PREFS={get:k=>P[k],all:()=>Object.assign({},P),on:f=>ears.push(f),wear,
  set(k,v){if(!(k in BASE))return;P[k]=v;S.write(KEY,Object.fromEntries(Object.entries(P).filter(([a,b])=>b!==BASE[a])));wear();for(const f of ears.slice())try{f(k,v)}catch(e){GUARD.miss(e,'prefs')}},
  /* small photos when you ask for them, or when the phone is saving data */
  thin:()=>!!(P.saver||navigator.connection&&navigator.connection.saveData)};
wear();
})();
