// Liest Kapitel, Titel und Autor aus Audiodateien. Es werden nur die nötigen Stellen gelesen, nie die ganze Datei.
// M4B/M4A/MP4: Kapitelspur (Textspur, auf die tref/chap zeigt) oder die Nero-Liste udta/chpl. MP3: ID3v2-Rahmen CHAP.
const Kapitel=(()=>{
 const lies=async(f,a,l)=>new DataView(await f.slice(a,a+l).arrayBuffer());
 const wort=(d,p)=>String.fromCharCode(d.getUint8(p),d.getUint8(p+1),d.getUint8(p+2),d.getUint8(p+3));
 const u64=(d,p)=>d.getUint32(p)*4294967296+d.getUint32(p+4);
 const utf8=b=>new TextDecoder().decode(b);
 // Alle Kästen zwischen p und e: {n: Name, a: Anfang des Inhalts, e: Ende}
 async function kaesten(f,p,e){
  const l=[];
  while(p+8<=e){
   const d=await lies(f,p,16);if(d.byteLength<8)break;
   let g=d.getUint32(0),k=8;if(g===1&&d.byteLength===16){g=u64(d,8);k=16}else if(!g)g=e-p;
   if(g<k)break;
   l.push({n:wort(d,4),a:p+k,e:Math.min(e,p+g)});p+=g;
  }
  return l;
 }
 async function hin(f,box,...weg){for(const n of weg){box=box&&(await kaesten(f,box.a,box.e)).find(b=>b.n===n)}return box}
 const inhalt=(f,b)=>lies(f,b.a,b.e-b.a);
 async function textspur(f,trak){
  const mdhd=await hin(f,trak,'mdia','mdhd'),stbl=await hin(f,trak,'mdia','minf','stbl');if(!mdhd||!stbl)return[];
  const h=await inhalt(f,mdhd),takt=h.getUint32(h.getUint8(0)?20:12),t={};
  for(const b of await kaesten(f,stbl.a,stbl.e))if(['stts','stsz','stsc','stco','co64'].includes(b.n)){if(b.e-b.a>4e6)return[];t[b.n]=await inhalt(f,b)}
  const orte=t.stco||t.co64;if(!t.stts||!t.stsz||!t.stsc||!orte||!takt)return[];
  const n=t.stsz.getUint32(8),fest=t.stsz.getUint32(4);if(n>20000)return[];
  const gr=i=>fest||t.stsz.getUint32(12+i*4),zeiten=[];let z=0;
  for(let i=0;i<t.stts.getUint32(4);i++)for(let j=t.stts.getUint32(8+i*8);j--&&zeiten.length<n;){zeiten.push(z/takt);z+=t.stts.getUint32(12+i*8)}
  const lage=[],gruppen=t.stsc.getUint32(4);let g=0;
  for(let c=0;c<orte.getUint32(4)&&lage.length<n;c++){
   while(g+1<gruppen&&t.stsc.getUint32(8+(g+1)*12)<=c+1)g++;
   let o=t.co64?u64(orte,8+c*8):orte.getUint32(8+c*4);
   for(let j=t.stsc.getUint32(12+g*12);j--&&lage.length<n;){lage.push(o);o+=gr(lage.length-1)}
  }
  const aus=[];
  for(let i=0;i<Math.min(lage.length,zeiten.length);i++){
   const d=await lies(f,lage[i],Math.min(gr(i),2048));let s='';
   if(d.byteLength>2){
    const b=new Uint8Array(d.buffer,2,Math.min(d.getUint16(0),d.byteLength-2));
    s=b[0]===254&&b[1]===255?new TextDecoder('utf-16be').decode(b):b[0]===255&&b[1]===254?new TextDecoder('utf-16le').decode(b):utf8(b);
   }
   aus.push({t:zeiten[i],n:s});
  }
  return aus;
 }
 function nero(d){
  const aus=[];let p=d.getUint8(0)?8:4;const n=d.getUint8(p++);
  for(let i=0;i<n&&p+9<=d.byteLength;i++){const l=d.getUint8(p+8);aus.push({t:u64(d,p)/1e7,n:utf8(new Uint8Array(d.buffer,p+9,Math.min(l,d.byteLength-p-9)))});p+=9+l}
  return aus;
 }
 // knapp: nur Titel, Autor, Genre und Dauer, ohne Kapitel. So reichen bei Dateien in der Dropbox wenige kurze Abrufe
 async function ausMp4(f,knapp){
  const r={kapitel:[],titel:'',autor:'',album:'',nr:0,buch:false},moov=(await kaesten(f,0,f.size)).find(b=>b.n==='moov');if(!moov)return r;
  const teile=await kaesten(f,moov.a,moov.e),spuren=new Map,ziele=[];
  if(knapp){const b=teile.find(b=>b.n==='mvhd'),d=b&&await inhalt(f,b),v=d?.getUint8(0),takt=d?.getUint32(v?20:12);if(takt)r.dauer=(v?u64(d,24):d.getUint32(16))/takt}
  for(const t of knapp?[]:teile.filter(b=>b.n==='trak')){
   const kopf=await hin(f,t,'tkhd');if(kopf){const d=await inhalt(f,kopf);spuren.set(d.getUint32(d.getUint8(0)?20:12),t)}
   const c=await hin(f,t,'tref','chap');if(c){const d=await inhalt(f,c);for(let i=0;i+4<=d.byteLength;i+=4)ziele.push(d.getUint32(i))}
  }
  // Eine Kapitelspur kann auch Bilder enthalten, deshalb nur Textspuren nehmen
  for(const z of ziele){
   const t=spuren.get(z),art=t&&await hin(f,t,'mdia','hdlr');
   if(art&&/text|sbtl/.test(wort(await inhalt(f,art),8))){const k=await textspur(f,t);if(k.length>r.kapitel.length)r.kapitel=k}
  }
  const udta=teile.find(b=>b.n==='udta'),chpl=!knapp&&udta&&await hin(f,udta,'chpl');
  if(chpl){const k=nero(await inhalt(f,chpl));if(k.length>r.kapitel.length)r.kapitel=k}
  const meta=udta&&await hin(f,udta,'meta');
  if(meta){
   const ilst=await hin(f,{a:meta.a+(wort(await lies(f,meta.a,12),4)==='hdlr'?0:4),e:meta.e},'ilst'),wert={};
   if(ilst)for(const b of await kaesten(f,ilst.a,ilst.e))if(['\xa9nam','\xa9alb','\xa9ART','aART','\xa9gen','stik','trkn','disk'].includes(b.n)){
    const d=await inhalt(f,b);if(d.byteLength>16)wert[b.n]=new Uint8Array(d.buffer,16);
   }
   const s=n=>wert[n]?utf8(wert[n]).trim():'';
   const z=n=>wert[n]?.length>3?wert[n][2]<<8|wert[n][3]:0;r.album=s('\xa9alb');r.nr=z('trkn')&&z('disk')*10000+z('trkn');
   r.titel=s('\xa9nam')||s('\xa9alb');r.autor=s('\xa9ART')||s('aART');
   r.genre=s('\xa9gen');r.buch=wert.stik?.at(-1)===2||/h(ö|oe)rb(u|ü|ue)ch|audio ?book/i.test(s('\xa9gen'));
  }
  return r;
 }
 async function ausMp3(f){
  const r={kapitel:[],titel:'',autor:'',album:'',nr:0,buch:false},kopf=new Uint8Array(await f.slice(0,10).arrayBuffer()),sieben=(b,i)=>b[i]<<21|b[i+1]<<14|b[i+2]<<7|b[i+3];
  const fass=kopf[3],gr=sieben(kopf,6);if(fass<2||gr>3e7)return r;
  const ent=x=>{const o=new Uint8Array(x.length);let n=0;for(let i=0;i<x.length;i++){o[n++]=x[i];if(x[i]===255&&x[i+1]===0)i++}return o.slice(0,n)};
  let b=new Uint8Array(await f.slice(10,10+gr).arrayBuffer());if(kopf[5]&128&&fass<4)b=ent(b);
  const zahl=(b,i)=>(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0;
  const rahmen=function*(b,p){
   const h=fass===2?6:10;
   while(p+h<b.length&&b[p]){
    const n=String.fromCharCode(...b.slice(p,p+(fass===2?3:4))),l=fass===2?b[p+3]<<16|b[p+4]<<8|b[p+5]:fass===4?sieben(b,p+4):zahl(b,p+4);
    if(l<1||p+h+l>b.length)return;
    let d=b.subarray(p+h,p+h+l);if(fass===4){if(b[p+9]&1)d=d.subarray(4);if(b[p+9]&2)d=ent(d)}
    yield[n,d];p+=h+l;
   }
  };
  const text=d=>new TextDecoder(['windows-1252','utf-16','utf-16be','utf-8'][d[0]]||'utf-8').decode(d.subarray(1)).split('\0')[0].trim();
  const wert={};
  for(const[n,d]of rahmen(b,kopf[5]&64&&fass>2?(fass===4?sieben(b,0):zahl(b,0)+4):0)){
   if(n==='CHAP'){
    let i=0;while(i<d.length&&d[i])i++;i++;const k={t:zahl(d,i)/1000,n:''};
    for(const[u,x]of rahmen(d,i+16))if(u==='TIT2')k.n=text(x);
    r.kapitel.push(k);
   }else if(/^(TIT2|TT2|TPE1|TP1|TCON|TCO|TALB|TAL|TRCK|TRK|TPOS|TPA)$/.test(n))wert[n]=text(d);
  }
  const z=x=>parseInt(x)||0,t=z(wert.TRCK||wert.TRK);r.album=wert.TALB||wert.TAL||'';r.nr=t&&z(wert.TPOS||wert.TPA)*10000+t;
  r.titel=wert.TIT2||wert.TT2||'';r.autor=wert.TPE1||wert.TP1||'';r.genre=wert.TCON||wert.TCO||'';r.buch=/h(ö|oe)rb(u|ü|ue)ch|audio ?book/i.test(wert.TCON||wert.TCO||'');
  return r;
 }
 // Ergebnis: Kapitel nach Zeit geordnet, das erste beginnt immer bei 0. Weniger als zwei zählen nicht.
 return async function(f,dauer,knapp){
  const k=new TextDecoder('latin1').decode(await f.slice(0,8).arrayBuffer());
  const r=k.startsWith('ID3')?await ausMp3(f):k.slice(4)==='ftyp'?await ausMp4(f,knapp):{kapitel:[],titel:'',autor:'',album:'',nr:0,buch:false};
  let l=r.kapitel.filter(x=>x.t>=0&&(!dauer||x.t<dauer-.5)).sort((a,b)=>a.t-b.t);
  l=l.filter((x,i)=>!(i+1<l.length&&l[i+1].t-x.t<.05));
  if(l.length>1&&!l[0].n.trim()&&l[1].n.trim())l.shift();
  r.kapitel=l.length<2?[]:l.map((x,i)=>{const n=x.n.replace(/\0/g,'').trim();return{t:i?Math.round(x.t*1000)/1000:0,n:!n||/^\d+$/.test(n)?'Kapitel '+(+n||i+1):n}});
  return r;
 };
})();
