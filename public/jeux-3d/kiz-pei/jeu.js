// Kiz Péi : quiz-course sur La Réunion. Cours vers la plateforme de la bonne réponse, l'autre tombe à l'eau.
// Moteur : KwFX (effets, sons), Three.js (scène), GestionnairePerf (performances communes à tous les jeux).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { GestionnairePerf, dprCible, appareil, reveillerAudio, endormirAudio, afficherSecours } from '../commun/performances.js';
import { QUESTIONS, THEMES, rng, NOMS_BOTS } from './donnees.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const JEU_ID = 'kiz-pei';
const EAU = -0.25;                       // hauteur de l'eau
const ARENE = { demi: 4.9, demiZ: 4.4, bande: 0.7 };   // plateformes de x = ±0.7 à ±4.9, bande centrale x entre -0.7 et 0.7

// ================================================================ sauvegarde
const SAVE_KEY = 'kz_save_v1';
let save = { best: { trankil: 0, probleme: 0, defi: 0 }, ok: {}, ko: {}, recent: [], defi: 0, son: 70, enfant: 'lina', parties: 0 };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) save = { ...save, ...s, best: { ...save.best, ...(s.best || {}) } }; } catch (e) {}
const sauver = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
const jourNum = () => Math.floor((Date.now() + 4 * 3600e3) / 86400e3);   // jour à l'heure de La Réunion

// ================================================================ qualité et rendu
let QUALITE = (() => { const f = PARAMS.get('qualite'); if (f !== null) return clamp(+f, 0, 2); const c = navigator.hardwareConcurrency || 4; const q = c >= 6 ? 2 : c >= 4 ? 1 : 0; return appareil.iphone ? Math.min(q, 1) : q; })();
const ratioRendu = () => Math.min(dprCible(2), [1, 1.4, 1.8][QUALITE]);
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: !PETIT, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: TEST });
renderer.setPixelRatio(ratioRendu());
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = QUALITE >= 1; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2aa4d4);
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
scene.add(new THREE.HemisphereLight(0xdff2ff, 0x6a8a6a, 1.25));
const soleil = new THREE.DirectionalLight(0xfff1d2, 2.6); soleil.position.set(-6, 12, 6);
soleil.castShadow = QUALITE >= 1; soleil.shadow.mapSize.set(QUALITE >= 2 ? 2048 : 1024, QUALITE >= 2 ? 2048 : 1024);
Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 40 }); soleil.shadow.bias = -0.0006; soleil.shadow.normalBias = 0.03; scene.add(soleil);
const fx = window.KwFX ? KwFX.init({ theme: 'reunion', public: 'enfant', manga: 1, mode: 'probleme', support: 'web', jeu: JEU_ID, complement: true, secousses: false, bonusRares: false, collection: false, sons: false, messages: false, echelleMessages: 0.7, dprMax: window.KwPremium ? KwPremium.dpr(PETIT ? 1.5 : 2) : 2, reduireAnimations: window.KwPremium ? !KwPremium.animations() : false }) : null;
if (fx && fx.calque) fx.calque.style.zIndex = '11';
const joueFx = (n, d) => { try { if (fx) fx.joue(n, d); } catch (e) {} };
const evt = (t, d) => { try { if (fx && fx.evenement) fx.evenement(t, d || {}); } catch (e) {} };

// ================================================================ son
let actx = null, master = null, volume = save.son / 100, coupe = false; const tampons = {};
const URL_SONS = { bonne: '../commun/kwfx-sons/bonne.mp3', bonus: '../commun/kwfx-sons/bonus.mp3', niveau: '../commun/kwfx-sons/niveau.mp3', victoire: '../commun/kwfx-sons/victoire.mp3', defaite: '../commun/kwfx-sons/defaite.mp3', clic: '../commun/kwfx-sons/clic.mp3', eclat: '../commun/kwfx-sons/eclat.mp3', erreur: '../commun/kwfx-sons/erreur.mp3', combo: '../commun/kwfx-sons/combo.mp3', pepite: '../commun/kwfx-sons/pepite.mp3', debut: '../commun/kwfx-sons/debut.mp3', oiseau: '../commun/kwfx-sons/oiseau.mp3', lagon: '../commun/kwfx-sons/pei/lagon.mp3', plouf: './sons/plouf.mp3', tink: './sons/tink.mp3' };
let ambS = null;
function audio() {
  if (actx) { reveillerAudio(actx); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = actx.createGain(); master.gain.value = coupe ? 0 : volume; master.connect(actx.destination);
  for (const [k, u] of Object.entries(URL_SONS)) fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => actx.decodeAudioData(b)).then(d => { tampons[k] = d; if (k === 'lagon') ambiance(); }).catch(() => {});
}
function sfx(nom, vol = 1, rate = 1) { if (!actx || coupe || !tampons[nom]) return null; const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = tampons[nom]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(master); s.start(); return s; }
function ambiance() { if (!actx || !tampons.lagon || ambS) return; ambS = actx.createBufferSource(); const g = actx.createGain(); ambS.buffer = tampons.lagon; ambS.loop = true; g.gain.value = 0.22; ambS.connect(g); g.connect(master); ambS.start(); }
const vibrer = ms => { try { KwPremium.vibrer(ms); } catch (e) {} };
function majSon() { if (master) master.gain.value = coupe ? 0 : volume; $('btnSon').textContent = coupe ? '🔇' : '🔊'; $('btnSon').setAttribute('aria-pressed', coupe ? 'true' : 'false'); }

// ================================================================ textures dessinées par le code
function canvasTex(w, h, f, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
const texBois = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const y = i * h / 4; g.fillStyle = `rgba(0,0,0,${0.05 + (i % 2) * 0.05})`; g.fillRect(0, y, w, h / 4); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 2); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(60,30,0,${Math.random() * 0.12})`; g.lineWidth = 1; const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-3, 3), w * 0.7, y + rnd(-3, 3), w, y + rnd(-2, 2)); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.35)'; for (const [x, y] of [[8, 16], [120, 16], [8, 48], [120, 48], [8, 80], [120, 80], [8, 112], [120, 112]]) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
});
const texDoux = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
const texDrapeau = canvasTex(240, 160, (g, w, h) => {
  g.fillStyle = '#1e5aff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe23a'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.46; g.beginPath(); g.moveTo(120, 112); g.lineTo(120 + Math.cos(a - 0.1) * 190, 112 + Math.sin(a - 0.1) * 190); g.lineTo(120 + Math.cos(a + 0.1) * 190, 112 + Math.sin(a + 0.1) * 190); g.fill(); }
  g.fillStyle = '#ff2a1f'; g.beginPath(); g.moveTo(120, 74); g.lineTo(212, 160); g.lineTo(28, 160); g.fill();
});

// ================================================================ eau (shader : profondeur, lumière sur les vagues, écume)
const eau = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, QUALITE >= 1 ? 96 : 48, QUALITE >= 1 ? 96 : 48), new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 } },
  vertexShader: `uniform float uT; varying vec3 vP; varying float vH; void main(){ vec3 p=position; float h=sin(p.x*.7+uT*1.3)*.05+sin(p.y*.9+uT*1.7)*.045+sin((p.x+p.y)*.5+uT*.9)*.04; p.z+=h; vH=h; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uT; varying vec3 vP; varying float vH;
    float caustic(vec2 p){ float a=sin(p.x*2.3+uT)*sin(p.y*2.1-uT*1.2); float b=sin((p.x+p.y)*1.7+uT*.8)*sin((p.x-p.y)*1.9-uT); return abs(a+b)*.5; }
    void main(){ vec2 q=vP.xz; vec2 d=abs(q)-vec2(${ARENE.demi.toFixed(2)},${ARENE.demiZ.toFixed(2)}); float sd=length(max(d,0.))+min(max(d.x,d.y),0.);
      float sh=exp(-max(sd,0.)*.2); vec3 deep=vec3(.05,.42,.68), mid=vec3(.04,.68,.84), shal=vec3(.42,.92,.86);
      vec3 c=mix(deep,mid,sh); c=mix(c,shal,smoothstep(2.4,0.,sd)*.75);
      float ca=caustic(q*1.25); c+=pow(ca,3.)*.2*(.2+sh);
      c+=smoothstep(.06,.11,vH)*.14;
      float foam=smoothstep(.7,0.,sd)*(.55+.45*sin(sd*13.-uT*2.4+q.x*.8)); c=mix(c,vec3(1.),clamp(foam,0.,1.)*.6*step(0.,sd));
      float g=pow(max(0.,sin(q.x*5.+uT*2.1)*sin(q.y*4.6-uT*1.7)),40.)*.5*(.3+sh); c+=g*vec3(1.,.97,.85);
      gl_FragColor=vec4(c,1.); }`,
}));
eau.rotation.x = -Math.PI / 2; eau.position.y = EAU; scene.add(eau);

// ================================================================ plateformes (tuiles qui tombent une à une)
const tuiles = [];
const matSide = { '-1': new THREE.MeshStandardMaterial({ map: texBois, color: 0x44d058, roughness: 0.78 }), '1': new THREE.MeshStandardMaterial({ map: texBois, color: 0xff9638, roughness: 0.78 }), '0': new THREE.MeshStandardMaterial({ map: texBois, color: 0xc89a62, roughness: 0.85 }) };
const COLS = 4, LIG = 8, TW = 1.05, TH = 1.1, TY = -0.175;
function ajouterTuile(side, cx, cz, w) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w - 0.07, 0.35, TH - 0.07, 2, 0.05), matSide[side]); m.position.set(cx, TY, cz); m.receiveShadow = true; m.castShadow = QUALITE >= 1; scene.add(m);
  tuiles.push({ m, side, cx, cz, base: TY, tombe: false, tombee: false, t0: 0, vy: 0, rot: new THREE.Vector3(), splash: false, monte: -1 });
}
for (const side of [-1, 1]) for (let c = 0; c < COLS; c++) for (let r = 0; r < LIG; r++) ajouterTuile(side, side * (ARENE.bande + TW * (c + 0.5)), -ARENE.demiZ + TH * (r + 0.5), TW);
for (let r = 0; r < LIG; r++) ajouterTuile(0, 0, -ARENE.demiZ + TH * (r + 0.5), ARENE.bande * 2);
function tuileSous(x, z) {
  const r = clamp(Math.floor((z + ARENE.demiZ) / TH), 0, LIG - 1);
  if (Math.abs(x) < ARENE.bande) return tuiles.find(t => t.side === 0 && Math.abs(t.cz - (-ARENE.demiZ + TH * (r + 0.5))) < 0.01);
  const side = x < 0 ? -1 : 1, c = clamp(Math.floor((Math.abs(x) - ARENE.bande) / TW), 0, COLS - 1);
  return tuiles.find(t => t.side === side && Math.abs(t.cx - side * (ARENE.bande + TW * (c + 0.5))) < 0.01 && Math.abs(t.cz - (-ARENE.demiZ + TH * (r + 0.5))) < 0.01);
}

// ================================================================ décor réunionnais : rochers de basalte, palmiers, filaos, flamboyant, drapeau, paille-en-queue
const matRoche = new THREE.MeshStandardMaterial({ color: 0x3b3b44, roughness: 0.95, flatShading: true }), matMousse = new THREE.MeshStandardMaterial({ color: 0x4f9a3c, roughness: 0.9, flatShading: true });
const decor = new THREE.Group(); scene.add(decor);
function rocher(x, z, s) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), matRoche); m.scale.set(s * rnd(0.9, 1.3), s * rnd(0.55, 0.85), s * rnd(0.9, 1.3)); m.rotation.y = rnd(0, 6); m.position.y = EAU + s * 0.18; m.castShadow = QUALITE >= 1; g.add(m); if (s > 0.6) { const t = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), matMousse); t.scale.set(m.scale.x * 0.7, m.scale.y * 0.35, m.scale.z * 0.7); t.position.y = EAU + s * 0.18 + m.scale.y * 0.72; g.add(t); } g.position.set(x, 0, z); decor.add(g); return g; }
const matFeuille = new THREE.MeshStandardMaterial({ color: 0x2f9a3a, roughness: 0.8, side: THREE.DoubleSide }), matTronc = new THREE.MeshStandardMaterial({ color: 0x8a5a2a, roughness: 0.9 });
const feuilleGeo = (() => { const g = new THREE.PlaneGeometry(0.5, 1.7, 1, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y + 0.85) / 1.7; p.setX(i, p.getX(i) * (1 - k * 0.9)); p.setZ(i, -k * k * 0.5); p.setY(i, y + 0.85); } g.computeVertexNormals(); return g; })();
function palmier(x, z, h = 2.6, incl = 0.25) {
  const g = new THREE.Group(); const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, h, 8), matTronc); tronc.position.y = h / 2; tronc.castShadow = QUALITE >= 1; g.add(tronc);
  for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(feuilleGeo, matFeuille); f.position.y = h; f.rotation.set(0, i * Math.PI / 4 + rnd(-0.2, 0.2), 0); const pv = new THREE.Group(); pv.position.y = h; pv.rotation.y = i * Math.PI / 4; f.position.y = 0; f.rotation.set(1.2 + rnd(-0.2, 0.2), 0, 0); f.rotation.order = 'YXZ'; pv.add(f); g.add(pv); }
  g.rotation.z = incl; g.position.set(x, EAU + 0.2, z); g.scale.setScalar(rnd(0.9, 1.15)); decor.add(g); return g;
}
function filao(x, z, h = 3.2) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, h * 0.5, 6), matTronc); t.position.y = h * 0.25; g.add(t); const mf = new THREE.MeshStandardMaterial({ color: 0x3f8a52, roughness: 0.9, flatShading: true }); for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 - i * 0.14, 0.9, 9), mf); c.position.y = h * 0.42 + i * 0.52; g.add(c); } g.position.set(x, EAU + 0.2, z); decor.add(g); return g; }
function flamboyant(x, z) { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 1.5, 7), matTronc); t.position.y = 0.75; g.add(t); const mf = new THREE.MeshStandardMaterial({ color: 0xe8321e, roughness: 0.85, flatShading: true }); for (const [dx, dy, dz, s] of [[0, 1.9, 0, 1.0], [0.7, 1.6, 0.2, 0.7], [-0.7, 1.7, -0.1, 0.75], [0.1, 2.3, 0.3, 0.6]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mf); c.scale.y = 0.62; c.position.set(dx, dy, dz); g.add(c); } g.position.set(x, EAU + 0.2, z); decor.add(g); return g; }
// îlot en haut à gauche avec le drapeau Lo Mahavéli, îlot en bas à droite avec un flamboyant, rochers autour des plateformes
rocher(-7.4, -4.7, 1.5); rocher(-6.6, -3.8, 0.9); rocher(-8.2, -3.6, 0.7); rocher(-6.9, -5.7, 0.8);
palmier(-7.6, -4.8, 2.9, 0.18); filao(-6.7, -3.9, 2.6);
const mat = new THREE.MeshStandardMaterial({ map: texDrapeau, side: THREE.DoubleSide, roughness: 0.8 });
const drapeauGeo = new THREE.PlaneGeometry(1.5, 1.0, 14, 6), drapeau3d = new THREE.Mesh(drapeauGeo, mat);
{ const mat0 = drapeauGeo.attributes.position.array.slice(); drapeau3d.userData.base = mat0; }
const mat_ = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.4, 6), new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.5 })); mat_.position.set(-8.3, EAU + 1.9, -4.7); decor.add(mat_);
drapeau3d.position.set(-8.3 + 0.78, EAU + 3.0, -4.7); decor.add(drapeau3d);
rocher(7.6, 4.7, 1.4); rocher(6.9, 5.6, 0.8); rocher(8.4, 3.7, 0.7); flamboyant(7.5, 4.5); palmier(8.5, 4.2, 2.4, -0.2);
rocher(-7.0, 4.5, 0.9); rocher(7.0, -4.6, 0.8); palmier(7.4, -4.9, 2.7, -0.15); rocher(-5.9, 5.0, 0.6); rocher(5.9, -5.3, 0.55); rocher(-9.6, 0.4, 1.1); rocher(9.7, -0.6, 1.0); filao(-9.6, 0.5, 3.0);
// poissons : ombres qui nagent dans le lagon
const poissons = []; const matPoisson = new THREE.MeshBasicMaterial({ color: 0x083a5a, transparent: true, opacity: 0.28, depthWrite: false });
for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), matPoisson); f.scale.set(1.9, 1, 1); f.rotation.x = -Math.PI / 2; f.position.y = EAU + 0.025; scene.add(f); poissons.push({ m: f, a: rnd(0, 6.28), r: rnd(6.5, 10), v: rnd(0.12, 0.3) * (Math.random() < 0.5 ? 1 : -1), z: rnd(0.6, 1) }); }
// paille-en-queue : oiseau blanc à longue plume de queue, qui tourne au-dessus du lagon
const oiseaux = [];
function creerOiseau() { const g = new THREE.Group(); const blanc = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }); const corps = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), blanc); corps.scale.set(0.8, 0.8, 2.1); g.add(corps); const ailes = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.28), blanc); a.position.x = s * 0.43; piv.add(a); const bout = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.2), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide })); bout.position.x = s * 0.93; piv.add(bout); g.add(piv); ailes.push(piv); } const q = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.85, 4), new THREE.MeshStandardMaterial({ color: 0xf5f0e8 })); q.rotation.x = Math.PI / 2; q.position.z = -0.7; g.add(q); const bec = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 5), new THREE.MeshStandardMaterial({ color: 0xe8341e })); bec.rotation.x = Math.PI / 2; bec.position.z = 0.4; g.add(bec); g.scale.setScalar(1.25); scene.add(g); return { g, ailes, a: rnd(0, 6.28), r: rnd(9, 12), h: rnd(6.5, 8.5), v: rnd(0.25, 0.4), ph: rnd(0, 6) }; }
for (let i = 0; i < 2; i++) oiseaux.push(creerOiseau());

// ================================================================ effets d'eau : éclaboussures et ronds
const gouttes = []; const poolGouttes = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texDoux, color: 0xffffff, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); poolGouttes.push(s); }
const ronds = []; for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.y = EAU + 0.03; r.visible = false; scene.add(r); ronds.push({ m: r, t: 1, s: 1 }); }
function eclabousser(x, z, n = 14, s = 1) {
  const r = ronds.find(o => o.t >= 1) || ronds[0]; r.t = 0; r.s = s; r.m.position.x = x; r.m.position.z = z; r.m.visible = true;
  for (let i = 0; i < Math.round(n * (QUALITE ? 1 : 0.6)); i++) { const p = poolGouttes.find(o => !o.visible); if (!p) break; const a = rnd(0, 6.28), v = rnd(0.8, 2.4) * s; p.visible = true; p.position.set(x, EAU + 0.1, z); p.userData = { vx: Math.cos(a) * v, vy: rnd(2.5, 5.5) * Math.sqrt(s), vz: Math.sin(a) * v, vie: rnd(0.6, 1.1), v0: 0 }; p.userData.v0 = p.userData.vie; const sz = rnd(0.16, 0.36) * s; p.scale.set(sz, sz, 1); p.material.opacity = 0.95; }
}
function majGouttes(dt) {
  for (const p of poolGouttes) { if (!p.visible) continue; const u = p.userData; u.vy -= 11 * dt; p.position.x += u.vx * dt; p.position.y += u.vy * dt; p.position.z += u.vz * dt; u.vie -= dt; p.material.opacity = clamp(u.vie / u.v0, 0, 1) * 0.95; if (u.vie <= 0 || p.position.y < EAU - 0.1) p.visible = false; }
  for (const r of ronds) { if (r.t >= 1) { r.m.visible = false; continue; } r.t = Math.min(1, r.t + dt * 1.1); const k = r.t; r.m.scale.setScalar((0.5 + k * 3.2) * r.s); r.m.material.opacity = (1 - k) * 0.85; }
}

// ================================================================ personnages
const geo = { torse: new THREE.CapsuleGeometry(0.2, 0.34, 4, 10), tete: new THREE.SphereGeometry(0.27, 16, 12), cheveux: new THREE.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, 1.85), jambe: new THREE.CylinderGeometry(0.075, 0.07, 0.34, 8), bras: new THREE.CapsuleGeometry(0.06, 0.2, 3, 8), oeil: new THREE.SphereGeometry(0.036, 8, 6), ombre: new THREE.CircleGeometry(0.42, 18), pied: new THREE.SphereGeometry(0.1, 8, 6) };
const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const matOeil = new THREE.MeshBasicMaterial({ color: 0x1a1008 }), matOmbre = new THREE.MeshBasicMaterial({ map: texDoux, color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false });
const PEAUX = [0xf4c9a0, 0xd9a273, 0xb87848, 0x8a5430, 0xe8b88a, 0x6e4426];
const PERSOS = {
  lina: { nom: 'Lina', ic: '🌺', peau: 0xe0a878, haut: 0xff5a8e, bas: 0x2f6fb0, cheveux: 0x1e1008, style: 'hibiscus' },
  noa: { nom: 'Noa', ic: '👕', peau: 0xb87848, haut: 0xe8282a, bas: 0x23406a, cheveux: 0x140c06, style: 'none' },
  timeo: { nom: 'Timéo', ic: '🧢', peau: 0xf0c090, haut: 0x2fa8d8, bas: 0x3a3a48, cheveux: 0x5a3010, style: 'casquette' },
};
function creerPerso(o) {
  const g = new THREE.Group(), ref = new THREE.Group(); ref.scale.setScalar(1.22); g.add(ref);
  const ombre = new THREE.Mesh(geo.ombre, matOmbre); ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.02; g.add(ombre);
  const mHaut = M(o.haut, 0.6), mBas = M(o.bas, 0.7), mPeau = M(o.peau, 0.6);
  const torse = new THREE.Mesh(geo.torse, mHaut); torse.position.y = 0.58; torse.castShadow = QUALITE >= 1; ref.add(torse);
  const jambes = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.1, 0.32, 0); const j = new THREE.Mesh(geo.jambe, mBas); j.position.y = -0.14; const pied = new THREE.Mesh(geo.pied, M(0xf4efe6, 0.8)); pied.scale.set(1, 0.6, 1.5); pied.position.set(0, -0.3, 0.04); p.add(j, pied); ref.add(p); return p; });
  const bras = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.27, 0.8, 0); const b = new THREE.Mesh(geo.bras, mPeau); b.position.y = -0.14; p.add(b); ref.add(p); return p; });
  const tete = new THREE.Mesh(geo.tete, mPeau); tete.position.y = 1.08; tete.castShadow = QUALITE >= 1; ref.add(tete);
  const cheveux = new THREE.Mesh(geo.cheveux, M(o.cheveux, 0.9)); cheveux.position.y = 1.1; ref.add(cheveux);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(geo.oeil, matOeil); e.position.set(s * 0.1, 1.09, 0.245); ref.add(e); }
  if (o.style === 'hibiscus') { const fl = new THREE.Group(); for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), M(0xe8102a, 0.6)); p.scale.set(1, 0.4, 1); const a = i * Math.PI * 2 / 5; p.position.set(Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07); fl.add(p); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), M(0xffd24a)); c.position.y = 0.03; fl.add(c); fl.position.set(0.2, 1.3, 0.12); fl.rotation.set(0.4, 0, -0.5); ref.add(fl); const q = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), M(o.cheveux, 0.9)); q.position.set(0, 1.07, -0.28); ref.add(q); }
  if (o.style === 'casquette') { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.295, 14, 8, 0, Math.PI * 2, 0, 1.45), M(0xe8282a, 0.7)); cap.position.y = 1.12; ref.add(cap); const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.2), M(0xe8282a, 0.7)); v.position.set(0, 1.12, 0.3); ref.add(v); }
  return { g, ref, jambes, bras, tete, ombre };
}

// ================================================================ acteurs (le joueur et ses rivaux)
let acteurs = [], joueur = null;
const labels = [];
function creerActeurs() {
  acteurs.forEach(a => { scene.remove(a.p.g); if (a.lab) a.lab.remove(); }); acteurs = []; labels.length = 0;
  const choisi = PERSOS[save.enfant] || PERSOS.lina;
  const h = { humain: true, nom: choisi.nom, ...choisi };
  const noms = NOMS_BOTS.filter(n => n !== choisi.nom).sort(() => Math.random() - 0.5).slice(0, 5);
  const iqs = [0.94, 0.86, 0.78, 0.7, 0.62].sort(() => Math.random() - 0.5);
  const defs = [h, ...noms.map((n, i) => ({ humain: false, nom: n, iq: iqs[i], peau: pick(PEAUX), haut: pick([0xff8a2a, 0x7a4ad8, 0x2fb86a, 0xffd23a, 0xe83a6a, 0x3ac8d8]), bas: pick([0x2a4a7a, 0x3a3a48, 0x6a4a2a, 0x2a6a4a]), cheveux: pick([0x120a04, 0x2a160a, 0x6a3a14, 0x0a0a0a]), style: pick(['none', 'casquette', 'hibiscus', 'none'])}))];
  defs.forEach((d, i) => {
    const p = creerPerso(d); scene.add(p.g);
    const lab = document.createElement('div'); lab.className = 'nom' + (d.humain ? ' moi' : ''); lab.textContent = d.humain ? 'Toi' : d.nom; document.body.appendChild(lab);
    const a = { ...d, p, lab, x: (i - 2.5) * 0.18, z: -3 + i * 1.2, vx: 0, vz: 0, y: 0, vy: 0, cap: 0, etat: 'vit', anim: rnd(0, 6), cote: 0, sait: false, side: 0, delai: 0, cible: null, suit: false, bonnes: 0, manche: 0, tombe: false, nage: 0, danse: 0, rot: new THREE.Vector3(), pts: 0, aTouche: false };
    acteurs.push(a);
  });
  joueur = acteurs[0];
}

// ================================================================ partie : états
let etat = 'menu', mode = 'probleme', phase = '', tPhase = 0, pausee = false;
let chuteTous = false;
let qList = [], qIdx = 0, q = null, sideBon = 1, tQ = 0, dureeQ = 10, score = 0, serie = 0, bonnesJ = 0, indicesRestants = 2, indiceDonne = false, vivants = 6, appris = [], chuteFaite = false, joueurTombe = false, finEnCours = false;
const MAXQ = { probleme: 12, trankil: 10, defi: 10 };
const lt = brancherLetchis({ jeu: JEU_ID, THREE, camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: document.querySelector('#fin'), avant: document.querySelector('#fin .modes'),
  tic: (n, total) => sfx('tink', 0.3, 0.9 + 0.9 * n / (total || 1)), etoiles: (x, y) => joueFx('etoiles', { x, y }), son: n => sfx(n, 0.85, 1) });

function tirerQuestions(n, m) {
  const r = m === 'defi' ? rng(jourNum() * 7919 + 13) : Math.random; const pris = new Set(), liste = [];
  const cible = i => m === 'probleme' ? (i < 3 ? 1 : i < 7 ? 2 : 3) : (i < 3 ? 1 : i < 8 ? 2 : (i === 9 ? 2 : 3));
  for (let i = 0; i < n; i++) {
    const dernier = liste[liste.length - 1];
    let cand = QUESTIONS.filter(x => !pris.has(x.id) && x.d === cible(i) && (!dernier || x.t !== dernier.t));
    if (!cand.length) cand = QUESTIONS.filter(x => !pris.has(x.id));
    const poids = cand.map(x => save.ok[x.id] ? 1 : 3); let tot = poids.reduce((s, v) => s + v, 0), k = r() * tot, ch = cand[cand.length - 1];
    for (let j = 0; j < cand.length; j++) { k -= poids[j]; if (k <= 0) { ch = cand[j]; break; } }
    pris.add(ch.id); liste.push(ch);
  }
  return liste;
}
function dureeQuestion() { const lg = q.q.length + q.b.length + q.m.length; const base = 7 + Math.min(3.6, lg / 36); const m = mode === 'probleme' ? Math.max(0.72, 1 - 0.028 * qIdx) : 1.2; return Math.max(6.2, base * m); }

function demarrer(m) {
  audio(); sfx('debut', 0.6, 1); mode = m; etat = 'jeu'; finEnCours = false; document.body.classList.add('enjeu'); fermerEcrans(); $('menu').classList.remove('on'); $('fin').classList.add('cache'); $('fin').classList.remove('on');
  creerActeurs(); const n = MAXQ[m]; qList = tirerQuestions(n, m); qIdx = 0; score = 0; serie = 0; bonnesJ = 0; appris = []; indicesRestants = m === 'probleme' ? 2 : 3; vivants = acteurs.length; joueurTombe = false;
  
  lt.mode(m === 'probleme' ? 'probleme' : 'trankil'); lt.cacherGains && lt.cacherGains();
  suivante(true);
}
function suivante(premiere) {
  // tuiles remontent, les repêchés reviennent au centre
  const aRemonter = tuiles.filter(t => t.tombee || t.tombe); tuiles.forEach(t => { if (t.tombee || t.tombe) { t.tombe = false; t.tombee = false; t.m.visible = true; t.m.position.y = -1.7; t.m.rotation.set(0, 0, 0); t.m.scale.setScalar(0.7); t.monte = 0; t.cx !== undefined && (t.m.position.x = t.cx); t.m.position.z = t.cz; } });
  for (const a of acteurs) if (a.etat === 'nage') { if (!a.elimine) { a.etat = 'vit'; a.x = rnd(-0.4, 0.4); a.z = rnd(-3, 3); a.y = 0; a.nage = 0; a.p.g.visible = true; a.p.g.scale.setScalar(1); a.p.ref.rotation.set(0, 0, 0); eclabousser(a.x, a.z, 8, 0.6); } }
  if (qIdx >= qList.length) return finDePartie(true);
  q = qList[qIdx]; sideBon = Math.random() < 0.5 ? -1 : 1; dureeQ = dureeQuestion(); tQ = dureeQ; indiceDonne = false; chuteFaite = false;
  $('qNum').textContent = `Question ${qIdx + 1} sur ${qList.length}`; const th = THEMES[q.t]; $('qTheme').textContent = th.ic + ' ' + th.nom; $('qTheme').style.background = th.c; $('qTexte').textContent = q.q;
  $('repG').textContent = sideBon === -1 ? q.b : q.m; $('repD').textContent = sideBon === 1 ? q.b : q.m; ['repG', 'repD'].forEach(i => $(i).className = 'rep');
  $('minBar').style.transform = 'scaleX(1)'; $('minBar').className = ''; $('carte').classList.remove('on');
  phase = 'depart'; tPhase = 0; majHud(); $('btnIndice').disabled = true; $('aideDeplace').style.display = 'none';
  bandeau(`Question ${qIdx + 1}`, 1.1);
}
function commencerQuestion() {
  phase = 'question'; tPhase = 0; $('btnIndice').disabled = indicesRestants <= 0; sfx('eclat', 0.35, 1.2);
  const fac = q.d; for (const a of acteurs) { if (a.humain || a.etat !== 'vit') continue; a.sait = Math.random() < clamp(a.iq * (1.12 - 0.12 * (fac - 1)) + (mode === 'probleme' ? 0.012 * qIdx : 0), 0.35, 0.97); a.side = a.sait ? sideBon : -sideBon; a.delai = rnd(0.5, Math.min(4.6, dureeQ * 0.55)); a.cible = null; a.suit = !a.sait && Math.random() < 0.5; a.change = false; }
  if (qIdx === 0 && save.parties < 3) { $('aideDeplace').style.display = 'block'; setTimeout(() => $('aideDeplace').style.display = 'none', 4500); }
}
function indice() {
  if (phase !== 'question' || indiceDonne || indicesRestants <= 0) return; indiceDonne = true; indicesRestants--; sfx('oiseau', 0.6, 1);
  $(sideBon === -1 ? 'repG' : 'repD').classList.add('indice'); popupEcran('🐦 Le zoizo te souffle la réponse !', innerWidth / 2, innerHeight * 0.55, '#ffe9a0'); $('btnIndice').disabled = true; $('btnIndice').textContent = `🐦 Coup de pouce · ${indicesRestants}`; serie = Math.max(0, serie - 1);
}
function lancerChute() {
  phase = 'chute'; tPhase = 0; chuteFaite = true; $('minBar').style.transform = 'scaleX(0)';
  $('repG').classList.remove('indice'); $('repD').classList.remove('indice'); $(sideBon === -1 ? 'repG' : 'repD').classList.add('bon'); $(sideBon === -1 ? 'repD' : 'repG').classList.add('mauvais');
  for (const a of acteurs) { if (a.etat === 'vit') { a.cote = Math.abs(a.x) < ARENE.bande ? 0 : Math.sign(a.x); a.aTouche = a.cote !== sideBon; } a.cible = null; }
  const aTombe = acteurs.filter(a => a.etat === 'vit' && a.aTouche).length, aVivants = acteurs.filter(a => a.etat === 'vit').length;
  chuteTous = aTombe === aVivants && aVivants > 0;    // tout le monde se trompe : personne n'est éliminé
  for (const t of tuiles) { if (t.side === sideBon) continue; t.tombe = false; t.t0 = (t.side === 0 ? rnd(0.1, 0.45) : 0.55 + (Math.abs(t.cx) - ARENE.bande) * 0.13 + rnd(0, 0.3)); t.vy = 0; t.rot.set(rnd(-1.6, 1.6), rnd(-0.7, 0.7), rnd(-1.6, 1.6)); t.splash = false; }
  sfx('combo', 0.5, 0.7); flash(0.25);
}
function resoudre() {
  phase = 'reponse'; tPhase = 0; const manche = qIdx + 1;
  const tombes = acteurs.filter(a => a.etat === 'nage' || a.etat === 'chute');
  for (const a of tombes) { if (a.etat === 'chute') { a.etat = 'nage'; a.y = -0.62; a.nage = 0; } if (chuteTous) a.repeche = true; else if (mode === 'probleme') { a.elimine = true; a.manche = qIdx; if (!a.humain) score += 25; } }
  for (const a of acteurs) if (a.etat === 'vit') { a.manche = manche; a.bonnes++; a.danse = 2.2; }
  const j = joueur, jBon = j.etat === 'vit';
  if (jBon) { serie++; bonnesJ++; save.ok[q.id] = 1; delete save.ko[q.id]; score += 100 + (serie >= 3 ? 25 * (serie - 2) : 0); sfx('bonne', 0.8, 1); evt('bonne', { points: 100 }); vibrer(25); const e = ecranDe(j.x, 1.4, j.z); joueFx('confettis', { x: e.x, y: e.y, intensite: 0.9 }); popupEcran(serie >= 3 ? `Série ×${serie} !` : 'Bonne réponse !', e.x, e.y - 20, serie >= 3 ? '#ffd24a' : '#9cf0a8'); if (serie >= 3) { evt('combo', { n: serie, x: e.x, y: e.y }); sfx('combo', 0.6, 1); } }
  else { serie = 0; save.ko[q.id] = 1; sfx('erreur', 0.6, 1); evt('erreur', {}); vibrer(60); if (chuteTous) popupEcran('Tout le monde à l\'eau : repêchés !', innerWidth / 2, innerHeight * 0.5, '#bfe9ff', 1800); }
  if (!save.recent.includes(q.id)) save.recent.unshift(q.id); save.recent = save.recent.slice(0, 40); appris.push(q);
  vivants = acteurs.filter(a => !a.elimine).length; majHud();
  const bonTxt = sideBon === -1 ? $('repG').textContent : $('repD').textContent;
  $('carteT').textContent = jBon ? `✅ Bien joué ! ${bonTxt}` : `❌ La bonne réponse : ${bonTxt}`; $('carteX').textContent = q.x;
  $('carte').classList.add('on'); $('suivant').textContent = (qIdx + 1 >= qList.length) ? 'Résultat ›' : 'Question suivante ›'; progressionCarte = 0;
  joueurTombe = mode === 'probleme' && j.elimine === true; if (joueurTombe) $('suivant').textContent = 'Résultat ›';
}
let progressionCarte = 0;
function apresReponse() {
  $('carte').classList.remove('on'); const j = joueur;
  if (mode === 'probleme') {
    if (joueurTombe) return finDePartie(false);
    if (!acteurs.some(a => !a.humain && a.etat === 'vit')) return finDePartie(true);
  }
  qIdx++; if (qIdx >= qList.length) return finDePartie(true);
  suivante();
}

// ================================================================ fin de partie
function rangs() { return [...acteurs].map(a => ({ a, v: (a.manche || 0) * 1000 + a.bonnes * 10 + (a.etat === 'vit' ? 5000 : 0) + (mode === 'probleme' ? 0 : a.bonnes * 100) })).sort((x, y) => y.v - x.v); }
async function finDePartie(gagne) {
  if (finEnCours) return; finEnCours = true; etat = 'fin'; phase = ''; document.body.classList.remove('enjeu'); $('carte').classList.remove('on'); joyBase.style.display = joyBouton.style.display = 'none'; entree.actif = false;
  const tot = qList.length, manches = joueur.manche || 0; let et = 1;
  if (mode === 'probleme') { et = gagne && joueur.etat === 'vit' ? 3 : manches >= 7 ? 2 : 1; if (gagne && joueur.etat === 'vit') score += 300; }
  else et = bonnesJ >= tot - 1 ? 3 : bonnesJ >= Math.ceil(tot * 0.6) ? 2 : 1;
  const classement = rangs(); const place = classement.findIndex(r => r.a.humain) + 1;
  const titre = mode === 'probleme' ? (gagne && joueur.etat === 'vit' ? (place === 1 ? 'Champion de La Réunion !' : 'Tu as tenu jusqu\'au bout !') : `Plouf à la question ${qIdx + 1} !`) : (et === 3 ? 'Zéro faute, bravo !' : et === 2 ? 'Bien joué !' : 'Courage, on réessaie !');
  $('titreFin').textContent = titre; $('scoreFin').textContent = Math.round(score); $('etoilesFin').textContent = '★'.repeat(et) + '☆'.repeat(3 - et);
  $('detailFin').textContent = mode === 'probleme' ? `${bonnesJ} bonne${bonnesJ > 1 ? 's' : ''} réponse${bonnesJ > 1 ? 's' : ''} · tu finis ${place}${place === 1 ? 'er' : 'e'} sur ${acteurs.length}` : `${bonnesJ} bonne${bonnesJ > 1 ? 's' : ''} réponse${bonnesJ > 1 ? 's' : ''} sur ${tot}`;
  $('classement').innerHTML = classement.map((r, i) => `<div class="${r.a.humain ? 'moi' : ''}"><span>${i + 1}. ${r.a.humain ? 'Toi' : r.a.nom}</span><span>${mode === 'probleme' ? (r.a.etat === 'vit' ? '🏆 sur la plateforme' : '💦 tombé') : r.a.bonnes + ' ✔'}</span></div>`).join('');
  const aApprendre = appris.slice(-4); $('appris').innerHTML = '<div class="fait"><b>📖 Tu as vu</b>' + aApprendre.map(x => `• ${x.x}`).join('<br>') + '</div>';
  const cle = mode; if (score > (save.best[cle] || 0)) save.best[cle] = Math.round(score); save.parties++; if (mode === 'defi') save.defi = jourNum(); sauver(); majMenuTexte();
  $('rejouer').textContent = mode === 'defi' ? 'Menu' : 'Rejouer'; $('fin').classList.remove('cache'); $('fin').classList.add('on'); sfx(et >= 2 ? 'victoire' : 'defaite', 0.7, 1); if (et >= 2) { evt('victoire', { points: Math.round(score) }); joueFx('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 1 }); }
  if (lt.actif && lt.actif()) lt.envoyerPartie({ score: Math.round(score), coupes: bonnesJ, precieux: 0, multi: et });
}

// ================================================================ entrée : glisser pour courir
const entree = { actif: false, id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
const cv = $('gl'), joyBase = $('joyBase'), joyBouton = $('joyBouton');
function pDown(e) { if (etat !== 'jeu' || pausee) return; audio(); entree.actif = true; entree.id = e.pointerId; entree.x0 = e.clientX; entree.y0 = e.clientY; entree.dx = entree.dy = 0; joyBase.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; joyBouton.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
function pMove(e) { if (!entree.actif || e.pointerId !== entree.id) return; let dx = e.clientX - entree.x0, dy = e.clientY - entree.y0; const m = Math.hypot(dx, dy), R = 56; if (m > R) { dx = dx / m * R; dy = dy / m * R; } entree.dx = dx / R; entree.dy = dy / R; joyBouton.style.left = (entree.x0 + dx) + 'px'; joyBouton.style.top = (entree.y0 + dy) + 'px'; }
function pUp(e) { if (e.pointerId !== entree.id) return; entree.actif = false; entree.dx = entree.dy = 0; joyBase.style.display = 'none'; joyBouton.style.display = 'none'; }
cv.addEventListener('pointerdown', pDown); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
const TOUCHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], q: [-1, 0], z: [0, -1] }, pressees = new Set();
addEventListener('keydown', e => { if (TOUCHES[e.key]) { pressees.add(e.key); e.preventDefault(); } }); addEventListener('keyup', e => pressees.delete(e.key));
function vecteurEntree() { let x = entree.dx, y = entree.dy; for (const k of pressees) { x += TOUCHES[k][0]; y += TOUCHES[k][1]; } const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : [x, y]; }

// ================================================================ mise à jour des acteurs
const BORNE = { x: ARENE.demi - 0.32, z: ARENE.demiZ - 0.3 };
function allerVers(a, tx, tz, vit, dt) { const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < 0.08) { a.vx *= 0.5; a.vz *= 0.5; return true; } const v = Math.min(vit, d / dt); a.vx = dx / d * v; a.vz = dz / d * v; return false; }
function pointDe(side) { return [side * rnd(1.3, 4.3), rnd(-3.3, 3.3)]; }
function majActeurs(dt) {
  for (const a of acteurs) {
    if (a.etat === 'vit') {
      let bouge = false;
      if (phase === 'depart') { const i = acteurs.filter(x => x.etat === 'vit').indexOf(a), n = acteurs.filter(x => x.etat === 'vit').length; allerVers(a, ((i % 2) - 0.5) * 0.7, -3.1 + (i + 0.5) * (6.2 / n), 6.5, dt); bouge = true; }
      else if (phase === 'question') {
        if (a.humain) { const [ix, iz] = vecteurEntree(); a.vx = ix * 4.7; a.vz = iz * 4.7; }
        else {
          if (tPhase > a.delai && !a.cible) a.cible = pointDe(a.side);
          if (a.suit && !a.change && tPhase > dureeQ * 0.45) { a.change = true; const cote = Math.abs(joueur.x) < ARENE.bande ? a.side : Math.sign(joueur.x); if (cote !== a.side) { a.side = cote; a.cible = pointDe(cote); } }
          if (a.cible) { if (allerVers(a, a.cible[0], a.cible[1], 3.4 + a.iq * 0.9, dt)) { if (Math.random() < dt * 0.7) a.cible = [clamp(a.cible[0] + rnd(-0.6, 0.6), a.side * 0.9, a.side * 4.4), clamp(a.cible[1] + rnd(-0.8, 0.8), -3.4, 3.4)]; } } else { a.vx *= 0.8; a.vz *= 0.8; }
        }
      } else { a.vx *= 0.7; a.vz *= 0.7; }
      // les personnages ne se traversent pas
      for (const b of acteurs) { if (b === a || b.etat !== 'vit') continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < 0.62 && d > 0.001) { const p = (0.62 - d) * 3; a.vx += dx / d * p; a.vz += dz / d * p; } }
      a.x = clamp(a.x + a.vx * dt, -BORNE.x, BORNE.x); a.z = clamp(a.z + a.vz * dt, -BORNE.z, BORNE.z);
      const v = Math.hypot(a.vx, a.vz); if (v > 0.25) { const cap = Math.atan2(a.vx, a.vz); let dd = cap - a.cap; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; a.cap += dd * Math.min(1, dt * 12); }
      a.anim += v * dt * 2.3; animer(a, v, dt);
      // la tuile sous les pieds s'effondre : on tombe
      if (phase === 'chute') { const t = tuileSous(a.x, a.z); if (t && t.tombe) { a.etat = 'chute'; a.vy = 1.5; a.rot.set(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2)); a.tombeAt = tPhase; if (a.humain) { vibrer(40); joueFx('secousse', { force: 0.12 }); } } }
    } else if (a.etat === 'chute') {
      a.vy -= 17 * dt; a.y += a.vy * dt; a.p.ref.rotation.x += a.rot.x * dt; a.p.ref.rotation.z += a.rot.z * dt; a.p.jambes.forEach((j, i) => j.rotation.x = Math.sin(tPhase * 22 + i * 3) * 1.1); a.p.bras.forEach((b, i) => b.rotation.z = (i ? 1 : -1) * 2.4 + Math.sin(tPhase * 24 + i) * 0.4);
      if (a.y < EAU - 0.5) { a.etat = 'nage'; a.nage = 0; a.y = -0.6; a.p.ref.rotation.set(0, 0, 0); a.p.jambes.forEach(j => j.rotation.x = 0); eclabousser(a.x, a.z, 20, 1.15); sfx('plouf', a.humain ? 0.9 : 0.5, rnd(0.9, 1.15)); const e = ecranDe(a.x, 0.6, a.z); popupEcran(a.humain ? 'Plouf !' : `${a.nom} : plouf !`, e.x, e.y - 8, a.humain ? '#ffd24a' : '#bfe9ff'); if (a.humain) cam.shake = 1; }
    } else if (a.etat === 'nage') {
      a.nage += dt; a.y = -0.62 + Math.sin(a.nage * 3.4 + a.anim) * 0.05; a.p.bras.forEach((b, i) => b.rotation.z = (i ? 1 : -1) * (1.3 + Math.sin(a.nage * 8 + i * 3) * 0.5)); a.p.ref.position.y = 0;
      if (a.elimine) { const k = clamp((a.nage - 1.0) / 1.0, 0, 1); a.p.g.scale.setScalar(Math.max(0.001, 1 - k)); if (k >= 1) a.p.g.visible = false; }
    }
    a.p.g.position.set(a.x, a.y, a.z); a.p.g.rotation.y = a.cap;
  }
}
function animer(a, v, dt) {
  const p = a.p, k = clamp(v / 4, 0, 1.3);
  p.jambes[0].rotation.x = Math.sin(a.anim) * 0.9 * k; p.jambes[1].rotation.x = -Math.sin(a.anim) * 0.9 * k;
  if (a.danse > 0) { a.danse -= dt; const s = Math.sin(a.danse * 9); p.ref.position.y = Math.abs(s) * 0.35; p.bras[0].rotation.z = -2.5 - s * 0.3; p.bras[1].rotation.z = 2.5 + s * 0.3; p.bras[0].rotation.x = p.bras[1].rotation.x = 0; p.ref.rotation.x = 0; }
  else { p.bras[0].rotation.x = -Math.sin(a.anim) * 0.8 * k; p.bras[1].rotation.x = Math.sin(a.anim) * 0.8 * k; p.bras[0].rotation.z = -0.12; p.bras[1].rotation.z = 0.12; p.ref.position.y = Math.abs(Math.sin(a.anim)) * 0.07 * k + Math.sin(performance.now() / 420 + a.nom.length) * 0.012; p.ref.rotation.x = 0.12 * k; }
  p.ref.rotation.z = 0; p.ref.rotation.y = 0; p.tete.rotation.x = 0;
}
function majTuiles(dt) {
  for (const t of tuiles) {
    if (t.monte >= 0) { t.monte = Math.min(1, t.monte + dt * 1.1); const e = 1 - Math.pow(1 - t.monte, 3); t.m.position.y = lerp(-1.7, t.base, e); t.m.scale.setScalar(lerp(0.7, 1, e)); if (t.monte >= 1) { t.monte = -1; t.m.position.y = t.base; t.m.scale.setScalar(1); } continue; }
    if (phase === 'chute' && !t.tombe && !t.tombee && t.side !== sideBon && tPhase >= t.t0) { t.tombe = true; t.vy = -0.4; }
    if (t.tombe) { t.vy -= 15 * dt; t.m.position.y += t.vy * dt; t.m.rotation.x += t.rot.x * dt; t.m.rotation.y += t.rot.y * dt; t.m.rotation.z += t.rot.z * dt; if (!t.splash && t.m.position.y < EAU) { t.splash = true; if (Math.random() < 0.55) eclabousser(t.m.position.x, t.m.position.z, 7, 0.8); } if (t.m.position.y < -2.2) { t.tombe = false; t.tombee = true; t.m.visible = false; } }
  }
}

// ================================================================ interface
function bandeau(txt, s = 1.2) { const b = $('bandeau'); b.textContent = txt; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), s * 1000); }
function flash(o) { const f = $('flash'); f.style.opacity = String(o); setTimeout(() => f.style.opacity = '0', 120); }
function popupEcran(txt, x, y, coul = '#ffe9a0', ms = 1100) { const e = document.createElement('div'); e.className = 'popup'; e.textContent = txt; e.style.cssText = `left:${x}px;top:${y}px;color:${coul};transition:transform ${ms}ms ease-out,opacity ${ms}ms ease-in`; document.body.appendChild(e); requestAnimationFrame(() => { e.style.transform = 'translate(-50%,-190%)'; e.style.opacity = '0'; }); setTimeout(() => e.remove(), ms + 60); }
const ecranDe = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; };
function majHud() { $('infoVie').textContent = mode === 'probleme' ? `👥 ${vivants} en lice` : `✅ ${bonnesJ} bonne${bonnesJ > 1 ? 's' : ''}`; $('infoScore').textContent = `⭐ ${Math.round(score)}`; $('btnIndice').textContent = `🐦 Coup de pouce · ${indicesRestants}`; }
function majLabels() { for (const a of acteurs) { if (!a.lab) continue; const e = ecranDe(a.x, a.y + 1.95, a.z); a.lab.style.transform = `translate(${e.x}px,${e.y}px) translate(-50%,-100%)`; a.lab.style.left = '0'; a.lab.style.top = '0'; a.lab.style.opacity = a.etat === 'vit' ? '1' : a.etat === 'nage' && mode !== 'probleme' ? '0.7' : '0.0'; } }
function majMenuTexte() { const jour = save.defi === jourNum(); $('defiJour').innerHTML = jour ? '🌅 Défi du jour ✓<small>Déjà fait, tu peux le refaire</small>' : '🌅 Défi du jour<small>Les mêmes 10 questions pour tous, aujourd\'hui</small>'; $('defiJour').querySelector('small')?.style.setProperty('display', 'block'); const b = save.best; $('recordMenu').textContent = `Meilleurs scores : ${b.trankil || 0} (tranquille) · ${b.probleme || 0} (problème) · ${save.parties} partie${save.parties > 1 ? 's' : ''}`; }
function persosMenu() { const c = $('persos'); c.innerHTML = ''; for (const [k, p] of Object.entries(PERSOS)) { const b = document.createElement('button'); b.className = 'perso zone-interactive' + (save.enfant === k ? ' on' : ''); b.innerHTML = `<i>${p.ic}</i>${p.nom}`; b.onclick = () => { save.enfant = k; sauver(); audio(); sfx('clic', 0.5, 1); persosMenu(); apercu(); }; c.appendChild(b); } }
function carnet() {
  const tot = QUESTIONS.length, ok = Object.keys(save.ok).length; $('carnetInfo').textContent = `${ok} question${ok > 1 ? 's' : ''} réussie${ok > 1 ? 's' : ''} sur ${tot}.`;
  const par = {}; for (const x of QUESTIONS) { const t = par[x.t] || (par[x.t] = { n: 0, ok: 0 }); t.n++; if (save.ok[x.id]) t.ok++; }
  let h = ''; for (const [k, t] of Object.entries(THEMES)) { const p = par[k] || { n: 0, ok: 0 }; h += `<div class="th"><div><span>${t.ic} ${t.nom}</span><span>${p.ok} / ${p.n}</span></div><i><b style="width:${p.n ? Math.round(p.ok / p.n * 100) : 0}%;background:${t.c}"></b></i></div>`; }
  const rec = save.recent.map(id => QUESTIONS.find(x => x.id === id)).filter(Boolean).slice(0, 8); if (rec.length) h += '<h3 style="font-family:Bangers,system-ui;letter-spacing:1px;color:#ffd24a;margin:14px 0 4px">Derniers savoirs</h3>' + rec.map(x => `<div class="fait"><b>${x.q}</b>${x.x}</div>`).join('');
  $('liste').innerHTML = h;
}
function fermerEcrans() { for (const id of ['pause', 'panCarnet', 'panSon', 'panCredits']) $(id).classList.add('cache'); }
function ouvrir(id) { fermerEcrans(); $(id).classList.remove('cache'); $(id).classList.add('on'); }
function fermer(id) { $(id).classList.add('cache'); $(id).classList.remove('on'); }

// ================================================================ caméra
const cam = { d: 17, shift: 0, shake: 0 };
function resize() {
  const W = innerWidth, H = innerHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  const a = W / H, tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), el = 1.12, portrait = H > W * 0.95;
  const zone = portrait ? 0.7 : 0.8;      // part de l'écran libre pour les plateformes (question en haut)
  const dW = (ARENE.demi + 1.1) / (tf * a), dH = ((ARENE.demiZ + 0.9) * Math.sin(el) / tf) / zone;
  cam.d = clamp(Math.max(dW, dH), 11, 40); cam.el = el;
  const visZ = 2 * cam.d * tf / Math.sin(el); cam.shift = portrait ? 0.105 * visZ : (H < 520 ? 0.35 : 0.6);
  if (typeof fx !== 'undefined' && fx && fx.redim) { try { fx.redim(); } catch (e) {} }
}
function majCamera(dt) {
  cam.shake = Math.max(0, cam.shake - dt * 2.5); const sx = (Math.random() - 0.5) * cam.shake * 0.25, sy = (Math.random() - 0.5) * cam.shake * 0.25;
  const tz = -cam.shift, d = cam.d, el = cam.el; camera.position.set(sx, d * Math.sin(el), tz + d * Math.cos(el) + sy); camera.lookAt(0, 0, tz);
  soleil.position.set(-6, 12, 6);
}

// ================================================================ boucle
let tTotal = 0, derniere = 0, dernierSec = -1;
function boucle(now) {
  const dt = clamp(((now || performance.now()) - (derniere || (now || performance.now()))) / 1000, 0, 0.05); derniere = now || performance.now();
  if (pausee || contextePerdu) return;
  tTotal += dt; eau.material.uniforms.uT.value = tTotal;
  if (etat === 'jeu') {
    tPhase += dt;
    if (phase === 'depart' && tPhase > 1.5) commencerQuestion();
    else if (phase === 'question') {
      tQ = Math.max(0, dureeQ - tPhase); const r = tQ / dureeQ; $('minBar').style.transform = `scaleX(${r})`; $('minBar').classList.toggle('urgent', tQ < 3);
      const sec = Math.ceil(tQ); if (tQ < 3.05 && sec !== dernierSec && sec > 0) { dernierSec = sec; sfx('tink', 0.5, 1.4 - sec * 0.12); const d = $('decompte'); d.textContent = sec; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
      if (tQ <= 0) lancerChute();
    } else if (phase === 'chute') { if (tPhase > 3.1) resoudre(); }
    else if (phase === 'reponse') { progressionCarte += dt; if (progressionCarte > 9) apresReponse(); }
  }
  majActeurs(dt); majTuiles(dt); majGouttes(dt); majLabels();
  // décor vivant
  for (const p of poissons) { p.a += p.v * dt; p.m.position.set(Math.cos(p.a) * p.r * 1.15, EAU + 0.025, Math.sin(p.a) * p.r * 0.75 * p.z); p.m.rotation.z = -p.a - (p.v > 0 ? Math.PI / 2 : -Math.PI / 2); }
  for (const o of oiseaux) { o.a += o.v * dt; o.g.position.set(Math.cos(o.a) * o.r, o.h + Math.sin(tTotal * 0.8 + o.ph) * 0.3, Math.sin(o.a) * o.r * 0.7); o.g.rotation.y = -o.a - Math.PI; o.g.rotation.z = 0.15; o.ailes.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(tTotal * 4 + o.ph) * 0.25); }
  { const pa = drapeauGeo.attributes.position, b = drapeau3d.userData.base; for (let i = 0; i < pa.count; i++) { const x0 = b[i * 3], y0 = b[i * 3 + 1]; pa.setZ(i, Math.sin(x0 * 4.2 - tTotal * 5) * 0.09 * (x0 + 0.75) / 1.5 + Math.sin(y0 * 3 + tTotal * 3) * 0.02); } pa.needsUpdate = true; drapeauGeo.computeVertexNormals(); }
  majCamera(dt); renderer.render(scene, camera);
}

// ================================================================ performances communes (KwFX Perf)
let contextePerdu = false, pauseAuto = false;
const perf = new GestionnairePerf({
  nom: JEU_ID, niveauInitial: QUALITE,
  surPause: () => { endormirAudio(actx); if (etat === 'jeu' && !pausee) { pauseAuto = true; mettreEnPause(); } },
  surReprise: () => { derniere = 0; resize(); },
  surQualite: (niveau) => { if (niveau < QUALITE) { QUALITE = niveau; renderer.setPixelRatio(ratioRendu()); renderer.shadowMap.enabled = QUALITE >= 1; soleil.castShadow = QUALITE >= 1; resize(); } },
});
perf.surveillerContexte($('gl'), {
  perdu: () => { contextePerdu = true; if (etat === 'jeu') mettreEnPause(); },
  restaure: () => { contextePerdu = false; derniere = 0; resize(); },
  secours: () => afficherSecours({ texte: "L'appareil a libéré la mémoire graphique pendant la pause. Reviens au menu pour relancer une partie.", action: () => location.reload() }),
});
function mettreEnPause() { if (etat !== 'jeu' || pausee) return; pausee = true; $('pause').classList.remove('cache'); $('pause').classList.add('on'); }

// ================================================================ boutons
const clic = f => (e) => { audio(); sfx('clic', 0.5, 1); f(e); };
$('jouer').onclick = clic(() => demarrer('probleme')); $('jouerZen').onclick = clic(() => demarrer('trankil')); $('defiJour').onclick = clic(() => demarrer('defi'));
$('suivant').onclick = clic(() => { if (phase === 'reponse') apresReponse(); });
$('btnIndice').onclick = indice; $('btnPause').onclick = clic(mettreEnPause);
$('reprendre').onclick = clic(() => { pausee = false; pauseAuto = false; derniere = 0; fermer('pause'); });
$('finirPartie').onclick = clic(() => { pausee = false; fermer('pause'); finDePartie(false); });
$('ouvrirCarnet').onclick = clic(() => { carnet(); ouvrir('panCarnet'); }); $('fermerCarnet').onclick = clic(() => fermer('panCarnet'));
$('ouvrirSon').onclick = clic(() => { $('rVol').value = Math.round(volume * 100); ouvrir('panSon'); }); $('fermerSon').onclick = clic(() => { fermer('panSon'); sauver(); });
$('rVol').oninput = e => { volume = e.target.value / 100; save.son = +e.target.value; coupe = false; majSon(); };
$('ouvrirCredits').onclick = clic(() => ouvrir('panCredits')); $('fermerCredits').onclick = clic(() => fermer('panCredits'));
$('btnSon').onclick = () => { audio(); coupe = !coupe; majSon(); };
$('rejouer').onclick = clic(() => { if (mode === 'defi') return versMenu(); demarrer(mode); });
$('menuFin').onclick = clic(versMenu);
function versMenu() { etat = 'menu'; phase = ''; document.body.classList.remove('enjeu'); $('fin').classList.add('cache'); $('fin').classList.remove('on'); $('menu').classList.add('on'); fermerEcrans(); majMenuTexte(); apercu(); lt.cacherGains && lt.cacherGains(); }
$('retour').onclick = () => { try { history.length > 1 ? history.back() : (location.href = '../../'); } catch (e) { location.href = '../../'; } };
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && etat === 'jeu') mettreEnPause(); });

// aperçu derrière le menu : les personnages font la queue sur la bande centrale
function apercu() { creerActeurs(); phase = ''; etat = 'menu'; const n = acteurs.length; acteurs.forEach((a, i) => { a.x = (i % 2 ? 1 : -1) * rnd(1.4, 3.6); a.z = -3 + (i + 0.5) * (6 / n); a.cap = rnd(-0.6, 0.6) + Math.PI * (a.x < 0 ? 0.0 : 0.0); a.danse = 0; }); tuiles.forEach(t => { t.tombe = false; t.tombee = false; t.m.visible = true; t.m.position.y = t.base; t.m.rotation.set(0, 0, 0); t.m.scale.setScalar(1); t.m.position.x = t.cx; t.m.position.z = t.cz; t.monte = -1; }); document.body.classList.remove('enjeu'); acteurs.forEach(a => a.lab.style.display = 'none'); }
persosMenu(); majMenuTexte(); majSon(); resize(); apercu();
perf.boucle(boucle);
$('charge').classList.add('vide'); setTimeout(() => $('charge').remove(), 700);
window.__kz = { demarrer, indice, etat: () => ({ etat, phase, qIdx, tPhase, tQ, mode, sideBon, score, bonnesJ, vivants, joueur: joueur && { x: joueur.x, z: joueur.z, etat: joueur.etat } }), joueur: () => joueur, acteurs: () => acteurs, camera, scene, resize, aller: (x, z) => { if (joueur) { joueur.x = x; joueur.z = z; } }, forcer: (p) => { phase = p; tPhase = 0; }, resoudre, apresReponse, QUESTIONS };
