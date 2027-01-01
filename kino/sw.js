// Hält die App selbst offline bereit. Die Videos liegen getrennt davon im Speicher der App.
// Erst das Netz (damit neue Fassungen ankommen), ohne Netz die gemerkte Kopie.
const LAGER='nachtkino-app',TEILE=['./','kino.css','kino.js','speicher.js','wolke.js','heft.js','reihen.js','vorschau.js','epub.js','leser.js','buecher.js','buecher.css','kapitel.js','jahreszeiten.js','sprueche.js','schrift.woff2','schrift-name.woff2','schrift-spruch.woff2','eule.webp','icon-180.png','icon-512.png','manifest.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(LAGER).then(c=>Promise.all(TEILE.map(t=>fetch(t,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(t);return c.put(t,r)})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('fassung.txt'))return;
 // Bilder des Bücherregals und die Leseschriften ändern sich nicht, sie kommen sofort aus dem Speicher der App
 if(/\/(regal|schriften)\//.test(u.pathname)){e.respondWith((async()=>{const c=await caches.open(LAGER),r=await c.match(u.href);if(r)return r;const n=await fetch(e.request);if(n.ok)e.waitUntil(c.put(u.href,n.clone()));return n})());return}
 e.respondWith((async()=>{
  const c=await caches.open(LAGER),k=u.origin+u.pathname.replace(/index\.html$/,''),ab=new AbortController(),t=setTimeout(()=>ab.abort(),4000);
  try{const r=await fetch(e.request.mode==='navigate'?k:e.request.url,{cache:'no-cache',signal:ab.signal});clearTimeout(t);if(r.ok)e.waitUntil(c.put(k,r.clone()));return r}
  catch(x){
   // Bei langsamem Netz nicht eine alte Datei zur neuen Fassung mischen (?v= passt nicht), dann lieber weiter warten. Ohne Netz gilt die Kopie
   const r=await c.match(k);if(r&&ab.signal.aborted&&u.search&&new URL(r.url||k).search!==u.search)try{const n=await fetch(e.request.url,{cache:'no-cache'});if(n.ok){e.waitUntil(c.put(k,n.clone()));return n}}catch(_){}
   if(r)return r;throw x}
 })());
});
