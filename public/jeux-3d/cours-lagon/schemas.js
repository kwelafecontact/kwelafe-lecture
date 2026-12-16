/* Schémas du cours « Le lagon et les récifs coralliens de La Réunion » (Kwélafé Éducation). Illustrations (dossier img/) avec zones cliquables posées dessus. Illustrations, pas à l'échelle. */
(function(){
var VB='viewBox="0 0 480 300"',SC=0.3028;
function svg(img,inner,label){return '<svg '+VB+' role="img" aria-label="'+label+'"><image href="img/'+img+'.webp" xlink:href="img/'+img+'.webp" x="0" y="0" width="480" height="300" preserveAspectRatio="xMidYMid slice"/><g transform="scale('+SC+')">'+inner+'</g></svg>'}
function poly(pts){return '<polygon class="zf" points="'+pts+'" fill="#fff" fill-opacity="0"/>'}
function z(id,inner){return '<g class="z" data-z="'+id+'">'+inner+'</g>'}
function txt(x,y,t,s,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#3a2a22')+'" text-anchor="'+(o.a||'middle')+'">'+t+'</text>'}
/* étiquette : nom (masqué pendant les activités) ou texte utile (fix) */
function pill(x,y,l1,l2,o){o=o||{};var f1=o.s||50,f2=38,L=l2?(Array.isArray(l2)?l2:[l2]):[],n=L.length,mx=0;L.forEach(function(t){mx=Math.max(mx,t.length*f2*.5)});
  var w=Math.max(l1.length*f1*.56,mx)+(o.dot?96:64),h=f1+n*(f2+8)+(n?44:40);
  var r='<g class="'+(o.fix?'fix':'lab')+'" pointer-events="none"><rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="'+Math.min(h/2,34)+'" fill="rgba(255,253,245,.93)" stroke="#3a2a22" stroke-width="3"/>';
  if(o.dot)r+='<circle cx="'+(x-w/2+44)+'" cy="'+(y-h/2+f1/2+22)+'" r="20" fill="'+o.dot+'" stroke="#3a2a22" stroke-width="3"/>';
  var tx=x+(o.dot?24:0),ty=y-h/2+f1+18;
  r+=txt(tx,ty,l1,f1);
  L.forEach(function(t,i){r+=txt(tx,ty+(i+1)*(f2+8)-2,t,f2,{w:600})});
  return r+'</g>'}
var S={},K={};

/* 1. Le corail : polype, algues, squelette */
S.corail=svg('corail',
 z('squelette',poly('0,800 230,740 300,690 820,690 900,760 960,830 1010,992 0,992'))+
 z('polype',poly('60,160 300,15 700,15 1140,150 1140,410 960,470 840,690 300,690 200,520 130,330'))+
 z('algue',poly('290,370 480,370 480,670 290,670')+poly('660,370 850,370 850,650 660,650'))+
 pill(620,80,'Polype')+pill(640,880,'Squelette de calcaire')+pill(580,520,'Algues',null,{s:44}),
 'Un polype de corail avec ses algues microscopiques et son squelette de calcaire');
K.corail=['Un corail : un animal et ses algues','Le polype est un petit animal. Il héberge des algues microscopiques, les zooxanthelles, qui lui donnent couleur et énergie, et repose sur un squelette de calcaire. Illustration.'];

/* 2. Coupe du récif frangeant */
S.coupe=svg('coupe',
 z('plage',poly('0,330 380,340 330,420 130,470 0,505'))+
 z('lagon',poly('0,520 130,470 330,430 560,400 770,420 780,520 760,680 500,735 150,705 10,600'))+
 z('platier',poly('770,370 950,350 1200,360 1290,405 1160,485 1060,560 1000,700 780,710 760,520 760,430'))+
 z('pente',poly('1130,500 1300,430 1585,440 1585,992 1100,992 1000,700 1050,560'))+
 pill(190,395,'Plage')+pill(440,575,'Lagon','peu profond, environ 1 m',{s:50})+pill(1030,430,'Platier')+pill(1390,730,'Pente externe','6 à 10 m et plus',{s:50}),
 'Coupe du récif frangeant : plage, lagon, platier, pente externe');
K.coupe=['Du rivage au large','De la plage vers le large : le lagon, peu profond et sableux, le platier de corail presque à fleur d\'eau, puis la pente externe qui descend. La houle vient du large. Illustration, pas à l\'échelle.'];

/* 3. La vie du récif */
S.vie=svg('vie',
 z('herbier',poly('30,200 300,190 560,330 560,520 520,880 300,920 30,900'))+
 z('herbivore',poly('480,330 560,400 700,360 870,430 960,560 940,640 780,650 700,590 600,560 500,490'))+
 z('merou',poly('1170,300 1330,280 1500,290 1585,330 1585,490 1380,520 1220,480 1160,420'))+
 pill(290,780,'Herbier')+pill(720,720,'Poisson herbivore','il broute les algues',{s:50})+pill(1380,560,'Mérou','grand prédateur',{s:50}),
 'Herbier, poisson herbivore et mérou dans le lagon');
K.vie=['Qui vit dans le lagon ?','Un herbier de plantes marines, un poisson herbivore qui broute les algues et un mérou, grand prédateur. Illustration.'];

/* 4. Corail sain, blanchi, mort + taux 2025 */
S.blanc=svg('blanc',
 z('sain',poly('10,520 120,380 330,355 550,420 550,780 300,830 40,780'))+
 z('blanchi',poly('560,500 700,400 900,385 1060,520 1060,760 800,830 560,780'))+
 z('mort',poly('1075,540 1200,420 1400,395 1560,540 1570,760 1300,830 1090,780'))+
 pill(290,880,'Sain','plein de couleurs',{s:50})+pill(810,880,'Blanchi','affaibli, encore vivant',{s:50})+pill(1320,880,'Mort','couvert d\'algues',{s:50})+
 '<g class="fix" pointer-events="none"><path d="M330 322 L740 322" stroke="#fff" stroke-width="26" stroke-linecap="round"/><path d="M330 322 L720 322 M720 322 L688 292 M720 322 L688 352" stroke="#d9473d" stroke-width="14" fill="none" stroke-linecap="round"/></g>'+
 pill(540,250,'eau > 30 °C',null,{fix:1,s:46})+
 z('taux','<rect x="740" y="30" width="820" height="300" rx="34" fill="rgba(251,247,236,.94)" stroke="#3a2a22" stroke-width="3"/>'+
   txt(1150,92,'Blanchissement de 2025',46)+
   txt(1100,170,'Pentes externes',36,{a:'end',w:600})+'<rect x="1120" y="132" width="280" height="50" rx="12" fill="#e3ebf0"/><rect x="1120" y="132" width="218" height="50" rx="12" fill="#4a8ab8" stroke="#2a6a98" stroke-width="3"/>'+txt(1352,170,'78 %',44,{a:'start'})+
   txt(1100,262,'Platiers',36,{a:'end',w:600})+'<rect x="1120" y="224" width="280" height="50" rx="12" fill="#e3ebf0"/><rect x="1120" y="224" width="151" height="50" rx="12" fill="#4a8ab8" stroke="#2a6a98" stroke-width="3"/>'+txt(1285,262,'54 %',44,{a:'start'})),
 'Corail sain, blanchi et mort, avec les taux de blanchissement de 2025');
K.blanc=['Du corail sain au corail blanchi','Quand l\'eau est trop chaude, le corail expulse ses algues et blanchit. Il est alors affaibli, mais pas toujours mort. En 2025 : environ 78 % de blanchissement sur les pentes externes et 54 % sur les platiers. Illustration.'];

/* 5. La réserve : trois niveaux */
S.reserve=svg('reserve',
 z('n2',poly('0,640 130,500 300,330 460,240 740,190 940,160 1050,190 930,290 820,370 650,470 520,560 380,680 250,800 120,930 0,992'))+
 z('n3',poly('1050,190 1140,200 1250,320 1100,400 960,500 870,570 700,700 560,800 430,930 370,992 60,992 120,930 250,800 380,680 520,560 650,470 820,370 930,290'))+
 z('n1',poly('1140,200 1585,135 1585,992 370,992 430,930 560,800 700,700 870,570 960,500 1100,400 1250,320'))+
 z('chiffres','<rect x="24" y="16" width="1537" height="186" rx="34" fill="rgba(251,247,236,.95)" stroke="#3a2a22" stroke-width="3"/>'+
   txt(290,108,'2007',72)+txt(290,170,'création',38,{w:600})+txt(793,108,'3 500 ha',72)+txt(793,170,'superficie',38,{w:600})+txt(1296,108,'80 %',72)+txt(1296,170,'des récifs',38,{w:600}))+
 pill(590,312,'Niveau 2 : renforcée','pêche interdite ou pros',{fix:1,dot:'#f2b44a'})+
 pill(690,640,'Niveau 3',['toutes activités','interdites'],{fix:1,dot:'#d9473d'})+
 pill(1215,800,'Niveau 1 : ouverte','règles générales',{fix:1,dot:'#9bd08a'}),
 'Chiffres clés et trois niveaux de protection de la réserve marine');
K.reserve=['La réserve naturelle marine','Créée en 2007, elle couvre environ 3 500 hectares et protège environ 80 % des récifs. Trois niveaux : zone ouverte, protection renforcée, protection intégrale. Illustration : l\'emplacement des zones est simplifié, ce n\'est pas une carte.'];

/* 6. De la ravine au lagon */
S.bassin=svg('bassin',
 z('ravine',poly('150,250 330,215 520,330 780,500 900,610 760,690 470,690 260,520 130,380'))+
 z('plume',poly('900,470 1100,430 1400,420 1540,480 1520,580 1200,670 950,670 820,600'))+
 z('poubelle',poly('30,640 300,630 400,740 400,830 40,830'))+
 pill(380,360,'Ravine','la pluie descend',{s:50})+pill(1180,550,'Boue')+pill(220,880,'Poubelle'),
 'De la ravine au lagon : eau de pluie, boue qui trouble le récif et poubelle');
K.bassin=['De la ravine au lagon','La pluie descend par la ravine et emporte terre, boue et déchets jusqu\'à la mer. La boue trouble l\'eau et prive le corail de lumière. La poubelle évite qu\'un déchet parte avec l\'eau. Illustration.'];

window.KW_SCHEMAS=S;window.KW_LEG=K;
})();
