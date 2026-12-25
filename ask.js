/* Ask: one box over every atlas. A name finds the place; a question gets an answer.
   The answer is worked out on this phone from the atlases' own facts, so it needs no signal and sends nothing anywhere.
   With a Claude key of your own (Settings) the same question can also go to Claude, which looks things up with the same finder. */
(function(){
'use strict';
const A=window.ATLAS,H=window.SHARE,U=window.UI,S=window.SAFAR,{$,$$,esc,num,listed,ic,row,away}=U,MON=A.MON;
const has=(p,...t)=>t.some(x=>(' '+(p.tags||'')+' ').includes(' '+x+' ')),TIER={icon:3,top:2,gem:1.3};
const plural=(n,a,b)=>`${num(n)} ${n===1?a:b}`,cap=s=>s?s[0].toUpperCase()+s.slice(1):'';

/* ---------- what people ask for ----------
   w: the words, f: how the India atlas marks it, x: what to look for in a World entry's name and line, c: The Great Atlas's own kind */
const K=[
 {id:'unesco',one:'World Heritage site',many:'World Heritage sites',w:/\b(unesco|world heritage)( sites?)?\b/g,f:p=>has(p,'unesco','unescofort'),t:/(^| )u( |$)/},
 {id:'hillstn',one:'hill station',many:'hill stations',w:/\bhill ?stations?\b/g,f:p=>has(p,'hillstn'),x:/hill station/i},
 {id:'tea',one:'tea garden',many:'tea gardens',w:/\b(tea|coffee)( (country|estates?|gardens?|plantations?))?\b/g,f:p=>has(p,'tea')||/\b(tea|coffee)\b/i.test(p.name),x:/\b(tea|coffee)\b/i},
 {id:'fall',one:'waterfall',many:'waterfalls',w:/\b(water ?falls?|falls)\b/g,f:p=>/Waterfall/.test(p.cat)||p.g==='water'&&has(p,'falls','fall'),x:/\b(falls?|waterfalls?|cascades?)\b/i},
 {id:'beach',one:'beach',many:'beaches',w:/\b(beach(es)?|seaside|sea|coast(al)?|surf spots?)\b/g,f:p=>/Beach/.test(p.cat)||has(p,'beach'),x:/\b(beach(es)?|coast|bay|sands?)\b/i,c:'B'},
 {id:'island',one:'island',many:'islands',w:/\bislands?\b/g,f:p=>/Island/.test(p.cat),x:/\b(islands?|isle|atoll|archipelago)\b/i},
 {id:'fort',one:'fort',many:'forts',w:/\b(forts?|fortress(es)?|castles?)\b/g,f:p=>/Fort/.test(p.cat)||has(p,'fort')&&p.g==='heritage',x:/\b(fort|fortress|castle|citadel)\b/i},
 {id:'palace',one:'palace',many:'palaces',w:/\b(palaces?|havelis?|mahals?)\b/g,f:p=>/Palace|Haveli/.test(p.cat)||has(p,'palace'),x:/\b(palace|haveli)\b/i},
 {id:'monastery',one:'monastery',many:'monasteries',w:/\b(monaster(y|ies)|gompas?|buddhist( sites?)?|stupas?)\b/g,f:p=>p.g==='buddhist',x:/\b(monaster(y|ies)|gompa|stupa)\b/i},
 {id:'temple',one:'temple',many:'temples',w:/\b(temples?|pilgrimages?|shrines?|spiritual( places?)?|sacred( places?)?)\b/g,f:p=>p.g==='temple',x:/\b(temples?|shrine|mosque|cathedral|basilica)\b/i,c:'S'},
 {id:'lake',one:'lake',many:'lakes',w:/\b(lakes?|backwaters?|lagoons?)\b/g,f:p=>/Lake|Backwater|wetland/i.test(p.cat),x:/\b(lakes?|lagoon|backwaters?)\b/i},
 {id:'river',one:'river',many:'rivers',w:/\b(rivers?|riverside)\b/g,f:p=>/River|Ghat/.test(p.cat),x:/\briver\b/i},
 {id:'cave',one:'cave',many:'caves',w:/\bcaves?\b/g,f:p=>p.g==='caves'||/Cave/.test(p.cat),x:/\bcaves?\b/i},
 {id:'tiger',one:'tiger reserve',many:'tiger reserves',w:/\btigers?( reserves?)?\b/g,f:p=>has(p,'tiger','tigerres'),x:/\btiger/i},
 {id:'bird',one:'place for birds',many:'places for birds',w:/\b(birds?|birding|bird ?watching|flamingos?|ramsar)\b/g,f:p=>has(p,'bird','ramsar','sp-flamingo','sp-hornbill')||/bird/i.test(p.cat+p.name),x:/\bbirds?\b/i,t:/(^| )wbird/},
 {id:'elephant',one:'place for elephants',many:'places for elephants',w:/\belephants?\b/g,f:p=>has(p,'sp-elephant')||/elephant/i.test(p.name)&&p.g==='wildlife',x:/\belephants?\b/i},
 {id:'wild',one:'wildlife spot',many:'wildlife spots',w:/\b(wild ?life|safaris?|animals?|jungles?|forests?|national parks?|sanctuar(y|ies)|leopards?|rhinos?)\b/g,f:p=>p.g==='wildlife',x:/\b(wildlife|safari|national park|jungle)\b/i,c:'W'},
 {id:'trek',one:'trek',many:'treks',w:/\b(treks?|trekking|hik(e|es|ing)|long walks?|trails?)\b/g,f:p=>/Trek|Hike|trek/.test(p.cat)||p.g==='hills'&&has(p,'trek'),x:/\b(trek|hike|trail)\b/i,t:/(^| )k[emh]( |$)/},
 {id:'peak',one:'mountain',many:'mountains',w:/\b(mountains?|peaks?|summits?|himalayan views?)\b/g,f:p=>/Peak|Hill|Pass|Valley/.test(p.cat),x:/\b(mount(ain)?|peak|volcano)\b/i,c:'M'},
 {id:'view',one:'viewpoint',many:'viewpoints',w:/\b(view ?points?|sun ?rises?( spots?| points?)?|sun ?sets?( spots?| points?)?|views?)\b/g,f:p=>/Viewpoint|Hill$|Peak/.test(p.cat),x:/\b(viewpoint|lookout|view)\b/i},
 {id:'hills',one:'place in the hills',many:'places in the hills',w:/\b(hills?|hilly|valleys?|cool(er)? (places?|weather)|somewhere cool(er)?)\b/g,f:p=>p.g==='hills',x:/\b(hills?|valley|mountain)\b/i,c:'M'},
 {id:'museum',one:'museum',many:'museums',w:/\b(museums?|galler(y|ies)|planetariums?)\b/g,f:p=>/Museum|Planetarium/.test(p.cat),x:/\b(museum|gallery)\b/i},
 {id:'stepwell',one:'stepwell',many:'stepwells',w:/\bstep ?wells?\b/g,f:p=>has(p,'stepwell')||p.cat==='Stepwell',x:/stepwell/i},
 {id:'garden',one:'garden',many:'gardens',w:/\b(gardens?|parks?)\b/g,f:p=>/Garden|^Park/.test(p.cat),x:/\b(gardens?|park)\b/i},
 {id:'food',one:'place to eat',many:'places to eat',w:/\b(food|eat(ing)?|caf(e|é)s?|restaurants?|street food|cuisine)\b/g,f:p=>has(p,'eat')||/Food|Restaurant|Caf|Tiffin|Sweet|Snack|Dhaba/.test(p.cat),x:/\b(food|eat|cuisine|restaurant|caf[eé]|market)\b/i,c:'X'},
 {id:'craft',one:'craft village',many:'craft villages',w:/\b(crafts?|weavers?|weaving|handlooms?|pottery|handicrafts?)( villages?)?\b/g,f:p=>/Craft/.test(p.cat)||has(p,'gi'),x:/\b(craft|weav|pottery)/i},
 {id:'desert',one:'desert',many:'desert places',w:/\b(deserts?|dunes?|sand)\b/g,f:p=>/Desert|Dunes/.test(p.cat)||/\b(dunes?|desert|rann)\b/i.test(p.name),x:/\b(desert|dunes?)\b/i},
 {id:'snow',one:'snowy place',many:'snowy places',w:/\bsnow(y|fall)?\b/g,f:p=>p.lat>30&&p.g==='hills'&&/\b(Auli|Gulmarg|Solang|Rohtang|Sonamarg|Kufri|Narkanda|Chopta|Dayara|Kedarkantha|Sissu|Pahalgam|Khirsu|Munsiyari)\b/.test(p.name)||/\b(Yumthang|Zero Point|Lachung|Sela Pass|Tsomgo)\b/.test(p.name),x:/\b(snow|ski|glacier)\b/i},
 {id:'drive',one:'drive',many:'drives',w:/\b(scenic drives?|road drives?|drives?|motorable passes)\b/g,f:p=>has(p,'drive')||/drive|Pass|Road/.test(p.cat),x:/\b(drive|highway|road)\b/i},
 {id:'town',one:'town',many:'towns and cities',w:/\b(towns?|cit(y|ies)|villages?)\b/g,f:p=>/Town|Village|Neighbourhood/.test(p.cat),x:/\b(town|city|village)\b/i,c:'C'},
 {id:'heritage',one:'historic place',many:'historic places',w:/\b(heritage|histor(y|ic|ical)|monuments?|ruins?|ancient( places?)?|architecture|archaeolog(y|ical))\b/g,f:p=>p.g==='heritage'||p.g==='caves',x:/\b(ruins?|ancient|heritage|monument)\b/i,c:'HL'},
 {id:'culture',one:'place for culture',many:'places for culture',w:/\b(cultur(e|al)|art|festivals?|music)\b/g,f:p=>p.g==='culture',x:/\b(culture|festival|art)\b/i,c:'X'}];
const KID=Object.fromEntries(K.map(k=>[k.id,k]));
/* things to do: these answer from the 375 adventures */
const DO=[['scuba( diving)?|div(e|ing)','diving',/scuba|\bdiv(e|ing)\b/i],['snorkel(l?ing)?','snorkelling',/snorkel/i],['surf(ing)?','surfing',/\bsurf/i],['kayak(ing)?|cano(e|eing)','kayaking',/kayak|canoe|paddle/i],['raft(ing)?|rapids','rafting',/raft/i],['paraglid(e|ing)','paragliding',/paraglid/i],['sky ?div(e|ing)','skydiving',/skydiv/i],['bungee|bungy','bungee jumping',/bungee|bungy/i],['zip ?lin(e|ing)','ziplining',/zip/i],['hot air balloon(s|ing)?|balloon(s|ing)?','ballooning',/balloon/i],['camp(ing|s)?','camping',/\bcamp/i],['star ?gaz(e|ing)|stars|milky way|night sky','stargazing',/star|milky|night sky|astro/i],['cycl(e|ing)|bicycl(e|ing)|mountain bik(e|ing)','cycling',/cycl|bikepack|mountain bike/i],['motor ?(bike|cycle)s?|bike (ride|trip)|biking|rid(e|ing)','motorcycling',/motorcycl|\bride\b|royal enfield|motorbike/i],['caving','caving',/\bcav(e|ing)/i],['rock climb(ing)?|climb(ing)?|boulder(ing)?','climbing',/climb|boulder/i],['ski(ing)?|snowboard(ing)?','skiing',/\bski|snowboard/i],['canyon(ing|eering)?|rappel(l?ing)?','canyoning',/canyon|rappel/i],['sail(ing)?','sailing',/\bsail/i],['meditat(e|ion)|vipassana|silent retreat','meditation',/vipassana|meditat|silen/i],['marathons?|ultras?|trail run(ning)?','running',/marathon|ultra|\brun\b|10k/i],['northern lights|aurora','the northern lights',/aurora|northern lights/i],['eclipses?','an eclipse',/eclipse/i],['whales?','whales',/whale/i],['fireflies','fireflies',/firefl/i]].map(([w,n,t])=>({w:new RegExp('\\b('+w+')\\b','g'),n,t}));

/* ---------- where ---------- */
const STATE_AS={himachal:'himachal-pradesh',kashmir:'jammu-and-kashmir',jammu:'jammu-and-kashmir',andaman:'andaman-and-nicobar-islands',andamans:'andaman-and-nicobar-islands',nicobar:'andaman-and-nicobar-islands',orissa:'odisha',uttaranchal:'uttarakhand',pondicherry:'puducherry',pondy:'puducherry',andhra:'andhra-pradesh',arunachal:'arunachal-pradesh',bengal:'west-bengal',tamilnadu:'tamil-nadu',daman:'dadra-and-nagar-haveli-and-daman-and-diu',diu:'dadra-and-nagar-haveli-and-daman-and-diu'};
const NORTH=['ladakh','jammu-and-kashmir','himachal-pradesh','uttarakhand','punjab','haryana','chandigarh','delhi','uttar-pradesh','rajasthan'],SOUTH=['karnataka','kerala','tamil-nadu','andhra-pradesh','telangana','puducherry'],NE=['assam','meghalaya','arunachal-pradesh','nagaland','manipur','mizoram','tripura','sikkim'],HIM=['ladakh','jammu-and-kashmir','himachal-pradesh','uttarakhand','sikkim','arunachal-pradesh'];
const MACRO=[[/\b(north ?east(ern)?( india)?|seven sisters)\b/,'the north-east',p=>NE.includes(p.slug)],[/\bnorth(ern)? india\b|\bin the north\b/,'north India',p=>NORTH.includes(p.slug)],[/\bsouth(ern)? india\b|\bin the south\b/,'south India',p=>SOUTH.includes(p.slug)],[/\bwest(ern)? india\b/,'west India',p=>['gujarat','maharashtra','goa','rajasthan'].includes(p.slug)],[/\beast(ern)? india\b/,'east India',p=>['west-bengal','odisha','bihar','jharkhand'].includes(p.slug)],[/\bcentral india\b/,'central India',p=>['madhya-pradesh','chhattisgarh'].includes(p.slug)],
 [/\b(the )?himalayas?\b/,'the Himalayas',p=>HIM.includes(p.slug)&&p.g!=='coast'||/Himalaya|Karakoram|Zanskar|Dhauladhar|Pir Panjal|Garhwal|Kumaon/i.test(p.range||'')],[/\b(the )?(western ghats|sahyadris?)\b/,'the Western Ghats',p=>['maharashtra','goa','karnataka','kerala','tamil-nadu'].includes(p.slug)&&/hills|water|wildlife/.test(p.g)&&p.lng<77.7&&p.lng>73.1],[/\b(the )?konkan( coast)?\b/,'the Konkan coast',p=>(p.slug==='maharashtra'&&p.lng<73.75||p.slug==='goa')&&p.lat<19.3],[/\bmalnad\b/,'Malnad',p=>p.slug==='karnataka'&&p.lng<75.95&&p.lat<14.6&&p.g!=='coast']];
/* names people use that no single entry carries: [lat, lng, km round it] */
const NICK={coorg:[12.42,75.74,45,'Coorg'],kodagu:[12.42,75.74,45,'Coorg'],spiti:[32.25,78.05,60,'Spiti'],lahaul:[32.55,77.05,60,'Lahaul'],chikmagalur:[13.32,75.77,45,'Chikkamagaluru'],chikkamagaluru:[13.32,75.77,45,'Chikkamagaluru'],nilgiris:[11.41,76.7,38,'the Nilgiris'],leh:[34.16,77.58,50,'Leh'],manali:[32.24,77.19,35,'Manali'],kumaon:[29.6,79.6,80,'Kumaon'],garhwal:[30.45,78.9,85,'Garhwal'],'parvati valley':[32.01,77.4,35,'the Parvati valley'],'tirthan valley':[31.63,77.4,30,'the Tirthan valley'],sundarbans:[21.95,88.9,60,'the Sundarbans'],rishikesh:[30.09,78.29,35,'Rishikesh'],kutch:[23.6,69.8,110,'Kutch'],bundelkhand:[24.95,79.6,110,'Bundelkhand'],wayanad:[11.65,76.13,40,'Wayanad'],shimla:[31.1,77.17,40,'Shimla'],darjeeling:[27.04,88.26,40,'Darjeeling']};
const CONT={asia:'AS','southeast asia':'AS','south east asia':'AS',europe:'EU',africa:'AF','north america':'NA','south america':'SA','latin america':'SA',oceania:'OC',antarctica:'AN'},CNAME={AS:'Asia',EU:'Europe',AF:'Africa',NA:'North America',SA:'South America',OC:'Oceania',AN:'Antarctica'};
const CO_AS={usa:'United States',us:'United States',america:'United States','united states of america':'United States',uk:'United Kingdom',britain:'United Kingdom',england:'United Kingdom',scotland:'United Kingdom',uae:'United Arab Emirates',dubai:'United Arab Emirates',holland:'Netherlands',korea:'South Korea',turkiye:'Turkey',burma:'Myanmar',czechia:'Czech Republic'};
const DIRS=['north','north-east','east','south-east','south','south-west','west','north-west'];
const bearing=(a,b)=>{const r=Math.PI/180,y=Math.sin((b.lng-a.lng)*r)*Math.cos(b.lat*r),x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lng-a.lng)*r);return(Math.atan2(y,x)/r+360)%360},sector=(a,b)=>Math.round(bearing(a,b)/45)%8;

let gaz=null;const co=p=>(p.area||'').split(', ').pop();
async function names(){const[I,W,M,st]=await Promise.all([A.india(),A.world().catch(()=>[]),A.mountains().catch(()=>[]),A.states(),A.geo().catch(()=>null)]);if(gaz&&gaz.w===W.length&&gaz.m===M.length)return gaz;
  const at=new Map(),nation=new Map(),area=new Map(),state=new Map(st.map(s=>[A.norm(s.name),s.slug])),nameS=Object.fromEntries(st.map(s=>[s.slug,s.name]));for(const a in STATE_AS)state.set(a,STATE_AS[a]);
  const put=(n,p)=>{if(n.length>2&&!at.has(n))at.set(n,p)};
  for(const c of A.CITIES)put(A.nameOf({name:c.name}),{name:c.name,lat:c.lat,lng:c.lng,city:1,room:'city'});
  const rank=[...I].sort((a,b)=>TIER[b.tier]-TIER[a.tier]);for(const p of rank)put(A.nameOf(p),p);
  for(const p of rank){const m=/^(.*?)\s*\(([^)]+)\)/.exec(p.name);if(m){put(A.nameOf({name:m[1]}),p);put(A.nameOf({name:m[2]}),p)}}
  for(const p of[...M].sort((a,b)=>(b.top||0)-(a.top||0)))put(A.nameOf(p),p);for(const p of W)if(p.lat!=null)put(A.nameOf(p),p);
  for(const p of[...W,...M])for(const c of co(p).split(/ ?[/&] ?/))if(c&&c!=='India')nation.set(A.norm(c),c);for(const a in CO_AS)if([...nation.values()].some(c=>c.startsWith(CO_AS[a])))nation.set(a,CO_AS[a]);
  const D=new Map();for(const p of I){const d=A.norm(p.area.split(', ')[0]);const e=D.get(d)||[0,0,0,p.area.split(', ')[0]];e[0]+=p.lat;e[1]+=p.lng;e[2]++;D.set(d,e)}for(const[d,e]of D)area.set(d,[e[0]/e[2],e[1]/e[2],50,e[3]]);
  return gaz={at,nation,area,state,nameS,w:W.length,m:M.length}}

/* ---------- reading the question ---------- */
const STOP=new Set('a an the and or for with from into onto some any that this these those have has had i im me my mine we us our you your it its is are was were be been being do does did done can could would should will want wants wanted like likes love need needs take takes get gets getting give show find tell make look looking something somewhere anything anywhere place places spot spots thing things stuff visit visits visiting go goes going gone went see seeing seen trip trips plan plans planning travel travelling traveling holiday vacation good nice great best better top really very most much many more less also just only even still then than there here where when what which who how why about around near nearby close by to at in on of off out over under within away up down not no please suggest suggestions recommend ideas idea options option next new other else some one two few lot lots day days night nights week weeks month months time year right perfect during between through beautiful pretty amazing interesting cool worth popular world country countries states state explore weekend overnight drive road long short first last am if so but as while because via per all every each both same such own season seasons'.split(' '));
const mIdx=s=>MON.findIndex(m=>m.slice(0,3).toLowerCase()===s.slice(0,3));
async function parse(text){const g=await names(),here=A.from(),now=new Date();
  const o={text,kinds:[],acts:[],adv:false,states:[],macro:null,nation:[],ct:[],abroad:false,near:null,dir:-1,from:null,maxH:0,maxKm:0,months:0,mlabel:'',win:null,days:0,tier:'',easy:false,hard:false,family:false,indoor:false,mine:'',again:false,trip:false,fact:'',subj:null,left:[],unsaid:[]};
  let s=' '+text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']s\b/g,'').replace(/[’']/g,'').replace(/[,;.!?"“”()]/g,' ').replace(/\s+/g,' ')+' ';
  const eat=(re,f)=>{let n=0;s=s.replace(re,(...m)=>{const r=f?f(m):undefined;if(r===false)return m[0];n++;return' '});s=s.replace(/ {2,}/g,' ');return n};
  /* what is being asked */
  if(/\bhow many\b/.test(s)&&/\b(been|visited|done|climbed|seen|saved|list)\b/.test(s)||/\b(my (travel )?stats|farthest|furthest)\b/.test(s)&&/\b(been|my|i|gone|went)\b/.test(s))o.fact='stats';
  else if(/\b(when|which month|what month|(best|good|right) (time|month|season)s?)\b/.test(s)&&!/\bwhere\b/.test(s))o.fact='when';
  else if(/\bhow (far|long)\b|\bdistance\b|\bdriv(e|ing) time\b/.test(s))o.fact='far';
  else if(/\b(weather|forecast|temperature|raining|rain|how (cold|hot))\b/.test(s))o.fact='sky';
  else if(/\b(permits?|inner line|ilp|registration)\b/.test(s))o.fact='permit';
  else if(/\b(have|did) i (been|go|gone|visit(ed)?|see|seen|do|done|climb(ed)?)\b/.test(s)&&!/\bwhere\b/.test(s))o.fact='been';
  else if(/\b(tell me about|what is|whats|what are|about)\b/.test(s)&&!/\b(near|nearby|around|close to|my list)\b/.test(s))o.fact='about';
  if(/\b(what|which|when|next|upcoming|list)\b.*\blong weekends?\b|\b(public )?holidays\b/.test(s)&&!/\b(go|trip|visit|near|within)\b/.test(s)||/^ (the |next |upcoming |my )*(long weekends|holidays|next long weekend) $/.test(s))o.fact='breaks';
  eat(/\b(weather|forecast|temperature|raining|rain|inner line|ilp|permits?|registration|distance|tell me about|what is|whats|best time|best month|best season|good time|right time)\b/g);
  /* whose */
  if(/\b(where|places?|which|what)\b.*\b(have )?i('ve| have)? ?(been|visited|went|gone)\b|\bplaces ive (been|visited)\b/.test(s)&&!/\b(not|never|havent)\b/.test(s)&&!o.fact)o.mine='b';
  eat(/\b(on|from|in) my (want(ed)?( to go)? |wish ?|bucket |saved )?(list|places)\b|\bmy (saved|wanted) places\b|\b(ive|i have|i) (saved|want(ed)?( to go)?)\b/g,()=>{o.mine='w'});
  eat(/\b(again|revisit|even if ive been)\b/g,()=>{o.again=true});
  /* names of more than one word come first, so Jog Falls is a place and not a request for waterfalls */
  const words=()=>s.trim().split(' ').filter(Boolean),kindy=w=>K.some(k=>{k.w.lastIndex=0;const r=k.w.test(w);k.w.lastIndex=0;return r})||STOP.has(w);
  const setWhere=(v,used,pre)=>{if(v.t==='state')o.states.push(v.v);else if(v.t==='nation')o.nation.push(v.v);else if(pre==='from'&&(v.p.city||v.t==='nick'))o.from=v.p;else{if(!o.near)o.near=Object.assign({r:v.r},v.p,{r:v.r});if(!o.subj)o.subj=v.p}};
  const look=(w,pre,single)=>{const n=A.nameOf({name:w}),raw=A.norm(w);if(g.state.has(raw))return{t:'state',v:g.state.get(raw)};if(g.nation.has(raw)&&!(raw==='us'))return{t:'nation',v:g.nation.get(raw)};
    const k=NICK[raw];if(k){const p=g.at.get(n);return{t:'nick',r:k[2],p:Object.assign({},p&&!p.city?p:{},{name:k[3],lat:k[0],lng:k[1],nick:1,real:p&&!p.city?p:null})}}
    const p=g.at.get(n);if(p&&(!single||raw.length>=4||pre))return{t:p.city?'city':'place',r:p.city?45:40,p};const d=g.area.get(raw);if(d&&raw.length>3)return{t:'area',r:d[2],p:{name:d[3],lat:d[0],lng:d[1],nick:1}};return null};
  const scan=(min,max)=>{let W=words();for(let len=Math.min(max,W.length);len>=min;len--)for(let i=0;i+len<=W.length;i++){const gram=W.slice(i,i+len);if(gram.every(kindy)||len===1&&(STOP.has(gram[0])||kindy(gram[0])))continue;const pre=W[i-1]||'',v=look(gram.join(' '),/^(near|around|to|in|at|from|of|by|for|visit|about)$/.test(pre)?pre:'',len===1);if(!v)continue;setWhere(v,gram,pre);W.splice(i,len);i--}s=' '+W.join(' ')+' '};
  for(const[re,l,t]of MACRO)if(re.test(s)){o.macro={l,t};s=s.replace(re,' ');break}
  eat(/\b(south ?east asia|north america|south america|latin america|asia|europe|africa|oceania|antarctica)\b/g,m=>{const c=CONT[m[1].replace('southeast','southeast')]||CONT[m[1]];if(c)o.ct.push(c)});
  scan(2,5);
  /* which way */
  eat(/\b(?:to the |heading |go(?:ing)? )?(north|south)?[ -]?(east|west)?(?:wards?)? of (here|home|me|town)\b|\b(?:to the|heading) (north|south)?[ -]?(east|west)?\b/g,m=>{const d=[m[1]||m[4],m[2]||m[5]].filter(Boolean).join('-');if(!d)return false;o.dir=DIRS.indexOf(d)});
  /* when */
  const mn='jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|may';
  eat(new RegExp('\\b('+mn+')\\b(?:\\s*(-|–|to|till|until|or|and)\\s*('+mn+')\\b)?','g'),m=>{const a=mIdx(m[1]),b=m[3]?mIdx(m[3]):-1;if(a<0)return false;o.months|=1<<a;if(b>=0){if(/or|and/.test(m[2]))o.months|=1<<b;else for(let i=a;;i=(i+1)%12){o.months|=1<<i;if(i===b)break}}});
  const nm=now.getMonth(),sea=(re,L,l)=>eat(re,()=>{L.forEach(i=>o.months|=1<<i);o.mlabel=l});
  sea(/\b(in |this |the )*winter\b/g,[11,0,1],'winter');sea(/\b(in |this |the )*summer\b/g,[3,4,5],'summer');sea(/\b(in |during |this |the )*(monsoons?|rainy season|rains)\b/g,[5,6,7,8],'the monsoon');sea(/\b(in |this |the )*spring\b/g,[1,2,3],'spring');sea(/\b(in |this |the )*autumn\b/g,[8,9,10],'autumn');
  eat(/\bnext month\b/g,()=>{o.months|=1<<(nm+1)%12});eat(/\b(this month|right now|now|currently|today|tonight|this (morning|evening|afternoon))\b/g,m=>{o.months|=1<<nm;if(/today|tonight|this (m|e|a)[ovf]/.test(m[0])&&!o.fact)o.maxH=o.maxH||3});
  eat(/\b(the |next |a |this )?long weekends?\b/g,()=>{const w=A.weekend(now),b=w.len>2?w:A.nextBreak(w.e);if(b){o.win=b;o.months|=1<<b.s.getMonth();o.days=o.days||b.len}});
  eat(/\b(this |the |a |next )?week ?ends?\b/g,m=>{const w=A.weekend(/next/.test(m[0])?A.add(now,7):now);o.win=w;o.months|=1<<w.s.getMonth();if(!o.maxH&&!o.near)o.reach=w.len>2?7:5.5});
  eat(/\b(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*(?:days?|nights?)\b/g,m=>{o.days=Math.round((+m[1]+ +m[2])/2);o.trip=true});
  const NUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,a:1,couple:2};
  eat(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[ -]?(days?|nights?)\b/g,m=>{o.days=NUM[m[1]]||+m[1];if(/night/.test(m[2]))o.days++;if(o.days>1)o.trip=true});
  eat(/\b(\d|a|one|two|three) weeks?\b/g,m=>{o.days=7*(NUM[m[1]]||+m[1]);o.trip=true});eat(/\bfortnight\b/g,()=>{o.days=14;o.trip=true});o.days=Math.min(o.days,30);
  eat(/\bday ?trips?\b/g,()=>{o.maxH=o.maxH||3.5;o.days=1});
  /* how far */
  eat(/\b(?:under|within|less than|max(?:imum)?|up to|upto|about|around)?\s*(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)[ -]?(?:h|hr|hrs|hours?)\b(?: (?:drive|by road|away|from here|by car))?/g,m=>{o.maxH=NUM[m[1]]||+m[1]});
  eat(/\b(?:under|within|less than|up to|upto|about|around)?\s*(\d{1,5})\s*(?:km|kms|kilometres?|kilometers?)\b(?: (?:away|from here))?/g,m=>{o.maxKm=+m[1]});
  eat(/\b(near me|near here|nearby|close by|not far|around here|near home|short drive|quick (drive|getaway|trip|escape))\b/g,()=>{o.maxH=o.maxH||3});
  /* what like */
  eat(/\b(quiet(er)?|offbeat|off beat|off the beaten (path|track)|hidden( gems?)?|lesser[ -]known|less crowded|uncrowded|not crowded|no crowds?|without crowds?|secret|underrated|unexplored|peaceful)\b/g,()=>{o.tier='gem'});
  eat(/\b(iconic|famous|must[ -]sees?|classics?|legendary|bucket list)\b/g,()=>{o.tier='icon'});
  eat(/\b(easy|easier|gentle|beginners?|first[ -]timers?|relaxed|relaxing|not too hard)\b/g,()=>{o.easy=true});eat(/\b(hard|tough|challenging|difficult|serious|extreme|thrilling|adrenaline)\b/g,()=>{o.hard=true});
  eat(/\b(with (my |the )?(parents|kids|children|family|grandparents|baby|toddler|mother|father|mom|dad)|kid[ -]friendly|family[ -]friendly|wheelchair|elderly|family)\b/g,()=>{o.family=true});
  eat(/\b(indoors?|rainy day|when it rains|under a roof)\b/g,()=>{o.indoor=true});
  eat(/\b(cheap(er)?|budget|affordable|luxury|free entry|hotels?|resorts?|stays?|homestays?|flights?|visa([ -]free)?)\b/g,m=>{o.unsaid.push(m[0].trim())});
  eat(/\b(abroad|overseas|outside india|another country|international(ly)?|foreign)\b/g,()=>{o.abroad=true});eat(/\b(in|within|across) india\b|\bindia\b/g,()=>{o.india=true});
  eat(/\b(adventures?|adventurous|outdoors?|outdoorsy|something active|thrills?)\b/g,()=>{o.adv=true});
  if(eat(/\b(road ?trips?|itinerar(y|ies)|trips?|route|plan( me)?|circuit)\b/g)&&!o.fact)o.trip=o.trip||o.days!==1;
  for(const d of DO)if(eat(d.w))o.acts.push(d);
  for(const k of K)if(eat(k.w)&&!o.kinds.includes(k.id))o.kinds.push(k.id);
  if(o.kinds.includes('unesco'))o.kinds=o.kinds.filter(k=>k!=='heritage');
  scan(1,1);
  o.left=words().filter(w=>w.length>2&&!STOP.has(w)&&!/^\d+$/.test(w)).slice(0,5);
  if(o.fact&&!/^(stats|breaks)$/.test(o.fact)&&!o.subj&&!(o.fact==='when'&&(o.states.length||o.nation.length||o.macro)))o.fact='';
  if(!o.fact&&o.subj&&!o.subj.city&&!o.win&&o.months&&!o.kinds.length&&!o.acts.length&&!o.trip&&!o.adv&&(!o.subj.nick||/\b(is|good|worth|should)\b/.test(text.toLowerCase()))&&!/\b(near|around|close|what|where|things)\b/.test(text.toLowerCase()))o.fact='when';
  /* near where you already are means a short way from it, not the middle of town */
  if(o.near&&o.near.city&&A.km(o.near,o.from||here)<30&&!o.fact){o.near=null;if(!o.maxH&&!o.maxKm&&!o.trip&&!o.win)o.maxH=3}
  if(o.near&&o.near.lat!=null)o.near.land=o.near.land||!!o.near.slug||o.near.city||!!o.near.nick||A.landAt(o.near);
  o.asks=!!(o.fact||o.trip||o.win||o.months||o.maxH||o.maxKm||o.mine||o.dir>=0||o.tier||o.easy||o.hard||o.family||o.indoor||o.adv||o.acts.length||o.kinds.length||o.ct.length||o.macro||o.abroad||o.near&&/\b(near|around|close to|by|from)\b/.test(text.toLowerCase()));
  return o}

/* ---------- finding ---------- */
const HARDN=p=>p.hard||(has(p,'easy')?1:/Summit trek|Peak/.test(p.cat||'')?4:/Trek|Hike/.test(p.cat||'')?2:0);
const longWalk=p=>/Trek|trek|Hike|Peak|Pass|Cave/.test(p.cat||'')||has(p,'trek');
const isKind=(id,p)=>{const k=KID[id];if(p.room==='world')return!!(k.t&&p.tg&&k.t.test(p.tg)||k.c&&p.wc&&k.c.includes(p.wc)||k.x&&k.x.test(p.name+' '+(p.hook||'')));if(p.room==='peaks')return id==='trek'?p.cat==='Trek':id==='peak'?p.cat==='Peak':id==='hills';if(p.room==='edge')return k.x?k.x.test(p.name+' '+p.line):false;return!!(p.cat&&k.f(p)||p.room==='near'&&k.x&&k.x.test(p.name))};
const originOf=o=>o.from||A.from();
async function gather(o){const far=o.abroad||o.nation.length||o.ct.length||o.near&&!o.near.land;let L=[];
  if(o.mine){L=(await A.saves()).filter(x=>x.state===(o.mine==='w'?'want':'been'));const ix=new Map((await A.india()).map(p=>[p.key,p]));return L.map(x=>{const r=x.rooms.find(r=>r.id==='india'),p=r&&ix.get(r.key);return p?Object.assign({},x,{cat:p.cat,g:p.g,tags:p.tags,slug:p.slug,tier:p.tier}):x})}
  if(o.acts.length||o.adv)return(await ADV.list()).filter(p=>far?!p.land:o.states.length||o.macro||o.near||o.maxH||o.maxKm||o.india?p.land:true);
  const[I,M,W]=await Promise.all([A.india(),A.mountains().then(l=>l.filter(p=>!p.shut)).catch(()=>[]),A.world()]);
  L=far?[...W.filter(p=>co(p)!=='India'),...M.filter(p=>co(p)!=='India')]:[...I.filter(p=>p.checked),...M.filter(p=>co(p)==='India'),...W.filter(p=>co(p)==='India')];return L}
function sieve(o,L){const org=originOf(o),far=o.abroad||o.nation.length||o.ct.length||o.near&&!o.near.land,maxH=o.maxH||(o.reach&&!o.states.length&&!o.macro&&!far?o.reach:0),out=[];
  for(const p of L){
    if(o.kinds.length&&!o.kinds.some(k=>isKind(k,p)))continue;if(o.acts.length&&!o.acts.some(d=>d.t.test(p.name+' '+(p.line||''))))continue;
    if(o.states.length&&!o.states.some(s=>p.slug?p.slug===s:A.stateIs(p,s)))continue;if(o.macro&&!o.macro.t(p.slug?p:Object.assign({slug:A.stateAt(p)},p)))continue;
    if(o.nation.length&&!o.nation.some(c=>co(p).includes(c)))continue;if(o.ct.length&&!(p.ct&&o.ct.includes(p.ct)))continue;
    if((o.near||o.dir>=0||maxH||o.maxKm)&&p.lat==null)continue;let d=0;if(o.near){d=A.km(o.near,p);if(d>(o.maxKm||o.near.r)||p.key&&p.key===o.near.key)continue}
    const h=p.lat!=null?A.drive(org,p):99;if(maxH&&!o.near&&h>maxH)continue;if(o.maxKm&&!o.near&&A.road(org,p)>o.maxKm)continue;if(o.dir>=0&&(sector(org,p)!==o.dir||A.km(org,p)<8||!o.maxKm&&!maxH&&A.km(org,p)>420))continue;
    let ok=true;if(o.months){ok=false;for(let i=0;i<12;i++)if(o.months>>i&1&&A.inSeason(p,i+1)!==false){ok=true;break}}if(!ok)continue;
    if(o.tier==='gem'&&p.tier&&p.tier!=='gem')continue;if(o.tier==='icon'&&p.tier&&p.tier==='gem')continue;
    const lv=p.room==='edge'?p.level:HARDN(p);if(o.easy&&lv>(p.room==='edge'?2:1)&&(p.room==='edge'||longWalk(p)))continue;if(o.hard&&(p.room==='edge'?lv<3:longWalk(p)&&lv<3||!longWalk(p)))continue;
    if(o.family&&(p.room==='edge'?p.level>1||p.risk>1:longWalk(p)))continue;if(o.indoor&&!/Museum|Palace|Planetarium|Market|Haveli/.test(p.cat||''))continue;
    const been=!o.mine&&U.been(p);if(been&&!o.again)continue;
    let s=p.room==='edge'?3.2-p.level*.35:(TIER[p.tier]||(p.top?2.6:1.7))-(p.room==='world'&&!far?.1:0);const nowIn=A.inSeason(p,new Date().getMonth()+1);if(!o.months&&nowIn&&!A.allYear(p))s+=.5;if(o.months&&!A.allYear(p))s+=.4;
    s+=o.kinds.length>1?o.kinds.filter(k=>isKind(k,p)).length*.5:0;if(U.wanted(p)&&!o.mine)s+=.8;if(o.near)s-=d/(o.maxKm||o.near.r)*1.4;else if(!far&&!o.states.length&&!o.macro)s-=Math.min(6,h*(maxH?.16:.13));else if(!far)s-=Math.min(1.5,h*.03);
    if(o.close)s=-(o.near?d:h);for(const w of o.left)if(A.norm(p.name+' '+(p.hook||p.line||'')).includes(w))s+=1.6;out.push({p,s,h,d})}
  out.sort((a,b)=>o.mine==='b'?String(b.p.date||'').localeCompare(String(a.p.date||'')):b.s-a.s);const seen=A.sorter(25),R=[];
  for(const x of out){const old=seen.hit(x.p);seen.add(x.p,old||x.p);if(!old)R.push(x)}return R}
/* when nothing fits, let go of one wish at a time and say which */
async function finds(o){const all=await gather(o);let L=sieve(o,all),gone='';if(L.length)return{L,gone};
  const tries=[['months',x=>{x.months=0;x.win=null},()=>'These are at their best in other months.'],['tier',x=>{x.tier=''},()=>o.tier==='gem'?'These are better known.':'These are lesser known.'],['reach',x=>{x.maxH*=1.7;x.maxKm*=1.7;if(x.reach)x.reach*=1.6;if(x.near)x.near=Object.assign({},x.near,{r:x.near.r*2})},()=>'These are a little farther.'],['again',x=>{x.again=true},()=>'You have been to these before.'],['any',x=>{x.maxH=x.maxKm=x.reach=0;if(x.near)x.near=Object.assign({},x.near,{r:320});x.close=1},()=>'These are the nearest there are.']];
  const x=Object.assign({},o),said=[];for(const[k,f,w]of tries){if(k==='months'&&!o.months||k==='tier'&&!o.tier||(k==='reach'||k==='any')&&!(o.maxH||o.maxKm||o.reach||o.near))continue;f(x);if(k==='any')said.length=0;said.push(w());L=sieve(x,all);if(L.length)return{L,gone:said.join(' '),relaxed:x}}
  return{L:[],gone:''}}

/* ---------- a trip out of what was found ---------- */
const HRS=t=>t==null?2:({'15 min':.25,'20 min':.35,'30 min':.5,'45 min':.75,'1 hr':1,'1–2 hrs':1.5,'2 hrs':2,'2–3 hrs':2.5,'3 hrs':3,'Half day':4,'Evening':2,'Full day':6,'1 day':6})[t]||0;
async function route(o,skip=0){const far=o.abroad||o.nation.length||o.ct.length||o.near&&!o.near.land,org=originOf(o),n=Math.max(2,Math.min(14,o.days||3)),x=Object.assign({},o,{maxH:o.maxH||(!far&&!o.near&&!o.states.length&&!o.macro&&!o.nation.length?n<=2?5:n===3?7:n<=5?11:0:0),near:o.near?Object.assign({},o.near,{r:Math.max(o.near.r,n*19)}):null});
  const F=await finds(x);let C=F.L.filter(y=>y.p.lat!=null&&(far?y.p.room===(F.L[0].p.room):y.p.room==='india'&&(HRS(y.p.time)||o.kinds.includes('trek')))).slice(0,500);if(C.length<2)return null;
  const R=far?n*90+120:n<=2?55:n===3?75:n<=5?115:n<=7?170:260,want=Math.min(16,far?Math.max(3,Math.round(n*1.1)):Math.round(n*2.6)),used=[];
  const pick=seed=>{const near=C.filter(y=>A.km(y.p,seed.p)<=R),cat={},got=[];for(const y of near){const c=y.p.g||y.p.cat||'';if((cat[c]||0)>=Math.ceil(want*(o.kinds.length?1:.4)))continue;cat[c]=(cat[c]||0)+1;got.push(y);if(got.length>=want)break}return{seed,got,v:got.reduce((t,y)=>t+Math.max(.2,y.s),0)}};
  let best=null;for(let k=0;k<=skip;k++){best=null;for(const c of C.slice(0,60)){if(used.some(u=>A.km(u,c.p)<R*1.1))continue;const t=pick(c);if(!best||t.v>best.v)best=t}if(!best)return k?route(o,0):null;used.push(best.seed.p)}
  /* a sensible order: start from the one nearest home, always on to the nearest, then untangle */
  let L=[],rest=best.got.map(y=>y.p),at=org;while(rest.length){rest.sort((a,b)=>A.km(at,a)-A.km(at,b));at=rest.shift();L.push(at)}
  const len=P=>P.reduce((t,p,i)=>t+(i?A.km(P[i-1],p):far?0:A.km(org,p)*.5),0)+(far?0:A.km(P[P.length-1],org)*.5);for(let turn=0;turn<30;turn++){let ch=false;for(let i=0;i<L.length-1;i++)for(let j=i+1;j<L.length;j++){const Q=[...L.slice(0,i),...L.slice(i,j+1).reverse(),...L.slice(j+1)];if(len(Q)<len(L)-1){L=Q;ch=true}}if(!ch)break}
  const T={o,far,n,org,area:'',days:[],gone:F.gone,room:L[0].room};
  if(far){T.days=[L];T.stops=L}
  else{const out=A.drive(org,L[0]),lead=out>9.5;T.lead=lead?out:0;const cut=P=>{const D=[[]];let t=lead?0:out;for(const p of P){const d=D[D.length-1],q=d.length?d[d.length-1]:D.length>1?D[D.length-2].slice(-1)[0]:null,mv=q?A.drive(q,p):0,st=Math.min(6,HRS(p.time)||6);if(d.length&&(t+mv+st>9.5||d.length>=4)){D.push([p]);t=mv+st}else{d.push(p);t+=mv+st}}return D};
    let D=cut(L);
    /* days to spare: bring in the next best places nearby, each where it adds the least driving */
    const more=C.filter(y=>A.km(y.p,best.seed.p)<=R&&!L.includes(y.p));while(D.length<n&&more.length){const y=more.shift();let bi=0,bd=1e9;for(let i=0;i<=L.length;i++){const d=len([...L.slice(0,i),y.p,...L.slice(i)]);if(d<bd){bd=d;bi=i}}L.splice(bi,0,y.p);best.got.push(y);D=cut(L)}
    while(D.length>n&&L.length>2){const lo=best.got.filter(y=>L.includes(y.p)).sort((a,b)=>a.s-b.s)[0];L=L.filter(p=>p!==lo.p);best.got=best.got.filter(y=>y!==lo);D=cut(L)}T.days=D;T.stops=L;T.home=A.drive(L[L.length-1],org)}
  const st=[...new Set(L.map(p=>far?co(p):p.state))],ds=L.map(p=>p.area.split(', ')[0].replace(/ (Urban|Rural)$/,'')),top=[...new Set(ds)].map(d=>[d,ds.filter(x=>x===d).length]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);const one=!far&&st.length===1&&top.length>3&&ds.filter(d=>d===top[0]).length<ds.length*.5;T.area=one&&!o.near?`in ${st[0]}`:o.near?`around ${o.near.name}`:far?`in ${listed(st.slice(0,2))}`:top.length<3?`in ${listed(top)}`:o.states.length===1?`around ${top[0]}, ${gaz.nameS[o.states[0]]}`:`around ${top[0]}`;T.name=`${o.near?cap(o.near.name.replace(/^the /,'')):one?st[0]:cap(top[0]||st[0])}, ${n} days`;return T}

/* ---------- saying it ---------- */
const mText=o=>{if(o.mlabel)return o.mlabel;const L=[];for(let i=0;i<12;i++)if(o.months>>i&1)L.push(MON[i]);return L.length>3?`${L[0]} to ${L[L.length-1]}`:listed(L)};
function heading(o,n){const ks=o.kinds.map(k=>KID[k]),org=originOf(o),nm=org.live?'here':org.name,noun=o.acts.length?null:ks.length?(n===1&&ks.length===1?ks[0].one:listed(ks.map(k=>k.many))):o.adv?(n===1?'adventure':'adventures'):n===1?'place':'places';
  const adj=[o.tier==='gem'?'lesser-known':o.tier==='icon'?'well-known':'',o.easy?'easy':o.hard?'hard':''].filter(Boolean).join(', ');
  const w=[];if(o.near)w.push(`near ${o.near.name}`);if(o.states.length)w.push('in '+listed(o.states.map(s=>gaz.nameS[s])));if(o.macro)w.push('in '+o.macro.l);if(o.nation.length)w.push('in '+listed(o.nation));if(o.ct.length)w.push('in '+listed(o.ct.map(c=>CNAME[c])));if(o.abroad&&!o.nation.length&&!o.ct.length)w.push('outside India');
  if(o.dir>=0)w.push(`${DIRS[o.dir]} of ${nm}`);if(o.maxH&&!o.near)w.push(`within ${o.maxH===1?'an hour':(o.maxH%1?o.maxH:num(o.maxH))+' hours'}${o.dir>=0?'':` of ${nm}`}`);if(o.maxKm&&!o.near)w.push(`within ${num(o.maxKm)} km${o.dir>=0?'':` of ${nm}`}`);
  const t=o.win?`for ${VIEWS.span(o.win)}`:o.months&&o.mine!=='b'?(o.months===1<<new Date().getMonth()?'in season now':`good in ${mText(o)}`):'',m=o.mine==='w'?'on your list':o.mine==='b'?'you have been to':'';
  return`${o.acts.length?`${num(n)} ${n===1?'way':'ways'} to try ${listed(o.acts.map(a=>a.n))}`:`${num(n)} ${adj?adj+' ':''}${noun}`} ${[m,...w,t].filter(Boolean).join(' ')}`.trim()}
function chips(o){const c=[],org=originOf(o);for(const k of o.kinds)c.push(['kind:'+k,cap(KID[k].many)]);o.acts.forEach((a,i)=>c.push(['act:'+i,cap(a.n)]));if(o.adv)c.push(['adv','Adventures']);o.states.forEach(s=>c.push(['state:'+s,gaz.nameS[s]]));if(o.macro)c.push(['macro',cap(o.macro.l)]);o.nation.forEach(n=>c.push(['nation:'+n,n]));o.ct.forEach(n=>c.push(['ct:'+n,CNAME[n]]));if(o.near)c.push(['near',`Near ${o.near.name}`]);if(o.dir>=0)c.push(['dir',cap(DIRS[o.dir])]);
  if(o.maxH)c.push(['maxH',`Within ${o.maxH} h`]);else if(o.reach&&!o.trip)c.push(['reach','A weekend’s drive']);if(o.maxKm)c.push(['maxKm',`Within ${num(o.maxKm)} km`]);if(o.months)c.push(['months',cap(o.win?VIEWS.span(o.win):mText(o))]);if(o.tier)c.push(['tier',o.tier==='gem'?'Lesser-known':'Well-known']);if(o.easy)c.push(['easy','Easy']);if(o.hard)c.push(['hard','Hard']);if(o.family)c.push(['family','No long walks']);if(o.indoor)c.push(['indoor','Under a roof']);if(o.mine)c.push(['mine',o.mine==='w'?'On your list':'Been']);if(o.from)c.push(['from',`From ${org.name}`]);
  return c.length>1?`<div class="chips asked" role="group" aria-label="What I understood. Tap one to drop it">${c.map(([k,t])=>`<button data-drop="${esc(k)}" aria-label="Without ${esc(t)}">${esc(t)}${ic('x')}</button>`).join('')}</div>`:''}
function drop(o,k){const[a,b]=k.split(/:(.*)/);if(a==='kind')o.kinds=o.kinds.filter(x=>x!==b);else if(a==='act')o.acts.splice(+b,1);else if(a==='state')o.states=o.states.filter(x=>x!==b);else if(a==='nation')o.nation=o.nation.filter(x=>x!==b);else if(a==='ct')o.ct=o.ct.filter(x=>x!==b);else if(a==='near'){o.near=null;o.subj=null}else if(a==='dir')o.dir=-1;else if(a==='months'){o.months=0;o.win=null;o.mlabel='';o.reach=0}else if(a==='macro'||a==='from')o[a]=null;else if(a==='tier'||a==='mine')o[a]='';else if(a==='maxH'||a==='maxKm'||a==='reach')o[a]=0;else o[a]=false}
const why=(x,o)=>{const p=x.p,t=[];if(p.room==='edge')t.push(ADV.sub(p)+', '+p.area);else if(p.room==='peaks'&&!o.mine){t.push(p.days?`${p.days===1?'One day':p.days+' days'}, ${['','easy','moderate','hard','very hard','for experts'][p.hard]||'on foot'}, up to ${num(p.high)} m`:`${num(p.high)} m`,p.area!=='India'?p.area:p.range||'');if(!o.months&&p.mo)t.push(A.best(p))}else if(o.mine==='b')t.push(p.date?U.onDay(p.date):p.area);else{t.push(o.near&&x.d!=null&&p.lat!=null?`${num(Math.max(1,A.road(o.near,p)))} km from ${o.near.name}`:p.lat!=null&&U.inIndia(p)&&!o.from?x.h>14?p.area.split(', ')[0]:away(p):o.from&&p.lat!=null?`${A.hm(A.drive(o.from,p))} from ${o.from.name}`:p.area);const b=A.best(p);if(b&&!o.months)t.push(b)}
  return esc(t.filter(Boolean).join('. '))};
const foot=o=>[o.unsaid.length?`The atlases do not keep prices, stays or visas, so I left out “${o.unsaid.join('”, “')}”.`:'',o.left.length?`I did not use “${o.left.join('”, “')}”.`:'',(o.abroad||o.nation.length||o.ct.length)&&gaz&&!gaz.w?'World places join in once you have opened The Great Atlas here, signed in.':''].filter(Boolean).map(t=>`<p class="none sm">${esc(t)}</p>`).join('');
const claude=()=>ADV.key()?`<button class="btn quiet" data-claude>Ask Claude the same thing</button>`:'';
const head=(t,sub)=>`<h2 class="ans">${t}</h2>${sub?`<p class="none">${sub}</p>`:''}`;

/* ---------- one fact about one place ---------- */
async function fact(o,el){const p=o.subj,k=o.fact,nm=p&&esc(p.name),real=p&&(p.real||(p.city||p.nick?null:p)),land=p&&(p.land||p.slug||p.city||p.nick||A.landAt(p));const line=real?`<ul class="rows">${row(real,esc(real.area||''))}</ul>`:'',close=p&&p.lat!=null?`<button class="btn quiet" data-ask="What is near ${nm}?">What is near ${nm}?</button>`:'';let h='';
  if(k==='breaks'){const out=[];const w=A.weekend();if(w.len>2)out.push(w);let e=w.e;for(let i=0;i<8;i++){const b=A.nextBreak(e);if(!b)break;out.push(b);e=b.e}
    return head(out.length?`The next long weekend is ${VIEWS.span(out[0])}.`:'No more long weekends on the list yet.')+`<ul class="rooms2">${out.map((b,i)=>`<li><button data-break="${i}"><span><b>${VIEWS.span(b)}</b><span>${esc(b.names.join(', '))}, ${b.len} days${b.leave?` if you take ${U.wd(b.leave)} off`:''}</span></span>${ic('go')}</button></li>`).join('')}</ul>`+(el._breaks=out,'')}
  if(k==='stats'){const t=await PASS.tally();return head(esc(PASS.line(t)))+`<div class="btns"><button class="btn" data-pass>Open your passport</button></div>`}
  if(k==='when'){
    if(!p){const st=await A.states(),L=o.states.map(s=>st.find(x=>x.slug===s)).filter(Boolean);if(L.length){const s=L[0],b=(s.best||[]).map(r=>r[0]===r[1]?MON[r[0]-1]:`${MON[r[0]-1]} to ${MON[r[1]-1]}`);const m=new Date().getMonth()+1,on=(s.best||[]).some(r=>r[0]<=r[1]?m>=r[0]&&m<=r[1]:m>=r[0]||m<=r[1]);return head(b.length?`${esc(s.name)} is at its best from ${esc(b.join(', and '))}.`:`${esc(s.name)} has something in season all year.`,b.length?on?'So now is a good time.':'So not right now.':'')+`<div class="btns"><button class="btn" data-ask="In season now in ${esc(s.name)}">What is in season there now</button></div>`}return''}
    const src=real||(p.city||p.nick?null:p);let b=src?A.best(src):'';if(!b&&p.lat!=null){const L=(await A.india()).filter(q=>q.checked&&A.km(p,q)<(p.nick?55:35));if(L.length>5){const c=[...Array(12)].map((_,i)=>L.filter(q=>A.inSeason(q,i+1)).length/L.length),on=c.map(v=>v>=Math.max(...c)*.86),i0=on.findIndex((v,i)=>v&&!on[(i+11)%12]);if(on.every(Boolean))b='Good all year';else{let e=i0;while(on[(e+1)%12]&&e<i0+12)e++;b=`Best from ${MON[i0]} to ${MON[e%12]}`}el._guess=1}}
    if(!b)return head(`The atlases do not say when ${nm} is best.`)+line;
    const m=o.months?[...Array(12).keys()].filter(i=>o.months>>i&1):[];const good=src&&m.length?m.every(i=>A.inSeason(src,i+1)!==false):null;
    const T=b==='Good all year'?`${nm} is good all year.`:`${nm} is ${b.replace(/^Best (from|in)/,'best $1')}.`,now=src?A.inSeason(src,new Date().getMonth()+1):null;
    return head(good==null?T:good?`Yes, ${mText(o)} is a good time for ${nm}.`:`${cap(mText(o))} is not the best time for ${nm}.`,[good==null?'':T,now!=null&&!m.length&&b!=='Good all year'?now?'It is in season now.':'It is out of season now.':'',!src?'Worked out from the places around it.':''].filter(Boolean).join(' '))+line+`<div class="btns">${close}</div>`}
  if(k==='far'){if(p.lat==null)return head(`The atlases do not have a position for ${nm}.`)+line;const org=originOf(o),r=A.road(org,p),nmO=org.live?'you':esc(org.name);if(!land&&A.km(org,p)>700)return head(`${nm} is ${num(A.km(org,p))} km from ${nmO}, in a straight line.`)+line;const h=A.drive(org,p);return head(h>16?`${nm} is about ${num(r)} km from ${nmO} by road.`:`${nm} is about ${num(r)} km from ${nmO}, ${A.hm(h)} by road.`,h>16?'Too far to drive in a day. A train or a flight will suit better.':h>10?'That is a long day, so a train or a flight for part of it may suit better. The time is an estimate without traffic.':'An estimate, without traffic.')+line+`<div class="btns"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}">Directions</a>${close}</div>`}
  if(k==='sky'){const t=p.lat!=null?await A.weekendSky(p).catch(()=>''):'',w=A.weekend();const d=p.lat!=null?await A.tomorrowSky(p,A.add(new Date(),1)).catch(()=>''):'';return head(t?`${nm}, ${w.len>2?'this long weekend':'this weekend'}: ${esc(t[0].toLowerCase()+t.slice(1))}`:`The forecast for ${nm} did not load.`,d?`Tomorrow: ${esc(d[0].toLowerCase()+d.slice(1))}.`:t?'':'Try again when there is a signal.')+line}
  if(k==='permit'){const re=/permit|registration|ticket|queue|trek/i,I=real?[]:(await A.india()).filter(q=>A.km(p,q)<=45).sort((a,b)=>TIER[b.tier]-TIER[a.tier]).slice(0,14),L=[];for(const q of real?[real]:I){const a=await A.about(q).catch(()=>null);for(const x of(a&&a.know)||[])if(re.test(x[0])&&!L.some(y=>y[1]===x[1]))L.push(x)}return head(L.length?`Yes, sort this out before you go to ${nm}.`:`The atlases list no permit for ${nm}.`,L.length?'':'Rules change, so check the official site before you travel.')+(L.length?`<div class="know">${L.map(([a,b])=>`<p><b>${esc(a)}</b> ${esc(b)}</p>`).join('')}<p class="soft">Rules change, so check the official site before you travel.</p></div>`:'')+line}
  if(k==='been'){const L=(await A.saves()).filter(x=>x.state==='been'),near=L.find(x=>A.nameOf(x)===A.nameOf(real||p)),in2=p.lat!=null?L.filter(x=>x.lat!=null&&A.km(x,p)<=(p.nick||p.city?50:15)):[];const x=near||in2[0];if(!x)return head(`No visit to ${nm} is logged.`,U.wanted(real||p)?'It is on your list.':'')+line;return head(`Yes${x.date?`, ${/^\d{4}-\d\d-/.test(x.date)?'on':'in'} ${U.onDay(x.date)}`:''}.`,[near?'':`You have been to ${esc(listed(in2.slice(0,3).map(y=>y.name)))} there.`,x.note?`Your note: ${esc(x.note)}`:''].filter(Boolean).join(' '))+`<ul class="rows">${(near?[near]:in2.slice(0,8)).map(y=>row(y,esc([U.onDay(y.date),y.stars?'★'.repeat(y.stars):''].filter(Boolean).join(' ')||y.area))).join('')}</ul>`}
  if(k==='about'){if(!real)return'';const a=await A.about(real).catch(()=>null);if(!a||!a.line&&!a.text)return'';return head(esc((a.line||U.trim(a.text)).replace(/\.?$/,'.')),esc([A.best(real),away(real)].filter(Boolean).join('. ')+'.'))+line+`<div class="btns">${close}</div>`}
  return h}

/* ---------- drawing an answer into a page ---------- */
let turn=0;
const wide=(x,o)=>`<button class="wide" data-place="${U.ref(x.p)}">${U.pic(x.p,500,'band')}<span><b>${esc(x.p.name)}</b><span>${why(x,o)}</span><span data-sky></span></span></button>`;
async function show(o,el,n=10){const F=await finds(o),L=F.L,R=el._ask={o,L,n};if(!L.length)return head(`Nothing in the atlases fits all of that.`,o.unsaid.length||o.left.length?'':'Drop one of these to widen it.')+chips(o)+foot(o)+`<div class="btns">${claude()}</div>`;
  return head(esc(cap(heading(F.relaxed||o,L.length)))+'.',F.gone?`Nothing fits all of it. ${esc(F.gone)}`:'')+chips(o)+`<div class="hits">${wide(L[0],o)}<ul class="rows">${L.slice(1,n).map(x=>row(x.p,why(x,o))).join('')}</ul></div><div class="btns">${L.length>n?'<button class="btn quiet" data-more2>Show more</button>':''}${!o.mine&&!o.acts.length&&!o.adv&&L.filter(x=>x.p.room==='india').length>3?`<button class="btn quiet" data-maketrip>Make a trip of it</button>`:''}${claude()}</div>`+foot(o)}
async function trip(o,el,skip=0){const T=await route(o,skip);if(!T)return show(Object.assign(o,{trip:false}),el);el._ask={o,T,skip};const km=T.stops.reduce((t,p,i)=>t+(i&&!T.far?A.road(T.stops[i-1],p):0),0),pt=p=>`${(+p.lat).toFixed(5)},${(+p.lng).toFixed(5)}`,M=T.stops.slice(0,10);
  const org=T.org.live?'here':esc(T.org.name),sub=T.far?`${T.stops.length} places that go together. Flights and stays are not counted.`:T.lead>16?`The first stop is ${num(A.road(T.org,T.stops[0]))} km from ${org==='here'?'you':org}, so fly or take a train to start.`:T.lead?`The first stop is about ${A.hm(T.lead)} from ${org==='here'?'you':org} by road, so allow a day each way.`:`${num(km)} km between the stops. About ${A.hm(T.home)} home from the last one.`;
  return head(`${esc(T.far?`${T.n} days ${T.area}`:`${T.days.length} ${T.days.length===1?'day':'days'} ${T.area}`)}.`,sub+(o.months&&!T.gone?` All of it is in season ${o.win?'then':`in ${mText(o)}`}.`:T.gone?` Not all of it is in season then.`:''))+chips(o)
    +'<div class="hits">'+T.days.map((D,i)=>`${T.far?'':`<h2 class="group">Day ${i+1}</h2>`}<ul class="rows">${D.map((p,j)=>{const q=j?D[j-1]:i?T.days[i-1].slice(-1)[0]:null;return row(p,esc([T.far?p.area:q?A.road(q,p)<2?'Next to the last stop':`${num(A.road(q,p))} km from the last stop`:T.lead?p.area:`${A.hm(A.drive(T.org,p))} from ${org}`,p.time?cap(p.time.replace(/hrs/,'hours').replace(/\bhr$/,'hour')):''].filter(Boolean).join('. ')))}).join('')}</ul>`).join('')+'</div>'
    +`<div class="btns"><button class="btn" data-keep>Save this trip</button><button class="btn quiet" data-again2>Another route</button>${T.far||M.length<2?'':`<a class="btn quiet" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${pt(M[0])}&destination=${pt(M[M.length-1])}${M.length>2?'&waypoints='+M.slice(1,-1).map(pt).join('%7C'):''}&travelmode=driving">Drive it in Google Maps</a>`}${claude()}</div>`+foot(o)+(T.far?'':'<p class="none sm">Drive times are estimates without traffic.</p>')}
/* the forecast arrives a moment later, for the first answer only */
function sky(el,o){if(!o.win&&!(o.months===1<<new Date().getMonth()))return;const L=el._ask&&el._ask.L,s=$('[data-sky]',el);if(!L||!L[0]||!s||L[0].p.lat==null||!U.inIndia(L[0].p))return;const w=A.weekend();if(o.win&&A.ymd(o.win.s)!==A.ymd(w.s))return;A.weekendSky(L[0].p).then(t=>{if(t&&s.isConnected)s.textContent=`${w.len>2?'This long weekend':'This weekend'}: ${t[0].toLowerCase()+t.slice(1)}`}).catch(()=>{})}

/* names as you type; an answer when it is a question */
async function run(q,el,o={}){const me=el._me=++turn,x=q.trim();if(!el._on)wire(el);if(x.length<2){el.innerHTML='';el._ask=null;return}
  await U.marks();const[L,D,P]=await Promise.all([A.search(x),ADV.search(x).catch(()=>[]),parse(x)]);if(el._me!==me)return;
  const n=A.norm(x),exact=L.some(p=>p.n===n),every=!P.left.length,named=exact||L[0]&&(' '+L[0].n).includes(' '+n);let h='';
  const asks=P.asks&&!(exact&&!P.fact&&!P.trip)&&(P.fact||P.trip||every||!named||/\?$/.test(x));
  if(asks||P.states.length&&every&&!named){h=P.fact?await fact(P,el):'';if(!h)h=P.trip?await trip(P,el):await show(P,el);if(el._me!==me)return;el.innerHTML=h;el._q=x;U.wake(el);sky(el,P);if(o.top!==false)el.closest('.view,.layer').scrollTop=0;return}
  const things=D.slice(0,L.length>6?6:14),adv=things.length?`<h2 class="group">Adventures</h2><ul class="rows">${things.map(p=>row(p,`${ADV.sub(p)}, ${esc(p.area)}`)).join('')}</ul>`:'',st=P.states[0]&&every?`<ul class="rooms2"><li><button data-state="${P.states[0]}"><span><b>All of ${esc(gaz.nameS[P.states[0]])}</b><span>Every place, best known first</span></span>${ic('go')}</button></li></ul>`:'';
  el._ask=null;el.innerHTML=st+(L.length?`<ul class="rows">${L.map(p=>row(p,esc([p.cat,p.area].filter(Boolean).join(' in ')))).join('')}</ul>`:adv?'':x.split(/\s+/).length>2?`<p class="none">Keep going, or try it another way: a kind of place, how far, and when.</p>${ADV.key()?`<div class="btns">${claude()}</div>`:''}`:`<p class="none">Nothing called “${esc(x)}”. Check the spelling, or try the district or country.</p>`)+adv+(gaz&&gaz.w?'':`<p class="none sm">World places join this search once you have opened The Great Atlas here, signed in.</p>`);el._q=x;U.wake(el);el.closest('.view,.layer').scrollTop=0}

function wire(el){el._on=1;el.addEventListener('click',async e=>{const c=s=>e.target.closest(s),R=el._ask;let b;
  const redo=async(h,keep)=>{const v=el.closest('.view,.layer'),y=v.scrollTop;el.innerHTML=await h;U.wake(el);if(R&&el._ask)sky(el,el._ask.o);v.scrollTop=keep?y:0};
  if(b=c('[data-drop]')){drop(R.o,b.dataset.drop);U.buzz();return redo(R.T&&R.o.trip?trip(R.o,el):show(R.o,el))}
  if(c('[data-more2]'))return redo(show(R.o,el,R.n+20),true);if(c('[data-maketrip]')){R.o.trip=true;R.o.days=R.o.days>1?R.o.days:R.o.win?R.o.win.len:3;return redo(trip(R.o,el))}
  if(c('[data-again2]'))return redo(trip(R.o,el,R.skip+1));
  if(b=c('[data-keep]')){b.disabled=true;const id=Date.now().toString(36),T=R.T,ks=[],start=R.o.win?A.ymd(R.o.win.s):'';for(const p of T.stops)H.addTrip(T.room==='world'?'world':'india',id,p.key,T.name,start),ks.push(p.key);U.say(`Saved in Mine, under Trips`);b.textContent='Saved';keepAsk(el._q);PLACE.trip({room:T.room==='world'?'world':'india',id,name:T.name,stops:ks.length,keys:ks,start});return}
  if(b=c('[data-ask]'))return say(b.dataset.ask,el);if(b=c('[data-break]'))return PLACE.idea(el._breaks[+b.dataset.break]);if(c('[data-pass]'))return PASS.open();if(c('[data-claude]'))return toClaude(el);if(c('[data-place]'))keepAsk(el._q)})}
function say(q,el){const f=el._box||$('#q');if(f)f.value=q;return run(q,el)}

/* ---------- questions asked before, and a few to start from ---------- */
const LAST='safarnama:asks',keepAsk=q=>{if(!q||q.length<8)return;const L=S.read(LAST,[]).filter(x=>x.toLowerCase()!==q.toLowerCase());L.unshift(q);S.write(LAST,L.slice(0,5))};
async function tries(){const m=new Date().getMonth(),o=A.from(),w=await A.saves().catch(()=>[]),W=w.filter(x=>x.state==='want'&&x.lat!=null&&x.room!=='edge'),near=W.sort((a,b)=>A.km(o,a)-A.km(o,b))[0],wet=m>4&&m<9;
  return[wet?'Waterfalls within 5 hours this weekend':'A quiet beach that is good in '+MON[m],'3 days in '+(wet?'Kerala':m>2&&m<6?'Himachal':'Rajasthan'),'Somewhere easy with my parents, within 3 hours',near?`What is near ${near.name.replace(/\s*\(.*/,'')}?`:'When is the best time for Spiti?','Something adventurous for a first-timer',w.some(x=>x.state==='been')?'How many states have I been to?':'Is Hampi good in '+MON[m]+'?']}
/* the page it lives on when it is opened from another tab */
function open(q=''){const el=U.push('ask',`<button class="back" data-back aria-label="Back">${ic('back')}</button><div class="pad askpad"><h1 class="vh">Ask</h1><form class="find" role="search">${ic('search')}<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search, or ask a question" aria-label="Search or ask a question"></form><div class="found" aria-live="polite"></div><div class="tries"></div></div>`,{label:'Ask'}),i=$('input',el),out=$('.found',el),t=$('.tries',el);out._box=i;let T=0;
  const go=()=>{clearTimeout(T);T=setTimeout(()=>{t.hidden=i.value.trim().length>1;run(i.value,out)},170)};i.addEventListener('input',go);$('form',el).addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();i.blur();keepAsk(i.value.trim())});
  t.addEventListener('click',e=>{const b=e.target.closest('[data-try]');if(!b)return;i.value=b.dataset.try;t.hidden=true;keepAsk(i.value);run(i.value,out)});
  tries().then(L=>{const old=S.read(LAST,[]).slice(0,3);t.innerHTML=`${old.length?`<h2 class="group">Asked before</h2><ul class="qs">${old.map(x=>`<li><button data-try="${esc(x)}">${esc(x)}</button></li>`).join('')}</ul>`:''}<h2 class="group">${old.length?'Or try':'Try'}</h2><ul class="qs">${L.filter(x=>!old.includes(x)).map(x=>`<li><button data-try="${esc(x)}">${esc(x)}</button></li>`).join('')}</ul><button class="slab" data-act="surprise"><span><b>Surprise me</b><span>Somewhere good, picked for you</span></span>${ic('dice')}</button>`});
  if(q){i.value=q;t.hidden=true;run(q,out)}else i.focus({preventScroll:true})}

/* ---------- Claude, on your own key: it may only name what these lookups return ---------- */
async function toClaude(el){const q=el._q;if(!q)return;const old=el.innerHTML,ctl=new AbortController(),seen=new Map(),brief=p=>{seen.set(A.norm(p.name),p);const l=p.lat!=null;return{name:p.name,area:p.area,kind:p.cat||'',season:A.best(p),from_home:l?away(p):'',note:(p.line||p.hook||'').slice(0,140)}};
  el.innerHTML=`<h2 class="ans">Asking Claude</h2>${U.spin}<div class="btns"><button class="btn quiet" data-stop>Stop</button></div>`;$('[data-stop]',el).onclick=()=>{ctl.abort()};
  const tools=[{name:'find_places',description:'Look places up in the traveller’s own atlases with a short plain request, for example "forts within 4 hours, good in January", "treks in Uttarakhand" or "near Hampi". Returns up to 12.',inputSchema:{type:'object',properties:{request:{type:'string'}},required:['request']},execute:async i=>{const o=await parse(String(i.request||'')),F=await finds(o);return{count:F.L.length,places:F.L.slice(0,12).map(x=>brief(x.p))}}},
    {name:'place_facts',description:'What the atlases know about one place: why go, season, time needed, permits and distance.',inputSchema:{type:'object',properties:{name:{type:'string'}},required:['name']},execute:async i=>{const p=(await A.search(String(i.name||'')))[0];if(!p)return{found:false};const a=await A.about(p);return Object.assign(brief(p),{why:a.line,about:(a.text||'').slice(0,700),facts:a.facts,before_you_go:a.know})}},
    {name:'my_travels',description:'Where the traveller has been and what is on the list.',inputSchema:{type:'object',properties:{}},execute:async()=>{const L=await A.saves();return{been:L.filter(x=>x.state==='been').slice(0,60).map(x=>({name:x.name,area:x.area,date:x.date,stars:x.stars})),want_to_go:L.filter(x=>x.state==='want').slice(0,60).map(x=>({name:x.name,area:x.area}))}}}];
  try{const n=new Date(),r=await ADV.HOST.use('sample')(`You answer inside Safarnama, a personal travel app. Today is ${A.ymd(n)}. Distances start from ${A.from().live?'the traveller’s current position':A.from().name}, India.\nUse the tools before you name any place, and only name places the tools returned. Write each place name exactly as returned, inside double square brackets, like [[Hampi]]. Do not invent prices, timings or phone numbers. If the atlases cannot answer, say so.\nAnswer in under 130 words, in plain sentences or short lines starting with "- ". No headings.\n\nQuestion: ${q}`,{tools,signal:ctl.signal});
    const link=s=>esc(s).replace(/\[\[(.+?)\]\]/g,(_,n)=>{const p=seen.get(A.norm(n.replace(/&amp;/g,'&').replace(/&#39;/g,"'")));return p?`<button class="inl" data-place="${U.ref(p)}">${n}</button>`:n}),body=(r.text||'').split(/\n+/).filter(Boolean).map(l=>/^\s*[-•]/.test(l)?`<li>${link(l.replace(/^\s*[-•]\s*/,''))}</li>`:`<p>${link(l)}</p>`).join('').replace(/(<li>.*?<\/li>)+/g,m=>`<ul>${m}</ul>`);
    const L=[...new Set([...(r.text||'').matchAll(/\[\[(.+?)\]\]/g)].map(m=>seen.get(A.norm(m[1]))).filter(Boolean))].slice(0,8);
    el.innerHTML=`<div class="told">${body}</div>${L.length?`<ul class="rows">${L.map(p=>row(p,esc([p.area,away(p)].filter(Boolean).join('. ')))).join('')}</ul>`:''}<p class="none sm">Written by Claude from your atlases. Check timings and permits before you go.</p><div class="btns"><button class="btn quiet" data-ask="${esc(q)}">Back to the atlas answer</button></div>`;U.wake(el)}
  catch(e){el.innerHTML=old;U.wake(el);if(!e||e.code!=='cancelled')U.say({not_granted:'Claude did not accept the key. Check it in Settings',rate_limited:'Claude is busy. Try again in a minute',network:'No signal for Claude'}[e&&e.code]||'Claude did not answer. Try again')}}

/* ---------- surprise me: a short run of good places, one after another ---------- */
async function surprise(){await U.marks();const m=new Date().getMonth()+1,o=A.from(),I=(await A.india()).filter(p=>p.checked&&p.tier!=='gem'&&A.inSeason(p,m)&&!U.been(p)&&!/Temple|Church|Mosque|Dargah|Gurdwara|Museum|Memorial/.test(p.cat)),W=(await A.world()).filter(p=>p.tier==='icon'&&A.inSeason(p,m)&&p.lat!=null&&!U.been(p)),D=(await ADV.list()).filter(p=>p.level<3&&p.land&&A.inSeason(p,m)&&!U.been(p)),K=await A.photoKeys();
  const any=L=>L[Math.floor(Math.random()*L.length)],near=I.filter(p=>A.drive(o,p)<=8&&K[p.key]),far=I.filter(p=>K[p.key]&&p.tier==='icon'),bag=[near,far,D,near,W.length?W:far,near,far,D],got=[];for(const b of bag){let p=null;for(let i=0;i<12&&(!p||got.includes(p));i++)p=any(b);if(p&&!got.includes(p))got.push(p)}
  if(!got.length)return U.say('Nothing to pick from yet');const list=got.map(p=>{const b=document.createElement('button');b.dataset.place=U.ref(p);return b});U.kin={k:'data-place',list,i:0,names:got.map(p=>p.name)};U.src=null;U.buzz();PLACE.open(got[0])}

window.ASK={run,open,parse,finds,route,surprise,tries,DIRS,sector};
})();
