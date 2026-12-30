// Vorschaubild und Länge eines Videos, das nur in der Dropbox liegt, ohne es herunterzuladen: Das Verzeichnis der MP4 (moov, rund 2 MB je Folge)
// verrät, wo ein ganzes Einzelbild steht. Nur dieses Stück wird geholt und mit WebCodecs entschlüsselt (H.264 und HEVC).
// f verhält sich wie eine Datei (Wolke.fern), male macht aus dem Bild {hell,url}. Ergebnis {dauer,bild}, bild ist leer, wenn es nicht geht
const Vorschau=(()=>{
 const art=(d,o)=>String.fromCharCode(d.getUint8(o),d.getUint8(o+1),d.getUint8(o+2),d.getUint8(o+3));
 function*kinder(d,a,e){while(a+8<=e){let g=d.getUint32(a),k=8;if(g===1){g=Number(d.getBigUint64(a+8));k=16}else if(!g)g=e-a;if(g<k||a+g>e)return;yield{n:art(d,a+4),a:a+k,e:a+g};a+=g}}
 const kind=(d,b,...weg)=>{for(const n of weg){let x=null;if(b)for(const k of kinder(d,b.a,b.e))if(k.n===n){x=k;break}b=x}return b};
 async function verzeichnis(f){
  let o=0;
  for(let i=0;i<60&&o+16<=f.size;i++){
   const d=new DataView(await f.slice(o,o+16).arrayBuffer()),n=art(d,4);let g=d.getUint32(0);
   if(g===1)g=Number(d.getBigUint64(8));else if(!g)g=f.size-o;
   if(g<8||o+g>f.size)return null;
   if(n==='moov')return g>4e7?null:new DataView(await f.slice(o,o+g).arrayBuffer());
   o+=g;
  }
  return null;
 }
 // Name und Beschreibung des Videoformats, so wie der Entschlüssler sie braucht
 function format(d,stsd){
  const e=stsd.a+8,n=art(d,e+4),teil={a:e+86,e:e+d.getUint32(e)},hex=(x,l=2)=>x.toString(16).padStart(l,'0'),b=kind(d,teil,/^avc/.test(n)?'avcC':'hvcC');
  if(!b||!/^(avc[13]|hvc1|hev1)$/.test(n))return null;
  const u=i=>d.getUint8(b.a+i);let codec;
  if(/^avc/.test(n))codec=n+'.'+hex(u(1))+hex(u(2))+hex(u(3));
  else{
   let v=d.getUint32(b.a+2),r=0;for(let i=0;i<32;i++){r=(r<<1|v&1)>>>0;v>>>=1}
   const c=[6,7,8,9,10,11].map(u);while(c.length&&!c.at(-1))c.pop();
   codec=n+'.'+['','A','B','C'][u(1)>>6]+(u(1)&31)+'.'+r.toString(16)+'.'+(u(1)&32?'H':'L')+u(12)+c.map(x=>'.'+x.toString(16)).join('');
  }
  return{codec,codedWidth:d.getUint16(e+32),codedHeight:d.getUint16(e+34),description:new Uint8Array(d.buffer.slice(b.a,b.e))};
 }
 // Wo die Einzelbilder stehen. stelle(s) nennt das letzte ganze Bild vor der Sekunde s
 function plan(d,stbl,takt){
  const z=n=>{const b=kind(d,stbl,n);return b&&{o:b.a+(n==='stsz'?12:8),l:d.getUint32(b.a+(n==='stsz'?8:4)),b}},stts=z('stts'),stss=z('stss'),stsc=z('stsc'),stsz=z('stsz'),stco=z('stco'),co64=z('co64'),orte=stco||co64;
  if(!stts||!stsc||!stsz?.l||!orte?.l||!stsc.l)return null;
  const fest=d.getUint32(stsz.b.a+4),gross=i=>fest||d.getUint32(stsz.o+i*4),ort=i=>stco?d.getUint32(orte.o+i*4):Number(d.getBigUint64(orte.o+i*8));
  return s=>{
   let i=0,rest=s*takt;for(let k=0;k<stts.l;k++){const n=d.getUint32(stts.o+k*8),x=d.getUint32(stts.o+k*8+4);if(rest<n*x){i+=Math.floor(rest/x);break}rest-=n*x;i+=n}
   i=Math.min(i,stsz.l-1);
   if(stss){let g=0;for(let k=0;k<stss.l;k++){const n=d.getUint32(stss.o+k*4)-1;if(n>i)break;g=n}i=g}
   let vor=0;
   for(let k=0;k<stsc.l;k++){
    const von=d.getUint32(stsc.o+k*12)-1,je=d.getUint32(stsc.o+k*12+4),bis=k+1<stsc.l?d.getUint32(stsc.o+k*12+12)-1:orte.l;if(!je)return null;
    if(i<vor+(bis-von)*je){const c=von+Math.floor((i-vor)/je),erst=vor+(c-von)*je;let o=ort(c);for(let j=erst;j<i;j++)o+=gross(j);return{i,o,g:gross(i)}}
    vor+=(bis-von)*je;
   }
   return null;
  };
 }
 function entschluesseln(form,daten,male){
  return new Promise((ok,nein)=>{
   let fertig=false,x=null;const ende=(f,w)=>{if(fertig)return;fertig=true;clearTimeout(t);try{x?.close()}catch(_){}f(w)},t=setTimeout(()=>ende(nein,new Error('dauert zu lange')),9000);
   try{
    x=new VideoDecoder({output:b=>{let r=null,e=null;try{r=male(b)}catch(y){e=y}b.close();e?ende(nein,e):ende(ok,r)},error:e=>ende(nein,e)});
    x.configure({...form,optimizeForLatency:true});x.decode(new EncodedVideoChunk({type:'key',timestamp:0,data:daten}));
    x.flush().then(()=>ende(nein,new Error('kein Bild')),e=>ende(nein,e));
   }catch(e){ende(nein,e)}
  });
 }
 return async function(f,male){
  const r={dauer:0,bild:''},d=await verzeichnis(f);if(!d)return r;
  const moov=kind(d,{a:0,e:d.byteLength},'moov'),lang=b=>{const n=d.getUint8(b.a);return n?[d.getUint32(b.a+20),Number(d.getBigUint64(b.a+24))]:[d.getUint32(b.a+12),d.getUint32(b.a+16)]};
  const mvhd=kind(d,moov,'mvhd');if(mvhd){const[t,l]=lang(mvhd);r.dauer=t?l/t:0}
  let spur=null;for(const k of moov?kinder(d,moov.a,moov.e):[])if(k.n==='trak'){const h=kind(d,k,'mdia','hdlr');if(h&&art(d,h.a+8)==='vide'){spur=k;break}}
  if(!spur||typeof VideoDecoder==='undefined')return r;
  const stbl=kind(d,spur,'mdia','minf','stbl'),mdhd=kind(d,spur,'mdia','mdhd'),stsd=kind(d,stbl,'stsd');if(!stbl||!mdhd||!stsd)return r;
  const form=format(d,stsd),[takt,l]=lang(mdhd),wo=form&&plan(d,stbl,takt);if(!wo)return r;
  if(!(await VideoDecoder.isConfigSupported(form).catch(()=>null))?.supported)return r;
  // Schwarze und sehr dunkle Bilder überspringen, sonst das hellste nehmen
  let best=null,war=-1;const dauer=r.dauer||l/takt;
  for(const s of[.12,.2,.3,.45,.6]){
   const p=wo(dauer*s);if(!p||p.i===war||p.g>2e7||p.o+p.g>f.size)continue;war=p.i;
   const b=await entschluesseln(form,await f.slice(p.o,p.o+p.g).arrayBuffer(),male);
   if(b&&(!best||b.hell>best.hell))best=b;if(best?.hell>28)break;
  }
  r.bild=best&&best.hell>3?best.url:'';return r;
 };
})();
