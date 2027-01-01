// Jahreszeiten: Schnee im Winter, Kirschblüten im Frühling, Glühwürmchen im Sommer, Blätter im Herbst, Netze und Spinne an Halloween.
// Solange nichts bewegt wird, bleibt alles liegen (oder setzt sich). Beim Tippen oder Scrollen fliegt es davon.
// Über Videos im großen Player ist nie etwas zu sehen. Welche Jahreszeit gilt, steht in sprueche.js (jahreszeit()).
{
const $=i=>document.getElementById(i);
{
 const c=$('schnee'),x=c.getContext('2d'),S=$('spieler'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
 let B=0,H=0,D=1,flocken=[],klumpen=[],ruhe=performance.now(),letzte=0,flaechen=[],gemessen=0,laeuft=false,art='winter',spuk=false;
 const z=(a,b)=>a+Math.random()*(b-a);
 const TAU=6.2832,wahl=l=>l[Math.floor(Math.random()*l.length)];
 const flocke=neu=>{if(art==='fruehling'||art==='herbst'){const h=art==='herbst';return{x:z(-60,B+20),y:neu?z(-H,H):z(-60,-15),r:h?z(8,15):z(4.5,8.5),v:h?z(34,62):z(20,40),w:z(0,TAU),s:z(.7,1.5),a:1,b:wahl(TEILE[art]),d:z(0,TAU),k:z(-1.4,1.4)}}const t=Math.random();return{x:z(-20,B+20),y:neu?z(-H,H):z(-40,-5),r:.5+t*t*1.15,v:16+t*38,w:z(0,6.3),s:z(.4,1.2),a:.35+t*.5}};
 // Blütenblätter und Blätter werden einmal gezeichnet und dann nur noch gedreht
 const male=(n,f)=>{const e=document.createElement('canvas');e.width=e.height=n;const y=e.getContext('2d');y.translate(n/2,n/2);y.scale(n/2,n/2);f(y);return e};
 const bluete=(hell,dunkel)=>male(64,y=>{const v=y.createLinearGradient(0,-.9,0,.9);v.addColorStop(0,hell);v.addColorStop(1,dunkel);y.fillStyle=v;y.beginPath();y.moveTo(0,.92);y.bezierCurveTo(-.85,.4,-.72,-.62,-.2,-.86);y.quadraticCurveTo(-.06,-.78,0,-.6);y.quadraticCurveTo(.06,-.78,.2,-.86);y.bezierCurveTo(.72,-.62,.85,.4,0,.92);y.fill();y.strokeStyle='rgba(190,70,120,.35)';y.lineWidth=.05;y.beginPath();y.moveTo(0,.8);y.lineTo(0,-.2);y.stroke()});
 const adern=(y,l)=>{y.strokeStyle='rgba(50,18,6,.45)';y.lineWidth=.06;y.lineCap='round';y.beginPath();y.moveTo(0,.98);y.lineTo(0,-.62);for(const [a,b,c]of l){y.moveTo(0,a);y.lineTo(-b,c);y.moveTo(0,a);y.lineTo(b,c)}y.stroke()};
 const farbe=(y,a,b)=>{const v=y.createLinearGradient(-.6,-.8,.6,.8);v.addColorStop(0,a);v.addColorStop(1,b);y.fillStyle=v};
 const buche=(a,b)=>male(96,y=>{farbe(y,a,b);y.beginPath();y.moveTo(0,.8);y.bezierCurveTo(-.78,.42,-.66,-.5,0,-.96);y.bezierCurveTo(.66,-.5,.78,.42,0,.8);y.fill();adern(y,[[.45,.4,.16],[.12,.44,-.18],[-.2,.32,-.48]])});
 const ahorn=(a,b)=>male(96,y=>{farbe(y,a,b);const h=[[0,-.98],[.15,-.6],[.38,-.72],[.34,-.36],[.92,-.42],[.72,-.12],[.86,.06],[.46,.22],[.52,.46],[.08,.42]];y.beginPath();y.moveTo(...h[0]);h.slice(1).forEach(q=>y.lineTo(...q));[...h].reverse().forEach(([q,s])=>y.lineTo(-q,s));y.closePath();y.lineJoin='round';y.fill();adern(y,[[.36,.62,-.26],[.36,.36,.3]])});
 const eiche=(a,b)=>male(96,y=>{farbe(y,a,b);y.beginPath();y.moveTo(0,.84);const l=[[.3,.62],[.14,.42],[.52,.24],[.24,.02],[.56,-.2],[.24,-.4],[.4,-.68],[0,-.96]];let q=[0,.84];for(const s of l){y.quadraticCurveTo(s[0]+.1,(q[1]+s[1])/2,s[0],s[1]);q=s}for(const s of l.slice(0,-1).reverse().concat([[0,.84]])){y.quadraticCurveTo(-s[0]-.1,(q[1]+s[1])/2,-s[0],s[1]);q=s}y.fill();adern(y,[[.4,.3,.2],[0,.34,-.22]])});
 const TEILE={fruehling:[bluete('#ffe6ef','#f7a8c4'),bluete('#fff3f7','#f9bdd2'),bluete('#ffd3e2','#ee8fb2')],herbst:[ahorn('#f08a3c','#b8371d'),ahorn('#f3b545','#d06a1e'),buche('#e9a23a','#a85a1c'),buche('#c9552b','#7c2c1a'),eiche('#c98a3e','#7a4a22'),eiche('#dd7430','#8f3a18')]};
 const licht=male(96,y=>{const v=y.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,'rgba(250,255,190,1)');v.addColorStop(.12,'rgba(225,255,120,.9)');v.addColorStop(.38,'rgba(170,230,60,.28)');v.addColorStop(1,'rgba(140,210,40,0)');y.fillStyle=v;y.fillRect(-1,-1,2,2)});
 const setze=(b,X,Y,r,w,k=1)=>{x.save();x.translate(X,Y);x.rotate(w);x.scale(k,1);x.drawImage(b,-r,-r,2*r,2*r);x.restore()};
 // Fester Zufall: Jedes liegende Teil behält Platz und Drehung
 const fest=(n,i,s)=>{const v=Math.sin(n*127.1+i*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
 // Wie deckend etwas an der Stelle X ist: am weichen Rand der Filterzeile weniger, außerhalb gar nicht
 const deckt=(s,X)=>!s?1:X<s.a||X>s.e?0:Math.min(1,s.l?(X-s.a)/s.l:1,s.r?(s.e-X)/s.r:1);
 function punkt(f,u,hoch){if(f.r){const w=(u-.5)*1.9;return[f.kx+Math.sin(w)*(f.r+hoch),f.ky-Math.cos(w)*(f.r+hoch),w]}const X=f.x+f.b*(.03+u*.94),e=Math.min(X-f.x,f.x+f.b-X);return[X,f.y+(e<f.rund?(f.rund-e)*.35:0)-hoch,0]}
 function liegend(f,n,g,tu){
  const h=art==='herbst',m=h?9.5:5.6,l=f.r?f.r*1.9:f.b,zahl=Math.round(l/(m*(f.boden?.55:h?1:.95))*(f.h>14?1.7:1));
  for(let i=0;i<zahl;i++){
   const da=fest(n,i,1),v=(g-da*.92)/.08;if(v<=0)continue;
   const r=m*(.75+fest(n,i,2)*.6)*(f.h<9?.72:1),u=f.r?.5+(fest(n,i,3)+fest(n,i,4)-1)*.5:fest(n,i,3),lage=fest(n,i,5)*f.h*.62*da+r*.12,[X,Y,w]=punkt(f,u,lage),dk=deckt(f.saum,X);if(!dk)continue;
   tu(TEILE[art][Math.floor(fest(n,i,6)*TEILE[art].length)],X,Y,r,w+(fest(n,i,7)-.5)*(h?2.6:3.4)+(fest(n,i,8)>.5?1.4:-1.4),Math.min(1,v)*dk);
  }
 }
 let kaefer=[],strich=null,naechsterStrich=0,tier=null,naechstesTier=0;
 function gluehen(t,dt){
  const s=(t-ruhe)/1000;x.globalCompositeOperation='lighter';
  for(const k of kaefer){
   if(!k.ziel&&s>2.5+k.i*.45&&flaechen.length){const mond=flaechen.findIndex(f=>f.r),f=mond>=0&&Math.random()<.38?mond:Math.floor(Math.random()*flaechen.length);k.ziel={f,u:z(.06,.94)}}
   if(k.ziel&&!flaechen[k.ziel.f])k.ziel=null;
   let sitzt=false;
   if(k.ziel){const [X,Y]=punkt(flaechen[k.ziel.f],k.ziel.u,2.5),dx=X-k.x,dy=Y-k.y,d=Math.hypot(dx,dy);if(d<5||ruhig.matches){k.x=X;k.y=Y;k.vx=k.vy=0;sitzt=true}else{const v=Math.min(95,26+d*.7);k.vx+=(dx/d*v+Math.sin(t/300+k.n)*22-k.vx)*dt*2.6;k.vy+=(dy/d*v+Math.cos(t/260+k.n)*22-k.vy)*dt*2.6}}
   else{const w=Math.sin(t/2600+k.n)*3+Math.sin(t/900+k.n*2)*1.6;k.vx+=(Math.cos(w)*24-k.vx)*dt*1.3;k.vy+=(Math.sin(w)*18-k.vy)*dt*1.3}
   k.x+=k.vx*dt;k.y+=k.vy*dt;if(!k.ziel){if(k.x<-20)k.x=B+18;if(k.x>B+20)k.x=-18;if(k.y<-20)k.y=H+18;if(k.y>H+20)k.y=-18}
   k.p+=dt*k.q*(sitzt?.8:1.25);const a=.22+.78*Math.pow(Math.max(0,.5+.5*Math.sin(k.p)),1.6),r=(sitzt?15:13)*(.75+a*.45);
   x.globalAlpha=a;x.drawImage(licht,k.x-r,k.y-r,2*r,2*r);
   // Heller Kern mit dunklem Rand, damit sie auch auf hellen Covern zu sehen sind
   x.globalCompositeOperation='source-over';x.globalAlpha=.25+.3*a;x.fillStyle='#2c3a10';x.beginPath();x.arc(k.x,k.y,3.1,0,TAU);x.fill();x.globalAlpha=.35+.65*a;x.fillStyle='#f4ffb0';x.beginPath();x.arc(k.x,k.y,1.9,0,TAU);x.fill();x.globalCompositeOperation='lighter';
  }
  // Sternschnuppen, um die Perseiden herum öfter
  if(!strich&&t>naechsterStrich&&!ruhig.matches){const n=Math.random()<.5?1:-1;strich={x:n>0?z(-20,B*.5):z(B*.5,B+20),y:z(10,H*.3),n,l:0};const d=new Date();naechsterStrich=t+(d.getMonth()===7&&d.getDate()>7&&d.getDate()<17?z(6e3,14e3):z(22e3,5e4))}
  if(strich){const k=strich;k.l+=dt/.85;const X=k.x+k.n*k.l*B*.62,Y=k.y+k.l*H*.17,a=Math.sin(Math.min(1,k.l)*3.14),v=x.createLinearGradient(X,Y,X-k.n*92,Y-26);v.addColorStop(0,'rgba(255,253,235,'+a+')');v.addColorStop(1,'rgba(200,215,255,0)');x.globalAlpha=1;x.strokeStyle=v;x.lineWidth=2.2;x.lineCap='round';x.beginPath();x.moveTo(X,Y);x.lineTo(X-k.n*92,Y-26);x.stroke();if(k.l>=1)strich=null}
  x.globalCompositeOperation='source-over';x.globalAlpha=1;
 }
 // ---------- Halloween: Netze wachsen bei Ruhe, reißen beim Tippen, und eine Spinne seilt sich ab
 let riss=null,spinne=null;
 function netz(X,Y,R,von,bis,g,n,a){
  const S=6,ende=[];x.strokeStyle='rgba(220,226,246,'+a+')';x.lineWidth=R>60?.9:.7;x.lineCap='round';
  for(let i=0;i<=S;i++){const w=von+(bis-von)*i/S+(fest(n,i,11)-.5)*.1*(i&&i<S?1:0),l=R*(.82+.3*fest(n,i,12)),v=Math.min(1,Math.max(0,g*3.2-i*.22));ende.push([Math.cos(w),Math.sin(w),l]);if(v>0){x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(w)*l*v,Y+Math.sin(w)*l*v);x.stroke()}}
  const ringe=R>60?7:4;
  for(let k=1;k<=ringe;k++)for(let i=0;i<S;i++){
   const v=(g-.3-(k-1)*.08-i*.011)*14;if(v<=0)continue;
   const [a1,b1,l1]=ende[i],[a2,b2,l2]=ende[i+1],q=k/(ringe+.4),x1=X+a1*l1*q,y1=Y+b1*l1*q,x2=X+a2*l2*q,y2=Y+b2*l2*q,mx=(x1+x2)/2,my=(y1+y2)/2,s=.17+.05*fest(n,k*9+i,13);
   x.globalAlpha=Math.min(1,v);x.beginPath();x.moveTo(x1,y1);x.quadraticCurveTo(mx+(X-mx)*s,my+(Y-my)*s,x2,y2);x.stroke();
  }
  x.globalAlpha=1;
 }
 function netze(g,a){
  const p=Math.PI,R=Math.min(170,B*.4);netz(B+2,-2,R,p*.5,p,g,1,a*.62);netz(-2,H+2,R*.72,-p*.5,0,g*.94,2,a*.5);
  flaechen.forEach((f,n)=>{if(f.r||f.boden)return;if(f.h===8)netz(f.x,f.y,30,0,p*.5,g*(.8+.2*fest(n,0,14)),n+5,a*.85);else if(f.h===15)netz(f.x,f.y,Math.min(92,f.b*.3),0,p*.5,g,n+5,a*.8)});
 }
 function krabbeln(t,dt){
  const s=(t-ruhe)/1000;
  if(!spinne)spinne={l:-40,ziel:H*.3,w:0,bis:0,p:0};
  const k=spinne;
  if(s<2.5)k.ziel=-40;else if(k.ziel<0||t>k.bis){k.ziel=z(H*.17,H*.5);k.bis=t+z(4500,9000)}
  if(ruhig.matches)k.l=H*.3;
  const weg=k.ziel-k.l,v=k.ziel<0?-Math.min(900,k.l*4+260):Math.sign(weg)*Math.min(70,Math.abs(weg)*1.4),alt=k.l;k.l=Math.abs(weg)<1.5&&k.ziel>0?k.l:k.l+v*dt;
  if(k.l<-39){k.l=-40;return}
  const geht=Math.abs(k.l-alt)>.12;k.p+=dt*(geht?(k.ziel<0?34:13):1.6);
  const X0=B-Math.min(62,B*.15),aus=Math.sin(t/1500)*.045,X=X0+Math.sin(aus)*k.l,Y=k.l,r=9;
  x.strokeStyle='rgba(222,228,248,.6)';x.lineWidth=.8;x.beginPath();x.moveTo(X0,-2);x.lineTo(X,Y-r);x.stroke();
  x.save();x.translate(X,Y);x.rotate(-aus*2);x.strokeStyle='#8d93c4';x.lineWidth=1.5;x.lineCap='round';x.lineJoin='round';
  for(const m of[-1,1])for(let i=0;i<4;i++){const b=Math.sin(k.p+i*1.7+(m>0?1.2:0))*(geht?2.6:.9),h=[-9,-4,2,7][i],e=[-15,-6,8,17][i];x.beginPath();x.moveTo(m*3,-1+i*1.6);x.lineTo(m*(11+(i%3?1.500:0)),h+b);x.lineTo(m*(17-(i===0||i===3?4:0)),e+b*1.5);x.stroke()}
  x.fillStyle='#434869';x.strokeStyle='#9aa0cf';x.lineWidth=.9;
  x.beginPath();x.ellipse(0,-2.5,7.4,8.6,0,0,TAU);x.fill();x.stroke();x.beginPath();x.arc(0,7.4,4.9,0,TAU);x.fill();x.stroke();
  x.strokeStyle='#f3e7b8';x.lineWidth=1.1;x.beginPath();x.moveTo(0,-7);x.lineTo(0,1);x.moveTo(-2.4,-4.300);x.lineTo(2.400,-4.300);x.stroke();
  const zu=Math.sin(t/900)>.985;x.fillStyle='#fff6cf';for(const m of[-1,1]){x.beginPath();x.ellipse(m*1.9,8.5,1.5,zu?.25:1.6,0,0,TAU);x.fill()}
  if(!zu){x.fillStyle='#14162a';for(const m of[-1,1]){x.beginPath();x.arc(m*1.9,8.9,.7,0,TAU);x.fill()}}
  x.restore();
 }
 function halloween(t,dt,g){
  if(riss){const s=(t-riss.t)/1000;if(s>.55)riss=null;else{x.save();x.translate(0,s*s*150);netze(riss.g,1-s/.55);x.restore()}}
  if(g>.02)netze(Math.min(1,g*1.25),1);
  krabbeln(t,dt);
 }
 // An Halloween oft und beim Ansehen des Herbstes ab und zu fliegt eine Fledermaus vorbei
 function fledermaus(t,dt){
  const heute=spuk;
  if(!tier&&t>naechstesTier&&!ruhig.matches&&(heute||jahreszeitGewaehlt())){const n=Math.random()<.5?1:-1;tier={n,l:0,y:z(H*.12,H*.4),s:z(20,28)};naechstesTier=t+(heute?z(14e3,3e4):z(4e4,8e4))}
  if(!tier)return;const k=tier;k.l+=dt/5.2;if(k.l>1){tier=null;return}
  const X=k.n>0?-50+k.l*(B+100):B+50-k.l*(B+100),Y=k.y+Math.sin(k.l*9)*34,f=Math.sin(t/62);
  x.save();x.translate(X,Y);x.rotate(Math.cos(k.l*9)*.22*k.n);x.scale(k.s,k.s);x.fillStyle='#545a86';x.strokeStyle='#8d93c4';x.lineWidth=.04;x.lineJoin='round';
  for(const m of[-1,1]){x.beginPath();x.moveTo(m*.1,-.12);x.quadraticCurveTo(m*.6,-.5-f*.45,m*1.3,-.2-f*.75);x.quadraticCurveTo(m*1.12,.08-f*.4,m*1.02,.26-f*.36);x.quadraticCurveTo(m*.82,.02-f*.16,m*.64,.32-f*.18);x.quadraticCurveTo(m*.42,.08,m*.1,.3);x.closePath();x.fill();x.stroke()}
  x.beginPath();x.ellipse(0,.06,.17,.32,0,0,TAU);x.fill();x.beginPath();x.moveTo(-.18,-.2);x.lineTo(-.15,-.56);x.lineTo(-.02,-.36);x.lineTo(.02,-.36);x.lineTo(.15,-.56);x.lineTo(.18,-.2);x.closePath();x.fill();
  x.fillStyle='#f3e7b8';for(const m of[-1,1]){x.beginPath();x.arc(m*.075,-.2,.035,0,TAU);x.fill()}x.restore();
 }
 function groesse(){
  // Maß ist die Fläche selbst, nicht innerHeight: Das ist auf dem iPhone beim Öffnen als App zuerst um die Kamerainsel zu klein (844 statt 912) und stimmt erst später, oft erst nach ein paar Tippern
  B=c.clientWidth||innerWidth;H=c.clientHeight||innerHeight;D=Math.min(2,devicePixelRatio||1);c.width=B*D;c.height=H*D;
  flocken=Array.from({length:{winter:Math.min(170,Math.round(B*H/4000)),fruehling:Math.min(48,Math.round(B*H/12500)),herbst:Math.min(30,Math.round(B*H/21000)),sommer:0}[art]},()=>flocke(true));gemessen=0;klumpen=[];
  kaefer=art==='sommer'?Array.from({length:Math.min(34,Math.max(18,Math.round(B*H/17000)))},(_,i)=>({x:z(0,B),y:z(0,H),vx:0,vy:0,p:z(0,TAU),q:z(.9,1.9),n:z(0,99),i,ziel:null})):[];strich=null;naechsterStrich=performance.now()+3500;tier=null;naechstesTier=performance.now()+4000;
 }
 const gross=()=>!S.hidden&&!S.classList.contains('klein'),film=()=>gross()&&$('nurTon').hidden;
 // Worauf Schnee liegen bleibt: Kanten mit Lage und größter Höhe
 function messen(){
  const f=[],kante=(e,h,rund=8,t={10:34,7:15,8:24,12:44}[h]||20)=>{if(!e||e.offsetParent===null&&getComputedStyle(e).position!=='fixed')return;const r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<H+30)f.push({x:r.left,b:r.width,y:r.top,h,rund:Math.min(rund,r.width/2),t})},
  kreis=(e,h,k=1,t=.5)=>{if(!e)return;const r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<H)f.push({kx:r.left+r.width/2,ky:r.top+r.height/2,r:r.width/2*k,h,t:r.width/2*k*t})};
  if(gross()){
   const b=$('tonBild');
   if(b.hidden)kreis($('nurTon').querySelector('svg'),17,.92);
   else{const r=b.getBoundingClientRect(),v=b.naturalWidth/b.naturalHeight||1,w=Math.min(r.width,r.height*v),h=w/v;f.push({x:r.left+(r.width-w)/2,b:w,y:r.top+(r.height-h)/2,h:15,rund:4,t:46})}
   kreis($('bPlay'),11);
  }else{
   // Auf den Knöpfen oben bleibt der Tiefschnee flach, sonst verschwinden Spruch und Uhr dahinter
   document.querySelectorAll('#reiter button,#sucheZeile label').forEach(e=>kante(e,7,17,5));kreis($('bLupe').hidden?null:$('bLupe'),6,1,.2);kreis($('bPlus'),6,1,.2);
   // Läuft die Filterzeile am Rand weich aus (saum in kino.js), tut es der Schnee auf ihren Knöpfen auch
   const F=$('filter'),R=F.getBoundingClientRect(),px=k=>parseFloat(F.style.getPropertyValue(k))||0,rand=F.classList.contains('saum')?{a:R.left,e:R.right,l:px('--sl'),r:px('--sr')}:null;
   for(const e of document.querySelectorAll('#filter .chip,#plWahl')){const n=f.length;kante(e,6,18,6);if(rand&&f.length>n&&F.contains(e))f[n].saum=rand}
   document.querySelectorAll('#regal .bild:not(.stapel),#regal .stapel>span').forEach(e=>kante(e,8,6));
   if(!S.hidden){
    // Was hinter dem kleinen Player liegt, bekommt keinen Schnee
    const m=S.getBoundingClientRect();for(let i=f.length;i--;)if((f[i].r?f[i].ky-f[i].r:f[i].y)>m.top-10)f.splice(i,1);
    kante(S,12,14);
   }
  }
  f.push({x:-10,b:B+20,y:H+2,h:gross()||S.hidden?24:9,rund:1,boden:true,t:gross()||S.hidden?H*.2:18});
  flaechen=f;
 }
 // Sanfte Buckel, für jede Kante anders, aber immer gleich, damit nichts zappelt
 const buckel=(u,n)=>.72+.16*Math.sin(u*.055+n*2.1)+.12*Math.sin(u*.13+n*4.7);
 // Tiefschnee: große, weiche Hügel, die nach einer halben Minute Ruhe anfangen zu wachsen
 const berg=(u,n)=>.66+.24*Math.sin(u*.019+n*2.3+.6)+.1*Math.sin(u*.047+n*1.1),weich=v=>v*v*(3-2*v);
 function hoehe(f,u,n,g,T){
  const rand=Math.min(u,f.b-u),e=Math.max(0,Math.min(1,rand/(f.rund+5))),eT=f.boden?1:weich(Math.max(0,Math.min(1,rand/(f.rund+4+T*f.t*.8))));
  return f.h*g*Math.sqrt(e)*buckel(f.x+u,n)+f.t*T*eT*berg(f.x+u,n);
 }
 function decke(f,n,g,T){
  const p=[];
  if(f.r){
   for(let i=0;i<=40;i++){const w=(-1+i/20)*(1.02+T*.12),q=Math.max(0,Math.cos(w*(1.54-T*.17))),h=f.h*g*Math.pow(q,.75)*buckel(i*6,n)+f.t*T*Math.pow(q,1.15)*berg(i*7,n),R=f.r+h;p.push([f.kx+Math.sin(w)*R,f.ky-Math.cos(w)*R])}
   x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));
   for(let i=40;i>=0;i--){const w=(-1+i/20)*(1.02+T*.12),R=f.r-((2+1.6*Math.sin(i*.8+n))*g+T*f.r*(.27+.05*Math.sin(i*.45+n)))*Math.max(0,Math.cos(w*(1.54-T*.17)));x.lineTo(f.kx+Math.sin(w)*R,f.ky-Math.cos(w)*R)}
   x.closePath();return[f.ky-f.r-f.h-f.t*T,f.ky-f.r*(.55-T*.2)];
  }
  const s=Math.max(3,f.b/90),bogen=u=>{const d=Math.min(u,f.b-u);return d<f.rund?Math.min(f.rund*.6,f.rund-Math.sqrt(Math.max(0,f.rund**2-(f.rund-d)**2))):0};
  for(let u=0;u<=f.b+.1;u+=s)p.push([f.x+u,f.y+bogen(u)-hoehe(f,u,n,g,T)]);
  x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));
  for(let i=p.length-1;i>=0;i--){const u=p[i][0]-f.x;x.lineTo(p[i][0],f.y+bogen(u)+(1.5+1.500*Math.sin(u*.17+n))*g+T*3)}
  x.closePath();return[f.y-f.h-f.t*T,f.y+3];
 }
 function schneedecke(g,T){
  flaechen.forEach((f,n)=>{const [o,u]=decke(f,n,g,T),v=x.createLinearGradient(0,o,0,u);v.addColorStop(0,'#ffffff');v.addColorStop(.6,'#eaf0f8');v.addColorStop(1,'#c3cfe2');x.fillStyle=v;
   const s=f.saum;if(!s||f.x>=s.a+s.l&&f.x+f.b<=s.e-s.r){x.fill();return}
   const A=x.globalAlpha,bis=Math.min(s.e,f.x+f.b+2);x.save();x.clip();
   for(let X=Math.max(Math.floor(s.a),Math.floor(f.x)-2);X<bis;X++){x.globalAlpha=A*deckt(s,X+.5);x.fillRect(X,o-8,1,u-o+24)}
   x.restore()});
 }
 // Wo der Schneemann steht: Stelle auf seiner Fläche f
 const mannStelle=f=>Math.min(f.x+f.b,B)-Math.max(44,Math.min(110,B*.08))-f.x;
 // Der Schneemann baut sich Kugel für Kugel zusammen, unten rechts, weil links die Cover stehen. Er schaut nach links in die App hinein
 function schneemann(s,g,T){
  const p=(ab,d)=>weich(Math.max(0,Math.min(1,(s-ab)/d)));if(s<95)return;
  const n=flaechen.findIndex(f=>f.h===12&&!f.boden),k=n>=0?n:flaechen.length-1,f=flaechen[k];if(!f)return;
  const u=mannStelle(f),X=f.x+u,Y=f.y-hoehe(f,u,k,g,T)+7,a=26*p(95,26),b=18.5*p(125,22),c0=13*p(152,18);
  const kugel=(y,q)=>{if(q<1)return;const v=x.createRadialGradient(X-q*.35,y-q*.4,q*.15,X,y,q*1.04);v.addColorStop(0,'#ffffff');v.addColorStop(.62,'#e6edf7');v.addColorStop(1,'#a9b9d4');x.fillStyle=v;x.beginPath();x.arc(X,y,q,0,TAU);x.fill()};
  const y1=Y-a*.85,y2=y1-a*.82-b*.62,y3=y2-b*.78-c0*.66,q=p(172,7),r1=p(180,7),hut=p(188,8);
  if(r1>0){x.strokeStyle='#8a6a4c';x.lineWidth=2.2;x.lineCap='round';x.beginPath();for(const m of[-1,1]){const l=r1*17;x.moveTo(X+m*b*.8,y2-2);x.lineTo(X+m*(b*.8+l),y2-2-l*.55);if(r1>.8){x.moveTo(X+m*(b*.8+l*.7),y2-2-l*.385);x.lineTo(X+m*(b*.8+l*.8),y2-2-l*.8)}}x.stroke()}
  kugel(y1,a);kugel(y2,b);kugel(y3,c0);
  if(q>0){x.globalAlpha=q;x.fillStyle='#23263a';for(const [dx,dy,z0]of[[-4.300,-3,1.600],[4.300,-3,1.600]]){x.beginPath();x.arc(X+dx,y3+dy,z0,0,TAU);x.fill()}for(let i=-2;i<=2;i++){x.beginPath();x.arc(X+i*2.6,y3+6.300-Math.abs(i)*.9,.85,0,TAU);x.fill()}for(const d of[-5,1.500,8]){x.beginPath();x.arc(X,y2+d,1.5,0,TAU);x.fill()}x.fillStyle='#f08a3c';x.beginPath();x.moveTo(X+1,y3-1.200);x.lineTo(X-11,y3+1.800);x.lineTo(X+1,y3+2.400);x.closePath();x.fill();x.globalAlpha=1}
  if(r1>0){x.globalAlpha=r1;x.fillStyle='#c9553f';x.beginPath();x.ellipse(X,y3+c0*.92,c0*.92,3.600,0,0,TAU);x.fill();x.fillRect(X-9.500,y3+c0*.92,5.500,13*r1);x.globalAlpha=1}
  if(hut>0){const h=y3-c0*.8-(1-hut)*46;x.globalAlpha=Math.min(1,hut*2);x.fillStyle='#343852';x.fillRect(X-13,h-1.500,26,3.600);x.fillRect(X-8.500,h-16,17,15);x.fillStyle='#f3e7b8';x.fillRect(X-8.500,h-5.500,17,3);x.globalAlpha=1}
 }
 // #zeitraffer an der Adresse lässt alles zwölfmal so schnell wachsen (zum Testen)
 const TEMPO=location.hash==='#zeitraffer'?12:1,still=t=>(t-ruhe)/1000*TEMPO,wuchs=t=>1-Math.exp(-Math.max(0,still(t)-1)/32),tiefe=t=>art==='winter'?weich(Math.max(0,Math.min(1,(still(t)-30)/235))):0;
 let lawine=null,verschuettet=0;
 function treiben(t,dt,g){
  if(!ruhig.matches)for(const f of flocken){
   f.w+=dt*f.s*1.5;f.d+=dt*f.k;f.y+=f.v*(.75+.45*Math.sin(f.w))*dt;f.x+=(Math.cos(f.w)*(art==='herbst'?34:22)+9)*dt;
   if(f.y>H+20||f.x>B+70)Object.assign(f,flocke(false));
   setze(f.b,f.x,f.y,f.r,f.d,.35+.65*Math.abs(Math.cos(f.w*.8)));
  }
  if(g>.01)flaechen.forEach((f,n)=>liegend(f,n,Math.min(1,g*1.08),(b,X,Y,r,w,a)=>{x.globalAlpha=a;setze(b,X,Y,r,w)}));
  klumpen=klumpen.filter(k=>k.a>0&&k.y<H+30);
  for(const k of klumpen){k.t+=dt;k.v+=(k.t>.35?150:-20)*dt;k.q*=1-dt*.5;k.x+=k.q*dt;k.y+=(k.v+Math.sin(k.t*7+k.d)*26)*dt;k.d+=k.k*dt;k.a-=dt*.62;x.globalAlpha=Math.max(0,Math.min(1,k.a*1.6));setze(k.b,k.x,k.y,k.r,k.d,.4+.6*Math.abs(Math.cos(k.t*5+k.d)))}
  x.globalAlpha=1;
 }
 function bild(t){
  if(!laeuft)return;requestAnimationFrame(bild);
  if(t-letzte<32)return;if(c.clientHeight&&(c.clientHeight!==H||c.clientWidth!==B))groesse();const dt=Math.min(.1,(t-letzte)/1000);letzte=t;
  x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,B,H);
  c.style.zIndex=gross()?31:16;
  if(film()){ruhe=t;klumpen=[];return}
  if(t-gemessen>300){messen();gemessen=t}
  const g=wuchs(t);
  if(art==='sommer'){gluehen(t,dt);return}
  if(art!=='winter'){treiben(t,dt,g);if(art==='herbst')fledermaus(t,dt);if(spuk)halloween(t,dt,g);return}
  x.fillStyle='#f3f6fb';
  if(!ruhig.matches)for(const f of flocken){
   f.w+=dt*f.s;f.y+=f.v*dt;f.x+=Math.sin(f.w)*9*dt+5*dt;
   if(f.y>H+6||f.x>B+24)Object.assign(f,flocke(false));
   x.globalAlpha=f.a;x.beginPath();x.arc(f.x,f.y,f.r,0,7);x.fill();
  }
  x.globalAlpha=1;
  if(g>.02){const T=tiefe(t);schneemann(still(t),g,T);schneedecke(g,T)}
  if(lawine){const l=lawine,s=(t-l.t)/1000;if(s>.75)lawine=null;else{x.save();x.globalAlpha=1-s/.75;x.translate(0,s*s*H*.9);schneedecke(l.g,l.T);x.restore()}}
  x.fillStyle='#eef3fa';
  klumpen=klumpen.filter(k=>k.y<H+20&&k.a>0);
  for(const k of klumpen){k.v+=620*dt;k.y+=k.v*dt;k.x+=k.q*dt;k.a-=dt*.75;x.globalAlpha=Math.max(0,k.a);x.beginPath();x.arc(k.x,k.y,k.r,0,7);x.fill()}
  x.globalAlpha=1;
 }
 // Bewegung: Was liegt, rutscht in Klümpchen herunter
 function ab(){
  const t=performance.now(),g=wuchs(t),s0=still(t),t0T=tiefe(t);ruhe=t;
  if(art==='sommer'){if(!ruhig.matches)for(const k of kaefer)if(k.ziel){k.ziel=null;const w=z(3.3,6.1);k.vx=Math.cos(w)*z(120,250);k.vy=Math.sin(w)*z(90,210)}return}
  if(g<.05||ruhig.matches)return;
  if(spuk)riss={t,g:Math.min(1,g*1.25)};
  if(art!=='winter'){
   // Ein Windstoß trägt alles in eine Richtung davon
   const wind=(Math.random()<.5?-1:1);flaechen.forEach((f,n)=>liegend(f,n,Math.min(1,g*1.08),(b,X,Y,r,w)=>{if(klumpen.length<260)klumpen.push({b,x:X,y:Y,r,d:w,k:z(-6,6),q:wind*z(110,330),v:z(-120,-15),a:1,t:0})}));return;
  }
  const T=t0T,max=220+T*260;if(T>.04)lawine={t,g,T};if(T>.35)verschuettet=t;
  if(s0>95){const k=flaechen.findIndex(f=>f.h===12&&!f.boden),n=k>=0?k:flaechen.length-1,f=flaechen[n],u=f&&mannStelle(f),Y=f&&f.y-hoehe(f,u,n,g,T);for(let i=0;f&&i<46;i++)klumpen.push({x:f.x+u+z(-24,24),y:Y-z(0,84),r:z(2,7),v:z(-90,60),q:z(-90,90),a:1})}
  for(const f of flaechen){
   if(f.boden&&T<.1)continue;const n=Math.min(26+T*34,Math.round((f.r?f.r*1.4:f.b)/9*(1+T)));
   for(let i=0;i<n&&klumpen.length<max;i++){let X,Y;if(f.r){const w=z(-.9,.9);X=f.kx+Math.sin(w)*f.r;Y=f.ky-Math.cos(w)*f.r}else{X=z(f.x,f.x+f.b);Y=f.y}
    klumpen.push({x:X,y:Y-z(0,f.h*g+f.t*T*.8),r:z(1,1.4+f.h*g*.22+T*4.5),v:z(-30,40),q:z(-26,26),a:1})}
  }
 }
 for(const e of['pointerdown','touchmove','scroll','wheel','keydown'])addEventListener(e,ab,{capture:true,passive:true});
 // Unter Tiefschnee sieht man die Knöpfe nicht: Das erste Tippen räumt nur frei
 addEventListener('click',e=>{if(verschuettet&&performance.now()-verschuettet<700){verschuettet=0;e.preventDefault();e.stopImmediatePropagation()}},true);
 let weg=0;
 function schalten(){
  const j=jahreszeit(),sp=j==='halloween',a=sp?'herbst':j,soll=a!=='aus'&&!document.hidden;c.hidden=a==='aus';
  if(a!=='aus'&&(a!==art||sp!==spuk)){art=a;spuk=sp;spinne=riss=null;if(laeuft)groesse();ruhe=performance.now()}
  if(document.hidden){if(!weg)weg=Date.now()-Math.max(0,performance.now()-ruhe)}
  // War das Handy gesperrt, hat es weitergeschneit, aber nur so weit, dass alles lesbar bleibt
  if(soll&&!laeuft){laeuft=true;groesse();letzte=performance.now();ruhe=letzte-(weg?Math.min(75e3,Date.now()-weg):0);weg=0;requestAnimationFrame(bild)}else if(!soll)laeuft=false;
 }
 const NAMEN={winter:'Winter',fruehling:'Frühling',sommer:'Sommer',herbst:'Herbst',halloween:'Halloween'},wahlfeld=$('zeitWahl');
 wahlfeld.innerHTML=`<option value="auto">Automatisch (${NAMEN[jahreszeitHeute()]})</option>`+Object.entries(NAMEN).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')+'<option value="aus">Aus</option>';
 wahlfeld.value=jahreszeitWahl();
 wahlfeld.onchange=()=>{jahreszeitMerken(wahlfeld.value);schalten()};
 addEventListener('resize',()=>laeuft&&groesse());document.addEventListener('visibilitychange',schalten);
 schalten();
}
}
