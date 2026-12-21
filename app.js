/* Himmel – Planetarium fürs Handy. Himmelsrechnung: Astronomy Engine (MIT). */
(function(){
"use strict";
var A=window.Astronomy,D=Math.PI/180,$=function(i){return document.getElementById(i)};
var par=new URLSearchParams(location.search);
var gl,ov=$("ov"),cx=ov.getContext("2d"),W=0,H=0,DPR=1;

/* ---------- Einstellungen und Standort ---------- */
var KEY="himmel_v1",SET={linien:true,namen:true,flug:true,sat:true,fig:false,rot:false,ort:null,gj:[]};
try{var s0=JSON.parse(localStorage.getItem(KEY)||"null");if(s0&&typeof s0==="object"){if(typeof s0.linien==="boolean")SET.linien=s0.linien;if(typeof s0.namen==="boolean")SET.namen=s0.namen;["flug","sat","fig","rot"].forEach(function(k){if(typeof s0[k]==="boolean")SET[k]=s0[k]});if(s0.ort&&isFinite(s0.ort.lat)&&isFinite(s0.ort.lon))SET.ort=s0.ort;if(Array.isArray(s0.gj))SET.gj=s0.gj.filter(function(p){return p&&typeof p[0]==="string"&&isFinite(p[1])})}}catch(e){}
/* Geburtsjahre nur auf dem Gerät: einmalig über #gj=Name:Jahr,Name:Jahr übernehmen, danach Adresse bereinigen */
function gjParse(t){var L=[];String(t||"").split(/[,;\n]+/).forEach(function(x){var m=x.trim().match(/^(.+?)[\s:=]+(\d{4})$/);if(m)L.push([m[1].trim().slice(0,30),+m[2]])});return L}
try{var hm0=location.hash.match(/gj=([^&]*)/);if(hm0){var gl0=gjParse(decodeURIComponent(hm0[1]));if(gl0.length){SET.gj=gl0;save()}history.replaceState(null,"",location.pathname+location.search)}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(SET))}catch(e){}}
var DRESDEN={lat:51.0504,lon:13.7373,el:125};
var ort={lat:DRESDEN.lat,lon:DRESDEN.lon,el:DRESDEN.el,acc:null,echt:false};
if(SET.ort){ort.lat=SET.ort.lat;ort.lon=SET.ort.lon;ort.el=isFinite(SET.ort.el)?SET.ort.el:DRESDEN.el;ort.echt=true;ort.alt=true}
if(par.has("lat")&&par.has("lon")){ort.lat=Number(par.get("lat"));ort.lon=Number(par.get("lon"));ort.echt=true;if(par.has("el"))ort.el=Number(par.get("el"))}
var obs;function setObs(){obs=new A.Observer(ort.lat,ort.lon,ort.el)}setObs();

/* ---------- Zeit ---------- */
var T0=par.has("t")?Date.parse(par.get("t")):NaN;
function base(){return isFinite(T0)?new Date(T0+(performance.now()-tStart)):new Date()}
function now(){return new Date(base().getTime()+OFF)}
var tStart=performance.now();

/* ---------- Vektoren. Horizontsystem: x Nord, y West, z Zenit ---------- */
function vAA(az,alt){az*=D;alt*=D;return[Math.cos(alt)*Math.cos(az),-Math.cos(alt)*Math.sin(az),Math.sin(alt)]}
function aa(v){return{az:(-Math.atan2(v[1],v[0])/D+360)%360,alt:Math.asin(Math.max(-1,Math.min(1,v[2])))/D}}
function vRD(ra,dec){ra*=D;dec*=D;return[Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)]}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}
function wrap(x){return((x%360)+540)%360-180}
var R=null,Rt=0,GM=null;
function hor(v){return[R[0][0]*v[0]+R[1][0]*v[1]+R[2][0]*v[2],R[0][1]*v[0]+R[1][1]*v[1]+R[2][1]*v[2],R[0][2]*v[0]+R[1][2]*v[1]+R[2][2]*v[2]]}
var G2E=A.Rotation_GAL_EQJ().rot;
function updR(d){R=A.Rotation_EQJ_HOR(d,obs).rot;GM=[[0,0,0],[0,0,0],[0,0,0]];for(var i=0;i<3;i++)for(var j=0;j<3;j++)for(var k=0;k<3;k++)GM[i][j]+=G2E[i][k]*R[k][j];Rt=d.getTime()}

/* ---------- Blick ---------- */
var view={az:Number(par.get("az"))||180,alt:par.has("alt")?Number(par.get("alt")):30,fov:Number(par.get("fov"))||70};
var mode="hand",cam={r:[0,-1,0],u:[0,0,1],f:[1,0,0]},S=1,ppr=1;
function camFromView(){var f=vAA(view.az,view.alt),r=norm(cross(f,[0,0,1]));if(!isFinite(r[0])||Math.abs(view.alt)>89.9)r=norm(cross(f,vAA(view.az+180,0)));var u=cross(r,f);return{r:r,u:u,f:f}}
function proj(h){var c2=dot(cam.f,h);if(c2<-.55)return null;var k=S/(1+c2);return{x:W/2+dot(cam.r,h)*k*H/2,y:H/2-dot(cam.u,h)*k*H/2,z:c2}}
function unproj(x,y){var q0=(x-W/2)/(H/2)/S,q1=-(y-H/2)/(H/2)/S,d=q0*q0+q1*q1,c=[2*q0/(1+d),2*q1/(1+d),(1-d)/(1+d)];return norm([c[0]*cam.r[0]+c[1]*cam.u[0]+c[2]*cam.f[0],c[0]*cam.r[1]+c[1]*cam.u[1]+c[2]*cam.f[1],c[0]*cam.r[2]+c[1]*cam.u[2]+c[2]*cam.f[2]])}
function on(p,m){return p&&p.z>0&&p.x>-m&&p.x<W+m&&p.y>-m&&p.y<H+m}

/* ---------- Kompass und Lagesensor ---------- */
var sens={ok:false,R:null,d0:null,cal:0,last:0,hd:0,decl:0},tgt=null;
function declAt(la,lo){var i=(Math.max(-80,Math.min(79.99,la))+80)/5,j=(((lo+180)%360)+360)%360/5,i0=Math.floor(i),j0=Math.floor(j),fi=i-i0,fj=j-j0,j1=(j0+1)%73,g=function(a,b){return DECL[a*73+b]/10};
 return(g(i0,j0)*(1-fj)+g(i0,j1)*fj)*(1-fi)+(g(i0+1,j0)*(1-fj)+g(i0+1,j1)*fj)*fi}
function onOri(e){sens.roh=true;if(e.alpha==null||e.beta==null||e.gamma==null)return;sens.ev=true;
 var a=e.alpha*D,b=e.beta*D,g=e.gamma*D,cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
 /* Spalten: Geräteachsen x (rechts), y (oben), z (aus dem Bildschirm) in Ost, Nord, Oben */
 var X=[cA*cG-sA*sB*sG,cG*sA+cA*sB*sG,-cB*sG],Y=[-cB*sA,cA*cB,sB],Z=[cA*sG+cG*sA*sB,sA*sG-cA*cG*sB,cB*cG];
 var hd=null,grob=false;
 if(typeof e.webkitCompassHeading==="number"&&e.webkitCompassHeading>=0){var gut=cB>.34&&(e.webkitCompassAccuracy==null||e.webkitCompassAccuracy<0||e.webkitCompassAccuracy<40);
  /* Fast aufrecht oder ungenau: nur als vorläufige Richtung nehmen, bis eine gute kommt */
  if(gut||(cB>.1&&!sens.n)){hd=e.webkitCompassHeading+sens.decl;grob=!gut}}
 else if(e.absolute===true||e.type==="deviceorientationabsolute"){hd=(360-e.alpha)%360;if(cB<.34)hd=null}
 if(hd!==null){var d0=hd+e.alpha;if(sens.d0===null||(!sens.n&&!grob))sens.d0=d0;else{var k=sens.n<20?.25:.02;sens.d0+=wrap(d0-sens.d0)*k}if(!grob)sens.n=(sens.n||0)+1}
 if(sens.d0===null)return;
 var ang=(screen.orientation&&typeof screen.orientation.angle==="number")?screen.orientation.angle:(window.orientation||0),ca=Math.cos(ang*D),sa=Math.sin(ang*D);
 var RR=[X[0]*ca-Y[0]*sa,X[1]*ca-Y[1]*sa,X[2]*ca-Y[2]*sa],UU=[X[0]*sa+Y[0]*ca,X[1]*sa+Y[1]*ca,X[2]*sa+Y[2]*ca],FF=[-Z[0],-Z[1],-Z[2]];
 var dl=(sens.d0+sens.cal)*D,cd=Math.cos(dl),sd=Math.sin(dl);
 function c(v){var n=v[1],w=-v[0];return[n*cd+w*sd,-n*sd+w*cd,v[2]]}
 tgt={r:c(RR),u:c(UU),f:c(FF)};sens.ok=true;sens.last=performance.now()}
var camS=null,lift=0,LIFT=15;
/* Im Kompassbetrieb wird der Blick um LIFT Grad angehoben: gerade gehalten liegt der Horizont dann im unteren Drittel. Beim Ausrichten nicht, damit Kamerabild und Himmel übereinstimmen. */
function smooth(dt){if(!tgt)return;if(!camS)camS=cam;var k=1-Math.exp(-dt/70),f=norm(lerp(camS.f,tgt.f,k)),u=lerp(camS.u,tgt.u,k),r=norm(cross(f,u));u=cross(r,f);camS={r:r,u:u,f:f};
 var alt=aa(f).alt,want=body.classList.contains("align")?0:LIFT*Math.max(0,Math.min(1,(88-alt)/18));lift+=(want-lift)*(1-Math.exp(-dt/250));
 var a=lift*D,c=Math.cos(a),s=Math.sin(a);cam={r:r,u:[u[0]*c-f[0]*s,u[1]*c-f[1]*s,u[2]*c-f[2]*s],f:[f[0]*c+u[0]*s,f[1]*c+u[1]*s,f[2]*c+u[2]*s]}}
function lerp(a,b,k){return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
var hoert=false,lock=null;
function startSens(){sens.decl=declAt(ort.lat,ort.lon);
 var go=function(){if(!hoert){hoert=true;addEventListener("deviceorientation",onOri);addEventListener("deviceorientationabsolute",onOri)}mode="sensor";btn();wake();
  warte(performance.now())};
 /* Nicht vorschnell aufgeben: Bei aufrecht gehaltenem Handy liefert der Kompass keine brauchbare Richtung. Dann bitten, es kurz flach zu halten, und weiter warten. */
 function warte(t0){clearTimeout(sens.w);sens.w=setTimeout(function(){if(mode!=="sensor"||sens.ok)return;var t=performance.now()-t0;
  if(sens.ev){if(t<45000){melde("Halte das Handy kurz flach vor dich, wie beim Lesen. Dann findet es die Richtung.",3500);warte(t0);return}}
  else if(t<7000){removeEventListener("deviceorientation",onOri);addEventListener("deviceorientation",onOri);warte(t0);return}
  mode="hand";btn();melde(sens.ev?"Das Handy meldet keine Himmelsrichtung. Bewege es in einer Acht und tippe dann auf „Kompass“.":"Der Lagesensor liefert keine Daten"+(sens.roh?" (leere Werte)":"")+". Tippe noch einmal auf „Kompass“.",7000)},1500)}
 if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function")
  return DeviceOrientationEvent.requestPermission().then(function(r){if(r==="granted")go();else{melde("Kompass nicht erlaubt. Du kannst mit dem Finger umschauen.");mode="hand";btn()}}).catch(function(){melde("Kompass gerade nicht verfügbar.");mode="hand";btn()});
 go();return Promise.resolve()}
function wake(){try{if(navigator.wakeLock&&!lock)navigator.wakeLock.request("screen").then(function(l){lock=l;l.addEventListener("release",function(){lock=null})}).catch(function(){})}catch(e){}}
/* iOS merkt sich die Erlaubnis für Webseiten nicht dauerhaft. Deshalb nur fragen, wenn noch kein Standort gespeichert ist oder der Nutzer ihn neu bestimmen will (hand). */
function getOrt(hand){if(!navigator.geolocation||(SET.ort&&!hand))return;if(hand)melde("Standort wird bestimmt …");
 navigator.geolocation.getCurrentPosition(function(p){var c=p.coords;ort.lat=c.latitude;ort.lon=c.longitude;ort.acc=c.accuracy;ort.echt=true;
  ort.el=(c.altitude!=null&&c.altitudeAccuracy!=null&&c.altitudeAccuracy<30)?c.altitude:(dist(DRESDEN.lat,DRESDEN.lon)<25000?DRESDEN.el:Math.max(0,c.altitude||100));
  SET.ort={lat:+ort.lat.toFixed(5),lon:+ort.lon.toFixed(5),el:Math.round(ort.el)};save();setObs();sens.decl=declAt(ort.lat,ort.lon);R=null;planT=0;FL.wait=0;status();if(hand)melde("Standort aktualisiert.")},
  function(){status();if(hand)melde("Standort nicht bekommen. Der bisherige bleibt.")},{enableHighAccuracy:true,timeout:20000,maximumAge:120000})}
function dist(la,lo){var dN=(la-ort.lat)*111133,dE=(lo-ort.lon)*111320*Math.cos(ort.lat*D);return Math.hypot(dN,dE)}

/* ---------- WebGL ---------- */
var P={},buf={},tex={},dsoGL=[];
function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
function prog(v,f){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS),i;for(i=0;i<n;i++){var a=gl.getActiveUniform(p,i);u[a.name.replace(/\[0\]$/,"")]=gl.getUniformLocation(p,a.name)}return{p:p,u:u}}
var FULL="attribute vec2 aP;varying vec2 vP;void main(){vP=aP;gl_Position=vec4(aP,0.,1.);}";
var UNP="uniform mat3 uCt;uniform float uS,uAsp;vec3 dir(vec2 p){vec2 q=vec2(p.x*uAsp,p.y)/uS;float d=dot(q,q);return uCt*(vec3(2.*q,1.-d)/(1.+d));}";
var SKY="precision highp float;varying vec2 vP;"+UNP+"uniform mat3 uG;uniform float uMW,uDay;uniform sampler2D uBand;\n"+
"void main(){vec3 h=dir(vP);float alt=asin(clamp(h.z,-1.,1.));vec3 col=mix(vec3(.035,.086,.16),vec3(.15,.29,.42),exp(-max(alt,0.)/.2));\n"+
"vec3 g=uG*h;float b=asin(clamp(g.z,-1.,1.))*57.29578;if(abs(b)<24.){float l=atan(g.y,g.x)*57.29578;vec3 t=texture2D(uBand,vec2(fract(l/360.),.5-b/48.)).rgb;col+=t*uMW*smoothstep(-.03,.2,alt);}\n"+
"col=mix(col,vec3(.24,.45,.7),uDay);gl_FragColor=vec4(col,1.);}";
var GROUND="precision highp float;varying vec2 vP;"+UNP+"uniform float uPx;\n"+
"float hs(float n){return fract(sin(n*127.1)*43758.5453);}\n"+
"void main(){vec3 h=dir(vP);float alt=asin(clamp(h.z,-1.,1.));float az=atan(-h.y,h.x);float dg=az*57.29578;\n"+
"float t=.55+.35*sin(az*3.+1.3)+.22*sin(az*7.+.4)+.1*sin(az*17.+2.);\n"+
"float f=dg*1.7;float id=floor(f);float fr=fract(f);float grp=step(.15,sin(az*2.3+.7)+.5*sin(az*5.1));\n"+
"float tr=grp*step(.35,hs(id))*(.5+1.5*hs(id+7.))*max(0.,1.-abs(fr-.5)*2.4);t+=tr;t*=0.01745;\n"+
"float a=smoothstep(t+uPx,t-uPx,alt);if(a<=0.)discard;vec3 c=mix(vec3(.02,.05,.1),vec3(.05,.1,.17),smoothstep(t-.06,t,alt));gl_FragColor=vec4(c,a*.96);}";
var STARV="attribute vec4 aP;attribute float aC;uniform mat3 uR,uC;uniform float uS,uAsp,uLim,uPx,uT,uMax;varying vec3 vCol;varying float vA;\n"+
"void main(){vec3 h=uR*aP.xyz;vec3 c=uC*h;float b=uLim-aP.w;if(b<0.||c.z<-.3){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}\n"+
"float k=uS/(1.+c.z);gl_Position=vec4(c.x*k/uAsp,c.y*k,0.,1.);float ext=smoothstep(-.02,.2,h.z);\n"+
"vA=clamp(.2+.27*b,0.,1.)*(.3+.7*ext)*(1.+.14*sin(uT*2.6+aP.x*91.+aP.y*57.)*(1.-.6*ext));gl_PointSize=min(1.25+.95*b,uMax)*uPx*2.4;\n"+
"vCol=aC<.5?vec3(.75,.85,1.):aC<1.5?vec3(.96,.97,1.):aC<2.5?vec3(1.,.93,.8):vec3(1.,.8,.65);}";
var STARF="precision mediump float;varying vec3 vCol;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float v=exp(-d*d*16.)+.22*exp(-d*d*5.);gl_FragColor=vec4(vCol*vA*v,1.);}";
var DSOV="attribute vec3 aP;attribute vec2 aT;uniform mat3 uR,uC;uniform float uS,uAsp;varying vec2 vT;varying float vH;\n"+
"void main(){vec3 h=uR*aP;vec3 c=uC*h;float k=uS/(1.+max(c.z,-.9));gl_Position=vec4(c.x*k/uAsp,c.y*k,0.,1.);vT=aT;vH=h.z;}";
var DSOF="precision mediump float;varying vec2 vT;varying float vH;uniform sampler2D uTex;uniform float uA;uniform vec3 uTint;void main(){gl_FragColor=vec4(texture2D(uTex,vT).rgb*uTint*uA*smoothstep(-.01,.1,vH),1.);}";

var stars={n:0},faint;
function initGL(){gl=$("gl").getContext("webgl",{antialias:false,alpha:false,premultipliedAlpha:false,powerPreference:"high-performance"});if(!gl)throw new Error("kein WebGL");
 P.sky=prog(FULL,SKY);P.gr=prog(FULL,GROUND);P.st=prog(STARV,STARF);P.ds=prog(DSOV,DSOF);
 buf.full=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.full);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 /* Sterne: helle Liste plus schwache Sterne bis 7,8 mag */
 var raw=atob(FAINT),fn=raw.length/6|0,n=STARS.length+fn,a=new Float32Array(n*5),i,o=0;
 for(i=0;i<STARS.length;i++){var s=STARS[i],v=vRD(s[0],s[1]);a.set([v[0],v[1],v[2],s[2],s[3]<.2?0:s[3]<.7?1:s[3]<1.2?2:3],o);o+=5}
 var g=function(k){return raw.charCodeAt(k)};
 for(i=0;i<fn;i++){var k=i*6,de=g(k+2)|g(k+3)<<8;if(de>32767)de-=65536;var w=vRD((g(k)|g(k+1)<<8)/65536*360,de/32767*90);a.set([w[0],w[1],w[2],5.6+g(k+4)/100,g(k+5)],o);o+=5}
 stars.n=n;buf.st=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.st);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
 tex.band=loadTex("bilder/milchstrasse.jpg",function(){gl.bindTexture(gl.TEXTURE_2D,tex.band);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)});
 DSO.forEach(function(o){if(!o.b)return;var e=o.e.map(function(p){return vRD(p[0],p[1])}),N=8,d=[],x,y;
  for(y=0;y<=N;y++)for(x=0;x<=N;x++){var u=x/N,t=y/N,p=[0,0,0];for(var c=0;c<3;c++)p[c]=(e[0][c]*(1-u)+e[1][c]*u)*(1-t)+(e[3][c]*(1-u)+e[2][c]*u)*t;p=norm(p);d.push(p[0],p[1],p[2],u,1-t)}
  var idx=[];for(y=0;y<N;y++)for(x=0;x<N;x++){var q=y*(N+1)+x;idx.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}
  var vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);
  var ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  dsoGL.push({o:o,vb:vb,ib:ib,n:idx.length,t:null})});initFig()}
function loadTex(src,cb){var t=gl.createTexture(),im=new Image();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
 im.onload=function(){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
  var pot=(im.width&(im.width-1))===0&&(im.height&(im.height-1))===0;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(pot){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);t.ok=true;if(cb)cb()};im.src=src;return t}
function m3(r,u,f){return new Float32Array([r[0],u[0],f[0],r[1],u[1],f[1],r[2],u[2],f[2]])}
function full(p){var l=gl.getAttribLocation(p.p,"aP");gl.bindBuffer(gl.ARRAY_BUFFER,buf.full);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(l)}
function glDraw(t,day){var asp=W/H,C=m3(cam.r,cam.u,cam.f),Ct=new Float32Array([cam.r[0],cam.r[1],cam.r[2],cam.u[0],cam.u[1],cam.u[2],cam.f[0],cam.f[1],cam.f[2]]),
 Rf=new Float32Array([R[0][0],R[0][1],R[0][2],R[1][0],R[1][1],R[1][2],R[2][0],R[2][1],R[2][2]]),G=new Float32Array([GM[0][0],GM[1][0],GM[2][0],GM[0][1],GM[1][1],GM[2][1],GM[0][2],GM[1][2],GM[2][2]]);
 gl.viewport(0,0,gl.canvas.width,gl.canvas.height);gl.disable(gl.BLEND);
 var p=P.sky;gl.useProgram(p.p);gl.uniformMatrix3fv(p.u.uCt,false,Ct);gl.uniformMatrix3fv(p.u.uG,false,G);gl.uniform1f(p.u.uS,S);gl.uniform1f(p.u.uAsp,asp);
 gl.uniform1f(p.u.uMW,tex.band.ok?(.9*Math.min(1,Math.max(.35,view.fov/60)))*(1-day):0);gl.uniform1f(p.u.uDay,day*.55);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex.band);gl.uniform1i(p.u.uBand,0);full(p);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 /* Galaxien und Nebel als Bilder */
 p=P.ds;gl.useProgram(p.p);gl.uniformMatrix3fv(p.u.uR,false,Rf);gl.uniformMatrix3fv(p.u.uC,false,C);gl.uniform1f(p.u.uS,S);gl.uniform1f(p.u.uAsp,asp);
 var lp=gl.getAttribLocation(p.p,"aP"),lt=gl.getAttribLocation(p.p,"aT");
 gl.uniform3f(p.u.uTint,1,1,1);drawFig(p,lp,lt,day);
 dsoGL.forEach(function(g){var o=g.o,q=proj(hor(o.v));if(!q||q.z<.05)return;var px=o.s/60*D*ppr;if(px<10)return;var a=Math.min(1,(px-10)/50)*(1-day*.8);if(a<=0)return;
  if(!g.t)g.t=loadTex("bilder/"+o.b+".jpg");if(!g.t.ok)return;gl.bindTexture(gl.TEXTURE_2D,g.t);gl.uniform1i(p.u.uTex,0);gl.uniform1f(p.u.uA,a*.95);
  gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(lt);gl.vertexAttribPointer(lt,2,gl.FLOAT,false,20,12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)});
 gl.disableVertexAttribArray(lp);gl.disableVertexAttribArray(lt);
 /* Sterne */
 p=P.st;gl.useProgram(p.p);gl.uniformMatrix3fv(p.u.uR,false,Rf);gl.uniformMatrix3fv(p.u.uC,false,C);gl.uniform1f(p.u.uS,S);gl.uniform1f(p.u.uAsp,asp);
 gl.uniform1f(p.u.uLim,lim()-day*2.5);gl.uniform1f(p.u.uPx,DPR);gl.uniform1f(p.u.uT,t/1000);gl.uniform1f(p.u.uMax,view.fov<8?9:7);
 var a1=gl.getAttribLocation(p.p,"aP"),a2=gl.getAttribLocation(p.p,"aC");gl.bindBuffer(gl.ARRAY_BUFFER,buf.st);gl.enableVertexAttribArray(a1);gl.vertexAttribPointer(a1,4,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(a2);gl.vertexAttribPointer(a2,1,gl.FLOAT,false,20,16);
 gl.drawArrays(gl.POINTS,0,stars.n);gl.disableVertexAttribArray(a1);gl.disableVertexAttribArray(a2);
 /* Boden mit Hügeln und Bäumen */
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);p=P.gr;gl.useProgram(p.p);gl.uniformMatrix3fv(p.u.uCt,false,Ct);gl.uniform1f(p.u.uS,S);gl.uniform1f(p.u.uAsp,asp);gl.uniform1f(p.u.uPx,1.2/ppr);full(p)}
function lim(){return Math.max(4.5,Math.min(8.3,6.1+2.1*Math.log2(70/view.fov)))}

/* ---------- Planeten, Mond, Sonne ---------- */
var PL=[["Merkur","Mercury","216,201,163",4879],["Venus","Venus","255,240,189",12104],["Mars","Mars","255,155,115",6779],["Jupiter","Jupiter","255,227,174",139820],["Saturn","Saturn","242,212,155",116460],["Uranus","Uranus","168,230,226",50724],["Neptun","Neptune","147,184,255",49244]];
var PF={Merkur:"Der kleinste Planet und der Sonne am nächsten.",Venus:"Fast so groß wie die Erde und nach dem Mond das hellste Objekt am Nachthimmel.",Mars:"Der Rote Planet, etwa halb so groß wie die Erde.",Jupiter:"Der größte Planet. Schon im Fernglas sieht man seine vier großen Monde als Pünktchen.",Saturn:"Der Planet mit den Ringen. Für die Ringe brauchst du ein kleines Teleskop.",Uranus:"Ein Eisriese, mit bloßem Auge kaum zu erkennen.",Neptun:"Der fernste Planet, nur mit Fernglas oder Teleskop zu sehen."};
var plan=[],moon=null,sun=null,jm=null,planT=0;
function updPlan(d){plan=PL.map(function(p){var g=A.GeoVector(p[1],d,true),l=Math.hypot(g.x,g.y,g.z);return{p:p,v:[g.x/l,g.y/l,g.z/l],au:l,mag:A.Illumination(p[1],d).mag}});
 var me=A.Equator("Moon",d,obs,false,true);moon={v:vRD(me.ra*15,me.dec),km:me.dist*149597870.7,ill:A.Illumination("Moon",d)};
 var s=A.GeoVector("Sun",d,true),sl=Math.hypot(s.x,s.y,s.z);sun={v:[s.x/sl,s.y/sl,s.z/sl],au:sl};
 try{var J=plan[3],j=A.JupiterMoons(d),gv=A.GeoVector("Jupiter",d,true);jm=[["Io",j.io],["Europa",j.europa],["Ganymed",j.ganymede],["Kallisto",j.callisto]].map(function(m){return{n:m[0],v:norm([gv.x+m[1].x,gv.y+m[1].y,gv.z+m[1].z])}})}catch(e){jm=null}
 planT=d.getTime()}

/* ---------- Zeichnen (2D-Ebene) ---------- */
var hits=[],sel=null,lastT=0,tick=0,FDT=16;
var moonImg=new Image();moonImg.src="bilder/mond.png";
function txt(s,x,y,a,col,size,w){cx.font=(w||600)+" "+(size||12)+"px -apple-system,system-ui,sans-serif";cx.lineWidth=3;cx.strokeStyle="rgba(4,10,24,"+(.75*a)+")";cx.strokeText(s,x,y);cx.fillStyle="rgba("+(col||"232,238,255")+","+a+")";cx.fillText(s,x,y)}
function glow(x,y,r,c,a){var g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba("+c+","+a+")");g.addColorStop(1,"rgba("+c+",0)");cx.fillStyle=g;cx.fillRect(x-r,y-r,2*r,2*r)}
function disc(x,y,r,c,a){cx.beginPath();cx.arc(x,y,r,0,7);cx.fillStyle="rgba("+c+","+a+")";cx.fill()}
function seg(a,b){if(a[2]<0&&b[2]<0)return;if(a[2]<0||b[2]<0){var k=a[2]/(a[2]-b[2]),m=norm([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,0]);if(a[2]<0)a=m;else b=m}var p=proj(a),q=proj(b);if(!p||!q||p.z<.02||q.z<.02)return;if(Math.max(p.x,q.x)<0||Math.min(p.x,q.x)>W||Math.max(p.y,q.y)<0||Math.min(p.y,q.y)>H)return;cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y)}
var LV=[];LINES.forEach(function(c){c.forEach(function(l){LV.push(l.map(function(p){return vRD(p[0],p[1])}))})});
var NV=LABELS.map(function(l){return{n:l[0],v:vRD(l[1],l[2])}});
var NSV=NS.map(function(s){return{n:s[0],v:vRD(s[1],s[2]),m:s[3],ly:s[4],con:s[5],ci:s[6]}});
DSO.forEach(function(o){o.v=vRD(o.ra,o.de)});
var C16=["N","NNO","NO","ONO","O","OSO","SO","SSO","S","SSW","SW","WSW","W","WNW","NW","NNW"];
var C16L=["Norden","Nordnordosten","Nordosten","Ostnordosten","Osten","Ostsüdosten","Südosten","Südsüdosten","Süden","Südsüdwesten","Südwesten","Westsüdwesten","Westen","Westnordwesten","Nordwesten","Nordnordwesten"];
function comp(az){return C16L[Math.round(az/22.5)%16]}
function draw2D(d,day){cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);hits=[];cx.textBaseline="middle";var al=body.classList.contains("align");
 /* Sternbildlinien und Namen */
 if(SET.linien){cx.beginPath();LV.forEach(function(l){for(var i=1;i<l.length;i++)seg(hor(l[i-1]),hor(l[i]))});cx.strokeStyle="rgba(150,185,255,"+(.3*(1-day*.6))+")";cx.lineWidth=1;cx.stroke()}
 if(SET.namen&&view.fov>14){var ca=Math.min(.6,(view.fov-14)/20);cx.textAlign="center";NV.forEach(function(l){var h=hor(l.v);if(h[2]<.02)return;var p=proj(h);if(on(p,0)){txt(l.n.toUpperCase(),p.x,p.y,ca*.8,"160,190,255",10,700);var c=CONS.filter(function(x){return x.n===l.n})[0];if(c)hits.push({x:p.x,y:p.y,r:22,k:"con",o:c})}})}
 cx.textAlign="left";
 /* Galaxien und Nebel */
 if(SET.namen)DSO.forEach(function(o){var h=hor(o.v);if(h[2]<.01)return;var p=proj(h);if(!on(p,40))return;var r=Math.max(5,o.s/120*D*ppr);
  if(!o.b||r<12){cx.beginPath();cx.ellipse(p.x,p.y,Math.min(r,30),Math.min(r,30)*.7,0,0,7);cx.strokeStyle="rgba(190,170,255,.45)";cx.lineWidth=1;cx.stroke()}
  if(view.fov<95)txt(o.n,p.x+Math.min(r,30)+4,p.y,.7,"205,190,255",11,600);hits.push({x:p.x,y:p.y,r:Math.max(26,Math.min(r,90)),k:"dso",o:o})});
 /* helle Sterne mit Namen */
 var MS=meineSterne(),ml=view.fov>80?1.3:view.fov>45?2.0:view.fov>20?3:5;NSV.forEach(function(s){var h=hor(s.v);if(h[2]<-.02)return;var p=proj(h);if(!on(p,10))return;hits.push({x:p.x,y:p.y,r:24,k:"star",o:s});var mp=MS[s.n];if(mp){txt(s.n,p.x+7,p.y-6,.9,"232,238,255",12,600);txt(gen(mp[0])+" Stern",p.x+7,p.y+9,.95,"255,214,120",11,700)}else if(SET.namen&&s.m<=ml)txt(s.n,p.x+7,p.y-6,.75,"232,238,255",12,600)});
 /* Planeten */
 plan.forEach(function(q){var h=hor(q.v),p=proj(h);if(!on(p,20))return;var c=q.p[2],r0=Math.max(2,4.2-.75*q.mag),rr=q.p[3]/2/(q.au*149597870.7)*ppr;
  if(h[2]<-.02){return}glow(p.x,p.y,r0*4,c,.45*(1-day*.5));
  if(rr>r0){if(q.p[0]==="Saturn"){cx.save();cx.translate(p.x,p.y);cx.beginPath();cx.ellipse(0,0,rr*2.25,rr*.8,-.4,0,7);cx.strokeStyle="rgba(240,215,165,.85)";cx.lineWidth=Math.max(1,rr*.28);cx.stroke();cx.restore()}
   disc(p.x,p.y,rr,c,1);if(q.p[0]==="Jupiter"){cx.save();cx.beginPath();cx.arc(p.x,p.y,rr,0,7);cx.clip();cx.fillStyle="rgba(170,120,80,.45)";cx.fillRect(p.x-rr,p.y-rr*.35,2*rr,rr*.22);cx.fillRect(p.x-rr,p.y+rr*.15,2*rr,rr*.2);cx.restore()}}
  else disc(p.x,p.y,r0,c,1);
  txt(q.p[0],p.x+Math.max(r0,rr)+6,p.y-7,.95,c,13,700);hits.push({x:p.x,y:p.y,r:Math.max(28,rr+10),k:"planet",o:q})});
 if(jm&&view.fov<4)jm.forEach(function(m){var p=proj(hor(m.v));if(!on(p,5))return;disc(p.x,p.y,1.6,"240,240,235",1);txt(m.n,p.x+4,p.y+9,.7,"220,225,240",10,600)});
 /* Sonne */
 var sh=hor(sun.v),sp=proj(sh),finst=dot(sun.v,moon.v)>Math.cos(1.2*D);if(on(sp,60)){glow(sp.x,sp.y,60,"255,230,160",.5);var sr=Math.max(11,.267*D*ppr);disc(sp.x,sp.y,sr,"255,244,214",1);if(finst){var mp0=proj(hor(moon.v)),ve=sr/(.267*D*ppr);if(mp0){cx.save();cx.beginPath();cx.arc(sp.x,sp.y,sr+.5,0,7);cx.clip();disc(sp.x+(mp0.x-sp.x)*ve,sp.y+(mp0.y-sp.y)*ve,1737.4/moon.km*ppr*ve,"38,62,100",1);cx.restore()}}txt("Sonne",sp.x+sr+6,sp.y-8,.95,"255,235,190",13,700);hits.push({x:sp.x,y:sp.y,r:Math.max(30,sr),k:"sun",o:sun})}
 /* Mond */
 if(!finst)drawMoon();
 /* Sternschnuppen, Satelliten */
 drawMet(d);drawSats(d,aa(sh).alt);
 /* Flugzeuge (vor den Türmen, damit nahe Türme sie verdecken) */
 drawPlanes(day);
 /* Türme */
 drawTowers(day);
 /* Himmelsrichtungen */
 cx.textAlign="center";for(var a=0;a<360;a+=15){var h0=vAA(a,0),p0=proj(h0);if(!on(p0,30))continue;var big=a%45===0,ab=proj(vAA(a,big?1.2:.6));if(ab){cx.beginPath();cx.moveTo(p0.x,p0.y);cx.lineTo(ab.x,ab.y);cx.strokeStyle="rgba(255,230,163,"+(big?.7:.35)+")";cx.lineWidth=1.4;cx.stroke()}
  if(big){var pl=proj(vAA(a,2.6));if(pl)txt(C16[a/22.5],pl.x,pl.y,.9,"255,230,163",a%90===0?15:12,700)}}
 cx.textAlign="left";
 /* Auswahl */
 if(sel&&sel.k!=="con"){var hp=selPos();if(hp&&on(hp,30)){cx.beginPath();cx.arc(hp.x,hp.y,sel.k==="moon"?mR+6:18,0,7);cx.strokeStyle="rgba(255,236,180,.95)";cx.lineWidth=1.8;cx.stroke()}}
 drawGuide(FDT);
 if(al&&ausZiel){var zp=zielPos(ausZiel);if(zp&&on(zp,30)){cx.beginPath();cx.arc(zp.x,zp.y,20,0,7);cx.setLineDash([5,5]);cx.strokeStyle="rgba(255,230,163,.95)";cx.lineWidth=2;cx.stroke();cx.setLineDash([])}}}
var mR=14;
function drawMoon(){var h=hor(moon.v),p=proj(h);if(!on(p,80))return;var r=Math.max(14,1737.4/moon.km*ppr);mR=r;
 var n=proj(hor(norm([moon.v[0],moon.v[1],moon.v[2]+.003]))),s=proj(hor(norm(lerp(moon.v,sun.v,.003))));if(!n||!s)return;
 var ra=Math.atan2(n.x-p.x,-(n.y-p.y)),sa=Math.atan2(s.y-p.y,s.x-p.x),pa=moon.ill.phase_angle*D,k=Math.cos(pa);
 glow(p.x,p.y,r*3.4,"170,205,240",.08+.22*moon.ill.phase_fraction);
 cx.save();cx.translate(p.x,p.y);cx.beginPath();cx.arc(0,0,r,0,7);cx.clip();
 if(moonImg.complete&&moonImg.naturalWidth){cx.save();cx.rotate(ra);cx.drawImage(moonImg,-r,-r,2*r,2*r);cx.restore()}else disc(0,0,r,"230,230,220",1);
 cx.rotate(sa);cx.beginPath();cx.arc(0,0,r+1,-Math.PI/2,Math.PI/2,true);
 cx.ellipse(0,0,Math.max(.01,Math.abs(k)*(r+1)),r+1,0,Math.PI/2,-Math.PI/2,k<0);cx.closePath();cx.fillStyle="rgba(5,12,30,.9)";cx.fill();cx.restore();
 txt("Mond",p.x+r+6,p.y-r*.6,.95,"232,238,255",13,700);hits.push({x:p.x,y:p.y,r:Math.max(30,r),k:"moon",o:moon})}
function tw(t){var dN=(t.la-ort.lat)*111133,dE=(t.lo-ort.lon)*111320*Math.cos(ort.lat*D),dd=Math.hypot(dN,dE);return{d:dd,az:(Math.atan2(dE,dN)/D+360)%360,alt:Math.atan2(t.g+t.h-ort.el,dd)/D}}
function twPt(t,g,y,x){return vAA(g.az+x/g.d/D,Math.atan2(t.g+y-ort.el,g.d)/D)}
var TMAT={st:[[232,196,140],[178,142,100],[196,184,166],[166,156,142]],st2:[[200,166,116],[150,118,82],[176,165,148],[148,139,126]],pa:[[206,216,178],[176,190,152],[186,194,176],[160,170,156]],cu:[[118,176,150],[78,128,110],[124,170,150],[96,142,124]],sl:[[104,110,116],[70,76,84],[78,86,90],[58,64,70]],au:[[248,206,100],[226,176,70],[236,198,110],[210,170,80]],win:[[54,40,32],[54,40,32],[66,66,72],[66,66,72]],clk:[[255,244,212],[255,244,212],[236,236,228],[236,236,228]]};
function drawTowers(day){if(!ort.echt&&!par.has("lat"))return;var lab=[];TOWERS.slice().sort(function(a,b){return tw(b).d-tw(a).d}).forEach(function(t){var g=tw(t);if(g.d>15000||g.d<40)return;
  var tip=proj(vAA(g.az,g.alt)),bot=proj(twPt(t,g,0,0));if(!tip||!bot)return;if(Math.max(tip.y,bot.y)<-50||Math.min(tip.y,bot.y)>H+50||Math.abs((tip.x+bot.x)/2-W/2)>W/2+Math.abs(tip.y-bot.y)*.5+60)return;
  var F=TF[t.n];if(F){var fs={};Object.keys(TMAT).forEach(function(k){var m=TMAT[k],c=function(i){return"rgb("+[0,1,2].map(function(j){return Math.round(m[i][j]*(1-day)+m[i+2][j]*day)}).join(",")+")"},gr=cx.createLinearGradient(bot.x,bot.y,tip.x,tip.y);gr.addColorStop(0,c(0));gr.addColorStop(1,c(1));fs[k]=gr});
   var P=function(x,y){return proj(twPt(t,g,y,x))};
   var fillP=function(pts,mat,shade){var q=pts.map(function(z){return P(z[0],z[1])});if(q.some(function(z){return!z}))return;cx.beginPath();q.forEach(function(z,i){i?cx.lineTo(z.x,z.y):cx.moveTo(z.x,z.y)});cx.closePath();cx.fillStyle=fs[mat];cx.fill();
    if(mat!=="win"&&mat!=="clk"){cx.strokeStyle="rgba(20,14,10,.28)";cx.lineWidth=.7;cx.stroke()}
    if(shade){var h=pts.filter(function(z){return z[0]>=shade-1e-6}).map(function(z){return P(z[0],z[1])});if(h.length>2){cx.beginPath();h.forEach(function(z,i){i?cx.lineTo(z.x,z.y):cx.moveTo(z.x,z.y)});cx.closePath();cx.fillStyle="rgba(10,6,20,.2)";cx.fill()}}};
   var B={box:function(x0,y0,x1,y1,m){var xm=(x0+x1)/2;fillP([[x0,y0],[xm,y0],[x1,y0],[x1,y1],[xm,y1],[x0,y1]],m,m!=="win"&&m!=="clk"&&m!=="au"?xm:0)},
    sym:function(pr,m,x){x=x||0;var L=pr.map(function(q){return[x-q[1],q[0]]}),Rr=pr.map(function(q){return[x+q[1],q[0]]}).reverse(),M=[[x,pr[pr.length-1][0]],[x,pr[0][0]]];
     fillP(L.concat(Rr),m,0);var hh=[[x,pr[0][0]]].concat(pr.map(function(q){return[x+q[1],q[0]]})).concat([[x,pr[pr.length-1][0]]]);if(m!=="au"){var q=hh.map(function(z){return P(z[0],z[1])});if(!q.some(function(z){return!z})){cx.beginPath();q.forEach(function(z,i){i?cx.lineTo(z.x,z.y):cx.moveTo(z.x,z.y)});cx.closePath();cx.fillStyle="rgba(10,6,20,.2)";cx.fill()}}},
    arch:function(x,y,w,h,m){var r=w/2,pts=[[x-r,y],[x+r,y],[x+r,y+h-r]];for(var i=1;i<8;i++){var a=i/8*Math.PI;pts.push([x+r*Math.cos(a),y+h-r+r*Math.sin(a)])}pts.push([x-r,y+h-r]);fillP(pts,m,0)},
    circ:function(x,y,r,m){var pts=[];for(var i=0;i<16;i++){var a=i/16*2*Math.PI;pts.push([x+r*Math.cos(a),y+r*Math.sin(a)])}fillP(pts,m,0)},
    poly:function(pts,m){fillP(pts,m,0)}};
   if(day<.5)glow(bot.x,(bot.y+tip.y)/2,Math.abs(bot.y-tip.y)*.7,"255,200,130",.07*(1-day*2));
   F(B)}
  else{var L=[],Rr=[];t.p.forEach(function(q){L.push(proj(twPt(t,g,q[0],-q[1])));Rr.push(proj(twPt(t,g,q[0],q[1])))});if(L.some(function(x){return!x}))return;var pts=L.concat(Rr.reverse());cx.beginPath();pts.forEach(function(q,i){i?cx.lineTo(q.x,q.y):cx.moveTo(q.x,q.y)});cx.closePath();cx.fillStyle="rgb(14,24,44)";cx.fill()}
  lab.push([t.n,km(g.d),tip.x,tip.y]);hits.push({x:tip.x,y:tip.y,r:30,k:"tower",o:t})});
 lab.forEach(function(l){txt(l[0],l[2]+10,l[3]-12,.95,"255,226,170",13,700);txt(l[1],l[2]+10,l[3]+3,.7,"230,220,200",11,600)})}
function km(m){return m<1000?Math.round(m/10)*10+" m":(m/1000).toLocaleString("de-DE",{maximumFractionDigits:1})+" km"}

/* ---------- Flugzeuge live ----------
   Quelle adsb.lol, Ersatz adsb.fi, Strecke von adsbdb.com, alle über den Lesedienst r.jina.ai (die Anbieter sperren den direkten Abruf aus dem Browser).
   Abgefragt wird nur die Gegend: Standort auf 0,1° gerundet, 80 Seemeilen Umkreis, alle 10 Sekunden. Gespeichert wird nur an/aus (SET.flug). */
var FL={ac:{},t:0,err:"",busy:false,wait:0,src:0,route:{},fail:0},FNM=80;
function jina(u){return fetch("https://r.jina.ai/"+u,{headers:{Accept:"application/json"}}).then(function(r){if(r.status===429)throw"many";if(!r.ok)throw"net";return r.text()}).then(function(t){
 var j=null;try{j=JSON.parse(t)}catch(e){}
 if(j&&j.data&&typeof j.data.content==="string")t=j.data.content;else if(j&&typeof j==="object")return j;
 t=t.replace(/```(json)?/g,"");var a=t.indexOf("{"),b=t.lastIndexOf("}");if(a<0||b<a)throw"fmt";return JSON.parse(t.slice(a,b+1))})}
function flLoad(){if(!SET.flug||!live()||document.hidden||FL.busy||Date.now()<FL.wait)return;FL.busy=true;FL.wait=Date.now()+1e4;
 var q="/lat/"+(Math.round(ort.lat*10)/10).toFixed(1)+"/lon/"+(Math.round(ort.lon*10)/10).toFixed(1)+"/dist/"+FNM+"?_="+Math.floor(Date.now()/1e4),
  U=["https://api.adsb.lol/v2"+q,"https://opendata.adsb.fi/api/v2"+q],ord=FL.src?[1,0]:[0,1];
 var tryS=function(k){var i=ord[k];return jina(U[i]).then(function(j){var L=Array.isArray(j.ac)?j.ac:Array.isArray(j.aircraft)?j.aircraft:null;if(!L)throw"fmt";FL.src=i;var n=Number(j.now)||0;if(n&&n<1e11)n*=1000;return{L:L,now:n||Date.now()}}).catch(function(e){if(k+1<ord.length)return tryS(k+1);throw e})};
 tryS(0).then(function(r){var seen={},t0=r.now;
  r.L.forEach(function(a){if(typeof a.lat!=="number"||typeof a.lon!=="number"||a.alt_baro==="ground")return;var f=typeof a.alt_geom==="number"?a.alt_geom:a.alt_baro;if(typeof f!=="number")return;var sp=Number(a.seen_pos)||0;if(sp>60)return;
   var x=String(a.hex||"").toLowerCase();if(!x)return;var p=FL.ac[x]||(FL.ac[x]={hex:x});seen[x]=1;
   p.t=t0-sp*1000;p.lat=a.lat;p.lon=a.lon;p.h=f*.0003048;p.gs=Number(a.gs)||0;p.tr=Number(isFinite(a.track)?a.track:a.true_heading)||0;p.vr=Number(isFinite(a.geom_rate)?a.geom_rate:a.baro_rate)||0;
   p.cs=String(a.flight||"").trim();p.reg=String(a.r||"").trim();p.ty=String(a.t||"").trim();p.desc=String(a.desc||"").trim();p.mil=((Number(a.dbFlags)||0)&1)===1;p.sp=p.sp||[];var lz=p.sp[p.sp.length-1];if(!lz||p.t-lz[3]>4000){p.sp.push([p.lat,p.lon,p.h,p.t]);if(p.sp.length>36)p.sp.shift()}});
  Object.keys(FL.ac).forEach(function(x){if(!seen[x]&&Date.now()-FL.ac[x].t>45000)delete FL.ac[x]});
  FL.t=Date.now();FL.fail=0;FL.err=Date.now()-t0>9e4?"Die Flugdaten sind gerade veraltet.":"";status()})
 .catch(function(e){FL.fail++;FL.err=e==="many"?"Zu viele Abrufe, nächster Versuch in einer Minute.":"Flugdaten gerade nicht erreichbar.";FL.wait=Date.now()+(e==="many"?6e4:Math.min(6e4,1e4*FL.fail));if(FL.fail===2)melde("Flugzeuge: "+FL.err)})
 .then(function(){FL.busy=false})}
/* Ort weiterrechnen (bis 90 s), dann Richtung, Höhe am Himmel und Entfernung vom eigenen Standort. vor = zusätzliche km entlang des Kurses (für die Flugrichtung im Bild). */
function ecef(la,lo,h){la*=D;lo*=D;var a=6378.137,e=.00669438,n=a/Math.sqrt(1-e*Math.sin(la)*Math.sin(la));return[(n+h)*Math.cos(la)*Math.cos(lo),(n+h)*Math.cos(la)*Math.sin(lo),(n*(1-e)+h)*Math.sin(la)]}
function flPos(p,ms,vor,mx){var s=Math.max(0,Math.min(mx||90,(ms-p.t)/1000)),k=p.gs*1.852*s/3600+(vor||0),la=p.lat+k*Math.cos(p.tr*D)/111.2,lo=p.lon+k*Math.sin(p.tr*D)/(111.2*Math.cos(p.lat*D)),h=Math.max(0,p.h+p.vr*s/60*.0003048);return richtung(la,lo,h)}
function richtung(la,lo,h){var o=ecef(ort.lat,ort.lon,ort.el/1000),w=ecef(la,lo,h),d=[w[0]-o[0],w[1]-o[1],w[2]-o[2]],A1=ort.lat*D,B1=ort.lon*D,
 E=-Math.sin(B1)*d[0]+Math.cos(B1)*d[1],N=-Math.sin(A1)*Math.cos(B1)*d[0]-Math.sin(A1)*Math.sin(B1)*d[1]+Math.cos(A1)*d[2],U=Math.cos(A1)*Math.cos(B1)*d[0]+Math.cos(A1)*Math.sin(B1)*d[1]+Math.sin(A1)*d[2],r=Math.hypot(E,N,U);
 return{az:(Math.atan2(E,N)/D+360)%360,alt:Math.asin(U/r)/D,r:r,h:h}}
function flName(p){return p.cs||p.reg||p.hex.toUpperCase()}
function flList(){var t=Date.now();return Object.keys(FL.ac).map(function(x){var p=FL.ac[x];return{p:p,q:flPos(p,t)}}).filter(function(o){return t-o.p.t<9e4&&o.q.alt>.3}).sort(function(a,b){return a.q.r-b.q.r})}
var FSH=[[1,0],[.55,.13],[.2,.13],[-.25,.85],[-.45,.85],[-.2,.13],[-.65,.1],[-.85,.38],[-1,.38],[-.9,0],[-1,-.38],[-.85,-.38],[-.65,-.1],[-.2,-.13],[-.45,-.85],[-.25,-.85],[.2,-.13],[.55,-.13]];
function drawPlanes(day){if(!SET.flug||!live())return;var t=Date.now(),n=0;
 flList().forEach(function(o){var q=o.q,p=proj(vAA(q.az,q.alt));if(!on(p,20))return;var m=flPos(o.p,t,3),pm=proj(vAA(m.az,m.alt)),ang=pm?Math.atan2(pm.y-p.y,pm.x-p.x):0,
  z=Math.max(6,Math.min(14,16-q.r/9)),c=o.p.mil?"255,112,72":"255,233,176",al=Math.max(.65,1-q.r/300);
  /* Spur der letzten Minuten */
  if(o.p.sp){var vp=null,L=o.p.sp;for(var i=0;i<=L.length;i++){var sq=i<L.length?richtung(L[i][0],L[i][1],L[i][2]):q,pp=sq.alt>0?proj(vAA(sq.az,sq.alt)):null;if(pp&&pp.z<.05)pp=null;if(pp&&vp){cx.beginPath();cx.moveTo(vp.x,vp.y);cx.lineTo(pp.x,pp.y);cx.strokeStyle="rgba("+c+","+(.55*al*(i/(L.length||1))).toFixed(3)+")";cx.lineWidth=1.6;cx.stroke()}vp=pp}}
  cx.save();cx.translate(p.x,p.y);cx.rotate(ang);cx.beginPath();FSH.forEach(function(s,k){k?cx.lineTo(s[0]*z,s[1]*z):cx.moveTo(s[0]*z,s[1]*z)});cx.closePath();
  cx.fillStyle="rgba("+c+","+al+")";cx.strokeStyle="rgba(4,10,24,.8)";cx.lineWidth=1.5;cx.stroke();cx.fill();cx.restore();
  if((t+parseInt(o.p.hex.slice(-2),16)*7)%1300<110)glow(p.x,p.y,12,"255,255,255",.9);
  hits.push({x:p.x,y:p.y,r:42,k:"plane",o:o.p,l:SET.namen&&n<12?72:0});
  if(SET.namen&&n<12){txt(flName(o.p),p.x+z+5,p.y-7,.92*al,c,12,700);txt(km(q.r*1000),p.x+z+5,p.y+8,.72*al,"230,225,210",11,600);n++}})}
/* Meldungen: fliegt gleich fast über dich hinweg, oder dicht am Mond vorbei (geradeaus weitergerechnet, höchstens 2 Minuten) */
function mondH(d){var e=A.Equator("Moon",d,obs,true,true),h=A.Horizon(d,obs,e.ra,e.dec);return vAA(h.azimuth,h.altitude)}
function flMeld(){if(!SET.flug||!live()||document.hidden||!$("start").hidden||body.classList.contains("align"))return;var t=Date.now(),m0=mondH(new Date(t)),m1=mondH(new Date(t+12e4)),mo=m0[2]>.1&&moon&&moon.ill.phase_fraction>.1;
 flList().forEach(function(o){var p=o.p;if(o.q.r>70)return;var b=null,u=null;for(var s=5;s<=120;s+=1){var q=flPos(p,t+s*1000,0,200),v=vAA(q.az,q.alt);if(!u&&q.alt>78)u=s;if(mo){var w=Math.acos(Math.min(1,dot(v,norm(lerp(m0,m1,s/120)))))/D;if(!b||w<b.w)b={w:w,s:s}}}
  if(b&&b.w<.7&&b.s>8&&!p.mm){p.mm=1;melde("In etwa "+b.s+" Sekunden könnte "+flName(p)+" dicht am Mond vorbeifliegen.",8000);if(!GUIDE)GUIDE={s:{k:"moon",o:moon},t:0}}
  else if(u&&u>8&&o.q.alt<72&&!p.mu){p.mu=1;melde(flName(p)+" fliegt in etwa "+u+" Sekunden fast genau über dich hinweg.",6000)}})}
setInterval(function(){try{flMeld()}catch(e){}},3000);
var AL={DLH:"Lufthansa",CLH:"Lufthansa CityLine",CFG:"Condor",EWG:"Eurowings",EWE:"Eurowings Europe",OCN:"Discover Airlines",GEC:"Lufthansa Cargo",BOX:"AeroLogic",TUI:"TUI fly",SXS:"SunExpress",RYR:"Ryanair",RUK:"Ryanair UK",LDA:"Lauda Europe",WZZ:"Wizz Air",WMT:"Wizz Air Malta",WUK:"Wizz Air UK",EZY:"easyJet",EJU:"easyJet Europe",EZS:"easyJet Schweiz",KLM:"KLM",KLC:"KLM Cityhopper",AFR:"Air France",BAW:"British Airways",AUA:"Austrian Airlines",SWR:"Swiss",EDW:"Edelweiss Air",BEL:"Brussels Airlines",LOT:"LOT",ENT:"Enter Air",CSA:"Czech Airlines",TVS:"Smartwings",THY:"Turkish Airlines",PGT:"Pegasus",UAE:"Emirates",QTR:"Qatar Airways",ETD:"Etihad",SVA:"Saudia",GFA:"Gulf Air",SAS:"SAS",FIN:"Finnair",NOZ:"Norwegian",NSZ:"Norwegian",NAX:"Norwegian",IBE:"Iberia",VLG:"Vueling",AEA:"Air Europa",TAP:"TAP Air Portugal",ITY:"ITA Airways",DLA:"Air Dolomiti",AEE:"Aegean",CTN:"Croatia Airlines",ASL:"Air Serbia",ROT:"Tarom",BTI:"airBaltic",ICE:"Icelandair",EIN:"Aer Lingus",ELY:"El Al",MSR:"EgyptAir",RJA:"Royal Jordanian",SIA:"Singapore Airlines",THA:"Thai Airways",CPA:"Cathay Pacific",CCA:"Air China",CES:"China Eastern",CSN:"China Southern",CHH:"Hainan Airlines",CAL:"China Airlines",EVA:"EVA Air",KAL:"Korean Air",AAR:"Asiana",JAL:"Japan Airlines",ANA:"ANA",HVN:"Vietnam Airlines",AIC:"Air India",UAL:"United",DAL:"Delta",AAL:"American Airlines",ACA:"Air Canada",CLX:"Cargolux",BCS:"DHL",DHK:"DHL",FDX:"FedEx",UPS:"UPS",NJE:"NetJets",GAF:"Deutsche Luftwaffe",RCH:"US Air Force",KZR:"Air Astana",UZB:"Uzbekistan Airways"};
var AT={A306:"Airbus A300",A310:"Airbus A310",A318:"Airbus A318",A319:"Airbus A319",A19N:"Airbus A319neo",A320:"Airbus A320",A20N:"Airbus A320neo",A321:"Airbus A321",A21N:"Airbus A321neo",A332:"Airbus A330-200",A333:"Airbus A330-300",A338:"Airbus A330-800neo",A339:"Airbus A330-900neo",A343:"Airbus A340-300",A346:"Airbus A340-600",A359:"Airbus A350-900",A35K:"Airbus A350-1000",A388:"Airbus A380",A400:"Airbus A400M",BCS1:"Airbus A220-100",BCS3:"Airbus A220-300",B734:"Boeing 737-400",B737:"Boeing 737-700",B738:"Boeing 737-800",B739:"Boeing 737-900",B38M:"Boeing 737 MAX 8",B39M:"Boeing 737 MAX 9",B3XM:"Boeing 737 MAX 10",B744:"Boeing 747-400 (Jumbojet)",B748:"Boeing 747-8 (Jumbojet)",B752:"Boeing 757-200",B763:"Boeing 767-300",B772:"Boeing 777-200",B77L:"Boeing 777F",B77W:"Boeing 777-300ER",B788:"Boeing 787-8 Dreamliner",B789:"Boeing 787-9 Dreamliner",B78X:"Boeing 787-10 Dreamliner",MD11:"McDonnell Douglas MD-11",E170:"Embraer 170",E75L:"Embraer 175",E190:"Embraer 190",E195:"Embraer 195",E290:"Embraer 190-E2",E295:"Embraer 195-E2",CRJ9:"Bombardier CRJ900",AT72:"ATR 72",AT75:"ATR 72",AT76:"ATR 72",DH8D:"Dash 8-400",C172:"Cessna 172",C152:"Cessna 152",EC35:"Hubschrauber EC135",EC45:"Hubschrauber EC145/H145",C17:"Boeing C-17 Globemaster"};
/* Strecke und Fluggesellschaft erst beim Antippen holen (adsbdb.com), je Flugnummer einmal */
function flRoute(p){if(!p.cs)return null;var R=FL.route[p.cs];if(R)return R;R=FL.route[p.cs]={st:"load"};
 jina("https://api.adsbdb.com/v0/callsign/"+encodeURIComponent(p.cs)).then(function(j){var f=j&&j.response&&j.response.flightroute;if(!f||!f.origin||!f.destination)throw 0;R.al=f.airline&&f.airline.name||"";R.o=f.origin;R.d=f.destination;R.st="ok"})
  .catch(function(){R.st="none"}).then(function(){if(sel&&sel.o===p)fill()});return R}
function apt(a){var n=a.municipality||a.name||"?";return n+(a.iata_code?" ("+a.iata_code+")":"")}

/* ---------- Zeitreise ---------- */
var OFF=0,ZB=0,FAST=false;
function live(){return !FAST&&Math.abs(OFF)<1500}
function setOff(ms){var t=base().getTime(),a=Date.UTC(1900,0,2),b=Date.UTC(2100,0,1);OFF=Math.max(a-t,Math.min(b-t,ms));if(!live()){FL.ac={};if(sel&&sel.k==="plane")zu()}else FL.wait=0}
function reise(ms){FAST=false;ZB=ms;setOff(ms);ZB=OFF;$("zReg").value=0;zeitText();updR(now());updPlan(now())}
function jetzt(){GUIDE=null;schw=null;zu();if(view.fov<25)setFov(70);reise(0);melde("Zurück in der Gegenwart.")}
function zeitText(){var d=now(),p=function(n){return(n<10?"0":"")+n};$("zText").textContent=live()?"Jetzt":d.toLocaleDateString("de-DE",{weekday:"short",day:"numeric",month:"long",year:"numeric"})+", "+hm(d)+" Uhr";
 $("zFast").textContent=FAST?"Anhalten":"Zeitraffer";$("zurueck").hidden=live();
 if(document.activeElement!==$("zDat"))$("zDat").value=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes());status()}

/* ---------- ISS, Tiangong und helle Satelliten ----------
   Bahndaten: CelesTrak, höchstens alle 12 Stunden, gespeichert auf dem Gerät. Gerechnet wird mit satellite.js (SGP4). */
var SK="himmel_sat_v1",ST=[{id:25544,n:"ISS",c:"255,255,255"},{id:48274,n:"Tiangong",c:"255,226,170"}],SATS=[],satErr="",satWait=0;
function pad(x,n){x=String(x);while(x.length<n)x=" "+x;return x}
function expo(x){if(!x)return" 00000-0";var e=Math.floor(Math.log10(Math.abs(x)))+1,m=Math.round(Math.abs(x)/Math.pow(10,e)*1e5);if(m>=1e5){m=1e4;e++}return(x<0?"-":" ")+("0000"+m).slice(-5)+(e>0?"+":"-")+Math.abs(e)}
/* OMM-Format in die klassischen zwei Zeilen umsetzen, damit auch sechsstellige Nummern gehen */
function lines2(o){var t=new Date(String(o.EPOCH).slice(0,19)+"Z"),fr=Number("0"+(String(o.EPOCH).match(/\.\d+/)||[".0"])[0]),y=t.getUTCFullYear(),dd=(t.getTime()-Date.UTC(y,0,1))/864e5+1+fr/86400,nd=Number(o.MEAN_MOTION_DOT)||0;
 var ep=("0"+y%100).slice(-2)+("00"+dd.toFixed(8)).slice(-12),n=(nd<0?"-":" ")+Math.abs(nd).toFixed(8).slice(1);
 return["1 00000U 00000A   "+ep+" "+n+" "+expo(Number(o.MEAN_MOTION_DDOT))+" "+expo(Number(o.BSTAR))+" 0  9990",
 "2 00000 "+pad(Number(o.INCLINATION).toFixed(4),8)+" "+pad(Number(o.RA_OF_ASC_NODE).toFixed(4),8)+" "+("0000000"+Math.round(Number(o.ECCENTRICITY)*1e7)).slice(-7)+" "+pad(Number(o.ARG_OF_PERICENTER).toFixed(4),8)+" "+pad(Number(o.MEAN_ANOMALY).toFixed(4),8)+" "+pad(Number(o.MEAN_MOTION).toFixed(8),11)+"    00"]}
var ROCK=[[/^SL-3 /,"Wostok","sowjetische"],[/^SL-4 /,"Sojus","sowjetische oder russische"],[/^SL-6 /,"Molnija","sowjetische oder russische"],[/^SL-8 /,"Kosmos-3M","sowjetische oder russische"],[/^SL-11 /,"Zyklon-2","sowjetische oder russische"],[/^SL-12 /,"Proton","sowjetische oder russische"],[/^SL-14 /,"Zyklon-3","sowjetische oder russische"],[/^SL-16 /,"Zenit-2","sowjetische oder russische"],[/^CZ-/,"Langer Marsch","chinesische"],[/^ARIANE/,"Ariane","europäische"],[/^(ATLAS|CENTAUR)/,"Atlas-Centaur","amerikanische"],[/^DELTA/,"Delta","amerikanische"],[/^(THOR|AGENA)/,"Thor-Agena","amerikanische"],[/^TITAN/,"Titan","amerikanische"],[/^FALCON/,"Falcon 9","amerikanische"],[/^H-?2/,"H-II","japanische"],[/^PSLV/,"PSLV","indische"]];
var KNOWN=[[/^COSMOS|^KOSMOS/,"Sowjetischer oder russischer Satellit. „Kosmos“ ist ein Sammelname für sehr viele verschiedene Satelliten."],[/^ENVISAT/,"Europäischer Umweltsatellit. Seit 2012 antwortet er nicht mehr und kreist als Weltraumschrott weiter."],[/^TERRA$/,"Erdbeobachtungssatellit der NASA."],[/^AQUA$/,"Erdbeobachtungssatellit der NASA, vor allem für Wasser und Wetter."],[/^AJISAI|^EGS/,"Japanische Spiegelkugel zur Vermessung der Erde. Sie hat keine Elektronik und blitzt beim Drehen auf."],[/^BLUE ?BIRD/,"Satellit mit riesiger Antenne, der normale Handys direkt aus dem All versorgen soll."],[/^BLUE ?WALKER/,"Testsatellit für Handyempfang aus dem All, Vorläufer der BlueBird-Satelliten."],[/^HAVEN-?1/,"Private Raumstation der Firma Vast."],[/^NOAA|^METEOR|^METOP|^FENGYUN/,"Wettersatellit."],[/^YAOGAN/,"Chinesischer Erdbeobachtungssatellit."],[/^STARLINK/,"Internetsatellit von SpaceX."]];
function rocket(raw){for(var i=0;i<ROCK.length;i++)if(ROCK[i][0].test(raw+" "))return ROCK[i];return null}
function satName(n){var b=n.match(/BLUE ?BIRD[- ]*(\S*)/i);if(b)return["BlueBird"+(b[1]?" "+b[1]:""),1];if(/BLUE ?WALKER/i.test(n))return["BlueWalker 3",1];if(/^HAVEN-?1/i.test(n))return["Haven-1",1];
 if(/R\/B|\bDEB\b|CENTAUR|ROCKET/i.test(n)){var r=rocket(n);return[(r?r[1]+"-":"")+"Raketenstufe",0]}if(/ENVISAT/i.test(n))return["Envisat",0];return[n.replace(/\s*\(.*\)/,"")||"Satellit",0]}
function satUse(S){SATS=[];S.l.forEach(function(x){try{var r=window.satellite.twoline2satrec(x[2],x[3]);if(r.error)return;var st=ST.filter(function(s){return s.id===x[0]})[0];
 if(st){st.rec=r;st.raw=x[1];st.des=x[4]||"";st.pp=null}else{var t=satName(x[1]);SATS.push({rec:r,n:t[0],big:t[1],raw:x[1],id:x[0],des:x[4]||""})}}catch(e){}});status()}
function satLoad(){if(!SET.sat||document.hidden||Date.now()<satWait)return;var S=null;try{S=JSON.parse(localStorage.getItem(SK)||"null")}catch(e){}
 var age=S&&Array.isArray(S.l)?Date.now()-S.t:1/0;if(age<7*864e5&&!ST[0].rec)satUse(S);
 if(age<12*36e5){satWait=S.t+12*36e5;return}satWait=Date.now()+18e5;
 var U="https://celestrak.org/NORAD/elements/gp.php?FORMAT=JSON&",get=function(q){return fetch(U+q).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){return Array.isArray(j)?j:null}).catch(function(){return null})};
 Promise.all([get("GROUP=STATIONS"),get("GROUP=VISUAL"),get("NAME=BLUEBIRD")]).then(function(L){
  if(!L[0]){satErr="Bahndaten gerade nicht erreichbar.";return}
  var seen={},l=[],add=function(o){var id=Number(o.NORAD_CAT_ID);if(!id||seen[id]||l.length>=260)return;var z=lines2(o);if(/NaN/.test(z[0]+z[1]))return;seen[id]=1;l.push([id,String(o.OBJECT_NAME||"").slice(0,40),z[0],z[1],String(o.OBJECT_ID||"").slice(0,12)])};
  L[0].forEach(function(o){if(ST.some(function(s){return s.id===Number(o.NORAD_CAT_ID)})||/^HAVEN-?1/i.test(o.OBJECT_NAME))add(o)});(L[2]||[]).forEach(function(o){if(!/DEB|R\/B/.test(o.OBJECT_NAME))add(o)});(L[1]||[]).forEach(add);
  if(!l.length)return;satErr="";var N={t:Date.now(),l:l};satUse(N);try{localStorage.setItem(SK,JSON.stringify(N))}catch(e){}})}
/* null, wenn die Bahndaten für den Zeitpunkt nicht taugen (mehr als 6 Tage Abstand) */
function satPos(rec,d,g){if(!rec)return null;var S=window.satellite,ep=(rec.jdsatepoch-2440587.5)*864e5;if(Math.abs(d.getTime()-ep)>6*864e5)return null;var pv=S.propagate(rec,d);if(!pv||!pv.position)return null;g=g||S.gstime(d);
 var la=S.ecfToLookAngles({latitude:ort.lat*D,longitude:ort.lon*D,height:ort.el/1000},S.eciToEcf(pv.position,g));return{az:(la.azimuth/D+360)%360,alt:la.elevation/D,r:la.rangeSat,p:pv.position,v:pv.velocity,g:g}}
function sunV(d){var s=A.GeoVector("Sun",d,true),l=Math.hypot(s.x,s.y,s.z);return[s.x/l,s.y/l,s.z/l]}
function lit(q,s){var r=Math.hypot(q.p.x,q.p.y,q.p.z),c=(q.p.x*s[0]+q.p.y*s[1]+q.p.z*s[2])/r;return c>-Math.sqrt(Math.max(0,1-Math.pow(6371/r,2)))}
function altOf(b,d){var e=A.Equator(b,d,obs,true,true);return A.Horizon(d,obs,e.ra,e.dec)}
/* Sichtbare Überflüge: über 10° hoch, Satellit in der Sonne, Himmel dunkel genug */
function passes(s,from,hrs,max){var L=[],cur=null,t0=from.getTime(),end=t0+hrs*36e5;for(var t=t0;t<end;t+=20000){var d=new Date(t),q=satPos(s.rec,d);if(!q)break;if(q.alt<-20){t+=2e5;continue}
  var ok=q.alt>10&&lit(q,sunV(d))&&altOf("Sun",d).altitude<-6;
  if(ok){if(!cur)cur={a:d,az0:q.az,alt:-1};if(q.alt>cur.alt){cur.alt=q.alt;cur.az=q.az;cur.m=d}cur.e=d;cur.az1=q.az}else if(cur){if(cur.e-cur.a>=4e4)L.push(cur);cur=null;if(L.length>=max)break}}
 if(cur&&L.length<max)L.push(cur);return L}
function nextPass(s){var t=now().getTime();if(!s.pp||t<s.pp.t||t-s.pp.t>6e5||(s.pp.l[0]&&s.pp.l[0].e<t))s.pp={t:t,l:passes(s,now(),120,3)};return s.pp.l}
function passTxt(p){return tag(p.a)+", "+hm(p.a)+" bis "+hm(p.e)+" Uhr"}
function dauer(p){var m=Math.round((p.e-p.a)/6e4);return m<1?"unter 1 Minute":m===1?"1 Minute":m+" Minuten"}
function drawSats(d,sunAlt){if(!SET.sat||!window.satellite)return;var g=window.satellite.gstime(d),dark=sunAlt<-4,sv=sun.v;
 if(dark)SATS.forEach(function(s){var q=satPos(s.rec,d,g);if(!q||q.alt<1||!lit(q,sv))return;var p=proj(vAA(q.az,q.alt));if(!on(p,10))return;
  glow(p.x,p.y,s.big?12:8,"200,225,255",.5);disc(p.x,p.y,s.big?2.3:1.7,"255,255,255",.95);if(SET.namen&&(s.big||view.fov<45))txt(s.n,p.x+8,p.y-7,.6,"190,220,255",11,600);hits.push({x:p.x,y:p.y,r:26,k:"sat",o:s})});
 ST.forEach(function(s){var q=satPos(s.rec,d,g);if(!q||q.alt<0)return;
  cx.beginPath();var pen=false;for(var i=-240;i<=240;i+=15){var a=satPos(s.rec,new Date(d.getTime()+i*1000)),u=a&&a.alt>0&&proj(vAA(a.az,a.alt));if(u&&u.z>.05){pen?cx.lineTo(u.x,u.y):cx.moveTo(u.x,u.y);pen=true}else pen=false}
  cx.setLineDash([4,7]);cx.lineWidth=1.4;cx.strokeStyle="rgba(170,220,255,.55)";cx.stroke();cx.setLineDash([]);
  var p=proj(vAA(q.az,q.alt));if(!on(p,20))return;var vis=dark&&lit(q,sv);if(vis)glow(p.x,p.y,22,s.c,.8);disc(p.x,p.y,vis?3.4:2.2,s.c,vis?1:.6);txt(s.n+(vis?"":" (nicht sichtbar)"),p.x+10,p.y-9,.95,s.c,13,700);hits.push({x:p.x,y:p.y,r:32,k:"sat",o:s})})}
function satInfo(o){var d=now(),q=satPos(o.rec,d),st=ST.indexOf(o)>=0;if(!q)return{t:o.n,s:"Satellit",r:[],x:o.rec?"Für diesen Zeitpunkt gibt es keine brauchbaren Bahndaten. Sie gelten nur für ein paar Tage.":satErr||"Bahndaten werden geladen …"};
 var S=window.satellite,h=S.eciToGeodetic(q.p,q.g).height,v=Math.hypot(q.v.x,q.v.y,q.v.z)*3600,sa=aa(hor(sun.v)).alt,L=lit(q,sunV(d)),t,rk=/R\/B|CENTAUR/i.test(o.raw)?rocket(o.raw):null;
 if(o.id===25544)t="Internationale Raumstation. Seit dem Jahr 2000 leben dort ununterbrochen Menschen.";else if(o.id===48274)t="Chinesische Raumstation, der Name bedeutet „Himmelspalast“.";
 else if(/R\/B|CENTAUR/i.test(o.raw))t=rk?"Ausgebrannte Stufe einer Rakete vom Typ "+rk[1]+" ("+rk[2]+" Rakete). Sie kreist heute als Weltraumschrott.":"Ausgebrannte Raketenstufe, die heute als Weltraumschrott kreist.";
 else{var k=KNOWN.filter(function(x){return x[0].test(o.raw)})[0];t=k?k[1]:"Zu diesem Satelliten habe ich keine Beschreibung."}
 var rows=[["Höhe über der Erde",nf(h)+" km"],["Entfernung zu dir",nf(q.r)+" km"],["Geschwindigkeit",nf(Math.round(v/100)*100)+" km/h"],["Eine Erdumrundung",nf(2*Math.PI/o.rec.no)+" Minuten"],["Steht gerade",wo(vAA(q.az,q.alt))]],y=/^(\d{4})-/.exec(o.des||"");if(y)rows.push(["Gestartet",y[1]]);
 if(st){var P=nextPass(o);P.forEach(function(p,i){rows.push([i?"Danach":"Nächster Überflug",passTxt(p)+", bis "+Math.round(p.alt)+"° hoch im "+comp(p.az)])});if(!P.length)t+=" In den nächsten Tagen kommt kein gut sichtbarer Überflug."}
 return{t:o.n,s:o.raw+" · Nr. "+o.id,r:rows,x:(q.alt<=0?"":!L?"Gerade im Erdschatten, deshalb unsichtbar. ":sa>-4?"Der Himmel ist gerade zu hell, um ihn zu sehen. ":"Bei klarem Himmel jetzt mit bloßem Auge oder Fernglas zu sehen. ")+t,q:"Bahndaten: CelesTrak, gerechnet mit satellite.js"}}

/* ---------- Sternschnuppen ----------
   Zeitraum, Sonnenlänge des Höhepunkts (J2000), Fallrate ZHR und Radiant nach dem Meteorkalender der IMO. */
var MET=[["Quadrantiden",12,28,15,283.15,80,230,49],["Lyriden",4,14,16,32.32,18,271,34],["Eta-Aquariiden",4,19,39,45.5,50,338,-1],["Südliche Delta-Aquariiden",7,12,42,127,25,340,-16],["Perseiden",7,17,38,140,100,48,58],["Orioniden",10,2,36,208,20,95,16],["Leoniden",11,6,24,235.27,15,152,22],["Geminiden",12,4,16,262.2,150,112,33],["Ursiden",12,17,9,270.7,10,217,76]]
 .map(function(m){return{n:m[0],mo:m[1],dy:m[2],len:m[3],l:m[4],z:m[5],v:vRD(m[6],m[7]),pk:{}}});
function peak(s,y){if(!s.pk[y])s.pk[y]=A.SearchSunLongitude((s.l+.01397*(y-2000))%360,new Date(Date.UTC(y,s.mo-1,s.dy-1)),60).date;return s.pk[y]}
function metAkt(s,d){for(var y=d.getFullYear()-1;y<=d.getFullYear();y++){var a=new Date(y,s.mo-1,s.dy).getTime();if(d>=a&&d<a+s.len*864e5)return peak(s,y)}return null}
function nacht(p){var a=new Date(p.getTime()-432e5),b=new Date(p.getTime()+432e5),f={day:"numeric",month:"numeric"};return a.toLocaleDateString("de-DE",f)+" auf "+b.toLocaleDateString("de-DE",f)}
function drawMet(d){MET.forEach(function(s){var h=hor(s.v);if(h[2]<.02||!metAkt(s,d))return;var p=proj(h);if(!on(p,20))return;cx.beginPath();for(var i=0;i<8;i++){var a=i*Math.PI/4;cx.moveTo(p.x+7*Math.cos(a),p.y+7*Math.sin(a));cx.lineTo(p.x+15*Math.cos(a),p.y+15*Math.sin(a))}cx.strokeStyle="rgba(170,255,225,.6)";cx.lineWidth=1.3;cx.stroke();if(SET.namen)txt(s.n,p.x+18,p.y,.8,"170,255,225",11,700);hits.push({x:p.x,y:p.y,r:26,k:"met",o:s})})}

/* ---------- Sternbild-Sagen und Figuren ---------- */
var CONS=Object.keys(SAGEN).map(function(k){var s=SAGEN[k],l=LABELS.filter(function(x){return x[0]===s.n})[0];return{k:k,n:s.n,s:s.s,m:s.m,v:vRD(l[1],l[2]),ra:l[1],a:0}});
function initFig(){CONS.forEach(function(c){var N=12,d=[],idx=[],x,y;for(y=0;y<=N;y++)for(x=0;x<=N;x++){var u=x/N,t=y/N,p=norm([0,1,2].map(function(i){return c.m[0][i]*u+c.m[1][i]*t+c.m[2][i]}));d.push(p[0],p[1],p[2],u,t)}
 for(y=0;y<N;y++)for(x=0;x<N;x++){var q=y*(N+1)+x;idx.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}
 c.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c.vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);c.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);c.ni=idx.length})}
function drawFig(p,lp,lt,day){CONS.forEach(function(c){var z=sel&&sel.k==="con"&&sel.o===c?.6:SET.fig?.26:0;c.a+=(z-c.a)*.08;if(c.a<.01||dot(cam.f,hor(c.v))<.15)return;if(!c.t)c.t=loadTex("bilder/figuren/"+c.k.toLowerCase()+".webp");if(!c.t.ok)return;
 gl.bindTexture(gl.TEXTURE_2D,c.t);gl.uniform1i(p.u.uTex,0);gl.uniform1f(p.u.uA,c.a*(1-day*.7));gl.uniform3f(p.u.uTint,.62,.78,1);
 gl.bindBuffer(gl.ARRAY_BUFFER,c.vb);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(lt);gl.vertexAttribPointer(lt,2,gl.FLOAT,false,20,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.ib);gl.drawElements(gl.TRIANGLES,c.ni,gl.UNSIGNED_SHORT,0)});gl.uniform3f(p.u.uTint,1,1,1)}
function conInfo(o){var b=null;NSV.forEach(function(s){if(s.con===o.k&&(!b||s.m<b.m))b=s});var M=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],mo=new Date(Date.UTC(2027,2,21)+((o.ra-150+360)%360)/.98565*864e5).getUTCMonth();
 return{t:o.n,s:"Sternbild"+(o.k==="UMa"?", Teil des Großen Bären":o.k==="UMi"?", auch Kleiner Bär":""),r:(b?[["Hellster Stern",b.n]]:[]).concat([["Gegen 22 Uhr am höchsten","etwa im "+M[mo]],["Steht gerade",wo(hor(o.v))]]),x:o.s,q:"Sage frei nacherzählt. Figur: Johan Meuris/Stellarium, Free Art License."}}

/* ---------- Pfeil zum Ziel ---------- */
var GUIDE=null,schw=null;
function frisch(s){if(s.k==="planet")s.o=plan.filter(function(q){return q.p[0]===s.o.p[0]})[0]||s.o;else if(s.k==="moon")s.o=moon;else if(s.k==="sun")s.o=sun;return s}
function hv(s){frisch(s);var o=s.o,q;if(s.k==="tower"){q=tw(o);return vAA(q.az,q.alt)}if(s.k==="plane"){q=flPos(o,Date.now());return vAA(q.az,q.alt)}if(s.k==="sat"){q=satPos(o.rec,now());return q?vAA(q.az,q.alt):null}return hor(o.v)}
function oname(s){return s.k==="planet"?s.o.p[0]:s.k==="moon"?"Mond":s.k==="sun"?"Sonne":s.k==="plane"?flName(s.o):s.o.n}
function fuehre(k,o,f){panelZu();zu();var s={k:k,o:o},h=hv(s);if(!h){zeig(s);return}GUIDE={s:s,t:0};var q=aa(h);
 if(q.alt<-1)melde(oname(s)+" steht gerade unter dem Horizont.");else if(k==="sun")melde("Nie direkt in die Sonne schauen!");
 if(f&&mode==="hand")setFov(f);else if(view.fov<25||view.fov>90)setFov(70);
 if(mode==="hand"){schw={a:view.az,da:wrap(q.az-view.az),b:view.alt,db:Math.max(-20,Math.min(88,q.alt-view.fov*.17))-view.alt,t:performance.now()};zeig(s)}}
function schwenk(t){if(!schw)return;var k=Math.min(1,(t-schw.t)/900),e=k<.5?2*k*k:1-Math.pow(2-2*k,2)/2;if(k<0)return;view.az=(schw.a+schw.da*e+360)%360;view.alt=schw.b+schw.db*e;if(k>=1)schw=null}
function drawGuide(dt){if(!GUIDE)return;var s=GUIDE.s,h=hv(s);if(!h){GUIDE=null;return}var p=proj(h),n=oname(s),t=performance.now();
 if(on(p,-24)&&p.y>70&&p.y<H-90){GUIDE.t+=dt;var r=24+8*Math.sin(t/180);cx.beginPath();cx.arc(p.x,p.y,r,0,7);cx.strokeStyle="rgba(255,230,163,.95)";cx.lineWidth=2.4;cx.stroke();cx.textAlign="center";txt(n,p.x,p.y+44,1,"255,230,163",15,700);cx.textAlign="left";if(GUIDE.t>5000)GUIDE=null;return}
 var c=aa(cam.f),q=aa(h),dz=wrap(q.az-c.az),w=Math.acos(Math.max(-1,Math.min(1,dot(cam.f,h))))/D,a;
 if(Math.abs(dz)>60&&c.alt<65)a=dz>0?0:Math.PI;else a=Math.atan2(-dot(cam.u,h),dot(cam.r,h));
 var R0=Math.min(W,H)*.3,X=W/2+R0*Math.cos(a),Y=H/2+R0*Math.sin(a),b=5*Math.sin(t/200);cx.save();cx.translate(X,Y);cx.rotate(a);cx.translate(b,0);cx.beginPath();cx.moveTo(26,0);cx.lineTo(-6,-20);cx.lineTo(0,-7);cx.lineTo(-26,-7);cx.lineTo(-26,7);cx.lineTo(0,7);cx.lineTo(-6,20);cx.closePath();cx.fillStyle="rgba(255,230,163,.95)";cx.strokeStyle="rgba(4,10,24,.8)";cx.lineWidth=3;cx.stroke();cx.fill();cx.restore();
 cx.textAlign="center";txt(n,W/2,H/2-8,1,"255,230,163",18,700);txt("noch "+Math.round(w)+"°",W/2,H/2+14,.9,"232,238,255",14,600);cx.textAlign="left"}

/* ---------- Infokarte ---------- */
function nf(x,k){return x.toLocaleString("de-DE",{maximumFractionDigits:k||0})}
function hm(d){return d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})}
function tag(d){var n=now(),a=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),b=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),k=Math.round((b-a)/864e5);return k===0?"heute":k===1?"morgen":d.toLocaleDateString("de-DE",{weekday:"short",day:"numeric",month:"numeric"})}
function wo(h){var q=aa(h);return q.alt>0?comp(q.az)+", "+Math.round(q.alt)+"° hoch":"unter dem Horizont"}
function rs(b){var d=now(),u=A.SearchRiseSet(b,obs,1,d,2),s=A.SearchRiseSet(b,obs,-1,d,2),r=[];if(u)r.push(["Nächster Aufgang",tag(u.date)+", "+hm(u.date)+" Uhr"]);if(s)r.push(["Nächster Untergang",tag(s.date)+", "+hm(s.date)+" Uhr"]);return r}
var CONX=null;function con(v){var ra=(Math.atan2(v[1],v[0])/D+360)%360/15,de=Math.asin(v[2])/D,c=A.Constellation(ra,de);return CON[c.symbol]||c.name}
/* Bekannte Ereignisse für den Vergleich (Jahr, Text) */
var EREIG=[[2007,"das erste iPhone kam heraus"],[2005,"die wiederaufgebaute Frauenkirche wurde geweiht"],[2002,"das große Elbehochwasser Dresden traf"],[1990,"Deutschland wiedervereinigt wurde"],[1989,"die Mauer fiel"],[1985,"die Semperoper wiedereröffnet wurde"],[1969,"Menschen zum ersten Mal auf dem Mond landeten"],[1961,"die Berliner Mauer gebaut wurde"],[1957,"mit Sputnik der erste Satellit ins All flog"],[1945,"die Frauenkirche einstürzte"],[1912,"die Titanic sank"],[1903,"die Brüder Wright zum ersten Mal flogen"],[1886,"Carl Benz sein Automobil zum Patent anmeldete"],[1878,"die heutige Semperoper eröffnet wurde"],[1839,"zwischen Leipzig und Dresden die erste deutsche Fernbahn fuhr"],[1789,"die Französische Revolution begann"],[1743,"die Frauenkirche fertig gebaut war"],[1728,"der Zwinger fertig wurde"],[1517,"Luther seine Thesen veröffentlichte"],[1492,"Kolumbus Amerika erreichte"],[1455,"Gutenberg seine Bibel druckte"],[1206,"Dresden zum ersten Mal urkundlich erwähnt wurde"],[1054,"chinesische Astronomen die Supernova des Krebsnebels sahen"],[800,"Karl der Große zum Kaiser gekrönt wurde"],[79,"der Vesuv Pompeji verschüttete"],[-44,"Caesar ermordet wurde"],[-753,"Rom der Sage nach gegründet wurde"],[-2560,"die Cheops-Pyramide gebaut wurde (etwa)"]];
function ereignis(y,ly){var tol=Math.max(2,ly*.03),b=null;EREIG.forEach(function(e){var d=Math.abs(e[0]-y);if(d<=tol&&(!b||d<Math.abs(b[0]-y)))b=e});if(!b)return"";var d=b[0]-y;return" Das war "+(d===0?"im selben Jahr, in dem":Math.abs(d)<=2?"ungefähr, als":d>0?"etwa "+d+" Jahre, bevor":"etwa "+(-d)+" Jahre, nachdem")+" "+b[1]+"."}
/* Jeder bekommt einen eigenen Stern: dessen Licht ungefähr im Geburtsjahr losflog. Helle Sterne werden bevorzugt, jeder Stern nur einmal. */
var MEIN={},meinT="";
function meineSterne(){var key=JSON.stringify(SET.gj)+new Date().getFullYear();if(key===meinT)return MEIN;meinT=key;MEIN={};var J=new Date().getFullYear(),frei=NSV.filter(function(s){return s.ly});
 var C=SET.gj.map(function(p){var age=J-p[1];return{p:p,c:frei.map(function(s){return{s:s,sc:Math.abs(s.ly-age)+.4*Math.max(0,s.m-1.5)}}).filter(function(x){return Math.abs(x.s.ly-age)<=3}).sort(function(a,b){return a.sc-b.sc})}});
 C.sort(function(a,b){return(a.c[0]?a.c[0].sc:99)-(b.c[0]?b.c[0].sc:99)}).forEach(function(x){for(var i=0;i<x.c.length;i++){var n=x.c[i].s.n;if(!MEIN[n]){MEIN[n]=x.p;break}}});return MEIN}
function gen(n){return/[sxzß]$/i.test(n)?n+"’":n+"s"}
function und(a){return a.length<2?a[0]||"":a.slice(0,-1).join(", ")+" und "+a[a.length-1]}
function lichtJahr(ly){if(!ly)return"";var y=now().getFullYear()-Math.round(ly);
 if(ly<3000)return"Das Licht, das du gerade siehst, ist etwa im Jahr "+(y>0?y:(-y+1)+" vor Christus")+" dort losgeflogen."+ereignis(y,ly);
 if(ly<3000)return"Das Licht, das du gerade siehst, ist etwa im Jahr "+(y>0?y:(-y+1)+" vor Christus")+" dort losgeflogen.";
 return"Das Licht, das du gerade siehst, war etwa "+lj(ly)+" unterwegs."}
function lj(x){return x>=1e6?nf(x/1e6,1)+" Millionen Jahre":nf(x>2000?Math.round(x/100)*100:x)+" Jahre"}
function farbe(ci){return ci<0?"bläulich, sehr heiß":ci<.3?"weiß, heiß":ci<.6?"gelblich weiß":ci<1?"gelblich, ähnlich wie die Sonne":ci<1.4?"orange, kühler als die Sonne":"rötlich, deutlich kühler als die Sonne"}
/* Sichtbarkeit: [Helligkeit in mag oder null, womit, Hinweis]. Helligkeiten Messier: Wikipedia „List of Messier objects“; übrige gerundet nach OpenNGC/Wikipedia. Einstufung für dunklen Himmel, in der Stadt eine Stufe schwerer. */
var SICHT={"M31":[3.4,"Bloßes Auge","Im Fernglas deutlich größer und heller."],
"M33":[5.7,"Fernglas","Mit bloßem Auge nur bei sehr dunklem Himmel, er ist sehr flächig und blass."],
"M42":[4.0,"Bloßes Auge","Als verwaschener Stern im Schwert des Orion, auch am Stadtrand; im Fernglas schon als Nebel."],
"M45":[1.6,"Bloßes Auge","Auch in der Stadt gut zu sehen, im Fernglas besonders schön."],
"M44":[3.7,"Bloßes Auge","Nur bei dunklem Himmel als Nebelfleck; im Fernglas lösen sich viele Sterne auf."],
"M13":[5.8,"Fernglas","Ein runder Nebelfleck; mit bloßem Auge nur bei sehr dunklem Himmel. Einzelne Sterne erst im Teleskop."],
"M3":[6.2,"Fernglas","Ein kleiner runder Nebelfleck; einzelne Sterne erst im Teleskop."],
"M5":[5.6,"Fernglas","Ein kleiner runder Nebelfleck; einzelne Sterne erst im Teleskop."],
"M22":[5.1,"Fernglas","Steht von Dresden aus immer tief im Süden, dort stört Dunst und Stadtlicht."],
"M8":[4.6,"Fernglas","Bei sehr dunklem Himmel auch mit bloßem Auge; von Dresden aus aber immer tief im Süden."],
"M20":[6.3,"Fernglas","Im Fernglas nur ein schwacher Fleck; die drei Teile sieht man erst im Teleskop."],
"M16":[6.4,"Fernglas","Im Fernglas sieht man den Sternhaufen; den Nebel und die Säulen zeigen erst Teleskop und Fotos."],
"M17":[6.0,"Fernglas","Im Fernglas als heller Strich, im Teleskop die Schwanenform."],
"M1":[8.4,"Teleskop","Im Fernglas höchstens ein winziger, schwacher Fleck."],
"M27":[7.4,"Fernglas","Im Fernglas ein kleiner Fleck; die Hantelform zeigt ein Teleskop."],
"M57":[8.8,"Teleskop","Sehr klein; erst im Teleskop als Ring zu erkennen."],
"M51":[8.4,"Teleskop","Im Fernglas nur ein schwacher Hauch, die Spiralarme brauchen ein größeres Teleskop."],
"M81":[6.9,"Fernglas","Im Fernglas ein ovaler Nebelfleck, zusammen mit M82 im selben Blickfeld."],
"M82":[8.4,"Fernglas","Im Fernglas als schmaler Strich neben M81, besser im Teleskop."],
"M101":[7.9,"Teleskop","Sehr flächig und blass; im Fernglas nur bei sehr dunklem Himmel als Hauch."],
"M104":[8.0,"Teleskop","Das Staubband sieht man erst in einem größeren Teleskop."],
"M64":[8.5,"Teleskop","Das dunkle „Auge“ braucht ein größeres Teleskop."],
"NGC 7000":[4,"Fernglas","Sehr groß und blass, nur bei dunklem Himmel; die Form erkennt man am besten auf Fotos."],
"NGC 2237":[null,"Teleskop","Den Sternhaufen in der Mitte sieht man im Fernglas, den Nebel nur mit Teleskop und Filter oder auf Fotos."],
"IC 1805":[null,"Teleskop","Den Sternhaufen sieht man im Fernglas; den Nebel fast nur auf Fotos."],
"IC 1848":[null,"Teleskop","Den Sternhaufen sieht man im Fernglas; den Nebel fast nur auf Fotos."],
"NGC 1499":[null,"Teleskop","Sehr blass; selbst im Teleskop nur mit Filter, die Form zeigen Fotos."],
"NGC 7293":[7.6,"Fernglas","Groß, aber blass, und von Dresden aus tief im Süden; besser im Teleskop."],
"NGC 253":[7.1,"Fernglas","Steht von Dresden aus nur knapp über dem Südhorizont."],
"NGC 869/884":[3.7,"Bloßes Auge","Bei dunklem Himmel als Fleck; im Fernglas zwei funkelnde Haufen."]};
function sichtM(m){return m<=4?"Bloßes Auge, auch in der Stadt":m<=6?"Bloßes Auge bei dunklem Himmel, in der Stadt mit Fernglas":m<=9.5?"Fernglas":"Teleskop"}
function info(){var o=frisch(sel).o,d=now(),I;
 if(sel.k==="sat")return satInfo(o);if(sel.k==="con")return conInfo(o);
 if(sel.k==="met"){var pk=metAkt(o,d);return{t:o.n,s:"Sternschnuppen",r:(pk?[["Höhepunkt","Nacht vom "+nacht(pk)]]:[]).concat([["Unter idealen Bedingungen","bis "+o.z+" pro Stunde"],["Steht gerade",wo(hor(o.v))]]),x:"Von diesem Punkt scheinen die Sternschnuppen auszugehen. Sie tauchen überall am Himmel auf, also schau einfach in den dunkelsten Teil. In der Stadt sind es deutlich weniger.",q:"Quelle: Meteorkalender der International Meteor Organization"}}
 if(sel.k==="star"){var mp=meineSterne()[o.n];I={t:o.n,s:(mp?gen(mp[0])+" Stern · ":"")+"Stern im Sternbild "+(CON[o.con]||o.con),r:[["Entfernung",o.ly?"etwa "+nf(o.ly>300?Math.round(o.ly/10)*10:o.ly,o.ly<30?1:0)+" Lichtjahre":"unsicher"],["Helligkeit",nf(o.m,1)+" mag (kleiner = heller)"],["Sichtbar mit",sichtM(o.m)],["Farbe",farbe(o.ci)],["Steht gerade",wo(hor(o.v))]],x:mp?"Das ist "+gen(mp[0])+" Stern! Sein Licht war etwa "+nf(o.ly)+" Jahre unterwegs. Es ist also ungefähr losgeflogen, als "+mp[0]+" geboren wurde ("+mp[1]+"), und war "+gen(mp[0])+" ganzes Leben lang zu uns unterwegs."+ereignis(new Date().getFullYear()-Math.round(o.ly),o.ly):lichtJahr(o.ly),q:"Sterndaten: HYG-Katalog"+(mp?". Entfernungen sind auf etwa ein Lichtjahr genau, deshalb „ungefähr“.":"")}}
 else if(sel.k==="fstar"){I={t:"Stern",s:"im Sternbild "+con(o.v)+", ohne Eigennamen",r:[["Helligkeit",nf(o.m,1)+" mag (kleiner = heller)"],["Sichtbar mit",sichtM(o.m)],["Steht gerade",wo(hor(o.v))]],q:"Sterndaten: HYG-Katalog"}}
 else if(sel.k==="planet"){var p=o.p;I={t:p[0],s:"Planet im Sternbild "+con(o.v),r:[["Entfernung",nf(o.au*149.5978707)+" Mio. km"],["Sein Licht braucht",nf(o.au*8.3168)+" Minuten zu uns"],["Helligkeit",nf(o.mag,1)+" mag (kleiner = heller)"],["Sichtbar mit",sichtM(o.mag)],["Steht gerade",wo(hor(o.v))]].concat(rs(p[1])),x:PF[p[0]],q:"Berechnet mit Astronomy Engine"}}
 else if(sel.k==="moon"){I={t:"Mond",s:Math.round(o.ill.phase_fraction*100)+" % beleuchtet",r:[["Entfernung",nf(Math.round(o.km/100)*100)+" km"],["Sein Licht braucht",nf(o.km/299792,1)+" Sekunden zu uns"],["Sternbild",con(o.v)],["Steht gerade",wo(hor(o.v))]].concat(rs("Moon")),q:"Berechnet mit Astronomy Engine"}}
 else if(sel.k==="sun"){I={t:"Sonne",s:"unser Stern",r:[["Entfernung",nf(o.au*149.5978707,1)+" Mio. km"],["Ihr Licht braucht",nf(o.au*8.3168,1)+" Minuten zu uns"],["Steht gerade",wo(hor(o.v))]].concat(rs("Sun")),x:"Nie direkt in die Sonne schauen, auch nicht mit Fernglas.",q:"Berechnet mit Astronomy Engine"}}
 else if(sel.k==="dso"){var sv=SICHT[o.k];I={t:o.n,s:o.t+" · "+o.k+" · im Sternbild "+con(o.v),r:(sv?[["Sichtbar mit",sv[1]]].concat(sv[0]!=null?[["Helligkeit",nf(sv[0],1)+" mag, über die ganze Fläche verteilt"]]:[]):[]).concat([["Entfernung","etwa "+nf(o.ly>=1e6?o.ly/1e6:o.ly,1)+(o.ly>=1e6?" Millionen Lichtjahre":" Lichtjahre")],["Größe am Himmel",o.s>=20?"etwa "+nf(o.s/31,1)+" Vollmonde breit":nf(o.s,1)+" Bogenminuten (der Vollmond hat 31)"],["Steht gerade",wo(hor(o.v))]]),x:(sv?sv[2]+" ":"")+o.x+" "+lichtJahr(o.ly),q:("Entfernung: "+o.q+". ")+(o.c?"Bild: "+o.c+" (über Stellarium).":"")}}
 else if(sel.k==="plane"){var q=flPos(o,Date.now()),R=flRoute(o),v=o.vr*.00508,pre=o.cs.slice(0,3),al=R&&R.st==="ok"&&R.al?R.al:(/^[A-Z]{3}\d/.test(o.cs)&&AL[pre])||"",rows=[];
  if(R&&R.st==="ok"){rows.push(["Von",apt(R.o),R.o.country_iso_name]);rows.push(["Nach",apt(R.d),R.d.country_iso_name])}else if(R&&R.st==="load")rows.push(["Strecke","wird geladen …"]);
  rows.push(["Entfernung zu dir",km(q.r*1000)],["Flughöhe",nf(Math.round(q.h*100)*10)+" m"],["Geschwindigkeit",nf(o.gs*1.852)+" km/h"],["Fliegt nach",comp(o.tr)+(v>1.5?", steigt":v<-1.5?", sinkt":"")],["Steht gerade",wo(vAA(q.az,q.alt))]);
  if(o.ty||o.desc)rows.push(["Flugzeug",AT[o.ty]||o.desc||o.ty]);if(o.reg)rows.push(["Kennzeichen",o.reg]);
  I={t:al||(o.mil?"Militärflugzeug":flName(o)),s:(o.cs?"Flug "+o.cs:"Ohne Flugnummer")+(o.mil&&al?" · Militär":""),r:rows,
   x:Date.now()-o.t>6e4?"Gerade kein aktuelles Signal, die Lage ist geschätzt.":R&&R.st==="ok"?"Die Strecke ist die, die diese Flugnummer üblicherweise fliegt. Sie kann heute abweichen.":"",
   q:"Flugdaten: "+(FL.src?"adsb.fi":"adsb.lol")+", Strecke: adsbdb.com, Flaggen: flagcdn.com",
   a:o.cs?["https://www.flightradar24.com/"+encodeURIComponent(o.cs),"In Flightradar24 öffnen"]:o.reg?["https://www.flightradar24.com/data/aircraft/"+encodeURIComponent(o.reg.toLowerCase()),"In Flightradar24 öffnen"]:null}}
 else if(sel.k==="tower"){var g=tw(o);I={t:o.n,s:"Dresden",r:[["Höhe","etwa "+nf(o.h,1)+" m"],["Entfernung zu dir",km(g.d)],["Richtung",comp(g.az)+" ("+Math.round(g.az)+"°)"],["Spitze über dem Horizont",nf(g.alt,1)+"°"]],x:"Den Turm kannst du beim Ausrichten als Ziel nehmen.",q:"Quelle: "+o.q+". Umriss vereinfacht gezeichnet."}}
 return I}
var IOS=/iPhone|iPad|iPod/.test(navigator.userAgent);
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fill(){if(!sel)return;var I=info(),b=$("ib");b.textContent="";b.appendChild(el("h2","",I.t));b.appendChild(el("div","unter",I.s));
 I.r.forEach(function(r){var w=el("div","zeile");w.appendChild(el("span","",r[0]));var v=el("b","",r[1]);
  if(r[2]&&/^[A-Za-z]{2}$/.test(r[2])){var f=el("img","flagge");f.src="https://flagcdn.com/w40/"+r[2].toLowerCase()+".png";f.alt="";f.onerror=function(){f.remove()};v.insertBefore(f,v.firstChild)}
  w.appendChild(v);b.appendChild(w)});
 if(I.x)b.appendChild(el("p","text",I.x));
 if(I.a){
  /* iPhone: Die Flightradar24-App nimmt Links mit Kartenausschnitt an (Breite,Länge/Zoom) und bleibt offen. Links mit Flugnummer reicht sie an Safari weiter, fr24:// ist ungültig (von Kati getestet, 21.12.2026). Deshalb die Karte dort öffnen, wo das Flugzeug in ein paar Sekunden ist. Ohne neues Fenster, sonst geht der eingebaute Browser auf. */
  if(IOS){var o1=sel.o,nr=o1.cs||o1.reg,ziel=function(){var k=o1.gs*1.852*Math.max(0,Math.min(90,(Date.now()+4000-o1.t)/1000))/3600;return"https://www.flightradar24.com/"+(o1.lat+k*Math.cos(o1.tr*D)/111.2).toFixed(2)+","+(o1.lon+k*Math.sin(o1.tr*D)/(111.2*Math.cos(o1.lat*D))).toFixed(2)+"/11"},ap=el("a","fr24","In der Flightradar24-App öffnen");ap.href=ziel();ap.rel="noopener";
   ap.addEventListener("click",function(){ap.href=ziel();try{navigator.clipboard.writeText(nr).then(function(){melde("Die Karte zeigt gleich die Stelle, an der "+nr+" fliegt.",4000)}).catch(function(){})}catch(e){}});b.appendChild(ap)}
  var lk=el("a",IOS?"fr24 web":"fr24",IOS?"Website öffnen":I.a[1]);lk.href=I.a[0];lk.target="_blank";lk.rel="noopener";b.appendChild(lk)}if(sel.k==="star"&&sel.o.ly&&sel.o.ly<3000){var a=el("button","gjb",SET.gj.length?"Geburtsjahre ändern":"Geburtsjahre eintragen");a.onclick=gjEdit;b.appendChild(a)}if(I.q)b.appendChild(el("p","quelle",I.q))}
function gjEdit(){var t=window.prompt("Namen und Geburtsjahre, mit Komma getrennt.\nZum Beispiel: Kati 1985, Rob 1971\nSie bleiben nur auf diesem Gerät.",SET.gj.map(function(p){return p[0]+" "+p[1]}).join(", "));if(t===null)return;SET.gj=gjParse(t);save();fill();melde(SET.gj.length?SET.gj.length+" Geburtsjahre gespeichert.":"Geburtsjahre gelöscht.")}
function selPos(){var h=hv(sel);return h&&proj(h)}
var zT=0;$("info").addEventListener("click",function(e){if(Date.now()-zT<350){e.preventDefault();e.stopPropagation()}},true);
function zeig(h){panelZu();zT=Date.now();sel={k:h.k,o:h.o};fill();$("info").classList.add("zeig")}
function zu(){sel=null;$("info").classList.remove("zeig")}
$("ix").onclick=zu;var iT=0;["pointerdown","touchstart","touchmove","touchend"].forEach(function(n){$("info").addEventListener(n,function(){iT=Date.now()},{passive:true})});
setInterval(function(){if(sel&&!document.hidden&&Date.now()-iT>4000)fill()},2000);
/* Flugzeuge haben Vorrang (auch über ihre Beschriftung), dann Satelliten, dann alles andere */
function treffer(x,y){var best=null,bd=1;["plane","sat"].forEach(function(k){if(best)return;hits.forEach(function(h){if(h.k!==k)return;var r=Math.hypot(x-Math.max(h.x,Math.min(h.x+(h.l||0),x)),h.y-y)/h.r;if(r<bd){bd=r;best=h}})});return best}
function tapAt(x,y,vor){var best=treffer(x,y)||vor,bd=1;
 if(!best)hits.forEach(function(h){var r=Math.hypot(h.x-x,h.y-y)/h.r;if(r<bd){bd=r;best=h}});
 if(!best){var l=lim(),bm=99,bi=-1;for(var i=0;i<STARS.length;i++){var s=STARS[i];if(s[2]>l)continue;var p=proj(hor(vRD(s[0],s[1])));if(!p||p.z<0)continue;var dd=Math.hypot(p.x-x,p.y-y);if(dd<22&&s[2]-dd/10<bm){bm=s[2]-dd/10;bi=i}}
  if(bi>=0)best={k:"fstar",o:{v:vRD(STARS[bi][0],STARS[bi][1]),m:STARS[bi][2]}}}
 if(best)zeig(best);else{if(offen)panelZu();zu();GUIDE=null}}

/* ---------- Bedienung: ziehen, zoomen, antippen ---------- */
var pts={},drag=null,pinch=null,moved=false;
/* Beim Wechsel in eine andere App kommt das Loslassen des Fingers manchmal nie an. Dann zählte jeder weitere Tipp als Zwei-Finger-Zoom. Deshalb aufräumen. */
function loslassen(){pts={};drag=null;pinch=null}
["pagehide","pageshow","blur"].forEach(function(n){addEventListener(n,loslassen)});document.addEventListener("visibilitychange",loslassen);
ov.addEventListener("pointerdown",function(e){if(e.button)return;if(e.isPrimary)loslassen();try{ov.setPointerCapture(e.pointerId)}catch(x){}pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);
 if(k.length===1){drag={x:e.clientX,y:e.clientY,f:unproj(e.clientX,e.clientY),t:Date.now(),h:treffer(e.clientX,e.clientY)};moved=false}
 else if(k.length===2){var a=pts[k[0]],b=pts[k[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),fov:view.fov};drag=null;moved=true}});
ov.addEventListener("pointermove",function(e){if(!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);
 if(pinch&&k.length>=2){var a=pts[k[0]],b=pts[k[1]],d=Math.hypot(a.x-b.x,a.y-b.y);if(d>10)setFov(pinch.fov*pinch.d/d);return}
 if(!drag)return;if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<(mode==="sensor"?20:10))return;
 if(!moved){moved=true;schw=null;if(mode==="sensor"&&!body.classList.contains("align")){var q=aa(cam.f);view.az=q.az;view.alt=q.alt;mode="hand";GUIDE=null;btn();melde("Kompass aus. Tippe auf „Kompass“, um ihn wieder einzuschalten.")}}
 if(mode!=="hand")return;
 /* der angefasste Punkt bleibt unter dem Finger */
 var t=aa(drag.f),c=aa(unproj(e.clientX,e.clientY));view.az=(view.az+wrap(t.az-c.az)+360)%360;view.alt=Math.max(-30,Math.min(90,view.alt+(t.alt-c.alt)));cam=camFromView()});
function up(e){if(!pts[e.pointerId])return;delete pts[e.pointerId];if(Object.keys(pts).length<2)pinch=null;
 if(drag&&!moved&&Object.keys(pts).length===0&&!body.classList.contains("align"))tapAt(e.clientX,e.clientY,drag.h);if(!Object.keys(pts).length)drag=null}
ov.addEventListener("pointerup",up);ov.addEventListener("pointercancel",up);
ov.addEventListener("wheel",function(e){e.preventDefault();setFov(view.fov*Math.exp(e.deltaY*.0015))},{passive:false});
function setFov(f){view.fov=Math.max(.6,Math.min(115,f))}
document.addEventListener("gesturestart",function(e){e.preventDefault()});

/* ---------- Knöpfe ---------- */
var body=document.body;
function btn(){$("bKompass").setAttribute("aria-pressed",String(mode==="sensor"));$("bLinien").setAttribute("aria-pressed",String(SET.linien));$("bNamen").setAttribute("aria-pressed",String(SET.namen));$("bFlug").setAttribute("aria-pressed",String(SET.flug));$("bSat").setAttribute("aria-pressed",String(SET.sat));$("bFig").setAttribute("aria-pressed",String(SET.fig));$("bRot").setAttribute("aria-pressed",String(SET.rot));$("rot").hidden=!SET.rot;$("bAus").setAttribute("aria-pressed",String(body.classList.contains("align")));status()}
$("bKompass").onclick=function(){if(mode==="sensor"){var q=aa(cam.f);view.az=q.az;view.alt=q.alt;mode="hand";btn()}else startSens()};
$("bLinien").onclick=function(){SET.linien=!SET.linien;save();btn()};
$("bNamen").onclick=function(){SET.namen=!SET.namen;save();btn()};
$("bFlug").onclick=function(){SET.flug=!SET.flug;save();if(SET.flug){FL.wait=0;FL.fail=0;flLoad();melde("Flugzeuge an. Sie erscheinen in ein paar Sekunden.")}else{FL.ac={};if(sel&&sel.k==="plane")zu();melde("Flugzeuge aus.")}btn()};
var mt;function melde(s,ms){var e=$("melde");e.textContent=s;e.classList.add("zeig");clearTimeout(mt);mt=setTimeout(function(){e.classList.remove("zeig")},ms||3600)}
function status(){var s=$("status"),t;
 t=ort.echt?(dist(DRESDEN.lat,DRESDEN.lon)<20000?"Dresden":"Dein Standort")+(ort.acc?", auf "+Math.round(ort.acc)+" m genau":""):"Dresden (ohne Standort)";
 s.textContent="";var b=el("b","",(live()?"":now().toLocaleDateString("de-DE",{day:"numeric",month:"numeric",year:"numeric"})+", ")+hm(now())+" Uhr");s.appendChild(b);s.appendChild(document.createTextNode(" · "+t+(mode==="sensor"?(sens.cal?" · ausgerichtet":" · Kompass"):"")+(SET.flug&&FL.t&&!FL.err&&live()?" · "+(function(n){return n+(n===1?" Flugzeug":" Flugzeuge")})(flList().length):"")))}
setInterval(status,15000);

/* ---------- Ausrichten ---------- */
var ausZiel=null,stream=null;
function ziele(){var L=[],d=now();
 if(ort.echt)TOWERS.forEach(function(t){var g=tw(t);if(g.d<15000&&g.d>40)L.push({n:t.n,k:"tower",o:t,az:g.az,alt:g.alt,hoch:false})});
 var add=function(n,k,o,v,mx){var q=aa(hor(v));if(q.alt>-.5&&q.alt<75)L.push({n:n,k:k,o:o,az:q.az,alt:q.alt,hoch:true})};
 add("Sonne","sun",sun,sun.v);add("Mond","moon",moon,moon.v);
 plan.forEach(function(q){if(q.mag<1.6)add(q.p[0],"planet",q,q.v)});NSV.forEach(function(s){if(s.m<.9)add(s.n,"star",s,s.v)});return L}
function zielPos(z){return proj(vAA(z.az,z.alt))}
function ausAuf(){if(mode!=="sensor"){startSens().then(function(){if(mode==="sensor")ausAuf()});return}
 body.classList.add("align");GUIDE=null;zu();btn();var box=$("ziele");box.textContent="";ausZiel=null;$("passt").disabled=true;
 var L=ziele();L.forEach(function(z){var b=el("button","glas",z.n);b.type="button";b.setAttribute("aria-pressed","false");b.onclick=function(){ausZiel=z;Array.prototype.forEach.call(box.children,function(c){c.setAttribute("aria-pressed",String(c===b))});$("passt").disabled=false;
  $("ausHinweis").textContent=z.k==="sun"?"Sonne in die Mitte bringen, nur auf den Bildschirm schauen. Dann „Passt“.":"Halte das Handy so, dass "+(z.k==="tower"?"die Spitze":"das Ziel")+" genau im Kreis in der Mitte steht. Dann „Passt“."};box.appendChild(b)});
 $("ausHinweis").textContent=L.length?"Wähle ein Ziel, das du gerade siehst.":"Gerade ist kein Ziel über dem Horizont.";
 if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false}).then(function(s){if(!body.classList.contains("align")){s.getTracks().forEach(function(t){t.stop()});return}stream=s;var v=$("vid");v.srcObject=s;v.play().catch(function(){});body.classList.add("cam")}).catch(function(){})}
function ausZu(){body.classList.remove("align","cam");if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}$("vid").srcObject=null;btn()}
$("bAus").onclick=function(){panelZu();body.classList.contains("align")?ausZu():ausAuf()};
$("ausAb").onclick=ausZu;
$("passt").onclick=function(){if(!ausZiel||!tgt)return;var z=ausZiel;if(z.k!=="tower"){var q=aa(hor(z.o.v));z.az=q.az;z.alt=q.alt}else{var g=tw(z.o);z.az=g.az;z.alt=g.alt}
 var m=aa(tgt.f),dz=wrap(z.az-m.az);if(Math.abs(m.alt)>80){melde("Zu steil nach oben. Nimm ein tieferes Ziel.");return}
 if(z.hoch&&Math.abs(z.alt-m.alt)>10){melde("Die Höhe passt nicht zu "+z.n+". Ist es wirklich das richtige Ziel?");return}
 sens.cal+=dz;ausZu();melde(Math.abs(dz)<1?"Der Kompass lag schon richtig.":"Ausgerichtet. Der Kompass lag "+Math.round(Math.abs(dz))+"° daneben.")};

/* ---------- Blätter: Suche, Heute, Zeit, Mehr ---------- */
var PAN=["suche","heute","zeit","mehr"],BB={suche:"bSuche",heute:"bHeute",zeit:"bZeit",mehr:"bMehr"},offen="";
function panelZu(){offen="";PAN.forEach(function(p){$(p).hidden=true;$(BB[p]).setAttribute("aria-pressed","false")});if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
function panel(p){var a=offen===p;panelZu();if(a)return;if(body.classList.contains("align"))ausZu();zu();offen=p;$(p).hidden=false;$(BB[p]).setAttribute("aria-pressed","true");if(p==="suche")suche();if(p==="heute")heute();if(p==="zeit"){zeitText();zBsp()}}
PAN.forEach(function(p){$(BB[p]).onclick=function(){panel(p)};$(p).querySelector(".px").onclick=panelZu});
function zeile(t,u,r,f){var b=el(f?"button":"div","ez");if(f){b.type="button";b.onclick=f}var l=el("span","el");l.appendChild(el("b","",t));if(u)l.appendChild(el("small","",u));b.appendChild(l);if(r)b.appendChild(el("span","er",r));return b}

/* Suche */
var FILT=[["Alle",function(){return true}],["Jetzt oben",function(x){return x.alt>0}],["Bloßes Auge",function(x){return x.auge}],["Planeten",function(x){return x.g==="p"}],["Sterne",function(x){return x.g==="s"}],["Galaxien & Nebel",function(x){return x.g==="d"}],["Sternbilder",function(x){return x.g==="c"}],["Satelliten",function(x){return x.g==="t"}]],filt=0;
function objekte(){var L=[],add=function(k,o,n,u,g,auge,w){var h=hv({k:k,o:o}),q=h?aa(h):null;L.push({k:k,o:o,n:n,u:u,g:g,auge:auge,alt:q?q.alt:-99,az:q?q.az:0,w:w||""})};
 add("moon",moon,"Mond","unser Mond","p",true);add("sun",sun,"Sonne","unser Stern","p",true);
 plan.forEach(function(q){add("planet",q,q.p[0],"Planet","p",q.mag<=6)});
 if(SET.sat){ST.forEach(function(s){if(s.rec)add("sat",s,s.n,"Raumstation","t",true)});SATS.forEach(function(s){add("sat",s,s.n,"Satellit","t",true,s.raw)})}
 CONS.forEach(function(c){add("con",c,c.n,"Sternbild","c",true)});
 DSO.forEach(function(o){var s=SICHT[o.k];add("dso",o,o.n,o.t+" · "+o.k,"d",!!s&&s[1]==="Bloßes Auge",o.k)});
 var MS=meineSterne();NSV.forEach(function(s){var m=MS[s.n];add("star",s,s.n,(m?gen(m[0])+" Stern · ":"")+"Stern"+(s.ly?" · "+nf(s.ly)+" Lichtjahre":""),"s",s.m<=6,m?gen(m[0])+" Stern":"")});return L}
function klein(s){return s.toLowerCase().replace(/ß/g,"ss").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ")}
var OBJ=[];
function suche(){OBJ=objekte();var c=$("sFilt");c.textContent="";FILT.forEach(function(f,i){var b=el("button","chip",f[0]);b.type="button";b.setAttribute("aria-pressed",String(i===filt));b.onclick=function(){filt=i;suche()};c.appendChild(b)});suchL()}
function suchL(){var q=klein($("sFeld").value.trim()),b=$("sListe");b.textContent="";var L=OBJ.filter(function(x){return FILT[filt][1](x)&&(!q||klein(x.n+" "+x.w).indexOf(q)>=0)});
 if(q)L.sort(function(a,c){return klein(a.n).indexOf(q)===0?klein(c.n).indexOf(q)===0?0:-1:klein(c.n).indexOf(q)===0?1:0});
 L.forEach(function(x){var z=zeile(x.n,x.u,x.alt>0?C16[Math.round(x.az/22.5)%16]+", "+Math.round(x.alt)+"°":x.alt<-90?"":"unten",function(){fuehre(x.k,x.o)});if(x.alt<=0)z.classList.add("matt");b.appendChild(z)});
 if(!L.length)b.appendChild(el("p","leer",filt===7&&!ST[0].rec?satErr||"Satelliten sind aus oder werden noch geladen.":"Nichts gefunden."));b.scrollTop=0}
$("sFeld").oninput=suchL;$("sForm").onsubmit=function(e){e.preventDefault();$("sFeld").blur()};

/* Heute Abend */
var WET={t:0,h:null,k:""};
/* Wolken: Open-Meteo, Ersatz Bright Sky (Daten des Deutschen Wetterdienstes) */
function wetter(cb){var la=ort.lat.toFixed(1),lo=ort.lon.toFixed(1),k=la+","+lo;if(WET.k===k&&Date.now()-WET.t<(WET.h?18e5:6e4))return;WET={t:Date.now(),h:null,k:k,q:"",err:false};
 var hol=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})},ok=function(q){return function(L){L=L.filter(function(x){return typeof x[1]==="number"});if(!L.length)throw 0;WET.h=L;WET.q=q}},t=Date.now()-36e5;
 hol("https://api.open-meteo.com/v1/forecast?latitude="+la+"&longitude="+lo+"&hourly=cloud_cover&timeformat=unixtime&forecast_days=3").then(function(j){return j.hourly.time.map(function(t,i){return[t*1000,j.hourly.cloud_cover[i]]})}).then(ok("Open-Meteo"))
 .catch(function(){return hol("https://api.brightsky.dev/weather?lat="+la+"&lon="+lo+"&date="+new Date(t).toISOString().slice(0,16)+"Z&last_date="+new Date(t+1728e5).toISOString().slice(0,16)+"Z").then(function(j){return j.weather.map(function(w){return[Date.parse(w.timestamp),w.cloud_cover]})}).then(ok("Deutscher Wetterdienst über Bright Sky"))})
 .catch(function(){WET.err=true}).then(cb)}
function nachtZeit(d){var a=d,s=altOf("Sun",d).altitude>-6?A.SearchAltitude("Sun",obs,-1,d,1,-6):null;if(s)a=s.date;var e=A.SearchAltitude("Sun",obs,1,a,1,-6);return{a:a,e:e?e.date:new Date(a.getTime()+8*36e5),da:!s}}
function hin(k,o,d,f){return function(){reise(d.getTime()-base().getTime());fuehre(k,o(),f);$("zurueck").hidden=false}}
function heute(){var b=$("hInhalt"),d=now(),N=nachtZeit(d);b.textContent="";b.scrollTop=0;var kopf=function(t){b.appendChild(el("h3","",t))},ab=function(z){b.appendChild(z)};
 $("hTitel").textContent=live()?(N.da?"Heute Nacht":"Heute Abend"):"Nacht am "+N.a.toLocaleDateString("de-DE",{day:"numeric",month:"numeric",year:"numeric"});
 ab(zeile("Dunkel",N.da?"Es ist schon dunkel.":"Ab dann sind die hellen Sterne zu sehen.",(N.da?"bis ":hm(N.a)+" bis ")+hm(N.e)));
 if(WET.h){var W1=WET.h.filter(function(x){return x[0]>=N.a-18e5&&x[0]<=N.e});if(W1.length){var mi=W1.reduce(function(a,c){return c[1]<a[1]?c:a}),av=W1.reduce(function(a,c){return a+c[1]},0)/W1.length;ab(zeile("Wolken",av<25?"Gute Aussichten!":mi[1]<40?"Am klarsten gegen "+hm(new Date(mi[0]))+" Uhr ("+mi[1]+" %).":"Eher ein Abend für drinnen.","im Schnitt "+Math.round(av)+" %"))}}
 else if(WET.err)ab(zeile("Wolken","Vorhersage gerade nicht erreichbar.",""));
 wetter(function(){if(offen==="heute"){var y=b.scrollTop;heute();b.scrollTop=y}});
 /* Mond */
 var mi2=A.Illumination("Moon",d),ph=A.MoonPhase(d),nm=ph<8||ph>352?"Neumond":ph<82?"Zunehmende Sichel":ph<98?"Erstes Viertel":ph<172?"Zunehmender Mond":ph<188?"Vollmond":ph<262?"Abnehmender Mond":ph<278?"Letztes Viertel":"Abnehmende Sichel",ma=altOf("Moon",d),mr=A.SearchRiseSet("Moon",obs,ma.altitude>0?-1:1,d,2);
 kopf("Mond und Planeten");ab(zeile(nm,Math.round(mi2.phase_fraction*100)+" % beleuchtet"+(mr?", "+(ma.altitude>0?"geht unter: ":"geht auf: ")+tag(mr.date)+", "+hm(mr.date)+" Uhr":""),"zeigen",function(){fuehre("moon",moon)}));
 var none=[];PL.forEach(function(P){if(P[0]==="Neptun"||P[0]==="Uranus")return;var f=null,l=null,bst=null;for(var t=N.a.getTime();t<=N.e.getTime();t+=9e5){var q=altOf(P[1],new Date(t));if(q.altitude<7)continue;if(!f)f=t;l=t;if(!bst||q.altitude>bst.h.altitude)bst={t:t,h:q}}
  if(!f){none.push(P[0]);return}var o=function(){return plan.filter(function(q){return q.p[0]===P[0]})[0]},jz=altOf(P[1],d).altitude>5&&N.da;
  ab(zeile(P[0],hm(new Date(f))+" bis "+hm(new Date(l))+" Uhr, am besten gegen "+hm(new Date(bst.t))+" im "+comp(bst.h.azimuth)+", "+Math.round(bst.h.altitude)+"° hoch",jz?"zeigen":"hinreisen",jz?function(){fuehre("planet",o())}:hin("planet",o,new Date(bst.t))))});
 if(none.length)b.appendChild(el("p","leer","Heute Nacht nicht gut zu sehen: "+none.join(", ")+"."));
 /* Raumstationen */
 kopf("Raumstationen");if(!SET.sat||!ST[0].rec)b.appendChild(el("p","leer",!SET.sat?"Satelliten sind ausgeschaltet.":satErr||"Bahndaten werden geladen …"));
 else ST.forEach(function(s){if(!s.rec)return;var P=passes(s,N.a>d?N.a:d,Math.max(1,(N.e-(N.a>d?N.a:d))/36e5),3);if(!P.length){var n=nextPass(s)[0];ab(zeile(s.n,n?"Heute Nacht nicht sichtbar. Nächstes Mal: "+passTxt(n)+", bis "+Math.round(n.alt)+"° hoch.":"In den nächsten Tagen kein gut sichtbarer Überflug.",n?"hinreisen":"",n?hin("sat",function(){return s},n.m):null))}
  P.forEach(function(p){ab(zeile(s.n+", "+hm(p.a)+" Uhr",dauer(p)+" lang, "+(comp(p.az0)===comp(p.az1)?"im "+comp(p.az0):"von "+comp(p.az0)+" nach "+comp(p.az1))+", bis "+Math.round(p.alt)+"° hoch","ansehen",hin("sat",function(){return s},p.m)))})});
 /* Sternschnuppen */
 var ak=MET.filter(function(s){return metAkt(s,N.a)});if(ak.length){kopf("Sternschnuppen");ak.forEach(function(s){ab(zeile(s.n,"Höhepunkt: Nacht vom "+nacht(metAkt(s,N.a))+" Unter idealen Bedingungen bis "+s.z+" pro Stunde, in der Stadt viel weniger."+(mi2.phase_fraction>.6?" Der helle Mond stört.":""),"zeigen",function(){fuehre("met",s)}))})}
 kopf("Demnächst");demn(d).forEach(function(x){ab(zeile(x.n,x.u,x.d.toLocaleDateString("de-DE",{day:"numeric",month:"numeric",year:"numeric"}),hin(x.k,x.o,x.d,x.f)))});
 b.appendChild(el("p","leer","Tippe auf einen Eintrag, dann bringt dich die App hin. Zurück geht es mit „Zurück zu jetzt“. Wolken: "+(WET.q||"Open-Meteo")+", Sternschnuppen: IMO."))}
var DM={k:"",l:[]};
function demn(d){var k=d.toDateString()+ort.lat.toFixed(1)+ort.lon.toFixed(1);if(DM.k===k)return DM.l;var L=[],mo=function(){return moon},so=function(){return sun},p=A.SearchMoonPhase(180,d,32);
 if(p){var km1=A.Equator("Moon",p.date,obs,true,true).dist*149597870.7,g=A.GeoMoon(p.date),gk=Math.hypot(g.x,g.y,g.z)*149597870.7;L.push({n:gk<360000?"Vollmond, besonders nah":"Vollmond",u:hm(p.date)+" Uhr, "+nf(Math.round(gk/100)*100)+" km entfernt"+(gk<360000?" („Supermond“)":""),d:p.date,k:"moon",o:mo})}
 var be=null;MET.forEach(function(s){if(s.z<18)return;for(var y=d.getFullYear();y<=d.getFullYear()+1;y++){var q=peak(s,y);if(q>d){if(!be||q<be.q)be={s:s,q:q};break}}});if(be){var nd=new Date(be.q.getTime()-432e5);var nn=nachtZeit(new Date(nd.getFullYear(),nd.getMonth(),nd.getDate(),12));L.push({n:be.s.n,u:"Sternschnuppen, Nacht vom "+nacht(be.q),d:new Date(nn.e.getTime()-36e5),k:"met",o:function(){return be.s}})}
 try{var s=A.SearchLocalSolarEclipse(d,obs),i;for(i=0;i<8&&s.peak.altitude<2;i++)s=A.NextLocalSolarEclipse(s.peak.time,obs);if(s.peak.altitude>=2)L.push({n:"Sonnenfinsternis",u:hm(s.peak.time.date)+" Uhr, bei dir sind "+Math.round(s.obscuration*100)+" % der Sonne bedeckt. Nur mit Schutzbrille schauen!",d:s.peak.time.date,k:"sun",o:so,f:4})}catch(e){}
 try{var m=A.SearchLunarEclipse(d),j;for(j=0;j<14&&(m.kind==="penumbral"||altOf("Moon",m.peak.date).altitude<2);j++)m=A.NextLunarEclipse(m.peak);if(m.kind!=="penumbral")L.push({n:m.kind==="total"?"Totale Mondfinsternis":"Teilweise Mondfinsternis",u:hm(m.peak.date)+" Uhr"+(m.kind==="partial"?", "+Math.max(1,Math.round(m.obscuration*100))+" % des Mondes im Schatten":""),d:m.peak.date,k:"moon",o:mo,f:4})}catch(e){}
 L.sort(function(a,c){return a.d-c.d});DM={k:k,l:L};return L}

/* Zeitregler */
$("zReg").oninput=function(){FAST=false;setOff(ZB+Number(this.value)*6e4);zeitText()};
$("zFast").onclick=function(){FAST=!FAST;if(!FAST){ZB=OFF;$("zReg").value=0}else{FL.ac={}}zeitText()};
Array.prototype.forEach.call($("zeit").querySelectorAll("[data-d]"),function(b){b.onclick=function(){reise(OFF+Number(b.dataset.d)*864e5)}});
$("zDat").onchange=function(){var t=new Date(this.value).getTime();if(isFinite(t))reise(t-base().getTime())};
$("zJetzt").onclick=jetzt;$("zurueck").onclick=function(){jetzt();if(offen==="heute")heute()};
function zBsp(){var c=$("zChips");c.textContent="";demn(base()).forEach(function(x){var b=el("button","chip",x.n);b.type="button";b.onclick=hin(x.k,x.o,x.d,x.f);c.appendChild(b)})}

/* Mehr */
$("bSat").onclick=function(){SET.sat=!SET.sat;save();if(SET.sat){satLoad();melde("Satelliten an.")}else{if(sel&&sel.k==="sat")zu();melde("Satelliten aus.")}btn()};
$("bFig").onclick=function(){SET.fig=!SET.fig;save();btn()};
$("bRot").onclick=function(){SET.rot=!SET.rot;save();btn();if(SET.rot)melde("Rotlicht an. Stell die Bildschirmhelligkeit am besten auch herunter.")};
$("bOrt").onclick=function(){getOrt(true)};$("bGj").onclick=gjEdit;/* Fassung: steht in index.html und in fassung.txt. Ist die auf dem Server neuer, erscheint ein Knopf. Geladen wird mit neuer Adresse, damit kein Zwischenspeicher die alte Seite liefert. */
var VER=(document.querySelector('meta[name="fassung"]')||{}).content||"?",vNeu="";$("fass").textContent="Fassung "+VER;
function verHol(){return fetch("fassung.txt?"+Date.now(),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){t=t.trim();if(!/^\d+$/.test(t))throw 0;return t})}
function verLad(v){location.replace(location.pathname+"?f="+v+"-"+Date.now())}
function verPruef(){if(document.hidden)return;verHol().then(function(v){vNeu=v;$("neuDa").hidden=!(Number(v)>Number(VER))}).catch(function(){})}
$("neuDa").onclick=function(){verLad(vNeu)};
$("bNeu").onclick=function(){melde("Wird geladen …");verHol().catch(function(){return VER}).then(verLad)};
verPruef();setInterval(verPruef,3e5);document.addEventListener("visibilitychange",verPruef);

/* ---------- Start ---------- */
$("los").onclick=function(){$("start").hidden=true;getOrt();startSens()};
$("ohne").onclick=function(){$("start").hidden=true;mode="hand";btn();getOrt()};
$("status").onclick=function(){getOrt(true)};
if(SET.ort){$("los").textContent="Kompass starten";$("ortNeu").hidden=false;$("ortNeu").onclick=function(){getOrt(true)};
 /* Gilt die Kompass-Erlaubnis noch, geht es ohne Startkarte weiter. Ohne Fingertipp fragt iOS hier nicht nach, sondern lehnt ab, dann bleibt die Karte stehen. */
 try{if(typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"&&!par.has("start"))
  DeviceOrientationEvent.requestPermission().then(function(r){if(r==="granted"&&!$("start").hidden){$("start").hidden=true;startSens()}}).catch(function(){})}catch(e){}}
if(par.get("start")==="0")$("start").hidden=true;

/* ---------- Takt ---------- */
function size(){DPR=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;[ov,$("gl")].forEach(function(c){c.width=Math.round(W*DPR);c.height=Math.round(H*DPR)})}
var dayF=0,raf=0;
function weiter(){cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}
function frame(t){var dt=Math.min(100,t-(lastT||t));lastT=t;FDT=dt;if(FAST){setOff(OFF+dt*240);if(!(tick%8))zeitText()}schwenk(t);var d=now();
 if(!R||Math.abs(d.getTime()-Rt)>1000)updR(d);if(!planT||Math.abs(d.getTime()-planT)>5000)updPlan(d);
 if(mode==="sensor"&&tgt)smooth(dt);else{cam=camFromView();camS=null;lift=0}
 S=1/Math.tan(view.fov*D/4);ppr=S*H/4;
 if(!(tick++%(live()?30:1))){var sa=aa(hor(sun.v)).alt;dayF=Math.max(0,Math.min(1,(sa+12)/14))}
 try{glDraw(t,dayF)}catch(e){}
 draw2D(d,dayF);
 var q=aa(cam.f);$("blick").textContent=C16[Math.round(q.az/22.5)%16]+" "+Math.round(q.az)+"° · "+Math.round(q.alt)+"° hoch";
 if(!document.hidden)weiter()}
document.addEventListener("visibilitychange",function(){if(!document.hidden){lastT=0;weiter();if(mode==="sensor")wake()}});
addEventListener("resize",size);
size();
try{initGL()}catch(e){melde("Dieses Gerät kann den Sternenhimmel nicht zeichnen ("+e.message+").")}
btn();weiter();addEventListener("pageshow",function(){lastT=0;FL.wait=0;weiter()});
setInterval(flLoad,1000);setInterval(satLoad,60000);setTimeout(satLoad,600);setTimeout(flLoad,300);document.addEventListener("visibilitychange",function(){if(!document.hidden)FL.wait=0});
window.__h={satPos:satPos,mondH:mondH,aa:aa,reise:reise,base:base,passes:passes,ST:ST,CONS:CONS,fuehre:fuehre,flMeld:flMeld,FL:FL,moon:function(){return moon},view:view,ort:ort,sens:sens,sel:function(){return sel},hits:function(){return hits},tap:tapAt};
})();
