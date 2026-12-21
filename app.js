/* Himmel – Planetarium fürs Handy. Himmelsrechnung: Astronomy Engine (MIT). */
(function(){
"use strict";
var A=window.Astronomy,D=Math.PI/180,$=function(i){return document.getElementById(i)};
var par=new URLSearchParams(location.search);
var gl,ov=$("ov"),cx=ov.getContext("2d"),W=0,H=0,DPR=1;

/* ---------- Einstellungen und Standort ---------- */
var KEY="himmel_v1",SET={linien:true,namen:true,flug:true,ort:null,gj:[]};
try{var s0=JSON.parse(localStorage.getItem(KEY)||"null");if(s0&&typeof s0==="object"){if(typeof s0.linien==="boolean")SET.linien=s0.linien;if(typeof s0.namen==="boolean")SET.namen=s0.namen;if(typeof s0.flug==="boolean")SET.flug=s0.flug;if(s0.ort&&isFinite(s0.ort.lat)&&isFinite(s0.ort.lon))SET.ort=s0.ort;if(Array.isArray(s0.gj))SET.gj=s0.gj.filter(function(p){return p&&typeof p[0]==="string"&&isFinite(p[1])})}}catch(e){}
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
function now(){return isFinite(T0)?new Date(T0+(performance.now()-tStart)):new Date()}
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
function onOri(e){if(e.alpha==null||e.beta==null||e.gamma==null)return;
 var a=e.alpha*D,b=e.beta*D,g=e.gamma*D,cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
 /* Spalten: Geräteachsen x (rechts), y (oben), z (aus dem Bildschirm) in Ost, Nord, Oben */
 var X=[cA*cG-sA*sB*sG,cG*sA+cA*sB*sG,-cB*sG],Y=[-cB*sA,cA*cB,sB],Z=[cA*sG+cG*sA*sB,sA*sG-cA*cG*sB,cB*cG];
 var hd=null;
 if(typeof e.webkitCompassHeading==="number"&&e.webkitCompassHeading>=0){if(cB>.34&&(e.webkitCompassAccuracy==null||e.webkitCompassAccuracy<0||e.webkitCompassAccuracy<40))hd=e.webkitCompassHeading+sens.decl}
 else if(e.absolute===true||e.type==="deviceorientationabsolute"){hd=(360-e.alpha)%360;if(cB<.34)hd=null}
 if(hd!==null){var d0=hd+e.alpha;if(sens.d0===null)sens.d0=d0;else{var k=sens.n<20?.25:.02;sens.d0+=wrap(d0-sens.d0)*k}sens.n=(sens.n||0)+1}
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
  setTimeout(function(){if(!sens.ok){mode="hand";btn();melde("Kein Kompass gefunden. Du kannst mit dem Finger umschauen.")}},2500)};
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
var DSOF="precision mediump float;varying vec2 vT;varying float vH;uniform sampler2D uTex;uniform float uA;void main(){gl_FragColor=vec4(texture2D(uTex,vT).rgb*uA*smoothstep(-.01,.1,vH),1.);}";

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
  dsoGL.push({o:o,vb:vb,ib:ib,n:idx.length,t:null})})}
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
var hits=[],sel=null,lastT=0,tick=0;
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
 if(SET.namen&&view.fov>14){var ca=Math.min(.6,(view.fov-14)/20);cx.textAlign="center";NV.forEach(function(l){var h=hor(l.v);if(h[2]<.02)return;var p=proj(h);if(on(p,0))txt(l.n.toUpperCase(),p.x,p.y,ca*.8,"160,190,255",10,700)})}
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
 var sh=hor(sun.v),sp=proj(sh);if(on(sp,60)){glow(sp.x,sp.y,60,"255,230,160",.5);var sr=Math.max(11,.267*D*ppr);disc(sp.x,sp.y,sr,"255,244,214",1);txt("Sonne",sp.x+sr+6,sp.y-8,.95,"255,235,190",13,700);hits.push({x:sp.x,y:sp.y,r:Math.max(30,sr),k:"sun",o:sun})}
 /* Mond */
 drawMoon();
 /* Flugzeuge (vor den Türmen, damit nahe Türme sie verdecken) */
 drawPlanes(day);
 /* Türme */
 drawTowers(day);
 /* Himmelsrichtungen */
 cx.textAlign="center";for(var a=0;a<360;a+=15){var h0=vAA(a,0),p0=proj(h0);if(!on(p0,30))continue;var big=a%45===0,ab=proj(vAA(a,big?1.2:.6));if(ab){cx.beginPath();cx.moveTo(p0.x,p0.y);cx.lineTo(ab.x,ab.y);cx.strokeStyle="rgba(255,230,163,"+(big?.7:.35)+")";cx.lineWidth=1.4;cx.stroke()}
  if(big){var pl=proj(vAA(a,2.6));if(pl)txt(C16[a/22.5],pl.x,pl.y,.9,"255,230,163",a%90===0?15:12,700)}}
 cx.textAlign="left";
 /* Auswahl */
 if(sel){var hp=selPos();if(hp&&on(hp,30)){cx.beginPath();cx.arc(hp.x,hp.y,sel.k==="moon"?mR+6:18,0,7);cx.strokeStyle="rgba(255,236,180,.95)";cx.lineWidth=1.8;cx.stroke()}}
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
var TMAT={st:[[232,196,140],[178,142,100],[196,184,166],[166,156,142]],st2:[[200,166,116],[150,118,82],[176,165,148],[148,139,126]],cu:[[118,176,150],[78,128,110],[124,170,150],[96,142,124]],sl:[[104,110,116],[70,76,84],[78,86,90],[58,64,70]],au:[[248,206,100],[226,176,70],[236,198,110],[210,170,80]],win:[[54,40,32],[54,40,32],[66,66,72],[66,66,72]],clk:[[255,244,212],[255,244,212],[236,236,228],[236,236,228]]};
function drawTowers(day){if(!ort.echt&&!par.has("lat"))return;var lab=[];TOWERS.slice().sort(function(a,b){return tw(b).d-tw(a).d}).forEach(function(t){var g=tw(t);if(g.d>15000||g.d<40)return;
  var tip=proj(vAA(g.az,g.alt)),bot=proj(twPt(t,g,0,0));if(!tip||!bot)return;if(Math.max(tip.y,bot.y)<-50||Math.min(tip.y,bot.y)>H+50||Math.abs((tip.x+bot.x)/2-W/2)>W/2+Math.abs(tip.y-bot.y)*.5+60)return;
  var F=TF[t.n];if(F){var fs={};Object.keys(TMAT).forEach(function(k){var m=TMAT[k],c=function(i){return"rgb("+[0,1,2].map(function(j){return Math.round(m[i][j]*(1-day)+m[i+2][j]*day)}).join(",")+")"},gr=cx.createLinearGradient(bot.x,bot.y,tip.x,tip.y);gr.addColorStop(0,c(0));gr.addColorStop(1,c(1));fs[k]=gr});
   var P=function(x,y){return proj(twPt(t,g,y,x))};
   var fillP=function(pts,mat,shade){var q=pts.map(function(z){return P(z[0],z[1])});if(q.some(function(z){return!z}))return;cx.beginPath();q.forEach(function(z,i){i?cx.lineTo(z.x,z.y):cx.moveTo(z.x,z.y)});cx.closePath();cx.fillStyle=fs[mat];cx.fill();
    if(mat!=="win"&&mat!=="clk"){cx.strokeStyle="rgba(20,14,10,.28)";cx.lineWidth=.7;cx.stroke()}
    if(shade){var h=pts.filter(function(z){return z[0]>=shade-1e-6}).map(function(z){return P(z[0],z[1])});if(h.length>2){cx.beginPath();h.forEach(function(z,i){i?cx.lineTo(z.x,z.y):cx.moveTo(z.x,z.y)});cx.closePath();cx.fillStyle="rgba(10,6,20,.2)";cx.fill()}}};
   var B={box:function(x0,y0,x1,y1,m){var xm=(x0+x1)/2;fillP([[x0,y0],[xm,y0],[x1,y0],[x1,y1],[xm,y1],[x0,y1]],m,m==="st"||m==="st2"||m==="cu"||m==="sl"?xm:0)},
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
function flLoad(){if(!SET.flug||document.hidden||FL.busy||Date.now()<FL.wait)return;FL.busy=true;FL.wait=Date.now()+1e4;
 var q="/lat/"+(Math.round(ort.lat*10)/10).toFixed(1)+"/lon/"+(Math.round(ort.lon*10)/10).toFixed(1)+"/dist/"+FNM+"?_="+Math.floor(Date.now()/1e4),
  U=["https://api.adsb.lol/v2"+q,"https://opendata.adsb.fi/api/v2"+q],ord=FL.src?[1,0]:[0,1];
 var tryS=function(k){var i=ord[k];return jina(U[i]).then(function(j){var L=Array.isArray(j.ac)?j.ac:Array.isArray(j.aircraft)?j.aircraft:null;if(!L)throw"fmt";FL.src=i;var n=Number(j.now)||0;if(n&&n<1e11)n*=1000;return{L:L,now:n||Date.now()}}).catch(function(e){if(k+1<ord.length)return tryS(k+1);throw e})};
 tryS(0).then(function(r){var seen={},t0=r.now;
  r.L.forEach(function(a){if(typeof a.lat!=="number"||typeof a.lon!=="number"||a.alt_baro==="ground")return;var f=typeof a.alt_geom==="number"?a.alt_geom:a.alt_baro;if(typeof f!=="number")return;var sp=Number(a.seen_pos)||0;if(sp>60)return;
   var x=String(a.hex||"").toLowerCase();if(!x)return;var p=FL.ac[x]||(FL.ac[x]={hex:x});seen[x]=1;
   p.t=t0-sp*1000;p.lat=a.lat;p.lon=a.lon;p.h=f*.0003048;p.gs=Number(a.gs)||0;p.tr=Number(isFinite(a.track)?a.track:a.true_heading)||0;p.vr=Number(isFinite(a.geom_rate)?a.geom_rate:a.baro_rate)||0;
   p.cs=String(a.flight||"").trim();p.reg=String(a.r||"").trim();p.ty=String(a.t||"").trim();p.desc=String(a.desc||"").trim();p.mil=((Number(a.dbFlags)||0)&1)===1});
  Object.keys(FL.ac).forEach(function(x){if(!seen[x]&&Date.now()-FL.ac[x].t>45000)delete FL.ac[x]});
  FL.t=Date.now();FL.fail=0;FL.err=Date.now()-t0>9e4?"Die Flugdaten sind gerade veraltet.":"";status()})
 .catch(function(e){FL.fail++;FL.err=e==="many"?"Zu viele Abrufe, nächster Versuch in einer Minute.":"Flugdaten gerade nicht erreichbar.";FL.wait=Date.now()+(e==="many"?6e4:Math.min(6e4,1e4*FL.fail));if(FL.fail===2)melde("Flugzeuge: "+FL.err)})
 .then(function(){FL.busy=false})}
/* Ort weiterrechnen (bis 90 s), dann Richtung, Höhe am Himmel und Entfernung vom eigenen Standort. vor = zusätzliche km entlang des Kurses (für die Flugrichtung im Bild). */
function ecef(la,lo,h){la*=D;lo*=D;var a=6378.137,e=.00669438,n=a/Math.sqrt(1-e*Math.sin(la)*Math.sin(la));return[(n+h)*Math.cos(la)*Math.cos(lo),(n+h)*Math.cos(la)*Math.sin(lo),(n*(1-e)+h)*Math.sin(la)]}
function flPos(p,ms,vor){var s=Math.max(0,Math.min(90,(ms-p.t)/1000)),k=p.gs*1.852*s/3600+(vor||0),la=p.lat+k*Math.cos(p.tr*D)/111.2,lo=p.lon+k*Math.sin(p.tr*D)/(111.2*Math.cos(p.lat*D)),h=Math.max(0,p.h+p.vr*s/60*.0003048),
 o=ecef(ort.lat,ort.lon,ort.el/1000),w=ecef(la,lo,h),d=[w[0]-o[0],w[1]-o[1],w[2]-o[2]],A1=ort.lat*D,B1=ort.lon*D,
 E=-Math.sin(B1)*d[0]+Math.cos(B1)*d[1],N=-Math.sin(A1)*Math.cos(B1)*d[0]-Math.sin(A1)*Math.sin(B1)*d[1]+Math.cos(A1)*d[2],U=Math.cos(A1)*Math.cos(B1)*d[0]+Math.cos(A1)*Math.sin(B1)*d[1]+Math.sin(A1)*d[2],r=Math.hypot(E,N,U);
 return{az:(Math.atan2(E,N)/D+360)%360,alt:Math.asin(U/r)/D,r:r,h:h}}
function flName(p){return p.cs||p.reg||p.hex.toUpperCase()}
function flList(){var t=Date.now();return Object.keys(FL.ac).map(function(x){var p=FL.ac[x];return{p:p,q:flPos(p,t)}}).filter(function(o){return t-o.p.t<9e4&&o.q.alt>.3}).sort(function(a,b){return a.q.r-b.q.r})}
var FSH=[[1,0],[.55,.13],[.2,.13],[-.25,.85],[-.45,.85],[-.2,.13],[-.65,.1],[-.85,.38],[-1,.38],[-.9,0],[-1,-.38],[-.85,-.38],[-.65,-.1],[-.2,-.13],[-.45,-.85],[-.25,-.85],[.2,-.13],[.55,-.13]];
function drawPlanes(day){if(!SET.flug)return;var t=Date.now(),n=0;
 flList().forEach(function(o){var q=o.q,p=proj(vAA(q.az,q.alt));if(!on(p,20))return;var m=flPos(o.p,t,3),pm=proj(vAA(m.az,m.alt)),ang=pm?Math.atan2(pm.y-p.y,pm.x-p.x):0,
  z=Math.max(6,Math.min(14,16-q.r/9)),c=o.p.mil?"255,112,72":"255,233,176",al=Math.max(.65,1-q.r/300);
  cx.save();cx.translate(p.x,p.y);cx.rotate(ang);cx.beginPath();FSH.forEach(function(s,k){k?cx.lineTo(s[0]*z,s[1]*z):cx.moveTo(s[0]*z,s[1]*z)});cx.closePath();
  cx.fillStyle="rgba("+c+","+al+")";cx.strokeStyle="rgba(4,10,24,.8)";cx.lineWidth=1.5;cx.stroke();cx.fill();cx.restore();
  if((t+parseInt(o.p.hex.slice(-2),16)*7)%1300<110)glow(p.x,p.y,12,"255,255,255",.9);
  hits.push({x:p.x,y:p.y,r:28,k:"plane",o:o.p});
  if(SET.namen&&n<12){txt(flName(o.p),p.x+z+5,p.y-7,.92*al,c,12,700);txt(km(q.r*1000),p.x+z+5,p.y+8,.72*al,"230,225,210",11,600);n++}})}
var AL={DLH:"Lufthansa",CLH:"Lufthansa CityLine",CFG:"Condor",EWG:"Eurowings",EWE:"Eurowings Europe",OCN:"Discover Airlines",GEC:"Lufthansa Cargo",BOX:"AeroLogic",TUI:"TUI fly",SXS:"SunExpress",RYR:"Ryanair",RUK:"Ryanair UK",LDA:"Lauda Europe",WZZ:"Wizz Air",WMT:"Wizz Air Malta",WUK:"Wizz Air UK",EZY:"easyJet",EJU:"easyJet Europe",EZS:"easyJet Schweiz",KLM:"KLM",KLC:"KLM Cityhopper",AFR:"Air France",BAW:"British Airways",AUA:"Austrian Airlines",SWR:"Swiss",EDW:"Edelweiss Air",BEL:"Brussels Airlines",LOT:"LOT",ENT:"Enter Air",CSA:"Czech Airlines",TVS:"Smartwings",THY:"Turkish Airlines",PGT:"Pegasus",UAE:"Emirates",QTR:"Qatar Airways",ETD:"Etihad",SVA:"Saudia",GFA:"Gulf Air",SAS:"SAS",FIN:"Finnair",NOZ:"Norwegian",NSZ:"Norwegian",NAX:"Norwegian",IBE:"Iberia",VLG:"Vueling",AEA:"Air Europa",TAP:"TAP Air Portugal",ITY:"ITA Airways",DLA:"Air Dolomiti",AEE:"Aegean",CTN:"Croatia Airlines",ASL:"Air Serbia",ROT:"Tarom",BTI:"airBaltic",ICE:"Icelandair",EIN:"Aer Lingus",ELY:"El Al",MSR:"EgyptAir",RJA:"Royal Jordanian",SIA:"Singapore Airlines",THA:"Thai Airways",CPA:"Cathay Pacific",CCA:"Air China",CES:"China Eastern",CSN:"China Southern",CHH:"Hainan Airlines",CAL:"China Airlines",EVA:"EVA Air",KAL:"Korean Air",AAR:"Asiana",JAL:"Japan Airlines",ANA:"ANA",HVN:"Vietnam Airlines",AIC:"Air India",UAL:"United",DAL:"Delta",AAL:"American Airlines",ACA:"Air Canada",CLX:"Cargolux",BCS:"DHL",DHK:"DHL",FDX:"FedEx",UPS:"UPS",NJE:"NetJets",GAF:"Deutsche Luftwaffe",RCH:"US Air Force",KZR:"Air Astana",UZB:"Uzbekistan Airways"};
var AT={A306:"Airbus A300",A310:"Airbus A310",A318:"Airbus A318",A319:"Airbus A319",A19N:"Airbus A319neo",A320:"Airbus A320",A20N:"Airbus A320neo",A321:"Airbus A321",A21N:"Airbus A321neo",A332:"Airbus A330-200",A333:"Airbus A330-300",A338:"Airbus A330-800neo",A339:"Airbus A330-900neo",A343:"Airbus A340-300",A346:"Airbus A340-600",A359:"Airbus A350-900",A35K:"Airbus A350-1000",A388:"Airbus A380",A400:"Airbus A400M",BCS1:"Airbus A220-100",BCS3:"Airbus A220-300",B734:"Boeing 737-400",B737:"Boeing 737-700",B738:"Boeing 737-800",B739:"Boeing 737-900",B38M:"Boeing 737 MAX 8",B39M:"Boeing 737 MAX 9",B3XM:"Boeing 737 MAX 10",B744:"Boeing 747-400 (Jumbojet)",B748:"Boeing 747-8 (Jumbojet)",B752:"Boeing 757-200",B763:"Boeing 767-300",B772:"Boeing 777-200",B77L:"Boeing 777F",B77W:"Boeing 777-300ER",B788:"Boeing 787-8 Dreamliner",B789:"Boeing 787-9 Dreamliner",B78X:"Boeing 787-10 Dreamliner",MD11:"McDonnell Douglas MD-11",E170:"Embraer 170",E75L:"Embraer 175",E190:"Embraer 190",E195:"Embraer 195",E290:"Embraer 190-E2",E295:"Embraer 195-E2",CRJ9:"Bombardier CRJ900",AT72:"ATR 72",AT75:"ATR 72",AT76:"ATR 72",DH8D:"Dash 8-400",C172:"Cessna 172",C152:"Cessna 152",EC35:"Hubschrauber EC135",EC45:"Hubschrauber EC145/H145",C17:"Boeing C-17 Globemaster"};
/* Strecke und Fluggesellschaft erst beim Antippen holen (adsbdb.com), je Flugnummer einmal */
function flRoute(p){if(!p.cs)return null;var R=FL.route[p.cs];if(R)return R;R=FL.route[p.cs]={st:"load"};
 jina("https://api.adsbdb.com/v0/callsign/"+encodeURIComponent(p.cs)).then(function(j){var f=j&&j.response&&j.response.flightroute;if(!f||!f.origin||!f.destination)throw 0;R.al=f.airline&&f.airline.name||"";R.o=f.origin;R.d=f.destination;R.st="ok"})
  .catch(function(){R.st="none"}).then(function(){if(sel&&sel.o===p)fill()});return R}
function apt(a){var n=a.municipality||a.name||"?";return n+(a.iata_code?" ("+a.iata_code+")":"")}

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
function meineSterne(){var key=JSON.stringify(SET.gj)+now().getFullYear();if(key===meinT)return MEIN;meinT=key;MEIN={};var J=now().getFullYear(),frei=NSV.filter(function(s){return s.ly});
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
function info(){var o=sel.o,d=now(),I;
 if(sel.k==="star"){var mp=meineSterne()[o.n];I={t:o.n,s:(mp?gen(mp[0])+" Stern · ":"")+"Stern im Sternbild "+(CON[o.con]||o.con),r:[["Entfernung",o.ly?"etwa "+nf(o.ly>300?Math.round(o.ly/10)*10:o.ly,o.ly<30?1:0)+" Lichtjahre":"unsicher"],["Helligkeit",nf(o.m,1)+" mag (kleiner = heller)"],["Sichtbar mit",sichtM(o.m)],["Farbe",farbe(o.ci)],["Steht gerade",wo(hor(o.v))]],x:mp?"Das ist "+gen(mp[0])+" Stern! Sein Licht war etwa "+nf(o.ly)+" Jahre unterwegs. Es ist also ungefähr losgeflogen, als "+mp[0]+" geboren wurde ("+mp[1]+"), und war "+gen(mp[0])+" ganzes Leben lang zu uns unterwegs."+ereignis(now().getFullYear()-Math.round(o.ly),o.ly):lichtJahr(o.ly),q:"Sterndaten: HYG-Katalog"+(mp?". Entfernungen sind auf etwa ein Lichtjahr genau, deshalb „ungefähr“.":"")}}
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
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fill(){if(!sel)return;var I=info(),b=$("ib");b.textContent="";b.appendChild(el("h2","",I.t));b.appendChild(el("div","unter",I.s));
 I.r.forEach(function(r){var w=el("div","zeile");w.appendChild(el("span","",r[0]));var v=el("b","",r[1]);
  if(r[2]&&/^[A-Za-z]{2}$/.test(r[2])){var f=el("img","flagge");f.src="https://flagcdn.com/w40/"+r[2].toLowerCase()+".png";f.alt="";f.onerror=function(){f.remove()};v.insertBefore(f,v.firstChild)}
  w.appendChild(v);b.appendChild(w)});
 if(I.x)b.appendChild(el("p","text",I.x));
 if(I.a){var lk=el("a","fr24",I.a[1]);lk.href=I.a[0];lk.target="_blank";lk.rel="noopener";b.appendChild(lk)}if(sel.k==="star"&&sel.o.ly&&sel.o.ly<3000){var a=el("button","gjb",SET.gj.length?"Geburtsjahre ändern":"Geburtsjahre eintragen");a.onclick=gjEdit;b.appendChild(a)}if(I.q)b.appendChild(el("p","quelle",I.q))}
function gjEdit(){var t=window.prompt("Namen und Geburtsjahre, mit Komma getrennt.\nZum Beispiel: Kati 1985, Rob 1971\nSie bleiben nur auf diesem Gerät.",SET.gj.map(function(p){return p[0]+" "+p[1]}).join(", "));if(t===null)return;SET.gj=gjParse(t);save();fill();melde(SET.gj.length?SET.gj.length+" Geburtsjahre gespeichert.":"Geburtsjahre gelöscht.")}
function selPos(){var o=sel.o;if(sel.k==="tower"){var g=tw(o);return proj(vAA(g.az,g.alt))}if(sel.k==="plane"){var q=flPos(o,Date.now());return proj(vAA(q.az,q.alt))}return proj(hor(o.v))}
function zeig(h){sel={k:h.k,o:h.o};fill();$("info").classList.add("zeig")}
function zu(){sel=null;$("info").classList.remove("zeig")}
$("ix").onclick=zu;setInterval(function(){if(sel&&!document.hidden)fill()},2000);
function tapAt(x,y){var best=null,bd=1;hits.forEach(function(h){var r=Math.hypot(h.x-x,h.y-y)/h.r;if(r<bd){bd=r;best=h}});
 if(!best){var l=lim(),bm=99,bi=-1;for(var i=0;i<STARS.length;i++){var s=STARS[i];if(s[2]>l)continue;var p=proj(hor(vRD(s[0],s[1])));if(!p||p.z<0)continue;var dd=Math.hypot(p.x-x,p.y-y);if(dd<22&&s[2]-dd/10<bm){bm=s[2]-dd/10;bi=i}}
  if(bi>=0)best={k:"fstar",o:{v:vRD(STARS[bi][0],STARS[bi][1]),m:STARS[bi][2]}}}
 if(best)zeig(best);else zu()}

/* ---------- Bedienung: ziehen, zoomen, antippen ---------- */
var pts={},drag=null,pinch=null,moved=false;
ov.addEventListener("pointerdown",function(e){if(e.button)return;ov.setPointerCapture(e.pointerId);pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);
 if(k.length===1){drag={x:e.clientX,y:e.clientY,f:unproj(e.clientX,e.clientY)};moved=false}
 else if(k.length===2){var a=pts[k[0]],b=pts[k[1]];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),fov:view.fov};drag=null;moved=true}});
ov.addEventListener("pointermove",function(e){if(!pts[e.pointerId])return;pts[e.pointerId]={x:e.clientX,y:e.clientY};var k=Object.keys(pts);
 if(pinch&&k.length>=2){var a=pts[k[0]],b=pts[k[1]],d=Math.hypot(a.x-b.x,a.y-b.y);if(d>10)setFov(pinch.fov*pinch.d/d);return}
 if(!drag)return;if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
 if(!moved){moved=true;if(mode==="sensor"&&!body.classList.contains("align")){var q=aa(cam.f);view.az=q.az;view.alt=q.alt;mode="hand";btn();melde("Kompass aus. Tippe auf „Kompass“, um ihn wieder einzuschalten.")}}
 if(mode!=="hand")return;
 /* der angefasste Punkt bleibt unter dem Finger */
 var t=aa(drag.f),c=aa(unproj(e.clientX,e.clientY));view.az=(view.az+wrap(t.az-c.az)+360)%360;view.alt=Math.max(-30,Math.min(90,view.alt+(t.alt-c.alt)));cam=camFromView()});
function up(e){if(!pts[e.pointerId])return;delete pts[e.pointerId];if(Object.keys(pts).length<2)pinch=null;
 if(drag&&!moved&&Object.keys(pts).length===0&&!body.classList.contains("align"))tapAt(e.clientX,e.clientY);if(!Object.keys(pts).length)drag=null}
ov.addEventListener("pointerup",up);ov.addEventListener("pointercancel",up);
ov.addEventListener("wheel",function(e){e.preventDefault();setFov(view.fov*Math.exp(e.deltaY*.0015))},{passive:false});
function setFov(f){view.fov=Math.max(.6,Math.min(115,f))}
document.addEventListener("gesturestart",function(e){e.preventDefault()});

/* ---------- Knöpfe ---------- */
var body=document.body;
function btn(){$("bKompass").setAttribute("aria-pressed",String(mode==="sensor"));$("bLinien").setAttribute("aria-pressed",String(SET.linien));$("bNamen").setAttribute("aria-pressed",String(SET.namen));$("bFlug").setAttribute("aria-pressed",String(SET.flug));$("bAus").setAttribute("aria-pressed",String(body.classList.contains("align")));status()}
$("bKompass").onclick=function(){if(mode==="sensor"){var q=aa(cam.f);view.az=q.az;view.alt=q.alt;mode="hand";btn()}else startSens()};
$("bLinien").onclick=function(){SET.linien=!SET.linien;save();btn()};
$("bNamen").onclick=function(){SET.namen=!SET.namen;save();btn()};
$("bFlug").onclick=function(){SET.flug=!SET.flug;save();if(SET.flug){FL.wait=0;FL.fail=0;flLoad();melde("Flugzeuge an. Sie erscheinen in ein paar Sekunden.")}else{FL.ac={};if(sel&&sel.k==="plane")zu();melde("Flugzeuge aus.")}btn()};
var mt;function melde(s){var e=$("melde");e.textContent=s;e.classList.add("zeig");clearTimeout(mt);mt=setTimeout(function(){e.classList.remove("zeig")},3600)}
function status(){var s=$("status"),t;
 t=ort.echt?(dist(DRESDEN.lat,DRESDEN.lon)<20000?"Dresden":"Dein Standort")+(ort.acc?", auf "+Math.round(ort.acc)+" m genau":""):"Dresden (ohne Standort)";
 s.textContent="";var b=el("b","",hm(now())+" Uhr");s.appendChild(b);s.appendChild(document.createTextNode(" · "+t+(mode==="sensor"?(sens.cal?" · ausgerichtet":" · Kompass"):"")+(SET.flug&&FL.t&&!FL.err?" · "+flList().length+" Flugzeuge":"")))}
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
 body.classList.add("align");zu();btn();var box=$("ziele");box.textContent="";ausZiel=null;$("passt").disabled=true;
 var L=ziele();L.forEach(function(z){var b=el("button","glas",z.n);b.type="button";b.setAttribute("aria-pressed","false");b.onclick=function(){ausZiel=z;Array.prototype.forEach.call(box.children,function(c){c.setAttribute("aria-pressed",String(c===b))});$("passt").disabled=false;
  $("ausHinweis").textContent=z.k==="sun"?"Sonne in die Mitte bringen, nur auf den Bildschirm schauen. Dann „Passt“.":"Halte das Handy so, dass "+(z.k==="tower"?"die Spitze":"das Ziel")+" genau im Kreis in der Mitte steht. Dann „Passt“."};box.appendChild(b)});
 $("ausHinweis").textContent=L.length?"Wähle ein Ziel, das du gerade siehst.":"Gerade ist kein Ziel über dem Horizont.";
 if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false}).then(function(s){if(!body.classList.contains("align")){s.getTracks().forEach(function(t){t.stop()});return}stream=s;var v=$("vid");v.srcObject=s;v.play().catch(function(){});body.classList.add("cam")}).catch(function(){})}
function ausZu(){body.classList.remove("align","cam");if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}$("vid").srcObject=null;btn()}
$("bAus").onclick=function(){body.classList.contains("align")?ausZu():ausAuf()};
$("ausAb").onclick=ausZu;
$("passt").onclick=function(){if(!ausZiel||!tgt)return;var z=ausZiel;if(z.k!=="tower"){var q=aa(hor(z.o.v));z.az=q.az;z.alt=q.alt}else{var g=tw(z.o);z.az=g.az;z.alt=g.alt}
 var m=aa(tgt.f),dz=wrap(z.az-m.az);if(Math.abs(m.alt)>80){melde("Zu steil nach oben. Nimm ein tieferes Ziel.");return}
 if(z.hoch&&Math.abs(z.alt-m.alt)>10){melde("Die Höhe passt nicht zu "+z.n+". Ist es wirklich das richtige Ziel?");return}
 sens.cal+=dz;ausZu();melde(Math.abs(dz)<1?"Der Kompass lag schon richtig.":"Ausgerichtet. Der Kompass lag "+Math.round(Math.abs(dz))+"° daneben.")};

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
var dayF=0;
function frame(t){var dt=Math.min(100,t-(lastT||t));lastT=t;var d=now();
 if(!R||Math.abs(d.getTime()-Rt)>1000)updR(d);if(!planT||Math.abs(d.getTime()-planT)>5000)updPlan(d);
 if(mode==="sensor"&&tgt)smooth(dt);else{cam=camFromView();camS=null;lift=0}
 S=1/Math.tan(view.fov*D/4);ppr=S*H/4;
 if(!(tick++%30)){var sa=aa(hor(sun.v)).alt;dayF=Math.max(0,Math.min(1,(sa+12)/14))}
 try{glDraw(t,dayF)}catch(e){}
 draw2D(d,dayF);
 var q=aa(cam.f);$("blick").textContent=C16[Math.round(q.az/22.5)%16]+" "+Math.round(q.az)+"° · "+Math.round(q.alt)+"° hoch";
 if(!document.hidden)requestAnimationFrame(frame)}
document.addEventListener("visibilitychange",function(){if(!document.hidden){lastT=0;requestAnimationFrame(frame);if(mode==="sensor")wake()}});
addEventListener("resize",size);
size();
try{initGL()}catch(e){melde("Dieses Gerät kann den Sternenhimmel nicht zeichnen ("+e.message+").")}
btn();requestAnimationFrame(frame);
setInterval(flLoad,1000);setTimeout(flLoad,300);document.addEventListener("visibilitychange",function(){if(!document.hidden)FL.wait=0});
window.__h={view:view,ort:ort,sens:sens,sel:function(){return sel},hits:function(){return hits},tap:tapAt};
})();
