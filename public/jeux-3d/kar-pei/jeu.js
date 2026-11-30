// =====================================================================
// KAR PÉI - jeu de tri façon « Bus Jam / Bus Fever »
// À la gare routière, chaque voyageur a sa destination (Saint-Denis,
// Saint-Pierre, Saint-Paul…). Fais monter chacun dans le bon car jaune.
// Un voyageur ne peut sortir de la foule que si un passage est libre.
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, toile, grain, melanger, attendre, qualite } from '../commun/kwelafe.js';
import { kar, personnage, kaz, montagnes, cocotier, etiquette, ombrer } from '../commun/decor.js';

const VILLES = [
  { nom: 'Saint-Denis', couleur: '#1f6fd1' },
  { nom: 'Saint-Pierre', couleur: '#e8402a' },
  { nom: 'Saint-Paul', couleur: '#2fa84f' },
  { nom: 'Saint-Benoît', couleur: '#8e44ad' },
  { nom: 'Saint-André', couleur: '#ff8c1a' },
  { nom: 'Saint-Louis', couleur: '#13a6b8' },
];
const CASE = 1.05, PLACES_BANC = 5, PLACES_KAR = 3;
let COLS = 6, ROWS = 6;
let niveau = stock.lire('kar-niveau', 1);
let cellules = [], voyageurs = [], banc = [], fileKars = [], karActuel = null, fini = false, bancMax = 0;

const monde = creerMonde({
  soleil: { elevation: 42, azimut: 210, intensite: 2.4 },
  ombre: { taille: 14 },
  brouillard: { couleur: 0xcfe6f3, pres: 60, loin: 220 },
  cadrer(cam, ratio) {
    const w = COLS * CASE + 3.5, d = ROWS * CASE + 7;
    const large = ratio > 1.5; // paysage : on recule et on regarde plus loin pour voir le car, l'arrêt, le flamboyant et la kaz
    const dist = Math.max(d * 0.85, (w / ratio) * 1.0) + (large ? 4.5 : 2);
    cam.position.set(0, dist * 0.72, dist * 0.72);
    cam.lookAt(0, 0, large ? -3.6 : -1.6);
  },
});
const { scene } = monde;
const zBus = () => -(ROWS * CASE) / 2 - 3.4;
const zBanc = () => -(ROWS * CASE) / 2 - 1.3;


// ---------- Modèles 3D propres à Kar Péi ----------
const Std = o => new THREE.MeshStandardMaterial(o);
const boite = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

/** Car jaune du réseau interurbain : roues repérées pour tourner quand il roule */
function carJaune(v) {
  const obj = kar(v.nom, v.couleur);
  const noir = Std({ color: 0x1b1b1b, roughness: 0.7 }), blanc = Std({ color: 0xf4f4f0, roughness: 0.5 });
  obj.add(boite(0.1, 0.14, 1.2, noir, 2.36, 0.34, 0));                // pare-chocs avant
  obj.add(boite(0.1, 0.14, 1.2, noir, -2.36, 0.34, 0));               // pare-chocs arrière
  for (const z of [-0.4, 0.4]) {
    const ph = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), Std({ color: 0xfff3b0, emissive: 0xffe28a, emissiveIntensity: 1.2 }));
    ph.scale.set(0.5, 1, 1); ph.position.set(2.34, 0.62, z); obj.add(ph);
    const feu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), Std({ color: 0xd22020, emissive: 0x801010, emissiveIntensity: 0.8 }));
    feu.scale.set(0.5, 1, 1); feu.position.set(-2.34, 0.62, z); obj.add(feu);
  }
  obj.add(boite(0.9, 0.1, 0.6, blanc, -0.9, 1.9, 0)); obj.add(boite(0.7, 0.1, 0.5, blanc, 0.8, 1.9, 0)); // climatisation sur le toit
  for (const s of [-1, 1]) {
    const retro = boite(0.06, 0.32, 0.1, noir, 2.1, 1.1, s * 0.7); obj.add(retro);       // rétroviseurs
    const porte = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.15), Std({ color: 0x0b1620, roughness: 0.1, metalness: 0.4 }));
    porte.position.set(1.6, 0.85, s * 0.6); if (s < 0) porte.rotation.y = Math.PI; obj.add(porte);   // porte d'accès
    const marque = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.2), Std({ map: toile(256, 40, (c, w, h) => { c.fillStyle = '#ffc400'; c.fillRect(0, 0, w, h); c.fillStyle = '#10204a'; c.font = '900 30px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CAR JAUNE', w / 2, h / 2 + 2); }) }));
    marque.position.set(-1.2, 0.36, s * 0.592); if (s < 0) marque.rotation.y = Math.PI; obj.add(marque);
  }
  // roues : repérées, avec des rayons visibles pour voir qu'elles tournent
  obj.userData.roues = [];
  obj.traverse(m => {
    const p = m.geometry && m.geometry.type === 'CylinderGeometry' ? m.geometry.parameters : null;
    if (!p) return;
    m.userData.rayon = p.radiusTop; obj.userData.roues.push(m);
    const largeur = p.height;
    if (p.radiusTop > 0.25) { // pneu : crampons
      for (let i = 0; i < 6; i++) { const c = boite(0.07, 0.09, largeur + 0.01, Std({ color: 0x2c2c2c }), 0, 0, 0); const a = i * Math.PI / 3; c.position.set(Math.cos(a) * p.radiusTop, Math.sin(a) * p.radiusTop, 0); c.rotation.z = a; m.add(c); }
    } else { // jante : 5 rayons
      for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) { const r = boite(p.radiusTop * 1.9, 0.035, 0.015, Std({ color: 0x555a60, metalness: 0.6 }), 0, 0, sz * (largeur / 2 + 0.006)); r.rotation.z = i * Math.PI / 5; m.add(r); }
    }
  });
  return obj;
}
/** déplace le car en x et fait tourner les roues de la bonne distance */
function rouler(obj, x) {
  const dx = x - obj.position.x; obj.position.x = x;
  for (const r of obj.userData.roues) r.rotation.z -= dx / r.userData.rayon;
}

/** Voyageur 3D : chapeau de paille ; rouge = bertel (sac à bretelles en vacoa) ; violet = sac en jute */
function voyageur3D(ville) {
  const obj = personnage(new THREE.Color(VILLES[ville].couleur).getHex(), true);
  const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.035, 16), Std({ color: VILLES[ville].couleur, roughness: 0.6 }));
  ruban.position.y = 1.0; obj.add(ruban); // ruban du chapeau
  if (ville === 1) { // bertel
    const vacoa = Std({ color: 0xb98a4a, roughness: 0.95 });
    obj.add(boite(0.3, 0.38, 0.14, vacoa, 0, 0.5, -0.24));
    obj.add(boite(0.3, 0.05, 0.15, Std({ color: 0x8a6a34, roughness: 0.95 }), 0, 0.64, -0.24));
    for (const x of [-0.11, 0.11]) obj.add(boite(0.04, 0.4, 0.04, vacoa, x, 0.55, -0.17)); // bretelles
  } else if (ville === 3) { // sac en jute
    const jute = Std({ color: 0xc8a96a, roughness: 1 });
    const sac = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.34, 10), jute); sac.position.set(0.27, 0.34, 0.04); sac.rotation.z = -0.1; obj.add(sac);
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 12), Std({ color: 0x7a5a30 })); col.rotation.x = Math.PI / 2; col.position.set(0.27, 0.52, 0.04); obj.add(col);
    obj.add(boite(0.03, 0.34, 0.03, jute, 0.2, 0.7, 0.03)); // anse sur l'épaule
  }
  return obj;
}

/** Arrêt de bus avec abribus, comme sur les routes de La Réunion (ouvert côté -z, vers le car) */
function arretBus() {
  const g = new THREE.Group();
  const metal = Std({ color: 0x4a5560, metalness: 0.5, roughness: 0.5 });
  g.add(boite(3.2, 0.1, 1.5, Std({ color: 0xb9b4a8, roughness: 0.9 }), 0, 0.05, 0));
  for (const [x, z] of [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.6], [1.4, 0.6]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), metal); p.position.set(x, 1.3, z); g.add(p); }
  const toit = boite(3.5, 0.1, 1.8, Std({ color: 0xffc400, roughness: 0.4 }), 0, 2.55, 0.02); toit.rotation.x = 0.05; g.add(toit);
  g.add(boite(3.5, 0.06, 0.1, Std({ color: 0x10204a }), 0, 2.46, -0.9));
  const verre = Std({ color: 0x9fd4e6, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide });
  g.add(boite(2.8, 1.5, 0.03, verre, 0, 1.4, 0.6));
  for (const x of [-1.4, 1.4]) g.add(boite(0.03, 1.5, 1.1, verre, x, 1.4, 0.03));
  g.add(boite(2.2, 0.07, 0.42, Std({ color: 0x8a5a30, roughness: 0.8 }), 0, 0.55, 0.32));
  for (const x of [-0.95, 0.95]) g.add(boite(0.06, 0.5, 0.36, metal, x, 0.3, 0.32));
  const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 8), metal); poteau.position.set(1.95, 1.55, -0.7); g.add(poteau);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), Std({ map: toile(256, 256, (c, w, h) => {
    c.fillStyle = '#ffc400'; c.fillRect(0, 0, w, h); c.strokeStyle = '#10204a'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#10204a'; c.font = '900 50px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('CAR', w / 2, 70); c.fillText('JAUNE', w / 2, 128);
    c.fillStyle = '#10204a'; c.fillRect(62, 160, 132, 50); c.fillStyle = '#ffc400'; c.fillRect(70, 168, 28, 20); c.fillRect(104, 168, 28, 20); c.fillRect(138, 168, 28, 20);
    c.fillStyle = '#10204a'; c.beginPath(); c.arc(86, 214, 9, 0, 7); c.arc(170, 214, 9, 0, 7); c.fill();
  }) }));
  plaque.position.set(1.95, 2.95, -0.7 - 0.05); plaque.rotation.y = Math.PI; g.add(plaque);
  const plaque2 = plaque.clone(); plaque2.position.z = -0.7 + 0.05; plaque2.rotation.y = 0; g.add(plaque2);
  return ombrer(g);
}

/** Flamboyant (Delonix regia) : tronc gris lisse, couronne en parasol de feuillage plumeux, fleurs rouge orangé à 5 pétales, gousses brunes */
function flamboyantFleuri(ech = 1) {
  const g = new THREE.Group();
  const bois = Std({ color: 0x7d6e5e, roughness: 0.95 });
  const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 2.3, 10), bois); tronc.position.y = 1.15; g.add(tronc);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 2.6, 7), bois);
    b.position.set(Math.cos(a) * 0.9, 3.0, Math.sin(a) * 0.9); b.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); g.add(b);
  }
  const R = 3.5, haut = r => 3.5 + (1 - r / R) * 0.7;
  const nF = [160, 300, 440][qualite], feuil = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), Std({ roughness: 0.8 }), nF);
  const M = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < nF; i++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R, s = 0.7 + Math.random() * 0.7;
    M.compose(new THREE.Vector3(Math.cos(a) * r, haut(r) + (Math.random() - 0.5) * 0.35, Math.sin(a) * r), Q.identity(), new THREE.Vector3(s, s * 0.5, s));
    feuil.setMatrixAt(i, M); feuil.setColorAt(i, C.setHSL(0.24 + Math.random() * 0.06, 0.55, 0.34 + Math.random() * 0.14));
  }
  g.add(feuil);
  // fleur : 5 pétales ondulés (contour polaire), lisse et plate, posée sur le feuillage
  const pts = []; for (let k = 0; k < 60; k++) { const t = (k / 60) * 6.283, rr = 0.1 + 0.12 * Math.abs(Math.cos(2.5 * t)); pts.push(new THREE.Vector2(Math.cos(t) * rr, Math.sin(t) * rr)); }
  const geoF = new THREE.ShapeGeometry(new THREE.Shape(pts)); geoF.rotateX(-Math.PI / 2);
  const pet = [new THREE.Vector2(0, 0)]; for (let k = 0; k <= 16; k++) { const t = (k / 16) * 6.283; pet.push(new THREE.Vector2(Math.cos(t) * 0.06, Math.sin(t) * 0.1)); }
  const geoS = new THREE.ShapeGeometry(new THREE.Shape(pet.slice(1))); geoS.rotateX(-Math.PI / 2);
  const nFl = [320, 560, 820][qualite];
  const fleurs = new THREE.InstancedMesh(geoF, Std({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6, emissive: 0x3a0800 }), nFl);
  const etendards = new THREE.InstancedMesh(geoS, Std({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.6 }), nFl);
  for (let i = 0; i < nFl; i++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (R + 0.2), s = 0.8 + Math.random() * 0.8;
    const pos = new THREE.Vector3(Math.cos(a) * r, haut(r) + 0.3 + Math.random() * 0.15, Math.sin(a) * r);
    Q.setFromEuler(E.set((Math.random() - .5) * 0.5, Math.random() * 6.283, (Math.random() - .5) * 0.5));
    M.compose(pos, Q, new THREE.Vector3(s, s, s)); fleurs.setMatrixAt(i, M);
    fleurs.setColorAt(i, C.setHSL(0.005 + Math.random() * 0.04, 0.92, 0.42 + Math.random() * 0.1));
    M.compose(pos.clone().add(new THREE.Vector3(0, 0.012, 0)), Q, new THREE.Vector3(s, s, s)); etendards.setMatrixAt(i, M);
    etendards.setColorAt(i, C.set(Math.random() < 0.5 ? 0xfff0d0 : 0xffd9a0)); // pétale dressé strié de blanc et de jaune
  }
  g.add(fleurs); g.add(etendards);
  const gousse = Std({ color: 0x3a2a1c, roughness: 0.8 });
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, r = 1.2 + Math.random() * 2.1, p = boite(0.1, 0.8, 0.16, gousse, Math.cos(a) * r, haut(r) - 0.4, Math.sin(a) * r); p.rotation.set(0.1, a, 0.15); g.add(p); }
  const tombe = Std({ color: 0xd8321c, roughness: 0.8 });
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = 0.8 + Math.random() * 3.6, f = new THREE.Mesh(new THREE.CircleGeometry(0.09 + Math.random() * 0.05, 6), tombe); f.rotation.x = -Math.PI / 2; f.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r); g.add(f); } // pétales tombés
  g.scale.setScalar(ech);
  return ombrer(g, true, false);
}

// ---------- Décor de la gare routière ----------
const texPave = toile(256, 256, (c, w, h) => {
  c.fillStyle = '#a99f8e'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w + 32; x += 32) {
    const v = 150 + Math.random() * 25; c.fillStyle = `rgb(${v},${v - 8},${v - 20})`; c.fillRect(x - 15, y + 1, 30, 30);
  }
  grain(c, w, h, 16);
}, { repeter: [12, 12] });
const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: texPave, roughness: 0.9 }));
sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
const voie = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.4), new THREE.MeshStandardMaterial({ color: 0x41454a, roughness: 0.9 }));
voie.rotation.x = -Math.PI / 2; voie.position.y = 0.01; scene.add(voie);
const bordure = new THREE.Mesh(new THREE.BoxGeometry(80, 0.18, 0.3), new THREE.MeshStandardMaterial({ color: 0xeeeeee }));
bordure.receiveShadow = true; scene.add(bordure);
const decor = new THREE.Group(); scene.add(decor);
function placerDecor() {
  decor.clear();
  voie.position.z = zBus(); bordure.position.set(0, 0.09, zBus() + 1.85);
  // panneau de la gare de l'autre côté de la voie (ne cache pas le car)
  const abri = new THREE.Group();
  const matP = new THREE.MeshStandardMaterial({ color: 0x2f6f5b, metalness: 0.4, roughness: 0.5 });
  for (const x of [-1.8, 1.8]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), matP); p.position.set(x, 1.6, zBus() - 2.3); abri.add(p); }
  decor.add(ombrer(abri));
  const panneau = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.7), new THREE.MeshStandardMaterial({
    map: toile(512, 96, (c, w, h) => { c.fillStyle = '#10204a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc928'; c.font = '800 52px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GARE ROUTIÈRE', w / 2, h / 2 + 3); }),
  }));
  panneau.position.set(0, 3.0, zBus() - 2.25); decor.add(panneau);
  // places du banc
  for (let i = 0; i < PLACES_BANC; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    p.position.copy(placeBanc(i)).setY(0.03); p.receiveShadow = true; decor.add(p);
  }
  // fond : flamboyants, kaz, cocotiers, montagnes
  const f1 = flamboyantFleuri(0.8); f1.position.set(-5.4, 0, zBus() - 8); decor.add(f1); // à gauche de la kaz créole
  const f2 = flamboyantFleuri(0.7); f2.position.set(8.5, 0, zBus() - 5); decor.add(f2);
  const arret = arretBus(); arret.position.set(-4.2, 0, zBus() + 2.9); arret.scale.setScalar(0.8); decor.add(arret);
  const k = kaz({ mur: '#f6d06a', toit: '#b8352a', volets: '#2f8f5b' }); k.position.set(1, 0, zBus() - 8); k.scale.setScalar(0.9); decor.add(k);
  const k2 = kaz({ mur: '#8fd3e8', toit: '#5b6770', volets: '#ffffff', varangue: false }); k2.position.set(-14, 0, zBus() - 9); k2.rotation.y = 0.4; decor.add(k2);
  for (const [x, z] of [[12, 2], [-12, 1], [13, -3]]) { const c = cocotier(6, 0.7); c.position.set(x, 0, z); decor.add(c); }
  const m = montagnes(260, 45, 3); m.position.set(0, -0.5, zBus() - 75); decor.add(m);
}
function placeBanc(i) { return new THREE.Vector3((i - (PLACES_BANC - 1) / 2) * 1.1, 0, zBanc()); }
function versMonde(c, r) { return new THREE.Vector3((c - (COLS - 1) / 2) * CASE, 0, (r - (ROWS - 1) / 2) * CASE); }

// ---------- Génération du niveau ----------
function lancerNiveau() {
  voyageurs.forEach(v => scene.remove(v.obj)); banc.forEach(v => v && scene.remove(v.obj));
  if (karActuel) scene.remove(karActuel.obj);
  fileKars.forEach(k => k.obj && scene.remove(k.obj));
  const nbVilles = Math.min(3 + Math.floor((niveau - 1) / 2), 6);
  COLS = 6; ROWS = Math.min(5 + Math.floor(niveau / 3), 8);
  monde.redimensionner(); placerDecor();
  const total = COLS * ROWS;
  const nbObstacles = Math.min(Math.floor(niveau / 2), 5);
  let nbVoyageurs = Math.floor((total - nbObstacles) / 3) * 3;
  nbVoyageurs = Math.min(nbVoyageurs, nbVilles * 3 * Math.ceil(nbVoyageurs / (nbVilles * 3)));
  // répartition par ville en multiples de 3
  const parVille = new Array(nbVilles).fill(0);
  for (let i = 0; i < nbVoyageurs / 3; i++) parVille[i % nbVilles] += 3;
  const sacs = [];
  parVille.forEach((n, v) => { for (let i = 0; i < n; i++) sacs.push(v); });
  melanger(sacs);
  cellules = []; voyageurs = []; banc = new Array(PLACES_BANC).fill(null); fini = false; bancMax = 0;
  const positions = melanger([...Array(total).keys()]);
  const obstacles = new Set(positions.slice(0, nbObstacles).filter(i => Math.floor(i / COLS) > 0));
  let k = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    if (obstacles.has(i)) {
      const bac = new THREE.Group();
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.85), new THREE.MeshStandardMaterial({ color: 0xb06a3c, roughness: 0.8 }));
      pot.position.y = 0.25; bac.add(pot);
      const plante = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0x3f8a35, roughness: 0.8 }));
      plante.position.y = 0.75; bac.add(plante);
      bac.position.copy(versMonde(c, r)); scene.add(ombrer(bac)); voyageurs.push({ obstacle: true, obj: bac });
      cellules[i] = 'X';
    } else if (k < sacs.length) {
      const ville = sacs[k++];
      const obj = voyageur3D(ville);
      const disque = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshStandardMaterial({ color: VILLES[ville].couleur, roughness: 0.6 }));
      disque.rotation.x = -Math.PI / 2; disque.position.y = 0.015; obj.add(disque);
      obj.position.copy(versMonde(c, r));
      obj.rotation.y = Math.PI + (Math.random() - .5) * 0.6;
      const v = { ville, c, r, obj };
      obj.traverse(m => { m.userData.voyageur = v; });
      scene.add(obj); voyageurs.push(v); cellules[i] = v;
      const y0 = Math.random() * 0.4;
      anime(0.5 + Math.random() * 0.3, t => { obj.scale.setScalar(t); }, ease.rebond);
      v.y0 = y0;
    }
  }
  // ordre des cars : villes dont les voyageurs sont les plus proches du quai d'abord (avec un peu de hasard)
  const moyenne = parVille.map((n, v) => { const l = voyageurs.filter(x => x.ville === v); return l.reduce((s, x) => s + x.r, 0) / l.length + Math.random() * 1.5; });
  const restants = parVille.map(n => n / PLACES_KAR);
  fileKars = [];
  while (restants.some(n => n > 0)) {
    const ordre = restants.map((n, v) => v).filter(v => restants[v] > 0).sort((a, b) => moyenne[a] - moyenne[b] + (Math.random() - .5) * 2.2);
    const v = ordre[0]; restants[v]--; moyenne[v] += 1.2;
    fileKars.push({ ville: v });
  }
  ui.maj('niveau', niveau); majCompteur();
  karActuel = null;
  arriveeKar();
}
function majCompteur() { ui.maj('kars', fileKars.length + (karActuel ? 1 : 0)); }

// ---------- Les cars ----------
async function arriveeKar() {
  if (!fileKars.length) { karActuel = null; return; }
  const info = fileKars.shift();
  const v = VILLES[info.ville];
  const obj = carJaune(v);
  obj.position.set(-30, 0, zBus());
  // pastilles de places au-dessus du car
  const places = [];
  for (let i = 0; i < PLACES_KAR; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 0.4 }));
    p.position.set(-0.45 + i * 0.45, 2.35, 0); obj.add(p); places.push(p);
  }
  const nom = etiquette(v.nom, { fond: v.couleur, largeur: 2.6, police: 60 });
  nom.position.set(0, 2.95, 0); nom.rotation.x = -0.75; obj.add(nom);
  scene.add(obj);
  karActuel = { ...info, obj, places, montes: 0, reserves: 0, pret: false };
  majCompteur();
  son.moteur();
  await anime(1.1, k => { rouler(obj, -30 * (1 - k)); }, ease.sortie);
  karActuel.pret = true;
  // les voyageurs du banc qui vont dans cette ville montent tout de suite
  for (let i = 0; i < PLACES_BANC; i++) {
    const p = banc[i];
    if (p && p.ville === karActuel.ville && karActuel.reserves < PLACES_KAR) {
      banc[i] = null; karActuel.reserves++;
      monter(p, [p.obj.position.clone()]);
      await attendre(0.12);
    }
  }
}
async function monter(p, chemin) {
  const k = karActuel;
  const porte = new THREE.Vector3(1.6, 0, zBus() + 0.9);
  await marcher(p, [...chemin, porte]);
  await anime(0.2, t => { p.obj.scale.setScalar(1 - t); p.obj.position.z = porte.z - t * 0.6; });
  scene.remove(p.obj);
  k.places[k.montes].material = new THREE.MeshStandardMaterial({ color: VILLES[k.ville].couleur, emissive: VILLES[k.ville].couleur, emissiveIntensity: 1.6 });
  k.montes++;
  son.pop();
  monde.particules.jet(k.obj.position.clone().add(new THREE.Vector3(-0.45 + (k.montes - 1) * 0.45, 2.35, 0)), VILLES[k.ville].couleur, { n: 12, vitesse: 2.5, vie: 0.6, eclat: 2 });
  if (k.montes === PLACES_KAR) {
    son.succes();
    await attendre(0.25);
    son.moteur();
    const x0 = k.obj.position.x;
    anime(1.0, t => { rouler(k.obj, x0 + t * 32); }, ease.entree).then(() => scene.remove(k.obj));
    karActuel = null; majCompteur();
    await attendre(0.35);
    if (!fileKars.length) { victoire(); return; }
    arriveeKar();
  }
}
async function marcher(p, points) {
  for (const pt of points) {
    const depart = p.obj.position.clone();
    const d = depart.distanceTo(pt);
    if (d < 0.01) continue;
    p.obj.rotation.y = Math.atan2(pt.x - depart.x, pt.z - depart.z);
    await anime(d / 7, t => { p.obj.position.lerpVectors(depart, pt, t); p.obj.position.y = Math.abs(Math.sin(t * d * 3)) * 0.12; }, ease.lin);
  }
  p.obj.position.y = 0;
}

// ---------- Chemin dans la foule (parcours en largeur) ----------
function chemin(depart) {
  const prev = new Map(), file = [[depart.c, depart.r]], cle = (c, r) => c + ',' + r;
  prev.set(cle(depart.c, depart.r), null);
  while (file.length) {
    const [c, r] = file.shift();
    if (r === 0) { // sortie vers le quai
      const pts = []; let k = cle(c, r);
      while (k) { const [cc, rr] = k.split(',').map(Number); pts.unshift(versMonde(cc, rr)); k = prev.get(k); }
      pts.push(versMonde(c, -1));
      return pts;
    }
    for (const [dc, dr] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS || prev.has(cle(nc, nr))) continue;
      if (cellules[nr * COLS + nc]) continue;
      prev.set(cle(nc, nr), cle(c, r)); file.push([nc, nr]);
    }
  }
  return null;
}

// ---------- Toucher un voyageur ----------
monde.renderer.domElement.addEventListener('pointerdown', async e => {
  if (fini) return;
  const cibles = voyageurs.filter(v => !v.obstacle && !v.parti).map(v => v.obj);
  const hit = monde.toucher(e, cibles);
  if (!hit) return;
  const p = hit.object.userData.voyageur;
  if (!p || p.parti) return;
  const pts = chemin(p);
  if (!pts) {
    son.erreur();
    const x0 = p.obj.position.x;
    anime(0.35, t => { p.obj.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t); });
    return;
  }
  pts.shift(); // la case de départ
  const versKar = karActuel && karActuel.pret && karActuel.ville === p.ville && karActuel.reserves < PLACES_KAR;
  if (!versKar && banc.indexOf(null) < 0) { defaite(); return; }
  p.parti = true; cellules[p.r * COLS + p.c] = null;
  if (versKar) {
    karActuel.reserves++;
    monter(p, pts);
  } else {
    const libre = banc.indexOf(null);
    banc[libre] = p;
    son.clic();
    await marcher(p, [...pts, placeBanc(libre)]);
    p.obj.rotation.y = 0;
    bancMax = Math.max(bancMax, banc.filter(Boolean).length);
    // si le car attendu est arrivé entre-temps
    if (karActuel && karActuel.pret && karActuel.ville === p.ville && karActuel.reserves < PLACES_KAR && banc[libre] === p) {
      banc[libre] = null; karActuel.reserves++; monter(p, [p.obj.position.clone()]);
    } else if (banc.every(Boolean)) {
      ui.bulle('Quai plein !', '#ff8c1a');
    }
  }
});

async function victoire() {
  if (fini) return; fini = true;
  son.victoire();
  monde.particules.confettis(new THREE.Vector3(0, 2.5, zBanc()), 90);
  const etoiles = bancMax <= 2 ? 3 : bancMax <= 4 ? 2 : 1;
  niveau++; stock.ecrire('kar-niveau', niveau);
  await ui.ecran({ titre: 'Tout le monde est parti !', sousTitre: `Niveau ${niveau - 1} réussi`, etoiles, texte: 'Les cars jaunes roulent vers toute l’île.', boutons: [{ id: 'ok', texte: 'Niveau suivant' }] });
  lancerNiveau();
}
async function defaite() {
  if (fini) return; fini = true;
  son.erreur();
  await ui.ecran({ titre: 'Le quai est plein !', texte: 'Plus de place pour attendre. Fais d’abord sortir les voyageurs du car qui est à quai.', boutons: [{ id: 'ok', texte: 'Réessayer' }] });
  lancerNiveau();
}

ui.init({ titre: 'Kar Péi' });
ui.stat('niveau', 'Niveau', niveau);
ui.stat('kars', 'Cars', 0);
son.ambiance('ville');
lancerNiveau();
ui.chargementFini();
ui.ecran({
  titre: 'Kar Péi', sousTitre: 'La gare routière est pleine de voyageurs',
  texte: 'Touche un voyageur pour le faire sortir de la foule. S’il va dans la ville du car à quai, il monte. Sinon, il attend sur une des 5 places du quai. Si le quai est plein, c’est perdu !',
  info: 'Les cars jaunes du réseau interurbain relient les grandes villes de l’île : Saint-Denis, Saint-Paul, Saint-Pierre, Saint-Benoît, Saint-André, Saint-Louis…',
  boutons: [{ id: 'ok', texte: 'Jouer' }],
});
