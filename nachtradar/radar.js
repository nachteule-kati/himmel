"use strict";
/* Nachtradar: Flugzeuge live auf der Karte.
   Live-Daten: adsb.fi und adsb.lol im Wechsel, abgerufen über den Lesedienst r.jina.ai (die Anbieter sperren den direkten Abruf aus dem Browser).
   Der eigene Standort bleibt auf dem Gerät. Abgefragt wird nur der sichtbare Kartenausschnitt. */
(function(){
var $=function(i){return document.getElementById(i)},D=Math.PI/180,NM=1.852,body=document.body,now=function(){return Date.now()};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function zahl(n,k){return Number(n).toLocaleString("de-DE",{maximumFractionDigits:k||0})}
function uhr(t){return new Date(t).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}
function dist(a,b,c,d){var p=(c-a)*D/2,q=(d-b)*D/2,h=Math.sin(p)*Math.sin(p)+Math.cos(a*D)*Math.cos(c*D)*Math.sin(q)*Math.sin(q);return 12742*Math.asin(Math.min(1,Math.sqrt(h)))}
function km(k){return k<10?zahl(k,1)+" km":zahl(k)+" km"}
function wrap(l){return((l+180)%360+360)%360-180}
var RI=["Norden","Nordosten","Osten","Südosten","Süden","Südwesten","Westen","Nordwesten"];
function richt(g){return RI[Math.round(g/45)%8]}
var breit=function(){return innerWidth>=760};

/* iPhone, App vom Homescreen: Die gemeldete Höhe ist um die Statusleiste zu klein, unten bliebe ein leerer Streifen.
   Dann gilt die echte Bildschirmhöhe. Größere Lücken (Tastatur, geteilter Bildschirm) bleiben unberührt. */
function hoehe(){var el=document.documentElement;if(!navigator.standalone){el.style.removeProperty("--hoch");return}var q=innerWidth>innerHeight,b=q?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height),d=b-innerHeight;
 if(document.activeElement&&document.activeElement.tagName==="INPUT"&&d>100)return;if(d>0&&d<=100)el.style.setProperty("--hoch",b+"px");else el.style.removeProperty("--hoch")}
hoehe();addEventListener("resize",hoehe);addEventListener("orientationchange",function(){setTimeout(hoehe,300)});addEventListener("focusout",function(){setTimeout(function(){scrollTo(0,0);hoehe()},120)});

/* ---------- Einstellungen ---------- */
var SK="nachtradar_v1",S={f:[],namen:true,ringe:true,flugh:true,regen:false,boden:true,temp:true,land:true,tag:true,nah:true,hmin:0,home:null,v:null};
try{Object.assign(S,JSON.parse(localStorage.getItem(SK)||"{}"))}catch(e){}
if(!Array.isArray(S.f))S.f=[];
function merk(){try{localStorage.setItem(SK,JSON.stringify(S))}catch(e){}}
var DD=[51.0504,13.7373];function heim(){return S.home||DD}

/* ---------- Grunddaten ---------- */
var LN;try{LN=new Intl.DisplayNames(["de"],{type:"region"})}catch(e){}
function landName(c){try{return LN?LN.of(c.toUpperCase()):c.toUpperCase()}catch(e){return c.toUpperCase()}}
function landVon(hex){if(hex[0]==="~")return"";var n=parseInt(hex,16);for(var i=0;i<DLAND.length;i++)if(n>=DLAND[i][0]&&n<=DLAND[i][1])return DLAND[i][2];return""}
function flagge(c){return c&&/^[a-z]{2}$/i.test(c)?'<img class="flagge" alt="" src="https://flagcdn.com/h24/'+c.toLowerCase()+'.png" onerror="this.remove()">':""}
var KEN=new Map(),VIP=[];DKEN.split(";").forEach(function(s){var h=s.slice(0,6),c=s[6];KEN.set(h,[c,parseInt(s.slice(7),16)]);if(c==="V"||c==="v")VIP.push(h)});DKEN="";
var AP=DAP.map(function(a){return{icao:a[0],iata:a[1],n:a[2],ort:stadt(a[3]||a[2]),lat:a[4],lon:a[5],cc:a[6],g:a[7],el:a[8],wiki:a[9]===1?a[2]:a[9]||"",mx:(a[5]+180)/360,my:my(a[4]),k:"ap"}});
var API={};AP.forEach(function(a){API[a.icao]=a;var i=a.iata?DREH.indexOf(a.iata):-1;a.rang=i<0?500:i});var APS=AP.slice().sort(function(a,b){return b.g-a.g||a.rang-b.rang});
function my(la){la=Math.max(-85,Math.min(85,la));return.5-Math.log(Math.tan(Math.PI/4+la*D/2))/(2*Math.PI)}
var FARBE={civ:["#ffe3a0","#d9a94e"],mil:["#ff8a5c","#d8451f"],gov:["#d9b0ff","#9b5fe0"],pol:["#8ad2ff","#3a92dc"],res:["#8cf0c6","#35b588"]};
var KATN={civ:"Zivil",mil:"Militär",gov:"Regierung",pol:"Polizei",res:"Rettung"};
function typName(t){var d=DTYP[t];return d?d[0]:t||""}

/* ---------- Abrufe: Warteschlange mit Bremse ----------
   Der Lesedienst erlaubt ohne Konto etwa 20 Abrufe pro Minute. Hier höchstens 16, dringende bis 19. */
var Q=[],lauf=0,laufT=0,zeiten=(function(){try{var t=now();return JSON.parse(localStorage.getItem("nachtradar_z")||"[]").filter(function(z){return z<=t&&t-z<6e4})}catch(e){return[]}})(),pause=0,skew=null,quelle=0,netz={ok:0,fehl:0,txt:""};
var FI="https://opendata.adsb.fi/api/",LOL="https://api.adsb.lol/v2/";
function hol(u,sig){return fetch("https://r.jina.ai/"+u,{headers:{Accept:"application/json"},signal:sig}).then(function(r){if(r.status===429)throw{viele:1};return r.text()}).then(function(t){
  var j=null;try{j=JSON.parse(t)}catch(e){throw{fmt:1}}
  if(j&&j.data&&typeof j.data.content==="string"){var c=j.data.content;try{return JSON.parse(c)}catch(e){var a=c.search(/[\[{]/),b=Math.max(c.lastIndexOf("}"),c.lastIndexOf("]"));if(a<0||b<a)throw{fmt:1};try{return JSON.parse(c.slice(a,b+1))}catch(e2){throw{fmt:1}}}}
  if(j&&(j.ac||j.trace||Array.isArray(j)))return j;throw{fmt:1}})}
function auftrag(id,prio,urls){for(var i=0;i<Q.length;i++)if(Q[i].id===id){Q[i].urls=urls;Q[i].prio=prio;return Q[i].p}
 var o={id:id,prio:prio,urls:urls,v:0};o.p=new Promise(function(a,b){o.ja=a;o.nein=b});o.p.catch(function(){});Q.push(o);pumpe();return o.p}
function frei(t){zeiten=zeiten.filter(function(z){return t-z<6e4});return zeiten.length}
/* Antippen und Suche dürfen fast alles, dann kommt der sichtbare Ausschnitt. Weltweites Militär darf ihm nie den Platz wegnehmen. */
function grenze(o){return o.prio>=9?19:o.prio>=6?17:o.id==="mess"||o.id[0]==="z"?14:nurWelt()||liste?15:11}
function pumpe(){var t=now();frei(t);if(document.hidden||t<pause||!Q.length)return;
 /* Sicherung: nach dem Aufwachen des Handys bleiben Abrufe manchmal ohne Antwort hängen */
 if(lauf&&t-laufT>30000)lauf=0;if(lauf>=3)return;Q.sort(function(a,b){return b.prio-a.prio});
 /* Der wichtigste Auftrag, der noch in sein Kontingent passt. Wer warten muss, versperrt den anderen nicht den Weg. */
 var o=null;for(var k=0;k<Q.length&&!o;k++)if(zeiten.length<grenze(Q[k]))o=Q[k];if(!o)return;
 Q.splice(Q.indexOf(o),1);lauf++;laufT=t;zeiten.push(t);var ab=window.AbortController?new AbortController():null,to=setTimeout(function(){ab&&ab.abort()},22000);
 hol(o.urls[o.v%o.urls.length],ab&&ab.signal).then(function(j){netz.ok=now();netz.fehl=0;netz.hart=0;netz.txt="";o.ja(j)},function(e){
   if(e&&e.viele){pause=now()+15000;netz.txt="Zu viele Abrufe, kurze Pause";if(o.v<4){o.v++;Q.push(o)}else o.nein(e);return}
   /* gar keine Antwort: kein verbrauchter Abruf, aber mit wachsender Pause neu versuchen */
   if(e&&(e.name==="TypeError"||e.name==="AbortError")){zeiten.pop();netz.hart=(netz.hart||0)+1;if(netz.hart>1)pause=now()+Math.min(12000,1500*netz.hart)}
   o.v++;if(o.v<Math.min(3,o.urls.length)){o.prio+=.5;Q.push(o)}else{netz.fehl++;if(netz.fehl>1&&now()-netz.ok>15000)netz.txt=navigator.onLine===false?"Kein Internet":"Flugdaten gerade nicht erreichbar";o.nein(e)}
 }).then(function(){clearTimeout(to);lauf=Math.max(0,lauf-1);stat();setTimeout(pumpe,60)});
 setTimeout(pumpe,250)}
setInterval(pumpe,700);
/* Beide Anbieter abwechselnd fragen, der andere springt bei Fehlern ein */
function paar(a,b){var f="?_="+now(),u=[a+f,b+f];return quelle++%2?u.reverse():u}
function uKreis(la,lo,nm){la=la.toFixed(2);lo=wrap(lo).toFixed(2);return paar(FI+"v3/lat/"+la+"/lon/"+lo+"/dist/"+nm,LOL+"point/"+la+"/"+lo+"/"+nm)}
function uHex(h){return paar(FI+"v2/icao/"+h,LOL+"hex/"+h)}

/* ---------- Flugzeuge ---------- */
var AC=new Map(),sel=null,treu=false,gesehen={};
function alter(p,t){return(t-p.t)/1000}
function roh(p,t){var s=Math.max(0,Math.min(p.grund?8:240,alter(p,t))),k=p.gs*NM*s/3600,c=Math.cos(p.lat*D)||.01;return[p.lat+k*Math.cos(p.tr*D)/111.2,p.lon+k*Math.sin(p.tr*D)/(111.2*c)]}
function ort(p,t){var r=roh(p,t);if(p.oT){var e=Math.exp(-(t-p.oT)/900);if(e>.01){r[0]+=p.oa*e;r[1]+=p.oo*e}else p.oT=0}return r}
function einord(p,fl){p.fl=fl;var k=KEN.get(p.hex),c=k&&k[0],cs=p.cs;p.op=k?DOP[k[1]]:"";
 p.mil=!!(fl&1)||c==="m"||c==="V";p.gov=c==="v"||c==="V"||c==="g";p.vip=c==="v"||c==="V";
 var pol=c==="p"||/^(BPO|PIROL)\d/.test(cs),res=c==="r"||/^(CHX|CHRISTO|LIFELN|RESCUE)\d*/.test(cs)&&!p.mil;
 p.kat=p.gov?"gov":p.mil?"mil":pol?"pol":res?"res":"civ"}
function rein(j,ttl){var L=Array.isArray(j.ac)?j.ac:Array.isArray(j.aircraft)?j.aircraft:null;if(!L)return null;var t=now(),n=Number(j.now)||0;if(n&&n<1e11)n*=1000;var ver=0;
 if(n){var d=t-n;if(skew===null||d<skew)skew=d;ver=Math.max(0,Math.min(6e5,d-skew))+400}
 var S1=new Set();L.forEach(function(a){if(typeof a.lat!=="number"||typeof a.lon!=="number"){if(a.lastPosition&&typeof a.lastPosition.lat==="number"&&a.lastPosition.seen_pos<120){a.lat=a.lastPosition.lat;a.lon=a.lastPosition.lon;a.seen_pos=a.lastPosition.seen_pos}else return}
  var h=String(a.hex||"").toLowerCase();if(!h||/^C[0-9]/.test(a.category||"")||a.t==="TWR"||a.t==="GND")return;S1.add(h);
  var pt=t-ver-(Number(a.seen_pos)||0)*1000,p=AC.get(h),neu=!p;if(neu){p={hex:h,sp:[],k:"ac"};AC.set(h,p)}
  p.exp=Math.max(p.exp||0,t+ttl);if(!neu&&pt<p.t-500)return;var alt=neu?null:ort(p,t);
  p.t=pt;p.lat=a.lat;p.lon=a.lon;p.grund=a.alt_baro==="ground";var f=typeof a.alt_baro==="number"?a.alt_baro:typeof a.alt_geom==="number"?a.alt_geom:null;p.ft=p.grund?0:f;
  p.gs=Number(a.gs)||0;var tr=[a.track,a.true_heading,a.mag_heading].filter(function(x){return typeof x==="number"});p.tr=tr.length?tr[0]:p.tr||0;if(p.grund&&typeof a.true_heading==="number")p.tr=a.true_heading;
  p.vr=Number(typeof a.baro_rate==="number"?a.baro_rate:a.geom_rate)||0;p.cs=String(a.flight||"").trim();if(/^@+$/.test(p.cs))p.cs="";p.reg=String(a.r||p.reg||"").trim();p.ty=String(a.t||p.ty||"").trim();
  p.sq=String(a.squawk||"");p.not=/^7[567]00$/.test(p.sq)?p.sq:"";p.oat=typeof a.oat==="number"?a.oat:null;p.ws=typeof a.ws==="number"?a.ws:null;p.wd=a.wd;p.ka=a.category||p.ka||"";p.ziel=a.nav_altitude_mcp||null;p.cc=p.cc||landVon(h);
  einord(p,Number(a.dbFlags)||0);p.form=FORM.wahl(p.ty,p.ka);
  if(alt){var r=roh(p,t),da=alt[0]-r[0],dl=alt[1]-r[1];if(Math.abs(da)<.25&&Math.abs(dl)<.4){p.oa=da;p.oo=dl;p.oT=t}else p.oT=0}
  var l=p.sp[p.sp.length-1];if(!l||p.t-l[2]>3000){p.sp.push([p.lat,p.lon,p.t,p.ft]);if(p.sp.length>240)p.sp.shift()}
 });return S1}
function sichtbar(p){if(p===sel)return true;if(S.f.length){var ok=(p.mil&&S.f.indexOf("mil")>=0)||(p.gov&&S.f.indexOf("gov")>=0)||((p.kat==="pol"||p.kat==="res")&&S.f.indexOf("hil")>=0);if(!ok)return false}
 if(p.grund)return S.boden&&S.hmin===0&&(map.getZoom()>8.5||p.kat==="gov"||p.kat==="mil"&&map.getZoom()>6);
 if(S.hmin&&(p.ft==null||p.ft*.3048<S.hmin*1000))return false;return true}
function name(p){return p.cs||p.reg||p.hex.toUpperCase()}
function airline(p){var m=/^([A-Z]{3})\d/.exec(p.cs);return m&&p.kat==="civ"||m&&p.kat==="res"&&!p.op?DAL[m[1]]||"":""}
function wer(p){return opName(p.op)||airline(p)||(p.mil?(p.cc?"Militär, "+landName(p.cc):"Militär"):"")}

/* ---------- Karte ---------- */
var start=S.v||{c:[13.74,51.05],z:breit()?7.6:7};
var map=window.map_=new maplibregl.Map({container:"karte",style:STIL,center:start.c,zoom:start.z,minZoom:1.6,maxZoom:16,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,fadeDuration:150,maxPitch:0});
map.touchZoomRotate.disableRotation();map.keyboard.disableRotation();
map.on("error",function(){});
/* Tag und Nacht */
function lage(){var p=map.project([0,0]),ws=512*Math.pow(2,map.getZoom());return[.5-p.x/ws,.5-p.y/ws,W/ws,H/ws,Math.max(0,Math.min(1,(6-map.getZoom())/2.5))]}
function tagAn(){return S.tag}
map.on("style.load",function(){if(!map.getLayer("tag1")){map.addLayer(SONNE.schicht("tag1",0,tagAn,lage),"wasser");map.addLayer(SONNE.schicht("tag2",1,tagAn,lage),"fluss");ortsfarben()}});
setInterval(function(){if(S.tag&&!document.hidden){map.triggerRepaint();ortsfarben()}},3e4);
/* Ortsnamen auf der hellen Tagseite kräftiger */
var hellAlt=null,OF={dorf:"#8194c6",klein:"#93a6d8",gross:"#b3c3ee",staat:"#8ea3dd",meer:"#4a62a5"};
function ortsfarben(){if(!map.getLayer("staat"))return;var c=map.getCenter(),h=S.tag&&SONNE.hoehe(c.lat,c.lng,now())>-1;if(h===hellAlt)return;hellAlt=h;for(var k in OF){map.setPaintProperty(k,"text-color",h?(k==="meer"?"#a9d2f5":"#f1f6ff"):OF[k]);map.setPaintProperty(k,"text-halo-color",h?"rgba(16,42,74,.8)":k==="meer"?"#070f25":"#0a1530")}}
map.on("moveend",ortsfarben);
function sonne(t){var s=SONNE.ort(t),x=px((s[1]+180)/360),y=py(my(s[0]));if(x<-60||y<-60||x>W+60||y>H+60)return;var g=cx.createRadialGradient(x,y,4,x,y,58);g.addColorStop(0,"rgba(255,244,200,.95)");g.addColorStop(.18,"rgba(255,226,130,.6)");g.addColorStop(1,"rgba(255,214,110,0)");cx.fillStyle=g;cx.beginPath();cx.arc(x,y,58,0,7);cx.fill();
 cx.strokeStyle="#ffe9a8";cx.lineWidth=2.2;cx.lineCap="round";for(var i=0;i<12;i++){var w=i*Math.PI/6;cx.beginPath();cx.moveTo(x+Math.cos(w)*17,y+Math.sin(w)*17);cx.lineTo(x+Math.cos(w)*(i%2?22:26),y+Math.sin(w)*(i%2?22:26));cx.stroke()}
 cx.beginPath();cx.arc(x,y,12,0,7);cx.fillStyle="#fff3c4";cx.fill();cx.strokeStyle="#f3bf4e";cx.lineWidth=2;cx.stroke();treffer.push({p:{k:"sonne"},x:x,y:y,g:12})}
var ov=$("ov"),cx=ov.getContext("2d"),W=0,H=0,R=1;
function gross(){R=Math.min(3,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;var b=$("karte").getBoundingClientRect();W=b.width;H=b.height;ov.width=Math.round(W*R);ov.height=Math.round(H*R);SPR={};zeichne()}
var SPR={};
function sprite(form,kat,g,s){var k=form+kat+g+(s?1:0),c=SPR[k];if(c)return c;var r=Math.ceil(g*1.75+4);c=document.createElement("canvas");c.width=c.height=2*r*R;c.r=r;var x=c.getContext("2d");x.scale(R,R);x.translate(r,r);FORM.zeichne(x,form,FARBE[kat],g,form==="heli"?.5:null,s);SPR[k]=c;return c}
var proj={};
function rahmen(){var p=map.project([0,0]);proj.ws=512*Math.pow(2,map.getZoom());proj.x=p.x;proj.y=p.y}
function px(mx){var x=proj.x+(mx-.5)*proj.ws;return x-proj.ws*Math.round((x-W/2)/proj.ws)}
function py(m){return proj.y+(m-.5)*proj.ws}
var treffer=[],bild=0,inBild=0;
function hoehenFarbe(ft){if(ft==null)return"#9fb2e6";var m=ft*.3048,h=m<=0?20:m<3000?20+m/3000*40:m<6000?60+(m-3000)/3000*80:m<12500?140+(m-6000)/6500*130:275;return"hsl("+Math.round(h)+",88%,66%)"}
function text(s,x,y,f,c,al){cx.font=f;cx.textAlign=al||"left";cx.lineWidth=3.4;cx.strokeStyle="rgba(6,14,34,.9)";cx.lineJoin="round";cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)}
var FT='-apple-system,system-ui,"Segoe UI",sans-serif';
function zeichne(){if(!W)return;var t=now(),z=map.getZoom();rahmen();cx.setTransform(R,0,0,R,0,0);cx.clearRect(0,0,W,H);treffer=[];
 if(S.tag)sonne(t);if(S.ringe)ringe(z);if(S.flugh)haefen(z);if(sel)spur(t);
 var L=[],n=0;AC.forEach(function(p){if(!sichtbar(p))return;var o=ort(p,t),x=px((o[1]+180)/360),y=py(my(o[0]));if(x<-40||y<-40||x>W+40||y>H+40)return;if(x>=0&&y>=0&&x<=W&&y<=H)n++;L.push({p:p,x:x,y:y})});inBild=n;
 var RG={civ:0,res:1,pol:1,mil:2,gov:3};L.sort(function(a,b){return(a.p===sel)-(b.p===sel)||(a.p.not?1:0)-(b.p.not?1:0)||RG[a.p.kat]-RG[b.p.kat]||a.y-b.y});
 var g0=z<4?6.5:z<6?8:z<8?10:z<10?12.5:z<12?14.5:17;if(z<8)g0=Math.max(4.6,g0*Math.min(1,Math.sqrt(W*H/(260*(n||1)))));
 L.forEach(function(o){var p=o.p,s=p===sel,g=Math.round((p.kat==="civ"?g0:Math.max(7,g0*1.14))*(p.grund?.72:1)*(s?1.22:1)),a=alter(p,t);
  cx.globalAlpha=s?1:p.grund?.72:a>90?.62:1;
  if(p.not||s){cx.beginPath();cx.arc(o.x,o.y,g*1.55+Math.sin(t/300)*1.5+3,0,7);cx.strokeStyle=p.not?"#ff4d5e":"rgba(255,255,255,.55)";cx.lineWidth=p.not?2.5:1.4;cx.stroke()}
  cx.save();cx.translate(o.x,o.y);cx.rotate(p.tr*D);
  if(p.form==="heli"&&z>7&&!p.grund){FORM.zeichne(cx,"heli",FARBE[p.kat],g,(t/90+parseInt(p.hex.slice(-2),16))%6.283,s)}else{var c=sprite(p.form,p.kat,g,s);cx.drawImage(c,-c.r,-c.r,2*c.r,2*c.r)}
  cx.restore();cx.globalAlpha=1;o.g=g;treffer.push(o);
  if(S.land&&p.cc&&(p.mil||p.kat!=="civ"&&z>5))zeichenAn(p,o.x-g*.95,o.y+g*.85,(p.mil?z<4?11:z<7?14:17:9)*(s?1.15:1))});
 if(S.namen||z>11||sel){var bo=[],limit=breit()?90:45,voll=n<=limit||z>=8.5,k=0;
  for(var i=L.length-1;i>=0&&k<limit;i--){var o=L[i],p=o.p,s=p===sel;if(p.mil||!s&&(!S.namen||p.grund&&z<12))continue;if(!s&&!voll&&p.kat==="civ")continue;if(!s&&z<3.4&&!p.vip)continue;
   var f="700 "+(s?14:12)+"px "+FT,a=name(p),b=(p.ty||"")+(p.ft!=null&&!p.grund?"  "+zahl(Math.round(p.ft*.03048)*10)+" m":"");cx.font=f;var zw=z>=7.5||s,w=Math.max(cx.measureText(a).width,zw?b.length*5.7:0)+4,x=o.x+o.g+6,y=o.y-(zw?2:-4),h=zw?28:15;
   if(x+w>W-4)x=o.x-o.g-6-w;var fl=S.land&&p.kat==="civ"&&p.cc&&(z>=7||s)?17:0;if(fl&&x<o.x)x-=fl;var q=[x,y-11,x+w+fl,y-11+h];if(!s&&bo.some(function(r){return q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1]}))continue;bo.push(q);k++;
   if(fl)zeichenAn(p,x+6,y-4,9);text(a,x+fl,y,f,p.not?"#ff8d98":FARBE[p.kat][0]);if(zw)text(b,x,y+13,"500 11px "+FT,"#c0cdf0")}}
 bild=t}
function ringe(z){if(z<4.5)return;var h=heim(),x=px((h[1]+180)/360),y=py(my(h[0])),mp=proj.ws/(40075*Math.cos(h[0]*D)),R1=z>9.5?[5,10,20,40]:z>7.8?[20,50,100]:[50,100,200,400];
 R1.forEach(function(k){var r=k*mp;if(r<24||r>3000)return;cx.lineWidth=1;cx.beginPath();cx.arc(x,y,r,0,7);cx.strokeStyle="rgba(255,230,163,.2)";cx.setLineDash([2,6]);cx.stroke();cx.setLineDash([]);if(x>-50&&x<W+50)text(k+" km",x,y-r-4,"500 10.5px "+FT,"rgba(255,230,163,.62)","center")});
 cx.beginPath();cx.arc(x,y,5,0,7);cx.fillStyle="#ffe6a3";cx.fill();cx.lineWidth=2.5;cx.strokeStyle="#0a1530";cx.stroke();cx.beginPath();cx.arc(x,y,9,0,7);cx.strokeStyle="rgba(255,230,163,.45)";cx.lineWidth=1.5;cx.stroke()}
var WT={},wtLauf=0,wtSoll=[];
function rund(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function wSym(e,x,y){if(e==="nebel"){cx.strokeStyle="#c3cfee";cx.lineWidth=1.7;cx.lineCap="round";for(var i=0;i<3;i++){cx.beginPath();cx.moveTo(x+(i%2?3:1),y-8+i*3.4);cx.lineTo(x+(i%2?14:11),y-8+i*3.4);cx.stroke()}return}cx.font="11px "+FT;cx.fillStyle="#fff";cx.fillText(e,x,y)}
function wHtml(e){return e==="nebel"?'<svg class="nebel" viewBox="0 0 24 24"><path d="M3 7h14M7 12h14M4 17h13"/></svg>':e}
function gradFarbe(t){return"hsl("+Math.round(t<=-10?265:t<0?265-(t+10)*5.5:t<12?210-t*5:t<30?150-(t-12)*6.4:Math.max(0,35-(t-30)*4))+",90%,74%)"}
function haefen(z){if(z<3.8)return;var mg=z<6.8?3:z<8?2:1,nl=0,bx=[],soll=[],mx=z<5?34:60;for(var i=0;i<APS.length;i++){var a=APS[i],s=a===sel;if(a.g<mg&&!s)continue;if(z<4.8&&a.rang===500&&!s)continue;if(a.g===2&&z<8&&!a.iata&&!s)continue;var x=px(a.mx),y=py(a.my);if(x<-30||y<-30||x>W+30||y>H+30)continue;
  var gr=(a.g===3||s)&&(a.iata||s),r=gr?3.4:2.6,w=S.temp?WT[a.icao]:null;
  if(gr&&nl<mx){var b=[x-36,y-6,x+36,y+26];if(!s&&bx.some(function(q){return b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]})){if(z<6)continue}else{bx.push(b);nl++;soll.push(a);
    var n=a.iata||a.icao,gt=w?Math.round(w.t)+"°":"";cx.font="700 11px "+FT;var wn=cx.measureText(n).width,wg=gt?cx.measureText(gt).width:0,wb=wn+(gt?wg+22:0)+14;
    rund(x-wb/2,y+6,wb,18,9);cx.fillStyle=s?"rgba(255,230,163,.95)":"rgba(9,19,43,.82)";cx.fill();cx.lineWidth=1;cx.strokeStyle=s?"#fff":"rgba(157,180,245,.45)";cx.stroke();
    cx.textAlign="left";cx.fillStyle=s?"#0a1530":"#c6d4ff";cx.fillText(n,x-wb/2+7,y+19);if(gt){wSym(wmo(w.c,w.d)[0],x-wb/2+9+wn,y+19);cx.font="700 11px "+FT;cx.fillStyle=s?"#0a1530":gradFarbe(w.t);cx.fillText(gt,x-wb/2+wn+26,y+19)}
    treffer.push({p:a,x:x,y:y+15,g:6,ap:1})}}
  else if(!gr&&z>7.4&&nl<70){nl++;text(a.iata||a.icao,x,y+r+11,"600 10px "+FT,"#a9bdf5","center")}
  cx.beginPath();cx.rect(x-r,y-r,2*r,2*r);cx.fillStyle=s?"#ffe6a3":"#0a1530";cx.fill();cx.lineWidth=1.6;cx.strokeStyle=s?"#fff":"#9db4f5";cx.stroke();treffer.push({p:a,x:x,y:y,g:6,ap:1})}
 wtSoll=soll}
/* Messwerte aller sichtbaren großen Flughäfen in einem einzigen Abruf */
var mtT=0,mtV={};
setInterval(function(){var t=now();if(document.hidden||!S.flugh||!S.temp||t<mtT||t-wahlT<1500)return;var L=wtSoll.filter(function(a){return/^[A-Z]{4}$/.test(a.icao)&&!(t-(mtV[a.icao]||0)<12e5)}).slice(0,60);if(!L.length)return;mtT=t+15000;
 auftrag("mess",5.5,[MET+L.map(function(a){return a.icao}).join()+"&format=json"]).then(function(j){L.forEach(function(a){mtV[a.icao]=now()});if(Array.isArray(j))j.forEach(messung);zeichne()},function(){mtT=now()+45000})},900);
/* Bis Messwerte da sind und wo es keine gibt: Open-Meteo.
   Temperaturen für die sichtbaren großen Flughäfen: Open-Meteo, alle auf einmal, je Flughafen höchstens alle 30 Minuten */
setInterval(function(){if(document.hidden||!S.flugh||!S.temp||now()<wtLauf||now()-wahlT<900)return;var t=now(),L=wtSoll.filter(function(a){var w=WT[a.icao];return!w||t-w.z>18e5}).slice(0,50);if(!L.length)return;wtLauf=t+15000;
 fetch("https://api.open-meteo.com/v1/forecast?latitude="+L.map(function(a){return a.lat.toFixed(2)}).join()+"&longitude="+L.map(function(a){return a.lon.toFixed(2)}).join()+"&current=temperature_2m,weather_code,is_day").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){if(!Array.isArray(j))j=[j];j.forEach(function(q,i){if(q&&q.current&&L[i]&&!((WT[L[i].icao]||{}).m>now()-54e5))WT[L[i].icao]={t:q.current.temperature_2m,c:q.current.weather_code,d:q.current.is_day,z:now()}});wtLauf=now()+1200;zeichne()}).catch(function(){wtLauf=now()+6e4})},700);

/* ---------- Länderzeichen: Militär mit Hoheitszeichen, alle anderen mit Flagge ---------- */
var BILD={};
function land(p){return p.mil&&/NATO/.test(p.op||"")&&p.cc==="lu"?"nato":p.cc}
function zUrl(p,b){var l=land(p);if(!l)return"";return p.mil&&HOHEIT[l]?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(HOHEIT[l]+".svg")+"?width="+b:"https://flagcdn.com/w40/"+(l==="nato"?"lu":l)+".png"}
function ladBild(u){var b=BILD[u];if(!b){b=BILD[u]={i:new Image(),ok:false,t:0};b.i.onload=function(){b.ok=b.i.naturalWidth>0};b.i.onerror=function(){delete BILD[u]};if(b.t<now())b.i.src=u}return b.ok?b.i:null}
/* mittig bei x,y, höchstens h hoch und 1,5 h breit */
function zeichenAn(p,x,y,h){var u=zUrl(p,60);if(!u)return 0;var i=ladBild(u);if(!i)return 0;var w=i.naturalWidth/i.naturalHeight*h;if(w>h*1.7){h*=h*1.7/w;w=h*i.naturalWidth/i.naturalHeight}
 if(land(p)==="nato"&&p.mil){cx.beginPath();cx.arc(x,y,h*.56,0,7);cx.fillStyle="#f2f6ff";cx.fill()}
 if(!p.mil){cx.fillStyle="rgba(4,9,24,.9)";cx.fillRect(x-w/2-1,y-h/2-1,w+2,h+2)}else{cx.shadowColor="rgba(4,9,24,.95)";cx.shadowBlur=4*R}
 cx.drawImage(i,x-w/2,y-h/2,w,h);cx.shadowBlur=0;return w}
function zeichenHtml(p){var u=S.land?zUrl(p,60):"";return u?'<img class="hz'+(land(p)==="nato"&&p.mil?" hell":"")+'" alt="" src="'+esc(u)+'" onerror="this.remove()">':flagge(p.cc)}

/* ---------- Spur des gewählten Flugzeugs ---------- */
function spur(t){if(sel.k!=="ac")return;var T=(sel.weg||[]).slice(),lz=T.length?T[T.length-1][2]:0;sel.sp.forEach(function(s){if(s[2]>lz+4000)T.push(s)});var o=ort(sel,t);T.push([o[0],o[1],t,sel.ft]);
 if(sel.route&&sel.route.zu&&!sel.grund){var a=sel.route.zu;bogen(o,[a.lat,a.lon])}
 cx.lineCap="round";cx.lineJoin="round";var v=null,P=[];for(var i=0;i<T.length;i++){var x=px((T[i][1]+180)/360),y=py(my(T[i][0]));if(v&&i<T.length-1&&Math.abs(x-v[0])+Math.abs(y-v[1])<1.6)continue;v=[x,y,T[i][3],T[i][2]];P.push(v)}
 for(var d=0;d<2;d++)for(i=1;i<P.length;i++){var A=P[i-1],B=P[i];if(Math.abs(A[0]-B[0])>proj.ws*.5)continue;var lk=B[3]-A[3]>6e5;if(lk&&!d)continue;cx.beginPath();cx.moveTo(A[0],A[1]);cx.lineTo(B[0],B[1]);cx.setLineDash(lk?[3,7]:[]);cx.lineWidth=d?2.6:5.4;cx.strokeStyle=d?hoehenFarbe(B[2]):"rgba(4,9,24,.75)";cx.stroke()}cx.setLineDash([])}
function bogen(a,b){var f1=a[0]*D,l1=a[1]*D,f2=b[0]*D,l2=b[1]*D,d=dist(a[0],a[1],b[0],b[1])/6371;if(d<.001)return;cx.beginPath();var vx=null;for(var i=0;i<=48;i++){var f=i/48,A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d),x=A*Math.cos(f1)*Math.cos(l1)+B*Math.cos(f2)*Math.cos(l2),y=A*Math.cos(f1)*Math.sin(l1)+B*Math.cos(f2)*Math.sin(l2),z=A*Math.sin(f1)+B*Math.sin(f2),la=Math.atan2(z,Math.hypot(x,y))/D,lo=Math.atan2(y,x)/D,X=px((lo+180)/360),Y=py(my(la));if(vx===null||Math.abs(X-vx)>proj.ws*.5)cx.moveTo(X,Y);else cx.lineTo(X,Y);vx=X}
 cx.setLineDash([2,7]);cx.lineWidth=1.8;cx.strokeStyle="rgba(214,226,255,.6)";cx.stroke();cx.setLineDash([])}

/* ---------- Zeichentakt: beim Ziehen mit der Karte, sonst sparsam ---------- */
map.on("render",zeichne);
(function takt(){requestAnimationFrame(takt);if(document.hidden)return;var z=map.getZoom(),ab=z>10?50:z>8?90:z>6?200:500;if(sel&&sel.k==="ac")ab=Math.min(ab,90);if(now()-bild>=ab){if(treu&&sel&&!map.isMoving()){var o=ort(sel,now());rahmen();var x=px((o[1]+180)/360),y=py(my(o[0])),m=mitte();if(Math.hypot(x-m[0],y-m[1])>.7){map.jumpTo({center:o.slice().reverse(),padding:pad()});return}}zeichne()}})();
function pad(){var b=$("blatt");if(b.hidden)return{top:0,bottom:0,left:0,right:0};return breit()?{left:400,right:0,top:0,bottom:0}:{top:100,bottom:Math.min(b.offsetHeight,H*.62),left:0,right:0}}
function mitte(){var p=pad();return[p.left+(W-p.left-p.right)/2,p.top+(H-p.top-p.bottom)/2]}
addEventListener("resize",function(){setTimeout(gross,60)});map.on("resize",gross);

/* ---------- Was wird wann abgefragt ---------- */
var KR=null,ZE={},letzt={mil:0,gov:0,not:0,sel:0,v:0},wahlT=0;
function ausschnitt(){var a=map.unproject([0,0]),b=map.unproject([W,H]),c=map.unproject([W/2,H/2]);return{n:a.lat,w:a.lng,s:b.lat,o:b.lng,c:c,r:Math.max(dist(c.lat,c.lng,a.lat,a.lng),dist(c.lat,c.lng,b.lat,b.lng))}}
function nurWelt(){return S.f.length&&S.f.indexOf("hil")<0}
function plan(){if(document.hidden||!W)return;var t=now(),A=ausschnitt();
 if(t-letzt.mil>(nurWelt()?25000:60000)){letzt.mil=t;auftrag("mil",5,["https://api.adsb.lol/v2/mil?_="+t]).then(function(j){var s=rein(j,15e4);if(s){weltOk.mil=now();listeNeu()}},function(){letzt.mil=now()-4e4})}
 if(t-letzt.gov>(nurWelt()?45000:120000)){letzt.gov=t;for(var i=0;i<VIP.length;i+=400)auftrag("gov"+i,4,uHex(VIP.slice(i,i+400).join(","))).then(function(j){if(rein(j,24e4)){weltOk.gov=now();listeNeu()}},function(){letzt.gov=now()-9e4})}
 if(t-letzt.not>18e4){letzt.not=t;auftrag("not",2,["https://api.adsb.lol/v2/sqk/7700?_="+t,"https://api.adsb.lol/v2/squawk/7700?_="+t]).then(function(j){if(rein(j,24e4)){weltOk.not=now();listeNeu()}},function(){letzt.not=now()-12e4})}
 if(sel&&sel.k==="ac"&&alter(sel,t)>9&&t-letzt.sel>9000){letzt.sel=t;auftrag("sel",8,uHex(sel.hex)).then(function(j){rein(j,6e4)},function(){})}
 if(nurWelt()&&A.r>600){KR=null;return}
 if(A.r<=455){var gut=KR&&dist(A.c.lat,A.c.lng,KR.la,KR.lo)+A.r<=KR.km+2;if(!gut&&t-wahlT<350)return;if(gut&&t-letzt.v<9000)return;if(!gut&&t-letzt.v<1500)return;
  var nm=Math.max(40,Math.min(250,Math.ceil(A.r*1.22/NM))),K={la:A.c.lat,lo:A.c.lng,km:nm*NM};letzt.v=t;
  auftrag("v",7,uKreis(K.la,K.lo,nm)).then(function(j){var s=rein(j,15e4);if(!s)return;var q=now();K.ok=q;KR=K;AC.forEach(function(p){if(!s.has(p.hex)&&p!==sel&&alter(p,q)>12){var o=ort(p,q);if(dist(o[0],o[1],K.la,K.lo)<K.km*.93)p.exp=Math.min(p.exp,q+15000)}})},function(){letzt.v=now()-6000})}
 else{KR=null;zellen(A,t)}}
/* Weite Ansicht: Rasterzellen nacheinander laden, Mitte zuerst */
var zellInfo="";
function zellen(A,t){if(t-wahlT<500)return;var L=[],dl=5.6;for(var r=Math.floor(Math.max(-72,A.s)/dl);r*dl<Math.min(76,A.n);r++){var la=(r+.5)*dl,n=Math.max(4,Math.round(360*Math.cos(la*D)/5.6)),dw=360/n;for(var c=Math.floor(A.w/dw);c*dw<A.o&&L.length<900;c++){var lo=(c+.5)*dw,id=r+"_"+((c%n)+n)%n;L.push({id:id,la:la,lo:lo,d:dist(la,lo,A.c.lat,A.c.lng)})}}
 var U={};L=L.filter(function(z){return U[z.id]?0:U[z.id]=1}).sort(function(a,b){return a.d-b.d});var alle=L.length;L=L.slice(0,26);var fertig=0,best=null,bw=0;
 L.forEach(function(z,i){var e=ZE[z.id],a=e?t-e.t:1e9;if(a<24e4&&!e.offen)fertig++;var min=e&&e.n===0?3e5:Math.max(7e4,L.length*5500);if(a<min)return;var w=(e?a/6e4:100)-i*.3;if(!best||w>bw){best=z;bw=w}});
 zellInfo=alle>26&&fertig>=26?"groß":fertig<L.length?fertig+"/"+L.length:"";
 var neuZ=best&&!ZE[best.id];if(best&&!Q.some(function(q){return q.id[0]==="z"})&&frei(t)<(neuZ?17:14)){var z=best,v=ZE[z.id];ZE[z.id]={t:t,n:v?v.n:1,offen:!v||v.offen};auftrag("z"+z.id,neuZ?6:3,uKreis(z.la,z.lo,235)).then(function(j){var s=rein(j,2e5);if(s)ZE[z.id]={t:now(),n:s.size}},function(){delete ZE[z.id]})}}
function aufraeumen(){var t=now();AC.forEach(function(p,h){if(p!==sel&&t>p.exp)AC.delete(h)})}
setInterval(function(){plan();aufraeumen();stat()},500);
map.on("move",function(){wahlT=now()});
map.on("moveend",function(){var c=map.unproject([W/2,H/2]);S.v={c:[wrap(c.lng),c.lat],z:map.getZoom()};clearTimeout(merk.t);merk.t=setTimeout(merk,800)});
map.on("dragstart",function(e){if(e.originalEvent&&treu){treu=false;blattWerte()}});
/* Beim Schließen oder Neuladen die bekannten Flugzeuge kurz merken, damit die Karte sofort wieder voll ist */
function sichern(){try{localStorage.setItem("nachtradar_z",JSON.stringify(zeiten));var L=[],t=now();AC.forEach(function(p){if(L.length<4000&&alter(p,t)<200)L.push([p.hex,+p.lat.toFixed(4),+p.lon.toFixed(4),Math.round(p.t),p.ft,p.gs,Math.round(p.tr),p.vr,p.cs,p.reg,p.ty,p.grund?1:0,p.ka,p.sq,p.fl||0,Math.round(p.exp)])});localStorage.setItem("nachtradar_ac",JSON.stringify({t:t,L:L,ZE:ZE}))}catch(e){try{localStorage.removeItem("nachtradar_ac")}catch(x){}}}
function holeAlte(){try{var j=JSON.parse(localStorage.getItem("nachtradar_ac")||"null"),t=now();if(!j||t<j.t||t-j.t>18e4)return;j.L.forEach(function(a){if(t-a[3]>24e4)return;var p={hex:a[0],lat:a[1],lon:a[2],t:a[3],ft:a[4],gs:a[5],tr:a[6],vr:a[7],cs:a[8],reg:a[9],ty:a[10],grund:!!a[11],ka:a[12],sq:a[13],exp:Math.max(a[15],t+9e4),sp:[],k:"ac",oat:null,ws:null,ziel:null};p.not=/^7[567]00$/.test(p.sq)?p.sq:"";p.cc=landVon(p.hex);einord(p,a[14]);p.form=FORM.wahl(p.ty,p.ka);AC.set(p.hex,p)});for(var k in j.ZE)if(!j.ZE[k].offen)ZE[k]=j.ZE[k];if(AC.size)netz.ok=Math.min(j.t,t)}catch(e){}}
addEventListener("pagehide",sichern);
document.addEventListener("visibilitychange",function(){if(document.hidden)sichern();else{letzt.v=letzt.mil=0;letzt.gov=Math.min(letzt.gov,now()-1e5);pumpe();plan();neuPruef()}});
addEventListener("online",function(){netz.txt="";netz.hart=0;pause=0;letzt.v=0;pumpe()});

/* ---------- Statuszeile ---------- */
function stat(){var pu=$("puls"),tx=$("stText"),t=now();if(netz.txt&&t-netz.ok>12000){pu.className="schlecht";tx.textContent=netz.txt;return}
 if(!netz.ok){pu.className="";tx.textContent="Verbinde …";return}
 pu.className=t-netz.ok<45000?"live":"";var s="<b>"+zahl(inBild)+"</b> "+(inBild===1?"Flugzeug":"Flugzeuge");if(!KR&&!nurWelt()){s+=zellInfo==="groß"?", Kartenmitte geladen":zellInfo?", lade Gebiet "+zellInfo:""}else if(nurWelt())s+=" weltweit geladen: "+zahl(anzahl());
 if(nurWelt())s="<b>"+zahl(inBild)+"</b> im Bild";else if(!KR&&/^0\//.test(zellInfo))s="Lade Flugzeuge …";if(tx.innerHTML!==s)tx.innerHTML=s}
function anzahl(){var n=0;AC.forEach(function(p){if(sichtbar(p))n++});return n}
var mT;function meldeWeg(){$("melde").classList.remove("zeig")}function melde(s,f,ms){var m=$("melde");m.textContent=s;m.onclick=function(){m.classList.remove("zeig");f&&f()};m.classList.add("zeig");clearTimeout(mT);mT=setTimeout(function(){m.classList.remove("zeig")},ms||5000)}

/* Besonderes in der Nähe */
setInterval(function(){if(!S.nah||document.hidden||body.classList.contains("gross")||!$("treffer").hidden||!$("ebenen").hidden||$("melde").classList.contains("zeig"))return;var h=heim(),t=now();AC.forEach(function(p){if((p.kat==="mil"||p.kat==="gov")&&!p.grund&&!gesehen[p.hex]&&alter(p,t)<40){var o=ort(p,t),d=dist(h[0],h[1],o[0],o[1]);if(d<120&&!$("melde").classList.contains("zeig")){gesehen[p.hex]=1;if(p!==sel)melde(KATN[p.kat]+" in deiner Nähe: "+name(p)+(p.ty?", "+typName(p.ty):"")+", "+km(d)+" entfernt",function(){waehle(p,1)},8000)}}})},4000);

/* ---------- Infoblatt ---------- */
function auf(html,zeig){var b=$("blatt");$("inhalt").innerHTML=html;$("inhalt").scrollTop=0;b.hidden=false;such.value="";$("suchx").hidden=true;body.classList.add("blatt");$("treffer").hidden=true;$("ebenen").hidden=true;$("bEb").setAttribute("aria-expanded","false")}
function gross_(g){if(g)meldeWeg();$("blatt").classList.toggle("gross",g);body.classList.toggle("gross",g)}
function schliess(){sel=null;treu=false;liste="";$("blatt").hidden=true;gross_(false);body.classList.remove("blatt");map.setPadding({top:0,bottom:0,left:0,right:0});zeichne()}
$("zu").onclick=schliess;
(function(){var y0=null,g=$("griff");g.onclick=function(){if(y0!=="zog")gross_(!$("blatt").classList.contains("gross"));y0=null};
 g.addEventListener("pointerdown",function(e){y0=e.clientY;try{g.setPointerCapture(e.pointerId)}catch(x){}});g.addEventListener("pointerup",function(e){if(typeof y0!=="number")return;var d=e.clientY-y0;if(d<-25){gross_(true);y0="zog"}else if(d>25){if($("blatt").classList.contains("gross"))gross_(false);else schliess();y0="zog"}})})();
function waehle(p,flug){meldeWeg();if(sel&&sel!==p&&!sel.weg)sel.wegT=0;Q=Q.filter(function(q){return q.id.slice(0,3)!=="weg"&&q.id!=="metar"});liste="";sel=p;treu=false;if(p.k==="ap")return hafen(p,flug);gross_(false);karteFlug(p);holWeg(p);holRoute(p);holFoto(p);letzt.sel=0;zuSehen(p,flug)}
function zuSehen(p,flug){var o=p.k==="ap"?[p.lat,p.lon]:ort(p,now());rahmen();var x=px((o[1]+180)/360),y=py(my(o[0])),q=pad(),z=map.getZoom();
 if(flug||x<q.left+30||x>W-60||y<q.top+30||y>H-q.bottom-40)map[flug&&dist(o[0],o[1],map.getCenter().lat,map.getCenter().lng)>4000?"jumpTo":"easeTo"]({center:[o[1],o[0]],zoom:flug?Math.max(z,p.k==="ap"?10.5:6.8):z,padding:q,duration:700});zeichne()}
function zl(a,b){return b?'<div class="zeile"><span>'+a+"</span><b>"+b+"</b></div>":""}
function karteFlug(p){var w=wer(p),rolle=p.vip?"Regierungs- und Staatsflüge":p.mil&&(ROLLE[p.ty]||ROLLB[p.ty]&&"Passagierjet für Truppe und Regierung"),m=[];
 if(p.not)m.push(["not",p.not==="7700"?"Notruf-Code 7700":p.not==="7600"?"Funkausfall 7600":"Code 7500"]);if(p.gov)m.push(["gov",p.vip?"Regierung":"Behörde"]);if(p.mil)m.push(["mil","Militär"]);if(p.kat==="pol")m.push(["pol","Polizei"]);if(p.kat==="res")m.push(["res","Rettung"]);
 auf("<h2>"+zeichenHtml(p)+"<span>"+esc(name(p))+"</span>"+m.map(function(x){return'<span class="marke c-'+x[0]+'">'+x[1]+"</span>"}).join("")+'</h2><div class="unter">'+esc(w||(p.cc?landName(p.cc):""))+'</div><div id="iR" class="c-'+p.kat+'"></div>'+
 '<div class="werte"><div><span>Höhe</span><b data-w="h"></b><small data-w="hf"></small></div><div><span>Tempo</span><b><i data-w="g"></i> km/h</b><small data-w="gk"></small></div><div><span id="iVn">Steigen</span><b data-w="v"></b><small data-w="vt"></small></div><div><span>Von dir</span><b data-w="d"></b><small data-w="dr"></small></div></div>'+
 '<div class="knoepfe"><button class="knopf" id="bTreu">Verfolgen</button><button class="knopf" id="bGanz">Ganzer Flug</button></div>'+
 '<div id="iF"></div><div id="iP" class="block"></div><div class="block">'+zl("Typ",esc(typName(p.ty)))+zl("Aufgabe",esc(rolle||""))+zl("Betreiber",esc(w))+zl("Registriert in",p.cc?flagge(p.cc)+esc(landName(p.cc)):"")+zl("Kennzeichen",esc(p.reg))+zl("Rufzeichen",esc(p.cs))+
 '<div class="zeile"><span>Richtung</span><b data-w="ri"></b></div><div class="zeile" id="zLuft"><span>Luft draußen</span><b data-w="lu"></b></div><div class="zeile"><span>Transponder-Code</span><b data-w="sq"></b></div>'+zl("Funk-Kennung",esc(p.hex.toUpperCase()))+'<div class="zeile"><span>Letztes Signal</span><b data-w="al"></b></div></div>');
 $("bTreu").onclick=function(){treu=!treu;if(treu)zuSehen(p,1);blattWerte()};$("bGanz").onclick=function(){ganz(p)};
 malRoute(p);malFoto(p);malProfil(p);blattWerte()}
function setz(k,v){var e=$("inhalt").querySelector('[data-w="'+k+'"]');if(e&&e.textContent!==v)e.textContent=v}
function blattWerte(){var p=sel;if(!p||p.k!=="ac")return;var t=now(),o=ort(p,t),h=heim(),m=p.ft==null?null:p.ft*.3048,a=alter(p,t),d=dist(h[0],h[1],o[0],o[1]),v=p.vr*.00508;
 setz("h",p.grund?"Boden":m==null?"?":zahl(Math.round(m/10)*10)+" m");setz("hf",p.grund||m==null?"":zahl(p.ft)+" Fuß");setz("g",zahl(p.gs*NM));setz("gk",zahl(p.gs)+" Knoten");
 var st=Math.abs(p.vr)<200||p.grund;$("iVn").textContent=st?"Steigen":p.vr>0?"Steigt":"Sinkt";setz("v",st?"0 m/s":zahl(Math.abs(v))+" m/s");setz("vt",st?p.grund?"am Boden":"hält Höhe":p.vr>0?"nach oben":"nach unten");
 setz("d",km(d));var b=(Math.atan2(Math.sin((o[1]-h[1])*D)*Math.cos(o[0]*D),Math.cos(h[0]*D)*Math.sin(o[0]*D)-Math.sin(h[0]*D)*Math.cos(o[0]*D)*Math.cos((o[1]-h[1])*D))/D+360)%360;setz("dr",richt(b));
 setz("ri","nach "+richt(p.tr)+", "+Math.round(p.tr)+"°");setz("sq",p.sq||"keiner");setz("al",a<3?"gerade eben":a<100?"vor "+Math.round(a)+" Sekunden":"vor "+Math.round(a/60)+" Minuten");
 var lu=[];if(p.oat!=null&&!p.grund)lu.push(p.oat+" °C");if(p.ws!=null&&!p.grund)lu.push("Wind "+zahl(p.ws*NM)+" km/h aus "+richt(p.wd||0));$("zLuft").hidden=!lu.length;setz("lu",lu.join(", "));
 var T=$("bTreu");T.setAttribute("aria-pressed",treu);T.textContent=treu?"Folge gerade":"Verfolgen";if(p.route&&p.route.zu&&t-(p.rT||0)>5000||p.weg&&t-(p.rT||0)>15000)malRoute(p)}
setInterval(function(){if(!document.hidden)blattWerte()},1000);
function ganz(p){treu=false;var o=ort(p,now()),L=[[o[1],o[0]]];(p.weg||[]).forEach(function(w){L.push([w[1],w[0]])});p.sp.forEach(function(w){L.push([w[1],w[0]])});if(p.route&&p.route.zu)L.push([p.route.zu.lon,p.route.zu.lat]);if(p.route&&p.route.von)L.push([p.route.von.lon,p.route.von.lat]);
 /* über die Datumsgrenze hinweg zusammenhalten */
 var b=new maplibregl.LngLatBounds();L.forEach(function(q){var l=q[0];while(l-o[1]>180)l-=360;while(l-o[1]<-180)l+=360;b.extend([l,q[1]])});map.setPadding({top:0,bottom:0,left:0,right:0});var q=pad();map.fitBounds(b,{padding:{top:q.top+30,bottom:q.bottom+30,left:q.left+30,right:70},maxZoom:10,duration:900});blattWerte()}

/* Strecke: Datenbank von adsb.lol, sonst adsbdb.com. Passt der Ort nicht dazu, wird sie nicht als sicher gezeigt. */
var RC={};
function holRoute(p){var cs=p.cs;if(!cs||p.mil||!/^[A-Z]{2,3}\d/.test(cs)){p.route=null;return}if(RC[cs]){p.route=RC[cs];passt(p);malRoute(p);return}p.route={lade:1};
 var ab=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})},f=function(a){return{icao:a.icao||a.icao_code,iata:a.iata||a.iata_code,ort:stadt(a.location||a.municipality||a.name),n:a.name,lat:+(a.lat||a.latitude),lon:+(a.lon||a.longitude),cc:a.countryiso2||a.country_iso_name}};
 ab("https://vrs-standing-data.adsb.lol/routes/"+cs.slice(0,2)+"/"+encodeURIComponent(cs)+".json").then(function(j){if(!j._airports||j._airports.length<2)throw 0;return j._airports.map(f)}).catch(function(){return ab("https://api.adsbdb.com/v0/callsign/"+encodeURIComponent(cs)).then(function(j){var r=j.response.flightroute;return[f(r.origin),f(r.destination)]})})
 .then(function(L){RC[cs]={L:L}},function(){RC[cs]={L:[]}}).then(function(){p.route=RC[cs];passt(p);malRoute(p);zeichne()})}
function passt(p){var r=p.route;if(!r||!r.L)return;r=p.route={L:r.L};var o=ort(p,now()),b=null;for(var i=0;i+1<r.L.length;i++){var a=r.L[i],c=r.L[i+1],g=dist(a.lat,a.lon,c.lat,c.lon),d1=dist(a.lat,a.lon,o[0],o[1]),d2=dist(c.lat,c.lon,o[0],o[1]),um=d1+d2-g;
  /* Flugrichtung mit einbeziehen, falls mehrere Etappen in Frage kommen */
  var z=um+(!p.grund&&d2>60&&d1>60&&Math.abs(((Math.atan2(Math.sin((c.lon-o[1])*D)*Math.cos(c.lat*D),Math.cos(o[0]*D)*Math.sin(c.lat*D)-Math.sin(o[0]*D)*Math.cos(c.lat*D)*Math.cos((c.lon-o[1])*D))/D-p.tr+540)%360)-180)>100?500+g*.5:0);if(!b||z<b.z)b={z:z,von:a,zu:c,g:g}}
 if(b&&b.z<Math.max(150,b.g*.3)){r.von=b.von;r.zu=b.zu;r.g=b.g}else if(b)r.falsch=1}
/* Startflughafen aus der aufgezeichneten Spur: nur wenn sie am Boden oder tief direkt bei einem Flughafen beginnt */
function startAusSpur(p){var T=p.weg;if(!T||T.length<3)return null;var i=0;while(i<T.length-1&&T[i][3]===0)i++;var q=T[Math.max(0,i-1)],b=null;if(q[3]==null)return null;
 AP.forEach(function(a){if(Math.abs(a.lat-q[0])>.12||Math.abs(a.lon-q[1])>.25)return;var d=dist(a.lat,a.lon,q[0],q[1]);if(d<7&&(!b||d<b.d))b={d:d,a:a}});
 return b&&(q[3]===0||q[3]-b.a.el<2500)?b.a:null}
function malRoute(p){if(sel!==p||!$("iR"))return;p.rT=now();var r=p.route||{},e=$("iR"),o=ort(p,now()),lade=r.lade,voll=!!r.zu,spur=voll?null:startAusSpur(p),von=voll?r.von:spur,zu=voll?r.zu:null;
 /* am Boden ohne bekannte Strecke: der Startpunkt der Spur wäre nur der jetzige Standort */
 if(!voll&&p.grund)von=null;
 var sucht=!lade&&!voll&&!p.weg&&!p.wegF&&p.wegT&&!p.grund,f=function(x,w){var la=lade||sucht&&w==="Start";return x?'<div class="iata">'+esc(x.iata||x.icao)+"</div><small>"+flagge(x.cc)+esc(x.ort)+"</small>":'<div class="iata na">'+(la?"…":"N/A")+"</div><small>"+(la?"wird gesucht":w+" unbekannt")+"</small>"};
 var h='<div class="strecke"><div>'+f(von,"Start")+'</div><div class="mitte">'+(voll?km(r.g):'<svg viewBox="-12 -12 24 24"><path d="M11 0L4 1.6 -2 10H-5L-2 1.6-7 1.6-9 4.5H-11L-9.5 0-11-4.5H-9L-7-1.6-2-1.6-5-10H-2L4-1.6Z"/></svg>')+'</div><div class="re">'+f(zu,"Ziel")+"</div>";
 if(voll){var a=dist(von.lat,von.lon,o[0],o[1]),b=dist(zu.lat,zu.lon,o[0],o[1]),q=Math.max(0,Math.min(1,a/(a+b||1))),min=p.gs>120&&!p.grund?b/(p.gs*NM)*60+(b>60?8:2):0;
  h+='<div class="balken"><i style="width:'+(q*100).toFixed(1)+'%"></i><svg viewBox="-12 -12 24 24" style="left:'+(q*100).toFixed(1)+'%"><path d="M11 0L4 1.6 -2 10H-5L-2 1.6-7 1.6-9 4.5H-11L-9.5 0-11-4.5H-9L-7-1.6-2-1.6-5-10H-2L4-1.6Z"/></svg></div><small>'+km(a)+' geflogen</small><span></span><small class="re">'+(min?"noch "+km(b)+", Landung ca. "+uhr(now()+min*6e4):"noch "+km(b))+"</small>"}
 else if(von)h+='<small class="ganz">Start aus der Flugspur abgelesen, '+km(dist(von.lat,von.lon,o[0],o[1]))+" entfernt</small>";
 e.innerHTML=h+"</div>"}

/* Foto: planespotters.net, mit Fotograf und Link */
function holFoto(p){if(p.foto!==undefined){malFoto(p);return}p.foto=null;if(p.hex[0]==="~"){beispiel(p);return}var g=function(u){return fetch("https://api.planespotters.net/pub/photos/"+u).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){return j.photos&&j.photos[0]})};
 g("hex/"+p.hex).then(function(f){return f||(p.reg?g("reg/"+encodeURIComponent(p.reg)):null)}).then(function(f){var b=f&&(f.thumbnail_large||f.thumbnail||{}).src;if(!b||!/^https:\/\//.test(b)||!/^https:\/\/www\.planespotters\.net\//.test(f.link||""))throw 0;p.foto={b:b,l:f.link,t:"Foto: "+f.photographer+", planespotters.net",a:"Foto dieses Flugzeugs"};malFoto(p)}).catch(function(){beispiel(p)})}
/* Kein eigenes Foto: freies Bild desselben Typs von Wikimedia Commons, deutlich als Beispiel beschriftet */
var BSP={};
function beispiel(p){var k=p.ty+(p.mil?"m":"");if(!p.ty||!DTYP[p.ty]){return}var ti=p.mil&&WIKIMIL[p.ty]||WIKI[p.ty]||typName(p.ty);
 if(!BSP[k])BSP[k]=fetch("https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=name&redirects=1&format=json&origin=*&titles="+encodeURIComponent(ti)).then(function(r){return r.json()}).then(function(j){var q=j.query.pages,x=q[Object.keys(q)[0]].pageimage;if(!x||/\.svg$/i.test(x))throw 0;
  return fetch("https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata%7Curl&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=640&format=json&origin=*&titles="+encodeURIComponent("File:"+x))}).then(function(r){return r.json()}).then(function(j){var q=j.query.pages,i=q[Object.keys(q)[0]].imageinfo[0],m=i.extmetadata||{},au=m.Artist?new DOMParser().parseFromString(m.Artist.value,"text/html").body.textContent.trim().replace(/\s+/g," ").slice(0,60):"";
   if(!/^https:\/\/[a-z]+\.wikimedia\.org\//.test(i.thumburl)||!/^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl))throw 0;return{b:i.thumburl,l:i.descriptionurl,t:[au,m.LicenseShortName&&m.LicenseShortName.value,"Wikimedia Commons"].filter(Boolean).join(", "),a:"Beispielfoto "+typName(p.ty),bsp:1}});
 BSP[k].then(function(f){p.foto=f;malFoto(p)},function(){delete BSP[k]})}
function malFoto(p){if(sel!==p||!$("iF")||!p.foto)return;var f=p.foto;$("iF").innerHTML='<a class="foto" target="_blank" rel="noopener" href="'+esc(f.l)+'"><img alt="'+esc(f.a)+'" src="'+esc(f.b)+'" onerror="this.parentNode.remove()">'+(f.bsp?'<em>Beispielfoto, gleicher Typ</em>':"")+"<span>"+esc(f.t)+"</span></a>"}

/* Weg seit dem Start: Aufzeichnung von adsb.lol */
function holWeg(p){if(p.wegT&&now()-p.wegT<12e4||p.hex[0]==="~"){malProfil(p);return}p.wegT=now();var u="https://adsb.lol/data/traces/"+p.hex.slice(-2)+"/trace_",f="_"+p.hex+".json?_="+now(),teile={};p.wegF=0;
 var fertig=function(){var a=teile.full||[],b=teile.recent||[],l=a.length?a[a.length-1][2]:0,T=a.concat(b.filter(function(x){return x[2]>l+500}));
  /* nur der aktuelle Flug: ab letzter Etappe oder langer Pause am Boden */
  var s=0;for(var i=1;i<T.length;i++){if(T[i][5]&2||(T[i][2]-T[i-1][2]>18e5&&(T[i-1][3]===0||(T[i-1][3]||0)<4000)))s=i}T=T.slice(s);
  if(T.length>1){p.weg=T;malRoute(p);malProfil(p);zeichne()}};
 var hole=function(w,prio){return auftrag("weg"+w,prio,[u+w+f,u+w+f]).then(function(j){if(!j||!Array.isArray(j.trace))return;var b=Number(j.timestamp)*1000;teile[w]=j.trace.filter(function(x){return typeof x[1]==="number"&&typeof x[2]==="number"}).map(function(x){return[x[1],x[2],b+x[0]*1000,x[3]==="ground"?0:typeof x[3]==="number"?x[3]:null,x[4],x[6]||0]});fertig()},function(){})};
 /* Den neuesten Teil nur nachladen, wenn die große Aufzeichnung nicht bis jetzt reicht */
 hole("full",9.2).then(function(){var a=teile.full,l=a&&a.length?a[a.length-1][2]:0;if(sel===p&&now()-l>75000)return hole("recent",9)}).then(function(){p.wegF=1;if(!p.weg)p.wegT=now()-9e4;malRoute(p);wegInfo(p)});malRoute(p);wegInfo(p)}
function wegInfo(p){if(sel!==p||!$("iP")||p.weg)return;$("iP").innerHTML='<small class="hinweis">'+(p.wegF?"Für diesen Flug gibt es noch keine aufgezeichnete Spur.":"Lade die Flugspur …")+"</small>"}
function malProfil(p){if(sel!==p||!$("iP")||!p.weg)return;var T=p.weg,a=T[0][2],e=T[T.length-1][2],mx=0,i;T.forEach(function(x){if(x[3]>mx)mx=x[3]});if(e-a<12e4||mx<500){$("iP").innerHTML="";return}
 var st="",n=140,step=Math.max(1,Math.floor(T.length/n)),P=[];for(i=0;i<T.length;i+=step)if(T[i][3]!=null)P.push([(T[i][2]-a)/(e-a)*340,70-T[i][3]/mx*60,T[i][3]]);for(i=1;i<P.length;i++)st+='<path d="M'+P[i-1][0].toFixed(1)+" "+P[i-1][1].toFixed(1)+"L"+P[i][0].toFixed(1)+" "+P[i][1].toFixed(1)+'" stroke="'+hoehenFarbe(P[i][2])+'"/>';
 if(P.length<3){$("iP").innerHTML="";return}var fl="M"+P[0][0].toFixed(1)+" 74"+P.map(function(q){return"L"+q[0].toFixed(1)+" "+q[1].toFixed(1)}).join("")+"L"+P[P.length-1][0].toFixed(1)+" 74Z",s0=null;for(i=1;i<T.length;i++)if(T[i][3]>0&&T[i-1][3]===0){s0=T[i][2];break}
 $("iP").innerHTML='<svg class="profil" viewBox="0 0 340 76" preserveAspectRatio="none" role="img" aria-label="Höhenverlauf"><path d="'+fl+'" fill="rgba(140,170,255,.12)" stroke="none"/>'+st+'</svg><small><span>'+(s0?"Gestartet "+uhr(s0):"Seit "+uhr(a))+"</span><span>Höhenverlauf, höchstens "+zahl(Math.round(mx*.3048/100)*100)+" m</span></small>"}

/* ---------- Flughafen ---------- */
/* Messwerte des Flughafens (METAR) gehen immer vor dem Vorhersagemodell */
var MET="https://aviationweather.gov/api/data/metar?ids=";
function messung(m){var a=API[m.icaoId];if(!a||typeof m.temp!=="number"||now()-m.obsTime*1000>9e6)return;var x=String(m.wxString||""),c=(m.clouds||[]).map(function(q){return q.cover}).join(),
 k=/TS/.test(x)?95:/FZ(RA|DZ)/.test(x)?66:/SHSN/.test(x)?85:/SN|SG|PL/.test(x)?73:/SHRA|GR|GS/.test(x)?80:/RA/.test(x)?63:/DZ/.test(x)?53:/FG/.test(x)?45:/OVC|OVX|VV/.test(c)?3:/BKN/.test(c)?3:/SCT/.test(c)?2:/FEW/.test(c)?1:0,t=m.obsTime*1000;
 WT[a.icao]={t:m.temp,c:k,d:SONNE.hoehe(a.lat,a.lon,now())>-.8?1:0,z:now(),m:t,x:/BR|HZ/.test(x)&&k<4?"Dunst":""}}
function hafenJetzt(a){var w=WT[a.icao];if(sel!==a||!$("iV")||!w)return;var y=wmo(w.c,w.d);$("iV").innerHTML='<div class="jetzt"><span>'+wHtml(y[0])+"</span><b>"+zahl(w.t)+" °C</b><small>"+y[1]+(w.x?", "+w.x:"")+"<br>"+(w.m?"gemessen "+uhr(w.m)+" Uhr":w.f!=null?"gefühlt "+zahl(w.f)+" °C":"")+"</small></div>"}
/* Vorschau: aktuelles Bild und die nächsten Stunden von Open-Meteo */
function hafenVor(a){fetch("https://api.open-meteo.com/v1/forecast?latitude="+a.lat+"&longitude="+a.lon+"&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,weather_code,is_day,precipitation_probability&forecast_hours=16&daily=sunrise,sunset&forecast_days=1&timezone=auto").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){var c=j.current;var v=WT[a.icao];if(!v||!v.m||now()-v.z>36e5)WT[a.icao]={t:c.temperature_2m,c:c.weather_code,d:c.is_day,z:now(),f:c.apparent_temperature};if(sel!==a||!$("iV"))return;hafenJetzt(a);
  var h=j.hourly,s="";for(var i=2;i<h.time.length&&i<16;i+=2){var x=wmo(h.weather_code[i],h.is_day[i]),p=h.precipitation_probability&&h.precipitation_probability[i];s+="<div><small>"+esc(h.time[i].slice(11,13))+" Uhr</small><span>"+wHtml(x[0])+"</span><b>"+zahl(h.temperature_2m[i])+"°</b><small>"+(p>=10?p+" %":"&nbsp;")+"</small></div>"}
  $("iS").innerHTML='<div class="stunden">'+s+"</div><p class=\"hinweis\">Sonnenaufgang "+esc(j.daily.sunrise[0].slice(11))+", Sonnenuntergang "+esc(j.daily.sunset[0].slice(11))+" Uhr Ortszeit. Vorhersage: Open-Meteo.</p>";
  var z=$("zZeit");z.hidden=false;z.querySelector("b").textContent=new Date(now()+j.utc_offset_seconds*1000).toISOString().slice(11,16)+" Uhr"}).catch(function(){})}
/* Foto aus dem Wikipedia-Artikel, bevorzugt Luftbild oder Außenansicht */
var HB={},HNEIN=/logo|map|karte|plan\b|diagram|icon|flag|coat|wappen|seal|symbol|chart|route|layout|crash|accident|memorial|statue|portrait|\b1[89]\d\d\b/i;
function hafenBild(a){if(!a.wiki)return;var m=/^([a-z]{2,3}):(.+)$/.exec(a.wiki),host=m?m[1]:"en",ti=m?m[2]:a.wiki,k=a.icao;
 if(!HB[k])HB[k]=fetch("https://"+host+".wikipedia.org/w/api.php?action=query&redirects=1&format=json&origin=*&prop=pageimages%7Cimages&piprop=name&imlimit=100&titles="+encodeURIComponent(ti)).then(function(r){return r.json()}).then(function(j){var p=j.query.pages[Object.keys(j.query.pages)[0]],pi=(p.pageimage||"").replace(/_/g," "),L=[pi].concat((p.images||[]).map(function(i){return i.title.replace(/^[^:]*:/,"")})).filter(function(x,i,A){return x&&A.indexOf(x)===i&&/\.jpe?g$/i.test(x)&&!HNEIN.test(x)}).slice(0,40);if(!L.length)throw 0;
   return fetch("https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=size%7Curl%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=960&format=json&origin=*&titles="+encodeURIComponent(L.map(function(x){return"File:"+x}).join("|"))).then(function(r){return r.json()}).then(function(q){var b=null;Object.keys(q.query.pages).forEach(function(n){var f=q.query.pages[n],i=f.imageinfo&&f.imageinfo[0],x=f.title.slice(5);if(!i||i.width<700||i.width<i.height*1.15)return;
     var w=(x===pi?2.5:0)+(/aerial|luftbild|from (the )?air|vista a[eé]rea|panorama|overview/i.test(x)?3.5:0)+(/apron|vorfeld|tower|runway|exterior|building|gebäude/i.test(x)?2:0)+(/airport|flughafen|aeroport|aeropuerto|terminal|lufthavn|flygplats|lotnisko/i.test(x)?1.5:0)-(/inside|interior|hall|lounge|check|gate|departure|abflug|arrival|concourse|station|bahnhof|train|metro|\bbus|covid|shop|security|baggage|exposure/i.test(x)?3:0)-(i.width>i.height*3?3:0);if(!b||w>b.w)b={w:w,i:i}});
     if(!b)throw 0;var i=b.i,e=i.extmetadata||{},au=e.Artist?new DOMParser().parseFromString(e.Artist.value,"text/html").body.textContent.trim().replace(/\s+/g," ").slice(0,60):"";if(!/^https:\/\/[a-z]+\.wikimedia\.org\//.test(i.thumburl)||!/^https:\/\/commons\.wikimedia\.org\//.test(i.descriptionurl))throw 0;return{b:i.thumburl,l:i.descriptionurl,t:[au,e.LicenseShortName&&e.LicenseShortName.value,"Wikimedia Commons"].filter(Boolean).join(", "),a:"Foto von "+a.n}})});
 HB[k].then(function(f){a.foto=f;malFoto(a)},function(){})}
function hafen(a,flug){gross_(false);auf("<h2><span>"+esc(a.iata||a.icao)+'</span></h2><div class="unter">'+flagge(a.cc)+esc(a.n)+'</div><div id="iV"></div><div id="iW" class="wetter">Hole die Messwerte …</div><div id="iS"></div><div id="iF"></div><div id="iN" class="block"></div><div class="block">'+zl("Ort",esc(a.ort))+zl("Land",esc(landName(a.cc)))+'<div class="zeile" id="zZeit" hidden><span>Ortszeit</span><b></b></div>'+zl("Kürzel",esc([a.iata,a.icao].filter(Boolean).join(" / ")))+zl("Höhe über dem Meer",zahl(a.el*.3048)+" m")+zl("Von dir",km(dist(heim()[0],heim()[1],a.lat,a.lon)))+"</div>");
 hafenJetzt(a);hafenVor(a);hafenBild(a);
 zuSehen(a,flug);nahe(a);if(!/^[A-Z]{4}$/.test(a.icao)){$("iW").textContent="";return}
 auftrag("metar",9,[MET+a.icao+"&format=json"]).then(function(j){var m=Array.isArray(j)?j[0]:null;if(!m)throw 0;messung(m);if(sel!==a||!$("iW"))return;var w=[];if(m.wspd!=null)w.push(m.wspd?"Wind "+zahl(m.wspd*NM)+" km/h"+(typeof m.wdir==="number"?" aus "+richt(m.wdir):""):"windstill");
  if(m.visib!=null){var s=parseFloat(m.visib);w.push("Sicht "+(/\+/.test(m.visib)||s>=6?"über 10 km":km(s*1.609)))}if(m.altim)w.push("Luftdruck "+zahl(m.altim)+" hPa");$("iW").textContent=w.join(", ");hafenJetzt(a)}).catch(function(){if(sel===a&&$("iW"))$("iW").textContent=""})}
function nahe(a){if(sel!==a||!$("iN"))return;var t=now(),L=[];AC.forEach(function(p){var o=ort(p,t),d=dist(o[0],o[1],a.lat,a.lon);if(d<45)L.push([d,p])});L.sort(function(x,y){return x[0]-y[0]});
 $("iN").innerHTML='<div class="unter" style="margin:0 0 4px">Gerade im Umkreis von 45 km</div>'+(L.length?"":'<div class="leer">Kein Flugzeug mit Signal.</div>');L.slice(0,14).forEach(function(x){var p=x[1];$("iN").appendChild(reihe(p,p.grund?"am Boden":p.vr<-300?"sinkt":p.vr>300?"steigt":"",km(x[0])))})}
setInterval(function(){if(sel&&sel.k==="ap"&&!document.hidden)nahe(sel)},9000);

/* ---------- Listen ---------- */
function reihe(p,extra,re){var b=document.createElement("button");b.className="reihe";var c=document.createElement("canvas");c.width=c.height=60;var x=c.getContext("2d");x.translate(30,30);x.scale(2,2);x.rotate(.7);FORM.zeichne(x,p.form,FARBE[p.kat],9.5,p.form==="heli"?.5:null,false);b.appendChild(c);
 var m=document.createElement("span");m.innerHTML="<b>"+zeichenHtml(p)+esc(name(p))+"</b><small>"+esc([typName(p.ty),wer(p)].filter(Boolean).join(", ")||"Unbekannter Typ")+"</small>";b.appendChild(m);var r=document.createElement("span");r.className="r";r.innerHTML="<b>"+re+"</b>"+esc(extra||"");b.appendChild(r);b.onclick=function(){var q=AC.get(p.hex);if(q)waehle(q,1);else melde("Dieses Flugzeug sendet gerade nicht mehr.")};return b}
var liste="",weltOk={mil:0,gov:0,not:0},filterL="";
function welt(k){sel=null;treu=false;liste=k||"mil";auf('<h2>Weltweit unterwegs</h2><div class="reiter"><button data-r="mil" class="c-mil">Militär</button><button data-r="gov" class="c-gov">Regierung</button><button data-r="not" class="c-not">Notruf</button></div><div id="iL"></div>');gross_(true);
 $("inhalt").querySelectorAll("[data-r]").forEach(function(b){b.onclick=function(){liste=b.dataset.r;$("inhalt").scrollTop=0;listeNeu()}});listeNeu();zeichne()}
function listeNeu(){if(!liste||!$("iL"))return;$("inhalt").querySelectorAll("[data-r]").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.r===liste)});var t=now(),h=heim(),L=[];
 AC.forEach(function(p){if(liste==="mil"?p.mil:liste==="gov"?p.vip||p.gov:p.sq==="7700"){if(p.grund&&liste!=="gov")return;var o=ort(p,t);L.push([dist(h[0],h[1],o[0],o[1]),p])}});L.sort(function(a,b){return(a[1].grund?1:0)-(b[1].grund?1:0)||a[0]-b[0]});
 var e=$("iL"),f=document.createDocumentFragment(),k=document.createElement("div");k.className="unter";k.style.margin="0 6px 4px";k.textContent=!weltOk[liste]&&!L.length?"":liste==="not"?"Code 7700, manchmal auch nur ein Test oder Versehen":zahl(L.length)+" mit Signal, die nächsten zuerst";f.appendChild(k);
 if(!L.length){var l=document.createElement("div");l.className="leer";l.textContent=!weltOk[liste]?"Wird geladen …":liste==="not"?"Gerade sendet niemand den Notruf-Code 7700.":"Gerade ist keines mit Signal unterwegs.";f.appendChild(l)}
 L.slice(0,250).forEach(function(x){f.appendChild(reihe(x[1],x[1].grund?"am Boden":x[1].ft!=null?zahl(Math.round(x[1].ft*.03048)*10)+" m hoch":"",km(x[0])))});var y=$("inhalt").scrollTop;e.replaceChildren(f);$("inhalt").scrollTop=y}
$("bWelt").onclick=function(){if(liste)schliess();else welt(S.f[0]==="gov"?"gov":"mil")};

/* ---------- Suche ---------- */
var such=$("such"),suT;
function norm(s){return String(s||"").toUpperCase().replace(/[\s\-+]/g,"")}
function suche(){var q=norm(such.value),e=$("treffer");$("suchx").hidden=!such.value;if(q.length<2){e.hidden=true;return}
 var A=[],h=heim(),t=now(),m=/^([A-Z0-9]{2})(\d{1,4}[A-Z]?)$/.exec(q),alt=m&&DIA[m[1]]?DIA[m[1]]+m[2]:"";
 AC.forEach(function(p){var c=norm(p.cs),r=norm(p.reg),s=c===q||r===q||alt&&c===alt?0:c.indexOf(q)===0||r.indexOf(q)===0||alt&&c.indexOf(alt)===0?1:p.ty===q?2:q.length>2&&(norm(typName(p.ty)).indexOf(q)>=0||norm(wer(p)).indexOf(q)>=0)?3:p.hex.toUpperCase()===q?0:9;if(s<9){var o=ort(p,t);A.push([s,dist(h[0],h[1],o[0],o[1]),p])}});A.sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});
 var P=AP.map(function(a){var s=a.iata===q||a.icao===q?0:norm(a.ort).indexOf(q)===0?1:q.length>2&&(norm(a.n).indexOf(q)>=0||norm(a.ort).indexOf(q)>=0)?2:9;return[s,-a.g,a]}).filter(function(x){return x[0]<9}).sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});if(P.length&&P[0][0]===0)P=P.filter(function(x){return x[0]<2});P=P.slice(0,A.length?4:8);
 var f=document.createDocumentFragment();A.slice(0,12).forEach(function(x){var r=reihe(x[2],x[2].grund?"am Boden":"",km(x[1])),o=r.onclick;r.onclick=function(){such.blur();e.hidden=true;o()};f.appendChild(r)});
 P.forEach(function(x){var a=x[2],b=document.createElement("button");b.className="reihe";b.innerHTML='<span class="ap"><svg viewBox="0 0 24 24"><path d="M4 21h16M9 21V9h6v12M8 5h8l-1 4H9z"/></svg></span><span><b>'+esc((a.iata||a.icao)+" "+a.ort)+"</b><small>"+esc(a.n)+'</small></span><span class="r">'+flagge(a.cc)+"</span>";b.onclick=function(){such.blur();e.hidden=true;waehle(a,1)};f.appendChild(b)});
 if(/\d/.test(q)&&q.length>2){var w=document.createElement("button");w.className="reihe";w.innerHTML='<span class="ap"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 2.6 3 14.4 0 17M12 3.5c-3 2.6-3 14.4 0 17"/></svg></span><span><b>Weltweit nach „'+esc(such.value.trim())+"“ suchen</b><small>Flugnummer oder Kennzeichen</small></span><span></span>";w.onclick=function(){weltSuche(q,alt)};f.appendChild(w)}
 else if(!A.length&&!P.length){var l=document.createElement("div");l.className="leer";l.textContent="Nichts gefunden. Mit Flugnummer oder Kennzeichen kannst du auch weltweit suchen.";f.appendChild(l)}
 e.replaceChildren(f);e.hidden=false}
function weltSuche(q,alt){var roh_=such.value.trim().toUpperCase().replace(/\s/g,""),e=$("treffer");e.innerHTML='<div class="leer">Suche weltweit …</div>';var U=[];if(alt)U.push(LOL+"callsign/"+alt);if(/^[A-Z0-9]{3,8}$/.test(q))U.push(LOL+"callsign/"+q);U.push(LOL+"reg/"+encodeURIComponent(roh_));if(/^[0-9A-F]{6}$/.test(q))U.push(LOL+"hex/"+q.toLowerCase());
 var offen=U.length,da=false,geht=0;U.forEach(function(u,i){auftrag("su"+i,9.5,[u+"?_="+now()]).then(function(j){geht++;var s=rein(j,12e4);if(s&&s.size&&!da){da=true;e.hidden=true;such.blur();waehle(AC.get(s.values().next().value),1)}},function(){}).then(function(){if(!--offen&&!da)e.innerHTML='<div class="leer">'+(geht?"Gerade sendet kein Flugzeug mit dieser Nummer. Manche Fluggesellschaften funken unter einem anderen Rufzeichen als auf dem Ticket, dann hilft das Kennzeichen.":"Die Suche ist gerade nicht erreichbar, bitte gleich noch einmal versuchen.")+"</div>"})})}
such.oninput=function(){clearTimeout(suT);suT=setTimeout(suche,140)};such.onfocus=suche;such.onkeydown=function(e){if(e.key==="Enter"){var b=$("treffer").querySelector(".reihe");if(b)b.click()}if(e.key==="Escape"){such.blur();$("treffer").hidden=true}};
$("suchx").onclick=function(){such.value="";suche();such.focus()};

/* ---------- Bedienung ---------- */
function chips(){document.querySelectorAll("#chips button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.f==="alle"?!S.f.length:S.f.indexOf(b.dataset.f)>=0)})}
$("chips").onclick=function(e){var b=e.target.closest("button");if(!b)return;var f=b.dataset.f,i=S.f.indexOf(f);if(f==="alle")S.f=[];else if(i>=0)S.f.splice(i,1);else S.f.push(f);chips();merk();zeichne();if(nurWelt()){letzt.mil=Math.min(letzt.mil,now()-2e4)}stat()};
function finde(x,y,r){var b=null,bd=r;for(var i=treffer.length-1;i>=0;i--){var o=treffer[i],d=Math.hypot(o.x-x,o.y-y)+(o.ap?9:0);if(d<bd){bd=d;b=o}}return b}
map.on("click",function(e){such.blur();$("treffer").hidden=true;if(!$("ebenen").hidden){ebZu();return}var o=finde(e.point.x,e.point.y,28);if(o&&o.p.k==="sonne")melde("Hier steht die Sonne gerade genau senkrecht am Himmel.");else if(o)waehle(o.p);else if(sel||liste)schliess()});
if(matchMedia("(hover:hover)").matches)map.on("mousemove",function(e){map.getCanvas().style.cursor=finde(e.point.x,e.point.y,20)?"pointer":""});
$("bPlus").onclick=function(){map.zoomIn()};$("bMinus").onclick=function(){map.zoomOut()};
function holOrt(){var hin=function(){var h=heim();treu=false;map.easeTo({center:[h[1],h[0]],zoom:Math.max(8,Math.min(10,map.getZoom())),padding:pad(),duration:800})},b=$("bOrt");if(!navigator.geolocation){hin();return}
 b.classList.add("sucht");navigator.geolocation.getCurrentPosition(function(p){b.classList.remove("sucht");S.home=[+p.coords.latitude.toFixed(4),+p.coords.longitude.toFixed(4)];S.homeT=now();merk();hin();melde("Standort aktualisiert.",null,2500)},function(){b.classList.remove("sucht");hin();melde(S.home?"Standort gerade nicht verfügbar, ich nehme den letzten.":"Standort nicht freigegeben, ich nehme die Dresdner Altstadt.")},{enableHighAccuracy:true,timeout:12000,maximumAge:0})}
$("bOrt").onclick=holOrt;
function ortText(){if(!S.home)return"Dresdner Altstadt";if(!S.homeT)return"gespeichert";var d=new Date(S.homeT),h=d.toDateString()===new Date().toDateString();return"von "+(h?"heute":d.toLocaleDateString("de-DE",{day:"numeric",month:"long"}))+", "+uhr(S.homeT)}
var EB=[["namen","Flugnummern (außer Militär)"],["land","Länderzeichen"],["flugh","Flughäfen"],["temp","Temperaturen an Flughäfen"],["ringe","Entfernungsringe"],["boden","Flugzeuge am Boden"],["tag","Tag und Nacht"],["regen","Regenradar"],["nah","Melden, wenn Militär oder Regierung in der Nähe ist"]];
/* Ein Tipp blendet alle Temperaturen aus oder ein */
function tempKnopf(){var an=S.temp&&S.flugh,b=$("bTemp");b.setAttribute("aria-pressed",an);b.title=an?"Temperaturen ausblenden":"Temperaturen einblenden";b.setAttribute("aria-label",b.title)}
$("bTemp").onclick=function(){var an=!(S.temp&&S.flugh);S.temp=an;if(an)S.flugh=true;merk();tempKnopf();ebZu();zeichne();melde(an?"Temperaturen eingeblendet.":"Temperaturen ausgeblendet.",null,1800)};
tempKnopf();
function ebZu(){$("ebenen").hidden=true;$("bEb").setAttribute("aria-expanded","false")}
$("bEb").onclick=function(){meldeWeg();var e=$("ebenen");if(!e.hidden){ebZu();return}e.innerHTML='<div class="ortz"><span>Dein Standort<small>'+ortText()+'</small></span><button class="knopf" id="bOrt2">Aktualisieren</button></div>'+EB.map(function(x){return"<label>"+x[1]+'<input type="checkbox" data-s="'+x[0]+'"'+(S[x[0]]?" checked":"")+"></label>"}).join("")+'<div class="hoehe">Nur über <b id="hT"></b><input type="range" id="hR" min="0" max="12" step="1" value="'+S.hmin+'" aria-label="Mindesthöhe"></div><p>Flugdaten: adsb.fi und adsb.lol. Strecken: adsb.lol, adsbdb.com. Fotos: planespotters.net, Wikimedia Commons. Regen: RainViewer. Wetter: Messwerte von aviationweather.gov, Vorhersage Open-Meteo. Fassung '+VER+".</p>";
 $("bOrt2").onclick=function(){ebZu();holOrt()};var hz=function(){$("hT").textContent=S.hmin?zahl(S.hmin*1000)+" m":"alle Höhen"};hz();$("hR").oninput=function(){S.hmin=+this.value;hz();merk();zeichne()};e.onchange=function(v){var k=v.target.dataset.s;if(!k)return;S[k]=v.target.checked;if(k==="temp"&&S.temp&&!S.flugh){S.flugh=true;e.querySelector('[data-s="flugh"]').checked=true}merk();tempKnopf();if(k==="regen")regen();if(k==="tag"){map.triggerRepaint();ortsfarben()}zeichne()};e.hidden=false;$("bEb").setAttribute("aria-expanded","true")};
addEventListener("keydown",function(e){if(e.target===such)return;if(e.key==="Escape"){if(!$("ebenen").hidden)ebZu();else schliess()}if(e.key==="/"){e.preventDefault();such.focus()}});

/* ---------- Regenradar (RainViewer) ---------- */
function regen(){if(!map.isStyleLoaded()&&!map.getSource("o")){map.once("load",regen);return}var weg=function(){if(map.getLayer("regen"))map.removeLayer("regen");if(map.getSource("regen"))map.removeSource("regen")};if(!S.regen){weg();return}
 fetch("https://api.rainviewer.com/public/weather-maps.json").then(function(r){return r.json()}).then(function(j){var l=j.radar.past[j.radar.past.length-1];if(!S.regen)return;weg();map.addSource("regen",{type:"raster",tiles:[j.host+l.path+"/256/{z}/{x}/{y}/2/1_1.png"],tileSize:256,maxzoom:7});map.addLayer({id:"regen",type:"raster",source:"regen",paint:{"raster-opacity":.45}},map.getLayer("grenze")?"grenze":undefined)}).catch(function(){melde("Das Regenradar ist gerade nicht erreichbar.")})}
setInterval(function(){if(S.regen&&!document.hidden)regen()},6e5);

/* ---------- Neue Fassung ---------- */
var VER=(document.querySelector('meta[name="fassung"]')||{}).content||"?";
function neuPruef(){fetch("fassung.txt?"+now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){t=t.trim();if(/^\d+$/.test(t)&&+t>+VER)$("neu").hidden=false,$("neu").onclick=function(){location.replace(location.pathname+"?f="+t)}}).catch(function(){})}
setTimeout(neuPruef,4000);

holeAlte();chips();gross();if(S.regen)regen();plan();
window.__r={AC:AC,S:S,map:map,waehle:waehle,netz:netz,zeiten:function(){return zeiten},Q:function(){return Q},sel:function(){return sel},rein:rein};
})();
