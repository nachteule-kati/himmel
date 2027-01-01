// Dropbox: Anmeldung (OAuth mit PKCE, ohne Geheimnis im Code), Ordner und Dateien auflisten.
// Geschrieben und gelöscht wird ausschließlich im Ordner /Sicherung und nur bei Dateien mit den Namen aus ERLAUBT.
// Geladen wird in speicher.js. Der Zugang liegt nur auf diesem Gerät (kino_wolke) und kommt nicht in die Sicherung.
const Wolke=(()=>{
 const LAGER='kino_wolke',API='https://api.dropboxapi.com/';
 let w;try{w=JSON.parse(localStorage.getItem(LAGER))||{}}catch(_){w={}}
 w.ordner=w.ordner||{};
 const merke=()=>{try{localStorage.setItem(LAGER,JSON.stringify(w))}catch(_){}};
 const fehler=(name,text)=>Object.assign(new Error(text),{name});
 const pause=ms=>new Promise(k=>setTimeout(k,ms));
 const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 let zugang='',bis=0,holt=null;
 // Bei Funklöchern noch zweimal versuchen
 async function netz(u,o){for(let mal=0;;mal++)try{return await fetch(u,o)}catch(_){if(mal>1)throw fehler('Netz','Keine Verbindung zur Dropbox. Bist du online?');await pause(800*(mal+1))}}
 const marke=x=>netz(API+'oauth2/token',{method:'POST',body:new URLSearchParams(x)});
 async function token(frisch){
  if(!w.refresh)throw fehler('Getrennt','Die Dropbox ist nicht verbunden.');
  if(!frisch&&zugang&&Date.now()<bis)return zugang;
  return holt=holt||(async()=>{
   const r=await marke({grant_type:'refresh_token',refresh_token:w.refresh,client_id:w.key}),d=await r.json().catch(()=>({}));
   if(r.status===400||r.status===401){delete w.refresh;w.verloren=true;merke();throw fehler('Getrennt','Die Verbindung zur Dropbox gilt nicht mehr. Verbinde sie unten unter „Dropbox“ neu.')}
   if(!r.ok)throw fehler('Dropbox','Die Dropbox antwortet gerade nicht. Versuch es gleich noch einmal.');
   // Eine Stunde Reserve, damit auch große Dateien damit fertig werden
   zugang=d.access_token;bis=Date.now()+Math.max(60,d.expires_in-3600)*1000;return zugang;
  })().finally(()=>holt=null);
 }
 async function ruf(weg,arg){
  for(let mal=0;;mal++){
   const r=await netz(API+'2/'+weg,{method:'POST',headers:{Authorization:'Bearer '+await token(mal===1),'Content-Type':'application/json'},body:JSON.stringify(arg)});
   if(r.ok)return r.json();
   const d=await r.json().catch(()=>({})),s=d.error_summary||'';
   if(/missing_scope/.test(s))throw fehler('Rechte','Der Dropbox fehlen noch die Häkchen bei „files.metadata.read“ und „files.content.read“ (Reiter Permissions, danach Submit). Trenne die Dropbox hier danach einmal und verbinde sie neu.');
   if(r.status===401&&!mal)continue;
   if((r.status===429||r.status>=500)&&mal<4){await pause(Math.min(20,+r.headers.get('Retry-After')||mal+1)*1000);continue}
   if(/not_found/.test(s))throw fehler('Weg','Diesen Ordner gibt es in der Dropbox nicht mehr. Wähle ihn unten unter „Dropbox“ neu aus.');
   throw fehler('Dropbox','Die Dropbox meldet einen Fehler ('+(s||r.status)+').');
  }
 }
 async function liste(path,recursive){
  let d=await ruf('files/list_folder',{path,recursive,limit:2000}),l=d.entries;
  while(d.has_more){d=await ruf('files/list_folder/continue',{cursor:d.cursor});l=l.concat(d.entries)}
  return l;
 }
 // Ein Stück einer Datei (oder ohne b die ganze). Wie beim Laden abwechselnd auf beiden Wegen der Dropbox
 const links=new Map;
 async function stueck(id,a,b){
  for(let mal=0;;mal++){
   try{
    const bereich=b?{Range:`bytes=${a}-${b-1}`}:{};let r;
    if(mal%2){
     if(!links.has(id))links.set(id,(await ruf('files/get_temporary_link',{path:id})).link);
     r=await fetch(links.get(id),{headers:bereich});
    }else r=await fetch('https://content.dropboxapi.com/2/files/download',{method:'POST',headers:{Authorization:'Bearer '+await token(),'Dropbox-API-Arg':JSON.stringify({path:id}),...bereich}});
    if(r.ok&&(!b||r.status===206))return await r.arrayBuffer();
    r.body?.cancel().catch(()=>{});throw new Error('Status '+r.status);
   }catch(x){if(mal>3||x.name==='Getrennt'||x.name==='Rechte')throw x.name==='Getrennt'||x.name==='Rechte'?x:fehler('Netz',x.message);await pause(400*(mal+1))}
  }
 }
 const SICHER='/Sicherung/',ERLAUBT=/^(Nachtkino-Sicherung \d{4}-\d\d-\d\d [A-Za-z]+|Hörstellen|Lesestellen)\.json$/;
 const pfad=name=>{if(!ERLAUBT.test(name))throw fehler('Name','Unerlaubter Dateiname: '+name);return SICHER+name};
 // Kopfzeilen dürfen nur ASCII enthalten
 const kopf=o=>JSON.stringify(o).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
 const ohneRecht=()=>{w.schreiben=false;merke();return fehler('Schreibrecht','Der Dropbox fehlt noch das Schreibrecht.')};
 return{
  // Schreibrecht gibt es erst nach dem Häkchen bei files.content.write und neuem Verbinden
  schreibt:()=>!!w.refresh&&w.schreiben!==undefined&&w.schreiben!==false,
  // rev: nur überschreiben, wenn die Datei noch diese Fassung hat ('' = es darf noch keine geben), ohne rev immer. false: Inzwischen hat ein anderes Gerät geschrieben
  async schreib(name,text,rev){
   const arg={path:pfad(name),mode:rev===undefined?'overwrite':rev?{'.tag':'update',update:rev}:'add',strict_conflict:rev!==undefined,autorename:false,mute:true},body=new Blob([text],{type:'application/octet-stream'});
   for(let mal=0;;mal++){
    let r;try{r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+await token(mal===1),'Content-Type':'application/octet-stream','Dropbox-API-Arg':kopf(arg)},body})}
    catch(x){if(x.name==='Getrennt'||mal>3)throw x.name==='Getrennt'?x:fehler('Netz','Keine Verbindung zur Dropbox.');await pause(700*(mal+1));continue}
    if(r.ok)return r.json();
    const t=await r.text().catch(()=>'');
    if(/missing_scope/.test(t))throw ohneRecht();
    if(r.status===409&&/conflict/.test(t)&&rev!==undefined)return false;
    if(/insufficient_space/.test(t))throw fehler('Voll','Deine Dropbox ist voll.');
    if((r.status===401&&mal<2)||((r.status===429||r.status>=500)&&mal<4)){await pause(r.status===401?0:1000*(mal+1));continue}
    throw fehler('Dropbox','Die Dropbox meldet einen Fehler ('+r.status+').');
   }
  },
  // null: gibt es noch nicht. Ist die Fassung gleich geblieben (rev), kommt kein Text mit
  async lies(name,rev){
   let m;try{m=await ruf('files/get_metadata',{path:pfad(name)})}catch(x){if(x.name==='Weg')return null;throw x}
   if(m.rev===rev)return{rev};
   links.delete(m.id);return{rev:m.rev,text:new TextDecoder().decode(await stueck(m.id))};
  },
  async sicherungen(){
   let l;try{l=await liste('/Sicherung',false)}catch(x){if(x.name==='Weg')return[];throw x}
   return l.filter(e=>e['.tag']==='file'&&ERLAUBT.test(e.name.normalize())&&/^Nachtkino/.test(e.name)).map(e=>({id:e.id,name:e.name,size:e.size,tag:e.name.slice(20,30),geraet:e.name.slice(31,-5)})).sort((a,b)=>a.tag<b.tag?1:a.tag>b.tag?-1:a.geraet.localeCompare(b.geraet));
  },
  loescheSicherung:name=>ruf('files/delete_v2',{path:pfad(name)}),
  // Neu verbinden, ohne die alte Verbindung vorher zu verlieren. Ein angefangener Versuch gilt weiter
  erneuere(){if(!w.pruef){w.pruef=b64(crypto.getRandomValues(new Uint8Array(48)));merke()}return this.adresse()},
  ganz:id=>stueck(id),
  // Sieht für die Leser von Kapiteln und Covern aus wie eine Datei, holt aber nur die Stellen, die sie ansehen
  fern(d){
   let ab=0,puffer=new ArrayBuffer(0);
   const hol=async(a,b)=>{
    if(b<=a)return new ArrayBuffer(0);
    if(a<ab||b>ab+puffer.byteLength){puffer=await stueck(d.id,a,Math.min(d.size,Math.max(b,a+65536)));ab=a}
    return puffer.slice(a-ab,b-ab);
   };
   const teil=(a,b)=>({size:b-a,arrayBuffer:()=>hol(a,b),slice:(x=0,y=b-a)=>teil(Math.min(b,a+x),Math.min(b,a+y))});
   return Object.assign(teil(0,d.size),{name:d.name});
  },
  // verloren: Der Zugang gilt nicht mehr, ohne dass man ihn hier getrennt hat. Dann bleibt alles sichtbar und die App bittet ums neue Verbinden
  verbunden:()=>!!w.refresh,verloren:()=>!w.refresh&&!!w.verloren,wartet:()=>!w.refresh&&!!w.pruef,schluessel:()=>w.key||'',token,
  // Adresse der Freigabe-Seite. Sie zeigt am Ende einen Code, den man in die App einfügt
  async beginne(key){
   w.key=key;w.pruef=b64(crypto.getRandomValues(new Uint8Array(48)));merke();return this.adresse();
  },
  async adresse(){
   const c=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(w.pruef)));
   return'https://www.dropbox.com/oauth2/authorize?'+new URLSearchParams({client_id:w.key,response_type:'code',token_access_type:'offline',code_challenge:c,code_challenge_method:'S256'});
  },
  async schliesseAb(code){
   const r=await marke({grant_type:'authorization_code',code,client_id:w.key,code_verifier:w.pruef}),d=await r.json().catch(()=>({}));
   if(!r.ok||!d.refresh_token)throw fehler('Code',d.error==='invalid_grant'?'Der Code passt nicht oder ist abgelaufen. Hol dir über „Dropbox öffnen“ einen neuen.':'Die Dropbox hat abgelehnt: '+(d.error_description||d.error||r.status));
   w.refresh=d.refresh_token;zugang=d.access_token;bis=Date.now()+Math.max(60,d.expires_in-3600)*1000;delete w.pruef;delete w.verloren;
   w.schreiben=typeof d.scope==='string'?/\bfiles\.content\.write\b/.test(d.scope):null;merke();
  },
  vonVorn(){delete w.pruef;merke()},
  async trenne(){try{await ruf('auth/token/revoke',null)}catch(_){}delete w.refresh;delete w.pruef;delete w.verloren;delete w.schreiben;zugang='';merke()},
  ordner:k=>w.ordner[k]||null,
  setzeOrdner(k,o){w.ordner[k]=o;merke()},
  // Für die Sicherung: Schlüssel und Ordner, aber nie der Zugang selbst
  sicherung:()=>w.key?{key:w.key,ordner:w.ordner}:undefined,
  einspielen(s){if(!s||typeof s.key!=='string'||w.key&&w.key!==s.key)return;w.key=s.key;for(const k in s.ordner||{})if(!w.ordner[k]&&typeof s.ordner[k]?.id==='string'&&typeof s.ordner[k].name==='string')w.ordner[k]={id:s.ordner[k].id,name:s.ordner[k].name};merke()},
  async unterordner(id){return(await liste(id,false)).filter(e=>e['.tag']==='folder').map(e=>({id:e.id,name:e.name})).sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true}))},
  // Alle Dateien im Ordner und in seinen Unterordnern. ort ist der Unterordner, leer heißt direkt im Ordner. am: seit wann die Dropbox die Datei so hat
  async dateien(id){
   const wurzel=id?(await ruf('files/get_metadata',{path:id})).path_display:'';
   return(await liste(id,true)).filter(e=>e['.tag']==='file'&&e.is_downloadable!==false).map(e=>{
    const p=(e.path_display||'').slice(wurzel.length).split('/').filter(Boolean).slice(0,-1);
    return{wolke:true,id:e.id,name:e.name,size:e.size,am:Date.parse(e.server_modified)||0,ort:p};
   });
  }
 };
})();
