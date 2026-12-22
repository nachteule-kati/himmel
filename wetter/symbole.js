/* Wettersymbole, selbst gezeichnet */
var SYM=(function(){
var W='<path d="M14.5 35.5a8 8 0 01-.8-15.96A10.8 10.8 0 0134.4 17.6 9 9 0 0135 35.5z"/>',
 so='<g fill="none" stroke="#ffd67a" stroke-width="2.6" stroke-linecap="round"><path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M36.7 11.3l-2.8 2.8M14.1 33.9l-2.8 2.8"/></g><circle cx="24" cy="24" r="9" fill="#ffd67a"/>',
 mo='<path d="M30.5 8.8a15.6 15.6 0 108.9 21.5A12.7 12.7 0 0130.5 8.8z" fill="#ffe6a3"/>',
 kl=function(n){return'<g transform="translate('+(n?"17 -1) scale(.62)":"16 -3) scale(.66)")+'">'+(n?mo:so)+"</g>"},
 wo=function(f,t){return'<g fill="'+f+'"'+(t?' transform="'+t+'"':"")+">"+W+"</g>"},
 tr=function(l,f,w){return'<g stroke="'+(f||"#6cc4ff")+'" stroke-width="'+(w||2.8)+'" stroke-linecap="round">'+l.map(function(z){return'<path d="M'+z[0]+" "+z[1]+"l-"+(z[2]*.38).toFixed(1)+" "+z[2]+'"/>'}).join("")+"</g>"},
 fl=function(l){return'<g fill="#fff">'+l.map(function(z){return'<circle cx="'+z[0]+'" cy="'+z[1]+'" r="2.2"/>'}).join("")+"</g>"},ho="translate(0 -5)",H="#d5def5",D="#9fb0da";
return function(k,n,x){var i={
 klar:n?mo:so,heiter:kl(n)+wo(H,"translate(-3 4) scale(.92)"),wolkig:kl(n)+wo(H,"translate(-1 3)"),bedeckt:wo(D,"translate(9 -4) scale(.78)")+wo(H,"translate(-1 3)"),
 nebel:wo(D,"translate(0 -8)")+'<g stroke="#d5def5" stroke-width="2.8" stroke-linecap="round"><path d="M9 33h30M13 39h24M9 45h16"/></g>',
 niesel:wo(H,ho)+tr([[20,35,4],[30,35,4]]),regen:wo(H,ho)+tr([[17,35,8],[25,35,8],[33,35,8]]),starkregen:wo(D,ho)+tr([[15,34,12],[22,34,12],[29,34,12],[36,34,12]],"#4fb0ff",3.2),
 schneeregen:wo(H,ho)+tr([[18,35,7],[33,35,7]])+fl([[24,37],[28,43]]),schnee:wo(H,ho)+fl([[16,37],[25,36],[33,38],[20,44],[29,44]]),hagel:wo(D,ho)+'<g fill="#cfe6ff"><circle cx="17" cy="37" r="2.8"/><circle cx="26" cy="41" r="2.8"/><circle cx="34" cy="37" r="2.8"/></g>',
 gewitter:wo(D,ho)+'<path d="M26 28l-7 10h5l-2 8 9-11h-5.4l3-7z" fill="#ffd34d"/>'+tr([[14,35,7],[36,35,7]])}[k]||"";
 return'<svg class="sym '+(x||"")+'" viewBox="0 0 48 48" aria-hidden="true">'+i+"</svg>"}})();
