// Eine leise Zeile unter dem Namen, passend zur Uhrzeit. Bei jedem Öffnen eine andere.
{
const NACHT=['Hallo, Nachteule','Noch wach, Kati?','Nur noch ein Stück, oder?','Der Mond ist auch noch wach','Psst, alle anderen schlafen','Einschlaf-Timer nicht vergessen','Na, wieder eine lange Nacht?','Die besten Stunden sind die späten'];
const ZEIT=[
 [5,NACHT],
 [9,['Guten Morgen, Kati','Schon wach oder noch wach?','So früh, Nachteule?','Langsam wach werden, mit Musik','Der Mond hat jetzt Feierabend']],
 [12,['Guten Morgen, Kati','Womit fangen wir an?','Musik zum Wachwerden?','Schön, dass du da bist']],
 [17,['Hallo, Kati','Kleine Pause?','Was läuft heute?','Ein bisschen Musik nebenbei?','Kopfhörer auf, Welt aus']],
 [21,['Guten Abend, Kati','Feierabend?','Was hören wir heute?','Kopfhörer auf, Welt aus','Mach es dir gemütlich']],
 [23,['Das Nachtkino hat geöffnet','Licht aus, Mond an','Guten Abend, Kati','Jetzt beginnt deine Zeit','Noch ein Stück vor dem Schlafen?']],
 [24,NACHT]];
const WINTER=['Decke, Tee und Musik?','Drinnen ist es am schönsten','Eingekuschelt hört es sich besser','Lass es ruhig schneien'];
const TAGE={'12-24':'Frohe Weihnachten, Kati','12-25':'Frohe Weihnachten, Kati','12-26':'Frohe Weihnachten, Kati','12-31':'Guten Rutsch, Kati','1-1':'Frohes neues Jahr, Kati','10-31':'Heute wird es schaurig, Kati'};
const p=document.getElementById('gruss');let wann=0;
function neu(){
 const d=new Date(),h=d.getHours(),m=d.getMonth(),tag=TAGE[(m+1)+'-'+d.getDate()];wann=Date.now();
 let l=ZEIT.find(([bis])=>h<bis)[1];if((m===11||m<2)&&h>=9)l=[...l,...WINTER.slice(0,2+(h>=17)*2)];
 let alt='';try{alt=localStorage.getItem('kino_gruss')||''}catch(_){}
 l=l.filter(s=>s!==alt);const s=tag&&Math.random()<.6?tag:l[Math.floor(Math.random()*l.length)];
 p.textContent=s;try{localStorage.setItem('kino_gruss',s)}catch(_){}
}
neu();
// Wer nach einer Weile zurückkommt, bekommt einen neuen Spruch
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-wann>12e5)neu()});
}
