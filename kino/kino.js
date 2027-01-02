{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const FASSUNG=document.querySelector('meta[name=fassung]').content;
const lies=(k,d)=>{try{return JSON.parse(localStorage.getItem('kino_'+k))??d}catch(_){return d}};
const merk=(k,w)=>{try{localStorage.setItem('kino_'+k,JSON.stringify(w))}catch(_){}};
const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/.test(navigator.userAgent);
const rahmen=self!==top,installiert=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let videos=[],filter='alle',sort=lies('sort','neu'),einst=lies('einst',{tempo:1,weiter:null,fuellen:false,ut:true});

// ---------- kleine Helfer
const uhr=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x};
const minuten=s=>s<60?'unter 1 Min.':s<3600?Math.round(s/60)+' Min.':Math.floor(s/3600)+' Std. '+Math.round(s%3600/60)+' Min.';
const groesse=b=>b>=1e9?(b/1e9).toLocaleString('de',{maximumFractionDigits:1})+' GB':Math.max(1,Math.round(b/1e6)).toLocaleString('de')+' MB';
const GERAET=iOS||android&&/Mobile/.test(navigator.userAgent)?'Handy':'Gerät';
const anteil=v=>v.dauer?Math.min(1,v.stelle/v.dauer):0;
// Reiter: Musik oder Videos. v.reiter ist Katis eigene Zuordnung, sonst entscheidet die Datei
const REITER={musik:'Musik',video:'Videos',buch:'Hörbücher'};
// Dazu „Bücher“ (EPUB, buecher.js). Diese Titel stehen nicht in videos
const ALLE={...REITER,lesen:'Bücher'};
// Symbole der Knöpfe oben
const SYMBOL={musik:'<path d="M9 18V5.500L19.500 3.500V16"/><path d="M9 9L19.500 7"/><circle cx="6.300" cy="18" r="2.700" class="voll"/><circle cx="16.800" cy="16" r="2.700" class="voll"/>',video:'<rect x="2.500" y="4.500" width="19" height="15" rx="3.200"/><path d="M10 8.800v6.400l5.400-3.200z" class="voll"/>',buch:'<path d="M3.700 13V11a8.300 8.300 0 0 1 16.600 0v2"/><rect x="1.600" y="12.300" width="3.900" height="6.700" rx="1.700" class="voll"/><rect x="18.500" y="12.300" width="3.900" height="6.700" rx="1.700" class="voll"/><path d="M12 11.600c-1.200-1-2.600-1.300-4.200-1.100v9c1.600-.2 3 .1 4.200 1.100 1.200-1 2.600-1.300 4.200-1.100v-9c-1.600-.2-3 .1-4.200 1.100zM12 11.600v9"/>',lesen:'<path d="M12 6.500C10 5 7 4.500 3 5v13.500c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V5c-4-.5-7 0-9 1.500zM12 6.500V20"/><path d="M6 9.200c1.200 0 2.200.2 3.200.6M6 12.400c1.200 0 2.200.2 3.200.6M18 9.200c-1.200 0-2.200.2-3.200.6M18 12.400c-1.200 0-2.200.2-3.200.6"/>'};
const art=v=>v.reiter||(v.buch||/\.m4b$/i.test(v.datei)?'buch':v.ton?'musik':'video');
const musik=v=>art(v)==='musik',buch=v=>art(v)==='buch',hoer=v=>art(v)!=='video';
const begonnen=v=>!v.gesehen&&v.stelle>5;
let mT;function melde(t,lang){$('melde').textContent=t;$('melde').classList.add('da');clearTimeout(mT);mT=setTimeout(()=>$('melde').classList.remove('da'),lang?8000:3500)}
function titelAus(n){
 let t=n.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/^(y2mate|yt5s|ssyoutube|savefrom|x2download|videodownloader)[\w.]*\s*[-–_]+\s*/i,'');
 t=t.replace(/\s*\[([\w-]{11}|B0[A-Z0-9]{8}|\d{9}[\dX])\]\s*$/,'').replace(/[\s_-]*[([]?\b\d{3,4}p(\d{2})?\b[)\]]?(,?\s*h\.?26[45])?\s*$/i,'');
 if(!/\s/.test(t))t=t.replace(/[_+]+/g,' ');
 return t.replace(/_/g,' ').replace(/\s+/g,' ').trim()||'Video';
}

// ---------- Übersicht
// Mondphase: k ist der gesehene Anteil, r der Radius. licht = beleuchteter Teil (rechts), schatten = der Rest
const phase=(k,r,schatten)=>{k=Math.max(0,Math.min(1,k));if(schatten?k>.995:k<.005)return'';if(schatten?k<.005:k>.995)return`M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;return`M0 ${-r}A${r} ${r} 0 0 ${schatten?0:1} 0 ${r}A${(Math.abs(1-2*k)*r).toFixed(2)} ${r} 0 0 ${k<.5?0:1} 0 ${-r}Z`};
const NOTE='<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/></svg>';
const BUCH='<svg viewBox="0 0 24 24"><path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.500 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500v13"/></svg>';
const FILM='<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const HERZ='<svg class="herz" viewBox="0 0 24 24" role="img" aria-label="Favorit"><path d="M12 20C5.500 15.500 3.500 12.300 3.500 9.200A4.700 4.700 0 0112 6.600a4.700 4.700 0 018.500 2.600c0 3.100-2 6.300-8.500 10.800z"/></svg>';
const FILTER={alle:['Alle',()=>true],da:['Runtergeladen',v=>!v.fern],box:['Dropbox',v=>v.fern]};
// Rang für die Sortierung nach Stand: angefangen, neu, gehört
const rang=v=>begonnen(v)?0:v.gesehen?2:1,nachStand=(...r)=>(a,b)=>r.indexOf(rang(a))-r.indexOf(rang(b))||(rang(a)===1?0:(b.zuletzt||0)-(a.zuletzt||0))||(b.dazu||0)-(a.dazu||0);
const SORT={neu:(a,b)=>b.dazu-a.dazu,angefangen:nachStand(0,1,2),ungehoert:nachStand(1,0,2),gehoert:nachStand(2,0,1),eigen:(a,b)=>(a.platz??1e9)-(b.platz??1e9)||b.dazu-a.dazu,titel:(a,b)=>a.titel.localeCompare(b.titel,'de',{numeric:true}),kurz:(a,b)=>a.dauer-b.dauer,lang:(a,b)=>b.dauer-a.dauer};
SORT.genre=SORT.titel;
SORT.fav=(a,b)=>!!b.fav-!!a.fav||b.dazu-a.dazu;
SORT.zuletzt=(a,b)=>(b.zuletzt||0)-(a.zuletzt||0)||b.dazu-a.dazu;
const STANDSORT=['angefangen','ungehoert','gehoert'];
// Musik kennt kein „angefangen“ und „gehört“, dort gilt dann „Neueste zuerst“
const sortArt=()=>!SORT[sort]||reiter==='musik'&&STANDSORT.includes(sort)||reiter!=='buch'&&sort==='genre'?'neu':sort,sortiert=()=>SORT[sortArt()];
function sortZeigen(){
 const w={buch:['Ungehörte','Gehörte'],video:['Ungesehene','Gesehene']}[reiter],o=[['neu','Neueste zuerst'],['zuletzt',reiter==='video'?'Zuletzt gesehen':'Zuletzt gehört'],['fav','Favoriten zuerst'],...(w?[['angefangen','Angefangene zuerst'],['ungehoert',w[0]+' zuerst'],['gehoert',w[1]+' zuerst']]:[]),['eigen','Eigene Reihenfolge'],['titel','Nach Titel'],...(reiter==='buch'?[['genre','Nach Genre']]:[]),['kurz','Kürzeste zuerst'],['lang','Längste zuerst']];
 if($('sort').dataset.art!==reiter){$('sort').dataset.art=reiter;$('sort').innerHTML=o.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}
 $('sort').value=sortArt();$('sortText').textContent=$('sort').selectedOptions[0]?.textContent||'';
}
// Playlists: Name und Titel-Kennungen in Hörreihenfolge. filter ist dann „l:“ plus Kennung der Playlist
let listen=lies('listen',[]);
const listenMerken=()=>merk('listen',listen);
const liste=()=>filter.startsWith('l:')?listen.find(l=>l.id===filter.slice(2)):null;
const hierIn=l=>imReiter().filter(v=>l.titel.includes(v.id)).length;
const sucht=(v,s)=>(v.titel+' '+(v.autor||'')+(artX(v)==='buch'?' '+ein(v).r:'')).toLowerCase().includes(s);
function auswahl(){
 const s=$('suche').value.trim().toLowerCase(),l=liste(),t=v=>!s||sucht(v,s);
 return l?imReiter().filter(v=>l.titel.includes(v.id)&&t(v)).sort((a,b)=>l.titel.indexOf(a.id)-l.titel.indexOf(b.id)):imReiter().filter(v=>!v.fern&&filter!=='box'&&nurHerz(v)&&inGenre(v)&&t(v)).sort(sortiert());
}
const HOLEN='<svg class="holen" viewBox="0 0 24 24"><path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 20h14"/></svg>';
const bildHtml=v=>v.bild?`<img src="${esc(v.bild)}" alt="" loading="lazy">`:musik(v)?NOTE:buch(v)?BUCH:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const kapWort=v=>v.abschnitte?'Abschnitt':'Kapitel';
const kapZahl=v=>v.kapitel?.length>1?', '+v.kapitel.length+(v.abschnitte?' Abschnitte':' Kapitel'):'';
// Lange Hörbücher ohne Kapitel bekommen feste Abschnitte von 15 Minuten, damit man springen kann
function teileEin(v){
 const soll=buch(v)&&v.dauer>3600&&!v.teile&&(v.abschnitte||!v.kapitel?.length);
 if(soll===!!v.abschnitte)return false;
 v.abschnitte=soll;v.kapitel=soll?Array.from({length:Math.max(1,Math.round(v.dauer/900))},(_,i)=>({t:i*900,n:'Abschnitt '+(i+1)})):[];return true;
}
const stand=v=>v===jetzt?'Läuft gerade':v.fern?kommt.has(v.id)?'Wird geladen …':(inBox(v)?'In der Dropbox':'Nicht auf dem '+GERAET)+(begonnen(v)?', noch '+minuten(v.dauer-v.stelle):''):v.gesehen?buch(v)?'Gehört':'Gesehen':begonnen(v)?'Noch '+minuten(v.dauer-v.stelle)+(buch(v)&&v.kapitel?.length>1?`, ${v.abschnitte?'Abschn.':'Kap.'} ${kapI(v,v.stelle)+1}/${v.kapitel.length}`:''):musik(v)?uhr(v.dauer):buch(v)?minuten(v.dauer)+kapZahl(v):'Neu, '+minuten(v.dauer);
// st: anderer Text zum Stand, unter „In der Dropbox“ muss das nicht noch einmal in jeder Zeile stehen
const standDort=v=>kommt.has(v.id)||!inBox(v)?stand(v):begonnen(v)?'Noch '+minuten(v.dauer-v.stelle)+', '+groesse(v.groesse):(v.gesehen?hoer(v)?'Gehört, ':'Gesehen, ':v.dauer?minuten(v.dauer)+', ':'')+groesse(v.groesse);
// Begleithefte eines Titels: was in der Dropbox liegt, und wenn geladen, mit opfs = Name in der Ablage
const HEFT='<svg viewBox="0 0 24 24"><path d="M6 3.500h9l4 4v13H6zM15 3.500v4h4"/><path d="M8.500 17l2.600-3.600 2 2.400 1.300-1.500 2.100 2.700z"/></svg>';
const hefteZu=v=>{if(!buch(v))return[];const dort=imRegalZu(v)?.hefte,hier=v.hefte||[];return dort?.length?dort.map(d=>hier.find(h=>h.id===d.id&&h.size===d.size)||d):hier.filter(h=>h.opfs)};
const heftKnopf=l=>l?.length?`<span class="heft" data-heft>${HEFT}Begleitheft</span>`:'';
// ---------- Reihen und Genres. Vorschläge kommen aus reihen.js, Katis Änderungen stehen in einteilung und gehen vor.
// Schlüssel wie bei den Hörstellen (Größe und Dateiname), damit es vor und nach dem Laden und auf allen Geräten passt
let einteilung=lies('einteilung',{}),serien=new Map,offeneReihe='',offeneStaffel=null,rollVor=0,sichtbar=null;
const einSchluessel=x=>!x.dateien?stSchluessel(x):x.dateien.length>1?`teile|${x.dateien.length}|${x.groesse}`:`${x.groesse}|${x.dateien[0].name.normalize().toLowerCase()}`;
const geraten=new Map;
// x ist ein Titel (v) oder ein Buch, das nur in der Dropbox liegt (e). r = Reihe, n = Teil, g = Genre
function rate(x){
 const d=x.dateien?x.dateien[0].name:x.datei,k=[d,x.titel,x.autor,x.genre].join('\n');
 let g=geraten.get(k);if(!g){g=Reihen.raten({titel:x.titel,namen:[d],autor:x.autor,genre:x.genre});geraten.set(k,g)}return g;
}
function ein(x){const g=rate(x),o=einteilung[einSchluessel(x)];return o?{r:o.r?.replace(/^(Harry Potter \((?:Englisch|Deutsch))\)$/,'$1, Full Cast)')??g.r,n:o.n??g.n,g:o.g??g.g}:g}
// Ein Buch kann mehrere Genres haben. „Liebe“ hieß bis Fassung 31, was jetzt „Romance“ ist
const genres=x=>[...new Set(ein(x).g.split(', ').filter(Boolean).map(g=>g==='Liebe'?'Romance':g))];
function setzeEin(x,o){const k=einSchluessel(x);einteilung[k]={...einteilung[k],...o,t:Date.now()};merk('einteilung',einteilung);if(x===jetzt)reiheImPlayer(x);zeichne();stellenBald()}
// Aus Sicherung oder Dropbox: nur, was neuer ist
function einMischen(neu){
 let da=false;
 for(const[k,o]of Object.entries(neu&&typeof neu==='object'?neu:{})){
  if(!o||!Number.isFinite(o.t)||einteilung[k]?.t>=o.t)continue;
  einteilung[k]={...(typeof o.r==='string'?{r:o.r.slice(0,80)}:{}),...(Number.isFinite(o.n)?{n:o.n}:{}),...(typeof o.g==='string'?{g:o.g.slice(0,300)}:{}),t:o.t};da=true;
 }
 if(da)merk('einteilung',einteilung);return da;
}
// Woher ein Titel (v) oder ein Eintrag aus der Dropbox (e) kommt. Einträge aus Fassungen vor 47 sind Hörbücher
const artX=x=>x.dateien?x.art||'buch':art(x);
// Serien: Staffel und Folge stehen im Dateinamen („Akte X S01E02 Deep Throat“). Umbenennen ändert nur den Titel der Folge
const folgen=new Map;
function folge(x){
 if(artX(x)!=='video')return null;
 const d=x.dateien?x.dateien[0].name:x.datei,k=d+'\n'+x.titel;let g=folgen.get(k);
 if(g===undefined){const t=titelAus(d);g=Reihen.folge(t);if(g&&x.titel!==t)g={...g,t:Reihen.folge(x.titel)?.t||x.titel};folgen.set(k,g)}
 return g;
}
const staffel=n=>n?'Staffel '+n:'Extras',folgeNr=f=>'Folge '+f.f+(f.fe>f.f?' und '+f.fe:''),folgeName=f=>f.t||folgeNr(f),folgeOrt=f=>`${f.r}, ${staffel(f.st)}, ${folgeNr(f)}`;
const gruppe=x=>{if(artX(x)==='buch')return ein(x);const f=folge(x);return f?{r:f.r,n:f.st*1000+f.f}:{r:'',n:0}};
const alleTitel=k=>[...videos.filter(v=>art(v)===k).map(v=>({v,x:v})),...regalRest(k).map(e=>({e,x:e}))],alleBuecher=()=>alleTitel('buch');
function serienBauen(){
 serien=baue(reiter);
}
function baue(k){
 const s=new Map;if(k==='musik')return s;
 for(const q of alleTitel(k)){const{r,n}=gruppe(q.x);if(!r)continue;q.n=n||0;if(!s.has(r))s.set(r,[]);s.get(r).push(q)}
 for(const t of s.values())t.sort((a,b)=>a.n-b.n||SORT.titel(a.x,b.x));
 return s;
}
// Der Knopf mit dem Herz zeigt nur Favoriten, bei Serien und Reihen dann die einzelnen Folgen und Teile
const nurHerz=x=>filter!=='herz'||!!x.fav;
const inGenre=x=>{if(!filter.startsWith('g:'))return true;const g=genres(x),k=filter.slice(2);return k?g.includes(k):!g.length};
const genreName=g=>g||'Ohne Genre',genreFolge=(a,b)=>!a-!b||a.localeCompare(b,'de');
function genreZahlen(){const z=new Map;for(const{x}of alleBuecher()){const l=genres(x);for(const g of l.length?l:[''])z.set(g,(z.get(g)||0)+1)}return z}
// Audible-Downloads heißen „Titel_ Untertitel“. Angezeigt wird nur der Titel, solange Kati ihn nicht selbst geändert hat
// Audible-Nummer, „(Ungekürzt)“ und „by Autor“ werden nur ausgeblendet, „Hörbuch mit voller Besetzung“ heißt kurz „Full Cast“ (Kati hat dieselben Bücher auch mit anderen Sprechern). v.titel und der Dateiname bleiben, die Nummer braucht Kati zum Einsortieren
const CODE=/\s*\[(B0[A-Z0-9]{8}|\d{9}[\dX])\]\s*$/,ZUSATZ=/\s*\((unabridged|ungekürzt(e lesung)?)\)\s*$/i,VOLL=/\s*\((full[- ]cast( audio)? edition|hörbuch mit voller besetzung)\)\s*$/i;
const kurz=x=>{
 if(!x.dateien&&!buch(x))return x.titel;
 const d=x.dateien?x.dateien[0].name:x.datei,r=x.titel.replace(CODE,''),t=(r===titelAus(d)?titelAus(d.includes('_ ')?Reihen.haupt(d):d).replace(/\s*\(\d{1,2}\)$/,''):r).normalize('NFC').replace(ZUSATZ,'').replace(VOLL,' (Full Cast)');
 const m=/^(.+?)\s+(?:by|von)\s+(.{5,})$/i.exec(t);return m&&(x.autor||'').normalize('NFC').toLowerCase().startsWith(m[2].toLowerCase())?m[1]:t||x.titel;
};
const nrText=n=>String(n).replace('.',','),istDa=q=>!!q.v&&!q.v.fern;
const inStapeln=()=>(reiter==='video'||reiter==='buch'&&einst.gruppen!==false)&&filter!=='herz'&&!liste()&&!$('suche').value.trim();
const stapelVon=x=>{const r=gruppe(x).r;return r&&serien.get(r)?.length>1?r:''};
// Der Teil, bei dem man gerade ist: läuft, zuletzt angefangen, sonst der nächste ungehörte
function dran(t){
 const zuletzt=l=>l.sort((a,b)=>(b.v.zuletzt||0)-(a.v.zuletzt||0))[0],neu=q=>!q.v?.gesehen;
 const an=t.find(q=>q.v&&q.v===jetzt&&!(q.v.gesehen&&m.paused))||zuletzt(t.filter(q=>q.v&&begonnen(q.v)));if(an)return an;
 const g=zuletzt(t.filter(q=>q.v?.gesehen));return g&&t.slice(t.indexOf(g)+1).find(neu)||t.find(neu)||t[0];
}
// Nur der direkt folgende Teil. Fehlt einer dazwischen, wird nichts vorgeschlagen
function naechsterTeil(v){
 const{r,n}=gruppe(v);if(!r)return;const t=baue(art(v)).get(r)||[],a=folge(v);
 if(!a)return t.find(q=>q.v!==v&&q.n>n&&q.n<=Math.floor(n)+1);
 // Nach der letzten Folge einer Staffel geht es mit der ersten der nächsten weiter
 const q=t.find(q=>q.v!==v&&q.n>a.st*1000+a.fe),b=q&&folge(q.x);return b&&(b.st===a.st?b.f===a.fe+1:b.st===a.st+1&&b.f===1)?q:undefined;
}
// Genauso rückwärts: nur die direkt davor liegende Folge
function vorigerTeil(v){
 const a=folge(v);if(!a)return;const q=(baue('video').get(a.r)||[]).filter(q=>q.v!==v&&q.n<a.st*1000+a.f).at(-1),b=q&&folge(q.x);
 return b&&(b.st===a.st?b.fe+1===a.f:b.st===a.st-1&&a.f===1)?q:undefined;
}
// Kati will keine Folge überspringen. Liegt nach v erst eine spätere bereit, sagt fehltNach, was dazwischen fehlt, sonst ''
const zahlen=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>a+i),undListe=l=>l.length>1?l.slice(0,-1).join(', ')+' und '+l.at(-1):String(l[0]);
function fehltNach(v){
 const a=folge(v);if(!a||naechsterTeil(v))return'';
 const r=(baue('video').get(a.r)||[]).find(q=>q.v!==v&&q.n>a.st*1000+a.fe),b=r&&folge(r.x);if(!b)return'';
 return b.st===a.st?'Folge '+(a.fe+1):b.st===a.st+1?staffel(b.st)+', Folge 1':staffel(a.st+1);
}
// Lücken in einer Staffel. Ob hinten noch etwas fehlt, weiß die App nicht
function luecken(t){const da=new Set(t.flatMap(q=>{const f=folge(q.x);return zahlen(f.f,f.fe)}));return zahlen(1,Math.max(...da)).filter(n=>!da.has(n))}
// Ganz oben: das Buch, das gerade läuft oder zuletzt lief. Ist es zu Ende, der nächste Teil der Reihe
function weiterBuch(){
 // Musik: das Stück, das läuft oder zuletzt lief, auch nach einem Neustart
 if(reiter==='musik'){const v=jetzt&&musik(jetzt)?jetzt:imReiter().filter(v=>v.zuletzt&&!v.fern).sort((a,b)=>b.zuletzt-a.zuletzt)[0];return v&&{v,x:v}}
 if(jetzt&&art(jetzt)===reiter&&!(jetzt.gesehen&&m.paused))return{v:jetzt,x:jetzt};
 const l=videos.filter(v=>art(v)===reiter&&v.zuletzt&&(begonnen(v)||v.gesehen)).sort((a,b)=>b.zuletzt-a.zuletzt);
 if(l[0]?.gesehen){const n=naechsterTeil(l[0]);if(n&&!n.v?.gesehen)return{...n,folgt:true}}
 const v=l.find(v=>begonnen(v)&&!v.fern);return v&&{v,x:v};
}
const teilBild=x=>x.bild?`<img src="${esc(x.bild)}" alt="" loading="lazy">`:{musik:NOTE,video:FILM}[artX(x)]||BUCH;
const wirdGeladen=q=>kommt.has(q.v?q.v.id:q.e.dateien[0].id);
const folgenZahl=n=>n===1?'1 Folge':n+' Folgen';
function stapelZeile(r){
 const t=serien.get(r),d=dran(t),i=t.indexOf(d),l=[d,...t.slice(i+1),...t.slice(0,i)].slice(0,3),g=t.filter(q=>q.v?.gesehen).length,p=d.v&&begonnen(d.v)?Math.max(1,Math.min(99,Math.round(anteil(d.v)*100))):0;
 const vi=reiter==='video',hier=t.filter(istDa).length,sn=vi?[...new Set(t.map(q=>folge(q.x).st))]:[];
 const st=t.some(wirdGeladen)?'Wird geladen …':vi?folgenZahl(t.length)+(hier?`, ${hier===t.length?'alle':hier} geladen`:''):t.length+' Teile'+(g?`, ${g===t.length?'alle':g} gehört`:'');
 return`<li data-reihe="${esc(r)}"${t.some(istDa)?'':' class="fern"'}><button class="karte" aria-label="${vi?'Serie':'Reihe'} ${esc(r)} öffnen, ${st}"><span class="bild stapel s${l.length}">${l.map(q=>`<span>${teilBild(q.x)}</span>`).reverse().join('')}</span><span class="name"><b>${esc(r)}</b>${vi?`<small>Serie, ${sn.length>1?sn.length+' Staffeln':staffel(sn[0])}</small>`:d.x.autor?`<small class="autor">${esc(d.x.autor)}</small>`:''}<small>${st}</small>${p?`<span class="weit"><i><i style="width:${p}%"></i></i>${vi?folgeNr(folge(d.x)):'Teil '+nrText(d.n)}, ${p} %</span>`:''}</span><svg class="auf" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></li>`;
}
const MEHR='<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="19" r="1.800"/></svg>';
const regalStand=e=>kommt.has(e.dateien[0].id)?'Wird geladen …':(e.dauer&&artX(e)!=='musik'?minuten(e.dauer)+', ':artX(e)==='musik'&&e.ort?esc(e.ort)+', ':'')+groesse(e.groesse);
// Name in der Liste: in einer geöffneten Serie und ganz oben nur der Titel der Folge
const zeilenName=(x,nr,oben)=>{const f=(nr!=null||oben)&&folge(x);return f?folgeName(f):nr==null?kurz(x):Reihen.klammer(kurz(x))};
// nr: Nummer in der geöffneten Reihe, dort ohne Zusätze wie „(Full-Cast Edition)“
const regalZeile=(e,st=regalStand(e),nr,oben)=>`<li class="fern" data-w="${esc(e.dateien[0].id)}"><button class="karte" aria-label="${esc(kurz(e))} aus der Dropbox laden">${nr==null?'':`<span class="nr">${nrText(nr)}</span>`}<span class="bild">${teilBild(e)}</span><span class="name"><b>${esc(zeilenName(e,nr,oben))}</b>${oben&&folge(e)?`<small class="autor">${esc(folgeOrt(folge(e)))}</small>`:e.autor&&nr==null?`<small class="autor">${esc(e.autor)}</small>`:''}<small>${st}</small>${heftKnopf(e.hefte)}</span>${HOLEN}</button><button class="mehr" aria-label="Mehr zu ${esc(kurz(e))}">${MEHR}</button></li>`;
const buchZeile=(q,st,nr,oben)=>q.v?zeile(q.v,0,0,st||(q.v.fern?standDort(q.v):stand(q.v)),nr,oben):regalZeile(q.e,st,nr,oben);
// Aus einzelnen Büchern werden Einheiten: ein Buch oder ein Stapel an der Stelle seines ersten Buchs
function einheiten(l){
 if(!inStapeln())return l;const s=new Map,r=[];
 for(const q of l){const n=stapelVon(q.x);if(!n)r.push(q);else if(s.has(n))s.get(n).l.push(q);else{const u={s:n,l:[q]};s.set(n,u);r.push(u)}}
 return r;
}
// Nach Titel zählt bei einem Stapel der Name der Reihe, nicht der seines ersten Buchs
const einheitName=u=>u.s||kurz(u.x),nachName=l=>[...l].sort((a,b)=>einheitName(a).localeCompare(einheitName(b),'de',{numeric:true}));
const einheitZeile=u=>u.s?stapelZeile(u.s):buchZeile(u);
const zeile=(v,i,l,st=stand(v),nr,oben)=>`<li data-id="${v.id}"${v===jetzt?' class="an"':v.fern?' class="fern"':''}><button class="karte" aria-label="${esc(kurz(v))} ${v.fern?'wieder laden':'abspielen'}, ${stand(v)}">${nr==null?'':`<span class="nr">${nrText(nr)}</span>`}<span class="bild${breite.has(v.id)?' breit':''}">${bildHtml(v)}</span><span class="name"><b>${esc(zeilenName(v,nr,oben))}${v.fav?HERZ:''}</b>${oben&&folge(v)?`<small class="autor">${esc(folgeOrt(folge(v)))}</small>`:buch(v)&&v.autor&&nr==null?`<small class="autor">${esc(v.autor)}</small>`:''}<small>${st}</small>${weit(v)}${heftKnopf(hefteZu(v))}</span>${v.fern?HOLEN:''}</button><button class="mehr" aria-label="Mehr zu ${esc(kurz(v))}"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="19" r="1.800"/></svg></button></li>`;
// Musik von YouTube hat oft breite Bilder. Sie bekommen auch einen breiten Platz statt schwarzer Balken
const breite=new Set;
for(const k of['liste','wolkeListe','weiterListe'])$(k).addEventListener('load',e=>{const i=e.target,li=i.closest?.('li');if(li?.dataset.id&&i.naturalWidth>i.naturalHeight*1.3){breite.add(li.dataset.id);i.parentNode.classList.add('breit')}},true);
$('coverWahl').onchange=e=>{einst.cover={...einst.cover,[reiter]:e.target.value};merk('einst',einst);zeichne()};
// Fortschritt rechts neben dem Cover, nur bei Angefangenem
const weit=v=>{if(!begonnen(v)||musik(v))return'';const p=Math.max(1,Math.min(99,Math.round(anteil(v)*100)));return`<span class="weit"><i><i style="width:${p}%"></i></i>${p} %</span>`};
// Weicher Rand an den Knopfzeilen, nur auf der Seite, auf der es weitergeht. jahreszeiten.js blendet den Schnee darauf genauso aus
const SAUM=30,saum=e=>{const l=Math.max(0,Math.min(SAUM,e.scrollLeft)),r=Math.max(0,Math.min(SAUM,e.scrollWidth-e.clientWidth-e.scrollLeft));e.classList.toggle('saum',l+r>=1);e.style.setProperty('--sl',l+'px');e.style.setProperty('--sr',r+'px')};
const saeume=()=>{saum($('filter'));saum($('staffeln'))};
for(const k of['filter','staffeln']){$(k).addEventListener('scroll',()=>saum($(k)),{passive:true});if(window.ResizeObserver)new ResizeObserver(()=>saum($(k))).observe($(k))}
document.fonts?.ready.then(saeume);
let zug=null,reiter=lies('reiter','musik'),sucheAuf=false,filterDa='alle';
const imReiter=()=>videos.filter(v=>art(v)===reiter);
function zeichne(){
 if(zug){zug.neu=true;return}
 clearTimeout(regalT);regalT=0;
 const alle=videos.length;
 const hier=imReiter(),n=hier.length,bu=reiter==='buch',mu=reiter==='musik',imRegal=regalRest(reiter).length;serienBauen();if(offeneReihe&&!serien.has(offeneReihe))offeneReihe='';
 $('reiter').hidden=!alle&&!Wolke.verbunden()&&!Buecher.zahl();$('reiter').innerHTML=Object.entries(ALLE).map(([k,t])=>{return`<button role="tab" data-r="${k}" aria-selected="${k===reiter}"><svg viewBox="0 0 24 24">${SYMBOL[k]}</svg><span>${t}</span></button>`}).join('');
 if(reiter==='lesen'){buecherZeichnen(alle);return}
  const pl=liste();const da0=hier.filter(v=>!v.fern).length,fort=n-da0+imRegal;const zahlen=bu?genreZahlen():new Map;if(filter.startsWith('g:')?!zahlen.has(filter.slice(2)):filter==='herz'?!n:filter!=='alle'&&!pl&&!(FILTER[filter]&&da0&&fort))filter='alle';
 const da=hier.filter(v=>!v.fern&&(!pl||pl.titel.includes(v.id)));
 $('regal').dataset.art=reiter;$('regal').dataset.cover=einst.cover?.[reiter]||'mittel';$('coverFeld').hidden=reiter==='video';$('coverWahl').value=einst.cover?.[reiter]||'mittel';$('leiste').hidden=!n&&imRegal<3;const viele=n+imRegal>2;$('sucheZeile').hidden=!sucheAuf;$('bLupe').hidden=!alle&&!regalRest().length&&!sucheAuf;$('bLupe').setAttribute('aria-expanded',sucheAuf);if(sucheAuf)$('leiste').hidden=false;$('filter').hidden=!n&&!imRegal||sucheAuf&&filter==='alle';
 sortZeigen();if(jetzt)$('bHeft').hidden=!hefteZu(jetzt).length;
 const chip=(k,t,z)=>`<button class="chip" data-f="${k}" aria-pressed="${k===filter}">${t}${z===undefined?'':' '+z}</button>`;
 const grund=(fort&&da0?chip('da',FILTER.da[0])+chip('box',imRegal||hier.some(v=>v.fern&&inBox(v))?FILTER.box[0]:'Nicht auf dem '+GERAET):'')+(n+imRegal?chip('alle','Alle'):''),wahl=pl?pl.name:filter.startsWith('g:')?genreName(filter.slice(2))+' '+zahlen.get(filter.slice(2)):'';
 $('filter').innerHTML=bu?grund+(wahl?`<button class="chip samm" data-f="alle" aria-pressed="true" aria-label="Auswahl ${esc(wahl)} aufheben"><span>${esc(wahl)}</span><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:'<button class="chip samm" data-samm><span>Sammlungen</span></button>'):grund+listen.filter(l=>l.art===reiter||hierIn(l)).map(l=>chip('l:'+l.id,esc(l.name),hierIn(l))).join('')+'<button class="chip neu" data-neu>+ Playlist</button>';if(n)$('filter').insertAdjacentHTML('beforeend',`<button class="chip herzen" data-f="${filter==='herz'?'alle':'herz'}" aria-pressed="${filter==='herz'}" aria-label="Nur Favoriten zeigen">${HERZ}</button>`);$('filter').classList.toggle('voll',bu&&!!(fort&&da0));
 // Nach dem Auswählen den aktiven Knopf ins Bild holen, falls die Zeile seitlich weitergeht
 if(filter!==filterDa){filterDa=filter;const F=$('filter'),x=F.querySelector('[aria-pressed=true]')?.getBoundingClientRect();if(x?.width){if(x.right>innerWidth-16)F.scrollLeft+=x.right-innerWidth+16;else if(x.left<16)F.scrollLeft+=x.left-16}}
 $('plKopf').hidden=!pl;if(pl){const x=hier.filter(v=>pl.titel.includes(v.id));$('plName').textContent=pl.name;$('plInfo').textContent=x.length?x.length+' Titel, '+minuten(x.reduce((a,v)=>a+v.dauer,0)):'Noch leer'}
 const l=auswahl(),dort=dortAuswahl();
 // Oben das aktuelle Buch, darunter die Einheiten auf dem Gerät und in der Dropbox. Eine Reihe steht nur an einer Stelle
 const oben=filter==='alle'&&!$('suche').value.trim()&&n+imRegal>1?weiterBuch():null,ohneOben=u=>u.s||!oben||u.x!==oben.x;
 $('weiterFeld').hidden=!oben;
 if(oben){$('weiterKopf').textContent=mu?'Zuletzt gehört':bu?oben.folgt?'Weiter in der Reihe':'Weiterhören':oben.folgt?'Nächste Folge':'Weiterschauen';$('weiterListe').innerHTML=buchZeile(oben,bu&&oben.folgt?`Teil ${nrText(oben.n)}, ${oben.v?oben.v.fern?standDort(oben.v):stand(oben.v):regalStand(oben.e)}`:undefined,undefined,true)}else $('weiterListe').innerHTML='';
 const nachGenre=bu&&!pl&&sortArt()==='genre'&&!filter.startsWith('g:');
 let unten=[];
 if(mu||pl){sichtbar=l.map(v=>({v,x:v}));$('liste').innerHTML=l.map(v=>zeile(v)).join('');unten=dort}
 else if(nachGenre){
  // Hier stehen Bücher mit und ohne Download zusammen, sonst gäbe es jedes Genre doppelt. Ein Buch mit mehreren Genres steht unter jedem
  sichtbar=null;const g=new Map;for(const q of[...l.map(v=>({v,x:v})),...dort].sort((a,b)=>SORT.titel(a.x,b.x))){const a=genres(q.x);for(const k of a.length?a:['']){if(!g.has(k))g.set(k,[]);g.get(k).push(q)}}
  $('liste').innerHTML=[...g.keys()].sort(genreFolge).map(k=>{const u=nachName(einheiten(g.get(k)).filter(ohneOben));return u.length?`<li class="gKopf"><h2>${esc(genreName(k))} <small>${g.get(k).length}</small></h2></li>`+u.map(einheitZeile).join(''):''}).join('');
 }else{
  sichtbar=einheiten(l.map(v=>({v,x:v}))).filter(ohneOben);if(sortArt()==='titel')sichtbar=nachName(sichtbar);const da=new Set(sichtbar.map(u=>u.s).filter(Boolean));
  $('liste').innerHTML=sichtbar.map(einheitZeile).join('');unten=einheiten(dort).filter(u=>ohneOben(u)&&!da.has(u.s));if(![...STANDSORT,'neu','kurz','lang','fav','zuletzt'].includes(sortArt()))unten=nachName(unten);
 }
 // Überschrift über der Liste, daneben die Sortierung. Steht hier nichts, rückt sie neben „In der Dropbox“
 const voll=!!$('liste').children.length,sortDa=viele&&!pl&&(voll||unten.length>0),wo=$(voll?'listKopf':'wolkeKopf');
 $('hierKopf').textContent=nachGenre?$('suche').value.trim()?'Gefunden':{alle:'Alle Hörbücher',da:'Runtergeladen',box:'In der Dropbox',herz:'Favoriten'}[filter]||'':filter==='herz'?'Favoriten':'Auf dem '+GERAET;
 $('sortFeld').hidden=!sortDa;if($('sortFeld').parentNode!==wo)wo.append($('sortFeld'));
 $('listKopf').hidden=!voll||!!pl||!sortDa&&(!bu||nachGenre||!oben&&!unten.length);
 $('ziehTipp').hidden=!sichtbar||sichtbar.length<2||lies('gezogen',false);
 reiheZeichnen();saeume();
 const e=$('leer');e.hidden=n>0&&l.length>0;e.className=n||$('suche').value.trim()?'kein':'';
 if(n&&pl&&!hierIn(pl))e.innerHTML='Hier ist noch nichts drin. Tippe auf „Titel auswählen“.';
 else if(filter==='herz'&&!$('suche').value.trim())e.innerHTML='Noch keine Favoriten. Tippe beim Abspielen unten rechts auf das Herz.';
 else if(n||$('suche').value.trim()){const w=$('suche').value.trim().toLowerCase(),x=Object.entries(REITER).map(([k,t])=>[k,t,k===reiter||!w?0:videos.filter(v=>art(v)===k&&sucht(v,w)).length]).filter(x=>x[2]);e.innerHTML='Hier nichts gefunden.'+x.map(([k,t,z])=>`<br><button class="chip" data-r="${k}">${z} Treffer bei ${t}</button>`).join('')}
 else if(alle)e.innerHTML=reiter==='buch'?'<h2>So kommen deine Hörbücher hierher</h2><ol class="hilfe"><li><b>Eine Datei pro Buch</b><span>M4B, M4A und MP3 gehen. Kapitel, Autor und Bild liest die App aus der Datei.</span></li><li><b>Viele Dateien pro Buch, zum Beispiel von CD</b><span>Öffne diesen Reiter, tippe auf „+“ und wähle alle Dateien des Buchs auf einmal aus. Die App macht daraus ein Hörbuch, und jede Datei wird ein Kapitel.</span></li></ol>':'<p class="kein">Hier ist noch nichts. Tippe oben rechts auf „+“.</p>';
 else e.innerHTML='<h2>So kommen deine Videos in die App</h2>'+hilfe()+'<button class="chip" data-sich>Sicherung einspielen</button>';
 regalZeichnen(unten);if(dort.length&&(!n||!l.length&&!pl))e.hidden=true;
 const g=da.filter(v=>v.gesehen);
 $('fuss').innerHTML='<button data-t="dropbox">Dropbox</button>'+(alle?`<span>${alle} Titel, ${groesse(videos.reduce((a,v)=>a+(v.fern?0:v.groesse),0))} auf dem ${GERAET}</span><button data-t="hilfe">Welche Dateien gehen?</button><button data-t="sicherung">Sicherung</button>`+(g.length?`<button data-t="raus">${reiter==='buch'?'Gehörte':'Gesehene'} löschen (${groesse(g.reduce((a,v)=>a+v.groesse,0))})</button>`:''):'')+`<button data-t="name">Dein Name</button><span>Fassung ${FASSUNG}</span>`;
}
// Bücher haben ihre eigene Ansicht. Suche, Filterzeile und Fuß teilen sie sich mit den anderen Reitern
function buecherZeichnen(alle){
 offeneReihe='';reiheZeichnen();$('regal').dataset.art='lesen';$('coverFeld').hidden=true;
 const n=Buecher.zahl();$('sucheZeile').hidden=!sucheAuf;$('bLupe').hidden=!n&&!sucheAuf;$('bLupe').setAttribute('aria-expanded',sucheAuf);
 const f=Buecher.zeichne($('suche').value);$('filter').innerHTML=f;$('filter').classList.toggle('voll',f.includes('data-bf="da"'));$('filter').hidden=!f||sucheAuf;$('leiste').hidden=!f&&!sucheAuf;saeume();
 $('fuss').innerHTML=`<button data-t="dropbox">Dropbox</button>${alle||n?'<button data-t="sicherung">Sicherung</button>':''}<button data-t="name">Dein Name</button><span>Fassung ${FASSUNG}</span>`;
}
// ---------- Titel, die nur in der Dropbox liegen: ausgegraut unter den eigenen, ein Tipp lädt sie. Alle Reiter teilen sich eine Liste (e.art)
let regal=[],regalZeit=0,regalLaeuft=false,regalNochmal=false;const kommt=new Set;
const gleich=(a,b)=>a.normalize().toLowerCase()===b.normalize().toLowerCase();
// Gehört der Titel v zu diesem Eintrag aus der Dropbox?
const passtZu=(e,v)=>{const t=v.teile||[v],n=e.dateien.length;return t.length===n&&(n>1?e.dateien.every(d=>t.some(q=>q.groesse===d.size)):v.groesse===e.groesse&&(e.groesse>2e7||gleich(v.datei,e.dateien[0].name)))};
const regalRest=k=>{
 const g=new Map;for(const v of videos)g.has(v.groesse)?g.get(v.groesse).push(v):g.set(v.groesse,[v]);
 return regal.filter(e=>(!k||artX(e)===k)&&!(e.dateien.length>1?videos:g.get(e.groesse)||[]).some(v=>passtZu(e,v)));
};
// Liegt die Datei eines Titels in der Dropbox? Sie steht dann im Regal, sonst merkt sich die App die Herkunft
const imRegalZu=v=>regal.find(e=>passtZu(e,v)),inBox=v=>!!imRegalZu(v)||!!v.ausBox&&Wolke.verbunden();
// Für „Neueste zuerst“ zählt das Datum aus der Dropbox. Fehlt die Datei dort, zählt, wann der Titel in die App kam
const dortAm=({e,v})=>(e||imRegalZu(v))?.am||v?.dazu||0;
// Unter der Liste: alles ohne Download. Schon mal Geladenes mit Hörstelle (v) und Bücher, die es nur in der Dropbox gibt (e)
function dortAuswahl(){
 if(!['alle','box','herz'].includes(filter)&&!filter.startsWith('g:'))return[];
 const s=$('suche').value.trim().toLowerCase(),t=x=>nurHerz(x)&&inGenre(x)&&(!s||sucht(x,s)),l=[...imReiter().filter(v=>v.fern&&t(v)).map(v=>({v,x:v})),...regalRest(reiter).filter(t).map(e=>({e,x:e}))];
 const k=sortArt(),titel=(a,b)=>SORT.titel(a.x,b.x),r=STANDSORT.includes(k)?{angefangen:[0,1,2],ungehoert:[1,0,2],gehoert:[2,0,1]}[k]:null,d=x=>x.dauer||(k==='kurz'?1e9:0);
 if(k==='neu'){for(const q of l)q.am=dortAm(q);return l.sort((a,b)=>b.am-a.am||titel(a,b))}
 return l.sort(r?(a,b)=>r.indexOf(rang(a.x))-r.indexOf(rang(b.x))||titel(a,b):k==='kurz'?(a,b)=>d(a.x)-d(b.x):k==='lang'?(a,b)=>d(b.x)-d(a.x):k==='zuletzt'?(a,b)=>(b.x.zuletzt||0)-(a.x.zuletzt||0)||titel(a,b):k==='fav'?(a,b)=>!!b.x.fav-!!a.x.fav||titel(a,b):titel);
}
function regalZeichnen(l){
 $('wolkeRegal').hidden=!l.length;if(!l.length){$('wolkeListe').innerHTML='';return}
 $('wolkeRegal').querySelector('h2').textContent=l.some(u=>(u.l||[u]).some(({e,v})=>e||inBox(v)))?'In der Dropbox':'Nicht auf dem '+GERAET;
 // Bei sehr vielen Liedern erst einmal nur einen Teil, sonst wird die Liste träge
 const zuViel=!mehrDort&&l.length>DORT+20;
 $('wolkeListe').innerHTML=(zuViel?l.slice(0,DORT):l).map(einheitZeile).join('')+(zuViel?`<li><button class="chip alles" data-alles>Alle ${l.length} zeigen</button></li>`:'');
 if(schau){schau.disconnect();if(reiter==='musik'&&Wolke.verbunden())for(const li of $('wolkeListe').querySelectorAll('li[data-w]'))schau.observe(li)}
}
const DORT=150;let mehrDort=false;
// Cover und Interpret von Liedern in der Dropbox erst holen, wenn die Zeile zu sehen ist. Das spart unterwegs Datenvolumen
const liedWarten=new Set;let liedLaeuft=false;
const schau='IntersectionObserver'in window?new IntersectionObserver(x=>{for(const{isIntersecting:da,target:li}of x){const e=regal.find(e=>e.dateien[0].id===li.dataset.w);if(!e||e.geprueft===1)continue;da?liedWarten.add(e):liedWarten.delete(e)}liederFuellen()}):null;
async function liederFuellen(){
 if(liedLaeuft)return;liedLaeuft=true;let neu=false;
 try{for(let e;(e=liedWarten.values().next().value)&&!amLaden&&navigator.onLine;){liedWarten.delete(e);if(e.geprueft===1||!regal.includes(e))continue;
  const f=Wolke.fern(e.dateien[0]),netz=x=>{if(['Netz','Getrennt','Rechte'].includes(x.name))throw x};
  try{e.autor=(await Kapitel(f,0,true)).autor||''}catch(x){netz(x)}
  try{e.bild=await cover(f)}catch(x){netz(x)}
  e.geprueft=1;neu=true;regalBald()}}catch(x){console.warn('Lieder',x.message)}
 finally{liedLaeuft=false;if(neu)regalMerken()}
}
// Beim Nachladen von Covern und Autoren nicht nach jedem Buch die ganze Liste neu malen
let regalT=0;
const regalBald=()=>{if(!regalT)regalT=setTimeout(()=>{regalT=0;zeichne()},700)};
const regalMerken=()=>Speicher.sichereRegal(regal).catch(e=>console.warn('Regal',e));
// Neue Liste aus der Dropbox, schon gefundene Bilder und Angaben bleiben
function regalUebernehmen(l,k){
 // MKV geht auf dem iPhone nicht. Liegen Musik und Hörbücher im selben Ordner, bleiben die Hörbücher bei den Hörbüchern
 if(k==='video')l=l.filter(e=>!/\.mkv$/i.test(e.dateien[0].name));
 if(k==='musik'){const b=new Set(regal.filter(e=>artX(e)==='buch').flatMap(e=>e.dateien.map(d=>d.id)));l=l.filter(e=>!/\.m4b$/i.test(e.dateien[0].name)&&!b.has(e.dateien[0].id))}
 const alt=new Map(regal.filter(e=>artX(e)===k).map(e=>[e.dateien[0].id,e]));
 regal=[...regal.filter(e=>artX(e)!==k),...l.map(({v,...e})=>{const a=alt.get(e.dateien[0].id);return{...(a&&a.groesse===e.groesse&&a.jpg===e.jpg?a:{}),...e,art:k}})];
 regalMerken();zeichne();
}
async function regalAuffrischen(sofort){
 if(Wolke.verloren())return;
 if(Wolke.verbunden())Buecher.auffrischen(sofort);
 const ks=Wolke.verbunden()?['buch','video','musik'].filter(k=>Wolke.ordner(k)):[];
 if(regal.some(e=>!ks.includes(artX(e)))){regal=regal.filter(e=>ks.includes(artX(e)));regalMerken();zeichne()}
 if(!ks.length)return;
 if(regalLaeuft){regalNochmal=regalNochmal||!!sofort;return}
 if(!navigator.onLine)return;
 regalLaeuft=true;
 try{
  if(sofort||Date.now()-regalZeit>300000){
   // Fehlt ein Ordner, sollen die anderen Reiter trotzdem stimmen
   for(const k of ks)try{const l=await wolkenInhalt(k);regalUebernehmen(l,k);if(k==='video')utNachholen(l)}catch(x){if(x.name!=='Weg')throw x;console.warn('Dropbox-Ordner',k,x.message)}
   regalZeit=Date.now();
  }
  await regalFuellen();await genreNachholen();await hefteLeise();await filmeFuellen();
 }catch(x){console.warn('Dropbox-Regal',x.message)}
 finally{regalLaeuft=false;if(regalNochmal){regalNochmal=false;regalAuffrischen(true)}}
}
// Bild, Autor und Dauer einmal je Buch: Bild aus dem JPG im Ordner, sonst aus der Hörbuchdatei. Bei schlechtem Netz geht es beim nächsten Mal weiter
async function regalFuellen(){
 // Bücher aus älteren Fassungen haben noch kein Genre, bei ihnen fehlt nur das. Neue Bücher kommen zuerst dran
 for(const e of regal.filter(e=>artX(e)==='buch'&&(e.geprueft!==1||e.genre===undefined)).sort((a,b)=>(a.geprueft===1)-(b.geprueft===1))){
  if(amLaden||regalNochmal||!regal.includes(e))return;
  const f=Wolke.fern(e.dateien[0]),netz=x=>{if(['Netz','Getrennt','Rechte'].includes(x.name))throw x;console.warn('Regal',e.titel,x)};
  if(e.jpg&&!e.bild&&e.geprueft!==1)try{e.bild=await verkleinert(new Blob([await Wolke.ganz(e.jpg)],{type:/png$/i.test(e.jpgName)?'image/png':'image/jpeg'}),640)}catch(x){netz(x)}
  try{const r=await Kapitel(f,0,true);e.autor=r.autor;e.genre=r.genre||'';if(e.dateien.length===1)e.dauer=r.dauer||0}catch(x){netz(x);e.genre=e.genre||''}
  if(!e.bild&&e.geprueft!==1)try{e.bild=await cover(f)}catch(x){netz(x)}
  e.geprueft=1;await regalMerken();regalBald();
 }
}
// Videos: ein gleichnamiges Bild daneben geht vor, sonst ein Einzelbild aus dem Video (rund 2 bis 3 MB je Folge, siehe vorschau.js).
// Beides nur einmal, das Ergebnis bleibt gespeichert. Was nicht geht, behält das Abspielsymbol
async function filmeFuellen(){
 for(const e of regal.filter(e=>artX(e)==='video'&&e.film!==1).sort((a,b)=>a.titel.localeCompare(b.titel,'de',{numeric:true}))){
  if(amLaden||regalNochmal||!navigator.onLine)return;if(!regal.includes(e)||videos.some(v=>passtZu(e,v)&&v.bild))continue;
  const netz=x=>{if(['Netz','Getrennt','Rechte'].includes(x.name))throw x;console.warn('Vorschau',e.titel,x.message)};
  if(e.jpg&&!e.bild)try{e.bild=await verkleinert(new Blob([await Wolke.ganz(e.jpg)],{type:/png$/i.test(e.jpgName)?'image/png':'image/jpeg'}),640)}catch(x){netz(x)}
  if(!e.bild&&/\.(mp4|m4v|mov)$/i.test(e.dateien[0].name))try{const r=await Vorschau(Wolke.fern(e.dateien[0]),knipse);e.bild=r.bild;e.dauer=r.dauer||0}catch(x){netz(x)}
  e.film=1;await regalMerken();regalBald();
 }
}
// Ein Tipp lädt. Weiß die App nicht, wo die Datei liegt, fragt sie nach
function wiederLaden(v){
 const e=imRegalZu(v);if(kommt.has(v.id))return;if(!e||!Wolke.verbunden()&&!Wolke.verloren()){holen(v);return}
 if(!navigator.onLine){melde('Zum Laden aus der Dropbox brauchst du Internet.',1);return}
 kommt.add(v.id);einreihen([{...e,v}]);
}
function ladeBuch(e){
 if(kommt.has(e.dateien[0].id))return;
 if(!navigator.onLine){melde('Zum Laden aus der Dropbox brauchst du Internet.',1);return}
 einreihen([e]);
}
const nimmTeil=q=>q.e?ladeBuch(q.e):q.v.fern?wiederLaden(q.v):oeffne(q.v);
function tippe(x){
 ausWeiter=x.currentTarget===$('weiterListe');
 const li=x.target.closest('li');if(!li)return;const d=li.dataset,mehr=x.target.closest('.mehr'),heft=x.target.closest('[data-heft]');
 if(x.target.closest('[data-alles]')){mehrDort=true;zeichne();return}
 if(d.reihe!=null){offeneReihe=d.reihe;offeneStaffel=null;rollVor=scrollY;zeichne();scrollTo(0,0);$('reiheZur').focus({preventScroll:true});return}
 const v=d.id&&videos.find(v=>v.id===d.id);if(v){heft?heftOeffnen(kurz(v),hefteZu(v)):mehr?menue(v):nimmTeil({v});return}
 const e=d.w&&regal.find(e=>e.dateien[0].id===d.w);if(e)heft?heftOeffnen(kurz(e),e.hefte):mehr?menueRegal(e):ladeBuch(e);
}
for(const k of['liste','wolkeListe','weiterListe','reiheListe'])$(k).onclick=tippe;
// ---------- Geöffnete Reihe
function reiheZeichnen(){
 seitWischen(!!offeneReihe);$('regal').classList.toggle('inReihe',!!offeneReihe);$('reihe').hidden=!offeneReihe;if(!offeneReihe){$('reiheListe').innerHTML='';return}
 const alle=serien.get(offeneReihe),d=dran(alle),z=d.v,b=$('reiheLos'),vi=reiter==='video',st=vi?[...new Set(alle.map(q=>folge(q.x).st))]:[];
 if(vi&&!st.includes(offeneStaffel))offeneStaffel=folge(d.x).st;
 const t=vi?alle.filter(q=>folge(q.x).st===offeneStaffel):alle,g=t.filter(q=>q.v?.gesehen).length,hier=t.filter(istDa).length;
 $('reiheName').textContent=offeneReihe;
 $('reiheInfo').textContent=vi?`${staffel(offeneStaffel)}: ${folgenZahl(t.length)}, ${hier===t.length?'alle':hier||'keine'} auf dem ${GERAET}`+(g?`, ${g===t.length?'alle':g} gesehen`:'')+(l=>l.length?`. Es ${l.length>1?'fehlen':'fehlt'} Folge ${undListe(l)}.`:'')(luecken(t)):(t.length===1?'1 Teil':t.length+' Teile')+(g?`, ${g===t.length?'alle':g} gehört`:'');
 const f=vi&&folge(d.x),nr=vi?(st.length>1?staffel(f.st)+', ':'')+folgeNr(f):'Teil '+nrText(d.n),tu=vi?'schauen':'hören';
 b.disabled=wirdGeladen(d);b.textContent=b.disabled?`${nr} wird geladen …`:`${nr} `+(!istDa(d)?d.e||inBox(z)?'aus der Dropbox laden':'wieder laden':z===jetzt||begonnen(z)?'weiter'+tu:z.gesehen?'noch einmal '+tu:tu);
 if(vi&&!d.v?.gesehen&&!(d.v&&begonnen(d.v))){const vor=alle[alle.indexOf(d)-1],x=vor?.v?.gesehen?fehltNach(vor.v):'';if(x){b.disabled=true;b.textContent=x+' ist noch nicht da'}}
 $('staffeln').hidden=st.length<2;$('staffeln').innerHTML=st.length<2?'':st.map(n=>`<button class="chip" data-st="${n}" aria-pressed="${n===offeneStaffel}">${staffel(n)}</button>`).join('');
 const x=$('staffeln').querySelector('[aria-pressed=true]')?.getBoundingClientRect();if(x?.width&&(x.right>innerWidth-16||x.left<16))$('staffeln').scrollLeft+=x.left-16;
 $('reiheListe').innerHTML=t.map(q=>buchZeile(q,undefined,vi?folge(q.x).f:q.n)).join('');
}
$('staffeln').onclick=e=>{const b=e.target.closest('[data-st]');if(b){const x=$('staffeln').scrollLeft;offeneStaffel=+b.dataset.st;$('staffeln').innerHTML='';zeichne();$('staffeln').scrollLeft=Math.max(x,$('staffeln').scrollLeft)}};
const reiheZu=()=>{offeneReihe='';zeichne();scrollTo(0,rollVor)};
// In einer Reihe führt Wischen nach rechts zurück, egal wo auf der Seite, damit es mit einem Daumen geht.
// Die Bewegung wird nur abgehört, solange eine Reihe offen ist. So bleibt das Scrollen sonst unberührt
let seit=null,seitEnde=0,seitAn=false;
function seitStart(e){
 if(seit?.an)seitZurueck();seit=null;
 if(!offeneReihe||e.touches.length>1||!$('blattH').hidden||Heft.offen()||Leser.offen()||e.target.closest?.('#spieler,#lade,#staffeln'))return;
 const t=e.touches[0];seit={x:t.clientX,y:t.clientY,d:0,an:false,t:e.timeStamp};$('reihe').style.transition='';
}
function seitZug(e){
 if(!seit)return;if(e.touches.length>1){if(seit.an)seitZurueck();seit=null;return}
 const t=e.touches[0],d=t.clientX-seit.x,dy=t.clientY-seit.y;
 if(!seit.an){
  if(Math.abs(d)<10&&Math.abs(dy)<10)return;
  if(d<=0||d<Math.abs(dy)*1.3||!e.cancelable){seit=null;return}
  seit.an=true;
 }
 e.preventDefault();seit.d=Math.max(0,d);
 $('reihe').style.transform=`translateX(${seit.d}px)`;$('reihe').style.opacity=1-Math.min(.6,seit.d/innerWidth*.8);
}
function seitZurueck(){const r=$('reihe').style;r.transition='transform .18s,opacity .18s';r.transform=r.opacity='';setTimeout(()=>{r.transition=''},200)}
function seitLos(e){
 const w=seit;seit=null;if(!w?.an)return;seitEnde=Date.now();
 const schnell=w.d/Math.max(1,e.timeStamp-w.t)>.35&&w.d>30;
 if(e.type==='touchcancel'||w.d<Math.min(90,innerWidth*.22)&&!schnell){seitZurueck();return}
 const r=$('reihe').style;r.transition='transform .15s ease-out,opacity .15s';r.transform='translateX(100%)';r.opacity=0;
 setTimeout(()=>{r.transition=r.transform=r.opacity='';if(offeneReihe)reiheZu()},150);
}
function seitWischen(an){
 if(an===seitAn)return;seitAn=an;const f=an?'addEventListener':'removeEventListener';
 document[f]('touchstart',seitStart,{passive:true});document[f]('touchmove',seitZug,{passive:false});document[f]('touchend',seitLos);document[f]('touchcancel',seitLos);
}
// Nach dem Wischen soll das Buch unter dem Finger nicht auch noch starten
document.addEventListener('click',e=>{if(Date.now()-seitEnde<400){e.preventDefault();e.stopImmediatePropagation()}},true);
$('reiheZur').onclick=reiheZu;$('reiheLos').onclick=()=>{const t=serien.get(offeneReihe);if(t)nimmTeil(dran(t))};
addEventListener('online',()=>{regalAuffrischen();nachDropbox()});
// Die Knöpfe heißen so, wie sie auf dem iPhone in seiner Sprache stehen (deutsch, sonst englisch)
function hilfe(){
 const de=/^de/i.test(navigator.language||'');
 return'<ol class="hilfe">'+(iOS&&!installiert&&!rahmen?'<li><b>Zuerst auf den '+(de?'Home-Bildschirm':'Homescreen')+'</b><span>'+(de?'In Safari auf „Teilen“ tippen (je nach Ansicht steckt es im Seitenmenü), dann nach unten zum Eintrag mit „Home-Bildschirm“. Steht dort „Als Web-App öffnen“, lass es an.':'In Safari auf „Share“ tippen (je nach Ansicht steckt es im Page Menu), dann „Add to Home Screen“. Steht dort „Open as Web App“, lass es an.')+' Danach die App von dort öffnen und erst darin Videos hinzufügen, denn beide haben getrennte Speicher.</span></li>':android&&!installiert&&!rahmen?'<li><b>Auf den Startbildschirm</b><span>'+(/SamsungBrowser|Firefox|EdgA|OPR/.test(navigator.userAgent)?'Öffne das Menü des Browsers':'Tippe oben rechts auf die drei Punkte')+' und wähle „Zum Startbildschirm hinzufügen“ oder „App installieren“. Danach startet das Nachtkino wie eine normale App.</span></li>':'')+
 '<li><b>Datei auswählen</b><span>'+(iOS?de?'„+“ oben rechts, dann „Dateien auswählen“ für die Dateien-App, iCloud Drive und Dropbox oder „Fotomediathek“ für Videos aus Fotos. ':'„+“ oben rechts, dann „Choose Files“ für Files, iCloud Drive und Dropbox oder „Photo Library“ für Videos aus Fotos. ':android?'„+“ oben rechts antippen und Dateien vom Handy auswählen, auch mehrere auf einmal. ':'„+“ oben rechts antippen oder die Dateien ins Fenster ziehen. ')+'Die App legt eine Kopie an und spielt sie auch ohne Internet.</span></li>'+
 '<li><b>Am besten MP4 mit H.264</b><span>Das läuft überall. Videos in AV1 oder VP9 und MKV-Dateien spielen viele Geräte nicht ab. Die App prüft das vor dem Kopieren und sagt dir Bescheid.</span></li>'+
 '<li><b>Musik</b><span>MP3 und M4A gehen auch. Lieder spielen der Reihe nach, von oben nach unten. Lange drücken und ziehen ändert die Reihenfolge.</span></li><li><b>Hörbücher</b><span>M4B, M4A und MP3, mit Kapiteln. Besteht ein Buch aus vielen Dateien, öffne zuerst den Reiter „Hörbücher“ und wähle dann alle auf einmal aus.</span></li><li><b>Untertitel</b><span>SRT- und VTT-Dateien mit demselben Namen wie das Video werden automatisch zugeordnet.</span></li></ol>';
}
// ---------- Eigene Reihenfolge: lange drücken und ziehen, mit der Maus sofort
function ordne(sicht){
 const pl=liste();
 if(pl){
  const drin=new Set(sicht.map(v=>v.id));let k=0;pl.titel=pl.titel.map(id=>drin.has(id)?sicht[k++].id:id);listenMerken();merk('gezogen',true);
  if(jetzt&&pl.titel.includes(jetzt.id)){reihe=auswahl();nachbarn()}
  return;
 }
 const alle=[...videos].sort(sortiert()),drin=new Set(sicht);let k=0;
 const neu=alle.map(v=>drin.has(v)?sicht[k++]:v);
 neu.forEach((v,p)=>{if(v.platz!==p){v.platz=p;sichern(v)}});
 sort='eigen';merk('sort',sort);merk('gezogen',true);
 // Was gerade läuft, spielt ab jetzt in der neuen Reihenfolge weiter
 if(jetzt){const a=auswahl();reihe=a.includes(jetzt)?a:neu;nachbarn()}
}
{
 const L=$('liste');let wart=0,start=null,sperre=0;
 const an=(li,y)=>{
  const l=[...L.children],i=l.indexOf(li);if(i<0||l.length<2||!sichtbar)return;
  zug={li,i,ziel:i,y0:y+scrollY,y,neu:false,box:l.map(e=>({e,o:e.offsetTop,h:e.offsetHeight}))};
  li.classList.add('zieht');L.classList.add('ordnen');requestAnimationFrame(rollen);
 };
 const zu=y=>{
  zug.y=y;const {i,box}=zug,d=y+scrollY-zug.y0,b=box[i],mitte=b.o+d+b.h/2;let z=i;
  box.forEach((x,j)=>{const m=x.o+x.h/2;if(j<i&&mitte<m)z=Math.min(z,j);if(j>i&&mitte>m)z=Math.max(z,j)});
  zug.ziel=z;b.e.style.transform=`translateY(${d}px)`;
  box.forEach((x,j)=>{if(j!==i)x.e.style.transform=j>i&&j<=z?`translateY(${-b.h}px)`:j<i&&j>=z?`translateY(${b.h}px)`:''});
 };
 // Am oberen und unteren Rand rollt die Liste mit
 const rollen=()=>{
  if(!zug)return;const u=innerHeight-(klein()?170:90),t=zug.y<110?(zug.y-110)/9:zug.y>u?(zug.y-u)/9:0;
  if(t){scrollBy(0,Math.max(-14,Math.min(14,t)));zu(zug.y)}
  requestAnimationFrame(rollen);
 };
 const aus=gilt=>{
  clearTimeout(wart);start=null;if(!zug)return;
  const {i,ziel,box}=zug;zug=null;sperre=Date.now();
  box.forEach(x=>x.e.style.transform='');L.classList.remove('ordnen');box[i].e.classList.remove('zieht');
  if(gilt&&ziel!==i){const s=[...sichtbar];s.splice(ziel,0,...s.splice(i,1));ordne(s.flatMap(u=>u.s?u.l.map(q=>q.v).sort((a,b)=>gruppe(a).n-gruppe(b).n):[u.v]))}
  zeichne();
 };
 L.addEventListener('touchstart',e=>{
  const li=e.target.closest('li');if(e.touches.length>1||!li||e.target.closest('.mehr')){aus(false);return}
  const t=e.touches[0];start={x:t.clientX,y:t.clientY};clearTimeout(wart);
  wart=setTimeout(()=>{if(start&&li.isConnected)an(li,start.y)},380);
 },{passive:true});
 L.addEventListener('touchmove',e=>{
  const t=e.touches[0];if(zug){e.preventDefault();zu(t.clientY)}
  else if(start&&Math.hypot(t.clientX-start.x,t.clientY-start.y)>8){clearTimeout(wart);start=null}
 },{passive:false});
 L.addEventListener('touchend',()=>aus(true));L.addEventListener('touchcancel',()=>aus(false));
 L.addEventListener('mousedown',e=>{
  const li=e.target.closest('li');if(e.button||!li||e.target.closest('.mehr')||Date.now()-sperre<600)return;
  const y=e.clientY;
  const bew=e=>{if(!zug&&Math.abs(e.clientY-y)>6&&li.isConnected)an(li,y);if(zug){e.preventDefault();zu(e.clientY)}};
  const los=()=>{removeEventListener('mousemove',bew);removeEventListener('mouseup',los);aus(true)};
  addEventListener('mousemove',bew);addEventListener('mouseup',los);
 });
 L.addEventListener('contextmenu',e=>{if(zug||start)e.preventDefault()});L.addEventListener('dragstart',e=>e.preventDefault());
 // Nach dem Loslassen soll der Titel nicht auch noch starten
 L.addEventListener('click',e=>{if(Date.now()-sperre<350){e.preventDefault();e.stopImmediatePropagation()}},true);
}
$('filter').onclick=e=>{const b=e.target.closest('[data-f]');if(b){filter=b.dataset.f;zeichne()}else if(e.target.closest('[data-samm]'))sammlungenBlatt();else if(e.target.closest('[data-neu]'))neuePlaylist()};
$('plWahl').onclick=()=>titelWaehlen(liste());
// Playlist-Knopf lange drücken (oder Rechtsklick): umbenennen. Seitliches Schieben der Zeile bricht ab
{
 const F=$('filter');let halt=null,sperre=0;
 const von=e=>{const b=e.target.closest('[data-f^="l:"]');return b&&{b,l:listen.find(l=>l.id===b.dataset.f.slice(2))}};
 const aus=()=>{if(!halt)return;clearTimeout(halt.t);halt.b.classList.remove('halten');halt=null};
 const auf=({b,l})=>{aus();if(!l||!b.isConnected||!$('blattH').hidden)return false;sperre=Date.now();playlistName(l);return true};
 F.addEventListener('pointerdown',e=>{
  aus();const q=von(e);if(!q?.l||e.button)return;let offen=false;
  // Der Tipp beim Loslassen darf das Blatt nicht gleich wieder schließen. Nur beim Loslassen öffnet iOS auch die Tastatur
  q.b.addEventListener('touchend',x=>{if(offen){x.preventDefault();$('plEin')?.focus()}},{once:true});
  q.b.classList.add('halten');halt={...q,x:e.clientX,y:e.clientY,t:setTimeout(()=>{offen=auf(q)},500)};
 });
 addEventListener('pointermove',e=>{if(halt&&Math.hypot(e.clientX-halt.x,e.clientY-halt.y)>10)aus()});
 for(const n of['pointerup','pointercancel'])addEventListener(n,aus);
 F.addEventListener('contextmenu',e=>{const q=von(e);if(!q?.l)return;e.preventDefault();if(e.pointerType!=='touch')auf(q)});
 F.addEventListener('click',e=>{if(Date.now()-sperre<700){e.preventDefault();e.stopImmediatePropagation()}},true);
}
$('plMehr').onclick=()=>playlistMenue(liste());
function wechsleReiter(k){reiter=k;mehrDort=false;filter='alle';offeneReihe='';Buecher.reiheZu();merk('reiter',k);zeichne()}
$('reiter').onclick=$('leer').onclick=e=>{if(e.target.closest('[data-sich]')){sicherungBlatt();return}const b=e.target.closest('[data-r]');if(b)wechsleReiter(b.dataset.r)};
// Im Hauptmenü wischt man zwischen Musik, Videos und Hörbüchern hin und her. Ist ein Genre oder eine Playlist gewählt, führt „nach rechts“ erst zurück zu „Alle“.
// Bewegt werden nur die sichtbaren Zeilen, bei 270 Büchern wäre die ganze Liste zu schwer. Quer scrollt hier nichts (touch-action im CSS), darum genügt passives Zuhören
{
 let w=null,ende=0;const rollte={};
 const teile=()=>[...$('regal').querySelectorAll('#leiste,#plKopf,#weiterKopf,.kopfZeile,li,#leer,#ziehTipp,#buecherei')].filter(e=>{if(e.parentElement.closest('#leer'))return false;const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight});
 const ziel=d=>{
  if(d>0&&(reiter==='lesen'?Buecher.tipp():/^(g:|l:|herz)/.test(filter)))return'alle';
  const r=Object.keys(ALLE);return r[r.indexOf(reiter)+(d<0?1:-1)];
 };
 const stell=(l,d,k)=>l.forEach(e=>{e.style.transform=d?`translateX(${d}px)`:'';e.style.opacity=k==null?'':k});
 const los=(l,d,zurueck)=>{stell(l,0);if(d&&!ruhig.matches)l.forEach(e=>e.animate([{transform:`translateX(${d}px)`,opacity:zurueck?.9:.25},{transform:'none',opacity:1}],{duration:190,easing:'ease-out'}))};
 const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
 document.addEventListener('touchstart',e=>{
  if(w?.an)los(w.l,0);w=null;
  if(offeneReihe||zug||e.touches.length>1||$('reiter').hidden||!$('blattH').hidden||offen()||Heft.offen()||Leser.offen()||e.target.closest?.('#spieler,#lade,#filter,#sucheZeile,select'))return;
  const t=e.touches[0];w={x:t.clientX,y:t.clientY,d:0,an:false,t:e.timeStamp};
 },{passive:true});
 document.addEventListener('touchmove',e=>{
  if(!w)return;if(zug||e.touches.length>1){if(w.an)los(w.l,0);w=null;return}
  const t=e.touches[0],d=t.clientX-w.x,dy=t.clientY-w.y;
  if(!w.an){
   if(Math.abs(d)<12&&Math.abs(dy)<12)return;
   if(Math.abs(d)<Math.abs(dy)*1.5){w=null;return}
   w.an=true;w.l=teile();
  }
  // Wo es nicht weitergeht, gibt die Liste nur ein kleines Stück nach
  w.d=d;const geht=ziel(d),x=geht?d*.55:d*.14;stell(w.l,x,geht?1-Math.min(.55,Math.abs(d)/innerWidth*.9):1);
 },{passive:true});
 const fertig=e=>{
  const v=w;w=null;if(!v?.an)return;ende=Date.now();
  const k=ziel(v.d),weit=Math.abs(v.d),schnell=weit/Math.max(1,e.timeStamp-v.t)>.35&&weit>35;
  if(e.type==='touchcancel'||!k||weit<Math.min(100,innerWidth*.25)&&!schnell){los(v.l,v.d*(k?.55:.14),true);return}
  stell(v.l,0);
  if(k==='alle'){filter='alle';const y=reiter==='lesen'?Buecher.zurueck():0;zeichne();scrollTo(0,y)}
  else{rollte[reiter]=scrollY;wechsleReiter(k);scrollTo(0,rollte[k]||0)}
  los(teile(),v.d<0?70:-70);
 };
 document.addEventListener('touchend',fertig);document.addEventListener('touchcancel',fertig);
 // Nach dem Wischen soll das Buch unter dem Finger nicht auch noch starten
 document.addEventListener('click',e=>{if(Date.now()-ende<400){e.preventDefault();e.stopImmediatePropagation()}},true);
}
$('reiter').onkeydown=e=>{if(/^Arrow(Left|Right)$/.test(e.key)){const r=Object.keys(ALLE);wechsleReiter(r[(r.indexOf(reiter)+(e.key==='ArrowRight'?1:r.length-1))%r.length]);$('reiter').querySelector('[aria-selected=true]').focus()}};
$('suche').oninput=zeichne;
// Die Lupe öffnet das Suchfeld. Der Fokus muss direkt im Tipp gesetzt werden, sonst kommt auf dem iPhone keine Tastatur
const sucheZu=()=>{sucheAuf=false;$('suche').value='';$('suche').blur();zeichne()};
$('bLupe').onclick=()=>{if(sucheAuf&&!offeneReihe&&!Buecher.inReihe()){sucheZu();return}sucheAuf=true;offeneReihe='';Buecher.reiheZu();zeichne();$('suche').focus()};
$('sucheZu').onclick=()=>{sucheZu();$('bLupe').focus({preventScroll:true})};
$('suche').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('sort').onchange=e=>{sort=e.target.value;merk('sort',sort);zeichne()};
$('bPlus').onclick=()=>plus();
// Der Name steht im Spruch unter der Eule. null: noch nie gefragt, leer: möchte keinen
const nameMerken=n=>{merk('name',n);dispatchEvent(new Event('name'))};
function nameBlatt(neu){
 blatt(`${neu?'<img class="gruss" src="eule.webp" width="60" height="70" alt="">':''}<h3>${neu?'Huhu, schön, dass du da bist! Wie heißt du?':'Wie heißt du?'}</h3><p>Dann kann ich dich richtig begrüßen.</p><form><input type="search" id="deinName" name="rufname" aria-label="Dein Name" maxlength="20" placeholder="Dein Name" autocomplete="off" autocorrect="off" autocapitalize="words" enterkeyhint="done" value="${esc(lies('name','')||'')}"><div class="zwei"><button type="button" data-n>${neu?'Lieber nicht':'Abbrechen'}</button><button class="haupt">Fertig</button></div></form>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()};
 $('blatt').onsubmit=e=>{e.preventDefault();const n=$('deinName').value.trim();blattZu();nameMerken(n)};
}
// Einmal beim ersten Öffnen. Wer schon vor Fassung 56 Titel oder eine Dropbox drin hatte, ist Kati und wird nicht gefragt
function nameErst(){
 if(rahmen||lies('name',null)!==null||!$('blattH').hidden||offen())return;
 if(videos.length||Wolke.verbunden()){nameMerken('Kati');return}
 merk('name','');nameBlatt(true);
}
$('fuss').onclick=e=>{const t=e.target.dataset.t;if(t==='name')nameBlatt();if(t==='sicherung')sicherungBlatt();if(t==='dropbox')dropboxBlatt();if(t==='hilfe')blatt('<h3>So kommen deine Videos in die App</h3>'+hilfe()+'<div class="zwei" style="margin-top:16px"><button data-n>Schließen</button></div>'),$('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()};
 if(t==='raus'){const g=imReiter().filter(v=>v.gesehen&&!v.fern);frage(reiter==='buch'?g.length===1?'Das gehörte Hörbuch löschen?':g.length+' gehörte Hörbücher löschen?':g.length===1?'Das gesehene Video löschen?':g.length+' gesehene Videos löschen?',async()=>{for(const v of g)await weg(v);zeichne();melde('Gelöscht')})}};

// ---------- Blätter (Menüs)
let blattVon=null;
function blatt(html){$('melde').classList.remove('da');if($('blattH').hidden)blattVon=document.activeElement;$('blatt').innerHTML=html;$('blattH').classList.toggle('oben',!!$('blatt').querySelector('input'));$('blattH').hidden=false;document.body.classList.add('zu');$('blatt').querySelector('input,button')?.focus({preventScroll:true})}
function blattZu(){$('blattH').hidden=true;$('blatt').onclick=$('blatt').onsubmit=null;if(!offen()&&!Leser.offen())document.body.classList.remove('zu');blattVon?.focus?.({preventScroll:true});zeige()}
$('blattH').onclick=e=>{if(e.target===$('blattH'))blattZu()};
function frage(t,ja,text){
 blatt(`<h3>${esc(t)}</h3><p>${text||'Gelöscht wird nur die Kopie in dieser App. Deine ursprüngliche Datei bleibt, wo sie ist, zum Beispiel in der Dropbox.'}</p><div class="zwei"><button data-n>Behalten</button><button class="haupt" data-j>Löschen</button></div>`);
 $('blatt').onclick=async e=>{if(e.target.closest('[data-n]'))blattZu();if(e.target.closest('[data-j]')){blattZu();try{await ja()}catch(x){melde('Das Löschen hat nicht geklappt: '+x.message,1)}}};
}
// ---------- Playlists anlegen und füllen
function nameFragen(titel,wert,knopf,fertig,bsp='Zum Beispiel Halloween',was='Playlist'){
 blatt(`<h3>${titel}</h3><form><input type="search" id="plEin" name="liedersammlung" aria-label="${was}" maxlength="60" placeholder="${bsp}" autocomplete="off" autocorrect="off" enterkeyhint="done" value="${esc(wert)}"><div class="zwei"><button type="button" data-n>Abbrechen</button><button class="haupt">${knopf}</button></div></form>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()};
 $('blatt').onsubmit=e=>{e.preventDefault();const n=$('plEin').value.trim();if(!n)return;blattZu();fertig(n)};
}
function neuePlaylist(v){
 nameFragen('Neue Playlist','','Anlegen',n=>{
  const l={id:Date.now().toString(36),name:n,art:reiter,titel:v?[v.id]:[]};listen.push(l);listenMerken();
  if(v){zeichne();melde('In „'+n+'“')}else{filter='l:'+l.id;zeichne();titelWaehlen(l)}
 });
}
const hakenZeile=(id,an,text)=>`<button class="zeile haken" data-id="${id}" aria-pressed="${an}"><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10"/><path d="M-4.500 .3L-1.300 3.500 5-3.300"/></svg><span>${esc(text)}</span></button>`;
function titelWaehlen(l){
 const x=imReiter().sort(sortiert());
 blatt(`<h3>Was soll in „${esc(l.name)}“?</h3>`+x.map(v=>hakenZeile(v.id,l.titel.includes(v.id),kurz(v))).join('')+'<div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>');
 $('blatt').onclick=e=>{
  if(e.target.closest('[data-n]')){blattZu();return}
  const b=e.target.closest('[data-id]');if(!b)return;const id=b.dataset.id,an=!l.titel.includes(id);
  l.titel=an?[...l.titel,id]:l.titel.filter(i=>i!==id);b.setAttribute('aria-pressed',an);listenMerken();zeichne();
 };
}
function inPlaylist(v){
 const x=listen;if(!x.length){neuePlaylist(v);return}
 blatt(`<h3>In welche Playlist?</h3>`+x.map(l=>hakenZeile(l.id,l.titel.includes(v.id),l.name)).join('')+'<button class="zeile" data-neu>+ Neue Playlist</button><div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>');
 $('blatt').onclick=e=>{
  if(e.target.closest('[data-n]')){blattZu();return}
  if(e.target.closest('[data-neu]')){neuePlaylist(v);return}
  const b=e.target.closest('[data-id]');if(!b)return;const l=listen.find(l=>l.id===b.dataset.id),an=!l.titel.includes(v.id);
  l.titel=an?[...l.titel,v.id]:l.titel.filter(i=>i!==v.id);b.setAttribute('aria-pressed',an);listenMerken();zeichne();
 };
}
const playlistName=l=>nameFragen('Playlist umbenennen',l.name,'Speichern',n=>{l.name=n;listenMerken();zeichne()});
function playlistMenue(l){
 blatt(`<h3>${esc(l.name)}</h3><button class="zeile" data-t="um">Umbenennen</button><button class="zeile rot" data-t="weg">Playlist löschen</button>`);
 $('blatt').onclick=e=>{
  const t=e.target.closest('[data-t]')?.dataset.t;
  if(t==='um')playlistName(l);
  if(t==='weg'){
   blatt(`<h3>Playlist „${esc(l.name)}“ löschen?</h3><p>Nur die Playlist verschwindet. Deine Titel bleiben alle in der App.</p><div class="zwei"><button data-n>Behalten</button><button class="haupt" data-j>Löschen</button></div>`);
   $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu();if(e.target.closest('[data-j]')){blattZu();listen=listen.filter(x=>x!==l);filter='alle';listenMerken();zeichne()}};
  }
 };
}
// ---------- Sammlungen: Reihen ein- und ausschalten, Genres und Playlists
function sammlungenBlatt(){
 const z=genreZahlen(),g=[...z.keys()].sort(genreFolge),p=listen.filter(l=>l.art===reiter||hierIn(l));
 blatt(`<h3>Sammlungen</h3><button class="zeile schalter" role="switch" aria-checked="${einst.gruppen!==false}" data-gr><span><b>Reihen gruppieren</b><small>Ab 2 Teilen ein Stapel statt einzelner Bücher</small></span><i></i></button><h4>Genres</h4><div class="wahlen">${g.map((k,i)=>`<button class="chip" data-g="${i}" aria-pressed="false">${esc(genreName(k))} <small>${z.get(k)}</small></button>`).join('')}</div><h4>Playlists</h4>${p.map((l,i)=>`<button class="zeile ordner" data-l="${i}">${esc(l.name)}<small>${hierIn(l)} Titel</small></button>`).join('')}<button class="zeile glut" data-neu>+ Neue Playlist</button><div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>`);
 $('blatt').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.n!=null)blattZu();
  else if(d.gr!=null){einst.gruppen=einst.gruppen===false;merk('einst',einst);b.setAttribute('aria-checked',einst.gruppen);zeichne()}
  else if(d.neu!=null)neuePlaylist();
  else{filter=d.g!=null?'g:'+g[d.g]:'l:'+p[d.l].id;blattZu();zeichne();scrollTo(0,0)}
 };
}
// Reihe und Genre eines Buchs ändern. Jede Änderung gilt sofort
const einZeilen=x=>{const{r,n}=ein(x),g=genres(x).join(', ');return`<button class="zeile ordner einteilen" data-t="reihe">Reihe<small>${r?esc(r)+', Teil '+nrText(n):'Keine'}</small></button><button class="zeile ordner einteilen" data-t="genre">Genre<small>${esc(g||'Keins')}</small></button>`};
function reiheBlatt(x,namen=[...serien.keys()].sort((a,b)=>a.localeCompare(b,'de'))){
 const{r,n}=ein(x),alt=$('blattH').hidden?0:$('blatt').scrollTop;
 blatt(`<h3>Zu welcher Reihe gehört das Buch?</h3><p>${esc(kurz(x))}</p>${r?`<div class="zeile zaehler"><span>Teil</span><button data-z="-1" aria-label="Eine Nummer niedriger">−</button><b aria-live="polite">${nrText(n)}</b><button data-z="1" aria-label="Eine Nummer höher">+</button></div>`:''}${['',...namen].map((k,i)=>hakenZeile(i,k===r,k||'Keine Reihe')).join('')}<button class="zeile glut" data-neu>+ Neue Reihe</button><div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>`);
 $('blatt').scrollTop=alt;
 const setze=k=>{
  if(k===r)return;const t=serien.get(k)||[],g=rate(x);
  setzeEin(x,{r:k,n:!k?0:g.r===k?g.n:t.length?Math.floor(Math.max(...t.map(q=>q.n)))+1:1});
 };
 $('blatt').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.n!=null){blattZu();return}
  if(d.neu!=null){nameFragen('Neue Reihe','','Anlegen',k=>{const da=namen.find(y=>y.toLowerCase()===k.toLowerCase());setze(da||k);reiheBlatt(x,da?namen:[...namen,k].sort((a,b)=>a.localeCompare(b,'de')))},'Name der Reihe','Reihe');return}
  if(d.z){const m=+d.z>0?Math.floor(n)+1:Math.ceil(n)-1;if(m<0)return;setzeEin(x,{r,n:m});reiheBlatt(x,namen);$('blatt').querySelector(`[data-z="${d.z}"]`)?.focus({preventScroll:true});return}
  if(d.id){setze(['',...namen][d.id]);reiheBlatt(x,namen)}
 };
}
function genreBlatt(x,extra=[]){
 const g=genres(x),setze=l=>setzeEin(x,{g:l.join(', ')}),l=[...new Set([...Reihen.GENRES,...genreZahlen().keys(),...extra])].filter(Boolean).sort(genreFolge);
 blatt(`<h3>Welche Genres?</h3><p>${esc(kurz(x))}<br>Du kannst mehrere antippen.</p><div class="wahlen">${l.map((k,i)=>`<button class="chip" data-g="${i}" aria-pressed="${g.includes(k)}">${esc(k)}</button>`).join('')}<button class="chip neu" data-neu>+ Neues Genre</button></div><div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>`);
 $('blatt').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.n!=null)blattZu();
  else if(d.neu!=null)nameFragen('Neues Genre','','Anlegen',k=>{k=k.replace(/\s*,\s*/g,' ').trim();if(k)setze([...new Set([...g,l.find(y=>y.toLowerCase()===k.toLowerCase())||k])]);genreBlatt(x)},'Zum Beispiel Historisch','Genre');
  else if(d.g!=null){const k=l[d.g];setze(g.includes(k)?g.filter(y=>y!==k):[...g,k]);genreBlatt(x,l)}
 };
}
function menueRegal(e){
 blatt(`<h3>${esc(kurz(e))}</h3>${artX(e)==='buch'?einZeilen(e):''}${e.hefte?.length?'<button class="zeile" data-t="heft">Begleitheft öffnen</button>':''}<button class="zeile" data-t="holen">Aus der Dropbox laden (${groesse(e.groesse)})</button>`);
 $('blatt').onclick=x=>{const t=x.target.closest('[data-t]')?.dataset.t;if(!t)return;blattZu();({reihe:()=>reiheBlatt(e),genre:()=>genreBlatt(e),heft:()=>heftOeffnen(kurz(e),e.hefte),holen:()=>ladeBuch(e)})[t]()};
}
// Ein Teil ist zu Ende: den nächsten anbieten, aber nie von selbst starten. Kati schläft oft dabei ein
function teilAnbieten(v){
 if(musik(v)||!$('blattH').hidden||Heft.offen()||Leser.offen())return;const q=naechsterTeil(v);if(!buch(v)){if(folge(v))q?folgeAnbieten(v,q):folgeFehlt(v);return}
 if(!q||q.v?.gesehen)return;
 const da=istDa(q),nr=nrText(q.n);
 blatt(`<h3>Teil ${nrText(ein(v).n)} ist zu Ende</h3><div class="folgt"><span class="bild">${teilBild(q.x)}</span><span><small>Weiter geht es mit Teil ${nr}</small><b>${esc(Reihen.klammer(kurz(q.x)))}</b><small>${da?'Schon auf dem '+GERAET:(q.e||inBox(q.v)?'In der Dropbox, ':'Nicht auf dem '+GERAET+', ')+groesse(q.x.groesse)}</small></span></div><div class="zwei"><button data-n>Später</button><button class="haupt" data-j>${da?`Teil ${nr} hören`:'Laden'}</button></div>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu();if(e.target.closest('[data-j]')){blattZu();if(!da&&offen())verkleinere();nimmTeil(q)}};
}
// Karte unten rechts im Querformat und Vollbild, wenn eine Folge fast vorbei ist: ein Tipp startet die nächste.
// Liegt sie nur in der Dropbox, kommt die Karte schon zwei Minuten vorher und lädt sie, während man weiterschaut
let karteFuer='',karteZu='',karteQ=null,karteStand='';
function karteWeg(){$('naechst').hidden=true;karteFuer=karteStand='';karteQ=null}
function karteZeigen(t,d){
 const v=jetzt,bald=d>0&&!ausListe&&karteZu!==v.id&&!S.classList.contains('hoch')&&!klein()&&d-t<Math.min(120,d*.4)&&!m.ended;
 if(!bald||!folge(v)){if(!$('naechst').hidden||karteFuer)karteWeg();return}
 if(karteFuer!==v.id){karteFuer=v.id;const q=naechsterTeil(v);karteQ=q||null}
 if(!karteQ)return;
 const q=karteQ,laeuft=wirdGeladen(q),da=istDa(q)||!laeuft&&videos.some(x=>!x.fern&&q.e&&passtZu(q.e,x));
 if(da&&!istDa(q)){karteQ=naechsterTeil(v);karteStand=''}
 if(da&&d-t>Math.min(30,d*.2)&&!karteStand.startsWith('laedt')){$('naechst').hidden=true;return}
 const f=folge(q.x),st=da?'da':laeuft?'laedt':'dort';if(st===karteStand&&!$('naechst').hidden)return;karteStand=st;
 $('naechstBild').innerHTML=teilBild(karteQ.x);$('naechstText').textContent=da?'Nächste Folge':laeuft?'Wird geladen …':folgeNr(f)+' laden ('+groesse(q.x.groesse)+')';$('naechstTitel').textContent=folgeName(f);
 $('naechstLos').disabled=laeuft;$('naechst').hidden=false;
}
$('naechstZu').onclick=()=>{if(jetzt)karteZu=jetzt.id;karteWeg()};
$('naechstLos').onclick=()=>{
 const q=karteQ;if(!q||!jetzt)return;
 if(istDa(q)){const v=jetzt;karteWeg();nimmTeil(q);v.gesehen=true;v.stelle=0;v.standAm=Date.now();sichern(v);stellenBald()}else{nimmTeil(q);karteStand='';karteZeigen(wo(),dauer())}
};
// Am Ende einer Folge: die nächste anbieten, sie startet nie von selbst. Die gesehene kann dabei gleich vom Gerät, wenn sie in der Dropbox liegt.
// Wird die nächste noch geladen, wartet das Blatt darauf (wartetAuf) und bietet sie dann an
let wartetAuf=null,wartetT=0;
function folgeAnbieten(v,q){
 const da=istDa(q),laedt=!da&&wirdGeladen(q),a=folge(v),b=folge(q.x),neu=b.st!==a.st?staffel(b.st)+', ':'';karteWeg();try{if(V.webkitDisplayingFullscreen)V.webkitExitFullscreen()}catch(_){}
 blatt(`<h3>${folgeNr(a)} ist zu Ende</h3><div class="folgt film"><span class="bild">${teilBild(q.x)}</span><span><b>${esc(neu+folgeNr(b)+(b.t?': '+b.t:''))}</b><small${laedt?' data-wartet':''}>${da?(q.v.dauer?minuten(q.v.dauer)+', ':'')+'auf dem '+GERAET:laedt?'Wird geladen …':(q.e||inBox(q.v)?'In der Dropbox, ':'Nicht auf dem '+GERAET+', ')+groesse(q.x.groesse)}</small></span></div>${inBox(v)&&!v.fern&&!laedt?`<button class="zeile haken" data-frei aria-pressed="false"><svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10"/><path d="M-4.500 .3L-1.300 3.500 5-3.300"/></svg><span>${folgeNr(a)} vom ${GERAET} entfernen<small>Macht ${groesse(v.groesse)} frei, in der Dropbox bleibt sie</small></span></button>`:''}<div class="zwei unten"><button data-n>Schließen</button>${laedt?'':`<button class="haupt" data-j>${da?'Nächste Folge':folgeNr(b)+' laden'}</button>`}</div>`);
 clearInterval(wartetT);wartetAuf=laedt?v:null;
 if(laedt)wartetT=setInterval(()=>{const x=$('blatt').querySelector('[data-wartet]');if(!x||$('blattH').hidden){clearInterval(wartetT);wartetAuf=null;return}if(!$('lade').hidden)x.textContent=$('ldText').textContent},500);
 $('blatt').onclick=async e=>{
  const h=e.target.closest('[data-frei]');if(h){h.setAttribute('aria-pressed',h.getAttribute('aria-pressed')!=='true');return}
  const frei=$('blatt').querySelector('[data-frei]')?.getAttribute('aria-pressed')==='true';
  if(e.target.closest('[data-n]')){blattZu();if(frei)await freiMachen(v)}
  else if(e.target.closest('[data-j]')){
   blattZu();if(da)nimmTeil(q);if(frei)await freiMachen(v);
   if(!da){nimmTeil(q);if(!frei&&wirdGeladen(q))folgeAnbieten(v,q)}
  }
 };
}
// Die nächste Folge ist noch nicht da, zum Beispiel weil sie gerade erst hochgeladen wird. Nichts überspringen, nur sagen, was fehlt
function folgeFehlt(v,nochmal){
 const f=folge(v),x=fehltNach(v),dort=Wolke.verbunden()&&!!Wolke.ordner('video');karteWeg();
 blatt(`<h3>${folgeNr(f)} ist zu Ende</h3><p>${x?`${esc(x)} ist ${nochmal?'immer noch':'noch'} nicht da. Sobald sie in der Dropbox liegt, erscheint sie hier von selbst.`:`Von „${esc(f.r)}“ gibt es ${nochmal?'immer noch':'bisher'} keine weitere Folge.`}</p><div class="zwei unten">${dort?'<button data-s>Noch mal nachsehen</button>':''}<button class="haupt" data-n>Schließen</button></div>`);
 $('blatt').onclick=async e=>{
  if(e.target.closest('[data-n]')){blattZu();return}
  const s=e.target.closest('[data-s]');if(!s||s.disabled)return;s.disabled=true;s.textContent='Schaue nach …';
  try{regalUebernehmen(await wolkenInhalt('video'),'video')}catch(x){console.warn('Nachsehen',x.message)}
  if(!s.isConnected||$('blattH').hidden||jetzt!==v)return;const q=naechsterTeil(v);q?folgeAnbieten(v,q):folgeFehlt(v,true);
 };
}
// Nach dem Laden: Wartet das Blatt noch, jetzt die Folge anbieten
function folgeDa(){
 const v=wartetAuf;if(!v||$('blattH').hidden||!$('blatt').querySelector('[data-wartet]'))return;
 const q=naechsterTeil(v);clearInterval(wartetT);wartetAuf=null;if(q)folgeAnbieten(v,q);else blattZu();
}
// Auslagern: Die Datei geht vom Gerät, Titel, Bild und Stelle bleiben ausgegraut in der Liste
async function freiMachen(v){if(v===jetzt)schliesse();try{await Speicher.lagereAus(v);melde(groesse(v.groesse)+' frei gemacht')}catch(x){melde('Das hat nicht geklappt: '+x.message,1)}zeichne()}
function auslagern(v){
 blatt(`<h3>Download von „${esc(kurz(v))}“ entfernen?</h3><p>Das macht ${groesse(v.groesse)} frei. Titel, Bild und deine Stelle bleiben in der Liste. Zum Abspielen lädst du die Datei wieder, zum Beispiel aus der Dropbox. Behalte sie dort also.</p><div class="zwei"><button data-n>Behalten</button><button class="haupt" data-j>Entfernen</button></div>`);
 $('blatt').onclick=async e=>{
  if(e.target.closest('[data-n]'))blattZu();
  if(e.target.closest('[data-j]')){blattZu();await freiMachen(v)}
 };
}
function holen(v){
 blatt(`<h3>„${esc(kurz(v))}“ wieder laden</h3><p>Wähle ${v.teile?`alle ${v.teile.length} Dateien des Hörbuchs`:'dieselbe Datei'} noch einmal aus${begonnen(v)?', dann geht es an deiner Stelle weiter':''}:<br><b>${esc(v.datei)}${v.teile?' bis '+esc(v.teile.at(-1).datei):''}</b></p>${Wolke.verbunden()&&Wolke.ordner(art(v))?'<div class="zwei" style="margin-bottom:10px"><button class="haupt" data-w>Aus der Dropbox laden</button></div>':''}<div class="zwei"><button data-n>Abbrechen</button><button${Wolke.verbunden()&&Wolke.ordner(art(v))?'':' class="haupt"'} data-j>Datei auswählen</button></div>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-w]')){blattZu();ausWolkeHolen(v)}else if(e.target.closest('[data-j]')){waehle();blattZu()}else if(e.target.closest('[data-n]'))blattZu()};
}
const weg=async v=>{if(v===jetzt)schliesse();stelleVergessen(v);await Speicher.loesche(v);videos=videos.filter(x=>x!==v);for(const l of listen)l.titel=l.titel.filter(id=>id!==v.id);listenMerken()};
// Ob ein Hörbuch in der Dropbox liegt, weiß die App aus dem Regal. Bei allem anderen nur allgemein
const loeschText=v=>(regal.some(e=>passtZu(e,v))?`<b>In der Dropbox ist ${buch(v)?'das Buch':'die Datei'} weiterhin da.</b> Du kannst ${buch(v)?'es':'sie'} jederzeit wieder laden, ${buch(v)?'es':'sie'} steht dann grau unter „In der Dropbox“.`:'Gelöscht wird nur in dieser App. Deine ursprüngliche Datei bleibt, wo sie ist, zum Beispiel in der Dropbox.')+`<br><br>Hier in der App ${musik(v)?'sind dann auch dein eigenes Cover und der Platz in Playlists weg':'sind dann auch deine Stelle, dein eigenes Cover und der Platz in Playlists weg'}. Willst du nur Platz schaffen, nimm „Download entfernen“.`;
function menue(v){
 blatt(`<h3>${esc(kurz(v))}</h3>${buch(v)?einZeilen(v):''}${hefteZu(v).length?'<button class="zeile" data-t="heft">Begleitheft öffnen</button>':''}<button class="zeile" data-t="um">Umbenennen</button><button class="zeile" data-t="hoch">Ganz nach oben</button><button class="zeile" data-t="pl">Zu Playlist hinzufügen</button>${liste()?`<button class="zeile" data-t="plraus">Aus „${esc(liste().name)}“ nehmen</button>`:''}${Object.entries(REITER).filter(([k])=>k!==art(v)&&!(v.teile&&k!=='buch')).map(([k,t])=>`<button class="zeile" data-t="reiter" data-k="${k}">Zu ${k==='buch'?'Hörbüchern':t} verschieben</button>`).join('')}${buch(v)&&!v.fern?'<button class="zeile" data-t="mehr">Weitere Dateien anhängen</button>':''}${v.fern?`<button class="zeile" data-t="holen">${inBox(v)?'Aus der Dropbox laden':'Wieder laden'}</button>`:`<button class="zeile" data-t="aus">Download entfernen (${groesse(v.groesse)})</button>`}${!v.fern&&(v.stelle>5||v.gesehen)?'<button class="zeile" data-t="vorn">Von vorn abspielen</button>':''}${musik(v)?'':`<button class="zeile" data-t="ges">${v.gesehen?'Als neu markieren':buch(v)?'Als gehört markieren':'Als gesehen markieren'}</button>`}${v.bild||v.fern?'':'<button class="zeile" data-t="bild">Bild suchen</button>'}<button class="zeile" data-t="eigen">${v.eigen?'Anderes Cover einfügen':'Eigenes Cover einfügen'}</button>${v.eigen?'<button class="zeile" data-t="original">Original-Cover wiederherstellen</button>':''}${hoer(v)?'':`<button class="zeile" data-t="ut">${v.vtt?'Untertitel ersetzen':'Untertitel hinzufügen'}</button>`}<button class="zeile rot" data-t="weg">${v.fern?'Ganz aus der Liste löschen':`Löschen (${groesse(v.groesse)})`}</button>`);
 $('blatt').onclick=async e=>{
  const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;
  if(t==='um'){
   blatt(`<h3>Umbenennen</h3><form><input type="search" id="neuTitel" name="stueck" aria-label="Titel" maxlength="200" autocomplete="off" autocorrect="off" enterkeyhint="done" value="${esc(kurz(v))}"><div class="zwei"><button type="button" data-n>Abbrechen</button><button class="haupt">Speichern</button></div></form>`);
   $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()};
   $('blatt').onsubmit=async e=>{e.preventDefault();const n=$('neuTitel').value.trim();if(n&&n!==kurz(v)){v.titel=n;if(v===jetzt)$('spTitel').textContent=$('spTitel2').textContent=$('miTitel').textContent=n;await sichern(v)}blattZu();zeichne()};
   return;
  }
  blattZu();
  if(t==='vorn'){if(v===jetzt)gehe(0);v.stelle=0;v.gesehen=false;v.standAm=Date.now();oeffne(v)}
  if(t==='ges'){v.gesehen=!v.gesehen;v.stelle=0;v.standAm=Date.now();await sichern(v);zeichne();stellenBald()}
  if(t==='hoch'){const s=liste()?auswahl():[...videos].sort(sortiert());ordne([v,...s.filter(x=>x!==v)]);zeichne()}
  if(t==='pl')inPlaylist(v);
  if(t==='reihe')reiheBlatt(v);
  if(t==='genre')genreBlatt(v);
  if(t==='plraus'){const l=liste();l.titel=l.titel.filter(id=>id!==v.id);listenMerken();zeichne()}
  if(t==='reiter'){v.reiter=e.target.closest('[data-t]').dataset.k;teileEin(v);await sichern(v);if(v===jetzt)zeigeAn(v);zeichne();melde('Jetzt bei '+REITER[v.reiter].replace('bücher','büchern'))}
  if(t==='mehr'){if(v===jetzt)schliesse();waehle(v)}
  if(t==='aus')auslagern(v);
  if(t==='heft')heftOeffnen(kurz(v),hefteZu(v));
  if(t==='holen')wiederLaden(v);
  if(t==='bild'){
   melde('Suche …');try{await coverHolen(v);melde(v.bild?'Bild gefunden':'In dieser Datei steckt kein Bild.',1)}catch(e){melde('Das Bild ließ sich nicht lesen: '+(e.message||e.name),1)}
  }
  if(t==='eigen'){bildZiel=v;$('datBild').value='';$('datBild').click()}
  if(t==='original')originalBild(v);
  if(t==='ut'){utZiel=v;$('datUt').click()}
  if(t==='weg')frage('„'+kurz(v)+'“ löschen?',async()=>{await weg(v);zeichne();melde('Gelöscht')},loeschText(v));
 };
}
// ---------- Eigenes Cover. Das Bild aus der Datei bleibt in v.bildAlt liegen und lässt sich so auch bei ausgelagerten Titeln zurückholen
let bildZiel=null;
async function setzeBild(v,neu){
 const alt={bild:v.bild,eigen:v.eigen,bildAlt:v.bildAlt};Object.assign(v,neu);
 try{await Speicher.sichere(v)}catch(e){Object.assign(v,alt);throw e}
 if(v===jetzt){tonBild(v);mediaInfo(v)}
 zeichne();
}
$('datBild').addEventListener('cancel',()=>bildZiel=null);
$('datBild').onchange=async e=>{
 const f=e.target.files[0],v=bildZiel;bildZiel=null;if(!f||!v)return;let b;
 try{b=await verkleinert(f,1000)}catch(_){melde('Dieses Bild kann das '+GERAET+' nicht öffnen. JPG und PNG gehen immer.',1);return}
 if(!videos.includes(v))return;
 try{await setzeBild(v,{bild:b,eigen:true,bildAlt:v.eigen?v.bildAlt:v.bild});melde('Dein Cover ist drin')}catch(x){melde('Das Cover ließ sich nicht speichern: '+(x.message||x.name),1)}
};
async function originalBild(v){
 try{
  await setzeBild(v,{bild:v.bildAlt||'',eigen:false,bildAlt:''});
  if(!v.bild&&!v.fern&&v.coverStand!==5)await coverHolen(v);
  melde(v.bild?'Original-Cover ist wieder da':v.fern?'Dein Cover ist weg. Von der Datei ist gerade kein Bild da.':'Dein Cover ist weg. In der Datei selbst steckt kein Bild.',!v.bild);
 }catch(x){melde('Das hat nicht geklappt: '+(x.message||x.name),1)}
}
const sichern=v=>Speicher.sichere(v).catch(e=>console.warn('Speichern',e));

// ---------- Sicherung: eine Datei mit Titeln, Covern, Playlists und Hörstellen, ohne die Musik und Videos selbst.
// Beim Einspielen kommen fehlende Titel ausgegraut in die Liste. Wählt man ihre Dateien aus, landet jede an ihrem Platz.
const datum=t=>new Date(t).toLocaleDateString('de',{day:'numeric',month:'long',year:'numeric'});
const ohneOrt=q=>{const{ablage,name,k,hefte,...x}=q;return x};
function sicherungBauen(){
 if(jetzt)halteFest(true);
 const kopf={art:'nachtkino-sicherung',stand:1,wann:Date.now(),sort,einst,jahreszeit:jahreszeitWahl(),name:lies('name','')||'',listen,einteilung,lesen:Buecher.sicherung(),dropbox:Wolke.sicherung()};
 // Stück für Stück, damit auch viele Cover nicht als ein riesiger Text im Arbeitsspeicher liegen
 const teile=[JSON.stringify(kopf).slice(0,-1)+',"titel":['];
 videos.forEach((v,i)=>{const x=ohneOrt(v);if(v.teile)x.teile=v.teile.map(ohneOrt);teile.push((i?',':'')+JSON.stringify(x))});
 const d=new Date,z=n=>String(n).padStart(2,'0');
 return new File([...teile,']}'],`Nachtkino-Sicherung ${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.json`,{type:'application/json'});
}
async function sicherungSpeichern(){
 const f=sicherungBauen(),handy=iOS||/Android/.test(navigator.userAgent);
 if(handy&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});merk('gesichert',Date.now());blattZu();melde('Sicherung übergeben ('+groesse(f.size)+')',1);return}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
 merk('gesichert',Date.now());blattZu();melde('Sicherung liegt bei den Downloads ('+groesse(f.size)+')',1);
}
// ---------- Automatische Sicherung in die Dropbox: höchstens einmal am Tag und nur, wenn sich etwas geändert hat
const GERAETENAME=/iPhone/.test(navigator.userAgent)?'iPhone':iOS?'iPad':/Android/.test(navigator.userAgent)?'Android':/Mac/.test(navigator.platform)?'Mac':/Win/.test(navigator.platform)?'PC':'Computer';
const heute=()=>{const d=new Date,z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const wannText=t=>new Date(t).toDateString()===new Date().toDateString()?'heute um '+new Date(t).toLocaleTimeString('de',{hour:'2-digit',minute:'2-digit'}):'am '+datum(t);
function fingerabdruck(){
 const b=x=>x?x.length+x.slice(-24):'',t=JSON.stringify([videos.map(v=>[v.id,v.titel,Math.round(v.stelle),v.gesehen,!!v.fav,v.platz,v.reiter,b(v.bild),!!v.eigen,b(v.vtt)]),listen,sort,einst,einteilung,jahreszeitWahl(),lies('name',''),Wolke.sicherung()]);
 let h=5381,g=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);h=h*33^c;g=g*31^c}return(h>>>0).toString(36)+(g>>>0).toString(36)+t.length;
}
let sichertGerade=null;
function autoSichern(sofort){
 return sichertGerade=sichertGerade||(async()=>{
  if(!Wolke.schreibt()||!videos.length||!navigator.onLine||amLaden)return false;
  const l=lies('autoSich',{}),f=fingerabdruck();if(!sofort&&(l.tag===heute()||l.finger===f))return false;
  const datei=sicherungBauen(),name=`Nachtkino-Sicherung ${heute()} ${GERAETENAME}.json`;
  try{
   await Wolke.schreib(name,datei);merk('autoSich',{tag:heute(),wann:Date.now(),finger:f,groesse:datei.size});merk('gesichert',Date.now());
   // Von diesem Gerät bleiben die letzten sieben
   for(const x of(await Wolke.sicherungen()).filter(x=>x.geraet===GERAETENAME).slice(7))await Wolke.loescheSicherung(x.name);
   return true;
  }catch(x){merk('autoSich',{...lies('autoSich',{}),fehler:x.message});if(sofort)throw x;console.warn('Sicherung',x.message);return false}
 })().finally(()=>sichertGerade=null);
}
// ---------- Hörstellen zwischen den Geräten abgleichen: eine kleine Datei, je Titel gewinnt der neueste Stand
const STELLEN='Hörstellen.json';let stRev,stMap={},stEin={},stLaeuft=false,stNochmal=false,stT=0;
const stSchluessel=v=>v.teile?`teile|${v.teile.length}|${v.groesse}`:`${v.groesse}|${v.datei.normalize().toLowerCase()}`;
const stZeit=v=>v.standAm||(v.stelle>5||v.gesehen?v.zuletzt||0:0);
function stelleVergessen(v){if(!Wolke.schreibt()||musik(v))return;merk('stWeg',{...lies('stWeg',{}),[stSchluessel(v)]:Date.now()});stellenBald()}
function stellenBald(){clearTimeout(stT);stT=setTimeout(stellenAbgleich,1500)}
async function stellenAbgleich(){
 if(!Wolke.schreibt()||!navigator.onLine)return;if(stLaeuft){stNochmal=true;return}
 stLaeuft=true;
 try{
  for(let mal=0;mal<4;mal++){
   const d=await Wolke.lies(STELLEN,stRev);
   if(!d){stRev='';stMap={};stEin={}}else if(d.text!==undefined){let x={};try{x=JSON.parse(d.text)||{}}catch(_){}stMap=x.stellen||{};stEin=x.einteilung||{};stRev=d.rev}
   // Reihen und Genres reisen in derselben Datei mit, auch hier gewinnt die neueste Änderung
   let hoch=false,neu=einMischen(stEin);for(const[k,o]of Object.entries(einteilung))if(!(stEin[k]?.t>=o.t)){stEin[k]=o;hoch=true}
   const weg=lies('stWeg',{});
   for(const[k,t]of Object.entries(weg))if(!(stMap[k]?.t>=t)){stMap[k]={s:0,g:0,t,d:GERAETENAME};hoch=true}
   for(const v of videos){
    if(musik(v)||!v.dauer)continue;const k=stSchluessel(v),x=stMap[k],t=stZeit(v);
    if(x&&Number.isFinite(x.t)&&Number.isFinite(x.s)&&x.t>t+500){
     // Was hier gerade läuft, bleibt, wo es ist. Steht es auf Pause, geht es an der neueren Stelle weiter
     if(v===jetzt&&(!m.paused||ladend||hin||!m.duration))continue;
     v.stelle=Math.max(0,Math.min(v.dauer,x.s));v.gesehen=!!x.g;v.standAm=x.t;v.standS=v.stelle;v.zuletzt=Math.max(v.zuletzt||0,x.s?x.t:0);await sichern(v);neu=true;
     if(v===jetzt){gehe(v.stelle);melde(`Weiter bei ${uhr(v.stelle)}, wie zuletzt auf „${String(x.d||'dem anderen Gerät').slice(0,20)}“`,1)}
    }else if(t&&(!x||t>x.t+500)){stMap[k]={s:Math.round(v.stelle*10)/10,g:v.gesehen?1:0,t,d:GERAETENAME,n:v.titel};hoch=true}
   }
   if(neu&&!offen())zeichne();
   if(!hoch)break;
   const r=await Wolke.schreib(STELLEN,JSON.stringify({art:'nachtkino-stellen',stellen:stMap,einteilung:stEin}),stRev);
   if(r){stRev=r.rev;const jetztWeg=lies('stWeg',{});for(const k in weg)if(jetztWeg[k]===weg[k])delete jetztWeg[k];merk('stWeg',jetztWeg);break}
   stRev=undefined; // ein anderes Gerät war schneller: neu lesen und noch einmal
  }
 }catch(x){stRev=undefined;console.warn('Hörstellen',x.message)}
 finally{stLaeuft=false;if(stNochmal){stNochmal=false;stellenBald()}}
}
async function nachDropbox(){if(!Wolke.schreibt())return;Buecher.abgleich();await stellenAbgleich();await autoSichern()}
function sicherungBlatt(){
 const w=lies('gesichert',0),a=lies('autoSich',{}),n=videos.length,auto=Wolke.schreibt();
 blatt(`<h3>Sicherung</h3><p>${n?'Gesichert werden Playlists, Cover, Titel, Reihenfolge und deine Hörstellen. ':'Wähle deine Sicherung aus, dann sind Playlists, Cover und Hörstellen wieder da. '}Musik, Hörbücher und Videos stecken nicht darin, die Dateien brauchst du also weiterhin.</p>${auto?`<p><b>Die App sichert von selbst in deine Dropbox</b>, einmal am Tag in den Ordner „Sicherung“. Hörstellen gleicht sie laufend mit deinen anderen Geräten ab.${a.wann?'<br>Zuletzt '+wannText(a.wann)+' ('+groesse(a.groesse)+').':''}${a.fehler?`<br><span class="rot">Beim letzten Versuch: ${esc(a.fehler)}</span>`:''}</p>`:w?`<p>Zuletzt gesichert am ${datum(w)}</p>`:''}`+
  (Wolke.verbunden()?auto?(n?'<button class="zeile" data-t="jetzt">Jetzt in die Dropbox sichern</button>':''):'<button class="zeile" data-t="recht">Automatisch in die Dropbox sichern</button>':'')+
  (Wolke.verbunden()?'<button class="zeile" data-t="holen">Aus der Dropbox einspielen</button>':'')+
  `${n?'<button class="zeile" data-t="sichern">Als Datei speichern</button>':''}<button class="zeile" data-t="einspielen">Aus einer Datei einspielen</button><div class="zwei unten"><button data-n>Schließen</button></div>`);
 $('blatt').onclick=async e=>{
  if(e.target.closest('[data-n]')){blattZu();return}
  const z=e.target.closest('[data-t]'),t=z?.dataset.t;
  if(t==='sichern')sicherungSpeichern().catch(x=>melde('Das hat nicht geklappt: '+(x.message||x.name),1));
  if(t==='einspielen'){$('datSich').value='';$('datSich').click()}
  if(t==='recht')rechtBlatt();
  if(t==='holen')sicherungHolen();
  if(t==='jetzt'){
   if(!navigator.onLine){melde('Dafür brauchst du Internet.',1);return}if(amLaden){melde('Es wird gerade noch etwas geladen. Versuch es danach noch einmal.',1);return}
   z.disabled=true;z.textContent='Wird gesichert …';let gut=false;try{await sichertGerade;gut=await autoSichern(true)}catch(x){melde(x.message,1)}
   if(z.isConnected)sicherungBlatt();if(gut)melde('Sicherung liegt in der Dropbox');
  }
 };
}
// Das Schreibrecht muss Kati in der Entwicklerkonsole setzen, danach einmal neu verbinden
function rechtBlatt(fehlt){
 blatt(`<h3>Automatisch in die Dropbox sichern</h3>${fehlt?'<p class="rot">Das Schreibrecht ist noch nicht da. Schau, ob das Häkchen gesetzt und gespeichert ist, und verbinde dann noch einmal.</p>':''}<p>Dafür braucht die App einmal das Schreibrecht. Sie schreibt damit nur in den Ordner „Sicherung“, deine Bücher fasst sie nie an.</p><ol class="hilfe"><li><b>In der Dropbox erlauben</b><span>Öffne die <a href="https://www.dropbox.com/developers/apps" target="_blank" rel="noopener noreferrer">Entwicklerkonsole</a>, dort deine App und den Reiter „Berechtigungen“. Setz das Häkchen bei <b style="display:inline">files.content.write</b> und klick auf „Änderungen speichern“. Das geht auch am PC.</span></li><li><b>Hier neu verbinden</b><span>Tippe danach auf „Weiter“, erlaube den Zugriff und füge den neuen Code ein. Deine Ordner bleiben eingestellt.</span></li></ol><div class="zwei unten"><button data-n>Später</button><button class="haupt" data-j>Weiter</button></div>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu();else if(e.target.closest('[data-j]'))codeBlatt(()=>rechtBlatt(),async()=>{if(!Wolke.schreibt()){rechtBlatt(true);return}sicherungBlatt();await stellenAbgleich();try{await autoSichern(true)}catch(x){if(!Wolke.schreibt()){rechtBlatt(true);return}}if(!$('blattH').hidden&&$('blatt').querySelector('[data-t=jetzt]'))sicherungBlatt()})};
}
async function sicherungHolen(){
 const nr=warteBlatt('Sicherungen');let l;try{l=await Wolke.sicherungen()}catch(x){if(nochDa(nr))wolkeFehler(x);return}
 if(!nochDa(nr))return;
 blatt(`<h3>Aus der Dropbox einspielen</h3>${l.length?l.map((x,i)=>`<button class="zeile ordner" data-i="${i}"><span>${datum(x.tag+'T12:00')}</span><small>${esc(x.geraet)}, ${groesse(x.size)}</small></button>`).join(''):'<p>In deiner Dropbox liegt noch keine Sicherung.</p>'}<div class="zwei unten"><button data-n>Schließen</button></div>`);
 $('blatt').onclick=async e=>{
  if(e.target.closest('[data-n]')){blattZu();return}const x=l[e.target.closest('[data-i]')?.dataset.i];if(!x)return;
  const nr=warteBlatt('Sicherung');let d;try{d=await Wolke.ganz(x.id)}catch(f){if(nochDa(nr))wolkeFehler(f);return}
  if(!nochDa(nr))return;blattZu();sicherungOeffnen(new File([d],x.name,{type:'application/json'}));
 };
}
$('datSich').onchange=e=>{const f=e.target.files[0];if(f)sicherungOeffnen(f)};
const kennung=x=>typeof x==='string'&&/^[\w-]{1,60}$/.test(x),bildOk=b=>typeof b==='string'&&/^data:image\/[\w+.-]+;base64,[\w+/=]+$/.test(b)?b:'';
async function sicherungOeffnen(f){
 let s;
 try{s=JSON.parse(await f.text());if(s.art!=='nachtkino-sicherung'||!Array.isArray(s.titel))throw 0}catch(_){melde('Das ist keine Sicherung aus dem Nachtkino.',1);return}
 const zahl=x=>Number.isFinite(x)&&x>=0?x:0;
 s.titel=s.titel.filter(v=>v&&kennung(v.id)&&typeof v.titel==='string'&&typeof v.datei==='string').map(v=>({...ohneOrt(v),groesse:zahl(v.groesse),dauer:zahl(v.dauer),stelle:zahl(v.stelle),dazu:zahl(v.dazu),zuletzt:zahl(v.zuletzt),typ:String(v.typ||''),bild:bildOk(v.bild),bildAlt:bildOk(v.bildAlt),...(v.teile?{teile:v.teile.map(ohneOrt)}:{})}));
 s.listen=(Array.isArray(s.listen)?s.listen:[]).filter(l=>l&&kennung(l.id)&&Array.isArray(l.titel)).map(l=>({id:l.id,name:String(l.name),art:REITER[l.art]?l.art:'musik',titel:l.titel.filter(kennung)}));
 const c=s.titel.filter(v=>v.eigen).length,p=s.listen.length;
 blatt(`<h3>Sicherung vom ${datum(s.wann)} einspielen?</h3><p>${s.titel.length} Titel, ${p} ${p===1?'Playlist':'Playlists'}, ${c} ${c===1?'eigenes':'eigene'} Cover.</p>${videos.length?'<p>Gelöscht wird nichts. Titel, die schon in der App sind, bekommen Namen und eigene Cover aus der Sicherung. Playlists werden ergänzt.</p>':''}<div class="zwei"><button data-n>Abbrechen</button><button class="haupt" data-j>Einspielen</button></div>`);
 $('blatt').onclick=async e=>{
  if(e.target.closest('[data-n]'))blattZu();
  if(e.target.closest('[data-j]')){
   if(amLaden){melde('Es werden gerade noch Dateien kopiert. Versuch es danach noch einmal.',1);return}
   blattZu();try{await einspielen(s)}catch(x){melde('Das Einspielen hat nicht geklappt: '+(x.name==='QuotaExceededError'?'Der Speicher ist voll.':x.message||x.name),1)}
  }
 };
}
async function einspielen(s){
 const leer=!videos.length,neuAn=new Map,alt=[],neu=[],da=new Set(videos.map(v=>v.id));
 const name=v=>v.datei.normalize();
 for(const x of s.titel){
  // Dasselbe Stück an Kennung oder an der Datei erkennen, denn auf einem anderen Gerät hat es eine andere Kennung
  const v=videos.find(v=>v.id===x.id)||videos.find(v=>v.groesse===x.groesse&&name(v)===name(x)&&!v.teile===!x.teile);
  if(!v){neu.push({...x,...(x.teile?{teile:x.teile.map(q=>({...q,ablage:'',name:''}))}:{}),ablage:'',name:'',fern:true});neuAn.set(x.id,x.id);continue}
  neuAn.set(x.id,v.id);
  const n={titel:x.titel,reiter:x.reiter||v.reiter,vtt:v.vtt||x.vtt||'',fav:!!(v.fav||x.fav)};
  if(x.eigen&&x.bild)Object.assign(n,{bild:x.bild,eigen:true,bildAlt:v.eigen?v.bildAlt:v.bild||x.bildAlt});
  if(v!==jetzt&&x.zuletzt>(v.zuletzt||0))Object.assign(n,{stelle:x.stelle,gesehen:!!x.gesehen,zuletzt:x.zuletzt});
  alt.push([v,n]);
 }
 await Speicher.sichereAlle([...neu,...alt.map(([v,n])=>({...v,...n}))]);
 for(const[v,n]of alt)Object.assign(v,n);
 videos.push(...neu);
 for(const l of s.listen){
  const t=[...new Set(l.titel.map(id=>neuAn.get(id)).filter(Boolean))],h=listen.find(x=>x.id===l.id)||listen.find(x=>x.name===l.name&&x.art===l.art);
  if(h)h.titel=[...t,...h.titel.filter(id=>!t.includes(id))];else listen.push({...l,titel:t});
 }
 listenMerken();einMischen(s.einteilung);Buecher.einspielen(s.lesen);Wolke.einspielen(s.dropbox);
 // Die Ordner kommen aus der Sicherung mit. Ist die Dropbox schon verbunden, gleich nachsehen, was dort liegt
 regalAuffrischen(true);
 if(!lies('name','')&&typeof s.name==='string'&&s.name.trim())nameMerken(s.name.trim().slice(0,20));
 if(leer){
  if(SORT[s.sort]){sort=s.sort;merk('sort',sort)}
  if(s.einst&&typeof s.einst==='object'){einst={...einst,...s.einst};merk('einst',einst)}
  if(typeof s.jahreszeit==='string'){jahreszeitMerken(s.jahreszeit);$('zeitWahl').value=s.jahreszeit}
  if(videos.length&&reiter!=='lesen'&&!imReiter().length)reiter=art(videos.find(musik)||videos[0]);merk('reiter',reiter);
 }
 if(jetzt){$('spTitel').textContent=$('spTitel2').textContent=$('miTitel').textContent=kurz(jetzt);tonBild(jetzt);mediaInfo(jetzt)}
 filter='alle';zeichne();
 const f=neu.length;if(!f){melde('Sicherung eingespielt',1);return}
 blatt(`<h3>Deine Sicherung ist drin</h3><p>${f===1?'Ein Titel ist':f+' Titel sind'} noch grau, weil die Datei dazu auf diesem ${GERAET} fehlt. ${Wolke.verbunden()?'Was in deinem Dropbox-Ordner liegt, lädst du einfach mit einem Tipp. Für alles andere wähle':'Wähle'} deine Dateien aus, gern viele auf einmal. Die App erkennt sie und setzt jede an ihren Platz, mit Cover und Playlist.</p><div class="zwei"><button data-n>Später</button><button class="haupt" data-j>Dateien auswählen</button></div>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-j]')){waehle();blattZu()}else if(e.target.closest('[data-n]'))blattZu()};
}

// ---------- Untertitel
let utZiel=null;
async function leseVtt(f){
 const b=await f.arrayBuffer();let t;
 try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(_){t=new TextDecoder('windows-1252').decode(b)}
 t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(!/-->/.test(t))throw new Error('keine Untertitel');
 return/^WEBVTT/.test(t)?t:'WEBVTT\n\n'+t.replace(/(\d{1,2}:\d\d:\d\d),(\d{3})/g,'$1.$2');
}
$('datUt').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!utZiel)return;try{utZiel.vtt=await leseVtt(f);await sichern(utZiel);melde('Untertitel hinzugefügt')}catch(_){melde('In dieser Datei sind keine lesbaren Untertitel (SRT oder VTT).',1)}};

// ---------- Hinzufügen
const NAMEN={av01:'AV1',vp09:'VP9',V_AV1:'AV1',V_VP9:'VP9',V_VP8:'VP8',hvc1:'HEVC',hev1:'HEVC',avc1:'H.264','V_MPEG4/ISO/AVC':'H.264','V_MPEGH/ISO/HEVC':'HEVC'};
async function codec(f){
 try{const t=new TextDecoder('latin1'),a=t.decode(await f.slice(0,2e6).arrayBuffer())+(f.size>2e6?t.decode(await f.slice(Math.max(2e6,f.size-6e6)).arrayBuffer()):'');
  for(const k in NAMEN)if(a.includes(k))return NAMEN[k]}catch(_){}
 return'';
}
const typ=f=>{const e=(/\.(\w+)$/.exec(f.name)||[])[1]?.toLowerCase();return{mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',mkv:'video/x-matroska',mp3:'audio/mpeg',m4a:'audio/mp4',m4b:'audio/mp4',aac:'audio/aac',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg',opus:'audio/ogg'}[e]||f.type||'video/mp4'};
const warte=(el,ev,ms)=>new Promise((ok,nein)=>{const t=setTimeout(()=>ende(ok,false),ms),ja=()=>ende(ok,true),n=()=>ende(nein,el.error||new Error('Fehler'));
 function ende(f,x){clearTimeout(t);el.removeEventListener(ev,ja);el.removeEventListener('error',n);f(x)}el.addEventListener(ev,ja);el.addEventListener('error',n)});
function knipse(el){
 const w=el.videoWidth||el.displayWidth,h=el.videoHeight||el.displayHeight,b=Math.min(640,w||0);if(!b)return'';
 const c=document.createElement('canvas');c.width=b;c.height=Math.round(b*h/w);const x=c.getContext('2d');x.drawImage(el,0,0,c.width,c.height);
 const d=x.getImageData(0,0,c.width,c.height).data;let hell=0;for(let i=0;i<d.length;i+=4004)hell+=d[i]+d[i+1]+d[i+2];
 return{hell:hell/(d.length/4004)/3,url:c.toDataURL('image/jpeg',.78)};
}
// Prüft an der Datei selbst, ob dieses Gerät sie abspielt, und nimmt gleich ein Vorschaubild auf
async function pruefe(f){
 const u=URL.createObjectURL(f.slice(0,f.size,typ(f))),el=document.createElement('video');
 el.muted=true;el.playsInline=true;el.preload='auto';el.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
 document.body.append(el);
 const r={dauer:0,b:0,h:0,bild:''};
 try{
  const p=warte(el,'loadedmetadata',20000);el.src=u;el.load();
  if(!await p)return r;
  if(el.duration===Infinity){const q=warte(el,'durationchange',5000).catch(()=>{});el.currentTime=1e7;await q}
  r.dauer=isFinite(el.duration)?el.duration:0;r.b=el.videoWidth;r.h=el.videoHeight;
  if(!r.b)return r;
  try{
   if(el.readyState<2){const q=warte(el,'loadeddata',6000);el.play().then(()=>el.pause()).catch(()=>{});await q}
   let best=null;
   for(const s of[.12,.3,.55]){const q=warte(el,'seeked',8000);el.currentTime=r.dauer*s;if(!await q)break;
    await new Promise(k=>{const t=setTimeout(k,350);el.requestVideoFrameCallback?.(()=>{clearTimeout(t);k()})});
    const k=knipse(el);if(k&&(!best||k.hell>best.hell))best=k;if(best?.hell>28)break}
   r.bild=best&&best.hell>3?best.url:'';
  }catch(_){}
  return r;
 }finally{el.removeAttribute('src');el.load();el.remove();URL.revokeObjectURL(u)}
}
// Eingebettetes Cover aus Musikdateien. M4A/MP4: Kasten covr, es werden nur die Köpfe gelesen, nicht die ganze Datei
async function coverM4a(f){
 let p=0,e=f.size;
 for(const ziel of['moov','udta','meta','ilst','covr','data']){
  let l,k,da=false;
  while(p+8<=e){
   const d=new DataView(await f.slice(p,p+16).arrayBuffer());
   l=d.getUint32(0);k=8;const n=String.fromCharCode(d.getUint8(4),d.getUint8(5),d.getUint8(6),d.getUint8(7));
   if(l===1){l=Number(d.getBigUint64(8));k=16}else if(!l)l=e-p;
   if(l<k)return null;
   if(n===ziel){da=true;break}
   p+=l;
  }
  if(!da)return null;
  e=p+l;p+=k+(ziel==='meta'?4:0);
 }
 return f.slice(p+8,e);
}
// MP3: ID3v2, Rahmen APIC (in Version 2.2 PIC)
async function coverMp3(f){
 const kopf=new Uint8Array(await f.slice(0,10).arrayBuffer()),sieben=(b,i)=>b[i]<<21|b[i+1]<<14|b[i+2]<<7|b[i+3];
 if(String.fromCharCode(...kopf.slice(0,3))!=='ID3')return null;
 const fass=kopf[3],gr=sieben(kopf,6);if(gr>3e7)return null;
 let b=new Uint8Array(await f.slice(10,10+gr).arrayBuffer());
 const ent=x=>{const o=new Uint8Array(x.length);let n=0;for(let i=0;i<x.length;i++){o[n++]=x[i];if(x[i]===255&&x[i+1]===0)i++}return o.slice(0,n)};
 if(kopf[5]&128&&fass<4)b=ent(b);
 const u32=i=>(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0,h=fass===2?6:10;
 let p=kopf[5]&64&&fass>2?(fass===4?sieben(b,0):u32(0)+4):0,wahl=null;
 while(p+h<b.length&&b[p]){
  const n=String.fromCharCode(...b.slice(p,p+(fass===2?3:4))),l=fass===2?b[p+3]<<16|b[p+4]<<8|b[p+5]:fass===4?sieben(b,p+4):u32(p+4);
  if(l<1||p+h+l>b.length)break;
  if(n==='APIC'||n==='PIC'){
   let d=b.slice(p+h,p+h+l);if(fass===4){if(b[p+9]&1)d=d.slice(4);if(b[p+9]&2)d=ent(d)}
   const breit=d[0]===1||d[0]===2;let i=1;
   if(fass===2)i=4;else{while(i<d.length&&d[i])i++;i++}
   const art=d[i++];
   if(breit){while(i+1<d.length&&(d[i]||d[i+1]))i+=2;i+=2}else{while(i<d.length&&d[i])i++;i++}
   if(!wahl||art===3)wahl=new Blob([d.slice(i)]);
   if(art===3)break;
  }
  p+=h+l;
 }
 return wahl;
}
// Bild öffnen; klappt ein Weg im Browser nicht, wird der nächste versucht
async function bildAuf(b){
 const alsBild=src=>new Promise((ok,nein)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>nein(new Error('Bild nicht lesbar'));i.src=src});
 const u=URL.createObjectURL(b);
 try{return await alsBild(u)}catch(_){
  try{return await alsBild(await new Promise((ok,nein)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>nein(r.error);r.readAsDataURL(b)}))}
  catch(_){return await createImageBitmap(b)}
 }finally{setTimeout(()=>URL.revokeObjectURL(u),5000)}
}
// Als JPEG für die Liste und den Player, höchstens so breit und bei Hochformat höchstens anderthalbmal so hoch wie „breit“
async function verkleinert(b,breit){
 const i=await bildAuf(b),W=i.naturalWidth||i.width,H=i.naturalHeight||i.height;if(!W||!H)throw new Error('Bild nicht lesbar');
 const m=Math.min(1,breit/W,breit*1.5/H),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(W*m));c.height=Math.max(1,Math.round(H*m));c.getContext('2d').drawImage(i,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.8);
}
// Leerer Text: Datei hat kein Cover. Lesefehler werden geworfen, damit sie nicht als „kein Cover“ gelten
async function cover(f){
 const kopf=new TextDecoder('latin1').decode(await f.slice(0,8).arrayBuffer());
 let b=kopf.startsWith('ID3')?await coverMp3(f):kopf.slice(4)==='ftyp'?await coverM4a(f):null;
 if(!b||b.size<64)return'';
 // Safari braucht einen Bildtyp, deshalb an den ersten Bytes erkennen. Der Ausschnitt kommt dafür in den Arbeitsspeicher
 const d=await b.arrayBuffer(),a=new Uint8Array(d,0,4);
 return verkleinert(new Blob([d],{type:a[0]===255?'image/jpeg':a[0]===137?'image/png':a[0]===82?'image/webp':'image/gif'}),640);
}
const istMusik=v=>/^audio\//.test(v.typ);
// Alles ohne Bild wird nach einem Cover durchsucht, jede Datei einmal. Nach einem Lesefehler beim nächsten Start noch einmal.
// Auch für Dateien, die das Gerät beim Hinzufügen nicht rechtzeitig als Musik erkannt hatte.
async function coverHolen(v){
 const b=await cover(await Speicher.datei(v));v[v.eigen?'bildAlt':'bild']=b;v.coverStand=5;
 if(istMusik(v))v.ton=true;
 if(!videos.includes(v))return;
 await sichern(v);
 if(v===jetzt&&v.bild){tonBild(v);mediaInfo(v)}
 if(!offen()&&$('blattH').hidden)zeichne();
}
// Kapitel, Autor und Hörbuch-Kennung einmal pro Datei lesen, auch bei Stücken aus älteren Fassungen
async function kapitelHolen(v,f){const r=await Kapitel(f||await Speicher.datei(v),v.dauer);v.kapitel=r.kapitel;v.autor=v.autor||r.autor;v.genre=r.genre||'';v.buch=v.buch||r.buch;v.kapStand=1;return r}
// Das Genre-Feld bei Hörbüchern nachtragen, die schon vor Fassung 31 da waren. Ohne Datei auf dem Gerät hilft der Eintrag aus der Dropbox
async function genreNachholen(){
 let neu=false;
 for(const v of videos.filter(v=>buch(v)&&v.genre===undefined))try{
  if(v.fern){const e=regal.find(e=>e.genre!==undefined&&passtZu(e,v));if(!e)continue;v.genre=e.genre}
  else v.genre=(await Kapitel(await Speicher.datei(v),0,true)).genre||'';
  if(videos.includes(v)){await sichern(v);neu=true}
 }catch(e){console.warn('Genre',v.titel,e)}
 if(neu&&!offen()&&$('blattH').hidden)zeichne();
}
async function kapitelNachholen(){
 let neu=false;
 for(const v of videos.filter(v=>!v.fern&&!v.teile&&v.kapStand!==1))try{if(/\.m4b$/i.test(v.datei))v.typ='audio/mp4';await kapitelHolen(v);if(!videos.includes(v))continue;await sichern(v);neu=true;if(v===jetzt)kapitelZeile(true)}catch(e){console.warn('Kapitel',v.titel,e)}
 for(const v of videos)if(v.kapStand===1&&teileEin(v)){await sichern(v);neu=true;if(v===jetzt)kapitelZeile(true)}
 if(neu&&!offen()&&$('blattH').hidden)zeichne();
}
async function coverNachholen(){
 for(const v of videos.filter(v=>!v.bild&&!v.fern&&v.coverStand!==5))try{await coverHolen(v)}catch(e){console.warn('Cover',v.titel,e)}
}
const stamm=n=>n.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/\.[a-z]{2}(-[A-Za-z]+)?$/,'').toLowerCase();
let warteschlange=[],amLaden=false,abgebrochen=false;
const istTon=f=>typ(f).startsWith('audio/');
// Alles, was schon wartet oder gerade kopiert wird, arbeitet eine Schleife der Reihe nach ab
function starte(){Speicher.behalten();if(!amLaden)(navigator.locks?navigator.locks.request('nachtkino-laden',arbeite):arbeite())}
function nimm(dateien,zu){
 let d=[...dateien];const s=d.find(f=>/\.json$/i.test(f.name));if(s&&!zu){d=d.filter(f=>f!==s);if(!d.length){sicherungOeffnen(s);return}}if(!d.length)return;
 // EPUBs gehören immer ins Bücherregal, egal wo sie ausgewählt werden
 const ep=zu?[]:d.filter(f=>/\.epub$/i.test(f.name));if(ep.length){d=d.filter(f=>!ep.includes(f));if(!d.length&&reiter!=='lesen')wechsleReiter('lesen');Buecher.nimm(ep);if(!d.length)return}
 if(zu){const x=d.filter(istTon);if(x.length){warteschlange.push({name:zu.titel,dateien:x,zu});starte()}else melde('Zum Anhängen brauche ich Tondateien.',1);return}
 // Ausgelagertes Hörbuch aus mehreren Dateien: gehört die Auswahl dazu, kommt es an seinen alten Platz
 for(const v of videos.filter(v=>v.fern&&v.teile)){
  const x=v.teile.map(q=>d.find(f=>f.size===q.groesse&&f.name.normalize()===q.datei.normalize())||d.find(f=>f.size===q.groesse));
  if(x.filter(Boolean).length*2>v.teile.length){d=d.filter(f=>!x.includes(f));warteschlange.push({name:v.titel,dateien:x,wieder:v})}
 }
 if(reiter!=='lesen')for(const f of d)f.ziel=reiter;
 const x=reiter==='buch'?d.filter(f=>istTon(f)&&!/\.m4b$/i.test(f.name)&&!videos.some(v=>v.fern&&!v.teile&&v.groesse===f.size)):[];
 if(x.length>1){d=d.filter(f=>!x.includes(f));einBuch(x)}
 if(d.length)reiheAn(d);else if(warteschlange.length)starte();
}
// Mehrere Tondateien im Reiter Hörbücher: ein Buch oder lauter einzelne?
async function einBuch(x){
 x.sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true}));
 let t='';try{t=(await Kapitel(x[0])).album}catch(_){}
 if(!t){const a=stamm(x[0].name),b=stamm(x.at(-1).name);let i=0;while(i<a.length&&a[i]===b[i])i++;t=titelAus(x[0].name).slice(0,i).replace(/[\s\d_.,(–-]+$/,'').replace(/\s*(cd|teil|track|titel|kapitel|disc)$/i,'').trim()}
 blatt(`<h3>Gehören die ${x.length} Dateien zu einem Hörbuch?</h3><p>Dann wird daraus ein Eintrag, und jede Datei ist ein Kapitel.</p><form><input type="search" id="buchEin" name="werk" aria-label="Hörbuch" maxlength="200" placeholder="Wie heißt das Hörbuch?" autocomplete="off" autocorrect="off" enterkeyhint="done" value="${esc(t)}"><div class="zwei"><button type="button" data-n>Lauter einzelne</button><button class="haupt">Ein Hörbuch</button></div></form>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]')){blattZu();reiheAn(x)}};
 $('blatt').onsubmit=e=>{e.preventDefault();const n=$('buchEin').value.trim()||titelAus(x[0].name);blattZu();warteschlange.push({name:n,dateien:x});starte()};
}
// Namen der Kapitel: Titel aus der Datei, sonst Dateiname ohne Nummer. Nichtssagendes wie „Track 07“ wird „Teil 7“
function teilName(titel,datei,i,buchtitel,doppelt){
 const gut=s=>{s=s.replace(/^\s*(cd|disc)?\s*\d+([\s._-]+\d+)*[\s._-]+/i,'').trim();return s&&!/^((audio)?track|titel|spur|title|unbekannt\w*|unknown\w*)?[\s._-]*\d*$/i.test(s)&&s.toLowerCase()!==buchtitel.toLowerCase()?s:''};
 const s=(!doppelt&&titel&&gut(titel))||gut(titelAus(datei)),m=/^(?:kapitel|chapter|chap|kap|ch)\.?[\s_-]*0*(\d+)\s*[a-z]?(?![a-z0-9])(.*)$/i.exec(s);
 if(!m)return s||'Teil '+(i+1);
 // „Ch01a - Buchtitel - Pt1“ heißt Kapitel 1. Bleibt außer Buchtitel und CD-Nummer noch Text übrig, gehört er zum Namen
 const buch=new Set(buchtitel.toLowerCase().split(/[^\p{L}\p{N}]+/u));
 const rest=m[2].replace(/\b(pt|part|teil|cd|disc)\.?\s*\d+/gi,' ');
 return'Kapitel '+m[1]+(rest.toLowerCase().split(/[^\p{L}\p{N}]+/u).some(w=>w&&!buch.has(w))?': '+rest.replace(/^[\s:._–-]+|[\s:._–-]+$/g,''):'');
}
// Hörbuch aus mehreren Dateien. Jede bleibt eine eigene Datei, deshalb stimmen Kapitel und Sprünge auf die Sekunde
async function buchLaden(auf){
 const {dateien,zu,wieder,name}=auf,v=wieder||zu,neu=[];
 if(wieder&&dateien.some(f=>!f))throw new Error(`Es fehlen ${dateien.filter(f=>!f).length} von ${dateien.length} Dateien. Wähle alle Dateien des Hörbuchs auf einmal aus.`);
 const summe=dateien.reduce((a,f)=>a+f.size,0),frei=await Speicher.platz();
 if(summe>frei)throw new Error(`Braucht ${groesse(summe)}, der Browser gibt der App aber nur noch ${groesse(frei)}.`);
 const halt=()=>{if(abgebrochen)throw Object.assign(new Error,{name:'Abbruch'})};
 let fertig=0;const id=v?.id||Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 const lege=async(q,k,f)=>{await Speicher.lege(q,k,f,a=>{const g=fertig+(a||0)*f.size;$('ldText').textContent=`Datei ${neu.length+1} von ${dateien.length}, ${Math.floor(g/summe*100)} % von ${groesse(summe)}`;$('ldBalken').style.width=g/summe*100+'%'});fertig+=f.size;neu.push(q);halt()};
 try{
  if(wieder){
   const orte=v.teile.map(q=>({k:q.k}));
   for(let i=0;i<dateien.length;i++)await lege(orte[i],orte[i].k||id+'-'+i,dateien[i]);
   v.teile.forEach((q,i)=>Object.assign(q,orte[i]));v.fern=false;await sichern(v);return;
  }
  const x=[];
  for(const f of dateien){
   halt();$('ldText').textContent=`Datei ${x.length+1} von ${dateien.length} wird geprüft`;
   const p=await pruefe(f).catch(()=>null);
   if(!p?.dauer)throw new Error(`„${f.name}“ kann dieses Gerät nicht abspielen.`+(/\.wma$/i.test(f.name)?' WMA ist ein Windows-Format. Als MP3 oder M4A geht es.':' Es wurde nichts hinzugefügt.'));
   x.push({f,dauer:p.dauer,r:await Kapitel(f,p.dauer).catch(()=>({kapitel:[],titel:'',autor:'',nr:0}))});
  }
  // CD- und Titelnummer aus den Dateien, wenn sie vollständig und eindeutig sind, sonst nach Dateiname
  if(x.every(a=>a.r.nr)&&new Set(x.map(a=>a.r.nr)).size===x.length)x.sort((a,b)=>a.r.nr-b.r.nr);
  else x.sort((a,b)=>a.f.name.localeCompare(b.f.name,'de',{numeric:true}));
  const teile=zu?zu.teile?[...zu.teile]:[{ablage:zu.ablage,name:zu.name,k:zu.k||zu.id,typ:zu.typ,datei:zu.datei,groesse:zu.groesse,dauer:zu.dauer,ab:0}]:[];
  const kapitel=zu?zu.kapitel?.length&&!zu.abschnitte?[...zu.kapitel]:[{t:0,n:teilName('',zu.datei,0,zu.titel)}]:[];
  const doppelt=x.length>1&&new Set(x.map(a=>a.r.titel)).size<x.length;
  let ab=zu?zu.dauer:0;const stempel=Date.now().toString(36);
  for(const a of x){
   const q={typ:typ(a.f),datei:a.f.name,groesse:a.f.size,dauer:a.dauer,ab};await lege(q,id+'-'+stempel+teile.length,a.f);
   if(a.r.kapitel.length)kapitel.push(...a.r.kapitel.map(k=>({t:ab+k.t,n:k.n})));else{
    // Verteilt sich ein Kapitel auf mehrere Dateien („1a“, „1b“), bleibt es ein Kapitel
    const n=teilName(a.r.titel,a.f.name,kapitel.length,name,doppelt);
    if(!/^Kapitel \d/.test(n)||kapitel.at(-1)?.n!==n)kapitel.push({t:ab,n});
   }
   teile.push(q);ab+=a.dauer;
  }
  if(zu){Object.assign(zu,{abschnitte:false,teile,kapitel,dauer:ab,groesse:zu.groesse+summe,ablage:'',name:'',gesehen:false,reiter:'buch'});await sichern(zu);return}
  const n={id,titel:name,datei:teile[0].datei,groesse:summe,typ:teile[0].typ,dauer:ab,b:0,h:0,ton:true,buch:true,reiter:'buch',autor:x[0].r.autor,genre:x[0].r.genre||'',teile,kapitel,kapStand:1,bild:'',coverStand:0,platz:videos.some(x=>x.platz!=null)?Math.max(...videos.map(x=>x.platz??-1))+1:undefined,stelle:0,gesehen:false,dazu:Date.now(),zuletzt:0,vtt:''};
  try{n.bild=await cover(x[0].f);n.coverStand=5}catch(_){}
  n.bild=n.bild||dateien.find(f=>f.ersatzBild)?.ersatzBild||'';
  await sichern(n);videos.push(n);
 }catch(e){for(const q of neu)await Speicher.nimmWeg(q).catch(()=>{});throw e}
}
function reiheAn(d){
 warteschlange.push(...d.sort((a,b)=>/\.(srt|vtt)$/i.test(a.name)-/\.(srt|vtt)$/i.test(b.name)||a.name.localeCompare(b.name,'de',{numeric:true})));starte();
}
function kopiert(a,f,rest){$('ldText').textContent=a==null?'Wird kopiert …':`Kopiert ${Math.floor(a*100)} % von ${groesse(f.size)}`+(rest?`, danach noch ${rest}`:'');$('ldBalken').style.width=(a||0)*100+'%'}
// Untertitel aus der Dropbox gleich mitnehmen. Klappt das nicht, kommt das Video trotzdem und am Ende steht ein Hinweis
async function utMit(v,f,schlecht){
 if(!f.ut||v.vtt)return;
 try{v.vtt=await leseVtt(new Blob([await Wolke.ganz(f.ut.id)]))}
 catch(x){console.warn('Untertitel',f.ut.name,x);schlecht.push([f.ut.name,'Das Video ist da, aber seine Untertitel ließen sich nicht laden. Du kannst sie im Menü des Videos (drei Punkte) hinzufügen.'])}
}
// Videos, die schon auf dem Gerät sind und noch keine Untertitel haben: SRT oder VTT aus der Dropbox nachholen, ohne das Video neu zu laden
let utZeit=0,utLaeuft=false;const utSchlecht=new Set;
async function utNachholen(l){
 if(utLaeuft||!Wolke.verbunden()||!Wolke.ordner('video')||!navigator.onLine)return;
 const fehlt=v=>art(v)==='video'&&!v.fern&&!v.vtt;
 if(!videos.some(fehlt)||!l&&Date.now()-utZeit<300000)return;
 utLaeuft=true;let n=0;
 try{
  l=l||await wolkenInhalt('video');utZeit=Date.now();
  for(const e of l){
   const v=e.v,u=e.dateien[0].ut;if(!u||!v||!fehlt(v)||utSchlecht.has(u.id))continue;
   const roh=await Wolke.ganz(u.id);let t;
   try{t=await leseVtt(new Blob([roh]))}catch(x){utSchlecht.add(u.id);console.warn('Untertitel',u.name,x.message);continue}
   if(!videos.includes(v)||!fehlt(v))continue;
   v.vtt=t;await sichern(v);n++;if(jetzt===v){untertitel(v);spurDran()}
  }
 }catch(x){console.warn('Untertitel nachholen',x.message)}
 finally{utLaeuft=false}
 if(n)melde(n===1?'Untertitel sind jetzt dabei':'Untertitel für '+n+' Videos sind jetzt dabei');
}
async function arbeite(){
 amLaden=true;abgebrochen=false;let gut=0,platz=0;const neuIn=new Set;const seit=Date.now();const schlecht=[];let sperre=null;
 try{sperre=await navigator.wakeLock?.request('screen')}catch(_){}
 while(warteschlange.length&&!abgebrochen){
  let f=warteschlange.shift();const rest=warteschlange.length,geholt=[];
  $('lade').hidden=false;$('ldName').textContent=f.dateien?f.name:titelAus(f.name);$('ldBalken').style.width='0';$('ldText').textContent='Wird geprüft'+(rest?`, danach noch ${rest}`:'');
  try{
   if(f.wolke)f=await zieheHer(f,geholt,rest);
   else if(f.dateien?.some(x=>x?.wolke)){const x=[];for(const d of f.dateien)x.push(await zieheHer(d,geholt,rest,[x.length+1,f.dateien.length],f.dateien));f={...f,dateien:x}}
   if(f.dateien){await buchLaden(f);gut++;if(!f.zu&&!f.wieder&&(liste()||filter==='herz'))filter='alle';neuIn.add('buch');reiter='buch';merk('reiter',reiter);zeichne();continue}
   if(/\.(srt|vtt)$/i.test(f.name)){
    const v=videos.find(x=>stamm(x.datei)===stamm(f.name));
    if(!v){schlecht.push([f.name,'Zu dieser Untertitel-Datei gibt es kein Video mit gleichem Namen. Du kannst sie im Menü des Videos (drei Punkte) hinzufügen.']);continue}
    v.vtt=await leseVtt(f);await sichern(v);gut++;continue;
   }
   if(/^image\//.test(f.type)){schlecht.push([f.name,'Das ist ein Bild, kein Video.']);continue}
   const alt=videos.find(v=>v.fern&&!v.teile&&v.groesse===f.size&&v.datei.normalize()===f.name.normalize())||videos.find(v=>v.fern&&!v.teile&&v.groesse===f.size)||videos.find(v=>v.fern&&!v.teile&&v.datei.normalize()===f.name.normalize());
   if(alt){
    if(f.size>await Speicher.platz()){schlecht.push([f.name,'Dafür reicht der Speicher gerade nicht.']);continue}
    const vorher={groesse:alt.groesse,datei:alt.datei,typ:alt.typ};Object.assign(alt,{groesse:f.size,datei:f.name,typ:typ(f),fern:false,...(f.opfs?{ausBox:true}:{})});
    await utMit(alt,f,schlecht);
    try{await Speicher.speichere(alt,f,a=>kopiert(a,f,rest))}catch(e){Object.assign(alt,vorher,{fern:true,ablage:'',name:''});throw e}
    gut++;zeichne();continue;
   }
   if(videos.some(v=>v.datei===f.name&&v.groesse===f.size)){schlecht.push([f.name,'Ist schon in der App.']);continue}
   const frei=await Speicher.platz();
   if(f.size>frei){schlecht.push([f.name,`Braucht ${groesse(f.size)}, der Browser gibt der App aber nur noch ${groesse(frei)}.`]);continue}
   const c=await codec(f);let p;
   try{p=await pruefe(f)}catch(e){p=null}
   const kann={AV1:'video/mp4; codecs="av01.0.05M.08"',VP9:'video/mp4; codecs="vp09.00.40.08"'}[c];
   if(!p||(kann&&!document.createElement('video').canPlayType(kann)&&!document.createElement('video').canPlayType(kann.replace('mp4','webm')))){
    schlecht.push([f.name,(/\.mkv$/i.test(f.name)?`MKV-Datei${c?' mit '+c:''}: `:c?`Gespeichert in ${c}: `:'')+(c||/\.(mkv|webm|mp4|mov|m4v|avi|flv|wmv)$/i.test(f.name)?'Das kann dieses Gerät nicht abspielen. Lade das Video als MP4 mit H.264 (auch „avc1“ genannt) herunter, dann geht es.':'Das ist keine Videodatei, die dieses Gerät kennt.')]);continue;
   }
   if(abgebrochen)break;
   let gelesen=0;const v={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),titel:titelAus(f.name),datei:f.name,groesse:f.size,typ:typ(f),dauer:p.dauer,b:p.b,h:p.h,ton:/^audio\//.test(typ(f))||p.dauer>0&&!p.b,bild:p.bild||await cover(f).then(b=>{gelesen=5;return b}).catch(()=>''),coverStand:gelesen,platz:videos.some(x=>x.platz!=null)?Math.max(...videos.map(x=>x.platz??-1))+1:undefined,stelle:0,gesehen:false,dazu:seit-platz++,zuletzt:0,vtt:''};
   try{const r=await kapitelHolen(v,f);if(buch(v)&&!/\s/.test(v.titel)&&r.titel)v.titel=r.titel}catch(_){}
   if(v.ton&&(f.ziel==='buch'||f.opfs&&f.ziel==='musik'))v.reiter=f.ziel;
   if(!v.bild&&f.ersatzBild)v.bild=f.ersatzBild;
   if(f.opfs)v.ausBox=true;
   teileEin(v);await utMit(v,f,schlecht);
   await Speicher.speichere(v,f,a=>kopiert(a,f,rest));
   videos.push(v);gut++;if(liste()||filter==='herz')filter='alle';neuIn.add(art(v));if(!neuIn.has(reiter)){reiter=art(v);merk('reiter',reiter)}zeichne();
  }catch(e){
   if(e.name==='Abbruch')break;
   schlecht.push([f.name,e.name==='QuotaExceededError'?'Der Speicher ist voll. Lösche gesehene Videos oder mach auf dem Gerät Platz.':e.name==='Lesefehler'?'Die Datei ließ sich nicht lesen. Liegt sie in einer Cloud, lade sie dort zuerst aufs Gerät.':WOLKENFEHLER[e.name]?WOLKENFEHLER[e.name]:'Hat nicht geklappt: '+(e.message||e.name)]);
  }finally{
   // Aus der Dropbox geholt, aber nicht gebraucht (doppelt, nicht abspielbar, abgebrochen)
   for(const n of geholt)if(!videos.some(v=>(v.teile||[v]).some(q=>q.name===n)))await Speicher.entferne(n);
  }
 }
 if(gut&&!abgebrochen)await hefteNachholen(true).catch(x=>console.warn('Begleithefte',x));
 warteschlange=[];amLaden=false;kommt.clear();regalAuffrischen();stellenBald();$('lade').hidden=true;sperre?.release?.().catch(()=>{});zeichne();folgeDa();
 if(schlecht.length){blatt(`<h3>${gut?gut+' hinzugefügt, ':''}${schlecht.length} nicht hinzugefügt</h3>`+schlecht.map(([n,t])=>`<p><b>${esc(n)}</b><br>${esc(t)}</p>`).join('')+'<div class="zwei"><button data-n>Verstanden</button></div>');$('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()}}
 else if(abgebrochen)melde('Abgebrochen');
 else if(gut)melde(gut===1?'Fertig, ist da':gut+' Dateien hinzugefügt');
}
$('ldAb').onclick=()=>{if(wartT)warteEnde();abgebrochen=true;warteschlange=[];Speicher.abbrechen()};
// Auswahl: Das iPhone gibt die Dateien erst weiter, wenn es alle aus der Cloud geholt hat, und zeigt dabei nichts an.
// Deshalb zeigt die App selbst, dass sie wartet, und schaut auch von sich aus nach, ob Dateien da sind.
let wartT=0,wartSeit=0;
function warteText(){
 if($('datei').files.length){uebernimm();return}
 if(amLaden)return;
 const s=(Date.now()-wartSeit)/1000;$('lade').hidden=false;$('ldBalken').style.width='0';
 $('ldName').textContent='Warte auf deine Dateien';$('ldText').textContent=s<8?'Wähle eine oder mehrere aus':'Das '+GERAET+' holt sie gerade aus der Cloud, seit '+uhr(s);
}
let anhang=null;
function waehle(zu){anhang=zu||null;const d=$('datei');d.value='';wartSeit=Date.now();clearInterval(wartT);d.click();wartT=setInterval(warteText,1000);warteText()}
function warteEnde(){clearInterval(wartT);wartT=0;if(!amLaden)$('lade').hidden=true}
function uebernimm(){const d=$('datei'),f=[...d.files];if(!f.length)return;warteEnde();d.value='';const zu=anhang;anhang=null;nimm(f,zu)}
$('datei').addEventListener('change',uebernimm);
$('datei').addEventListener('cancel',()=>{const lang=Date.now()-wartSeit>15000;warteEnde();melde(lang?'Das '+GERAET+' hat keine Datei übergeben. Versuch es mit weniger Dateien auf einmal.':'Keine Datei ausgewählt',lang)});

// ---------- Dropbox: einmal verbinden, je Reiter einen Ordner festlegen, danach zeigt „+“ gleich, was es dort Neues gibt
const WOLKENFEHLER={Netz:'Die Verbindung zur Dropbox ist abgerissen. Versuch es noch einmal, am besten im WLAN und mit geöffneter App.',Anmeldung:'Die Dropbox hat den Zugang abgelehnt. Versuch es noch einmal oder verbinde sie unten unter „Dropbox“ neu.',Rechte:'Der Dropbox fehlt noch das Häkchen bei „files.content.read“ (Reiter Permissions, danach Submit). Trenne die Dropbox danach einmal und verbinde sie neu.',Weg:'Die Datei gibt es in der Dropbox nicht mehr.','Unvollständig':'Die Datei kam nicht vollständig an. Versuch es noch einmal.'};
const ENDUNG={video:/\.(mp4|m4v|mov|webm|mkv)$/i,ton:/\.(mp3|m4a|m4b|aac|wav|flac|ogg|opus)$/i};
const plus=()=>reiter==='lesen'?Buecher.plus():Wolke.verbunden()||Wolke.verloren()?wolkeBlatt(reiter):waehle();
// Lehnt die Dropbox den gemerkten Zugang ab, einmal einen frischen holen
async function zieheSicher(d,melde){
 const t=await Wolke.token();if(abgebrochen)throw Object.assign(new Error,{name:'Abbruch'});
 return Speicher.ziehe(d,t,melde).catch(async x=>{if(x.name!=='Anmeldung')throw x;return Speicher.ziehe(d,await Wolke.token(true),melde)});
}
// Begleithefte zu allen Büchern auf dem Gerät holen, auch zu früher geladenen. Läuft nur mit der Sperre „nachtkino-laden“
async function hefteNachholen(zeigen){
 let neues=false;
 for(const v of videos.filter(v=>buch(v)&&!v.fern))for(const d of imRegalZu(v)?.hefte||[]){
  if(!Wolke.verbunden()||zeigen&&abgebrochen)return neues;
  if(v.hefte?.some(h=>h.opfs&&h.id===d.id&&h.size===d.size))continue;
  if(zeigen){$('ldName').textContent=kurz(v);$('ldBalken').style.width='0';$('ldText').textContent='Begleitheft wird geladen'}
  let f;
  try{f=await zieheSicher(d,(at,wartet)=>{if(zeigen&&!wartet){$('ldText').textContent=`Begleitheft, ${Math.floor(at/d.size*100)} % von ${groesse(d.size)}`;$('ldBalken').style.width=at/d.size*100+'%'}})}
  catch(x){if(x.name==='Abbruch')return neues;console.warn('Begleitheft',v.titel,x);continue}
  // Inzwischen gelöscht oder Download entfernt: dann weg damit
  if(!videos.includes(v)||v.fern){await Speicher.entferne(f.opfs);continue}
  const alt=(v.hefte||[]).find(h=>h.id===d.id);v.hefte=[...(v.hefte||[]).filter(h=>h.id!==d.id),{...d,opfs:f.opfs}];await sichern(v);if(alt?.opfs)await Speicher.entferne(alt.opfs);neues=true;
 }
 if(videos.some(v=>v.hefte?.some(h=>h.opfs)))Heft.bereit();
 return neues;
}
async function hefteLeise(){if(amLaden||!navigator.locks)return;await navigator.locks.request('nachtkino-laden',{ifAvailable:true},async s=>{if(!s)return;abgebrochen=false;if(await hefteNachholen())zeichne()})}
let heftZuletzt=null;
function heftOeffnen(titel,l){
 if(!l?.length)return;if(l.length===1){heftZeigen(titel,l[0]);return}
 blatt(`<h3>Welches Begleitheft?</h3>${l.map((h,i)=>`<button class="zeile" data-i="${i}">${esc(titelAus(h.name))}</button>`).join('')}<div class="zwei unten"><button data-n>Abbrechen</button></div>`);
 $('blatt').onclick=e=>{const b=e.target.closest('[data-i]');if(b){blattZu();heftZeigen(titel,l[b.dataset.i])}else if(e.target.closest('[data-n]'))blattZu()};
}
async function heftZeigen(titel,h){
 let d=null;if(h.opfs)try{d=await Speicher.heft(h.opfs)}catch(_){}
 if(!d&&heftZuletzt?.id===h.id&&heftZuletzt.size===h.size)d=heftZuletzt.d.slice(0);
 if(!d){
  if(!navigator.onLine){melde('Dieses Begleitheft ist noch nicht auf dem '+GERAET+'. Dafür brauchst du einmal Internet.',1);return}
  const nr=++wolkeNr;blatt(`<h3>Begleitheft</h3><p>Wird aus der Dropbox geholt (${groesse(h.size)}) …</p><div class="zwei"><button data-n>Abbrechen</button></div>`);$('blatt').onclick=e=>{if(e.target.closest('[data-n]')){wolkeNr++;blattZu()}};
  try{d=await Wolke.ganz(h.id)}catch(x){if(nochDa(nr))wolkeFehler(x);return}
  if(!nochDa(nr))return;blattZu();heftZuletzt={id:h.id,size:h.size,d:d.slice(0)};
 }
 Heft.zeige(d,titel,h.id.replace(/\W/g,''),()=>{if(!offen()&&$('blattH').hidden)document.body.classList.remove('zu')});
}
async function zieheHer(d,geholt,rest,von,alle){
 const frei=await Speicher.platz(),braucht=alle&&von[0]===1?alle.reduce((a,x)=>a+x.size,0):d.size;
 if(braucht>frei)throw new Error(`Braucht ${groesse(braucht)}, der Browser gibt der App aber nur noch ${groesse(frei)}.`);
 const vor=von?`Datei ${von[0]} von ${von[1]}, `:'',nach=rest?`, danach noch ${rest}`:'';$('ldText').textContent=vor+'Dropbox wird gefragt'+nach;
 const f=await zieheSicher(d,(at,wartet)=>{
  if(wartet){$('ldText').textContent=vor+'Verbindung weg, versuche es weiter …';return}
  $('ldText').textContent=vor+`${Math.floor(at/d.size*100)} % von ${groesse(d.size)} aus der Dropbox`+nach;$('ldBalken').style.width=at/d.size*100+'%'});
 geholt.push(f.opfs);f.ziel=d.ziel;f.ut=d.ut;f.ersatzBild=regal.find(e=>e.dateien[0].id===d.id)?.bild||'';return f;
}
// Untertitel zu einem Video: gleicher Name im selben Ordner, auch mit Sprache dahinter („Folge.de.srt“). Genau gleich geht vor, dann Englisch (Kati schaut Serien auf Englisch), dann Deutsch, „forced“ (nur Einblendungen) zuletzt
function untertitelZu(d,roh){
 const ohne=n=>n.replace(/\.[^.]+$/,'').normalize().toLowerCase(),s=ohne(d.name),o=d.ort.join('/');
 const rang=x=>{const z=ohne(x.name).slice(s.length);return(/forced/.test(z)?10:0)+(!z?0:/^\.(en|eng|english|englisch)\b/.test(z)?1:/^\.(de|deu|ger|german|deutsch)\b/.test(z)?2:3)};
 const[u]=roh.filter(x=>/\.(srt|vtt)$/i.test(x.name)&&x.size&&x.size<5e6&&x.ort.join('/')===o&&(ohne(x.name)===s||ohne(x.name).startsWith(s+'.')&&/^(\.[a-z-]{2,10}){1,3}$/.test(ohne(x.name).slice(s.length)))).sort((a,b)=>rang(a)-rang(b)||a.name.localeCompare(b.name,'de'));
 return u&&{id:u.id,name:u.name,size:u.size};
}
// Was im Ordner liegt. Hörbücher: Jede M4B ist ein Buch, mehrere andere Tondateien in einem Unterordner sind zusammen eins
async function wolkenInhalt(k){
 const roh=await Wolke.dateien(Wolke.ordner(k).id),alle=roh.filter(d=>ENDUNG[k==='video'?'video':'ton'].test(d.name)&&d.size),l=[],buecher=new Map;
 for(const d of alle){
  d.ziel=k;if(k==='video')d.ut=untertitelZu(d,roh);let o=d.ort;while(o.length>1&&/^(cd|dis[ck]|teil)[\s._-]*\d+$/i.test(o.at(-1)))o=o.slice(0,-1);
  if(k==='buch'&&o.length&&!/\.m4b$/i.test(d.name)){const s=o.join('/');buecher.has(s)?buecher.get(s).push(d):buecher.set(s,[d])}
  else l.push({titel:titelAus(d.name),dateien:[d],ort:k==='buch'?'':d.ort.join(' / ')});
 }
 for(const[s,x]of buecher){
  x.sort((a,b)=>(a.ort.join('/')+'/'+a.name).localeCompare(b.ort.join('/')+'/'+b.name,'de',{numeric:true}));
  l.push({titel:titelAus(x.length>1?s.split('/').at(-1):x[0].name),dateien:x,ort:''});
 }
 for(const e of l){
  e.groesse=e.dateien.reduce((a,d)=>a+d.size,0);e.am=Math.max(...e.dateien.map(d=>d.am||0));
  e.v=videos.find(v=>!v.fern&&passtZu(e,v))||videos.find(v=>passtZu(e,v));
  if(k==='video'){
   const[d]=e.dateien,o=d.ort.join('/'),j=roh.find(x=>/\.(jpe?g|png)$/i.test(x.name)&&x.size&&x.size<5e6&&x.ort.join('/')===o&&gleich(stamm(x.name),stamm(d.name)));
   if(j){e.jpg=j.id;e.jpgName=j.name}
  }
  if(k==='buch'){
   // Cover daneben: gleicher Name wie das Buch oder das Bild im eigenen Ordner des Buchs
   const[d]=e.dateien,ort=d.ort.join('/'),b=roh.filter(x=>/\.(jpe?g|png)$/i.test(x.name)&&x.size<2e7&&(x.ort.join('/')===ort||e.dateien.length>1&&ort.startsWith(x.ort.join('/')+'/')&&x.ort.length));
   const allein=ort&&l.filter(y=>y.dateien[0].ort.join('/')===ort).length===1;
   const j=b.find(x=>gleich(stamm(x.name),stamm(d.name)))||(allein&&(b.find(x=>/cover|folder|front/i.test(x.name))||b.sort((a,b)=>b.size-a.size)[0]));
   if(j){e.jpg=j.id;e.jpgName=j.name}
   // Begleithefte: PDFs im eigenen Ordner des Buchs, sonst nur mit gleichem Namen
   e.hefte=roh.filter(x=>/\.pdf$/i.test(x.name)&&x.size&&(gleich(stamm(x.name),stamm(d.name))&&x.ort.join('/')===ort||ort&&(allein||e.dateien.length>1)&&x.ort.length&&(x.ort.join('/')===ort||e.dateien.length>1&&ort.startsWith(x.ort.join('/')+'/')))).map(({id,name,size})=>({id,name,size})).sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true}));
  }
 }
 return l.sort((a,b)=>(k==='musik'?a.ort.localeCompare(b.ort,'de',{numeric:true}):0)||a.titel.localeCompare(b.titel,'de',{numeric:true}));
}
function einreihen(l){
 for(const e of l){
  kommt.add(e.dateien[0].id);
  if(e.dateien.length===1){warteschlange.push(e.dateien[0]);continue}
  const v=e.v?.fern?e.v:null;
  warteschlange.push({name:v?v.titel:e.titel,dateien:v?v.teile.map(q=>e.dateien.find(d=>d.size===q.groesse&&gleich(d.name,q.datei))||e.dateien.find(d=>d.size===q.groesse)):e.dateien,...(v?{wieder:v}:{})});
 }
 starte();zeichne();
}
let wolkeNr=0;
const warteBlatt=t=>{blatt(`<h3>${t}</h3><p>Schaue in deine Dropbox …</p><div class="zwei"><button data-n>Abbrechen</button></div>`);$('blatt').onclick=e=>{if(e.target.closest('[data-n]')){wolkeNr++;blattZu()}};return++wolkeNr};
// Hat man das Blatt inzwischen geschlossen oder ein anderes geöffnet, kommt nichts mehr dazwischen
const nochDa=nr=>nr===wolkeNr&&!$('blattH').hidden;
function wolkeFehler(x){
 blatt(`<h3>Das hat nicht geklappt</h3><p>${esc(x.message||x.name)}</p><div class="zwei"><button data-n>Schließen</button><button class="haupt" data-j>Dropbox-Einstellungen</button></div>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu();else if(e.target.closest('[data-j]'))dropboxBlatt()};
}
async function wolkeBlatt(k){
 if(!Wolke.ordner(k)){
  blatt(`<h3>Noch kein Ordner für ${REITER[k]}</h3><p>Leg einmal fest, wo in der Dropbox deine ${REITER[k]} liegen. Danach zeigt „+“ hier gleich, was es dort Neues gibt.</p><button class="zeile" data-g>Stattdessen vom ${GERAET} auswählen</button><div class="zwei unten"><button data-n>Abbrechen</button><button class="haupt" data-j>Ordner auswählen</button></div>`);
  $('blatt').onclick=e=>{if(e.target.closest('[data-g]')){waehle();blattZu()}else if(e.target.closest('[data-n]'))blattZu();else if(e.target.closest('[data-j]'))ordnerBlatt(k,()=>wolkeBlatt(k))};
  return;
 }
 const nr=warteBlatt(REITER[k]+' aus der Dropbox');let l;
 try{l=await wolkenInhalt(k)}catch(x){if(nochDa(nr))wolkeFehler(x);return}
 regalUebernehmen(l,k);if(k==='video')utNachholen(l);
 if(!nochDa(nr))return;
 // MKV spielt das iPhone nicht ab. Was schon einmal in der App war, bleibt stehen
 const mkv=e=>!e.v&&/\.mkv$/i.test(e.dateien[0].name),ohne=l.filter(mkv).length;l=l.filter(e=>!mkv(e));
 const da=l.filter(e=>e.v&&!e.v.fern).length,neu=l.filter(e=>!e.v||e.v.fern),an=new Set;
 blatt(`<h3>${REITER[k]} aus der Dropbox</h3><p>${neu.length?`${neu.length===1?'Ein Titel ist':neu.length+' Titel sind'} noch nicht auf dem ${GERAET}`+(da?`, ${da} schon.`:'.'):da?`Alles aus „${esc(Wolke.ordner(k).name)}“ ist schon auf dem ${GERAET}.`:`In „${esc(Wolke.ordner(k).name)}“ liegt nichts, was hierher passt.`}${ohne?` ${ohne===1?'Eine MKV-Datei ist':ohne+' MKV-Dateien sind'} ausgeblendet, ${iOS?'die kann das iPhone nicht abspielen':'die spielen viele Geräte nicht ab'}.`:''}</p>`+
  (neu.length>1?'<div class="wahlen"><button class="chip" data-alle aria-pressed="false">Alle auswählen</button></div>':'')+
  neu.map((e,i)=>hakenZeile(i,false,kurz(e.v||e)).replace('</span></button>',`<small>${[e.ort&&esc(e.ort),groesse(e.groesse),e.dateien[0].ut&&'mit Untertiteln',e.dateien.length>1&&e.dateien.length+' Dateien',e.v&&'war schon da'].filter(Boolean).join(', ')}</small></span></button>`)).join('')+
  `<button class="zeile" data-g>Stattdessen vom ${GERAET} auswählen</button><div class="zwei unten"><button data-n>Schließen</button>${neu.length?'<button class="haupt" data-j disabled>Laden</button>':''}</div>`);
 const zeigeWahl=()=>{
  const x=[...an].map(i=>neu[i]),b=$('blatt').querySelector('[data-j]'),a=$('blatt').querySelector('[data-alle]');
  b.disabled=!x.length;b.textContent=x.length?`${x.length} laden (${groesse(x.reduce((s,e)=>s+e.groesse,0))})`:'Laden';
  if(a){const voll=an.size===neu.length;a.setAttribute('aria-pressed',voll);a.textContent=voll?'Auswahl aufheben':'Alle auswählen'}
  $('blatt').querySelectorAll('.haken').forEach(z=>z.setAttribute('aria-pressed',an.has(+z.dataset.id)));
 };
 $('blatt').onclick=e=>{
  if(e.target.closest('[data-n]')){blattZu();return}
  if(e.target.closest('[data-g]')){waehle();blattZu();return}
  if(e.target.closest('[data-alle]')){if(an.size===neu.length)an.clear();else neu.forEach((_,i)=>an.add(i));zeigeWahl();return}
  if(e.target.closest('[data-j]')){if(an.size){blattZu();einreihen([...an].sort((a,b)=>a-b).map(i=>neu[i]))}return}
  const z=e.target.closest('.haken');if(z){const i=+z.dataset.id;an.has(i)?an.delete(i):an.add(i);zeigeWahl()}
 };
}
// Ausgelagerten Titel wieder holen, ohne ihn suchen zu müssen
async function ausWolkeHolen(v){
 const nr=warteBlatt(esc(kurz(v)));let e;
 try{e=(await wolkenInhalt(art(v))).find(e=>e.v===v)}catch(x){if(nochDa(nr))wolkeFehler(x);return}
 if(!nochDa(nr))return;
 if(e){blattZu();einreihen([e]);return}
 wolkeFehler({message:`„${kurz(v)}“ liegt nicht mehr im Ordner „${Wolke.ordner(art(v)).name}“.`});
}
function ordnerBlatt(k,fertig,weg=[{id:'',name:'Dropbox'}]){
 const hier=weg.at(-1),nr=warteBlatt('Ordner für '+ALLE[k]);
 Wolke.unterordner(hier.id).then(l=>{
  if(!nochDa(nr))return;
  blatt(`<h3>Ordner für ${ALLE[k]}</h3><p>${weg.map(o=>esc(o.name)).join(' / ')}</p>${weg.length>1?'<button class="zeile" data-h>Eine Ebene zurück</button>':''}${l.map((o,i)=>`<button class="zeile ordner" data-i="${i}">${esc(o.name)}</button>`).join('')||'<p>Hier sind keine weiteren Ordner.</p>'}<div class="zwei unten"><button data-n>Abbrechen</button><button class="haupt" data-j>${weg.length>1?'Diesen nehmen':'Alles hier nehmen'}</button></div>`);
  $('blatt').onclick=e=>{
   if(e.target.closest('[data-n]'))dropboxBlatt();
   else if(e.target.closest('[data-h]'))ordnerBlatt(k,fertig,weg.slice(0,-1));
   else if(e.target.closest('[data-j]')){Wolke.setzeOrdner(k,{id:hier.id,name:hier.name});regalAuffrischen(true);fertig()}
   else{const z=e.target.closest('[data-i]');if(z)ordnerBlatt(k,fertig,[...weg,l[z.dataset.i]])}
  };
 },x=>{if(nochDa(nr))wolkeFehler(x)});
}
async function codeBlatt(zurueck,fertig){
 const u=await Wolke.erneuere();
  blatt(`<h3>Zugriff erlauben</h3><p>Öffne die Dropbox, erlaube den Zugriff und kopiere den Code, den sie dir am Ende zeigt. Füge ihn dann hier ein.</p><div class="zwei" style="margin-bottom:14px"><a class="haupt knopf" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Dropbox öffnen</a></div><form><input type="search" id="wCode" name="freigabe" aria-label="Code aus der Dropbox" placeholder="Code aus der Dropbox" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><p id="wFehler" class="rot" role="alert"></p><div class="zwei"><button type="button" data-z>Zurück</button><button>Verbinden</button></div></form>`);
  $('blatt').onclick=e=>{if(e.target.closest('[data-z]'))zurueck()};
  $('blatt').onsubmit=async e=>{
   e.preventDefault();const c=$('wCode').value.trim(),b=$('blatt').querySelector('form .zwei button:last-child');if(!c||b.disabled)return;
   b.disabled=true;$('wFehler').textContent='';
   try{await Wolke.schliesseAb(c)}catch(x){if($('wFehler')){$('wFehler').textContent=x.message;b.disabled=false}return}
   fertig();
  };
}
async function dropboxBlatt(){
 wolkeNr++;
 if(Wolke.verbunden()){
  blatt(`<h3>Dropbox ist verbunden</h3><p>Leg für jeden Reiter fest, wo die Dateien liegen. Unterordner zählen mit. ${Wolke.schreibt()?'Geschrieben wird nur im Ordner „Sicherung“, deine Dateien bleiben unberührt.':'Die App liest nur, sie ändert in der Dropbox nichts.'}</p>${videos.length?'':'<button class="zeile" data-s>Sicherung aus der Dropbox einspielen</button>'}${Object.entries(ALLE).map(([k,t])=>`<button class="zeile ordner" data-k="${k}"><span>${t}</span><small>${Wolke.ordner(k)?esc(Wolke.ordner(k).name):'Ordner auswählen'}</small></button>`).join('')}<button class="zeile rot" data-t>Dropbox trennen</button><div class="zwei unten"><button class="haupt" data-n>Fertig</button></div>`);
  $('blatt').onclick=async e=>{
   if(e.target.closest('[data-n]'))blattZu();
   else if(e.target.closest('[data-s]'))sicherungHolen();
   else if(e.target.closest('[data-t]')){blattZu();await Wolke.trenne();Buecher.getrennt();regalAuffrischen();melde('Dropbox getrennt. Deine Titel bleiben in der App.',1)}
   else{const z=e.target.closest('[data-k]');if(z)ordnerBlatt(z.dataset.k,dropboxBlatt)}
  };
  return;
 }
 if(Wolke.wartet()){codeBlatt(()=>{Wolke.vonVorn();dropboxBlatt()},()=>{dropboxBlatt();regalAuffrischen(true);nachDropbox()});return}
 blatt(`<h3>Mit der Dropbox verbinden</h3><p>Dann zeigt „+“ direkt, was in deinen Ordnern für Musik, Hörbücher und Videos neu ist. Dafür braucht die App einmal einen eigenen App-Schlüssel („App key“) aus deinem Dropbox-Konto.</p><p><a href="https://www.dropbox.com/developers/apps" target="_blank" rel="noopener noreferrer">Dropbox App Console öffnen</a></p><form><input type="search" id="wKey" name="kennwortlos" aria-label="App key" placeholder="App key" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" value="${esc(Wolke.schluessel())}"><p id="wFehler" class="rot" role="alert"></p><div class="zwei"><button type="button" data-n>Abbrechen</button><button class="haupt">Weiter</button></div></form>`);
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu()};
 $('blatt').onsubmit=async e=>{
  e.preventDefault();const s=$('wKey').value.trim();if(!s)return;
  if(!/^[a-z0-9]{10,24}$/.test(s)){$('wFehler').textContent='Das sieht nicht nach einem App key aus. Er besteht aus 15 kleinen Buchstaben und Ziffern.';return}
  await Wolke.beginne(s);dropboxBlatt();
 };
}
let zieh=0;
addEventListener('dragenter',e=>{if(e.dataTransfer?.types.includes('Files')){zieh++;$('ablage').hidden=false}});
addEventListener('dragleave',()=>{if(--zieh<=0){zieh=0;$('ablage').hidden=true}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();zieh=0;$('ablage').hidden=true;if(e.dataTransfer?.files.length)nimm(e.dataTransfer.files)});

// ---------- Player
const V=$('v'),A=$('a'),S=$('spieler');
let bereit=null,letzteT=0,letzteL=0;
let m=V,jetzt=null,url='',reihe=[],hin=0,letzteRettung=0,versteckT,gespeichert=0,timer=null,vonWo=null;
const klein=()=>S.classList.contains('klein'),offen=()=>!S.hidden&&!klein();
// Ein Hörbuch kann aus mehreren Dateien bestehen. Alle Zeiten gelten für das ganze Buch, teilI ist die Datei, die gerade läuft
let teilI=0,ladeNr=0,ladend=false,ausListe=false;
// rundeAb: bei diesem Lied hat die Runde angefangen. faden: aus welcher Liste das letzte Lied lief (kino_faden), damit „Zuletzt gehört“ nach einem Neustart dort weitermacht
let rundeAb=null,ausWeiter=false,fadenArt={};
const teilBei=(v,t)=>{let i=0;if(v.teile)while(i+1<v.teile.length&&v.teile[i+1].ab<=t+.01)i++;return i};
const basis=()=>jetzt?.teile?jetzt.teile[teilI]?.ab||0:0,wo=()=>basis()+m.currentTime;
const mehrTeile=()=>!!jetzt?.teile&&teilI+1<jetzt.teile.length;
const tempo=()=>jetzt&&buch(jetzt)?einst.tempoB||1:einst.tempo;
const schritt=()=>jetzt&&buch(jetzt)?30:10;
async function lade(v,ab,los){
 S.classList.add('laedt');$('spFehler').hidden=true;
 const nr=++ladeNr,i=teilBei(v,ab);ladend=los?2:1;let f;
 try{f=await Speicher.datei(v,i)}catch(e){if(nr===ladeNr)ladend=0;throw e}
 if(jetzt!==v||nr!==ladeNr)return;
 ladend=0; teilI=i;ab=Math.max(0,ab-basis());
 const alt=url;url=URL.createObjectURL(f);
 hin=ab;letzteL=ab;if(m===V)spurWeg();m.src=url;m.load();
 m.defaultPlaybackRate=m.playbackRate=tempo();
 if(alt)URL.revokeObjectURL(alt);
 if(los)spiele();
}
// iOS verliert nach langer Pause manchmal den Zugriff auf die Datei. Dann hilft nur frisches Öffnen, an derselben Stelle
let fehlMal=0,fehlT=0,fehlLos=false;
function neuOeffnen(los){
 clearTimeout(fehlT);if(!jetzt)return;const v=jetzt;letzteRettung=Date.now();
 lade(v,hin?basis()+hin:letzteT,los).catch(e=>{if(jetzt===v)verloren(e)});
}
function verloren(e){
 fehlerText(e?.name==='NotFoundError'?'Die Datei lässt sich gerade nicht finden.':`Das ${GERAET} kann diesen Titel gerade nicht öffnen.`);
 const b=document.createElement('button');b.textContent='App neu laden';b.onclick=()=>{merk('oeffne',{id:jetzt?.id,zeit:Date.now()});location.reload()};
 const p=document.createElement('button');p.textContent='Datei prüfen';p.onclick=()=>pruefBlatt(jetzt);$('spFehler').append(b,p);
}
// Prüfung für den Fall, dass ein Titel nicht aufgeht: liest Stichproben der Datei, schaut in den Aufbau der MP4 und vergleicht mit der Dropbox.
// Sie ändert nichts. Das Ergebnis kann Kati als Bild oder Text schicken
const fehlLog=[];
async function mp4Bau(f){
 const zahl=(d,o)=>d.getUint32(o),name=(d,o)=>String.fromCharCode(...new Uint8Array(d.buffer,o,4)),k=[];let o=0,moov=null;
 while(o+8<=f.size&&k.length<40){
  const d=new DataView(await f.slice(o,Math.min(f.size,o+16)).arrayBuffer());let g=zahl(d,0);const n=name(d,4);
  if(g===1&&d.byteLength>15)g=zahl(d,8)*2**32+zahl(d,12);else if(g===0)g=f.size-o;
  if(!/^[\w ]{4}$/.test(n)||g<8){k.push('unlesbar bei '+o);break}
  k.push(n+(o+g>f.size?' (abgeschnitten)':''));if(n==='moov')moov=[o,g];o+=g;
 }
 let c='';
 if(moov&&moov[1]<4e7){
  const u=new Uint8Array(await f.slice(moov[0],moov[0]+moov[1]).arrayBuffer()),t=new TextDecoder('latin1').decode(u),i=t.indexOf('avcC');
  c=['avc1','avc3','hvc1','hev1','mp4v','av01','vp09','mp4a','ac-3','ec-3','Opus','tx3g'].filter(x=>t.includes(x)).join(' ')+(i>0?`, H.264 Profil ${u[i+5]} Level ${u[i+7]/10}`:'')+(t.includes('mvex')?', fragmentiert':'');
 }
 return[k.join(' '),c];
}
async function dateiPruefen(v,sag){
 const z=[],gb=n=>(n/1e6).toFixed(1).replace('.',',')+' MB';
 z.push('Nachtkino '+FASSUNG+', '+(/OS (\d+[_\d]*)/.exec(navigator.userAgent)?.[1].replace(/_/g,'.')||navigator.platform)+(/Version\/([\d.]+)/.exec(navigator.userAgent)?', Safari '+RegExp.$1:''));
 z.push('Datei: '+v.datei+(v.teile?` (Teil ${teilI+1} von ${v.teile.length})`:''));
 z.push('Fehler: '+(fehlLog.slice(-4).join(' | ')||'keiner gemeldet'));
 try{const e=await navigator.storage.estimate();z.push('Speicher: belegt '+gb(e.usage)+' von '+gb(e.quota))}catch(_){}
 const q=v.teile?v.teile[teilI]:v;let f;
 try{f=await Speicher.datei(v,v.teile?teilI:0)}catch(e){z.push('Öffnen: '+e.name+' '+e.message);return z}
 z.push('Größe: '+f.size+(f.size===q.groesse?' (stimmt)':' statt '+q.groesse)+', Ablage '+q.ablage+', '+f.type);
 try{if(/mp4|quicktime/.test(f.type)){const[b,c]=await mp4Bau(f);z.push('Aufbau: '+b);z.push('Inhalt: '+(c||'nicht gefunden'))}}catch(e){z.push('Aufbau: '+e.name+' '+e.message)}
 // Stichproben: 24 Stellen über die ganze Datei, 32 KB je Stelle
 const N=24,L=32768,stellen=[...Array(N)].map((_,i)=>Math.floor(Math.max(0,f.size-L)*i/(N-1))),proben=[];let leer=0,kaputt=0,art1='';
 for(const o of stellen)try{const u=new Uint8Array(await f.slice(o,o+L).arrayBuffer());proben.push(u);if(u.every(x=>!x))leer++}catch(e){proben.push(null);kaputt++;art1=e.name}
 z.push(`Lesen: ${N-kaputt} von ${N} Stellen lesbar${art1?' ('+art1+')':''}, ${leer} leer`);
 sag?.('Vergleiche mit der Dropbox …');
 try{
  if(!Wolke.verbunden()||!Wolke.ordner(art(v))||!navigator.onLine)z.push('Dropbox: nicht verglichen');
  else{
   const l=(await Wolke.dateien(Wolke.ordner(art(v)).id)).filter(d=>gleich(d.name,q.datei)),d=l.find(d=>d.size===f.size)||l[0];
   if(!d)z.push('Dropbox: Datei dort nicht gefunden');
   else if(d.size!==f.size)z.push('Dropbox: dort andere Größe, '+d.size);
   else{let anders=0,n=0;const w=Wolke.fern(d);for(let i=0;i<N;i+=2){if(!proben[i])continue;const u=new Uint8Array(await w.slice(stellen[i],stellen[i]+L).arrayBuffer());n++;if(u.length!==proben[i].length||u.some((x,j)=>x!==proben[i][j]))anders++}
    z.push(`Dropbox: ${n-anders} von ${n} Stellen gleich`)}
  }
 }catch(e){z.push('Dropbox: '+e.name+' '+e.message)}
 return z;
}
async function pruefBlatt(v){
 if(!v)return;const nr=++wolkeNr,warte=t=>{if($('blatt').querySelector('[data-w]'))$('blatt').querySelector('[data-w]').textContent=t};
 blatt('<h3>Datei wird geprüft</h3><p data-w>Lese die Datei auf dem '+GERAET+' …</p><div class="zwei"><button data-n>Abbrechen</button></div>');$('blatt').onclick=e=>{if(e.target.closest('[data-n]')){wolkeNr++;blattZu()}};
 const z=await dateiPruefen(v,t=>{if(nr===wolkeNr)warte(t)}).catch(e=>['Prüfung: '+e.name+' '+e.message]);if(!nochDa(nr))return;
 blatt('<h3>Ergebnis der Prüfung</h3>'+z.map(x=>`<p style="margin:0 0 8px;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text">${esc(x)}</p>`).join('')+'<div class="zwei unten"><button data-n>Schließen</button><button class="haupt" data-k>Kopieren</button></div>');
 $('blatt').onclick=e=>{if(e.target.closest('[data-n]'))blattZu();else if(e.target.closest('[data-k]'))navigator.clipboard.writeText(z.join('\n')).then(()=>melde('Kopiert'),()=>melde('Kopieren ging nicht, mach einfach ein Bild davon.',1))};
}
const spiele=()=>{if(m.error&&jetzt){fehlMal=0;neuOeffnen(true);return Promise.resolve()}try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(_){}return m.play().catch(e=>{if(e.name==='NotAllowedError')zeige()})};
const kurzesLied=v=>musik(v)&&v.dauer<900;
// Lieder laufen von selbst weiter, Videos halten am Ende an, solange nichts anderes eingestellt ist
const weiter=()=>jetzt&&buch(jetzt)?ausListe:einst.weiter??!!(jetzt&&musik(jetzt));
function tonBild(v){$('nurTon').classList.toggle('mitBild',!!v.bild);$('tonBild').hidden=!v.bild;if(v.bild)$('tonBild').src=v.bild;else $('tonBild').removeAttribute('src')}
const herzZeigen=v=>$('bHerz').setAttribute('aria-pressed',!!v.fav);
function zeigeAn(v){
 jetzt=v;S.hidden=false;if(!klein())document.body.classList.add('zu');
 $('spTitel').textContent=folge(v)?folgeName(folge(v)):kurz(v);$('miTitel').textContent=kurz(v);S.classList.toggle('fuellen',einst.fuellen);
 $('spTitel2').textContent=$('spTitel').textContent;reiheImPlayer(v);tonBild(v);lage();
 nachbarn();herzZeigen(v);$('bHeft').hidden=!hefteZu(v).length;
 v.zuletzt=Date.now();gespeichert=0;if(musik(v)){merk('faden',{...fadenArt,id:v.id,ids:reihe.map(x=>x.id)});sichern(v)} // sofort, sonst fehlt das letzte Lied, wenn iOS die App im Hintergrund beendet
 untertitel(v);tempoText();
 for(const[k,w]of[['bRueck','zurück'],['bVor','vor']]){$(k).setAttribute('aria-label',schritt()+' Sekunden '+w);$(k).querySelector('text').textContent=schritt()}
 $('bTon').hidden=buch(v);S.classList.toggle('buch',buch(v));kapitelZeile(true);mediaInfo(v);
}
function reiheImPlayer(v){if(folge(v)){$('spReihe').textContent=folgeOrt(folge(v));return}const x=buch(v)?ein(v):{};$('spReihe').textContent=x.r?x.r+', Teil '+nrText(x.n):''}
// Der Pfeil oben links macht den Player klein: Er läuft unten weiter, die Liste ist wieder frei
function verkleinere(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 halteFest(true);S.classList.remove('still','hoch');S.classList.add('klein');S.setAttribute('role','region');S.removeAttribute('aria-modal');
 document.body.classList.remove('zu');document.body.classList.add('mini');utAn();zeichne();$('miAuf').focus({preventScroll:true});
}
function vergroessere(){
 S.classList.remove('klein');S.setAttribute('role','dialog');S.setAttribute('aria-modal','true');
 document.body.classList.remove('mini');document.body.classList.add('zu');utAn();lage();utLage();zeige();
}
// bleib: Wechsel zum nächsten Stück, der kleine Player bleibt klein und die Reihenfolge dieselbe
async function oeffne(v,bleib){
 if(!bleib&&klein()&&jetzt===v){vergroessere();if(m.paused)spiele();return}
 const vorher=jetzt;if(jetzt&&jetzt!==v)halteFest(true);
 if(!bleib&&!offen()){if(klein())vergroessere();vonWo=document.activeElement;ausListe=!!liste();reihe=auswahl();if(!reihe.includes(v))reihe=[...videos].sort(sortiert());fadenArt={l:liste()?.id,herz:filter==='herz'};if(ausWeiter&&musik(v))fadenHolen(v)}
 ausWeiter=false;if(!bleib)rundeAb=v;
 clearTimeout(fehlT);fehlMal=0;fehlLos=false;utRuhe=false;karteZu='';endeFuer=null;karteWeg();vergiss();zeigeAn(v);if(klein())zeichne();
 letzteT=v.gesehen?0:v.stelle;malZeit(letzteT,v.dauer);zeige();
 // Musik nach Video und umgekehrt: das andere Element anhalten, sonst laufen beide zugleich
 const alt=m;if(hoer(v)&&m===V)aufTon(true,true);else if(!hoer(v)&&m===A&&(!vorher||hoer(vorher))&&!bleib)aufTon(false,true);
 if(alt!==m){alt.pause();alt.removeAttribute('src');alt.load()}
 try{await lade(v,v.gesehen||kurzesLied(v)||v.dauer-v.stelle<3?0:v.stelle,true)}
 catch(e){if(e.name==='NotFoundError'){v.fern=true;v.ablage=v.name='';sichern(v)}
 fehlerText(e.name==='NotFoundError'?'Die Datei ist nicht mehr da, das Gerät hat sie vermutlich gelöscht, um Platz zu schaffen. Du findest den Titel jetzt ausgegraut in der Liste und kannst ihn dort wieder laden.':'Das Video lässt sich nicht öffnen: '+e.message)}
}
// Mehrere Lieder bei gesperrtem iPhone: iOS beendet die Tonwiedergabe, sobald ein Stück wirklich zu Ende ist,
// und lässt sie im Hintergrund nicht neu starten. Deshalb liegt das nächste Stück schon bereit, das laufende
// steht auf Wiederholung und wird kurz vor dem Ende (oder gleich nach dem Sprung auf 0:00) ausgetauscht.
function vergiss(){if(bereit?.url)URL.revokeObjectURL(bereit.url);bereit=null;A.loop=false}
function ruesten(){
 const n=m!==A?null:mehrTeile()?jetzt:weiter()&&timer!=='ende'?naechstes():null,i=n===jetzt?teilI+1:n?teilBei(n,n.gesehen?0:n.stelle):0;
 if(!n){if(bereit)vergiss();return}
 if(bereit?.v!==n||bereit.i!==i){
  vergiss();const b=bereit={v:n,i,url:''};
  Speicher.datei(n,i).then(f=>{if(bereit===b)b.url=URL.createObjectURL(f)}).catch(()=>{});
 }
 A.loop=!!bereit.url;
}
function tausche(){
 const {v,i,url:neu}=bereit,alt=jetzt,altUrl=url;bereit=null;ladeNr++;ladend=0;
 if(v===alt){
  // Nächste Datei desselben Hörbuchs
  url=neu;teilI=i;hin=letzteL=0;letzteT=basis();A.loop=false;A.src=neu;A.defaultPlaybackRate=A.playbackRate=tempo();spiele();
  malZeit(letzteT,v.dauer);setTimeout(()=>URL.revokeObjectURL(altUrl),3000);return;
 }
 alt.stelle=0;alt.standAm=Date.now();if(!musik(alt))alt.gesehen=true;sichern(alt);
 const st=v.gesehen||kurzesLied(v)?0:v.stelle;url=neu;teilI=i;hin=letzteL=Math.max(0,st-(v.teile?v.teile[i].ab:0));letzteT=st;
 zeigeAn(v);A.loop=false;A.src=neu;A.defaultPlaybackRate=A.playbackRate=tempo();spiele();
 malZeit(st,v.dauer);if(klein())zeichne();setTimeout(()=>URL.revokeObjectURL(altUrl),3000);
}
function fehlerText(t){S.classList.remove('laedt','laeuft');$('spFehler').innerHTML=`<span>${esc(t)}</span>`;$('spFehler').hidden=false;if(klein())melde(t,1);zeige()}
// Die Liste von damals wieder aufnehmen: Playlist und Favoriten nach ihrem heutigen Stand, sonst die gemerkte Reihenfolge und dahinter, was neu dazugekommen ist
function fadenHolen(v){
 const f=lies('faden',null);if(f?.id!==v.id||!Array.isArray(f.ids))return;
 const hier=imReiter(),pl=f.l&&listen.find(l=>l.id===f.l);let r;
 if(pl)r=pl.titel.map(id=>hier.find(x=>x.id===id)).filter(Boolean);
 else if(f.herz)r=hier.filter(x=>x.fav&&!x.fern).sort(sortiert());
 else{const m=new Map(hier.map(x=>[x.id,x]));r=f.ids.map(id=>m.get(id)).filter(Boolean);const da=new Set(r);r.push(...hier.filter(x=>!x.fern&&!da.has(x)).sort(sortiert()))}
 if(!r.includes(v))return;
 reihe=r;ausListe=!!pl;fadenArt={l:pl?.id,herz:!pl&&!!f.herz};
}
// Lieder: Nach dem letzten der Liste geht es oben weiter, bis jedes einmal dran war. Mit dem Pfeil (hand) geht es auch danach noch weiter
const naechstes=hand=>{if(jetzt&&buch(jetzt)&&!ausListe)return;if(jetzt&&!ausListe&&folge(jetzt)){const q=naechsterTeil(jetzt);return q&&istDa(q)?q.v:undefined}const i=reihe.indexOf(jetzt),rund=!!jetzt&&musik(jetzt);for(const v of reihe.slice(i+1)){if(rund&&!hand&&v===rundeAb)return;if(spielbar(v))return v}if(rund)for(const v of reihe.slice(0,Math.max(0,i))){if(!hand&&v===rundeAb)return;if(spielbar(v)&&musik(v))return v}};
const spielbar=v=>videos.includes(v)&&!v.fern&&(ausListe||art(v)===art(jetzt));
const davor=()=>{if(!jetzt||buch(jetzt)&&!ausListe)return;if(!ausListe&&folge(jetzt)){const q=vorigerTeil(jetzt);return q&&istDa(q)?q.v:undefined}return reihe.slice(0,Math.max(0,reihe.indexOf(jetzt))).reverse().find(spielbar)};
// Lieder beginnen beim ersten Tippen von vorn, danach kommt das davor. Lange Stücke, Videos und Bücher verlieren so nie ihre Stelle
const vonVorn=()=>musik(jetzt)&&!(jetzt.dauer>=900);
function titelZurueck(bleib){if(!jetzt)return;const p=davor();if(vonVorn()&&(wo()>3||!p))gehe(0);else if(p){rundeAb=p;oeffne(p,bleib)}}
// Die Pfeile neben den 10 Sekunden: beide oder keiner, damit Play in der Mitte bleibt
function nachbarn(){const n=naechstes(true),d=davor();$('bNext').hidden=$('bDavor').hidden=!n&&!d;$('bNext').disabled=!n;$('bDavor').disabled=!d&&!vonVorn()}
function halteFest(sofort){
 const v=jetzt;if(!v||!m.duration||m.readyState<1||hin)return;
 const t=wo(),vorS=v.stelle,vorG=v.gesehen;letzteT=t;
 if(kurzesLied(v)){v.stelle=0;if(sofort)sichern(v);return}
 if(!v.dauer&&isFinite(m.duration))v.dauer=m.duration;
 if(m.ended&&!mehrTeile()||t>v.dauer*.95&&v.dauer-t<60){v.gesehen=!musik(v);v.stelle=0}else{if(t>5)v.gesehen=false;v.stelle=t}
 // Mit der zuletzt gemeldeten Stelle vergleichen, nicht mit der von eben: beim Hören rückt sie nur in winzigen Schritten vor
 if(!Number.isFinite(v.standS))v.standS=vorS;
 if(Math.abs(v.stelle-v.standS)>1||v.gesehen!==vorG){v.standAm=Date.now();v.standS=v.stelle}
 if(sofort||Date.now()-gespeichert>5000){gespeichert=Date.now();sichern(v)}
}
function schliesse(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(document.pictureInPictureElement)document.exitPictureInPicture().catch(()=>{});
 clearTimeout(fehlT);clearTimeout(tonT);hinten=false;halteFest(true);m.pause();vergiss();karteWeg();jetzt=null;
 for(const e of[V,A]){e.removeAttribute('src');e.load()}
 if(url)URL.revokeObjectURL(url);url='';setzeTimer(null);aufTon(false,true);
 S.hidden=true;S.classList.remove('laeuft','laedt','still','klein');document.body.classList.remove('zu','mini');zeichne();vonWo?.isConnected&&vonWo.focus({preventScroll:true});
}
// Hochkant steht das Video oben und die Bedienung darunter. Quer und bei Hochkant-Videos füllt es den Bildschirm.
function lage(){
 const b=jetzt?.b||16,h=jetzt?.h||9,W=innerWidth,H=innerHeight,hoch=!!jetzt&&!klein()&&H>W*1.15&&b>=h*.95&&!einst.fuellen&&!document.fullscreenElement;
 S.classList.toggle('hoch',hoch);if(!hoch)return;
 const vh=Math.min(W*h/b,H*.42),o=58+(parseFloat(getComputedStyle($('bed').querySelector('.oben')).paddingTop)-6||0);
 S.style.setProperty('--vh',vh+'px');S.style.setProperty('--vo',(o+Math.max(0,Math.min(48,(H-700)*.28)))+'px');
}
document.addEventListener('fullscreenchange',lage);
// Im Vollbild ist nur zu sehen, was im Player steckt. Blatt, Meldungen und Ladebalken ziehen deshalb so lange mit um
document.addEventListener('fullscreenchange',()=>{const z=document.fullscreenElement===S?S:document.body;for(const k of['lade','melde','blattH'])if($(k).parentNode!==z)z.append($(k))});
// ---------- Kapitel. Bei Hörbüchern zeigt die Zeitleiste das laufende Kapitel, sonst wäre sie bei 39 Stunden viel zu grob
const kapI=(v,t)=>{const k=v.kapitel;let i=0;while(i+1<k.length&&k[i+1].t<=t+.02)i++;return i};
const hatKap=()=>jetzt?.kapitel?.length>1;
const strecke=t=>{const d=dauer();if(!hatKap()||!buch(jetzt))return[0,d];const k=jetzt.kapitel,i=kapI(jetzt,t);return[k[i].t,k[i+1]?.t??d]};
let kapAn=-1;
function kapitelZeile(neu,t=letzteT){
 const da=hatKap();$('kapZeile').hidden=!da;if(!da){kapAn=-1;return}
 const k=jetzt.kapitel,i=kapI(jetzt,t);
 if(neu||i!==kapAn){kapAn=i;$('kapName').textContent=k[i].n;$('kapVor').disabled=i+1>=k.length;if(!neu&&buch(jetzt))mediaInfo(jetzt)}
 $('kapInfo').textContent=`${i+1} von ${k.length}`+(buch(jetzt)?', noch '+minuten(dauer()-t)+' im Buch':'');
}
function kapitelSprung(r){
 const k=jetzt.kapitel,t=wo(),i=kapI(jetzt,t);
 gehe(r>0?k[i+1]?.t??t:t-k[i].t>3?k[i].t:k[Math.max(0,i-1)].t);zeige();
}
$('kapZur').onclick=()=>kapitelSprung(-1);$('kapVor').onclick=()=>kapitelSprung(1);
$('kapAuf').onclick=()=>{
 const k=jetzt.kapitel,d=dauer(),i=kapI(jetzt,wo());
 blatt(`<h3>${jetzt.abschnitte?'Abschnitte zu 15 Minuten':'Kapitel'}</h3>`+k.map((x,j)=>`<button class="zeile kap" data-i="${j}"${j===i?' aria-current="true"':''}><span>${esc(x.n)}</span><small>${uhr((k[j+1]?.t??d)-x.t)}</small></button>`).join(''));
 $('blatt').querySelector('[aria-current]').scrollIntoView({block:'center'});
 $('blatt').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;blattZu();gehe(k[b.dataset.i].t);if(m.paused&&!S.classList.contains('laeuft'))spiele()};
};
function malZeit(t,d){
 d=d||0;kapitelZeile(false,t);const[von,bis]=strecke(t),l=bis-von;
 $('tJetzt').textContent=uhr(t-von);$('tRest').textContent='-'+uhr(bis-t);
 const p=l>0?Math.max(0,Math.min(100,(t-von)/l*100)):0,ganz=d?Math.min(100,t/d*100):0;$('spGel').style.width=p+'%';$('spKopf').style.left=p+'%';
 $('tonMond').setAttribute('d',phase(d?t/d:0,92));$('miZeit').textContent=jetzt&&buch(jetzt)?'Noch '+minuten(d-t)+(hatKap()?', '+jetzt.kapitel[kapI(jetzt,t)].n:''):uhr(t)+' von '+uhr(d);$('miBalken').style.width=ganz+'%';
 const s=$('spur');s.setAttribute('aria-valuemax',Math.round(l));s.setAttribute('aria-valuenow',Math.round(t-von));s.setAttribute('aria-valuetext',uhr(t-von)+' von '+uhr(l));
}
const dauer=()=>jetzt?.teile?jetzt.dauer:isFinite(m.duration)&&m.duration||jetzt?.dauer||0;
function gehe(t){t=Math.max(0,Math.min(dauer()-.5,t));letzteT=t;if(timer==='kapitel')timerKap=kapI(jetzt,t);
 // Nach einem Sprung die neue Stelle bald sichern, auch wenn gerade Pause ist
 clearTimeout(sprungMerk);sprungMerk=setTimeout(()=>halteFest(true),500);
 // Andere Datei, oder die erste wird gerade noch geöffnet: (neu) an der gewünschten Stelle laden
 if(ladend||jetzt?.teile&&teilBei(jetzt,t)!==teilI){const v=jetzt;malZeit(t,dauer());lade(v,t,ladend===2||S.classList.contains('laeuft')).catch(()=>fehlerText('Dieser Teil des Hörbuchs lässt sich nicht öffnen.'));return}
 const l=letzteL=t-basis();if(m.readyState<1){hin=l;malZeit(t,dauer());return}m.currentTime=l;malZeit(t,dauer())}
function zeige(){S.classList.remove('still');baldWeg()}
function baldWeg(){clearTimeout(versteckT);versteckT=setTimeout(()=>{if(offen()&&!m.paused&&!zieht&&!S.classList.contains('hoch')&&$('blattH').hidden&&$('spFehler').hidden&&m===V)S.classList.add('still')},3200)}
const wechsel=()=>{m.paused?spiele():halt();zeige()};
// Erreicht ein Video sein Ende in der Pause, zum Beispiel beim Ziehen am Regler, kommt kein „ended“. Dann selbst nachsehen, je Ende nur einmal
let endeFuer=null,endeT=0;
function endePruefen(){
 const rest=V.duration-V.currentTime;if(!(rest>=0))return;if(rest>3){endeFuer=null;return}
 if(endeFuer===jetzt||!V.ended&&!(V.paused&&rest<.7)||zieht)return;
 clearTimeout(endeT);const v=jetzt;endeT=setTimeout(()=>{
  if(jetzt!==v||m!==V||zieht||endeFuer===v||!(V.ended||V.paused&&V.duration-V.currentTime<.7))return;
  endeFuer=v;halteFest(true);teilAnbieten(v);
 },700);
}
for(const el of[V,A]){
 const nur=f=>()=>{if(el===m&&jetzt)f()};
 el.addEventListener('loadedmetadata',nur(()=>{if(hin)el.currentTime=hin;hin=0;el.playbackRate=tempo();malZeit(wo(),dauer())}));
 el.addEventListener('playing',nur(()=>{fehlLos=false;S.classList.add('laeuft');S.classList.remove('laedt');baldWeg()}));
 el.addEventListener('canplay',nur(()=>S.classList.remove('laedt')));
 el.addEventListener('waiting',nur(()=>S.classList.add('laedt')));
 el.addEventListener('play',nur(()=>S.classList.add('laeuft')));
 el.addEventListener('pause',nur(()=>{S.classList.remove('laeuft');halteFest(true);stellenBald();zeige()}));
 el.addEventListener('timeupdate',nur(()=>{
  const l=el.currentTime,ld=el.duration||0;pruefeTimer();
  if(el===A&&!el.paused){ruesten();if(bereit?.url&&ld>1&&isFinite(ld)&&(ld-l<.3||letzteL>ld-2&&l<1.5)){tausche();return}}
  const t=wo(),d=dauer();letzteL=l;letzteT=t;if(!zieht)malZeit(t,d);if(!el.paused)halteFest();if(el===V)karteZeigen(t,d);
  if(el===V&&!jetzt.bild&&el.currentTime>3&&el.videoWidth){try{const k=knipse(el);if(k&&k.hell>20){jetzt.bild=k.url;sichern(jetzt)}}catch(_){}}}));
 el.addEventListener('ended',nur(()=>{if(mehrTeile()){lade(jetzt,jetzt.teile[teilI+1].ab,true).catch(()=>fehlerText('Der nächste Teil des Hörbuchs lässt sich nicht öffnen.'));return}
  const fertig=jetzt;endeFuer=fertig;halteFest(true);if(timer==='ende'){setzeTimer(null);zeige();if(klein())zeichne();teilAnbieten(fertig);return}const n=weiter()&&naechstes();n?oeffne(n,true):zeige();if(!n){if(klein())zeichne();teilAnbieten(fertig);if(musik(fertig)&&weiter()&&!naechstes(true)&&(regalRest('musik').length||videos.some(v=>v.fern&&musik(v))))melde('Die anderen Lieder liegen nur in der Dropbox. Tippe sie an, dann laden sie.',1)}}));
 if(el===V)for(const n of['timeupdate','pause','seeked'])el.addEventListener(n,nur(endePruefen));
 el.addEventListener('error',nur(()=>{
  if(!el.getAttribute('src'))return;
  const spur=el===V&&!!V.querySelector('track');if(spur)utRuhe=true;
  fehlLog.push(`${el.error?.code||'?'} bei ${uhr(hin?basis()+hin:letzteT)}, Stand ${el.readyState}${spur?', mit Untertitelspur':''}${el.error?.message?', '+el.error.message.slice(0,120):''}`);
  fehlLos=fehlLos||S.classList.contains('laeuft');
  // Bis zu dreimal mit wachsendem Abstand, denn gleich nach dem Aufwachen ist das iPhone oft noch nicht so weit
  if(Date.now()-letzteRettung>20000)fehlMal=0;
  if(fehlMal<3){S.classList.add('laedt');letzteRettung=Date.now();clearTimeout(fehlT);fehlT=setTimeout(()=>neuOeffnen(fehlLos),[0,800,2500][fehlMal++]);return}
  fehlLos=false;verloren();
 }));
}
// Nur Ton: ein <audio> spielt auf dem iPhone auch bei gesperrtem Bildschirm weiter
function aufTon(an,still){
 const neu=an?A:V;$('nurTon').hidden=!an;$('bTon').setAttribute('aria-pressed',an);
 $('bPip').hidden=an||!kannPip;$('bVoll').hidden=an?!document.fullscreenEnabled:!kannVoll;$('bUt').hidden=an||!jetzt?.vtt;
 if(neu===m)return;
 if(!an)vergiss();
 const alt=m,t=hin||alt.currentTime,lief=!alt.paused;
 if(!still)halteFest(true);
 m=neu;if(still){return}
 alt.pause();hin=t;spurWeg();neu.src=url;neu.load();neu.defaultPlaybackRate=neu.playbackRate=tempo();if(lief)spiele();
 alt.removeAttribute('src');alt.load();S.classList.toggle('laeuft',lief);zeige();
}
$('bTon').onclick=()=>aufTon(m===V);
// Das iPhone hält ein <video> an, sobald die App in den Hintergrund geht, ein <audio> darf weiterspielen. Deshalb übernimmt
// beim Verlassen A an derselben Stelle (hintenWeiter), beim Zurückkommen wieder V (vorneWeiter). Serienfolgen halten an, solange nichts anderes eingestellt ist.
// iOS meldet erst „pause“ und danach „hidden“, darum zählt auch eine Pause von eben, die nicht von Hand kam (halt)
let hinten=false,fremdPause=-1e9,vonHand=false,tonFrei=false,tonT=0;
function halt(){vonHand=!m.paused;m.pause()}
const hintenKey=()=>folge(jetzt)?'hintenSerie':'hintenVideo',hintenAn=()=>einst[hintenKey()]??!folge(jetzt);
V.addEventListener('pause',()=>{if(vonHand)vonHand=false;else if(m===V&&!V.ended)fremdPause=performance.now()});
V.addEventListener('play',()=>{vonHand=false;fremdPause=-1e9});
if(iOS){
 // Ohne Fingertipp darf ein Element im Hintergrund nicht starten. load() beim ersten Tippen gibt A dafür frei
 document.addEventListener('click',()=>{if(!tonFrei&&m===V){tonFrei=true;A.load()}},true);
 // Die Tonspur schon bereitlegen, im Hintergrund bleibt dafür wenig Zeit
 V.addEventListener('playing',()=>{clearTimeout(tonT);tonT=setTimeout(tonBereit,1500)});
}
function tonBereit(){if(m!==V||!jetzt||!url||V.error||!hintenAn()||A.getAttribute('src')===url)return;A.loop=false;A.src=url;A.load()}
const imKleinenBild=()=>!!document.pictureInPictureElement||V.webkitPresentationMode==='picture-in-picture'||!!V.webkitDisplayingFullscreen;
function hintenWeiter(){
 if(!iOS||hinten||m!==V||!jetzt||!url||ladend||V.error||V.ended||!hintenAn()||imKleinenBild())return;
 if(V.paused&&performance.now()-fremdPause>2500)return;
 const t=hin||V.currentTime;clearTimeout(tonT);hinten=true;m=A;V.pause();A.loop=false;
 if(A.getAttribute('src')!==url||A.error){A.src=url;A.load()}
 A.defaultPlaybackRate=A.playbackRate=tempo();if(A.readyState>0){hin=0;A.currentTime=t}else hin=t;
 spiele();
}
function vorneWeiter(){if(!hinten)return;hinten=false;if(m===A&&jetzt&&!hoer(jetzt))aufTon(false)}
// Bild in Bild und Vollbild
const pipNeu=!!document.pictureInPictureEnabled&&!!V.requestPictureInPicture;
let pipAlt=false;try{pipAlt=!pipNeu&&!!V.webkitSupportsPresentationMode?.('picture-in-picture')}catch(_){}
const kannPip=pipNeu||pipAlt,kannVoll=!!document.fullscreenEnabled||!!V.webkitEnterFullscreen;
$('bPip').hidden=!kannPip;$('bVoll').hidden=!kannVoll;
$('bPip').onclick=async()=>{try{if(pipNeu)document.pictureInPictureElement?await document.exitPictureInPicture():await V.requestPictureInPicture();else V.webkitSetPresentationMode(V.webkitPresentationMode==='picture-in-picture'?'inline':'picture-in-picture')}catch(_){melde('Bild in Bild geht hier gerade nicht.')}};
const voll=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.fullscreenEnabled)await S.requestFullscreen();else V.webkitEnterFullscreen()}catch(_){melde('Vollbild geht hier gerade nicht.')}};
$('bVoll').onclick=voll;
$('bZu').onclick=verkleinere;$('miZu').onclick=schliesse;$('miAuf').onclick=vergroessere;$('miPlay').onclick=wechsel;$('bPlay').onclick=wechsel;
$('bRueck').onclick=()=>{gehe(wo()-schritt());zeige()};$('bVor').onclick=()=>{gehe(wo()+schritt());zeige()};
$('bHerz').onclick=()=>{const v=jetzt;if(!v)return;v.fav=!v.fav;herzZeigen(v);sichern(v);zeichne();zeige()};
$('bNext').onclick=()=>{const n=naechstes(true);if(n)oeffne(n)};$('bDavor').onclick=()=>{titelZurueck();zeige()};
// Tippen: einmal blendet die Knöpfe ein und aus, doppelt am Rand springt
let tipT,tipZ=0,tipSeite='',sprungSumme=0,sprungT;
$('flaeche').addEventListener('pointerup',e=>{
 if(wisch?.an||Date.now()-wischEnde<400)return;
 if(e.pointerType==='mouse'){if(e.button===0){clearTimeout(tipT);if(e.timeStamp-tipZ<280){tipZ=0;voll();return}tipZ=e.timeStamp;tipT=setTimeout(wechsel,280)}return}
 const x=e.clientX/innerWidth,seite=x<.38?'l':x>.62?'r':'';
 if(seite&&seite===tipSeite&&e.timeStamp-tipZ<320){
  clearTimeout(tipT);tipZ=e.timeStamp;sprungSumme+=schritt();gehe(wo()+(seite==='l'?-1:1)*schritt());
  const s=$('sprung');s.className='da '+seite;s.textContent=(seite==='l'?'−':'+')+sprungSumme+' s';clearTimeout(sprungT);sprungT=setTimeout(()=>{s.className='';sprungSumme=0},700);return;
 }
 tipZ=e.timeStamp;tipSeite=seite;clearTimeout(tipT);
 tipT=setTimeout(()=>S.classList.contains('still')?zeige():m.paused||m===A?zeige():(clearTimeout(versteckT),S.classList.add('still')),seite?320:0);
});
S.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')zeige()});
// Wischen nach unten macht den großen Player klein. Der kleine reagiert absichtlich nur auf Antippen, sonst ginge er beim Scrollen auf
let wisch=null,wischEnde=0;
S.addEventListener('touchstart',e=>{
 if(!offen()||e.touches.length>1||e.target.closest('#spur')||document.fullscreenElement){if(wisch?.an)wischZurueck();wisch=null;return}
 const t=e.touches[0];wisch={x:t.clientX,y:t.clientY,d:0,an:false,t:e.timeStamp};S.style.transition='';
},{passive:true});
S.addEventListener('touchmove',e=>{
 if(!wisch||e.touches.length>1)return;
 const t=e.touches[0],dx=t.clientX-wisch.x,d=t.clientY-wisch.y;
 if(!wisch.an){
  if(Math.hypot(dx,d)<10)return;
  if(d<=0||d<Math.abs(dx)*1.2){e.preventDefault();wisch=null;return}
  wisch.an=true;clearTimeout(tipT);
 }
 e.preventDefault();wisch.d=Math.max(0,d);
 S.style.transform=`translateY(${wisch.d}px)`;
},{passive:false});
function wischZurueck(){S.style.transition='transform .18s';S.style.transform='';setTimeout(()=>{S.style.transition=''},200)}
S.addEventListener('touchend',e=>{
 const w=wisch;wisch=null;if(!w?.an)return;
 wischEnde=Date.now();const schnell=w.d/Math.max(1,e.timeStamp-w.t)>.45&&w.d>30;
 if(w.d<Math.min(130,innerHeight*.2)&&!schnell){wischZurueck();return}
 S.style.transition='transform .16s ease-in';S.style.transform=`translateY(${innerHeight-90}px)`;
 setTimeout(()=>{S.style.transition=S.style.transform='';if(offen())verkleinere()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:160);
});
S.addEventListener('touchcancel',()=>{if(wisch?.an)wischZurueck();wisch=null});
// Nach dem Wischen soll der Knopf unter dem Finger nicht auch noch auslösen
S.addEventListener('click',e=>{if(Date.now()-wischEnde<400){e.preventDefault();e.stopImmediatePropagation()}},true);
// Zeitleiste
let zieht=false;
let spurVon=0,spurBis=0;
const spurT=e=>{const r=$('spur').getBoundingClientRect(),a=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));return Math.max(spurVon,Math.min(spurBis-.5,spurVon+a*(spurBis-spurVon)))};
let zielT=0;
$('spur').onpointerdown=e=>{zieht=true;[spurVon,spurBis]=strecke(wo());$('spur').setPointerCapture(e.pointerId);zielT=spurT(e);malZeit(zielT,dauer());zeige()};
$('spur').onpointermove=e=>{if(zieht){zielT=spurT(e);malZeit(zielT,dauer());zeige()}};
$('spur').onpointerup=()=>{if(zieht){zieht=false;gehe(zielT);zeige()}};
$('spur').onpointercancel=()=>{zieht=false};
// Tempo, Timer
const TEMPI=[.5,.75,1,1.25,1.5,1.75,2],zahl=n=>String(n).replace('.',',');
const tempoText=()=>{$('tempoT').textContent=zahl(tempo())+'×';$('bTempo').setAttribute('aria-label','Tempo und Wiedergabe, jetzt '+zahl(tempo())+'-fach')};
let timerKap=0,sprungMerk=0;
function setzeTimer(t){timer=t;if(t==='kapitel')timerKap=kapI(jetzt,wo());timerText()}
// Restzeit neben dem Mond: „4 Std.“, „3:59 Std.“, „59 Min.“
const restZeit=n=>n<60?n+' Min.':Math.floor(n/60)+(n%60?':'+String(n%60).padStart(2,'0'):'')+' Std.';
function timerText(){$('timerT').textContent=!timer?'':timer==='ende'?'Bis Ende':timer==='kapitel'?jetzt?.abschnitte?'Abschnittsende':'Kapitelende':restZeit(Math.max(1,Math.ceil((timer-Date.now())/60000)));$('bTimer').setAttribute('aria-pressed',!!timer);$('bTimer').setAttribute('aria-label',('Einschlaf-Timer '+$('timerT').textContent).trim())}
function pruefeTimer(){if(!timer||timer==='ende')return;
 if(timer==='kapitel'){if(!m.paused&&wo()>=(jetzt.kapitel?.[timerKap+1]?.t??dauer()-.3)-.05){setzeTimer(null);halt()}return}
 timerText();if(Date.now()>=timer){setzeTimer(null);halt()}}
setInterval(()=>jetzt&&pruefeTimer(),5000);
function tempoBlatt(){
 const c=(l,akt,k)=>l.map(([w,t])=>`<button class="chip" data-${k}="${w}" aria-pressed="${String(akt)===String(w)}">${t}</button>`).join('');
 blatt(`<h3>Tempo</h3><div class="wahlen">${c(TEMPI.map(t=>[t,zahl(t)+'×']),tempo(),'tempo')}</div>`+(buch(jetzt)?'':`<h3>Am Ende ${musik(jetzt)?'des Stücks':'des Videos'}</h3><div class="wahlen">${c([[false,'Anhalten'],[true,'Nächstes abspielen']],weiter(),'weiter')}</div><h3>Bild</h3><div class="wahlen">${c([[false,'Ganzes Bild'],[true,'Bildschirm füllen']],einst.fuellen,'fuellen')}</div>`+(iOS&&!musik(jetzt)?`<h3>${folge(jetzt)?'Serien':'Videos'}, wenn du die App verlässt</h3><div class="wahlen">${c([[true,'Ton läuft weiter'],[false,'Anhalten']],hintenAn(),'hinten')}</div>`:'')));
 $('blatt').onclick=e=>{const d=e.target.closest('.chip')?.dataset;if(!d)return;
  if(d.tempo){einst[buch(jetzt)?'tempoB':'tempo']=+d.tempo;m.defaultPlaybackRate=m.playbackRate=tempo();tempoText()}
  if(d.hinten){einst[hintenKey()]=d.hinten==='true';tonBereit()}
  if(d.weiter){einst.weiter=d.weiter==='true';ruesten()}
  if(d.fuellen){einst.fuellen=d.fuellen==='true';S.classList.toggle('fuellen',einst.fuellen);lage();utLage()}
  merk('einst',einst);const g=e.target.closest('.wahlen');g.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b===e.target.closest('.chip')))};
}
$('bTempo').onclick=tempoBlatt;
$('bHeft').onclick=()=>heftOeffnen(jetzt.titel,hefteZu(jetzt));
$('bTimer').onclick=()=>{
 blatt('<h3>Einschlaf-Timer</h3><p>Danach hält die Wiedergabe an, und die Stelle ist gemerkt.</p><div class="wahlen">'+[['','Aus'],[60,'1 Std.'],[120,'2 Std.'],[240,'4 Std.'],[360,'6 Std.'],...(hatKap()?[['kapitel',jetzt.abschnitte?'Bis Abschnittsende':'Bis Kapitelende']]:[]),['ende','Bis zum Ende']].map(([w,t])=>`<button class="chip" data-w="${w}" aria-pressed="${w===''?!timer:w===timer}">${t}</button>`).join('')+'</div>');
 $('blatt').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;const w=b.dataset.w;setzeTimer(!w?null:w==='ende'||w==='kapitel'?w:Date.now()+w*60000);blattZu()};
};
// Untertitel im Player
let utUrl='';
// Sprache aus häufigen Wörtern im Text, damit der Browser und das Vollbild vom iPhone sie richtig nennen
const utEnglisch=t=>{const z=r=>(t.match(r)||[]).length;return z(/\b(the|you|and|what|is)\b/gi)>z(/\b(und|ich|nicht|das|ist)\b/gi)};
// Achtung: Ab iOS 27.3 öffnet Safari kein Video (Fehler 4), wenn beim Laden schon ein <track> dranhängt. Deshalb kommt die Spur
// erst nach dem Laden dazu (spurDran) und muss vor jedem neuen src wieder weg (spurWeg)
let utRuhe=false;
function spurWeg(){V.querySelectorAll('track').forEach(t=>t.remove());if(utUrl)URL.revokeObjectURL(utUrl);utUrl=''}
function spurDran(){
 const v=jetzt;if(!v?.vtt||m!==V||utRuhe||V.readyState<2||V.querySelector('track'))return;
 const t=document.createElement('track');t.kind='subtitles';const en=utEnglisch(v.vtt);t.label=en?'Englisch':'Deutsch';t.srclang=en?'en':'de';t.addEventListener('load',utLage);t.src=utUrl=URL.createObjectURL(new Blob([v.vtt],{type:'text/vtt'}));V.append(t);utAn();
}
for(const n of['loadeddata','canplay','seeked','playing'])V.addEventListener(n,spurDran);
function untertitel(v){spurWeg();$('bUt').hidden=!v.vtt||m===A}
// Untertitel an den unteren Bildrand setzen, nicht an den Rand des Handys unter die Knöpfe
function utLage(){
 const b=jetzt?.b,h=jetzt?.h;if(!b||!h)return;
 if(S.classList.contains('hoch')){for(const t of V.textTracks)for(const c of t.cues||[])try{c.snapToLines=false;c.line=84}catch(_){}return}
 const H=S.clientHeight,bild=einst.fuellen?H:Math.min(H,S.clientWidth*h/b),lage=Math.min(76,(H+bild)/2/H*100-9);
 for(const t of V.textTracks)for(const c of t.cues||[])try{c.snapToLines=false;c.line=lage}catch(_){}
}
addEventListener('resize',()=>{lage();utLage()});
function utAn(){for(const t of V.textTracks)t.mode=einst.ut&&!klein()?'showing':'disabled';$('bUt').setAttribute('aria-pressed',einst.ut)}
$('bUt').onclick=()=>{einst.ut=!einst.ut;merk('einst',einst);utAn();zeige()};
// Sperrbildschirm und Kopfhörer
function mediaInfo(v){
 if(!('mediaSession'in navigator))return;
 try{navigator.mediaSession.metadata=new MediaMetadata({...(buch(v)&&hatKap()?{title:v.kapitel[kapI(v,letzteT)].n,artist:kurz(v),album:v.autor||'Nachtkino'}:{title:kurz(v),artist:buch(v)&&v.autor||'Nachtkino'}),artwork:v.bild?[{src:v.bild,type:'image/jpeg'}]:[]})}catch(_){}
 // Lieder bekommen auf dem Sperrbildschirm „nächstes/voriges“, Videos und Hörbücher die Sprünge
 const s=(k,f)=>{try{navigator.mediaSession.setActionHandler(k,f)}catch(_){}},z=musik(v);
 s('seekbackward',z?null:()=>gehe(wo()-schritt()));s('seekforward',z?null:()=>gehe(wo()+schritt()));
 s('nexttrack',z?()=>{const n=naechstes(true);if(n){rundeAb=n;oeffne(n,true)}}:null);
 s('previoustrack',z?()=>titelZurueck(true):null);
}
if('mediaSession'in navigator)for(const[k,f]of Object.entries({play:()=>spiele(),pause:()=>halt(),seekto:d=>gehe(basis()+d.seekTime)}))try{navigator.mediaSession.setActionHandler(k,d=>jetzt&&f(d))}catch(_){}
// Tastatur
addEventListener('keydown',e=>{
 if(Heft.offen()){if(e.key==='Escape')Heft.zu();return}
 if(e.key==='Escape'){if(!$('blattH').hidden)blattZu();else if(offen())verkleinere();else if(offeneReihe)reiheZu();else if(Buecher.inReihe()){const y=Buecher.zurueck();zeichne();scrollTo(0,y)}else if(sucheAuf)sucheZu();return}
 if(!offen()||!$('blattH').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
 if((e.key===' '||e.key==='Enter')&&e.target.closest('button'))return;
 const t={' ':wechsel,k:wechsel,ArrowLeft:()=>gehe(wo()-schritt()),ArrowRight:()=>gehe(wo()+schritt()),ArrowUp:()=>m.volume=Math.min(1,m.volume+.1),ArrowDown:()=>m.volume=Math.max(0,m.volume-.1),f:voll,m:()=>m.muted=!m.muted,Home:()=>gehe(0)}[e.key];
 if(t){e.preventDefault();t();zeige()}
});
addEventListener('pagehide',()=>halteFest(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden){halteFest(true);hintenWeiter();stellenAbgleich();Buecher.abgleich()}else{vorneWeiter();if(jetzt&&m.error){fehlMal=0;neuOeffnen(false)}schauNeu();regalAuffrischen();nachDropbox()}});
setInterval(()=>{if(jetzt&&!m.paused&&!musik(jetzt))stellenAbgleich()},180000);

// ---------- neue Fassung und Offline-Betrieb
async function schauNeu(){
 if(rahmen||jetzt||amLaden||wartT||bildZiel||!$('blattH').hidden||Heft.offen()||Leser.offen())return;
 try{const r=await fetch('fassung.txt',{cache:'no-store'});if(!r.ok)return;const n=(await r.text()).trim();if(/^\d+$/.test(n)&&+n>+FASSUNG&&lies('versucht')!==n&&!wartT&&!bildZiel&&!amLaden&&!jetzt&&!Leser.offen()){merk('versucht',n);location.reload()}}catch(_){}
}
if(!rahmen&&'serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});

Buecher.start({esc,blatt,blattZu,melde,frage,ordnerBlatt,waehle,zeichne,GERAET,aktiv:()=>reiter==='lesen'});
zeichne();
Speicher.alle().then(l=>{videos=l;if(videos.length&&reiter!=='lesen'&&!imReiter().length)reiter=art(videos.find(musik)||videos[0]);zeichne();coverNachholen().then(kapitelNachholen).then(genreNachholen);
 Speicher.regal().then(r=>{regal=r||[];if(regal.length)zeichne()}).catch(()=>{}).then(()=>{regalAuffrischen();nachDropbox()});
 // nur aufräumen, wenn gerade kein anderes Fenster kopiert
 if(navigator.locks)navigator.locks.request('nachtkino-laden',{ifAvailable:true},async s=>{if(s)await Speicher.aufraeumen(await Speicher.alle())});
 // Nach „App neu laden“ im Player gleich wieder beim selben Titel sein
 const w=lies('oeffne',null);if(w){try{localStorage.removeItem('kino_oeffne')}catch(_){}const v=videos.find(v=>v.id===w.id&&!v.fern);if(v&&Date.now()-w.zeit<60000)oeffne(v)}
 nameErst();schauNeu();
}).catch(e=>melde('Dieser Browser lässt die App nichts speichern. Im privaten Modus geht das Nachtkino nicht.',1));
}
