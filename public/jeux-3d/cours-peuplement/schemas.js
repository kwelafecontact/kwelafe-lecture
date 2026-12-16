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
var MER='#8fd3e8',TERRE='#a8d37a',CIEL='#e8f4fb',PAPIER='#fbf7ec';

/* 1. Frise chronologique */
S.frise=(function(){
  var ev=[[34,'1638','prise de possession','',''],[98,'1663','premiers habitants','e1663','#f2c14e'],[162,'1715','le café','','' ],[226,'1764','le roi rachète l\'île','',''],[290,'1794','La Réunion','',''],[354,'1848','la liberté','e1848','#7fbf7a'],[418,'1882','fin de l\'engagisme indien','e1882','#6aa0d0']];
  var o=R(-10,-10,500,320,PAPIER)+arrow(10,150,470,150,'#3a2a22',4);
  ev.forEach(function(e,i){var up=i%2===0,y=up?112:188;
    var g=line(e[0],150,e[0],up?126:174,'#3a2a22',2)+C(e[0],150,9,e[4]||'#d8c98a','#3a2a22')+R(e[0]-36,up?y-34:y,72,34,'#fff','#e3dcc6',8)+T(e[0],up?y-18:y+15,e[1],{s:14,h:0})+T(e[0],up?y-5:y+29,e[2].length>16?e[2].slice(0,e[2].lastIndexOf(' ',16)):e[2],{s:9.5,w:600,h:0});
    if(e[2].length>16){g+=T(e[0],up?y+7:y+41,e[2].slice(e[2].lastIndexOf(' ',16)+1),{s:9.5,w:600,h:0})}
    o+=e[3]?z(e[3],g):g});
  o+=T(240,26,'Quelques dates repères',{s:15})+T(240,282,'Les premières dates varient un peu selon les sources',{s:10.5,w:600,c:'#5a4a40',h:0});
  return svg(o,'Frise : 1638, 1663, 1715, 1764, 1794, 1848, 1882');
})();
K.frise=['Quelques dates repères','De la prise de possession en 1638 à la fin officielle de l\'engagisme indien en 1882. Les premières dates varient un peu selon les sources.'];

/* Carte de l'océan Indien */
function carte(mode){
  var o=R(-10,-10,500,320,MER)+'<g fill="#fff" opacity=".18"><ellipse cx="240" cy="250" rx="90" ry="8"/></g>';
  o+=z('afrique',P('M-10 40 C40 30 70 60 80 110 C90 160 70 220 40 262 L-10 282 Z','#b9a46a','#6a5a2a')+T(30,150,'Afrique',{s:13}));
  o+=z('madagascar',P('M150 120 C175 110 198 140 192 192 C186 232 162 242 150 222 C140 190 140 150 150 120 Z','#9ccf6a','#4f8a2e')+T(168,176,'Madagascar',{s:11.5}));
  o+=z('inde',P('M222 -10 L352 -10 C352 40 332 80 300 104 C270 80 236 40 222 -10 Z','#e0b25a','#8a6a2a')+T(288,40,'Inde',{s:14}));
  o+=z('chine',P('M372 -10 L490 -10 L490 72 C450 82 410 62 372 -10 Z','#d9a0a0','#8a4a4a')+T(440,30,'Chine',{s:14}));
  o+=C(112,96,4,'#9ccf6a','#4f8a2e')+C(124,104,3.5,'#9ccf6a','#4f8a2e')+T(112,126,'Comores',{s:9.5,w:600});
  o+=z('reunion',C(290,214,9,'#3f8a4c','#1f5a2a')+T(290,242,'La Réunion',{s:13}))+C(336,204,5,'#9ccf6a','#4f8a2e')+T(344,194,'Maurice',{s:9.5,w:600,a:'start'})+C(402,198,3.5,'#9ccf6a','#4f8a2e')+T(398,186,'Rodrigues',{s:9.5,w:600});
  if(mode==='escale'){o+=arrow(84,140,222,66,'#fff',3.2,'7 6')+T(240,288,'Carte très simplifiée (la flèche montre une route du commerce)',{s:10.5,w:600,c:'#fff',hc:'#14506a',h:0})}
  else{o+=arrow(298,106,292,200,'#fff',3.5)+arrow(432,66,302,208,'#fff',3.5)+arrow(84,176,278,214,'#fff',3.5)+arrow(190,190,278,216,'#fff',3.5)+arrow(122,112,278,208,'#fff',3)+T(240,288,'Les routes des engagés (carte très simplifiée)',{s:10.5,w:600,c:'#fff',hc:'#14506a',h:0})}
  return svg(o,mode==='escale'?'Carte de l\'océan Indien : La Réunion, Madagascar, Afrique, Inde':'Carte : d\'où venaient les engagés');
}
S.escale=carte('escale');K.escale=['Une île sur les routes','La Réunion se trouve dans l\'océan Indien, à l\'est de Madagascar. C\'était une escale sur les routes du commerce. Carte très simplifiée.'];
S.origines=carte('engages');K.origines=['D\'où venaient les engagés','De l\'Inde surtout, mais aussi de Chine, d\'Afrique, de Madagascar, des Comores et d\'autres îles. Carte très simplifiée.'];

/* 3. 1663 : les premiers habitants */
S.premiers=svg(R(-10,-10,500,320,CIEL)+R(-10,190,500,120,MER)+
 P('M250 190 L300 120 L340 150 L380 96 L430 150 L490 190 Z','#8a7a6c','#5a4a40')+P('M250 190 L490 190 L490 206 L250 206 Z',TERRE)+
 z('montagne',P('M300 120 L340 150 L380 96 L420 140 L380 190 L310 190 Z','#7a8f5a','#4a5a3a')+T(360,166,'Les montagnes',{s:12,c:'#fff',hc:'#2a3a2a'}))+
 P('M40 196 L190 196 L170 232 L60 232 Z','#9a6a3a','#5a3a1a')+line(115,196,115,140,'#5a3a1a',3)+P('M115 142 L165 190 L115 190 Z','#fff','#bbb')+
 z('francais',C(80,180,7,'#3a5a9a')+C(94,180,7,'#3a5a9a')+T(87,164,'2 Français',{s:10.5}))+
 z('malgaches',[0,1,2,3,4,5,6,7,8,9].map(function(i){return C(128+(i%5)*14,176+Math.floor(i/5)*14,6,'#b8742a')}).join('')+T(162,150,'10 Malgaches',{s:10.5,a:'middle'}))+
 arrow(196,188,262,172,'#fff',3.2)+T(240,262,'1663 : arrivée près de Saint-Paul',{s:12})+T(240,280,'Schéma simplifié',{s:10.5,w:600,c:'#5a4a40',h:0}),'Arrivée de Louis Payen, d\'un autre Français et de dix Malgaches en 1663');
K.premiers=['1663 : les premiers habitants','Louis Payen arrive de Madagascar avec un autre Français et dix Malgaches. Les Malgaches se révoltent vite et s\'enfuient dans les montagnes. Dessin simplifié.'];

/* 4. Les chiffres de l'esclavage */
function barres(titre,data,note,label){
  var o=R(-10,-10,500,320,PAPIER)+T(240,26,titre,{s:15})+line(30,250,450,250,'#3a2a22',2);
  var max=data.reduce(function(m,d){return Math.max(m,d[1])},0),n=data.length,w=70,gap=(420-n*w)/(n+1);
  data.forEach(function(d,i){var x=30+gap+i*(w+gap),h=Math.max(5,Math.round(d[1]/max*170));
    o+=z(d[3],R(x,250-h,w,h,d[4],'#3a2a22',6)+T(x+w/2,250-h-8,d[2],{s:13})+T(x+w/2,270,d[0],{s:12,h:0}))});
  o+=T(240,290,note,{s:10.5,w:600,c:'#5a4a40',h:0});
  return svg(o,label);
}
S.esclaves=barres('Personnes réduites en esclavage à Bourbon',[['en 1713',633,'633','b1713','#d8c98a'],['en 1764',18000,'18 000','b1764','#e0a45a'],['vers 1810',71000,'environ 71 000','b1810','#c05a3a']],'Chiffres arrondis, venant de plusieurs sources','Barres : le nombre de personnes réduites en esclavage augmente entre 1713, 1764 et 1810');
K.esclaves=['De plus en plus nombreux','En un siècle, le nombre de personnes réduites en esclavage passe de quelques centaines à plusieurs dizaines de milliers.'];

/* 5. Les marrons */
S.marrons=svg(R(-10,-10,500,320,CIEL)+
 P('M-10 300 L-10 200 C60 190 110 150 160 120 C200 96 230 70 260 50 C290 36 320 52 350 90 C390 140 440 180 490 196 L490 300 Z','#8a7a6c','#5a4a40')+
 z('hauts',P('M200 106 C230 78 262 52 286 50 C316 52 344 80 368 116 C340 112 310 114 290 124 C262 134 230 130 200 106 Z','#7a8f5a','#4a5a3a')+T(284,40,'Les Hauts',{s:13}))+
 z('caverne',P('M228 200 C228 172 268 172 268 200 Z','#2a2420','#1a1410',2)+T(248,168,'Caverne',{s:12})+T(248,152,'(abri)',{s:10.5,w:600}))+
 z('plantation',R(30,236,200,50,'#d8c98a','#8a7a40',8)+[0,1,2,3,4,5,6,7].map(function(i){return line(46+i*24,282,46+i*24,244,'#5f9e45',4)}).join('')+T(130,230,'Champs de canne',{s:12})+T(130,296,'',{s:1}))+
 arrow(150,246,236,204,'#fff',3.2,'6 5')+T(360,236,'Les marrons s\'enfuient',{s:12})+T(360,254,'vers les montagnes',{s:12}),'Des marrons quittent les champs et se réfugient dans des cavernes des Hauts');
K.marrons=['Marronnage','Des personnes réduites en esclavage s\'échappaient des champs et se cachaient dans les montagnes et les cavernes. On les appelle les marrons. Dessin simplifié.'];

/* 6. Abolition */
function jalon(x,y,id,f,t1,t2,t3){return z(id,R(x,y,140,150,f,'#3a2a22',14)+T(x+70,y+36,t1,{s:17})+T(x+70,y+68,t2,{s:12.5,w:600})+T(x+70,y+88,t3,{s:12.5,w:600}))}
S.abolition=svg(R(-10,-10,500,320,PAPIER)+
 jalon(14,34,'avril','#dcebd2','Avril','27 avril 1848','décret à Paris')+arrow(158,109,172,109,'#3a2a22',3)+
 jalon(170,34,'oct','#f6e3b0','Octobre','Sarda Garriga arrive','à Saint-Denis')+arrow(314,109,328,109,'#3a2a22',3)+
 jalon(326,34,'dec','#f2c14e','20 décembre','1848 : la liberté','à La Réunion')+
 R(14,208,452,64,'#fff','#e3dcc6',14)+T(240,236,'Environ 62 000 personnes deviennent libres.',{s:14})+T(240,258,'Aujourd\'hui, le 20 décembre est férié à La Réunion.',{s:12.5,w:600}),'De l\'avril 1848 à Paris au 20 décembre 1848 à La Réunion');
K.abolition=['Vers la liberté','Le décret est pris à Paris en avril 1848. Il arrive à La Réunion en octobre et s\'applique le 20 décembre 1848.'];

/* 7. Les engagés (barres) */
S.engages=barres('Engagés arrivés de 1848 à 1860',[['Indiens',37777,'37 777','indiens','#e0b25a'],['Africains',26748,'26 748','africains','#b9a46a'],['Chinois',423,'423','chinois','#d9a0a0']],'Source : travaux d\'historiens, chiffres arrondis à vérifier','Barres : engagés indiens, africains et chinois arrivés à La Réunion entre 1848 et 1860');
K.engages=['Les engagés de 1848 à 1860','Pendant ces douze années, la grande majorité des engagés vient d\'Inde et d\'Afrique. Peu viennent de Chine.'];

/* 8. Les communautés */
function com(x,y,id,f,t1,t2){return z(id,R(x,y,142,80,f,'#3a2a22',14)+T(x+71,y+34,t1,{s:14})+T(x+71,y+56,t2,{s:10.5,w:600}))}
S.communautes=svg(R(-10,-10,500,320,PAPIER)+T(240,26,'Des origines multiples',{s:15})+
 com(14,44,'malbars','#f6e3b0','Malbars','Sud de l\'Inde')+com(169,44,'zarabes','#dcebd2','Zarabes','Gujarat, musulmans')+com(324,44,'chinois','#f6c9c0','Chinois','Canton, Chine')+
 com(14,140,'afrique','#e8d6b0','Afrique et','Madagascar')+com(169,140,'europe','#cfe8f4','Européens','France, surtout')+com(324,140,'comores','#e4d6ee','Comoriens','et autres îles')+
 T(240,262,'Tous ont construit l\'île d\'aujourd\'hui.',{s:13}),'Les grandes origines des habitants de La Réunion');
K.communautes=['Des origines multiples','Les habitants de La Réunion ont des origines très variées. Ces mots désignent des groupes ; on les emploie avec respect.'];

/* 9. Des fêtes */
function fet(x,id,f,t1,t2,t3){return z(id,R(x,40,142,150,f,'#3a2a22',14)+T(x+71,84,t1,{s:14})+T(x+71,112,t2,{s:11,w:600})+T(x+71,130,t3,{s:11,w:600}))}
S.fete=svg(R(-10,-10,500,320,PAPIER)+
 fet(14,'liberte','#f2c14e','20 décembre','Fèt la liberté','(fête des Cafres)')+fet(169,'dipavali','#f6e3b0','Dipavali','la fête','des lumières')+fet(324,'nouvelan','#f6c9c0','Nouvel An','chinois','lanternes et danses')+
 R(14,214,452,56,'#fff','#e3dcc6',14)+T(240,238,'Chaque communauté partage ses fêtes avec les autres.',{s:13})+T(240,258,'Dates variables selon le calendrier de chaque fête.',{s:11,w:600}),'Fêtes de La Réunion : le 20 décembre, Dipavali, le Nouvel An chinois');
K.fete=['Des fêtes partagées','Le 20 décembre, Dipavali, le Nouvel An chinois : des fêtes de toutes les origines que l\'île partage.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
