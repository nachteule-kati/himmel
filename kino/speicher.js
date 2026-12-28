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
 let arbeiter=null,abbruch=null;
 const fehler=(name,text)=>Object.assign(new Error(text||name),{name});
 function kopiere(name,file,melde){return new Promise((ok,nein)=>{
  const u=URL.createObjectURL(new Blob([ARBEITER],{type:'text/javascript'}));
  const w=arbeiter=new Worker(u);
  const ende=()=>{w.terminate();URL.revokeObjectURL(u);arbeiter=abbruch=null};
  abbruch=()=>{ende();nein(fehler('Abbruch'))};
  w.onmessage=e=>{const m=e.data;if(m.at!=null)return melde(m.at/file.size);ende();m.ok?ok():nein(fehler(m.name,m.text))};
  w.onerror=e=>{e.preventDefault();ende();nein(fehler('Arbeiter',e.message))};
  w.postMessage({name,file});
 })}
 const entferne=async name=>{try{await(await ordner()).removeEntry(name)}catch(_){}};
 return{
  alle:()=>tx('videos','readonly',s=>s.getAll()),
  sichere:v=>tx('videos','readwrite',s=>s.put(v)),
  // Alle oder keiner
  sichereAlle:l=>tx('videos','readwrite',s=>{for(const v of l)s.put(v)}),
  async speichere(v,file,melde){await this.lege(v,v.id,file,melde);await tx('videos','readwrite',s=>s.put(v))},
  // q bekommt den Platz der Datei: der Eintrag selbst oder ein Teil eines Hörbuchs aus mehreren Dateien
  async lege(q,k,file,melde){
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
   const orte=v.teile||[v],alt=orte.map(q=>({ablage:q.ablage,name:q.name,k:q.k}));v.fern=true;for(const q of orte)q.ablage=q.name='';
   try{await tx('videos','readwrite',s=>s.put(v))}catch(e){v.fern=false;orte.forEach((q,i)=>Object.assign(q,alt[i]));throw e}
   for(const q of alt)await this.nimmWeg(q,v.id);
  },
  async loesche(v){
   await tx('videos','readwrite',s=>s.delete(v.id));
   for(const q of v.teile||[v])await this.nimmWeg(q,v.id);
  },
  // Reste abgebrochener Kopien entfernen
  async aufraeumen(videos){
   try{
    const gut=new Set(videos.flatMap(v=>(v.teile||[v]).map(q=>q.name))),d=await ordner(),weg=[];
    for await(const n of d.keys())if(!gut.has(n))weg.push(n);
    for(const n of weg)await entferne(n);
   }catch(_){}
  },
  async platz(){try{const e=await navigator.storage.estimate();return e.quota?e.quota-e.usage:Infinity}catch(_){return Infinity}},
  behalten(){try{navigator.storage.persist().catch(()=>{})}catch(_){}}
 };
})();
