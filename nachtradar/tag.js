/* Tag und Nacht: Der Sonnenstand wird auf der Grafikkarte je Bildpunkt gerechnet, deshalb kostet das praktisch nichts.
   Zwei Schichten: eine hellt nur das Land auf (liegt unter dem Wasser), die zweite Land und Meer samt Dämmerung. Die Nachtseite bleibt unverändert. */
var SONNE=(function(){
 var D=Math.PI/180;
 /* Punkt, über dem die Sonne senkrecht steht (auf etwa 0,02° genau) */
 function ort(t){var n=t/864e5+2440587.5-2451545,g=(357.529+.98560028*n)*D,l=(280.459+.98564736*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=(23.439-3.6e-7*n)*D,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),st=(280.46061837+360.98564736629*n)*D,lo=(ra-st)/D;return[de/D,((lo+180)%360+360)%360-180]}
 function hoehe(la,lo,t){var s=ort(t);return Math.asin(Math.sin(la*D)*Math.sin(s[0]*D)+Math.cos(la*D)*Math.cos(s[0]*D)*Math.cos((lo-s[1])*D))/D}
 var VS="#version 300 es\nin vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}",
 FS="#version 300 es\nprecision highp float;in vec2 q;out vec4 o;uniform vec4 u;uniform vec2 s;uniform float art;uniform float g;const float P=3.14159265;\n"+
 "void main(){float mx=u.x+q.x*u.z,my=u.y+(1.-q.y)*u.w,lo=(mx-.5)*2.*P,la=atan(sinh(P*(1.-2.*my)));float h=asin(clamp(sin(la)*sin(s.x)+cos(la)*cos(s.x)*cos(lo-s.y),-1.,1.))*57.29578;\n"+
 "float t=smoothstep(-9.,7.,h),w=exp(-pow((h+2.)/3.2,2.));vec4 c;if(art<.5){float a=.86*t;c=vec4(vec3(.50,.63,.47)*a,a);}else{float a=.34*t,b=w*g;c=vec4(vec3(.30,.66,.96)*a+vec3(.42,.20,.16)*b,a+.10*b);}\n"+
 "o=c;}";
 function schicht(id,art,an,lage){return{id:id,type:"custom",renderingMode:"2d",onAdd:function(m,gl){var f=function(t,q){var s=gl.createShader(t);gl.shaderSource(s,q);gl.compileShader(s);return s},p=this.p=gl.createProgram();gl.attachShader(p,f(gl.VERTEX_SHADER,VS));gl.attachShader(p,f(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);this.ok=gl.getProgramParameter(p,gl.LINK_STATUS);if(!this.ok)return;this.a=gl.getAttribLocation(p,"p");this.u=gl.getUniformLocation(p,"u");this.s=gl.getUniformLocation(p,"s");this.t=gl.getUniformLocation(p,"art");this.g=gl.getUniformLocation(p,"g");this.b=gl.createBuffer();this.v=gl.createVertexArray();gl.bindVertexArray(this.v);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(this.a);gl.vertexAttribPointer(this.a,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null)},
  render:function(gl){if(!this.ok||!an())return;var l=lage(),s=ort(Date.now());gl.useProgram(this.p);gl.uniform4f(this.u,l[0],l[1],l[2],l[3]);gl.uniform2f(this.s,s[0]*D,s[1]*D);gl.uniform1f(this.t,art);gl.uniform1f(this.g,l[4]);gl.bindVertexArray(this.v);gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)},
  onRemove:function(m,gl){gl.deleteProgram(this.p);gl.deleteBuffer(this.b);gl.deleteVertexArray(this.v)}}}
 return{ort:ort,hoehe:hoehe,schicht:schicht}})();
