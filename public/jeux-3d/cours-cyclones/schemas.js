/* Schémas du cours « Les cyclones à La Réunion » (Kwélafé Éducation). Illustrations (dossier img/) avec zones cliquables posées dessus. Illustrations, pas à l'échelle. */
(function(){
function svg(img,inner,label,W,H){var sc=480/W,vh=Math.round(H*sc*10)/10;return '<svg viewBox="0 0 480 '+vh+'" role="img" aria-label="'+label+'"><image href="img/'+img+'.webp" xlink:href="img/'+img+'.webp" x="0" y="0" width="480" height="'+vh+'" preserveAspectRatio="xMidYMid slice"/><g transform="scale('+Math.round(sc*10000)/10000+')">'+inner+'</g></svg>'}
function poly(pts){return '<polygon class="zf" points="'+pts+'" fill="#fff" fill-opacity="0"/>'}
function zpath(d){return '<path class="zf" fill-rule="evenodd" d="'+d+'" fill="#fff" fill-opacity="0"/>'}
function z(id,inner){return '<g class="z" data-z="'+id+'">'+inner+'</g>'}
function txt(x,y,t,s,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#3a2a22')+'" text-anchor="'+(o.a||'middle')+'">'+t+'</text>'}
function R(x,y,w,h,f,s,rx,sw){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="'+(sw||3)+'"':'')+'/>'}
function ell(cx,cy,rx,ry){var r='M'+(cx-rx)+' '+cy+' a'+rx+' '+ry+' 0 1 0 '+(2*rx)+' 0 a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0 Z';return r}
/* étiquette : nom (masqué pendant les activités) ou texte utile (fix) */
function pill(x,y,l1,l2,o){o=o||{};var f1=o.s||50,f2=o.s2||38,L=l2?(Array.isArray(l2)?l2:[l2]):[],n=L.length,mx=0;L.forEach(function(t){mx=Math.max(mx,t.length*f2*.5)});
  var w=Math.max(l1.length*f1*.56,mx)+64,h=f1+n*(f2+8)+(n?44:40);
  var r='<g class="'+(o.fix?'fix':'lab')+'" pointer-events="none"><rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="'+Math.min(h/2,34)+'" fill="rgba(255,253,245,.93)" stroke="#3a2a22" stroke-width="3"/>';
  var ty=y-h/2+f1+18;
  r+=txt(x,ty,l1,f1);
  L.forEach(function(t,i){r+=txt(x,ty+(i+1)*(f2+8)-2,t,f2,{w:600})});
  return r+'</g>'}
function line(x1,y1,x2,y2){return '<path class="lab" d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="#fffdf5" stroke-width="9" stroke-linecap="round" stroke-dasharray="3 18" fill="none" pointer-events="none"/>'}
var S={},K={};

/* 1. Anatomie d'un cyclone, vu du ciel */
S.anatomie=svg('anatomie',
 z('bandes',zpath('M0 0 H1586 V992 H0 Z '+ell(735,440,430,350)+' '+ell(1445,850,130,100)))+
 z('mur',zpath(ell(735,440,430,350)+' '+ell(705,430,85,72)))+
 z('oeil',poly('705,350 760,365 790,420 770,480 705,505 645,485 620,430 645,375'))+
 line(1000,330,775,415)+pill(1130,300,'Œil','calme trompeur',{s:48})+
 line(520,690,600,610)+pill(420,760,'Mur de l\'œil','vents les plus violents',{s:48})+
 pill(1250,110,'Bandes de nuages','qui apportent la pluie',{s:44}),
 'Cyclone vu du ciel : œil, mur de l\'œil, bandes de pluie',1586,992);
K.anatomie=['Un cyclone vu du ciel','Au centre, l\'œil est calme en apparence. Autour, le mur de l\'œil concentre les vents et les pluies les plus violents, puis viennent les bandes de nuages. Illustration, pas à l\'échelle.'];

/* 2. Quand et comment ? */
(function(){var m=['J','F','M','A','M','J','J','A','S','O','N','D'],h='',i;
 for(i=0;i<12;i++){var on=(i<4||i>9);h+=R(785+i*64,90,58,62,on?'#f0903a':'#e9e4d6','#3a2a22',10,3)+txt(814+i*64,134,m[i],38,{c:on?'#fff':'#3a2a22'})}
 var bars=[[900,60,'100'],[1060,95,'150'],[1220,135,'212'],[1380,175,'277']],b='';
 for(i=0;i<4;i++){var q=bars[i];b+=R(q[0],930-q[1],110,q[1],'#b4412f','#3a2a22',8,3)+txt(q[0]+55,930-q[1]-14,q[2],40)}
 S.saison=svg('saison',
  z('saison',R(770,50,810,190,'rgba(255,253,245,.92)','#3a2a22',26,4)+h+txt(1175,214,'Novembre à avril environ',34,{w:600})+'<polygon class="zf" points="770,50 1580,50 1580,240 770,240" fill="#fff" fill-opacity="0"/>')+
  z('mer',R(1220,270,350,310,'rgba(255,253,245,.92)','#3a2a22',26,4)+R(1380,290,34,180,'#fff','#3a2a22',17,3)+R(1389,390,16,92,'#d9473d')+'<circle cx="1397" cy="494" r="30" fill="#d9473d" stroke="#3a2a22" stroke-width="3"/>'+'<g class="lab">'+txt(1397,570,'26,5 °C',42)+'</g>'+'<polygon class="zf" points="1220,270 1570,270 1570,580 1220,580" fill="#fff" fill-opacity="0"/>')+
  z('vent',R(860,610,720,350,'rgba(255,253,245,.92)','#3a2a22',26,4)+b+'<g class="fix">'+txt(1220,664,'Vitesse du vent (km/h)',36,{w:600})+'</g>'+'<polygon class="zf" points="860,610 1580,610 1580,960 860,960" fill="#fff" fill-opacity="0"/>'),
  'Mois de la saison cyclonique, température de la mer et échelle du vent',1585,992)})();
K.saison=['Quand et comment ?','Les cyclones se forment surtout de novembre à avril, quand la mer dépasse 26,5 °C. Le vent se mesure en km/h : 100 km/h déracine des arbres, 277 km/h est la rafale record de l\'île. Illustration, pas à l\'échelle.'];

/* 3. Records de pluie */
S.records=svg('records',
 z('j1',poly('220,245 500,245 440,340 435,840 460,885 260,885 290,840 285,340'))+
 z('j3',poly('650,245 920,245 860,350 860,840 890,885 685,885 715,840 715,350'))+
 z('j10',poly('1075,245 1345,245 1285,345 1285,840 1315,885 1110,885 1140,840 1140,345'))+
 pill(360,175,'24 heures',null,{s:46,fix:1})+pill(785,175,'72 heures',null,{s:46,fix:1})+pill(1210,175,'10 jours',null,{s:46,fix:1})+
 pill(360,925,'1 825 mm','Denise, 1966',{s:44,s2:32})+pill(785,925,'3 929 mm','Gamède, 2007',{s:44,s2:32})+pill(1210,925,'5 678 mm','Hyacinthe, 1980',{s:44,s2:32}),
 'Trois pluviomètres : records de pluie sur 24 heures, 72 heures et 10 jours',1585,992);
K.records=['Records de pluie','1 825 mm en 24 heures (Denise, 1966), 3 929 mm en 72 heures (Gamède, 2007), 5 678 mm en 10 jours (Hyacinthe, 1980). Plus le pluviomètre est rempli, plus il est tombé d\'eau. Illustration, pas à l\'échelle.'];

/* 4. Les cinq alertes */
S.alertes=svg('alertes',
 z('jaune',poly('85,185 365,185 365,445 112,445 112,885 85,885'))+
 z('orange',poly('375,195 655,195 655,445 405,445 405,885 375,885'))+
 z('rouge',poly('675,195 960,195 960,445 705,445 705,885 675,885'))+
 z('violette',poly('965,195 1260,195 1260,445 995,445 995,885 965,885'))+
 z('sauve',poly('1265,195 1575,195 1575,455 1295,455 1295,885 1265,885'))+
 pill(250,540,'Pré-alerte','jaune',{s:44})+pill(525,540,'Alerte','orange',{s:44})+pill(820,540,'Alerte','rouge',{s:44})+pill(1115,540,'Alerte','violette',{s:44})+pill(1410,540,'Phase de','sauvegarde',{s:44})+
 pill(250,690,'Je','m\'informe',{s:40,fix:1})+pill(525,690,'Je me','prépare',{s:40,fix:1})+pill(820,690,'Je me','confine',{s:40,fix:1})+pill(1115,690,'Je reste','confiné',{s:40,fix:1})+pill(1410,690,'J\'attends','les consignes',{s:40,fix:1}),
 'Cinq phases : pré-alerte jaune, orange, rouge, violette, sauvegarde',1586,992);
K.alertes=['Les cinq alertes','Pré-alerte jaune (je m\'informe), alerte orange (je me prépare), alerte rouge (je me confine), alerte violette (je reste confiné), puis phase de sauvegarde (j\'attends les consignes). Illustration.'];

/* 5. Préparer la famille */
S.kit=svg('kit',
 z('kit',poly('0,0 665,0 545,793 0,793'))+
 z('cour',poly('690,0 1355,0 1225,793 565,793'))+
 z('kaz',poly('1375,0 1983,0 1983,793 1245,793'))+
 pill(300,95,'Le kit',null,{s:60})+pill(1000,95,'La cour rangée',null,{s:60})+pill(1680,95,'La kaz fermée',null,{s:60}),
 'Kit de secours, cour rangée et kaz fermée',1983,793);
K.kit=['Préparer la famille','Avant l\'alerte, on prépare un kit, on range ou on attache ce que le vent peut emporter et on ferme la kaz. Illustration.'];

/* 6. Après le cyclone */
S.apres=svg('apres',
 z('ravine',poly('0,0 705,0 530,793 0,793'))+
 z('fil',poly('730,0 1350,0 1215,793 555,793'))+
 z('voisin',poly('1375,0 1983,0 1983,793 1230,793'))+
 pill(330,720,'Ravine en crue',null,{s:56})+pill(1000,720,'Fil à terre',null,{s:56})+pill(1680,725,'Entraide',null,{s:56}),
 'Après le cyclone : ravine en crue, fil à terre, entraide',1983,793);
K.apres=['Après le cyclone','On ne traverse pas une ravine en crue, on s\'éloigne d\'un fil électrique à terre et on aide ses voisins. Illustration.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
