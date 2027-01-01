// EPUB lesen: Das ist ein ZIP mit Webseiten darin. Gelesen wird stückweise, darum geht es auch direkt aus der Dropbox, ohne das ganze Buch zu laden.
// datei braucht nur size und slice().arrayBuffer(), also eine echte Datei oder Wolke.fern(…)
const Epub=(()=>{
 const fehler=(name,text)=>Object.assign(new Error(text),{name});
 const text=b=>{const u=new Uint8Array(b),kopf=String.fromCharCode(...u.subarray(0,120)),m=/encoding=["']([\w-]+)["']/.exec(kopf);if(u[0]===255&&u[1]===254||u[0]===254&&u[1]===255)return new TextDecoder(u[0]===255?'utf-16le':'utf-16be').decode(u);try{return new TextDecoder(m?m[1]:'utf-8').decode(u)}catch(_){return new TextDecoder().decode(u)}};
 async function packAus(b){return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}
 async function zip(datei){
  const n=datei.size,ab=Math.max(0,n-65600);let t=new Uint8Array(await datei.slice(ab,n).arrayBuffer()),i=t.length-22;
  const u16=(a,i)=>a[i]|a[i+1]<<8,u32=(a,i)=>(a[i]|a[i+1]<<8|a[i+2]<<16|a[i+3]<<24)>>>0;
  while(i>=0&&u32(t,i)!==0x06054b50)i--;if(i<0)throw fehler('Kaputt','Das ist kein lesbares EPUB.');
  const gr=u32(t,i+12),wo=u32(t,i+16);let v=wo>=ab?t.subarray(wo-ab,wo-ab+gr):new Uint8Array(await datei.slice(wo,wo+gr).arrayBuffer());
  const l=new Map,ebene=new Map;
  for(let p=0;p+46<=v.length&&u32(v,p)===0x02014b50;){
   const nl=u16(v,p+28),xl=u16(v,p+30),kl=u16(v,p+32),name=new TextDecoder().decode(v.subarray(p+46,p+46+nl));
   const e={art:u16(v,p+10),c:u32(v,p+20),u:u32(v,p+24),ab:u32(v,p+42),nl};l.set(name,e);ebene.set(name.normalize('NFC').toLowerCase(),e);p+=46+nl+xl+kl;
  }
  const such=name=>l.get(name)||ebene.get(name.normalize('NFC').toLowerCase());
  return{da:name=>!!such(name),groesse:name=>such(name)?.u||0,namen:()=>[...l.keys()],
   async lies(name){
    const e=such(name);if(!e)throw fehler('Fehlt','Im Buch fehlt '+name);
    let b=new Uint8Array(await datei.slice(e.ab,Math.min(n,e.ab+30+e.nl+e.c+600)).arrayBuffer());
    if(u32(b,0)!==0x04034b50)throw fehler('Kaputt','Das EPUB ist beschädigt.');
    const a=30+u16(b,26)+u16(b,28);if(a+e.c>b.length)b=new Uint8Array(await datei.slice(e.ab,e.ab+a+e.c).arrayBuffer());
    b=b.slice(a,a+e.c);return e.art===8?packAus(b):e.art===0?b.buffer:Promise.reject(fehler('Kaputt','Unbekannte Packart im EPUB.'));
   }};
 }
 const ausPfad=s=>{try{return decodeURIComponent(s)}catch(_){return s}};
 // Adresse im Buch: relativ zur Datei von, ohne #Anker
 function pfad(von,zu){const t=von.split('/').slice(0,-1);for(const x of ausPfad(zu.split('#')[0].split('?')[0]).split('/')){if(x==='..')t.pop();else if(x!=='.'&&x!=='')t.push(x)}return t.join('/')}
 function xml(s){
  let d=new DOMParser().parseFromString(s,'application/xml');
  if(d.getElementsByTagName('parsererror').length)d=new DOMParser().parseFromString(s.replace(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/gi,'&amp;'),'application/xml');
  return d;
 }
 // Kapitelseite: meist sauberes XHTML, sonst so, wie ein Browser kaputtes HTML liest
 function seite(s){const d=new DOMParser().parseFromString(s.replace(/&nbsp;/g,'&#160;'),'application/xhtml+xml');return d.getElementsByTagName('parsererror').length||!d.getElementsByTagName('body').length?new DOMParser().parseFromString(s,'text/html'):d}
 const alle=(d,n)=>[...d.getElementsByTagNameNS('*',n)],inhalt=e=>(e?.textContent||'').replace(/\s+/g,' ').trim();
 async function oeffne(datei){
  const z=await zip(datei);
  if(z.da('META-INF/rights.xml')||z.da('META-INF/encryption.xml')&&/(xmlenc#aes|adept|lcp)/i.test(text(await z.lies('META-INF/encryption.xml'))))throw fehler('Schutz','Dieses Buch hat einen Kopierschutz, das kann die App nicht öffnen.');
  const opf=alle(xml(text(await z.lies('META-INF/container.xml'))),'rootfile')[0]?.getAttribute('full-path');if(!opf)throw fehler('Kaputt','Das EPUB hat kein Inhaltsverzeichnis.');
  const d=xml(text(await z.lies(opf))),teile=new Map;
  for(const i of alle(d,'item')){const h=i.getAttribute('href');if(h)teile.set(i.getAttribute('id'),{href:pfad(opf,h),typ:i.getAttribute('media-type')||'',art:(i.getAttribute('properties')||'').split(/\s+/),id:i.getAttribute('id')})}
  const spine=alle(d,'itemref').map(r=>teile.get(r.getAttribute('idref'))).filter(t=>t&&z.da(t.href)).map(t=>({href:t.href,gr:Math.max(1,z.groesse(t.href))}));
  if(!spine.length)throw fehler('Kaputt','In dem EPUB ist kein Text.');
  const metas=alle(d,'meta'),meta=n=>metas.find(m=>m.getAttribute('name')===n)?.getAttribute('content')||'',zu=(id,p)=>inhalt(metas.find(m=>m.getAttribute('refines')==='#'+id&&m.getAttribute('property')===p));
  return{z,d,opf,spine,teile,
   angaben(){
    const t=alle(d,'title').filter(e=>e.namespaceURI!=='http://www.w3.org/1999/xhtml'),haupt=t.find(e=>zu(e.id,'title-type')==='main')||t[0];
    const c=alle(d,'creator').filter(e=>{const r=zu(e.id,'role')||e.getAttributeNS('http://www.idpf.org/2007/opf','role')||e.getAttribute('opf:role')||'aut';return r==='aut'});
    // „Galbraith, Robert“ umdrehen. Mehrere in einem Feld trennt Calibre mit „&“
    const namen=(c.length?c:alle(d,'creator')).flatMap(e=>inhalt(e).split(/\s*[&;]\s*/)).filter(Boolean).map(n=>/^[^,]+,[^,]+$/.test(n)?n.split(',').reverse().map(x=>x.trim()).join(' '):n);
    const s=metas.find(m=>m.getAttribute('property')==='belongs-to-collection'&&zu(m.id,'collection-type')!=='set');
    const nr=parseFloat(meta('calibre:series_index')||(s?zu(s.id,'group-position'):''));
    const b=alle(d,'description')[0],kl=b?inhalt(new DOMParser().parseFromString(b.textContent.replace(/<(br|\/p|\/div)[^>]*>/gi,' $&'),'text/html').body).slice(0,1600):'';
    return{titel:inhalt(haupt),autor:[...new Set(namen)].slice(0,3).join(', '),reihe:meta('calibre:series')||inhalt(s),nr:Number.isFinite(nr)?nr:0,sprache:inhalt(alle(d,'language')[0]).slice(0,12),faecher:alle(d,'subject').map(inhalt).join(', ').slice(0,600),jahr:(/\d{4}/.exec(inhalt(alle(d,'date')[0]))||[''])[0],klappe:kl,zeichen:Math.round(spine.reduce((a,x)=>a+x.gr,0)*.86)};
   },
   async bild(){
    const l=[...teile.values()],b=l.filter(t=>/^image\//.test(t.typ)&&!/svg/.test(t.typ)),x=b.find(t=>t.art.includes('cover-image'))||b.find(t=>t.id===meta('cover')||t.href===pfad(opf,meta('cover')||'-'))||b.find(t=>/cover|titelbild/i.test(t.id+' '+t.href));
    if(x&&z.da(x.href))return new Blob([await z.lies(x.href)],{type:x.typ});
    // Sonst das erste Bild auf der ersten Seite
    const s=seite(text(await z.lies(spine[0].href))),i=alle(s,'img')[0]?.getAttribute('src')||alle(s,'image').map(e=>e.getAttributeNS('http://www.w3.org/1999/xlink','href')||e.getAttribute('href'))[0];
    if(i&&z.da(pfad(spine[0].href,i)))return new Blob([await z.lies(pfad(spine[0].href,i))]);return null;
   },
   // Inhalt: t Titel, k Seite im Buch (spine), a Anker, e Ebene
   async inhalt(){
    const wo=new Map(spine.map((s,i)=>[s.href,i])),l=[],dazu=(t,von,ziel,e)=>{const k=wo.get(pfad(von,ziel));if(t&&k!==undefined)l.push({t,k,a:ausPfad(ziel.split('#')[1]||''),e})};
    try{
     const nav=[...teile.values()].find(t=>t.art.includes('nav')&&z.da(t.href));
     if(nav){const s=seite(text(await z.lies(nav.href))),n=alle(s,'nav').find(n=>/toc/.test(n.getAttributeNS('http://www.idpf.org/2007/ops','type')||n.getAttribute('epub:type')||n.getAttribute('role')||''))||alle(s,'nav')[0];
      const geh=(ol,e)=>{for(const li of ol?.children||[]){const a=[...li.children].find(c=>/^a$/i.test(c.localName));if(a)dazu(inhalt(a),nav.href,a.getAttribute('href')||'',e);geh([...li.children].find(c=>/^ol$/i.test(c.localName)),e+1)}};geh(n&&alle(n,'ol')[0],0)}
     if(!l.length){const ncx=[...teile.values()].find(t=>/ncx/.test(t.typ)||/\.ncx$/i.test(t.href));if(ncx&&z.da(ncx.href)){const s=xml(text(await z.lies(ncx.href)));
      const geh=(p,e)=>{for(const n of p?.children||[])if(n.localName==='navPoint'){const k=[...n.children];dazu(inhalt(k.find(c=>c.localName==='navLabel')),ncx.href,k.find(c=>c.localName==='content')?.getAttribute('src')||'',e);geh(n,e+1)}};geh(alle(s,'navMap')[0],0)}}
    }catch(x){console.warn('Inhalt',x.message)}
    return l;
   },
   text:async href=>text(await z.lies(href)),roh:href=>z.lies(href),typ:href=>[...teile.values()].find(t=>t.href===href)?.typ||'',da:href=>z.da(href)};
 }
 return{oeffne,seite,pfad,fehler};
})();
