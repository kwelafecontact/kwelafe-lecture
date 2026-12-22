import * as T from './lib/kwworld-marcheur/three-kw.js';
// Monde léger de « Paille-en-queue » : même relief et même mer que « Marcher sur l'île » (fichiers lus dans ../kwworld-marcheur, jamais copiés).
const W=1280,H=1024,KM=.0714,EX=1.35;
const q=new URLSearchParams(location.search);
const small=Math.min(innerWidth,innerHeight)<700||/iPhone|iPad|Android/.test(navigator.userAgent);
const places={"saint-denis": [-20.8789, 55.4481], "saint-pierre": [-21.3393, 55.4781], "saint-paul": [-21.0097, 55.2708], "saint-benoit": [-21.0339, 55.7126], "le-tampon": [-21.2781, 55.5173], "saint-andre": [-20.9614, 55.65], "saint-louis": [-21.2866, 55.4119], "le-port": [-20.9372, 55.2917], "sainte-marie": [-20.8975, 55.5497], "sainte-suzanne": [-20.9092, 55.6078], "bras-panon": [-20.9986, 55.6844], "salazie": [-21.0275, 55.5378], "la-plaine-des-palmistes": [-21.1333, 55.6333], "sainte-rose": [-21.1275, 55.7944], "saint-philippe": [-21.3586, 55.7678], "saint-joseph": [-21.3786, 55.6189], "petite-ile": [-21.3547, 55.5683], "entre-deux": [-21.2436, 55.4719], "l-etang-sale": [-21.2667, 55.3333], "les-avirons": [-21.2417, 55.3342], "cilaos": [-21.1333, 55.4708], "saint-leu": [-21.1708, 55.2889], "trois-bassins": [-21.1056, 55.3039], "la-possession": [-20.9267, 55.3361]};
Object.assign(places,{'gillot':[-20.89,55.5164],'bois-rouge':[-20.934225,55.637512],'gol':[-21.286,55.394],'pierrefonds':[-21.3217,55.4256],'hell-bourg':[-21.064,55.519],'riviere-st-louis':[-21.259,55.441],'palmiste-rouge':[-21.17,55.48],'bourg-murat':[-21.203,55.574],'petite-plaine':[-21.112,55.624],'plateau-caillou':[-21.031,55.26],'colimacons':[-21.139,55.30],'stella':[-21.20,55.30],'grand-brule':[-21.238,55.797],'bois-blanc':[-21.184,55.824],'vincendo':[-21.375,55.67],'dos-dane':[-20.99,55.383],'les-makes':[-21.21,55.406],'takamaka':[-21.083,55.615],'volcan':[-21.244,55.714]});
function geo(id){const [lat,lon]=places[id],tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];}
const status=document.getElementById('st');
const r=new T.WebGLRenderer({antialias:!small,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(devicePixelRatio,small?1.25:1.5));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
document.body.prepend(r.domElement);
const PEINT=!!window.KW_PEINT;if(PEINT)window.KW_PEINT_CHUNK(T);
const s=new T.Scene();s.background=new T.Color('#9fd3ea');s.fog=new T.Fog(0xa9d4ea,3.5,17.5);
const c=new T.PerspectiveCamera(55,1,.0004,24);
const hemi=new T.HemisphereLight(0xe4f4ff,0x4a6a3a,1.65);s.add(hemi);
const sun=new T.DirectionalLight(0xfff6e6,2.1);sun.position.set(-45,65,-40);s.add(sun);
// KwFX Cinéma (opt-in, ?cine=0 pour couper) : bloom, ombres de contact, brume, rayons de soleil, profondeur de champ, étalonnage.
let cine=null;
if(q.get('cine')!=='0'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-cinema.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_CINEMA){try{cine=window.KwFX_CINEMA.installer({THREE:T,renderer:r,scene:s,camera:c,soleil:sun,small,intensite:.9,aoRayon:.06,...(PEINT?{ao:.3,bloom:.5,grain:.012,vignette:.25}:{}),mise:.022,brume:.008});}catch(err){console.warn('KwFX Cinéma absent',err);cine=null;}}}
// KwFX Perf (opt-in, ?perf=0 pour couper) : coupe de la flore par champ de caméra (flore-3d.js) et résolution dynamique, cédée à Cinéma quand il est actif.
let perf=null;
if(q.get('perf')!=='0'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-perf.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_PERF){try{perf=window.KwFX_PERF.installer({renderer:r,cine,nom:'Papangue'});}catch(err){console.warn('KwFX Perf absent',err);perf=null;}}}
// Relief réel (15 déc. 2026) : Copernicus GLO-30 (30 m, ESA) rééchantillonné sur la grille de la carte (projection Mercator, mêmes coordonnées géographiques). `?carte=ancienne` rend l'ancien relief. Les fonds de gorge corrigés à la main (`?gorges`) ne servent qu'avec l'ancien relief : le relief réel les contient déjà.
const CARTE_REELLE=q.get('carte')!=='ancienne';
// Carte de la Simulation de l'île (17 déc. 2026) : relief, rivières, chutes et bassins fournis par KWélafé ; `?carte=copernicus` rend le relief Copernicus du 15 déc.
const COPERNICUS=q.get('carte')==='copernicus';
const l=new T.TextureLoader();
const [rel,relHaut,tex,coast]=await Promise.all([l.loadAsync(CARTE_REELLE?(COPERNICUS?'rel-copernicus.png':'rel-reel.png'):'lib/kwworld-marcheur/rel.png'),l.loadAsync(CARTE_REELLE?(COPERNICUS?'rel-haut-copernicus.png':'rel-haut-reel.png'):'rel-haut.png'),l.loadAsync('lib/kwworld-marcheur/tex.jpg'),l.loadAsync('lib/kwworld-marcheur/coast.png')]);
coast.colorSpace=T.NoColorSpace;coast.minFilter=T.LinearFilter;coast.magFilter=T.LinearFilter;
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
const texImgOrig=tex.image;
if(PEINT){try{const im=tex.image,w0=im.width,h0=im.height,c1=document.createElement('canvas');c1.width=w0>>2;c1.height=h0>>2;const g1=c1.getContext('2d');g1.imageSmoothingQuality='high';g1.drawImage(im,0,0,c1.width,c1.height);const c2=document.createElement('canvas');c2.width=w0>>1;c2.height=h0>>1;const g2=c2.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(c1,0,0,c2.width,c2.height);g2.globalAlpha=.45;g2.drawImage(im,0,0,c2.width,c2.height);tex.image=c2;tex.needsUpdate=true;}catch(e){console.warn('peint: texture non adoucie',e);}}
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(rel.image,0,0);
const rgba=ctx.getImageData(0,0,W,H).data,h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=(rgba[4*i]*256+rgba[4*i+1])/10-4400;
// Référence d'altitude unique : mètres réels au-dessus du niveau de la mer (NGR). rel.png sature à 2153,5 m ; rel-haut.png (Terrarium/SRTM, même grille) ajoute le surplus des sommets (Piton des Neiges 3 056 m sur la grille, Fournaise, Maïdo).
ctx.clearRect(0,0,W,H);ctx.drawImage(relHaut.image,0,0);{const hb=ctx.getImageData(0,0,W,H).data;for(let i=0;i<h.length;i++){const ex=hb[4*i]*256+hb[4*i+1];if(ex>0&&h[i]>2153)h[i]=2153.5+ex/10;}}
// Sommets recalés (10 déc. 2026) : la grille de 71 m aplatit les pointes. Les trois plus hauts sont ramenés à leur altitude publiée (Piton des Neiges 3 069 m, Gros Morne 3 019 m, Piton de la Fournaise 2 631 m, Piton Cabris 1 435 m, Morne de Fourche 2 267 m ; GeoNames, Universalis, Wikipédia) par un léger bombement (rayon 5 px, aucun creux). ?sommets=0 coupe.
if(q.get('sommets')!=='0'){const gll=(lat,lon)=>{const tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];};
 [[-21.0989,55.4778,3069],[-21.087,55.467,3019],[-21.243,55.708,2631],[-21.018542,55.413472,1435],[-21.064306,55.441667,2267]].forEach(([la,lo,cible])=>{const [cx,cy]=gll(la,lo);let mx=0,mi=-1;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const i=Math.round(cy+dy)*W+Math.round(cx+dx);if(i>=0&&i<h.length&&h[i]>mx){mx=h[i];mi=i;}}
  if(mi<0||mx>=cible||cible-mx>120)return;const px=mi%W,py=Math.floor(mi/W),a=cible-mx,R=5;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const d=Math.hypot(dx,dy);if(d>R)continue;h[(py+dy)*W+px+dx]+=a*(.5+.5*Math.cos(Math.PI*d/R));}});}
// Fonds de gorge abaissés (10 déc. 2026) : la grille de 71 m ne descend pas dans cinq gorges étroites (au sud de Cilaos, Rivière de l'Est…), où le fond était 360 à 1 000 m trop haut. Corrigé vers Copernicus GLO-30 (30 m, produced using Copernicus WorldDEM-30 © DLR e.V.) sur ces cinq zones seulement, avec un raccord doux. Segments [ligne, colonne de départ, [abaissements en m]]. ?gorges=0 coupe.
if(q.get('gorges')!=='0'&&!CARTE_REELLE){([[327,704,[19,28,31,25]],[328,703,[23,41,57,60,48,28]],[329,702,[21,45,75,100,104,84,30,24]],[330,702,[36,73,120,159,167,139,30,30,18]],[331,701,[21,53,105,174,230,245,208,138,30,30,16]],[332,701,[30,37,116,229,301,322,278,190,30,30,29,16]],[333,701,[30,62,169,278,358,381,329,228,31,34,41,24]],[334,700,[16,30,108,200,305,387,406,348,244,71,77,50,29]],[335,700,[15,41,104,194,296,373,389,332,234,93,84,53,30]],[336,701,[30,34,158,248,317,332,284,192,113,77,47,25]],[337,701,[20,30,37,178,235,251,218,137,100,60,34,17]],[338,702,[30,30,39,158,173,153,111,70,40,21]],[339,702,[17,41,57,103,116,102,73,43,22]],[340,703,[28,52,74,80,67,44,24]],[341,703,[19,36,51,53,42,25]],[342,704,[20,28,29,22]],[348,530,[16,15]],[349,528,[22,33,40,38,31,20]],[350,527,[26,48,69,81,79,64,46,30,16]],[351,526,[22,48,84,118,138,139,122,86,42,37,18]],[352,526,[33,68,122,170,202,210,193,157,108,70,37,17]],[353,525,[18,46,93,153,213,257,276,263,223,167,110,63,30]],[354,525,[23,55,106,170,237,290,318,312,274,212,146,89,40,20]],[355,525,[26,59,108,179,237,299,330,328,293,234,167,106,58,27]],[356,525,[27,60,118,183,244,291,316,312,279,225,163,105,59,27]],[357,525,[27,63,118,179,233,269,282,270,237,189,136,86,47,21]],[358,525,[23,55,103,159,205,231,234,215,182,139,96,57,29]],[359,525,[16,39,77,122,161,181,179,159,128,91,58,31]],[360,526,[23,47,79,109,125,124,108,82,54,30]],[361,527,[24,43,62,74,75,64,46,28]],[362,528,[19,29,36,36,31,21]],[570,946,[18,17]],[571,944,[24,30,52,30,30,26,17]],[572,943,[25,36,83,121,98,30,30,30,30,17]],[573,942,[17,30,54,177,231,245,161,52,40,70,38,18]],[574,942,[30,30,122,281,370,404,376,253,93,57,30,30,16]],[575,942,[30,30,229,382,502,560,542,464,353,235,64,30,32,15]],[576,941,[18,30,59,286,445,581,656,654,583,464,326,198,71,50,24]],[577,941,[22,30,109,292,441,570,648,660,607,501,366,232,88,52,29]],[578,941,[23,30,141,252,368,467,533,553,523,447,339,223,114,57,29]],[579,941,[21,49,112,182,253,296,352,380,372,331,261,178,103,52,23]],[580,941,[15,38,71,108,96,43,37,105,188,199,167,118,70,35]],[581,942,[21,37,52,30,30,30,30,57,103,91,66,39,19]],[582,943,[15,20,22,24,28,30,30,46,42,31,18]],[583,949,[15,17,16]],[609,627,[22,30,30,30,30,30,26,17]],[610,626,[29,51,73,71,94,68,30,30,30,29]],[611,625,[24,53,92,131,164,186,194,184,139,69,30,30,15]],[612,625,[30,75,131,190,241,280,301,297,261,198,92,30,30,16]],[613,625,[30,87,156,231,298,353,390,397,360,283,190,62,30,30,15]],[614,625,[30,69,160,245,325,393,443,459,425,341,234,139,77,42,21]],[615,625,[29,34,134,240,329,406,464,484,449,359,246,146,82,46,24]],[616,625,[23,30,80,232,330,414,473,489,446,350,205,65,44,44,25]],[617,625,[18,30,59,233,342,432,489,497,443,333,139,30,41,42,25]],[618,625,[16,30,53,240,361,461,519,521,459,338,125,30,59,42,26]],[619,626,[30,40,241,375,488,553,556,491,371,166,30,70,45,27]],[620,626,[30,48,208,366,492,568,578,515,395,251,32,58,47,27]],[621,520,[17,18,15]],[621,626,[30,32,109,326,457,541,557,501,389,257,72,60,47,26]],[622,517,[17,28,30,30,30,30,30,19]],[622,626,[19,30,30,259,380,461,479,432,339,230,119,77,43,22]],[623,516,[23,39,45,62,116,123,86,30,30,30,18]],[623,627,[30,30,114,273,340,356,322,254,177,110,63,33,15]],[624,515,[22,45,78,118,164,204,221,204,94,64,71,44,23]],[624,627,[18,30,30,163,209,223,199,115,112,74,42,21]],[625,514,[15,37,71,118,173,236,295,327,316,257,180,129,48,30,30,17]],[625,628,[21,30,30,32,47,52,50,67,42,23]],[626,514,[24,54,99,155,222,297,371,421,426,387,320,210,118,43,30,30,30,30,24,15]],[626,629,[17,30,30,30,60,51,36,21]],[627,514,[34,75,128,191,263,344,428,492,519,502,453,380,281,161,43,32,49,67,58,38,21]],[627,631,[20,29,34,29,19]],[628,513,[22,43,99,158,225,299,382,467,540,587,600,582,532,456,365,223,176,169,148,113,76,44,21]],[628,632,[15,18,15]],[629,513,[30,68,122,185,254,329,410,492,567,628,670,687,668,606,514,418,341,285,235,182,124,70,41,18]],[630,513,[33,78,136,203,274,349,426,502,575,644,709,759,770,728,641,540,453,384,321,252,181,116,65,30]],[631,513,[35,77,137,206,281,357,431,500,567,639,718,791,828,804,726,625,535,461,393,319,237,157,89,42,16]],[632,513,[29,66,122,194,274,353,425,487,546,615,700,785,837,828,760,665,579,512,451,380,294,200,86,30,22]],[633,513,[20,36,71,169,255,341,412,467,516,577,659,746,803,802,744,660,587,535,493,437,354,223,63,30,33]],[634,514,[30,30,110,230,322,394,443,478,510,586,686,740,741,690,619,556,531,515,484,417,317,127,36,31,26]],[635,514,[18,30,49,203,299,374,419,430,447,512,625,671,669,607,535,474,493,514,512,469,383,272,127,53,49,21]],[636,515,[30,30,164,275,353,398,392,425,487,578,617,614,546,457,387,383,495,512,492,426,332,231,137,76,30]],[637,515,[26,30,114,247,328,379,395,446,495,548,584,584,549,464,367,347,474,491,478,428,351,262,175,101,30,18]],[638,515,[18,30,71,214,298,357,396,432,478,526,562,572,552,514,416,381,463,463,440,393,330,258,182,110,30,20]],[639,516,[30,30,177,262,328,375,415,452,502,540,561,559,536,504,479,463,442,400,284,261,231,169,105,38,20]],[640,516,[26,30,129,219,291,347,391,430,470,507,534,544,536,513,487,462,430,379,246,182,202,148,92,30,17]],[641,516,[16,30,59,173,248,310,356,392,424,454,480,495,497,486,469,448,418,370,308,208,186,130,79,30]],[642,517,[28,30,114,197,261,308,339,362,382,401,417,427,430,426,417,398,361,306,241,177,117,66,30]],[643,517,[15,30,30,141,198,243,269,284,295,309,307,342,357,366,370,362,337,291,230,163,102,51,23]],[644,518,[20,30,59,131,168,189,199,204,214,230,253,276,295,308,309,293,256,202,140,60,30,15]],[645,519,[22,30,42,98,113,119,111,125,121,168,194,218,236,244,235,206,160,107,59,26]],[646,520,[18,30,30,30,30,30,30,30,92,121,145,165,177,173,149,112,70,36]],[647,522,[16,20,21,22,25,30,30,65,70,87,115,114,96,67,39,18]],[648,528,[19,28,30,30,63,63,52,34,18]],[649,530,[15,22,28,28,22]]]).forEach(([y,x0,a])=>{for(let k=0;k<a.length;k++){const i=y*W+x0+k;if(i>=0&&i<h.length)h[i]=Math.max(0,h[i]-a[k]);}});}
rel.dispose();relHaut.dispose();cv.width=cv.height=1;
let _cs=null;
function couleurSol(px,py){
  if(!_cs){const im=texImgOrig,cw=Math.min(1024,im.width||W),chh=Math.min(1024,im.height||H);const c2=document.createElement('canvas');c2.width=cw;c2.height=chh;const x2=c2.getContext('2d',{willReadFrequently:true});x2.drawImage(im,0,0,cw,chh);_cs={d:x2.getImageData(0,0,cw,chh).data,w:cw,h:chh};}
  const i=Math.max(0,Math.min(_cs.w-1,Math.floor(px/W*_cs.w))),j=Math.max(0,Math.min(_cs.h-1,Math.floor(py/H*_cs.h))),k=4*(j*_cs.w+i);
  return [_cs.d[k],_cs.d[k+1],_cs.d[k+2]];
}
function sample(x,y){x=Math.max(0,Math.min(W-1.001,x));y=Math.max(0,Math.min(H-1.001,y));const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(h[i]*(1-u)+h[i+1]*u)*(1-v)+(h[i+W]*(1-u)+h[i+W+1]*u)*v;}
function land(x,y){return sample(Math.max(0,Math.min(W-1.001,x)),Math.max(0,Math.min(H-1.001,y)));}
function xyz(x,y,offset=.025){return new T.Vector3((x-W/2)*KM,Math.max(0,land(x,y))*EX/1000+offset,(y-H/2)*KM);}
// couleur de l'image satellite sous un point de la carte (sert à savoir où la végétation peut pousser)
const mat=new T.MeshStandardMaterial({map:tex,roughness:.93,vertexColors:true});
// KwTerrain HD 2.3: material detail only; original elevation and UV mapping unchanged.
const lavaCv=document.createElement('canvas');lavaCv.width=640;lavaCv.height=512;const lavaTex=new T.CanvasTexture(lavaCv);lavaTex.flipY=false;lavaTex.colorSpace=T.NoColorSpace;lavaTex.minFilter=T.LinearFilter;lavaTex.generateMipmaps=false;
const rivCv=document.createElement('canvas');rivCv.width=small?1280:2560;rivCv.height=small?1024:2048;{const c=rivCv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,rivCv.width,rivCv.height);}const rivTex=new T.CanvasTexture(rivCv);rivTex.flipY=false;rivTex.colorSpace=T.NoColorSpace;rivTex.minFilter=T.LinearFilter;rivTex.magFilter=T.LinearFilter;rivTex.generateMipmaps=false;
const terrainHDUniforms={kwRiv:{value:rivTex},kwTerrainAmount:{value:0},kwMatiere:{value:q.get('matiere')==='0'?0:1},kwCloud:{value:new T.Vector4(0,0,0,0)},kwTerrainDetail:{value:0},kwLava:{value:lavaTex},kwLavaSize:{value:new T.Vector2((W-1)*KM,(H-1)*KM)},kwLavaGlow:{value:.5}};
mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,terrainHDUniforms);
 shader.vertexShader='varying vec3 kwGroundPosition;varying vec3 kwGN;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkwGroundPosition=position;kwGN=normal;');
 shader.fragmentShader=(PEINT?window.KW_PEINT_GLSL:'')+`varying vec3 kwGroundPosition;varying vec3 kwGN;
// le masque des rivières est dessiné sur W mailles, pas W-1 : sans cette maille, le trou du terrain était décalé jusqu'à 28 m et montrait la mer à côté de la gorge (22 déc. 2026)
 #define KW_MAILLE .0714
 uniform float kwTerrainAmount,kwTerrainDetail,kwLavaGlow,kwMatiere;uniform vec4 kwCloud;
 uniform sampler2D kwLava;uniform sampler2D kwRiv;uniform vec2 kwLavaSize;
 float kwHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float kwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwHash(i),kwHash(i+vec2(1,0)),f.x),mix(kwHash(i+vec2(0,1)),kwHash(i+vec2(1,1)),f.x),f.y);}
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(kwTerrainAmount>0.001){
 vec3 gp=kwGroundPosition;
 vec3 gn=kwMatiere>.5?normalize(kwGN):normalize(cross(dFdx(gp),dFdy(gp)));
 float slope=1.-abs(gn.y);
 float land=smoothstep(.002,.035,gp.y);
 float rock=smoothstep(.12,.48,slope)*land;
 float nearCoast=land*(1.-smoothstep(.035,.13,gp.y))*(1.-rock);
 float green=smoothstep(-.02,.08,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
 float dark=1.-smoothstep(.055,.20,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
 float basalt=max(rock,dark*(1.-green)*smoothstep(.5,1.8,gp.y))*land;
 float sand=nearCoast*(1.-green)*smoothstep(.14,.35,diffuseColor.r);
 float fields=green*(1.-rock)*land*(1.-smoothstep(.25,.95,gp.y));
 float n=kwNoise(gp.xz*7.);float n2=kwNoise(gp.xz*31.+vec2(17.,8.));
 float fade=1.-smoothstep(22.,110.,distance(cameraPosition,gp));
 float grain=(n-.5)*.11+(n2-.5)*.10*fade*kwTerrainDetail;
 vec3 base=diffuseColor.rgb;
 vec3 stone=base*vec3(.84,.80,.77)*(1.+grain*3.);
 vec3 beach=base*vec3(1.13,1.07,.91);
 vec3 farm=base*(1.+(n-.5)*.12);
 vec3 mixed=mix(base,stone,basalt*.55);mixed=mix(mixed,beach,sand*.35);mixed=mix(mixed,farm,fields*.5);
 float pa=kwNoise(gp.xz*2.3+vec2(5.,9.)),pb=kwNoise(gp.xz*9.+vec2(31.,2.));
 float prai=green*(1.-rock)*land;
 mixed*=mix(vec3(1.),mix(vec3(.88,1.02,.78),vec3(1.12,1.05,.82),pa),prai*.8);
 float terre=smoothstep(.64,.82,pb)*prai*(1.-smoothstep(.25,1.,gp.y));
 mixed=mix(mixed,mixed*vec3(1.35,.86,.7),terre*.5);
 diffuseColor.rgb=mix(base,mixed*(1.+grain*land),kwTerrainAmount);
 float cl=smoothstep(.09,.34,slope)*land*(1.-.55*green*(1.-smoothstep(.34,.6,slope)));
 // matière du sol à moyenne distance (11 déc. 2026) : pentes moyennes en terre rouge, replats en herbe, couleur qui casse les grands aplats, détail fin qui s'efface avec la distance
 {float dm=distance(cameraPosition,gp);float f1=1.-smoothstep(.8,5.,dm),f2=1.-smoothstep(.15,1.6,dm);
  float mm=kwNoise(gp.xz*5.3+vec2(2.,6.))*.5+kwNoise(gp.xz*17.+vec2(8.,1.))*.3+kwNoise(gp.xz*64.+vec2(4.,9.))*.2*f1+kwNoise(gp.xz*210.+vec2(7.,3.))*.15*f2;
  float terreR=smoothstep(.10,.30,slope)*(1.-smoothstep(.40,.62,slope))*land*(1.-green*.5)*smoothstep(.3,.7,mm);
  float herbe=green*(1.-rock)*land*smoothstep(.25,.75,1.-mm);
  float kk=kwMatiere*kwTerrainAmount;vec3 col=diffuseColor.rgb;
  col=mix(col,col*vec3(1.28,.82,.64),terreR*.45*kk);
  col*=1.+(mm-.5)*.34*kk*land;
  col=mix(col,col*vec3(.9,1.08,.82),herbe*.3*kk);
  diffuseColor.rgb=col;}
 // éboulis au pied des parois : plus clairs, grenus, seulement en altitude (le bas est cultivé)
 float foot=smoothstep(.11,.26,slope)*(1.-smoothstep(.27,.5,slope))*land*smoothstep(.15,.6,gp.y)*(1.-green);
 vec3 scree=vec3(.47,.42,.37)*(.78+.45*kwNoise(gp.xz*(26.+70.*(1.-fade)))+.0);
 diffuseColor.rgb=mix(diffuseColor.rgb,scree,foot*.55*kwTerrainAmount);
 #ifndef KW_PAYSAGES
 // parois : strates coudées (visibles de loin), teintes par couche, coulées sombres, puis forêt qui s'accroche aux ravines humides
 float sf=1.-smoothstep(1.5,7.,distance(cameraPosition,gp));
 float warp=kwNoise(gp.xz*6.+vec2(3.,7.))*2.2+kwNoise(gp.xz*19.)*.9;
 float band=gp.y*46.+warp;
 float strata=.5+.5*(.62*sin(band)+.38*sin(gp.y*131.+warp*1.7));
 float lid=kwHash(vec2(floor(band*.159155),3.));
 vec3 c0=mix(vec3(.26,.22,.19),vec3(.34,.24,.17),lid),c1=mix(vec3(.50,.43,.36),vec3(.63,.47,.32),lid);
 float streak=kwNoise(vec2((gp.x+gp.z)*28.,gp.y*4.));
 float varn=smoothstep(.55,.85,kwNoise(vec2(gp.x*21.+gp.z*17.,gp.y*2.2)));
 vec3 roc=mix(c0,c1,smoothstep(.22,.78,strata*.7+streak*.3))*(.8+.35*kwNoise(gp.xz*23.));
 roc*=1.-.5*varn;
 float rav=smoothstep(.46,.70,kwNoise(vec2(gp.x*13.+gp.z*9.,gp.y*1.6+kwNoise(gp.xz*8.)*.6)));
 float wet=max(rav*.95,smoothstep(.30,.62,kwNoise(gp.xz*4.2+vec2(11.,3.)))*.55)*(1.-smoothstep(1.5,2.6,gp.y))*(1.-smoothstep(.8,.98,slope));
 float fern=kwNoise(gp.xz*14.+vec2(2.,5.));
 vec3 forest=mix(vec3(.09,.22,.07),vec3(.22,.38,.12),fern);
 roc=mix(roc,forest,clamp(wet*(.7+.6*streak),0.,1.)*.92);
 diffuseColor.rgb=mix(diffuseColor.rgb,roc*vec3(1.1,1.0,.92),cl*.92*kwTerrainAmount);
 #endif
 // sol vivant (10 déc. 2026) : côte sous le vent plus sèche et dorée, puis, de près, terre nue, cailloux, feuilles mortes, fleurs, zones humides
 {
 float gl=1.-smoothstep(.0,.3,gp.y);
 float lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
 float vert=smoothstep(-.02,.07,diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*(1.-rock)*land;
 float seche=(1.-smoothstep(-26.,-6.,gp.x))*(1.-smoothstep(.35,1.05,gp.y))*land;
 seche*=.55+.45*kwNoise(gp.xz*.9+vec2(4.,1.));
 vec3 dore=vec3(.40,.50,.22)*(.8+lum*.9)+vec3(.05,.03,0.)*kwNoise(gp.xz*5.);
 diffuseColor.rgb=mix(diffuseColor.rgb,dore,seche*vert*.28*kwTerrainAmount);
 float dp=distance(cameraPosition,gp);
 float pr=(1.-smoothstep(.03,.7,dp))*vert*(1.-smoothstep(.9,1.3,gp.y))*kwTerrainAmount;
 if(pr>.01){
 float a1=kwNoise(gp.xz*320.+vec2(3.,8.)),a2=kwNoise(gp.xz*1100.+vec2(9.,2.)),a3=kwNoise(gp.xz*3600.+vec2(1.,6.)),a4=kwNoise(gp.xz*210.+vec2(14.,5.));
 float humide=smoothstep(.55,.8,kwNoise(gp.xz*90.+vec2(7.,3.)))*(1.-seche);
 float sec2=smoothstep(.5,.78,a4)*(.4+seche);
 vec3 c=diffuseColor.rgb;
 c=mix(c,c*vec3(.72,.9,.62),humide*.6);                                   // zones humides : vert plus sombre
 c=mix(c,vec3(.42,.46,.22)*(.9+.3*a2),sec2*.25);                           // zones sèches : herbe jaunie
 float terre=smoothstep(.66,.84,a1)*(.5+.5*a2);
 c=mix(c,vec3(.36,.24,.15)*(.75+.5*a2),terre*.82);                        // terre nue
 float cail=smoothstep(.78,.86,a3)*(1.-terre*.5);
 c=mix(c,vec3(.46,.44,.42)*(.7+.6*kwNoise(gp.xz*9000.)),cail*.9);          // cailloux
 float feu=smoothstep(.7,.82,kwNoise(gp.xz*1500.+vec2(21.,4.)))*smoothstep(.35,.6,a1);
 c=mix(c,mix(vec3(.45,.27,.1),vec3(.6,.42,.16),a2),feu*.8);               // feuilles mortes
 float fl=smoothstep(.86,.9,kwNoise(gp.xz*2600.+vec2(6.,17.)));
 float ft=kwNoise(floor(gp.xz*2600.)*.37);
 vec3 fc=ft<.33?vec3(.95,.9,.35):(ft<.66?vec3(.95,.95,.92):vec3(.85,.35,.55));
 c=mix(c,fc,fl*.9*step(.3,a1));                                           // fleurs au sol
 // herbe en brins (11 déc. 2026) : fines stries claires et sombres, seulement tout près, hors terre nue
 float pg=(1.-smoothstep(.03,.22,dp))*(1.-terre)*(1.-cail);
 float gb=kwNoise(vec2(gp.x*5200.,gp.z*420.))*.6+kwNoise(vec2(gp.x*900.+gp.z*700.,gp.z*1300.-gp.x*500.))*.4;
 c*=1.+pg*(gb-.5)*.55;
 c=mix(c,c*vec3(1.1,1.18,.8),pg*smoothstep(.6,.85,kwNoise(gp.xz*5400.+vec2(2.,9.)))*.5);
 // sentiers (11 déc. 2026) : fins rubans de terre battue qui serpentent dans l'herbe, par endroits seulement
 float zs=smoothstep(.5,.68,kwNoise(gp.xz*2.2+vec2(13.,4.)));
 float sv=abs(sin(gp.x*55.+sin(gp.z*31.)*1.5+kwNoise(gp.xz*9.)*4.));
 float sent=(1.-smoothstep(.04,.2,sv))*zs*(1.-pr*0.)*smoothstep(.04,.2,kwNoise(gp.xz*60.)+.15);
 #ifdef KW_PAYSAGES
 sent*=.35;
 #endif
 c=mix(c,vec3(.55,.43,.28)*(.85+.3*a2),sent*.85);
 diffuseColor.rgb=mix(diffuseColor.rgb,c,pr);
 }
 }
 }
 // ombres de nuages (11 déc. 2026) : grandes taches sombres qui glissent sur l'île, plus marquées par temps nuageux, absentes la nuit ; kwCloud = (temps, couverture, jour)
 {float cs=kwCloud.y*kwCloud.z;
  if(cs>.01){vec2 cq=kwGroundPosition.xz*.16+vec2(kwCloud.x*.0045,kwCloud.x*.0021);
   float cn=kwNoise(cq)*.55+kwNoise(cq*2.1+vec2(7.,3.))*.3+kwNoise(cq*4.3+vec2(1.,9.))*.15;
   float sh=smoothstep(.46,.66,cn+(cs-.5)*.3);
   diffuseColor.rgb*=1.-.36*sh*cs*(1.-smoothstep(25.,60.,distance(cameraPosition,kwGroundPosition)));}}
 {
 vec3 lg=kwGroundPosition;vec2 lv=vec2(lg.x/kwLavaSize.x+.5,lg.z/kwLavaSize.y+.5);vec4 lava=texture2D(kwLava,lv);
 if(lava.r>.01){
 float rope=kwNoise(lg.xz*45.)*.6+kwNoise(lg.xz*130.)*.4;
 vec3 lavaCol=vec3(.018,.016,.018)+vec3(.055,.048,.045)*rope;
 diffuseColor.rgb=mix(diffuseColor.rgb,lavaCol,lava.r*.97);
 float crack=1.-smoothstep(.0,.05,abs(kwNoise(lg.xz*55.+rope*2.)-.5));
 totalEmissiveRadiance+=vec3(1.,.28,.05)*crack*lava.g*lava.r*kwLavaGlow;
 }
 }`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 g2=kwGroundPosition;vec3 gn2=kwMatiere>.5?normalize(kwGN):normalize(cross(dFdx(g2),dFdy(g2)));float sl=1.-abs(gn2.y);float rk=smoothstep(.22,.55,sl)*smoothstep(.002,.035,g2.y)*kwTerrainAmount*(1.-smoothstep(2.,9.,distance(cameraPosition,g2)));
 vec2 nn=vec2(kwNoise(g2.xz*60.+g2.y*40.),kwNoise(g2.zx*60.-g2.y*35.))-.5;normal=normalize(normal+vec3(nn.x,nn.y,0.)*.28*rk);
 float fb=(1.-smoothstep(.4,6.,distance(cameraPosition,g2)))*kwMatiere*kwTerrainAmount*smoothstep(.002,.035,g2.y);
 vec2 nb=vec2(kwNoise(g2.xz*48.+vec2(1.3,.7)),kwNoise(g2.zx*48.+vec2(5.1,2.9)))-.5;normal=normalize(normal+vec3(nb.x,nb.y,0.)*.22*fb);}`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {vec2 rvq=vec2(kwGroundPosition.x/(kwLavaSize.x+KW_MAILLE)+.5,kwGroundPosition.z/(kwLavaSize.y+KW_MAILLE)+.5);if(texture2D(kwRiv,rvq).r>.5)discard;}
 roughnessFactor=clamp(roughnessFactor+(kwNoise(kwGroundPosition.xz*7.)-.5)*.12*kwTerrainAmount,.65,1.);`);
 // Brouillard : le sol proche garde toujours une part de sa couleur (sinon il devient un drap blanc), l'horizon se fond comme avant
 shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#ifdef USE_FOG
 ${PEINT?'{vec3 g9=kwGroundPosition;vec3 n9=normalize(cross(dFdx(g9),dFdy(g9)));float s9=1.-abs(n9.y);float l9=smoothstep(.010,.040,g9.y);float lu=dot(gl_FragColor.rgb,vec3(.299,.587,.114));float nz=kwNoise(g9.xz*26.+g9.y*18.);float rk=smoothstep(.30,.52,s9)*l9;float st=kwNoise(vec2((g9.x+g9.z)*70.,g9.y*7.));float fa=kwNoise(vec2(floor((g9.x-g9.z)*40.),floor(g9.y*14.)));vec3 rc=vec3(.22,.25,.31)*(.55+lu*1.5)*(.8+.5*nz)*(.72+.5*st)*(.88+.24*fa);float ms=smoothstep(.28,.46,s9)*(1.-smoothstep(.50,.66,s9))*smoothstep(.45,.65,nz)*l9;vec3 mc=vec3(.20,.46,.12)*(.5+lu*1.6);gl_FragColor.rgb=mix(gl_FragColor.rgb,rc,rk*.8);gl_FragColor.rgb=mix(gl_FragColor.rgb,mc,ms*.75);}gl_FragColor.rgb=kwPeint(gl_FragColor.rgb);':''}float kwFf=smoothstep(fogNear,fogFar,vFogDepth)*mix(.33,1.,smoothstep(3.,10.,vFogDepth));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,kwFf);
 #endif`);
};
mat.customProgramCacheKey=()=> PEINT?'kwTerrainHD33p':'kwTerrainHD33';
terrainHDUniforms.kwTerrainAmount.value=small?.6:.9;terrainHDUniforms.kwTerrainDetail.value=(small||PEINT)?0:.5;
// Sol de l'île : module du cœur de KwFX (commun/kwelafe-fx-sol.js), jamais copié dans le jeu.
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-sol.js?v=2';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const solKw=(q.get('sol')==='0'||!window.KwFX_SOL)?null:window.KwFX_SOL.appliquer(T,r,mat,{petit:small,metre:.001,exageration:EX,hex:q.get('hex')!=='0'});
// KwFX Paysages (22 déc. 2026) : remparts de basalte tapissés de vert, forêts des Hauts, plaine des Sables, Enclos, Grand Brûlé et lointains bleus, d'après l'aspect réel de l'île (panoramas regardés, jamais copiés). ?paysages=0 rend l'ancien sol.
await new Promise(ok=>{if(q.get('paysages')==='0')return ok();const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-paysages.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const PAYS=q.get('paysages')==='0'||PEINT||!solKw?null:window.KwFX_PAYSAGES||null;
const paysSol=PAYS?PAYS.terrain(T,mat,{xz:(lat,lon)=>{const tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [((tx-1337)*256-100-W/2)*KM,((ty-1145)*256-H/2)*KM];},metre:.001,exageration:EX,petit:small}):null;
await new Promise(ok=>{if(window.KwFX_VOL)return ok();const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-vol.js?v=18';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const RELIEF=window.KwFX_VOL&&window.KwFX_VOL.RELIEF;
let mesh;
// Pentes adoucies (10 déc. 2026) : les sommets et les pentes raides sont lissés (flou 2 passes, rayon 3 pixels = environ 210 m) et la roche découpée est atténuée ;
// le littoral, les plaines et les rivières gardent leur altitude exacte. `?pentes=0` pour retrouver l'ancien relief.
const PENTES=q.get('pentes')!=='0',FALAISES=q.get('falaises')!=='0',hLisse=(()=>{if(!PENTES)return null;const R=3,a=new Float32Array(h),b=new Float32Array(h.length);
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<H;y++){let acc=0;const o=y*W;for(let x=-R;x<=R;x++)acc+=a[o+Math.max(0,Math.min(W-1,x))];for(let x=0;x<W;x++){b[o+x]=acc/(2*R+1);acc+=a[o+Math.min(W-1,x+R+1)]-a[o+Math.max(0,x-R)];}}
  for(let x=0;x<W;x++){let acc=0;for(let y=-R;y<=R;y++)acc+=b[Math.max(0,Math.min(H-1,y))*W+x];for(let y=0;y<H;y++){a[y*W+x]=acc/(2*R+1);acc+=b[Math.min(H-1,y+R+1)*W+x]-b[Math.max(0,y-R)*W+x];}}}
 return a;})();
// Relief net (10 déc. 2026, d'après les photos de Mafate : crêtes effilées, vallées en V, parois raides) : masque de netteté. On ajoute au sol la différence entre le relief lissé (3 px) et un très grand flou (14 px), ce qui creuse les vallées et affûte les crêtes sans toucher aux grandes formes. ?net=0 pour couper, ?net=N pour régler la force (défaut 0.3 depuis le 14 déc. 2026, avant 0.9 : les cirques étaient trop pointus).
const NET_F=q.get('net')===null?.3:Math.max(0,+q.get('net')||0),hGrand=(()=>{if(!PENTES||!NET_F)return null;const R=14,a=new Float32Array(h),b=new Float32Array(h.length);
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<H;y++){let acc=0;const o=y*W;for(let x=-R;x<=R;x++)acc+=a[o+Math.max(0,Math.min(W-1,x))];for(let x=0;x<W;x++){b[o+x]=acc/(2*R+1);acc+=a[o+Math.min(W-1,x+R+1)]-a[o+Math.max(0,x-R)];}}
  for(let x=0;x<W;x++){let acc=0;for(let y=-R;y<=R;y++)acc+=b[Math.max(0,Math.min(H-1,y))*W+x];for(let y=0;y<H;y++){a[y*W+x]=acc/(2*R+1);acc+=b[Math.min(H-1,y+R+1)*W+x]-b[Math.max(0,y-R)*W+x];}}}
 return a;})();
const grandAt=(px,py)=>{const x=Math.max(0,Math.min(W-1.001,px)),y=Math.max(0,Math.min(H-1.001,py)),a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(hGrand[i]*(1-u)+hGrand[i+1]*u)*(1-v)+(hGrand[i+W]*(1-u)+hGrand[i+W+1]*u)*v;};
const lisseAt=(px,py)=>{const x=Math.max(0,Math.min(W-1.001,px)),y=Math.max(0,Math.min(H-1.001,py)),a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(hLisse[i]*(1-u)+hLisse[i+1]*u)*(1-v)+(hLisse[i+W]*(1-u)+hLisse[i+W+1]*u)*v;};
(function build(){const stride=small?3:2,sx=Math.floor((W-1)/stride),sy=Math.floor((H-1)/stride),g=new T.PlaneGeometry((W-1)*KM,(H-1)*KM,sx,sy);g.rotateX(-Math.PI/2);const p=g.attributes.position;
for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const i=y*(sx+1)+x,px=x*(W-1)/sx,py=y*(H-1)/sy,m0=sample(px,py);let m=m0;if(PENTES&&m0>60){const k=Math.min(1,Math.max(0,(m0-60)/340)),gr=Math.max(Math.abs(sample(px+2,py)-sample(px-2,py)),Math.abs(sample(px,py+2)-sample(px,py-2)))/4,fal=FALAISES?Math.min(1,Math.max(0,(gr-12)/18)):0;m=m0+(lisseAt(px,py)-m0)*k*.9*(1-fal);if(hGrand&&m0>250){const kn=Math.min(1,(m0-250)/500);m+=(lisseAt(px,py)-grandAt(px,py))*NET_F*kn;}}let m2=m;if(RELIEF&&m0>30){const sl=Math.hypot(sample(px+2,py)-sample(px-2,py),sample(px,py+2)-sample(px,py-2))/(4*KM*1000);m2=m+RELIEF.roche(px,py,m0,sl)*(PENTES?.2:1);}p.setXYZ(i,(px-W/2)*KM,m>0?m2*EX/1000:m*.15/1000,(py-H/2)*KM);}
g.computeVertexNormals();const colors=new Float32Array(p.count*3);
for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const i=y*(sx+1)+x,px=x*(W-1)/sx,py=y*(H-1)/sy,m=sample(px,py);let occ=0;if(m>0){occ=Math.max(0,sample(px+6,py)-m)+Math.max(0,sample(px-6,py)-m)+Math.max(0,sample(px,py+6)-m)+Math.max(0,sample(px,py-6)-m);}colors.fill(1-Math.min(.28,occ/1800),i*3,i*3+3);}
g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeBoundingSphere();mesh=new T.Mesh(g,mat);s.add(mesh);})();
// Plancher sous le terrain (8 déc. 2026) : le terrain est découpé le long des gorges de rivière ; sans plancher, on y voyait la mer (de l'eau de chaque côté de la rivière).
// Maillage grossier posé 6 m sous le plus bas point de chaque bloc : jamais visible ailleurs, il montre un sol de terre dans les découpes.
(function plancher(){const st=8,sx=Math.floor((W-1)/st),sy=Math.floor((H-1)/st),g=new T.PlaneGeometry((W-1)*KM,(H-1)*KM,sx,sy);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const px=x*(W-1)/sx,py=y*(H-1)/sy;let mn=1e9;for(let dy=-st;dy<=st;dy+=st/2)for(let dx=-st;dx<=st;dx+=st/2){const v=sample(px+dx,py+dy);if(v<mn)mn=v;}
  p.setXYZ(y*(sx+1)+x,(px-W/2)*KM,mn>0?mn*EX/1000-.006:-.5,(py-H/2)*KM);}
 g.computeVertexNormals();const pm=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,color:0x9a8f80,roughness:1}));pm.frustumCulled=false;pm.name='plancher';s.add(pm);})();
function kwGeoGround(x,y){if(!mesh)return Math.max(0,land(x,y))*EX/1000;const g=mesh.geometry,attr=g.attributes.position;const nx=g.parameters.widthSegments,ny=g.parameters.heightSegments;const px=Math.max(0,Math.min(nx-1e-6,x/(W-1)*nx)),py=Math.max(0,Math.min(ny-1e-6,y/(H-1)*ny)),ix=Math.floor(px),iy=Math.floor(py),u=px-ix,v=py-iy,i=iy*(nx+1)+ix;const a=attr.getY(i),b=attr.getY(i+nx+1),d=attr.getY(i+1),e=attr.getY(i+nx+2);return u+v<=1?a+(d-a)*u+(b-a)*v:e+(b-e)*(1-u)+(d-e)*(1-v);}
const oceanUniforms={uNuit:{value:0},uTime:{value:0},uCoast:{value:coast},uSize:{value:new T.Vector2((W-1)*KM,(H-1)*KM)},uDetail:{value:1},uMotion:{value:1},uSunDir:{value:new T.Vector3(-.5,.75,-.4).normalize()},uDay:{value:1},uPremium:{value:1},uRough:{value:1},uWaterHD:{value:0},uWaterFine:{value:0},uReef:{value:new T.Vector3(-9999,-9999,1)},uReef2:{value:new T.Vector3(-9999,-9999,1)},uSpark:{value:1},uSky:{value:new T.Color(0xa9d4ea)},uSunCol:{value:new T.Vector3(1,.86,.62)},uLow:{value:0},uMer:{value:q.get('mer')==='0'?0:.6}};
const oceanMat=new T.ShaderMaterial({uniforms:oceanUniforms,vertexShader:`varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:(PEINT?window.KW_PEINT_GLSL:'')+`varying vec3 vWorld; uniform float uTime,uDetail,uMotion,uDay,uPremium,uRough,uWaterHD,uWaterFine,uSpark,uNuit;uniform vec3 uReef,uReef2,uSky,uSunCol; uniform float uLow,uMer; uniform vec3 uSunDir; uniform vec2 uSize; uniform sampler2D uCoast;
float ofH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ofN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ofH(i),ofH(i+vec2(1,0)),f.x),mix(ofH(i+vec2(0,1)),ofH(i+vec2(1,1)),f.x),f.y);}
float aaP(float ph){return 1.-smoothstep(.7,2.2,fwidth(ph));}
void main(){vec2 p=vWorld.xz;vec2 uv=vec2(p.x/uSize.x+.5, .5-p.y/uSize.y);vec3 data=vec3(1.,1.,0.);if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))data=texture2D(uCoast,uv).rgb;
float dcam=length(cameraPosition-vWorld);float fpx=length(fwidth(p));float aa8=1.-smoothstep(.18,.9,fpx*8.9);float aa12=1.-smoothstep(.18,.9,fpx*12.5);float aa4=1.-smoothstep(.18,.9,fpx*7.);float aa18=1.-smoothstep(.18,.9,fpx*20.);float fd=1.-smoothstep(.25,1.6,dcam);float fm=1.-smoothstep(1.5,6.,dcam);float shore=data.r*4.;float depth=data.g;float t=uTime*uMotion;float a=sin(dot(p,vec2(8.,4.))-t*1.7);float b=sin(dot(p,vec2(-3.,12.))+t*1.1);float w=a*.55+b*.30+sin(dot(p,vec2(17.,-11.))-t*2.2)*.15*uDetail*fm;
${PEINT?'vec3 deep=vec3(.02,.34,.54);vec3 mid=vec3(.03,.62,.72);vec3 shallow=vec3(.18,.84,.78);':'vec3 deep=vec3(.020,.150,.330);vec3 mid=vec3(.020,.370,.610);vec3 shallow=vec3(.06,.88,.76);'}float nearSea=(1.-smoothstep(.02,1.8,shore))*(1.-smoothstep(.05,.4,depth));vec3 col=mix(deep,mid,(1.-smoothstep(.1,1.,depth))*.8);col=mix(col,shallow,nearSea*.95);
float foam=(1.-smoothstep(.035,.22,shore))*mix(.2,smoothstep(.15,.83,sin(shore*42.-t*2.+w*.8)),fm*(1.-smoothstep(.15,.4,fwidth(shore)*42.)));foam*=1.-data.b;col=mix(col,vec3(.78,.93,.91),foam*.72);
float ripple=sin(dot(p,vec2(38.,27.))-t*3.1)*cos(dot(p,vec2(-21.,43.))+t*2.7)*fd;float lace=pow(max(0.,sin(p.x*29.+sin(p.y*18.+t)*2.)*sin(p.y*24.+cos(p.x*17.-t))),5.);col+=fd*uPremium*uDetail*nearSea*lace*vec3(.07,.13,.10)*uDay;vec3 n=normalize(vec3((a*.13*aa8+ripple*.035*uPremium*uDetail)*uRough,1.,b*.12*aa12*uRough));vec3 eye=normalize(cameraPosition-vWorld);vec3 light=normalize(uSunDir);float spec=pow(max(dot(n,normalize(eye+light)),0.),90.);float fres=pow(1.-max(dot(n,eye),0.),4.);
// KwAdvanced Water: bounded coastal optics, analytic wave slopes and foam.
float hd=uWaterHD;float fine=uWaterFine;float k1=dot(p,vec2(4.2,2.1))-t*1.35;float k2=dot(p,vec2(-2.8,6.0))-t*1.8;
vec2 slope=vec2(4.2,2.1)*cos(k1)*.025*aa4+vec2(-2.8,6.)*cos(k2)*.018*aa4;
vec3 wn=normalize(vec3(-slope.x*uRough,1.,-slope.y*uRough));n=normalize(mix(n,wn,hd*.75));n=normalize(vec3(n.x*mix(.35,1.,fm),n.y,n.z*mix(.35,1.,fm)));
float wf=.02+.98*pow(1.-clamp(dot(n,eye),0.,1.),5.);fres=mix(fres,wf,hd);
float sp=pow(max(dot(n,normalize(eye+light)),0.),mix(140.,35.,clamp((uRough-1.)/.65,0.,1.)));spec=mix(spec,sp,hd);
float shoal=(1.-smoothstep(.015,.20,depth))*(1.-smoothstep(.12,1.3,shore))*(1.-data.b);
vec2 q=p*18.+vec2(sin(k1),cos(k2))*.7;float net=pow(1.-abs(sin(q.x+sin(q.y)*1.6)*sin(q.y+cos(q.x)*1.4)),9.)*fd*aa18;
vec3 bed=mix(vec3(.055,.34,.30),vec3(.39,.55,.37),.5+.5*mix(.4,sin(p.x*7.+sin(p.y*9.)),fm*aa18));
col=mix(col,bed+net*.13*fine,hd*shoal*(1.-wf)*.48);
float breaker=(1.-smoothstep(.04,.40,shore))*(1.-data.b)*mix(.15,smoothstep(.62,.95,sin(shore*31.-t*2.7+sin(k1)*.8)),fm*(1.-smoothstep(.12,.35,fwidth(shore)*31.)));
col=mix(col,vec3(.72,.89,.87),hd*breaker*.65);
// Récif de l'Ermitage et de Saint-Leu : lagon turquoise, ligne de vagues qui déferlent au large, reflets du soleil
float reefM=max(1.-smoothstep(.5,1.,length(p-uReef.xy)/uReef.z),1.-smoothstep(.5,1.,length(p-uReef2.xy)/uReef2.z));
col=mix(col,vec3(.09,.82,.76),reefM*(1.-smoothstep(.1,.62,shore))*(1.-data.b)*.55*uDay);
float rb=smoothstep(.40,.50,shore)*(1.-smoothstep(.55,.70,shore));float rwP=p.x*55.+p.y*41.-t*2.6+sin(p.y*23.+t*.8)*1.3;float rw=mix(.59,.45+.55*pow(max(0.,sin(rwP)),2.),aaP(rwP));rw*=.6+.4*sin(t*.9+p.y*7.);
col=mix(col,vec3(.96,1.,1.),clamp(rb*rw*reefM*(1.-data.b)*.85*mix(.3,1.,fm),0.,1.)*mix(.35,1.,uDay));

// Mer plus vivante (7 déc. 2026) : vagues qui déferlent sur les récifs tout autour de l'île, couleurs plus marquées, ciel reflété et chemin de soleil
{float fm2=1.-smoothstep(.8,9.,dcam);float lagon=(1.-smoothstep(.12,.46,shore))*(1.-data.b);col=mix(col,vec3(.07,.88,.78),lagon*.35*uDay);
 float rb2=smoothstep(.42,.45,shore)*(1.-smoothstep(.47,.50,shore))*(1.-data.b);float zone=smoothstep(.25,.75,.5+.5*sin(p.x*5.3+p.y*4.1+sin(p.y*2.7)*1.5));float rwvP=p.x*47.+p.y*39.-t*2.4+sin(p.y*19.+t*.7)*1.4;float rwv=mix(.55,.4+.6*pow(max(0.,sin(rwvP)),2.),aaP(rwvP));
 col=mix(col,vec3(.97,1.,1.),clamp(rb2*zone*rwv*.9*mix(.45,1.,fm2),0.,1.)*mix(.35,1.,uDay));
 float rbk=smoothstep(.09,.15,shore)*(1.-smoothstep(.20,.34,shore))*(1.-data.b);float patP=shore*58.-t*2.2+sin(p.x*9.+p.y*7.+t*.5)*1.4;float pat=mix(.21,pow(max(0.,sin(patP)),3.),aaP(patP));col=mix(col,vec3(.98,1.,1.),clamp(rbk*pat*.75*mix(.4,1.,fm2),0.,1.)*mix(.4,1.,uDay));
 col=mix(col,uSky*mix(vec3(.62,.74,.9),uSunCol*vec3(.95,.78,.66),uLow*uMer*.65),clamp(fres*.9,0.,mix(.2,.34,uLow*uMer))*mix(.25,1.,uDay));
 float lw=uLow*uMer;float chemin=pow(max(dot(normalize(vec3(n.x*1.6,1.,n.z*1.6)),normalize(eye+light)),0.),mix(26.,7.,lw))*(1.-smoothstep(mix(1.,6.,lw),mix(8.,42.,lw),dcam));col+=mix(vec3(1.,.86,.62),uSunCol*vec3(1.25,1.0,.74),lw)*chemin*mix(.32,.95,lw)*uSpark*uDay;
 // Littoral (11 déc. 2026) : écume en dentelle (plus de rayures), sable clair qui transparaît dans le lagon, lumière de caustiques sur le fond, teinte chaude au coucher
 {float lm=uMer;
  float lacy=mix(.5,ofN(p*85.+vec2(t*.25,-t*.18)),1.-smoothstep(.5,1.6,length(fwidth(p*85.))))*.55+mix(.5,ofN(p*210.-vec2(t*.2,t*.1)),1.-smoothstep(.5,1.6,length(fwidth(p*210.))))*.45;
  float proche=1.-smoothstep(.6,5.,dcam);
  float dentR=smoothstep(.34,.62,lacy);
  col=mix(col,mix(col,vec3(.12,.72,.74),.55),clamp((rbk*pat+rb2*zone*rwv)*(1.-dentR),0.,1.)*lm*.6*mix(.4,1.,proche));
  float bande=(1.-smoothstep(.02,.20,shore))*(1.-data.b);
  col=mix(col,vec3(.98,1.,1.),bande*smoothstep(.4,.66,lacy+bande*.3)*.5*lm*mix(.4,1.,proche)*mix(.4,1.,uDay));
  float sh2=(1.-smoothstep(.01,.16,depth))*(1.-smoothstep(.1,1.,shore))*(1.-data.b);
  vec2 cq=p*26.+vec2(sin(t*.7+p.y*9.),cos(t*.6+p.x*8.))*.6;
  float caus=pow(1.-abs(sin(cq.x+sin(cq.y*1.3)*1.5)*sin(cq.y+cos(cq.x*1.2)*1.4)),8.)*(1.-smoothstep(.4,4.5,dcam))*aa18;
  col=mix(col,vec3(.78,.88,.68),sh2*.26*lm*uDay);
  col+=vec3(.16,.28,.22)*caus*sh2*lm*uDay*.6;
  col*=mix(vec3(1.),vec3(1.12,.96,.82),lw*.6);}
 }
vec3 gn=normalize(vec3(n.x+sin(p.x*61.+t*2.1)*.07,1.,n.z+cos(p.y*53.-t*1.7)*.07));float glint=pow(max(dot(gn,normalize(eye+light)),0.),240.)*(1.-smoothstep(.4,mix(3.2,14.,uLow*uMer),dcam))*aaP(p.x*61.)*aaP(p.y*53.);col+=vec3(1.,.93,.75)*glint*uSpark*uDay*1.3;col+=hd*wf*vec3(.025,.065,.09)*uDay;col*=mix(.12,1.,uDay);col+=mix(vec3(.30,.43,.65),vec3(.65,.55,.35),uDay)*spec*mix(.28,.6,uDay)*mix(.5,1.,fm)+vec3(.06,.12,.17)*fres*mix(.18,1.,uDay)+w*.018*mix(.15,1.,uDay);col=mix(col,col*vec3(.1,.15,.3)+vec3(.006,.012,.03),uNuit);${PEINT?'col=kwPeint(max(col,vec3(0.)));':''}gl_FragColor=vec4(max(col,vec3(0.)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});

oceanUniforms.uWaterHD.value=small?0:1;oceanUniforms.uDetail.value=small?.5:1;
// Mer remplacée par une surface plane (8 déc. 2026), on réintroduira la vraie mer plus tard : ?mer=1 remet l'océan animé (shader ci-dessus, intact).
const seaPlate=q.get('mer')==='0';
const sea=new T.Mesh(new T.PlaneGeometry(2000,2000),seaPlate?new T.MeshLambertMaterial({color:0x2b86a8}):oceanMat);sea.rotation.x=-Math.PI/2;sea.position.y=seaPlate?-.03:-.03;sea.frustumCulled=false;s.add(sea);
function kwSegDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);}
function resize(){r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const host={terrainU:terrainHDUniforms,sol:solKw,T,s,c,r,el:r.domElement,KM,W,H,EX,places,geo,xyz,land,kwGeoGround,kwNearbyRoads:()=>[],kwSegDistance,kwGeoTiles:new Map(),kwGeoRecord:()=>[0,0,0,0,0],
  hemi,sun,oceanUniforms,extra:[],worldTarget:new T.Vector3(),az:0,elev:.4,dist:10,draw(){cine?cine.rendre():r.render(s,c);},active:false,tick:null,guard:null,camera:null};
const clock=new T.Clock();
// KwFX Ciel (opt-in, ?ciel=1 pour l'activer ; la version jouable a son propre ciel) : ciel procédural, soleil/lune, lumières et brouillard liés à l'heure de La Réunion.
let ciel=null;
if(q.get('ciel')==='1'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-ciel.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_CIEL){try{ciel=window.KwFX_CIEL.installer({THREE:T,scene:s,camera:c,renderer:r,soleil:sun,hemi,oceanUniforms,small,nuages:.45,surHeure:h=>{if(cine)cine.heure(h);}});}catch(err){console.warn('KwFX Ciel absent',err);ciel=null;}}}
// KwFX Banc (?banc=1) : mesure de fluidité sur l'appareil, rapport à copier.
let banc=null;
if(q.get('banc')==='1'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-banc.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_BANC){try{banc=window.KwFX_BANC.installer({cine,renderer:r,nom:'Papangue'});}catch(err){console.warn('KwFX Banc absent',err);}}}
r.setAnimationLoop(()=>{const e=clock.getElapsedTime();oceanUniforms.uTime.value=e;if(ciel&&ciel.actif)ciel.maj(e);
  for(const f of host.extra){try{f(e)}catch(err){console.error(err)}}
  if(perf)perf.image();
  cine?cine.rendre():r.render(s,c);});
window.addEventListener('webglcontextlost',ev=>{ev.preventDefault();});
if(window.kwCharge)window.kwCharge(40,'Relief, mer et sol prêts');
host.paysages=PAYS;host.paysSol=paysSol;
// Les trous du terrain (gorges) laissaient voir le ciel à travers la montagne : l'envers du relief est maintenant dessiné.
if(PAYS)mat.side=T.DoubleSide;
// plaine des Sables et Enclos : presque nus dans la réalité (KwFX Paysages) ; x, z en km du jeu.
host.solNu=(x,z)=>{if(!paysSol)return false;const v=paysSol.uniforms.pyVolc.value;return Math.min(Math.hypot(x-v.x,z-v.y)-4.4,Math.hypot(x-v.z,z-v.w)-2.9)<0&&land(x/KM+W/2,z/KM+H/2)>1850||surLave(x,z);};
// sur une coulée de lave dessinée (les coulées sont peintes au chargement, lues une seule fois)
let laveD=null;function surLave(x,z){if(!laveD){const c=lavaCv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,lavaCv.width,lavaCv.height);let n=0;for(let i=0;i<c.data.length;i+=4)if(c.data[i+3]>90&&c.data[i]>90)n++;if(n<20)return false;laveD=c;}
 const i=Math.round((x/KM/W+.5)*laveD.width),j=Math.round((z/KM/H+.5)*laveD.height);return i>=0&&j>=0&&i<laveD.width&&j<laveD.height&&laveD.data[(j*laveD.width+i)*4+3]>90;}
host.cine=cine;host.perf=perf;host.renderer=r;host.ciel=ciel;host.banc=banc;host.terrain={mesh,mat,rivCv,rivTex,lavaCv,lavaTex,uniforms:terrainHDUniforms};
export {couleurSol,host,T,xyz,land,kwGeoGround,sample,W,H,KM,EX,small,s as scene,c as camera,r as renderer};

// Creusement du relief autour des chutes (12 déc. 2026) : le terrain rendu est lissé (points tous les 0,15 à 0,2 km) et efface les chutes de 25 à 60 m.
// Autour d'une chute on relève l'amont (sur 0,5 km, qui s'efface en douceur) et on abaisse la pente au pied, pour que la marche existe vraiment dans le sol ; le sol lu par solKm (plantes, collisions, ruban d'eau) suit. ?creuse=0 pour couper.
function kwCreuserChute(path,voulu,rl=.2){
 if(!mesh||path.length<2||/[?&]creuse=0\b/.test(location.search))return null;
 const g=mesh.geometry,at=g.attributes.position,nx=g.parameters.widthSegments,ny=g.parameters.heightSegments;
 const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const foot=path[path.length-1],by=kwGeoGround(foot[0]/KM+W/2,foot[1]/KM+H/2);
 const cum=[0];for(let i=1;i<path.length;i++)cum.push(cum[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 const L=cum[cum.length-1],Lf=Math.max(.1,Math.min(.22,L*.9)),MAR=rl+.8;
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;path.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1]);});
 const toI=(v,n,N)=>Math.max(0,Math.min(n,Math.round(((v)/(N-1))*n)));
 const ia=toI((x0-MAR)/KM+W/2,nx,W),ib=toI((x1+MAR)/KM+W/2,nx,W),ja=toI((z0-MAR)/KM+H/2,ny,H),jb=toI((z1+MAR)/KM+H/2,ny,H);
 const dx0=path[1][0]-path[0][0],dz0=path[1][1]-path[0][1],l0=Math.hypot(dx0,dz0)||1,ux=dx0/l0,uz=dz0/l0;
 let n=0;
 for(let j=ja;j<=jb;j++)for(let i=ia;i<=ib;i++){const k=j*(nx+1)+i,wx=at.getX(k),wz=at.getZ(k),h=at.getY(k);
  const rx=wx-path[0][0],rz=wz-path[0][1],t0=rx*ux+rz*uz;let s,d;
  if(t0<0){s=t0;d=Math.abs(rx*uz-rz*ux);}
  else{d=1e9;s=0;for(let q=0;q<path.length-1;q++){const ax=path[q][0],az=path[q][1],bx=path[q+1][0]-ax,bz=path[q+1][1]-az,ll=bx*bx+bz*bz||1e-9;let u=((wx-ax)*bx+(wz-az)*bz)/ll;u=Math.max(0,Math.min(1,u));const dd=Math.hypot(wx-ax-bx*u,wz-az-bz*u);if(dd<d){d=dd;s=cum[q]+u*Math.sqrt(ll);}}}
  const w=sm((1-d/rl)*1.7);if(w<=0)continue;
  let nh=h;
  if(s<0){const target=by+voulu*(1-sm(-s/.5));nh=h+Math.max(0,target-h)*w;}
  else if(s<=Lf){const target=by+voulu*(1-sm(s/Lf));nh=h+(target-h)*w;}
  if(nh!==h){at.setY(k,nh);n++;}}
 if(n){at.needsUpdate=true;if(!kwCreuserChute.p){kwCreuserChute.p=1;queueMicrotask(()=>{kwCreuserChute.p=0;g.computeVertexNormals();});}}
 return {n,by,top:by+voulu};
}
window.KwTerrain={creuser:kwCreuserChute};
