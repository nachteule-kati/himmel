// Welche Jahreszeit die App zeigt: nach dem Kalender oder so, wie es unten in der Liste gewählt ist
// Halloween gilt am 31. Oktober und noch die Nacht danach bis 5 Uhr
const istHalloween=()=>{const d=new Date(Date.now()-5*36e5);return d.getMonth()===9&&d.getDate()===31};
const jahreszeitHeute=()=>istHalloween()?'halloween':['winter','winter','fruehling','fruehling','fruehling','sommer','sommer','sommer','herbst','herbst','herbst','winter'][new Date().getMonth()];
const jahreszeitWahl=()=>{try{return localStorage.getItem('kino_jahreszeit')||(localStorage.getItem('kino_schnee')==='aus'?'aus':'auto')}catch(_){return'auto'}};
const jahreszeitGewaehlt=()=>!/^(auto|aus)$/.test(jahreszeitWahl());
const jahreszeit=()=>{const w=jahreszeitWahl();return w==='auto'?jahreszeitHeute():w};
const jahreszeitMerken=w=>{try{localStorage.setItem('kino_jahreszeit',w)}catch(_){}dispatchEvent(new Event('jahreszeit'))};
// Eine leise Zeile unter dem Namen, passend zur Uhrzeit. Bei jedem Öffnen eine andere.
{
// „, Kati“ steht hier als Platzhalter: Jeder wird mit seinem eigenen Namen begrüßt, ohne Namen fällt die Anrede weg
const name=()=>{try{return JSON.parse(localStorage.getItem('kino_name'))||''}catch(_){return''}};
const mitName=s=>s.replace(', Kati',()=>name()?', '+name():'');
const NACHT=['Hallo, Nachteule','Noch wach, Kati?','Nur noch ein Stück, oder?','Der Mond ist auch noch wach','Psst, alle anderen schlafen','Einschlaf-Timer nicht vergessen','Na, wieder eine lange Nacht?','Die besten Stunden sind die späten'];
const ZEIT=[
 [5,NACHT],
 [9,['Guten Morgen, Kati','Schon wach oder noch wach?','So früh, Nachteule?','Langsam wach werden, mit Musik','Der Mond hat jetzt Feierabend']],
 [12,['Guten Morgen, Kati','Womit fangen wir an?','Musik zum Wachwerden?','Schön, dass du da bist']],
 [17,['Hallo, Kati','Kleine Pause?','Was läuft heute?','Ein bisschen Musik nebenbei?','Kopfhörer auf, Welt aus']],
 [21,['Guten Abend, Kati','Feierabend?','Was hören wir heute?','Kopfhörer auf, Welt aus','Mach es dir gemütlich']],
 [23,['Das Nachtkino hat geöffnet','Licht aus, Mond an','Guten Abend, Kati','Jetzt beginnt deine Zeit','Noch ein Stück vor dem Schlafen?']],
 [24,NACHT]];
const JAHR={
 winter:['Decke, Tee und Musik?','Drinnen ist es am schönsten','Eingekuschelt hört es sich besser','Lass es ruhig schneien'],
 fruehling:['Es blüht im Nachtkino','Frühlingsluft und Musik?','Kirschblüten für die Nachteule','Lass dir etwas ins Haar wehen'],
 sommer:['Fenster auf, Musik an','Laue Nacht, leise Musik','Die Glühwürmchen sind schon da','Heute Sternschnuppen zählen?'],
 herbst:['Zeit für etwas Schauriges?','Es wird wieder früher dunkel','Blätter fallen, Musik läuft','Warme Socken und Musik?'],
 halloween:['Heute wird es schaurig, Kati','Süßes oder Saures?','Hast du das auch gehört?','Die Spinne wohnt jetzt hier','Huhu, Nachteule']};
const TAGE={'12-24':'Frohe Weihnachten, Kati','12-25':'Frohe Weihnachten, Kati','12-26':'Frohe Weihnachten, Kati','12-31':'Guten Rutsch, Kati','1-1':'Frohes neues Jahr, Kati'};
const p=document.getElementById('gruss');let wann=0;
function neu(){
 const d=new Date(),h=d.getHours(),m=d.getMonth(),tag=TAGE[(m+1)+'-'+d.getDate()];wann=Date.now();
 let l=ZEIT.find(([bis])=>h<bis)[1];const j=JAHR[jahreszeit()];if(j&&(h>=9||jahreszeitGewaehlt()||istHalloween()))l=jahreszeit()==='halloween'?j:[...l,...j.slice(0,h>=17||h<5?4:2)];
 let alt='';try{alt=localStorage.getItem('kino_gruss')||''}catch(_){}
 l=l.filter(s=>s!==alt);const s=tag&&Math.random()<.6?tag:l[Math.floor(Math.random()*l.length)];
 p.textContent=mitName(s);try{localStorage.setItem('kino_gruss',s)}catch(_){}
}
neu();
// Nach dem Umschalten gleich ein Spruch zur neuen Jahreszeit
addEventListener('jahreszeit',()=>{const j=JAHR[jahreszeit()];if(j)p.textContent=mitName(j[Math.floor(Math.random()*j.length)])});
// Neuer Name: gleich damit begrüßen
addEventListener('name',()=>{const n=name(),h=new Date().getHours();if(n)p.textContent=(h<5||h>=21?'Hallo':h<12?'Guten Morgen':h<17?'Hallo':'Guten Abend')+', '+n;else neu()});
// Wer nach einer Weile zurückkommt, bekommt einen neuen Spruch
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-wann>12e5)neu()});
}
