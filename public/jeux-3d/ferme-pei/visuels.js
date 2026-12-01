// Fèrm Péi · Kwélafé Production · les visuels peints (gouache numérique)
// Chaque image est ancrée en bas au centre. Si une image manque ou n'est pas
// encore chargée, le jeu garde son dessin vectoriel : rien ne casse.
const BASE = new URL('./visuels/', import.meta.url).href;
const IMG = new Map();
function charger(nom) {
  if (IMG.has(nom)) return IMG.get(nom);
  const o = { im: new Image(), ok: false };
  o.im.onload = () => { o.ok = true; };
  o.im.onerror = () => { o.ok = false; o.err = true; };
  o.im.src = BASE + nom + '.png';
  IMG.set(nom, o); return o;
}
// largeur x hauteur maximales (en pixels du monde) de chaque bâtiment
export const TAILLE_BAT = {
  poulailler: [170, 135], etable: [190, 150], cabris: [250, 105], mare: [260, 95], cochons: [200, 120], zebus: [200, 130], brebis: [200, 120],
  moulin: [190, 125], fournil: [130, 125], fromagerie: [130, 115], pressoir: [150, 115], grenier: [100, 140], etal: [140, 105],
  rhumerie: [200, 125], kazcari: [190, 115], moulinmayi: [160, 125], sechoir: [150, 120], usine: [200, 130], torrefaction: [140, 120],
  distillerie: [160, 125], scierie: [190, 120], ebenisterie: [180, 115],
};
const HAUT_ARBRE = { cocotier: 125, bananier: 105, manguier: 108, filao: 112, buisson: 44 };
const LARG_BETE = 1.05; // largeur de l'image = taille de la bête x 1,05
export function dessinerImage(c, nom, x, y, w, h, alpha = 1) {
  const o = charger(nom); if (!o.ok) return false;
  const k = Math.min(w / o.im.naturalWidth, h / o.im.naturalHeight);
  const dw = o.im.naturalWidth * k, dh = o.im.naturalHeight * k;
  if (alpha !== 1) c.globalAlpha *= alpha;
  c.drawImage(o.im, x - dw / 2, y - dh, dw, dh);
  if (alpha !== 1) c.globalAlpha /= alpha;
  return true;
}
function ombre(c, x, y, rx, ry) { c.save(); c.fillStyle = 'rgba(30,50,20,.22)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
export function batiment(c, id) {
  const t = TAILLE_BAT[id]; if (!t) return false;
  if (!charger('bat-' + id).ok) return false;
  if (id !== 'mare') ombre(c, 0, 3, t[0] * 0.42, 7);
  return dessinerImage(c, 'bat-' + id, 0, 6, t[0], t[1]);
}
export function bete(c, type, s, marche) {
  const a = charger('bete-' + type + '-1'), b = charger('bete-' + type + '-2');
  if (!a.ok) return false;
  const nom = b.ok && Math.sin(marche) > 0 ? 'bete-' + type + '-2' : 'bete-' + type + '-1';
  const w = s * LARG_BETE, h = s * 1.1;
  return dessinerImage(c, nom, 0, 2, w, h);
}
export function arbre(c, type) {
  const h = HAUT_ARBRE[type]; if (!h || !charger('arbre-' + type).ok) return false;
  return dessinerImage(c, 'arbre-' + type, 0, 4, h * 1.1, h);
}
const GENS = { 'Gramoun Zélie': 'gramoun', 'Tonton Jo': 'jo', 'Tantine Nadia': 'nadia', 'Ti Pierro': 'pierro', 'Marcel': 'marcel', 'Mamie Josiane': 'josiane', 'Dodo': 'dodo', 'Maëva': 'maeva', 'Kévin': 'kevin', 'Zoé': 'zoe' };
// 'oui' prêt, 'non' absent (repli vectoriel), 'attente' encore en chargement
export function etatPersonne(nom) { const k = GENS[nom]; if (!k) return 'non'; const o = charger('gens-' + k); return o.ok ? 'oui' : o.err ? 'non' : 'attente'; }
export function passant(c, nom, s, marche) {
  const k = GENS[nom]; if (!k || !charger('gens-' + k).ok) return false;
  const o = charger('gens-' + k), h = s * 2.05, w = h * o.im.naturalWidth / o.im.naturalHeight;
  c.save(); c.translate(0, -Math.abs(Math.sin(marche)) * s * 0.07); c.rotate(Math.sin(marche) * 0.045);
  dessinerImage(c, 'gens-' + k, 0, 0, w, h); c.restore(); return true;
}
// portrait : tête et buste, dans un cadre de 64 x 64
export function portrait(c, nom) {
  const k = GENS[nom]; if (!k || !charger('gens-' + k).ok) return false;
  const o = charger('gens-' + k).im, sh = o.naturalHeight * 0.6, sc = Math.min(54 / o.naturalWidth, 56 / sh);
  c.drawImage(o, 0, 0, o.naturalWidth, sh, 32 - o.naturalWidth * sc / 2, 5, o.naturalWidth * sc, sh * sc); return true;
}
export function precharger() { Object.keys(TAILLE_BAT).forEach((i) => charger('bat-' + i)); Object.keys(HAUT_ARBRE).forEach((i) => charger('arbre-' + i)); ['poule', 'canard', 'cabri', 'cochon', 'brebis', 'vache', 'zebu'].forEach((i) => { charger('bete-' + i + '-1'); charger('bete-' + i + '-2'); }); }
precharger();
Object.keys(GENS).forEach((n) => charger('gens-' + GENS[n]));

// ---- montagnes de l'horizon : 7 bandes peintes fondues vers le bas
const NB_MONT = 7;
for (let i = 0; i < NB_MONT; i++) charger('mont-' + i);
export function surPret(fn) {
  const t0 = Date.now();
  const iv = setInterval(() => {
    const os = [...Array(NB_MONT).keys()].map((i) => charger('mont-' + i)), ok = os.every((o) => o.ok), fini = os.every((o) => o.ok || o.err);
    if (fini || Date.now() - t0 > 15000) { clearInterval(iv); if (ok) fn(); }
  }, 200);
}
export function montagnes(c, W, y0, echelleX = 1.406) {
  const os = [...Array(NB_MONT).keys()].map((i) => charger('mont-' + i));
  if (!os.every((o) => o.ok)) return false;
  const H = 168, cv = document.createElement('canvas'); cv.width = Math.round(W * echelleX); cv.height = Math.round(H * echelleX);
  const g = cv.getContext('2d'); g.scale(echelleX, echelleX);
  const ordre = [0, 3, 1, 5, 2, 4, 6]; let x = -40;
  for (let k = 0; x < W + 40 && k < 14; k++) {
    const o = os[ordre[k % 7]], h = H * 0.95, w = h * o.im.naturalWidth / o.im.naturalHeight / echelleX;
    g.drawImage(o.im, x, H - h, w, h); x += w * 0.84;
  }
  g.globalCompositeOperation = 'destination-out';
  const d = g.createLinearGradient(0, H * 0.55, 0, H); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = d; g.fillRect(0, 0, W, H);
  c.save(); c.scale(1 / echelleX, 1); c.drawImage(cv, 0, y0 - H + 18); c.restore();
  return true;
}
// ---- terre des parcelles
let MOTIFS = null;
export function motifSol(c, arrose) {
  const o = charger(arrose ? 'sol-humide' : 'sol-sec'); if (!o.ok) return null;
  MOTIFS = MOTIFS || {}; const k = arrose ? 'h' : 's';
  if (!MOTIFS[k]) MOTIFS[k] = c.createPattern(o.im, 'repeat');
  return MOTIFS[k];
}
charger('sol-sec'); charger('sol-humide');
