/* Schémas 2D à plat du cours « L'eau à La Réunion » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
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

/* 1. Cycle de l'eau */
S.cycle=svg(R(-10,-10,500,320,'#e6f1f8')+R(-10,236,500,90,'#8fd3e8')+
 P('M-10 236 L60 210 L140 150 L200 110 L250 150 L300 190 L380 236 Z','#8aa86a','#4a6a38')+R(-10,236,500,4,'#6a9ab0')+
 z('nuage',C(330,62,26,'#fff','#8ab')+C(362,52,30,'#fff','#8ab')+C(396,64,24,'#fff','#8ab')+R(322,64,86,22,'#fff')+T(362,60,'Nuage',{s:13,h:0})+
  line(340,92,334,126,'#4a7ab0',3,'4 6')+line(366,92,360,128,'#4a7ab0',3,'4 6')+line(392,92,386,124,'#4a7ab0',3,'4 6'))+
 z('nappe',R(150,176,150,28,'#9cc4dc','#4a7a98',8)+T(225,195,'Nappe souterraine',{s:11.5,h:0}))+
 z('mer',T(110,268,'La mer',{s:16,h:0})+arrow(250,258,278,222,'#c0504a',3)+T(330,262,'Évaporation',{s:11.5,w:600,h:0}))+
 T(240,24,'Le cycle de l\'eau',{s:15})+T(70,50,'La pluie tombe,',{s:11.5,w:600,h:0})+T(70,66,'l\'eau coule',{s:11.5,w:600,h:0})+T(70,82,'vers la mer',{s:11.5,w:600,h:0}),'Cycle de l\'eau : mer, évaporation, nuage, pluie, nappe souterraine');
K.cycle=['Le cycle de l\'eau','L\'eau s\'évapore de la mer et des rivières, forme des nuages, retombe en pluie, coule vers la mer ou s\'infiltre dans une nappe. Dessin simplifié.'];

/* 2. Ravines et rivières */
S.rivieres=svg(R(-10,-10,500,320,'#e6f1f8')+P('M-10 40 L200 40 L240 120 L300 120 L360 240 L-10 240 Z','#8aa86a','#4a6a38')+R(-10,240,500,70,'#8fd3e8')+
 z('ravine',P('M30 60 L60 90 L50 150 L80 210 L110 232 L90 232 L70 210 L36 150 L44 90 Z','#e0c28a','#8a6a3a')+T(70,76,'Ravine',{s:12,a:'start',h:0})+T(70,92,'(souvent à sec)',{s:10.5,a:'start',w:600,h:0}))+
 z('riviere',P('M160 60 C200 100 160 140 210 180 C240 210 270 220 290 240 L260 240 C236 224 196 204 168 176 C130 130 170 100 140 66 Z','#5aa8d6','#2a6a98')+T(210,66,'Rivière pérenne',{s:12,a:'start',h:0}))+
 z('embouchure',R(250,236,70,18,'#9cc4dc','#2a6a98',8)+T(285,230,'Embouchure',{s:11.5,h:0}))+
 T(240,24,'Ravine ou rivière ?',{s:15})+T(240,286,'La mer',{s:16,h:0}),'Ravine temporaire, rivière pérenne et embouchure');
K.rivieres=['Ravine et rivière','La ravine est souvent à sec mais coule vite quand il pleut. La rivière pérenne coule toute l\'année et se jette dans la mer par l\'embouchure. Dessin simplifié.'];

/* 3. Voyage des poissons */
S.voyage=svg(R(-10,-10,500,320,'#e6f1f8')+R(-10,230,500,90,'#8fd3e8')+P('M200 230 C230 190 220 140 270 100 C310 70 330 40 340 30 L380 30 C380 60 340 100 300 130 C270 160 290 210 300 230 Z','#5aa8d6','#2a6a98')+
 z('embouchure',R(190,222,120,22,'#9cc4dc','#2a6a98',8)+T(250,238,'Embouchure',{s:12,h:0}))+
 z('seuil',R(250,120,56,12,'#8a8a8a','#4a4a4a',3)+T(228,148,'Seuil',{s:12,a:'end',h:0})+T(228,164,'ou prise d\'eau',{s:10.5,a:'end',w:600,h:0}))+
 z('amont',T(344,24,'Rivière en amont',{s:12,a:'middle',h:0}))+
 arrow(120,262,200,238,'#2a6a98',3)+arrow(290,98,330,50,'#2a6a98',3)+T(110,284,'Jeunes poissons : mer → rivière',{s:11,w:600,h:0,a:'middle'})+
 T(80,26,'Le voyage des poissons',{s:15,a:'middle'}),'Poissons qui remontent de la mer vers la rivière : embouchure, seuil, rivière en amont');
K.voyage=['Un voyage entre mer et rivière','Les jeunes poissons arrivent de la mer par l\'embouchure et remontent la rivière. Un seuil ou une prise d\'eau peut gêner leur passage. Dessin simplifié.'];

/* 4. Chaîne de l'eau */
function ch(x,id,f,e,t1,t2){return z(id,R(x,88,78,120,f,'#3a2a22',12)+T(x+39,128,e,{s:26,h:0})+T(x+39,162,t1,{s:11,h:0})+T(x+39,180,t2,{s:9.5,w:600,h:0}))}
S.chaine=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Le trajet de l\'eau',{s:15})+
 ch(10,'captage','#cfe8f4','🏞️','Captage','rivière ou nappe')+ch(104,'usine','#dcebd2','🏭','Potabilisation','eau rendue potable')+ch(198,'reservoir','#f6e3b0','🛢️','Réservoir','et canalisations')+ch(292,'robinet','#fff','🚰','Robinet','à la maison')+ch(386,'step','#e4d6ee','♻️','Épuration','eaux usées')+
 arrow(88,148,102,148,'#3a2a22',3)+arrow(182,148,196,148,'#3a2a22',3)+arrow(276,148,290,148,'#3a2a22',3)+arrow(370,148,384,148,'#3a2a22',3)+
 T(240,250,'Une partie de l\'eau est perdue en fuites dans les tuyaux.',{s:11.5,w:600,h:0})+T(240,272,'Dessin simplifié.',{s:10.5,w:600,h:0}),'Captage, potabilisation, réservoir, robinet, épuration');
K.chaine=['Du captage au robinet','On prend l\'eau (captage), on la rend potable, on la stocke, on la distribue, puis les eaux usées sont traitées en station d\'épuration. Dessin simplifié.'];

/* 5. Les litres */
function li(x,y,id,e,t1,t2){return z(id,R(x,y,142,104,'#fff','#3a2a22',14)+T(x+71,y+40,e,{s:30,h:0})+T(x+71,y+68,t1,{s:13,h:0})+T(x+71,y+88,t2,{s:10.5,w:600,h:0}))}
S.litres=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Combien de litres ?',{s:15})+
 li(14,42,'douche','🚿','Douche 15 min','environ 100 litres')+li(169,42,'bain','🛁','Bain','jusqu\'à 200 litres')+li(324,42,'compteur','⏲️','Le compteur','soir et matin : fuite ?')+
 li(92,156,'recup','🪣','Eau de pluie','je la récupère')+li(246,156,'arrosage','🌿','Arrosage','tôt ou tard dans la journée')+
 T(240,282,'1 mètre cube = 1 000 litres',{s:12.5}),'Douche, bain, compteur, eau de pluie, arrosage et mètre cube');
K.litres=['Les litres','Une douche de 15 minutes approche 100 litres, un bain jusqu\'à 200 litres. On surveille le compteur, on récupère l\'eau de pluie, on arrose tôt ou tard. 1 m³ = 1 000 litres.'];

/* 6. Les gestes de gardien de l'eau */
function gs(x,y,id,e,t1,t2){return z(id,R(x,y,142,104,'#fff','#3a2a22',14)+T(x+71,y+40,e,{s:30,h:0})+T(x+71,y+68,t1,{s:13,h:0})+T(x+71,y+88,t2,{s:10.5,w:600,h:0}))}
S.gestes=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Mes gestes de gardien de l\'eau',{s:15})+
 gs(14,42,'dechets','🗑️','Pas de déchets','dans les ravines')+gs(169,42,'fuite','🔧','Je répare','les fuites')+gs(324,42,'riviere','🐟','Je protège','la rivière')+
 gs(92,156,'pluie','🪣','Je récupère','l\'eau de pluie')+gs(246,156,'douche','🚿','Douche courte','5 minutes au plus')+
 T(240,282,'Chaque geste garde l\'eau propre et la rivière vivante.',{s:12.5}),'Gestes : pas de déchets, réparer, protéger la rivière, eau de pluie, douche courte');
K.gestes=['Cinq gestes de gardien','Pas de déchets dans les ravines, réparer les fuites, protéger la rivière, récupérer l\'eau de pluie, prendre des douches courtes.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
