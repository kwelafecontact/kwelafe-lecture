/* Labo « Le Barachois, vers 1880 » : premier décor de l'onglet « Débarcadères » de « L'île lontan ». Outil, pas un jeu : ni score, ni minuteur, ni voix.
   Modèles : outils/barachois-blender/barachois.py ; places des deux appareils : photo.py. La Montagne est le vrai relief de l'IGN (Licence Ouverte), 25 m par point.
   Repère : zéro au pied de l'appareil de la vue « jetée », x vers le large, z vers l'est (dans le dos de l'appareil), mètres, y = 0 au niveau de l'eau. ?pause=1 et KwBarachois.dessiner() pour les essais, ?vue=, ?etat=bois|fer, ?chaine=0, ?t=secondes. Le va-et-vient des chaloupes : chaloupes.js (calcul) et equipage.js (dessin). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { creerEquipage } from './equipage.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', OR = 2.399963;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .5, 20000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE, logarithmicDepthBuffer: false });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.54; C.minDistance = 4; C.maxDistance = 330; C.enableDamping = !PAUSE;
const SOLEIL = [.42, .62, .66], S_ = new THREE.Vector3(...SOLEIL).normalize();   /* le matin, derrière l'appareil et à droite : lu sur les ombres de la vue « jetée » */
const chaine = window.KwFX_CHAINE && Q.get('chaine') !== '0' ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 9.5, exposition: .29, adaptatif: !PAUSE, soleilForce: 11, vouteForce: .5, environnementForce: .22, sol: false, nuages: 0, biaisNormal: .22, rayon: 110, brume: [500, 9000], image: { bloom: .06, rayons: 0, ouverture: 0, flou: 0, mouvement: 0, reflets: 0, taa: false } }) : null;
if (chaine) { chaine.regler({ heure: 9.5, soleil: { direction: SOLEIL } }); scene.add(new THREE.HemisphereLight(0xfff0dc, 0xb09468, 1.5)); }
else { scene.background = new THREE.Color(0xcfdbe0); const s = new THREE.DirectionalLight(0xfff2dc, 3); s.position.copy(S_).multiplyScalar(300); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, far: 700 }); s.shadow.normalBias = .1; s.target.position.set(-40, 0, -140); s.position.add(s.target.position); scene.add(new THREE.HemisphereLight(0xe4eef6, 0x8a7a5c, 1.4), s, s.target); }

const BRUIT = 'float h_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n';
const POSE = '#include <begin_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nw_=(modelMatrix*q_).xyz;}';
/* ---- la matière des modèles ---- */
const SORTE = { 0: [.94, 0], 5: [.62, .35], 7: [.12, 0], 9: [.6, 0], 10: [.66, 0], 11: [.95, 0], 12: [.95, 0], 13: [.55, 0], 14: [.9, 0], 15: [.9, 0] };
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
mat.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 aR;varying vec3 vR,w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vR=aR;o_=normalize(inverse(transpose(mat3(modelMatrix)))*normal);');
  s.fragmentShader = 'varying vec3 vR,w_,o_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float bois=step(2.5,vR.z)*step(vR.z,3.5),mur=step(.5,vR.z)*step(vR.z,1.5),pi=1.-step(.5,vR.z),so=step(7.5,vR.z)*step(vR.z,8.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;vec2 k=a.y>.6?w_.xz:vec2(u,w_.y);
float g=n_(k*.9)*.6+n_(k*3.7)*.4,f=n_(k*17.),v=n_(vec2(u*34.,w_.y*1.9))*.6+n_(vec2(u*90.,w_.y*4.))*.4;
diffuseColor.rgb*=1.+pi*((f-.5)*.34+(n_(k*47.)-.5)*.26+(n_(k*.33)-.5)*.34)+bois*(v-.5)*.34+mur*((g-.5)*.22+(n_(vec2(u*2.6,w_.y*.35))-.5)*.20*(1.-step(.6,a.y)))+so*((n_(k*.5)-.5)*.35+(f-.5)*.25+(n_(k*41.)-.5)*.25);
float pied=1.-smoothstep(.15,1.5,w_.y+.9*(g-.5));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.43,.36),pi*pied*.85);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.27,.19),mur*.34*(1.-smoothstep(3.,4.6,w_.y+.8*(g-.5))));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.09,.06),bois*.55*(1.-smoothstep(.2,.9,w_.y+.4*(g-.5))));}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;');
};
/* ---- la terre : grève de galets et de sable gris, pente d'herbe sèche, rues de terre ---- */
const terre = new THREE.MeshStandardMaterial({ roughness: 1 });
terre.onBeforeCompile = s => { s.vertexShader = 'varying vec3 w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'o_=normalize(inverse(transpose(mat3(modelMatrix)))*normal);'); s.fragmentShader = 'varying vec3 w_,o_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `vec2 p=w_.xz;float g=n_(p*.11)*.55+n_(p*.43)*.45,f=n_(p*2.1),q=n_(p*9.),r=n_(p*31.);
vec3 te=vec3(.46,.375,.27)*(.74+.3*g+.2*(f-.5)+.18*(q-.5)+.14*(r-.5));
vec3 he=mix(vec3(.17,.175,.07),vec3(.36,.30,.15),smoothstep(.25,.8,g*.6+q*.4))*(.72+.55*r);
float haut=smoothstep(3.5,5.2,w_.y+1.6*(f-.5));float touffe=smoothstep(.60,.74,n_(p*.62)*.55+f*.3+.15*g)*step(2.2,w_.y);
float ville=smoothstep(-172.,-205.,w_.x+22.*(g-.5)+8.*(f-.5))*smoothstep(1.9,2.5,w_.y);te=mix(te,he*1.05,max(max(haut,touffe*.75),ville*smoothstep(.30,.52,g*.5+f*.5)));
vec3 gr=mix(vec3(.21,.20,.185),vec3(.36,.335,.29),q)*(.7+.6*r);float gal=smoothstep(.45,.62,n_(p*5.3)*.6+r*.4);gr=mix(gr,vec3(.30,.27,.22)*(.8+.4*f),1.-gal*.8);
te=mix(gr,te,smoothstep(.55,1.7,w_.y+.7*(f-.5)));
te*=mix(.50,1.,smoothstep(.02,.42,w_.y+.12*(f-.5)));
diffuseColor.rgb=te;`); };
/* ---- La Montagne et la falaise ---- */
const mont = new THREE.MeshStandardMaterial({ roughness: 1 });
mont.onBeforeCompile = s => { s.vertexShader = 'varying vec3 w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'o_=normal;'); s.fragmentShader = 'varying vec3 w_,o_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `if(w_.y<-1.5)discard;vec3 n0=normalize(o_);vec2 p=w_.xz;float g=n_(p*.004)*.5+n_(p*.013)*.5,f=n_(p*.05),q=n_(p*.21),st=n_(vec2((p.x+p.y)*.012,w_.y*.11))*.6+n_(vec2((p.x-p.y)*.05,w_.y*.33))*.4,co=n_(vec2((p.x+p.y*.7)*.075,w_.y*.006))*.6+n_(vec2((p.x+p.y*.7)*.21,w_.y*.012))*.4;
float pe=1.-n0.y,ro=smoothstep(.44,.66,pe+.34*(f-.5)+.22*(q-.5)+.12*(g-.5));
float rv=n_(vec2((p.x*.6+p.y)*.020,w_.y*.004))*.6+n_(vec2((p.x*.6+p.y)*.055,w_.y*.009))*.4;vec3 ve=mix(vec3(.085,.100,.045),vec3(.255,.220,.120),smoothstep(.28,.70,g*.45+f*.3+rv*.25))*(.70+.55*q)*(.72+.5*rv);
vec3 rc=mix(vec3(.15,.14,.13),vec3(.31,.275,.235),st)*(.60+.42*co+.34*n_(p*.31+w_.y*.23));rc=mix(rc,ve*.9,smoothstep(.5,.66,f*.5+g*.5)*.55);
diffuseColor.rgb=mix(ve,rc,ro);`); };
async function montagne() {
  const L = 217, H = 241, b = new Int16Array(await (await fetch('modeles/relief-ouest.bin')).arrayBuffer()), P = new Float32Array(L * H * 3), I = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) { const k = j * L + i, x = -5200 + 25 * i, y = 25 * j; let z = b[k] / 4; if (x > -480 && y < 480) z = Math.min(z, -3); else if (x > -620 && y < 620) z = Math.min(z, 2.6); P.set([x, z, -y], k * 3); if (i < L - 1 && j < H - 1) I.push(k, k + 1, k + L + 1, k, k + L + 1, k + L); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mont); m.receiveShadow = false; scene.add(m);
}
/* ---- l'eau : calme dans le bassin, clapot au large, écume au bord des pierres et de la grève ---- */
const EAU = { uT: { value: 0 }, uB: { value: null }, uR: { value: null }, uM: { value: new THREE.Matrix4() }, uCh: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e5, 0, 1, 0)) }, uCv: { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) } };
const eau = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .09, metalness: 0, envMapIntensity: 0 });
eau.onBeforeCompile = s => {
  Object.assign(s.uniforms, EAU); s.vertexShader = 'varying vec3 w_;varying vec4 m_;uniform mat4 uM;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'm_=uM*vec4(w_,1.);');
  s.fragmentShader = 'varying vec3 w_;varying vec4 m_;uniform float uT;uniform sampler2D uB,uR;uniform vec4 uCh[4];uniform vec2 uCv[4];vec2 pe_;float ec_;\n' + BRUIT + `vec3 B_(){vec2 u=(w_.xz-vec2(-460.,-470.))/vec2(536.,530.);return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec3(1.,1.,1.):texture2D(uB,u).rgb;}
float hv(vec2 p,float c){float t=uT;return (n_(p*.9+vec2(t*.35,t*.2))*.5+n_(p*2.3-vec2(t*.5,-t*.3))*.24)*mix(.16,1.,c)+(n_(p*.17+vec2(-t*.11,t*.08))*2.2+n_(p*.052+t*.03)*3.4)*c;}\n` + s.fragmentShader
    .replace('#include <color_fragment>', `float si=0.;for(int i=0;i<4;i++){vec4 q=uCh[i];vec2 d=w_.xz-q.xy;float x=dot(d,vec2(q.z,-q.w)),z=abs(dot(d,vec2(q.w,q.z))),t=x/4.6,a=abs(t);if(a<1.&&z<1.6){float g=t>0.?pow(1.-pow(a,2.6),.8):1.-.2*pow(a,3.2),v=pow(clamp((.567-uCv[i].y)/(1.35+.35*t*t),0.,1.),.8);if(z<1.5*g*pow(sin(pow(v,.72)*1.5708),.62)-.03)discard;}
/* le sillage : deux plis d'écume qui s'ouvrent, un remous derrière */
float ar=-x-3.6;if(ar>0.&&ar<26.){float e=exp(-ar/8.)*uCv[i].x*.55,b=n_(w_.xz*2.3)*.6+n_(w_.xz*6.1)*.4;si+=e*smoothstep(.30,.75,b)*(1.-smoothstep(.0,.55+.05*ar,abs(z-1.0-.20*ar))+.7*(1.-smoothstep(.2,1.0+.04*ar,z)));}else if(x<5.&&x>-4.6)si+=uCv[i].x*.35*smoothstep(.45,.8,n_(w_.xz*4.))*(1.-smoothstep(.05,.5,abs(z-1.55*sqrt(max(0.,1.-a*a*a)))));}
vec3 bb=B_();float loin=length(w_.xz-cameraPosition.xz);float large=bb.g;vec3 fo=mix(vec3(.060,.088,.078),vec3(.020,.070,.095),large);
float bas=1.-smoothstep(0.,.42,bb.r);fo=mix(fo,vec3(.17,.155,.115),bas*.75);fo*=.86+.28*n_(w_.xz*.016+uT*.004);
float ec=smoothstep(.52,.80,n_(w_.xz*1.1+uT*.12)*.55+n_(w_.xz*3.7-uT*.2)*.45+.42*(1.-smoothstep(0.,.11+.05*sin(uT*.55+w_.x*.05),bb.r))*mix(.0,1.,large)-.12);ec*=1.-smoothstep(.10,.26,bb.r);ec=max(ec,clamp(si,0.,.8)/mix(.35,1.,large));
float mo=smoothstep(.80,.90,n_(w_.xz*vec2(.05,.16)+uT*.06)*.5+n_(w_.xz*vec2(.31,.8)-uT*.1)*.5)*large*smoothstep(70.,260.,loin)*(1.-smoothstep(900.,2600.,loin))*.35;
diffuseColor.rgb=mix(fo,vec3(.74,.75,.72),clamp(ec*mix(.35,1.,large)+mo,0.,1.));ec_=clamp(ec*mix(.35,1.,large)+mo,0.,1.);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.05,.16,large),.9,ec)+.16*smoothstep(150.,1800.,loin);')
    .replace('#include <normal_fragment_maps>', `{float e=.12+loin*.0012;vec2 p=w_.xz;float h0=hv(p,large);vec2 d=vec2(hv(p+vec2(e,0.),large)-h0,hv(p+vec2(0.,e),large)-h0)/e;d*=mix(.045,.075,large)*(1.-.72*smoothstep(120.,1500.,loin));pe_=d;normal=normalize((viewMatrix*vec4(normalize(vec3(-d.x,1.,-d.y)),0.)).xyz);}`)
    .replace('#include <opaque_fragment>', `{vec3 vv=normalize(cameraPosition-w_);float F=.022+.978*pow(1.-clamp(dot(vv,normalize(vec3(-pe_.x,1.,-pe_.y))),0.,1.),5.);F=min(F,.86)*(1.-ec_*.9);vec2 u=m_.xy/m_.w;u+=pe_*vec2(-.55,.9)*(.35+1./(1.+length(cameraPosition-w_)*.02));outgoingLight=outgoingLight*(1.-F)+texture2D(uR,clamp(u,.002,.998)).rgb*F;}\n#include <opaque_fragment>`);
};
/* le vrai miroir : la scène redessinée depuis dessous, à demi-taille, coupée au ras de l'eau */
const MI = { rt: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), cam: new THREE.PerspectiveCamera(), n: new THREE.Vector4() }; let nappe = null; EAU.uR.value = MI.rt.texture;
function miroir() {
  const m = MI.cam, v = new THREE.Vector3(); cam.updateMatrixWorld(); m.fov = cam.fov; m.aspect = cam.aspect; m.near = cam.near; m.far = cam.far; m.updateProjectionMatrix(); m.position.copy(cam.position); m.position.y *= -1; cam.getWorldDirection(v); v.y *= -1; m.up.set(0, 1, 0); m.lookAt(v.add(m.position)); m.updateMatrixWorld(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
  EAU.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.03).applyMatrix4(m.matrixWorldInverse), c = MI.n.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
  const a = R.shadowMap.autoUpdate, t = R.getRenderTarget(), tm = R.toneMapping; nappe.visible = false; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(MI.rt); R.clear(); R.render(scene, m); R.setRenderTarget(t); R.toneMapping = tm; R.shadowMap.autoUpdate = a; nappe.visible = true;
}
function mer(T) {   /* r : distance au bord (0 à 1 pour 20 m), g : 0 dans le bassin, 1 au large */
  const w = 268, h = 265, K = 2, P = T.geometry.attributes.position, m = new Float32Array(w * h).fill(9), v = new THREE.Vector3(); T.updateMatrixWorld(true);
  const D = new Float32Array(w * h).fill(1e3), po = (x, z) => { const i = Math.round((x + 460) / K - .5), j = Math.round((z + 470) / K - .5); if (i >= 0 && j >= 0 && i < w && j < h) D[j * w + i] = 0; };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(T.matrixWorld); if (v.y > .02) po(v.x, v.z); }
  const seg = (L, e = 0) => { for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.ceil(Math.hypot(c - a, d - b)); for (let k = 0; k <= n; k++) for (let u = 0; u <= e; u += 1.5) { const q = Math.hypot(c - a, d - b); po(a + (c - a) * k / n - (d - b) / q * u, -(b + (d - b) * k / n + (c - a) / q * u)); } } };
  const BAS = [[-66.2, 172], [-35, 153.8], [-10, 142.2], [4.7, 131.4], [24.6, 101.9], [35.6, 84.5], [50, 61], [56, 46]]; seg(BAS, 14); seg([[-89.4, 178.2], [-81.6, 181]], 12);
  for (let t = 0; t < 2; t++) for (let j0 = 0; j0 < h; j0++) for (let i0 = 0; i0 < w; i0++) { const j = t ? h - 1 - j0 : j0, i = t ? w - 1 - i0 : i0, s = t ? 1 : -1; let d = D[j * w + i]; const f = (a, b, c) => { if (a >= 0 && b >= 0 && a < w && b < h) d = Math.min(d, D[b * w + a] + c); }; f(i + s, j, 2); f(i, j + s, 2); f(i + s, j + s, 2.83); f(i - s, j + s, 2.83); D[j * w + i] = d; }
  const dans = (x, y) => { const G = [[-76, 90], [-78, 122], [-90, 180], [-74, 178], ...BAS, [20, 50], [-40, 60]]; let r = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) if ((G[i][1] > y) !== (G[j][1] > y) && x < (G[j][0] - G[i][0]) * (y - G[i][1]) / (G[j][1] - G[i][1]) + G[i][0]) r = !r; return r; };
  const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; d.set([Math.min(255, D[k] / 20 * 255), dans(-460 + K * (i + .5), 470 - K * (j + .5)) ? 0 : 255, 0, 255], k * 4); }
  const t = new THREE.DataTexture(d, w, h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; EAU.uB.value = t;
  const M = new THREE.Mesh(new THREE.CircleGeometry(14000, 96).rotateX(-Math.PI / 2), eau); M.receiveShadow = true; scene.add(M); nappe = M;
}
function habiller(o, m = mat) {
  const g = o.geometry, te = g.attributes._teinte, n = te.count, c = new Float32Array(n * 3), r = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = te.getW(i), k = SORTE[w] || [.92, 0]; c[i * 3] = (te.getX(i) / 255) ** 2; c[i * 3 + 1] = (te.getY(i) / 255) ** 2; c[i * 3 + 2] = (te.getZ(i) / 255) ** 2; r[i * 3] = k[0]; r[i * 3 + 1] = k[1]; r[i * 3 + 2] = w; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.deleteAttribute('_teinte'); g.deleteAttribute('_piece'); o.material = m; o.castShadow = o.receiveShadow = true; return o;
}
/* ---- les embarcations du bassin et les navires de la rade : places lues sur la vue « jetée » ---- */
const BAT = [['grande', -23, 76, 12, .25, .04], ['chaloupe', -10, 84, 38, 0], ['chaloupe', -10.6, 71.6, 58, .28, .07], ['allege', -.6, 72.6, 6, .1], ['blanche', 4.4, 95, 22, 0], ['longue', -22.6, 113.8, 7, 0], ['longue', -18.2, 121.4, -4, 0], ['allege', -13.6, 104.4, -9, 0], ['chaloupe', -40.2, 111.8, 184, 0], ['chaloupe', -52.6, 129.5, 168, 0], ['blanche', -34.5, 118.8, 88, 0], ['longue', -45, 105.6, 12, 0], ['canot', -25.7, 100.1, 172, 0], ['chaloupe', -16.8, 73.4, 52, .38, .08], ['canot', -18.5, 65.6, 20, 1.02, .05], ['canot', 7, 75.2, 164, 0], ['canot', 12, 75.4, 170, 0], ['chaloupe', 16.6, 77, 175, 0], ['canot', -29.6, 80.2, 60, .34, .06], ['longue', -64.5, 121, 24, 0], ['longue', -62.4, 125.2, 30, 0], ['canot', -71.5, 141.9, 52, 0], ['canot', -82.2, 170, 104, 0], ['longue', 0, 262, 178, 0], ['chaloupe', -8, 196, 176, 0]];
const RADE = [['vapeur', 212, 600, 178], ['trois-mats', 77, 760, 4], ['goelette', 27, 568, 176], ['goelette', 40, 1010, 8], ['trois-mats', 186, 1810, 184], ['trois-mats', 440, 2850, 8], ['trois-mats', 345, 1240, 170], ['trois-mats', 392, 1290, 186], ['trois-mats', 455, 1420, 12], ['trois-mats', 520, 1560, 174]];
const FLOT = [];
function poserFlotte(G) {
  const O = {}; for (const o of [...G.scene.children]) if (!/-table$/.test(o.name)) O[o.name] = habiller(o);
  for (const [n, x, y, a, h, g] of [...BAT, ...RADE.map(r => [...r, 0])]) { if (!O[n]) { console.warn('manque', n); continue; } const p = new THREE.Group(), q = O[n].clone(); p.add(q); p.position.set(x, h, -y); p.rotation.set(g || 0, a * Math.PI / 180, 0); p.userData = { h, g: g || 0, ph: x * 1.7 + y, k: Math.min(1, 6 / Math.max(5, q.geometry.boundingBox ? 7 : 7)), gros: RADE.some(r => r[0] === n) }; scene.add(p); if (!g && h < .2) FLOT.push(p); }
}
/* ---- les arbres : photographiés sous tous les angles depuis les plantes du labo ; places d'après la vue « mât », espèces supposées ---- */
const FO = [];
async function arbres() {
  const P = window.KwFX_PLANTES_LOIN; if (!P) return;
  const V_ = (x, y) => [-160 + x * .866 - y * .5, 198 + x * .5 + y * .866];   /* repère des maisons, tournées de 30° */
  const L = { manguier: [[-126, 150, 9], [-134, 158, 10], [-121, 142, 7.5], [-142, 150, 10.5], [-150, 162, 9], [-160, 172, 10], [-176, 170, 12], [-190, 184, 11], [-118, 134, 6.5], [-132, 140, 9], [-168, 156, 11], [-112.5, 153, 5]], letchi: [[-109, 160.5, 4.4], [-106.8, 148.5, 4.2], [-133, 210, 4]], filao: [[...V_(-10, 55), 9.5], [...V_(-14, 58), 11], [...V_(-40, 140), 13]], cocotier: [[...V_(-30, 5), 13], [...V_(-28, 45), 14]] };
  for (let i = 0; i < 9; i++) L.letchi.push([...V_(3.6, -8 + 7 * i), 3.6 + .5 * (i % 3)]);
  const F_ = ['manguier', 'letchi', 'manguier', 'filao', 'cocotier']; for (let i = 0; i < 260; i++) { const a = (i * .618034) % 1, b = (i * .7548777) % 1, x = -185 - 270 * a, y = 60 + 385 * b, u = (x + 160) * .866 + (y - 198) * .5, v = -(x + 160) * .5 + (y - 198) * .866; if (u > -24 && u < 26 && v > -16 && v < 76) continue; if (u > -68 && u < -44 && v > 54 && v < 136) continue; if (u > 20 || y > 440 + (x + 330) * .2 || (y > 330 && x > -y * .87 + 70)) continue; L[F_[i % 5]].push([x, y, 6 + 7 * ((i * .5698) % 1)]); }
  for (const [id, l] of Object.entries(L)) try { const c = await P.charger({ THREE, renderer: R, url: '../commun/arbres-loin/' + id }); FO.push(P.foret({ THREE, scene, cliche: c, places: l.map(([x, y, h], i) => [x, 2.65, -y, h * .56 / c.rayon, i * OR]) })); } catch (e) { console.warn('arbres', id, e); }
}

/* ---- l'herbe haute de la butte, au premier plan ---- */
function herbes(o, T) {
  habiller(o); o.material = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, vertexColors: true }); o.updateMatrixWorld(true); const g = o.geometry.clone(); { const P = g.attributes.position, v = new THREE.Vector3(), a = new Float32Array(P.count * 3), n = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3); n.set([0, 1, 0], i * 3); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }
  const H = new Map(), P = T.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(T.matrixWorld); H.set(Math.round(v.x / 2) + ',' + Math.round(v.z / 2), v.y); }
  const N = 5200, I = new THREE.InstancedMesh(g, o.material, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); let k = 0;
  const alt = (x, z) => { const a = Math.floor(x / 2), b = Math.floor(z / 2), u = x / 2 - a, w = z / 2 - b, h = (i, j) => H.get(i + ',' + j) ?? 0; return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - w) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * w; };
  for (let i = 0; i < 26000 && k < N; i++) { const x = -92 + 130 * ((i * .6180339887) % 1), y = 9 + 82 * ((i * .7548776662) % 1), h = alt(x, -y); if (h < 2.1 || (x > -8 && h < 3)) continue; if (Math.hypot(x + 67, y - 78) < 6) continue; const t = Math.sin(x * .33 + Math.sin(y * .21) * 2) * Math.sin(y * .29 + Math.sin(x * .17) * 2); if (t < -.15 && h < 7) continue; const s = .55 + .75 * ((i * .5698402910) % 1); I.setMatrixAt(k, M.compose(new THREE.Vector3(x, h - .05, -y), q.setFromEuler(e.set(0, i * OR, 0)), new THREE.Vector3(s, s, s))); const l = .7 + .6 * ((i * .4142135) % 1); I.setColorAt(k++, c.setRGB(l, l * (.9 + .2 * ((i * .3247) % 1)), l * .85)); }
  I.count = k; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scene.add(I);
}
/* ---- les deux états du port ---- */
const ETAT = { bois: ['arche', 'bigues'], fer: ['poutre-fer', 'jetee-pieux', 'grue'] }, OB = {}; let etat = 'fer';
function etatDe(e) { etat = e; for (const k in ETAT) for (const n of ETAT[k]) if (OB[n]) OB[n].visible = k === e; document.querySelectorAll('[data-e]').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === e)); }

/* ---- les points de vue et leurs fiches ---- */
const V = {
  jetee: { ph: { p: [0, 15, 0], cap: 0, pit: 2.55, f: 1930, l: 1672 }, e: 'fer', t: 'Le Barachois de Saint-Denis vers 1880', r: 'Relevé : le bassin, sa jetée de pierre, le long pont sur pieux et la place des barques, lus sur une photo d’Adrien Blondel. La crête de La Montagne, comparée au vrai relief de l’IGN, donne la direction de l’appareil.', s: 'Supposé : les couleurs, car la photo est en noir et blanc, et l’échelle, juste à quelques mètres près. L’année exacte n’est pas connue, entre 1877 et 1886.' },
  mat: { ph: { p: [-38, 13.9, -77], cap: 33.5, pit: -2.255, f: 1930, l: 1679 }, e: 'bois', t: 'Le mât de signaux', r: 'Relevé : un bas de mât blanc, une plate-forme, une vergue, le drapeau au bout de sa corne et la maison à terrasse, sur une deuxième photo de Blondel.', s: 'Supposé : la hauteur du sommet, coupé par la photo, le nombre de cordages et les couleurs du drapeau, bleu, blanc et rouge.' },
  bigues: { o: [-52, 10, -236], c: [-92, 5, -219], e: 'bois', t: 'Le pont de bigues', r: 'Relevé : un tablier étroit pendu à de hauts mâts penchés, au-dessus de l’eau. À Sainte-Marie, un pont de ce type mesurait 62,50 m sur 3,50 m : ce sont ces tailles qui sont dessinées.', s: 'Supposé : l’attache du tablier et les mâts joints par paires. La photo est floue à cet endroit.' },
  pieux: { o: [44, 9, -206], c: [6, 3.2, -232], e: 'fer', t: 'La jetée sur pieux', r: 'Relevé : une longue file de pieux de bois, un bout plus large et au moins 120 m de long, mesurés sur la photo.', s: 'Supposé : les croix de bois entre les pieux et les garde-corps. Son nom n’est pas établi.' },
  passe: { o: [-52, 6.2, -146], c: [-72.5, 3.2, -180], e: 'bois', t: 'La passe du bassin', r: 'Relevé : l’entrée fait à peu près 13 m. Une photo montre un pont de bois en arc, l’autre un pont droit à treillis de fer. Touchez « L’autre photo » pour changer.', s: 'Supposé : l’ordre des deux ponts. Rien ne dit lequel est venu en premier.' },
  chaloupes: { o: [-4, 4.4, -62.5], c: [-9, .8, -84], e: 'fer', t: 'Les chaloupes', r: 'Relevé : une vingtaine d’embarcations sans pont, longues de 5 à 10 m, et une grande à demi pontée tirée au bord. À Sainte-Marie, les chaloupes portaient 14 et 15 tonnes.', s: 'Supposé : les bancs, les avirons et les couleurs.' },
  charge: { o: [-70.5, 6.4, -139.5], c: [-84.6, 1.7, -152.6], ray: 26, e: 'fer', t: 'On charge le sucre', r: 'Attesté : le sucre part dans des sacs tressés en feuilles de vacoa, à double emballage, de 75 kg chacun, et passe de la terre au navire en chaloupe (Maillard, 1862). À Saint-Paul, des hommes portaient les marchandises sur la tête.', s: 'Supposé : le bout de quai choisi, sept porteurs, un sac toutes les 5 secondes et 60 sacs par voyage, soit 4,5 tonnes. Aucune source lue ne donne ces nombres pour Saint-Denis.' },
  suivre: { suit: [-9.5, 4.6, 7.5], ray: 24, e: 'fer', t: 'On suit une chaloupe', r: 'Attesté : les navires restaient au large et les chaloupes faisaient la navette. Vers 1860, un ouvrier de l’île portait un pantalon de toile bleue, la « guinée », et allait pieds nus.', s: 'Supposé : six rameurs et un patron, leur chemise, leur chapeau, la cadence des rames, et une vitesse de 5 km/h chargée et 6 km/h à vide.' },
  navire: { o: [40.5, 6.2, -548], c: [25.5, 2.2, -565], ray: 26, e: 'fer', t: 'Le long du navire', r: 'Attesté : le navire attend en rade et reçoit son sucre des chaloupes. Une goélette à deux mâts est à cette place sur la photo.', s: 'Supposé : le mât de charge, la corde qui serre cinq sacs, les deux matelots et le temps du déchargement.' },
  rade: { o: [96, 12, -330], c: [190, 9, -585], e: 'fer', t: 'La rade', r: 'Relevé : un vapeur d’une centaine de mètres et des voiliers restent au large. Le port n’est pas assez profond : les chaloupes font le va-et-vient.', s: 'Supposé : les mâts, les vergues et les ponts des navires, d’après leur silhouette. Leurs noms ne sont pas connus.' },
  vol: { o: [74, 96, 24], c: [-38, 0, -158], e: 'fer', t: 'Le plan du port', r: 'Relevé : la forme du bassin, la jetée coudée, le quai et les bâtiments que les photos montrent.', s: 'Supposé : la grève vers l’ouest, les arbres, les deux ponts plus loin et tout ce que les photos cachent.' }
};
let vue = 'jetee', glisse = null, EQ = null, suivie = 0; const DV = new THREE.Matrix4(), AV = new THREE.Matrix4(), droit = (k, O) => { const e = EQ.etat.bateaux[k]; return O.makeRotationY(e.cap).setPosition(e.x, 0, -e.y); };   /* la chaloupe sans son roulis : la caméra ne tangue pas */
function poseDe(k) {
  const v = V[k], a = cam.aspect; if (v.ph) { const h = v.ph, y = h.cap * Math.PI / 180, p = h.pit * Math.PI / 180, d = new THREE.Vector3(-Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p)), o = new THREE.Vector3(...h.p), l = h.l / h.f / 2; if (k === 'mat' && a < 1) d.applyAxisAngle(new THREE.Vector3(0, 1, 0), .13); if (k === 'jetee' && a < 1) d.applyAxisAngle(new THREE.Vector3(0, 1, 0), .10); return { o, c: o.clone().addScaledVector(d, 90), fov: 2 * Math.atan(Math.max(l / a, .2)) * 180 / Math.PI > 70 ? 66 : 2 * Math.atan(Math.max(l / a, .2)) * 180 / Math.PI }; }
  if (v.suit) { const M = droit(suivie, DV), z = a < 1 ? 1.35 : 1; return { o: new THREE.Vector3(v.suit[0] * z, v.suit[1] * z, v.suit[2] * z).applyMatrix4(M), c: new THREE.Vector3(-.2, .9, 0).applyMatrix4(M), fov: a < 1 ? 58 : 44 }; }
  const o = new THREE.Vector3(...v.o), c = new THREE.Vector3(...v.c), z = Math.max(1, Math.min(1.9, 1.25 / a)); return { o: o.sub(c).multiplyScalar(k === 'vol' ? z : 1 + (z - 1) * .3).add(c), c, fov: a < 1 ? 60 : 46 };
}
function poser(P) { cam.position.copy(P.o); C.target.copy(P.c); cam.fov = P.fov; cam.updateProjectionMatrix(); }
function voir(k, net = PAUSE) { vue = k; const v = V[k]; if (v.suit) { const E = EQ.etat.bateaux, i = E.findIndex(e => e.ph === 'aller' && e.s > 25 && e.s < 330); suivie = i >= 0 ? i : Math.max(0, E.findIndex(e => e.ph === 'aller' || e.ph === 'retour')); droit(suivie, AV); } const P = poseDe(k); etatDe(v.e); $('t').textContent = v.t; $('r').textContent = v.r; $('s').textContent = v.s; document.querySelectorAll('#bas button').forEach(b => { const s = b.dataset.v === k; b.setAttribute('aria-pressed', s); if (s) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); if (net) { glisse = null; poser(P); C.update(); } else glisse = { a: { o: cam.position.clone(), c: C.target.clone(), fov: cam.fov }, b: P, t: 0 }; }
C.addEventListener('start', () => { glisse = null; });
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); const k = R.getPixelRatio() * .5; MI.rt.setSize(Math.round(w * k), Math.round(h * k)); cam.aspect = w / h; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); poser(poseDe(vue)); C.update(); }
addEventListener('resize', taille);
let temps = +Q.get('t') || 1372; const CEN = new THREE.Vector3();
function dessiner(dt = .016) {
  temps += dt; EAU.uT.value = temps % 3600;
  if (EQ) { EQ.maj(temps).bateaux.forEach((e, i) => { EAU.uCh.value[i].set(e.x, -e.y, Math.cos(e.cap), Math.sin(e.cap)); EAU.uCv.value[i].set(e.v, e.enf); });
    if (V[vue].suit) { if (glisse) glisse.b = poseDe(vue); else { droit(suivie, DV); AV.invert().premultiply(DV); cam.position.applyMatrix4(AV); C.target.applyMatrix4(AV); } droit(suivie, AV); } }
  if (glisse) { glisse.t = Math.min(1, glisse.t + dt / 2.2); const k = glisse.t * glisse.t * (3 - 2 * glisse.t), { a, b } = glisse; poser({ o: a.o.clone().lerp(b.o, k), c: a.c.clone().lerp(b.c, k), fov: a.fov + (b.fov - a.fov) * k }); if (glisse.t === 1) glisse = null; }
  for (const p of FLOT) { const u = p.userData, k = u.gros ? .25 : 1; p.position.y = u.h + .035 * k * Math.sin(temps * .9 + u.ph); p.rotation.x = .022 * k * Math.sin(temps * .8 + u.ph * 1.3); p.rotation.z = .012 * k * Math.sin(temps * .63 + u.ph); }
  C.update(); if (cam.position.y < 1.2) cam.position.y = 1.2; for (const f of FO) f.maj(dt, cam, { soleil: S_, vent: 2 }); const pres = (V[vue].o || V[vue].suit) && vue !== 'vol'; if (chaine) { CEN.set(-40, 0, -140); chaine.cadrer(pres ? C.target : CEN, pres ? V[vue].ray || 48 : 130); chaine.maj(dt); miroir(); chaine.rendre(); } else { miroir(); R.render(scene, cam); }
}
const L = new GLTFLoader();
Promise.all(['barachois', 'rade', 'equipage'].map(f => L.loadAsync('modeles/' + f + '.glb'))).then(async ([G, F, Q_]) => {
  for (const o of [...G.scene.children]) { if (/-table$/.test(o.name) || o.name === 'touffe') continue; scene.add(habiller(o, o.name === 'terrain' ? terre : mat)); OB[o.name] = o; if (o.name === 'terrain') { o.castShadow = false; mer(o); } }
  { const t = G.scene.children.find(o => o.name === 'touffe'); if (t) herbes(t, OB.terrain); }
  { const H = new Map(), P = OB.terrain.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(OB.terrain.matrixWorld); if (v.x < -70 && v.x > -120 && v.z < -120 && v.z > -190) H.set(Math.round(v.x / 2) + ',' + Math.round(v.z / 2), v.y); }
    const h = (i, j) => H.get(i + ',' + j) ?? 1.05, K = window.KwChaloupes, sol = (x, y) => { const a = Math.floor(x / 2), z = -y / 2, b = Math.floor(z), u = x / 2 - a, w = z - b, t = (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - w) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * w, q = (x - K.BORD[0]) * K.T[0] + (y - K.BORD[1]) * K.T[1]; return Math.max(t, K.mix(1.20, 1.0, K.lisse(.45, .9, q))); };
    EQ = creerEquipage({ THREE, scene, gltf: Q_, matiere: mat, SORTE, sol }); EQ.maj(temps); }
  poserFlotte(F); await montagne(); await arbres(); voir(V[Q.get('vue')] ? Q.get('vue') : 'jetee', true); if (ETAT[Q.get('etat')]) etatDe(Q.get('etat')); taille();
  document.querySelectorAll('#bas button').forEach(b => b.onclick = () => voir(b.dataset.v)); $('autre').onclick = () => etatDe(etat === 'fer' ? 'bois' : 'fer'); $('plus').onclick = () => { const o = $('d').hidden; $('d').hidden = !o; $('plus').setAttribute('aria-expanded', o); $('plus').textContent = o ? 'Fermer' : 'Relevé ou supposé ?'; }; $('att').hidden = true;
  window.KwBarachois = { get EQ() { return EQ; }, heure(t) { if (t !== undefined) { temps = t; EQ.maj(t); droit(suivie, AV); } return temps; }, voir, dessiner, etatDe, cam, C, scene, chaine, R, get etat() { return etat; }, pret: true }; if (PAUSE) { dessiner(); return; } let t0 = performance.now(); R.setAnimationLoop(t => { const d = Math.min(.1, (t - t0) / 1000); t0 = t; dessiner(d); });
}).catch(e => { $('att').textContent = 'Le chargement a échoué : ' + (e.message || e); console.error(e); });
