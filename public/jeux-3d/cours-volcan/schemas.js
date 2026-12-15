/* Schémas premium 2,5D du cours « Le volcan de La Réunion » : couches SVG (data-d = profondeur) animées par la parallaxe */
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

/* silhouette de volcan bouclier (pentes douces) */
var COTE='M-10 276 C90 262 150 238 195 170 C210 146 220 120 232 108 L248 108 C260 120 270 146 285 170 C330 238 390 262 490 276 L490 300 L-10 300 Z';

/* 1. Le point chaud */
S.pointchaud=(function(){
  var o=bg('gSky')+'<rect x="-30" y="92" width="540" height="42" fill="url(#gMer)"/><rect x="-30" y="164" width="540" height="150" fill="url(#gManteau)"/>';
  var croute=z('plaque','<rect x="-30" y="132" width="540" height="34" fill="url(#gCroute)"/>');
  var plume=z('pointchaud','<path d="M258 320 C262 262 284 222 290 168 L336 168 C342 222 364 262 368 320 Z" fill="url(#gMagma)"/><ellipse cx="313" cy="168" rx="32" ry="7" fill="#ffc247" opacity=".8"/>');
  var ancienne='<path d="M108 92 L150 60 L192 92 Z" fill="url(#gRocheC)" stroke="#6a5a50" stroke-width="1.2"/><path d="M14 92 L50 76 L86 92 Z" fill="url(#gRocheC)" stroke="#6a5a50" stroke-width="1.2"/>';
  var active=z('ile','<path d="M262 92 L312 34 L362 92 Z" fill="url(#gRoche)" stroke="#3a2f2a" stroke-width="1.4"/><path d="M300 46 L312 34 L324 46 Z" fill="url(#gLave)"/>');
  var txt=T('150','52','Île plus ancienne',{a:'middle',s:12})+T('312','24','La Réunion',{a:'middle',s:13})+
    T('60','152','La plaque glisse',{c:'#fff',s:12,hc:'#4a3d36'})+arrow(150,148,236,148,'#fff',3)+
    T2('313','212','Point chaud','(fixe)',{a:'middle',c:'#fff',hc:'#8a2a0a',s:12})+T('240','292','Manteau chaud',{a:'middle',s:12,c:'#fff',hc:'#8a3a0a'});
  return svg(L(0,o)+L(.5,croute)+L(.8,plume)+L(1,ancienne)+L(1.2,active)+L(1.2,txt),'Un point chaud fixe sous une plaque qui glisse');
})();
C.pointchaud=['Le point chaud','La plaque glisse de quelques centimètres par an, le point chaud ne bouge pas. Une île naît au-dessus, puis s\'éloigne.'];

/* 2. Les îles de la chaîne */
S.iles=(function(){
  var o='<rect x="-30" y="-30" width="540" height="360" fill="url(#gMer)"/><g fill="#fff" opacity=".18"><ellipse cx="60" cy="40" rx="60" ry="6"/><ellipse cx="410" cy="250" rx="70" ry="7"/><ellipse cx="200" cy="280" rx="50" ry="5"/></g>';
  function ile(cx,cy,rx,ry,nom,volc){return '<ellipse cx="'+cx+'" cy="'+(cy+6)+'" rx="'+(rx+6)+'" ry="'+(ry+3)+'" fill="#fff" opacity=".35"/><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="url(#gHerbe)" stroke="#3f7a3a" stroke-width="1.4"/>'+(volc?'<path d="M'+(cx-14)+' '+(cy+4)+' L'+cx+' '+(cy-18)+' L'+(cx+14)+' '+(cy+4)+' Z" fill="url(#gRoche)"/><circle cx="'+cx+'" cy="'+(cy-18)+'" r="3.5" fill="#ff7a2a"/>':'')}
  var ch=glow(110,214,44)+ile(110,214,36,23,'',true)+ile(250,150,32,21)+ile(372,92,19,12);
  var ar=arrow(160,196,222,166,'#fff',3.5)+arrow(290,134,346,104,'#fff',3.5);
  var tx=T('110','262','La Réunion',{a:'middle',s:14})+T2('110','278','point chaud actuel','',{a:'middle',s:11,w:600})+T('250','192','Maurice',{a:'middle',s:13})+T('372','124','Rodrigues',{a:'middle',s:13})+
    T('40','70','Plus on s\'éloigne,',{s:12})+T('40','86','plus l\'île est ancienne.',{s:12});
  var inde=card(262,214,206,70,'#fff7e6')+T('275','236','Il y a environ 65 millions',{s:11.5})+T('275','251','d\'années, le même point chaud',{s:11.5})+T('275','266','a laissé les trapps du Deccan,',{s:11.5})+T('275','281','en Inde.',{s:11.5});
  return svg(L(0,o)+L(.8,ch)+L(1,ar)+L(1.2,tx+inde),'Les îles des Mascareignes alignées depuis le point chaud');
})();
C.iles=['Une chaîne d\'îles','La Réunion est au-dessus du point chaud. Maurice et Rodrigues, plus anciennes, ont été emportées plus loin par la plaque.'];

/* 3. Coupe du volcan */
S.coupe=(function(){
  var o=bg('gSky')+'<path d="M-10 230 C60 214 120 226 180 214 L300 214 C370 226 420 214 490 230 L490 300 L-10 300 Z" fill="url(#gMont)" opacity=".5"/>';
  var mont='<path d="'+COTE+'" fill="url(#gRocheC)" stroke="#5a4a40" stroke-width="1.6"/><path d="M-10 276 C90 262 150 238 195 170" fill="none" stroke="#fff" opacity=".25" stroke-width="3"/>';
  var crat=z('cratere','<path d="M222 108 L240 126 L258 108 Z" fill="#3a2f2a" stroke="#2a201c" stroke-width="1.4"/><path d="M229 108 L240 119 L251 108 Z" fill="url(#gLave)"/><rect x="214" y="92" width="52" height="38" fill="#fff" opacity="0"/>');
  var cond=z('conduit','<rect x="233" y="122" width="14" height="96" rx="5" fill="url(#gMagma)" stroke="#8a2a0a" stroke-width="1.2"/>');
  var cham=z('chambre','<ellipse cx="240" cy="236" rx="64" ry="27" fill="url(#gMagma)" stroke="#8a2a0a" stroke-width="1.6"/><ellipse cx="226" cy="228" rx="26" ry="8" fill="#ffd27a" opacity=".5"/>');
  var dyke=z('dyke','<path d="M262 226 L336 246 L342 256 L262 240 Z" fill="url(#gMagma)" stroke="#8a2a0a" stroke-width="1.2"/>');
  var fiss=glow(342,250,14)+'<path d="M336 250 L342 238 L348 250 Z" fill="url(#gLave)"/>';
  var tx=T('240','86','Cratère',{a:'middle'})+T('196','166','Conduit',{a:'end'})+line(200,164,232,172,'#3a2a22',1.4)+
    T2('240','243','Chambre','magmatique',{a:'middle',c:'#fff',hc:'#8a2a0a',s:11.5})+T('392','222','Dyke',{a:'middle'})+line(380,226,330,246,'#3a2a22',1.4)+T('392','262','Fissure',{a:'middle',s:12})+line(378,258,352,252,'#3a2a22',1.4);
  return svg(L(0,o)+L(.4,mont)+L(.9,crat+cond+cham+dyke+fiss)+L(1.2,tx),'Coupe d\'un volcan : chambre, conduit, dyke et cratère');
})();
C.coupe=['Dans le volcan','Le magma attend dans la chambre, monte par le conduit ou se glisse dans une fissure appelée dyke. Dessin simplifié.'];

/* 4 et 11. Plan de l'Enclos et carte de la côte */
function carte(mode){
  var o='<rect x="-30" y="-30" width="540" height="360" fill="url(#gHerbe)"/><path d="M340 -10 Q330 60 342 120 Q352 180 338 230 Q330 270 340 310 L520 310 L520 -10 Z" fill="url(#gMer)"/><path d="M340 -10 Q330 60 342 120 Q352 180 338 230 Q330 270 340 310" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>';
  var enclos=z('enclos','<path d="M120 70 L338 86 Q346 150 338 214 L120 232 Q100 150 120 70 Z" fill="#b9a58a" stroke="#6a5240" stroke-width="3.2" stroke-linejoin="round"/>');
  var gb=z('grandbrule','<path d="M258 100 L339 98 Q345 150 336 208 L258 214 Q246 156 258 100 Z" fill="url(#gRoche)" stroke="#2a201c" stroke-width="1.4"/>');
  var cones=z('sommet','<circle cx="164" cy="150" r="22" fill="#3a2f2a" stroke="#1f1814" stroke-width="2"/><circle cx="164" cy="150" r="10" fill="url(#gLave)"/><circle cx="136" cy="132" r="12" fill="#5a4a40" stroke="#1f1814" stroke-width="1.6"/>');
  var coulee='',mer='',rn2='',sr='';
  if(mode==='carte'){
    coulee='<path d="M176 156 C214 150 232 176 262 170 C294 164 308 184 346 182" fill="none" stroke="url(#gLave)" stroke-width="9" stroke-linecap="round"/><path d="M176 156 C214 150 232 176 262 170 C294 164 308 184 346 182" fill="none" stroke="#ffe08a" stroke-width="3" stroke-linecap="round" opacity=".85"/>';
    rn2=z('rn2','<path d="M326 18 Q316 90 326 140 Q336 190 322 250 Q316 276 322 298" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M326 18 Q316 90 326 140 Q336 190 322 250 Q316 276 322 298" fill="none" stroke="#6a5a50" stroke-width="5" stroke-linecap="round"/><path d="M326 18 Q316 90 326 140 Q336 190 322 250 Q316 276 322 298" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="6 6"/>');
    sr=z('sainterose','<g transform="translate(262,44)"><rect x="0" y="6" width="14" height="10" fill="#fff"/><path d="M-2 6 L7 -2 L16 6 Z" fill="#c9533d"/><rect x="20" y="9" width="14" height="10" fill="#fff"/><path d="M18 9 L27 1 L36 9 Z" fill="#c9533d"/><rect x="40" y="5" width="14" height="10" fill="#fff"/><path d="M38 5 L47 -3 L56 5 Z" fill="#c9533d"/><rect x="-10" y="-12" width="76" height="40" fill="#fff" opacity="0"/></g>');
  }
  var tx;
  if(mode==='carte'){tx=T('300','24','Piton Sainte-Rose',{a:'end',s:12})+T('250','132','Grand Brûlé',{a:'end',s:12.5,c:'#fff',hc:'#2a201c'})+T('308','262','Route nationale 2',{a:'end',s:12})+line(310,258,324,250,'#3a2a22',1.4)+T('410','150','Océan Indien',{a:'middle',s:13,c:'#0e4a66'})+T('165','208','Enclos Fouqué',{a:'middle',s:12})}
  else{tx=T('220','78','Enclos Fouqué',{a:'middle',s:12.5})+T('166','190','Sommet',{a:'middle',s:12.5,c:'#fff',hc:'#2a201c'})+T('298','158','Grand Brûlé',{a:'middle',s:12,c:'#fff',hc:'#2a201c'})+T('410','150','Océan Indien',{a:'middle',s:13,c:'#0e4a66'})}
  var nord='<g transform="translate(446,40)"><circle r="16" fill="#fff" opacity=".85"/><path d="M0 -11 L5 6 L0 2 L-5 6 Z" fill="#3a2a22"/></g>'+T('446','70','Nord',{a:'middle',s:11,w:600});
  return svg(L(0,o)+L(.5,enclos)+L(.8,gb+coulee)+L(1,cones+rn2+sr)+L(1.2,tx+nord),mode==='carte'?'Carte de la côte est : coulée, route et village':'Plan de l\'Enclos Fouqué');
}
S.enclos=carte('enclos');
C.enclos=['Plan de l\'Enclos','L\'Enclos Fouqué est une grande dépression ouverte vers la mer, à l\'est. Presque toutes les éruptions s\'y passent.'];
S.carte=carte('carte');
C.carte=['La côte est','Quand la lave sort de l\'Enclos, elle descend le Grand Brûlé et peut couper la route nationale 2 avant d\'arriver à la mer.'];

/* 5. Le cycle d'une éruption */
S.cycle=(function(){
  function mini(x,etat){
    var g='<g transform="translate('+x+',34)">'+card(0,0,110,232)+
      '<path d="M8 150 C34 146 46 126 55 108 C64 126 76 146 102 150 L102 176 L8 176 Z" fill="url(#gRocheC)" stroke="#5a4a40" stroke-width="1.3"/>';
    var rx=[10,15,18,0][etat],ry=[6,9,11,0][etat];
    if(etat<3)g+='<ellipse cx="55" cy="166" rx="'+(rx+14)+'" ry="'+(ry+5)+'" fill="url(#gMagma)" stroke="#8a2a0a" stroke-width="1.2"/>';
    if(etat===0)g+=arrow(55,176,55,160,'#e2380f',3);
    if(etat===1){g+='<path d="M8 150 C34 140 46 118 55 98 C64 118 76 140 102 150" fill="none" stroke="#e8a317" stroke-width="2.4" stroke-dasharray="4 3"/>'+arrow(30,120,30,106,'#2f8a3a',2.6)+arrow(80,120,80,106,'#2f8a3a',2.6)}
    if(etat===2){g+='<rect x="51" y="112" width="8" height="52" rx="3" fill="url(#gMagma)"/><path d="M26 112 l6 -8 l5 10 l6 -9 M64 112 l6 -8 l5 10 l6 -9 M30 138 l5 -7 l5 9 l5 -8 M64 138 l5 -7 l5 9 l5 -8" stroke="#c9533d" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}
    if(etat===3){g+='<rect x="51" y="108" width="8" height="58" rx="3" fill="url(#gMagma)"/><path d="M42 108 L55 100 L68 108 Z" fill="#3a2f2a"/>'+glow(55,98,22)+'<path d="M48 104 Q55 62 62 104 Z" fill="url(#gLave)"/><g fill="#ff9a3a"><circle cx="36" cy="82" r="3"/><circle cx="76" cy="78" r="3.4"/><circle cx="28" cy="100" r="2.4"/><circle cx="84" cy="96" r="2.4"/></g><path d="M59 106 L84 150" stroke="url(#gLave)" stroke-width="6" stroke-linecap="round"/>'}
    g+='<circle cx="22" cy="24" r="13" fill="#e2380f"/>'+T(22,29,String(etat+1),{a:'middle',c:'#fff',s:15,h:0})+'</g>';
    return g}
  var cap=[['Le magma','remonte'],['Le volcan','gonfle'],['La roche','tremble'],['La lave','sort']].map(function(c,i){return T2(8+i*118+55+0,34+206,c[0],c[1],{a:'middle',s:12.5})}).join('');
  return svg(bg('gSky')+L(.4,mini(8,0)+mini(126,1))+L(.8,mini(244,2)+mini(362,3))+L(1.2,cap),'Les quatre étapes d\'une éruption');
})();
C.cycle=['Le cycle d\'une éruption','Quatre étapes qui reviennent : le magma remonte, le volcan gonfle, la roche tremble, la lave sort. Dessin simplifié.'];

/* 6. Le volcan gonfle */
S.gonfle=(function(){
  var o=bg('gSky')+'<rect x="-30" y="268" width="540" height="40" fill="url(#gMont)" opacity=".6"/>';
  var avant='<path d="M30 270 C120 262 170 200 240 140 C310 200 360 262 450 270" fill="none" stroke="#6a5a50" stroke-width="2.6" stroke-dasharray="7 6"/>';
  var apres='<path d="M30 270 C120 258 168 186 240 120 C312 186 360 258 450 270 L450 300 L30 300 Z" fill="url(#gRocheC)" stroke="#a8560e" stroke-width="3"/><path d="M200 164 L240 120 L280 164 Z" fill="#fff" opacity="0"/>';
  var fl=arrow(160,200,152,170,'#2f8a3a',3.4)+arrow(320,200,328,170,'#2f8a3a',3.4)+arrow(240,150,240,112,'#2f8a3a',3.4);
  var gn='<g transform="translate(300,166)"><rect x="-2" y="0" width="4" height="22" fill="#3a2a22"/><ellipse cx="0" cy="-2" rx="13" ry="5" fill="#fff" stroke="#3a2a22" stroke-width="2"/><path d="M-8 -9 Q0 -20 8 -9" fill="none" stroke="#1f5f8b" stroke-width="2"/></g>';
  var inc='<g transform="translate(178,206) rotate(-16)"><rect x="-9" y="-7" width="18" height="14" rx="3" fill="#fff" stroke="#3a2a22" stroke-width="2"/><rect x="-5" y="-2" width="10" height="4" fill="#1f5f8b"/></g>';
  var tx=T('60','238','Avant (trait pointillé)',{s:12})+T('240','100','Le sol se soulève un peu',{a:'middle',s:13.5,c:'#1f6a3a'})+T('346','150','Antenne GNSS',{s:12})+line(344,152,312,160,'#3a2a22',1.3)+T('96','196','Inclinomètre',{s:12})+line(150,198,172,204,'#3a2a22',1.3)+T('240','290','Dessin très exagéré pour le voir',{a:'middle',s:11,w:600,c:'#6a5a35'});
  return svg(L(0,o)+L(.6,avant+apres)+L(1,fl+gn+inc)+L(1.2,tx),'Le volcan gonfle avant une éruption');
})();
C.gonfle=['Le volcan gonfle','Avant une éruption, du magma s\'accumule et pousse la roche : le sol se soulève de façon très légère. Les instruments le mesurent.'];

/* 7. Les laves */
S.laves=(function(){
  function tuile(x,id,titre,sous,dessin){return z(id,'<g transform="translate('+x+',34)">'+card(0,0,150,232,'#fff')+'<rect x="10" y="12" width="130" height="120" rx="10" fill="url(#gRoche)"/>'+dessin+T(75,162,titre,{a:'middle',s:14})+T(75,182,sous,{a:'middle',s:12,w:600,c:'#7a6a45'})+'</g>')}
  var rope='';for(var i=0;i<6;i++){rope+='<path d="M16 '+(34+i*17)+' q16 -16 32 0 t32 0 t32 0 t26 0" fill="none" stroke="#ff9a3a" stroke-width="3.4" opacity="'+(0.85-i*.06)+'" stroke-linecap="round"/>'}
  seed=4;var gr='';for(var j=0;j<16;j++){var cx=24+rnd()*104,cy=24+rnd()*96,s=9+rnd()*12;gr+='<polygon points="'+f1(cx)+','+f1(cy-s)+' '+f1(cx+s*.9)+','+f1(cy+s*.4)+' '+f1(cx+s*.2)+','+f1(cy+s)+' '+f1(cx-s)+','+f1(cy+s*.3)+' '+f1(cx-s*.6)+','+f1(cy-s*.5)+'" fill="'+(j%3?'#5a4a40':'#7a6a60')+'" stroke="#1f1814" stroke-width="1.2"/>'}
  seed=8;var pl='';for(var k=0;k<18;k++){var x1=20+rnd()*100,y1=20+rnd()*90;pl+='<path d="M'+f1(x1)+' '+f1(y1)+' q'+f1(8+rnd()*18)+' '+f1(-14+rnd()*28)+' '+f1(20+rnd()*26)+' '+f1(-18+rnd()*36)+'" fill="none" stroke="#e8d27a" stroke-width="1.3" opacity=".9"/>'}
  var a=tuile(10,'cordee','Lave cordée','lisse, en cordes','<g transform="translate(10,12)">'+rope+'</g>');
  var b=tuile(165,'graton','Graton','coupant, en blocs','<g transform="translate(10,12)">'+gr+'</g>');
  var c=tuile(320,'pele','Cheveux de Pelé','fils de verre','<g transform="translate(10,12)">'+pl+'</g>');
  return svg(bg('gSky')+L(.5,a)+L(.8,b)+L(1.1,c),'Trois visages de la lave refroidie');
})();
C.laves=['Les visages de la lave','En refroidissant, la lave devient lisse comme une corde, coupante en blocs, ou étirée en fils de verre.'];

/* 8. Tunnel de lave */
S.tunnel=(function(){
  var o=bg('gSky');
  var sol=z('croute','<path d="M-10 70 L338 172 L338 300 L-10 300 Z" fill="url(#gRoche)" stroke="#2a201c" stroke-width="1.4"/><path d="M-10 70 L338 172" stroke="#fff" opacity=".18" stroke-width="3"/>');
  var tun=z('tunnel','<path d="M-4 172 L338 252" stroke="#3a1a10" stroke-width="32" stroke-linecap="round"/><path d="M-4 172 L338 252" stroke="url(#gLave)" stroke-width="22" stroke-linecap="round"/><path d="M-4 168 L338 248" stroke="#fff3b0" stroke-width="4" stroke-linecap="round" opacity=".7"/>');
  var mer='<rect x="338" y="170" width="160" height="140" fill="url(#gMer)"/><path d="M338 170 L498 170" stroke="#fff" stroke-width="3" opacity=".6"/>';
  var vap='<g fill="#fff" opacity=".85"><circle cx="350" cy="190" r="14"/><circle cx="372" cy="172" r="17"/><circle cx="396" cy="150" r="19"/><circle cx="424" cy="128" r="17"/></g>';
  var tx=T('96','128','Croûte refroidie',{c:'#fff',hc:'#2a201c',s:13})+T('150','206','Tunnel de lave',{c:'#fff',hc:'#2a201c',s:13})+arrow(120,196,160,214,'#fff',3)+T('420','100','Vapeur en mer',{a:'middle',s:12})+T2('60','52','La lave coule dans','son propre tunnel',{s:12.5});
  return svg(L(0,o)+L(.5,sol)+L(.8,tun)+L(1,mer+vap)+L(1.2,tx),'Une coulée avec un tunnel de lave sous la croûte');
})();
C.tunnel=['Un tunnel de lave','La surface d\'une coulée refroidit et forme un toit. Dessous, la lave continue de couler, protégée, parfois jusqu\'à la mer.'];

/* 9. Les instruments */
S.instruments=(function(){
  var o=bg('gSky');
  var mont='<path d="'+COTE+'" fill="url(#gMont)" stroke="#3a4a2a" stroke-width="1.4"/><path d="M195 170 C210 146 220 120 232 108 L248 108 C260 120 270 146 285 170 C262 156 218 156 195 170 Z" fill="url(#gRoche)"/>';
  var sis=z('sismo','<g transform="translate(112,238)"><rect x="-16" y="-20" width="32" height="22" rx="4" fill="#fff" stroke="#3a2a22" stroke-width="2"/><path d="M-11 -9 l4 -7 l4 12 l4 -10 l4 8 l5 -3" fill="none" stroke="#c9533d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>');
  var inc=z('incli','<g transform="translate(176,206) rotate(-18)"><rect x="-12" y="-10" width="24" height="18" rx="3" fill="#fff" stroke="#3a2a22" stroke-width="2"/><rect x="-7" y="-3" width="14" height="5" fill="#1f5f8b"/></g>');
  var gnss=z('gnss','<g transform="translate(298,184)"><rect x="-2" y="0" width="4" height="24" fill="#3a2a22"/><ellipse cx="0" cy="-2" rx="15" ry="6" fill="#fff" stroke="#3a2a22" stroke-width="2"/><path d="M-9 -11 Q0 -22 9 -11" fill="none" stroke="#1f5f8b" stroke-width="2.4"/></g>');
  var gaz=z('gaz','<g transform="translate(240,104)"><rect x="-7" y="-14" width="14" height="14" rx="3" fill="#fff" stroke="#3a2a22" stroke-width="2"/><path d="M0 -14 Q-4 -34 8 -44 Q22 -54 18 -74" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".85"/><path d="M0 -14 Q-4 -34 8 -44 Q22 -54 18 -74" fill="none" stroke="#b9b0a6" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>');
  var sat=z('satellite','<g transform="translate(402,56) rotate(-20)"><rect x="-10" y="-8" width="20" height="16" rx="3" fill="#dfe9f2" stroke="#3a2a22" stroke-width="2"/><rect x="-36" y="-5" width="22" height="10" fill="#1f5f8b" stroke="#3a2a22" stroke-width="1.6"/><rect x="14" y="-5" width="22" height="10" fill="#1f5f8b" stroke="#3a2a22" stroke-width="1.6"/></g><path d="M392 68 L256 112" stroke="#1f5f8b" stroke-width="2" stroke-dasharray="5 5"/>');
  var tx=T('112','262','Sismomètre',{a:'middle',s:12})+T('174','190','Inclinomètre',{a:'end',s:12})+T('330','186','Antenne GNSS',{s:12})+T('266','40','Capteur de gaz',{s:12})+T('402','88','Satellite',{a:'middle',s:12});
  return svg(L(0,o)+L(.5,mont)+L(.9,sis+inc+gnss+gaz+sat)+L(1.2,tx),'Les instruments qui surveillent le volcan');
})();
C.instruments=['Les yeux du volcan','Chaque instrument voit un signe différent : les tremblements, le gonflement, les gaz, les déformations vues de loin.'];

/* 10. Les niveaux d'alerte */
S.niveaux=(function(){
  var N=[['v','Vigilance',['Éruption','possible'],'#79c76a','#1f4a1f'],['a1','Alerte 1',['Éruption','proche'],'#eed24a','#4a3a05'],['a21','Alerte 2.1',['Dans','l\'Enclos'],'#f29a2e','#4a2605'],['a22','Alerte 2.2',['Zone','menacée'],'#e0562e','#fff'],['a23','Alerte 2.3',['Hors','de l\'Enclos'],'#a81c1c','#fff']];
  var g='';N.forEach(function(n,i){var h=50+i*38,x=14+i*92,y=272-h;
    g+=z(n[0],'<rect x="'+x+'" y="'+y+'" width="86" height="'+h+'" rx="10" fill="'+n[3]+'" stroke="rgba(0,0,0,.25)" stroke-width="1.4"/><rect x="'+x+'" y="'+y+'" width="86" height="12" rx="6" fill="#fff" opacity=".28"/>'+T(x+43,y+34,n[1],{a:'middle',s:13,c:n[4],h:0})+T(x+43,y-20,n[2][0],{a:'middle',s:11.5,w:600})+T(x+43,y-6,n[2][1],{a:'middle',s:11.5,w:600}))});
  return svg(bg('gSky')+L(.6,'<rect x="-30" y="272" width="540" height="40" fill="url(#gMont)" opacity=".6"/>')+L(1,g),'Les cinq niveaux : vigilance, alerte 1, alerte 2.1, 2.2 et 2.3');
})();
C.niveaux=['Cinq niveaux','Du plus calme au plus grave : vigilance, alerte 1, alerte 2.1, 2.2, 2.3. Le préfet décide, avec les analyses de l\'Observatoire.'];

/* 12. Les risques */
S.risques=(function(){
  function pan(x,id,titre,sous,dessin){return z(id,'<g transform="translate('+x+',22)">'+card(0,0,150,256)+dessin+T(75,214,titre,{a:'middle',s:14.5})+T(75,232,sous,{a:'middle',s:11.5,w:600,c:'#7a6a45'})+'</g>')}
  var gaz='<rect x="10" y="12" width="130" height="150" rx="10" fill="url(#gSky)"/><path d="M10 162 L52 110 L84 138 L110 96 L140 162 Z" fill="url(#gRoche)"/>'+
    '<g fill="url(#gSoufre)" opacity=".9"><ellipse cx="60" cy="74" rx="34" ry="18"/><ellipse cx="94" cy="60" rx="30" ry="16"/><ellipse cx="116" cy="82" rx="24" ry="13"/></g>'+T(94,66,'SO2',{a:'middle',s:13,h:0,c:'#6a5a05'})+person(48,154,.9,'#1f5f8b')+'<path d="M64 126 l7 -5 M66 134 l9 0" stroke="#c9533d" stroke-width="2.2" stroke-linecap="round"/>';
  var laze='<rect x="10" y="12" width="130" height="150" rx="10" fill="url(#gSky)"/><rect x="10" y="104" width="130" height="58" fill="url(#gMer)"/><path d="M10 104 L52 80 L78 104 Z" fill="url(#gRoche)"/><path d="M40 104 L78 104 L86 126 L46 128 Z" fill="url(#gLave)"/><g fill="#fff" opacity=".9"><circle cx="84" cy="98" r="11"/><circle cx="98" cy="80" r="14"/><circle cx="112" cy="58" r="16"/><circle cx="104" cy="36" r="12"/></g>';
  var route='<rect x="10" y="12" width="130" height="150" rx="10" fill="url(#gHerbe)"/><path d="M10 112 L140 96 L140 124 L10 140 Z" fill="#6a5a50"/><path d="M12 126 L138 110" stroke="#fff" stroke-width="2" stroke-dasharray="7 6"/><path d="M52 12 C60 60 70 96 88 168" fill="none" stroke="url(#gLave)" stroke-width="22" stroke-linecap="round"/><path d="M52 12 C60 60 70 96 88 168" fill="none" stroke="#ffe08a" stroke-width="5" stroke-linecap="round" opacity=".8"/><rect x="108" y="94" width="5" height="34" fill="#3a2a22"/><rect x="98" y="92" width="26" height="12" fill="#c9533d"/><path d="M98 98 h26" stroke="#fff" stroke-width="3"/>';
  return svg(bg('gSky')+L(.5,pan(8,'gaz','Les gaz','irritent yeux et gorge',gaz))+L(.8,pan(166,'laze','Le laze','nuage acide près de la mer',laze))+L(1.1,pan(324,'route','La route coupée','on respecte les barrages',route)),'Trois risques : gaz, laze et route coupée');
})();
C.risques=['Pas seulement la lave','Les gaz irritent, le laze est un nuage acide formé quand la lave touche la mer, et la route peut être coupée.'];

/* 13. Les bons gestes */
S.gestes=(function(){
  function c(x,y,dessin,t1,t2){return card(x,y,222,128)+dessin+T(x+111,y+104,t1,{a:'middle',s:13.5,h:0})+(t2?T(x+111,y+119,t2,{a:'middle',s:11.5,w:600,c:'#7a6a45',h:0}):'')}
  var tel='<rect x="31" y="22" width="40" height="66" rx="8" fill="#2a3a4a"/><rect x="35" y="30" width="32" height="48" rx="3" fill="#fff"/><path d="M40 40 h22 M40 48 h22 M40 56 h14" stroke="#c9533d" stroke-width="3" stroke-linecap="round"/><path d="M86 38 q8 -8 0 -16 M96 42 q14 -14 0 -28" stroke="#e8a317" stroke-width="3" fill="none" stroke-linecap="round"/>';
  var bar='<g transform="translate(0,-34)"><rect x="28" y="76" width="140" height="7" rx="3" fill="#c9533d"/><rect x="28" y="76" width="140" height="7" fill="url(#gHerbe)" opacity="0"/><path d="M40 76 l12 7 M70 76 l12 7 M100 76 l12 7 M130 76 l12 7" stroke="#fff" stroke-width="4"/><rect x="36" y="76" width="6" height="26" fill="#3a2a22"/><rect x="154" y="76" width="6" height="26" fill="#3a2a22"/><rect x="164" y="30" width="30" height="24" rx="3" fill="#f7d44a" stroke="#3a2a22" stroke-width="2"/><path d="M170 36 l18 12 M188 36 l-18 12" stroke="#3a2a22" stroke-width="3"/><rect x="177" y="54" width="4" height="30" fill="#3a2a22"/></g>';
  var kit='<rect x="26" y="44" width="48" height="34" rx="6" fill="#4a5a6a"/><circle cx="64" cy="61" r="9" fill="#dfe9f2"/><path d="M34 50 l16 -22" stroke="#3a2a22" stroke-width="3" stroke-linecap="round"/><rect x="92" y="38" width="20" height="40" rx="5" fill="#bfe5f2" stroke="#1f5f8b" stroke-width="2"/><rect x="92" y="38" width="20" height="14" rx="4" fill="#1f5f8b"/><path d="M134 78 L140 40 L162 40 L168 78 Z" fill="#f7d44a" stroke="#3a2a22" stroke-width="2"/><circle cx="151" cy="40" r="10" fill="#fff3b0"/>';
  var ver='<rect x="31" y="22" width="40" height="66" rx="8" fill="#2a3a4a"/><rect x="35" y="30" width="32" height="48" rx="3" fill="#fff"/><circle cx="51" cy="52" r="12" fill="#2f8a3a"/><path d="M45 52 l5 5 l9 -11" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M88 40 h54 M88 54 h40 M88 68 h48" stroke="#e3dcc6" stroke-width="5" stroke-linecap="round"/>';
  var A=c(12,12,'<g transform="translate(12,12)">'+tel+'</g>','Je lis le message d\'alerte');
  var B=c(246,12,'<g transform="translate(246,12) translate(0,6)">'+bar+'</g>','Je reste derrière les barrières');
  var K=c(12,152,'<g transform="translate(12,152)">'+kit+'</g>','Un kit d\'urgence prêt','radio à piles, eau, lampe');
  var V=c(246,152,'<g transform="translate(246,152)">'+ver+'</g>','Je vérifie la source','préfecture, Observatoire');
  return svg(bg('gSky')+L(.5,A+B)+L(.9,K+V),'Quatre bons gestes en cas d\'éruption');
})();
C.gestes=['Quatre bons gestes','Lire le message, respecter les barrières, préparer un kit et vérifier la source avant de partager.'];

window.KW_SCHEMAS=S;window.KW_LEG=C;
})();
