/* Schémas 2D à plat du cours « Habiter La Réunion : vivre avec la nature et ses risques » (Kwélafé Éducation). Dessins simplifiés, pas à l'échelle. */
(function(){
var VB='viewBox="0 0 480 300"';
function svg(inner,label){return '<svg '+VB+' role="img" aria-label="'+label+'">'+inner+'</svg>'}
function R(x,y,w,h,f,s,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="1.6"':'')+'/>'}
function P(d,f,s,w){return '<path d="'+d+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||1.6)+'" stroke-linejoin="round"':'')+'/>'}
function C(x,y,r,f,s){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="1.5"':'')+'/>'}
function T(x,y,t,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.s||13)+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#3a2a22')+'" text-anchor="'+(o.a||'middle')+'" stroke="'+(o.hc||'#fff')+'" stroke-width="'+(o.h===0?0:3.2)+'" paint-order="stroke" stroke-linejoin="round">'+t+'</text>'}
function line(x1,y1,x2,y2,c,w,d){return '<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||1.6)+'" fill="none" stroke-linecap="round"'+(d?' stroke-dasharray="'+d+'"':'')+'/>'}
function arrow(x1,y1,x2,y2,c,w){var a=Math.atan2(y2-y1,x2-x1),h=9,f=function(n){return Math.round(n*10)/10};
  return line(x1,y1,x2,y2,c,w||3)+'<path d="M'+x2+' '+y2+' L'+f(x2-h*Math.cos(a-.5))+' '+f(y2-h*Math.sin(a-.5))+' M'+x2+' '+y2+' L'+f(x2-h*Math.cos(a+.5))+' '+f(y2-h*Math.sin(a+.5))+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||3)+'" fill="none" stroke-linecap="round"/>'}
function z(id,inner){return '<g class="z" data-z="'+id+'">'+inner+'</g>'}
var S={},K={};
var MER='#8fd3e8',TERRE='#a8d37a',ROCHE='#7a6a5e',CIEL='#e8f4fb';
var BLOB='M110 150 C110 90 170 50 240 50 C320 50 380 90 380 150 C380 215 320 255 240 255 C170 255 110 215 110 150 Z';

/* 1. Relief : coupe de l'île */
S.relief=svg(R(-10,-10,500,320,CIEL)+R(-10,236,500,70,MER)+
 P('M-10 236 L30 232 C70 226 90 200 110 160 C122 138 134 110 150 74 C158 66 164 66 172 74 C190 108 200 140 214 164 C226 180 238 192 252 190 C268 188 272 176 292 152 C306 136 318 124 336 120 C352 118 360 130 372 160 C386 196 410 226 440 234 L490 236 L490 300 L-10 300 Z',TERRE,'#5f9e45')+
 z('pn',P('M118 150 C128 124 138 100 150 74 C158 66 164 66 172 74 C182 98 194 126 206 152 Z','#8a7a6c','#5a4a40')+C(161,69,3,'#fff'))+
 z('cirque',P('M206 152 C214 164 226 180 238 188 C228 186 214 178 204 164 Z','#c9a46a','#7a5a2a')+P('M120 160 C132 176 150 186 164 186 L160 170 C146 170 134 164 126 150 Z','#c9a46a','#7a5a2a')+P('M168 170 L200 176 L192 186 L172 186 Z','#c9a46a','#7a5a2a'))+
 z('pf',P('M296 148 C312 130 326 120 340 119 C354 118 364 134 372 156 C360 150 350 148 340 150 C326 152 310 154 296 150 Z','#5a4a42','#2a201c')+C(340,121,5,'#ff7a2a'))+
 T(160,52,'Piton des Neiges',{s:12})+T(160,38,'environ 3 070 m',{s:11,w:600})+T(340,102,'Piton de la Fournaise',{s:12})+T(340,88,'environ 2 632 m',{s:11,w:600})+
 T(104,214,'Cirques',{s:12})+T(60,266,'Océan Indien',{s:12,c:'#14506a'})+T(440,266,'Océan Indien',{s:12,c:'#14506a'})+
 T(240,288,'Coupe très simplifiée (hauteurs agrandies)',{s:10.5,w:600,c:'#5a4a40',h:0}),'Coupe de l\'île : Piton des Neiges, cirques et Piton de la Fournaise');
K.relief=['Deux volcans, des cirques','Le Piton des Neiges est le plus haut, éteint. Le Piton de la Fournaise, plus bas, est actif. Les cirques sont des creux au pied du Piton des Neiges. Coupe très simplifiée.'];

/* 2. Climat : vue du dessus */
S.climat=svg(R(-10,-10,500,320,MER)+
 z('sousvent',P('M245 50 C170 50 110 90 110 150 C110 215 170 255 245 255 Z','#e8d9a0','#8a7a40'))+
 z('auvent',P('M245 50 C320 50 380 90 380 150 C380 215 320 255 245 255 Z','#7fbf7a','#2f6b3a'))+
 P('M245 50 L245 255','none','#fff',1.4)+
 T(176,136,'Côte sous',{s:13})+T(176,153,'le vent',{s:13})+T(176,172,'plus sèche',{s:11.5,w:600})+T(176,120,'☀',{s:22,h:0})+
 T(316,136,'Côte au vent',{s:13})+T(316,172,'très arrosée',{s:11.5,w:600})+T(316,120,'🌧',{s:20,h:0})+
 arrow(470,100,392,120,'#fff',4)+arrow(470,150,392,150,'#fff',4)+arrow(470,200,392,180,'#fff',4)+
 T(432,84,'Alizés',{s:13,c:'#fff',hc:'#14506a'})+T(432,226,'(vent venu de l\'est)',{s:10.5,c:'#fff',hc:'#14506a',w:600})+
 T(60,40,'N',{s:14,c:'#fff',hc:'#14506a'})+arrow(60,76,60,48,'#fff',3),'Vue du dessus : les alizés arrosent la côte est, la côte ouest est plus sèche');
K.climat=['Le vent et la pluie','Les alizés, chargés d\'humidité, arrivent par l\'est. Ils déposent leur pluie sur la côte au vent. L\'ouest, protégé par les montagnes, est plus sec.'];

/* 3. Les Bas, les mi-pentes, les Hauts */
S.etages=svg(R(-10,-10,500,320,CIEL)+R(-10,240,500,70,MER)+
 P('M-10 240 L20 238 C80 232 120 200 170 160 C210 126 250 96 290 74 C320 60 350 64 380 90 C410 120 440 160 470 200 L490 210 L490 240 Z',TERRE,'#5f9e45')+
 z('hauts',P('M232 108 C260 86 290 72 320 66 C350 62 372 76 392 100 C372 90 350 86 330 90 C300 96 270 104 232 128 Z','#b8a78a','#6a5a40')+T(312,58,'Les Hauts',{s:14}))+
 z('pentes',P('M130 188 C160 168 196 138 232 108 L232 128 C206 150 178 172 152 192 Z','#9ccf6a','#4f8a2e')+T(160,128,'Les mi-pentes',{s:13}))+
 z('bas',P('M-10 240 L20 238 C60 234 96 214 130 188 L152 192 C120 214 80 236 40 244 L-10 244 Z','#d8c98a','#8a7a40')+T(64,222,'Les Bas',{s:14}))+
 T(64,262,'près de la mer',{s:11,w:600,c:'#14506a'})+
 arrow(430,236,430,110,'#3a2a22',2.4)+T(448,176,'altitude',{s:11,a:'start'})+
 T(240,288,'Schéma simplifié : les limites exactes dépendent de la définition choisie',{s:10.5,w:600,c:'#5a4a40',h:0}),'Les Bas près de la mer, les mi-pentes et les Hauts en altitude');
K.etages=['Du bord de mer aux sommets','Les Bas sont près de la mer. Les Hauts sont en altitude. Entre les deux, les mi-pentes. Les limites exactes dépendent de la définition.'];

/* 4. Plan de l'Enclos */
S.enclos=svg(R(-10,-10,500,320,TERRE)+P('M350 -10 Q340 60 352 120 Q362 180 348 230 Q340 270 350 310 L490 310 L490 -10 Z',MER)+
 z('enclos',P('M120 70 L348 86 Q356 150 348 214 L120 232 Q100 150 120 70 Z','#c9b79a','#6a5240',3)+T(210,152,'Enclos Fouqué',{s:14})+C(165,150,16,'#3a2f2a')+C(165,150,7,'#ff7a2a'))+
 P('M258 100 L349 98 Q355 150 346 208 L258 214 Q246 156 258 100 Z','#5a4a42')+T(300,156,'Grand Brûlé',{s:12,c:'#fff',hc:'#2a201c'})+
 z('rn2',R(352,40,10,220,'#444','#222',3)+T(404,150,'Route',{s:12,c:'#fff',hc:'#14506a'})+T(404,166,'nationale 2',{s:12,c:'#fff',hc:'#14506a'}))+
 T(90,262,'Le volcan est ici',{s:11,w:600,a:'start'})+T(404,60,'Mer',{s:13,c:'#fff',hc:'#14506a'})+
 T(240,288,'Plan simplifié, pas à l\'échelle',{s:10.5,w:600,c:'#3a2a22',h:0}),'Plan simplifié de l\'Enclos Fouqué, du Grand Brûlé et de la route nationale 2');
K.enclos=['L\'Enclos et la route','La plupart des éruptions ont lieu dans l\'Enclos, ouvert vers la mer. La lave descend vers l\'est et peut couper la route nationale 2.'];

/* 5. Niveaux d'alerte volcan */
function boite(x,y,w,h,f,t1,t2,c){return R(x,y,w,h,f,'#3a2a22',12)+T(x+w/2,y+h/2-(t2?2:-5),t1,{s:13,c:c||'#fff',hc:'#3a2a22'})+(t2?T(x+w/2,y+h/2+14,t2,{s:10.5,w:600,c:c||'#fff',hc:'#3a2a22'}):'')}
S.niveaux=svg(R(-10,-10,500,320,'#fbf7ec')+
 boite(20,24,100,70,'#7fbf7a','Vigilance','Je me tiens informé')+arrow(122,59,148,59,'#3a2a22',3)+
 boite(150,24,100,70,'#f2c14e','Alerte 1','éruption proche','#3a2a22')+arrow(252,59,278,59,'#3a2a22',3)+
 boite(280,24,100,70,'#e0732a','Alerte 2','éruption en cours')+arrow(382,59,408,59,'#3a2a22',3)+
 boite(410,24,60,70,'#6aa0d0','Sauve-','garde')+
 T(330,128,'L\'Alerte 2 a trois cas :',{s:12})+
 boite(190,142,86,56,'#f4a640','2-1','dans l\'Enclos, sans menace')+boite(284,142,86,56,'#e0732a','2-2','menace directe ou indirecte')+boite(378,142,86,56,'#b8301f','2-3','hors de l\'Enclos')+
 T(240,236,'C\'est le préfet qui déclenche les niveaux d\'alerte.',{s:12.5})+T(240,256,'L\'Observatoire (OVPF) surveille et conseille.',{s:12.5}),'Niveaux d\'alerte du volcan : vigilance, alerte 1, alerte 2, sauvegarde');
K.niveaux=['Les niveaux d\'alerte du volcan','Vigilance, Alerte 1, Alerte 2 (avec trois cas), puis Sauvegarde. Le préfet décide, les scientifiques éclairent.'];

/* 6. Alertes cyclone */
function al(x,y,id,f,t1,t2,c){var g=R(x,y,146,84,f,'#3a2a22',14)+T(x+73,y+36,t1,{s:17,c:c||'#3a2a22',hc:c?'#3a2a22':'#fff'})+T(x+73,y+60,t2,{s:12.5,w:600,c:c||'#3a2a22',hc:c?'#3a2a22':'#fff'});return id?z(id,g):g}
S.alertes=svg(R(-10,-10,500,320,'#eaf2f7')+
 al(14,14,'', '#b8c2c8','Pré-alerte','24 à 72 h')+al(167,14,'jaune','#f2d23a','Jaune','je me prépare')+al(320,14,'orange','#f08a2a','Orange','effets attendus','#fff')+
 al(14,106,'rouge','#d03a2a','Rouge','je me confine','#fff')+al(167,106,'violette','#7a3aa0','Violette','danger exceptionnel','#fff')+al(320,106,'','#6aa0d0','Sauvegarde','la menace s\'éloigne')+
 R(14,206,452,80,'#fff','#e3dcc6',14)+T(240,236,'Rouge et violette : je reste à l\'abri, je ne sors pas.',{s:14})+T(240,264,'Numéros utiles : 15, 18, 17 ou 112.',{s:13,w:600}),'Les alertes cyclone de Météo-France, de la pré-alerte à la phase de sauvegarde');
K.alertes=['Les alertes cyclone','Pré-alerte, jaune, orange, rouge, violette, puis phase de sauvegarde. Les consignes précises sont données par la préfecture.'];

/* 7. Gestes cyclone */
function carteG(x,y,id,titre,sous,f,ok){return z(id,R(x,y,208,70,f,'#3a2a22',14)+T(x+104,y+30,titre,{s:13})+T(x+104,y+50,sous,{s:11,w:600}))}
S.gestes=svg(R(-10,-10,500,320,'#fbf7ec')+
 T(240,26,'Avant, pendant, après',{s:15})+
 carteG(20,44,'kit','Préparer mon kit','eau, lampe, radio','#dcebd2')+
 carteG(252,44,'abri','Rester à l\'abri','loin des fenêtres','#dcebd2')+
 carteG(20,126,'radio','Écouter la radio','pour suivre les consignes','#dcebd2')+
 carteG(252,126,'fil','Toucher un fil tombé','JAMAIS : danger de mort','#f6c9c0')+
 carteG(20,208,'toit','Monter sur le toit','JAMAIS pendant ni après','#f6c9c0')+
 carteG(252,208,'attendre','Attendre la fin de l\'alerte','avant de sortir','#dcebd2'),'Les gestes à faire et à éviter pendant un cyclone');
K.gestes=['Les bons gestes','Vert : à faire. Rose : à éviter absolument. Ne jamais toucher un fil électrique tombé, ne jamais monter sur le toit.'];

/* 8. Du haut de la montagne à la ravine */
S.sens=svg(R(-10,-10,500,320,'#eaf2f7')+
 R(16,40,130,150,'#c9d6e0','#3a2a22',14)+T(81,76,'Il pleut fort',{s:13})+T(81,94,'dans les Hauts',{s:13})+T(81,150,'🌧',{s:30,h:0})+
 arrow(150,115,176,115,'#3a2a22',3)+
 R(180,40,130,150,'#bcd9a0','#3a2a22',14)+T(245,76,'L\'eau dévale',{s:13})+T(245,94,'la pente',{s:13})+T(245,150,'⛰',{s:30,h:0})+
 arrow(314,115,340,115,'#3a2a22',3)+
 R(344,40,122,150,'#8fd3e8','#3a2a22',14)+T(405,76,'La ravine',{s:13})+T(405,94,'se remplit',{s:13})+T(405,150,'🌊',{s:30,h:0})+
 R(30,214,420,60,'#fff','#e3dcc6',14)+T(240,238,'L\'eau peut monter très vite,',{s:13})+T(240,258,'même s\'il ne pleut pas là où tu es.',{s:13}),'De la pluie dans les Hauts à la crue de la ravine');
K.sens=['La crue en trois temps','Il pleut dans les Hauts, l\'eau dévale la pente, la ravine se remplit en quelques minutes.'];

/* 9. Ravine et radier */
S.ravine=svg(R(-10,-10,500,320,CIEL)+
 z('berge',P('M-10 120 L120 120 L150 186 L150 300 L-10 300 Z','#a8d37a','#5f9e45')+P('M490 120 L360 120 L330 186 L330 300 L490 300 Z','#a8d37a','#5f9e45')+T(60,100,'Berge haute',{s:12})+T(60,116,'(sûre)',{s:11,w:600}))+
 z('ravine',P('M150 186 L330 186 L330 300 L150 300 Z','#5fb4d8')+P('M150 216 Q180 206 210 216 T270 216 T330 216 L330 300 L150 300 Z','#3a9ac4')+T(240,262,'Ravine en crue',{s:13,c:'#fff',hc:'#14506a'}))+
 z('radier',R(130,172,220,14,'#777','#333',4)+T(240,164,'Radier (route qui traverse)',{s:12}))+
 R(194,146,44,22,'#d03a2a','#3a2a22',6)+C(206,170,6,'#333')+C(228,170,6,'#333')+
 arrow(420,60,420,100,'#d03a2a',3)+T(420,48,'NON',{s:14,c:'#d03a2a'}),'Un radier au-dessus d\'une ravine qui se remplit');
K.ravine=['Le radier','Un radier est une route qui traverse le lit d\'une ravine. Quand l\'eau monte, il est dangereux, même pour une voiture.'];

/* 10. Le kit d'urgence */
function objet(x,y,id,t1,t2,f){return z(id,R(x,y,130,92,f,'#3a2a22',14)+T(x+65,y+40,t1,{s:13})+T(x+65,y+60,t2,{s:10.5,w:600}))}
S.kit=svg(R(-10,-10,500,320,'#fbf7ec')+T(240,28,'Mon kit pour 3 jours',{s:15})+
 objet(18,46,'eau','Eau','6 L par personne','#cfe8f4')+objet(175,46,'radio','Radio à piles','sans électricité','#f6e3b0')+objet(332,46,'lampe','Lampe','et piles de rechange','#f6e3b0')+
 objet(18,156,'secours','Trousse','de secours','#f6c9c0')+objet(175,156,'nourriture','Nourriture','sans cuisson','#dcebd2')+objet(332,156,'papiers','Papiers','copiés, clés, argent','#e4d6ee')+
 T(240,276,'À vérifier deux fois par an',{s:12}),'Le kit d\'urgence pour trois jours');
K.kit=['Le kit d\'urgence','Eau, nourriture sans cuisson, radio à piles, lampe, trousse de secours, papiers. Il se vérifie deux fois par an.'];

/* 11. Le Parc national */
S.parc=svg(R(-10,-10,500,320,MER)+
 z('adhesion',P(BLOB,'#b9dc9a','#5f9e45',2))+
 z('coeur',P('M196 112 C214 84 292 86 312 126 C328 164 296 214 246 214 C204 210 178 150 196 112 Z','#3f8a4c','#1f5a2a',2.4)+T(250,152,'Cœur du Parc',{s:13,c:'#fff',hc:'#1f5a2a'}))+
 T(150,230,'Aire d\'adhésion',{s:12})+T(150,246,'(communes partenaires)',{s:10.5,w:600})+
 T(240,288,'Schéma simplifié, pas à l\'échelle',{s:10.5,w:600,c:'#fff',hc:'#14506a'}),'Schéma du Parc national : le cœur et l\'aire d\'adhésion');
K.parc=['Le Parc national','Créé en 2007, il protège le cœur de l\'île, les forêts et les sommets, et travaille avec les communes de son aire d\'adhésion.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
