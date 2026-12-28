// Begleitheft: zeigt ein PDF im Nachtkino selbst, auch ohne Internet. pdf.js (Mozilla) wird erst beim ersten Öffnen geladen.
// Gezeichnet werden nur die Seiten in der Nähe, damit auch dicke Hefte mit vielen Bildern auf dem Handy laufen.
const Heft=(()=>{
 const $=i=>document.getElementById(i),TEILE=['pdf/pdf.js','pdf/worker.js'];
 let doc=null,seiten=[],auge=null,zoom=1,kennung='',nachher=null,nr=0,rT=0;
 const rolle=$('heftRolle'),offen=()=>!$('heft').hidden;
 // Damit das Heft offline aufgeht, die Bibliothek schon beim Laden eines Buchs mit Heft in den App-Speicher legen
 async function bereit(){try{const c=await caches.open('nachtkino-app');for(const t of TEILE){const u=new URL(t,location.href).href;if(!await c.match(u))await c.add(u)}}catch(_){}}
 const breite=()=>Math.min(rolle.clientWidth,900);
 const lage=()=>{for(const s of seiten){s.el.style.width=breite()*zoom+'px'}};
 async function male(s){
  if(!s.nah||!offen())return;
  const b=breite()*zoom;let f=b/s.b*Math.min(devicePixelRatio||1,3);f=Math.min(f,Math.sqrt(9e6/(s.b*s.h)));
  if(s.f&&Math.abs(s.f-f)<.01)return;
  s.auftrag?.cancel();const meins=s.auftragNr=(s.auftragNr||0)+1;
  try{
   const p=await doc.getPage(s.nr),v=p.getViewport({scale:f}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
   if(meins!==s.auftragNr||!s.nah)return;
   s.auftrag=p.render({canvasContext:c.getContext('2d'),viewport:v});await s.auftrag.promise;
   if(meins!==s.auftragNr||!s.nah){c.width=0;return}
   leere(s);s.el.append(c);s.f=f;
  }catch(e){if(e.name!=='RenderingCancelledException')console.warn('Heft Seite',s.nr,e)}
 }
 // iOS gibt den Speicher einer Zeichenfläche erst frei, wenn sie die Größe 0 hat
 const leere=s=>{const c=s.el.querySelector('canvas');if(c){c.width=c.height=0;c.remove()}s.f=0};
 const seite=()=>{const m=rolle.scrollTop+rolle.clientHeight*.4;let n=1;for(const s of seiten)if(s.el.offsetTop<=m)n=s.nr;return n};
 const zahl=()=>{const n=seiten.length?seite():0;$('heftSeite').textContent=n?n+' / '+seiten.length:'';if(n&&kennung)try{localStorage.setItem('kino_heft_'+kennung,n)}catch(_){}};
 // Vergrößern um den Punkt x/y im Fenster
 function setze(z,x=rolle.clientWidth/2,y=rolle.clientHeight/2,fertig=true){
  z=Math.max(1,Math.min(5,z));const r=z/zoom,l=(rolle.scrollLeft+x)*r-x,t=(rolle.scrollTop+y)*r-y;
  zoom=z;lage();rolle.scrollLeft=l;rolle.scrollTop=t;$('heftKlein').disabled=zoom<=1;$('heftGross').disabled=zoom>=5;
  if(fertig){clearTimeout(rT);rT=setTimeout(()=>seiten.forEach(male),120)}
 }
 async function zeige(daten,titel,id,zu){
  const meins=++nr;schluss();nachher=zu;kennung=id;zoom=1;
  $('heftTitel').textContent=titel;$('heft').hidden=false;document.body.classList.add('zu');$('heftKlein').disabled=true;$('heftGross').disabled=false;
  rolle.innerHTML='<p class="heftText">Wird geöffnet …</p>';$('heftZu').focus({preventScroll:true});
  try{
   const L=await import(new URL('pdf/pdf.js',location.href).href);L.GlobalWorkerOptions.workerSrc=new URL('pdf/worker.js',location.href).href;
   const d=await L.getDocument({data:daten,isEvalSupported:false,enableXfa:false}).promise;if(meins!==nr){d.destroy();return}
   doc=d;const l=[];for(let i=1;i<=d.numPages;i++){const v=(await d.getPage(i)).getViewport({scale:1});if(meins!==nr)return;l.push({nr:i,b:v.width,h:v.height})}
   rolle.innerHTML='';seiten=l.map(s=>{const el=document.createElement('div');el.className='heftBlatt';el.style.aspectRatio=s.b+'/'+s.h;el.setAttribute('role','img');el.setAttribute('aria-label','Seite '+s.nr);rolle.append(el);return{...s,el}});
   lage();const n=+(localStorage.getItem('kino_heft_'+id)||1);if(n>1&&seiten[n-1])rolle.scrollTop=seiten[n-1].el.offsetTop-8;
   auge=new IntersectionObserver(a=>{for(const e of a){const s=seiten.find(s=>s.el===e.target);if(!s)continue;s.nah=e.isIntersecting;if(s.nah)male(s);else{s.auftrag?.cancel();leere(s)}}},{root:rolle,rootMargin:'80% 0px'});
   seiten.forEach(s=>auge.observe(s.el));zahl();
  }catch(e){if(meins!==nr)return;console.warn('Heft',e);rolle.innerHTML='<p class="heftText">'+(e.name==='PasswordException'?'Dieses PDF ist mit einem Passwort geschützt.':'Dieses PDF lässt sich hier nicht öffnen.')+'</p>'}
 }
 function schluss(){auge?.disconnect();auge=null;for(const s of seiten){s.nah=false;s.auftrag?.cancel();leere(s)}seiten=[];doc?.destroy();doc=null;rolle.innerHTML='';$('heftSeite').textContent=''}
 function zu(){if(!offen())return;nr++;zahl();schluss();$('heft').hidden=true;nachher?.()}
 $('heftZu').onclick=zu;$('heftGross').onclick=()=>setze(zoom*1.5);$('heftKlein').onclick=()=>setze(zoom/1.5);
 rolle.addEventListener('scroll',()=>{if(seiten.length)zahl()},{passive:true});
 addEventListener('resize',()=>{if(offen()&&seiten.length){const n=seite();lage();rolle.scrollTop=seiten[n-1].el.offsetTop-8;clearTimeout(rT);rT=setTimeout(()=>seiten.forEach(male),150)}});
 // Zwei Finger vergrößern nur das Heft, nicht die ganze App
 let griff=null;const ab=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 rolle.addEventListener('touchstart',e=>{if(e.touches.length===2)griff={a:ab(e.touches),z:zoom}},{passive:true});
 rolle.addEventListener('touchmove',e=>{if(!griff||e.touches.length!==2)return;e.preventDefault();const r=rolle.getBoundingClientRect(),t=e.touches;setze(griff.z*ab(t)/griff.a,(t[0].clientX+t[1].clientX)/2-r.left,(t[0].clientY+t[1].clientY)/2-r.top,false)},{passive:false});
 for(const n of['touchend','touchcancel'])rolle.addEventListener(n,e=>{if(griff&&e.touches.length<2){griff=null;setze(zoom)}});
 $('heft').addEventListener('gesturestart',e=>e.preventDefault());
 return{zeige,zu,offen,bereit};
})();
