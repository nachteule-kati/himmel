/* Eigener dunkler Kartenstil auf Grundlage der freien Vektorkacheln von OpenFreeMap (Schema OpenMapTiles) */
var STIL=(function(){
 var N=["coalesce",["get","name:de"],["get","name:latin"],["get","name"]],LO=["coalesce",["get","name:latin"],["get","name"]],
 /* deutsche Namen für Länder, Hauptstädte und Weltstädte, sonst die örtlichen */
 OR=["case",["any",["==",["get","capital"],2],["<=",["coalesce",["get","rank"],99],4],["in"," - ",["coalesce",["get","name:latin"],""]]],N,LO],
 F=["Noto Sans Regular"],B=["Noto Sans Bold"];
 function li(id,sl,f,c,w,mz,x){var o={id:id,type:"line",source:"o","source-layer":sl,filter:f,paint:Object.assign({"line-color":c,"line-width":w},x||{}),layout:{"line-cap":"round","line-join":"round"}};if(mz)o.minzoom=mz;return o}
 function ip(){return["interpolate",["linear"],["zoom"]].concat([].slice.call(arguments))}
 function ort(id,kl,mi,ma,gr,c,f){var o={id:id,type:"symbol",source:"o","source-layer":"place",filter:["in",["get","class"],["literal",kl]],layout:{"text-field":id==="staat"?N:OR,"text-font":f||F,"text-size":gr,"text-max-width":8,"symbol-sort-key":["coalesce",["get","rank"],99],"text-padding":6},paint:{"text-color":c,"text-halo-color":"#0a1530","text-halo-width":1.3}};if(mi)o.minzoom=mi;if(ma)o.maxzoom=ma;return o}
 return{version:8,glyphs:"https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
 sources:{o:{type:"vector",url:"https://tiles.openfreemap.org/planet"}},
 layers:[
 {id:"land",type:"background",paint:{"background-color":"#12203f"}},
 {id:"wald",type:"fill",source:"o","source-layer":"landcover",filter:["in",["get","class"],["literal",["wood","grass","wetland"]]],paint:{"fill-color":"#13274a","fill-opacity":ip(5,.3,9,.75)}},
 {id:"eis",type:"fill",source:"o","source-layer":"landcover",filter:["==",["get","class"],"ice"],paint:{"fill-color":"#22335c","fill-opacity":.6}},
 {id:"stadt",type:"fill",source:"o","source-layer":"landuse",filter:["in",["get","class"],["literal",["residential","suburb","neighbourhood","commercial","industrial","retail"]]],paint:{"fill-color":"#1b2c55","fill-opacity":ip(5,.6,12,.45)}},
 {id:"wasser",type:"fill",source:"o","source-layer":"water",paint:{"fill-color":"#070f25","fill-opacity":.999}},
 li("fluss","waterway",["in",["get","class"],["literal",["river","canal"]]],"#0a1531",ip(6,.8,12,3),6),
 {id:"flugplatz",type:"fill",source:"o","source-layer":"aeroway",minzoom:9,filter:["==",["geometry-type"],"Polygon"],paint:{"fill-color":"#22345f","fill-opacity":.8}},
 li("rollweg","aeroway",["==",["get","class"],"taxiway"],"#3c5088",ip(10,.6,15,8),10.5),
 li("bahn","aeroway",["==",["get","class"],"runway"],"#7387bf",ip(8,1,11,3,15,26),8),
 li("strkl","transportation",["in",["get","class"],["literal",["secondary","tertiary","minor"]]],"#22345f",ip(10,.4,15,4),10.5),
 li("strgr","transportation",["in",["get","class"],["literal",["primary","trunk"]]],"#283c6d",ip(7,.4,14,5),7.5),
 li("autobahn","transportation",["==",["get","class"],"motorway"],"#314880",ip(5,.4,8,1.1,14,6),5.5),
 {id:"haus",type:"fill",source:"o","source-layer":"building",minzoom:13.5,paint:{"fill-color":"#24365f","fill-opacity":.6}},
 li("land4","boundary",["all",["==",["get","admin_level"],4],["!=",["get","maritime"],1]],"#3a4f8a",.7,4.5,{"line-dasharray":[3,3],"line-opacity":.7}),
 li("grenze","boundary",["all",["==",["get","admin_level"],2],["!=",["get","maritime"],1]],"#6d86cc",ip(1,.5,6,1.3,10,2),0,{"line-opacity":.85}),
 {id:"meer",type:"symbol",source:"o","source-layer":"water_name",filter:["in",["get","class"],["literal",["ocean","sea"]]],layout:{"text-field":N,"text-font":F,"text-size":ip(2,11,6,15),"text-max-width":7,"text-letter-spacing":.1},paint:{"text-color":"#4a62a5","text-halo-color":"#070f25","text-halo-width":1}},
 ort("dorf",["village","suburb"],11,0,12,"#8194c6"),
 ort("klein",["town"],8.5,0,ip(8,11,13,15),"#93a6d8"),
 ort("gross",["city"],4,0,ip(4,11,7,13,12,19),"#b3c3ee"),
 ort("staat",["country"],0,7.5,ip(1.5,10,6,16),"#8ea3dd",B)
 ]}})();
