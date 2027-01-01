// Bücher (EPUB): eigener Speicher, Liste aus der Dropbox, Bücherregal, Cover-Ansicht und Lesestellen. Gelesen wird in leser.js, die Dateien öffnet epub.js.
// Eigene Datenbank „nachtkino-buecher“, damit an Musik, Hörbüchern und Videos nichts hängt. Das id eines Buchs ist sein Dateiname in Kleinbuchstaben:
// So bleibt die Lesestelle, auch wenn Kati ein Buch in Calibre ändert und unter demselben Namen noch einmal in die Dropbox legt
const Buecher=(()=>{
 const $=i=>document.getElementById(i),lies=(k,d)=>{try{return JSON.parse(localStorage.getItem('kino_'+k))??d}catch(_){return d}},merk=(k,w)=>{try{localStorage.setItem('kino_'+k,JSON.stringify(w))}catch(_){}};
 const eben=s=>String(s||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 let K={},esc=s=>s,liste=[],da=false,eigen=new Map,sicht=lies('buecher_sicht','regal'),sort=lies('buecher_sort','autor'),filter='alle',suche='',offeneReihe='',rollVor=0;

 // ---------- Speicher
 let dbP;
 const db=()=>dbP||(dbP=new Promise((ok,nein)=>{
  const r=indexedDB.open('nachtkino-buecher',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('buecher',{keyPath:'id'});r.result.createObjectStore('dateien')};
  r.onsuccess=()=>{r.result.onclose=()=>dbP=null;ok(r.result)};r.onerror=()=>{dbP=null;nein(r.error)};
 }));
 async function tx(lager,art,tu){
  const lauf=async()=>{const d=await db();return new Promise((ok,nein)=>{const t=d.transaction(lager,art),r=tu(t.objectStore(lager));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>nein(t.error||new Error('Speicher abgebrochen'))})};
  try{return await lauf()}catch(e){if(e.name!=='InvalidStateError'&&e.name!=='UnknownError')throw e;dbP=null;return lauf()}
 }
 const sichere=b=>tx('buecher','readwrite',s=>s.put(b)),datei=b=>tx('dateien','readonly',s=>s.get(b.id));

 // ---------- Angaben zum Buch. ang sind Katis eigene Änderungen, sie gehen vor
 const a=(b,k)=>b.ang?.[k]??b[k];
 const voll=b=>a(b,'titel')||b.name.replace(/\.epub$/i,'');
 const sauber=t=>t.replace(/\s*\((German Edition|Deutsche Ausgabe|Kriminalroman|Roman|Thriller)\)/gi,'').replace(/\s*[:.–-]\s*(Roman|Thriller|Kriminalroman|Krimi|Psychothriller)$/i,'').replace(/_ /g,': ').trim();
 const autor=b=>(a(b,'autor')||'Unbekannt').replace(/\b(\p{Lu}\.)(?=\p{Lu})/gu,'$1 '),erster=b=>autor(b).split(', ')[0],nachname=n=>n.replace(/,? (jr|sr)\.?$/i,'').split(' ').at(-1);
 const reihe=b=>a(b,'reihe')||'',teil=b=>+a(b,'nr')||0;
 // Genres sind Katis Schlagwörter aus Calibre, so wie sie im EPUB stehen („deutsche Bücher“, „Young Adult Fantasy“). Nur ohne Schlagwörter gilt das erratene Genre.
 // ang.tags ist die eigene Auswahl in der App, ang.genres die aus Fassung 64 und 65 (nur die acht festen)
 const tagNamen=new Map,tagName=t=>{const k=eben(t);if(!tagNamen.has(k))tagNamen.set(k,Reihen.GENRES.find(g=>eben(g)===k)||t.charAt(0).toUpperCase()+t.slice(1));return tagNamen.get(k)};
 const tags=b=>[...new Set(String(b.faecher||'').split(', ').map(t=>t.trim()).filter(t=>eben(t)).map(tagName))];
 const genres=b=>b.ang?.tags?b.ang.tags.map(tagName):b.ang?.genres?[...new Set([...b.ang.genres,...tags(b).filter(t=>!Reihen.GENRES.includes(t))])]:tags(b).length?tags(b):b.genres||[];
 // Für die Deko zählt, welches der festen Genres dahintersteckt
 const grundVon=new Map,grund=g=>{if(!grundVon.has(g))grundVon.set(g,Reihen.GENRES.includes(g)?g:Reihen.ausFeld(g)[0]||'');return grundVon.get(g)},grundGenres=b=>{const l=[...new Set(genres(b).map(grund).filter(Boolean))];return l.length?l:b.genres||[]};
 const stand=b=>b.p||0,begonnen=b=>!b.gelesen&&stand(b)>.002;
 // Auf dem Rücken steht nur, was das Buch von den anderen der Reihe unterscheidet: „Der Stein der Weisen“ statt „Harry Potter und der Stein der Weisen“
 let vorn=new Map,doppelt=new Set;
 function kurz(b){
  let t=sauber(voll(b)).split(': ')[0];const v=vorn.get(eben(reihe(b)||erster(b)));
  if(v&&t.startsWith(v)&&t.length>v.length+2)t=t.slice(v.length);
  return t.charAt(0).toUpperCase()+t.slice(1);
 }
 function ordnen(){
  const g=new Map;for(const b of liste){const k=eben(reihe(b)||erster(b));g.has(k)||g.set(k,[]);g.get(k).push(sauber(voll(b)))}
  vorn=new Map;doppelt=new Set;const nr=new Map;for(const b of liste)if(reihe(b)&&teil(b)){const r=eben(sauber(reihe(b))),k=r+'|'+teil(b);if(nr.has(k)&&nr.get(k)!==spr(b))doppelt.add(r);nr.set(k,spr(b))}
  for(const[k,l]of g){if(l.length<3)continue;let p=l[0];for(const t of l)while(!t.startsWith(p))p=p.slice(0,-1);const m=/^.*( und | - |: | – )/.exec(p);if(m&&m[0].length>4)vorn.set(k,m[0])}
 }
 const seiten=b=>Math.max(1,Math.round((b.zeichen||3e5)/15000)*10);
 const teilText=b=>reihe(b)?sauber(reihe(b))+(teil(b)?', Teil '+String(teil(b)).replace('.',','):''):'';

 // ---------- Cover und Farbe des Rückens
 const hex=c=>'#'+c.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
 const hell=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},kon=(x,y)=>{const[p,q]=[hell(x),hell(y)].sort((a,b)=>b-a);return(p+.05)/(q+.05)};
 function hsl([r,g,b]){r/=255;g/=255;b/=255;const x=Math.max(r,g,b),n=Math.min(r,g,b),l=(x+n)/2,d=x-n;if(!d)return[0,0,l];const s=l>.5?d/(2-x-n):d/(x+n);return[(x===r?(g-b)/d+(g<b?6:0):x===g?(b-r)/d+2:(r-g)/d+4)/6,s,l]}
 function rgb(h,s,l){const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t=(t+1)%1;return 255*(t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p)};return[f(h+1/3),f(h),f(h-1/3)]}
 // Die kräftigste Farbe des Covers, für die Nacht etwas gedämpft, dazu eine Schriftfarbe mit genug Kontrast
 function farben(c){
  const d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data,m=new Map;
  for(let i=0;i<d.length;i+=4){const k=d[i]>>5<<6|d[i+1]>>5<<3|d[i+2]>>5,e=m.get(k)||[0,0,0,0];e[0]++;e[1]+=d[i];e[2]+=d[i+1];e[3]+=d[i+2];m.set(k,e)}
  const l=[...m.values()].map(e=>({n:e[0],c:[e[1]/e[0],e[2]/e[0],e[3]/e[0]]})).map(x=>{const[,s,li]=hsl(x.c);return{...x,w:x.n*(.35+s*(1-Math.abs(2*li-1))*2.2)}}).sort((a,b)=>b.w-a.w);
  let[h,s,li]=hsl(l[0].c);li=Math.min(Math.max(li,.15),s<.35?.5:.4);s=Math.min(s,.55);let f=rgb(h,s,li);const H=[250,240,214],D=[24,18,14];let t=kon(f,H)>=4.5?H:D;
  if(kon(f,t)<4.5){f=rgb(h,s,li*.78);t=kon(f,H)>kon(f,D)?H:D}
  return{f:hex(f),t:hex(t)};
 }
 async function bildKlein(blob){
  const u=URL.createObjectURL(blob);
  try{
   const i=new Image;i.src=u;await i.decode();let w=i.naturalWidth,h=i.naturalHeight,x=0,y=0;if(!w||!h)return null;
   if(w/h>2/3){x=(w-h*2/3)/2;w=h*2/3}else{y=(h-w*1.5)/2;h=w*1.5}
   const c=document.createElement('canvas');c.width=300;c.height=450;const g=c.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,300,450);g.imageSmoothingQuality='high';g.drawImage(i,x,y,w,h,0,0,300,450);
   const k=document.createElement('canvas');k.width=40;k.height=60;k.getContext('2d').drawImage(c,0,0,40,60);
   const r={bild:c.toDataURL('image/jpeg',.82),farbe:farben(k)};c.width=c.height=k.width=0;return r;
  }catch(_){return null}finally{URL.revokeObjectURL(u)}
 }
 // Titel, Reihe, Genre und Cover aus dem EPUB, ganz oder stückweise aus der Dropbox
 async function einlesen(b,quelle){
  const e=await Epub.oeffne(quelle),x=e.angaben();
  Object.assign(b,{titel:sauber(x.titel)||b.name.replace(/\.epub$/i,''),autor:x.autor,reihe:x.reihe,nr:x.nr,sprache:x.sprache,klappe:x.klappe.length>40?x.klappe:'',zeichen:x.zeichen,faecher:x.faecher,bekannt:b.size});
  b.genres=Reihen.ausFeld(x.faecher);if(!b.genres.length){const r=Reihen.raten({titel:b.titel,namen:[b.name],autor:b.autor,genre:x.faecher});b.genres=r.g?r.g.split(', '):[];if(!b.reihe&&r.r){b.reihe=r.r.replace(/ \([^)]*\)$/,'');b.nr=r.n||0}}
  let bi=null;try{const q=await e.bild();bi=q&&await bildKlein(q)}catch(z){if(z.name==='Netz')throw z}
  b.bild=bi?.bild||'';b.farbe=bi?.farbe||{f:'#4a3b57',t:'#faf0d6'};delete b.fehler;
 }

 // ---------- Dropbox
 let laeuft=false,nochmal=false,zeit=0,malT=0;
 const bald=()=>{if(!malT)malT=setTimeout(()=>{malT=0;if(K.aktiv())K.zeichne()},600)};
 const istDeko=d=>d.ort.some(o=>/^deko$/i.test(o))&&/\.(png|webp|jpe?g)$/i.test(d.name);
 async function auffrischen(sofort){
  if(!da||!Wolke.verbunden()||!navigator.onLine)return;if(laeuft){nochmal=nochmal||!!sofort;return}if(!sofort&&Date.now()-zeit<300000)return;
  laeuft=true;
  try{
   // Ein Ordner „Bücher“ oder „EPUB“ wird von selbst gefunden
   if(!Wolke.ordner('lesen')){const o=(await Wolke.unterordner('')).find(o=>/^(b(ü|ue)cher|e-?books?|epubs?)$/i.test(o.name.normalize('NFC')));if(!o)return;Wolke.setzeOrdner('lesen',{id:o.id,name:o.name})}
   const alle=await Wolke.dateien(Wolke.ordner('lesen').id);zeit=Date.now();
   const dort=new Map;for(const d of alle)if(/\.epub$/i.test(d.name)&&d.size&&!/^\._/.test(d.name)){const id=d.name.normalize('NFC').toLowerCase();if(!dort.has(id))dort.set(id,d)}
   for(const[id,d]of dort){
    let b=liste.find(b=>b.id===id);
    if(!b){b={id,name:d.name.normalize('NFC'),dazu:d.am||Date.now(),p:0};liste.push(b);stelleAnwenden(b)}
    if(b.wolke?.id!==d.id||b.size!==d.size||b.am!==d.am){b.wolke={id:d.id,size:d.size};b.am=d.am;b.size=d.size;await sichere(b)}
   }
   for(const b of[...liste])if(b.wolke&&!dort.has(b.id)){delete b.wolke;if(b.lokal)await sichere(b);else{liste=liste.filter(x=>x!==b);await tx('buecher','readwrite',s=>s.delete(b.id))}}
   ordnen();bald();abgleich();await dekoHolen(alle.filter(istDeko));await fuellen();
  }catch(x){if(x.name==='Weg')zeit=Date.now();console.warn('Bücher aus der Dropbox',x.message)}
  finally{laeuft=false;if(nochmal){nochmal=false;auffrischen(true)}}
 }
 // Was noch keine Angaben hat oder in der Dropbox neuer ist, drei Bücher gleichzeitig
 async function fuellen(){
  const l=liste.filter(b=>b.wolke&&b.bekannt!==b.size&&b.fehler!==b.size);let netz=null;
  const nimm=async()=>{for(let b;!netz&&(b=l.shift());){
   try{await einlesen(b,Wolke.fern({id:b.wolke.id,size:b.size,name:b.name}))}catch(x){if(x.name==='Netz'||x.name==='Getrennt'||x.name==='Rechte'){netz=x;return}b.fehler=b.size;b.warum=x.message}
   await sichere(b);ordnen();bald();
  }};
  await Promise.all([nimm(),nimm(),nimm()]);if(netz)throw netz;
 }
 // Eigene Deko aus „Bücher/Deko“: Heißt ein Bild wie eine Reihe oder ein Autor, steht es dort im Fach („Harry Potter.png“). Liegt nur in der Dropbox, nicht auf GitHub
 async function dekoHolen(l){
  for(const d of l){
   const k=d.name.normalize('NFC').replace(/\.\w+$/,'');if(eigen.get(k)?.am===d.am)continue;
   try{const x=await dekoKlein(new Blob([await Wolke.ganz(d.id)]));if(x){x.am=d.am;eigen.set(k,x);await tx('dateien','readwrite',s=>s.put(x,'deko:'+k));bald()}}catch(x){console.warn('Deko',d.name,x.message)}
  }
  const gut=new Set(l.map(d=>d.name.normalize('NFC').replace(/\.\w+$/,'')));for(const k of[...eigen.keys()])if(!gut.has(k)){eigen.delete(k);await tx('dateien','readwrite',s=>s.delete('deko:'+k))}
 }
 // Durchsichtigen Rand abschneiden und verkleinern
 async function dekoKlein(blob){
  const u=URL.createObjectURL(blob);
  try{
   const i=new Image;i.src=u;await i.decode();const f=Math.min(1,700/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas'),w=c.width=Math.round(i.naturalWidth*f),h=c.height=Math.round(i.naturalHeight*f),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,w,h);
   const d=g.getImageData(0,0,w,h).data;let l=w,r=0,o=h,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>40){if(x<l)l=x;if(x>r)r=x;if(y<o)o=y;if(y>n)n=y}
   if(r<=l||n<=o)return null;const bw=r-l+1,bh=n-o+1,k=Math.min(1,330/bh),z=document.createElement('canvas');z.width=Math.round(bw*k);z.height=Math.round(bh*k);z.getContext('2d').drawImage(c,l,o,bw,bh,0,0,z.width,z.height);
   return{bild:z.toDataURL('image/webp',.86),w:z.width,h:z.height};
  }catch(_){return null}finally{URL.revokeObjectURL(u)}
 }
 async function laden(b){
  const d=await Wolke.ganz(b.wolke.id);if(d.byteLength!==b.size)throw new Error('Das Buch kam nicht vollständig an. Versuch es noch einmal.');
  await tx('dateien','readwrite',s=>s.put(d,b.id));b.lokal=b.size;if(b.bekannt!==b.size)await einlesen(b,new Blob([d]));await sichere(b);return d;
 }
 // Vom Gerät ausgewählte EPUBs
 async function nimm(files){
  let gut=0,letztes;const schlecht=[];
  for(const f of files){
   const id=f.name.normalize('NFC').toLowerCase(),alt=liste.find(b=>b.id===id),b=alt||{id,name:f.name.normalize('NFC'),dazu:Date.now(),p:0};
   try{const d=await f.arrayBuffer(),war=b.size;b.size=f.size;await einlesen(b,new Blob([d]));if(alt?.wolke)b.size=war;await tx('dateien','readwrite',s=>s.put(d,id));b.lokal=f.size;if(!alt){liste.push(b);stelleAnwenden(b)}await sichere(b);gut++;letztes=b}
   catch(x){schlecht.push(f.name+': '+(x.name==='QuotaExceededError'?'Der Speicher ist voll.':x.message))}
  }
  ordnen();K.zeichne();K.melde(schlecht.length?schlecht[0]+(schlecht.length>1?` (und ${schlecht.length-1} weitere)`:''):gut===1?`„${kurz(letztes)}“ steht im Regal`:gut+' Bücher stehen im Regal',!!schlecht.length);
 }

 // ---------- Lesestellen zwischen den Geräten: eine eigene kleine Datei, je Buch gewinnt der neueste Stand
 const STELLEN='Lesestellen.json';let rev,karte={},stLaeuft=false,stNochmal=false,stT=0;
 const zettel=b=>({k:b.k||0,o:b.o||0,p:Math.round(stand(b)*1e4)/1e4,g:b.gelesen?1:0,f:b.fav?1:0,z:b.zeichenL||[],a:b.ang,l:b.zuletzt||0,t:b.standAm||0});
 function anwenden(b,x){
  b.k=+x.k||0;b.o=+x.o||0;b.p=Math.min(1,Math.max(0,+x.p||0));b.gelesen=!!x.g;b.fav=!!x.f;b.zeichenL=Array.isArray(x.z)?x.z.filter(z=>Number.isFinite(z?.k)&&Number.isFinite(z?.o)).map(z=>({k:z.k,o:z.o,t:String(z.t||'').slice(0,200),am:+z.am||0})):[];
  if(x.a&&typeof x.a==='object'){const q={};for(const k of['titel','autor','reihe'])if(typeof x.a[k]==='string')q[k]=x.a[k].slice(0,200);if(Number.isFinite(x.a.nr))q.nr=x.a.nr;if(Array.isArray(x.a.tags))q.tags=x.a.tags.filter(g=>typeof g==='string'&&eben(g)).map(g=>g.slice(0,80)).slice(0,40);if(Array.isArray(x.a.genres))q.genres=x.a.genres.filter(g=>Reihen.GENRES.includes(g));b.ang=q}else delete b.ang;
  b.zuletzt=+x.l||0;b.standAm=+x.t||0;delete b.s;
 }
 function stelleAnwenden(b){const x=karte[b.id]||lies('lesestellen',{})[b.id];if(x&&x.t>(b.standAm||0))anwenden(b,x)}
 function geaendert(b){b.standAm=Date.now();sichere(b).catch(x=>console.warn('Buch',x));clearTimeout(stT);stT=setTimeout(abgleich,4000)}
 async function abgleich(){
  clearTimeout(stT);if(!da||!Wolke.schreibt()||!navigator.onLine||!liste.length)return;if(stLaeuft){stNochmal=true;return}
  stLaeuft=true;
  try{
   for(let mal=0;mal<4;mal++){
    const d=await Wolke.lies(STELLEN,rev);if(!d){rev='';karte={}}else if(d.text!==undefined){let x={};try{x=JSON.parse(d.text)||{}}catch(_){}karte=x.buecher&&typeof x.buecher==='object'?x.buecher:{};rev=d.rev}
    let hoch=false,neu=false;
    for(const b of liste){
     const x=karte[b.id],t=b.standAm||0;
     if(x&&x.t>t+500){if(Leser.buch()===b)continue;anwenden(b,x);await sichere(b);neu=true}
     else if(t&&(!x||t>x.t+500)){karte[b.id]=zettel(b);hoch=true}
    }
    if(neu){ordnen();bald()}if(!hoch)break;
    const r=await Wolke.schreib(STELLEN,JSON.stringify({art:'nachtkino-lesestellen',buecher:karte}),rev);if(r){rev=r.rev;break}rev=undefined;
   }
  }catch(x){rev=undefined;console.warn('Lesestellen',x.message)}
  finally{stLaeuft=false;if(stNochmal){stNochmal=false;stT=setTimeout(abgleich,1500)}}
 }

 // ---------- Regal: Maße der Bilder (Breite, Höhe der Datei, Höhe im Fach)
 const BILD={kristall:[206,330,96],schneeeule:[218,330,100],trank:[211,330,74],lupe:[299,330,80],hut:[406,316,54],rabe:[228,330,112],schaedel:[230,330,66],sanduhr:[180,330,86],schach:[267,330,72],saturn:[352,330,80],kuerbis:[328,330,80],globus:[222,330,92],mikroskop:[182,330,88],kompass:[160,330,78],bueste:[213,330,98],tinte:[255,330,82],briefe:[444,330,50],flakon:[230,330,78],kerze:[303,330,74],tasse:[476,330,42],efeu:[385,330,88],kamera:[218,330,78],grammophon:[243,330,96],katze:[560,306,54],telefon:[145,330,96],uhr:[279,330,76],goldkugel:[245,330,86],zauberstab:[620,104,24]};
 const KAT={Fantasy:['kristall','zauberstab','trank','schneeeule','goldkugel'],Krimi:['hut','lupe','schach'],Thriller:['rabe','schaedel','sanduhr'],Romance:['briefe','flakon'],'Science-Fiction':['saturn'],Horror:['kuerbis'],'Historische Romane':['tinte','bueste'],Sachbuch:['globus','mikroskop','kompass'],'':['kerze','efeu','kamera','tasse','grammophon']};
 const ZUREIHE=[[/harry potter|hogwarts/i,'goldkugel'],[/harry potter|hogwarts/i,'zauberstab'],[/strike/i,'telefon'],[/edelstein|outlander|time travel|zeitreise/i,'uhr']];
 const SCHEIN={kerze:[.2,130],kuerbis:[.6,130],laterne:[.72,150]},breit=n=>{const m=n.bild?[n.w,n.h,Math.min(84,92*n.h/n.w)]:BILD[n];return Math.round(m[0]*m[2]/m[1])};
 const schein=(n,w,h)=>SCHEIN[n]?`<i class="schein" style="left:${Math.round(w/2-SCHEIN[n][1]/2)}px;top:${Math.round(h*SCHEIN[n][0]-SCHEIN[n][1]/2)}px;width:${SCHEIN[n][1]}px;height:${SCHEIN[n][1]}px"></i>`:'';
 const figur=n=>{const w=breit(n),h=Math.round(n.bild?Math.min(84,92*n.h/n.w):BILD[n][2]);return`<span class="figur${n==='katze'?' katze':n==='rabe'?' rabe':''}" style="width:${w}px;height:${h}px">${schein(n,w,h)}<img src="${n.bild?n.bild:`regal/${n}.webp`}" width="${w}" height="${h}" alt="" draggable="false"></span>`};
 const streu=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
 let mess;const textBreite=(t,g)=>{mess=mess||document.createElement('canvas').getContext('2d');mess.font=`700 ${g}px "Alegreya Sans",sans-serif`;return mess.measureText(t).width};
 const rueckenBreite=b=>Math.round(Math.min(58,Math.max(24,17+(b.zeichen||4e5)/1e6*11.6)));
 function ruecken(b){
  const w=rueckenBreite(b),t=kurz(b);let h=150+streu(reihe(b)||b.id)%5*5,g=14,zwei=false;
  while(g>11&&textBreite(t,g)>h-34)g-=.5;
  if(textBreite(t,g)>h-34){h=175;g=12;while(g>10.5&&textBreite(t,g)>h-32)g-=.5;if(textBreite(t,g)>h-32&&w>=32){zwei=true;g=12}}
  const s=b.farbe||{f:'#4a3b57',t:'#faf0d6'};
  return`<button class="ruecken ${streu(reihe(b)||b.id)%2?'leder':'leinen'}${b.lokal?'':' blass'}" data-b="${esc(b.id)}" aria-label="${esc(voll(b)+', '+autor(b))}" style="width:${w}px;height:${h}px;--f:${s.f};--t:${s.t}">${begonnen(b)?'<i class="band"></i>':''}<span${zwei?' class="zwei"':''} style="font-size:${g}px">${esc(t)}</span></button>`;
 }
 const cover=(b,kl='')=>b.bild?`<img class="cover ${kl}" src="${esc(b.bild)}" alt="" draggable="false">`:`<span class="cover leer ${kl}" style="--f:${b.farbe?.f||'#4a3b57'}"><b>${esc(kurz(b))}</b><small>${esc(erster(b))}</small></span>`;
 const brett=(inhalt,schild,mehr='')=>`<div class="fach">${mehr}<div class="reihe">${inhalt}</div></div><div class="brett">${schild?`<span>${esc(schild)}</span>`:''}</div>`;

 const nachAutor=(x,y)=>nachname(erster(x)).localeCompare(nachname(erster(y)),'de')||erster(x).localeCompare(erster(y),'de')||reihe(x).localeCompare(reihe(y),'de')||teil(x)-teil(y)||voll(x).localeCompare(voll(y),'de',{numeric:true});
 const ohneArtikel=t=>t.replace(/^(der|die|das|ein|eine|the|a|an) /i,''),nachTitel=(x,y)=>ohneArtikel(sauber(voll(x))).localeCompare(ohneArtikel(sauber(voll(y))),'de',{numeric:true});
 const SORT={autor:['Nach Autor',nachAutor],genre:['Nach Genre',nachAutor],titel:['Nach Titel',nachTitel],neu:['Neueste zuerst',(x,y)=>(y.dazu||0)-(x.dazu||0)||nachAutor(x,y)],zuletzt:['Zuletzt gelesen',(x,y)=>(y.zuletzt||0)-(x.zuletzt||0)||nachAutor(x,y)]};
 // Nach Genre sortiert steht ein Buch bei jedem seiner Genres. Was für alle gezeigten Bücher gilt (bei Kati „Deutsche Bücher“), ordnet nichts und fällt weg,
 // was für mehr als die Hälfte gilt, kommt ans Ende
 function nachGenre(l){
  const z=new Map;for(const b of l)for(const g of genres(b))z.set(g,(z.get(g)||0)+1);const m=new Map;
  for(const b of l){const g=genres(b),e=g.filter(x=>z.get(x)<l.length);for(const k of e.length?e:g.length?g.slice(0,1):['']){m.has(k)||m.set(k,[]);m.get(k).push(b)}}
  const r=k=>!k?2:z.get(k)>l.length/2&&l.length>9?1:0;return[...m].map(([k,l])=>({k,l})).sort((x,y)=>r(x.k)-r(y.k)||x.k.localeCompare(y.k,'de'));
 }
 function auswahl(){
  const s=eben(suche);return liste.filter(b=>(b.bekannt||b.fehler||b.lokal)&&(filter==='alle'||filter==='da'&&b.lokal||filter==='box'&&!b.lokal||filter==='herz'&&b.fav||filter==='gelesen'&&b.gelesen||filter==='offen'&&!b.gelesen||filter.startsWith('g:')&&genres(b).includes(filter.slice(2)))&&(!s||eben([voll(b),autor(b),reihe(b)].join(' ')).includes(s))).sort(SORT[sort][1]);
 }
 // Gruppen auf Bretter verteilen. Ein Autor beginnt ein neues Fach, zwei kleine teilen sich eins
 function faecher(l,innen){
  const g=[];
  if(sort==='genre')g.push(...nachGenre(l));else for(const b of l){const ks=sort==='autor'?[erster(b)]:['*'];for(const k of ks){let x=g.find(x=>eben(x.k)===eben(k));if(!x)g.push(x={k,l:[]});x.l.push(b)}}
  const f=[];
  for(const{k,l}of g){
   // Nach Genre bleibt im ersten Fach rechts Platz für das Schild
   const laeufe=[[]];let w=0;for(const b of l){const x=rueckenBreite(b)+1;if(w+x>innen-(sort==='genre'&&k&&laeufe.length===1&&l.length>1?98:0)){laeufe.push([]);w=0}laeufe.at(-1).push(b);w+=x}
   const v=f.at(-1);
   if(sort==='autor'&&laeufe.length===1&&v&&v.fertig&&v.rest-w-16>=(l.length<3?10:70)){v.teile.push(l);v.namen.push(k);v.rest-=w+16;continue}
   laeufe.forEach((t,i)=>f.push({teile:[t],namen:[k],erstes:!i,fertig:true,rest:innen-t.reduce((s,b)=>s+rueckenBreite(b)+1,0)}));
  }
  return f;
 }
 function schildText(f){
  if(sort==='autor'){const n=f.namen;if(n.length===1)return n[0];const t=n.length===2?n.join(' und '):'';return t&&t.length<41?t:n.length===2?n.map(nachname).join(' und '):nachname(n[0])+' bis '+nachname(n.at(-1))}
  if(sort==='genre')return f.namen[0]||'Ohne Genre';
  if(sort==='titel'){const z=b=>ohneArtikel(sauber(voll(b))).charAt(0).toUpperCase(),l=f.teile[0],x=z(l[0]),y=z(l.at(-1));return x===y?x:x+' bis '+y}
  return'';
 }
 // Erst das eigene Stück einer Reihe, dann nach Genre, dann was überall passt. Nichts steht zweimal kurz hintereinander
 function schmuecke(fs){
  const texte=fs.map(f=>f.teile.flat().map(b=>[reihe(b),b.faecher,erster(b),voll(b)].join(' ')).join(' ')),fest=new Set(ZUREIHE.filter(([r])=>texte.some(t=>r.test(t))).map(x=>x[1])); // was einer Reihe gehört, steht nicht auch bei anderen
  let zuletzt=[],katze=false,licht=-9;const alt=n=>zuletzt.includes(n.bild||n),dran=n=>{zuletzt.push(n.bild||n);if(zuletzt.length>9)zuletzt.shift()};
  fs.forEach((f,i)=>{
   const l=f.teile.flat(),rest=f.rest-16,text=texte[i],e=eben(text);f.deko=[];f.haengt='';let platz=f.rest-8;
   const passt=n=>breit(n)<=platz&&!alt(n)&&!f.deko.includes(n),nimm=n=>{f.deko.push(n);platz-=breit(n)+12;dran(n)};
   if(sort==='genre'&&f.erstes&&f.namen[0]&&rest>=86){f.haengt='schild'}else if(rest>=150&&i-licht>4&&i>1){f.haengt='laterne';licht=i}
   const voll2=f.haengt?1:rest>330?4:rest>230?3:2;
   for(const[k,x]of[...eigen].sort((a,b)=>a[0].localeCompare(b[0],'de',{numeric:true})))if(f.deko.length<voll2&&e.includes(eben(k.replace(/\s*\d+$/,'')))&&passt(x))nimm(x);
   for(const[r,n]of ZUREIHE)if(f.deko.length<voll2&&r.test(text)&&passt(n))nimm(n);
   if(!katze&&i>1&&platz>=110&&f.deko.length<voll2&&!f.haengt){katze=true;nimm('katze')}
   const z=new Map;for(const b of l)for(const g of grundGenres(b))z.set(g,(z.get(g)||0)+1);const gs=sort==='genre'&&grund(f.namen[0])?[grund(f.namen[0])]:[...z].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
   for(const g of[...gs,''])for(const n of KAT[g]||[]){if(f.deko.length>=voll2)break;if(fest.has(n)&&n!=='zauberstab'||f.haengt&&BILD[n][2]>82)continue;if(passt(n)){nimm(n);if(voll2>1&&g!==''&&n!=='kristall')break}}
  });
 }
 // Größte Schrift, mit der der Name auf das Holzschild passt (bis zu drei Zeilen)
 function schildGroesse(t){
  textBreite('a',10);const w=t.split(/(?<=-)| /);
  for(let g=20;g>9;g-=.5){mess.font=`400 ${g}px "IM Fell DW Pica",serif`;const b=s=>mess.measureText(s).width;let z=1,x=0,gut=true;for(const s of w){const y=b(s);if(y>66)gut=false;if(x&&x+b(' ')+y>66){z++;x=y}else x+=(x?b(' '):0)+y}if(gut&&z*g<=44)return g}
  return 9.5;
 }
 function regalHtml(l,aussen){
  const innen=aussen-42,oben=filter==='alle'&&!suche;let h='';
  if(oben){
   const n=Math.max(2,Math.min(6,Math.floor((innen+20)/112)));let x=liste.filter(b=>begonnen(b)&&b.bekannt).sort((a,b)=>(b.zuletzt||0)-(a.zuletzt||0)).slice(0,n),t='Hier liest du gerade';
   if(!x.length){x=[...l].sort(SORT.neu[1]).slice(0,n);t=x.length?'Neu im Regal':''}
   const gr=Math.min(92,Math.floor((innen-20*(x.length-1))/Math.max(1,x.length)));
   h+=brett(x.map((b,i)=>`<button class="vorn" data-b="${esc(b.id)}" aria-label="${esc(voll(b))}" style="width:${i?Math.round(gr*.87):gr}px;transform:rotate(${[-1.5,1.5,-1,1][i%4]}deg)">${cover(b,b.lokal?'':'blass')}${begonnen(b)?'<i class="zeichen"></i>':''}</button>`).join(''),t).replace('class="reihe"','class="reihe vorne"').replace('class="fach"','class="fach hoch"');
  }
  const fs=faecher(l,innen);schmuecke(fs);
  h+=fs.map(f=>{
   const hang=f.haengt==='schild'?`<span class="haengt" style="right:${Math.max(12,Math.round(Math.min(f.rest-16,150)/2-40)+8)}px;width:84px;height:91px"><img src="regal/schild.webp" width="84" height="91" alt=""><b style="font-size:${schildGroesse(f.namen[0])}px">${esc(f.namen[0]).replace('-','-<wbr>')}</b></span>`:f.haengt==='laterne'?`<span class="haengt" style="right:24px;width:45px;height:104px">${schein('laterne',45,104)}<img src="regal/haengelaterne.webp" width="45" height="104" alt=""></span>`:'';
   return brett(f.teile.map(t=>`<div class="lauf">${t.map(ruecken).join('')}</div>`).join('')+(f.deko.length?`<div class="deko">${f.deko.map(figur).join('')}</div>`:''),schildText(f),hang);
  }).join('');
  return`<div class="regalGanz">${oben?'<div class="drache" aria-hidden="true"><img src="regal/drache.webp" width="214" height="159" alt="" draggable="false"></div>':''}<div class="regalHolz"><div class="brett krone"></div><i class="pfosten"></i><i class="pfosten r"></i>${oben?'<div class="lichter" aria-hidden="true"><i></i><i class="f1"></i><i class="f2"></i></div>':''}${h}</div></div>`;
 }
 const HOL='<svg viewBox="0 0 24 24"><path d="M12 5v11M7 11.500l5 5 5-5M6 20h12"/></svg>';
 const standText=b=>b.gelesen?'Gelesen':begonnen(b)?Math.max(1,Math.round(stand(b)*100))+' %':b.lokal?'Neu':'In der Dropbox';
 const kachel=(b,nr)=>`<button class="kachel${b.lokal?'':' blass'}" data-b="${esc(b.id)}"><span class="bildF">${cover(b)}${b.lokal?'':`<span class="hol">${HOL}</span>`}</span><b>${esc(kurz(b))}</b><small>${nr===true&&teil(b)?'Teil '+nrText(b)+(b.lokal?', '+standText(b):''):standText(b)}</small></button>`;
 // ---------- Reihen in der Cover-Ansicht: gestapelt wie bei den Hörbüchern, ein Tipp öffnet sie
 const nrText=b=>String(teil(b)).replace('.',','),inFolge=l=>[...l].sort((x,y)=>(teil(x)||1e9)-(teil(y)||1e9)||nachTitel(x,y));
 // Die Sprache in den Dateien stimmt nicht immer. Nach ihr getrennt wird nur, wenn derselbe Band in zwei Sprachen da ist (doppelt, aus ordnen)
 const spr=b=>(b.sprache||'de').slice(0,2).toLowerCase(),reihenKey=b=>{const k=eben(sauber(reihe(b)));return doppelt.has(k)?k+'|'+spr(b):k};
 // Der Band, bei dem man gerade ist: angefangen, sonst der nächste nach dem letzten gelesenen
 function dran(t){const l=t.filter(begonnen).sort((x,y)=>(y.zuletzt||0)-(x.zuletzt||0))[0];if(l)return l;const i=t.findLastIndex?t.findLastIndex(b=>b.gelesen):-1;return t.slice(i+1).find(b=>!b.gelesen)||t.find(b=>!b.gelesen)||t[0]}
 const teileText=t=>{const g=t.filter(b=>b.gelesen).length;return(t.length===1?'1 Teil':t.length+' Teile')+(g?`, ${g===t.length?'alle':g} gelesen`:'')};
 function stapelKachel(k,t){
  const d=dran(t),i=t.indexOf(d),l=[d,...t.slice(i+1),...t.slice(0,i)].slice(0,3),n=sauber(reihe(d)),hier=t.some(b=>b.lokal);
  return`<button class="kachel${hier?'':' blass'}" data-reihe="${esc(k)}" aria-label="Reihe ${esc(n)} öffnen, ${teileText(t)}"><span class="bildF stapel s${l.length}">${l.map(b=>`<span>${cover(b)}</span>`).reverse().join('')}</span><b>${esc(n)}</b><small>${teileText(t)}</small></button>`;
 }
 function reiheHtml(t){
  const d=dran(t),n=teil(d)?'Teil '+nrText(d):'„'+kurz(d)+'“';
  return`<div class="rKopf"><button data-rz aria-label="Zurück zu allen Büchern"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><div><h2>${esc(sauber(reihe(d)))}</h2><p>${teileText(t)}</p></div></div><button class="haupt rLos" data-rl="${esc(d.id)}">${esc(n)} ${d.lokal?begonnen(d)?'weiterlesen':d.gelesen?'noch einmal lesen':'lesen':'laden und lesen'}</button><div class="kacheln">${t.map(b=>kachel(b,true)).join('')}</div>`;
 }
 const reiheZu=()=>{const y=rollVor;offeneReihe='';rollVor=0;$('regal').classList.remove('inBuchreihe');return y};
 function coverHtml(l){
  let h='';const w=filter==='alle'&&!suche?liste.filter(b=>begonnen(b)&&b.bekannt).sort((a,b)=>(b.zuletzt||0)-(a.zuletzt||0))[0]:null;
  if(w)h+=`<button class="weiterBuch" data-b="${esc(w.id)}">${cover(w)}<span><b>${esc(kurz(w))}</b><small>${esc(autor(w))}${teilText(w)?'<br>'+esc(teilText(w)):''}</small><i class="balken"><i style="width:${stand(w)*100}%"></i></i><small>${standText(w)} gelesen</small></span></button>`;
  // Ab zwei Bändern wird aus einer Reihe ein Stapel, außer bei der Suche. Der Stapel steht dort, wo sein erstes Buch stünde
  const kacheln=l=>{
   const z=new Map,e=[];if(!suche)for(const b of l)if(reihe(b)){const k=reihenKey(b);z.has(k)||z.set(k,[]);z.get(k).push(b)}
   const fertig=new Set;for(const b of l){const k=reihe(b)&&reihenKey(b),t=z.get(k);if(t?.length>1){if(!fertig.has(k)){fertig.add(k);e.push([sauber(reihe(b)),stapelKachel(k,inFolge(t))])}}else if(b!==w||sort==='titel')e.push([sauber(voll(b)),kachel(b)])}
   if(sort==='titel')e.sort((x,y)=>ohneArtikel(x[0]).localeCompare(ohneArtikel(y[0]),'de',{numeric:true}));
   return`<div class="kacheln">${e.map(x=>x[1]).join('')}</div>`;
  };
  if(sort==='genre')for(const x of nachGenre(l))h+=`<h2 class="gTitel">${esc(x.k||'Ohne Genre')}</h2>${kacheln(x.l)}`;
  else h+=kacheln(l);
  return h;
 }
 const IR='<svg viewBox="0 0 24 24"><path d="M3.200 4h4.300v16H3.200zM7.500 7H12v13H7.500M13.500 7.800l4-1.300 4 12.300-4 1.300z"/></svg>',IC='<svg viewBox="0 0 24 24"><rect x="4" y="3.500" width="6.500" height="8" rx="1"/><rect x="13.500" y="3.500" width="6.500" height="8" rx="1"/><rect x="4" y="13.500" width="6.500" height="7" rx="1"/><rect x="13.500" y="13.500" width="6.500" height="7" rx="1"/></svg>';
 const HERZ='<svg class="herz" viewBox="0 0 24 24"><path d="M12 20C5.500 15.500 3.500 12.300 3.500 9.200A4.700 4.700 0 0112 6.600a4.700 4.700 0 018.500 2.600c0 3.100-2 6.300-8.500 10.800z"/></svg>';
 function filterHtml(){
  const ort=liste.filter(b=>b.lokal).length,chip=(k,t)=>`<button class="chip" data-bf="${k}" aria-pressed="${filter===k}">${t}</button>`,wahl={gelesen:'Gelesen',offen:'Ungelesen'}[filter]||(filter.startsWith('g:')?filter.slice(2):'');
  if(!liste.length)return'';
  return(ort&&ort<liste.length?chip('da','Runtergeladen')+chip('box','Dropbox'):'')+chip('alle','Alle')+(wahl?`<button class="chip samm" data-bf="alle" aria-pressed="true" aria-label="Auswahl ${esc(wahl)} aufheben"><span>${esc(wahl)}</span><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:'<button class="chip samm" data-bs><span>Sammlungen</span></button>')+`<button class="chip herzen" data-bf="${filter==='herz'?'alle':'herz'}" aria-pressed="${filter==='herz'}" aria-label="Nur Favoriten zeigen">${HERZ}</button>`;
 }
 function leerHtml(){
  if(liste.length)return`<p class="bLeer">${filter==='herz'?'Noch keine Favoriten. Tippe ein Buch an, dann auf die drei Punkte und auf das Herz.':suche?'Kein Buch gefunden.':'Hier ist gerade nichts.'}</p>`;
  if(laeuft||Wolke.verbunden()&&!zeit&&navigator.onLine)return'<p class="bLeer">Ich schaue in der Dropbox nach deinen Büchern …</p>';
  return`<h2>So kommen deine Bücher ins Regal</h2><ol class="hilfe"><li><b>Aus der Dropbox</b><span>${Wolke.verbunden()?(Wolke.ordner('lesen')?`In „${esc(Wolke.ordner('lesen').name)}“ liegt noch kein EPUB. Leg deine Bücher dort hinein, dann stehen sie hier.`:'Leg im Ordner der App einen Ordner „Bücher“ an und deine EPUBs hinein. Die App findet ihn von selbst.'):'Verbinde unten deine Dropbox, dann stehen deine EPUBs von selbst im Regal.'}</span></li><li><b>Vom ${K.GERAET}</b><span>Tippe oben rechts auf „+“ und wähle EPUB-Dateien aus. Bücher mit Kopierschutz gehen nicht.</span></li></ol>`;
 }
 let zuletztHtml='';
 function zeichne(s){
  suche=(s||'').trim();if(filter!=='alle'&&!['gelesen','offen'].includes(filter)&&!auswahl().length&&!suche)filter='alle';
  const l=auswahl(),B=$('buecherei');
  if(offeneReihe){const t=sicht==='cover'&&!suche?inFolge(liste.filter(b=>reihe(b)&&reihenKey(b)===offeneReihe)):[];if(t.length>1){$('regal').classList.add('inBuchreihe');const h=reiheHtml(t);if(h!==zuletztHtml){zuletztHtml=h;B.innerHTML=h}return filterHtml()}reiheZu()}
  const offenB=liste.length-l.length;
  const wartend=liste.filter(b=>!b.bekannt&&!b.fehler&&!b.lokal).length;
  const fern=liste.filter(b=>!b.lokal&&b.wolke);
  const kopf=liste.length?`<div id="bKopf"><h2>${l.length===1?'1 Buch':l.length+' Bücher'}</h2><label id="bSortFeld"><span class="weg">Sortieren</span><span aria-hidden="true">${SORT[sort][0]}</span><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg><select id="bSort">${Object.entries(SORT).map(([k,x])=>`<option value="${k}"${k===sort?' selected':''}>${x[0]}</option>`).join('')}</select></label><div id="bSicht" role="group" aria-label="Ansicht"><button data-v="regal" aria-label="Bücherregal" aria-pressed="${sicht==='regal'}">${IR}</button><button data-v="cover" aria-label="Cover" aria-pressed="${sicht==='cover'}">${IC}</button></div></div>`:'';
  const h=kopf+(wartend?`<p class="bWarte">${wartend===1?'Ein Buch wird':wartend+' Bücher werden'} noch einsortiert …</p>`:'')+(l.length?sicht==='regal'?regalHtml(l,Math.min($('regal').clientWidth||innerWidth,760)):coverHtml(l):wartend?'':leerHtml())+(fern.length>1&&l.length&&filter!=='da'?`<button class="chip alleLaden" data-alles>Alle ${fern.length} aus der Dropbox laden (${Math.max(1,Math.round(fern.reduce((a,b)=>a+b.size,0)/1e6))} MB)</button>`:'');
  if(h!==zuletztHtml||!B.firstChild){zuletztHtml=h;B.innerHTML=h}
  return filterHtml();
 }

 // ---------- Ein Buch antippen
 function buchBlatt(b){
  const p=b.gelesen?'Gelesen':begonnen(b)?Math.max(1,Math.round(stand(b)*100))+' % gelesen':b.lokal?'Neu':'In der Dropbox';
  K.blatt(`<div class="buchBlatt">${cover(b)}<div><h3>${esc(sauber(voll(b)))}</h3><p>${esc(autor(b))}${teilText(b)?'<br>'+esc(teilText(b)):''}</p></div></div><p class="bStand">${p}, etwa ${seiten(b).toLocaleString('de')} Seiten${genres(b).length?', '+esc(genres(b).join(', ')):''}</p>${b.fehler?`<p class="rot">${esc(b.warum||'Dieses Buch lässt sich nicht öffnen.')}</p>`:''}${a(b,'klappe')?`<p class="klappe" data-auf>${esc(b.klappe)}</p>`:''}<div class="zwei"><button class="haupt" data-j>${b.lokal?begonnen(b)?'Weiterlesen':b.gelesen?'Noch einmal lesen':'Lesen':'Laden und lesen'}</button><button class="punkte" data-m aria-label="Mehr"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="19" cy="12" r="1.800"/></svg></button></div>`);
  $('blatt').onclick=e=>{if(e.target.closest('[data-auf]'))e.target.closest('[data-auf]').classList.toggle('auf');else if(e.target.closest('[data-m]'))menue(b);else if(e.target.closest('[data-j]')&&!e.target.closest('[data-j]').disabled)oeffne(b,e.target.closest('[data-j]'))};
 }
 async function oeffne(b,knopf){
  try{
   let d=b.lokal&&(b.lokal===b.size||!navigator.onLine||!b.wolke)?await datei(b):null;
   if(!d){if(!b.wolke)throw new Error('Die Datei fehlt auf diesem Gerät.');if(!navigator.onLine)throw new Error('Zum Laden brauchst du Internet.');if(knopf){knopf.disabled=true;knopf.textContent='Wird geladen …'}d=await laden(b)}
   const e=await Epub.oeffne(new Blob([d]));K.blattZu();if(b.gelesen){b.gelesen=false;b.k=b.o=0;b.p=0;delete b.s}
   b.zuletzt=Date.now();await Leser.zeige(b,e,{titel:sauber(voll(b)),autor:autor(b),stelle:()=>geaendert(b),zu:()=>{K.zeichne();abgleich()},melde:K.melde});
  }catch(x){console.warn('Buch',x);if(knopf?.isConnected){knopf.disabled=false;knopf.textContent='Noch einmal versuchen'}K.melde(x.name==='QuotaExceededError'?'Der Speicher ist voll.':!navigator.onLine&&!b.lokal?'Zum Laden brauchst du Internet.':x.message||'Das hat nicht geklappt.',1)}
 }
 function menue(b){
  K.blatt(`<h3>${esc(sauber(voll(b)))}</h3><button class="zeile" data-t="fav">${b.fav?'Kein Favorit mehr':'Zu den Favoriten'}</button><button class="zeile" data-t="gel">${b.gelesen?'Als ungelesen markieren':'Als gelesen markieren'}</button><button class="zeile" data-t="ang">Titel, Autor und Reihe ändern</button><button class="zeile" data-t="gen">Genre ändern</button>${b.lokal?`<button class="zeile rot" data-t="weg">${b.wolke?`Vom ${K.GERAET} nehmen`:'Löschen'}</button>`:''}<div class="zwei unten"><button data-n>Schließen</button></div>`);
  $('blatt').onclick=async e=>{
   if(e.target.closest('[data-n]')){K.blattZu();return}const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;
   if(t==='fav'){b.fav=!b.fav;geaendert(b);K.blattZu();K.zeichne();K.melde(b.fav?'Ist jetzt ein Favorit':'Kein Favorit mehr')}
   if(t==='gel'){b.gelesen=!b.gelesen;if(!b.gelesen){b.p=0;b.k=b.o=0;delete b.s}geaendert(b);K.blattZu();K.zeichne()}
   if(t==='ang')angabenBlatt(b);
   if(t==='gen')genreBlatt(b);
   if(t==='weg'){const tu=async()=>{await tx('dateien','readwrite',s=>s.delete(b.id));delete b.lokal;if(b.wolke)await sichere(b);else{liste=liste.filter(x=>x!==b);await tx('buecher','readwrite',s=>s.delete(b.id))}K.zeichne()};if(b.wolke){K.blattZu();await tu();K.melde('Liegt jetzt nur noch in der Dropbox')}else K.frage(`„${kurz(b)}“ löschen?`,tu,'Gelöscht wird nur die Kopie in dieser App.')}
  };
 }
 function angabenBlatt(b){
  const f=(id,t,w,x='')=>`<label class="feld">${t}<input id="${id}" type="search" autocomplete="off" autocorrect="off" value="${esc(w)}" ${x}></label>`;
  K.blatt(`<h3>Angaben ändern</h3><form>${f('aT','Titel',voll(b))}${f('aA','Autor',autor(b))}${f('aR','Reihe',reihe(b))}${f('aN','Teil',teil(b)?String(teil(b)).replace('.',','):'','inputmode="decimal"')}<div class="zwei"><button type="button" data-n>Abbrechen</button><button class="haupt">Speichern</button></div></form>`);
  $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))K.blattZu()};
  $('blatt').onsubmit=e=>{e.preventDefault();const w=i=>$(i).value.trim().slice(0,200);b.ang={...b.ang,titel:w('aT')||b.titel,autor:w('aA'),reihe:w('aR'),nr:parseFloat(w('aN').replace(',','.'))||0};geaendert(b);ordnen();K.blattZu();K.zeichne()};
 }
 const alleGenres=()=>[...new Set([...Reihen.GENRES,...liste.flatMap(genres)])].sort((x,y)=>x.localeCompare(y,'de'));
 function genreBlatt(b){
  const an=new Set(genres(b)),mal=()=>{K.blatt(`<h3>Genre</h3><div class="wahlen">${alleGenres().map(g=>`<button class="chip" data-g="${esc(g)}" aria-pressed="${an.has(g)}">${esc(g)}</button>`).join('')}</div><div class="zwei unten" style="margin-top:18px"><button data-n>Abbrechen</button><button class="haupt" data-j>Speichern</button></div>`);
   $('blatt').onclick=e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(g){an.has(g)?an.delete(g):an.add(g);e.target.closest('[data-g]').setAttribute('aria-pressed',an.has(g))}else if(e.target.closest('[data-n]'))K.blattZu();else if(e.target.closest('[data-j]')){b.ang={...b.ang,tags:[...an]};delete b.ang.genres;geaendert(b);K.blattZu();K.zeichne()}}};mal();
 }
 function sammlungen(){
  const z=new Map;for(const b of liste)for(const g of genres(b))z.set(g,(z.get(g)||0)+1);const ge=liste.filter(b=>b.gelesen).length;
  K.blatt(`<h3>Sammlungen</h3>${alleGenres().filter(g=>z.has(g)).map(g=>`<button class="zeile ordner" data-g="g:${esc(g)}"><span>${esc(g)}</span><small>${z.get(g)}</small></button>`).join('')}${ge?`<button class="zeile ordner" data-g="offen"><span>Ungelesen</span><small>${liste.length-ge}</small></button><button class="zeile ordner" data-g="gelesen"><span>Gelesen</span><small>${ge}</small></button>`:''}<div class="zwei unten"><button data-n>Schließen</button></div>`);
  $('blatt').onclick=e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(g){filter=g;K.blattZu();K.zeichne()}else if(e.target.closest('[data-n]'))K.blattZu()};
 }
 let alles=false;
 async function allesLaden(knopf){
  if(alles)return;if(!navigator.onLine){K.melde('Zum Laden brauchst du Internet.',1);return}
  alles=true;const l=liste.filter(b=>!b.lokal&&b.wolke&&!b.fehler),n=l.length;let i=0,f=null;
  for(const b of l){const k=$('buecherei').querySelector('[data-alles]');if(k){k.disabled=true;k.textContent=`Buch ${++i} von ${n} wird geladen …`}else i++;try{await laden(b)}catch(x){f=x;if(x.name==='QuotaExceededError'||x.name==='Getrennt'||!navigator.onLine)break}}
  alles=false;zuletztHtml='';K.zeichne();K.melde(f?'Nicht alle Bücher sind angekommen. Tipp später noch einmal auf „Alle laden“.':n===1?'Das Buch ist da':'Alle '+n+' Bücher sind da',!!f);
 }
 function plus(){
  if(!Wolke.verbunden()&&!Wolke.verloren()){K.waehle();return}
  const o=Wolke.ordner('lesen');
  K.blatt(`<h3>Bücher hinzufügen</h3><p>${o?`Alles aus „${esc(o.name)}“ in deiner Dropbox steht von selbst im Regal. Leg neue EPUBs einfach dort hinein.`:'Leg in der Dropbox einen Ordner „Bücher“ an oder wähle hier aus, wo deine EPUBs liegen.'}</p>${o?'<button class="zeile" data-t="neu">Jetzt in der Dropbox nachsehen</button>':''}<button class="zeile" data-t="ordner">${o?'Anderen Ordner nehmen':'Ordner auswählen'}</button><button class="zeile" data-t="datei">Vom ${K.GERAET} auswählen</button><div class="zwei unten"><button data-n>Schließen</button></div>`);
  $('blatt').onclick=async e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(e.target.closest('[data-n]'))K.blattZu();else if(t==='datei'){K.waehle();K.blattZu()}else if(t==='ordner')K.ordnerBlatt('lesen',()=>{K.blattZu();auffrischen(true)});else if(t==='neu'){K.blattZu();if(!navigator.onLine){K.melde('Dafür brauchst du Internet.',1);return}const v=liste.length;K.melde('Ich schaue nach …');await auffrischen(true);const n=liste.length-v;K.melde(n>0?n===1?'Ein neues Buch ist da':n+' neue Bücher sind da':'Nichts Neues in der Dropbox')}};
 }
 $('buecherei').addEventListener('click',e=>{
  const b=e.target.closest('[data-b]');if(b){const x=liste.find(x=>x.id===b.dataset.b);if(x)buchBlatt(x);return}
  const r=e.target.closest('[data-reihe]');if(r){rollVor=scrollY;offeneReihe=r.dataset.reihe;K.zeichne();scrollTo(0,0);$('buecherei').querySelector('[data-rz]')?.focus({preventScroll:true});return}
  if(e.target.closest('[data-rz]')){const y=reiheZu();K.zeichne();scrollTo(0,y);return}
  const rl=e.target.closest('[data-rl]');if(rl){const x=liste.find(x=>x.id===rl.dataset.rl);if(x&&!rl.disabled)x.fehler?buchBlatt(x):oeffne(x,rl);return}
  const v=e.target.closest('[data-v]');if(v){sicht=v.dataset.v;merk('buecher_sicht',sicht);K.zeichne();return}
  const a=e.target.closest('[data-alles]');if(a)allesLaden(a);
 });
 $('buecherei').addEventListener('change',e=>{if(e.target.id==='bSort'){sort=e.target.value;merk('buecher_sort',sort);K.zeichne()}});
 $('filter').addEventListener('click',e=>{const f=e.target.closest('[data-bf]');if(f){filter=f.dataset.bf;K.zeichne()}else if(e.target.closest('[data-bs]'))sammlungen()});
 let breiteT=0,breiteDa=innerWidth;addEventListener('resize',()=>{if(innerWidth===breiteDa)return;breiteDa=innerWidth;clearTimeout(breiteT);breiteT=setTimeout(()=>{if(K.aktiv())K.zeichne()},200)});

 return{
  async start(k){
   K=k;esc=k.esc;
   try{liste=await tx('buecher','readonly',s=>s.getAll());const d=await db();await new Promise((ok,nein)=>{const r=d.transaction('dateien').objectStore('dateien').openCursor(IDBKeyRange.bound('deko:','deko:\uffff'));r.onsuccess=()=>{const c=r.result;if(!c)return ok();eigen.set(c.key.slice(5),c.value);c.continue()};r.onerror=()=>nein(r.error)})}catch(x){console.warn('Bücher',x)}
   da=true;ordnen();
   // Die Schrift der Buchrücken muss da sein, bevor sie ausgemessen werden
   if(document.fonts)Promise.all([document.fonts.load('700 14px "Alegreya Sans"','aä'),document.fonts.load('400 16px "IM Fell DW Pica"','aä')]).then(()=>{zuletztHtml='';if(K.aktiv())K.zeichne()}).catch(()=>{});
   if(K.aktiv()||liste.length)K.zeichne();auffrischen();abgleich();
  },
  zeichne,plus,nimm,auffrischen,abgleich,zahl:()=>liste.length,
  // Wischen nach rechts: erst die offene Reihe zu, dann die Auswahl weg. Liefert die Höhe, an der die Übersicht vorher stand
  tipp:()=>!!offeneReihe||filter!=='alle',zurueck(){if(offeneReihe)return reiheZu();filter='alle';return 0},inReihe:()=>!!offeneReihe,reiheZu,
  getrennt(){zeit=0;for(const b of[...liste]){delete b.wolke;if(b.lokal)sichere(b);else{liste=liste.filter(x=>x!==b);tx('buecher','readwrite',s=>s.delete(b.id))}}},
  // Für die Sicherung: nur Stellen, Lesezeichen und eigene Angaben, nie die Bücher selbst
  sicherung:()=>Object.fromEntries(liste.filter(b=>b.standAm).map(b=>[b.id,zettel(b)])),
  einspielen(s){if(!s||typeof s!=='object')return;const m=lies('lesestellen',{});for(const[id,x]of Object.entries(s))if(x&&typeof x==='object'&&Number.isFinite(x.t)&&!(m[id]?.t>=x.t))m[id]=x;merk('lesestellen',m);for(const b of liste){const v=b.standAm;stelleAnwenden(b);if(b.standAm!==v)sichere(b)}ordnen()}
 };
})();
