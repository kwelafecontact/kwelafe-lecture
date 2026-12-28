/* Labo « La gare de bois, vers 1880 » : premier décor de « L'île lontan ». Outil, pas un jeu : ni score, ni minuteur, ni voix.
   Modèles : outils/gare-blender/gare1882.py. L'appareil de Blondel est replacé par outils/gare-blender/photo1882.py : la vue « photo » reprend sa place exacte.
   Repère : x le long de la voie, z vers le photographe, mètres. ?pause=1 et KwGareBois.dessiner() pour les essais, ?vue=, ?chaine=0. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', OR = 2.399963;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 20000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.555; C.minDistance = 1.2; C.maxDistance = 70; C.enableDamping = !PAUSE;
const SOLEIL = [-.17, .66, .73];   /* lu sur les ombres de la photo : devant et haut, un peu à gauche */
const chaine = window.KwFX_CHAINE && Q.get('chaine') !== '0' ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 14, exposition: .29, adaptatif: !PAUSE, soleilForce: 11, vouteForce: .5, environnementForce: .16, sol: false, nuages: .25, rayon: 30, brume: [180, 1500], image: { bloom: .10, rayons: 0, ouverture: 0, flou: 0, mouvement: 0, reflets: false, taa: false } }) : null;
if (chaine) chaine.regler({ heure: 14, soleil: { direction: SOLEIL } });
if (chaine) { scene.add(new THREE.HemisphereLight(0xffe9c8, 0xc9a06a, 1.5)); }
else { scene.background = new THREE.Color(0xcfdbe0); const s = new THREE.DirectionalLight(0xfff2dc, 3); s.position.set(...SOLEIL).multiplyScalar(60); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 140 }); s.shadow.normalBias = .05; scene.add(new THREE.HemisphereLight(0xe4eef6, 0x8a7a5c, 1.4), s); }

const BRUIT = 'float h_(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}\n';
const POSE = '#include <begin_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nw_=(modelMatrix*q_).xyz;}';
/* ---- la matière : couleur du modèle, grain et usure ; éclat selon la sorte (numéro dans _TEINTE) ---- */
const SORTE = { 5: [.72, .25], 6: [.62, .15], 7: [.25, 0], 12: [.42, .85], 13: [.40, .30], 14: [.27, .95] };
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
mat.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 aR;varying vec3 vR,w_,o_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE + 'vR=aR;o_=mat3(modelMatrix)*normal;');
  s.fragmentShader = 'varying vec3 vR,w_,o_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float bois=step(2.5,vR.z)*step(vR.z,4.5),mur=step(.5,vR.z)*step(vR.z,1.5),fer=step(12.5,vR.z)*step(vR.z,13.5);vec3 a=abs(o_);float u=a.x>a.z?w_.z:w_.x;
float v=n_(vec2(u*46.,w_.y*1.7))*.6+n_(vec2(u*140.,w_.y*4.))*.4,g=n_(vec2(u,w_.y)*1.3)*.6+n_(vec2(u,w_.y)*5.1)*.4;
float pied=(1.-smoothstep(-.1,1.1,w_.y+.4*(g-.5)));
diffuseColor.rgb*=1.+bois*(a.y>.4?(n_(w_.xz*vec2(9.,3.))-.5)*.42+(n_(w_.xz*1.1)-.5)*.30:(v-.5)*.30+(g-.5)*.16);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.235,.165),(bois*(1.-step(.4,a.y))*.42+mur*.38)*pied);
diffuseColor.rgb*=1.+mur*((g-.5)*.16+(n_(vec2(u*3.,w_.y*.5))-.5)*.10);
{float so=step(7.5,vR.z)*step(vR.z,8.5);vec2 k=w_.xz;diffuseColor.rgb*=1.+so*((n_(k*.37)-.5)*.5+(n_(k*2.3)-.5)*.28+(n_(k*11.)-.5)*.30+(n_(k*34.)-.5)*.2);}diffuseColor.rgb*=1.+fer*((g-.5)*.5);diffuseColor.rgb+=fer*vec3(.045,.036,.026)*pied*.8;}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vR.y;');
};
function habiller(o) {
  const g = o.geometry, te = g.attributes._teinte, n = te.count, c = new Float32Array(n * 3), r = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = te.getW(i), k = SORTE[w] || [.92, 0]; c[i * 3] = (te.getX(i) / 255) ** 2; c[i * 3 + 1] = (te.getY(i) / 255) ** 2; c[i * 3 + 2] = (te.getZ(i) / 255) ** 2; r[i * 3] = k[0]; r[i * 3 + 1] = k[1]; r[i * 3 + 2] = w; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.deleteAttribute('_teinte'); g.deleteAttribute('_piece'); o.material = mat; o.castShadow = o.receiveShadow = true; return o;
}
/* ---- la terre battue, le lit de cailloux et l'herbe au loin ---- */
function sol() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', POSE); s.fragmentShader = 'varying vec3 w_;\n' + BRUIT + s.fragmentShader.replace('#include <color_fragment>', `vec2 p=w_.xz;float g=n_(p*.09)*.55+n_(p*.37)*.45,f=n_(p*2.3),q=n_(p*11.),r=n_(p*34.);
vec3 te=vec3(.50,.385,.255)*(.66+.42*g+.22*(f-.5)+.20*(q-.5)+.16*(r-.5));
float ga=smoothstep(.60,.78,n_(p*7.3)*.55+q*.45);te=mix(te,vec3(.40,.375,.34)*(.7+.6*r),ga*.6);
float b=min(abs(p.y),abs(p.y-4.05-.022*p.x)),li=1.-smoothstep(.9,2.1,b+1.1*(f-.5));te=mix(te,vec3(.40,.35,.285)*(.62+.7*q),li*.55);
te*=1.-.30*(1.-smoothstep(.0,.75,abs(p.y)))*smoothstep(-2.,0.,p.x)*(1.-smoothstep(5.,8.,p.x));
float l=length(p-vec2(8.,-4.));vec3 he=mix(vec3(.20,.20,.075),vec3(.33,.28,.13),g+.3*(q-.5))*(.75+.5*r);te=mix(te,he,smoothstep(26.,40.,l+14.*(g-.5)+5.*(f-.5))*.92);
te=mix(te,he*.9,smoothstep(.66,.80,n_(p*.8)*.5+f*.35+.15*g)*.45*smoothstep(1.2,3.,b));
diffuseColor.rgb=te;`); };
  const s = new THREE.Mesh(new THREE.CircleGeometry(420, 72).rotateX(-Math.PI / 2), m); s.position.y = -.125; s.receiveShadow = true; scene.add(s);
}
/* ---- les cailloux du lit de la voie : cinq galets de Blender, semés à l'angle d'or ---- */
function semer(o) {
  const P = o.geometry.attributes.position, I = o.geometry.index, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), F = [[], [], [], [], []]; o.updateMatrixWorld(true);
  for (let i = 0; i < I.count; i += 3) { v.fromBufferAttribute(P, I.getX(i)).applyMatrix4(o.matrixWorld); F[Math.max(0, Math.min(4, Math.round(v.x / 2)))].push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); }
  const N = 1100;
  F.forEach((f, k) => { const g = new THREE.BufferGeometry(), V = new Float32Array(f.length * 3), W = new Float32Array(f.length * 3), nn = o.geometry.attributes.normal; f.forEach((a, i) => { v.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld); V.set([v.x - 2 * k, v.y, v.z], i * 3); W.set([nn.getX(a), nn.getY(a), nn.getZ(a)], i * 3); }); g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.BufferAttribute(W, 3));
    const T = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .95 }), N), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const j = i * 5 + k, a = (j * .6180339887) % 1, b = (j * .7548776662) % 1, d = (j * .5698402910) % 1, t = d < .74, x = -15 + 52 * Math.pow(a, 1.35), u = (b - .5); let z = t ? 4.05 + .022 * x + u * (2.6 + 1.4 * d) + (b > .5 ? 0 : -.35) : u * 3.6; const s = .045 + .12 * Math.pow((j * .3247179572) % 1, 2.4); if (Math.abs(Math.abs(z - (t ? 4.05 + .022 * x : 0)) - .527) < .075 + s * .4) z += .16; T.setMatrixAt(i, M.compose(new THREE.Vector3(x, -.115 + s * .10, z), q.setFromEuler(e.set((d - .5) * .7, j * OR, (a - .5) * .7)), new THREE.Vector3(s, s, s))); const l = .17 + .22 * ((j * .4142135) % 1); T.setColorAt(i, c.setRGB(l, l * .90, l * .76)); }
    T.castShadow = T.receiveShadow = true; T.frustumCulled = false; scene.add(T); });
}
/* ---- les arbres du fond : photographiés sous tous les angles depuis les plantes du labo ---- */
const FO = [];
async function arbres() {
  const P = window.KwFX_PLANTES_LOIN; if (!P) return; const L = { filao: [[49, -7, 9], [53, -11, 10.5], [50.5, -15, 8.5], [56, -5, 9.5], [57, -17, 11], [-38, -20, 10]], tamarin: [], letchi: [[17, -19.5, 6.4], [25.5, -21.5, 6.8], [36, -24, 8], [-22, -31, 7]], manguier: [[21, -24, 7.4], [31, -28, 9], [44, -27, 9.5], [6, -34, 9.6], [-12, -36, 10], [62, -26, 10], [-34, -34, 10], [70, -8, 9], [-50, -14, 9.5], [-46, 22, 9], [-20, 48, 10], [14, 52, 10], [48, 44, 10], [72, 20, 10], [-58, 6, 10], [30, 60, 11]], cocotier: [[13.5, -30, 11], [40, -33, 12.5], [-6, -42, 12], [66, -34, 13], [-28, 40, 12]] };
  delete L.tamarin; const F_ = ['manguier', 'letchi', 'manguier', 'filao', 'cocotier'];   /* une ceinture d'arbres au loin : supposée */
  for (let i = 0; i < 150; i++) { const a = i * OR, d = 62 + 70 * ((i * .618034) % 1), x = 8 + d * Math.cos(a), z = d * Math.sin(a); if (x > 40 && Math.abs(z) < 7) continue; if (x < -20 && Math.abs(z) < 7) continue; L[F_[i % 5]].push([x, z, 8 + 6 * ((i * .7548) % 1)]); }
  for (const [id, l] of Object.entries(L)) try { const c = await P.charger({ THREE, renderer: R, url: '../commun/arbres-loin/' + id }); FO.push(P.foret({ THREE, scene, cliche: c, places: l.map(([x, z, h], i) => [x, -.16, z, h * .56 / c.rayon, i * OR]) })); } catch (e) { console.warn('arbres', id, e); }
}

/* ---- les points de vue et leurs fiches ---- */
const PH = { p: [-12.98, 1.03, 8.28], yaw: 33.9, pit: 5.1, f: 1209 };   /* photo1882.py */
const V = {
  photo: { t: 'La gare de Saint-Denis vers 1880', r: 'Relevé : l’appareil d’Adrien Blondel est à sa vraie place, à 1 m du sol. Les bâtiments, les voies et la machine sont mesurés sur sa photo.', s: 'Supposé : toutes les couleurs, car la photo est en noir et blanc. Son année exacte n’est pas connue, entre 1877 et 1886.' },
  machine: { o: [-5.2, 1.75, 4.7], c: [2.0, 1.45, 0], t: 'La petite locomotive', r: 'Relevé : 2,05 m de large, trois essieux, façade plate, porte à deux battants, cheminée évasée, gros dôme et tampons ronds.', s: 'Supposé : le vert, le laiton du dôme et ce que la photo cache. Sur la vraie, on ne lit aucun nom.' },
  cabine: { o: [8.2, 2.5, 4.4], c: [4.5, 1.9, 0], t: 'L’abri du mécanicien', r: 'Relevé : un toit rond, une grande arche devant, un poteau à l’arrière et une marche de bois.', s: 'Supposé : les commandes et le charbon, d’après les locomotives du même type.' },
  hangar: { o: [3.2, 1.75, -1.9], c: [6.4, 2.9, -10], t: 'Le hangar de planches', r: 'Relevé : 6,6 m de large, 6,4 m de haut, un plancher à 90 cm du sol, une fenêtre et une porte à volets de bois.', s: 'Supposé : sa longueur vers l’arrière et l’intérieur.' },
  wagon: { o: [-2.4, 1.7, -3.4], c: [2.0, 1.6, -10.4], t: 'Le wagon couvert', r: 'Relevé : un bout en tôle rivetée, des planches couchées, une porte en croix et un toit bombé.', s: 'Supposé : sa longueur, 5 m, et ses roues.' },
  quai: { o: [22.5, 2.1, 2.6], c: [32.5, 2.7, -6.2], t: 'Le bâtiment marqué St Denis', r: 'Relevé : un quai de 50 cm, six portes aux battants pliés, un œil rond dans le pignon et le nom peint sur le mur.', s: 'Supposé : la forme exacte des lettres. Les tailles sont justes au mètre près, il est loin de l’appareil.' },
  vol: { o: [-13, 15, 21], c: [13, 0, -4], t: 'Le plan de la gare', r: 'Relevé : la place de chaque bâtiment que la photo montre.', s: 'Supposé : la maison de gauche, coupée par la photo, le petit bâtiment blanc et les arbres. Où ce plan tombe dans la ville d’aujourd’hui n’est pas encore établi.' }
};
let vue = 'photo', glisse = null;
function poseDe(k) {
  const v = V[k], a = cam.aspect; if (k === 'photo') { const y = PH.yaw * Math.PI / 180, p = PH.pit * Math.PI / 180, d = new THREE.Vector3(Math.cos(y) * Math.cos(p), Math.sin(p), -Math.sin(y) * Math.cos(p)), o = new THREE.Vector3(...PH.p), l = 1108 / PH.f / 2; return { o, c: o.clone().addScaledVector(d, 17), fov: 2 * Math.atan(Math.max(l / a, .29)) * 180 / Math.PI }; }
  const o = new THREE.Vector3(...v.o), c = new THREE.Vector3(...v.c), z = Math.max(1, Math.min(1.9, 1.25 / a)); return { o: o.sub(c).multiplyScalar(k === 'vol' ? z : 1 + (z - 1) * .45).add(c), c, fov: a < 1 ? 58 : 46 };
}
function poser(P) { cam.position.copy(P.o); C.target.copy(P.c); cam.fov = P.fov; cam.updateProjectionMatrix(); }
function voir(k, net = PAUSE) { vue = k; const v = V[k], P = poseDe(k); $('t').textContent = v.t; $('r').textContent = v.r; $('s').textContent = v.s; document.querySelectorAll('#bas button').forEach(b => { const s = b.dataset.v === k; b.setAttribute('aria-pressed', s); if (s) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); if (net) { glisse = null; poser(P); C.update(); } else glisse = { a: { o: cam.position.clone(), c: C.target.clone(), fov: cam.fov }, b: P, t: 0 }; }
C.addEventListener('start', () => { glisse = null; });
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); poser(poseDe(vue)); C.update(); }
addEventListener('resize', taille);
function dessiner(dt = .016) {
  if (glisse) { glisse.t = Math.min(1, glisse.t + dt / 1.5); const k = glisse.t * glisse.t * (3 - 2 * glisse.t), { a, b } = glisse; poser({ o: a.o.clone().lerp(b.o, k), c: a.c.clone().lerp(b.c, k), fov: a.fov + (b.fov - a.fov) * k }); if (glisse.t === 1) glisse = null; }
  C.update(); if (cam.position.y < .25) cam.position.y = .25; const s = new THREE.Vector3(...SOLEIL).normalize(); for (const f of FO) f.maj(dt, cam, { soleil: s, vent: 1.5 }); if (chaine) { chaine.cadrer(C.target, 30); chaine.maj(dt); chaine.rendre(); } else R.render(scene, cam);
}
const L = new GLTFLoader();
Promise.all(['gare1882', 'loco1882'].map(f => L.loadAsync('modeles/' + f + '.glb'))).then(async G => {
  for (const g of G) for (const o of [...g.scene.children]) { if (/-table$/.test(o.name)) continue; if (o.name === 'galets') { semer(o); continue; } scene.add(habiller(o)); }
  sol(); await arbres(); voir(V[Q.get('vue')] ? Q.get('vue') : 'photo', true); taille(); document.querySelectorAll('#bas button').forEach(b => b.onclick = () => voir(b.dataset.v)); $('plus').onclick = () => { const o = $('d').hidden; $('d').hidden = !o; $('plus').setAttribute('aria-expanded', o); $('plus').textContent = o ? 'Fermer' : 'Relevé ou supposé ?'; }; $('att').hidden = true;
  window.KwGareBois = { voir, dessiner, cam, scene, chaine, pret: true }; if (PAUSE) { dessiner(); return; } let t0 = performance.now(); R.setAnimationLoop(t => { const d = Math.min(.1, (t - t0) / 1000); t0 = t; dessiner(d); });
}).catch(e => { $('att').textContent = 'Le chargement a échoué : ' + (e.message || e); console.error(e); });
