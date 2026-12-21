/* Ansichten der Altstadt-Türme, in Metern: x nach rechts (von der Mitte), y nach oben (vom Boden).
   Vereinfacht nach Fotos und bekannten Höhen gezeichnet, nachts angestrahlt.
   Werkstoffe: st Sandstein, st2 Gesims, cu Kupferdach (grün), sl dunkles Dach, au Gold, win Fenster, clk Uhr */
var TF={
"Frauenkirche":function(B){
 B.box(-21,0,21,32,"st");B.box(-22,31,22,33.6,"st2");
 [-13,-6.5,6.5,13].forEach(function(x){B.arch(x,5,2.6,9,"win");B.arch(x,18,2.6,10,"win")});
 B.arch(0,0,4.4,10,"win");
 [-17.5,17.5].forEach(function(x){
  B.sym([[33,3.7],[46.5,3.7],[47.3,4.1],[48.2,3.5],[50,3.1],[51.6,2.3],[52.8,1.4],[53.4,.7],[55.6,.55],[56,.95],[56.8,.95],[57.2,.3],[59.2,.12]],"st",x);
  B.arch(x,37,1.7,5.5,"win");B.circ(x,50.2,.7,"win")});
 B.sym([[33,16],[34.6,15],[36,13.7],[38,12.8],[41,12.3],[46,12.1],[50,11.6],[54,10.4],[57,8.9],[60,6.9],[62.4,5],[63.5,4.6]],"st");
 B.box(-12.4,40.5,12.4,41.3,"st2");
 [-8,0,8].forEach(function(x){B.circ(x,45,1.1,"win")});
 B.sym([[63.5,5.3],[65,5.3],[65.2,4.4],[76,4.4],[76.3,5],[77.3,5]],"st");
 /* Haube der Laterne in Kupfer, noch dunkel (Katis Foto vom 19.12.2026) */
 B.sym([[77.3,4.6],[80,3.6],[82,2.4],[83.5,1.3],[84,.8],[86.5,.6]],"sl");
 [-2.4,0,2.4].forEach(function(x){B.arch(x,67,1.25,6.5,"win")});
 B.circ(0,87.3,.7,"au");B.box(-.13,88,.13,91.2,"au");B.box(-1,89.5,1,89.9,"au")},
"Hausmannsturm":function(B){
 /* Haube nach Katis Foto vom 19.12.2026: dunkle Kuppel mit runden Gauben, offene Laterne mit goldenen Gittern, goldene Kugeln, Zwiebel mit runden Öffnungen, Nadelspitze, goldene Kugel und Wetterfahne */
 B.box(-7,0,7,57,"st");
 [9,19,29,39,48].forEach(function(y){B.arch(-3.2,y,1.7,4.2,"win");B.arch(3.2,y,1.7,4.2,"win")});
 B.box(-7.9,56.4,7.9,58,"st2");
 B.sym([[58,6.6],[60,6.85],[62,6.7],[64,6.1],[66,5],[67.3,4],[68.1,3.6]],"sl");
 [-4.3,0,4.3].forEach(function(x){B.circ(x,62.7,.8,"st2");B.circ(x,62.7,.45,"win")});
 B.box(-3.9,68.1,3.9,69.6,"sl");
 B.box(-3.4,69.6,3.4,73.7,"sl");
 [-2.4,-.8,.8,2.4].forEach(function(x){B.arch(x,70,1.05,3.2,"win");B.box(x-.5,70,x+.5,70.6,"au")});
 B.box(-3.9,73.7,3.9,75,"sl");
 B.sym([[75,3],[75.8,2.2],[77,2.5],[78.3,2.55],[79.6,2.1],[80.6,1.2],[81.2,.55]],"sl");
 [-1.2,0,1.2].forEach(function(x){B.circ(x,78.2,.45,"win")});
 [-3.4,-2.05,-.7,.7,2.05,3.4].forEach(function(x){B.circ(x,75.35,.38,"au")});
 B.sym([[81.2,.55],[84,.42],[88,.28],[92,.16],[95.8,.08]],"sl");
 B.circ(0,96.4,.55,"au");B.box(-.06,96.9,.06,100.3,"au");
 B.poly([[-.7,97.2],[.7,97.2],[.55,97.8],[-.55,97.8]],"au");
 B.poly([[.06,98.3],[1.5,98.4],[1.3,98.7],[1.5,99],[.06,99.1]],"au")},
"Hofkirche":function(B){
 B.box(-6.5,0,6.5,44,"st");B.arch(0,8,4,14,"win");B.arch(0,27,3.2,11,"win");
 B.box(-7.4,43.5,7.4,46,"st2");
 B.box(-5.2,46,5.2,59.5,"st");B.arch(0,48,3,9,"win");
 B.box(-5.7,59.4,5.7,61.2,"st2");
 B.box(-3.8,61.2,3.8,69.5,"st");B.arch(0,62.4,2.2,6,"win");
 B.box(-4.2,69.4,4.2,71,"st2");
 /* Spitze nach Katis Nachtfoto vom 21.12.2026: helle, schlanke Haube, goldene Kugel und Kreuz */
 B.sym([[71,3.6],[72.4,3.4],[74,2.3],[75.6,1.7],[77.5,1.15],[79.6,.8],[81,.75],[81.2,1],[81.7,1]],"pa");
 B.sym([[81.7,.4],[82.7,.3]],"sl");B.circ(0,83.3,.62,"au");B.box(-.11,83.9,.11,86,"au");B.box(-.65,85,.65,85.25,"au")},
"Kreuzkirche":function(B){
 B.box(-8.5,0,8.5,50,"st");B.arch(0,6,4.5,13,"win");B.arch(-4,28,2,8,"win");B.arch(4,28,2,8,"win");
 B.box(-9.3,49.5,9.3,52,"st2");
 B.box(-6.6,52,6.6,66,"st");B.arch(0,53.5,2.4,4.5,"win");B.circ(0,61,2.4,"clk");
 B.box(-7.2,65.5,7.2,67.5,"st2");
 B.box(-4.6,67.5,4.6,75,"st");B.arch(-1.8,68.5,1.6,5.5,"win");B.arch(1.8,68.5,1.6,5.5,"win");
 B.box(-5,75,5,76.2,"st2");
 /* Spitze nach Katis Nachtfoto vom 21.12.2026: schlanker Schaft mit hellem Ring, große goldene Kugel, dünne Stange */
 B.sym([[76.2,4.2],[77.3,3.5],[78.6,2.3],[79.8,1.2],[80.9,.6],[82.8,.55]],"cu");
 B.box(-.75,82.8,.75,83.3,"pa");B.box(-.55,83.3,.55,84.7,"sl");
 B.circ(0,85.6,.95,"au");B.poly([[-.5,86.4],[.5,86.4],[0,87.4]],"au");B.box(-.09,87.2,.09,92,"sl");B.box(-.5,90.4,.5,90.75,"sl")},
"Rathausturm":function(B){
 B.box(-6.8,0,6.8,67,"st");
 [12,24,36,48,58].forEach(function(y){B.arch(-2.8,y,1.6,5,"win");B.arch(2.8,y,1.6,5,"win")});
 B.box(-7.8,66.5,7.8,69,"st2");
 B.box(-5.6,69,5.6,78,"st");B.circ(0,73.5,2.6,"clk");
 B.box(-6.1,77.5,6.1,79,"st2");
 B.sym([[79,5.2],[81,5.3],[83,4.8],[85,3.8],[87,2.6],[88.5,1.7],[90,1.3]],"cu");
 B.sym([[90,1.15],[93.5,1.05],[94,1.35],[94.6,1.1],[95.2,.6]],"cu");
 /* Rathausmann, 4,9 m, golden, mit ausgestrecktem Arm */
 B.poly([[-.45,95.2],[-.05,95.2],[-.02,97.3],[.02,97.3],[.05,95.2],[.45,95.2],[.4,97.4],[.5,99.1],[.9,99],[1.5,99.15],[1.5,99.35],[.6,99.4],[.3,99.35],[-.3,99.35],[-.55,99.1],[-.5,97.4]],"au");
 B.circ(0,99.7,.33,"au")},
"Schloss, Südwestturm":schlossturm,
"Schloss, Südostturm":schlossturm
};
/* Runde Ecktürme an der Südseite des Schlosses. Obere Teile nach Katis Nachtfotos vom 21.12.2026 (kleine grüne Kuppel auf offener Laterne, Nadel, goldene Kugel, Wetterfahne). Große Kuppel nach dem Luftbild, der Schaft darunter vereinfacht. */
function schlossturm(B){
 B.box(-4.1,0,4.1,28.5,"st");
 [6,13,20].forEach(function(y){[-2.2,0,2.2].forEach(function(x){B.arch(x,y,1,3,"win")})});
 B.box(-4.5,28,4.5,29,"st2");
 B.sym([[29,4],[30,4.1],[31,3.8],[32,3],[32.8,1.9],[33.3,1.35]],"cu");
 B.box(-1.35,33.3,1.35,33.8,"cu");B.box(-1.1,33.8,1.1,35.8,"pa");
 [-.62,0,.62].forEach(function(x){B.arch(x,34,.4,1.5,"win")});
 B.box(-1.3,35.8,1.3,36.4,"pa");
 B.sym([[36.4,.95],[37,.98],[37.5,.8],[37.9,.35],[38.1,.3],[38.3,.42],[38.6,.42],[38.8,.25],[39.6,.17],[42,.07]],"cu");
 B.circ(0,42.2,.3,"au");B.box(-.03,42.5,.03,45,"cu");
 B.poly([[-.5,43.1],[-.25,43.35],[-.45,43.7],[0,43.5],[.45,43.7],[.25,43.35],[.5,43.1],[0,43.25]],"cu");
 B.poly([[-.55,44.2],[.1,44.3],[.75,44.35],[.75,44.45],[.1,44.65],[-.3,44.55],[-.6,44.6]],"cu")}
