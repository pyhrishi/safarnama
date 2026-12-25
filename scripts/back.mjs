/* One step back to the version before this one: npm run back      Or to a certain one: npm run back -- 30
   It brings the files back as they were, gives them a new version number so phones notice, and calls back the bad one. Then look, commit and push. */
import fs from'node:fs';import{execSync}from'node:child_process';const sh=c=>execSync(c,{encoding:'utf8',maxBuffer:1e8}).trim(),V=t=>+(/safarnama-v(\d+)/.exec(t)||[])[1]||0;
if(sh('git status --porcelain')){console.log('There are changes that are not committed. Commit or stash them first.');process.exit(1)}
/* the last commit of each version, newest first, read from sw.js */
const now=V(fs.readFileSync('sw.js','utf8')),seen=new Map();for(const h of sh('git log --format=%H -- sw.js').split('\n').slice(0,60)){const v=V(sh(`git show ${h}:sw.js`));if(v&&!seen.has(v))seen.set(v,h)}
const to=+process.argv[2]||[...seen.keys()].filter(v=>v<now).sort((a,b)=>b-a)[0];if(!seen.has(to)){console.log('That version is not in the history.');process.exit(1)}
/* that version's last state is the commit just before the next version began */
const L=sh('git log --reverse --format=%H').split('\n'),at=L.indexOf(seen.get(to));let end=at;while(end+1<L.length&&V(sh(`git show ${L[end+1]}:sw.js`))===to)end++;
const J=JSON.parse(fs.readFileSync('version.json','utf8')),next=now+1;sh(`git rm -rq . && git checkout ${L[end]} -- .`);const set=(f,re,x)=>{if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(re,x))};set('sw.js',/safarnama-v\d+/,`safarnama-v${next}`);set('guard.js',/const V=\d+;/,`const V=${next};`);fs.writeFileSync('version.json',JSON.stringify({now:next,bad:[...new Set([...(J.bad||[]),now])]})+'\n');sh('git add -A');
console.log(`The files of v${to} are back, as version ${next}. Version ${now} will be cleared from phones that kept it.\nLook it over, then: git commit -m "Back to v${to}" && git push`);
