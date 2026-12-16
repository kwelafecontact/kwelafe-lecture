/* Kwélafé Éducation — Lagon et récifs coralliens, cycle 3.
 * Six illustrations SVG autonomes : aucune ressource externe.
 * Les identifiants des schémas, zones interactives et légendes sont conservés.
 * Dessins pédagogiques schématiques, pas à l'échelle.
 */
(function () {
'use strict';
var VB='viewBox="0 0 480 300"';
var S={},K={};
function svg(id,body,description){
  var defs='<defs>'+
   '<linearGradient id="sea-'+id+'" x2="0" y2="1"><stop stop-color="#bde8e9"/><stop offset=".48" stop-color="#64bed0"/><stop offset="1" stop-color="#267f9e"/></linearGradient>'+
   '<linearGradient id="deep-'+id+'" x2="0" y2="1"><stop stop-color="#6ec9d6"/><stop offset="1" stop-color="#245877"/></linearGradient>'+
   '<linearGradient id="sand-'+id+'" x2="0" y2="1"><stop stop-color="#f6e8bd"/><stop offset="1" stop-color="#c9ab7a"/></linearGradient>'+
   '<linearGradient id="coral-'+id+'" x2="0" y2="1"><stop stop-color="#ffc7a6"/><stop offset=".54" stop-color="#ee8d72"/><stop offset="1" stop-color="#ad5b59"/></linearGradient>'+
   '<linearGradient id="rock-'+id+'" x2="0" y2="1"><stop stop-color="#d5b79b"/><stop offset="1" stop-color="#8d7060"/></linearGradient>'+
   '<radialGradient id="glow-'+id+'"><stop stop-color="#fff5d5" stop-opacity=".87"/><stop offset="1" stop-color="#fff5d5" stop-opacity="0"/></radialGradient>'+
   '<linearGradient id="sky-'+id+'" x2="0" y2="1"><stop stop-color="#f6ead2"/><stop offset="1" stop-color="#c5ebea"/></linearGradient>'+
   '<pattern id="grain-'+id+'" width="19" height="17" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".75" fill="#fff" opacity=".21"/><circle cx="14" cy="13" r=".8" fill="#455c4a" opacity=".08"/></pattern>'+
   '<filter id="shade-'+id+'" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter>'+
   '</defs>';
  return '<svg xmlns="http://www.w3.org/2000/svg" '+VB+' role="img" aria-label="'+description+'">'+defs+body+'</svg>';
}
function path(d,fill,stroke,sw){return '<path d="'+d+'" fill="'+(fill||'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+(sw||1.5)+'" stroke-linecap="round" stroke-linejoin="round"':'')+'/>'}
function rect(x,y,w,h,fill,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" fill="'+fill+'"/>'}
function circle(x,y,r,fill){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'}
function txt(x,y,str,opt){opt=opt||{};return '<text x="'+x+'" y="'+y+'" fill="'+(opt.color||'#263e43')+'" text-anchor="'+(opt.anchor||'middle')+'" font-family="Arial,Helvetica,sans-serif" font-size="'+(opt.size||13)+'" font-weight="'+(opt.weight||700)+'"'+(opt.halo===false?'':' paint-order="stroke" stroke="'+(opt.outline||'#f9f5e9')+'" stroke-width="2.8" stroke-linejoin="round"')+'>'+str+'</text>'}
function label(x,y,w,h,title,sub){var s=rect(x,y,w,h,'#fffaf0',10)+'<rect x="'+(x+.5)+'" y="'+(y+.5)+'" width="'+(w-1)+'" height="'+(h-1)+'" rx="9.5" fill="none" stroke="#d5c9ad" stroke-width="1"/>';s+=txt(x+w/2,y+19,title,{size:13,halo:false});if(sub)s+=txt(x+w/2,y+36,sub,{size:12,weight:500,halo:false});return s}
function zone(name,contents){return '<g class="z" data-z="'+name+'">'+contents+'</g>'}
function bubbles(x,y,n){var a='';for(var i=0;i<n;i++){var xx=x+(i*29)%65,yy=y-(i*41)%80,rr=2+(i%3);a+='<circle cx="'+xx+'" cy="'+yy+'" r="'+rr+'" fill="none" stroke="#e9f9ee" stroke-width="1.1" opacity=".52"/>'}return a}
function reef(x,y,scale,color){var s='<g transform="translate('+x+' '+y+') scale('+scale+')">';s+=path('M0 0 L0 -35 Q-18 -44 -23 -67 M0 -32 Q18 -46 23 -73 M-9 -44 Q-25 -37 -35 -52 M8 -52 Q4 -71 10 -83','none',color,9);s+=path('M0 0 L0 -35 Q-18 -44 -23 -67 M0 -32 Q18 -46 23 -73 M-9 -44 Q-25 -37 -35 -52 M8 -52 Q4 -71 10 -83','none','#f8c5a5',1.8);return s+'</g>'}
function coralMound(x,y,s,color){return '<g transform="translate('+x+' '+y+') scale('+s+')">'+path('M-42 0 Q-51 -19 -33 -30 Q-45 -48 -25 -51 Q-13 -65 0 -49 Q19 -67 31 -48 Q54 -49 48 -27 Q65 -12 43 0 Z',color,'#9b615c',1.3)+path('M-36 -16 Q-10 -25 16 -16 M-24 -38 Q0 -42 29 -35','none','#fff6e6',2)+'</g>'}
function seagrass(x,y,n){var s='<g transform="translate('+x+' '+y+')">';for(var i=0;i<n;i++){var dx=(i-(n-1)/2)*10;var tip= -41-(i%3)*15;s+=path('M'+dx+' 0 Q'+(dx+(i%2?17:-18))+' '+(tip*.56)+' '+(dx+(i%2?12:-14))+' '+tip,'none',i%2?'#3f7b50':'#659568',4)}return s+'</g>'}
function fish(x,y,scale,color,dir,spots){var d=dir||1;var s='<g transform="translate('+x+' '+y+') scale('+(scale*d)+' '+scale+')">';s+=path('M-22 0 L-41 -17 L-40 18 Z',color,'#455e54',1.3);s+=path('M-15 -12 Q-2 -31 17 -16 L26 0 Q18 18 -6 15 Q-20 11 -23 0 Q-22 -8 -15 -12 Z',color,'#455e54',1.4);s+=path('M-8 -17 L0 -25 L8 -17 M-9 13 L3 23 L7 14','none','#e3cda9',2);s+=circle(17,-4,2.4,'#203d44')+circle(18,-5,.8,'#fff');if(spots){for(var i=0;i<4;i++)s+=circle(-12+i*7,((i%2)*7)-5,2,'#efe0b3')}s+='</g>';return s}
function water(id,top){return rect(0,top,480,300-top,'url(#sea-'+id+')')+rect(0,top,480,300-top,'url(#grain-'+id+')')+circle(100,top+12,120,'url(#glow-'+id+')')}
function heading(str){return rect(0,0,480,43,'#fff9ed')+txt(240,27,str,{size:15,halo:false})}

/* 1 — POLYPE, SYMBIOSE, CALCAIRE */
(function(){var id='corail';
var b=water(id,43)+bubbles(26,176,6)+bubbles(424,202,5);
b+=path('M0 261 Q110 251 223 257 T480 259 L480 300 L0 300 Z','url(#sand-'+id+')');
b+=zone('squelette',path('M146 253 Q166 222 169 210 L311 210 Q318 227 338 253 Z','url(#rock-'+id+')','#8a7667',2)+path('M167 234 L317 234 M179 244 L326 244','none','#e9d8bd',2)+label(165,256,150,39,'Squelette calcaire','support du polype'));
b+=zone('polype',path('M178 208 C172 163 194 127 239 122 C283 126 311 163 302 208 Z','url(#coral-'+id+')','#a85a5c',2)+path('M201 150 Q224 140 242 143 Q273 142 288 155','none','#ffe2ce',3)+path('M190 148 Q178 120 161 101 M210 130 Q203 106 192 88 M232 124 L229 84 M250 125 L260 85 M271 132 Q289 105 297 95 M290 148 Q314 127 325 112','none','#e78f81',8)+[ [161,101],[192,88],[229,84],[260,85],[297,95],[325,112] ].map(function(p){return circle(p[0],p[1],6,'#ffd3b9')}).join('')+label(16,54,112,39,'Le polype','animal vivant')+path('M128 91 L181 144','none','#fff7db',2));
b+=zone('algue',circle(217,170,7,'#67ae69')+circle(239,185,7,'#6eac5e')+circle(262,167,7,'#448d5a')+circle(281,187,6,'#78b964')+circle(228,156,5,'#4e9a63')+circle(254,192,4,'#9bc275')+path('M291 177 L355 152','none','#fff9ec',2)+label(343,95,129,54,'Zooxanthelles','algues microscopiques'));
b+=heading('Le corail : un animal et ses algues');S.corail=svg(id,b,'Le polype du corail, ses algues microscopiques et son squelette calcaire.');})();
K.corail=['Un corail : un animal et ses algues','Le polype est un petit animal. Il héberge des algues microscopiques, les zooxanthelles, qui lui donnent couleur et énergie, et repose sur un squelette de calcaire. Dessin simplifié.'];

/* 2 — COUPE TRANSVERSALE DU RÉCIF */
(function(){var id='coupe';var b=rect(0,0,480,104,'url(#sky-'+id+')')+water(id,104);
b+=path('M0 101 Q22 110 67 114 L70 300 L0 300 Z','url(#sand-'+id+')');
b+=zone('plage',path('M0 112 Q22 117 74 144 L77 300 L0 300 Z','url(#sand-'+id+')','#c7aa7a',1.6)+label(4,154,83,42,'Plage','rivage'));
b+=zone('lagon',path('M76 217 Q124 202 201 213 L201 300 L76 300 Z','url(#sand-'+id+')','#a9a58b',1.5)+fish(139,174,.54,'#d7b65d',1,false)+seagrass(110,217,4)+seagrass(173,212,3)+label(89,114,106,43,'Lagon','peu profond'));
b+=zone('platier',path('M197 175 Q226 154 276 165 L281 300 L198 300 Z','url(#rock-'+id+')','#92735d',2)+coralMound(220,173,.38,'#e17b61')+reef(253,172,.48,'#d36e64')+label(195,202,91,43,'Platier','corallien'));
b+=zone('pente',path('M278 168 C327 189 352 251 454 279 L480 290 L480 300 L278 300 Z','url(#rock-'+id+')','#8e6e5c',2)+reef(326,221,.46,'#cc725f')+coralMound(379,261,.4,'#cc9670')+fish(419,204,.5,'#dfba64',-1,true)+label(333,245,136,43,'Pente externe','vers le large'));
b+=path('M456 86 Q438 94 412 95 M456 86 L445 81 M456 86 L449 99','none','#326e8a',3)+txt(424,69,'Houle',{size:14,halo:false});b+=path('M96 98 Q170 90 223 100 T360 97 T480 100','none','#e8fbeb',2.2);b+=heading('Coupe du récif frangeant');S.coupe=svg(id,b,'De la plage au large : lagon, platier et pente externe, avec la houle.');})();
K.coupe=['Du rivage au large','De la plage vers le large : le lagon, peu profond et sableux, le platier de corail presque à fleur d\'eau, puis la pente externe qui descend. La houle vient du large. Dessin simplifié, pas à l\'échelle.'];

/* 3 — HABITANTS DU LAGON */
(function(){var id='vie',b=water(id,0);b+=path('M0 251 Q120 232 240 253 T480 246 L480 300 L0 300 Z','url(#sand-'+id+')');b+=bubbles(30,145,5)+bubbles(340,93,4)+coralMound(302,257,.75,'url(#coral-'+id+')')+reef(436,265,.63,'#e69b75');
b+=zone('herbier',seagrass(43,252,4)+seagrass(85,250,5)+seagrass(124,250,3)+label(8,257,137,37,'Herbier marin',''));
b+=zone('herbivore',fish(226,147,.95,'#78bea3',1,true)+path('M220 170 L227 186','none','#fff5dc',2)+label(147,191,165,42,'Poisson herbivore','broute les algues'));
b+=zone('merou',fish(380,111,1.08,'#b98b69',-1,true)+path('M386 136 L385 153','none','#fff2dd',2)+label(332,157,137,42,'Mérou','prédateur'));
b+=heading('La vie dans le lagon');S.vie=svg(id,b,'Herbier marin, poisson herbivore et mérou vivant dans le lagon.');})();
K.vie=['Qui vit dans le lagon ?','Un herbier de plantes marines, un poisson herbivore qui broute les algues et un mérou, grand prédateur. Dessin simplifié.'];

/* 4 — BLANCHISSEMENT + VALEURS CONSERVÉES */
(function(){var id='blanc';var b=rect(0,0,480,300,'#eaf4f1')+rect(0,43,480,147,'url(#sea-'+id+')');
b+=zone('sain',coralMound(81,127,.77,'url(#coral-'+id+')')+reef(84,133,.48,'#e47a66')+label(13,148,136,41,'Sain','coloré'));
b+=zone('blanchi',coralMound(240,127,.77,'#f8f6ea')+reef(241,133,.48,'#f4eee2')+label(173,148,134,41,'Blanchi','encore vivant'));
b+=zone('mort',coralMound(398,127,.77,'#837f72')+reef(394,132,.48,'#77796c')+circle(372,120,5,'#5d8868')+circle(413,114,5,'#68885c')+label(330,148,138,41,'Mort','colonisé par des algues'));
b+=path('M123 89 L185 89 M177 83 L185 89 L177 95','none','#c66b4b',2.8)+txt(154,75,'&gt; 30 °C',{size:13});
b+=zone('taux',rect(9,201,462,92,'#fffaef',12)+txt(240,220,'Blanchissement observé en 2025',{size:13,halo:false})+
 txt(20,242,'Pentes externes',{size:12,anchor:'start',halo:false})+rect(150,229,230,14,'#e2edf0',7)+rect(150,229,179,14,'#327e9e',7)+txt(390,242,'78 %',{size:13,anchor:'start',halo:false})+
 txt(20,272,'Platiers',{size:12,anchor:'start',halo:false})+rect(150,259,230,14,'#e2edf0',7)+rect(150,259,124,14,'#327e9e',7)+txt(390,272,'54 %',{size:13,anchor:'start',halo:false}));
b+=heading('Corail sain, blanchi et mort');S.blanc=svg(id,b,'Trois états du corail et taux de blanchissement de 2025 : 78 pour cent et 54 pour cent.');})();
K.blanc=['Du corail sain au corail blanchi','Quand l\'eau est trop chaude, le corail expulse ses algues et blanchit. Il est alors affaibli, mais pas toujours mort. En 2025 : environ 78 % de blanchissement sur les pentes externes et 54 % sur les platiers. Dessin simplifié.'];

/* 5 — RÉSERVE : TROIS NIVEAUX DE PROTECTION */
(function(){var id='reserve';var b=rect(0,0,480,300,'#f8f3e7');
b+=zone('chiffres',label(15,46,142,43,'2007','création')+label(169,46,142,43,'3 500 ha','superficie')+label(323,46,142,43,'80 %','des récifs'));
b+=zone('n1',rect(15,102,450,51,'#dcebd6',10)+rect(16,102,8,51,'#568960',3)+txt(38,122,'Niveau 1',{size:14,anchor:'start',halo:false})+txt(38,141,'Zone ouverte, règles générales',{size:12,anchor:'start',weight:500,halo:false}));
b+=zone('n2',rect(15,162,450,57,'#f5e2be',10)+rect(16,162,8,57,'#c28b49',3)+txt(38,181,'Niveau 2 — protection renforcée',{size:14,anchor:'start',halo:false})+txt(38,199,'2A : pêche interdite',{size:12,anchor:'start',weight:500,halo:false})+txt(258,199,'2B : réservée aux pros',{size:12,anchor:'start',weight:500,halo:false}));
b+=zone('n3',rect(15,227,450,57,'#e9c2ad',10)+rect(16,227,8,57,'#b35d4c',3)+txt(38,247,'Niveau 3 — protection intégrale',{size:14,anchor:'start',halo:false})+txt(38,266,'Toutes les activités sont interdites',{size:12,anchor:'start',weight:500,halo:false}));
b+=heading('La réserve naturelle marine');S.reserve=svg(id,b,'Date, superficie et trois niveaux de protection de la réserve naturelle marine.');})();
K.reserve=['La réserve naturelle marine','Créée en 2007, elle couvre environ 3 500 hectares et protège environ 80 % des récifs. Trois niveaux : zone ouverte, protection renforcée, protection intégrale. Dessin simplifié.'];

/* 6 — RAVINE, PANACHE DE BOUE ET PRÉVENTION */
(function(){var id='bassin';var b=rect(0,0,480,126,'url(#sky-'+id+')')+water(id,125);
b+=path('M0 119 Q83 135 134 161 Q176 177 215 204 L230 300 L0 300 Z','#8caa75','#688866',2)+path('M0 198 Q106 211 215 262 L215 300 L0 300 Z','url(#sand-'+id+')');
b+=path('M26 139 Q115 157 199 214','none','#cad0a2',2)+seagrass(21,182,3)+seagrass(123,216,3);
b+=zone('ravine',path('M47 140 Q101 161 147 188 Q179 206 222 214 L228 229 Q177 216 135 197 Q94 177 47 157 Z','#89704d','#6d664d',2)+path('M59 149 Q128 186 215 222','none','#8fc7c8',5)+label(18,76,122,41,'Ravine','eau de pluie'));
b+=zone('plume',path('M223 218 C247 189 284 205 303 220 C332 209 364 228 362 250 C342 277 291 254 271 276 C240 265 235 244 223 218 Z','#bca17d','#9f856e',1.2)+circle(277,235,14,'#cdb28a')+circle(322,246,11,'#ccae87')+label(229,259,114,37,'Boue',''));
b+=coralMound(398,252,.59,'url(#coral-'+id+')')+reef(445,261,.35,'#ce8576')+label(380,263,85,34,'Récif','');
b+=zone('poubelle',rect(153,240,41,46,'#608c8a',5)+rect(149,234,49,9,'#436d71',3)+path('M164 252 L164 274 M177 252 L177 274','none','#b8e3d8',2)+label(98,246,52,41,'Déchet','évité'));
b+=heading('De la ravine au lagon');S.bassin=svg(id,b,'Eau de pluie de la ravine, panache de boue, récif et poubelle.');})();
K.bassin=['De la ravine au lagon','La pluie descend par la ravine et emporte terre, boue et déchets jusqu\'à la mer. La boue trouble l\'eau et prive le corail de lumière. La poubelle évite qu\'un déchet parte avec l\'eau. Dessin simplifié.'];

window.KW_SCHEMAS=S;
window.KW_LEG=K;
})();