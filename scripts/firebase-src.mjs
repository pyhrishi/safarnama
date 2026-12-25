/* Safarnama's own small Firebase: only sign-in and the database, from the newer form of the library, wearing the shape the app already uses.
   Built by scripts/firebase.mjs into vendor/. No offline store of its own, because the four apps on this address still use the older version's,
   and a newer one would upgrade it under them. */
import{initializeApp}from'firebase/app';
import{initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,reauthenticateWithCredential,EmailAuthProvider}from'firebase/auth';
import{initializeFirestore,memoryLocalCache,doc,collection,getDoc,getDocs,setDoc,deleteDoc,onSnapshot,runTransaction,serverTimestamp}from'firebase/firestore';
const snap=s=>({exists:s.exists(),id:s.id,data:()=>s.data(),metadata:s.metadata}),docs=q=>({docs:q.docs.map(snap),metadata:q.metadata,size:q.size,empty:q.empty});
const D=(db,r)=>({r,id:r.id,path:r.path,collection:n=>C(db,collection(r,n)),get:()=>getDoc(r).then(snap),set:(v,o)=>o?setDoc(r,v,o):setDoc(r,v),delete:()=>deleteDoc(r),onSnapshot:(f,e)=>onSnapshot(r,s=>f(snap(s)),e)});
const C=(db,c)=>({c,id:c.id,path:c.path,doc:i=>D(db,i==null?doc(c):doc(c,i)),get:()=>getDocs(c).then(docs),onSnapshot:(f,e)=>onSnapshot(c,s=>f(docs(s)),e)});
let app=null,au=null,db=null;const apps=[];
const user=u=>u&&(u.reauthenticateWithCredential||Object.defineProperty(u,'reauthenticateWithCredential',{value:c=>reauthenticateWithCredential(u,c)}),u);
const auth=()=>{const a=au||(au=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]}));return{get currentUser(){return user(a.currentUser)},onAuthStateChanged:f=>onAuthStateChanged(a,u=>f(user(u))),signInWithEmailAndPassword:(e,p)=>signInWithEmailAndPassword(a,e,p),signOut:()=>signOut(a),sendPasswordResetEmail:e=>sendPasswordResetEmail(a,e)}};
const store=()=>{const d=db||(db=initializeFirestore(app,{localCache:memoryLocalCache()}));return{collection:n=>C(d,collection(d,n)),doc:p=>D(d,doc(d,p)),runTransaction:f=>runTransaction(d,t=>f({get:r=>t.get(r.r).then(snap),set:(r,v,o)=>{o?t.set(r.r,v,o):t.set(r.r,v)},delete:r=>{t.delete(r.r)}}))}};
const one={auth,firestore:store};
const fb={apps,initializeApp:c=>{app=initializeApp(c);apps.push(one);return one},app:()=>one,auth:Object.assign(()=>auth(),{EmailAuthProvider:{credential:(e,p)=>EmailAuthProvider.credential(e,p)}}),firestore:Object.assign(()=>store(),{FieldValue:{serverTimestamp}}),SDK:SDK_VERSION};
window.firebase=fb;
