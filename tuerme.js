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
 /* Spitze nach Katis Foto vom 19.12.2026 (grüne Kupferkuppel, Laterne, goldene Kugeln, Nadel, Wetterfahne); Zuordnung zur Hofkirche noch nicht sicher */
 B.sym([[71,3.4],[72.4,3.5],[73.8,3.1],[75.2,2.2],[76.3,1.2]],"cu");
 B.box(-.8,76.3,.8,78,"cu");B.arch(0,76.6,.7,1.1,"win");
 B.circ(0,78.4,.45,"au");
 B.sym([[78.8,.35],[82,.2],[84.4,.08]],"cu");
 B.circ(0,84.7,.33,"au");B.box(-.05,85,.05,86,"au");B.poly([[.05,85.3],[1.1,85.4],[.95,85.6],[1.1,85.8],[.05,85.9]],"au")},
"Kreuzkirche":function(B){
 B.box(-8.5,0,8.5,50,"st");B.arch(0,6,4.5,13,"win");B.arch(-4,28,2,8,"win");B.arch(4,28,2,8,"win");
 B.box(-9.3,49.5,9.3,52,"st2");
 B.box(-6.6,52,6.6,66,"st");B.arch(0,53.5,2.4,4.5,"win");B.circ(0,61,2.4,"clk");
 B.box(-7.2,65.5,7.2,67.5,"st2");
 B.box(-4.6,67.5,4.6,75,"st");B.arch(-1.8,68.5,1.6,5.5,"win");B.arch(1.8,68.5,1.6,5.5,"win");
 B.box(-5,75,5,76.2,"st2");
 B.sym([[76.2,4.2],[78,3.6],[80,2.6],[82,1.6],[84,.8],[86.9,.42]],"cu");
 B.circ(0,87.6,.95,"au");B.box(-.14,88.4,.14,92,"au");B.box(-1,90.2,1,90.6,"au")},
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
 B.circ(0,99.7,.33,"au")}
};
