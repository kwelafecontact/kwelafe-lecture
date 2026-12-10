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
const s=new T.Scene();s.background=new T.Color('#9fd3ea');s.fog=new T.Fog(0xa9d4ea,2.4,11);
const c=new T.PerspectiveCamera(55,1,.0004,14);
const hemi=new T.HemisphereLight(0xe4f4ff,0x596040,1.65);s.add(hemi);
const sun=new T.DirectionalLight(0xffeed4,2.1);sun.position.set(-45,65,-40);s.add(sun);
// KwFX Cinéma (opt-in, ?cine=0 pour couper) : bloom, ombres de contact, brume, rayons de soleil, profondeur de champ, étalonnage.
let cine=null;
if(q.get('cine')!=='0'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-cinema.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_CINEMA){try{cine=window.KwFX_CINEMA.installer({THREE:T,renderer:r,scene:s,camera:c,soleil:sun,small,intensite:.9,aoRayon:.06,mise:.022,brume:.008});}catch(err){console.warn('KwFX Cinéma absent',err);cine=null;}}}
// KwFX Perf (opt-in, ?perf=0 pour couper) : coupe de la flore par champ de caméra (flore-3d.js) et résolution dynamique, cédée à Cinéma quand il est actif.
let perf=null;
if(q.get('perf')!=='0'){await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-perf.js?v=1';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
  if(window.KwFX_PERF){try{perf=window.KwFX_PERF.installer({renderer:r,cine,nom:'Papangue'});}catch(err){console.warn('KwFX Perf absent',err);perf=null;}}}
const l=new T.TextureLoader();
const [rel,relHaut,tex,coast]=await Promise.all([l.loadAsync('lib/kwworld-marcheur/rel.png'),l.loadAsync('rel-haut.png'),l.loadAsync('lib/kwworld-marcheur/tex.jpg'),l.loadAsync('lib/kwworld-marcheur/coast.png')]);
coast.colorSpace=T.NoColorSpace;coast.minFilter=T.LinearFilter;coast.magFilter=T.LinearFilter;
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
const cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(rel.image,0,0);
const rgba=ctx.getImageData(0,0,W,H).data,h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=(rgba[4*i]*256+rgba[4*i+1])/10-4400;
// Référence d'altitude unique : mètres réels au-dessus du niveau de la mer (NGR). rel.png sature à 2153,5 m ; rel-haut.png (Terrarium/SRTM, même grille) ajoute le surplus des sommets (Piton des Neiges 3 056 m sur la grille, Fournaise, Maïdo).
ctx.clearRect(0,0,W,H);ctx.drawImage(relHaut.image,0,0);{const hb=ctx.getImageData(0,0,W,H).data;for(let i=0;i<h.length;i++){const ex=hb[4*i]*256+hb[4*i+1];if(ex>0&&h[i]>2153)h[i]=2153.5+ex/10;}}
// Sommets recalés (10 déc. 2026) : la grille de 71 m aplatit les pointes. Les trois plus hauts sont ramenés à leur altitude publiée (Piton des Neiges 3 069 m, Gros Morne 3 019 m, Piton de la Fournaise 2 631 m, Piton Cabris 1 435 m, Morne de Fourche 2 267 m ; GeoNames, Universalis, Wikipédia) par un léger bombement (rayon 5 px, aucun creux). ?sommets=0 coupe.
if(q.get('sommets')!=='0'){const gll=(lat,lon)=>{const tx=(lon+180)/360*2048,ty=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*2048;return [(tx-1337)*256-100,(ty-1145)*256];};
 [[-21.0989,55.4778,3069],[-21.087,55.467,3019],[-21.243,55.708,2631],[-21.018542,55.413472,1435],[-21.064306,55.441667,2267]].forEach(([la,lo,cible])=>{const [cx,cy]=gll(la,lo);let mx=0,mi=-1;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const i=Math.round(cy+dy)*W+Math.round(cx+dx);if(i>=0&&i<h.length&&h[i]>mx){mx=h[i];mi=i;}}
  if(mi<0||mx>=cible||cible-mx>120)return;const px=mi%W,py=Math.floor(mi/W),a=cible-mx,R=5;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const d=Math.hypot(dx,dy);if(d>R)continue;h[(py+dy)*W+px+dx]+=a*(.5+.5*Math.cos(Math.PI*d/R));}});}
rel.dispose();relHaut.dispose();cv.width=cv.height=1;
let _cs=null;
function couleurSol(px,py){
  if(!_cs){const im=tex.image,cw=Math.min(1024,im.width||W),chh=Math.min(1024,im.height||H);const c2=document.createElement('canvas');c2.width=cw;c2.height=chh;const x2=c2.getContext('2d',{willReadFrequently:true});x2.drawImage(im,0,0,cw,chh);_cs={d:x2.getImageData(0,0,cw,chh).data,w:cw,h:chh};}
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
const rivCv=document.createElement('canvas');rivCv.width=640;rivCv.height=512;{const c=rivCv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,640,512);}const rivTex=new T.CanvasTexture(rivCv);rivTex.flipY=false;rivTex.colorSpace=T.NoColorSpace;rivTex.minFilter=T.LinearFilter;rivTex.magFilter=T.LinearFilter;rivTex.generateMipmaps=false;
const terrainHDUniforms={kwRiv:{value:rivTex},kwTerrainAmount:{value:0},kwTerrainDetail:{value:0},kwLava:{value:lavaTex},kwLavaSize:{value:new T.Vector2((W-1)*KM,(H-1)*KM)},kwLavaGlow:{value:.5}};
mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,terrainHDUniforms);
 shader.vertexShader='varying vec3 kwGroundPosition;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkwGroundPosition=position;');
 shader.fragmentShader=`varying vec3 kwGroundPosition;
 uniform float kwTerrainAmount,kwTerrainDetail,kwLavaGlow;
 uniform sampler2D kwLava;uniform sampler2D kwRiv;uniform vec2 kwLavaSize;
 float kwHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float kwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kwHash(i),kwHash(i+vec2(1,0)),f.x),mix(kwHash(i+vec2(0,1)),kwHash(i+vec2(1,1)),f.x),f.y);}
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(kwTerrainAmount>0.001){
 vec3 gp=kwGroundPosition;
 vec3 gn=normalize(cross(dFdx(gp),dFdy(gp)));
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
 // éboulis au pied des parois : plus clairs, grenus, seulement en altitude (le bas est cultivé)
 float foot=smoothstep(.11,.26,slope)*(1.-smoothstep(.27,.5,slope))*land*smoothstep(.15,.6,gp.y)*(1.-green);
 vec3 scree=vec3(.47,.42,.37)*(.78+.45*kwNoise(gp.xz*(26.+70.*(1.-fade)))+.0);
 diffuseColor.rgb=mix(diffuseColor.rgb,scree,foot*.55*kwTerrainAmount);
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
 }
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
 {vec3 g2=kwGroundPosition;vec3 gn2=normalize(cross(dFdx(g2),dFdy(g2)));float sl=1.-abs(gn2.y);float rk=smoothstep(.22,.55,sl)*smoothstep(.002,.035,g2.y)*kwTerrainAmount*(1.-smoothstep(2.,9.,distance(cameraPosition,g2)));
 vec2 nn=vec2(kwNoise(g2.xz*60.+g2.y*40.),kwNoise(g2.zx*60.-g2.y*35.))-.5;normal=normalize(normal+vec3(nn.x,nn.y,0.)*.28*rk);}`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {vec2 rvq=vec2(kwGroundPosition.x/kwLavaSize.x+.5,kwGroundPosition.z/kwLavaSize.y+.5);if(texture2D(kwRiv,rvq).r>.5)discard;}
 roughnessFactor=clamp(roughnessFactor+(kwNoise(kwGroundPosition.xz*7.)-.5)*.12*kwTerrainAmount,.65,1.);`);
};
mat.customProgramCacheKey=()=> 'kwTerrainHD27';
terrainHDUniforms.kwTerrainAmount.value=small?.6:.9;terrainHDUniforms.kwTerrainDetail.value=small?0:.5;
// Sol de l'île : module du cœur de KwFX (commun/kwelafe-fx-sol.js), jamais copié dans le jeu.
await new Promise(ok=>{const sc=document.createElement('script');sc.src='lib/commun/kwelafe-fx-sol.js?v=2';sc.onload=sc.onerror=ok;document.head.appendChild(sc);});
const solKw=(q.get('sol')==='0'||!window.KwFX_SOL)?null:window.KwFX_SOL.appliquer(T,r,mat,{petit:small,metre:.001,exageration:EX,hex:q.get('hex')!=='0'});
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
// Relief net (10 déc. 2026, d'après les photos de Mafate : crêtes effilées, vallées en V, parois raides) : masque de netteté. On ajoute au sol la différence entre le relief lissé (3 px) et un très grand flou (14 px), ce qui creuse les vallées et affûte les crêtes sans toucher aux grandes formes. ?net=0 pour couper, ?net=N pour régler la force (défaut 0.9).
const NET_F=q.get('net')===null?.9:Math.max(0,+q.get('net')||0),hGrand=(()=>{if(!PENTES||!NET_F)return null;const R=14,a=new Float32Array(h),b=new Float32Array(h.length);
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<H;y++){let acc=0;const o=y*W;for(let x=-R;x<=R;x++)acc+=a[o+Math.max(0,Math.min(W-1,x))];for(let x=0;x<W;x++){b[o+x]=acc/(2*R+1);acc+=a[o+Math.min(W-1,x+R+1)]-a[o+Math.max(0,x-R)];}}
  for(let x=0;x<W;x++){let acc=0;for(let y=-R;y<=R;y++)acc+=b[Math.max(0,Math.min(H-1,y))*W+x];for(let y=0;y<H;y++){a[y*W+x]=acc/(2*R+1);acc+=b[Math.min(H-1,y+R+1)*W+x]-b[Math.max(0,y-R)*W+x];}}}
 return a;})();
const grandAt=(px,py)=>{const x=Math.max(0,Math.min(W-1.001,px)),y=Math.max(0,Math.min(H-1.001,py)),a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(hGrand[i]*(1-u)+hGrand[i+1]*u)*(1-v)+(hGrand[i+W]*(1-u)+hGrand[i+W+1]*u)*v;};
const lisseAt=(px,py)=>{const x=Math.max(0,Math.min(W-1.001,px)),y=Math.max(0,Math.min(H-1.001,py)),a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=b*W+a;return(hLisse[i]*(1-u)+hLisse[i+1]*u)*(1-v)+(hLisse[i+W]*(1-u)+hLisse[i+W+1]*u)*v;};
(function build(){const stride=small?3:2,sx=Math.floor((W-1)/stride),sy=Math.floor((H-1)/stride),g=new T.PlaneGeometry((W-1)*KM,(H-1)*KM,sx,sy);g.rotateX(-Math.PI/2);const p=g.attributes.position;
for(let y=0;y<=sy;y++)for(let x=0;x<=sx;x++){const i=y*(sx+1)+x,px=x*(W-1)/sx,py=y*(H-1)/sy,m0=sample(px,py);let m=m0;if(PENTES&&m0>60){const k=Math.min(1,Math.max(0,(m0-60)/340)),gr=Math.max(Math.abs(sample(px+2,py)-sample(px-2,py)),Math.abs(sample(px,py+2)-sample(px,py-2)))/4,fal=FALAISES?Math.min(1,Math.max(0,(gr-12)/18)):0;m=m0+(lisseAt(px,py)-m0)*k*.9*(1-fal);if(hGrand&&m0>250){const kn=Math.min(1,(m0-250)/500);m+=(lisseAt(px,py)-grandAt(px,py))*NET_F*kn;}}let m2=m;if(RELIEF&&m0>30){const sl=Math.hypot(sample(px+2,py)-sample(px-2,py),sample(px,py+2)-sample(px,py-2))/(4*KM*1000);m2=m+RELIEF.roche(px,py,m0,sl)*(PENTES?.35:1);}p.setXYZ(i,(px-W/2)*KM,m>0?m2*EX/1000:m*.15/1000,(py-H/2)*KM);}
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
const oceanUniforms={uNuit:{value:0},uTime:{value:0},uCoast:{value:coast},uSize:{value:new T.Vector2((W-1)*KM,(H-1)*KM)},uDetail:{value:1},uMotion:{value:1},uSunDir:{value:new T.Vector3(-.5,.75,-.4).normalize()},uDay:{value:1},uPremium:{value:1},uRough:{value:1},uWaterHD:{value:0},uWaterFine:{value:0},uReef:{value:new T.Vector3(-9999,-9999,1)},uReef2:{value:new T.Vector3(-9999,-9999,1)},uSpark:{value:1},uSky:{value:new T.Color(0xa9d4ea)}};
const oceanMat=new T.ShaderMaterial({uniforms:oceanUniforms,vertexShader:`varying vec3 vWorld; void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 vWorld; uniform float uTime,uDetail,uMotion,uDay,uPremium,uRough,uWaterHD,uWaterFine,uSpark,uNuit;uniform vec3 uReef,uReef2,uSky; uniform vec3 uSunDir; uniform vec2 uSize; uniform sampler2D uCoast;
void main(){vec2 p=vWorld.xz;vec2 uv=vec2(p.x/uSize.x+.5, .5-p.y/uSize.y);vec3 data=vec3(1.,1.,0.);if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))data=texture2D(uCoast,uv).rgb;
float dcam=length(cameraPosition-vWorld);float fpx=length(fwidth(p));float aa8=1.-smoothstep(.18,.9,fpx*8.9);float aa12=1.-smoothstep(.18,.9,fpx*12.5);float aa4=1.-smoothstep(.18,.9,fpx*7.);float aa18=1.-smoothstep(.18,.9,fpx*20.);float fd=1.-smoothstep(.25,1.6,dcam);float fm=1.-smoothstep(1.5,6.,dcam);float shore=data.r*4.;float depth=data.g;float t=uTime*uMotion;float a=sin(dot(p,vec2(8.,4.))-t*1.7);float b=sin(dot(p,vec2(-3.,12.))+t*1.1);float w=a*.55+b*.30+sin(dot(p,vec2(17.,-11.))-t*2.2)*.15*uDetail*fm;
vec3 deep=vec3(.020,.150,.330);vec3 mid=vec3(.020,.370,.610);vec3 shallow=vec3(.06,.88,.76);float nearSea=(1.-smoothstep(.02,1.8,shore))*(1.-smoothstep(.05,.4,depth));vec3 col=mix(deep,mid,(1.-smoothstep(.1,1.,depth))*.8);col=mix(col,shallow,nearSea*.95);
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
float rb=smoothstep(.40,.50,shore)*(1.-smoothstep(.55,.70,shore));float rw=.45+.55*pow(max(0.,sin(p.x*55.+p.y*41.-t*2.6+sin(p.y*23.+t*.8)*1.3)),2.);rw*=.6+.4*sin(t*.9+p.y*7.);
col=mix(col,vec3(.96,1.,1.),clamp(rb*rw*reefM*(1.-data.b)*.85*mix(.3,1.,fm),0.,1.)*mix(.35,1.,uDay));

// Mer plus vivante (7 déc. 2026) : vagues qui déferlent sur les récifs tout autour de l'île, couleurs plus marquées, ciel reflété et chemin de soleil
{float fm2=1.-smoothstep(.8,9.,dcam);float lagon=(1.-smoothstep(.12,.46,shore))*(1.-data.b);col=mix(col,vec3(.07,.88,.78),lagon*.35*uDay);
 float rb2=smoothstep(.42,.45,shore)*(1.-smoothstep(.47,.50,shore))*(1.-data.b);float zone=smoothstep(.25,.75,.5+.5*sin(p.x*5.3+p.y*4.1+sin(p.y*2.7)*1.5));float rwv=.4+.6*pow(max(0.,sin(p.x*47.+p.y*39.-t*2.4+sin(p.y*19.+t*.7)*1.4)),2.);
 col=mix(col,vec3(.97,1.,1.),clamp(rb2*zone*rwv*.9*mix(.45,1.,fm2),0.,1.)*mix(.35,1.,uDay));
 float rbk=smoothstep(.09,.15,shore)*(1.-smoothstep(.20,.34,shore))*(1.-data.b);float pat=pow(max(0.,sin(shore*58.-t*2.2+sin(p.x*9.+p.y*7.+t*.5)*1.4)),3.);col=mix(col,vec3(.98,1.,1.),clamp(rbk*pat*.75*mix(.4,1.,fm2),0.,1.)*mix(.4,1.,uDay));
 col=mix(col,uSky*vec3(.62,.74,.9),clamp(fres*.9,0.,.2)*mix(.25,1.,uDay));
 float chemin=pow(max(dot(normalize(vec3(n.x*1.6,1.,n.z*1.6)),normalize(eye+light)),0.),26.)*(1.-smoothstep(1.,8.,dcam));col+=vec3(1.,.86,.62)*chemin*.32*uSpark*uDay;}
vec3 gn=normalize(vec3(n.x+sin(p.x*61.+t*2.1)*.07,1.,n.z+cos(p.y*53.-t*1.7)*.07));float glint=pow(max(dot(gn,normalize(eye+light)),0.),240.)*(1.-smoothstep(.4,3.2,dcam));col+=vec3(1.,.93,.75)*glint*uSpark*uDay*1.3;col+=hd*wf*vec3(.025,.065,.09)*uDay;col*=mix(.12,1.,uDay);col+=mix(vec3(.30,.43,.65),vec3(.65,.55,.35),uDay)*spec*mix(.28,.6,uDay)*mix(.5,1.,fm)+vec3(.06,.12,.17)*fres*mix(.18,1.,uDay)+w*.018*mix(.15,1.,uDay);col=mix(col,col*vec3(.1,.15,.3)+vec3(.006,.012,.03),uNuit);gl_FragColor=vec4(max(col,vec3(0.)),1.);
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
const host={sol:solKw,T,s,c,r,el:r.domElement,KM,W,H,EX,places,geo,xyz,land,kwGeoGround,kwNearbyRoads:()=>[],kwSegDistance,kwGeoTiles:new Map(),kwGeoRecord:()=>[0,0,0,0,0],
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
host.cine=cine;host.perf=perf;host.renderer=r;host.ciel=ciel;host.banc=banc;host.terrain={mesh,mat,rivCv,rivTex,lavaCv,lavaTex,uniforms:terrainHDUniforms};
export {couleurSol,host,T,xyz,land,kwGeoGround,sample,W,H,KM,EX,small,s as scene,c as camera,r as renderer};
