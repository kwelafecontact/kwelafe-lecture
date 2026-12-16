/* Schémas 2D à plat du cours « Le lagon et les récifs coralliens de La Réunion » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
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

function fish(x,y,w,h,col,dir){dir=dir||1;var tx=x-dir*w;return P('M'+(x-w)+' '+y+' a'+w+' '+h+' 0 1 0 '+(2*w)+' 0 a'+w+' '+h+' 0 1 0 '+(-2*w)+' 0',col,'#3a2a22')+P('M'+tx+' '+y+' L'+(tx-dir*w*.6)+' '+(y-h*.9)+' L'+(tx-dir*w*.6)+' '+(y+h*.9)+' Z',col,'#3a2a22')+C(x+dir*w*.55,y-h*.15,2.4,'#3a2a22')}
var WATER='#8ec9e0';

/* 1. Le corail : polype, algues, squelette */
S.corail=svg(R(-10,-10,500,320,'#cfe9f2')+
 z('squelette',P('M130 262 L150 206 L330 206 L350 262 Z','#e9e0cf','#3a2a22')+T(240,242,'Squelette de calcaire',{s:12,h:0}))+
 z('polype',P('M176 206 C170 150 200 124 240 124 C280 124 310 150 304 206 Z','#f0a89a','#3a2a22')+
   P('M196 130 L184 88 M222 120 L216 76 M258 120 L264 76 M284 130 L296 88','none','#e08878',5)+C(184,86,5,'#e08878')+C(216,74,5,'#e08878')+C(264,74,5,'#e08878')+C(296,86,5,'#e08878')+T(240,98,'Polype',{s:13,h:0}))+
 z('algue',C(218,170,8,'#5aa84a','#2a6a2a')+C(244,184,8,'#5aa84a','#2a6a2a')+C(262,162,8,'#5aa84a','#2a6a2a')+C(232,152,6,'#5aa84a','#2a6a2a')+C(274,186,6,'#5aa84a','#2a6a2a')+T(412,150,'Algues',{s:13,h:0})+T(412,166,'zooxanthelles',{s:11.5,w:600,h:0})+line(356,160,284,172,'#3a2a22',1.4,'3 4'))+
 T(240,22,'Un corail : un animal et ses algues',{s:15}),'Un polype de corail avec ses algues microscopiques et son squelette de calcaire');
K.corail=['Un corail : un animal et ses algues','Le polype est un petit animal. Il héberge des algues microscopiques, les zooxanthelles, qui lui donnent couleur et énergie, et repose sur un squelette de calcaire. Dessin simplifié.'];

/* 2. Coupe du récif frangeant */
S.coupe=svg(R(-10,-10,500,320,'#e6f1f8')+R(62,108,430,202,WATER)+line(62,110,490,110,'#2a6a98',2)+
 z('plage',P('M-10 92 L66 112 L66 310 L-10 310 Z','#f0dca0','#3a2a22')+T(26,168,'Plage',{s:12.5,h:0}))+
 z('lagon',R(66,152,134,158,'#ecdcaa','#3a2a22')+T(133,140,'Lagon',{s:12.5,h:0})+T(133,206,'peu profond',{s:11,w:600,h:0})+T(133,222,'environ 1 m',{s:11,w:600,h:0}))+
 z('platier',R(200,128,80,182,'#d49a74','#3a2a22',4)+C(216,126,10,'#e8704a','#3a2a22')+C(240,121,12,'#f0903a','#3a2a22')+C(264,126,10,'#e8704a','#3a2a22')+T(240,184,'Platier',{s:12.5,h:0})+T(240,200,'coraux presque',{s:11,w:600,h:0})+T(240,214,'à fleur d\'eau',{s:11,w:600,h:0}))+
 z('pente',P('M280 130 L444 252 L444 310 L280 310 Z','#b8825e','#3a2a22')+T(372,276,'Pente externe',{s:12.5,h:0})+T(372,292,'6 à 10 m et plus',{s:11,w:600,h:0}))+
 arrow(470,84,436,100,'#2a6a98',3)+T(458,70,'Houle',{s:12,h:0})+T(462,200,'Large',{s:12.5,h:0})+
 T(240,22,'Du rivage au large',{s:15}),'Coupe du récif frangeant : plage, lagon, platier, pente externe');
K.coupe=['Du rivage au large','De la plage vers le large : le lagon, peu profond et sableux, le platier de corail presque à fleur d\'eau, puis la pente externe qui descend. La houle vient du large. Dessin simplifié, pas à l\'échelle.'];

/* 3. La vie du récif */
S.vie=svg(R(-10,-10,500,320,WATER)+R(-10,250,500,70,'#ecdcaa')+
 z('herbier',P('M40 252 C36 210 44 180 36 150 M62 252 C66 214 56 184 66 156 M86 252 C84 220 94 196 88 164 M110 252 C108 212 118 190 112 168','none','#3f8a3a',5)+T(76,278,'L\'herbier',{s:12.5,h:0}))+
 z('herbivore',fish(232,150,32,16,'#6ab0a0',1)+T(232,196,'Poisson herbivore',{s:12.5,h:0})+T(232,212,'il broute les algues',{s:11,w:600,h:0}))+
 z('merou',fish(392,116,52,26,'#b88a6a',-1)+T(392,176,'Mérou',{s:12.5,h:0})+T(392,192,'grand prédateur',{s:11,w:600,h:0}))+
 C(184,244,12,'#e8704a','#3a2a22')+C(208,238,14,'#f0903a','#3a2a22')+C(330,244,12,'#e8704a','#3a2a22')+C(354,240,16,'#d9473d','#3a2a22')+
 T(240,22,'Qui vit dans le lagon ?',{s:15}),'Herbier, poisson herbivore et mérou dans le lagon');
K.vie=['Qui vit dans le lagon ?','Un herbier de plantes marines, un poisson herbivore qui broute les algues et un mérou, grand prédateur. Dessin simplifié.'];

/* 4. Corail sain, blanchi, mort + taux 2025 */
function colonie(x,y,c,s){return C(x,y,22,c,s)+C(x-24,y+14,16,c,s)+C(x+24,y+12,17,c,s)+C(x-8,y-20,14,c,s)+C(x+14,y-18,12,c,s)}
S.blanc=svg(R(-10,-10,500,320,'#e6f1f8')+
 z('sain',colonie(86,100,'#e8704a','#3a2a22')+T(86,162,'Sain',{s:13,h:0})+T(86,178,'plein de couleurs',{s:11,w:600,h:0}))+
 z('blanchi',colonie(240,100,'#f6f3ea','#3a2a22')+T(240,162,'Blanchi',{s:13,h:0})+T(240,178,'affaibli, vivant',{s:11,w:600,h:0}))+
 z('mort',colonie(394,100,'#8a8a78','#3a2a22')+C(374,112,6,'#6a8a4a')+C(402,116,6,'#6a8a4a')+C(392,84,5,'#6a8a4a')+T(394,162,'Mort',{s:13,h:0})+T(394,178,'couvert d\'algues',{s:11,w:600,h:0}))+
 arrow(130,100,196,100,'#d9473d',3)+T(163,88,'> 30 °C',{s:12,h:0})+
 z('taux',T(240,206,'Blanchissement de 2025',{s:12.5,h:0})+R(150,214,234,24,'#4a8ab8','#2a6a98',5)+T(144,231,'Pentes externes',{s:11,a:'end',w:600,h:0})+T(392,231,'78 %',{s:12.5,a:'start',h:0})+R(150,246,162,24,'#4a8ab8','#2a6a98',5)+T(144,263,'Platiers',{s:11,a:'end',w:600,h:0})+T(320,263,'54 %',{s:12.5,a:'start',h:0}))+
 T(240,22,'Du corail sain au corail blanchi',{s:15}),'Corail sain, blanchi et mort, avec les taux de blanchissement de 2025');
K.blanc=['Du corail sain au corail blanchi','Quand l\'eau est trop chaude, le corail expulse ses algues et blanchit. Il est alors affaibli, mais pas toujours mort. En 2025 : environ 78 % de blanchissement sur les pentes externes et 54 % sur les platiers. Dessin simplifié.'];

/* 5. La réserve : trois niveaux */
S.reserve=svg(R(-10,-10,500,320,'#fbf7ec')+
 z('chiffres',R(20,36,134,52,'#fff','#3a2a22',10)+T(87,58,'2007',{s:18,h:0})+T(87,78,'création',{s:11,w:600,h:0})+R(173,36,134,52,'#fff','#3a2a22',10)+T(240,58,'3 500 ha',{s:18,h:0})+T(240,78,'superficie',{s:11,w:600,h:0})+R(326,36,134,52,'#fff','#3a2a22',10)+T(393,58,'80 %',{s:18,h:0})+T(393,78,'des récifs',{s:11,w:600,h:0}))+
 z('n1',R(20,104,440,50,'#9bd08a','#3a2a22',10)+T(36,126,'Niveau 1',{s:14,a:'start',h:0})+T(36,144,'zone ouverte, règles générales',{s:11.5,a:'start',w:600,h:0}))+
 z('n2',R(20,166,440,50,'#f2b44a','#3a2a22',10)+T(36,188,'Niveau 2',{s:14,a:'start',h:0})+T(36,206,'protection renforcée : pêche interdite (2A) ou réservée aux pros (2B)',{s:11.5,a:'start',w:600,h:0}))+
 z('n3',R(20,228,440,50,'#d9473d','#3a2a22',10)+T(36,250,'Niveau 3',{s:14,a:'start',h:0,c:'#fff'})+T(36,268,'protection intégrale : toutes les activités sont interdites',{s:11.5,a:'start',w:600,h:0,c:'#fff'}))+
 T(240,22,'La réserve naturelle marine',{s:15}),'Chiffres clés et trois niveaux de protection de la réserve marine');
K.reserve=['La réserve naturelle marine','Créée en 2007, elle couvre environ 3 500 hectares et protège environ 80 % des récifs. Trois niveaux : zone ouverte, protection renforcée, protection intégrale. Dessin simplifié.'];

/* 6. De la ravine au lagon */
S.bassin=svg(R(-10,-10,500,320,'#e6f1f8')+R(214,176,290,140,WATER)+
 P('M-10 310 L-10 70 L120 140 L230 200 L230 310 Z','#8aa86a','#3a2a22')+
 z('ravine',P('M52 108 L226 204 L226 222 L52 128 Z','#7a5a3a','#3a2a22')+P('M64 118 L216 202','none','#5aa8d6',3)+T(104,96,'Ravine',{s:12.5,h:0})+T(104,234,'La pluie descend',{s:11,w:600,h:0}))+
 z('plume',C(274,214,32,'#b99a70')+C(312,230,26,'#b99a70')+C(256,244,24,'#b99a70')+T(300,262,'Boue',{s:12.5,h:0}))+
 C(386,262,14,'#e8704a','#3a2a22')+C(412,256,16,'#f0903a','#3a2a22')+C(440,264,13,'#e8704a','#3a2a22')+T(412,292,'Le récif',{s:11.5,h:0})+
 z('poubelle',R(158,236,34,44,'#6a8a9a','#3a2a22',4)+R(154,230,42,10,'#4a6a7a','#3a2a22',3)+T(176,296,'Poubelle',{s:11.5,h:0}))+
 T(240,22,'Ce qui part dans la ravine arrive au lagon',{s:15}),'De la ravine au lagon : eau de pluie, boue qui trouble le récif et poubelle');
K.bassin=['De la ravine au lagon','La pluie descend par la ravine et emporte terre, boue et déchets jusqu\'à la mer. La boue trouble l\'eau et prive le corail de lumière. La poubelle évite qu\'un déchet parte avec l\'eau. Dessin simplifié.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
