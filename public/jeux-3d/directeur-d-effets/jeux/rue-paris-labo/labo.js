/* Labo « Rue de Paris » : essai de qualité graphique avant Papang. Outil, pas un jeu : ni score, ni minuteur, ni voix.
   Repère : x = le long de la rue vers la montagne, z = vers l'ouest, y = haut, mètres. La rue monte de 9 mm par mètre. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { poseur, affiche, plaqueRue } from '../voirie-labo/objets/poser.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { conduite } from './conduite.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', PENTE = .0092, borne = (n, a, b) => Math.max(a, Math.min(b, n));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .12, 16000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const petit = Math.min(screen.width, screen.height) < 600;

/* ---- le vrai soleil de Saint-Denis un 26 décembre, tourné dans le repère de la rue (azimut 161,6° vers la montagne) ---- */
function soleil(h) { const r = Math.PI / 180, la = -20.88 * r, de = -23.37 * r, H = (h - 12.31) * 15 * r, se = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), el = Math.asin(se), n = borne((Math.sin(de) - Math.sin(la) * se) / (Math.cos(la) * Math.cos(el)), -1, 1), az = Math.sin(H) > 0 ? 2 * Math.PI - Math.acos(n) : Math.acos(n), a = az - 161.6 * r; return [Math.cos(a) * Math.cos(el), se, Math.sin(a) * Math.cos(el)]; }
const chaine = window.KwFX_CHAINE ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 18.05, soleil: { direction: soleil(18.05) }, exposition: .385, environnementForce: .36, sol: false, nuages: .55, rayon: 34, brume: [90, 6500], image: { ouverture: 0, flou: 0, mouvement: 0, reflets: false } }) : null;
if (!chaine) { scene.background = new THREE.Color(0xf0c79a); const s = new THREE.DirectionalLight(0xffc78a, 3); s.position.set(20, 30, 100); scene.add(new THREE.HemisphereLight(0xdfe6f2, 0x6b5c48, 1.5), s); }

/* ---- matières : une couleur peinte dans Blender, un grain photographié (CC0), et l'usure du temps calculée au pixel ---- */
const TL = new THREE.TextureLoader(), T = {};
for (const n of ['enduit', 'enrobe', 'beton', 'desactive', 'dalles', 'herbe']) for (const k of n === 'herbe' ? ['c'] : ['c', 'n']) { const t = TL.load('mat/' + n + '-' + k + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'c') t.colorSpace = THREE.SRGBColorSpace; T[n + k] = t; }
const MOY = { enduit: .52, enrobe: .085, beton: .34, desactive: .27, dalles: .13, herbe: .10 };
const CL = { /* grain, taille m, force du relief, rugosité, métal, usure, part du grain */
  EN: ['enduit', 2, .55, .93, 0, 1, .75], PL: ['beton', 1.3, .20, .72, 0, .45, .35], TO: ['beton', 2.6, .22, .42, .55, .55, .5], PI: ['desactive', .8, 1.0, .96, 0, .6, .9], FE: ['beton', .7, .15, .48, .35, .25, .3], SO: ['desactive', 1.1, .6, .97, 0, .2, .8], TR: ['desactive', .5, .9, .95, 0, 0, .8], FN: ['beton', .5, .2, .55, 0, 0, .3], LA: ['beton', 1, 0, .3, 0, 0, 0] };
const BR = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return br(p)*.5+br(p*2.03+7.)*.3+br(p*4.1+3.)*.2;}`;
function habiller(m) {
  const nom = m.name, c = nom.slice(0, 2), q = new THREE.MeshStandardMaterial({ color: m.color, side: THREE.DoubleSide, name: nom });
  if (c === 'VE') { q.color.set(0x0d1216); q.roughness = .06; q.metalness = 0; q.envMapIntensity = 1.6; q.onBeforeCompile = s => monde(s, `{vec2 p=wP.xz*wN.zx+wP.xz*0.;float u=abs(wN.x)>.5?wP.z:wP.x;float r=step(.82,fract(u*.83))*.05+.035*br(vec2(u*3.,wP.y*.4));diffuseColor.rgb+=vec3(.9,.78,.6)*r;}`); return q; }
  if (c === 'FV' || c === 'FS') { q.roughness = .62; q.onBeforeCompile = s => { s.uniforms.t = US.t; s.uniforms.uJ = US.jour; monde(s, 'float n0=br(wP.xz*3.+wP.y*2.);diffuseColor.rgb*=mix(.75,1.2,n0);', 0, 1); s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float r=max(0.,length(position.xz-vec2(.55,0.))-.3),f=instanceMatrix[3].x;transformed.y+=sin(t*1.7+f+atan(position.z,position.x)*3.)*.035*r+sin(t*5.3+position.x*2.1+position.z*1.7)*.012*r;transformed.x+=sin(t*.9+f)*.05*r;}'); s.fragmentShader = 'uniform float uJ;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,1.25,.5)*.42*uJ;'); }; q.customProgramCacheKey = () => 'palme'; return q; }
  let [g, t, rel, ru, me, us, part] = CL[c] || CL.EN, plus = '';
  if (nom === 'SO_ENR') { [g, t, rel, ru, us, part] = ['enrobe', 2.3, .8, .90, 0, .9]; plus = `
    float v=wP.z-(-.5),roue=exp(-pow((abs(abs(v)-2.35)-.78)/.30,2.));float gr=fb(wP.xz*.33),pt=smoothstep(.60,.64,br(wP.xz*vec2(.09,.23)+4.));
    diffuseColor.rgb*=vec3(3.3,3.0,2.65)*mix(.88,1.14,gr)*(1.+.12*roue)*(1.-.17*pt)*(1.-.22*exp(-pow((abs(v)-2.35)/.35,2.))*fb(wP.xz*vec2(.25,2.)));
    float cr=abs(fb(wP.xz*.55+9.)-.5);diffuseColor.rgb*=1.-.30*(1.-smoothstep(.0,.003,cr))*smoothstep(.62,.72,br(wP.xz*.13+3.));
    kR=mix(.92,.70,roue*.6+.4*pt);`; }
  else if (nom === 'SO_TRO') { [g, t, rel, ru, us, part] = ['dalles', 2, 1.1, .88, 0, 1]; q.color.set(0x8f8370); plus = 'float gr=fb(wP.xz*.5);diffuseColor.rgb*=mix(.84,1.12,gr);float bo=smoothstep(.55,.0,min(abs(wP.z+7.72),abs(wP.z-6.8)));diffuseColor.rgb*=1.-.42*bo*(.5+.5*br(wP.xz*3.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.032,.028),.45*smoothstep(.86,.90,br(wP.xz*9.3))*step(.6,br(wP.xz*1.7)));'; }
  else if (nom === 'SO_BLA' || nom === 'SO_JAU') { [g, t, rel, ru, us, part] = ['enrobe', 2.3, .7, .75, 0, .35]; plus = 'float w=fb(wP.xz*5.)*.6+br(wP.xz*31.)*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075),smoothstep(.52,.70,w)*.8)*.86;'; }
  else if (nom === 'SO_HER' || nom.endsWith('_HER')) { [g, t, rel, ru, us, part] = ['herbe', 1.6, 0, .98, 0, 1]; plus = 'float gr=fb(wP.xz*.22);diffuseColor.rgb*=mix(vec3(.72,.80,.6),vec3(1.28,1.12,.8),gr);'; }
  else if (nom === 'SO_PAV') { [g, t, rel, ru, us, part] = ['dalles', 1.4, 1, .9, 0, 1]; q.color.multiplyScalar(1.3); }
  q.roughness = ru; q.metalness = me;
  q.onBeforeCompile = s => {
    s.uniforms.gC = { value: T[g + 'c'] }; s.uniforms.gN = { value: T[g + 'n'] || T.betonn };
    monde(s, `
  vec3 aN=abs(wN);vec2 uv=aN.y>.65?wP.xz:(aN.x>aN.z?vec2(wP.z,wP.y):vec2(wP.x,wP.y));vec3 gr0=texture2D(gC,uv/${t.toFixed(2)}).rgb;
  ${us || part < 1 ? `gr0=mix(gr0,texture2D(gC,uv.yx/${(t * 3.7).toFixed(2)}).rgb,.4);` : ''}
  diffuseColor.rgb*=mix(vec3(1.),gr0/${MOY[g].toFixed(3)},${part.toFixed(2)});float kR=${ru.toFixed(2)};
  ${us ? `{float hs=wP.y-${PENTE}*wP.x,ve=1.-smoothstep(.3,.7,aN.y),n1=fb(uv*1.3),n2=fb(vec2(uv.x*5.5,uv.y*.42)),n3=br(uv*23.);
    float bas=smoothstep(.75+.5*n1,0.,hs)*ve*(.45+.55*n1),cou=smoothstep(.56,.80,n2)*ve*smoothstep(.3,.75,fb(uv*.37+2.)),haut=(1.-ve)*step(0.,wN.y)*smoothstep(.38,.75,n1);
    float k=${us.toFixed(2)};vec3 sale=${c === 'TO' ? 'vec3(.42,.27,.18)' : 'vec3(.33,.30,.25)'};diffuseColor.rgb*=mix(vec3(1.),sale,clamp((bas*.75+cou*.36+haut*.70)*k,0.,.85));diffuseColor.rgb*=1.-k*.10*n3*n1;diffuseColor.rgb*=mix(1.,.93+.14*fb(uv*.6+5.),k);}` : ''}
  ${plus}`, g === 'herbe' ? 0 : rel, t);
  };
  q.customProgramCacheKey = () => 'rp' + nom.slice(0, 2) + (c === 'SO' ? nom : '') + g; return q;
}
function monde(s, corps, rel, t) {
  s.vertexShader = 'varying vec3 wP,wN;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_INSTANCING\nwP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;wN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);\n#else\nwP=(modelMatrix*vec4(transformed,1.)).xyz;wN=normalize(mat3(modelMatrix)*objectNormal);\n#endif\n');
  s.fragmentShader = `varying vec3 wP,wN;uniform sampler2D gC,gN;\n${BR}\n` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (corps.includes('kR=') ? corps : 'float kR=roughness;' + corps))
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{float bas_=wN.y*(gl_FrontFacing?1.:-1.),oc=mix(.30,1.,smoothstep(-.75,.15,bas_))*mix(.62,1.,smoothstep(-.1,1.7,wP.y-.0092*wP.x+step(.7,bas_)*1.2));reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc*oc;}')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;')
    .replace('#include <normal_fragment_maps>', rel ? `{vec3 a_=abs(wN);vec2 u_=a_.y>.65?wP.xz:(a_.x>a_.z?vec2(wP.z,wP.y):vec2(wP.x,wP.y));vec3 n_=texture2D(gN,u_/${t.toFixed(2)}).xyz*2.-1.;float l_=${rel.toFixed(2)}*(1.-smoothstep(14.,45.,distance(wP,cameraPosition)));
vec3 d_=a_.y>.65?vec3(n_.x,0.,-n_.y):(a_.x>a_.z?vec3(0.,n_.y,n_.x):vec3(n_.x,n_.y,0.));normal=normalize(normal+mat3(viewMatrix)*d_*l_);}` : '');
}
const MATS = new Map();
function vetir(o) { o.traverse(q => { if (!q.isMesh) return; const f = m => { let k = MATS.get(m.name); if (!k) MATS.set(m.name, k = habiller(m)); return k; }; q.material = Array.isArray(q.material) ? q.material.map(f) : f(q.material); q.castShadow = !/^SO_/.test(q.material.name || ''); q.receiveShadow = true; }); }

/* ---- lieux ---- */
const O = [-7.75500, -26.93440], Dv = [.3153, .949], loc = (x, z) => { const a = (x - O[0]) * 1000, b = (z - O[1]) * 1000; return [a * Dv[0] + b * Dv[1], -a * Dv[1] + b * Dv[0]]; }, cap = r => Math.atan2(Math.cos(r) * Dv[1] + Math.sin(r) * Dv[0], Math.cos(r) * Dv[0] - Math.sin(r) * Dv[1]), Y0 = 38.265;
const VILLAS = { 'boisvilliers': [-7.74626, -26.96224, -1.277, 38.176], 'musee-dierx': [-7.76328, -26.89504, 1.8675, 39.25], 'maison-kalidas': [-7.76065, -26.9977, -1.2796, 37.92], 'villa-timol': [-7.74581, -26.83402, 1.7359, 39.7], 'villa-general-loin': [-7.69734, -26.81962, -1.2758, 39.13], 'villa-repiquet-loin': [-7.81111, -27.15778, -1.2636, 35.48] };
const LAMPES = [[-7.79526, -27.03912, -1.255], [-7.77788, -27.0229, -1.255], [-7.78857, -27.01926, -1.255], [-7.77161, -27.00344, -1.255], [-7.78215, -26.99969, -1.255], [-7.76566, -26.98537, -1.255], [-7.77736, -26.97831, -1.255], [-7.75888, -26.96255, -1.248], [-7.76828, -26.9578, -1.248], [-7.752, -26.94326, -1.248], [-7.7622, -26.93953, -1.248], [-7.74452, -26.92181, -1.248], [-7.75502, -26.91816, -1.248], [-7.73779, -26.90065, -1.248], [-7.7478, -26.89625, -1.248], [-7.73161, -26.88161, -1.248], [-7.74126, -26.87531, -1.25], [-7.73618, -26.86165, -1.297], [-7.7168, -26.83446, -1.278], [-7.73105, -26.84439, -1.297], [-7.71227, -26.82062, -1.24], [-7.72684, -26.8303, -1.272]];
const M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), AY = new THREE.Vector3(0, 1, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function semer(src, L) { /* L : [x, z, échelle, rotation, y] */ src.updateMatrixWorld(true); src.traverse(o => { if (!o.isMesh) return; const I = new THREE.InstancedMesh(o.geometry, o.material, L.length); L.forEach(([x, z, k, r, y], i) => I.setMatrixAt(i, M4.compose(v3(x, y == null ? PENTE * x : y, z), q4.setFromAxisAngle(AY, r), v3(k, k, k)).multiply(o.matrixWorld))); I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); scene.add(I); }); }

/* ---- la flore du labo Véhicules et de la réserve : troncs et feuilles modelés dans Blender ---- */
const US = { t: { value: 0 }, jour: { value: 1 } };
async function flore() {
  const L = new GLTFLoader(), [g, f] = await Promise.all([L.loadAsync('../vehicules-labo/piste/plantes.glb'), TL.loadAsync('../vehicules-labo/piste/plantes-feuilles.webp')]); f.flipY = false; f.anisotropy = 4; g.scene.updateMatrixWorld(true);
  const feuille = plein => { const m = new THREE.MeshLambertMaterial({ map: f, side: THREE.DoubleSide, alphaTest: .42 }); m.customProgramCacheKey = () => 'feuille' + plein;
  m.onBeforeCompile = s => { s.uniforms.t = US.t; s.uniforms.uJ = US.jour; s.vertexShader = 'attribute vec4 aC;varying vec4 vC;uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;{float h=position.y;vec3 i=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=(sin(t*.9+i.x*.4)*.012+aC.a*sin(t*3.1+position.x*.24+position.z*.19)*.02)*h;transformed.z+=cos(t*.75+i.x)*h*.008;}'); s.fragmentShader = 'varying vec4 vC;uniform float uJ;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);vec2 q=fwidth(vMapUv)*2048.;diffuseColor.a=clamp(tx.a*(1.+' + plein + '*max(0.,log2(max(q.x,q.y)))),0.,1.);diffuseColor.rgb=diffuse*tx.rgb*tx.rgb*1.6*vC.rgb*vC.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.05,.45)*(.10+.30*vC.a)*uJ;'); }; return m; }, m = feuille('.28');
  const COC = [[22.8, -9.7, .84, .4], [27.2, -9.4, .92, 2.6], [-15.5, -10.5, 1.0, 1], [-18.5, -12.8, 1.25, 4], [-27, -10.6, .95, 2], [-32, -12.6, 1.3, 5], [-38, -14.5, 1.2, 3], [47, 13, .9, 1], [64, 30, 1.2, 2], [104, -15, 1.1, 1], [-22, 12.5, 1.15, 2]];
  semer(await L.loadAsync('modeles/cocotier.glb').then(q => (vetir(q.scene), q.scene)), petit ? COC.filter(a => a[0] < 50) : COC);
  const prof = new THREE.MeshDepthMaterial({ map: f, alphaTest: .42, side: THREE.DoubleSide }), P = { /* reconnus sur les photos, place approchée */
        manguier: [[10.5, -15.5, 1.15, 0], [14.6, -13.4, .95, 2.2], [-1.5, 11.6, 1.05, 1], [4.5, 12.2, 1.2, 4], [9.5, 14.5, 1.3, 2], [13.5, 11.8, 1.05, 5], [33.6, -14.6, .72, 3], [62, 38, 1.3, 1], [93, 10, 1.25, 2], [104, 9.5, 1.2, 5], [-25, 14, 1.15, 3], [-29.5, 11.2, 1, 5], [97, -11.5, 1.25, 1], [112, -11, 1.3, 3], [53, -30, 1.4, 1]],
    flamboyant: [[-6.4, 10.8, .92, 1.2], [-22, 27, 1, 2], [90, -12.5, .95, 4]], badamier: [[52, 15.5, .72, 2], [57, 24, .7, 1], [120, 11, .9, 2], [-60, 16, .8, 1]], letchi: [[41.2, -8.8, .52, 1], [43.6, -8.9, .56, 3], [46.2, -8.8, .5, 5], [48.8, -8.9, .55, 2], [1.5, 17, 1.4, 2], [16.5, 20, 1.5, 1], [57.5, -12, .75, 2]],
    bougainvillier: [[-60, -9, .8, 1]], bananier: [[-20.5, -9.2, .8, 1], [18.2, -10.4, .7, 3]] };
  if (petit) for (const k in P) P[k] = P[k].filter(a => Math.abs(a[0]) < 62);
  g.scene.traverse(o => { if (!o.isMesh || !P[o.name]) return; const a = o.geometry.attributes, G = new THREE.BufferGeometry(), k0 = o.matrixWorld.getMaxScaleOnAxis(); G.setAttribute('position', a.position); G.setAttribute('normal', a.normal); G.setAttribute('uv', a.uv); G.setAttribute('aC', a.color); G.setIndex(o.geometry.index); const I = new THREE.InstancedMesh(G, m, P[o.name].length); P[o.name].forEach(([x, z, k, r], i) => { const e = k * k0; I.setMatrixAt(i, M4.compose(v3(x, PENTE * x - .05, z), q4.setFromAxisAngle(AY, r), v3(e, e * .95, e))); }); I.customDepthMaterial = prof; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scene.add(I); });
}

/* ---- la montagne : le vrai relief de l'IGN, couleurs calculées selon la pente et l'altitude ; les maisons des pentes sont imaginées ---- */
async function montagnes() {
  const H = new Int16Array(await fetch('modeles/montagnes.bin').then(r => r.arrayBuffer())), N = 161, G = new THREE.PlaneGeometry(1, 1, N - 1, N - 1), p = G.attributes.position, s = i => -3000 + 75 * i, t = j => -6000 + 75 * j, haut = (i, j) => { const x = s(i), z = t(j), d = Math.max(Math.abs(x), Math.abs(z)); return H[i * N + j] / 8 - 7 - 9 * (1 - borne((d - 150) / 200, 0, 1)); };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) p.setXYZ(i * N + j, s(i), haut(i, j), t(j)); const id = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j; id.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); } G.setIndex(id); G.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }); m.onBeforeCompile = q => monde(q, `float a=wP.y,p_=1.-abs(wN.y),n1=fb(wP.xz*.004),n2=fb(wP.xz*.021),n3=fb(wP.xz*.09);vec3 fo=mix(vec3(.028,.058,.018),vec3(.075,.115,.032),n2*.7+n3*.5),pr=vec3(.15,.17,.065),ro=vec3(.13,.095,.065);vec3 c=mix(fo,pr,smoothstep(.52,.70,n1)*(1.-smoothstep(350.,700.,a)));c=mix(c,ro,smoothstep(.45,.75,p_)*.5);diffuseColor.rgb=c;`, 0, 1); m.customProgramCacheKey = () => 'mont';
  const M = new THREE.Mesh(G, m); scene.add(M);
  const n = petit ? 1200 : 2600, I = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .9 }), n), c = new THREE.Color(), PH = .6180339887; let k = 0, e = 0;
  while (k < n && e < 60000) { e++; const x = 450 + 4200 * ((e * PH) % 1), z = -3200 + 6400 * ((e * .7548777) % 1), i = (x + 3000) / 75, j = (z + 6000) / 75, a = haut(i | 0, j | 0), b = haut((i | 0) + 1, j | 0), d = haut(i | 0, (j | 0) + 1), y = a + (b - a) * (i % 1) + (d - a) * (j % 1); if (a > 520 || Math.hypot(b - a, d - a) > 26) continue; const l = 9 + 9 * ((e * .417) % 1); I.setMatrixAt(k, M4.compose(v3(x, y + 1.5, z), q4.setFromAxisAngle(AY, e), v3(l, 6 + 5 * ((e * .29) % 1), l * .75))); I.setColorAt(k++, c.set([0xe9e2d5, 0xd8cdbb, 0xb9553a, 0xcfd3d4, 0xe6d3a8, 0xf2efe8][e % 6]).multiplyScalar(.8)); } I.count = k; I.computeBoundingSphere(); scene.add(I);
}

/* ---- les voitures du labo Véhicules, une dans chaque sens (imaginées) ---- */
let P = null; const AUTOS = [];
async function voitures() {
  const K = window.KwFX_VEHICULES; if (!K) return; const modeles = await K.charger({ THREE, GLTFLoader, base: '../vehicules-labo/modeles/', ids: ['citadine', 'compacte', 'suv', 'moto-roadster', 'moto-trail'] }); P = K.creer({ THREE, scene, modeles });
  for (const [id, x, z, c, s, v] of [['citadine', 34, -2.35, 'zoizo', -1, 7], ['suv', 88, -2.35, 'large', -1, 7.5], ['compacte', -58, 2.1, 'letchi', 1, 7]]) { const a = P.ajouter(id, { x, z, cap: s > 0 ? Math.PI / 2 : -Math.PI / 2, couleur: c }); Object.assign(a, { s, vit: v }); AUTOS.push(a); }
}
function rouleVoitures(dt) { for (const a of AUTOS) { const d = cam.position.x - a.x, gene = d * a.s > 0 && d * a.s < 9 && Math.abs(cam.position.z - a.z) < 2.2; a.va = (a.va == null ? a.vit : a.va) + ((gene ? 0 : a.vit) - (a.va == null ? a.vit : a.va)) * Math.min(1, dt * 2.5); a.x += a.s * a.va * dt; a.tours = (a.tours || 0) + a.va * dt / .31; if (a.x > 125) a.x = -92; if (a.x < -92) a.x = 125; a.y = PENTE * a.x - .06; } if (P) P.maj(dt, cam); }

/* ---- la caméra : on regarde en glissant le doigt, on marche sur le trottoir ou on roule ---- */
const LIEUX = [[-16, -.6, .02, .06, 'Vers la montagne'], [15.5, 3.6, -.82, .07, 'La kaz grise et son portail'], [-9.6, 1.2, 1.28, .10, 'La villa Mas'], [-13, 4.4, -.62, .12, 'La maison blanche à balcon'], [45, 1.0, -.30, .10, 'La maison d’angle'], [47.5, -3.4, 2.32, .06, 'Le musée Léon-Dierx']];
let lx = 0, ly = 0, mode = '', vit = 0, lieu = 0, haut = 1.65;
function aller(i) { lieu = (i + LIEUX.length) % LIEUX.length; const l = LIEUX[lieu]; cam.position.set(l[0], 0, l[1]); lx = l[2]; ly = l[3]; haut = 1.65; $('etat').textContent = l[4]; vise(); }
function vise() { cam.position.y = PENTE * cam.position.x + haut; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(lx) * Math.cos(ly), cam.position.y + Math.sin(ly), cam.position.z + Math.sin(lx) * Math.cos(ly)); }
function modeDe(m) { mode = mode === m ? '' : m; avant(false); for (const k of ['marcher', 'rouler']) $(k).setAttribute('aria-pressed', String(mode === k)); if (mode === 'rouler') { if (cam.position.x > 50) { cam.position.x = -84; } lx = 0; ly = .02; } }
{ let q = null; const el = R.domElement; el.addEventListener('pointerdown', e => { if (C && C.S.actif) return; q = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); avant(false); }); el.addEventListener('pointermove', e => { if (!q) return; const k = 1.9 / Math.max(500, innerHeight); lx -= (e.clientX - q[0]) * k; ly = borne(ly + (e.clientY - q[1]) * k, -.9, 1.1); q = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { q = null; }); }
function bouge(dt) {
  const but = mode === 'rouler' ? 8.5 : mode === 'marcher' ? 1.5 : 0; vit += (but - vit) * Math.min(1, dt * 2); haut += ((mode === 'rouler' ? 1.05 : 1.65) - haut) * Math.min(1, dt * 3);
  if (vit > .01) { if (mode === 'rouler') { cam.position.x += vit * dt; cam.position.z += (2.1 - cam.position.z) * Math.min(1, dt); if (cam.position.x > 112) { cam.position.x = -84; } } else { cam.position.x = borne(cam.position.x + Math.cos(lx) * vit * dt, -88, 118); cam.position.z = borne(cam.position.z + Math.sin(lx) * vit * dt, -7.0, 6.1); } } vise();
}
function avant(o) { const i = $('avant'); if (o && !i.src) i.src = 'avant.jpg'; i.hidden = !o; $('compare').setAttribute('aria-pressed', String(!!o)); $('compare').textContent = o ? 'Voir après' : 'Voir avant'; if (o) { if (mode) modeDe(mode); vit = 0; aller(0); i.hidden = false; $('compare').setAttribute('aria-pressed', 'true'); $('compare').textContent = 'Voir après'; $('etat').textContent = 'Papang aujourd’hui, au même endroit'; } else if (/^Papang/.test($('etat').textContent)) $('etat').textContent = LIEUX[lieu][4]; }

const VOUTE = new THREE.HemisphereLight(0xffd9b4, 0xb08a62, 1); scene.add(VOUTE);
function jour(h) { const s = soleil(h), bas = 1 - borne((s[1] - .10) / .45, 0, 1), ci = chaine && chaine.plateau && chaine.plateau.ciel; VOUTE.intensity = .5 + 1.15 * bas; if (ci) { const u = ci.material.uniforms; u.turbidity.value = 2.4 + 10 * bas; u.rayleigh.value = 1.35 + 2.1 * bas; u.mieCoefficient.value = .004 + .007 * bas; u.mieDirectionalG.value = .80; } if (chaine) chaine.regler({ heure: h, soleil: { direction: s } }); if (chaine && chaine.soleil) { const c = chaine.soleil; c.color.setRGB(1, .97 - .37 * bas, .92 - .66 * bas); c.intensity *= 1 + .55 * bas; } US.jour.value = borne(s[1] * 5, .15, 1); }
let C = null;
function image(dt) { US.t.value += dt; if (!C || !C.S.actif) bouge(dt); rouleVoitures(dt); if (C) { C.maj(dt); if (P && C.S.actif) P.maj(0, cam); } if (chaine) { chaine.cadrer(C && C.S.actif ? v3(C.S.x + 10, 2, 0) : v3(cam.position.x + Math.cos(lx) * 17, 2, cam.position.z + Math.sin(lx) * 6), 34); chaine.maj(dt); chaine.rendre(); } else R.render(scene, cam); }
function taille() { R.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 72 : 58; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(innerWidth, innerHeight); }
$('marcher').onclick = () => modeDe('marcher'); $('rouler').onclick = () => modeDe('rouler'); $('compare').onclick = () => avant($('avant').hidden); $('lieu').onclick = () => { avant(false); if (mode) modeDe(mode); vit = 0; aller(lieu + 1); };
$('conduire').onclick = () => { if (!C) return; const o = !C.S.actif; avant(false); if (mode) modeDe(mode); vit = 0; C.activer(o); $('conduire').setAttribute('aria-pressed', String(o)); $('conduire').textContent = o ? 'Quitter' : 'Conduire'; if (!o) aller(lieu); };
$('heure').oninput = e => jour(+e.target.value); $('bDetail').onclick = () => { const o = $('plus').hidden; $('plus').hidden = !o; $('bDetail').textContent = o ? 'Fermer' : 'Les sources'; $('bDetail').setAttribute('aria-expanded', String(o)); };
addEventListener('resize', taille);
/* les deux plaques de rue que montrent les photos Panoramax cb32cca0 (mur du musée) et 96500f9e (maison à balcon), etalab-2.0 : objet du labo « Rue péi », nom écrit ici, blason non repris */
async function plaques() {
  const O = poseur({ THREE, GLTFLoader, base: '../voirie-labo/objets/' });
  for (const [bas, x, z, r, y] of [['de PARIS', 56.35, 6.54, Math.PI, 1.07], ['Sainte MARIE', 70.19, -6.62, -Math.PI / 2, 3.46]]) { const g = await O('plaque-rue', [[x, z, r, y]]); affiche({ THREE, groupe: g, nom: 'plaque-rue', l: 720, h: 400, dessiner: plaqueRue('Rue', bas) }); scene.add(g); }
}
const E = window.KwRueParis = { cam, scene, R, chaine, pret: false, erreur: null, aller, jour, dessiner: (n = 2, dt = .03) => { for (let i = 0; i < n; i++) image(dt); }, etat: () => ({ triangles: R.info.render.triangles, appels: R.info.render.calls, profil: chaine && chaine.profil }) };
(async () => {
  try {
    const L = new GLTFLoader(), [r, v] = await Promise.all([L.loadAsync('modeles/rue.glb'), L.loadAsync('modeles/voisins.glb')]); vetir(r.scene); vetir(v.scene); scene.add(r.scene); v.scene.updateMatrixWorld(true);
    for (const o of [...v.scene.children]) { const p = VILLAS[o.name]; if (p) { const [x, z] = loc(p[0], p[1]); o.position.set(x, p[3] - Y0, z); o.quaternion.setFromAxisAngle(AY, cap(p[2])).multiply(new THREE.Quaternion()); scene.add(o); } else if (o.name === 'lampadaire-paris') semer(o, LAMPES.map(l => { const [x, z] = loc(l[0], l[1]); return [x, z < 0 ? Math.min(z, -5.75) : Math.max(z, 4.75), 1, cap(l[2])]; })); else if (o.name === 'palmier-colonne') semer(o, [[38.6, 9.6, .62, 0], [33.0, 10.2, .66, 2], [30.6, 13.5, .6, 4], [40.6, 13.8, .64, 1], [-24.6, -8.9, .42, 3]]); }
    await Promise.all([flore(), montagnes(), voitures(), Q.get('plaques') === '0' ? 0 : plaques()]); C = E.conduite = conduite({ scene, cam, R, parc: () => P, autres: AUTOS, vetir, matiere: n => { let m = MATS.get(n); if (!m) MATS.set(n, m = habiller({ name: n, color: new THREE.Color(n === 'SO_TRO' ? .44 : n === 'SO_HER' ? .07 : .3, n === 'SO_TRO' ? .41 : n === 'SO_HER' ? .12 : .3, n === 'SO_TRO' ? .37 : n === 'SO_HER' ? .04 : .3), roughness: .9 })); return m; }, cacher: o => AUTOS.forEach(a => a.visible = !o) }); taille(); jour(18.05); aller(+(Q.get('lieu') || 0)); $('att').hidden = true; E.pret = true;
    if (!PAUSE) { let a = performance.now(); const b = t => { const dt = Math.min(.1, (t - a) / 1000); a = t; if ($('avant').hidden) image(dt); requestAnimationFrame(b); }; requestAnimationFrame(b); }
  } catch (e) { E.erreur = String(e && e.stack || e); $('att').textContent = 'La rue n’a pas pu se charger. Vérifie la connexion, puis recharge la page.'; console.error(e); }
})();
