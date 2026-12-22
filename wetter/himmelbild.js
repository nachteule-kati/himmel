/* Startbild: Himmel über dem Ort, Blick nach Süden. Sonne, Mond, Planeten und Sterne stehen an der gerechneten Stelle,
   Wolken, Regen, Schnee und Nebel folgen den Wetterdaten. Für Orte in ORTB steht davor ein Foto, sonst nur Himmel. */
var HB=(function(){
"use strict";
var R=Math.PI/180,A=window.Astronomy,box,cS,cV,gl,prog,U={},tex,W=0,H=0,yH=0,S=null,back=document.createElement("canvas"),bx=back.getContext("2d"),
 stadt=document.createElement("canvas"),vx,mond=new Image(),sichtbar=true,laeuft=false,letzt=0,t0=performance.now(),tropf=[],blitz=0,blitzN=0,K=355,a0=32,ruhig=matchMedia("(prefers-reduced-motion:reduce)"),L={};
mond.onload=function(){if(S)neu()};mond.src="../bilder/mond.png";
function mix(a,b,f){return a+(b-a)*f}function m3(a,b,f){return[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)]}
function cl(x,a,b){return x<a?a:x>b?b:x}function weich(a,b,x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)}
function rgb(c,a){return"rgba("+Math.round(c[0])+","+Math.round(c[1])+","+Math.round(c[2])+","+(a==null?1:a)+")"}
function hex(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
/* Himmelsfarben nach Sonnenhöhe: oben, Mitte, Horizont */
var FARB=[[-18,"#040a1c","#0a1636","#17264f"],[-11,"#071030","#122250","#2a3767"],[-6,"#0f1e4a","#2b3a70","#7a5a78"],[-2,"#1d3468","#5d5c8c","#d98a63"],[2,"#2c4f8a","#8288a8","#eeb07c"],[8,"#33649f","#7ba3c9","#cbd2d2"],[25,"#2b64a8","#6ea3d3","#b5d0e2"],[60,"#2560aa","#639dd4","#a9cde6"]].map(function(z){return[z[0],hex(z[1]),hex(z[2]),hex(z[3])]});
function farben(h){for(var i=1;i<FARB.length;i++)if(h<=FARB[i][0]){var f=cl((h-FARB[i-1][0])/(FARB[i][0]-FARB[i-1][0]),0,1);return[1,2,3].map(function(k){return m3(FARB[i-1][k],FARB[i][k],f)})}return FARB[FARB.length-1].slice(1)}
/* stereografisch, Mitte im Süden (auf der Südhalbkugel im Norden) */
function proj(az,alt){var d=(az-(S.lat<0?0:180))*R,h=alt*R,n=1+Math.sin(a0*R)*Math.sin(h)+Math.cos(a0*R)*Math.cos(h)*Math.cos(d);if(n<.35)return null;
 return[W/2+K*2*Math.cos(h)*Math.sin(d)/n,yH-K*2*Math.tan(a0*R/2)-K*2*(Math.cos(a0*R)*Math.sin(h)-Math.sin(a0*R)*Math.cos(h)*Math.cos(d))/n]}
function ort(b,d){var o=new A.Observer(S.lat,S.lon,120),e=A.Equator(b,d,o,true,true),h=A.Horizon(d,o,e.ra,e.dec,"normal");return{az:h.azimuth,alt:h.altitude,ra:e.ra,dec:e.dec}}

/* Mond mit richtiger Phase. hell = Richtung zur beleuchteten Seite (Bogenmaß, 0 = rechts), dreh = Drehung der Mondkarte */
function mondMalen(c,x,y,r,anteil,hell,dreh,erd){c.save();c.translate(x,y);
 if(mond.complete&&mond.naturalWidth){c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip();c.globalAlpha=erd==null?.1:erd;c.rotate(dreh);c.drawImage(mond,-r,-r,2*r,2*r);c.restore()}
 c.save();c.rotate(hell);c.beginPath();c.arc(0,0,r,-Math.PI/2,Math.PI/2);var a=r*(2*anteil-1);c.ellipse(0,0,Math.abs(a)+.001,r,0,Math.PI/2,-Math.PI/2,a<0);c.closePath();c.clip();c.rotate(-hell);
 c.fillStyle="#e9e2cf";c.fillRect(-r,-r,2*r,2*r);if(mond.complete&&mond.naturalWidth){c.rotate(dreh);c.globalCompositeOperation="multiply";c.filter&&(c.filter="brightness(1.75) contrast(.85)");c.drawImage(mond,-r,-r,2*r,2*r)}
 c.restore();c.restore()}

function himmelMalen(){
 var d=S.zeit,so=ort("Sun",d),h=so.alt,F=farben(h),q=back.width/W;L.h=h;L.F=F;
 bx.setTransform(q,0,0,q,0,0);var g=bx.createLinearGradient(0,0,0,yH);g.addColorStop(0,rgb(F[0]));g.addColorStop(.58,rgb(F[1]));g.addColorStop(1,rgb(F[2]));bx.fillStyle=g;bx.fillRect(0,0,W,H);
 var p=proj(so.az,h),da=((so.az-(S.lat<0?0:180)+540)%360)-180,sx=p?cl(p[0],-40,W+40):da<0?-40:W+40,sy=p?cl(p[1],46,yH+30):yH;L.sx=sx;L.sy=sy;
 if(h>-9){var st=weich(-9,0,h)*(1-weich(12,35,h)*.55),rr=Math.max(W,360)*.85;g=bx.createRadialGradient(sx,sy,0,sx,sy,rr);g.addColorStop(0,h<6?"rgba(255,176,104,"+.75*st+")":"rgba(255,244,214,"+.6*st+")");g.addColorStop(.35,h<6?"rgba(240,130,90,"+.28*st+")":"rgba(255,240,214,"+.2*st+")");g.addColorStop(1,"rgba(255,200,150,0)");bx.fillStyle=g;bx.fillRect(0,0,W,H)}
 var sterne=weich(-6,-14,h);
 if(sterne>0){var lst=(A.SiderealTime(d)*15+S.lon)*R,sl=Math.sin(S.lat*R),co=Math.cos(S.lat*R),i,s,ha,de,al,az,z,r;
  for(i=0;i<STERNE.length;i++){s=STERNE[i];ha=lst-s[0]*R;de=s[1]*R;var sa=Math.sin(de)*sl+Math.cos(de)*co*Math.cos(ha);if(sa<.01)continue;al=Math.asin(sa);az=Math.atan2(-Math.cos(de)*Math.sin(ha),Math.sin(de)*co-Math.cos(de)*sl*Math.cos(ha))/R;z=proj((az+360)%360,al/R);if(!z||z[0]<-5||z[0]>W+5||z[1]<-5)continue;
   r=cl(1.75-.29*s[2],.42,2.3);var b=s[3],fa=b<0?"190,212,255":b<.6?"236,242,255":b<1.2?"255,240,214":"255,214,170";bx.globalAlpha=sterne*cl(1.05-s[2]*.15,.3,1)*weich(0,9,al/R);
   if(s[2]<1.6){g=bx.createRadialGradient(z[0],z[1],0,z[0],z[1],r*4);g.addColorStop(0,"rgba("+fa+",.55)");g.addColorStop(1,"rgba("+fa+",0)");bx.fillStyle=g;bx.fillRect(z[0]-r*4,z[1]-r*4,r*8,r*8)}
   bx.fillStyle="rgb("+fa+")";bx.beginPath();bx.arc(z[0],z[1],r,0,7);bx.fill()}
  bx.globalAlpha=1}
 if(h<-3)["Venus","Jupiter","Mars","Saturn"].forEach(function(n){var o=ort(n,d);if(o.alt<1)return;var z=proj(o.az,o.alt);if(!z)return;var r=n==="Venus"?2.9:n==="Jupiter"?2.6:1.9,fa=n==="Mars"?"255,176,130":n==="Saturn"?"255,232,186":"255,250,236",a=weich(-3,-8,h);
  var g=bx.createRadialGradient(z[0],z[1],0,z[0],z[1],r*4.5);g.addColorStop(0,"rgba("+fa+","+.6*a+")");g.addColorStop(1,"rgba("+fa+",0)");bx.fillStyle=g;bx.fillRect(z[0]-14,z[1]-14,28,28);bx.fillStyle="rgba("+fa+","+a+")";bx.beginPath();bx.arc(z[0],z[1],r,0,7);bx.fill()});
 /* Sonne */
 if(h>-1&&p){g=bx.createRadialGradient(sx,sy,0,sx,sy,34);g.addColorStop(0,"rgba(255,253,240,1)");g.addColorStop(.36,"rgba(255,246,214,1)");g.addColorStop(.46,"rgba(255,232,170,.5)");g.addColorStop(1,"rgba(255,226,160,0)");bx.fillStyle=g;bx.fillRect(sx-34,sy-34,68,68)}
 /* Mond */
 var mo=ort("Moon",d);L.mondhell=0;if(mo.alt>-1){var il=A.Illumination("Moon",d).phase_fraction,z=proj(mo.az,mo.alt);L.mondhell=il*weich(-1,20,mo.alt)*weich(-2,-10,h);
  if(z){var m1=mo.alt*R,s1=so.alt*R,dz=(so.az-mo.az)*R,be=Math.atan2(Math.sin(dz)*Math.cos(s1),Math.cos(m1)*Math.sin(s1)-Math.sin(m1)*Math.cos(s1)*Math.cos(dz)),ha=(A.SiderealTime(d)*15+S.lon-mo.ra*15)*R,de=mo.dec*R,qa=Math.atan2(Math.sin(ha),Math.tan(S.lat*R)*Math.cos(de)-Math.sin(de)*Math.cos(ha)),r=13;
   var na=weich(4,-8,h);g=bx.createRadialGradient(z[0],z[1],r*.8,z[0],z[1],r*6);g.addColorStop(0,"rgba(255,244,214,"+(.34*il*na)+")");g.addColorStop(1,"rgba(255,244,214,0)");bx.fillStyle=g;bx.fillRect(z[0]-90,z[1]-90,180,180);
   bx.globalAlpha=mix(.6,1,na);mondMalen(bx,z[0],z[1],r,il,be-Math.PI/2,qa,na*.12);bx.globalAlpha=1}}
}

/* ---------- Ortsfotos mit freigestelltem Himmel (Nachweise in LIESMICH.md und unten in der App) ----------
   km = Umkreis, in dem das Foto gilt. Ausschnitte g (PC) und k (Handy) sowie Horizont hz und Wiese w in Bildpunkten der Vorlage.
   ab = Sonnenhöhe, unter der dieses Bild gilt; dunkel = Farbe, mit der es in tiefer Nacht abgedunkelt wird; mx = höchster Anteil am Startbild */
var ORTB=[
 {n:"Dresden",lat:51.052,lon:13.739,km:14,mx:.72,b:[
  {f:"dresden-nacht",ab:-1.2,g:[0,0,3840,880],k:[461,0,2995,880],hz:546,dunkel:[214,218,236],w:[[0,880],[768,867],[1728,818],[2880,757],[3840,704]],q:["Nacht","Kolossos","Elberadweg-pano-DSC06346_Dresden_Altstadt_bei_Nacht.jpg","by/3.0"]},
  {f:"dresden-tag",g:[0,0,3840,880],k:[461,0,2995,880],hz:546,w:[[0,827],[768,792],[1536,735],[2688,717],[3840,695]],q:["Tag","Ad Meskens","Dresden_Skyline_03.JPG","by-sa/4.0"]}]},
 {n:"Berlin",lat:52.52,lon:13.405,km:24,mx:.95,b:[
  {f:"berlin-nacht",ab:-1.2,g:[0,40,2739,1200],k:[380,40,2600,1260],hz:884,dunkel:[206,210,230],q:["Nacht","abbilder","Blick_von_der_Fischerinsel_auf_Berlin_-_Flickr_-_abbilder.jpg","by/2.0"]},
  {f:"berlin-tag",g:[0,40,2972,960],k:[440,40,2420,900],hz:641,q:["Tag","ArildV","Berlin_Mitte_June_2023_01.jpg","by-sa/4.0"]}]},
 {n:"Papstdorf",lat:50.897,lon:14.127,km:5,mx:.72,b:[
  {f:"papstdorf-tag",g:[0,60,3339,800],k:[1080,60,2620,850],hz:560,dunkel:[66,80,126],w:[[0,612],[1113,622],[1900,642],[2730,630],[3339,588]],q:["","SchiDD","Papstdorf-Blick-6.jpg","by-sa/4.0"]}]},
 {n:"Fehmarn",lat:54.45,lon:11.17,km:14,mx:.52,b:[
  {f:"fehmarn-abend",ab:4,g:[0,20,2530,949],k:[240,20,2100,900],hz:70,dunkel:[92,106,156],q:["Abend","Thomas Woodtli","Fehmarn_(28694150125).jpg","by-sa/2.0"]},
  {f:"fehmarn-tag",g:[0,30,2530,949],k:[240,30,1940,880],hz:85,q:["Tag","Thomas Woodtli","Fehmarn_(28694161535).jpg","by-sa/2.0"]}]},
 {n:"Heringsdorf",lat:53.954,lon:14.168,km:2,mx:.52,b:[
  {f:"heringsdorf-nacht",ab:-1.2,mx:.86,g:[0,220,1895,1130],k:[60,230,1660,1080],hz:762,dunkel:[178,186,214],q:["Nacht","Ivan Záruba","Seebrücke_Heringsdorf_(204453787).jpeg","by/3.0"]},
  {f:"heringsdorf-tag",g:[0,110,3339,1040],k:[430,110,2480,1030],hz:336,q:["Tag","hh oldman","Heringsdorf,_Germany_-_panoramio_(9).jpg","by/3.0"]}]},
 /* Volarice: Die Ortsdatenbank nennt das Dorf im Gebirge (566 m), das Foto zeigt den Strand. strand = dorthin verlegen */
 {n:"Volarice",lat:44.916,lon:14.914,km:5,mx:.72,strand:"Strand bei Senj, Kroatien",b:[
  {f:"volarice-tag",g:[0,195,2000,808],k:[760,195,2000,808],hz:347,dunkel:[84,98,146],eigen:1}]}];
var FOTO={},BO=null,BI=null,BA=null;
function bildOrt(la,lo){for(var i=0;i<ORTB.length;i++){var o=ORTB[i];if(Math.hypot((la-o.lat)*111.2,(lo-o.lon)*111.2*Math.cos(la*R))<o.km)return o}return null}
function foto(n){var k=n+(W<820?"-klein":"-gross"),f=FOTO[k];if(!f){f=FOTO[k]=new Image();f.onload=function(){f.da=1;if(S&&BI&&BI.f===n)neu()};f.src=k+".webp"}return f}
function stadtMalen(){L.stadt=false;if(!BI)return;var f=foto(BI.f);if(!f.da)return;
 var q=Math.min(devicePixelRatio||1,3),hs=L.hs,c,nachts=BI.ab===-1.2;stadt.width=Math.round(W*q);stadt.height=Math.round(hs*q);c=stadt.getContext("2d");c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,hs);c.imageSmoothingQuality="high";c.drawImage(f,0,0,W,hs);L.stadt=true;
 function ton(farbe,art){c.globalCompositeOperation=art||"multiply";c.fillStyle=farbe;c.fillRect(0,0,W,hs)}
 /* Schneedecke auf den Wiesen */
 if(S.decke>=.01&&BI.w){var yo=1e9,X=function(p){return(p[0]-BA[0])/(BA[2]-BA[0])*W},Y=function(p){return(p[1]-BA[1])/(BA[3]-BA[1])*hs};BI.w.forEach(function(p){yo=Math.min(yo,Y(p))});var g=c.createLinearGradient(0,yo,0,yo+(hs-yo)*.3),w=nachts?"70,88,132":"232,238,248",a=cl((BO.n==="Papstdorf"?.5:.34)+S.decke*2,.4,BO.n==="Papstdorf"?.74:.62);g.addColorStop(0,"rgba("+w+","+a*.35+")");g.addColorStop(1,"rgba("+w+","+a+")");c.fillStyle=g;c.beginPath();var P=BI.w;c.moveTo(X(P[0]),Y(P[0]));P.forEach(function(p){c.lineTo(X(p),Y(p))});c.lineTo(X(P[P.length-1]),hs+2);c.lineTo(X(P[0]),hs+2);c.fill()}
 var tr=weich(.45,1,S.tief),nah=1-weich(1,11,L.h),tz=weich(-3,-12,L.h);
 if(!nachts){if(tr>0)ton("rgba(128,134,146,"+.5*tr+")","saturation");ton(rgb(m3([255,255,255],[176,184,200],tr*.75)));if(nah>0&&BI.ab==null)ton(rgb(m3([255,255,255],m3([255,206,164],[196,190,204],tr),nah*.85*(1-tz))));if(nah>0&&BI.ab==null)ton(rgb(m3([255,255,255],[150,146,168],(1-weich(-1.2,5,L.h))*(1-tz))))}
 if(BI.dunkel&&tz>0){var mh=(L.mondhell||0)*(1-S.tief)*.45;ton(rgb(m3([255,255,255],BI.dunkel.map(function(v){return Math.min(255,v*(nachts?1:1+mh))}),tz)))}
 /* Blenden wirken auch auf den freien Himmel, deshalb am Ende wieder ausstanzen */
 c.globalCompositeOperation="destination-in";c.drawImage(f,0,0,W,hs);c.globalCompositeOperation="source-over"}
function nachweis(la,lo){var o=bildOrt(la,lo);if(!o)return"";if(o.b[0].eigen)return"Foto "+o.n+": eigene Aufnahme, nicht zur Weitergabe freigegeben.";return"Fotos "+o.n+", bearbeitet: "+o.b.slice().reverse().map(function(b){var q=b.q;return(q[0]?q[0]+" ":"")+'<a href="https://commons.wikimedia.org/wiki/File:'+encodeURI(q[2])+'">'+q[1]+'</a>, <a href="https://creativecommons.org/licenses/'+q[3]+'">CC '+q[3].toUpperCase().replace("/"," ")+"</a>"}).join(". ")+"."}

/* ---------- Wolken (WebGL) ---------- */
var FS="precision highp float;uniform vec2 r;uniform float t,tief,hoch,yh,nebel,blitz,nacht;uniform vec2 so,wind;uniform vec3 hl,sc,hz;uniform sampler2D bild;"+
"float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*13.7);}"+
"float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
"float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s;}"+
"void main(){vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y);vec3 c=texture2D(bild,p/r).rgb;float e=clamp((yh-p.y)/yh,0.,1.);float d=1./(e*1.5+.24);vec2 q=vec2((p.x-r.x*.5)/yh*d*1.7,d*2.1);"+
"vec2 sd=normalize(vec2(so.x-p.x,(so.y-p.y)*.6)+.001);float na=exp(-length((p-so)/yh)*2.4);"+
"float ci=fb(vec2(q.x*.55+q.y*.35,q.y*1.9)+wind*t*.35+3.);float ca=smoothstep(mix(.66,.3,hoch),.86,ci)*min(1.,hoch*1.5)*.6;c=mix(c,mix(sc,hl,.86)+hl*na*.25,ca);"+
"vec2 w=q*1.25+wind*t;float a=fb(w),b=fb(w+vec2(-sd.x,sd.y)*.16);float th=mix(.80,.06,pow(tief,.8));float al=smoothstep(th,th+mix(.20,.34,tief),a)*smoothstep(0.,.06,tief);float li=clamp(.52+(a-b)*3.4-(a-th)*.42*(1.-tief*.75),0.,1.);"+
"vec3 wo=mix(sc,hl,li)+hl*na*.35*(1.-tief*.7);wo+=vec3(.16,.105,.06)*nacht*(1.-e)*(1.-e);wo+=blitz*vec3(.5,.55,.8)*(.4+a);wo=mix(wo,hz,(1.-e)*(1.-e)*.35);c=mix(c,wo,al*.96);c+=blitz*.12;"+
"float ne=nebel*mix(.35,1.,pow(1.-e,1.5))*(.82+.3*fb(vec2(q.x*.6+t*.012,e*3.)));c=mix(c,mix(hz,hl,.35)*.92,clamp(ne,0.,.96));c+=(h(gl_FragCoord.xy+fract(t))-.5)/170.;gl_FragColor=vec4(c,1);}";
function glAn(){try{gl=cS.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:"low-power"})}catch(e){gl=null}if(!gl)return false;
 function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(x));return null}return x}
 var v=sh(gl.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"),f=sh(gl.FRAGMENT_SHADER,FS);if(!v||!f){gl=null;return false}
 prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);gl.useProgram(prog);var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 ["r","t","tief","hoch","yh","nebel","blitz","nacht","so","wind","hl","sc","hz","bild"].forEach(function(n){U[n]=gl.getUniformLocation(prog,n)});tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);[[10240,9729],[10241,9729],[10242,33071],[10243,33071]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1])});return true}
function licht(){var h=L.h,tg=weich(-3,9,h),da=weich(-9,-1,h)*(1-weich(3,12,h)),na=weich(-4,-12,h),m=L.mondhell||0,
 hl=m3([.17+.2*m,.21+.22*m,.36+.24*m],[.84,.88,.93],tg),sc=m3([.055,.075,.155],[.42,.48,.58],tg);hl=m3(hl,[.93,.62,.47],da*.75);sc=m3(sc,[.27,.24,.37],da*.7);
 var dk=1-.34*cl(S.regen/2.5+(S.gewitter?.7:0),0,1)-.1*weich(.75,1,S.tief);if(S.art==="schnee")dk=Math.max(dk,.86);L.hl=hl.map(function(v){return v*dk});L.sc=sc.map(function(v){return v*dk});L.na=na;
 var g=(L.hl[0]*.3+L.hl[1]*.4+L.hl[2]*.3);L.hz=m3(L.F[2].map(function(v){return v/255}),[g*.86,g*.9,g*.97],weich(.3,1,S.tief)*.8)}
function glMalen(t){if(!gl)return;var q=cS.width/W;gl.viewport(0,0,cS.width,cS.height);gl.uniform2f(U.r,cS.width,cS.height);gl.uniform1f(U.t,t);gl.uniform1f(U.tief,S.tief);gl.uniform1f(U.hoch,S.hoch);gl.uniform1f(U.yh,yH*q);gl.uniform1f(U.nebel,S.nebel);gl.uniform1f(U.blitz,blitz);gl.uniform1f(U.nacht,L.na);gl.uniform2f(U.so,L.sx*q,L.sy*q);
 var v=cl(S.wind,3,60)*.00042;gl.uniform2f(U.wind,-v*Math.sin((S.windr-180)*R)*(S.lat<0?-1:1)*-1,v*.35);gl.uniform3fv(U.hl,L.hl);gl.uniform3fv(U.sc,L.sc);gl.uniform3fv(U.hz,L.hz);gl.uniform1i(U.bild,0);gl.drawArrays(gl.TRIANGLES,0,3)}

/* ---------- Vordergrund: Stadt, Fluss, Regen, Schnee, Nebel ---------- */
function vorn(t,dt){var q=cV.width/W,tg=weich(-5,5,L.h);vx.setTransform(q,0,0,q,0,0);vx.clearRect(0,0,W,H);
 if(!gl){vx.globalAlpha=S.tief*.75;vx.fillStyle=rgb(L.hz.map(function(v){return v*235}));vx.fillRect(0,0,W,H);vx.globalAlpha=1}
 var g;if(L.stadt)vx.drawImage(stadt,0,L.oben,W,L.hs);
 if(S.nebel>.02){var nc=m3(L.hz,L.hl,.3).map(function(v){return v*240}),a=L.stadt?L.oben-10:H*.55;g=vx.createLinearGradient(0,a,0,H);g.addColorStop(0,rgb(nc,0));g.addColorStop(.4,rgb(nc,.55*S.nebel));g.addColorStop(1,rgb(nc,.85*S.nebel));vx.fillStyle=g;vx.fillRect(0,a,W,H-a)}
 /* weicher Übergang in die Seite */
 var ub=L.stadt?cl(L.hs*.2,26,64):120;g=vx.createLinearGradient(0,H-ub,0,H);g.addColorStop(0,"rgba(10,21,48,0)");g.addColorStop(.55,"rgba(10,21,48,.55)");g.addColorStop(1,"rgb(10,21,48)");vx.fillStyle=g;vx.fillRect(0,H-ub,W,ub+1);
 /* Niederschlag */
 var re=S.regen,sch=S.art==="schnee",mi=S.art==="schneeregen";if(re>0){var N=Math.round(cl(26+re*(sch?95:36),sch?70:26,sch?200:190)*cl(W/390,1,2.4));while(tropf.length<N)tropf.push({x:Math.random(),y:Math.random(),z:.35+Math.random()*.65,p:Math.random()*7,s:Math.random()});tropf.length=N;
  var win=cl(S.wind,0,60)/60*(Math.sin(S.windr*R)>0?-1:1),hell=mix(.42,.62,tg);
  tropf.forEach(function(d){var fl=sch||mi&&d.s<.45;if(fl){d.y+=dt*(.07+.09*d.z);d.x+=dt*(win*.16+Math.sin(t*.9+d.p)*.018)}else{d.y+=dt*(1.15+.75*d.z);d.x+=dt*win*.55}
   if(d.y>1){d.y=-.04;d.x=Math.random()*1.3-.15}if(d.x<-.15)d.x+=1.3;if(d.x>1.15)d.x-=1.3;var X=d.x*W,Y=d.y*H,fa=1-weich(.86,1,d.y);
   if(fl){vx.fillStyle="rgba(244,248,255,"+(.35+.6*d.z)*fa+")";vx.beginPath();vx.arc(X,Y,.7+2*d.z*d.z,0,7);vx.fill()}
   else{var l=(8+13*d.z)*(S.art==="hagel"?.3:1);vx.strokeStyle="rgba(196,220,255,"+hell*d.z*fa+")";vx.lineWidth=S.art==="hagel"?2.4:.6+.8*d.z;vx.beginPath();vx.moveTo(X,Y);vx.lineTo(X-win*l*.5,Y-l);vx.stroke()}})}
}
function bild(jetzt){if(!laeuft)return;requestAnimationFrame(bild);var dt=jetzt-letzt;if(dt<31)return;letzt=jetzt;dt=Math.min(dt,100)/1000;var t=(jetzt-t0)/1000;
 if(S.gewitter&&!ruhig.matches){if(jetzt>blitzN){blitz=.75;blitzN=jetzt+5000+Math.random()*9000}else blitz=blitz>.01?blitz*.86:0}else blitz=0;glMalen(t);vorn(t,dt)}
function schalten(){var an=!!S&&sichtbar&&!document.hidden&&W>0;if(an&&ruhig.matches){glMalen(40);vorn(40,.4);laeuft=false;return}if(an&&!laeuft){laeuft=true;letzt=performance.now()-40;requestAnimationFrame(bild)}else if(!an)laeuft=false}
function groesse(){if(!box)return;var w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;W=w;H=h;K=Math.max(355,Math.min(W/2.4,H*.95));var q=Math.min(devicePixelRatio||1,2);
 cV.width=Math.round(W*q);cV.height=Math.round(H*q);var g=Math.min(1,900/W)*.9;cS.width=Math.round(W*g);cS.height=Math.round(H*g);var bq=Math.min(q,1800/W);back.width=Math.round(W*bq);back.height=Math.round(H*bq);if(S)neu()}
/* Passendes Bild wählen, Horizont festlegen. Auf breiten Schirmen wird unten etwas abgeschnitten */
function lage(){BO=bildOrt(S.lat,S.lon);BI=null;if(!BO){yH=H;return}var h=ort("Sun",S.zeit).alt,i;for(i=0;i<BO.b.length;i++)if(BO.b[i].ab==null||h<BO.b[i].ab){BI=BO.b[i];break}
 var kl=W<820,hs,ab;BA=kl?BI.k:BI.g;hs=W*(BA[3]-BA[1])/(BA[2]-BA[0]);ab=kl?0:Math.max(hs*.08,hs-H*(BI.mx||BO.mx));L.hs=hs;L.oben=Math.round(H-hs+ab);yH=L.oben+hs*(BI.hz-BA[1])/(BA[3]-BA[1])}
function neu(){if(!W||!S)return;lage();himmelMalen();licht();stadtMalen();if(gl){gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,back)}else{var c=cS.getContext("2d");c&&c.drawImage(back,0,0,cS.width,cS.height)}laeuft=false;setTimeout(schalten,0)}
return{start:function(el){box=el;cS=el.querySelector(".hsky");cV=el.querySelector(".hvor");vx=cV.getContext("2d");glAn();cS.addEventListener("webglcontextlost",function(e){e.preventDefault()});cS.addEventListener("webglcontextrestored",function(){glAn();neu()});
  new ResizeObserver(groesse).observe(el);new IntersectionObserver(function(e){sichtbar=e[0].isIntersecting;schalten()}).observe(el);document.addEventListener("visibilitychange",schalten);groesse()},
 setze:function(s){S=Object.assign({lat:51.05,lon:13.74,zeit:new Date(),stunde:12,tief:.3,hoch:.3,regen:0,art:"regen",gewitter:false,nebel:0,wind:10,windr:270,decke:0},s);if(!W)groesse();else neu()},
 mond:mondMalen,nachweis:nachweis,hat:function(la,lo){return!!bildOrt(la,lo)},strand:function(o){var b=bildOrt(o.lat,o.lon);if(b&&b.strand&&b.n===o.n&&(o.lat!==b.lat||o.lon!==b.lon||o.u!==b.strand)){o.lat=b.lat;o.lon=b.lon;o.u=b.strand;return true}return false},wennMond:function(f){if(mond.complete&&mond.naturalWidth)f();else mond.addEventListener("load",f,{once:true})},stand:function(){return{S:S,L:L,gl:!!gl}}};
})();
