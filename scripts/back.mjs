/* One step back to the version before this one: npm run back
   It brings the files back as they were, gives them a new version number so phones notice, and calls back the bad one. Then look, commit and push. */
import fs from'node:fs';import{execSync}from'node:child_process';const sh=c=>execSync(c,{encoding:'utf8'}).trim();
if(sh('git status --porcelain')){console.log('There are changes that are not committed. Commit or stash them first.');process.exit(1)}
const now=+/safarnama-v(\d+)/.exec(fs.readFileSync('sw.js','utf8'))[1],L=sh('git tag --list "v*" --sort=-v:refname').split('\n').map(t=>+t.slice(1)).filter(n=>n<now),to=+process.argv[2]||L[0];if(!to){console.log('No earlier version is tagged.');process.exit(1)}
const J=JSON.parse(fs.readFileSync('version.json','utf8'));sh(`git rm -rqf --cached . && git checkout v${to} -- .`);const set=(f,re,x)=>{if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(re,x))},next=now+1;set('sw.js',/safarnama-v\d+/,`safarnama-v${next}`);set('guard.js',/const V=\d+;/,`const V=${next};`);fs.writeFileSync('version.json',JSON.stringify({now:next,bad:[...new Set([...J.bad,now])]})+'\n');sh('git add -A');
console.log(`The files of v${to} are back, as version ${next}. Version ${now} will be cleared from phones that kept it.\nLook it over, then: git commit -m "Back to v${to}" && git push`);
