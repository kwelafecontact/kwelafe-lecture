/* Schémas 2D à plat du cours « La biodiversité de La Réunion » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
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
function carteX(x,y,w,h,id,f,t1,t2,t3){return z(id,R(x,y,w,h,f,'#3a2a22',14)+T(x+w/2,y+h*.4,t1,{s:t3||26,h:0})+T(x+w/2,y+h*.72,t2,{s:11.5,w:600,h:0}))}

/* 1. Trois mots : endémique, indigène, exotique */
function mot(x,id,f,t1,t2,t3,e){return z(id,R(x,48,148,200,f,'#3a2a22',16)+T(x+74,96,e,{s:36,h:0})+T(x+74,138,t1,{s:16,h:0})+T(x+74,166,t2,{s:11.5,w:600,h:0})+T(x+74,184,t3,{s:11.5,w:600,h:0}))}
S.mots=svg(R(-10,-10,500,320,PAPIER)+T(240,28,'Trois mots pour parler des espèces',{s:15})+
 mot(14,'endemique','#dcebd2','Endémique','n\'existe qu\'ici,','nulle part ailleurs','🌿')+mot(166,'indigene','#cfe8f4','Indigène','arrivée seule,','vit aussi ailleurs','🕊️')+mot(318,'exotique','#f6e3b0','Exotique','apportée','par l\'humain','🧳')+
 T(240,276,'Beaucoup d\'espèces exotiques sont inoffensives. Quelques-unes deviennent envahissantes.',{s:11.5,w:600,h:0}),'Endémique, indigène et exotique');
K.mots=['Trois mots à retenir','Endémique : n\'existe qu\'à un endroit. Indigène : arrivée seule, vit aussi ailleurs. Exotique : apportée par l\'humain.'];

/* 2. Les étages */
function mx(y){return 240-1.18*(y-70)}
S.etages=svg(R(-10,-10,500,320,'#e6f1f8')+R(-10,262,500,60,'#8fd3e8')+
 z('lande',P('M240 70 L281 105 L199 105 Z','#d9c9a4','#6a5a3a')+T(240,98,'Landes',{s:11,h:0}))+
 z('montagne',P('M199 105 L281 105 L334 150 L146 150 Z','#6f9a6a','#3a5a38')+T(240,133,'Forêt de montagne',{s:11.5,c:'#fff',hc:'#2a4a28'}))+
 z('moyen',P('M146 150 L334 150 L399 205 L81 205 Z','#4f8a52','#2a4a28')+T(240,184,'Forêts humides',{s:12,c:'#fff',hc:'#2a4a28'}))+
 z('bas',P('M81 205 L399 205 L470 262 L10 262 Z','#b7c96a','#6a7a30')+T(240,240,'Littoral et bas',{s:12.5}))+
 T(240,26,'Les étages de végétation',{s:15})+T(70,88,'Plus haut :',{s:11.5,w:600,h:0})+T(70,104,'plus frais',{s:11.5,w:600,h:0})+
 T(424,88,'Plus bas :',{s:11.5,w:600,h:0})+T(424,104,'plus chaud',{s:11.5,w:600,h:0}),'Coupe de l\'île avec quatre étages : littoral et bas, forêts humides, forêt de montagne, landes d\'altitude');
K.etages=['Quatre étages','Du bord de mer au sommet : le littoral et les bas, les forêts humides, la forêt de montagne, puis les landes d\'altitude. Dessin simplifié, pas à l\'échelle.'];

/* 3. Des espèces uniques */
function sp(x,y,id,e,t1,t2){return z(id,R(x,y,142,104,'#fff','#3a2a22',14)+T(x+71,y+40,e,{s:30,h:0})+T(x+71,y+68,t1,{s:13,h:0})+T(x+71,y+88,t2,{s:10.5,w:600,h:0}))}
S.uniques=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Des espèces qu\'on ne voit qu\'ici',{s:15})+
 sp(14,42,'tuit','🐦','Tuit-tuit','petit oiseau des forêts')+sp(169,42,'petrel','🪽','Pétrels','oiseaux de mer')+sp(324,42,'gecko','🦎','Gecko vert','de Manapany')+
 sp(92,156,'plante','🌺','Plantes endémiques','plus d\'un quart des indigènes')+
 T(240,282,'Dessins simplifiés : ce ne sont pas les portraits scientifiques des espèces.',{s:11,w:600,h:0}),'Espèces de La Réunion : Tuit-tuit, pétrels, gecko vert de Manapany, plantes endémiques');
K.uniques=['Des trésors de l\'île','Le Tuit-tuit, les pétrels, le gecko vert de Manapany et de nombreuses plantes ne vivent qu\'ici. Dessin simplifié.'];

/* 4. Les menaces */
function mn(x,y,id,e,t1,t2){return z(id,R(x,y,142,104,'#fff','#3a2a22',14)+T(x+71,y+40,e,{s:30,h:0})+T(x+71,y+68,t1,{s:13,h:0})+T(x+71,y+88,t2,{s:10.5,w:600,h:0}))}
S.menaces=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Ce qui met la nature en danger',{s:15})+
 mn(14,42,'habitats','🪓','Milieux détruits','plus de 70 % perdus')+mn(169,42,'envahissantes','🌱','Envahissantes','1re cause de perte')+mn(324,42,'predateurs','🐀','Rats et chats','mangent oiseaux et poussins')+
 mn(92,156,'lumiere','💡','Lumières la nuit','attirent les jeunes pétrels')+
 T(240,282,'Chaque geste peut réduire une menace.',{s:12,w:600,h:0}),'Menaces : milieux détruits, espèces envahissantes, rats et chats, lumières la nuit');
K.menaces=['Quatre menaces','Les milieux détruits, les espèces envahissantes, les rats et chats introduits et les lumières de nuit mettent en danger la nature de l\'île.'];

/* 5. Les plantes envahissantes */
function pl(x,id,f,t1,t2,e){return z(id,R(x,52,142,170,f,'#3a2a22',16)+T(x+71,104,e,{s:34,h:0})+T(x+71,142,t1,{s:14,h:0})+T(x+71,170,'Origine :',{s:11,w:600,h:0})+T(x+71,190,t2,{s:12.5,h:0}))}
S.plantes=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Des plantes venues d\'ailleurs',{s:15})+
 pl(14,'vigne','#dcebd2','Vigne marronne','Thaïlande','🌿')+pl(169,'ajonc','#f6e3b0','Ajonc épineux','Europe de l\'Ouest','🌼')+pl(324,'bringellier','#e4d6ee','Bringellier marron','Brésil','🫐')+
 T(240,256,'Le goyavier-fraise et d\'autres plantes posent aussi problème.',{s:12,w:600,h:0})+T(240,278,'Dessins simplifiés, pas à l\'échelle.',{s:10.5,w:600,h:0}),'Vigne marronne (Thaïlande), ajonc épineux (Europe de l\'Ouest), bringellier marron (Brésil)');
K.plantes=['Des plantes venues d\'ailleurs','Vigne marronne (Thaïlande), ajonc épineux (Europe de l\'Ouest), bringellier marron (Brésil) : des plantes exotiques qui posent problème à La Réunion. Dessin simplifié.'];

/* 6. Les gestes de gardien */
function gs(x,y,id,e,t1,t2){return z(id,R(x,y,142,104,'#fff','#3a2a22',14)+T(x+71,y+40,e,{s:30,h:0})+T(x+71,y+68,t1,{s:13,h:0})+T(x+71,y+88,t2,{s:10.5,w:600,h:0}))}
S.gestes=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Mes gestes de gardien de l\'île',{s:15})+
 gs(14,42,'sentier','🥾','Sur le sentier','je ne cueille rien')+gs(169,42,'brosse','🧹','Je brosse','mes chaussures')+gs(324,42,'lumiere','💡','J\'éteins','les lumières inutiles')+
 gs(92,156,'animaux','🐈','Mes animaux','je ne les abandonne pas')+gs(246,156,'plantes','🌱','Au jardin','pas de plantes envahissantes')+
 T(240,282,'Chaque geste protège ce qui n\'existe qu\'ici.',{s:12.5}),'Gestes de gardien : sentier, brosse, lumières, animaux, plantes du jardin');
K.gestes=['Cinq gestes de gardien','Rester sur le sentier, brosser ses chaussures, éteindre les lumières inutiles, ne pas abandonner ses animaux, choisir des plantes non envahissantes.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
