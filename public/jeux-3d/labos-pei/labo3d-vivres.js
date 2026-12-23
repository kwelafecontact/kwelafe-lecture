/* Labos péi : quels fruits, légumes et bêtes de la réserve péi vont dans chaque atelier (23 décembre 2026). Chargé avant labo3d-atelier.js.
 * Une ligne par tas : KwVivresLabos[<labo>][<seed du K.morceaux>] = { v: les pièces mélangées, y: hauteur du support, n: combien au plus, rx, rz, x, z (décalage), creux: 1 dans un bol, mur: maturité, t: couleur de départ (la matière suit alors la couleur du labo), e: grossissement }.
 * Échelle des ateliers : 1 unité = 10 cm, donc e = 10 pour la vraie taille. Les graines (riz, orge) sont montrées un peu plus grosses (e = 16), sinon on ne les voit pas. */
window.KwVivresLabos=(function(){
var A=['chou-laniere','carotte-baton','haricot-coupe'],P=.12;
return{
achards:{3:{v:['chou-laniere'],y:P,n:22,rx:.75,rz:.5},5:{v:['carotte-baton'],y:P,n:22,rx:.65,rz:.5},9:{v:['haricot-coupe'],y:P,n:20,rx:.6,rz:.3,z:.05},11:{v:['mangue-verte-baton'],y:P,n:10,rx:.4,rz:.3},13:{v:A,y:.72,n:46,rx:.85,rz:.85},17:{v:A,y:.36,n:44,rx:1.0,rz:1.0,t:[250,250,225]},19:{v:['piment'],y:.52,n:10,rx:.8,rz:.7,mur:1},23:{v:['ail-gousse'],y:.52,n:10,rx:.8,rz:.8},29:{v:A,y:.32,n:26,rx:.65,rz:.65,t:[250,250,225]},31:{v:A,y:.15,n:150,rx:.93,rz:.93,bord:1,e:6.5,t:[250,250,225],haut:1.9},81:{v:A,y:.14,n:14,rx:.62,rz:.62,creux:1,t:[232,190,110]}},
bonbonspiments:{3:{v:['pois-grain'],y:.12,n:90,rx:.95,rz:.95,creux:1},5:{v:['cive'],y:.13,n:26,rx:.75,rz:.55,creux:1},7:{v:['gingembre-de'],y:.13,n:14,rx:.45,rz:.4},9:{v:['piment'],y:.14,n:6,rx:.6,rz:.25,mur:1},52:{v:['citron-rondelle'],y:P,n:4,rx:.35,rz:.2}},
bouchons:{3:{v:['porc-de'],y:.1,n:60,rx:.85,rz:.85,creux:1},5:{v:['chouchou-baton'],y:.26,n:22,rx:.75,rz:.75}},
cari:{2:{v:['ail-gousse','gingembre-de'],y:.32,n:10,rx:.42,rz:.42},4:{v:['poulet-morceau','poulet-haut'],y:P,n:4,rx:1.7,rz:.95,plat:1},6:{v:['oignon-lamelle'],y:.72,n:26,rx:.8,rz:.8},8:{v:['tomate-quartier'],y:.8,n:14,rx:.75,rz:.75},10:{v:['poulet-morceau','poulet-haut'],y:.62,n:3,rx:.74,rz:.74,plat:1},12:{v:['poulet-morceau','poulet-haut'],y:.2,n:4,rx:1.12,rz:1.12,t:[225,190,150],c:[176,112,52]},21:{v:['riz'],y:.2,n:150,rx:.62,rz:.62,creux:1,e:14},22:{v:['pois-grain'],y:.2,n:46,rx:.58,rz:.58,creux:1,t:[225,205,170],c:[138,58,36]},23:{v:['tomate-quartier','oignon-lamelle','piment'],y:.16,n:15,rx:.42,rz:.42,creux:1}},
chocolat:{3:{v:['cacao-feve'],y:.12,n:42,rx:.95,rz:.95,creux:1,t:[184,160,128]},5:{v:['cacao-feve'],y:.14,n:16,rx:.85,rz:.2,t:[180,150,110]},7:{v:['cacao-feve'],y:.32,n:14,rx:.45,rz:.45,t:[184,160,128]},301:{v:['cacao-feve'],y:P,n:26,rx:1.1,rz:.7}},
coco:{3:{v:['manioc-morceau'],y:P,n:70,rx:.95,rz:.6,e:2.2}},
confiture:{5:{v:['letchi'],y:0,n:11,rx:.8,rz:.7},301:{v:['letchi','letchi','citron-galet'],y:P,n:12,rx:1.5,rz:.9,plat:1}},
curcuma:{3:{v:['safran'],y:P,n:5,rx:1.7,rz:.95},5:{v:['safran'],y:.66,n:3,rx:1.05,rz:1.05,t:[232,160,32]},7:{v:['safran-rondelle'],y:.53,n:27,rx:1.35,rz:.42,etages:[0,.7,1.4],t:[232,160,32]},301:{v:['safran'],y:P,n:5,rx:1.75,rz:1.0},302:{v:['safran-rondelle'],y:P,n:14,rx:1.2,rz:.7}},
jus:{3:{v:['canne'],y:P,n:9,rx:.35,rz:.9,range:1,t:[106,138,42]},31:{v:['citron-rondelle'],y:P,n:8,rx:1.3,rz:.25}},
liqueur:{3:{v:['vanille'],y:P,n:12,rx:.9,rz:.75},5:{v:['vanille'],y:.95,n:12,rx:.35,rz:.35,debout:1}},
rougail:{2:{v:['tomate'],y:P,n:9,rx:.85,rz:.7,mur:1},4:{v:['oignon'],y:P,n:3,rx:.4,rz:.55},6:{v:['piment'],y:.4,n:6,rx:.45,rz:.45,mur:1},8:{v:['gingembre'],y:0,n:3,rx:.4,rz:.6},12:{v:['saucisse'],y:.72,n:4,rx:.5,rz:.6,range:1},301:{v:['ail-gousse','thym','gingembre-de'],y:P,n:16,rx:1.2,rz:.7},302:{v:['tomate-quartier','piment'],y:P,n:14,rx:1.2,rz:.7,mur:1}},
samoussas:{3:{v:['thon-de'],y:.12,n:52,rx:.8,rz:.75,creux:1},5:{v:['cive'],y:.24,n:20,rx:.5,rz:.55,mur:1},42:{v:['piment'],y:.14,n:7,rx:.35,rz:.35,mur:1}},
the:{3:{serre:.55,v:['the-feuille'],y:.14,n:26,rx:1.0,rz:1.0,creux:1},5:{v:['the-feuille'],y:.53,n:27,serre:.5,rx:1.3,rz:.4,etages:[0,.7,1.4],t:[90,170,58]},7:{serre:.55,v:['the-feuille'],y:.42,n:18,rx:.85,rz:.85,t:[90,170,58]},9:{serre:.4,v:['the-feuille'],y:.14,n:12,rx:.9,rz:.2,t:[90,170,58]},11:{v:['the-seche'],y:.14,n:46,rx:.95,rz:.95,creux:1},301:{v:['the-rameau'],y:P,n:9,rx:1.2,rz:.7},302:{serre:.6,v:['the-feuille'],y:P,n:12,rx:1.2,rz:.7}},
tisane:{3:{v:['tisane-feuille'],y:P,n:24,rx:1.0,rz:.65,serre:.5},5:{v:['tisane-seche'],y:.12,serre:.7,n:44,rx:.85,rz:.85,creux:1},301:{v:['tisane-feuille'],serre:.55,y:P,n:16,rx:1.2,rz:.7},302:{v:['tisane-seche'],y:P,n:16,rx:1.2,rz:.7}},
vin:{3:{v:['raisin-grain'],y:P,n:46,rx:1.0,rz:.7,x:.45},5:{v:['raisin-grain'],y:.2,n:80,rx:1.0,rz:1.0,creux:1},301:{v:['raisin-grain'],y:P,n:24,rx:1.2,rz:.7},302:{v:['raisin-grain'],y:P,n:18,rx:1.2,rz:.7}},
ylang:{2:{v:['ylang'],y:0,n:7,rx:1.9,rz:.9,couche:1,serre:.8},61:{v:['ylang'],y:P,n:10,rx:1.5,rz:.85,couche:1,serre:.7}},
boucane:{231:{v:['boucane'],y:P,n:5,rx:1.7,rz:1.0,e:6},232:{v:['tomate-quartier','oignon-lamelle','piment'],y:P,n:18,rx:1.2,rz:.7,mur:1}},
bibasse:{6:{v:['bibasse-noyau'],y:0,n:10,rx:.4,rz:.35},10:{v:['gingembre-de'],y:0,n:20,rx:.4,rz:.4},11:{v:['piment'],y:0,n:14,rx:.45,rz:.45,mur:1},211:{v:['bibasse'],y:P,n:14,rx:1.25,rz:.75},212:{v:['bibasse'],y:P,n:12,rx:1.25,rz:.75,mur:1}},
goyavier:{7:{v:['goyavier'],y:.2,n:44,rx:.66,rz:.66,bord:1,haut:1.1},106:{v:['goyavier-feuille'],y:P,n:46,rx:1.5,rz:.85,couche:1,serre:.42},107:{v:['goyavier'],y:.14,n:12,rx:.5,rz:.5,creux:1}},
bichique:{3:{v:['bichique'],y:.4,n:60,rx:.95,rz:.3},105:{v:['bichique'],y:.31,n:34,rx:1.5,rz:.8}},
chouchou:{2:{v:['chouchou-tige'],y:.3,n:14,rx:1.0,rz:1.0,range:1},4:{v:['chouchou-paille'],y:.3,n:30,rx:.55,rz:.8,range:1},6:{v:['chouchou-paille'],y:.3,n:26,rx:1.0,rz:.6,range:1},98:{v:['chouchou'],y:.5,n:3,rx:.72,rz:.72,e:7},99:{v:['chouchou-tige'],y:.3,n:8,rx:.4,rz:.9,range:1,e:7}},
biere:{3:{v:['orge'],y:.12,n:200,rx:.95,rz:.95,creux:1,e:16},5:{v:['riz'],y:0,n:90,rx:.5,rz:.5,e:16},7:{v:['houblon'],y:1.0,n:16,rx:.85,rz:.85},301:{v:['orge'],y:P,n:90,rx:1.1,rz:.65,e:16},302:{v:['orge'],y:P,n:70,rx:1.1,rz:.65,e:16}},
letchi:{5:{v:['letchi'],libre:1,n:40},7:{v:['letchi'],libre:1,n:30},108:{v:['letchi'],y:.3,n:20,rx:1.25,rz:.8},109:{v:['letchi'],y:.3,n:10,rx:.9,rz:.4,z:.25}},
zourit:{2:{v:['zourit-morceau'],y:.3,n:16,rx:.85,rz:.8,x:.3},93:{v:['zourit-morceau'],y:.2,n:10,rx:.65,rz:.65,creux:1},94:{v:['riz'],y:.2,n:130,rx:.5,rz:.5,creux:1,e:14},95:{v:['zourit-morceau'],y:.2,n:9,rx:.5,rz:.5,creux:1,t:[215,150,140],c:[168,82,60]}},
patate:{2:{v:['patate'],y:.62,n:4,rx:.85,rz:.85}},
manioc:{2:{v:['manioc-morceau'],y:.3,n:80,rx:.8,rz:.65,e:2.6},96:{v:['manioc-morceau'],y:.16,n:14,rx:.85,rz:.85,creux:1}},
ananas:{201:{v:['ananas'],y:.3,n:3,rx:1.5,rz:.5,e:5,mur:.35,debout:1}}
}})();
