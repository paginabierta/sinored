// Sinored: navegación, editor de guiones, sala en vivo, control remoto y tareas.
import {E,cp,rnd,ic,HC,MESA,MC,GR,SY,fmt,pic,pin,watch} from './piezas.js';
import {T,mk,conecta,uiDe,solucion} from './actividades.js';
import {ejemplos} from './ejemplos.js';
import {crearCel,valida} from './cel.js';
import * as N from './nube.js';

const $=s=>document.querySelector(s),URLB=location.origin+location.pathname;
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},pon=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sure=(b,t)=>{if(b.dataset.y)return true;const a=b.textContent;b.dataset.y=1;b.textContent=t;setTimeout(()=>{if(b.isConnected){delete b.dataset.y;b.textContent=a}},4000);return false};
const aviso=t=>{const a=$('#aviso');a.textContent=t;a.hidden=!t;clearTimeout(aviso.t);aviso.t=setTimeout(()=>a.hidden=true,6000)};
const error=e=>{console.error(e);const c=e?.code||'';if(/popup-closed|cancelled-popup/.test(c))return;aviso(/unauthorized-domain/.test(c)?'Falta autorizar esta dirección en Firebase (Authentication, Dominios autorizados).':/popup-blocked/.test(c)?'El navegador bloqueó la ventana de Google. Permítela y prueba otra vez.':/operation-not-allowed|admin-restricted/.test(c)?'Falta activar ese tipo de ingreso en Firebase (Authentication).':/PERMISSION_DENIED|permission/i.test(c+e?.message)?'Tu cuenta no tiene permiso para hacer eso.':'No se pudo. Revisa la conexión y prueba otra vez.')};
const copia=(t,b)=>navigator.clipboard.writeText(t).then(()=>{const a=b.textContent;b.textContent='Copiado';setTimeout(()=>b.textContent=a,2000)},()=>aviso('No se pudo copiar.'));
const baja=(nombre,txt,tipo)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo}));a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const qr=(txt,z=130)=>{const q=qrcode(0,'M');q.addData(txt);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg class="qr" viewBox="-2 -2 ${n+4} ${n+4}" width="${z}" height="${z}" role="img" aria-label="Código QR para entrar"><path fill="#fff" d="M-2 -2h${n+4}v${n+4}h-${n+4}z"/><path fill="#2b1020" d="${d}"/></svg>`};

/* ---------- guiones: en este equipo y, con cuenta, también en Firebase ---------- */
let es=lee('sinored_guiones',null)||ejemplos(),sync=lee('sinored_sync',{vistos:[],borrados:[]}),puede=false,dueno=false,tmr={};
const guarda=(e,toca=true)=>{if(e&&toca)e.mod=Date.now();if(!pon('sinored_guiones',es))aviso('No cupo en este equipo. Prueba con imágenes más livianas.');if(e&&puede){clearTimeout(tmr[e.id]);tmr[e.id]=setTimeout(()=>sube(e).catch(error),900)}};
const camino=(x,id)=>`${x}/${N.yo().uid}`+(id?'/'+id:'');
const sube=async e=>{await N.pon(camino('guiones',e.id),{n:e.n.slice(0,120),mod:e.mod,json:JSON.stringify(e.items)});if(!sync.vistos.includes(e.id))sync.vistos.push(e.id);pon('sinored_sync',sync)};
const borraG=e=>{es=es.filter(x=>x!==e);sync.borrados.push(e.id);pon('sinored_sync',sync);guarda();if(puede)N.borra(camino('guiones',e.id)).catch(error)};
async function sincroniza(){
  const r=await N.lee(camino('guiones'))||{};
  for(const id of [...sync.borrados]){if(r[id])await N.borra(camino('guiones',id));delete r[id]}sync.borrados=[];
  es=es.filter(e=>r[e.id]||!sync.vistos.includes(e.id));
  for(const[id,g]of Object.entries(r)){const e=es.find(x=>x.id==id);let items;try{items=JSON.parse(g.json)}catch{continue}if(!e)es.push({id,n:g.n,mod:g.mod,items});else if(g.mod>e.mod)Object.assign(e,{n:g.n,mod:g.mod,items});else if(e.mod>g.mod)await sube(e)}
  for(const e of es)if(!r[e.id])await sube(e);
  sync.vistos=es.map(e=>e.id);pon('sinored_sync',sync);guarda();
}

/* ---------- navegación ---------- */
const VS=['inicio','sala','animar','actividades','editar','conducir','mando','ritmo'];
let view='',ce=null,op=-1,add=false,back='animar',dentro=null,controla=null;
function show(v){view=v;VS.forEach(x=>$('#v-'+x).hidden=x!=v);document.body.dataset.v=v;document.querySelectorAll('[data-n]').forEach(a=>a.dataset.n==v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));if(v=='animar')lista();if(v=='editar')edit();if(v=='mando')abreMando();else controla?.();scrollTo(0,0)}
const go=v=>{show(v);if(location.hash!='#'+v)history.pushState(null,'','#'+v)};
const ruta=()=>{const h=location.hash.slice(1)||'inicio';if(h==view)return;if(h=='conducir'&&!R)return go('animar');if(!VS.includes(h)||(h=='sala'&&!dentro)||(h=='editar'&&!es.includes(ce))||(h=='ritmo'&&!ritmo.on))return go('inicio');show(h)};
addEventListener('hashchange',ruta);addEventListener('popstate',ruta);

/* ---------- inicio y participante ---------- */
let yo=lee('sinored_yo',{n:''});$('#nom').value=yo.n;
const Q=new URLSearchParams(location.search);if(Q.get('s'))$('#pin').value=Q.get('s').replace(/\D/g,'').slice(0,5);
$('#join').onsubmit=async e=>{e.preventDefault();const p=$('#pin').value.trim(),n=$('#nom').value.trim().slice(0,18),b=$('#join button');if(!n)return $('#nom').focus();yo.n=n;pon('sinored_yo',yo);
  if(!N.hayNube)return aviso('Todavía falta conectar Firebase. Mientras tanto, entra como animador y usa "Ensayar".');
  b.disabled=true;try{await entraSala(p,n)}catch(x){x.message=='no-sala'?aviso('No hay ningún encuentro abierto con ese PIN.'):error(x)}b.disabled=false};
async function entraSala(p,n){
  if(!/^\d{5}$/.test(p))throw Error('no-sala');await N.abrir();const u=await N.anonimo(),S='salas/'+p,m=await N.lee(S+'/meta');if(!m)throw Error('no-sala');
  dentro?.();const mia=`${S}/gente/${u.uid}`;await N.pon(mia,{n,on:true,t:N.hora()});N.alIrse(mia+'/on',false);
  yo.sala=p;pon('sinored_yo',yo);let vivo=true,abierta=false;
  const c=crearCel($('#cel'),{id:p+'_'+m.t,nombre:n,resp:(k,v)=>N.pon(`${S}/resp/${k}/${u.uid}`,{v:JSON.stringify(v),t:N.hora()}),texto:(k,t,q)=>N.agrega(`${S}/aportes/${k}`,{u:u.uid,t,q}),votos:(k,v)=>N.pon(`${S}/votos/${k}/${u.uid}`,JSON.stringify(v)),img:i=>N.lee(`${S}/img/${i}`)});
  const sal=t=>{if(!vivo)return;vivo=false;off.forEach(f=>f());dentro=null;delete yo.sala;pon('sinored_yo',yo);go('inicio');if(t)aviso(t)};
  const off=[N.mira(S+'/pub',v=>{if(v){abierta=true;c.pub(JSON.parse(v))}else if(abierta)sal('El encuentro terminó. ¡Gracias por venir!')},()=>sal('Se perdió el acceso a la sala.')),N.mira(`${S}/res/${u.uid}`,v=>c.res(v?JSON.parse(v):{})),
    N.mira(mia,v=>{if(v===null){if(abierta)sal('El animador te sacó de la sala. Puedes entrar otra vez con tu nombre.')}else if(v.on===false&&vivo)N.pon(mia+'/on',true).then(()=>N.alIrse(mia+'/on',false)).catch(()=>{})})];
  dentro=()=>sal('');$('#ctit').textContent=m.n;go('sala');despierta();
}
$('#csal').onclick=e=>{if(sure(e.target,'¿Seguro? Salir'))dentro?.()};
const despierta=async()=>{try{await navigator.wakeLock?.request('screen')}catch{}};document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&['sala','conducir','mando'].includes(view))despierta()});

/* ---------- animador: cuenta, encuentros, tareas, informes ---------- */
let infs=lee('sinored_informes',[]),tareas={},anims=null;
async function cuenta(u){puede=dueno=false;tareas={};anims=null;if(u&&!u.isAnonymous){try{await sincroniza();puede=true;tareas=await N.lee(camino('tareasDe'))||{};const r=await N.lee(camino('informes'))||{};for(const[id,x]of Object.entries(r))if(!infs.some(i=>i.id==id))infs.push({id,...x});infs.sort((a,b)=>b.t-a.t);pon('sinored_informes',infs)}catch(e){if(!/permission/i.test((e.code||'')+e.message))error(e)}try{anims=await N.lee('animadores')||{};dueno=true}catch{}}if(view=='animar')lista();if(view=='mando')abreMando()}
const fecha=t=>new Date(t).toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'});
function lista(){const u=N.animador(),viva=lee('sinored_vivo',null);
  const cta=!N.hayNube?'<p class="nota"><b>Falta conectar Firebase.</b> Sigue el archivo LEEME.md. Mientras tanto puedes armar guiones y ensayarlos con participantes de ejemplo.</p>'
    :!u?'<div class="nota row"><span style="flex:1 1 260px">Entra con tu cuenta de Google para abrir salas y guardar tus guiones en la nube.</span><button data-b="entrar">Entrar con Google</button></div>'
    :`<div class="nota row"><span style="flex:1 1 260px">${puede?`Entraste como ${E(u.email)}`:`La cuenta ${E(u.email)} todavía no tiene permiso de animador.`}</span>${puede?'<button class="y" data-b="mando">Usar este equipo como control</button>':''}<button class="q" data-b="salir">Cerrar sesión</button></div>`;
  $('#lista').innerHTML=cta+(viva&&!R?`<div class="nota row"><span style="flex:1 1 260px">Tienes abierto <b>${E(viva.e.n)}</b> con el PIN ${E(viva.pin)}.</span><button data-b="volver">Volver a la sala</button></div>`:R&&!R.demo?`<div class="nota row"><span style="flex:1 1 260px">El encuentro sigue en marcha.</span><button data-b="seguir">Volver a la sala</button></div>`:'')+
  `<div class="row" style="justify-content:space-between;margin-top:26px"><h2>Tus encuentros</h2><div class="row"><button data-b="new">Crear encuentro</button><label class="btn q" for="imp">Traer guion</label><input type="file" id="imp" accept=".json,application/json" class="oculto"></div></div>`+
  es.map((e,i)=>`<div class="quiz" data-i="${i}"><div><h3>${E(e.n)}</h3><span class="mute">${e.items.length} ${e.items.length==1?'actividad':'actividades'}</span></div><div class="row"><button data-b="abrir" ${e.items.length?'':'disabled'}>Abrir sala</button><button class="y" data-b="ens" ${e.items.length?'':'disabled'}>Ensayar</button><button class="q" data-b="ed">Editar</button><button class="q" data-b="mas" aria-expanded="false">Más</button><div class="row mas" hidden><button class="q" data-b="dup">Duplicar</button><button class="q" data-b="exp">Guardar copia</button>${e.items.some(a=>T[a.t].sc)?'<button class="q" data-b="tar">Dejar de tarea</button>':''}<button class="q" data-b="del">Borrar</button></div></div></div>`).join('')+
  (Object.keys(tareas).length?`<h2 style="margin-top:40px">Tareas</h2>`+Object.entries(tareas).map(([id,x])=>`<div class="quiz" data-t="${E(id)}"><div><h3>${E(x.n)}</h3><span class="mute">${fecha(x.t)}</span></div><div class="row"><button data-b="tver">Enlace y resultados</button><button class="q" data-b="tdel">Borrar</button></div><div class="det" hidden></div></div>`).join(''):'')+
  (infs.length?`<h2 style="margin-top:40px">Informes</h2>`+infs.map((x,i)=>`<div class="quiz" data-f="${i}"><div><h3>${E(x.n)}</h3><span class="mute">${fecha(x.t)}</span></div><div class="row"><button class="q" data-b="fver">Ver</button><button class="q" data-b="fcop">Copiar</button><button class="q" data-b="fdel">Borrar</button></div><pre class="det" hidden>${E(x.x)}</pre></div>`).join(''):'')+
  (dueno?`<h2 style="margin-top:40px">Animadores</h2><p class="mute">Cuentas de Google que pueden abrir salas, además de la tuya.</p>${Object.keys(anims||{}).map(k=>`<div class="quiz" data-a="${E(k)}"><b>${E(k.replaceAll(',','.'))}</b><button class="q" data-b="adel">Quitar</button></div>`).join('')}<form id="afo" class="row" style="margin-top:14px"><input id="acor" type="email" placeholder="correo@gmail.com" aria-label="Correo del animador" style="flex:1 1 220px;width:auto" required><button>Agregar</button></form>`:'')}
$('#lista').onsubmit=async e=>{e.preventDefault();const k=N.correoClave($('#acor').value);if(!k)return;try{await N.pon('animadores/'+k,true);anims[k]=true;lista()}catch(x){error(x)}};
$('#lista').onchange=async e=>{if(e.target.id!='imp')return;try{const j=JSON.parse(await e.target.files[0].text()),g=limpia(j);es.push(g);guarda(g);lista();aviso('Guion agregado.')}catch{aviso('Ese archivo no es un guion de Sinored.')}};
// Un guion que viene de otra persona se revisa campo por campo antes de usarlo.
const limpia=j=>{const tx=x=>String(x??'').slice(0,4000),nu=(x,d)=>Number.isFinite(+x)?+x:d;const items=j.items.filter(a=>Object.hasOwn(T,a?.t)).map(a=>{const d=T[a.t].def,o={t:a.t};for(const k of new Set([...Object.keys(d),'n']))if(a[k]!=null||d[k]!=null){const v=a[k]??d[k],x=d[k]??'';o[k]=k=='X'||k=='c'&&Array.isArray(x)?[].concat(v).map(z=>nu(z,0)):k=='P'?v.map(p=>[tx(p[0]),tx(p[1])]):Array.isArray(x)?v.map(tx):typeof x=='number'?nu(v,x):typeof x=='boolean'?!!v:tx(v)}if(typeof a.img=='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a.img)){o.img=a.img}return o});return{id:nid(),n:tx(j.n).slice(0,120)||'Guion',items}};
$('#lista').onclick=async ev=>{const b=ev.target.closest('[data-b]');if(!b)return;const k=b.dataset.b,c=b.closest('.quiz'),e=es[c?.dataset.i],f=infs[c?.dataset.f],t=c?.dataset.t;try{switch(k){
  case'entrar':await N.abrir();return void await N.entrar();
  case'salir':if(R&&!R.demo)return aviso('Primero cierra la sala que tienes abierta.');return void await N.salir();
  case'mando':return go('mando');case'seguir':return go('conducir');case'volver':return void await retoma();
  case'new':ce={id:nid(),n:'Encuentro nuevo',items:[]};es.push(ce);op=-1;add=true;guarda(ce);return go('editar');
  case'ed':ce=e;op=-1;add=false;return go('editar');
  case'ens':return ensaya(e,'animar');
  case'abrir':if(!N.hayNube)return aviso('Falta conectar Firebase. Mientras tanto usa "Ensayar".');if(!N.animador())return aviso('Primero entra con tu cuenta de Google, arriba.');if(!puede)return aviso('Tu cuenta todavía no tiene permiso de animador.');if(R&&!R.demo||lee('sinored_vivo',null))return aviso('Ya tienes una sala abierta. Vuelve a ella y ciérrala primero.');b.disabled=true;return void await abreSala(e).finally(()=>b.disabled=false);
  case'mas':{const m=c.querySelector('.mas');m.hidden=!m.hidden;b.setAttribute('aria-expanded',!m.hidden);return}
  case'dup':{const n={...cp(e),id:nid(),n:e.n+' (copia)'};es.splice(es.indexOf(e)+1,0,n);guarda(n);break}
  case'exp':return baja(e.n.replace(/[^\p{L}\d ]/gu,'').trim().replace(/ +/g,'-')+'.json',JSON.stringify({n:e.n,items:e.items}),'application/json');
  case'del':if(!sure(b,'¿Seguro? Borrar'))return;borraG(e);break;
  case'tar':{const it=e.items.filter(a=>T[a.t].sc);if(!N.hayNube||!puede)return empiezaRitmo({n:e.n,items:it},null);const id=nid();await N.pon('tareas/'+id,{dueno:N.yo().uid,n:e.n,json:JSON.stringify(it)});tareas[id]={n:e.n,t:Date.now()};await N.pon(camino('tareasDe',id),tareas[id]);lista();const d=$(`[data-t="${id}"]`);d.scrollIntoView({block:'center'});return void d.querySelector('[data-b=tver]').click()}
  case'tver':{const d=c.querySelector('.det');if(!d.hidden){d.hidden=true;return}const r=Object.values(await N.lee(`tareas/${t}/hechas`)||{}).sort((x,y)=>y.p-x.p),l=URLB+'?t='+t;d.hidden=false;d.innerHTML=`<div class="row" style="align-items:start">${qr(l,150)}<div style="flex:1 1 220px"><p style="overflow-wrap:anywhere">${E(l)}</p><button class="q" data-b="tcop" data-l="${E(l)}" style="margin-top:10px">Copiar enlace</button></div></div><h3 style="margin:16px 0 8px">${r.length?r.length+(r.length==1?' persona la hizo':' personas la hicieron'):'Nadie la ha hecho todavía'}</h3>${r.map(x=>`<p>${E(x.n)}: ${E(x.p)} de 100</p>`).join('')}`;return}
  case'tcop':return void copia(b.dataset.l,b);
  case'tdel':if(!sure(b,'¿Seguro? Borrar'))return;await N.borra('tareas/'+t);await N.borra(camino('tareasDe',t));delete tareas[t];break;
  case'fver':{const d=c.querySelector('.det');d.hidden=!d.hidden;return}case'fcop':return void copia(f.x,b);
  case'fdel':if(!sure(b,'¿Seguro? Borrar'))return;infs=infs.filter(x=>x!==f);pon('sinored_informes',infs);if(puede)await N.borra(camino('informes',f.id));break;
  case'adel':if(!sure(b,'¿Seguro? Quitar'))return;await N.borra('animadores/'+c.dataset.a);delete anims[c.dataset.a];break;
}lista()}catch(x){error(x)}};

const cat=()=>Object.entries(GR).map(([g,v])=>`<div class="gr" style="--c:${v[2]};--t:${v[3]}"><div>${ic(v[1])}<h3 style="font-size:26px">${v[0]}</h3></div><div class="cat">${Object.entries(T).filter(x=>x[1].g==g).map(([k,t])=>`<button data-t="${k}"><b>${t.n}</b>${t.d}</button>`).join('')}</div></div>`).join('');
$('#acts').innerHTML=cat();$('#acts').onclick=e=>{const b=e.target.closest('[data-t]');if(b)ensaya({n:T[b.dataset.t].n,items:[mk(b.dataset.t)]},'actividades',1)};

/* ---------- editor de guiones ---------- */
const fld=(a,[k,l,t],i)=>{const id=`f-${i}-${k}`,at=`id="${id}" data-k="${k}" data-ty="${t}"`,w=h=>`<div><label for="${id}">${l}</label>${h}</div>`;
if(t=='t')return w(`<input ${at} value="${E(a[k])}">`);if(t=='n')return w(`<input type="number" ${at} value="${E(a[k])}" style="max-width:160px;display:block">`);if(t=='a')return w(`<textarea rows="3" ${at}>${E(a[k])}</textarea>`);if(t=='L')return w(`<textarea rows="${Math.min(10,Math.max(4,a.L.length+1))}" ${at}>${E(a.L.join('\n'))}</textarea>`);if(t=='X')return w(`<input ${at} value="${E(a.X.join(', '))}">`);if(t=='P')return w(`<textarea rows="${Math.min(12,a.P.length+2)}" ${at}>${E(a.P.map(p=>p.join(' = ')).join('\n'))}</textarea>`);
if(t=='b')return`<label class="row"><input type="checkbox" ${at} ${a.b?'checked':''}>${l}</label>`;
if(t=='o')return`<div class="stack2" style="gap:8px"><b>${l}</b>${[0,1,2,3].map(j=>`<div class="op"><input type="checkbox" data-ty="oc" data-j="${j}" id="${id}c${j}" ${a.c.includes(j)?'checked':''} aria-label="Correcta: ${SY[j][3]}">${ic(SY[j][0],`color:${['#c97f12','#2b7fb3','#7d4aa5','#2f7a4c'][j]};--cut:#fff`)}<input data-ty="oo" data-j="${j}" id="${id}o${j}" value="${E(a.o[j])}" placeholder="Respuesta" aria-label="Respuesta ${SY[j][3]}"></div>`).join('')}</div>`;
return`<div class="stack2" style="gap:8px"><b>${l}</b>${a.img||!T[a.t].noimg?`<div style="max-width:420px">${pic(a,1,t=='p'?pin([a.x,a.y],'g'):'',t=='p'?'data-setp':'')}</div>`:''}<label for="${id}">Subir una imagen propia</label><input type="file" accept="image/*" id="${id}" data-ty="file">${a.img?'<div><button class="q sm" data-b="noimg">Quitar la imagen</button></div>':''}</div>`};
function edit(){const e=ce;if(!e)return go('animar');$('#ed').innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:16px"><h2>Guion del encuentro</h2><div class="row"><button class="y" data-b="run" ${e.items.length?'':'disabled'}>Ensayar</button><button class="q" data-b="fin">Volver</button></div></div><label for="en">Nombre</label><input id="en" value="${E(e.n)}" style="margin-bottom:20px">`+e.items.map((a,i)=>`<div class="it" data-i="${i}"><div class="row"><div class="row" style="flex:1 1 230px;flex-wrap:nowrap"><i class="dot" style="background:${GR[T[a.t].g][2]}"></i><div><span class="mute" style="font-size:14px">${i+1}. ${T[a.t].n}</span><h3>${E(a.q||'Sin título')}</h3></div></div><div class="row" style="gap:6px"><button class="q sm" data-b="up" ${i?'':'disabled'} aria-label="Subir">↑</button><button class="q sm" data-b="dn" ${i<e.items.length-1?'':'disabled'} aria-label="Bajar">↓</button><button class="q sm" data-b="op">${op==i?'Cerrar':'Editar'}</button><button class="q sm" data-b="try">Probar</button></div></div>${op==i?`<div class="flds">${T[a.t].f.map(f=>fld(a,f,i)).join('')}<div class="row"><button class="q sm" data-b="dup">Duplicar</button><button class="q sm" data-b="del">Quitar del guion</button></div></div>`:''}</div>`).join('')+(add?`<h3 style="margin-top:24px">¿Qué agregas?</h3>${cat()}`:`<button class="y" data-b="add">Agregar actividad</button>`)}
$('#ed').onclick=ev=>{const e=ce,t=ev.target.closest('[data-t]');if(t){e.items.push(mk(t.dataset.t));add=false;op=e.items.length-1;guarda(e);edit();$('#ed').querySelector(`[data-i="${op}"]`).scrollIntoView({block:'center'});return}
const sp=ev.target.closest('[data-setp]'),I=ev.target.closest('.it'),i=I?+I.dataset.i:-1;if(sp){const r=sp.getBoundingClientRect(),a=e.items[i];a.x=(ev.clientX-r.left)/r.width*100;a.y=(ev.clientY-r.top)/r.height*100;guarda(e);return edit()}
const b=ev.target.closest('[data-b]');if(!b)return;const L=e.items,k=b.dataset.b;if(k=='run')return ensaya(e,'editar');if(k=='fin')return go('animar');if(k=='try')return ensaya({n:e.n,items:[L[i]]},'editar',1);if(k=='add')add=true;if(k=='op')op=op==i?-1:i;if(k=='up'||k=='dn'){const j=k=='up'?i-1:i+1;[L[i],L[j]]=[L[j],L[i]];if(op==i)op=j;else if(op==j)op=i}if(k=='dup'){L.splice(i+1,0,cp(L[i]));op=i+1}if(k=='del'){if(!sure(b,'¿Seguro? Quitar'))return;L.splice(i,1);op=-1}if(k=='noimg')delete L[i].img;guarda(e);edit()};
$('#ed').oninput=ev=>{const e=ce,t=ev.target,I=t.closest('.it');if(t.id=='en'){e.n=t.value;return guarda(e)}if(!I)return;const a=e.items[+I.dataset.i],k=t.dataset.k,j=+t.dataset.j;switch(t.dataset.ty){case't':case'a':a[k]=t.value;break;case'n':if(t.value!=='')a[k]=+t.value;break;case'b':a.b=t.checked;break;case'L':a.L=t.value.split('\n').map(x=>x.trim()).filter(Boolean);break;case'X':a.X=t.value.split(',').map(x=>+x||0);break;case'P':a.P=t.value.split('\n').filter(x=>x.includes('=')).map(x=>{const[p,...r]=x.split('=');return[p.trim(),r.join('=').trim()]});break;case'oo':a.o[j]=t.value;break;case'oc':a.c=a.c.filter(x=>x!=j);if(t.checked)a.c.push(j);a.c.sort();break;case'file':{const f=t.files[0];if(!f)return;const u=URL.createObjectURL(f),m=new Image;m.onload=()=>{const z=Math.min(1,900/m.width),c=document.createElement('canvas');c.width=m.width*z;c.height=m.height*z;c.getContext('2d').drawImage(m,0,0,c.width,c.height);a.img=c.toDataURL('image/jpeg',.78);URL.revokeObjectURL(u);edit();guarda(e)};m.onerror=()=>{aviso('No se pudo leer esa imagen.')};m.src=u;return}}if(k=='q')I.querySelector('h3').textContent=t.value||'Sin título';guarda(e)};


/* ---------- la sala: el motor corre en el equipo que proyecta ---------- */
// R es la sala abierta: e guion, i paso actual, st estado de cada paso, ps participantes.
let R=null,tm=0,oyen=[],oyenK=[],ult={},cd=null;
const A=()=>R.e.items[R.i],cur=()=>R?.st[R.i],fin=()=>R.i>=R.e.items.length,act=()=>R.i>=0&&!fin(),llaveDe=()=>act()?(A().t=='carrera'?`${R.i}-${cur().i}`:String(R.i)):null;
const nueva=(e,x)=>({e:cp(e),i:-1,st:{},anon:true,rev:false,slow:false,teams:false,ps:[],...x});
const arranca=()=>{conecta({R,cur,drawS,table});ult={};$('#ltit').textContent=R.e.n;$('#lado').hidden=!R.demo;$('.live').classList.toggle('sola',!R.demo);$('#salir').textContent=R.demo?'Salir del ensayo':'Ir a mis encuentros'};
const persona=(i,n,x={})=>{let m=n,k=2;while(R.ps.some(p=>p.i!=i&&p.n==m))m=n+' '+k++;return{i,n:m,s:0,c:HC[R.ps.length%5],m:R.ps.length%3,on:true,...x}};

function ensaya(e,bk,solo){
  if(R&&!R.demo)return aviso('Tienes una sala abierta. Ciérrala antes de ensayar.');
  back=bk;R=nueva(e,{demo:true,solo:!!solo,pin:'12345'});
  R.falta=['P. Mauricio','P. Elkin','Hna. Inés','P. Reinaldo','P. Wilmer','P. Libardo','Diác. Nelson','P. Fabio','P. Óscar'];
  R.ps.push(persona('yo',yo.n||'Tú',{me:1}));
  const suma=n=>R.ps.push(persona('d'+R.ps.length,n,{k:.5+Math.random()*.4}));if(solo)R.falta.splice(0).forEach(suma);R.suma=suma;
  cd=crearCel($('#ph'),{nombre:R.ps[0].n,resp:async(k,v)=>llega(k,'yo',v,Date.now()),texto:async(k,t,q)=>aporta(k,nid(),'yo',t,q),votos:async(k,v)=>vota(k,'yo',v),img:async i=>R.e.items[i].img});
  arranca();if(solo)goto(0);else draw();go('conducir');late();
}
async function abreSala(e){
  await N.abrir();const u=N.yo();let pin;
  for(let i=0;;i++){pin=String(10000+rnd(90000));try{await N.pon('salas/'+pin,{meta:{dueno:u.uid,n:e.n.slice(0,120),t:N.hora()}});break}catch(x){if(i>5)throw x}}
  R=nueva(e,{pin,s0:0});back='animar';await N.pon(camino('activa'),pin);cd=null;arranca();escuchaSala();draw();go('conducir');late();despierta();
}
async function retoma(){
  const v=lee('sinored_vivo',null);if(!v)return;await N.abrir();if(!N.animador())return aviso('Primero entra con tu cuenta de Google.');
  const m=await N.lee(`salas/${v.pin}/meta`);if(!m||m.dueno!=N.yo().uid){localStorage.removeItem('sinored_vivo');lista();return aviso('Esa sala ya se cerró.')}
  R=v;back='animar';cd=null;arranca();escuchaSala();draw();go('conducir');late();despierta();
}
function escuchaSala(){
  const S='salas/'+R.pin,entra=(id,g)=>{if(!g?.n)return;const n=String(g.n).slice(0,18),p=R.ps.find(p=>p.i==id);if(p){p.on=g.on!==false;if(!p.n.startsWith(n))p.n=persona(id,n).n}else R.ps.push(persona(id,n));R.i<0?drawS():count();drawC()};
  oyen=[N.cada(S+'/gente',entra),N.cadaCambio(S+'/gente',entra),N.cadaBorrado(S+'/gente',id=>{const p=R.ps.find(p=>p.i==id);if(p)p.on=false;if(R.i<0)drawS();count()}),
    N.mira('.info/connected',v=>{$('#red').hidden=!!v})];
  N.borra(S+'/mando').catch(()=>{}).then(()=>{if(R&&!R.demo)oyen.push(N.cada(S+'/mando',(id,o)=>{N.borra(`${S}/mando/${id}`).catch(()=>{});try{orden(JSON.parse(o))}catch(x){console.error(x)}}))});
}
// Escucha solo las respuestas del paso que está en pantalla.
function escuchaPaso(k){
  if(R.demo||oyenK.k===k)return;oyenK.forEach(f=>f());oyenK=[];oyenK.k=k;if(k==null)return;const S='salas/'+R.pin,J=(v,f)=>{try{f(JSON.parse(v))}catch{}};
  const resp=(u,x)=>x&&J(x.v,v=>llega(k,u,v,x.t)),voto=(u,x)=>J(x,v=>vota(k,u,v));
  if(T[A().t].m||T[A().t].form)oyenK.push(N.cada(`${S}/aportes/${k}`,(id,x)=>aporta(k,id,x.u,x.t,x.q)));else oyenK.push(N.cada(`${S}/resp/${k}`,resp),N.cadaCambio(`${S}/resp/${k}`,resp));
  if(T[A().t].vt||A().t=='lluvia')oyenK.push(N.cada(`${S}/votos/${k}`,voto),N.cadaCambio(`${S}/votos/${k}`,voto));
}

/* lo que llega de los celulares */
function llega(k,u,v,t){
  if(!R||k!==llaveDe())return;const a=A(),st=cur(),x=T[a.t];if(st.r||!R.ps.some(p=>p.i==u))return;v=valida(uiDe(a,st),v);if(v===undefined)return;
  if(a.t=='carrera'){st.cr[u]=v}else{st.ans[u]=x.fix?x.fix(v,st):v;(st.tt??={})[u]=Math.max(0,(t||st.t0)-st.t0)}
  if(!x.sc)drawS();count();if(cd)cd.pinta();recuerda();
}
function aporta(k,id,u,t,q){
  if(!R||k!==llaveDe())return;const a=A(),st=cur(),x=T[a.t],p=R.ps.find(p=>p.i==u);t=String(t??'').trim().slice(0,x.mx||140);
  if(!p||!t||(st.ids??={})[id])return;st.ids[id]=1;
  if(x.form){if(x.form(a,st,t)){st.quien=p.n;draw()}return}
  if(!x.m||(a.t=='lluvia'&&st.g))return;const o={id,n:p.n,t,q:Number.isInteger(q)?Math.max(0,Math.min(3,q)):0};if(x.vt)o.v=0;(R.rev?st.wait:st.list).push(o);
  if(R.rev)drawC();else drawS();emite();recuerda();
}
function vota(k,u,v){if(!R||k!==llaveDe()||!Array.isArray(v))return;const st=cur(),max=A().t=='lluvia'?3:99;if(A().t=='lluvia'&&st.g!=1)return;(st.vt??={})[u]=v.filter(x=>typeof x=='string').slice(0,max);drawS();recuerda()}
const votos=st=>{if(st.vt||T[A().t].vt||st.g>0)st.list.forEach(x=>x.v=(x.b||0)+Object.values(st.vt||{}).filter(v=>v.includes(x.id)).length)};

function goto(i){
  R.i=Math.max(-1,Math.min(R.e.items.length,i));
  if(act()&&!R.st[R.i]){const a=A(),t=T[a.t],st=R.st[R.i]={t0:R.demo?Date.now():N.ahora(),ans:{},list:[],wait:[],hi:null,op:1};
    if(R.demo){const d=t.sc?(R.slow?9:a.s||20)*1000:9000;st.at={};R.ps.forEach(p=>st.at[p.i]=1200+Math.random()*d*(t.sc?.65:.8))}
    t.init?.(a,st);if(!R.demo&&a.img)N.pon(`salas/${R.pin}/img/${R.i}`,a.img).catch(error)}
  draw();
}
function table(){const o=(a,b)=>b.s-a.s;if(!R.teams)return[...R.ps].sort(o);return MESA.map((n,m)=>{const g=R.ps.filter(p=>p.m==m);return{n,mesa:m,c:MC[m],me:g.some(p=>p.me),s:g.reduce((t,p)=>t+p.s,0)/(g.length||1)}}).sort(o)}
function reveal(){
  const a=A(),t=T[a.t],st=cur(),d=(a.s||20)*1000;if(st.r)return;st.r=1;st.hit=0;st.pt={};
  R.ps.forEach(p=>{const v=st.ans[p.i],o=v==null?null:t.ok(a,v);if(o>.99)st.hit++;const g=Math.round((o||0)*(R.slow?1000:500+500*Math.max(0,1-Math.min(st.tt?.[p.i]??d,d)/d)));p.s+=g;st.pt[p.i]=[o,g]});st.tot=R.ps.length;draw();
}

/* lo que sale hacia los celulares */
let tEm=0;
function emite(){clearTimeout(tEm);tEm=setTimeout(emiteYa,R?.demo?0:120)}
function emiteYa(){
  if(!R)return;const k=llaveDe(),a=act()?A():null,t=a&&T[a.t],st=a&&cur();
  const pub=R.i<0?{f:'sala',k:'s'}:fin()?{f:'fin',k:'f'}:{f:'act',i:R.i,k,sc:!!t.sc,r:!!st.r,q:t.g=='d'?'':a.q,op:!!st.op,ui:uiDe(a,st)};
  const abierta=a&&!st.r&&st.op?k:null;escuchaPaso(k);
  const pos=table(),res={};if(!a||t.sc||['tabla','grupos','carrera'].includes(a.t))R.ps.forEach(p=>{const i=pos.findIndex(x=>R.teams?x.mesa==p.m:x===p),z={s:p.s,pos:i+1};if(R.teams||a?.t=='carrera')z.eq=MESA[p.m];if(st?.pt?.[p.i]&&st.r){z.k=k;[z.o,z.g]=st.pt[p.i]}if(a?.t=='grupos'){const j=st.l.indexOf(p.n);if(j>=0)z.gr=j%Math.max(1,Math.min(12,a.k||1))+1}res[p.i]=JSON.stringify(z)});
  if(cd){if(res.yo)cd.res(JSON.parse(res.yo));return cd.pub(pub)}
  const up={},pone=(c,v)=>{const s=JSON.stringify(v);if(ult[c]!==s){up[c]=v;ult[c]=s}};
  pone('pub',JSON.stringify(pub));pone('abierta',abierta);pone('cambia',!t?.sc);for(const[u,v]of Object.entries(res))pone('res/'+u,v);pone('ctl',JSON.stringify(ctlD()));
  if(Object.keys(up).length)N.cambia('salas/'+R.pin,up).catch(e=>{ult={};error(e)});
}
let tRe=0;const recuerda=()=>{if(R.demo)return;clearTimeout(tRe);tRe=setTimeout(()=>{if(R&&!R.demo)pon('sinored_vivo',R)},400)};

function count(){if(!act())return;const st=cur(),t=T[A().t],c=$('#cnt');if(!c)return;const con=R.ps.filter(p=>p.on).length;if(A().t=='carrera')return void(c.textContent=st.cr&&!st.r2?`${Object.keys(st.cr).length} de ${con} respondieron`:'');const n=t.form?0:t.m?st.list.length:Object.keys(st.ans).length;c.textContent=t.form?'':t.m?(n==1?'1 aporte':n+' aportes'):t.bot||t.sc?`${n} de ${Math.max(n,con)} respondieron`:''}
const stop=()=>{clearInterval(tm);tm=0};
function late(){stop();tm=setInterval(()=>{
  if(!R)return stop();if(R.demo&&view!='conducir')return;
  if(R.demo&&R.i<0){if(R.falta.length){R.suma(R.falta.shift());drawS();drawC()}return}if(!act())return;
  const a=A(),t=T[a.t],st=cur(),el=(R.demo?Date.now():N.ahora())-st.t0;
  if(a.t=='tiempo'){const x=$('#tmr');if(x)x.textContent=T.tiempo.tx(st);return}
  if(R.demo&&st.op&&!st.r)ejemplo(a,t,st,el);
  if(t.sc&&!st.r){const d=(a.s||20)*1000,b=$('#tb');if(b)b.style.width=Math.max(0,100-el/d*100)+'%';document.querySelectorAll('#scr [data-ci]').forEach(c=>c.style.opacity=+c.dataset.ci<Math.min(1,el/d*1.15)*24?0:1);
    const con=R.ps.filter(p=>p.on);if((con.length&&con.every(p=>st.ans[p.i]!=null))||(!R.slow&&el>=d+(R.demo?0:700)))reveal()}
},300)}
// Participantes inventados del ensayo.
function ejemplo(a,t,st,el){let ch=0;st.dn??={};R.ps.forEach(p=>{if(p.me||st.dn[p.i]||el<st.at[p.i])return;
  if(t.m&&!t.form){if(st.g)return;st.dn[p.i]=1;const j=+p.i.slice(1)-1;if(j<t.ex.length){const o={id:nid(),n:p.n,t:a.q!=t.def.q?`Respuesta de ejemplo ${j+1}`:t.ex[j],q:j%4};if(t.vt||a.t=='lluvia'){o.b=rnd(5);o.v=o.b}(R.rev?st.wait:st.list).push(o);ch=1}}
  else if(t.sc||t.bot){st.dn[p.i]=1;(st.tt??={})[p.i]=el;st.ans[p.i]=t.sc?(Math.random()<p.k?t.good(a):t.bad(a)):t.bot(a);ch=1}
  else if(a.t=='carrera'&&!st.r2){const ok=st.o[st.i]?.indexOf(T.carrera.cr(a,st));if(ok>=0&&st.cr[p.i]==null){st.cr[p.i]=Math.random()<p.k?ok:(ok+1)%st.o[st.i].length;ch=1}}});
  if(ch){if(!t.sc)drawS();count();if(t.m){if(R.rev)drawC();emite()}}}

/* dibujo de la pantalla */
const seat=p=>`<button class="seat ${p.on?'':'fuera'}" data-q="${E(p.i)}" title="Toca dos veces para sacar">${ic('hat','color:'+p.c)}${E(p.n)}</button>`;
const sumOf=i=>{const a=R.e.items[i],t=T[a.t],st=R.st[i];if(!st||(t.bot&&!Object.keys(st.ans).length))return null;if(t.sc)return st.r?[`${st.hit} de ${st.tot} acertaron del todo`]:null;if(t.sum)return t.sum(a,st);if(t.m)return[...st.list].sort((x,y)=>(y.v||0)-(x.v||0)).map(x=>x.t+(x.v!=null?` (${x.v})`:''));return null};
const inf=()=>R.e.items.map((a,i)=>[a.q,sumOf(i)]).filter(x=>x[1]?.length);
const informe=()=>R.e.n+'\n'+fecha(Date.now())+`, ${R.ps.length} participantes\n\n`+inf().map(x=>x[0]+'\n'+x[1].map(y=>'- '+y).join('\n')).join('\n\n')+(R.ps.some(p=>p.s)?'\n\nPuntajes\n'+table().map((p,i)=>`${i+1}. ${p.n}: ${fmt(p.s)}`).join('\n'):'');
function drawS(){
  let h;if(R.i<0){const g=R.ps.filter(p=>p.on||R.demo),l=URLB+'?s='+R.pin;
    h=`<div class="seats">${g.filter((_,i)=>i%2).map(seat).join('')}</div><div class="cloth"><div class="row marca">${ic('logo','width:56px;height:56px')}<span>Sinored</span></div><b>${E(R.e.n)}</b><div class="row" style="justify-content:center;gap:10px 30px"><div class="big">${R.pin}</div>${qr(l,150)}</div><p style="overflow-wrap:anywhere">Apunta la cámara al código, o entra a <b>${E((location.host+location.pathname).replace(/\/(index\.html)?$/,''))}</b> y escribe el PIN</p></div><div class="seats">${g.filter((_,i)=>!(i%2)).map(seat).join('')}</div><b>${g.length} en la mesa</b>`}
  else if(fin()){const t=table(),sc=t.some(p=>p.s),d=[t[1],t[0],t[2]].filter(Boolean),r=inf();
    h=`<h2 style="text-align:center">${sc?'A la cabecera de la mesa':'Gracias por venir'}</h2>${sc?`<div class="head">${d.map(p=>`<div>${ic('hat','color:'+p.c)}<span class="big" style="font-size:21px">${E(p.n)}</span><br>${fmt(p.s)}</div>`).join('')}</div>`:''}<h3>Lo que dejó el encuentro</h3>${r.map(x=>`<div class="cloth" style="text-align:left;box-shadow:none"><b>${E(x[0])}</b><br>${x[1].slice(0,6).map(E).join('<br>')}${x[1].length>6?`<br>y ${x[1].length-6} más`:''}</div>`).join('')||'<p>Todavía no hay respuestas.</p>'}`}
  else{const a=A(),t=T[a.t],st=cur(),el=(R.demo?Date.now():N.ahora())-st.t0;votos(st);
    h=`<div class="top"><span>${t.n}</span><span id="cnt"></span></div><h2>${E(a.q).replace(/_{2,}/g,st.r&&a.L?`<u>${E(a.L[0])}</u>`:'<u>&emsp;&emsp;&emsp;&emsp;</u>')}</h2>${t.s(a,st)}${st.quien?`<h3>¡Lo sacó ${E(st.quien)}!</h3>`:''}`+(t.sc?st.r?`<p>${E(a.n||'')} <b>${st.hit} de ${st.tot} acertaron.</b></p>`:R.slow?'':`<div class="time"><i id="tb" style="width:${Math.max(0,Math.min(100,100-el/((a.s||20)*10)))}%"></i></div>`:'')}
  $('#scr').innerHTML=h;count();
}

/* tu control: el mismo panel sirve aquí y en tu celular */
function ctlD(){const L=R.e.items,f=fin(),on=act(),a=on&&A(),t=on&&T[a.t],st=on&&cur();return{i:R.i,fin:f,n:R.e.n,pin:R.pin,cuantos:R.ps.filter(p=>p.on).length,demo:!!R.demo,q:on?`${t.n}: ${a.q||''}`:f?'Fin del encuentro':'Sala de espera',
  main:f?null:t?.sc&&!st.r?'Cerrar y mostrar respuesta':R.i<0?'Empezar':R.i+1<L.length?'Siguiente: '+T[L[R.i+1].t].n:'Terminar y ver informe',x:on&&t.ctl?t.ctl(a,st):[],m:!!(on&&t.m&&!t.form),lista:!!(on&&t.sk&&t.m),apor:on&&t.m&&!t.form&&!st.g?st.list.slice(-40).map(x=>[x.id,x.t,x.id===st.hi]):[],
  anon:R.anon,rev:R.rev,slow:R.slow,teams:R.teams,op:on?st.op:1,wait:on?st.wait.slice(0,40).map(x=>[x.id,x.t]):[],pasos:R.solo?[]:L.map(x=>T[x.t].n)}}
const ctlH=(d,lejos)=>`<div class="row" style="justify-content:space-between"><h3>${lejos?E(d.q):'Tu control'}</h3><span class="mute">${d.cuantos} conectados</span></div><div class="row"><button class="q" data-c="pv" ${d.i<0?'disabled':''}>Atrás</button>${d.fin?(d.demo?'<button data-c="cop">Copiar informe</button>':'<button data-c="cierra">Guardar informe y cerrar sala</button>'):`<button class="prin" data-c="nx">${E(d.main)}</button>`}${d.x.map(x=>`<button class="y" data-x="${E(x[0])}">${E(x[1])}</button>`).join('')}</div>
${d.i<0?`<div class="row" style="gap:12px 24px"><label class="row"><input type="checkbox" data-v="slow" ${d.slow?'checked':''}>Sin prisa: sin reloj, cuenta solo acertar</label><label class="row"><input type="checkbox" data-v="teams" ${d.teams?'checked':''}>Puntajes por mesas</label></div>`:''}
${d.m?`<div class="row" style="gap:12px 24px"><label class="row"><input type="checkbox" data-v="anon" ${d.anon?'checked':''}>Sin mostrar nombres</label><label class="row"><input type="checkbox" data-v="rev" ${d.rev?'checked':''}>Revisar antes de mostrar</label><button class="q" data-c="op">${d.op?'Cerrar respuestas':'Abrir respuestas'}</button></div>${d.wait.map(x=>`<div class="quiz"><span class="tx">${E(x[1])}</span><div class="row"><button data-ok="${E(x[0])}">Mostrar</button><button class="q" data-no="${E(x[0])}">Descartar</button></div></div>`).join('')}`:''}
${lejos&&d.apor.length?`<h3>En la pantalla</h3>${d.apor.map(x=>`<div class="quiz"><span class="tx">${E(x[1])}</span><div class="row">${d.lista?`<button class="q" data-hi="${E(x[0])}">${x[2]?'Quitar de grande':'Poner en grande'}</button>`:''}<button class="q" data-qt="${E(x[0])}">Quitar</button></div></div>`).join('')}`:''}
${d.pasos.length?`<div class="steps">${d.pasos.map((x,i)=>`<button class="${i==d.i?'on':''}" data-go="${i}">${i+1}. ${E(x)}</button>`).join('')}</div>`:''}`;
const centra=el=>{const o=el.querySelector('.steps .on');if(o)o.parentNode.scrollLeft=o.offsetLeft-60};
const drawC=()=>{const c=$('#ctl');c.innerHTML=ctlH(ctlD());centra(c)};
const draw=()=>{drawS();drawC();emite();recuerda()};
// Convierte un toque del panel en una orden; la orden viaja igual desde aquí o desde el celular.
const aOrden=e=>{const c=e.target;if(e.type=='change')return c.dataset.v?{v:c.dataset.v,on:c.checked}:null;const b=c.closest('button');if(!b||b.disabled)return;const d=b.dataset;for(const k of['go','ok','no','hi','qt','x','c'])if(d[k]!=null)return{[k]:d[k]}};
function orden(o){
  if(!R||!o)return;const on=act(),st=on?cur():null;
  if(o.v){if(!['slow','teams','anon','rev'].includes(o.v))return;R[o.v]=!!o.on;if(o.v=='rev'&&!R.rev&&st)st.list.push(...st.wait.splice(0));return draw()}
  if(o.go!=null)return goto(+o.go||0);
  if(o.ok!=null||o.no!=null){const i=st?.wait.findIndex(x=>x.id===(o.ok??o.no));if(i>=0){const[x]=st.wait.splice(i,1);if(o.ok!=null)st.list.push(x)}return draw()}
  if(o.hi!=null&&st){st.hi=st.hi===o.hi?null:o.hi;return draw()}if(o.qt!=null&&st){st.list=st.list.filter(x=>x.id!==o.qt);return draw()}
  if(o.x!=null){const t=on&&T[A().t];if(!t?.ctl?.(A(),st).some(x=>x[0]===o.x))return;st.quien='';if(o.x=='g'&&R.demo&&!st.g)st.list.forEach(x=>x.b=1+rnd(6));if(!t.act(o.x,A(),st))draw();else{drawC();emite()}return}
  switch(o.c){case'pv':return goto(R.i-1);case'nx':if(on&&T[A().t].sc&&!st.r)return reveal();return fin()?null:goto(R.i+1);case'op':if(st){st.op=st.op?0:1;draw()}return;case'cierra':return void cierra()}
}
async function cierra(){
  const x={n:R.e.n,t:Date.now(),x:informe()},id=nid(),pin=R.pin;infs.unshift({id,...x});pon('sinored_informes',infs);
  try{await N.pon(camino('informes',id),x)}catch(e){error(e)}
  try{await N.borra('salas/'+pin);await N.borra(camino('activa'))}catch(e){return error(e)}
  apaga();localStorage.removeItem('sinored_vivo');go('animar');aviso('Sala cerrada. El informe quedó guardado abajo.');
}
function apaga(){stop();clearTimeout(tEm);clearTimeout(tRe);[...oyen,...oyenK].forEach(f=>f());oyen=[];oyenK=[];R=null;cd=null}
$('#ctl').onclick=e=>{const o=aOrden(e);if(o?.c=='cop')return copia(informe(),e.target);if(o)orden(o)};$('#ctl').onchange=e=>orden(aOrden(e));
$('#scr').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(R.i<0){const p=R.ps.find(p=>p.i==b.dataset.q);if(!p||p.me)return;if(!b.dataset.y){b.dataset.y=1;b.classList.add('saca');b.lastChild.textContent='¿Sacar?';return}R.ps=R.ps.filter(x=>x!==p);if(!R.demo)N.borra(`salas/${R.pin}/gente/${p.i}`).catch(error);return draw()}if(!act())return;const t=T[A().t];if(t.sk&&!t.sk(b.dataset,A(),cur()))draw()};
$('#scr').oninput=e=>{const k=e.target.dataset.cw;if(k){const v=e.target.value.normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase();cur().t[k]=v;recuerda()}};
$('#salir').onclick=()=>{if(R?.demo)apaga();go(back)};
$('#full').onclick=()=>$('#scr').requestFullscreen?.().catch(()=>aviso('Este navegador no deja usar pantalla completa.'));
addEventListener('keydown',e=>{if(view!='conducir'||!R||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['ArrowRight','PageDown'].includes(e.key))orden({c:'nx'});if(['ArrowLeft','PageUp'].includes(e.key)&&R.i>=0)orden({c:'pv'})});

/* ---------- el control en el celular del animador ---------- */
async function abreMando(){
  controla?.();const c=$('#mandoC');if(!N.hayNube||!N.animador()||!puede){c.innerHTML='<p>Entra primero con tu cuenta de Google en "Animador".</p>';return}
  let off1,pin=null;const off0=N.mira(camino('activa'),p=>{off1?.();off1=null;pin=p;if(!p){c.innerHTML=`${watch('No tienes ninguna sala abierta')}<p class="mute" style="text-align:center">Ábrela en el equipo que proyecta, con esta misma cuenta, y el control aparece aquí solo.</p>`;return}
    off1=N.mira(`salas/${p}/ctl`,v=>{if(!v)return;c.innerHTML=ctlH(JSON.parse(v),true);centra(c)});
  },()=>{});
  const f=e=>{const o=aOrden(e);if(o&&pin)N.agrega(`salas/${pin}/mando`,JSON.stringify(o)).catch(error)};c.onclick=f;c.onchange=f;despierta();
  controla=()=>{off0();off1?.();controla=null};
}

/* ---------- a tu ritmo: tareas que cada uno resuelve cuando pueda ---------- */
const ritmo={};
function empiezaRitmo(g,listo){Object.assign(ritmo,{on:true,g,listo,i:-1,p:0});$('#rtit').textContent=g.n;go('ritmo');pasoR()}
function pasoR(){
  const g=ritmo.g,el=$('#rit'),n=g.items.length;
  if(ritmo.i<0){el.innerHTML=`<div class="panel stack2"><p>Son ${n} ${n==1?'pregunta':'preguntas'}. Sin reloj: tómate tu tiempo.</p><form id="rin" class="stack2"><label for="rnom">Tu nombre</label><input id="rnom" maxlength="18" value="${E(yo.n)}" required><div><button>Empezar</button></div></form></div>`;$('#rin').onsubmit=e=>{e.preventDefault();const v=$('#rnom').value.trim();if(!v)return;yo.n=v;pon('sinored_yo',yo);ritmo.i=0;pasoR()};return}
  if(ritmo.i>=n){const p=Math.round(ritmo.p/n*100);el.innerHTML=`<div class="panel stack2"><h2>Hiciste ${p} de 100</h2><p id="rok" role="status"></p><div class="row"><button id="rot">Hacerla otra vez</button></div></div>`;$('#rot').onclick=()=>{ritmo.i=0;ritmo.p=0;pasoR()};if(ritmo.listo)ritmo.listo(yo.n,p).then(()=>$('#rok').textContent='Tu resultado quedó enviado.',()=>$('#rok').textContent='No se pudo enviar el resultado. Revisa la conexión.');return}
  const a=g.items[ritmo.i],t=T[a.t],st={ans:{},ph:{}};t.init?.(a,st);const ui=uiDe(a,st);
  el.innerHTML=`<p class="mute" style="margin-bottom:10px">${ritmo.i+1} de ${n}</p>${a.t=='imagen'?`<div style="max-width:420px;margin-bottom:14px">${pic(a,0)}</div>`:''}<div class="phone ancho" id="rcel"></div><div id="rfb" class="stack2" style="margin-top:16px"></div>`;
  crearCel($('#rcel'),{nombre:yo.n,texto:async()=>{},votos:async()=>{},img:async()=>a.img,resp:async(k,v)=>{v=valida(ui,v);const o=v===undefined?0:t.ok(a,t.fix?t.fix(v,st):v);ritmo.p+=o;$('#rcel').hidden=true;$('#rfb').innerHTML=`<div class="panel stack2"><h2>${o>.99?'¡Bien!':o>0?'Casi, casi':'No era esa'}</h2><p class="mute">${E(a.q)}</p>${a.t=='ubicar'?`<div style="max-width:420px">${pic(a,1,pin([a.x,a.y],'g')+(Array.isArray(v)?pin(v,'me'):''))}</div>`:`<p><b>Respuesta:</b> ${E(solucion(a))}</p>`}${a.n?`<p>${E(a.n)}</p>`:''}<div><button id="rsi">Seguir</button></div></div>`;$('#rsi').onclick=()=>{ritmo.i++;pasoR()};$('#rsi').focus()}}).pub({f:'act',i:ritmo.i,k:'r'+ritmo.i,sc:true,r:false,q:a.q,op:true,ui});
}
$('#rsal').onclick=()=>go(ritmo.listo?'inicio':'animar');
async function abreTarea(id){await N.abrir();await N.anonimo();const t=await N.lee('tareas/'+id+'/json'),n=await N.lee('tareas/'+id+'/n');if(!t)return aviso('Esa tarea ya no está disponible.');const g=limpia({n,items:JSON.parse(t)});empiezaRitmo(g,async(nom,p)=>N.pon(`tareas/${id}/hechas/${N.yo().uid}`,{n:nom,p,t:N.hora()}))}

/* ---------- arranque ---------- */
{let g='<rect x="90" y="88" width="1020" height="210" rx="34" fill="#7d1730"/><rect x="90" y="78" width="1020" height="206" rx="34" fill="#fff"/><rect x="104" y="92" width="992" height="178" rx="24" fill="none" stroke="#ffc93c" stroke-width="5"/>';
for(let x=0;x<8;x++)g+=`<use href="#hat" x="${128+x*122}" y="${x%3==1?-6:-14}" width="92" height="92" style="color:${HC[x%5]}"/><use href="#hat" x="${128+x*122}" y="${x%3==2?262:270}" width="92" height="92" style="color:${HC[(x+2)%5]}"/>`;
[['pan','#d8922a','#fff1cf',210],['pez','#1b6391','#fff',440],['uva','#67378a','#fff',670],['lam','#2f7a4c','#fff',900]].forEach(a=>g+=`<ellipse cx="${a[3]+46}" cy="188" rx="76" ry="70" fill="#f3d9d6"/><circle cx="${a[3]+44}" cy="181" r="69" fill="#fdf1ef"/><use href="#${a[0]}" x="${a[3]}" y="136" width="90" height="90" style="color:${a[1]};--cut:${a[2]}"/>`);
$('#scene').innerHTML=g}
let inst;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e;$('#inst').hidden=false});$('#inst').onclick=async()=>{await inst?.prompt();$('#inst').hidden=true};
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('beforeunload',()=>{if(R&&!R.demo)pon('sinored_vivo',R)});
ruta();
if(N.hayNube)N.abrir().then(async()=>{N.alCambiar(cuenta);if(Q.get('t'))return abreTarea(Q.get('t').replace(/[^\w-]/g,''));if(yo.sala&&(!Q.get('s')||Q.get('s')==yo.sala)&&yo.n&&!N.animador())await entraSala(yo.sala,yo.n).catch(()=>{delete yo.sala;pon('sinored_yo',yo)})}).catch(error);
