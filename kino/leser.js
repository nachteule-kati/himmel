// Der Leser: zeigt ein EPUB Seite für Seite. Immer ein Abschnitt des Buchs (eine Datei darin) steht in Spalten nebeneinander, geblättert wird durch seitliches Rollen.
// Der Text liegt in einem Shadow-Root, damit sich die Formatierung des Buchs und die der App nicht stören. Skripte aus Büchern werden entfernt.
// Gemerkt wird die Stelle als Zeichen im Abschnitt (k Abschnitt, o Zeichen), sie gilt also auch nach dem Drehen oder mit anderer Schriftgröße.
const Leser=(()=>{
 const $=i=>document.getElementById(i),F=$('leFenster'),W0=$('leser'),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const FARBEN={Nacht:['#07080d','#c9cbd8'],Kerze:['#120c06','#dcb482'],Grau:['#23252e','#dcdde4'],Papier:['#f4ecd8','#2c261b']},SCHRIFT={'Libre Baskerville':['"Libre Baskerville",Georgia,serif',1],'Alegreya Sans':['"Alegreya Sans",sans-serif',1.18]},ZEILE={Eng:1.45,Normal:1.7,Weit:1.95};
 let e0;try{e0=JSON.parse(localStorage.getItem('kino_leser'))||{}}catch(_){e0={}}
 const E={farbe:FARBEN[e0.farbe]?e0.farbe:'Nacht',schrift:SCHRIFT[e0.schrift]?e0.schrift:'Libre Baskerville',zeile:ZEILE[e0.zeile]?e0.zeile:'Normal',gr:Math.min(32,Math.max(12,+e0.gr||17)),satz:e0.satz==='Block'?'Block':'Links'};
 const merkE=()=>{try{localStorage.setItem('kino_leser',JSON.stringify(E))}catch(_){}};
 const wurzel=$('leText').attachShadow({mode:'open'}),pause=ms=>new Promise(k=>setTimeout(k,ms)),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
 let b=null,e=null,K={},toc=[],summe=[],gesamt=1,k=0,seite=0,seiten=1,nr=0,bereit=false,text=[],laenge=0,bilder=new Map,fertig=new Map,stile=new Map,faktor=1,M={},zurueck=[],wach=null,sprache='',merkT=0;
 const offen=()=>!W0.hidden,leisten=()=>!$('leOben').hidden,panel=()=>!$('leBlatt').hidden;

 // ---------- Formatierung des Buchs: Auszeichnung, Einzüge und Abstände bleiben, Schriftart, Farben und Zeilenabstand kommen von der App
 const WEG=/^(font-family|font|line-height|color|background.*|position|height|min-height|max-height|min-width|column.*|-webkit-column.*|overflow.*|top|left|right|bottom|z-index|transform|opacity|-webkit-text-.*|writing-mode|-epub.*|cursor|hyphens|-webkit-hyphens|adobe.*|widows|orphans|animation.*|transition.*|filter|clip.*|text-shadow|box-shadow|letter-spacing)$/,GROSS={'xx-small':'.65em','x-small':'.75em',small:'.85em',medium:'1em',large:'1.2em','x-large':'1.45em','xx-large':'1.8em',smaller:'.85em',larger:'1.2em'};
 const einheit=v=>v.replace(/(-?\d*\.?\d+)(px|pt|rem)\b/g,(_,z,x)=>`calc(${+z/(x==='pt'?12:x==='rem'?1:16)}*var(--g))`);
 function saeubere(st){
  const aus=[];
  for(let i=0;i<st.length;i++){
   const p=st[i];let v=st.getPropertyValue(p);if(!v||WEG.test(p))continue;
   if(p==='text-align'&&/justify|left|start/.test(v))continue;
   if(p==='width'&&!/%$|auto/.test(v))continue;
   if(p==='font-size')v=GROSS[v]||v;
   if(/^(margin|padding)-(left|right)/.test(p)&&/%$/.test(v)&&parseFloat(v)>22)v='22%';
   if(/url\(/i.test(v))continue;
   aus.push(p+':'+einheit(v)+(st.getPropertyPriority(p)?'!important':''));
  }
  return aus.join(';');
 }
 const waehler=s=>s.replace(/\bhtml\s+body\b|\bhtml\s*>\s*body\b/gi,'body').replace(/(^|[\s,>+~(])(html|body)(?=$|[\s,>+~.#:\[)])/gi,'$1.koerper');
 function stilText(t){
  try{
   const s=new CSSStyleSheet;s.replaceSync(t.replace(/@import[^;]+;/gi,'').replace(/@charset[^;]+;/gi,''));
   const geh=l=>[...l].map(r=>{if(r.selectorText){const x=saeubere(r.style);return x?waehler(r.selectorText)+'{'+x+'}':''}if(r.media&&r.cssRules)return/amzn|print|speech/i.test(r.media.mediaText)||!matchMedia(r.media.mediaText).matches?'':geh(r.cssRules);return''}).join('\n');
   return geh(s.cssRules);
  }catch(x){return''}
 }
 const GRUND=`:host{display:block}
 .koerper{font-family:var(--schrift);font-size:var(--g);line-height:var(--z);text-align:var(--satz);hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word;widows:2;orphans:2;margin:0;padding:0;-webkit-text-size-adjust:100%}
 h1,h2,h3,h4{line-height:1.3;break-after:avoid;font-weight:700;text-align:center;margin:.8em 0 1em}h1{font-size:1.35em}h2{font-size:1.25em}h3{font-size:1.12em}h4{font-size:1em}
 blockquote{margin:1em 1.2em}hr{border:0;border-top:1px solid;opacity:.35;margin:1.4em 22%}sup,sub{font-size:.7em;line-height:0}table{max-width:100%;font-size:.88em;border-collapse:collapse}td,th{padding:.2em .4em;vertical-align:top}pre{white-space:pre-wrap;font-size:.85em}ul,ol{padding-left:1.4em}`;
 const ZWANG=`.koerper{font-size:var(--g)!important;text-indent:0;width:auto!important;margin:0!important;padding:0!important}.koerper *{font-family:inherit!important;color:inherit!important;background:none!important;max-width:100%;box-sizing:border-box}.koerper :is(p,div,span,li,blockquote,section,a,em,i,b,strong){line-height:inherit}
 .koerper :is(h1,h2,h3,h4,h5,h6),.koerper :is(h1,h2,h3,h4,h5,h6) *{hyphens:manual;-webkit-hyphens:manual;line-height:1.3!important}
 .koerper a{text-decoration-color:currentColor;text-underline-offset:3px}.koerper a:not([href]){text-decoration:none}.koerper .groß{line-height:.85!important;padding-right:.06em}
 .koerper img,.koerper svg,.koerper video{max-width:100%!important;max-height:var(--h)!important;object-fit:contain;break-inside:avoid}.koerper img{height:auto;width:auto;filter:var(--bf)}.koerper svg{height:var(--h);width:100%}
 .koerper img,.koerper svg{vertical-align:top}.koerper table{max-width:100%!important}.koerper :is(td,th){overflow-wrap:anywhere;white-space:normal!important}
 #nk-ende{display:inline-block;width:1px;height:1px}
 ::highlight(nk-fund){background-color:var(--fund);color:inherit}`;

 // ---------- Abschnitt vorbereiten: lesen, säubern, Bilder einsetzen
 async function bildUrl(h){if(bilder.has(h))return bilder.get(h);let u='';try{if(e.da(h))u=URL.createObjectURL(new Blob([await e.roh(h)],{type:/\.svg$/i.test(h)?'image/svg+xml':e.typ(h)||''}))}catch(_){}bilder.set(h,u);return u}
 async function vorbereiten(i){
  if(fertig.has(i))return fertig.get(i);
  const buchNr=nr,p=(async()=>{
   const von=e.spine[i].href,d=Epub.seite(await e.text(von)),body=d.getElementsByTagName('body')[0]||d.documentElement,css=[];
   for(const l of d.querySelectorAll('link')){const h=l.getAttribute('href');if(!h||!/stylesheet/i.test(l.getAttribute('rel')||''))continue;const p=Epub.pfad(von,h);if(!stile.has(p)){let t='';try{if(e.da(p))t=await e.text(p)}catch(_){}stile.set(p,{s:stilText(t),absatz:/\bp[^{}]*\{[^}]*(text-indent|margin)/i.test(t)||/text-indent/i.test(t)})}css.push(stile.get(p))}
   for(const s of d.querySelectorAll('style'))css.push({s:stilText(s.textContent),absatz:/text-indent/i.test(s.textContent)});
   for(const x of[...body.querySelectorAll('script,style,link,meta,iframe,object,embed,form,input,button,audio,video,base,foreignObject')])x.remove();
   for(const x of body.querySelectorAll('*')){
    for(const q of[...x.attributes]){const n=q.name.toLowerCase();if(n.startsWith('on')||['color','face','bgcolor','background','srcset'].includes(n)||n==='size'&&/^font$/i.test(x.localName)||/^\s*(javascript|data|vbscript):/i.test(q.value)&&!/^img$/i.test(x.localName))x.removeAttribute(q.name)}
    if(x.hasAttribute('style')){const t=document.createElement('i');t.setAttribute('style',x.getAttribute('style'));const s=saeubere(t.style);s?x.setAttribute('style',s):x.removeAttribute('style')}
   }
   for(const x of body.querySelectorAll('img')){const s=x.getAttribute('src')||'';const u=/^data:image\//i.test(s)?s:/^[a-z]+:/i.test(s)?'':await bildUrl(Epub.pfad(von,s));if(u)x.setAttribute('src',u);else x.remove()}
   for(const x of body.getElementsByTagNameNS('*','image')){const s=x.getAttributeNS('http://www.w3.org/1999/xlink','href')||x.getAttribute('href')||'';const u=s&&!/^[a-z]+:/i.test(s)?await bildUrl(Epub.pfad(von,s)):'';x.removeAttributeNS('http://www.w3.org/1999/xlink','href');if(u)x.setAttribute('href',u)}
   const html=document.createElement('div');html.className=('koerper '+(body.getAttribute('class')||'')).trim();if(body.id)html.id=body.id;const st=body.getAttribute('style');if(st){const t=document.createElement('i');t.setAttribute('style',st);html.setAttribute('style',saeubere(t.style))}
   for(const n of[...body.childNodes])html.append(document.importNode(n,true));
   const voll=html.textContent.replace(/\s+/g,'').length;
   return{html,css:(css.some(c=>c.absatz)?'':'p{margin:0;text-indent:1.3em}:is(h1,h2,h3,h4,hr)+p{text-indent:0}')+css.map(c=>c.s).join('\n'),leer:!voll&&!html.querySelector('img,image,svg'),zeichen:voll};
  })();
  fertig.set(i,p);p.catch(()=>fertig.delete(i));
  // Nur die Nachbarn behalten
  for(const x of[...fertig.keys()])if(Math.abs(x-i)>2&&x!==k)fertig.delete(x);
  const r=await p;if(buchNr!==nr)throw Object.assign(new Error,{name:'Abbruch'});return r;
 }
 // Deutsch oder Englisch am Text erkennen, das Feld im Buch stimmt oft nicht. Danach richtet sich die Silbentrennung
 const sprich=t=>{const z=r=>(t.match(r)||[]).length,d=z(/\b(und|der|die|nicht|ich|war|sie)\b/gi),n=z(/\b(the|and|of|was|you|not|she)\b/gi);return d+n<12?'':d>n?'de':'en'};

 // ---------- Seiten ausmessen
 function masse(){
  const B=F.clientWidth,H=F.clientHeight,sp=B>980&&B>H?2:1,w=Math.floor(Math.min(B/sp-(B<420?48:64),sp===2?620:680)),g=B/sp-w;M={B,H,sp,w,g};
  const s=$('leText').style,[schr,f]=SCHRIFT[E.schrift];s.left=g/2+'px';s.width=w*sp+g*(sp-1)+'px';s.height=H+'px';
  s.setProperty('--schrift',schr);s.setProperty('--g',E.gr*f*faktor+'px');s.setProperty('--z',ZEILE[E.zeile]*(E.schrift==='Alegreya Sans'?.86:1));s.setProperty('--satz',E.satz==='Block'?'justify':'left');s.setProperty('--h',H-14+'px');
  const sp0=wurzel.getElementById('nk-spalten');if(sp0)sp0.style.cssText=`height:${H}px;column-width:${w}px;column-gap:${g}px;column-fill:auto`;
 }
 const inBuch=x=>x-F.getBoundingClientRect().left+F.scrollLeft;
 function zaehle(){
  const x=wurzel.getElementById('nk-ende')?.getBoundingClientRect();seiten=Math.max(1,x?Math.floor(Math.max(0,inBuch(x.left)-1)/M.B)+1:1);
  // Platzhalter rechts, damit sich auch die letzte Seite ganz ins Fenster rollen lässt
  $('leWeit').style.left=seiten*M.B-1+'px';
 }
 function texte(){text=[];laenge=0;const w=document.createTreeWalker(wurzel.querySelector('.koerper'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.length)continue;text.push({n,ab:laenge});laenge+=n.length}}
 function knoten(o){let a=0,z=text.length-1;while(a<z){const m=(a+z+1)>>1;text[m].ab<=o?a=m:z=m-1}return text[a]}
 const R=document.createRange();
 function seiteVon(o){
  if(!text.length)return 0;o=Math.max(0,Math.min(laenge-1,o));
  for(let i=0;i<80&&o+i<laenge;i++){const t=knoten(o+i),j=o+i-t.ab;R.setStart(t.n,j);R.setEnd(t.n,Math.min(t.n.length,j+1));const r=R.getClientRects();if(r.length&&(r[0].width||r[0].height))return Math.max(0,Math.min(seiten-1,Math.floor((inBuch(r[0].left)+1)/M.B)))}
  return seiten-1;
 }
 // Erstes Zeichen auf einer Seite
 function ersteStelle(s){if(!s||!text.length)return 0;let a=0,z=laenge-1;while(a<z){const m=(a+z)>>1;seiteVon(m)>=s?z=m:a=m+1}for(let i=0;i<300&&a+i<laenge;i+=3)if(seiteVon(a+i)===s)return a+i;return a}
 const ankerSeite=a=>{const x=a&&wurzel.getElementById(a);if(!x)return 0;const r=x.getClientRects()[0]||x.parentElement?.getClientRects()[0];return r?Math.max(0,Math.min(seiten-1,Math.floor((inBuch(r.left)+1)/M.B))):0};
 async function schriftDa(){const s=E.schrift;try{await Promise.race([Promise.all(['400','italic 400','700','italic 700'].map(x=>document.fonts.load(`${x} 17px "${s}"`,'aä„'))),pause(4000)])}catch(_){}}

 // Häufigste Schriftgröße im Fließtext mit der eingestellten vergleichen. Kurze Seiten wie das Impressum zählen nicht, die sind oft klein gesetzt
 function anpassen(html){
  const z=new Map;let n=0;for(const x of html.querySelectorAll('p,div,li')){const t=[...x.childNodes].reduce((a,c)=>a+(c.nodeType===3?c.data.trim().length:/^(span|i|em|b|strong|a)$/i.test(c.localName||'')?c.textContent.length:0),0);if(t<30)continue;const g=Math.round(parseFloat(getComputedStyle(x).fontSize)*10)/10;z.set(g,(z.get(g)||0)+t);if(++n>60)break}
  const g=[...z].sort((a,b)=>b[1]-a[1])[0]?.[0],soll=E.gr*SCHRIFT[E.schrift][1];if(!g||Math.abs(g/soll-1)<.02)return false;
  faktor=Math.min(3.5,Math.max(.25,faktor*soll/g));b.faktor=faktor;return true;
 }
 // Beim ersten Öffnen an einem richtigen Kapitel messen, bevor Titelseite und Impressum erscheinen
 async function vormessen(){
  const i=e.spine.findIndex(x=>x.gr>9000);if(i<0)return;const v=await vorbereiten(i);if(v.zeichen<2500)return;
  const st=document.createElement('style');st.textContent=GRUND+'\n'+v.css+'\n'+ZWANG;const h=v.html.cloneNode(true);h.style.visibility='hidden';for(const x of h.querySelectorAll('img,svg'))x.remove();wurzel.replaceChildren(st,h);faktor=1;masse();anpassen(h);wurzel.replaceChildren();
 }
 // ziel: {o} Zeichen, {a} Anker, {ende} letzte Seite, {f} Anteil im Abschnitt
 let ladeNr=0;
 async function zeigeAbschnitt(i,ziel={},richtung=0){
  const meins=++ladeNr;bereit=false;let v;
  // Leere Abschnitte überspringen
  for(;;){v=await vorbereiten(i);if(meins!==ladeNr)return;if(!v.leer)break;const n=i+(richtung<0?-1:1);if(n<0||n>=e.spine.length){if(richtung<0||!richtung)break;bereit=true;return}i=n}
  k=i;const st=document.createElement('style');st.textContent=GRUND+'\n'+v.css+'\n'+ZWANG;
  const sp=document.createElement('div');sp.id='nk-spalten';const html=v.html.cloneNode(true),en=document.createElement('span');en.id='nk-ende';html.append(en);sp.append(html);
  if(!sprache&&v.zeichen>800)sprache=sprich(html.textContent.slice(0,6000));html.lang=sprache||b.sprache||'de';
  if(!ruhig.matches&&richtung)$('leText').style.opacity='0';
  wurzel.replaceChildren(st,sp);await schriftDa();
  await Promise.race([Promise.all([...wurzel.querySelectorAll('img')].map(x=>x.complete?0:new Promise(ok=>{x.onload=x.onerror=ok}))),pause(4000)]);if(meins!==ladeNr)return;
  faktor=b.faktor||1;masse();
  // Verlage setzen den Fließtext mal größer, mal kleiner. Er soll in jedem Buch genau die eingestellte Größe haben
  if(v.zeichen>4000&&anpassen(html))masse();
  // Große Anfangsbuchstaben brauchen eine eigene Zeilenhöhe
  for(const x of html.querySelectorAll('span,b,strong')){const c=getComputedStyle(x);if(c.float!=='none'&&x.textContent.trim().length<4)x.classList.add('groß')}
  texte();zaehle();
  const s=ziel.ende?seiten-1:ziel.a?ankerSeite(ziel.a):ziel.f!=null?seiteVon(Math.floor(ziel.f*laenge)):ziel.s!=null&&ziel.s<seiten&&ziel.m===mass()?ziel.s:ziel.o?seiteVon(ziel.o):0;
  seite=s;F.scrollLeft=s*M.B;bereit=true;$('leText').style.transform='';
  if(!ruhig.matches&&richtung)$('leText').animate([{opacity:0,transform:`translateX(${richtung*26}px)`},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});$('leText').style.opacity='';
  anzeigen();merken();
  for(const n of[i+1,i-1])if(n>=0&&n<e.spine.length)setTimeout(()=>{if(offen()&&e)vorbereiten(n).catch(()=>{})},250);
 }
 const mass=()=>[M.B,M.H,E.gr,E.schrift,E.zeile,E.satz].join();
 // ---------- Wo im Buch
 const anteil=()=>{const f=k===e.spine.length-1&&seite===seiten-1?1:seite/seiten;return Math.min(1,(summe[k]+e.spine[k].gr*f)/gesamt)};
 function kapitel(){let x=null;for(const t of toc){if(t.k>k)break;if(t.k<k||!t.a||ankerSeite(t.a)<=seite)x=t}return x}
 function kapitelEnde(){for(const t of toc)if(t.k===k&&t.a){const s=ankerSeite(t.a);if(s>seite)return s}return seiten}
 const zeichenHier=()=>(b.zeichenL||[]).filter(z=>z.k===k&&seiteVon(z.o)===seite);
 function anzeigen(){
  const p=anteil(),x=kapitel(),r=kapitelEnde()-seite-1,pr=Math.round(p*100);
  $('leLinks').textContent=x?.t||K.titel;$('leRechts').textContent=r>0?`Noch ${r} ${r===1?'Seite':'Seiten'}`:k===e.spine.length-1&&seite===seiten-1?'Ende':'Letzte Seite';
  $('leWo').textContent=x?.t||K.titel;$('leProzent').textContent=pr+' %';if(document.activeElement!==$('leRegler')||!zieht)$('leRegler').value=Math.round(p*1000);$('leRegler').style.setProperty('--w',p*100+'%');$('leRegler').setAttribute('aria-valuetext',pr+' Prozent');
  const z=zeichenHier().length>0;$('leMerk').setAttribute('aria-pressed',z);$('leEcke').hidden=!z;
 }
 function merken(){
  clearTimeout(merkT);merkT=setTimeout(()=>{
   if(!b||!bereit)return;const o=ersteStelle(seite),p=anteil();if(b.k===k&&b.o===o&&b.p>0)return;
   b.k=k;b.o=o;b.s={s:seite,m:mass()};b.p=Math.max(.0001,p);b.zuletzt=Date.now();if(k===e.spine.length-1&&seite===seiten-1&&p>=1&&gesamt>2e4)b.gelesen=true;else if(p<.97)b.gelesen=false;K.stelle();
  },500);
 }
 // ---------- Blättern
 let lauf=0;
 function rolle(zu,ms=210){
  cancelAnimationFrame(lauf);const von=F.scrollLeft,t0=performance.now();if(ruhig.matches||Math.abs(zu-von)<2){F.scrollLeft=zu;return}
  const schritt=t=>{const x=Math.min(1,(t-t0)/ms);F.scrollLeft=von+(zu-von)*(1-(1-x)**3);if(x<1)lauf=requestAnimationFrame(schritt);else F.scrollLeft=zu};lauf=requestAnimationFrame(schritt);
 }
 function blaettere(d){
  if(!bereit||!e)return;fundWeg();const s=seite+d;
  if(s>=0&&s<seiten){seite=s;rolle(s*M.B);anzeigen();merken();return}
  const n=k+d;if(n<0||n>=e.spine.length){federe();if(d>0&&!b.gelesen){b.gelesen=true;K.stelle()}if(d>0)K.melde('Das war die letzte Seite. 🦉');return}
  zeigeAbschnitt(n,d<0?{ende:true}:{},d).catch(kaputt);
 }
 const federe=()=>{const s=$('leText').style;if(s.transform){s.transition='transform .18s ease-out';s.transform='';setTimeout(()=>s.transition='',200)}};
 const kaputt=x=>{if(x.name==='Abbruch')return;console.warn('Leser',x);bereit=true;K.melde('Diese Seite lässt sich nicht öffnen.',1)};
 const gehe=(i,ziel)=>{i=Math.max(0,Math.min(e.spine.length-1,i));if(i===k&&bereit){seite=ziel.ende?seiten-1:ziel.a?ankerSeite(ziel.a):ziel.f!=null?seiteVon(Math.floor(ziel.f*laenge)):ziel.o?seiteVon(ziel.o):0;F.scrollLeft=seite*M.B;anzeigen();merken();return Promise.resolve()}return zeigeAbschnitt(i,ziel,0).catch(kaputt)};
 const hier=()=>({k,o:ersteStelle(seite)});
 // Nach einem Sprung bleibt der Weg zurück kurz stehen, danach erscheint er zusammen mit den Leisten
 let rueckT=0;
 function springe(i,ziel){zurueck.push(hier());if(zurueck.length>20)zurueck.shift();$('leZurueck').hidden=false;clearTimeout(rueckT);rueckT=setTimeout(()=>{if(!leisten())$('leZurueck').hidden=true},6000);return gehe(i,ziel)}
 function beiAnteil(p){const z=p*gesamt;let i=0;while(i<e.spine.length-1&&summe[i+1]<=z)i++;return{i,f:Math.min(.999,(z-summe[i])/e.spine[i].gr)}}

 // ---------- Tippen und Wischen
 function zeigeLeisten(an){$('leOben').hidden=$('leUnten').hidden=!an;W0.classList.toggle('leisten',an);$('leZurueck').hidden=!an||!zurueck.length}
 let g=null,zieht=false,wischte=0;
 // Seitlich wischen blättert (nur über dem Text), nach unten wischen schließt das Buch wie den großen Player, egal wo auf der Seite
 const hinauf=()=>{W0.style.transition='transform .18s ease-out';W0.style.transform='';setTimeout(()=>{W0.style.transition='';W0.classList.remove('zieht')},200)};
 W0.addEventListener('touchstart',x=>{if(g?.runter)hinauf();if(x.touches.length>1||panel()||x.target.closest('#leRegler')){g=null;return}const t=x.touches[0];g={x:t.clientX,y:t.clientY,an:false,t:x.timeStamp,d:0,nur:!bereit||!F.contains(x.target)}},{passive:true});
 W0.addEventListener('touchmove',x=>{
  if(!g)return;if(g.runter){if(x.touches.length>1){g=null;hinauf();return}if(x.cancelable)x.preventDefault();g.d=Math.max(0,x.touches[0].clientY-g.y);W0.style.transform=`translateY(${g.d}px)`;return}
  if(x.touches.length>1||getSelection().toString()){if(g.an){rolle(seite*M.B);federe()}g=null;return}
  const t=x.touches[0],d=t.clientX-g.x,dy=t.clientY-g.y;if(!g.an){if(Math.abs(d)<9&&Math.abs(dy)<9)return;
   // Wer länger drückt, markiert Text, das ist kein Wischen
   if(dy>0&&dy>Math.abs(d)*1.2&&x.timeStamp-g.t<450){g.an=g.runter=true;g.d=dy;W0.style.transition='';W0.classList.add('zieht');if(x.cancelable)x.preventDefault();return}
   if(g.nur||Math.abs(d)<Math.abs(dy)*1.2){g=null;return}g.an=true;cancelAnimationFrame(lauf)}
  if(x.cancelable)x.preventDefault();g.d=d;const rand=d>0&&seite===0||d<0&&seite===seiten-1;if(rand)$('leText').style.transform=`translateX(${d*.4}px)`;else F.scrollLeft=seite*M.B-d;
 },{passive:false});
 const los=x=>{
  const v=g;g=null;if(!v?.an)return;wischte=Date.now();const weit=Math.abs(v.d),schnell=weit/Math.max(1,x.timeStamp-v.t)>.3&&weit>24;
  if(v.runter){
   if(x.type==='touchcancel'||weit<Math.min(130,innerHeight*.18)&&!(schnell&&weit>40)){hinauf();return}
   const meins=nr;W0.style.transition='transform .17s ease-in';W0.style.transform='translateY(100%)';setTimeout(()=>{if(meins===nr)zu()},ruhig.matches?0:170);return
  }
  if(x.type==='touchcancel'||weit<Math.min(90,M.B*.22)&&!schnell){rolle(seite*M.B,160);federe();return}blaettere(v.d<0?1:-1);
 };
 W0.addEventListener('touchend',los);W0.addEventListener('touchcancel',los);
 F.addEventListener('click',x=>{
  if(Date.now()-wischte<350||!bereit)return;const s=getSelection();if(s&&s.toString()){s.removeAllRanges();return}
  const l=x.composedPath().find(n=>n.localName==='a'&&n.hasAttribute?.('href'));if(l){x.preventDefault();link(l);return}
  if(leisten()){zeigeLeisten(false);return}
  const r=F.getBoundingClientRect(),q=(x.clientX-r.left)/r.width;if(q<.26)blaettere(-1);else if(q>.68)blaettere(1);else zeigeLeisten(true);
 });
 let radT=0;F.addEventListener('wheel',x=>{x.preventDefault();const d=Math.abs(x.deltaX)>Math.abs(x.deltaY)?x.deltaX:x.deltaY;if(Math.abs(d)<12||Date.now()-radT<420)return;radT=Date.now();blaettere(d>0?1:-1)},{passive:false});
 // Verweise im Buch: kurze Anmerkungen erscheinen unten, alles andere springt, mit Weg zurück
 async function link(l){
  const h=l.getAttribute('href')||'';if(/^(https?|mailto):/i.test(h)){open(h,'_blank','noopener');return}
  const von=e.spine[k].href,ziel=h.startsWith('#')?von:Epub.pfad(von,h),a=decodeURIComponent(h.split('#')[1]||''),i=e.spine.findIndex(s=>s.href===ziel);if(i<0)return;
  const marke=l.textContent.trim();
  if(a&&(marke.length<5||/note/i.test(l.getAttributeNS('http://www.idpf.org/2007/ops','type')||l.getAttribute('epub:type')||''))){
   try{const v=await vorbereiten(i);let x=v.html.querySelector('#'+CSS.escape(a));if(x){if(!/^(p|li|div|aside|dd|section)$/i.test(x.localName))x=x.closest('p,li,aside,dd,div')||x;const t=x.textContent.replace(/\s+/g,' ').trim();if(t.length>1&&t.length<1500&&i!==k||t.length<700&&/^(aside|li)$/i.test(x.localName)){blatt(`<h3>Anmerkung</h3><p class="note">${esc(t)}</p><div class="zwei"><button data-zu>Schließen</button><button data-hin>Zur Stelle</button></div>`);$('lePanel').onclick=y=>{if(y.target.closest('[data-zu]'))blattZu();if(y.target.closest('[data-hin]')){blattZu();springe(i,{a})}};return}}}catch(_){}
  }
  springe(i,{a});
 }

 // ---------- Blätter: Aussehen, Inhalt, Lesezeichen
 function blatt(html,hoch){$('melde').classList.remove('da');$('lePanel').innerHTML=html;$('lePanel').classList.toggle('hoch',!!hoch);$('leBlatt').hidden=false;zeigeLeisten(false);$('lePanel').scrollTop=0}
 function blattZu(){$('leBlatt').hidden=true;$('leBlatt').classList.remove('klar');$('lePanel').onclick=null}
 $('leBlatt').onclick=x=>{if(x.target===$('leBlatt'))blattZu()};
 const wahl=(n,l,jetzt,stil=()=>'')=>`<div class="wahl w${l.length}" data-w="${n}">${l.map(x=>`<button data-x="${x}" aria-pressed="${x===jetzt}" style="${stil(x)}">${x}</button>`).join('')}</div>`;
 function aussehen(){
  blatt(`<p>Farbe</p>${wahl('farbe',Object.keys(FARBEN),E.farbe,x=>`background:${FARBEN[x][0]};color:${FARBEN[x][1]}`)}<p>Größe</p><div class="wahl groesse"><button data-g="-1" aria-label="Kleiner">A</button><span>${E.gr}</span><button data-g="1" aria-label="Größer">A</button></div><p>Schrift</p>${wahl('schrift',Object.keys(SCHRIFT),E.schrift,x=>'font-family:'+SCHRIFT[x][0].replace(/"/g,"'"))}<p>Zeilenabstand</p>${wahl('zeile',Object.keys(ZEILE),E.zeile)}<p>Ränder</p>${wahl('satz',['Links','Block'],E.satz).replace('>Links<','>Flatterrand<').replace('>Block<','>Blocksatz<')}`);
  $('leBlatt').classList.add('klar');
  $('lePanel').onclick=x=>{
   const q=x.target.closest('button');if(!q)return;const w=q.closest('[data-w]')?.dataset.w;
   if(w){if(E[w]===q.dataset.x)return;E[w]=q.dataset.x;q.parentNode.querySelectorAll('button').forEach(z=>z.setAttribute('aria-pressed',z===q))}
   if(q.dataset.g){E.gr=Math.min(32,Math.max(12,E.gr+ +q.dataset.g));q.parentNode.querySelector('span').textContent=E.gr}
   merkE();farbe();if(w!=='farbe')neuSetzen();
  };
 }
 function farbe(){const[h,v]=FARBEN[E.farbe];W0.style.setProperty('--lh',h);W0.style.setProperty('--lv',v);W0.style.setProperty('--fund',E.farbe==='Papier'?'#f0c44c':'rgba(255,205,90,.42)');$('leText').style.setProperty('--bf',E.farbe==='Papier'?'none':'brightness(.82)');W0.style.colorScheme=E.farbe==='Papier'?'light':'dark';const t=document.querySelector('meta[name=theme-color]');if(t)t.content=offen()?h:'#07080d'}
 let setzNr=0;
 // Andere Schrift oder Fenstergröße: neu umbrechen und an derselben Textstelle bleiben
 let anker=null;
 async function neuSetzen(){if(!e||!text.length&&!wurzel.firstChild)return;const meins=++setzNr;if(!anker)anker=bereit?ersteStelle(seite):0;bereit=false;await schriftDa();if(meins!==setzNr||!e)return;masse();zaehle();seite=anker?seiteVon(anker):0;F.scrollLeft=seite*M.B;anker=null;bereit=true;anzeigen();merken()}
 function inhalt(art='Kapitel'){
  const z=(b.zeichenL||[]).slice().sort((x,y)=>x.k-y.k||x.o-y.o),da=kapitel(),name=x=>{let n='';for(const t of toc){if(t.k>x.k)break;n=t.t}return n};
  blatt(`<div class="wahl w2" data-w="art">${['Kapitel','Lesezeichen'].map(x=>`<button data-x="${x}" aria-pressed="${x===art}">${x}${x==='Lesezeichen'&&z.length?' '+z.length:''}</button>`).join('')}</div>`+(art==='Kapitel'?toc.length?toc.map((t,i)=>`<button class="zeile${t===da?' hier':''}" data-i="${i}" style="padding-left:${Math.min(3,t.e)*16}px">${esc(t.t)}</button>`).join(''):'<p>Dieses Buch hat kein Inhaltsverzeichnis.</p>':z.length?z.map((x,i)=>`<div class="lz"><button class="zeile" data-z="${i}"><span>${esc(x.t||'Lesezeichen')}</span><small>${esc([name(x),x.am&&new Date(x.am).toLocaleDateString('de',{day:'numeric',month:'long'})].filter(Boolean).join(', '))}</small></button><button class="lzWeg" data-l="${i}" aria-label="Lesezeichen entfernen"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join(''):'<p>Noch keine Lesezeichen. Tippe beim Lesen in die Mitte und dann oben rechts auf das Fähnchen.</p>'),true);
  const h=$('lePanel').querySelector('.hier');if(h)$('lePanel').scrollTop=h.offsetTop-$('lePanel').clientHeight*.35;
  $('lePanel').onclick=x=>{
   const q=x.target.closest('button');if(!q)return;if(q.dataset.x){inhalt(q.dataset.x);return}
   if(q.dataset.l){const w=z[q.dataset.l];b.zeichenL=b.zeichenL.filter(y=>y!==w);K.stelle();anzeigen();inhalt('Lesezeichen');return}
   blattZu();if(q.dataset.i){const t=toc[q.dataset.i];springe(t.k,{a:t.a})}else if(q.dataset.z){const w=z[q.dataset.z];springe(w.k,{o:w.o})}
  };
 }
 // ---------- Suchen im ganzen Buch. Der Text jedes Abschnitts wird einmal gelesen (ohne Bilder und Formatierung) und bleibt, bis das Buch zugeht.
 // t ist klein geschrieben und geglättet, s dasselbe zum Anzeigen, p die Stelle jedes Zeichens im Abschnitt (gezählt wie in texte())
 let suchT=new Map,S={q:'',l:[],an:-1,stelle:null,nr:0};
 const ZEICHEN={'„':'"','“':'"','”':'"','»':'"','«':'"','‚':"'",'‘':"'",'’':"'",'›':"'",'‹':"'",'`':"'",'´':"'",'–':'-','—':'-','‑':'-','‐':'-'},BLOCK=/^(p|div|h[1-6]|li|br|tr|td|blockquote|section|dt|dd|hr)$/i;
 function glatt(teile){
  const t=[],s=[],p=[];
  const rein=(c,o)=>{
   if(/[\u00ad\u200b-\u200d\ufeff]/.test(c))return;
   if(/\s/.test(c)){if(t.length&&t.at(-1)!==' '){t.push(' ');s.push(' ');p.push(o)}return}
   if(/[\u0300-\u036f]/.test(c)&&t.length){const x=(s.at(-1)+c).normalize('NFC');if(x.length===1){s[s.length-1]=x;t[t.length-1]=x.toLowerCase()}return}
   const k=(ZEICHEN[c]||c).toLowerCase();t.push(k.length===1?k:c);s.push(c);p.push(o);
  };
  for(const x of teile)if(x.leer)rein(' ',x.o);else for(let i=0;i<x.d.length;i++)rein(x.d[i],x.o+i);
  return{t:t.join(''),s:s.join(''),p};
 }
 function suchText(i){
  if(!suchT.has(i)){const q=e,x=(async()=>{
   const d=Epub.seite(await q.text(q.spine[i].href)),body=d.getElementsByTagName('body')[0]||d.documentElement;for(const x of[...body.querySelectorAll('script,style,link,meta,iframe,object,embed,form,input,button,audio,video,base,foreignObject')])x.remove();
   const w=d.createTreeWalker(body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),l=[];let o=0,n;while(n=w.nextNode()){if(n.nodeType===1){if(BLOCK.test(n.localName))l.push({leer:1,o})}else{l.push({d:n.data,o});o+=n.length}}
   return glatt(l)})();suchT.set(i,x);x.catch(()=>suchT.delete(i))}
  return suchT.get(i);
 }
 const kapName=(k,o)=>{let n='';for(const t of toc){if(t.k>k)break;n=t.t}return n||K.titel};
 function fundZeile(f,i){
  const{s}=f.x,a=f.i,z=a+f.n;let von=Math.max(0,a-45),bis=Math.min(s.length,z+70);if(von){const q=s.indexOf(' ',von);if(q>=0&&q<a)von=q+1}if(bis<s.length){const q=s.lastIndexOf(' ',bis);if(q>=z)bis=q}
  return`<button class="zeile fund${i===S.an?' hier':''}" data-f="${i}">${von?'… ':''}${esc(s.slice(von,a))}<b>${esc(s.slice(a,z))}</b>${esc(s.slice(z,bis))}${bis<s.length?' …':''}</button>`;
 }
 const MAXFUND=300;
 function funde(laeuft){
  const A=$('leFunde');if(!A)return;const l=S.l;let h='',kap=null,strich=!S.stelle;
  if(S.q.length>1)h+=`<p role="status">${l.length?l.length===1?'1 Treffer':l.length.toLocaleString('de')+' Treffer':laeuft?'Ich suche …':'Nichts gefunden.'}${l.length&&laeuft?', ich suche noch …':''}</p>`;
  l.slice(0,S.max).forEach((f,i)=>{
   if(!strich&&(f.k>S.stelle.k||f.k===S.stelle.k&&f.o>=S.stelle.o)){strich=true;if(i){h+='<div class="stelleHier">Hier liest du gerade</div>';kap=null}}
   if(f.kap!==kap){kap=f.kap;h+=`<div class="gr">${esc(kap)}</div>`}h+=fundZeile(f,i)});
  if(l.length>S.max)h+=`<button class="zeile mehrF" data-mf>Weitere ${Math.min(MAXFUND,l.length-S.max)} zeigen</button>`;
  A.innerHTML=h;
 }
 async function sucheLos(q){
  const wort=glatt([{d:q,o:0}]).t.trim(),meins=++S.nr,buchNr=nr;S.q=wort;S.l=[];S.an=-1;S.max=MAXFUND;S.roh=q;S.stelle=hier();if(wort.length<2){funde();return}
  let zuletzt=0;
  for(let i=0;i<e.spine.length;i++){
   let x;try{x=await suchText(i)}catch(_){continue}if(meins!==S.nr||buchNr!==nr)return;
   for(let a=x.t.indexOf(wort);a>=0;a=x.t.indexOf(wort,a+wort.length))S.l.push({k:i,o:x.p[a],e:x.p[a+wort.length-1]+1,i:a,n:wort.length,x,kap:kapName(i)});
   if(performance.now()-zuletzt>250){funde(true);zuletzt=performance.now();await pause(0);if(meins!==S.nr||buchNr!==nr)return}
  }
  funde();
 }
 // Das gefundene Wort im Text hervorheben, bis man weiterblättert
 const fundWeg=()=>{try{CSS.highlights?.delete('nk-fund')}catch(_){}};
 function markiere(f){
  fundWeg();if(!self.Highlight||!CSS.highlights||k!==f.k||!text.length)return;
  try{const a=knoten(f.o),z=knoten(f.e-1),r=new Range;r.setStart(a.n,f.o-a.ab);r.setEnd(z.n,Math.min(z.n.length,f.e-z.ab));CSS.highlights.set('nk-fund',new Highlight(r))}catch(_){}
 }
 function suchen(){
  blatt(`<form class="leSuch" role="search"><input id="leFrage" type="search" placeholder="Im Buch suchen" aria-label="Im Buch suchen" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(S.roh||'')}"><button type="button" data-zu>Fertig</button></form><div id="leFunde"></div>`,true);
  const q=$('leFrage');let t=0;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{if(q.isConnected&&q.value!==S.roh)sucheLos(q.value)},280)};
  q.form.onsubmit=x=>{x.preventDefault();clearTimeout(t);if(q.value!==S.roh)sucheLos(q.value);q.blur()};
  // Der Fokus muss direkt im Tipp kommen, sonst zeigt das iPhone keine Tastatur. Mit alten Treffern bleibt sie zu, damit man die Liste sieht
  if(S.l.length){funde();const h=$('lePanel').querySelector('.hier');if(h)$('lePanel').scrollTop=h.offsetTop-$('lePanel').clientHeight*.35}else q.focus();
  $('lePanel').onclick=x=>{if(x.target.closest('[data-zu]')){blattZu();return}if(x.target.closest('[data-mf]')){S.max+=MAXFUND;funde();return}const z=x.target.closest('[data-f]');if(!z)return;const f=S.l[S.an=+z.dataset.f];q.blur();blattZu();springe(f.k,{o:f.o}).then(()=>markiere(f))};
 }
 function lesezeichen(){
  const da=zeichenHier();
  if(da.length)b.zeichenL=b.zeichenL.filter(z=>!da.includes(z));
  else{const o=ersteStelle(seite);let t='';if(text.length){const x=knoten(o);let i=text.indexOf(x);t=x.n.data.slice(o-x.ab);while(t.length<140&&++i<text.length)t+=(/^\s|\s$/.test(text[i].n.data)||t.endsWith(' ')?'':'')+text[i].n.data}(b.zeichenL=b.zeichenL||[]).push({k,o,t:t.replace(/\s+/g,' ').trim().slice(0,110),am:Date.now()})}
  K.stelle();anzeigen();
 }
 $('leZu').onclick=()=>zu();$('leInhalt').onclick=$('leLinks').onclick=$('leWo').onclick=()=>inhalt();$('leLupe').onclick=$('leLupe2').onclick=suchen;$('leAa').onclick=aussehen;$('leMerk').onclick=lesezeichen;
 $('leZurueck').onclick=()=>{fundWeg();const z=zurueck.pop();if(!zurueck.length||!leisten())$('leZurueck').hidden=true;if(z)gehe(z.k,{o:z.o})};
 $('leRegler').oninput=()=>{zieht=true;const p=$('leRegler').value/1000,x=beiAnteil(p);$('leRegler').style.setProperty('--w',p*100+'%');$('leProzent').textContent=Math.round(p*100)+' %';let n='';for(const t of toc){if(t.k>x.i)break;n=t.t}$('leWo').textContent=n||K.titel};
 $('leRegler').onchange=()=>{zieht=false;const x=beiAnteil($('leRegler').value/1000);springe(x.i,{f:x.f})};
 addEventListener('keydown',x=>{
  if(offen()&&(x.ctrlKey||x.metaKey)&&!x.altKey&&x.key.toLowerCase()==='f'){x.preventDefault();x.stopImmediatePropagation();if(e){suchen();$('leFrage').select()}return}
  if(!offen()||x.ctrlKey||x.metaKey||x.altKey)return;if(x.key==='Escape'){x.stopImmediatePropagation();if(panel())blattZu();else if(leisten())zeigeLeisten(false);else zu();return}
  if(panel()||x.target===$('leRegler'))return;const d={ArrowRight:1,PageDown:1,' ':1,ArrowLeft:-1,PageUp:-1}[x.key];if(d&&!(x.key===' '&&x.target.closest?.('button'))){x.preventDefault();x.stopImmediatePropagation();blaettere(x.shiftKey&&x.key===' '?-1:d)}
 },true);
 let groT=0;new ResizeObserver(()=>{if(!offen()||!e||!M.B)return;if(F.clientWidth===M.B&&F.clientHeight===M.H)return;if(!anker&&bereit)anker=ersteStelle(seite);bereit=false;clearTimeout(groT);groT=setTimeout(neuSetzen,160)}).observe(F);

 // ---------- Öffnen und Schließen
 const wachBleiben=async()=>{try{if(offen()&&!document.hidden&&navigator.wakeLock&&!wach){wach=await navigator.wakeLock.request('screen');wach.onrelease=()=>wach=null}}catch(_){}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(b&&merkT&&bereit)K.stelle()}else wachBleiben()});
 async function zeige(buch,epub,was){
  aufraeumen();nr++;b=buch;e=epub;K=was;sprache='';faktor=b.faktor||1;
  let s=0;summe=e.spine.map(x=>{const a=s;s+=x.gr;return a});gesamt=s||1;
  $('leTitel').textContent=K.titel;$('leAutor').textContent=K.autor;W0.hidden=false;document.body.classList.add('zu');farbe();zeigeLeisten(false);$('leZurueck').hidden=true;$('leLinks').textContent='';$('leRechts').textContent='';
  toc=await e.inhalt();wachBleiben();if(!b.faktor)try{await vormessen()}catch(x){if(x.name==='Abbruch')return}
  const start=Math.max(0,Math.min(e.spine.length-1,b.k||0));
  await zeigeAbschnitt(start,{o:b.o||0,...(b.s&&b.k===start?b.s:{})},0);
  const tipp=localStorage.getItem('kino_leser_tipp');if(tipp!=='2'){try{localStorage.setItem('kino_leser_tipp','2')}catch(_){}K.melde(tipp?'Nach unten wischen schließt das Buch.':'Rechts tippen blättert vor, links zurück. In der Mitte findest du Schrift und Inhalt. Nach unten wischen schließt das Buch.',1)}
 }
 function aufraeumen(){ladeNr++;bereit=false;k=seite=0;seiten=1;clearTimeout(merkT);for(const u of bilder.values())if(u)URL.revokeObjectURL(u);bilder=new Map;fertig=new Map;stile=new Map;wurzel.replaceChildren();text=[];toc=[];zurueck=[];anker=null;fundWeg();suchT=new Map;S={q:'',l:[],an:-1,stelle:null,nr:S.nr+1};blattZu()}
 function zu(){
  if(!offen())return;if(bereit&&b){const o=ersteStelle(seite);if(b.k!==k||b.o!==o){b.k=k;b.o=o;b.p=Math.max(.0001,anteil());b.s={s:seite,m:mass()};b.zuletzt=Date.now()}K.stelle()}
  const f=K.zu;nr++;aufraeumen();b=e=null;g=null;W0.hidden=true;W0.style.transition=W0.style.transform='';W0.classList.remove('zieht');farbe();document.body.classList.remove('zu');wach?.release?.().catch(()=>{});wach=null;f?.();
 }
 return{zeige,zu,offen,buch:()=>b,// für die Tests
  lage:()=>({k,seite,seiten,bereit,laenge,faktor,p:b?anteil():0,o:b&&bereit?ersteStelle(seite):0}),blaettere,springe};
})();
