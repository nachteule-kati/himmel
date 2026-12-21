/* Flugzeugumrisse, Nase nach oben, selbst gezeichnet. Einheit: halbe Länge = 1 */
var FORM=(function(){
 function sp(c,L){c.beginPath();c.moveTo(L[0][0],L[0][1]);for(var i=1;i<L.length;i++){var q=L[i];q.length===4?c.quadraticCurveTo(q[0],q[1],q[2],q[3]):c.lineTo(q[0],q[1])}
  for(i=L.length-1;i>=0;i--){q=L[i];if(i===L.length-1)c.lineTo(-q[q.length-2],q[q.length-1]);if(i>0){var v=L[i-1],vx=-v[v.length-2],vy=v[v.length-1];q.length===4?c.quadraticCurveTo(-q[0],q[1],vx,vy):c.lineTo(vx,vy)}}c.closePath()}
 function tw(c,x,y,w,h){[1,-1].forEach(function(s){c.beginPath();c.ellipse(s*x,y,w,h,0,0,7);c.fill()})}
 var P={
 jet:{L:[[0,-1],[.1,-.93,.11,-.72],[.11,-.26],[.93,.27],[.93,.4],[.11,.12],[.1,.6],[.36,.82],[.36,.92],[0,.84]],t:[[.36,-.02,.07,.13]],g:1},
 wide:{L:[[0,-1],[.13,-.93,.135,-.7],[.135,-.28],[1,.3],[1,.41],[.135,.14],[.11,.6],[.4,.83],[.4,.93],[0,.86]],t:[[.4,-.03,.095,.16]],g:1.24},
 quad:{L:[[0,-1],[.13,-.93,.135,-.7],[.135,-.3],[1.02,.32],[1.02,.43],[.135,.14],[.11,.6],[.41,.83],[.41,.93],[0,.86]],t:[[.36,-.08,.075,.13],[.66,.13,.07,.12]],g:1.32},
 biz:{L:[[0,-1],[.09,-.88,.095,-.6],[.095,-.08],[.8,.3],[.8,.4],[.095,.22],[.09,.62],[.33,.8],[.33,.9],[0,.86]],t:[[.17,.42,.075,.15]],g:.9},
 tprop:{L:[[0,-1],[.1,-.92,.11,-.68],[.11,-.26],[.98,-.17],[.98,.01],[.11,.07],[.08,.62],[.36,.7],[.36,.85],[0,.86]],t:[[.36,-.27,.065,.19]],pr:[[.36,-.46,.17]],g:.92},
 mtrans:{L:[[0,-1],[.16,-.93,.165,-.68],[.165,-.28],[1.02,-.08],[1.02,.09],[.165,.08],[.1,.62],[.43,.74],[.43,.89],[0,.88]],t:[[.4,-.24,.07,.16],[.7,-.16,.065,.15]],g:1.22},
 prop:{L:[[0,-.72],[.1,-.68,.1,-.4],[.96,-.36],[.96,-.1],[.1,-.05],[.05,.55],[.33,.6],[.33,.78],[0,.8]],pr:[[0,-.76,.3]],g:.8},
 jaeger:{L:[[0,-1.05],[.07,-.85,.1,-.5],[.16,-.2],[.72,.36],[.72,.52],[.2,.5],[.2,.66],[.42,.86],[.42,.96],[.1,.88],[0,.92]],g:.88},
 segler:{L:[[0,-.62],[.07,-.5,.07,-.22],[1.25,-.14],[1.25,-.04],[.07,.02],[.03,.6],[.24,.64],[.24,.74],[0,.75]],g:.82},
 drohne:{L:[[0,-.7],[.09,-.6,.08,-.3],[.08,-.1],[1.1,-.02],[1.1,.08],[.08,.12],[.05,.5],[.3,.78],[.24,.82],[0,.58]],g:.8},
 heli:{L:[[0,-.72],[.24,-.66,.24,-.28],[.22,.05,.07,.2],[.05,.82],[.22,.84],[.22,.94],[0,.96]],g:.95,ro:1}
 };
 function zeichne(c,n,farbe,g,winkelRotor,sel){var p=P[n];c.save();c.scale(g*p.g,g*p.g);var lw=1/(g*p.g);
  c.lineJoin="round";sp(c,p.L);c.strokeStyle=sel?"#ffffff":"rgba(4,9,24,.95)";c.lineWidth=(sel?4.2:3)*lw;c.stroke();
  if(p.t){c.strokeStyle="rgba(4,9,24,.95)";c.fillStyle="rgba(4,9,24,.95)";p.t.forEach(function(t){tw(c,t[0],t[1],t[2]+1*lw,t[3]+1*lw)})}
  var gr=c.createLinearGradient(-1,0,1,0);gr.addColorStop(0,farbe[1]);gr.addColorStop(.42,farbe[0]);gr.addColorStop(.5,"#fffdf4");gr.addColorStop(.58,farbe[0]);gr.addColorStop(1,farbe[1]);
  c.fillStyle=farbe[1];if(p.t)p.t.forEach(function(t){tw(c,t[0],t[1],t[2],t[3])});
  sp(c,p.L);c.fillStyle=gr;c.fill();
  if(p.pr){c.strokeStyle=farbe[0];c.lineWidth=1.3*lw;p.pr.forEach(function(q){[1,-1].forEach(function(s){c.beginPath();c.moveTo(s*q[0]-q[2],q[1]);c.lineTo(s*q[0]+q[2],q[1]);c.stroke()})})}
  if(p.ro&&winkelRotor!=null){c.translate(0,-.25);c.rotate(winkelRotor);for(var i=0;i<4;i++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,0);c.lineTo(0,-1);c.strokeStyle="rgba(4,9,24,.8)";c.lineWidth=3.2*lw;c.stroke();c.strokeStyle=farbe[0];c.lineWidth=1.5*lw;c.stroke()}}
  c.restore()}
 var MT={C17:1,A400:1,C130:1,C30J:1,A124:1,IL76:1,C5M:1,C5:1,AN12:1,C160:1,P3:1,K390:1,Y20:1,A225:1,E2:1},DR={Q9:1,Q4:1,Q1:1,HRON:1,Q25:1,TB2:1,Q12:1};
 var JR=/^(EUFI|TOR|F\d|F1[4568]|F22|F35|RFAL|MIR|SB39|SB37|MG\d|SU[23]|A10|HAWK|T38|T50|M346|L39|L159|AJET|MB33|A4$|AV8|HAR|B2$|VTUR|J1\d|T7$)/,BR=/^(GLF|GLEX|GL[567]|C2[56]|C5[0-6]|C6[58]|C7[05]|CL[36]|E35|E5|E54|E55|F2TH|F900|FA\d|LJ\d|H25|PRM|BE40|GALX|G280|G150|ASTR|HDJT|SF50|PC24|EA50|C510|C525|C550|C680)/;
 function wahl(t,k){var d=(typeof DTYP!=="undefined"&&DTYP[t])||null,c=d?d[1]:"";
  if(DR[t]||k==="B6")return"drohne";if(c[0]==="H"||c[0]==="G"||k==="A7")return"heli";if(JR.test(t))return"jaeger";if(MT[t])return"mtrans";if(BR.test(t))return"biz";
  if(/^(GLID|AS\d\d|DG|LS\d|VENT|NIMB|DISC|DUOD|ARCU|S10|S12|JANU|K2[1])/.test(t)||k==="B1")return"segler";
  if(c==="L4J"||c==="L8J"||c==="L6J")return"quad";if(c[2]==="J")return d&&/(330|350|777|787|767|300|310|MD-11|DC-10)/.test(d[0])?"wide":"jet";
  if(c[2]==="T")return c[1]==="1"?"prop":c[1]==="4"?"mtrans":"tprop";if(c[2]==="P"||c[2]==="E")return c[1]==="2"?"tprop":"prop";
  if(k==="A5")return"wide";if(k==="A1"||k==="B4")return"prop";if(k==="A2")return"biz";if(k==="A6")return"jaeger";return"jet"}
 return{zeichne:zeichne,wahl:wahl,P:P}})();
