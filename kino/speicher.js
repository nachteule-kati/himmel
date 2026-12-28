// Ablage: Angaben zu den Videos in IndexedDB, die Videodateien selbst im Dateibereich
// der App (OPFS). Kann ein Browser das nicht, kommen auch die Dateien in IndexedDB.
const Speicher=(()=>{
 const ORDNER='nachtkino';
 let dbP;
 const db=()=>dbP||(dbP=new Promise((ok,nein)=>{
  const r=indexedDB.open('nachtkino',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('videos',{keyPath:'id'});r.result.createObjectStore('dateien')};
  r.onsuccess=()=>{r.result.onclose=()=>dbP=null;ok(r.result)};
  r.onerror=()=>{dbP=null;nein(r.error)};
 }));
 async function tx(lager,art,tu){
  const lauf=async()=>{const d=await db();return new Promise((ok,nein)=>{
   const t=d.transaction(lager,art),r=tu(t.objectStore(lager));
   t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>nein(t.error||new Error('Speicher abgebrochen'));
  })};
  // iOS trennt die Datenbank manchmal, wenn die App lange im Hintergrund lag: einmal neu verbinden
  try{return await lauf()}catch(e){if(e.name!=='InvalidStateError'&&e.name!=='UnknownError')throw e;dbP=null;return lauf()}
 }
 const ordner=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle(ORDNER,{create:true});
 const ARBEITER=`onmessage=async e=>{const{name,file}=e.data;let h;try{
  const r=await navigator.storage.getDirectory(),d=await r.getDirectoryHandle('${ORDNER}',{create:true});
  h=await(await d.getFileHandle(name,{create:true})).createSyncAccessHandle();await h.truncate(0);
  const S=4194304;let at=0;while(at<file.size){let b;
   try{b=new Uint8Array(await file.slice(at,at+S).arrayBuffer())}catch(x){throw Object.assign(new Error(x.message),{name:'Lesefehler'})}
   const n=h.write(b,{at});if(n<b.length)throw Object.assign(new Error('voll'),{name:'QuotaExceededError'});at+=n;postMessage({at})}
  await h.flush();await h.close();h=null;postMessage({ok:1})
 }catch(x){try{h&&await h.close()}catch(_){}postMessage({name:x.name,text:x.message})}}`;
 // Aus der Dropbox direkt in die Ablage, Stück für Stück. Reißt die Verbindung ab (Funkloch, gesperrtes Handy), geht es an derselben Stelle weiter.
 // Jeder zweite Versuch nimmt den anderen Weg der Dropbox, weil der erste im Browser manchmal grundlos abgelehnt wird
 const ZIEHER=`onmessage=async e=>{const{name,id,size,token}=e.data;let h,r0;const F=(n,t)=>Object.assign(new Error(t||n),{name:n});
 const kopf={Authorization:'Bearer '+token};
 const hol=async(at,anders)=>{const b=at?{Range:'bytes='+at+'-'}:{};
  if(!anders)return fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{...kopf,...b,'Dropbox-API-Arg':JSON.stringify({path:id})}});
  const l=await fetch('https://api.dropboxapi.com/2/files/get_temporary_link',{method:'POST',headers:{...kopf,'Content-Type':'application/json'},body:JSON.stringify({path:id})});
  return l.ok?fetch((await l.json()).link,{headers:b}):l};
 const lies=()=>new Promise((ok,nein)=>{const t=setTimeout(()=>nein(F('Pause')),45000);r0.read().then(x=>{clearTimeout(t);ok(x)},x=>{clearTimeout(t);nein(x)})});
 try{
  const o=await navigator.storage.getDirectory(),d=await o.getDirectoryHandle('${ORDNER}',{create:true});
  h=await(await d.getFileHandle(name,{create:true})).createSyncAccessHandle();await h.truncate(0);
  let at=0,fehl=0,gemeldet=0;
  while(at<size){const start=at;
   try{
    const r=await hol(at,fehl%2);
    if(!r.ok){const t=await r.text().catch(()=>'');if(r.status===401)throw F(/missing_scope/.test(t)?'Rechte':'Anmeldung',t);if(r.status===409)throw F('Weg',t);throw F('Netz','Status '+r.status)}
    if(at&&r.status!==206){at=0;await h.truncate(0)}
    r0=r.body.getReader();
    for(;;){const{done,value}=await lies();if(done)break;const n=h.write(value,{at});if(n<value.length)throw F('QuotaExceededError');at+=n;if(at-gemeldet>1e6||at<gemeldet){gemeldet=at;postMessage({at})}}
    if(at<size)throw F('Netz','zu kurz');if(at>size)throw F('Unvollständig','Die Datei hat sich in der Dropbox gerade geändert.');
   }catch(x){
    try{await r0?.cancel()}catch(_){}r0=null;
    if(['QuotaExceededError','Anmeldung','Rechte','Weg','Unvollständig'].includes(x.name))throw x;
    if(at>start)fehl=0;if(++fehl>8)throw F('Netz');
    postMessage({warte:1});await new Promise(k=>setTimeout(k,Math.min(12000,500*2**fehl)))
   }
  }
  await h.flush();await h.close();h=null;postMessage({ok:1})
 }catch(x){try{h&&await h.close()}catch(_){}postMessage({name:x.name,text:x.message})}}`;
 let arbeiter=null,abbruch=null;
 const fehler=(name,text)=>Object.assign(new Error(text||name),{name});
 const kopiere=(name,file,melde)=>lauf(ARBEITER,{name,file},a=>melde(a/file.size));
 function lauf(code,auftrag,melde){return new Promise((ok,nein)=>{
  const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  const w=arbeiter=new Worker(u);
  const ende=()=>{w.terminate();URL.revokeObjectURL(u);arbeiter=abbruch=null};
  abbruch=()=>{ende();nein(fehler('Abbruch'))};
  w.onmessage=e=>{const m=e.data;if(m.at!=null||m.warte)return melde(m.at,m.warte);ende();m.ok?ok():nein(fehler(m.name,m.text))};
  w.onerror=e=>{e.preventDefault();ende();nein(fehler('Arbeiter',e.message))};
  w.postMessage(auftrag);
 })}
 const entferne=async name=>{try{await(await ordner()).removeEntry(name)}catch(_){}};
 return{
  alle:()=>tx('videos','readonly',s=>s.getAll()),
  // Hörbücher in der Dropbox, die noch nicht auf dem Gerät sind, mit Bild und Autor
  regal:()=>tx('dateien','readonly',s=>s.get('wolkenregal')),
  sichereRegal:l=>tx('dateien','readwrite',s=>s.put(l,'wolkenregal')),
  sichere:v=>tx('videos','readwrite',s=>s.put(v)),
  // Alle oder keiner
  sichereAlle:l=>tx('videos','readwrite',s=>{for(const v of l)s.put(v)}),
  async speichere(v,file,melde){await this.lege(v,v.id,file,melde);await tx('videos','readwrite',s=>s.put(v))},
  // q bekommt den Platz der Datei: der Eintrag selbst oder ein Teil eines Hörbuchs aus mehreren Dateien
  async lege(q,k,file,melde){
   // Aus der Dropbox: liegt schon in der Ablage, nur noch eintragen
   if(file.opfs){q.ablage='opfs';q.name=file.opfs;q.k=k;return}
   const name=k+(/\.\w{2,5}$/.exec(file.name)||['.mp4'])[0].toLowerCase();
   try{
    // Manchmal meldet der Browser kurz „kein Platz“, obwohl genug frei ist. Dann die Datei noch einmal schreiben, erst danach aufgeben
    for(let mal=1;;mal++)try{await kopiere(name,file,melde);break}
     catch(e){if(e.name!=='QuotaExceededError'||mal>3||await this.platz()<file.size*1.05)throw e;await entferne(name);await new Promise(k=>setTimeout(k,mal*400))}
    const da=await(await(await ordner()).getFileHandle(name)).getFile();
    if(da.size!==file.size)throw fehler('Unvollständig');
    q.ablage='opfs';q.name=name;q.k=k;
   }catch(e){
    await entferne(name);
    if(['Abbruch','QuotaExceededError','Lesefehler'].includes(e.name))throw e;
    melde(null);
    await tx('dateien','readwrite',s=>s.put(file,k));
    q.ablage='idb';q.name='';q.k=k;
   }
  },
  // d kommt von Wolke.dateien. Ergebnis verhält sich wie eine ausgewählte Datei, liegt aber schon in der Ablage (opfs = Name dort)
  async ziehe(d,token,melde){
   const name='w'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+(/\.\w{2,5}$/.exec(d.name)||['.mp4'])[0].toLowerCase();
   try{
    await lauf(ZIEHER,{name,id:d.id,size:d.size,token},melde);
    const da=await(await(await ordner()).getFileHandle(name)).getFile();if(da.size!==d.size)throw fehler('Unvollständig');
    return Object.assign(da.slice(0,da.size),{name:d.name,opfs:name});
   }catch(e){await entferne(name);throw e}
  },
  entferne,
  heft:async name=>(await(await(await ordner()).getFileHandle(name)).getFile()).arrayBuffer(),
  async nimmWeg(q,id){if(q.ablage==='opfs')await entferne(q.name);else if(q.ablage)await tx('dateien','readwrite',s=>s.delete(q.k||id))},
  abbrechen:()=>abbruch&&abbruch(),
  async datei(v,teil=0){
   const q=v.teile?v.teile[teil]:v;
   const f=q.ablage==='opfs'?await(await(await ordner()).getFileHandle(q.name)).getFile():await tx('dateien','readonly',s=>s.get(q.k||v.id));
   if(!f)throw fehler('NotFoundError');
   return f.slice(0,f.size,q.typ);
  },
  // Nur die Datei entfernen, der Eintrag bleibt (erst merken, dann löschen)
  async lagereAus(v){
   const orte=v.teile||[v],alt=orte.map(q=>({ablage:q.ablage,name:q.name,k:q.k}));const hefte=v.hefte;v.fern=true;delete v.hefte;for(const q of orte)q.ablage=q.name='';
   try{await tx('videos','readwrite',s=>s.put(v))}catch(e){v.fern=false;if(hefte)v.hefte=hefte;orte.forEach((q,i)=>Object.assign(q,alt[i]));throw e}
   for(const q of alt)await this.nimmWeg(q,v.id);
   for(const h of hefte||[])if(h.opfs)await entferne(h.opfs);
  },
  async loesche(v){
   await tx('videos','readwrite',s=>s.delete(v.id));
   for(const q of v.teile||[v])await this.nimmWeg(q,v.id);
   for(const h of v.hefte||[])if(h.opfs)await entferne(h.opfs);
  },
  // Reste abgebrochener Kopien entfernen
  async aufraeumen(videos){
   try{
    const gut=new Set(videos.flatMap(v=>[...(v.teile||[v]).map(q=>q.name),...(v.hefte||[]).map(h=>h.opfs)])),d=await ordner(),weg=[];
    for await(const n of d.keys())if(!gut.has(n))weg.push(n);
    for(const n of weg)await entferne(n);
   }catch(_){}
  },
  async platz(){try{const e=await navigator.storage.estimate();return e.quota?e.quota-e.usage:Infinity}catch(_){return Infinity}},
  behalten(){try{navigator.storage.persist().catch(()=>{})}catch(_){}}
 };
})();
