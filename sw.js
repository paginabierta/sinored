// Guarda la app para que abra sin internet. Al cambiar archivos, sube el número de versión.
const V='sinored-1';
const BASE=['./','index.html','css/estilo.css','js/app.js','js/actividades.js','js/piezas.js','js/cel.js','js/nube.js','js/ejemplos.js','js/qrcode.js','js/firebase-config.js','manifest.webmanifest','iconos/icono-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const mio=u.origin===location.origin,lib=/^(www\.gstatic\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if(!mio&&!lib)return; // la base de datos y el ingreso siempre van directo
  const guarda=x=>{if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(mio&&r.mode==='navigate'?'./':r,c))}return x};
  e.respondWith(mio?fetch(r,{cache:'no-cache'}).then(guarda).catch(()=>caches.match(r.mode==='navigate'?'./':r).then(x=>x||Response.error()))
    :caches.match(r).then(x=>x||fetch(r).then(guarda)));
});
