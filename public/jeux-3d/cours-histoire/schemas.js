/* Schémas à plat (2D) du cours « Histoire de l'île » */
(function(){
var VB='viewBox="0 0 480 300"';
function svg(inner,label){return '<svg '+VB+' role="img" aria-label="'+label+'">'+inner+'</svg>'}
function L(d,inner,cls){return '<g class="L'+(cls?' '+cls:'')+'" data-d="'+d+'">'+inner+'</g>'}
function bg(g){return '<rect x="-30" y="-30" width="540" height="360" fill="url(#'+(g||'gSky')+')"/>'}
function f1(n){return (Math.round(n*10)/10)}
var seed=11;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function T(x,y,t,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.s||13)+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#3a2a22')+'"'+(o.a?' text-anchor="'+o.a+'"':'')+(o.h===0?'':' stroke="'+(o.hc||'#fff')+'" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round"')+'>'+t+'</text>'}
function T2(x,y,a,b,o){o=o||{};var s=o.s||12;return T(x,y,a,o)+T(x,+y+s+3,b,o)}
function line(x1,y1,x2,y2,c,w,dash){return '<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||1.6)+'" fill="none" stroke-linecap="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'}
function arrow(x1,y1,x2,y2,c,w){var a=Math.atan2(y2-y1,x2-x1),h=9;
  return line(x1,y1,x2,y2,c,w||3)+'<path d="M'+x2+' '+y2+' L'+f1(x2-h*Math.cos(a-.5))+' '+f1(y2-h*Math.sin(a-.5))+' M'+x2+' '+y2+' L'+f1(x2-h*Math.cos(a+.5))+' '+f1(y2-h*Math.sin(a+.5))+'" stroke="'+(c||'#3a2a22')+'" stroke-width="'+(w||3)+'" fill="none" stroke-linecap="round"/>'}
function card(x,y,w,h,fill){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="14" fill="'+(fill||'#fff')+'" stroke="#e3dcc6" filter="url(#ombre)"/>'}
function z(id,inner){return '<g class="z" data-z="'+id+'">'+inner+'</g>'}
function person(x,y,s,c){return '<g transform="translate('+x+','+y+') scale('+(s||1)+')"><circle cx="0" cy="-26" r="8" fill="#f2c9a0"/><path d="M-11 0 Q-11 -17 0 -17 Q11 -17 11 0 Z" fill="'+(c||'#1f5f8b')+'"/><rect x="-9" y="0" width="7" height="16" rx="3" fill="#3a2a22"/><rect x="2" y="0" width="7" height="16" rx="3" fill="#3a2a22"/></g>'}
function glow(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#rLave)" opacity=".85"/>'}
var S={},C={};
var ERA=['#3d8f5a','#c98a1c','#b8502e','#7b4fa6','#2a79c4'];
function cd(x,y,w,h,fill,stroke){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="'+(fill||'#fff')+'" stroke="'+(stroke||'#e3dcc6')+'" stroke-width="2"/>'}
/* frise : items [id, date, ligne1, ligne2, couleur] */
function frise(items,label){
  var n=items.length,x0=n>=6?62:(n===5?64:52),x1=480-x0,sp=n>1?(x1-x0)/(n-1):0,w=n>=6?128:(n===5?150:160),o=bg('gSky')+'<rect x="-30" y="268" width="540" height="40" fill="#d8c9a0"/>';
  o+='<path d="M20 150 L460 150" stroke="#8a6a3a" stroke-width="5" stroke-linecap="round"/>';
  items.forEach(function(it,i){
    var cxp=x0+i*sp,haut=i%2===0,y=haut?30:166,c=it[4]||'#c98a1c',tx=Math.max(6,Math.min(480-6-w,cxp-w/2));
    var g=line(cxp,150,cxp,haut?y+86:y,c,3)+'<circle cx="'+cxp+'" cy="150" r="9" fill="'+c+'" stroke="#fff" stroke-width="3"/>'+cd(tx,y,w,86,'#fff',c)+
      T(tx+w/2,y+30,it[1],{a:'middle',s:17,c:c,h:0})+T(tx+w/2,y+54,it[2],{a:'middle',s:12,h:0,w:700})+(it[3]?T(tx+w/2,y+70,it[3],{a:'middle',s:12,h:0,w:700}):'');
    o+=z(it[0],g)});
  return svg(o,label)}
S.naissance=(function(){
  var o='<rect x="-30" y="-30" width="540" height="360" fill="#d9eef7"/><rect x="-30" y="236" width="540" height="80" fill="#3a8fc4"/>';
  var neiges=z('neiges','<path d="M20 236 L120 70 L150 84 L175 60 L270 236 Z" fill="#7a9a6a" stroke="#4a6a3a" stroke-width="2"/><path d="M104 96 L120 70 L150 84 L175 60 L190 90 Z" fill="#9ab58a"/>'+T(135,40,'Piton des Neiges',{a:'middle',s:14})+T(135,56,'endormi, 3 071 m',{a:'middle',s:11.5,w:600}));
  var fourn=z('fournaise','<path d="M250 236 L330 140 L360 134 L440 236 Z" fill="#7a5a4a" stroke="#4a3a2a" stroke-width="2"/><path d="M322 148 L336 134 L354 134 L366 148 Z" fill="#ff8a3a"/>'+T(345,112,'Piton de la Fournaise',{a:'middle',s:14})+T(345,128,'actif, 2 632 m',{a:'middle',s:11.5,w:600}));
  return svg(o+neiges+fourn+T(240,270,'La Réunion',{a:'middle',s:15,hc:'#3a8fc4',c:'#fff'}),'Les deux volcans de La Réunion')})();
C.naissance=['Deux volcans','Le Piton des Neiges est endormi. Le Piton de la Fournaise est encore actif. Dessin simplifié.'];
S.noms=(function(){
  var noms=[['n1','Mascarin','1642'],['n2','Bourbon','1649'],['n3','La Réunion','1793'],['n4','Île Bonaparte','1806'],['n5','Bourbon','1815'],['n6','La Réunion','1848']],o=bg('gSky');
  noms.forEach(function(m,i){var x=18+(i%3)*150,y=22+Math.floor(i/3)*136,c=ERA[Math.min(4,[0,0,2,2,2,3][i])];
    o+=z(m[0],cd(x,y,140,116,'#fff',c)+'<rect x="'+x+'" y="'+y+'" width="140" height="8" rx="4" fill="'+c+'"/>'+T(x+70,y+52,m[1],{a:'middle',s:17,h:0})+T(x+70,y+82,m[2],{a:'middle',s:20,c:c,h:0}))});
  return svg(o,'Les noms successifs de l\'île')})();
C.noms=['Les noms de l\'île','Mascarin, Bourbon, La Réunion, Île Bonaparte, puis de nouveau Bourbon et La Réunion. Pour 1793, certaines sources donnent 1794.'];
S.compagnie=frise([['e1664','1664','Compagnie des Indes','orientales',ERA[1]],['e1665','1665','Régnault et vingt','colons à Saint-Paul',ERA[1]],['e1704','1704','734 habitants','premier recensement',ERA[1]],['e1738','1738','Saint-Denis','devient chef-lieu',ERA[1]],['e1767','1767','Le roi reprend','l\'île',ERA[1]]],'Frise de 1664 à 1767');
C.compagnie=['De 1664 à 1767','Cinq repères de la période de la Compagnie des Indes.'];
S.cafe=frise([['e1715','1715','Café de Moka','arrive sur l\'île',ERA[2]],['e1723','1723','Règles de','l\'esclavage',ERA[2]],['e1783','1783','Premier moulin','à sucre',ERA[2]],['e1811','1811','Révolte','de Saint-Leu',ERA[2]],['e1829','1829','Plus de 4 000','marrons',ERA[2]],['e1841','1841','Edmond Albius','et la vanille',ERA[2]]],'Frise de 1715 à 1841');
C.cafe=['De 1715 à 1841','Le café, le sucre, l\'esclavage, la résistance et le geste d\'Edmond Albius.'];
S.liberte=frise([['e1828','1828','Premiers engagés','venus d\'Inde',ERA[3]],['e1848','1848','Abolition de','l\'esclavage',ERA[3]],['e1860','vers 1860','Accord pour','recruter en Inde',ERA[3]],['e1933','1933 à 1938','Fin de','l\'engagisme',ERA[3]]],'Frise de 1828 à 1938');
C.liberte=['De 1828 à 1938','Les engagés arrivent avant l\'abolition et jusqu\'aux années 1930.'];
S.transports=frise([['e1869','1869','Canal de Suez','les navires s\'éloignent',ERA[3]],['e1882','1882','Le train','à la Pointe des Galets',ERA[3]],['e1886','1886','Le port ouvre','Pointe des Galets',ERA[3]],['e1942','1942','La France libre','',ERA[3]]],'Frise de 1869 à 1942');
C.transports=['De 1869 à 1942','Un canal, un train, un port et un changement de gouvernement.'];
S.departement=frise([['e1946','1946','Département','français',ERA[4]],['e2007','2007','Parc national','créé',ERA[4]],['e2009','2009','Le maloya','à l\'UNESCO',ERA[4]],['e2010','2010','Pitons, cirques','et remparts',ERA[4]],['e2022','2022','Nouvelle route','du littoral',ERA[4]]],'Frise de 1946 à 2022');
C.departement=['De 1946 à 2022','Du département au patrimoine mondial.'];
S.carte=(function(){
  var o='<rect x="-30" y="-30" width="540" height="360" fill="#bfe3f5"/>';
  o+='<path d="M120 150 C128 92 196 52 280 56 C352 60 412 98 422 150 C432 206 372 252 290 258 C200 264 112 222 120 150 Z" fill="#9ac07a" stroke="#5a7a3a" stroke-width="2.5"/>';
  o+=z('mafate','<path d="M205 112 C215 96 248 98 255 114 C262 132 240 150 222 146 C206 142 198 124 205 112 Z" fill="#6a8a4a" stroke="#4a6a3a" stroke-width="1.5"/>'+T(230,126,'Mafate',{a:'middle',s:11.5}));
  o+='<path d="M342 196 L362 168 L382 196 Z" fill="#7a5a4a"/>'+T(364,214,'Volcan',{a:'middle',s:11,w:600});
  function pin(id,x,y,t,ax){return z(id,'<rect x="'+(ax==='end'?x-118:x-16)+'" y="'+(y-16)+'" width="134" height="32" rx="8" fill="#fff" fill-opacity="0.01"/><circle cx="'+x+'" cy="'+y+'" r="9" fill="#c9533d" stroke="#fff" stroke-width="3"/>'+T(ax==='end'?x-14:x+14,y+4,t,{a:ax||'start',s:12.5}))}
  o+=pin('stdenis',300,62,'Saint-Denis')+pin('galets',204,76,'Pointe des Galets','end')+pin('stpaul',146,116,'Saint-Paul','end')+pin('stleu',160,200,'Saint-Leu','end');
  o+=T(40,34,'N',{s:16})+'<path d="M48 40 L48 70 M48 40 L42 50 M48 40 L54 50" stroke="#3a2a22" stroke-width="2.5" fill="none"/>';
  return svg(o,'Carte simplifiée de La Réunion')})();
C.carte=['Carte simplifiée','Quelques lieux repères. Dessin simplifié, pas à l\'échelle.'];

window.KW_SCHEMAS=S;window.KW_LEG=C;
})();
