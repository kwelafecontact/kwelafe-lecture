// Eau 3D de Papang News (17 déc. 2026) : les techniques du labo KwFX Effets (cascade en trois parties : eau d'en haut, chute à trois couches de vitesses, impact)
// et du thème « Eau claire » du Directeur (eau peu profonde claire sur les bords, plus profonde au milieu, caustiques, écume sur les rives), refaites en shaders three.js
// pour les rubans du jeu. Ce ne sont pas les modules 2D eux-mêmes (ils dessinent sur un canevas 2D) : seulement leurs principes. ?eau3d=0 rend les anciens rubans à texture.
import * as T from './lib/kwworld-marcheur/three-kw.js';

const BRUIT=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const VS=`
varying vec2 vUv;varying vec3 vW;
#include <fog_pars_vertex>
void main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const FOGF=`#include <fog_pars_fragment>`;
const FOGE=`#include <fog_fragment>`;

// Cascade : uv.x de 0 à 1 en travers, uv.y croît du haut vers le bas (répétition par 0,1 km de chute).
const FS_CASCADE=`
uniform float uT,uOp,uNuit;uniform float uHaut;
varying vec2 vUv;varying vec3 vW;
${FOGF}
${BRUIT}
void main(){
 float x=vUv.x,v=vUv.y;
 float bord=smoothstep(0.,.2,x)*smoothstep(1.,.8,x);
 // trois couches de vitesses : la chute lente et large, la rapide et fine, la très rapide en filets
 float c1=vn(vec2(x*7.,v*1.6+uT*.9));
 float c2=vn(vec2(x*13.+3.,v*2.6+uT*1.7));
 float c3=vn(vec2(x*26.+9.,v*4.4+uT*2.9));
 float fil=smoothstep(.45,.9,c2*.55+c3*.45);
 float masse=c1*.6+.4;
 // lèvre : l'eau d'en haut arrive lisse puis se casse au bord
 float levre=smoothstep(.0,.35,v)*.7+.3;
 // pied : l'impact blanchit et s'épaissit (v est en répétitions : on utilise la position le long de la chute)
 float pied=smoothstep(uHaut-1.2,uHaut,v);
 float blanc=clamp(masse*.55+fil*.6+pied*.6,0.,1.);
 vec3 eau=mix(vec3(.55,.8,.9),vec3(.97,1.,1.),blanc);
 eau*=1.-uNuit*.45;
 float a=bord*levre*(.35+blanc*.65)*uOp;
 gl_FragColor=vec4(eau,a);
 ${FOGE}
}`;

// Rivière : eau claire. uv.x en travers (bords peu profonds, centre plus profond), uv.y le long du courant.
const FS_RIVIERE=`
uniform float uT,uOp,uNuit;
varying vec2 vUv;varying vec3 vW;
${FOGF}
${BRUIT}
void main(){
 float x=vUv.x,v=vUv.y;
 float c=abs(x-.5)*2.;                       // 0 au milieu, 1 sur la rive
 float prof=1.-smoothstep(.0,.95,c);         // 1 = profond
 vec3 clair=vec3(.45,.86,.82),profond=vec3(.07,.42,.55);
 vec3 eau=mix(clair,profond,prof*.85);
 // caustiques : réseau de lumière qui glisse au fond
 vec2 q=vec2(x*5.,v*3.+uT*.6);
 float k1=vn(q),k2=vn(q*1.9+vec2(5.,-uT*.4));
 float caus=pow(1.-abs(k1-k2),6.)*(.25+.5*(1.-prof));
 // courant : filets plus clairs qui défilent plus vite au milieu
 float fil=smoothstep(.55,.95,vn(vec2(x*9.,v*2.4+uT*(1.1+prof))))*.45;
 // écume : sur les rives et par bouffées dans les remous
 float rive=smoothstep(.72,1.,c);
 float ecume=rive*(.4+.6*vn(vec2(x*14.,v*5.+uT*.5)))+smoothstep(.82,.95,vn(vec2(x*6.+2.,v*1.5-uT*.7)))*.35;
 vec3 col=eau+vec3(caus)+vec3(fil)*.6;
 col=mix(col,vec3(.96,1.,1.),clamp(ecume,0.,1.)*.85);
 col*=1.-uNuit*.5;
 float bord=smoothstep(0.,.12,x)*smoothstep(1.,.88,x);
 float a=bord*(.62+.3*prof+.2*ecume)*uOp;
 gl_FragColor=vec4(col,clamp(a,0.,1.));
 ${FOGE}
}`;

function mat(fs,extra,fog){
 return new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,Object.assign({uT:{value:0},uOp:{value:1},uNuit:{value:0}},extra||{})]),
  vertexShader:VS,fragmentShader:fs,transparent:true,depthWrite:false,side:T.DoubleSide,fog:fog!==false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
}
export const actif=!/[?&]eau3d=0\b/.test(location.search);
export function matCascade(haut){return mat(FS_CASCADE,{uHaut:{value:Math.max(1.5,haut||2)}},false);}
export function matRiviere(){return mat(FS_RIVIERE,{},true);}
