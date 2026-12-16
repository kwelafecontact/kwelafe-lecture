/* Schémas 2D à plat du cours « Les cyclones à La Réunion » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
(function(){
var VB='viewBox="0 0 480 300"';
function svg(inner,label){return '<svg '+VB+' role="img" aria-label="'+label+'">'+inner+'</svg>'}
function R(x,y,w,h,f,s,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="1.6"':'')+'/>'}
function P(d,f,s,w){return '<path d="'+d+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||1.6)+'" stroke-linejoin="round"':'')+'/>'}
function C(x,y,r,f,s){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="1.5"':'')+'/>'}
function T(x,y,t,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.s||13)+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#3a2a22')+'" text-anchor="'+(o.a||'middle')+'" stroke="'+(o.hc||'#fff')+'" stroke-width="'+(o.h===0?0:3.2)+'" paint-order="stroke" stroke-linejoin="round">'+t+'</text>'}
function line(x1,y1,x2,y2,c,w,d){return '<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||1.6)+'" fill="none" stroke-linecap="round"'+(d?' stroke-dasharray="'+d+'"':'')+'/>'}
function arrow(x1,y1,x2,y2,c,w,d){var a=Math.atan2(y2-y1,x2-x1),h=9,f=function(n){return Math.round(n*10)/10};
  return line(x1,y1,x2,y2,c,w||3,d)+'<path d="M'+x2+' '+y2+' L'+f(x2-h*Math.cos(a-.5))+' '+f(y2-h*Math.sin(a-.5))+' M'+x2+' '+y2+' L'+f(x2-h*Math.cos(a+.5))+' '+f(y2-h*Math.sin(a+.5))+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||3)+'" fill="none" stroke-linecap="round"/>'}
function z(id,inner){return '<g class="z" data-z="'+id+'">'+inner+'</g>'}
var S={},K={};
var PAPIER='#fbf7ec';
function carte(x,y,w,h,id,f,t1,t2,t3){return z(id,R(x,y,w,h,f,'#3a2a22',14)+T(x+w/2,y+h*.4,t1,{s:t3||26,h:0})+T(x+w/2,y+h*.72,t2,{s:11.5,w:600,h:0}))}

/* 1. Anatomie d'un cyclone, vue du dessus */
S.anatomie=svg(R(-10,-10,500,320,'#cfe7f2')+
 z('bandes',C(160,160,122,'#f4f7fa','#7a98b0')+C(160,160,96,'none','#aac0d0')+T(160,64,'Bandes de pluie',{s:11.5,h:0}))+
 z('mur',C(160,160,66,'#b6c4d0','#5a7488')+T(160,106,'Mur de l\'œil',{s:11,h:0}))+
 z('oeil',C(160,160,26,'#8fd3e8','#2a6a98')+T(160,164,'Œil',{s:12,h:0}))+
 T(310,92,'Œil',{s:13,a:'start',h:0})+T(310,108,'calme trompeur',{s:11,a:'start',w:600,h:0})+line(300,100,186,156,'#3a2a22',1.4,'3 4')+
 T(310,160,'Mur de l\'œil',{s:13,a:'start',h:0})+T(310,176,'vents et pluies',{s:11,a:'start',w:600,h:0})+T(310,190,'les plus violents',{s:11,a:'start',w:600,h:0})+line(300,166,224,160,'#3a2a22',1.4,'3 4')+
 T(310,236,'Bandes de nuages',{s:13,a:'start',h:0})+T(310,252,'qui apportent la pluie',{s:11,a:'start',w:600,h:0})+line(300,240,250,214,'#3a2a22',1.4,'3 4')+
 T(240,22,'Un cyclone vu du ciel',{s:15}),'Cyclone vu du dessus : œil, mur de l\'œil, bandes de pluie');
K.anatomie=['Un cyclone vu du ciel','Au centre, l\'œil est calme en apparence. Autour, le mur de l\'œil concentre les vents et les pluies les plus violents, puis viennent les bandes de nuages. Dessin simplifié.'];

/* 2. Saison, mer chaude, vents */
(function(){var m=['J','F','M','A','M','J','J','A','S','O','N','D'],h='',i;
 for(i=0;i<12;i++){var on=(i<4||i>9);h+=R(24+i*36,40,34,34,on?'#f0903a':'#e9e4d6','#3a2a22',6)+T(41+i*36,63,m[i],{s:13,h:0,c:on?'#fff':'#3a2a22'})}
 var bars=[[250,40,'100','arbres','déracinés'],[305,70,'150','rafales','du cœur'],[360,100,'212','très','intense'],[415,130,'277','record','2002']],b='';
 for(i=0;i<4;i++){var q=bars[i];b+=R(q[0],262-q[1],46,q[1],'#b4412f','#3a2a22',4)+T(q[0]+23,256-q[1],q[2],{s:12,h:0})+T(q[0]+23,277,q[3],{s:10.5,w:600,h:0})+T(q[0]+23,290,q[4],{s:10.5,w:600,h:0})}
 S.saison=svg(R(-10,-10,500,320,'#e6f1f8')+z('saison',h+T(240,98,'Nov. à avril environ : l\'été austral',{s:12,h:0}))+
  z('mer',R(70,140,26,110,'#fff','#3a2a22',13)+C(83,258,20,'#d9473d','#3a2a22')+R(77,190,12,62,'#d9473d')+T(83,128,'26,5 °C',{s:13,h:0})+T(83,292,'Mer chaude',{s:11.5,h:0})+T(160,200,'au moins',{s:11,w:600,h:0})+T(160,216,'sur ~50 m',{s:11,w:600,h:0}))+
  z('vent',b+T(340,134,'Vent en km/h',{s:12,h:0}))+T(240,22,'Quand et comment ?',{s:15}),'Mois de la saison cyclonique, température de la mer et échelle du vent')})();
K.saison=['Quand et comment ?','Les cyclones se forment surtout de novembre à avril, quand la mer dépasse 26,5 °C. Le vent se mesure en km/h : 100 km/h déracine des arbres, 277 km/h est la rafale record de l\'île. Dessin simplifié.'];

/* 3. Records de pluie */
(function(){var rows=[['j1','24 heures',106,'1 825 mm','cyclone Denise, 1966'],['j3','72 heures',228,'3 929 mm','cyclone Gamède, 2007'],['j10','10 jours',330,'5 678 mm','cyclone Hyacinthe, 1980']],h='',i;
 for(i=0;i<3;i++){var r=rows[i],y=48+i*84;h+=z(r[0],R(30,y+14,r[2],36,'#4a8ab8','#2a6a98',6)+T(30,y+8,r[1]+' · '+r[4],{s:12,a:'start',h:0})+T(30+r[2]+8,y+39,r[3],{s:13,a:'start',h:0}))}
 S.records=svg(R(-10,-10,500,320,'#e6f1f8')+h+T(240,22,'Records de pluie à La Réunion',{s:15}),'Trois records de pluie : 24 heures, 72 heures et 10 jours')})();
K.records=['Records de pluie','1 825 mm en 24 heures (Denise, 1966), 3 929 mm en 72 heures (Gamède, 2007), 5 678 mm en 10 jours (Hyacinthe, 1980). Les barres montrent la quantité relative. Dessin simplifié.'];

/* 4. Les cinq alertes */
(function(){var a=[['jaune','#f2d04a','Pré-alerte','jaune','Je m\'informe','','#3a2a22'],['orange','#f0903a','Alerte','orange','Je me','prépare','#3a2a22'],['rouge','#d9473d','Alerte','rouge','Je me','confine','#fff'],['violette','#8a4fb0','Alerte','violette','Je reste','confiné','#fff'],['sauve','#6aa86a','Phase de','sauvegarde','J\'attends','les consignes','#fff']],h='',i;
 for(i=0;i<5;i++){var q=a[i],x=14+i*92,ht=70+i*20;h+=z(q[0],R(x,250-ht,84,ht,q[1],'#3a2a22',10)+T(x+42,250-ht+26,q[2],{s:12,h:0,c:q[6]})+T(x+42,250-ht+44,q[3],{s:12.5,h:0,c:q[6]}))+T(x+42,268,q[4],{s:10.5,w:600,h:0})+(q[5]?T(x+42,281,q[5],{s:10.5,w:600,h:0}):'')}
 S.alertes=svg(R(-10,-10,500,320,'#fbf7ec')+h+T(240,22,'Les cinq phases d\'alerte cyclonique',{s:15}),'Cinq phases : pré-alerte jaune, orange, rouge, violette, sauvegarde')})();
K.alertes=['Les cinq alertes','Pré-alerte jaune (je m\'informe), alerte orange (je me prépare), alerte rouge (je me confine), alerte violette (je reste confiné), puis phase de sauvegarde (j\'attends les consignes). Dessin simplifié.'];

/* 5. Kit, kaz et cour */
S.kit=svg(R(-10,-10,500,320,'#e6f1f8')+R(-10,236,500,80,'#8aa86a')+
 z('kaz',R(20,130,140,106,'#f3e2c0','#3a2a22',4)+P('M10 132 L90 76 L170 132 Z','#b4412f','#3a2a22')+R(70,176,40,60,'#8a5a3a','#3a2a22',3)+R(34,152,30,26,'#9cc4dc','#3a2a22',2)+R(116,152,30,26,'#9cc4dc','#3a2a22',2)+T(90,258,'La kaz fermée',{s:12,h:0}))+
 z('kit',R(196,150,104,96,'#fff','#3a2a22',10)+R(196,150,104,20,'#f0903a','#3a2a22',8)+T(248,165,'Mon kit',{s:12,h:0,c:'#fff'})+T(248,188,'Eau · Lampe',{s:11,w:600,h:0})+T(248,204,'Radio · Piles',{s:11,w:600,h:0})+T(248,220,'Médicaments',{s:11,w:600,h:0})+T(248,236,'Papiers',{s:11,w:600,h:0})+T(248,262,'Le kit',{s:12,h:0}))+
 z('cour',R(330,206,60,30,'#c88a4a','#3a2a22',3)+R(336,176,48,32,'#c88a4a','#3a2a22',3)+C(430,214,18,'#d98a6a','#3a2a22')+R(414,226,32,10,'#a85a3a','#3a2a22',2)+T(390,258,'La cour rangée',{s:12,h:0}))+
 T(240,22,'Avant l\'alerte rouge',{s:15})+line(344,100,416,100,'#c0504a',3,'4 6')+T(380,92,'le vent emporte',{s:10.5,w:600,h:0})+T(380,116,'ce qui n\'est pas rangé',{s:10.5,w:600,h:0}),'Kaz fermée, kit de secours et cour rangée');
K.kit=['Préparer la famille','Avant l\'alerte, on prépare un kit, on ferme la kaz et on range ou attache ce que le vent peut emporter. Dessin simplifié.'];

/* 6. Après le cyclone */
function pers(x,y,c){return C(x,y,10,'#e8b890','#3a2a22')+P('M'+(x-14)+' '+(y+44)+' L'+(x-10)+' '+(y+14)+' L'+(x+10)+' '+(y+14)+' L'+(x+14)+' '+(y+44)+' Z',c,'#3a2a22')}
S.apres=svg(R(-10,-10,500,320,'#e6f1f8')+R(-10,236,500,80,'#8aa86a')+
 z('ravine',P('M20 236 L60 150 L130 150 L170 236 Z','#8a6a3a','#3a2a22')+P('M44 236 L70 170 L120 170 L146 236 Z','#5aa8d6','#2a6a98')+line(60,200,130,200,'#c0504a',4)+T(95,142,'Ravine en crue',{s:12,h:0})+T(95,258,'Je ne la traverse pas',{s:11.5,h:0}))+
 z('fil',R(228,70,10,166,'#7a5a3a','#3a2a22',2)+line(190,92,276,92,'#3a2a22',3)+P('M238 94 C260 140 280 190 330 232','none','#3a2a22',3)+P('M320 224 L336 240 M336 224 L320 240','none','#d9473d',3)+T(268,60,'Fil à terre',{s:12,h:0})+T(280,258,'Je m\'éloigne, je préviens',{s:11.5,h:0}))+
 z('voisin',pers(380,170,'#f0903a')+pers(420,176,'#6aa86a')+P('M394 196 L406 196','none','#3a2a22',3)+T(400,258,'J\'aide mes voisins',{s:11.5,h:0})+T(400,150,'Solidarité',{s:12,h:0}))+
 T(240,22,'Après le passage du cyclone',{s:15}),'Après le cyclone : ravine en crue, fil à terre, entraide');
K.apres=['Après le cyclone','On ne traverse pas une ravine en crue, on s\'éloigne d\'un fil électrique à terre et on aide ses voisins. Dessin simplifié.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
