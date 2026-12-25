/* Safarnama's own copies of the photos seen most often, so Wikimedia does not see each one you open and they load faster: the best-known places
   nearest Bengaluru, the best-known of each state, and every photo picked by hand in swap.json. Two sizes of each. Run by the Photos job on
   GitHub, or with: node scripts/pics.mjs <folder that holds india-travel-atlas>. The credit for each stays on its place's page. */
import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{fileURLToPath}from'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),ATL=path.resolve(process.argv[2]||path.join(ROOT,'..')),OUT=path.join(ROOT,'pics'),json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const I=json(path.join(ATL,'india-travel-atlas/data/index.json')),F=json(path.join(ATL,'india-travel-atlas/data/photos.json')),W=json(path.join(ROOT,'swap.json')),SIZES=[330,960];
const stem=u=>{u=decodeURIComponent(String(u).replace(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//,'').replace(/^thumb\//,''));const m=/^([0-9a-f]\/[0-9a-f]{2}\/[^/]+\.(?:jpe?g|png|webp))(?:\/|$)/i.exec(u);return m?m[1]:''};
const L=[];for(const s in I)for(const p of I[s].p)if(p[7]==='icon'&&F.p[s+':'+p[0]])L.push({k:s+':'+p[0],s,d:Math.hypot(p[5]-12.97,(p[6]-77.59)*.97)});L.sort((a,b)=>a.d-b.d);
const one=new Set(),top=[...L.slice(0,90),...L.filter(p=>!one.has(p.s)&&one.add(p.s))],want=new Set();
for(const p of top)want.add(stem((W.p[p.k]||{}).u||F.p[p.k]));for(const g of['p','wet'])for(const k in W[g])want.add(stem(W[g][k].u));want.delete('');
fs.mkdirSync(OUT,{recursive:true});const list={},wait=ms=>new Promise(r=>setTimeout(r,ms));let got=0,kept=0,miss=[];
for(const f of want){const id=crypto.createHash('sha256').update(f).digest('hex').slice(0,12),n=f.split('/').pop();let ok=1;for(const s of SIZES){const file=path.join(OUT,`${id}-${s}.jpg`);if(fs.existsSync(file)){kept++;continue}
    let b=null;for(let i=0;i<4&&!b;i++){try{const r=await fetch(`https://upload.wikimedia.org/wikipedia/commons/thumb/${f.split('/').map(encodeURIComponent).join('/')}/${s}px-${encodeURIComponent(n)}`,{headers:{'user-agent':'Safarnama/1.0 (https://github.com/pyhrishi/safarnama)'}});if(r.ok&&/^image\//.test(r.headers.get('content-type')||''))b=Buffer.from(await r.arrayBuffer());else if(r.status===404||r.status===400)break}catch(e){}if(!b)await wait(4000*(i+1))}
    if(b){fs.writeFileSync(file,b);got++}else ok=0;await wait(700)}
  if(ok)list[f]=id;else miss.push(f)}
/* a photo no longer wanted goes */
const keep=new Set(Object.values(list));for(const f of fs.readdirSync(OUT))if(/\.jpg$/.test(f)&&!keep.has(f.slice(0,12)))fs.unlinkSync(path.join(OUT,f));
fs.writeFileSync(path.join(OUT,'list.json'),JSON.stringify({about:'Copies of photos from Wikimedia Commons. The name of the file there, and the name of the copy here. Authors and licences are shown on each place.',p:list},null,1)+'\n');
console.log(`${Object.keys(list).length} photos, ${got} files fetched, ${kept} already here${miss.length?`\nNot available in both sizes, so they still come from Wikimedia:\n${miss.join('\n')}`:''}`);
