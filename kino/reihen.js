// Reihe, Teil und Genres erraten: aus dem Dateinamen, die Genres auch aus dem Genre-Feld der Datei. Mehrere Genres stehen mit „, “ getrennt in g. Was Kati im Menü ändert, geht immer vor (kino.js, einteilung).
const Reihen=(()=>{
 const GENRES=['Fantasy','Historische Romane','Horror','Krimi','Romance','Sachbuch','Science-Fiction','Thriller'];
 // Bekannte Reihen in Hörreihenfolge. Gibt es ein Buch deutsch und englisch, sind es zwei Reihen. „|“ trennt andere Titel desselben Teils
 const WISSEN=[
  ['Cormoran Strike (Deutsch)','Krimi','Der Ruf des Kuckucks','Der Seidenspinner','Die Ernte des Bösen','Weißer Tod','Böses Blut','Das tiefschwarze Herz','Das strömende Grab','Der Tote mit dem Silberzeichen'],
  ['Cormoran Strike (Englisch)','Krimi',"The Cuckoo's Calling",'The Silkworm','Career of Evil','Lethal White','Troubled Blood','The Ink Black Heart','The Running Grave','The Hallmarked Man'],
  ['Harry Potter (Englisch)','Fantasy',"Harry Potter and the Philosopher's Stone|Harry Potter and the Sorcerer's Stone",'Harry Potter and the Chamber of Secrets','Harry Potter and the Prisoner of Azkaban','Harry Potter and the Goblet of Fire','Harry Potter and the Order of the Phoenix','Harry Potter and the Half-Blood Prince','Harry Potter and the Deathly Hallows'],
  ['Harry Potter (Deutsch)','Fantasy','Harry Potter und der Stein der Weisen','Harry Potter und die Kammer des Schreckens','Harry Potter und der Gefangene von Askaban','Harry Potter und der Feuerkelch','Harry Potter und der Orden des Phönix','Harry Potter und der Halbblutprinz','Harry Potter und die Heiligtümer des Todes'],
  ['The Farseer Trilogy','Fantasy',"Assassin's Apprentice",'Royal Assassin',"Assassin's Quest"],
  ['The Liveship Traders','Fantasy','Ship of Magic','The Mad Ship|Mad Ship','Ship of Destiny'],
  ['The Tawny Man','Fantasy',"Fool's Errand",'The Golden Fool|Golden Fool',"Fool's Fate"],
  ['Fitz and the Fool','Fantasy',"Fool's Assassin","Fool's Quest","Assassin's Fate"],
  ['Mistborn','Fantasy','Mistborn|The Final Empire|Mistborn: The Final Empire','The Well of Ascension','The Hero of Ages','The Alloy of Law','Shadows of Self','The Bands of Mourning','The Lost Metal'],
  ['The Stormlight Archive','Fantasy','The Way of Kings','Words of Radiance','Oathbringer','Rhythm of War','Wind and Truth'],
  ['The Others','Fantasy','Written in Red','Murder of Crows','Vision in Silver','Marked in Flesh','Etched in Bone'],
  ['Fever','Fantasy','Darkfever','Bloodfever','Faefever','Dreamfever','Shadowfever','Iced','Burned','Feverborn','Feversong','High Voltage','Kingdom of Shadow and Light'],
  ['Licanius','Fantasy','The Shadow of What Was Lost','An Echo of Things to Come','The Light of All That Falls'],
  ['Outlander','Romance, Historische Romane','Outlander','Dragonfly in Amber','Voyager','Drums of Autumn','The Fiery Cross','A Breath of Snow and Ashes','An Echo in the Bone',"Written in My Own Heart's Blood",'Go Tell the Bees That I Am Gone'],
  ['A Court of Thorns and Roses','Fantasy, Romance','A Court of Thorns and Roses','A Court of Mist and Fury','A Court of Wings and Ruin','A Court of Frost and Starlight','A Court of Silver Flames'],
  ['Throne of Glass','Fantasy','Throne of Glass','Crown of Midnight','Heir of Fire','Queen of Shadows','Empire of Storms','Tower of Dawn','Kingdom of Ash'],
  ['The Folk of the Air','Fantasy','The Cruel Prince','The Wicked King','The Queen of Nothing'],
  ['The Dresden Files','Fantasy','Storm Front','Fool Moon'],
  ['Night Huntress','Fantasy, Romance','Halfway to the Grave','One Foot in the Grave',"At Grave's End",'Destined for an Early Grave','This Side of the Grave','One Grave at a Time','Up from the Grave'],
  ['The Mortal Instruments','Fantasy','City of Bones','City of Ashes','City of Glass','City of Fallen Angels','City of Lost Souls','City of Heavenly Fire'],
  ['Der Herr der Ringe','Fantasy','Die Gefährten','Die zwei Türme','Die Rückkehr des Königs'],
  ['Das Lied von Eis und Feuer','Fantasy',...Array.from({length:10},(_,i)=>`Game of Thrones - Das Lied von Eis und Feuer ${i+1}`)],
  ['Hannibal Lecter','Krimi, Thriller','Red Dragon','The Silence of the Lambs','Hannibal'],
  ['Grant County','Krimi, Thriller','Blindsighted','Kisscut','A Faint Cold Fear','Indelible','Faithless'],
  ['Magic Cleaning','Sachbuch','Wie richtiges Aufräumen Ihr Leben verändert','Magic Cleaning'],
  ['Vergissmeinnicht','Fantasy','Was man bei Licht nicht sehen kann'],
  ['Wild','Romance','The Simple Wild','Wild at Heart']
 ];
 const EINZELN={Fantasy:['Fairy Tale','The Hobbit','Warbreaker','The Invisible Life of Addie LaRue'],Horror:['It','The Shining','The Stand'],'Science-Fiction':['Project Hail Mary'],Romance:['Dating You ∕ Hating You','From Lukov with Love','Marriage for One',"Here's Looking at You",'The Flatshare','The Bookish Life of Nina Hill','The Claiming of Sleeping Beauty'],'Krimi, Thriller':['The Kill'],Sachbuch:['Angela Merkel ist Hitlers Tochter','Eselsweisheit',"Putin's Playbook",'Suspicious Minds','The End of the World Is Just the Beginning','The Singularity Is Near','Transcend','Conspiracy','Escaping the Rabbit Hole','Fettlogik überwinden','The Clash of Civilizations and the Remaking of World Order','The Misinformation Age','Why Darwin Matters']};
 // Nur wenn über das Buch selbst nichts bekannt ist
 const AUTOR={'stephen king':'Horror','robert galbraith':'Krimi','sebastian fitzek':'Krimi','brandon sanderson':'Fantasy','robin hobb':'Fantasy','anne bishop':'Fantasy','karen marie moning':'Fantasy','kerstin gier':'Fantasy','james islington':'Fantasy','j.k. rowling':'Fantasy','andy weir':'Science-Fiction','diana gabaldon':'Romance','k.a. tucker':'Romance','michael shermer':'Sachbuch','alexander benesch':'Sachbuch','sarah j. maas':'Fantasy','holly black':'Fantasy','jim butcher':'Fantasy','jeaniene frost':'Fantasy','cassandra clare':'Fantasy','j.r.r. tolkien':'Fantasy','george r.r. martin':'Fantasy','karin slaughter':'Krimi','thomas harris':'Krimi','mariana zapata':'Romance','christina lauren':'Romance'};
 const eben=s=>String(s||'').normalize('NFC').replace(/[’‘`´]/g,"'").toLowerCase().replace(/\s+/g,' ').trim();
 const TITEL=new Map,NAMEN=new Map,GENRE=new Map;
 for(const[r,g,...t]of WISSEN){NAMEN.set(eben(r),[r,g]);t.forEach((x,i)=>x.split('|').forEach(x=>TITEL.set(eben(x),{r,n:i+1,g})))}
 for(const g in EINZELN)for(const t of EINZELN[g])GENRE.set(eben(t),g);
 // Audible-Downloads heißen „Titel_ Untertitel [Nummer].m4b“
 const roh=s=>String(s||'').normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/\s*\[[\w-]{8,14}\]\s*$/,'').trim();
 const klammer=s=>s.replace(/\s*\([^()]*\)\s*$/,'').trim();
 // Nur der Buchtitel, ohne „(Full-Cast Edition)“, „- Gesprochen von …“ und „, Book 1“
 const blank=s=>klammer(s).replace(/\s*[-.,]?\s*Gesprochen von .*$/i,'').replace(/,\s*(Book|Band|Teil|Buch)\s+\d+$/i,'').trim();
 // Haupttitel ohne Untertitel, für die Anzeige
 const haupt=s=>roh(s).split('_ ')[0].trim();
 const TEIL=/^(.{2,60}?),?\s+(Book|Volume|Vol\.|Band|Teil|Buch|Folge)\s+(\d{1,3}(?:[.,]\d)?)$/i;
 // Unbekannter Titel, aber „Name der Reihe, Book 3“ oder „…, Band 3“ steht im Namen
 function ausName(s){
  for(const x of roh(s).split(/_ |: | - /).reverse()){
   const m=TEIL.exec(klammer(x));if(!m)continue;
   const n=parseFloat(m[3].replace(',','.')),name=m[1].replace(/[\s,–-]+$/,'').trim(),deutsch=/^(band|teil|buch|folge)$/i.test(m[2]);
   const b=NAMEN.get(eben(name+(deutsch?' (Deutsch)':' (Englisch)')))||NAMEN.get(eben(name));
   // Deutsche Ausgabe einer Reihe, die hier sonst englisch ist
   if(b)return{r:deutsch&&!/\(Deutsch\)$/.test(b[0])&&b[0]!=='Vergissmeinnicht'?b[0]+' (Deutsch)':b[0],n,g:b[1]};
   return{r:name,n,g:''};
  }
 }
 // Das Genre-Feld der Datei, bei Audible meist mehrere mit Komma: „Epic Fantasy, Action & Abenteuer, Historische Romane“.
 // Ein Eintrag kann für mehrere Genres stehen („Historische Liebesromane“). 3 zählt als eindeutig, 1 nur als Hinweis
 const H='Historische Romane',ALLEIN=[
  [/science[ -]?fiction (&|und|and) fantasy|sci-?fi (&|und|and) fantasy/,{'Science-Fiction':1,Fantasy:1}],
  [/krimis? (&|und) thriller|(mystery|crime),? (thriller )?(&|und|and) (thriller|suspense)/,{Krimi:1,Thriller:1}],
  [/wahre verbrechen|true crime|partnerschaft|beziehung|relationship|nonfiction|sachb(u|ü)ch/,{Sachbuch:3}],
  [/paranormale? (roman(ze|tik)|liebe)|paranormal romance/,{Fantasy:3,Romance:3}],
  [/romantische (spannung|thriller)|romantic suspense/,{Romance:3,Thriller:1}]
 ],REGELN=[
  [/^historisch$|histori(sche|cal) .*(roman|fiction|fiktion|krimi|mystery|thriller|liebe|romance|fantasy)/,{[H]:3}],
  [/fantasy|zauber|magie|magisch(?!er realismus)|hexe|drache|fabelwesen|elfen|märchen|wizard|witch|dragon|fairy ?tale/,{Fantasy:3}],
  [/science[ -]?fiction|sci-?fi|weltraum|space opera|dystop|cyberpunk|außerirdisch|alien|apokaly/,{'Science-Fiction':3}],
  [/zeitreise|time travel/,{'Science-Fiction':1}],
  [/horror|grusel|okkult|occult/,{Horror:3}],
  [/liebe|romanze|romance|romantisch|romantic|erotik|erotic|new adult/,{Romance:3}],
  [/vampir|werw(o|ö)lf|paranormal|übernatürlich|supernatural|gestaltwandler/,{Fantasy:1}],
  [/thriller|spannung|suspense/,{Thriller:3}],
  [/krimi(?!nolog|nalität)|detektiv|detective|polizei|police|ermittl|serienmörder|serial killer|mystery|noir|whodunit/,{Krimi:3}],
  [/mord|murder|verbrechen|crime|spionage|espionage/,{Krimi:1}]
 ],SACH=/psychologie|psychology|philosoph|politi|soziolog|sozialwissen|gesellschaft|wissenschaft|scien(ce|tific)|natur|physik|biolog|evolution|astronom|mathemat|medizin|medicine|gesund|health|ernährung|nutrition|diät|diet|fitness|sport|ratgeber|selbsthilfe|self[ -]help|persönlich|personal|kommunikation|erfolg|haushalt|ordnung|wohnen|garten|kochen|biogra|memoir|erinnerung|wirtschaft|econom|business|finanz|geld|money|karriere|management|technolog|technik|computer|internet|künstliche intelligenz|religion|spiritu|glaube|bildung|education|sprach|kunst|kultur|musik|journalis|recht|militär|reise|erziehung|eltern|kriminolog|kriminalität|skeptizismus|verschwörung|^(welt|zeit|kultur|kriegs)?geschichte($|[ &])|^history|\bhistory$/;
 // Ergebnis: alle eindeutigen Genres, das stärkste zuerst
 function ausFeld(text){
  const p={},erst={},t=String(text||''),erzaehlt=/belletristik|gegenwartsliteratur|klassiker|\bromane?\b|(^|[^n])fiction/i.test(t.replace(/non-?fiction/gi,''));
  t.replace(/[\0-\x1f]+/g,',').split(/[,;/]/).map(eben).filter(Boolean).forEach((x,i)=>{
   const a=ALLEIN.find(([r])=>r.test(x)),l=a?[a[1]]:REGELN.filter(([r])=>r.test(x)).map(r=>r[1]);
   if(!l.length&&SACH.test(x))l.push({Sachbuch:1});
   for(const g of l)for(const k in g){p[k]=(p[k]||0)+g[k];erst[k]=erst[k]??i}
  });
  const ordne=l=>l.sort((a,b)=>p[b]-p[a]||erst[a]-erst[b]),roman=Object.keys(p).filter(k=>k!=='Sachbuch'),klar=ordne(roman.filter(k=>p[k]>=3));
  if(p.Sachbuch>=3&&!(klar.length&&p[klar[0]]>p.Sachbuch))return['Sachbuch'];
  // Eindeutige Roman-Genres gehen vor: „Psychologie, Thriller, Serienmörder“ ist kein Sachbuch, ein Roman über Politik auch nicht
  if(klar.length)return klar;
  if(p.Sachbuch&&!erzaehlt)return['Sachbuch'];
  return ordne(roman).filter((k,i,l)=>p[k]===p[l[0]]);
 }
 // Serien: „Akte X S01E02 Deep Throat“, auch „S01E01E02“ und mit Punkten statt Leerzeichen
 function folge(name){
  const s=(/\s/.test(name)?name:name.replace(/\./g,' ')).normalize('NFC'),f=/^(.+?)[\s._-]+(?:S|Staffel\s*)0*(\d{1,2})[\s._-]*(?:E|Folge\s*)0*(\d{1,3})(?:[\s-]*E0*(\d{1,3}))?(?![0-9])[\s._-]*(.*)$/i.exec(s);
  if(!f)return null;
  return{r:f[1].trim(),st:+f[2],f:+f[3],fe:Math.max(+f[3],+f[4]||0),t:f[5].replace(/[\s._([-]*\b(2160p|1080p|720p|480p|web-?dl|webrip|web|blu-?ray|bdrip|hdtv|dvdrip|x26[45]|h\.?26[45])\b.*$/i,'').trim()};
 }
 return{GENRES,folge,ausFeld,haupt,klammer:blank,
  raten({titel,namen,autor,genre}){
   const alle=[...namen,titel].filter(Boolean);let f;
   // Hinter dem Haupttitel meint „Mistborn, Book 3“ die Reihe und nicht das Buch „Mistborn“
   const stuecke=alle.flatMap(s=>[roh(s),...roh(s).split(/_ |: | - /)].map((x,i)=>eben(i<2?blank(x):klammer(x))));
   f=stuecke.map(x=>TITEL.get(x)).find(Boolean);
   f=f?{...f}:alle.map(ausName).find(Boolean)||{r:'',n:0,g:''};
   // Harry Potter gibt es mit vielen Sprechern und als Lesung, auf Deutsch sogar zwei (Rufus Beck steht im Titel, Felix von Manteuffel nicht). Jede Fassung ist eine eigene Reihe
   if(/^Harry Potter \(/.test(f.r))f.r=f.r.replace(')',alle.some(s=>/full[- ]cast|voller besetzung/i.test(s))?', Full Cast)':alle.some(s=>/rufus beck/i.test(s))?', Rufus Beck)':', Lesung)');
   f.g=f.g||stuecke.map(x=>GENRE.get(x)).find(Boolean)||'';
// Bekannte Bücher behalten ihr Genre, das Feld der Datei ergänzt weitere. Der Autor zählt nur, wenn sonst nichts da ist
   const feld=ausFeld(genre),fest=f.g?f.g.split(', '):[];
   f.g=(fest.includes('Sachbuch')?fest:fest.length?[...new Set([...fest,...feld.filter(g=>g!=='Sachbuch')])]:feld).join(', ')||String(autor||'').split(/[,;&/]/).map(a=>AUTOR[eben(a)]).find(Boolean)||'';
   return f;
  }};
})();
