/* The sky in more detail, asked for only when a page needs it: air to breathe, fog at sunrise, whether a waterfall is running, tides.
   All from Open-Meteo, free and without a key. Positions are rounded to about a kilometre before they are sent. */
(function(){
'use strict';
const A=window.ATLAS,MEM=new Map(),r2=x=>(+x).toFixed(2),day=d=>A.ymd(d);
async function ask(u){const m=MEM.get(u);if(m&&Date.now()-m.t<36e5)return m.j;if(!navigator.onLine)return null;const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)return null;const j=await r.json();MEM.set(u,{t:Date.now(),j});return j}catch(e){return null}finally{clearTimeout(t)}}
const ok=n=>typeof n==='number'&&Number.isFinite(n);
/* the US air quality index, worst hour of the days asked for. The words are the index's own bands, in plain terms */
async function air(p,win){const j=await ask(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${r2(p.lat)}&longitude=${r2(p.lng)}&hourly=us_aqi&timezone=auto&forecast_days=5`),h=j&&j.hourly;if(!h||!Array.isArray(h.us_aqi))return null;const L=h.us_aqi.filter((v,i)=>{const d=String(h.time[i]).slice(0,10),t=+String(h.time[i]).slice(11,13);return ok(v)&&d>=day(win.s)&&d<=day(win.e)&&t>=7&&t<=20});if(L.length<4)return null;const v=Math.round(L.reduce((a,b)=>a+b,0)/L.length);
  return{v,bad:v>150?2:v>100?1:0,t:v<=50?`Clean air (index ${v})`:v<=100?`Fair air (index ${v})`:v<=150?`Smoky for sensitive lungs (index ${v})`:v<=200?`Unhealthy air (index ${v}). Go easy on long walks`:`Very bad air (index ${v}). Better another week`}}
/* the hour round sunrise: can you see anything? */
async function mist(p,d){const j=await ask(`https://api.open-meteo.com/v1/forecast?latitude=${r2(p.lat)}&longitude=${r2(p.lng)}&hourly=visibility,cloud_cover_low,cloud_cover&timezone=auto&forecast_days=7`),h=j&&j.hourly;if(!h||!h.time)return'';const rise=Math.round(A.sunAt(p,d)[0]),i=h.time.indexOf(`${day(d)}T${String(rise).padStart(2,'0')}:00`);if(i<0)return'';const v=h.visibility&&h.visibility[i],lo=h.cloud_cover_low&&h.cloud_cover_low[i],al=h.cloud_cover&&h.cloud_cover[i];
  if(ok(v)&&v<1200)return'Fog is likely at sunrise, so you may be inside a cloud.';if(ok(lo)&&lo>75)return'Low cloud is likely at sunrise.';if(ok(al)&&al>85)return'A grey sunrise is likely.';if(ok(al)&&al<35&&(!ok(v)||v>8000))return'The sky looks clear at sunrise.';return''}
/* two weeks of rain behind it say whether a waterfall is worth the drive */
async function flow(p){const j=await ask(`https://api.open-meteo.com/v1/forecast?latitude=${r2(p.lat)}&longitude=${r2(p.lng)}&daily=precipitation_sum&timezone=auto&past_days=14&forecast_days=1`),d=j&&j.daily;if(!d||!Array.isArray(d.precipitation_sum))return null;const mm=Math.round(d.precipitation_sum.filter(ok).reduce((a,b)=>a+b,0));
  return{mm,v:mm>=150?3:mm>=60?2:mm>=15?1:0,t:mm>=150?`In full flow: ${mm} mm of rain in two weeks. Keep back from the edge`:mm>=60?`Should be flowing well: ${mm} mm of rain in two weeks`:mm>=15?`Probably a thin flow: ${mm} mm of rain in two weeks`:`Likely a trickle or dry: ${mm?`only ${mm} mm`:'no'} rain in two weeks, unless a dam or spring feeds it`}}
/* high and low water, and how rough the sea is */
async function sea(p,d){const j=await ask(`https://marine-api.open-meteo.com/v1/marine?latitude=${r2(p.lat)}&longitude=${r2(p.lng)}&hourly=sea_level_height_msl,wave_height&timezone=auto&forecast_days=8`),h=j&&j.hourly;if(!h||!h.time)return null;const I=h.time.map((t,i)=>i).filter(i=>String(h.time[i]).startsWith(day(d))),z=h.sea_level_height_msl||[],w=(h.wave_height||[]).filter((v,i)=>I.includes(i)&&ok(v)),hi=[],lo=[];
  for(const i of I){const a=z[i-1],b=z[i],c=z[i+1];if(!ok(a)||!ok(b)||!ok(c))continue;if(b>a&&b>=c)hi.push(i);if(b<a&&b<=c)lo.push(i)}const f=i=>A.clock(+String(h.time[i]).slice(11,13)),wave=w.length?Math.max(...w):null;if(!hi.length&&wave==null)return null;
  return{low:lo.map(i=>+String(h.time[i]).slice(11,13)),wave,t:[lo.length?`Low water about ${lo.map(f).join(' and ')}`:'',hi.length?`high about ${hi.map(f).join(' and ')}`:'',wave!=null?`waves up to ${wave.toFixed(1)} m${wave>=2?', so stay out of the water':''}`:''].filter(Boolean).join(', ')}}
const wet=p=>/Waterfall|Falls/i.test((p.cat||'')+' '+p.name)&&p.lat!=null,shore=p=>p.lat!=null&&(p.g==='coast'||/Beach|Island|Sea/.test(p.cat||''));
/* everything that fits this place on these days, as short facts */
async function more(p,win){const o=[],near=(win.s-A.day0())/864e5;if(p.lat==null)return o;const[a,f,s,m]=await Promise.all([near<5?air(p,win):null,wet(p)&&near<8?flow(p):null,shore(p)&&near<7?sea(p,win.s):null,near<7&&/Viewpoint|Peak|Hill|Trek/.test(p.cat||'')?mist(p,win.s):'']);if(f)o.push(['Water',f.t]);if(s)o.push(['Sea',s.t]);if(m)o.push(['Sunrise',m]);if(a&&(a.bad||U1(p)))o.push(['Air',a.t]);return o}
const U1=p=>/punjab|haryana|delhi|uttar-pradesh|bihar|rajasthan|chandigarh/.test(p.slug||'');
window.SKYE={air,mist,flow,sea,more,wet,shore};
})();
