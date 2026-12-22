/* Startbild: Himmel über dem Ort, Blick nach Süden. Sonne, Mond, Planeten und Sterne stehen an der gerechneten Stelle,
   Wolken, Regen, Schnee und Nebel folgen den Wetterdaten. In Dresden dazu die Altstadt vom Neustädter Ufer (frei zusammengestellt,
   Türme aus ../tuerme.js), sonst Hügel und Bäume. */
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

/* ---------- Stadt ---------- */
var MAT={st:[[232,196,140],[178,142,100],[188,176,158],[158,148,134]],st2:[[200,166,116],[150,118,82],[168,157,140],[140,131,118]],pa:[[206,216,178],[176,190,152],[180,188,170],[154,164,150]],cu:[[118,176,150],[78,128,110],[118,162,143],[90,134,117]],sl:[[88,94,106],[60,66,78],[74,82,88],[54,60,68]],au:[[248,206,100],[226,176,70],[236,198,110],[210,170,80]],win:[[54,40,32],[54,40,32],[66,66,72],[66,66,72]],clk:[[255,244,212],[255,244,212],[236,236,228],[236,236,228]]};
function zufall(s){return function(){s=(s*16807)%2147483647;return(s-1)/2147483646}}
function bauer(c,X,Y,s,tag,dim){var fs={};Object.keys(MAT).forEach(function(k){var m=MAT[k],g=c.createLinearGradient(0,Y,0,Y-90*s);[0,1].forEach(function(i){var a=m3(m[i],m[i+2],tag);g.addColorStop(i,rgb([a[0]*dim,a[1]*dim,a[2]*dim]))});fs[k]=g});
 function f(p,m,sch){c.beginPath();p.forEach(function(z,i){c[i?"lineTo":"moveTo"](X+z[0]*s,Y-z[1]*s)});c.closePath();c.fillStyle=fs[m];c.fill();
  if(sch!=null&&m!=="win"&&m!=="clk"&&m!=="au"){c.save();c.clip();c.fillStyle="rgba(10,8,26,.24)";c.fillRect(X+sch*s,Y-130*s,60*s,140*s);c.restore()}}
 return{box:function(a,b,d,e,m){f([[a,b],[d,b],[d,e],[a,e]],m,(a+d)/2)},
 sym:function(p,m,x){x=x||0;f(p.map(function(q){return[x-q[1],q[0]]}).concat(p.map(function(q){return[x+q[1],q[0]]}).reverse()),m,x)},
 arch:function(x,y,w,h,m){var r=w/2,p=[[x-r,y],[x+r,y],[x+r,y+h-r]];for(var i=1;i<6;i++){var a=i/6*Math.PI;p.push([x+r*Math.cos(a),y+h-r+r*Math.sin(a)])}p.push([x-r,y+h-r]);f(p,m)},
 circ:function(x,y,r,m){c.beginPath();c.arc(X+x*s,Y-y*s,Math.max(r*s,.4),0,7);c.fillStyle=fs[m];c.fill()},poly:function(p,m){f(p,m)}}}
function stadtMalen(){
 var q=Math.min(devicePixelRatio||1,2.5),hs=Math.min(H-0,190);stadt.width=Math.round(W*q);stadt.height=Math.round(hs*q);var c=stadt.getContext("2d");c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,hs);
 var tag=weich(-5,5,L.h),nacht=1-tag,Y=hs,tr=weich(.4,1,S.tief)*.28,dim=mix(1,1-tr,tag)*mix(.92,1,tag),std=S.stunde,r=zufall(77),i,x;
 L.hs=hs;
 function dunst(a){c.globalCompositeOperation="source-atop";var F=L.F[2];c.fillStyle=rgb(m3([F[0]*.7,F[1]*.7,F[2]*.8],[120,136,160],tag*.5),a);c.fillRect(0,0,W,hs);c.globalCompositeOperation="source-over"}
 function huegel(h,am,f,sd,fa){c.fillStyle=fa;c.beginPath();c.moveTo(0,Y);for(var x=0;x<=W+4;x+=4)c.lineTo(x,Y-h-am*(Math.sin(x*f+sd)+.5*Math.sin(x*f*2.3+sd*2)));c.lineTo(W,Y);c.fill()}
 var bg=m3([14,24,52],[88,108,134],tag),vg=m3([9,17,38],[58,76,96],tag);
 if(!S.dresden){huegel(46,12,.011,1,rgb(bg));dunst(.25);huegel(26,8,.019,3,rgb(vg));
  var ba=rgb(m3([5,11,26],[34,50,60],tag));c.fillStyle=ba;for(x=-10;x<W+20;x+=7+r()*9){var bh=16+r()*26;c.beginPath();c.moveTo(x-5-bh*.13,Y);for(var k=0;k<4;k++){var y1=Y-bh*(k/4),w1=(1-k/4)*(4+bh*.16);c.lineTo(x-w1,y1);c.lineTo(x-w1*.5,y1-bh*.2)}c.lineTo(x,Y-bh);for(k=3;k>=0;k--){y1=Y-bh*(k/4);w1=(1-k/4)*(4+bh*.16);c.lineTo(x+w1*.5,y1-bh*.2);c.lineTo(x+w1,y1)}c.fill()}
  return}
 var s=cl(W/330,1.12,1.5),sp=cl(W/s/330,1,2),M=W/2,kai=10*s,B=Y-kai;
 huegel(kai+18*s,5,.008,2,rgb(bg));dunst(.2);
 function haus(a,b,h,d,ton,licht){var X0=M+a*s,X1=M+b*s,g=m3(m3([196,160,116],[120,92,70],ton),m3([178,168,152],[148,140,128],ton),tag);c.fillStyle=rgb([g[0]*dim*mix(.62,1,tag),g[1]*dim*mix(.62,1,tag),g[2]*dim*mix(.66,1,tag)]);c.fillRect(X0,B-h*s,X1-X0,h*s);
  var dc=m3([44,46,62],[92,88,90],tag);c.fillStyle=rgb(dc);c.beginPath();c.moveTo(X0-1,B-h*s);c.lineTo(X0+d*.7*s,B-(h+d)*s);c.lineTo(X1-d*.7*s,B-(h+d)*s);c.lineTo(X1+1,B-h*s);c.fill();
  var w=1.5*s,hw=2.5*s,an=Math.floor((X1-X0)/(4.6*s)),et=Math.floor(h/6),anteil=nacht*(std<6&&std>=1?.14:std<7||std>=23?.3:.55)*licht;for(var e=0;e<et;e++)for(var j=0;j<an;j++){var an1=r()<anteil;c.fillStyle=an1?(r()<.75?"rgba(255,208,128,.95)":"rgba(255,232,190,.9)"):rgb(m3([40,36,48],[84,88,98],tag),.75);c.fillRect(X0+(X1-X0)*(j+.5)/an-w/2,B-(e*6+4.6)*s,w,hw)}}
 function turm(n,x,sc){var X=M+x*sp*s;if(nacht>.3){var g=c.createRadialGradient(X,B-38*s*sc,0,X,B-38*s*sc,64*s*sc);g.addColorStop(0,"rgba(255,196,120,"+.16*nacht+")");g.addColorStop(1,"rgba(255,196,120,0)");c.fillStyle=g;c.fillRect(X-70*s,B-110*s,140*s,110*s)}TF[n](bauer(c,X,B,s*sc,tag,dim))}
 /* hinten */
 turm("Rathausturm",-62,.68);turm("Kreuzkirche",-37,.68);dunst(.3);
 for(x=-W/2/s-6;x<W/2/s;){var b=16+r()*18;haus(x,x+b,11+r()*7,5+r()*3,r(),.8);x+=b+.4}dunst(.16);
 /* Mitte */
 turm("Schloss, Südostturm",22,.95);turm("Hausmannsturm",42,1);turm("Schloss, Südwestturm",60,.95);
 haus(17*sp,72*sp,19,8,.35,.9);
 turm("Frauenkirche",-104,1);turm("Hofkirche",88,1);haus(78*sp,(78*sp)+36,17,5,.1,.35);
 /* Terrasse und Häuser davor */
 haus(-150*sp,-126*sp,15,7,.4,1);haus(-81*sp,-52*sp,16,6,.25,1);haus(-50*sp,-12*sp,15,7,.5,1);haus(-10*sp,15*sp,14,6,.2,1);
 /* Semperoper: niedrige, breite Rundung */
 (function(){var bb=bauer(c,M+143*sp*s,B,s,tag,dim*.95);bb.box(-24,0,24,14,"st");bb.box(-25,13.6,25,15,"st2");bb.box(-15,15,15,21,"st");bb.box(-15.6,20.6,15.6,22,"st2");bb.poly([[-9,22],[9,22],[7,29],[-7,29]],"cu");for(var j=-4;j<=4;j++){bb.arch(j*5,2,2.6,8,"win")}if(nacht>.4){c.fillStyle="rgba(255,210,130,"+.75*nacht+")";for(j=-4;j<=4;j++)c.fillRect(M+143*sp*s+(j*5-1)*s,B-8.5*s,2*s,6*s)}})();
 /* Kaimauer mit Laternen */
 var g=c.createLinearGradient(0,B,0,Y);g.addColorStop(0,rgb(m3([108,86,66],[136,128,116],tag)));g.addColorStop(1,rgb(m3([36,32,42],[92,90,90],tag)));c.fillStyle=g;c.fillRect(0,B,W,kai);c.fillStyle=rgb(m3([150,120,88],[164,156,142],tag));c.fillRect(0,B-1,W,1.6);
 if(nacht>.25)for(x=9;x<W;x+=26*Math.max(1,s*.8)){var lg=c.createRadialGradient(x,B-5*s,0,x,B-5*s,11*s);lg.addColorStop(0,"rgba(255,214,140,"+.85*nacht+")");lg.addColorStop(.14,"rgba(255,200,120,"+.5*nacht+")");lg.addColorStop(1,"rgba(255,190,110,0)");c.fillStyle=lg;c.fillRect(x-12*s,B-17*s,24*s,24*s)}
}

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
function vorn(t,dt){var q=cV.width/W;vx.setTransform(q,0,0,q,0,0);vx.clearRect(0,0,W,H);
 if(!gl){vx.globalAlpha=S.tief*.75;vx.fillStyle=rgb(L.hz.map(function(v){return v*235}));vx.fillRect(0,0,W,yH);vx.globalAlpha=1}
 var hs=L.hs,f=yH;vx.drawImage(stadt,0,f-hs,W,hs);
 if(S.nebel>.02){var g=vx.createLinearGradient(0,f-hs,0,f);var nc=m3(L.hz,L.hl,.3).map(function(v){return v*240});g.addColorStop(0,rgb(nc,0));g.addColorStop(.45,rgb(nc,.5*S.nebel));g.addColorStop(1,rgb(nc,.86*S.nebel));vx.fillStyle=g;vx.fillRect(0,f-hs,W,hs)}
 /* Fluss oder Wiese */
 var wh=H-f,F=L.F,tg=weich(-5,5,L.h),wa=m3(L.hz.map(function(v){return v*255}),F[1],.45),g2=vx.createLinearGradient(0,f,0,H);
 if(S.dresden){g2.addColorStop(0,rgb([wa[0]*.52,wa[1]*.56,wa[2]*.64]));g2.addColorStop(.72,rgb([14,26,56]));g2.addColorStop(1,"#0a1530");vx.fillStyle=g2;vx.fillRect(0,f,W,wh+1);
  var n=Math.ceil(wh/2.2),sq=stadt.height/hs;vx.save();for(var i=0;i<n;i++){var y=i*2.2,u=i/n,sy=hs-(y+2.2)*2.1;if(sy<0)break;var wob=ruhig.matches?0:Math.sin(i*.9+t*1.7)*(.5+u*3.2)+Math.sin(i*2.3-t*1.1)*u*1.6;vx.globalAlpha=(.62-u*.5)*(1-S.nebel*.5);vx.drawImage(stadt,0,sy*sq,stadt.width,2.2*2.1*sq,wob,f+y,W,2.5)}vx.restore();
  vx.strokeStyle="rgba(255,255,255,.055)";vx.lineWidth=1;for(i=0;i<13;i++){var yy=f+4+i*i*.42,xx=((i*97+t*(5+i))%(W+120))-60;if(yy>H-6)break;vx.beginPath();vx.moveTo(xx,yy);vx.lineTo(xx+24+i*5,yy);vx.stroke()}}
 else{var gr=m3([7,14,32],[36,54,66],tg);if(S.art==="schnee")gr=m3(gr,[120,134,164],.35);g2.addColorStop(0,rgb(gr));g2.addColorStop(1,"#0a1530");vx.fillStyle=g2;vx.fillRect(0,f-1,W,wh+2)}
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
function groesse(){if(!box)return;var w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;W=w;H=h;yH=H-Math.round(cl(H*.105,46,70));K=Math.max(355,Math.min(W/2.4,H*.95));var q=Math.min(devicePixelRatio||1,2);
 cV.width=Math.round(W*q);cV.height=Math.round(H*q);var g=Math.min(1,900/W)*.9;cS.width=Math.round(W*g);cS.height=Math.round(H*g);var bq=Math.min(q,1800/W);back.width=Math.round(W*bq);back.height=Math.round(H*bq);if(S)neu()}
function neu(){if(!W||!S)return;himmelMalen();licht();stadtMalen();if(gl){gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,back)}else{var c=cS.getContext("2d");c&&c.drawImage(back,0,0,cS.width,cS.height)}laeuft=false;setTimeout(schalten,0)}
return{start:function(el){box=el;cS=el.querySelector(".hsky");cV=el.querySelector(".hvor");vx=cV.getContext("2d");glAn();cS.addEventListener("webglcontextlost",function(e){e.preventDefault()});cS.addEventListener("webglcontextrestored",function(){glAn();neu()});
  new ResizeObserver(groesse).observe(el);new IntersectionObserver(function(e){sichtbar=e[0].isIntersecting;schalten()}).observe(el);document.addEventListener("visibilitychange",schalten);groesse()},
 setze:function(s){S=Object.assign({lat:51.05,lon:13.74,zeit:new Date(),stunde:12,tief:.3,hoch:.3,regen:0,art:"regen",gewitter:false,nebel:0,wind:10,windr:270,dresden:true},s);if(!W)groesse();else neu()},
 mond:mondMalen,wennMond:function(f){if(mond.complete&&mond.naturalWidth)f();else mond.addEventListener("load",f,{once:true})},stand:function(){return{S:S,L:L,gl:!!gl}}};
})();
