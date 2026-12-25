/* Builds vendor/firebase-<version>.js, the small Firebase the app uses, from the published package. npm i --no-save firebase@12.14.0, then run this. */
import{build}from'esbuild';import fs from'node:fs';
const v=JSON.parse(fs.readFileSync('node_modules/firebase/package.json','utf8')).version;
await build({entryPoints:['scripts/firebase-src.mjs'],bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'none',define:{SDK_VERSION:JSON.stringify(v)},outfile:`vendor/firebase-${v}.js`,banner:{js:`/* Firebase ${v}, Google, Apache 2.0. Built from the npm package by scripts/firebase.mjs */`}});
console.log('vendor/firebase-'+v+'.js',fs.statSync(`vendor/firebase-${v}.js`).size);
