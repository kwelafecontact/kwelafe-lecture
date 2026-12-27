/* Labo « La marine et son grand entrepôt, vers 1882 » : le lien entre le petit train et les débarcadères de « L'île lontan ». Outil, pas un jeu : ni score, ni minuteur, ni voix.
   Modèles : outils/marine-blender/marine.py (plan de la fouille de 2019, Inrap). Porteurs : porteurs-marine.js (calcul) et equipage.js (dessin). La Montagne est le vrai relief de l'IGN (Licence Ouverte).
   Repère : zéro au coin sud-ouest de l'entrepôt, x vers la rue Royale, z = -y (y vers la mer), mètres, y = 0 au sol, la mer à -5,5. ?pause=1 et KwMarineLabo.dessiner() pour les essais, ?vue=, ?chaine=0, ?t=secondes, ?fouille=1. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { creerEquipage } from './equipage.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', OR = 2.399963, K = window.KwMarine, MER = -5.5, TH = 76.64 * Math.PI / 180;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .2, 16000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.55; C.minDistance = 2; C.maxDistance = 160; C.enableDamping = !PAUSE;
const SOLEIL = [-.50, .66, -.56], S_ = new THREE.Vector3(...SOLEIL).normalize();   /* l'après-midi : au nord-ouest, la cour est au soleil */
const chaine = window.KwFX_CHAINE && Q.get('chaine') !== '0' ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 14.5, exposition: .335, adaptatif: !PAUSE, soleilForce: 10.5, vouteForce: .22, environnementForce: .08, sol: false, nuages: 0, biaisNormal: .06, rayon: 45, brume: [400, 9000], image: { bloom: .05, rayons: 0, ouverture: 0, flou: 0, mouvement: 0, reflets: 0, taa: false } }) : null;
if (chaine) { chaine.regler({ heure: 14.5, soleil: { direction: SOLEIL } }); scene.add(new THREE.HemisphereLight(0xfff0dc, 0xc8a070, 2.3)); }
else { scene.background = new THREE.Color(0xcfdbe0); const s = new THREE.DirectionalLight(0xfff2dc, 3); s.position.copy(S_).multiplyScalar(120); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 300 }); s.shadow.normalBias = .05; s.target.position.set(-8, 0, -15); s.position.add(s.target.position); scene.add(new THREE.HemisphereLight(0xe4eef6, 0x8a7a5c, 1.4), s, s.target); }
/* le repère du Barachois : le relief et les navires y sont déjà rangés, on le tourne et on le pose à sa vraie place */
const PORT = new THREE.Group(); PORT.position.set(221.9, MER, -234); PORT.rotation.y = TH; scene.add(PORT); PORT.updateMatrixWorld(true);
const BRUIT = 'float h_(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n';
const POSE = '#include <begin_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nw_=(modelMatrix*q_).xyz;}';

/* ---- la voie : les points relevés sur la photo de 1950, la même courbe que dans marine.py ---- */
const VOIE = (() => { const P = [[103, 12.2], [10.8, -1.8], [-45.8, -16.2], [-96.6, -32.9]], o = [], e = [P[0].map((v, k) => 2 * v - P[1][k]), ...P, P[3].map((v, k) => 2 * v - P[2][k])]; for (let i = 1; i < 4; i++) { const p = e.slice(i - 1, i + 3), t = [0]; for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))); for (let q = 0; q < 8; q++) { const u = t[1] + (t[2] - t[1]) * q / 8, L = (a, b, ta, tb) => a.map((v, k) => (v * (tb - u) + b[k] * (u - ta)) / (tb - ta)), a = L(p[0], p[1], t[0], t[1]), b = L(p[1], p[2], t[1], t[2]), c = L(p[2], p[3], t[2], t[3]); o.push(L(L(a, b, t[0], t[2]), L(b, c, t[1], t[3]), t[1], t[2])); } } return [...o, P[3]]; })();
const aVoie = (x, y) => { let m = 1e9, r = 0; for (let i = 1; i < VOIE.length; i++) { const [a, b] = VOIE[i - 1], [c, d] = VOIE[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))), px = x - a - t * u, py = y - b - t * v, q = Math.hypot(px, py); if (q < m) { m = q; r = u * py - v * px < 0 ? q : -q; } } return r; };   /* + vers la mer */
const E15 = Math.PI / 12, mSud = (x, y) => Math.sin(-E15) * x + Math.cos(E15) * y;   /* distance au mur sud, + dans l'enclos */
const cote = x => 62 + 42 * K.lisse(45, 130, x) - 14 * K.lisse(-40, -200, x), haut = (x, y) => { const c = cote(x); return .0 - 7.5 * K.lisse(c - 15, c + 12, y); };
/* ---- la matière des modèles ---- */
const SORTE = { 0: [.94, 0], 5: [.62, .35], 7: [.10, 0], 9: [.6, 0], 10: [.66, 0], 11: [.95, 0], 12: [.95, 0], 13: [.55, 0], 14: [.9, 0], 15: [.9, 0], 16: [.93, 0], 17: [.42, 0] };
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
mat.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 aR;varying vec3 vR,w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vR=aR;o_=normalize(inverse(transpose(mat3(modelMatrix)))*normal);');
  s.fragmentShader = 'varying vec3 vR,w_,o_;float hm_=0.,mu_=0.;\n' + BRUIT + `vec3 ce_(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h_(i+g),h_(i+g+37.))*.75+.12;float d=length(g+o-f);if(d<a){b=a;a=d;k=h_(i+g+71.);}else if(d<b)b=d;}return vec3(a,b-a,k);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float bois=step(2.5,vR.z)*step(vR.z,3.5),mur=step(.5,vR.z)*step(vR.z,1.5),pi=1.-step(.5,vR.z),tu=step(15.5,vR.z)*step(vR.z,16.5),ba=step(3.5,vR.z)*step(vR.z,4.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;vec2 k=a.y>.6?w_.xz:vec2(u,w_.y);
float g=n_(k*.9)*.6+n_(k*3.7)*.4,f=n_(k*17.),v=n_(vec2(u*34.,w_.y*1.9))*.6+n_(vec2(u*90.,w_.y*4.))*.4;
diffuseColor.rgb*=1.+pi*((f-.5)*.34+(n_(k*47.)-.5)*.26+(n_(k*.33)-.5)*.34)+bois*(v-.5)*.34+(tu+ba)*((n_(w_.xz*3.1)-.5)*.35+(n_(k*41.)-.5)*.30);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.050,.040),tu*smoothstep(.50,.80,n_(w_.xz*.8)*.55+n_(w_.xz*5.)*.45)*.62);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.22),(tu*.45+ba*.35)*smoothstep(.70,.80,n_(w_.xz*7.+9.)));
if(mur>.5){float loin=1.-smoothstep(16.,60.,length(w_-cameraPosition));vec3 c=ce_(k*vec2(3.9,5.2)+.55*vec2(n_(k*2.),n_(k*2.+9.)));float pierre=smoothstep(.0,.13+.12*n_(k*6.),c.y);
float use_=smoothstep(.60,.76,n_(k*.55+3.)*.55+n_(k*2.3)*.30+.30*(1.-smoothstep(.0,1.3,w_.y))+.10*f);
diffuseColor.rgb*=1.+(g-.5)*.24+(f-.5)*.10+(n_(vec2(u*2.6,w_.y*.35))-.5)*.22;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.235,.205,.16),vec3(.155,.148,.142)*(.55+.95*c.z),pierre)*(.72+.56*f)*(.85+.3*n_(k*29.)),use_*.9);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.11),.45*(1.-smoothstep(.05,.8,w_.y+.7*(g-.5))));
hm_=(pierre*(.5+.5*sqrt(max(0.,1.-c.x)))*mix(.0012+.002*n_(k*.8),.020,use_)+.009*f+.005*n_(k*39.)+.016*n_(k*6.))*loin;mu_=1.;}
if(pi>.5){hm_=.006*f;mu_=1.-smoothstep(10.,30.,length(w_-cameraPosition));}}`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(mu_>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec2 q=vec2(dFdx(hm_),dFdy(hm_))*mu_;normal=normalize(abs(d)*normal-sign(d)*(q.x*r1+q.y*r2));}')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;');
};
/* ---- le sol : terre battue, galets de la rue, ballast de 1882, grève ---- */
const terre = new THREE.MeshStandardMaterial({ roughness: 1 });
terre.onBeforeCompile = s => { s.uniforms.uV = { value: VOIE.map(p => new THREE.Vector2(p[0], -p[1])) }; s.vertexShader = 'varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE); s.fragmentShader = `varying vec3 w_;uniform vec2 uV[${VOIE.length}];\n` + BRUIT + `float dv_(vec2 p){float m=1e9;for(int i=1;i<${VOIE.length};i++){vec2 a=uV[i-1],b=uV[i]-a,c=p-a;m=min(m,length(c-b*clamp(dot(c,b)/dot(b,b),0.,1.)));}return m;}\n` + s.fragmentShader.replace('#include <color_fragment>', `vec2 p=w_.xz;float g=n_(p*.11)*.55+n_(p*.43)*.45,f=n_(p*2.1),q=n_(p*9.),r=n_(p*31.),y=-w_.z;
vec3 te=vec3(.40,.315,.215)*(.74+.3*g+.2*(f-.5)+.18*(q-.5)+.16*(r-.5));vec3 he=mix(vec3(.15,.165,.06),vec3(.34,.29,.14),smoothstep(.25,.8,g*.6+q*.4))*(.72+.55*r);
float ms=-.2588*p.x+.9659*y,enc=smoothstep(.0,.4,ms)*step(-46.,p.x)*step(p.x,.1);
float cour=enc*(1.-smoothstep(5.,9.,abs(p.x+4.)))+enc*(1.-smoothstep(2.,5.,ms-1.));float av=1.-smoothstep(4.6,5.4,abs(p.x-15.2)+.7*(f-.5));
float d=dv_(p),ru=1.-smoothstep(6.2,7.,d+.8*(f-.5));ru*=min(1.,step(ms,.2)+step(0.,p.x));
float herbe=smoothstep(.44,.62,n_(p*.35)*.5+f*.3+.2*g+.0)*(1.-clamp(cour,0.,1.)*.92)*(1.-max(av,ru));herbe=max(herbe,(1.-enc)*(1.-max(av,ru))*smoothstep(.30,.5,g));te=mix(te,he,herbe*.9);
vec2 cp=p*vec2(4.2,4.6)+.55*vec2(n_(p*1.7),n_(p*1.7+20.));cp.x+=.5*mod(floor(cp.y),2.);vec2 cf=fract(cp)-.5-.22*(vec2(h_(floor(cp)+3.),h_(floor(cp)+8.))-.5);float ga=1.-smoothstep(.26+.14*h_(floor(cp)+5.),.56,length(cf*vec2(.95,1.05)));vec3 pav=mix(vec3(.185,.155,.115),vec3(.215,.21,.205)*(.65+.7*h_(floor(cp))),ga);float lo=smoothstep(20.,60.,length(w_-cameraPosition));pav=mix(pav,vec3(.195,.183,.165),lo)*(.85+.3*g);
te=mix(te,mix(pav,vec3(.36,.29,.2),smoothstep(.55,.75,f*.6+g*.4)*.55),max(av,ru));
float bl=1.-smoothstep(1.35,1.9,d+.5*(f-.5));te=mix(te,mix(vec3(.10,.095,.09),vec3(.30,.285,.26),n_(p*14.)*.5+n_(p*37.)*.5)*(.8+.4*g),bl);
float gr=1.-smoothstep(-1.4,-.5,w_.y+.7*(f-.5));te=mix(te,mix(vec3(.11,.107,.105),vec3(.30,.29,.275),n_(p*2.6)*.5+q*.5)*(.7+.6*r),gr);te*=mix(.5,1.,smoothstep(-5.6,-4.9,w_.y+.3*(f-.5)));
diffuseColor.rgb=te;`); };
function poserSol() {
  const X = [], Y = []; for (let x = -900; x <= 900; x += Math.abs(x) < 200 ? 4 : 50) X.push(x); for (let y = -900; y <= 200; y += y > -40 ? 3 : 40) Y.push(y); const P = [], I = [], w = X.length; for (const y of Y) for (const x of X) P.push(x, haut(x, y), -y); for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, terre); m.receiveShadow = true; scene.add(m);
  /* les galets de la rue, un par un près du portail, et les pierres cassées du ballast */
  const dome = (a, b) => { const g = new THREE.SphereGeometry(1, a, b, 0, 2 * Math.PI, 0, Math.PI * .5); return g; }, pm = new THREE.MeshStandardMaterial({ roughness: .82 }), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3(); pm.onBeforeCompile = s => { s.vertexShader = 'varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE); s.fragmentShader = 'varying vec3 w_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.78+.44*n_(w_.xz*23.+w_.y*31.);'); };
  const L = []; let n = 0; const U = [Math.cos(E15), Math.sin(E15)]; for (let i = -170; i < 78; i++) for (let j = -46; j < 12; j++) { const a = i * .235 + .117 * (j & 1), b = j * .205, x = U[0] * a - U[1] * b - 1, y = U[1] * a + U[0] * b - 1.2, d = Math.abs(aVoie(x, y)); n++; if (d < 1.55 || d > 6.4 || (x < .2 && mSud(x, y) > -.85) || (x >= .2 && y > .325 * x - .75 && x < 10.2) || x > 21) continue; const h = (n * .618034) % 1, k = (n * .7548777) % 1; if (h < .10) continue; L.push([x + .04 * (k - .5), y + .04 * (h - .5), .085 + .035 * h, .072 + .03 * k, E15 + .5 * (h - .5), h]); }
  const A = new THREE.InstancedMesh(dome(7, 3), pm, L.length); L.forEach(([x, y, a, b, r, h], i) => { A.setMatrixAt(i, M.compose(v.set(x, -.035 + .02 * h, -y), q.setFromEuler(e.set(.10 * (h - .5), r, .1 * (.5 - h))), sc.set(a * 1.12, .085, b * 1.12))); const l = .10 + .13 * ((i * .5698) % 1); A.setColorAt(i, c.setRGB(l, l * .97, l * .93)); });
  const N = 9000, B = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), pm, N); let k = 0; for (let i = 0; i < N * 2 && k < N; i++) { const s = ((i * .6180339887) % 1) * 80 - 58, f = ((i * .7548776662) % 1 - .5) * 3.0, z = VOIE.reduce((m, p, a) => a && VOIE[a - 1][0] >= s && p[0] <= s ? a : m, 1), [a, b] = VOIE[z - 1], [c1, d] = VOIE[z], t = (s - a) / (c1 - a), y = b + (d - b) * t + f; if (Math.abs(Math.abs(f) - .53) < .06) continue; const r = .022 + .026 * ((i * .5698) % 1); B.setMatrixAt(k, M.compose(v.set(s, .012 + .02 * ((i * .41421) % 1), -y), q.setFromEuler(e.set(i, i * 1.7, i * .6)), sc.set(r * 1.3, r * .8, r))); const l = .09 + .20 * ((i * .3247) % 1); B.setColorAt(k++, c.setRGB(l, l * .95, l * .89)); } B.count = k;
  for (const o of [A, B]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
}
/* ---- la mer ---- */
const EAU = { uT: { value: 0 } }, eau = new THREE.MeshStandardMaterial({ roughness: .16, metalness: 0, envMapIntensity: 1.5 });
eau.onBeforeCompile = s => { Object.assign(s.uniforms, EAU); s.vertexShader = 'varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE); s.fragmentShader = 'varying vec3 w_;uniform float uT;\n' + BRUIT + 'float hv(vec2 p){float t=uT;return n_(p*.9+t*.3)*.5+n_(p*2.3-t*.4)*.24+n_(p*.17-t*.1)*2.2+n_(p*.052+t*.03)*3.4;}float co_(float x){return 62.+42.*smoothstep(45.,130.,x)-14.*smoothstep(-40.,-200.,x);}\n' + s.fragmentShader.replace('#include <color_fragment>', `float lo=length(w_-cameraPosition),b=-w_.z-co_(w_.x)-4.;float ec=smoothstep(.45,.75,n_(w_.xz*.7+uT*.1)*.6+n_(w_.xz*2.9)*.4+.35*sin(b*.55-uT*.8))*(1.-smoothstep(3.,20.,b));diffuseColor.rgb=mix(mix(vec3(.05,.12,.12),vec3(.018,.066,.095),smoothstep(5.,90.,b)),vec3(.78,.80,.78),ec*.85);`).replace('#include <normal_fragment_maps>', '{float e=.12+lo*.0012;vec2 p=w_.xz;float h=hv(p);vec2 d=vec2(hv(p+vec2(e,0.))-h,hv(p+vec2(0.,e))-h)/e*.085*(1.-.7*smoothstep(120.,1500.,lo));normal=normalize((viewMatrix*vec4(normalize(vec3(-d.x,1.,-d.y)),0.)).xyz);}'); };
{ const M = new THREE.Mesh(new THREE.CircleGeometry(12000, 72).rotateX(-Math.PI / 2), eau); M.position.y = MER; scene.add(M); }
const mont = new THREE.MeshStandardMaterial({ roughness: 1 });
mont.onBeforeCompile = s => { s.vertexShader = 'varying vec3 w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'o_=normal;'); s.fragmentShader = 'varying vec3 w_,o_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `if(w_.y<-7.)discard;vec3 n0=normalize(o_);vec2 p=w_.xz;float g=n_(p*.004)*.5+n_(p*.013)*.5,f=n_(p*.05),q=n_(p*.21),st=n_(vec2((p.x+p.y)*.012,w_.y*.11))*.6+n_(vec2((p.x-p.y)*.05,w_.y*.33))*.4,co=n_(vec2((p.x+p.y*.7)*.075,w_.y*.006))*.6+n_(vec2((p.x+p.y*.7)*.21,w_.y*.012))*.4;
float pe=1.-n0.y,ro=smoothstep(.44,.66,pe+.34*(f-.5)+.22*(q-.5)+.12*(g-.5));
float rv=n_(vec2((p.x*.6+p.y)*.020,w_.y*.004))*.6+n_(vec2((p.x*.6+p.y)*.055,w_.y*.009))*.4;vec3 ve=mix(vec3(.085,.100,.045),vec3(.255,.220,.120),smoothstep(.28,.70,g*.45+f*.3+rv*.25))*(.70+.55*q)*(.72+.5*rv);
vec3 rc=mix(vec3(.15,.14,.13),vec3(.31,.275,.235),st)*(.60+.42*co+.34*n_(p*.31+w_.y*.23));rc=mix(rc,ve*.9,smoothstep(.5,.66,f*.5+g*.5)*.55);
diffuseColor.rgb=mix(ve,rc,ro);`); };
async function montagne() {
  const L = 217, H = 241, b = new Int16Array(await (await fetch('modeles/relief-ouest.bin')).arrayBuffer()), P = new Float32Array(L * H * 3), I = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) { const k = j * L + i, x = -5200 + 25 * i, y = 25 * j; let z = b[k] / 4; if (x > -470 && y < 470) z = Math.min(z, -4); else if (x > -620 && y < 620) z = Math.min(z, 2.6); P.set([x, z, -y], k * 3); if (i < L - 1 && j < H - 1) I.push(k, k + 1, k + L + 1, k, k + L + 1, k + L); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mont); m.receiveShadow = false; PORT.add(m);
}
function habiller(o, m = mat) {
  const g = o.geometry, te = g.attributes._teinte, n = te.count, c = new Float32Array(n * 3), r = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = te.getW(i), k = SORTE[w] || [.92, 0]; c[i * 3] = (te.getX(i) / 255) ** 2; c[i * 3 + 1] = (te.getY(i) / 255) ** 2; c[i * 3 + 2] = (te.getZ(i) / 255) ** 2; r[i * 3] = k[0]; r[i * 3 + 1] = k[1]; r[i * 3 + 2] = w; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.deleteAttribute('_teinte'); g.deleteAttribute('_piece'); o.material = m; o.castShadow = o.receiveShadow = true; return o;
}

/* ---- les arbres : photographiés sous tous les angles depuis les plantes du labo ; places et espèces supposées ---- */
const FO = [];
async function arbres() {
  const P = window.KwFX_PLANTES_LOIN; if (!P) return; const L = { manguier: [[-31, 21, 8.5], [-41, 27, 9]], letchi: [[-24.5, 24, 5]], cocotier: [[-14, 32.5, 12], [-19, 29.5, 13.5], [-36, 16.5, 11]], filao: [] }, F_ = ['manguier', 'letchi', 'manguier', 'cocotier', 'filao'];
  for (let i = 0; i < 420; i++) { const x = -330 + 640 * ((i * .618034) % 1), y = -300 + 345 * ((i * .7548777) % 1), d = aVoie(x, y); if (y > cote(x) - 18 || Math.abs(d) < 13 || (x > -48 && x < 0 && mSud(x, y) > -6) || (x > -2 && x < 28) || Math.hypot(x, y) < 34) continue; L[F_[i % 5]].push([x, y, 6 + 7 * ((i * .5698) % 1)]); }
  for (const [id, l] of Object.entries(L)) try { const c = await P.charger({ THREE, renderer: R, url: '../commun/arbres-loin/' + id }); FO.push(P.foret({ THREE, scene, cliche: c, places: l.map(([x, y, h], i) => [x, haut(x, y) - .1, -y, h * .56 / c.rayon, i * OR]) })); } catch (e) { console.warn('arbres', id, e); }
}
/* ---- les murs trouvés : ce que la fouille a vraiment vu, en couleur sur le sol ---- */
const FOUILLE = new THREE.Group(), BATI = []; let trouve = false; FOUILLE.visible = false; scene.add(FOUILLE);
{
  const S = (s, v) => [-Math.cos(E15) * s - Math.sin(E15) * v, -Math.sin(E15) * s + Math.cos(E15) * v], ROUGE = 0xc22a1e, JAUNE = 0xd9a514, BLEU = 0x2f52b8, ORANGE = 0xd26a1c, PIER = 0x8c8478;
  const m = (a, b, e, c, h = .55) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = new THREE.Mesh(new THREE.BoxGeometry(l, h, e), new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); o.position.set((a[0] + b[0]) / 2, h / 2, -(a[1] + b[1]) / 2); o.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0]); o.castShadow = o.receiveShadow = true; FOUILLE.add(o); };
  m([.4, .1], [.4, 26], .8, ROUGE); m([.4, 25.6], [3.4, 25.6], .8, ROUGE); m([.1, .4], [3.9, 1.5], .8, ROUGE); m([.4, 26], [.4, 38.7], .8, JAUNE);
  m([-2.25, 3.7], [-2.25, 14.35], .5, BLEU); for (const y of [3.95, 7.15, 10.9, 14.1]) m([-2.5, y], [0, y], .5, BLEU); m([-2.4, 22.5], [-2.4, 24.5], .35, BLEU);
  const U = (u, v) => S(36 - u, .86 + v); m(U(0, -.42), U(10.4, -.42), .85, 0xb0392f); m(U(-.32, 0), U(-.32, 9.5), .6, JAUNE); m(U(.1, 1.8), U(10.3, 1.8), 3.55, 0x4a90c2, .14); m(U(.1, 4.7), U(3.5, 4.7), 2.3, 0x4a90c2, .14); for (const [a, b] of [[[5.7, 6.7], [9.1, 6.7]], [[8.9, 6.6], [8.9, 9.3]], [[5.7, 9.1], [9.1, 9.1]]]) m(U(...a), U(...b), .45, ORANGE); m(U(-2.0, 5.9), U(-1.0, 5.9), .8, PIER, .4); m(U(-1.6, 7.9), U(-.7, 7.9), .8, PIER, .4);
}
function fouille(o) { trouve = o; FOUILLE.visible = o; for (const b of BATI) b.visible = !o; if (EQ) for (const n of [...Object.values(EQ.os), EQ.SAC]) n.visible = !o; $('autre').textContent = o ? 'Revoir les bâtiments' : 'Les murs trouvés'; $('autre').setAttribute('aria-pressed', o); fiche(); }

/* ---- les points de vue et leurs fiches ---- */
const V = {
  portail: { o: [5.4, 2.3, 12.6], c: [-3.4, 2.9, -1.5], cp: [-1.2, 2.5, -1.5], ray: 26, t: 'La marine de Saint-Denis, vers 1882', r: 'Relevé : l’entrée est entre le bout de l’entrepôt et un bâtiment adossé au mur, sur la rue de l’Embarcadère. C’est la fouille de 2019 (Inrap) qui l’a montrée.', s: 'Supposé : les piliers, le portail, toutes les hauteurs et les couleurs.' },
  cour: { o: [-15.5, 3.6, -5.6], c: [-1.5, 2.7, -15.5], ray: 30, t: 'Le grand entrepôt', r: 'Relevé : 26 m sur 10 m, bâti entre 1808 et 1818, sur des fondations d’environ 80 cm. Vers 1859, il est rallongé vers la mer : la fouille en a vu 12,7 m de plus. Des tuiles faites dans l’île ont été retrouvées, tombées des toits.', s: 'Supposé : l’étage, les portes et les fenêtres. Ils sont dessinés d’après l’entrepôt Kervéguen de Saint-Pierre, encore debout.' },
  suivre: { suit: 1, ray: 20, t: 'Du train à l’entrepôt', r: 'Attesté : le sucre voyage en sacs de vacoa de 75 kg (Maillard, 1862). À Saint-Paul, des hommes portaient les marchandises sur la tête.', s: 'Supposé : ce trajet. Aucune source lue ne dit comment les sacs allaient de la gare au port, ni si cet entrepôt gardait encore du sucre en 1882.' },
  dedans: { o: [2.2, 1.75, -22.6], c: [4.4, 1.1, -14.2], ray: 18, t: 'Dans l’entrepôt', r: 'Relevé : la largeur entre les murs. À Saint-Pierre, l’entrepôt Kervéguen a des planchers et une charpente en bois de natte.', s: 'Supposé : les dalles, les poteaux, les poutres, la place et la hauteur des piles de sacs.' },
  train: { o: [-24.2, 2.2, 14.6], c: [-12.2, 1.9, 5.2], ray: 26, t: 'Le train passe dans la rue', r: 'Relevé : la fouille a trouvé une rue pavée de galets, un caniveau couvert de dalles le long du mur, puis des pierres cassées par-dessus, qui semblent être le ballast de 1882. La courbe de la voie vient d’une photo aérienne de l’IGN de 1950.', s: 'Supposé : l’arrêt du train à cet endroit. La machine et le wagon sont ceux de la photo de la gare de bois.' },
  royale: { o: [27.5, 3.2, -1.5], c: [9.5, 3.3, -16], ray: 34, t: 'Du côté de la rue Royale', r: 'Relevé : l’entrepôt fait le coin de la rue Royale, aujourd’hui avenue de la Victoire. Son bout sud est coupé en biais, au fil de la rue.', s: 'Supposé : toute cette façade. La fouille s’est arrêtée avant ce mur. Les maisons voisines ne sont pas dessinées.' },
  vases: { o: [-1.75, 1.75, -18.1], c: [-.98, .42, -20.3], ray: 12, t: 'Les grands vases', r: 'Relevé : l’appentis de 2,50 m contre le mur ouest, trois pièces en dur puis des poteaux et des murets. Là, de grands vases de Provence étaient à demi enterrés, larges d’à peu près 50 cm.', s: 'Supposé : leur nombre, leur hauteur et leur place exacte. On ne sait pas à quoi ils servaient ici.' },
  elle: { o: [-19.2, 5.4, -10.4], c: [-31.5, 1.0, -.9], ray: 26, t: 'Le bâtiment en L et le boucan', r: 'Relevé : un bâtiment pavé de 45 m² en forme de L, des écuries en 1912, un mur, deux fontaines, et une petite pièce de 9,5 m² ouverte à l’ouest, sans doute un boucan.', s: 'Supposé : les murs au-dessus du sol, les toits, et la distance entre ce coin et l’entrepôt.' },
  vol: { o: [-46, 40, 32], c: [-17, 0, -14], ray: 48, t: 'Le plan de la marine', r: 'Relevé : l’entrepôt et ses appentis, le bâtiment en L, le boucan, le mur sud et la rue, mesurés sur les plans de la fouille. Touchez « Les murs trouvés » pour ne voir que cela.', s: 'Supposé : les murs ouest et nord de l’enclos, le long bâtiment du mur sud, les arbres. Le corps de garde, plus à l’ouest, n’est pas dessiné.' }
};
const TROUVE = { t: 'Ce que la fouille a trouvé', r: 'Rouge : l’entrepôt de 1808 à 1818 et le mur de l’enclos. Jaune : la rallonge vers la mer et un mur de séparation. Bleu : les appentis. Bleu clair : le sol pavé du bâtiment en L. Orange : le boucan. Gris : les fontaines.', s: 'Supposé : la distance entre les deux groupes. Les plans publiés ne les montrent pas ensemble.' };
let vue = 'portail', glisse = null, EQ = null, temps = +Q.get('t') || 97; const v1 = new THREE.Vector3();
function fiche() { const v = trouve ? TROUVE : V[vue]; $('t').textContent = v.t; $('r').textContent = v.r; $('s').textContent = v.s; }
function suivi() { const p = K.porteur(3, temps), c = Math.cos(p.cap), s = Math.sin(p.cap), a = [p.x - 3.1 * c + 1.15 * s, p.y - 3.1 * s - 1.15 * c]; return { p, o: new THREE.Vector3(a[0], 2.25, -a[1]), c: new THREE.Vector3(p.x + 1.1 * c, 1.35, -(p.y + 1.1 * s)) }; }
function poseDe(k) { const v = V[k], a = cam.aspect; if (v.suit) { const s = suivi(); return { o: s.o, c: s.c, fov: a < 1 ? 66 : 52 }; } const o = new THREE.Vector3(...v.o), c = new THREE.Vector3(...(a < 1 && v.cp || v.c)), z = Math.max(1, Math.min(1.9, 1.25 / a)); return { o: o.sub(c).multiplyScalar(k === 'vol' ? z : k === 'dedans' ? 1 : 1 + (z - 1) * .22).add(c), c, fov: k === 'dedans' ? (a < 1 ? 72 : 60) : a < 1 ? 62 : 48 }; }
function poser(P) { cam.position.copy(P.o); C.target.copy(P.c); cam.fov = P.fov; cam.updateProjectionMatrix(); }
function voir(k, net = PAUSE) { vue = k; if (trouve && k !== 'vol') fouille(false); fiche(); const P = poseDe(k); document.querySelectorAll('#bas button').forEach(b => { const s = b.dataset.v === k; b.setAttribute('aria-pressed', s); if (s) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); C.enabled = !V[k].suit; if (net) { glisse = null; poser(P); C.update(); } else glisse = { a: { o: cam.position.clone(), c: C.target.clone(), fov: cam.fov }, b: P, t: 0 }; }
C.addEventListener('start', () => { glisse = null; });
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); poser(poseDe(vue)); C.update(); }
addEventListener('resize', taille);
const O_ = new THREE.Matrix4(), W_ = new THREE.Matrix4();
/* les piles qui dorment au fond de l'entrepôt */
const FOND = []; for (const [x0, y0, a, b, h] of [[6.0, 13.6, 3, 10, 5], [6.0, 24.6, 3, 9, 4], [2.1, 28.6, 2, 7, 5]]) for (let z = 0; z < h; z++) for (let i = 0; i < a; i++) for (let j = 0; j < b - (z > 2 ? 1 : 0); j++) FOND.push([x0 + .86 * i + .02 * ((j * 3 + z) % 3), y0 + .5 * j + (z > 2 ? .25 : 0), .04 + .255 * z, ((i * 5 + j * 3 + z) % 5 - 2) * .022]);
function hommes() {
  let n = 0; const S = EQ.SAC, pose = M => { if (n < S.instanceMatrix.count) S.setMatrixAt(n++, M); }, met = ([x, y, h, r]) => pose(O_.makeRotationY(r).setPosition(x, h, -y)); FOND.forEach(met); const pris = K.pris(temps), rg = K.ranges(temps), e = K.envol(temps); K.TAS.slice(0, K.C.sacs - pris).forEach(met); K.PLACES.slice(0, rg).forEach(met);
  for (let j = 0; j < K.C.porteurs; j++) { const p = K.porteur(j, temps), s = EQ.porteur(j, p, j); if (s) { O_.makeTranslation(s.x, s.y, s.z); pose(W_.multiplyMatrices(EQ.HM, O_)); } if (e && e.porteur === j && !s) { const a = v1.set(.01, 1.711, 0).applyMatrix4(EQ.HM), P = K.PLACES[e.n], q = K.lisse(0, 1, e.k); O_.makeRotationY(p.cap * (1 - q) + P[3] * q).setPosition(K.mix(a.x, P[0], q), K.mix(a.y, P[2], q * q) + .10 * Math.sin(Math.PI * q), K.mix(a.z, -P[1], q)); pose(O_); } }
  /* deux hommes qui surveillent, au portail et près de la machine */
  [[-.95, 1.55, 2.75, .6], [-10.4, -9.6, 1.1, 2.1]].forEach(([x, y, cap, d], i) => { const b = .5 + .5 * Math.sin(temps * .5 + d); EQ.HM.makeRotationY(cap).setPosition(x, 0, -y); EQ.homme(K.C.porteurs + i, EQ.HM, { H: EQ.V3(0, .885, 0), pen: .02 + .02 * b, lac: .08 * Math.sin(temps * .23 + d), tl: .5 * Math.sin(temps * .31 + d), tete: .04 * b, mains: i ? [EQ.V3(-.12, .92, -.20), EQ.V3(-.12, .92, .16)] : [EQ.V3(.27, 1.12, -.08), EQ.V3(.25, 1.18, .12)], pieds: [EQ.V3(-.03, .05, -.12), EQ.V3(.10, .05, .13)], coiffe: false }); });
  S.count = n; EQ.maj();
}
function dessiner(dt = .016) {
  temps += dt; EAU.uT.value = temps % 3600; if (EQ && !trouve) hommes();
  if (V[vue].suit && !trouve) { const P = suivi(), k = glisse ? 0 : PAUSE ? 1 : 1 - Math.exp(-dt * 2.6); if (glisse) glisse.b = { ...P, fov: glisse.b.fov }; else { cam.position.lerp(P.o, k); C.target.lerp(P.c, k); } }
  if (glisse) { glisse.t = Math.min(1, glisse.t + dt / 2.0); const k = glisse.t * glisse.t * (3 - 2 * glisse.t), { a, b } = glisse; poser({ o: a.o.clone().lerp(b.o, k), c: a.c.clone().lerp(b.c, k), fov: a.fov + (b.fov - a.fov) * k }); if (glisse.t === 1) glisse = null; }
  C.update(); { const y = haut(cam.position.x, -cam.position.z) + .5; if (cam.position.y < y) cam.position.y = y; } for (const f of FO) f.maj(dt, cam, { soleil: S_, vent: 2 }); if (chaine) { chaine.cadrer(C.target, V[vue].ray || 40); chaine.maj(dt); chaine.rendre(); } else R.render(scene, cam);
}
const L = new GLTFLoader(), pres = o => { o.traverse(m => { if (m.isMesh) m.frustumCulled = true; }); return o; };
Promise.all(['marine', 'equipage', 'loco1882', 'rade'].map(f => L.loadAsync('modeles/' + f + '.glb'))).then(async ([G, Q_, LO, RA]) => {
  poserSol(); for (const o of [...G.scene.children]) if (!/-table$/.test(o.name)) { scene.add(habiller(o)); if (/entrepot|appentis|enclos/.test(o.name)) BATI.push(o); }
  const lo = new THREE.Group(); for (const o of [...LO.scene.children]) if (!/-table$/.test(o.name)) lo.add(habiller(o)); { const a = [-17.9, 0], i = VOIE.findIndex(p => p[0] < a[0]), [x0, y0] = VOIE[i - 1], [x1, y1] = VOIE[i], t = (a[0] - x0) / (x1 - x0); lo.position.set(a[0], .16, -(y0 + (y1 - y0) * t)); lo.rotation.y = Math.atan2(y0 - y1, x0 - x1); } scene.add(pres(lo)); for (const [x, y] of [[4, 9], [4.5, 18], [4.5, 30]]) { const l = new THREE.PointLight(0xffe2bc, 9, 13, 1.6); l.position.set(x, 1.9, -y); scene.add(l); }   /* la lumière renvoyée par les portes */
  { const B = {}; for (const o of [...RA.scene.children]) if (!/-table$/.test(o.name)) B[o.name] = habiller(o); for (const [n, x, y, a] of [['vapeur', 212, 600, 178], ['trois-mats', 77, 760, 4], ['goelette', 27, 568, 176], ['goelette', 40, 1010, 8], ['trois-mats', 186, 1810, 184], ['trois-mats', 345, 1240, 170], ['trois-mats', 455, 1420, 12]]) if (B[n]) { const p = new THREE.Group(); p.add(B[n].clone()); p.position.set(x, 0, -y); p.rotation.y = a * Math.PI / 180; PORT.add(p); } }
  EQ = creerEquipage({ THREE, scene, gltf: Q_, matiere: mat, SORTE, sol: () => 0, seul: { hommes: K.C.porteurs + 2, sacs: FOND.length + 90 } });
  await montagne(); await arbres(); voir(V[Q.get('vue')] ? Q.get('vue') : 'portail', true); taille(); if (Q.get('fouille') === '1') { voir('vol', true); fouille(true); }
  document.querySelectorAll('#bas button').forEach(b => b.onclick = () => voir(b.dataset.v)); $('autre').onclick = () => { const o = !trouve; if (o) voir('vol'); fouille(o); }; $('plus').onclick = () => { const o = $('d').hidden; $('d').hidden = !o; $('plus').setAttribute('aria-expanded', o); $('plus').textContent = o ? 'Fermer' : 'Relevé ou supposé ?'; }; $('att').hidden = true;
  window.KwMarineLabo = { heure(t) { if (t !== undefined) temps = t; return temps; }, voir, fouille, dessiner, cam, C, scene, chaine, R, FOND, pret: true }; if (PAUSE) { dessiner(); return; } let t0 = performance.now(); R.setAnimationLoop(t => { const d = Math.min(.1, (t - t0) / 1000); t0 = t; dessiner(d); });
}).catch(e => { $('att').textContent = 'Le chargement a échoué : ' + (e.message || e); console.error(e); });
