// =====================================================================
// ZOIZODOKU - sudoku 6 x 6 façon « Meowdoku », avec les oiseaux de La Réunion
// Chaque ligne, chaque colonne et chaque bloc de 2 x 3 doit contenir
// les six oiseaux une seule fois.
// =====================================================================
import { THREE, creerMonde, anime, ease, son, ui, stock, toile, textureOuRepli, melanger, protegerZones, surAppui, attendre } from '../commun/kwelafe.js';
import { texPlanches, ombrer, bruit2 } from '../commun/decor.js';
import { creerLetchiPrecieux, environnementBijoutier, briserLetchi, cadencePrecieux } from '../commun/letchi-precieux.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';

// ---------- Les six oiseaux (noms usuels à La Réunion) ----------
const OISEAUX = [
  { id: 'tectec', nom: 'Tec-tec', latin: 'Saxicola tectes', corps: '#6b4f3a', tete: '#1b1612', ventre: '#e08a46', aile: '#4a3828', bec: '#151515', sourcil: '#ffffff', fond: '#f3dcc0',
    info: 'Le tec-tec est un petit oiseau endémique des hauts de l’île. Très curieux, il accompagne souvent les randonneurs sur les sentiers.' },
  { id: 'zoizoblan', nom: 'Zoizo blan', latin: 'Zosterops borbonicus', corps: '#8a7b6a', tete: '#9aa1a8', ventre: '#e9e4dc', aile: '#6e604f', bec: '#2a2a2a', anneau: '#ffffff', fond: '#e6e9ee',
    info: 'Le zoizo blan est le passereau endémique le plus commun de La Réunion. Son plumage change selon les régions de l’île : plus gris ou plus brun.' },
  { id: 'oiseauvert', nom: 'Oiseau vert', latin: 'Zosterops olivaceus', corps: '#6f8a2c', tete: '#7d9a34', ventre: '#c9d38a', aile: '#55701e', bec: '#2a2a2a', anneau: '#ffffff', fond: '#e4efcf',
    info: 'L’oiseau vert est un petit zostérops endémique, vert olive, avec un fin cercle blanc autour de l’œil. Il butine volontiers les fleurs.' },
  { id: 'merlepays', nom: 'Merle pays', latin: 'Hypsipetes borbonicus', corps: '#6d7378', tete: '#1e1e1e', ventre: '#9aa0a4', aile: '#575c60', bec: '#f2a51a', fond: '#e3e6e8',
    info: 'Le merle pays vit dans les forêts de La Réunion. Il mange des fruits et des insectes, et son chant mélodieux résonne dans les bois.' },
  { id: 'tuittuit', nom: 'Tuit-tuit', latin: 'Coracina newtoni', corps: '#9aa3ab', tete: '#8e979f', ventre: '#e8ecef', aile: '#1e1e1e', bec: '#1a1a1a', fond: '#e8edf2',
    info: 'Le tuit-tuit doit son nom à son chant, une série de « tuit » répétés. Endémique et menacé, il fait l’objet d’un programme de protection.' },
  { id: 'papangue', nom: 'Papangue', latin: 'Circus maillardi', corps: '#4e3a2c', tete: '#5d4636', ventre: '#d9c3a3', aile: '#3a2a1f', bec: '#2a2a2a', crochu: true, fond: '#efe1cc',
    info: 'Le papangue est le seul rapace qui niche à La Réunion. Il chasse en volant tout près de la végétation. C’est une espèce menacée et protégée.' },
];
// Illustrations (images/<id>.png) : chaque oiseau est posé sur un support illustré (images/support.png).
// Si une image manque, le dessin de secours ci-dessous reste affiché.

function portrait(o) {
  return toile(512, 512, (c) => {
    c.scale(2, 2);
    c.fillStyle = o.fond; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.save(); c.translate(128, 140);
    // branche
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-110, 70); c.lineTo(110, 60); c.stroke();
    // queue
    c.fillStyle = o.aile; c.beginPath(); c.moveTo(-30, 30); c.lineTo(-100, 80); c.lineTo(-80, 95); c.lineTo(-10, 45); c.fill();
    // corps
    c.fillStyle = o.corps; c.beginPath(); c.ellipse(0, 10, 62, 52, -0.25, 0, 7); c.fill();
    c.fillStyle = o.ventre; c.beginPath(); c.ellipse(18, 28, 40, 36, -0.4, 0, 7); c.fill();
    // aile
    c.fillStyle = o.aile; c.beginPath(); c.ellipse(-14, 8, 42, 26, -0.35, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-40 + i * 12, 4 + i * 4); c.lineTo(-2 + i * 10, 18 + i * 3); c.stroke(); }
    // tête
    c.fillStyle = o.tete; c.beginPath(); c.arc(40, -42, 36, 0, 7); c.fill();
    // bec
    c.fillStyle = o.bec; c.beginPath();
    if (o.crochu) { c.moveTo(70, -48); c.quadraticCurveTo(100, -46, 92, -24); c.lineTo(84, -32); c.lineTo(70, -34); }
    else { c.moveTo(72, -50); c.lineTo(102, -42); c.lineTo(72, -34); }
    c.fill();
    // œil
    if (o.anneau) { c.fillStyle = o.anneau; c.beginPath(); c.arc(50, -48, 11, 0, 7); c.fill(); }
    c.fillStyle = '#0b0b0b'; c.beginPath(); c.arc(50, -48, 6.5, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(52, -50, 2, 0, 7); c.fill();
    if (o.sourcil) { c.strokeStyle = o.sourcil; c.lineWidth = 5; c.beginPath(); c.arc(46, -50, 16, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    // pattes
    c.strokeStyle = '#3a3a3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 58); c.lineTo(-4, 68); c.moveTo(16, 56); c.lineTo(16, 66); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 6; c.beginPath(); c.arc(128, 128, 123, 0, 7); c.stroke();
  });
}
const textures = OISEAUX.map(o => portrait(o));
const imagesPalette = textures.map(t => t.userData.canvas.toDataURL());
function chargerImage(src) { return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); }
// Jeton illustré : le support (anneau de bois sculpté) + une teinte douce propre à l'oiseau + son illustration, rognée dans le disque
// Couleur de fond propre à chaque espèce : on reconnaît l'oiseau d'un coup d'œil, même de loin
const COULEURS_JETON = { tectec: ['#3fc3d4', '#1f8fa3'], zoizoblan: ['#f06aa0', '#c43b78'], oiseauvert: ['#9a6ae0', '#6a3fb5'], merlepays: ['#f6cc3a', '#d9a010'], tuittuit: ['#f5923a', '#d9661a'], papangue: ['#86d25a', '#4f9e32'] };
function dessinerJeton(i, support, oiseau) {
  const cv = textures[i].userData.canvas, c = cv.getContext('2d'), W = cv.width, o = OISEAUX[i];
  const [c1, c2] = COULEURS_JETON[o.id];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, W);
  const m = W * 0.03, R = W * 0.2;
  c.save(); c.beginPath(); c.roundRect(m, m, W - 2 * m, W - 2 * m, R); c.clip();
  if (oiseau) c.drawImage(oiseau, 0, 0, W, W); // illustration peinte avec son fond
  else { const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; c.fillRect(0, 0, W, W); }
  c.restore();
  c.beginPath(); c.roundRect(m, m, W - 2 * m, W - 2 * m, R);
  c.lineWidth = W * 0.035; c.strokeStyle = '#fffaf0'; c.stroke();
  textures[i].needsUpdate = true;
}
Promise.all([chargerImage('images/case.jpg'), ...OISEAUX.map(o => chargerImage(`images/${o.id}.jpg`))]).then(([support, ...oiseaux]) => {
  OISEAUX.forEach((o, i) => { if (!oiseaux[i]) return; dessinerJeton(i, support, oiseaux[i]); imagesPalette[i] = textures[i].userData.canvas.toDataURL(); });
  document.querySelectorAll('.zo img').forEach((img, i) => { img.src = imagesPalette[i]; });
});

// ---------- Monde : forêt de bois de couleurs des hauts ----------
const CASE = 1.25;
const HAUT_PLATEAU = 3.4; // le plateau se dresse face au joueur, comme un tableau
// La grille se cadre dans l'espace laissé libre par les boutons (haut, stats, météo, indice) et par la palette d'oiseaux :
// elle ne passe jamais dessous, quelle que soit la taille de l'écran (téléphone, tablette, portrait ou paysage).
const bord = (sel, k) => { const e = document.querySelector(sel); return e && e.offsetWidth ? e.getBoundingClientRect()[k] : null; };
function cadrerGrille(cam, ratio) {
  const W = innerWidth, H = innerHeight, tg = Math.tan(cam.fov * Math.PI / 360), GRILLE = 8.1;
  const paysage = W > H * 1.3, court = paysage && H < 560;
  const bas = bord('.k-bas', 'top'), basG = bord('.k-bas', 'left');
  const dessous = (...sels) => Math.max(0, ...sels.map(x => bord(x, 'bottom') || 0));
  let g, d, h, b;
  if (court) { g = 190; d = Math.min(W - 190, (basG || W - 230) - 12); h = (dessous('.k-stats', '.k-haut') || 66) + 8; b = H - 16; }
  else if (paysage) { g = 200; d = W - 200; h = (dessous('.k-stats', '.k-haut') || 130) + 10; b = (bas || H * 0.72) - 12; }
  else { g = W * 0.03; d = W * 0.97; h = (dessous('.k-stats', '.k-haut', '.k-meteo', '.k-indice') || 196) + 10; b = (bas || H * 0.78) - 12; }
  const px = Math.max(8, Math.min((d - g) / GRILLE, (b - h) / GRILLE));   // pixels par unité de plateau
  const vH = H / px, dist = vH / (2 * tg), vW = vH * W / H;
  const cx = -((g + d) / 2 - W / 2) / W * vW, ly = HAUT_PLATEAU + (((h + b) / 2) - H / 2) / H * vH;
  cam.position.set(cx, ly + 1.7, dist);
  cam.lookAt(cx, ly, 0);
}
const monde = creerMonde({
  soleil: { elevation: 50, azimut: 200, intensite: 1.8 },
  ombre: { taille: 10 }, intensiteEnv: 0.6, exposition: 0.9, ratioNet: 2.5,
  brouillard: { couleur: 0xa9c4b4, pres: 18, loin: 70 },
  cadrer: cadrerGrille,
});
const { scene } = monde;
const ANISO = monde.renderer.capabilities.getMaxAnisotropy();
textures.forEach(t => { t.anisotropy = ANISO; }); // oiseaux nets même vus un peu de biais
const solForet = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({
  map: toile(256, 256, (c, w, h) => { c.fillStyle = '#3d5a2a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = `hsl(${80 + Math.random() * 40},${30 + Math.random() * 30}%,${15 + Math.random() * 20}%)`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, { repeter: [30, 30] }), roughness: 1,
}));
solForet.visible = false;
// Arrière-plan illustré : sous-bois des Hauts vu de dessus (un grand plan peint, posé juste au-dessus du sol)
const chargeur = new THREE.TextureLoader();
const plateau = new THREE.Group(); plateau.rotation.x = Math.PI / 2; plateau.position.y = HAUT_PLATEAU; scene.add(plateau);
const fondPeint = new THREE.Mesh(new THREE.PlaneGeometry(44, 44 * 1084 / 1920), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }));
fondPeint.rotation.x = -Math.PI / 2; fondPeint.position.y = 0.004; fondPeint.receiveShadow = true; plateau.add(fondPeint);
chargeur.load('images/fond-foret.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; fondPeint.material.map = t; fondPeint.material.needsUpdate = true; });
const texCase = chargeur.load('images/case.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; tuiles.forEach(m => { m.material.map = t; m.material.needsUpdate = true; }); });

// ---------- Plateau 6 x 6 ----------
const posCase = (c, r) => new THREE.Vector3((c - 2.5) * CASE + (c >= 3 ? 0.08 : -0.08), 0.02, (r - 2.5) * CASE + (r >= 2 && r < 4 ? 0 : r >= 4 ? 0.12 : -0.12));
// ---------- KwFX : le directeur d'effets (plumes, lumière, messages, record, défi du jour) ----------
// Le jeu dit seulement ce qui se passe ; KwFX décide des effets. Ambiance calme (mode « trankil »), jamais de pression.
let fx = null, score = 0, serieOk = 0, presqueFait = false, indicesUtilises = 0;
let statsPartie = { coupes: 0, multi: 0, precieux: 0 }, apparus = 0; // chiffres de la grille pour les objectifs et les letchis
function ecran(c, r, h = 0.3) {
  const v = plateau.localToWorld(posCase(c, r).setY(h)).project(monde.camera);
  return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight };
}
function E(type, opts) { if (!fx) return null; try { fx.regler({ sons: son.actif() }); return fx.evenement(type, opts); } catch (e) { return null; } }
function J(nom, opts) { if (fx) try { fx.joue(nom, opts); } catch (e) { /* rien */ } }
function pointsPlus(n) {
  score += Math.round(n);
  if (ui.valeurs.score) { if (fx) try { fx.compteur(ui.valeurs.score, score); } catch (e) { ui.maj('score', score); } else ui.maj('score', score); }
}
const geoTuile = new THREE.BoxGeometry(CASE * 0.92, 0.12, CASE * 0.92);
const tuiles = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
  const bloc = Math.floor(r / 2) * 2 + Math.floor(c / 3);
  const t = new THREE.Mesh(geoTuile, new THREE.MeshStandardMaterial({ color: bloc % 2 ? 0xfff2dc : 0xdcb98c, roughness: 0.8, emissive: 0x4a3420 }));
  t.position.copy(posCase(c, r)); t.position.y = 0.06; t.receiveShadow = true;
  t.userData.cellule = { c, r }; plateau.add(t); tuiles.push(t);
}
const curseur = new THREE.Mesh(new THREE.RingGeometry(CASE * 0.44, CASE * 0.52, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc928).multiplyScalar(1.6) }));
curseur.rotation.x = -Math.PI / 2; curseur.position.y = 0.14; plateau.add(curseur);

// ---------- Génération d'une grille à solution unique ----------
function grilleSolution() {
  let g = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (3 * (r % 2) + Math.floor(r / 2) + c) % 6));
  const chiffres = melanger([0, 1, 2, 3, 4, 5]);
  g = g.map(l => l.map(v => chiffres[v]));
  const bandes = melanger([0, 1, 2]), lignes = [];
  bandes.forEach(b => melanger([0, 1]).forEach(k => lignes.push(b * 2 + k)));
  g = lignes.map(i => g[i]);
  const piles = melanger([0, 1]), cols = [];
  piles.forEach(p => melanger([0, 1, 2]).forEach(k => cols.push(p * 3 + k)));
  return g.map(l => cols.map(i => l[i]));
}
function valide(g, r, c, v) {
  for (let i = 0; i < 6; i++) if (g[r][i] === v || g[i][c] === v) return false;
  const r0 = Math.floor(r / 2) * 2, c0 = Math.floor(c / 3) * 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) if (g[r0 + i][c0 + j] === v) return false;
  return true;
}
function compterSolutions(g, limite = 2) {
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (g[r][c] < 0) {
    let n = 0;
    for (let v = 0; v < 6; v++) if (valide(g, r, c, v)) { g[r][c] = v; n += compterSolutions(g, limite - n); g[r][c] = -1; if (n >= limite) return n; }
    return n;
  }
  return 1;
}
function genererPuzzle(indices) {
  const sol = grilleSolution();
  const g = sol.map(l => l.slice());
  for (const k of melanger([...Array(36).keys()])) {
    const r = Math.floor(k / 6), c = k % 6, v = g[r][c];
    g[r][c] = -1;
    if (compterSolutions(g.map(l => l.slice())) !== 1) g[r][c] = v;
    if (g.flat().filter(x => x >= 0).length <= indices) break;
  }
  return { sol, depart: g };
}

// ---------- Partie ----------
let niveau = stock.lire('zoizo-niveau', 1), sol, grille, jetons, choix = null, erreurs, indicesRestants, chrono, fini;
const geoJeton = new THREE.CylinderGeometry(CASE * 0.34, CASE * 0.34, 0.12, 24);
const compter = v => grille.flat().filter(x => x === v).length;
function poserJeton(c, r, v, donne) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(geoJeton, new THREE.MeshPhysicalMaterial({ color: donne ? 0x9a7a52 : 0xc98f55, roughness: 0.55, clearcoat: 0.5 }));
  g.add(base);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CASE * 0.96, CASE * 0.96), new THREE.MeshBasicMaterial({ map: textures[v], toneMapped: false, transparent: true, alphaTest: 0.05 }));
  face.rotation.x = -Math.PI / 2; face.position.y = 0.061; g.add(face);
  g.position.copy(posCase(c, r)); g.position.y = 0.2;
  g.userData.valeur = v;
  ombrer(g, true, false);
  plateau.add(g); jetons[r][c] = g;
  return g;
}
function nouvellePartie() {
  if (jetons) jetons.flat().forEach(j => j && plateau.remove(j));
  const indices = Math.max(20 - niveau, 12);
  const p = genererPuzzle(indices);
  sol = p.sol; grille = p.depart; jetons = Array.from({ length: 6 }, () => new Array(6).fill(null));
  erreurs = 0; indicesRestants = 3; chrono = 0; fini = false;
  statsPartie = { coupes: 0, multi: 0, precieux: 0 }; apparus = 0; if (typeof retirerLetchi === 'function') retirerLetchi();
  score = 0; serieOk = 0; presqueFait = false; indicesUtilises = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (grille[r][c] >= 0) {
    const j = poserJeton(c, r, grille[r][c], true);
    j.scale.setScalar(0.01);
    setTimeout(() => anime(0.35, t => j.scale.setScalar(Math.max(t, 0.01)), ease.rebond), (r * 6 + c) * 25);
  }
  choisirCase(...premiereVide());
  ui.maj('niveau', niveau); ui.maj('erreurs', '0/3'); ui.maj('score', 0); majIndice(); majPalette();
}
function premiereVide() { for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (grille[r][c] < 0) return [c, r]; return [0, 0]; }
function choisirCase(c, r) { choix = { c, r }; curseur.position.x = posCase(c, r).x; curseur.position.z = posCase(c, r).z; }
monde.chaque(dt => { if (!fini) chrono += dt; curseur.material.opacity = 0.7 + Math.sin(monde.temps() * 5) * 0.3; });

// Petit saut d'un jeton, avec un anneau de lumière KwFX
function sautJeton(j, c, r, haut = 0.45, delai = 0) {
  setTimeout(() => {
    if (!j) return;
    anime(0.45, t => { j.position.y = 0.2 + Math.sin(t * Math.PI) * haut; });
    const p = ecran(c, r); J('anneau', { x: p.x, y: p.y, intensite: 0.35, couleur: '#FFE9A8' });
  }, delai);
}
// Touche un oiseau déjà posé : tous les oiseaux de la même espèce sautent, pour mieux voir où il manque
function surbrillerOiseau(v) {
  let n = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (grille[r][c] === v && jetons[r][c]) sautJeton(jetons[r][c], c, r, 0.35, (n++) * 60);
  if (n) son.clic();
}
// Une erreur : on montre avec douceur les oiseaux qui gênent (même ligne, colonne ou bloc)
function montrerConflits(c, r, v) {
  const r0 = Math.floor(r / 2) * 2, c0 = Math.floor(c / 3) * 3;
  let n = 0;
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    if (grille[y][x] !== v || !jetons[y][x]) continue;
    if (y === r || x === c || (y >= r0 && y < r0 + 2 && x >= c0 && x < c0 + 3)) {
      const j = jetons[y][x], p = ecran(x, y);
      J('anneau', { x: p.x, y: p.y, intensite: 0.5, couleur: '#FF8A7A' });
      anime(0.5, t => { j.position.x = posCase(x, y).x + Math.sin(t * 18) * 0.05 * (1 - t); });
      n++;
    }
  }
  return n;
}

monde.renderer.domElement.addEventListener('pointerdown', e => {
  if (touchePrecieux(e)) return;
  const hit = monde.toucher(e, tuiles.concat(jetons ? jetons.flat().filter(Boolean) : []));
  if (!hit) return;
  let o = hit.object; while (o && !o.userData.cellule && o.parent) o = o.parent;
  let cel = o.userData.cellule;
  if (!cel) { // jeton touché : retrouver sa case
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (jetons[r][c] === o) cel = { c, r };
  }
  if (cel) {
    choisirCase(cel.c, cel.r); son.clic();
    if (grille && grille[cel.r][cel.c] >= 0) surbrillerOiseau(grille[cel.r][cel.c]);
  }
});

function jouer(v, parIndice = false) {
  if (fini || !choix) return;
  const { c, r } = choix;
  if (grille[r][c] >= 0) { son.erreur(); return; }
  if (compter(v) >= 6) { ui.bulle('Les six sont déjà posés', '#ffffff'); son.erreur(); return; } // pas une erreur : on ne punit pas
  const p = ecran(c, r);
  if (sol[r][c] !== v) {
    erreurs++; ui.maj('erreurs', `${erreurs}/3`); son.erreur();
    serieOk = 0;
    const j = poserJeton(c, r, v, false);
    j.children[0].material.color.set(0xff6b6b);
    j.children[1].material.color.set(0xffb0a8);
    anime(0.6, t => { j.position.x = posCase(c, r).x + Math.sin(t * 25) * 0.08 * (1 - t); }).then(() => plateau.remove(j));
    jetons[r][c] = null;
    E('erreur', { x: p.x, y: p.y });
    const gene = montrerConflits(c, r, v);
    ui.bulle(gene ? 'Il est déjà là' : 'Pas celui-ci', '#ffd9d0');
    if (erreurs >= 3) defaite();
    return;
  }
  grille[r][c] = v;
  const j = poserJeton(c, r, v, false);
  j.position.y = 1.2;
  anime(0.3, t => { j.position.y = 1.2 - t; }, ease.rebond);
  son.zoizo(); son.pose();
  monde.particules.jet(plateau.localToWorld(posCase(c, r).setY(0.4)), OISEAUX[v].ventre, { n: 10, vitesse: 2.5, vie: 0.6 });
  // KwFX : plumes à la couleur de l'oiseau, points, série
  serieOk++;
  const base = parIndice ? 0 : 10;
  const d = E(parIndice ? 'clic' : 'bonne', { x: p.x, y: p.y, points: base, couleur: OISEAUX[v].ventre });
  if (!parIndice) J('plumes', { x: p.x, y: p.y, intensite: 0.5, couleur: OISEAUX[v].ventre });
  const mult = d && d.multiplicateur ? d.multiplicateur : 1;
  if (base) pointsPlus(base * mult);
  if (d && d.pepite) { pointsPlus(25); ui.bulle('Pépite ! +25', '#FFD23F'); }
  if (d && d.objet) setTimeout(() => ui.bulle(`Objet rare : ${d.objet.nom || d.objet}`, '#FFE9A8'), 900);
  if (!parIndice) statsPartie.coupes++;
  verifierGroupes(c, r);
  if (compter(v) === 6) oiseauComplet(v);
  tenterLetchi();
  const restantes = grille.flat().filter(x => x < 0).length;
  if (restantes === 0) victoire();
  else {
    if (restantes <= 3 && !presqueFait) { presqueFait = true; E('presque', { x: p.x, y: p.y }); ui.bulle('Presque !', '#ffffff'); }
    const [nc, nr] = suivanteVide(c, r); choisirCase(nc, nr);
  }
  majPalette();
}
function suivanteVide(c, r) { for (let k = 1; k <= 36; k++) { const i = (r * 6 + c + k) % 36; if (grille[Math.floor(i / 6)][i % 6] < 0) return [i % 6, Math.floor(i / 6)]; } return [c, r]; }
// Les six oiseaux d'une espèce sont posés : ils font la ronde et chantent
function oiseauComplet(v) {
  let n = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (grille[r][c] === v && jetons[r][c]) {
    const j = jetons[r][c], x = c, y = r, k = n++;
    setTimeout(() => {
      anime(0.5, t => { j.position.y = 0.2 + Math.sin(t * Math.PI) * 0.6; j.rotation.z = t * Math.PI * 2; });
      const p = ecran(x, y); J('plumes', { x: p.x, y: p.y, intensite: 0.45, couleur: OISEAUX[v].ventre });
    }, 350 + k * 90);
  }
  setTimeout(() => { try { if (fx) fx.son('oiseau'); } catch (e) { /* rien */ } ui.bulle(`${OISEAUX[v].nom} au complet !`, '#FFE9A8'); }, 500);
  pointsPlus(20);
}
function verifierGroupes(c, r) {
  const vagues = [];
  if (grille[r].every(x => x >= 0)) vagues.push([...Array(6).keys()].map(i => [i, r]));
  if (grille.every(l => l[c] >= 0)) vagues.push([...Array(6).keys()].map(i => [c, i]));
  const r0 = Math.floor(r / 2) * 2, c0 = Math.floor(c / 3) * 3, bloc = [];
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) bloc.push([c0 + k, r0 + i]);
  if (bloc.every(([x, y]) => grille[y][x] >= 0)) vagues.push(bloc);
  if (!vagues.length) return;
  statsPartie.multi = Math.max(statsPartie.multi, vagues.length);
  son.combo(vagues.length * 2);
  if (vagues.length > 1) ui.bulle(`Combo x${vagues.length} !`);
  const centre = ecran(c, r);
  E('trouve', { x: centre.x, y: centre.y, points: 30 * vagues.length });
  J('poussiereOr', { x: centre.x, y: centre.y, intensite: 0.5 + vagues.length * 0.2 });
  pointsPlus(30 * vagues.length * vagues.length);
  vagues.forEach(v => v.forEach(([x, y], i) => setTimeout(() => {
    const j = jetons[y][x]; if (!j) return;
    anime(0.4, t => { j.position.y = 0.2 + Math.sin(t * Math.PI) * 0.5; j.rotation.z = t * Math.PI * 2; });
    monde.particules.jet(plateau.localToWorld(posCase(x, y).setY(0.6)), 0xffe9a8, { n: 4, vitesse: 2, vie: 0.6, eclat: 2, taille: 0.05 });
    const p = ecran(x, y); J('etoiles', { x: p.x, y: p.y, intensite: 0.3 });
  }, i * 60)));
}
function majIndice() { boutonIndice.textContent = `Indice (${indicesRestants})`; }
function indice() {
  if (fini || indicesRestants <= 0) { son.erreur(); return; }
  const vides = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (grille[r][c] < 0) vides.push([c, r]);
  if (!vides.length) return;
  const [c, r] = choix && grille[choix.r][choix.c] < 0 ? [choix.c, choix.r] : vides[Math.floor(Math.random() * vides.length)];
  indicesRestants--; indicesUtilises++; majIndice();
  choisirCase(c, r); jouer(sol[r][c], true);
}
async function victoire() {
  fini = true; son.victoire();
  monde.particules.confettis(new THREE.Vector3(0, 2, 0), 100);
  const temps = Math.round(chrono);
  const etoiles = erreurs === 0 && temps < 240 ? 3 : erreurs <= 1 ? 2 : 1;
  const oiseau = OISEAUX[(niveau - 1) % 6];
  // points de fin : étoiles, rapidité douce, grille sans indice
  pointsPlus(etoiles * 50 + Math.max(0, Math.round((300 - temps) / 3)) + (indicesUtilises === 0 ? 40 : 0));
  E('victoire', { x: innerWidth / 2, y: innerHeight * 0.35 });
  J('plumes', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 1 });
  let bilan = null; try { if (fx) bilan = fx.finPartie(score); } catch (e) { bilan = null; }
  niveau++; stock.ecrire('zoizo-niveau', niveau);
  await attendre(1.2);
  let extra = `<br><br><b>Score : ${score}</b>`;
  if (bilan) {
    if (bilan.nouveauRecord) extra += ' · nouveau record !';
    else if (bilan.record) extra += ` · record : ${bilan.record}`;
    if (bilan.defi && bilan.defi.nouveau) extra += `<br>Défi du jour réussi : ${bilan.defi.texte}`;
    if (bilan.collection) extra += `<br>Collection d'objets rares péi : ${bilan.collection.obtenus}/${bilan.collection.total}`;
  }
  const carteFin = ui.ecran({ titre: 'Bravo !', sousTitre: `Grille ${niveau - 1} en ${Math.floor(temps / 60)} min ${temps % 60} s`, etoiles, info: `<b>${oiseau.nom}</b> (<i>${oiseau.latin}</i>) : ${oiseau.info}${extra}`, boutons: [{ id: 'ok', texte: 'Grille suivante' }] });
  gainsLetchis(); await carteFin;
  // l'envol de paille-en-queue : la nouvelle grille se prépare pendant la transition
  if (fx) { try { fx.evenement('niveau', { niveau, transition: 'pailleenqueue', onMilieu: nouvellePartie }); return; } catch (e) { /* repli */ } }
  nouvellePartie();
}
async function defaite() {
  fini = true;
  E('defaite', { x: innerWidth / 2, y: innerHeight * 0.4 });
  try { if (fx) fx.finPartie(score); } catch (e) { /* rien */ }
  const carteFin = ui.ecran({ titre: 'Trois erreurs…', texte: 'Les oiseaux se sont envolés ! Ce n’est pas grave : regarde bien chaque ligne, chaque colonne et chaque bloc, et réessaie.', boutons: [{ id: 'ok', texte: 'Nouvelle grille' }] });
  gainsLetchis(); await carteFin;
  nouvellePartie();
}

// ---------- Palette d'oiseaux (en bas de l'écran) ----------
ui.init({ titre: 'Zoizodoku' });
ui.stat('niveau', 'Grille', niveau);
ui.stat('score', 'Score', 0);
ui.stat('erreurs', 'Erreurs', '0/3');
const style = document.createElement('style');
style.textContent = `.palette{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;width:min(560px,100%)}
.zo{background:rgba(255,250,236,.95);border:0;border-radius:16px;padding:5px 2px 4px;color:#2b1a0c;font:800 11px/1.05 var(--corps);display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;box-shadow:0 5px 0 rgba(0,0,0,.18)}
.zo{position:relative}.zo img{width:min(14vw,64px);height:min(14vw,64px)}.zo:active{transform:translateY(3px)}
.zo .reste{position:absolute;top:-6px;right:-2px;min-width:20px;height:20px;border-radius:10px;background:#2e5a2a;color:#fff;font:800 12px/20px var(--corps);text-align:center;box-shadow:0 2px 0 rgba(0,0,0,.25)}
.zo.fini{opacity:.45}.zo.fini .reste{background:#8a8a8a}
@media (max-width:480px){.zo{font-size:min(2.35vw,11px)}}
@media (max-height:560px) and (min-aspect-ratio:13/10){.k-stats{top:max(18px,env(safe-area-inset-top))}.k-stat{min-width:70px;padding:2px 10px 3px}.k-stat small{font-size:11px}.k-stat b{font-size:18px}
.k-meteo{top:calc(max(18px,env(safe-area-inset-top)) + 58px)!important}.k-indice{right:auto!important;left:calc(var(--marge) + 10px)!important;top:calc(max(18px,env(safe-area-inset-top)) + 112px)!important}
.k-bas{left:auto;right:0;width:236px;bottom:max(14px,env(safe-area-inset-bottom));padding:0 calc(var(--marge) + 4px)}.palette{grid-template-columns:repeat(3,minmax(0,1fr));width:100%}.zo img{width:44px;height:44px}.k-lien{display:none}}
#ltPastille{left:auto!important;right:calc(var(--marge) + 10px);transform:none!important}
.k-indice{position:fixed;z-index:11;right:calc(var(--marge) + 10px);top:calc(max(18px,env(safe-area-inset-top)) + 124px);font:800 14px var(--titre);background:var(--verre);color:#fff;border:1.5px solid rgba(255,255,255,.25);border-radius:999px;min-height:44px;padding:0 16px}`;
document.head.appendChild(style);
const bas = ui.el('div', 'k-bas'), palette = ui.el('div', 'palette');
OISEAUX.forEach((o, i) => {
  const b = ui.el('button', 'zo zone-interactive', `<span class="reste">6</span><img alt="" src="${imagesPalette[i]}">${o.nom}`);
  surAppui(b, () => jouer(i));
  palette.appendChild(b);
});
// Compteur de chaque oiseau : combien il en reste à poser (grisé quand ils sont tous là)
function majPalette() {
  if (!grille) return;
  [...palette.children].forEach((b, i) => {
    const reste = 6 - compter(i);
    b.querySelector('.reste').textContent = reste;
    b.classList.toggle('fini', reste <= 0);
  });
}
bas.appendChild(palette); document.body.appendChild(bas);
const boutonIndice = ui.el('button', 'k-indice zone-interactive', 'Indice');
surAppui(boutonIndice, indice);
document.body.appendChild(boutonIndice);
protegerZones();
// KwFX : thème « oiseaux », ambiance calme (« trankil »), enfants ; plumes qui flottent, sons ElevenLabs seulement pour les moments forts
fx = window.KwFX ? KwFX.init({
  theme: 'oiseaux', public: 'enfant', mode: 'trankil', support: 'web', manga: 1, jeu: 'zoizodoku',
  secousses: false, ambiance: true,
  sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['pepite', 'niveau', 'record', 'presque', 'oiseau'],
  messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
  cibleScore: ui.valeurs.score, dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
}) : null;
if (fx && fx.calque) fx.calque.style.zIndex = '5'; // sous l'interface du jeu, au-dessus de la scène 3D

// ---------- Météo : le temps change pendant la partie (grand soleil, alizé, brume des Hauts, pluie, orage) ----------
// KwFX dessine la pluie, le vent, les éclairs et le son ; ici on règle aussi la lumière, la brume et la couleur du sous-bois.
const METEOS_JEU = [
  { id: 'soleil', nom: 'Grand soleil', icone: '☀️', soleil: 1, expo: 0.9, brume: [18, 70], couleurBrume: 0xa9c4b4, sombre: 1, fx: null },
  { id: 'alize', nom: 'Alizé', icone: '🍃', soleil: 0.85, expo: 0.88, brume: [18, 70], couleurBrume: 0xa9c4b4, sombre: 0.96, fx: 'alize', force: 0.8 },
  { id: 'brume', nom: 'Brume des Hauts', icone: '🌫️', soleil: 0.55, expo: 0.84, brume: [6, 30], couleurBrume: 0xd2dcd4, sombre: 0.92, fx: null },
  { id: 'pluie', nom: 'Pluie tropicale', icone: '🌧️', soleil: 0.4, expo: 0.8, brume: [10, 42], couleurBrume: 0x8fa7a0, sombre: 0.8, fx: 'pluie', force: 0.8 },
  { id: 'orage', nom: 'Orage', icone: '⛈️', soleil: 0.25, expo: 0.72, brume: [8, 34], couleurBrume: 0x6f8581, sombre: 0.64, fx: 'orage', force: 0.8 },
];
const SOLEIL_BASE = monde.soleil.intensity;
let meteoIdx = 0, minuteurMeteo = 0, versMeteo = 0;
const etatMeteo = { soleil: 1, expo: monde.renderer.toneMappingExposure, pres: 18, loin: 70, brume: new THREE.Color(0xa9c4b4), sombre: 1 };
function appliquerEtatMeteo() {
  monde.soleil.intensity = SOLEIL_BASE * etatMeteo.soleil;
  monde.renderer.toneMappingExposure = etatMeteo.expo;
  if (scene.fog) { scene.fog.near = etatMeteo.pres; scene.fog.far = etatMeteo.loin; scene.fog.color.copy(etatMeteo.brume); }
  fondPeint.material.color.setScalar(etatMeteo.sombre);
}
async function changerMeteo(i, annoncer = true) {
  meteoIdx = i; minuteurMeteo = 0;
  const m = METEOS_JEU[i], jeton = ++versMeteo;
  boutonMeteo.innerHTML = `<span>${m.icone}</span> ${m.nom}`;
  if (fx) { try { fx.regler({ sons: son.actif() }); fx.meteo(m.fx, { force: m.force || 1 }); } catch (e) { /* rien */ } }
  if (annoncer) ui.bulle(m.nom, '#ffffff');
  const de = { soleil: etatMeteo.soleil, expo: etatMeteo.expo, pres: etatMeteo.pres, loin: etatMeteo.loin, brume: etatMeteo.brume.clone(), sombre: etatMeteo.sombre };
  const cible = new THREE.Color(m.couleurBrume);
  await anime(2.2, t => {
    if (jeton !== versMeteo) return; // une autre météo a pris le relais
    etatMeteo.soleil = de.soleil + (m.soleil - de.soleil) * t; etatMeteo.expo = de.expo + (m.expo - de.expo) * t;
    etatMeteo.pres = de.pres + (m.brume[0] - de.pres) * t; etatMeteo.loin = de.loin + (m.brume[1] - de.loin) * t;
    etatMeteo.brume.copy(de.brume).lerp(cible, t); etatMeteo.sombre = de.sombre + (m.sombre - de.sombre) * t;
    appliquerEtatMeteo();
  });
}
const styleMeteo = document.createElement('style');
styleMeteo.textContent = `.k-meteo{position:fixed;z-index:11;left:calc(var(--marge) + 10px);top:calc(max(18px,env(safe-area-inset-top)) + 124px);font:800 14px var(--titre);background:var(--verre);color:#fff;border:1.5px solid rgba(255,255,255,.25);border-radius:999px;min-height:44px;padding:0 16px;display:flex;align-items:center;gap:8px}.k-meteo span{font-size:20px}`;
document.head.appendChild(styleMeteo);
const boutonMeteo = ui.el('button', 'k-meteo zone-interactive', `<span>${METEOS_JEU[0].icone}</span> ${METEOS_JEU[0].nom}`);
surAppui(boutonMeteo, () => { son.clic(); changerMeteo((meteoIdx + 1) % METEOS_JEU.length); });
document.body.appendChild(boutonMeteo);
protegerZones();
// le temps change tout seul de temps en temps (doucement, jamais pendant une fin de grille)
monde.chaque(dt => {
  if (fini) return;
  minuteurMeteo += dt;
  if (minuteurMeteo > 70) { // alternance d'éclaircies et de giboulées
    const pool = Math.random() < 0.55 ? [0, 1, 2] : [3, 4, 2];
    const k = pool[Math.floor(Math.random() * pool.length)];
    changerMeteo(k === meteoIdx ? (meteoIdx + 1) % METEOS_JEU.length : k);
  }
});

// ---------- Sons : bruitages du letchi et ambiance de sous-bois (jardin, musique douce) ----------
const PETIT = innerWidth < 700, PAYSAGE = () => innerWidth > innerHeight * 1.15;
const actx = new (window.AudioContext || window.webkitAudioContext)();
const tampons = {};
['diamant', 'absorbe', 'aspire', 'tink'].forEach(n => fetch(`sons/${n}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((ok, ko) => actx.decodeAudioData(b, ok, ko))).then(d => { tampons[n] = d; }).catch(() => {}));
function sfx(nom, vol = 0.8, vitesse = 1) {
  if (!son.actif() || !tampons[nom]) return;
  try { if (actx.state === 'suspended') actx.resume(); const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = tampons[nom]; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g).connect(actx.destination); s.start(); } catch (e) { /* rien */ }
}
const boucles = ['jardin', 'musique-calme'].map(n => {
  const a = new Audio(`sons/${n}.mp3`); a.loop = true; a.preload = 'auto';
  const g = actx.createGain(); g.gain.value = 0;
  try { actx.createMediaElementSource(a).connect(g).connect(actx.destination); } catch (e) { /* repli : volume direct */ }
  return { a, g };
});
// volumes [jardin, musique] selon le temps : le jardin s'efface sous la pluie, la musique reste très douce
const VOLUMES_TEMPS = [[0.55, 0.22], [0.42, 0.22], [0.3, 0.24], [0.1, 0.16], [0, 0.1]];
let ambianceOn = false;
function demarrerAmbiance() {
  try { if (actx.state === 'suspended') actx.resume(); } catch (e) { /* rien */ }
  if (ambianceOn) return; ambianceOn = true;
  boucles.forEach(({ a }) => a.play().catch(() => { ambianceOn = false; }));
}
['pointerdown', 'touchstart', 'keydown'].forEach(t => addEventListener(t, demarrerAmbiance, { capture: true, passive: true }));
let feuilleT = 4;
monde.chaque(dt => {
  const v = VOLUMES_TEMPS[meteoIdx] || VOLUMES_TEMPS[0], actif = ambianceOn && son.actif();
  boucles.forEach(({ g }, i) => { g.gain.value += ((actif ? v[i] : 0) - g.gain.value) * Math.min(1, dt * 1.5); });
  // feuilles de sous-bois qui descendent doucement quand il ne pleut pas
  feuilleT -= dt;
  if (feuilleT <= 0) { feuilleT = 6 + Math.random() * 5; if (meteoIdx <= 2 && !fini) J('feuilles', { x: innerWidth * (0.15 + Math.random() * 0.7), y: innerHeight * 0.08, intensite: 0.3 }); }
});

// ---------- Letchis précieux : un letchi de rubis apparaît dans la forêt, un toucher le brise ----------
const envBijoutier = environnementBijoutier(THREE, monde.renderer);
const boiteGains = document.createElement('div'); // le module y range l'écran des gains ; on le déplace dans la carte de fin
const lt = brancherLetchis({
  jeu: 'zoizodoku', THREE, camera: monde.camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: boiteGains, mode: 'trankil',
  tic: (n, total) => sfx('tink', 0.32, 0.9 + 0.9 * n / (total || 1)),
  son: n => sfx(n === 'absorbe' ? 'absorbe' : 'aspire', n === 'absorbe' ? 1 : 0.85, 1),
  etoiles: (x, y) => J('etoiles', { x, y, intensite: 0.6 }),
});
const boxLt = boiteGains.firstElementChild;
const stylePre = document.createElement('style');
stylePre.textContent = `.k-titre{display:none}#ltObjectif{top:auto!important;bottom:20.5vh;z-index:12}#ltPousse{display:none!important}@media (min-aspect-ratio:23/20){#ltObjectif{bottom:auto!important;top:calc(max(18px,env(safe-area-inset-top)) + 178px)!important;left:calc(var(--marge) + 10px)!important;transform:none!important;max-width:250px;white-space:normal;border-radius:16px;flex-wrap:wrap}}#ltGains{width:auto!important;max-width:100%;box-sizing:border-box;margin-top:10px}.k-carte .k-boutons{position:sticky;bottom:-24px;margin-top:10px;padding:12px 0 2px;background:linear-gradient(rgba(12,26,62,0),rgba(12,26,62,.97) 35%)}`;
document.head.appendChild(stylePre);
let lp = null; const brisures = [];
function pointMonde(x, y, z) {
  const v = new THREE.Vector3(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, 0.5).unproject(monde.camera).sub(monde.camera.position).normalize();
  return monde.camera.position.clone().addScaledVector(v, (z - monde.camera.position.z) / v.z);
}
function retirerLetchi() { if (lp) { lp.obj.liberer(); lp = null; } }
function tenterLetchi() {
  if (fini || lp || apparus >= 2 || !cadencePrecieux.permis()) return;
  if (apparus === 0 ? statsPartie.coupes >= 4 : (statsPartie.coupes >= 10 && Math.random() < 0.08)) {
    apparus++; cadencePrecieux.utilise();
    const obj = creerLetchiPrecieux(THREE, { qualite: PETIT ? 1 : 2, envMap: envBijoutier, tourne: 1.1, tailleEclats: 0.8 });
    obj.objet.scale.setScalar(0.01); scene.add(obj.objet);
    lp = { obj, t: 0 };
    sfx('tink', 0.5, 1.4); ui.bulle('Un letchi précieux !', '#ffb0cc');
    J('etoiles', { x: innerWidth * (PAYSAGE() ? 0.17 : 0.5), y: innerHeight * (PAYSAGE() ? 0.5 : 0.72), intensite: 0.5 });
  }
}
function touchePrecieux(e) {
  if (!lp || lp.t < 0.3 || fini) return false;
  const q = monde.versEcran(lp.obj.objet.position);
  if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 56) return false;
  const pos = lp.obj.objet.position.clone();
  retirerLetchi();
  brisures.push(briserLetchi(THREE, scene, pos, { envMap: envBijoutier, echelle: 0.6, qualite: PETIT ? 1 : 2, direction: new THREE.Vector3(0, 1, 0), ...lt.retourVersCompteur(pos.z) }));
  statsPartie.precieux++; sfx('diamant', 0.9, 1);
  ui.bulle('Letchi précieux ! +3', '#ffb0cc'); pointsPlus(30);
  return true;
}
monde.chaque(dt => {
  if (lp) {
    lp.t += dt;
    const apparition = lp.t < 0.5 ? ease.rebond(lp.t / 0.5) : 1, depart = lp.t > 11 ? Math.max(0, 1 - (lp.t - 11) / 0.8) : 1;
    lp.obj.objet.scale.setScalar(Math.max(0.01, 0.55 * apparition * depart));
    lp.obj.objet.position.copy(pointMonde(innerWidth * (PAYSAGE() ? 0.17 : 0.5) + Math.sin(lp.t * 1.3) * 26, innerHeight * (PAYSAGE() ? 0.5 : 0.715) + Math.sin(lp.t * 2) * 5, 0.9));
    lp.obj.maj(dt);
    if (lp.t > 11.8) retirerLetchi();
  }
  for (let i = brisures.length - 1; i >= 0; i--) if (!brisures[i].maj(dt)) brisures.splice(i, 1);
});
// écran de fin : le module y range les gains de letchis, puis envoie la partie au serveur
function gainsLetchis() {
  retirerLetchi();
  const carte = ui.voile.querySelector('.k-carte'), box = boxLt;
  if (carte && box) carte.insertBefore(box, carte.querySelector('.k-boutons'));
  lt.envoyerPartie({ score, coupes: statsPartie.coupes, precieux: statsPartie.precieux, multi: statsPartie.multi });
}

nouvellePartie();
ui.chargementFini();
ui.ecran({
  titre: 'Zoizodoku', sousTitre: 'Le sudoku des oiseaux de La Réunion',
  texte: 'Touche une case, puis un oiseau. Chaque ligne, chaque colonne et chaque bloc de 6 cases doit contenir les six oiseaux une seule fois. Trois erreurs et ils s’envolent !',
  info: 'Tec-tec, zoizo blan, oiseau vert, merle pays, tuit-tuit et papangue : six oiseaux endémiques de La Réunion, qu’on ne trouve nulle part ailleurs au monde.',
  boutons: [{ id: 'ok', texte: 'Jouer' }],
});
// les boutons existent maintenant : on recadre la grille dans l'espace libre
requestAnimationFrame(() => { try { monde.redimensionner(); } catch (e) { /* rien */ } });
setTimeout(() => { try { monde.redimensionner(); } catch (e) { /* rien */ } }, 700);
