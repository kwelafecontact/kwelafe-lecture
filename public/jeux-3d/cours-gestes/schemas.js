/* Schémas 2D à plat du cours « Le peuplement de La Réunion » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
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

/* 1. Numéros d'urgence */
S.numeros=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Les numéros d\'urgence (gratuits, jour et nuit)',{s:15})+
 carte(14,44,222,100,'n15','#f6c9c0','15','SAMU : urgence médicale',34)+carte(244,44,222,100,'n18','#f6e3b0','18','Pompiers : incendie, accident',34)+
 carte(14,152,222,100,'n17','#cfe8f4','17','Police ou gendarmerie',34)+carte(244,152,222,100,'n112','#dcebd2','112','Numéro européen',34)+
 T(240,282,'114 : urgence par SMS pour les personnes sourdes ou malentendantes',{s:11,w:600,h:0}),'Numéros d\'urgence : 15, 17, 18, 112 et 114');
K.numeros=['Les numéros d\'urgence','15 pour le SAMU, 18 pour les pompiers, 17 pour la police ou la gendarmerie, 112 pour le numéro européen. Les appels sont gratuits, jour et nuit.'];

/* 2. Drapeaux de baignade */
function dra(x,id,f,t1,t2,t3){return z(id,line(x,64,x,204,'#5a4a40',5)+P('M'+x+' 66 L'+(x+88)+' 84 L'+x+' 112 Z',f,'#3a2a22')+T(x+44,236,t1,{s:14})+T(x+44,254,t2,{s:11,w:600,h:0})+T(x+44,270,t3,{s:11,w:600,h:0}))}
S.drapeaux=svg(R(-10,-10,500,320,'#cfe8f4')+R(-10,206,500,110,'#8fd3e8')+R(-10,196,500,16,'#f2dfa6')+T(240,26,'Les drapeaux de baignade',{s:15})+
 dra(50,'vert','#4fae5a','Vert','baignade surveillée','sans danger particulier')+dra(190,'orange','#f0a030','Orange','baignade dangereuse','mais surveillée')+dra(330,'rouge','#d04a3a','Rouge','baignade interdite',''),'Drapeaux vert, orange et rouge');
K.drapeaux=['Les drapeaux de baignade','Vert : baignade surveillée et sans danger particulier. Orange : dangereuse mais surveillée. Rouge : baignade interdite. À La Réunion, on suit aussi les panneaux et consignes locales.'];

/* 3. Le sac du randonneur */
function it(x,y,id,e,t){return z(id,R(x,y,140,76,'#fff','#3a2a22',12)+T(x+70,y+34,e,{s:26,h:0})+T(x+70,y+62,t,{s:11.5,h:0}))}
S.sac=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Avant de partir en randonnée',{s:15})+
 it(14,44,'eau','💧','De l\'eau')+it(170,44,'lampe','🔦','Lampe frontale')+it(326,44,'veste','🧥','Vêtement de pluie')+
 it(14,132,'tel','📱','Téléphone chargé')+it(170,132,'meteo','🌦️','Météo vérifiée')+it(326,132,'proche','👪','Un proche prévenu')+
 T(240,244,'On vérifie aussi que le sentier est ouvert (site de l\'ONF).',{s:12.5})+T(240,266,'Mauvaise météo : on reporte la sortie.',{s:12.5}),'Sac du randonneur : eau, lampe, vêtement de pluie, téléphone, météo, proche prévenu');
K.sac=['Le sac et la préparation','Eau, lampe frontale, vêtement de pluie, téléphone chargé. On regarde la météo, on vérifie que le sentier est ouvert et on prévient un proche.'];

/* 4. Le jardin et les moustiques */
S.jardin=svg(R(-10,-10,500,320,'#e8f4fb')+R(-10,200,500,120,'#a8d37a')+
 P('M30 200 L30 130 L100 90 L170 130 L170 200 Z','#e0c28a','#6a4a2a')+R(80,160,30,40,'#8a5a3a','#5a3a1a')+
 z('soucoupe','<g transform="translate(0,-34)">'+P('M220 262 L300 262 L290 276 L230 276 Z','#d9a07a','#8a5a3a')+P('M228 262 C238 238 282 238 292 262 Z','#7ab36a','#3a6a2a')+C(260,268,6,'#8fd3e8')+T(260,296,'Soucoupe',{s:13})+'</g>')+
 z('pot','<g transform="translate(0,-34)">'+P('M330 228 L380 228 L374 276 L336 276 Z','#c9743a','#7a3a1a')+C(355,238,5,'#8fd3e8')+T(355,296,'Pot rempli',{s:13})+'</g>')+
 z('bache','<g transform="translate(0,-34)">'+P('M400 214 L470 214 L462 270 L408 270 Z','#4a7ab0','#2a4a7a')+P('M410 244 C430 234 450 234 460 246 L458 262 L412 262 Z','#8fd3e8')+T(436,296,'Bâche',{s:13})+'</g>')+
 z('gouttiere',R(30,128,140,8,'#8a8a8a','#4a4a4a',4)+C(100,148,5,'#8fd3e8')+T(100,118,'Gouttière bouchée',{s:13}))+
 T(240,28,'Où l\'eau reste-t-elle dans le jardin ?',{s:15})+T(240,58,'Le moustique tigre pond dans l\'eau qui reste.',{s:13,w:600,h:0}),'Jardin avec des endroits où l\'eau stagne : soucoupe, pot, bâche, gouttière');
K.jardin=['Des gîtes à moustiques','Soucoupes, pots, bâches, gouttières : l\'eau qui reste attire le moustique tigre. On les vide chaque semaine. Dessin simplifié.'];

/* 5. Sources fiables */
function srcb(x,y,id,f,t1,t2){return z(id,R(x,y,142,86,f,'#3a2a22',14)+T(x+71,y+36,t1,{s:14,h:0})+T(x+71,y+60,t2,{s:11,w:600,h:0}))}
S.sources=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Où trouver l\'information sûre ?',{s:15})+
 srcb(14,44,'meteo','#cfe8f4','Météo-France','alertes et prévisions')+srcb(169,44,'prefecture','#dcebd2','Préfecture','consignes officielles')+srcb(324,44,'ars','#f6e3b0','ARS','santé et moustiques')+
 srcb(14,146,'onf','#e4d6ee','ONF','sentiers ouverts ou fermés')+srcb(169,146,'rumeur','#f6c9c0','Rumeur','message transféré, sans source')+srcb(324,146,'radio','#e8d6b0','Radio locale','bulletins et consignes')+
 T(240,262,'Je vérifie avant de partager un message.',{s:13}),'Sources fiables : Météo-France, préfecture, ARS, ONF, radio locale. À éviter : la rumeur');
K.sources=['Les sources fiables','Météo-France, préfecture, ARS, ONF, radio locale. Un message transféré sans source n\'est pas fiable : on vérifie avant de le partager.'];

/* 6. Mon plan en 5 gestes */
function ge(x,y,id,e,t1,t2){return z(id,R(x,y,142,92,'#fff','#3a2a22',14)+T(x+71,y+36,e,{s:28,h:0})+T(x+71,y+60,t1,{s:12.5,h:0})+T(x+71,y+78,t2,{s:10.5,w:600,h:0}))}
S.gestes=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Mon plan de sécurité en 5 gestes',{s:15})+
 ge(14,42,'appeler','📞','J\'appelle','15, 17, 18 ou 112')+ge(169,42,'eau','🏊','Je me baigne','zone surveillée')+ge(324,42,'sentier','🥾','Je randonne','météo et sentier vérifiés')+
 ge(92,148,'moustique','🦟','Je vide l\'eau','chaque semaine')+ge(246,148,'entraide','🤝','Je m\'informe','et j\'aide mes voisins')+
 T(240,270,'Chaque geste compte pour moi et pour les autres.',{s:13}),'Cinq gestes : appeler, se baigner en sécurité, randonner prudemment, vider l\'eau, s\'informer et aider');
K.gestes=['Mon plan en 5 gestes','Appeler, se baigner en sécurité, randonner avec préparation, vider l\'eau, s\'informer et s\'entraider.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
