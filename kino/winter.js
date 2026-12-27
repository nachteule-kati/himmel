// Winter von Dezember bis Ende Februar: Es schneit, und solange nichts bewegt wird, bleibt der Schnee liegen.
// Beim Tippen oder Scrollen rutscht er herunter. Über laufenden Videos schneit es nicht.
{
const $=i=>document.getElementById(i),monat=new Date().getMonth(),winter=monat===11||monat<2||location.hash==='#winter';
let an=true;try{an=localStorage.getItem('kino_schnee')!=='aus'}catch(_){}
const knopf=$('schneeBtn');
if(winter){
 const c=$('schnee'),x=c.getContext('2d'),S=$('spieler'),ruhig=matchMedia('(prefers-reduced-motion:reduce)');
 let B=0,H=0,D=1,flocken=[],klumpen=[],ruhe=performance.now(),letzte=0,flaechen=[],gemessen=0,laeuft=false;
 const z=(a,b)=>a+Math.random()*(b-a);
 const flocke=neu=>{const t=Math.random();return{x:z(-20,B+20),y:neu?z(-H,H):z(-40,-5),r:.8+t*t*2.6,v:16+t*38,w:z(0,6.3),s:z(.4,1.2),a:.35+t*.5}};
 function groesse(){
  B=innerWidth;H=innerHeight;D=Math.min(2,devicePixelRatio||1);c.width=B*D;c.height=H*D;
  flocken=Array.from({length:Math.min(130,Math.round(B*H/5200))},()=>flocke(true));gemessen=0;
 }
 const gross=()=>!S.hidden&&!S.classList.contains('klein'),film=()=>gross()&&$('nurTon').hidden;
 // Worauf Schnee liegen bleibt: Kanten mit Lage und größter Höhe
 function messen(){
  const f=[],kante=(e,h,rund=8)=>{if(!e||e.offsetParent===null&&getComputedStyle(e).position!=='fixed')return;const r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<H+30)f.push({x:r.left,b:r.width,y:r.top,h,rund:Math.min(rund,r.width/2)})},
  kreis=(e,h,k=1)=>{if(!e)return;const r=e.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<H)f.push({kx:r.left+r.width/2,ky:r.top+r.height/2,r:r.width/2*k,h})};
  if(gross()){
   const b=$('tonBild');
   if(b.hidden)kreis($('nurTon').querySelector('svg'),17,.92);
   else{const r=b.getBoundingClientRect(),v=b.naturalWidth/b.naturalHeight||1,w=Math.min(r.width,r.height*v),h=w/v;f.push({x:r.left+(r.width-w)/2,b:w,y:r.top+(r.height-h)/2,h:15,rund:4})}
   kreis($('bPlay'),11);
  }else{
   kreis($('leinwand'),24);kante($('suche'),10,12);if(!$('sort').parentNode.hidden)kante($('sort'),10,12);
   document.querySelectorAll('#filter .chip,#plWahl').forEach(e=>kante(e,7,22));
   document.querySelectorAll('#liste .bild').forEach(e=>kante(e,8,6));
   if(!S.hidden){
    // Was hinter dem kleinen Player liegt, bekommt keinen Schnee
    const m=S.getBoundingClientRect();for(let i=f.length;i--;)if((f[i].r?f[i].ky-f[i].r:f[i].y)>m.top-10)f.splice(i,1);
    kante(S,12,14);
   }
  }
  f.push({x:-10,b:B+20,y:H+2,h:gross()||S.hidden?24:9,rund:1,boden:true});
  flaechen=f;
 }
 // Sanfte Buckel, für jede Kante anders, aber immer gleich, damit nichts zappelt
 const buckel=(u,n)=>.72+.16*Math.sin(u*.055+n*2.1)+.12*Math.sin(u*.13+n*4.7);
 function decke(f,n,g){
  const p=[];
  if(f.r){
   for(let i=0;i<=40;i++){const w=(-1+i/20)*1.02,q=Math.max(0,Math.cos(w*1.54)),h=f.h*g*Math.pow(q,.75)*buckel(i*6,n),R=f.r+h;p.push([f.kx+Math.sin(w)*R,f.ky-Math.cos(w)*R])}
   x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));
   for(let i=40;i>=0;i--){const w=(-1+i/20)*1.02,R=f.r-(2+1.6*Math.sin(i*.8+n))*g*Math.max(0,Math.cos(w*1.54));x.lineTo(f.kx+Math.sin(w)*R,f.ky-Math.cos(w)*R)}
   x.closePath();return[f.ky-f.r-f.h,f.ky-f.r*.55];
  }
  const s=Math.max(3,f.b/60);
  for(let u=0;u<=f.b+.1;u+=s){const e=Math.min(1,Math.min(u,f.b-u)/(f.rund+5)),bogen=u<f.rund||f.b-u<f.rund?f.rund-Math.sqrt(Math.max(0,f.rund**2-(f.rund-Math.min(u,f.b-u))**2)):0;p.push([f.x+u,f.y+Math.min(bogen,f.rund*.6)-f.h*g*Math.sqrt(Math.max(0,e))*buckel(f.x+u,n)])}
  x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));
  for(let i=p.length-1;i>=0;i--){const u=p[i][0]-f.x,k=u<f.rund||f.b-u<f.rund?Math.min(f.rund*.6,f.rund-Math.sqrt(Math.max(0,f.rund**2-(f.rund-Math.min(u,f.b-u))**2))):0;x.lineTo(p[i][0],f.y+k+(1.5+1.500*Math.sin(u*.17+n))*g)}
  x.closePath();return[f.y-f.h,f.y+3];
 }
 const wuchs=t=>{const s=Math.max(0,(t-ruhe)/1000-1);return 1-Math.exp(-s/32)};
 function bild(t){
  if(!laeuft)return;requestAnimationFrame(bild);
  if(t-letzte<32)return;const dt=Math.min(.1,(t-letzte)/1000);letzte=t;
  x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,B,H);
  c.style.zIndex=gross()?31:16;
  if(film()){ruhe=t;klumpen=[];return}
  if(t-gemessen>300){messen();gemessen=t}
  const g=wuchs(t);
  x.fillStyle='#f3f6fb';
  if(!ruhig.matches)for(const f of flocken){
   f.w+=dt*f.s;f.y+=f.v*dt;f.x+=Math.sin(f.w)*9*dt+5*dt;
   if(f.y>H+6||f.x>B+24)Object.assign(f,flocke(false));
   x.globalAlpha=f.a;x.beginPath();x.arc(f.x,f.y,f.r,0,7);x.fill();
  }
  x.globalAlpha=1;
  if(g>.02)flaechen.forEach((f,n)=>{const [o,u]=decke(f,n,g),v=x.createLinearGradient(0,o,0,u);v.addColorStop(0,'#ffffff');v.addColorStop(.6,'#eaf0f8');v.addColorStop(1,'#c3cfe2');x.fillStyle=v;x.fill()});
  x.fillStyle='#eef3fa';
  klumpen=klumpen.filter(k=>k.y<H+20&&k.a>0);
  for(const k of klumpen){k.v+=620*dt;k.y+=k.v*dt;k.x+=k.q*dt;k.a-=dt*.75;x.globalAlpha=Math.max(0,k.a);x.beginPath();x.arc(k.x,k.y,k.r,0,7);x.fill()}
  x.globalAlpha=1;
 }
 // Bewegung: Was liegt, rutscht in Klümpchen herunter
 function ab(){
  const t=performance.now(),g=wuchs(t);ruhe=t;if(g<.05||ruhig.matches)return;
  for(const f of flaechen){
   if(f.boden)continue;const n=Math.min(26,Math.round((f.r?f.r*1.4:f.b)/9));
   for(let i=0;i<n&&klumpen.length<220;i++){let X,Y;if(f.r){const w=z(-.9,.9);X=f.kx+Math.sin(w)*f.r;Y=f.ky-Math.cos(w)*f.r}else{X=z(f.x,f.x+f.b);Y=f.y}
    klumpen.push({x:X,y:Y-z(0,f.h*g),r:z(1,1.4+f.h*g*.22),v:z(-30,40),q:z(-26,26),a:1})}
  }
 }
 for(const e of['pointerdown','touchmove','scroll','wheel','keydown'])addEventListener(e,ab,{capture:true,passive:true});
 function schalten(){
  const soll=an&&!document.hidden;c.hidden=!an;knopf.hidden=false;knopf.textContent=an?'Schnee ausschalten':'Schnee einschalten';
  if(soll&&!laeuft){laeuft=true;groesse();ruhe=letzte=performance.now();requestAnimationFrame(bild)}else if(!soll)laeuft=false;
 }
 knopf.onclick=()=>{an=!an;try{localStorage.setItem('kino_schnee',an?'an':'aus')}catch(_){}schalten()};
 addEventListener('resize',()=>laeuft&&groesse());document.addEventListener('visibilitychange',schalten);
 schalten();
}
}
