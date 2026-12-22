// La pantalla del participante. La usan el celular real, el ensayo y "a tu ritmo".
import {E,shuf,ic,opt,plan,pin,fmt,watch} from './piezas.js';

// Revisa lo que llega de un celular antes de usarlo. Devuelve undefined si no sirve.
export function valida(ui,v){
  const ent=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,n=ui.L?.length||0;
  const lista=(k,f)=>Array.isArray(v)&&v.length==k&&v.every(f);
  switch(ui.k){
    case'lista':return ent(v,0,n-1)?v:undefined;
    case'simbolos':{const m=ui.o.length-1;if(ui.mu)return Array.isArray(v)&&v.length&&v.length<=m+1&&new Set(v).size==v.length&&v.every(x=>ent(x,0,m))?v:undefined;return ent(v,0,m)?v:undefined}
    case'orden':return lista(n,x=>ent(x,0,n-1))&&new Set(v).size==n?v:undefined;
    case'escala':return lista(n,x=>ent(x,1,5))?v:undefined;
    case'puntos':return lista(n,x=>ent(x,0,100))&&v.reduce((a,b)=>a+b,0)==100?v:undefined;
    case'imagen':return lista(2,x=>typeof x=='number'&&x>=0&&x<=100)?v:undefined;
    case'numero':return typeof v=='number'&&v>=ui.lo&&v<=ui.hi?v:undefined;
    case'asignar':{if(!v||typeof v!='object')return;const o={};for(let i=0;i<n;i++)if(ent(v[i],0,ui.O.length-1))o[i]=v[i];return o}
    case'linea':return typeof v=='string'&&v.trim()?v.trim().slice(0,60):undefined}
}

// env: {nombre, resp(k,v), texto(k,t,q), votos(k,ids), img(i), id}
export function crearCel(el,env){
  let pub=null,res={},ph={},msg='',foto=null,fotoDe=null;
  const llave=env.id&&'sinored_env_'+env.id;let env0={};
  try{env0=JSON.parse(sessionStorage.getItem(llave)||'{}')}catch{}
  const guarda=()=>{if(llave)try{sessionStorage.setItem(llave,JSON.stringify(env0))}catch{}};
  const D=()=>env0[pub.k]??={};
  const boton=(t,d,dis)=>`<button data-${d} ${dis?'disabled':''}>${t}</button>`;
  const caja=u=>u.k=='texto'
    ?`<form class="st">${u.O?`<select id="pq" aria-label="Cuadro">${u.O.map((x,i)=>`<option value="${i}">${E(x)}</option>`).join('')}</select>`:''}<textarea id="ptx" rows="3" maxlength="140" placeholder="${E(u.h)}" aria-label="${E(u.h)}"></textarea><button>Enviar</button></form>`
    :`<form class="st"><input id="ptx" maxlength="${u.max||60}" autocomplete="off" placeholder="${E(u.h)}" aria-label="${E(u.h)}"><button>Enviar</button></form>`;
  const votables=u=>{const v=D().v||[];return u.l.map(([id,t])=>`<div class="vote"><span>${E(t)}</span><button class="q ${v.includes(id)?'si':''}" data-vo="${E(id)}">${v.includes(id)?'Apoyada':'Apoyar'}</button></div>`).join('')};
  const pide={
    lista:u=>(u.eq&&res.eq?`<p class="mute">Juegas con la ${E(res.eq)}</p>`:'')+u.L.map((x,i)=>`<button class="m" data-send="${i}">${E(x)}</button>`).join(''),
    simbolos:u=>u.mu?`<p class="mute">Marca todas las correctas</p><div class="pads">${u.o.map((o,i)=>o?opt(o,i,'',(ph.t||{})[i]?'ok':'','button',`data-tg="${i}" aria-pressed="${!!(ph.t||{})[i]}"`):'').join('')}</div>${boton('Enviar','st',!Object.values(ph.t||{}).some(Boolean))}`
      :`<div class="pads">${u.o.map((o,i)=>o?opt(o,i,'','','button',`data-send="${i}"`):'').join('')}</div>`,
    orden:u=>{ph.o??=u.rv?shuf(u.L.map((_,i)=>i)):u.L.map((_,i)=>i);return`<div class="st">${ph.o.map((x,i)=>`<div class="row" style="gap:6px"><span class="tx">${i+1}. ${E(u.L[x])}</span><button class="q" data-up="${i}" ${i?'':'disabled'} aria-label="Subir">↑</button><button class="q" data-dn="${i}" ${i<u.L.length-1?'':'disabled'} aria-label="Bajar">↓</button></div>`).join('')}${boton('Enviar mi orden','so')}</div>`},
    asignar:u=>{ph.m??={};return`<div class="st">${u.L.map((x,i)=>`<label>${E(x)}<select data-as="${i}"><option value="">Escoge</option>${u.O.map((o,j)=>`<option value="${j}" ${ph.m[i]===j?'selected':''}>${E(o)}</option>`).join('')}</select></label>`).join('')}${boton('Enviar','sm')}</div>`},
    escala:u=>{ph.e??=[];return`<p class="mute">1 es nada de acuerdo; 5, totalmente</p><div class="st">${u.L.map((x,i)=>`<div><b class="tx">${E(x)}</b><div class="row" style="gap:5px;margin-top:5px">${[1,2,3,4,5].map(n=>`<button class="q n ${ph.e[i]==n?'si':''}" data-es="${i},${n}">${n}</button>`).join('')}</div></div>`).join('')}${boton('Enviar','se',!u.L.every((_,i)=>ph.e[i]))}</div>`},
    puntos:u=>{ph.u??=u.L.map(()=>0);const t=ph.u.reduce((a,b)=>a+b,0);return`<p class="mute">Te quedan ${100-t}</p><div class="st">${u.L.map((x,i)=>`<div class="row" style="gap:6px"><span class="tx">${E(x)}</span><button class="q" data-pt="${i},-10" ${ph.u[i]?'':'disabled'} aria-label="Quitar">−</button><b style="width:32px;text-align:center">${ph.u[i]}</b><button class="q" data-pt="${i},10" ${t<100?'':'disabled'} aria-label="Agregar">+</button></div>`).join('')}${boton('Enviar','su',t!=100)}</div>`},
    imagen:u=>`<p class="mute">${ph.xy?'Puedes tocar otro lugar':'Toca el lugar'}</p><div class="pic" data-im>${u.img?(foto?`<img src="${E(foto)}" alt="Imagen de la pregunta">`:'<p style="line-height:1.4;padding:30px">Cargando la imagen</p>'):plan(u.pl)}${ph.xy?pin(ph.xy,'me'):''}</div>${boton('Enviar','sx',!ph.xy)}`,
    numero:u=>{ph.n??=Math.round((u.lo+u.hi)/2);return`<div class="big" style="font-size:52px" id="nv">${ph.n}</div><input type="range" id="nu" min="${u.lo}" max="${u.hi}" value="${ph.n}" aria-label="Tu número"><div class="row" style="justify-content:center"><button class="q" data-nn="-1">−1</button><button class="q" data-nn="1">+1</button></div>${boton('Enviar','sn')}`},
    texto:u=>caja(u)+(u.l?`<div class="st" id="plive">${votables(u)}</div>`:''),linea:caja,
    votar:u=>`<p class="mute">Escoge hasta ${u.max}</p><div class="st" id="plive">${votables(u)}</div>`,
    ver:u=>watch(u.x&&E(u.x)),pausa:()=>`${ic('lam','width:90px;height:90px;margin:auto;color:#c97f12;--cut:var(--paper)')}<h3>Deja el celular un momento</h3>`,
    grupo:()=>res.gr?`<p class="mute">Te tocó el</p><div class="big" style="font-size:44px">Grupo ${res.gr}</div>`:watch(),
    puesto:()=>res.pos?`<p class="mute">${res.eq?`Tu mesa, la ${E(res.eq)}, va de`:'Vas de'}</p><div class="big" style="font-size:72px">${res.pos}.º</div>`:watch()
  };
  function html(){
    if(!pub)return watch('Conectando');
    if(pub.f=='sala')return ic('hat','width:110px;height:110px;margin:auto;color:#b52842')+`<h3>${E(env.nombre)}, ya tienes puesto</h3><p class="mute">Mira la pantalla. Empezamos en un momento.</p>`;
    if(pub.f=='fin')return(res.s?`<p class="mute">Terminaste con</p><div class="big" style="font-size:44px">${fmt(res.s)}</div>`:watch('Fin del encuentro'))+`<h3>Gracias por venir, ${E(env.nombre)}</h3>`;
    const u=pub.ui,quieta=['ver','pausa','grupo','puesto'].includes(u.k),ya=!quieta&&'r' in D();
    if(pub.r)return res.k!=pub.k?watch('Mira la respuesta en la pantalla'):`<h3>${res.o==null?'No alcanzaste a responder':res.o>.99?'¡Bien!':res.o>0?'Casi, casi':'Esta vez no'}</h3><div class="big" style="font-size:44px">+${fmt(res.g||0)}</div><p class="mute">Llevas ${fmt(res.s||0)} puntos</p>`;
    if(ya)return ic('pan','width:80px;height:80px;margin:auto;color:#c97f12;--cut:var(--paper)')+`<h3>Respuesta enviada</h3>${pub.sc?'<p class="mute">Esperando a los demás.</p>':'<button class="q" data-re>Cambiar mi respuesta</button>'}`;
    if(!pub.op&&!quieta)return watch('Las respuestas están cerradas');
    const q=quieta?'':`<h3>${E(pub.q).replace(/_{2,}/g,'______')}</h3>`;
    return q+pide[u.k](u)+`<p class="mute" id="pmsg" role="status">${E(msg)}</p>`;
  }
  const pinta=()=>{el.innerHTML=html()};
  async function manda(v){const k=pub.k;D().r=1;guarda();pinta();try{await env.resp(k,v)}catch{if(pub?.k==k){msg='No se pudo enviar. Puede que ya se haya cerrado.';delete env0[k].r;guarda();pinta()}}}
  el.onclick=e=>{
    if(!pub||pub.f!='act')return;const im=e.target.closest('[data-im]'),u=pub.ui;
    if(im){if(u.img&&!foto)return;const r=im.getBoundingClientRect(),c=x=>Math.round(Math.max(0,Math.min(100,x))*10)/10;ph.xy=[c((e.clientX-r.left)/r.width*100),c((e.clientY-r.top)/r.height*100)];return pinta()}
    const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,h=ph;
    if(d.send!=null)return manda(+d.send);if('so' in d)return manda(h.o);if('sm' in d)return manda(h.m);if('se' in d)return manda(h.e);if('su' in d)return manda(h.u);if('sn' in d)return manda(h.n);if('sx' in d)return manda(h.xy);
    if('st' in d)return manda(Object.keys(h.t).filter(k=>h.t[k]).map(Number));
    if('re' in d){delete D().r;guarda()}
    else if(d.up!=null||d.dn!=null){const i=d.up!=null?+d.up-1:+d.dn;[h.o[i],h.o[i+1]]=[h.o[i+1],h.o[i]]}
    else if(d.tg!=null)(h.t??={})[d.tg]=!h.t[d.tg];
    else if(d.es){const[i,n]=d.es.split(',');h.e[i]=+n}
    else if(d.pt){const[i,n]=d.pt.split(',');h.u[i]+=+n}
    else if(d.nn)h.n=Math.max(u.lo,Math.min(u.hi,h.n+ +d.nn));
    else if(d.vo){let v=D().v||[];v=v.includes(d.vo)?v.filter(x=>x!=d.vo):u.max&&v.length>=u.max?v:[...v,d.vo];D().v=v;guarda();env.votos(pub.k,v).catch(()=>{});const l=el.querySelector('#plive');if(l)l.innerHTML=votables(u);return}
    else return;
    pinta();
  };
  el.oninput=e=>{const t=e.target;if(t.id=='nu'){ph.n=+t.value;el.querySelector('#nv').textContent=t.value}if(t.dataset.as!=null){if(t.value==='')delete ph.m[t.dataset.as];else ph.m[t.dataset.as]=+t.value}};
  el.onsubmit=async e=>{e.preventDefault();const x=el.querySelector('#ptx'),v=x.value.trim(),u=pub.ui,m=()=>el.querySelector('#pmsg');if(!v)return;
    if(!u.m)return manda(v);
    x.value='';try{await env.texto(pub.k,v.slice(0,u.max||140),+(el.querySelector('#pq')?.value||0));if(m())m().textContent=u.in?'Enviada. Mira la pantalla.':'Enviada. Puedes mandar otra.'}catch{if(m()){m().textContent='No se pudo enviar. Puede que ya se haya cerrado.';if(!x.value)x.value=v}}};
  const pideFoto=()=>{const k=pub?.f=='act'&&pub.ui.img?pub.i:null;if(k==null||k===fotoDe)return;fotoDe=k;foto=null;Promise.resolve(env.img(k)).then(f=>{if(fotoDe===k){foto=f;pinta()}}).catch(()=>{fotoDe=null})};
  return{
    pub(p){const a=pub;pub=p;if(a?.k!==p?.k||a?.ui?.k!==p?.ui?.k){ph={};msg=''}pideFoto();
      // si solo cambió la lista de aportes, no se toca lo que la persona está escribiendo
      const sin=x=>x&&JSON.stringify({...x,ui:{...x.ui,l:0}}),l=el.querySelector('#plive');if(a&&p?.ui?.l&&l&&sin(a)==sin(p))l.innerHTML=votables(p.ui);else if(JSON.stringify(a)!=JSON.stringify(p))pinta()},
    res(r){const a=JSON.stringify(res);res=r||{};if(a==JSON.stringify(res)||!pub)return;if(pub.r||pub.f=='fin'||['grupo','puesto'].includes(pub.ui?.k)||pub.ui?.eq)pinta()},
    olvida(){env0={};guarda()},pinta};
}
