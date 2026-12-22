// Todo el trato con Firebase vive aquí. El resto de la app no conoce Firebase.
import {firebaseConfig as cfg} from './firebase-config.js';
const V='https://www.gstatic.com/firebasejs/13.5.1/';
export const hayNube=!Object.values(cfg).some(v=>!v||String(v).startsWith('PEGA'));
let A,D,db,auth,listo,desfase=0;

export const abrir=()=>listo??=(async()=>{
  const [app,a,d]=await Promise.all(['app','auth','database'].map(x=>import(`${V}firebase-${x}.js`)));
  A=a;D=d;const f=app.initializeApp(cfg);auth=a.getAuth(f);db=d.getDatabase(f);auth.languageCode='es';
  await auth.authStateReady();
  d.onValue(d.ref(db,'.info/serverTimeOffset'),s=>desfase=s.val()||0);
})().catch(e=>{listo=null;throw e});

export const ahora=()=>Date.now()+desfase;
export const yo=()=>auth?.currentUser||null;
export const animador=()=>{const u=yo();return u&&!u.isAnonymous?u:null};
export const alCambiar=f=>A.onAuthStateChanged(auth,f);
export const anonimo=async()=>yo()||(await A.signInAnonymously(auth)).user;
export const entrar=()=>A.signInWithPopup(auth,new A.GoogleAuthProvider());
export const salir=()=>A.signOut(auth);

const R=p=>D.ref(db,p);
export const lee=async p=>(await D.get(R(p))).val();
export const pon=(p,v)=>D.set(R(p),v);
export const cambia=(p,v)=>D.update(R(p),v);
export const borra=p=>D.remove(R(p));
export const agrega=(p,v)=>D.push(R(p),v).then(()=>{});
export const mira=(p,f,mal)=>D.onValue(R(p),s=>f(s.val()),mal||(()=>{}));
export const cada=(p,f)=>D.onChildAdded(R(p),s=>f(s.key,s.val()),()=>{});
export const cadaCambio=(p,f)=>D.onChildChanged(R(p),s=>f(s.key,s.val()),()=>{});
export const cadaBorrado=(p,f)=>D.onChildRemoved(R(p),s=>f(s.key),()=>{});
export const alIrse=(p,v)=>D.onDisconnect(R(p)).set(v);
export const hora=()=>D.serverTimestamp();
export const clave=()=>D.push(R('x')).key;
export const correoClave=c=>c.trim().toLowerCase().replaceAll('.',',');
