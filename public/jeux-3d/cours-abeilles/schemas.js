/* Schémas premium 2,5D : couches SVG (data-d = profondeur) animées par la parallaxe */
(function(){
var VB='viewBox="0 0 480 300"';
var PI=Math.PI;
function svg(inner,label){return '<svg '+VB+' role="img" aria-label="'+label+'">'+inner+'</svg>'}
function L(d,inner,cls){return '<g class="L'+(cls?' '+cls:'')+'" data-d="'+d+'">'+inner+'</g>'}
function bg(g){return '<rect x="-30" y="-30" width="540" height="360" fill="url(#'+(g||'gSky')+')"/>'}
function f1(n){return (Math.round(n*10)/10)}
function hexPts(cx,cy,r){var p=[];for(var i=0;i<6;i++){var a=PI/180*(60*i-30);p.push(f1(cx+r*Math.cos(a))+','+f1(cy+r*Math.sin(a)))}return p.join(' ')}
function hex(cx,cy,r,fill,stroke,sw){return '<polygon points="'+hexPts(cx,cy,r)+'" fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+(sw||1.5)+'" stroke-linejoin="round"':'')+'/>'}
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function T(x,y,t,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.s||14)+'" font-weight="'+(o.w||700)+'" fill="'+(o.c||'#1f5f8b')+'"'+(o.a?' text-anchor="'+o.a+'"':'')+'>'+t+'</text>'}
function line(x1,y1,x2,y2,c,w){return '<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="'+(c||'#1f5f8b')+'" stroke-width="'+(w||1.6)+'" fill="none" stroke-linecap="round"/>'}
function pastille(x,y,t){return '<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#1f5f8b"/>'+T(x,y,t,{})}
function card(x,y,w,h){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="14" fill="#fff" stroke="#e3dcc6" filter="url(#ombre)"/>'}

/* --- projection isométrique --- */
function P(ox,oy,i,j,k){return [f1(ox+(i-j)*.866),f1(oy+(i+j)*.5-k)]}
function poly(pts,fill,stroke){return '<polygon points="'+pts.map(function(p){return p.join(',')}).join(' ')+'" fill="'+fill+'" stroke="'+(stroke||'rgba(60,35,5,.35)')+'" stroke-width="1.2" stroke-linejoin="round"/>'}
function isoBox(ox,oy,k0,w,d,h,fT,fL,fR){
  var a=function(i,j,k){return P(ox,oy,i,j,k)};
  return poly([a(0,d,k0),a(w,d,k0),a(w,d,k0+h),a(0,d,k0+h)],fL)+
         poly([a(w,0,k0),a(w,d,k0),a(w,d,k0+h),a(w,0,k0+h)],fR)+
         poly([a(0,0,k0+h),a(w,0,k0+h),a(w,d,k0+h),a(0,d,k0+h)],fT);
}

/* --- abeille vue de dessus --- */
function beeTop(cx,cy,s,type,rot){
  var rx,ry,cyA,eye=7,wl=40;
  if(type==='reine'){rx=17;ry=50;cyA=26;wl=30}
  else if(type==='male'){rx=25;ry=32;cyA=14;eye=11;wl=46}
  else {rx=21;ry=36;cyA=18;wl=38}
  var st='';
  for(var k=0;k<4;k++){var y=cyA-ry*.55+k*(ry*.38);var q=1-Math.pow((y-cyA)/ry,2);if(q<0)continue;var w=rx*Math.sqrt(q);
    st+='<path d="M'+f1(-w)+' '+f1(y)+' Q0 '+f1(y+9)+' '+f1(w)+' '+f1(y)+'" stroke="#2a1a05" stroke-width="'+(type==='male'?9:7)+'" fill="none" stroke-linecap="round"/>'}
  var g='<g transform="translate('+cx+','+cy+') scale('+s+') rotate('+(rot||0)+')">';
  g+='<ellipse cx="0" cy="'+(cyA+ry+8)+'" rx="'+(rx+8)+'" ry="7" fill="#000" opacity=".10"/>';
  g+='<g stroke="#3a2208" stroke-width="3.4" fill="none" stroke-linecap="round"><path d="M-12 -34 L-34 -42 L-42 -26"/><path d="M12 -34 L34 -42 L42 -26"/><path d="M-14 -28 L-38 -22 L-46 -4"/><path d="M14 -28 L38 -22 L46 -4"/><path d="M-12 -22 L-30 -6 L-34 14"/><path d="M12 -22 L30 -6 L34 14"/></g>';
  g+='<g opacity=".92"><ellipse cx="-24" cy="-30" rx="14" ry="'+wl+'" transform="rotate(28 -24 -30)" fill="url(#gWing)" stroke="#9fc5d8" stroke-width="1.2"/><ellipse cx="24" cy="-30" rx="14" ry="'+wl+'" transform="rotate(-28 24 -30)" fill="url(#gWing)" stroke="#9fc5d8" stroke-width="1.2"/></g>';
  g+='<ellipse cx="0" cy="'+cyA+'" rx="'+rx+'" ry="'+ry+'" fill="url(#gMiel)"/>'+st;
  g+='<ellipse cx="'+f1(-rx*.35)+'" cy="'+f1(cyA-ry*.4)+'" rx="'+f1(rx*.3)+'" ry="'+f1(ry*.35)+'" fill="#fff" opacity=".22"/>';
  g+='<ellipse cx="0" cy="-30" rx="18" ry="20" fill="url(#gFur)"/>';
  g+='<ellipse cx="0" cy="-60" rx="'+(type==='male'?19:14)+'" ry="14" fill="#2a1a05"/>';
  g+='<ellipse cx="'+(-eye)+'" cy="-62" rx="'+(eye*.8)+'" ry="'+(eye+1)+'" fill="url(#gEye)"/><ellipse cx="'+eye+'" cy="-62" rx="'+(eye*.8)+'" ry="'+(eye+1)+'" fill="url(#gEye)"/>';
  g+='<g stroke="#2a1a05" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M-5 -72 Q-16 -90 -28 -92"/><path d="M5 -72 Q16 -90 28 -92"/></g>';
  return g+'</g>';
}

/* --- fleur (vue inclinée 2,5D) --- */
function fleur(cx,cy,sc,petal){
  var g='<g transform="translate('+cx+','+cy+') scale('+sc+')">';
  g+='<ellipse cx="0" cy="34" rx="56" ry="10" fill="#000" opacity=".10"/>';
  g+='<g transform="scale(1,.6)">';
  for(var i=0;i<5;i++){g+='<ellipse cx="0" cy="-42" rx="26" ry="42" transform="rotate('+(i*72)+')" fill="'+(petal||'url(#gPetal)')+'" stroke="rgba(120,20,60,.3)" stroke-width="1.5"/>'}
  g+='</g><ellipse cx="0" cy="0" rx="17" ry="10" fill="#f3c11c" stroke="#c98a1c" stroke-width="1.5"/>';
  for(var k=0;k<7;k++){var a=k/7*PI*2;g+='<circle cx="'+f1(Math.cos(a)*11)+'" cy="'+f1(Math.sin(a)*6-2)+'" r="2.6" fill="#ffe27a"/>'}
  return g+'</g>';
}

var S={},C={};
var ZEN='';

/* ================= 1. ABEILLE ================= */
S.abeille=(function(){
  seed=11;var fur='';
  for(var i=0;i<46;i++){var a=rnd()*PI*2,r=Math.sqrt(rnd());var x=240+Math.cos(a)*r*46,y=160+Math.sin(a)*r*40;fur+='<path d="M'+f1(x)+' '+f1(y)+' l'+f1(-4-rnd()*4)+' '+f1(-3+rnd()*6)+'" stroke="#5a3a0e" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'}
  var back=bg('gSky')+'<g filter="url(#flou)" opacity=".8"><circle cx="50" cy="262" r="38" fill="#f5a4c3"/><circle cx="440" cy="52" r="34" fill="#f9d77a"/><circle cx="420" cy="270" r="30" fill="#b9e08c"/></g>'+
    '<rect x="-30" y="262" width="540" height="60" fill="url(#gHerbe)" opacity=".55"/>';
  var ombre='<ellipse cx="250" cy="270" rx="130" ry="10" fill="#000" opacity=".16" filter="url(#flou)"/>';
  var far='<g class="flap2"><ellipse cx="292" cy="88" rx="74" ry="23" transform="rotate(-22 292 88)" fill="url(#gWing)" stroke="#9fc5d8" stroke-width="1.4"/><path d="M232 108 Q290 84 346 64 M244 106 Q290 94 332 80" stroke="#9fc5d8" stroke-width="1" fill="none"/></g>'+
    '<g stroke="#2a1708" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"><path d="M226 196 L214 238 L200 262"/><path d="M262 198 L282 240 L300 262"/></g>';
  var thorax='<g class="z" data-z="thorax"><ellipse cx="240" cy="160" rx="52" ry="46" fill="url(#gFur)"/>'+fur+'<ellipse cx="226" cy="140" rx="22" ry="14" fill="#fff" opacity=".18"/></g>';
  var abd='<g class="z" data-z="abdomen"><g clip-path="url(#cAbd)"><rect x="250" y="110" width="200" height="120" fill="url(#gMiel)"/>'+
    '<path d="M300 108 Q284 170 300 232" stroke="#2a1a05" stroke-width="17" fill="none"/><path d="M340 108 Q326 170 340 232" stroke="#2a1a05" stroke-width="17" fill="none"/><path d="M380 108 Q368 170 380 232" stroke="#2a1a05" stroke-width="17" fill="none"/><path d="M416 108 Q408 170 416 232" stroke="#2a1a05" stroke-width="15" fill="none"/>'+
    '<ellipse cx="330" cy="140" rx="70" ry="16" fill="#fff" opacity=".22"/><ellipse cx="345" cy="205" rx="90" ry="26" fill="#000" opacity=".16"/></g>'+
    '<path d="M430 176 L456 181 L430 186 Z" fill="#2a1a05"/></g>';
  var head='<g class="z" data-z="tete"><path d="M150 140 Q128 74 88 58" stroke="#2a1a05" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="88" cy="58" r="5" fill="#2a1a05"/><path d="M166 136 Q176 82 148 52" stroke="#2a1a05" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="148" cy="52" r="5" fill="#2a1a05"/>'+
    '<ellipse cx="160" cy="172" rx="42" ry="40" fill="#2a1a05"/><ellipse cx="146" cy="160" rx="17" ry="25" transform="rotate(14 146 160)" fill="url(#gEye)" stroke="#fff" stroke-width="1.6"/><ellipse cx="141" cy="150" rx="5" ry="8" fill="#fff" opacity=".7"/>'+
    '<path d="M126 192 Q138 212 160 204" stroke="#e8a317" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M130 204 Q122 222 136 228" stroke="#c98a1c" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>';
  var near='<g class="z" data-z="thorax" stroke="#2a1708" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M214 198 L186 232 L172 258"/><path d="M244 204 L246 246 L242 266"/><path d="M270 196 L300 224 L318 252"/></g>'+
    '<ellipse cx="302" cy="232" rx="11" ry="9" fill="#ffd54a" stroke="#c98a1c" stroke-width="1.5"/>';
  var wing='<g class="z" data-z="thorax"><g class="flap"><ellipse cx="282" cy="104" rx="86" ry="27" transform="rotate(-14 282 104)" fill="url(#gWing)" stroke="#9fc5d8" stroke-width="1.6"/><path d="M214 124 Q282 90 360 80 M226 120 Q282 108 340 98 M244 118 Q262 96 280 84" stroke="#9fc5d8" stroke-width="1" fill="none"/></g></g>';
  var labels='<g class="lab">'+line(120,252,150,214)+T(78,270,'tête')+line(240,36,240,112)+T(240,28,'thorax',{a:'middle'})+line(396,262,370,216)+T(380,280,'abdomen')+'</g>';
  return svg(L(.12,back)+L(.2,ombre)+L(.55,far)+L(1,abd+thorax+head+labels)+L(1.35,near)+L(1.5,wing),'Schéma d\'une abeille vue de côté : tête, thorax, abdomen');
})();
C.abeille=['Le corps d\'une abeille','Trois parties : tête, thorax, abdomen. Incline le schéma avec ton doigt.'];

/* ================= 1b. AU MICROSCOPE ================= */
S.abeille2=(function(){
  var panel=function(x,y){return card(x,y,222,134)};
  var out=bg('gSky');
  // oeil
  seed=5;var eye='<g transform="translate(121,58)" clip-path="url(#cEye)"><circle r="46" fill="#241504"/>';
  for(var r=-5;r<=5;r++)for(var c=-5;c<=5;c++){var x=c*10+(r%2?5:0),y=r*8.7;if(x*x+y*y<2200)eye+=hex(x,y,5.2,'#5a3a12','#2a1a05',.8)}
  eye+='<ellipse cx="-16" cy="-18" rx="14" ry="9" fill="#fff" opacity=".35"/></g>';
  var p1=panel(10,6)+eye+T(121,122,'Œil composé : des milliers de facettes',{a:'middle',s:11.5,w:600,c:'#7a6a45'});
  // antenne
  var ant='';for(var i=0;i<11;i++){var t=i/10;var x=252+t*190,y=74-Math.sin(t*3)*18+ (i>6?10:0);ant+='<ellipse cx="'+f1(x)+'" cy="'+f1(y)+'" rx="'+f1(15-i*.9)+'" ry="'+f1(6.5-i*.35)+'" transform="rotate('+f1(-12+i*3)+' '+f1(x)+' '+f1(y)+')" fill="url(#gBrun)" stroke="#2a1708" stroke-width="1"/>'}
  var p2=panel(248,6)+ant+'<circle cx="262" cy="56" r="3" fill="#e8a317"/>'+T(359,114,'Antenne : elle sent les odeurs',{a:'middle',s:11.5,w:600,c:'#7a6a45'});
  // patte
  var leg='<path d="M40 200 L90 232 L150 214 L182 240" stroke="#2a1708" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g stroke="#8a5a14" stroke-width="1.4"><path d="M96 232 l4 9 M108 230 l4 9 M120 226 l4 9 M132 220 l4 9"/></g><ellipse cx="122" cy="202" rx="24" ry="17" fill="url(#gMiel)" stroke="#b97404" stroke-width="1.6"/><ellipse cx="116" cy="196" rx="9" ry="5" fill="#fff" opacity=".4"/>';
  var p3=panel(10,150)+leg+T(121,262,'Patte arrière : corbeille à pollen',{a:'middle',s:11.5,w:600,c:'#7a6a45'});
  // langue
  var lg='<path d="M340 222 Q352 186 372 178 L398 178 Q418 186 430 222 Q384 236 340 222 Z" fill="url(#gPetal)" stroke="rgba(120,20,60,.35)" stroke-width="1.5"/><path d="M270 182 Q320 176 372 200" stroke="#c98a5a" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="262" cy="182" rx="12" ry="13" fill="#2a1a05"/><circle cx="388" cy="206" r="4" fill="#ffd54a"/>';
  var p4=panel(248,150)+lg+T(359,262,'Langue : elle aspire le nectar',{a:'middle',s:11.5,w:600,c:'#7a6a45'});
  return svg(out+p1+p2+p3+p4,'Détails d\'une abeille : oeil, antenne, patte, langue');
})();
C.abeille2=['Au microscope','Quatre outils très fins : l\'œil, l\'antenne, la patte et la langue.'];

/* ================= 2. LES TROIS CASTES ================= */
S.castes=(function(){
  var o=bg('gSky')+'<rect x="-30" y="236" width="540" height="80" fill="url(#gHerbe)" opacity=".5"/>';
  var cols=[[90,'reine','Reine','abdomen long, une seule'],[240,'ouvriere','Ouvrière','petite, des milliers'],[390,'male','Faux-bourdon','gros yeux, quelques-uns']];
  var layers='';
  cols.forEach(function(c,i){
    var t=c[1]==='ouvriere'?'ouvriere':c[1];
    layers+=L(.5+i*.25,'<ellipse cx="'+c[0]+'" cy="228" rx="52" ry="9" fill="#000" opacity=".14" filter="url(#flou)"/>'+beeTop(c[0],156,1.08,t,0));
  });
  var t='';cols.forEach(function(c){t+=T(c[0],262,c[2],{a:'middle',s:16,c:'#2f6b3a'})+T(c[0],281,c[3],{a:'middle',s:12,w:600,c:'#7a6a45'})});
  return svg(L(.1,o)+layers+t,'Reine, ouvrière et faux-bourdon vus de dessus');
})();
C.castes=['Qui est qui ?','La reine, les ouvrières (des femelles) et les faux-bourdons (des mâles).'];

/* ================= 2b. CYCLE ================= */
S.cycle=(function(){
  var o=bg('gSky');
  var pos=[[240,60],[372,150],[240,240],[108,150]];
  var cell=function(i){var x=pos[i][0],y=pos[i][1];return '<ellipse cx="'+x+'" cy="'+(y+44)+'" rx="46" ry="8" fill="#000" opacity=".12" filter="url(#flou)"/>'+hex(x,y+6,43,'#b98a2a')+hex(x,y,40,'url(#gCireD)','#b98a2a',2)};
  var oeuf=cell(0)+'<ellipse cx="240" cy="62" rx="6" ry="15" fill="#fff" stroke="#e4d9b8"/><ellipse cx="238" cy="56" rx="2" ry="6" fill="#fff" opacity=".9"/>';
  var larve=cell(1)+'<path d="M356 142 Q344 164 372 168 Q394 160 386 140" stroke="#fffdf4" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M356 142 Q344 164 372 168 Q394 160 386 140" stroke="#e8e0c4" stroke-width="2" fill="none"/>';
  var nymphe=cell(2)+hex(240,240,34,'url(#gCire)','#d9b45a',2)+'<path d="M222 232 Q240 252 258 232" stroke="#d9b45a" stroke-width="1.6" fill="none"/><ellipse cx="240" cy="240" rx="9" ry="14" fill="#fff" opacity=".35"/>';
  var adulte=cell(3)+beeTop(108,152,.5,'ouvriere',20);
  var arrows='<defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2f6b3a"/></marker></defs><g stroke="#2f6b3a" stroke-width="3.5" fill="none" marker-end="url(#fl)" stroke-linecap="round"><path d="M284 70 Q342 76 366 108"/><path d="M372 198 Q356 240 290 244"/><path d="M196 242 Q130 238 112 200"/><path d="M110 102 Q136 70 196 64"/></g>';
  var txt=T(240,152,'21 jours',{a:'middle',s:20,c:'#2f6b3a'})+T(240,172,'pour une ouvrière',{a:'middle',s:11.5,w:600,c:'#7a6a45'})+
    T(292,34,'1. œuf (jours 1 à 3)',{s:12.5,c:'#1f5f8b'})+T(392,196,'2. larve',{s:12.5,c:'#1f5f8b'})+T(392,212,'(jours 4 à 9)',{s:11.5,w:600,c:'#7a6a45'})+
    T(294,282,'3. nymphe, cellule fermée',{s:12.5,c:'#1f5f8b'})+T(6,226,'4. abeille adulte',{s:12.5,c:'#1f5f8b'})+T(6,243,'(jour 21)',{s:11.5,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.8,oeuf+larve+nymphe+adulte)+L(.4,arrows)+L(1.1,txt),'Cycle de vie d\'une ouvrière : oeuf, larve, nymphe, adulte');
})();
C.cycle=['Quatre étapes','Œuf, larve, nymphe, adulte : une métamorphose complète. Les durées exactes sont des repères.'];

/* ================= 2c. DUREES ================= */
S.dev=(function(){
  var o=bg('gSky');var x0=120,pd=12.8;
  var ticks='';for(var d=0;d<=25;d+=5){var x=x0+d*pd;ticks+='<path d="M'+x+' 52 V232" stroke="#d6cfae" stroke-width="1.2" stroke-dasharray="3 5"/>'+T(x,250,d,{a:'middle',s:12,w:600,c:'#7a6a45'})}
  var bar=function(y,days,c1,c2,nom){var w=days*pd;return '<rect x="'+x0+'" y="'+(y+9)+'" width="'+w+'" height="30" rx="9" fill="#000" opacity=".14" filter="url(#flou)"/><rect x="'+x0+'" y="'+y+'" width="'+w+'" height="30" rx="9" fill="url(#'+c1+')"/><rect x="'+x0+'" y="'+y+'" width="'+w+'" height="11" rx="6" fill="#fff" opacity=".25"/>'+
    T(x0+w+10,y+21,days+' j',{s:17,c:'#4a3417'})+'<circle cx="60" cy="'+(y+15)+'" r="17" fill="url(#'+c1+')" stroke="#fff" stroke-width="2"/>'+T(60,y+21,nom[0],{a:'middle',s:17,c:'#fff'})+T(86,y+20,nom,{s:13,c:'#4a3417',w:700}).replace('x="86"','x="86" opacity="0"')};
  var b=bar(60,16,'gRouge','gRouge','R')+bar(112,21,'gMiel','gMiel','O')+bar(164,24,'gVertB','gVertB','F');
  var legend=T(100,30,'Durée de développement, de l\'œuf à l\'adulte',{s:14,c:'#2f6b3a'})+T(14,276,'R = reine   O = ouvrière   F = faux-bourdon',{s:12,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.5,ticks)+L(1,b)+L(.3,legend),'Durées de développement : reine 16 jours, ouvrière 21, faux-bourdon 24');
})();
C.dev=['Combien de jours ?','La reine sort la première (16 jours), puis l\'ouvrière (21) et le faux-bourdon (24).'];

/* ================= 3. RUCHE ISO ================= */
S.ruche=(function(){
  var ox=190,oy=168,w=92,d=70,ext=24;
  var wood=['url(#gWoodT)','url(#gWoodL)','url(#gWoodR)'];
  var roof=['url(#gRoofT)','url(#gRoofL)','url(#gRoofR)'];
  var a=function(i,j,k){return P(ox,oy,i,j,k)};
  var o=bg('gSky')+'<rect x="-30" y="256" width="540" height="60" fill="url(#gHerbe)" opacity=".5"/>';
  var shadow='<ellipse cx="'+f1(ox+10)+'" cy="258" rx="120" ry="16" fill="#000" opacity=".16" filter="url(#flou)"/>';
  var plancher='<g class="z" data-z="plancher">'+isoBox(ox,oy,0,w,d+ext,10,wood[0].replace('WoodT','WoodT'),'url(#gWoodL)','url(#gWoodR)')+'</g>'+
    '<g class="z" data-z="envol">'+poly([a(0,d,10),a(w,d,10),a(w,d+ext,10),a(0,d+ext,10)],'url(#gEnvol)')+'</g>';
  var corpsK=24;
  var corps='<g class="z" data-z="corps">'+isoBox(ox,oy,corpsK,w,d,46,wood[0],wood[1],wood[2])+
    poly([a(22,d,corpsK+4),a(62,d,corpsK+4),a(62,d,corpsK+11),a(22,d,corpsK+11)],'#3a2208','rgba(0,0,0,.4)')+
    '<g stroke="rgba(90,55,10,.35)" stroke-width="1">'+[12,24,36].map(function(k){var p=a(0,d,corpsK+k),q=a(w,d,corpsK+k);var r=a(w,0,corpsK+k);return '<path fill="none" d="M'+p+' L'+q+' L'+r+'"/>'}).join('')+'</g></g>';
  var hK=corpsK+46+14;
  var hausse='<g class="z" data-z="hausse">'+isoBox(ox,oy,hK,w,d,30,'url(#gMielT)','url(#gMielL)','url(#gMielR)')+
    '<g stroke="rgba(120,70,5,.45)" stroke-width="1.2">'+[1,2,3,4,5].map(function(n){var i=n*w/6;var p=a(i,d,hK),q=a(i,d,hK+30);return '<path fill="none" d="M'+p+' L'+q+'"/>'}).join('')+'</g></g>';
  var tK=hK+30+14;
  var toit='<g class="z" data-z="toit">'+isoBox(ox,oy,tK,w+10,d+10,16,roof[0],roof[1],roof[2]).replace(/NaN/g,'0')+'</g>';
  var labs='<g class="lab">'+line(302,62,262,76)+T(308,66,'toit')+line(302,112,258,120)+T(308,116,'hausse')+line(302,170,256,178)+T(308,174,'corps')+line(302,212,246,218)+T(308,216,'plancher')+line(302,254,222,244)+T(308,258,'planche d\'envol')+'</g>';
  return svg(L(.1,o)+L(.2,shadow)+L(.5,plancher)+L(.9,corps)+L(1.3,hausse)+L(1.8,toit)+L(.9,labs),'Ruche en vue éclatée : toit, hausse, corps, plancher et planche d\'envol');
})();
C.ruche=['La ruche éclatée','Chaque étage est tiré vers le haut pour bien le voir. Incline le schéma.'];

/* ================= 3b. RAYON ================= */
S.rayon=(function(){
  var o=bg('gSky');var R=20,w=Math.sqrt(3)*R,x0=44,y0=64,cxc=0,cyc=0,cells=[];
  for(var r=0;r<6;r++)for(var c=0;c<7;c++){cells.push({x:x0+c*w+(r%2?w/2:0),y:y0+r*1.5*R})}
  cxc=x0+3*w+w/4;cyc=y0+2.5*1.5*R;
  var thick='',top='';
  cells.forEach(function(ce,i){
    var dist=Math.hypot(ce.x-cxc,ce.y-cyc),ang=Math.atan2(ce.y-cyc,ce.x-cxc);
    var kind=dist<58?'couvain':(dist<100&&ang<.4&&ang>-2.9?'pollen':'miel');
    var fill=kind==='couvain'?'url(#gCire)':(kind==='pollen'?'url(#gPollen)':'url(#gMielC)');
    thick+=hex(ce.x,ce.y+9,R,'#9a6d1c');
    var inner=hex(ce.x,ce.y,R,'url(#gCireD)','#b98a2a',1.6)+hex(ce.x,ce.y,R*.8,fill);
    if(kind==='couvain'){inner+='<path d="M'+f1(ce.x-7)+' '+f1(ce.y-4)+' Q'+f1(ce.x-9)+' '+f1(ce.y+8)+' '+ce.x+' '+f1(ce.y+9)+' Q'+f1(ce.x+9)+' '+f1(ce.y+6)+' '+f1(ce.x+6)+' '+f1(ce.y-5)+'" stroke="#fffdf4" stroke-width="7" fill="none" stroke-linecap="round"/>'}
    if(kind==='miel'){inner+='<ellipse cx="'+f1(ce.x-5)+'" cy="'+f1(ce.y-6)+'" rx="6" ry="3.5" fill="#fff" opacity=".35"/>'}
    top+=inner;
  });
  var bee=beeTop(150,122,.4,'ouvriere',-30);
  var leg='<g transform="translate(358,86)">'+hex(0,0,15,'url(#gCire)','#b98a2a',1.6)+'<path d="M-4 -2 Q-5 7 0 8 Q5 6 4 -2" stroke="#fffdf4" stroke-width="5" fill="none" stroke-linecap="round"/></g>'+
    '<g transform="translate(358,134)">'+hex(0,0,15,'url(#gPollen)','#b98a2a',1.6)+'</g>'+
    '<g transform="translate(358,182)">'+hex(0,0,15,'url(#gMielC)','#b98a2a',1.6)+'</g>'+
    '<g transform="translate(358,230)">'+hex(0,0,15,'url(#gCireD)','#b98a2a',1.6)+'</g>';
  var lt=T(386,90,'couvain',{s:14})+T(386,106,'œufs, larves',{s:11.5,w:600,c:'#7a6a45'})+T(386,138,'pollen',{s:14})+T(386,154,'réserve',{s:11.5,w:600,c:'#7a6a45'})+T(386,186,'miel',{s:14})+T(386,202,'fermé, cire',{s:11.5,w:600,c:'#7a6a45'})+T(386,234,'alvéole vide',{s:14});
  var shadow='<ellipse cx="190" cy="268" rx="140" ry="12" fill="#000" opacity=".15" filter="url(#flou)"/>';
  return svg(L(.1,o)+L(.2,shadow)+L(.55,thick)+L(1,top)+L(1.5,bee)+L(.3,leg+lt),'Un rayon de cire : couvain, pollen et miel');
})();
C.rayon=['Dans un rayon','Les alvéoles ont six côtés. Chacune a son usage : élever, mettre en réserve, stocker le miel.'];

/* ================= 3c. OUTILS ================= */
S.outils=(function(){
  var o=bg('gSky');
  var voile='<ellipse cx="121" cy="62" rx="54" ry="11" fill="#d9c28a" stroke="#a37a1c" stroke-width="1.5"/><path d="M96 62 Q121 18 146 62 Z" fill="#e8d6a0" stroke="#a37a1c" stroke-width="1.5"/><path d="M80 66 Q121 118 162 66" fill="rgba(255,255,255,.55)" stroke="#8a8a8a" stroke-width="1.3"/><g stroke="#8a8a8a" stroke-width=".7" opacity=".7"><path d="M92 74 L150 74 M96 82 L146 82 M104 92 L138 92"/><path d="M104 68 L108 100 M121 68 V108 M138 68 L134 100"/></g>';
  var enf='<rect x="332" y="38" width="46" height="62" rx="10" fill="url(#gRoofL)" stroke="#5b6770" stroke-width="1.5"/><path d="M340 38 L350 20 L370 20 L374 38" fill="url(#gRoofT)" stroke="#5b6770" stroke-width="1.5"/><path d="M378 76 L410 94 L410 84 L378 66" fill="#6b3f1a" stroke="#3a2208" stroke-width="1.5"/><g class="fumee" fill="#fff" opacity=".7"><circle cx="360" cy="12" r="6"/><circle cx="368" cy="4" r="5"/></g>';
  var cadre='<rect x="76" y="168" width="94" height="66" fill="url(#gMielC)" stroke="#8a5a14" stroke-width="3"/>'+(function(){var s='';for(var r=0;r<4;r++)for(var c=0;c<5;c++)s+=hex(88+c*17+(r%2?8:0),182+r*14,8,'url(#gMiel)','#c98a1c',1);return s})()+'<rect x="72" y="164" width="102" height="8" fill="#d9a85a" stroke="#8a5a14" stroke-width="1.5"/>';
  var pot='<path d="M338 190 Q336 176 348 174 L376 174 Q388 176 386 190 L388 232 Q362 242 336 232 Z" fill="url(#gMielC)" stroke="#b97404" stroke-width="1.8"/><rect x="342" y="162" width="40" height="14" rx="4" fill="#c9533d" stroke="#8a3524" stroke-width="1.5"/><rect x="346" y="200" width="32" height="22" rx="4" fill="#fff8e0" opacity=".85"/><ellipse cx="350" cy="190" rx="4" ry="9" fill="#fff" opacity=".5"/>';
  return svg(o+card(10,12,222,134)+L(.7,voile)+T(121,136,'Voile : protège le visage',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    card(248,12,222,134)+L(.9,enf)+T(359,136,'Enfumoir : calme les abeilles',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    card(10,156,222,134)+L(.7,cadre)+T(121,278,'Cadre : rayon plein de miel',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    card(248,156,222,134)+L(.9,pot)+T(359,278,'Pot : le miel est prêt',{a:'middle',s:12,w:600,c:'#7a6a45'}),'Outils de l\'apiculteur');
})();
C.outils=['L\'équipement','L\'apiculteur travaille calmement, avec un voile, un enfumoir et du matériel adapté.'];

/* ================= 4. POLLEN : ANATOMIE ================= */
S.pollen=(function(){
  var o=bg('gSky')+'<rect x="-30" y="256" width="540" height="60" fill="url(#gHerbe)" opacity=".5"/>';
  var tige='<path d="M240 190 Q232 236 240 270" stroke="#2f7a3a" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="204" cy="236" rx="36" ry="12" transform="rotate(-24 204 236)" fill="url(#gLeaf)"/><ellipse cx="282" cy="224" rx="34" ry="11" transform="rotate(22 282 224)" fill="url(#gLeaf)"/>';
  var cx=240,cy=162;var pet='<ellipse cx="'+cx+'" cy="'+(cy+36)+'" rx="86" ry="12" fill="#000" opacity=".1" filter="url(#flou)"/><g transform="translate('+cx+','+cy+') scale(1.6)"><g transform="scale(1,.6)">';
  for(var i=0;i<5;i++)pet+='<ellipse cx="0" cy="-42" rx="26" ry="42" transform="rotate('+(i*72)+')" fill="url(#gPetal)" stroke="rgba(120,20,60,.3)" stroke-width="1.2"/>';
  pet+='</g></g>';
  var centre='<g class="z" data-z="fleur"><ellipse cx="240" cy="160" rx="26" ry="14" fill="#f3c11c" stroke="#c98a1c" stroke-width="1.5"/>';
  var an='';[[-34,-20],[-18,-34],[14,-36],[34,-22],[40,-4],[-40,-6]].forEach(function(p){an+='<path d="M240 160 L'+(240+p[0]*.9)+' '+(160+p[1]*1)+'" stroke="#e8c55a" stroke-width="3" stroke-linecap="round"/><ellipse cx="'+(240+p[0])+'" cy="'+(160+p[1])+'" rx="7" ry="5" fill="#f3c11c" stroke="#c98a1c" stroke-width="1"/><circle cx="'+(240+p[0]+2)+'" cy="'+(160+p[1]-2)+'" r="1.6" fill="#fff4b0"/>'});
  var pis='<path d="M240 160 L240 112" stroke="#6fae4a" stroke-width="5" stroke-linecap="round"/><ellipse cx="240" cy="108" rx="9" ry="7" fill="#7fc56a" stroke="#2f7a3a" stroke-width="1.5"/>';
  var abeille=beeTop(366,74,.52,'ouvriere',-62);
  var labs='<g class="lab">'+line(120,196,150,176)+T(14,208,'pétale')+line(352,176,286,170,'#1f5f8b')+T(358,188,'étamine')+T(358,204,'(le pollen)',{s:12,w:600,c:'#7a6a45'})+line(150,70,230,106)+T(14,66,'pistil')+line(150,246,240,178)+T(40,262,'nectar, au fond')+'</g>';
  return svg(L(.1,o)+L(.5,tige)+L(.9,pet)+L(1.4,centre+an+pis+'</g>')+L(1.9,abeille)+L(1,labs),'Anatomie d\'une fleur : pétales, étamines, pistil');
})();
C.pollen=['Une fleur de près','Le pollen est sur les étamines. Il doit arriver jusqu\'au pistil d\'une autre fleur.'];

/* ================= 4b. TRAJET ================= */
S.pollen2=(function(){
  var o=bg('gSky')+'<rect x="-30" y="252" width="540" height="60" fill="url(#gHerbe)" opacity=".5"/>';
  var tiges='<path d="M86 270 Q90 220 86 190" stroke="#2f7a3a" stroke-width="7" fill="none"/><path d="M394 270 Q390 222 394 196" stroke="#2f7a3a" stroke-width="7" fill="none"/>';
  var f1_=fleur(86,170,.95,'url(#gPetal)'),f2_=fleur(394,176,.95,'url(#gPetal2)');
  var chemin='<path d="M110 150 Q170 60 226 96" stroke="#1f5f8b" stroke-width="3.5" fill="none" stroke-dasharray="7 7" stroke-linecap="round"/><path d="M270 96 Q340 60 380 140" stroke="#1f5f8b" stroke-width="3.5" fill="none" stroke-dasharray="7 7" stroke-linecap="round" marker-end="url(#fl2)"/><defs><marker id="fl2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#1f5f8b"/></marker></defs>';
  var grains='<g fill="#ffd54a" stroke="#c98a1c" stroke-width=".8"><circle cx="150" cy="96" r="3"/><circle cx="168" cy="82" r="3"/><circle cx="318" cy="82" r="3"/><circle cx="342" cy="96" r="3"/><circle cx="360" cy="116" r="3"/></g>';
  var ab=beeTop(248,96,.55,'ouvriere',-90);
  var tx=T(16,30,'1  Elle butine et se couvre de pollen',{s:13,c:'#1f5f8b'})+T(240,176,'2  Elle vole plus loin',{s:13,c:'#1f5f8b',a:'middle'})+T(468,288,'3  Le pollen se dépose',{s:13,c:'#1f5f8b',a:'end'});
  return svg(L(.1,o)+L(.4,tiges)+L(.8,f1_+f2_)+L(.6,chemin+grains)+L(1.6,ab)+L(.3,tx),'Une abeille transporte le pollen d\'une fleur à l\'autre');
})();
C.pollen2=['Le voyage du pollen','Du pollen reste collé aux poils de l\'abeille, puis tombe sur la fleur suivante.'];

/* ================= 4c. FRUIT ================= */
S.fruit=(function(){
  var o=bg('gSky');var xs=[62,186,310,430];
  var fl=fleur(xs[0],130,.55,'url(#gPetal)');
  var jeune='<ellipse cx="'+xs[1]+'" cy="164" rx="40" ry="8" fill="#000" opacity=".1" filter="url(#flou)"/><circle cx="'+xs[1]+'" cy="128" r="18" fill="url(#gLeaf)"/><g stroke="#e0457b" stroke-width="2.2" stroke-linecap="round"><path d="M'+(xs[1]-26)+' 106 l-6 -8 M'+(xs[1]+26)+' 110 l8 -6"/></g>';
  var letchi='<ellipse cx="'+xs[2]+'" cy="170" rx="40" ry="8" fill="#000" opacity=".12" filter="url(#flou)"/><circle cx="'+xs[2]+'" cy="130" r="32" fill="url(#gLetchi)" stroke="#8d1a1a" stroke-width="1.5"/>'+(function(){var s='';seed=3;for(var i=0;i<26;i++){var a=rnd()*PI*2,r=Math.sqrt(rnd())*26;s+='<circle cx="'+f1(xs[2]+Math.cos(a)*r)+'" cy="'+f1(130+Math.sin(a)*r)+'" r="2.2" fill="#e8654a" opacity=".6"/>'}return s})()+'<path d="M'+xs[2]+' 100 q4 -18 -10 -24 M'+xs[2]+' 100 q10 -12 22 -10" stroke="#2f7a3a" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="'+(xs[2]-10)+'" cy="118" rx="7" ry="4" fill="#fff" opacity=".4"/>';
  var coupe='<ellipse cx="'+xs[3]+'" cy="170" rx="40" ry="8" fill="#000" opacity=".12" filter="url(#flou)"/><circle cx="'+xs[3]+'" cy="130" r="32" fill="#b02a2a"/><circle cx="'+xs[3]+'" cy="130" r="27" fill="#fff6e6"/><ellipse cx="'+xs[3]+'" cy="132" rx="11" ry="15" fill="url(#gBrun)"/><ellipse cx="'+(xs[3]-4)+'" cy="126" rx="3" ry="5" fill="#fff" opacity=".4"/>';
  var ar='<defs><marker id="fl3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2f6b3a"/></marker></defs><g stroke="#2f6b3a" stroke-width="3" fill="none" marker-end="url(#fl3)" stroke-linecap="round"><path d="M104 130 H140"/><path d="M228 130 H262"/><path d="M356 130 H384"/></g>';
  var tx='';var ti=[['La fleur',xs[0]],['Elle est pollinisée',xs[1]],['Le fruit grandit',xs[2]],['La graine',xs[3]]];
  ti.forEach(function(t){tx+=T(t[1],210,t[0],{a:'middle',s:13,c:'#2f6b3a'})});
  tx+=T(xs[2],228,'(ici un letchi)',{a:'middle',s:11.5,w:600,c:'#7a6a45'})+T(xs[3],228,'à l\'intérieur',{a:'middle',s:11.5,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.6,fl+jeune)+L(1,letchi+coupe)+L(.4,ar)+L(.3,tx),'De la fleur au fruit et à la graine');
})();
C.fruit=['De la fleur au fruit','Sans pollinisation, la fleur ne peut pas devenir un fruit avec sa graine.'];

/* ================= 5. PROCESS MIEL ================= */
S.process=(function(){
  var o=bg('gSky');var xs=[58,172,288,404];
  var fl=fleur(xs[0],118,.5,'url(#gPetal)')+beeTop(xs[0]+16,72,.34,'ouvriere',-40);
  var two=beeTop(xs[1]-18,112,.32,'ouvriere',70)+beeTop(xs[1]+20,112,.32,'ouvriere',-70)+'<ellipse cx="'+xs[1]+'" cy="110" rx="5" ry="6" fill="#ffd54a" stroke="#c98a1c"/><g stroke="#2f6b3a" stroke-width="2" fill="none" stroke-linecap="round"><path d="M'+(xs[1]-18)+' 78 q-6 -8 0 -16 M'+(xs[1])+' 74 q-6 -8 0 -16 M'+(xs[1]+18)+' 78 q-6 -8 0 -16"/></g>';
  var comb=(function(){var s='';[[-18,0],[0,0],[18,0],[-9,-16],[9,-16],[-9,16],[9,16]].forEach(function(p,i){s+=hex(xs[2]+p[0]*1.2,112+p[1]*1.2,11,'url(#gCireD)','#b98a2a',1.4)+hex(xs[2]+p[0]*1.2,112+p[1]*1.2,9,i===1||i===3||i===4?'url(#gCire)':'url(#gMielC)')});return s})();
  var jar='<path d="M'+(xs[3]-26)+' 120 Q'+(xs[3]-30)+' 100 '+(xs[3]-18)+' 96 L'+(xs[3]+18)+' 96 Q'+(xs[3]+30)+' 100 '+(xs[3]+26)+' 120 L'+(xs[3]+28)+' 150 Q'+xs[3]+' 160 '+(xs[3]-28)+' 150 Z" fill="url(#gMielC)" stroke="#b97404" stroke-width="2"/><rect x="'+(xs[3]-22)+'" y="82" width="44" height="16" rx="5" fill="#c9533d" stroke="#8a3524"/><ellipse cx="'+(xs[3]-12)+'" cy="124" rx="4" ry="12" fill="#fff" opacity=".45"/>';
  var ca=function(x,y,t){return '<rect x="'+(x-50)+'" y="'+y+'" width="100" height="136" rx="14" fill="#fff" stroke="#e3dcc6" filter="url(#ombre)"/><circle cx="'+(x-34)+'" cy="'+(y+16)+'" r="11" fill="#2f6b3a"/>'+T(x-34,y+21,t,{a:'middle',s:14,c:'#fff'})};
  var cards=ca(xs[0],20,1)+ca(xs[1],20,2)+ca(xs[2],20,3)+ca(xs[3],20,4);
  var tx=T(xs[0],182,'Récolte',{a:'middle',s:13,c:'#2f6b3a'})+T(xs[0],198,'du nectar',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    T(xs[1],182,'Échange et',{a:'middle',s:13,c:'#2f6b3a'})+T(xs[1],198,'séchage (ailes)',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    T(xs[2],182,'Stockage,',{a:'middle',s:13,c:'#2f6b3a'})+T(xs[2],198,'opercule de cire',{a:'middle',s:12,w:600,c:'#7a6a45'})+
    T(xs[3],182,'Extraction',{a:'middle',s:13,c:'#2f6b3a'})+T(xs[3],198,'et mise en pot',{a:'middle',s:12,w:600,c:'#7a6a45'});
  var ar='<g fill="#2f6b3a"><path d="M114 88 l12 6 -12 6z" transform="translate(0,-4)"/><path d="M228 88 l12 6 -12 6z" transform="translate(0,-4)"/><path d="M344 88 l12 6 -12 6z" transform="translate(0,-4)"/></g>';
  var bas='<rect x="20" y="220" width="440" height="60" rx="14" fill="#eef6ea"/>'+T(240,246,'Le nectar contient beaucoup d\'eau. Le miel en contient environ 17 à 20 %.',{a:'middle',s:13,c:'#2f6b3a'})+T(240,266,'(17,4 % en moyenne pour le miel de baies roses de La Réunion)',{a:'middle',s:12,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.3,cards+tx)+L(1,fl)+L(1.2,two)+L(1,'<g>'+comb+'</g>')+L(1.2,jar)+L(.2,ar+bas),'Du nectar au miel en quatre étapes');
})();
C.process=['Comment naît le miel','Quatre étapes, de la fleur au pot.'];

/* ================= 5b. CALENDRIER ================= */
S.miel=(function(){
  var o=bg('gSky');var x0=116,mw=29;
  var mois='JFMAMJJASOND';var hd='';
  hd+='<rect x="'+x0+'" y="34" width="'+(mw*4)+'" height="18" fill="#ffd9b0" opacity=".8"/><rect x="'+(x0+mw*4)+'" y="34" width="'+(mw*6)+'" height="18" fill="#cfe3f2" opacity=".9"/><rect x="'+(x0+mw*10)+'" y="34" width="'+(mw*2)+'" height="18" fill="#ffd9b0" opacity=".8"/>';
  for(var i=0;i<12;i++)hd+=T(x0+i*mw+mw/2,48,mois[i],{a:'middle',s:12.5,w:700,c:'#4a3417'});
  hd+=T(x0+2*mw,26,'été austral',{a:'middle',s:11,w:600,c:'#a0622a'})+T(x0+7*mw,26,'hiver austral',{a:'middle',s:11,w:600,c:'#2d6b90'});
  var grid='';for(var g=0;g<=12;g++)grid+='<path d="M'+(x0+g*mw)+' 54 V250" stroke="#e3dcc6" stroke-width="1"/>';
  var bar=function(y,from,to,grad,nom,sub){var x=x0+from*mw,w=(to-from)*mw;return '<rect x="'+x+'" y="'+(y+8)+'" width="'+w+'" height="30" rx="10" fill="#000" opacity=".13" filter="url(#flou)"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="30" rx="10" fill="url(#'+grad+')"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="11" rx="6" fill="#fff" opacity=".25"/>'+T(10,y+16,nom,{s:14,c:'#4a3417'})+T(10,y+31,sub,{s:11,w:600,c:'#7a6a45'})};
  var b=bar(70,2,4,'gPetalB','Baies roses','mars à avril')+bar(120,7,9,'gRouge','Letchi','août à septembre')+bar(170,0,12,'gVertB','Forêt','toute l\'année');
  var pic='<g transform="translate(396,86)">'+[[0,0],[10,6],[-10,8],[4,-10],[-4,-2]].map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4.2" fill="#e0457b"/>'}).join('')+'</g>'+
    '<g transform="translate(396,136)"><circle r="12" fill="url(#gLetchi)"/><path d="M0 -12 q6 -10 14 -6" stroke="#2f7a3a" stroke-width="3" fill="none"/></g>'+
    '<g transform="translate(296,244)"/>';
  var note=T(240,268,'Les dates changent selon l\'altitude, la météo et l\'année.',{a:'middle',s:12,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.3,hd+grid)+L(1,b)+L(1.4,pic)+L(.3,note),'Calendrier des miels de La Réunion');
})();
C.miel=['Le calendrier des miels','Baies roses en mars et avril, letchi en août et septembre, forêt presque toute l\'année.'];

/* ================= 5c. COUPE DE L'ILE ================= */
S.coupe=(function(){
  var ciel=bg('gSky');
  var mer='<rect x="-30" y="248" width="540" height="80" fill="url(#gMer)"/><path d="M-30 252 Q40 244 110 252 T250 252 T390 252 T530 252" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>';
  var mpath='M-10 250 L40 232 Q90 200 150 150 L196 100 Q226 78 252 104 L304 164 Q350 206 420 230 L500 250 Z';
  var plan='<defs><clipPath id="cMont"><path d="'+mpath+'"/></clipPath></defs><g clip-path="url(#cMont)"><rect x="-10" y="60" width="520" height="200" fill="url(#gMont)"/><rect x="-10" y="186" width="520" height="70" fill="#7fc56a" opacity=".9"/><rect x="-10" y="136" width="520" height="52" fill="#4f9a4a" opacity=".9"/><rect x="-10" y="70" width="520" height="68" fill="#2f6b3a" opacity=".92"/></g><path d="M196 100 Q226 78 252 104" stroke="#fff" stroke-width="2.4" fill="none" opacity=".5"/>';
  var arbre=function(x,y,s,c){return '<g transform="translate('+x+','+y+') scale('+s+')"><rect x="-2" y="0" width="4" height="12" fill="#6b4a1c"/><circle cx="0" cy="-4" r="11" fill="'+c+'"/></g>'};
  var tr=arbre(70,226,1,'#c9533d')+arbre(92,220,1,'#c9533d')+arbre(104,214,.9,'#e0457b')+arbre(142,170,1,'#3f8a4c')+arbre(160,148,1,'#2f7a3a')+arbre(200,120,1,'#2f6b3a')+arbre(232,106,1.1,'#2a5a30');
  var labs='<g class="lab">'+T(10,22,'Hauts : forêt de montagne,',{s:13,c:'#2f6b3a'})+T(10,38,'miel de forêt et de tan rouge',{s:12,w:600,c:'#7a6a45'})+line(150,44,214,92,'#2f6b3a')+
    T(470,22,'Mi-pentes : forêt, baies roses',{s:13,c:'#2f6b3a',a:'end'})+line(400,28,170,160,'#2f6b3a')+
    T(10,276,'Bas de l\'île : letchis, baies roses',{s:13,c:'#2f6b3a'})+line(150,266,98,236,'#2f6b3a')+'</g>';
  var nt=T(470,292,'schéma, pas à l\'échelle',{a:'end',s:10.5,w:600,c:'#fff'});
  return svg(L(.1,ciel)+L(.5,plan+tr)+L(.3,mer)+L(.9,labs)+nt,'Coupe schématique de l\'île : des miels du bas aux miels des Hauts');
})();
C.coupe=['De la mer aux Hauts','Les miels changent avec l\'altitude. Schéma simplifié, à valider avec un apiculteur.'];

/* ================= 6. CHAINE ================= */
S.garde=(function(){
  var o=bg('gSky');
  var nod=function(x,y,c1,ico,t){return '<ellipse cx="'+x+'" cy="'+(y+38)+'" rx="40" ry="7" fill="#000" opacity=\".12\" filter="url(#flou)"/><circle cx="'+x+'" cy="'+y+'" r="38" fill="'+c1+'" stroke="#fff" stroke-width="4"/>'+ico+T(t==='Fruits'?x+44:x,t==='Fleurs'?y-48:(t==='Fruits'?y+60:y+64),t,{a:'middle',s:14,c:'#2f6b3a'})};
  var fl=fleur(90,150,.5,'url(#gPetal)'); var ab=beeTop(240,70,.48,'ouvriere',-30); var fr='<circle cx="390" cy="150" r="22" fill="url(#gLetchi)"/><path d="M390 128 q4 -12 14 -10" stroke="#2f7a3a" stroke-width="4" fill="none"/>';
  var nous='<circle cx="240" cy="222" r="9" fill="#f2c9a0"/><path d="M226 246 Q240 232 254 246 L254 264 L226 264 Z" fill="#1f5f8b"/><path d="M231 220 q9 -10 18 0" fill="#3a2208"/>';
  var nodes=nod(90,150,'#fde4ee','', 'Fleurs')+nod(240,70,'#fff3cf','','Abeilles')+nod(390,150,'#e3f2d4','','Fruits')+nod(240,222,'#dbeaf6','','Nous');
  var ar='<defs><marker id="fl4" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2f6b3a"/></marker></defs><g stroke="#2f6b3a" stroke-width="4" fill="none" marker-end="url(#fl4)" stroke-linecap="round"><path d="M112 118 Q160 76 196 76"/><path d="M284 76 Q350 80 372 114"/><path d="M382 190 Q350 226 290 226"/><path d="M190 226 Q112 224 96 190"/></g>';
  var txt=T(240,152,'Si un maillon manque,',{a:'middle',s:12.5,c:'#4a3417',w:700})+T(240,168,'la chaîne se brise.',{a:'middle',s:12.5,c:'#4a3417',w:700});
  return svg(L(.1,o)+L(.4,ar)+L(.9,nodes+fl+ab+fr+nous)+L(.3,txt),'Chaîne : fleurs, abeilles, fruits, habitants de l\'île');
})();
C.garde=['Une chaîne fragile','Les fleurs nourrissent les abeilles, les abeilles font les fruits, les fruits nous nourrissent.'];

/* ================= 6b. VARROA ================= */
S.varroa=(function(){
  var o=bg('gSky');
  var ab=beeTop(150,160,1.3,'ouvriere',0);
  var mite=function(x,y,s,leg){var g='<g transform="translate('+x+','+y+') scale('+s+')"><g stroke="#7a3a1a" stroke-width="'+(leg?4:2)+'" stroke-linecap="round" fill="none"><path d="M-30 -8 L-52 -20 M-32 0 L-56 0 M-30 8 L-52 22 M-22 16 L-34 34"/><path d="M30 -8 L52 -20 M32 0 L56 0 M30 8 L52 22 M22 16 L34 34"/></g><ellipse cx="0" cy="0" rx="36" ry="28" fill="url(#gVarroa)" stroke="#5a2410" stroke-width="2"/><ellipse cx="-9" cy="-10" rx="14" ry="7" fill="#fff" opacity=".3"/></g>';return g};
  var petit=mite(150,138,.26,false);
  var loupe='<path d="M168 136 L300 96 M168 144 L300 228" stroke="#1f5f8b" stroke-width="1.6" stroke-dasharray="5 5" fill="none"/><circle cx="368" cy="162" r="100" fill="#fff" stroke="#1f5f8b" stroke-width="3" filter="url(#ombre)"/><circle cx="368" cy="162" r="94" fill="url(#gSky)"/>'+mite(368,166,1.5,true);
  var tx=T(368,288,'Varroa, grossi : environ 1 à 2 mm',{a:'middle',s:12.5,c:'#7a3a1a'})+T(150,290,'sur une abeille',{a:'middle',s:12,w:600,c:'#7a6a45'});
  return svg(L(.1,o)+L(.9,ab+petit)+L(1.2,loupe)+L(.3,tx),'Un varroa sur une abeille, agrandi dans une loupe');
})();
C.varroa=['Le varroa','Un acarien minuscule qui se fixe sur les abeilles. Il a été repéré à La Réunion en 2017.'];

/* ================= 6c. GESTES ================= */
S.gestes=(function(){
  var o=bg('gSky');
  var cards=card(10,12,222,134)+card(248,12,222,134)+card(10,156,222,134)+card(248,156,222,134);
  var fl=fleur(70,100,.5,'url(#gPetal)')+fleur(122,88,.42,'url(#gPetal2)')+fleur(172,104,.5,'url(#gPetal)');
  var eau='<ellipse cx="360" cy="108" rx="62" ry="22" fill="#b6c2cb" stroke="#7d8a93" stroke-width="2"/><ellipse cx="360" cy="104" rx="52" ry="16" fill="#8fd0ee"/><ellipse cx="344" cy="100" rx="14" ry="4" fill="#fff" opacity=".6"/><g fill="#a8845a"><ellipse cx="380" cy="108" rx="9" ry="5"/><ellipse cx="352" cy="112" rx="8" ry="4.5"/></g>'+beeTop(392,78,.26,'ouvriere',25);
  var spray='<rect x="90" y="210" width="40" height="62" rx="8" fill="#7fb8d8" stroke="#3a7a9a" stroke-width="2"/><rect x="100" y="196" width="22" height="16" fill="#555"/><path d="M122 200 L146 194" stroke="#555" stroke-width="6" stroke-linecap="round"/><g fill="#8fd0ee" opacity=".8"><circle cx="156" cy="192" r="3"/><circle cx="164" cy="188" r="2.4"/><circle cx="162" cy="198" r="2.4"/></g><circle cx="120" cy="228" r="46" fill="none" stroke="#c9533d" stroke-width="7" opacity=".9"/><path d="M88 262 L152 194" stroke="#c9533d" stroke-width="7" stroke-linecap="round" opacity=".9"/>';
  var essaim='<path d="M360 190 Q340 214 352 252 Q360 276 372 252 Q386 214 360 190 Z" fill="url(#gFur)" stroke="#5a3a0e" stroke-width="1.5"/><g fill="#2a1a05">'+(function(){var s='';seed=9;for(var i=0;i<22;i++)s+='<circle cx="'+f1(350+rnd()*20)+'" cy="'+f1(200+rnd()*52)+'" r="2.6"/>';return s})()+'</g><path d="M360 170 V192" stroke="#6b4a1c" stroke-width="6"/>';
  var adulte='<circle cx="430" cy="236" r="10" fill="#f2c9a0"/><path d="M418 262 Q430 246 442 262 L442 276 L418 276 Z" fill="#1f5f8b"/><path d="M420 232 q10 -10 20 0" fill="#3a2208"/>';
  var tx=T(121,136,'Planter des fleurs',{a:'middle',s:13,c:'#2f6b3a'})+T(359,136,'Laisser de l\'eau',{a:'middle',s:13,c:'#2f6b3a'})+T(121,282,'Pas d\'insecticide',{a:'middle',s:13,c:'#2f6b3a'})+T(359,282,'Essaim : prévenir un adulte',{a:'middle',s:13,c:'#2f6b3a'});
  return svg(o+cards+L(.7,'<g transform="translate(0,-12)">'+fl+'</g>')+L(.8,'<g transform="translate(0,-10)">'+eau+'</g>')+L(.8,'<g transform="translate(0,-14) scale(1)">'+spray+'</g>')+L(.8,'<g transform="translate(0,-14)">'+essaim+adulte+'</g>')+tx,'Quatre gestes pour protéger les abeilles');
})();
C.gestes=['Quatre bons gestes','Des fleurs, de l\'eau, pas de poison et un adulte pour les essaims.'];

window.KW_SCHEMAS=S;window.KW_LEG=C;
})();
