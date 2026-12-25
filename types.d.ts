/* The app's parts are plain scripts that hang off window. For the checker they are all "anything": what it is for is slips inside a file, such as a
   misspelt name or a value used as something it is not. */
interface Window{[k:string]:any}
interface Navigator{standalone?:boolean;connection?:any}
interface EventTarget{[k:string]:any}
interface Element{[k:string]:any}
interface Node{[k:string]:any}
declare var SAFAR:any,ATLAS:any,UI:any,SHARE:any,ADV:any,GUARD:any,MIND:any,FACTS:any,PLACE:any,TRIPS:any,VIEWS:any,SHELL:any,SAFE:any,ALBUM:any,DIARY:any,PAGE:any,FINDS:any,NEAR:any,PICK:any,PASS:any,PREFS:any,VETTED:any,LOOK:any,MAPS:any,MATE:any,ACCOUNT:any,SETTINGS:any,ASK:any,KEEP:any,firebase:any;
declare var SEAL:any,L:any,MINE:any,trustedTypes:any,RECENT:any,FIRST:any,TAKE:any,SENSE:any,MORE:any,ABROAD:any,SKYE:any,TODAY:any,LOCK:any,TONGUE:any,PAIRS:any,TEST:any;
interface Function{[k:string]:any}
interface PromiseConstructor{new<T=any>(run:(ok:(v?:any)=>void,no:(e?:any)=>void)=>void):Promise<T>}
