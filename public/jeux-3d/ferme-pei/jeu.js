// =====================================================================
// Fèrm Péi · Kwélafé Production · le jeu
// Une ferme réunionnaise : sème et récolte en glissant le doigt, nourris
// les bêtes, transforme dans les ateliers, livre les commandes des
// villageois, vends à l'étal. Les effets, la météo et les sons passent
// par le moteur KwFX (règle permanente de Kwélafé Production).
// =====================================================================
import { ITEMS, CULTURES, ORDRE_CULTURES, ENCLOS, ORDRE_ENCLOS, nbBetes, ATELIERS, ORDRE_ATELIERS, FILE_MAX, VILLAGEOIS, SOURCES, ORDRE_SOURCES, BATEAU,
  NIV_MAX, NB_PARCELLES_MAX, nivParcelle, zoneDe, ZONES, EAU, METEOS, xpPourNiveau, nbParcelles, capaciteGrenier, coutGrenier, nouveautes, itemsDispo, xpItem, MERCI, ASTUCES, PAROLES } from './donnees.js';
import * as D from './dessin.js';
import * as PERF from '../commun/performances.js';
import { creerAmelio } from './amelio.js';
import { creerRegles } from './regles.js';
import { creerSaga, BAT_PLUS, PARC_ZONES_PLUS, FORET_ZONE, nivBatPlus } from './saga.js';

const $ = id => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const rnd = (a, b) => a + Math.random() * (b - a);
const choix = a => a[Math.floor(Math.random() * a.length)];
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const CLE = mode => 'fermepei_v1_' + mode;
const CLE_REGL = 'fermepei_reglages';

let decalage = 0; // pour les tests : avance l'horloge du jeu
const now = () => Date.now() + decalage;

// ------------------------------------------------------------- réglages et sons
let reglages = { son: true };
try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE_REGL) || '{}')); } catch (x) {}
const SONS = {
  pieces: '../commun/kwfx-sons/pei/pieces.mp3', cueille: '../zardin-pei/sons/cueille-1.mp3', cueille2: '../zardin-pei/sons/cueille.mp3', tink: '../zardin-pei/sons/tink.mp3',
  niveau: '../zardin-pei/sons/niveau.mp3', parfait: '../zardin-pei/sons/parfait.mp3', arrosoir: '../zardin-pei/sons/arrosoir.mp3', bertel: '../commun/kwfx-sons/pei/bertel.mp3',
  van: '../commun/kwfx-sons/pei/van.mp3', ouvre: '../zardin-pei/sons/ouvre.mp3', oiseau: '../zardin-pei/sons/oiseau.mp3', tonnerre: '../zardin-pei/sons/tonnerre.mp3',
  vent: '../zardin-pei/sons/vent.mp3', jardin: '../commun/kwfx-sons/pei/jardin.mp3',
};
let ac = null; const tampons = {}, enCharge = {}; let ambiance = null;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) { return; }
  for (const k of ['pieces', 'cueille', 'tink', 'bertel', 'parfait', 'ouvre']) charger(k);
  if (reglages.son) setTimeout(lancerAmbiance, 600);
}
function charger(k) {
  if (!ac || tampons[k] || enCharge[k]) return; enCharge[k] = true;
  const url = (window.FERME_SONS && window.FERME_SONS[k]) || SONS[k]; if (!url) return;
  fetch(url).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(t => { tampons[k] = t; if (k === 'jardin') lancerAmbiance(); }).catch(() => {});
}
function jouer(k, vol = 0.7, vitesse = 1) {
  if (!reglages.son || !ac) return false; const t = tampons[k]; if (!t) { charger(k); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = t; s.playbackRate.value = vitesse; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start(); return true;
}
function lancerAmbiance() {
  if (!ac || !reglages.son || ambiance || (AM && !AM.ambianceVoulue())) return; const t = tampons.jardin; if (!t) { charger('jardin'); return; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = t; s.loop = true; g.gain.value = 0.22; s.connect(g).connect(ac.destination); s.start(); ambiance = { s, g };
}
function coupeAmbiance() { if (ambiance) { try { ambiance.s.stop(); } catch (x) {} ambiance = null; } }
function bip(f1, f2, d = 0.12, vol = 0.12) { // petit son de secours quand un fichier n'est pas chargé
  if (!reglages.son || !ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f1, ac.currentTime); o.frequency.exponentialRampToValueAtTime(f2, ac.currentTime + d);
  g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d + 0.02);
}
const son = (k, vol, v, f1 = 520, f2 = 880) => { if (!jouer(k, vol, v)) bip(f1, f2); };

// ------------------------------------------------------------- KwFX
const scene = $('scene');
const fx = window.KwFX ? KwFX.init({
  theme: 'flore', public: 'enfant', manga: 1, mode: 'trankil', support: 'web', jeu: 'ferme-pei', conteneur: scene,
  sons: reglages.son && !window.FERME_AUTONOME, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['victoire', 'debut', 'presque', 'pepite', 'combo', 'niveau'],
  messages: true, messagesTypes: ['serie', 'record', 'encourage'], echelleMessages: 0.5, hautMessages: '28%',
  dprMax: PETIT ? 1.5 : 2, secousses: false, vibrations: false,
}) : null;
// Gestionnaire de performances commun : journal de démarrage (distingue rechargement, plantage et perte graphique).
try { window.KwPerf = PERF; PERF.journal('demarrage', 'ferme-pei'); } catch (e) { /* jamais bloquant */ }
// iakwfx : l'IA spécialiste du jeu vidéo de KwFX. Elle observe en silence (images par seconde, erreurs, événements), range les boutons
// et ajoute ou retire de petits effets légers selon le plaisir de jeu. Jamais de voix, d'achat ni de pression. Ne bloque jamais le jeu.
let IA = null, AM = null, RG = null;
try { if (fx && fx.iakwfx) { IA = fx.iakwfx({ jeu: 'ferme-pei' }); if (window.KwFX.iakwfx.maitre) IA.maitre({ auto: true, journal: false, sans: ['relanceCreux', 'etincelleSurprise'] }); } } catch (e) { IA = null; }
const FX = (nom, o) => { if (fx) try { if (AM && o && o.intensite) o = Object.assign({}, o, { intensite: o.intensite * AM.intensite() }); fx.joue(nom, o); } catch (x) {} };
const EV = (nom, o) => { if (fx) try { fx.evenement(nom, o); } catch (x) {} };

// ------------------------------------------------------------- disposition du monde (3600 x 2600)
// La ferme d'origine (1280 x 800) est au centre en haut. Autour : le verger à l'ouest, les champs à l'est et au sud,
// la rhumerie et la kaz à cari au sud-ouest, le bassin à camarons plus bas, le lagon et son bateau au sud-est.
const MW = 3600, MH = 2600, DX = 760, HOR = 172;
const PARC = { dx: 148, dy: 98, w: 140, h: 84 };
const PARC_ZONES = [{ x0: 590 + DX, y0: 500 }, { x0: 2200, y0: 500 }, { x0: 1330, y0: 1000 }, ...PARC_ZONES_PLUS];
const parcPos = i => { const z = PARC_ZONES[Math.floor(i / 12)], k = i % 12; return { x: z.x0 + (k % 4) * PARC.dx, y: z.y0 + Math.floor(k / 4) * PARC.dy }; };
const BAT = {
  poulailler: { x: 1100 + DX, y: 312, w: 170, h: 135, zone: [1030 + DX, 1170 + DX, 324, 352] },
  etable:     { x: 870 + DX,  y: 316, w: 190, h: 150, zone: [800 + DX, 940 + DX, 326, 352] },
  cabris:     { x: 610 + DX,  y: 312, w: 250, h: 105, zone: [515 + DX, 700 + DX, 276, 302] },
  mare:       { x: 330 + DX,  y: 316, w: 260, h: 95,  zone: [270 + DX, 390 + DX, 276, 304] },
  moulin:     { x: 290 + DX,  y: 596, w: 190, h: 125 },
  fournil:    { x: 425 + DX,  y: 596, w: 130, h: 125 },
  fromagerie: { x: 290 + DX,  y: 752, w: 130, h: 115 },
  pressoir:   { x: 425 + DX,  y: 752, w: 150, h: 115 },
  grenier:    { x: 1195 + DX, y: 575, w: 100, h: 140 },
  etal:       { x: 1195 + DX, y: 745, w: 140, h: 105 },
  rhumerie:   { x: 1010, y: 1040, w: 200, h: 125 },
  kazcari:    { x: 1010, y: 1250, w: 190, h: 115 },
  // sources : verger, ruches, bassin, filets
  banan1: { x: 200, y: 560, w: 90, h: 130 }, mang1: { x: 350, y: 505, w: 100, h: 115 }, kok1: { x: 510, y: 560, w: 80, h: 150 },
  mang2:  { x: 270, y: 720, w: 100, h: 115 }, banan2: { x: 440, y: 730, w: 90, h: 130 }, kok2: { x: 630, y: 690, w: 80, h: 150 },
  ruche1: { x: 740, y: 560, w: 70, h: 72 },  ruche2: { x: 790, y: 720, w: 70, h: 72 },
  bassin: { x: 420, y: 1110, w: 220, h: 80 },
  filet1: { x: 2190, y: 1130, w: 120, h: 70 }, filet2: { x: 2215, y: 1520, w: 120, h: 70 },
  bateau: { x: 2350, y: 1330, w: 150, h: 100 },
  ...BAT_PLUS,
};
const TAILLE_BETE = { poule: 46, canard: 44, vache: 74, cabri: 54, cochon: 52, zebu: 78, brebis: 54 };
const TAILLE_PLANTE = new Proxy({ mayi: 60, fouraj: 46, patat: 44, kann: 66, frez: 42, anana: 56, letchi: 70, vanilie: 62, tomat: 52, piman: 50 }, { get: (o, k) => o[k] || 52 });
// la mer et ses vagues
const MER = [[3600, 985], [2480, 990], [2300, 1030], [2170, 1110], [2110, 1220], [2090, 1330], [2110, 1450], [2170, 1570], [2290, 1680], [2450, 1760], [2500, 1900], [2400, 2100], [2300, 2300], [2200, 2600], [3600, 2600]];
function dansPoly(pts, x, y) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; }
const dansMer = (x, y) => dansPoly(MER, x, y);
const prochMer = (x, y) => dansMer(x, y) || dansMer(x - 70, y) || dansMer(x + 70, y) || dansMer(x, y - 60) || dansMer(x, y + 60);
// un point est « libre » quand rien d'important n'y est posé : pour le décor et les pépites
function libre(x, y) {
  if (x < 40 || x > MW - 40 || y < 470 || y > MH - 40) return false;
  if (prochMer(x, y)) return false;
  if (y > 365 && y < 470) return false;                                  // route principale
  if (x > 880 && x < 2070 && y < 840) return false;                       // la ferme d'origine
  if (Math.abs(x - 1240) < 55 && y > 440) return false;                  // route du sud
  for (const z of PARC_ZONES) if (x > z.x0 - 100 && x < z.x0 + 3 * PARC.dx + 100 && y > z.y0 - 70 && y < z.y0 + 2 * PARC.dy + 70) return false;
  for (const id in BAT) { const b = BAT[id]; if (Math.abs(x - b.x) < b.w / 2 + 40 && y > b.y - b.h - 25 && y < b.y + 45) return false; }
  if (x > 200 && x < 640 && y > 880 && y < 1150) return false;            // la cascade et le bassin
  if (x > FORET_ZONE[0] - 60 && x < FORET_ZONE[2] + 60 && y > FORET_ZONE[1] - 60 && y < FORET_ZONE[3] + 40) return false; // les arbres de la forêt
  if (x > 3000 && x < 3420 && y > 160 && y < 1000) return false;         // la rivière
  if (Math.abs(x - 620) < 60 && y > 1480) return false; if (Math.abs(x - 900) < 60 && y > 1480 && y < 2200) return false; if (Math.abs(x - 1240) < 55 && y > 1440) return false; // routes
  if (y > 1340 && y < 1380 && ((x > 400 && x < 1260) || (x > 1240 && x < 1720))) return false;
  return true;
}
const DECOR = [
  { t: 'cocotier', x: 1248 + DX, y: 372, s: 1.05 }, { t: 'cocotier', x: 1262 + DX, y: 470, s: 0.9 }, { t: 'cocotier', x: 120 + DX, y: 330, s: 1.0 },
  { t: 'manguier', x: 205 + DX, y: 480, s: 1.0 }, { t: 'manguier', x: 640 + DX, y: 792, s: 0.85 }, { t: 'filao', x: 150 + DX, y: 600, s: 1.0 }, { t: 'filao', x: 1240 + DX, y: 700, s: 0.9 },
  { t: 'buisson', x: 505 + DX, y: 790, s: 1 }, { t: 'buisson', x: 1110 + DX, y: 790, s: 1 }, { t: 'buisson', x: 235 + DX, y: 450, s: 1 }, { t: 'buisson', x: 190 + DX, y: 760, s: 1 }, { t: 'buisson', x: 1130 + DX, y: 450, s: 0.9 },
];
(() => { // décor du reste de la carte, toujours le même
  let n = 0;
  for (let i = 0; i < 700 && n < 230; i++) {
    const x = 40 + D.bruit(i * 3.7 + 1) * (MW - 80), y = 470 + D.bruit(i * 5.9 + 2) * (MH - 510); if (!libre(x, y)) continue;
    const r = D.bruit(i * 9.1 + 4), pres = x > 1950 ? 0.35 : 0, zz = zoneDe(x, y), haut = zz === 'hauts' || zz === 'foret', t = haut ? (r < 0.3 ? 'buisson' : r < 0.55 ? 'filao' : r < 0.85 ? 'tamarin' : 'eucalyptus') : zz === 'littoral' ? (r < 0.4 ? 'buisson' : r < 0.6 ? 'filao' : 'cocotier') : r < 0.42 ? 'buisson' : r < 0.6 ? 'filao' : r < 0.78 - pres ? 'manguier' : 'cocotier';
    DECOR.push({ t, x, y, s: 0.85 + D.bruit(i * 1.3) * 0.35 }); n++;
  }
})();
const VAGUES = []; for (let i = 0; i < 420 && VAGUES.length < 130; i++) { const x = 2100 + D.bruit(i * 2.3) * 1500, y = 1000 + D.bruit(i * 4.1 + 3) * 1600; if (dansMer(x - 40, y) && dansMer(x + 40, y)) VAGUES.push([x, y]); }

// ------------------------------------------------------------- état
let S = null;               // la partie
let phase = 'menu';         // menu | jeu
let graine = 'mayi';
let accelere = 1;
const tuyaux = { meteo: null };

const total = () => Object.values(S.stock).reduce((a, b) => a + b, 0);
const cap = () => capaciteGrenier(S.niv, S.ameliorations);
const place = n => total() + n <= cap();
const avoir = id => S.stock[id] || 0;
function ajouter(id, n) { S.stock[id] = avoir(id) + n; majHud(); majCommandes(); majGraines(); }
function retirer(id, n) { S.stock[id] = Math.max(0, avoir(id) - n); if (!S.stock[id]) delete S.stock[id]; majHud(); majCommandes(); majGraines(); }
const nbSlots = niv => Math.min(6, 3 + Math.floor(niv / 3));
const prog = p => p && p.c ? borne((now() - p.t0) / (CULTURES[p.c].temps * 1000), 0, 1) : 0;
const reste = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s' : s + ' s'; };

function nouvellePartie(mode) {
  const n = now();
  const s = {
    v: 1, mode, coins: 60, xp: 0, niv: 1, ameliorations: 0, stock: { mayi: 4, fouraj: 2 },
    parcelles: Array.from({ length: NB_PARCELLES_MAX }, () => ({ c: null, t0: 0 })), enclos: {}, ateliers: {}, sources: {}, bateau: { etat: 'port' }, vu: true, commandes: [], attente: [],
    marche: { item: null, jusqu: 0 }, session: { livrees: 0, coins: 0, recoltes: 0 }, tuto: 0, derniere: n, stats: { livrees: 0, recoltes: 0 },
    evt: { prochain: n + rnd(300, 420) * 1000, actif: false, fin: 0, bache: false }, meteo: { etat: 'soleil', fin: n + rnd(70, 120) * 1000 },
  };
  for (const id of ORDRE_ENCLOS) s.enclos[id] = { etat: 'vide', t0: 0 };
  for (const id of ORDRE_ATELIERS) s.ateliers[id] = { file: [], pret: [] };
  for (const id of ORDRE_SOURCES) s.sources[id] = { t0: n };
  s.parcelles[0] = { c: 'mayi', t0: n - 14000 }; s.parcelles[1] = { c: 'mayi', t0: n - 8000 };
  return s;
}
function sauver() { if (!S || phase !== 'jeu') return; S.derniere = now(); try { localStorage.setItem(CLE(S.mode), JSON.stringify(S)); if (AM) AM.apresSauvegarde(true); } catch (x) { if (AM) AM.apresSauvegarde(false); } }
function lire(mode) {
  try { const j = JSON.parse(localStorage.getItem(CLE(mode)) || 'null'); if (j && j.v === 1) return AM ? AM.reparer(j) : j; } catch (x) {}
  const b = AM && AM.secours(mode); return b ? AM.reparer(b) : null; // sauvegarde de secours si la principale est abîmée
}

// ------------------------------------------------------------- toasts, bulles, flottants
let toastT = 0;
function toast(msg, ms = 2200) { if (AM && AM.deux && !AM.deux.toastOk(msg)) return; if (AM && AM.deux) ms *= AM.deux.dureeToast(); const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function ecran(wx, wy) { return { x: ox + wx * E, y: oy + wy * E }; }
let bulleT = 0;
function bulle(wx, wy, html, ms = 1900) { const b = $('bulle'), p = ecran(wx, wy); b.innerHTML = html; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }
function flotte(wx, wy, texte, coul = '#fff') { const p = ecran(wx, wy), d = document.createElement('div'); d.className = 'flotte'; d.textContent = texte; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.style.color = coul; $('vols').appendChild(d); setTimeout(() => d.remove(), 1200); }
function voler(src, de, vers, n = 1, fin) {
  for (let k = 0; k < n; k++) {
    const im = new Image(); im.src = src; im.className = 'vol'; im.style.left = de.x + rnd(-10, 10) + 'px'; im.style.top = de.y + rnd(-8, 8) + 'px'; $('vols').appendChild(im);
    setTimeout(() => { im.style.left = vers.x + 'px'; im.style.top = vers.y + 'px'; im.style.transform = 'translate(-50%,-50%) scale(.5)'; }, 30 + k * 70);
    setTimeout(() => { im.remove(); if (k === n - 1 && fin) fin(); }, 820 + k * 70);
  }
}
const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
function pulse(el) { el.classList.remove('rebond'); void el.offsetWidth; el.classList.add('rebond'); }
const iconeCoin = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); const g = c.createRadialGradient(24, 22, 4, 32, 32, 28); g.addColorStop(0, '#fff2a0'); g.addColorStop(1, '#e0a010'); c.beginPath(); c.arc(32, 32, 26, 0, Math.PI * 2); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8a5a10'; c.stroke(); c.beginPath(); c.arc(32, 32, 16, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = 'rgba(138,90,16,.55)'; c.stroke(); return cv.toDataURL(); })();
document.documentElement.style.setProperty('--coin', `url(${iconeCoin})`);

// ------------------------------------------------------------- niveaux
function gagnerXP(n) {
  if (S.niv >= NIV_MAX) return; S.xp += n; let monte = false;
  while (S.niv < NIV_MAX && S.xp >= xpPourNiveau(S.niv)) { S.xp -= xpPourNiveau(S.niv); S.niv++; monte = true; S.coins += 20 * S.niv; }
  majHud();
  if (monte) setTimeout(niveauGagne, 500);
}
function gagnerPieces(n, depuis) {
  S.coins += n; S.session.coins += n; majHud();
  if (depuis) { son('pieces', 0.6, 1, 700, 1100); voler(iconeCoin, depuis, centre($('pastPieces')), Math.min(6, 2 + Math.floor(n / 15)), () => pulse($('pastPieces'))); }
}
function niveauGagne() {
  if (AM) { AM.annoncer('Niveau ' + S.niv + ' gagné. Bravo !'); AM.niveauGagne(); }
  son('niveau', 0.8, 1, 400, 1200); EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 1 });
  const nv = nouveautes(S.niv); let h = `<h2>Niveau ${S.niv} !</h2><p class="sous">Bravo, ta fèrm grandit. Tu reçois ${20 * S.niv} pièces.</p><div class="nouveautes">`;
  for (const n of nv) {
    if (n.type === 'item') h += `<div class="nv"><img src="${D.icone(n.id, 56)}" alt=""><span><b>${ITEMS[n.id].nom}</b><br><i>Nouvelle culture</i></span></div>`;
    if (n.type === 'enclos') h += `<div class="nv"><span class="emo">🏡</span><span><b>${ENCLOS[n.id].nom}</b><br><i>Nouvel enclos : ${ENCLOS[n.id].bete}s</i></span></div>`;
    if (n.type === 'atelier') h += `<div class="nv"><span class="emo">🏭</span><span><b>${ATELIERS[n.id].nom}</b><br><i>Nouvel atelier</i></span></div>`;
    if (n.type === 'source') h += `<div class="nv"><img src="${D.icone(SOURCES[n.id].donne, 56)}" alt=""><span><b>${SOURCES[n.id].nom}</b><br><i>Nouveau : ${ITEMS[SOURCES[n.id].donne].nom.toLowerCase()}</i></span></div>`;
    if (n.type === 'bateau') h += `<div class="nv"><span class="emo">⛵</span><span><b>Le bateau de pêche</b><br><i>Au ponton, au sud-est</i></span></div>`;
    if (n.type === 'parcelle') h += `<div class="nv"><span class="emo">🌱</span><span><b>${n.n} parcelle${n.n > 1 ? 's' : ''} de plus</b><br><i>Plus de place pour semer</i></span></div>`;
  }
  h += SG.nouveautesNiveau(S.niv); SG.verifierChapitre();
  if (nbSlots(S.niv) > nbSlots(S.niv - 1)) h += `<div class="nv"><span class="emo">📋</span><span><b>Une commande de plus</b><br><i>Un villageois en plus à servir</i></span></div>`;
  h += `</div><div class="rangee"><button class="bouton vert" id="ok">Continuer</button></div>`;
  panneau(h); $('ok').onclick = fermerPanneau; majGraines(); remplirCommandes();
}

// ------------------------------------------------------------- commandes
function genCommande() {
  const niv = S.niv, pool = itemsDispo(niv); if (!pool.length) return null;
  const nl = niv < 2 ? 1 : Math.min(3, 1 + Math.floor(Math.random() * (1 + niv / 5)));
  const lignes = [], pris = new Set();
  while (lignes.length < nl && pris.size < pool.length) {
    const id = choix(pool); if (pris.has(id)) continue; pris.add(id);
    const cher = ITEMS[id].prix >= 30, maxN = cher ? 2 : 2 + Math.floor(niv / 4) + (ITEMS[id].prix <= 3 ? 2 : 0);
    lignes.push({ id, n: 1 + Math.floor(Math.random() * Math.min(5, maxN)) });
  }
  let val = 0, xp = 0; for (const l of lignes) { val += ITEMS[l.id].prix * l.n; xp += xpItem(l.id) * l.n; }
  const special = niv >= 4 && Math.random() < 0.12;
  const utilises = new Set(S.commandes.filter(Boolean).map(c => c.v)); const libres = VILLAGEOIS.map((_, i) => i).filter(i => !utilises.has(i));
  return { v: choix(libres.length ? libres : VILLAGEOIS.map((_, i) => i)), lignes, coins: Math.round(val * (special ? 2.2 : 1.4)) + 2, xp: Math.round(xp * (special ? 1.8 : 1.3)) + 2, special };
}
function remplirCommandes() {
  const slots = nbSlots(S.niv); let change = false;
  for (let i = 0; i < slots; i++) if (!S.commandes[i] && (!S.attente[i] || now() >= S.attente[i])) { const c = genCommande(); if (c) { S.commandes[i] = c; S.attente[i] = 0; change = true; } }
  if (change) majCommandes();
}
const manque = c => c.lignes.map(l => ({ id: l.id, n: Math.max(0, l.n - avoir(l.id)) })).filter(l => l.n > 0);
function majCommandes() {
  if (!S) return; const zone = $('liste'); const slots = nbSlots(S.niv); let h = '';
  for (let i = 0; i < slots; i++) {
    const c = S.commandes[i];
    if (!c) { h += `<div class="cmd attente"><span>…</span></div>`; continue; }
    const v = VILLAGEOIS[c.v], pret = manque(c).length === 0;
    h += `<div class="cmd ${pret ? 'pret' : ''} ${c.special ? 'special' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="Commande de ${v.nom}">
      <img class="por" src="${D.portrait(v, 52)}" alt=""><div class="lignes">${c.lignes.map(l => { const ok = avoir(l.id) >= l.n; return `<div class="chip ${ok ? 'ok' : ''}"><img src="${D.icone(l.id, 34)}" alt=""><b>${ok ? '✓' : avoir(l.id) + '/' + l.n}</b>${ok ? `<i>${l.n}</i>` : ''}</div>`; }).join('')}</div>
      <div class="gain"><span class="pi"></span>${c.coins}<span class="xp">★${c.xp}</span></div><button class="jeter" data-x="${i}" aria-label="Refuser cette commande">×</button></div>`;
  }
  zone.innerHTML = h;
  zone.querySelectorAll('.cmd[data-i]').forEach(el => { el.onclick = ev => { if (ev.target.closest('.jeter')) return; livrer(+el.dataset.i, el); }; });
  zone.querySelectorAll('.jeter').forEach(el => { el.onclick = ev => { ev.stopPropagation(); if (reglages.confirme && !el.dataset.sur) { el.dataset.sur = '1'; toast('Touche encore × pour refuser cette commande.'); setTimeout(() => { delete el.dataset.sur; }, 2500); return; } const i = +el.dataset.x; S.commandes[i] = null; S.attente[i] = now() + 25000; majCommandes(); son('tink', 0.5, 0.8); }; });
}
function livrer(i, el) {
  const c = S.commandes[i]; if (!c) return; const m = manque(c);
  if (m.length) { toast('Il te manque : ' + m.map(l => l.n + ' ' + ITEMS[l.id].nom.toLowerCase()).join(', ')); son('tink', 0.4, 0.7, 300, 220); return; }
  const de = el ? centre(el) : { x: 100, y: 200 };
  for (const l of c.lignes) { retirer(l.id, l.n); voler(D.icone(l.id, 40), de, centre($('pastGrenier')), 1); }
  S.commandes[i] = null; S.attente[i] = now() + rnd(6, 14) * 1000; S.session.livrees++; S.stats.livrees++;
  gagnerPieces(c.coins, de); gagnerXP(c.xp);
  son('parfait', 0.7, 1, 600, 1300); EV('bonne', { x: de.x + 90, y: de.y, points: c.coins, couleur: '#f2b632' }); FX('poussiereOr', { x: de.x + 70, y: de.y, intensite: 0.6 }); if (c.special) FX('etoiles', { x: de.x + 70, y: de.y, intensite: 1 });
  flotte((de.x - ox) / E + 60, (de.y - oy) / E, choix(MERCI), '#fff'); majCommandes(); majJournee();
  if (S.tuto === 2) etapeTuto(3);
  setTimeout(remplirCommandes, 14500);
}

// ------------------------------------------------------------- parcelles
let drag = null, trace = [];
function parcelleSous(wx, wy) { for (let i = 0; i < NB_PARCELLES_MAX; i++) { const p = parcPos(i); if (Math.abs(wx - p.x) <= PARC.w / 2 && Math.abs(wy - p.y) <= PARC.h / 2) return i; } return -1; }
function toucherParcelle(i, balayage) { const sn = RG ? RG.avant(i, balayage) : null; let r = SG.toucherParcelle(i, balayage); if (RG) r = RG.apres(i, r, sn, balayage); if (r === 2 && AM) { AM.apresRecolte(i); AM.deux.recolteFaite(); } return r; }

// ------------------------------------------------------------- enclos
function toucherEnclos(id) {
  const d = ENCLOS[id], b = BAT[id]; if (d.niv > S.niv) { toast(`${d.nom} : niveau ${d.niv}`); return; }
  const e = S.enclos[id], n = SG.nbBetes(id), ec = ecran(b.x, b.y - b.h * 0.6);
  if (SG.enclosEtat(id, e)) return;
  if (e.etat === 'pret') {
    if (!place(n)) { toast('Le grenier est plein ! Vends ou livre pour faire de la place.'); return; }
    e.etat = 'vide'; const nn = n + SG.bonheurProduit(id); ajouter(d.donne, nn); SG.collecte(id, nn); gagnerXP(Math.max(1, Math.round(n * ITEMS[d.donne].prix / 4)));
    voler(D.icone(d.donne, 40), ec, centre($('pastGrenier')), Math.min(n, 4), () => pulse($('pastGrenier'))); son('cueille', 0.5, 1.1, 500, 800); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#fff0c0' }); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.5 });
    flotte(b.x, b.y - b.h, '+' + n, '#fff'); betes[id].forEach(a => a.heureux = 1); if (S.tuto === 3) etapeTuto(4); return;
  }
  if (e.etat === 'vide') {
    const dispo = k => avoir(k) + (k === 'fouraj' ? avoir('foin') : 0), prendre = (k, v) => { if (k === 'fouraj') { const f = Math.min(avoir('fouraj'), v); if (f) retirer('fouraj', f); if (v - f > 0) retirer('foin', v - f); } else retirer(k, v); };
    const besoin = Object.entries(d.mange).map(([k, v]) => [k, v * n]);
    if (besoin.every(([k, v]) => dispo(k) >= v)) { besoin.forEach(([k, v]) => prendre(k, v)); e.etat = 'mange'; e.t0 = now(); son('van', 0.4, 1.2, 300, 420); FX('poussiere', { x: ec.x, y: ec.y + 30, intensite: 0.3 }); FX('feuilles', { x: ec.x, y: ec.y + 30, intensite: 0.3 }); betes[id].forEach(a => a.mange = 4); flotte(b.x, b.y - b.h * 0.5, 'Miam !', '#fff'); }
    else { const m = besoin.filter(([k, v]) => dispo(k) < v).map(([k, v]) => (v - dispo(k)) + ' ' + ITEMS[k].nom.toLowerCase()); toast(`Les ${d.bete}s ont faim. Il te manque : ${m.join(', ')}`); son('tink', 0.4, 0.7, 300, 220); }
    return;
  }
  bulle(b.x, b.y - b.h - 10, `<b>${d.nom}</b><br>${n} ${d.bete}${n > 1 ? 's' : ''} ${d.verbe} dans ${reste(e.t0 + d.temps * 1000 - now())}`, 2200);
}

// ------------------------------------------------------------- ateliers
function majAtelier(id) {
  const a = S.ateliers[id], def = ATELIERS[id];
  if (a.file.length && a.file[0].t0 == null) a.file[0].t0 = now();
  while (a.file.length) {
    const r = def.recettes.find(x => x.id === a.file[0].r), fin = a.file[0].t0 + SG.dureeRecette(id, r) * 1000;
    if (now() < fin) break; a.pret.push(r.sort); SG.finRecette(id, r); a.file.shift(); if (a.file.length) a.file[0].t0 = fin;
  }
}
function ouvrirAtelier(id) {
  const def = ATELIERS[id]; if (def.niv > S.niv) { toast(`${def.nom} : niveau ${def.niv}`); return; }
  majAtelier(id); const a = S.ateliers[id];
  let h = `<h2>${def.nom}</h2><p class="sous">Jusqu'à ${FILE_MAX} fabrications à la suite. Elles continuent quand tu es parti.</p><div class="file">`;
  for (let k = 0; k < FILE_MAX; k++) {
    const f = a.file[k];
    if (!f) { h += `<div class="fente vide">libre</div>`; continue; }
    const r = def.recettes.find(x => x.id === f.r), g = k === 0 ? borne((now() - f.t0) / (SG.dureeRecette(id, r) * 1000), 0, 1) : 0;
    h += `<div class="fente"><img src="${D.icone(r.sort, 44)}" alt=""><div class="piste"><i style="width:${Math.round(g * 100)}%"></i></div><small>${k === 0 ? reste(f.t0 + SG.dureeRecette(id, r) * 1000 - now()) : 'en attente'}</small></div>`;
  }
  h += `</div>` + SG.noteAtelier(id);
  if (a.pret.length) h += `<div class="rangee"><button class="bouton or" id="recup">Récupérer ${a.pret.length} produit${a.pret.length > 1 ? 's' : ''}</button></div>`;
  h += `<h3>Recettes</h3>`;
  for (const r of def.recettes) {
    const ok = Object.entries(r.ent).every(([k, v]) => avoir(k) >= v) && a.file.length < FILE_MAX;
    h += `<div class="recette"><div class="ent">${Object.entries(r.ent).map(([k, v]) => `<span class="chip ${avoir(k) >= v ? 'ok' : ''}"><img src="${D.icone(k, 30)}" alt=""><b>${avoir(k)}/${v}</b></span>`).join('')}</div><span class="fleche">→</span><div class="sort"><img src="${D.icone(r.sort, 44)}" alt=""><span>${ITEMS[r.sort].nom}<br><small>${reste(SG.dureeRecette(id, r) * 1000)} · ${ITEMS[r.sort].prix} pièces</small><br>${SG.etapesRecette(r)}</span></div><button class="bouton vert petit" data-r="${r.id}" ${ok ? '' : 'disabled'}>Lancer</button></div>`;
  }
  panneau(h);
  $('panneau').querySelectorAll('[data-r]').forEach(b => b.onclick = () => lancerRecette(id, b.dataset.r));
  const rc = $('recup'); if (rc) rc.onclick = () => { collecterAtelier(id); ouvrirAtelier(id); };
  const rafraichir = () => { const p = $('panneau'); if (p.classList.contains('cache') || p.dataset.id !== 'atelier:' + id || panneauTouche) return; const st = p.scrollTop; majAtelier(id); ouvrirAtelier(id); p.scrollTop = st; };
  $('panneau').dataset.id = 'atelier:' + id; clearInterval(tuyaux.panneau); tuyaux.panneau = setInterval(rafraichir, 1000);
}
function lancerRecette(id, rid) {
  const def = ATELIERS[id], a = S.ateliers[id], r = def.recettes.find(x => x.id === rid);
  if (a.file.length >= FILE_MAX || !Object.entries(r.ent).every(([k, v]) => avoir(k) >= v) || !SG.peutLancer(id, r)) return;
  for (const [k, v] of Object.entries(r.ent)) retirer(k, v); SG.lancee(id, r);
  a.file.push({ r: rid, t0: a.file.length ? null : now() }); son('ouvre', 0.5, 1, 300, 500);
  const b = BAT[id], ec = ecran(b.x, b.y - 50); FX('poussiere', { x: ec.x, y: ec.y, intensite: 0.4 }); FX('etincelles', { x: ec.x, y: ec.y - 20, intensite: 0.3 }); ouvrirAtelier(id);
}
function collecterAtelier(id) {
  const a = S.ateliers[id], b = BAT[id], ec = ecran(b.x, b.y - 80); let n = 0;
  while (a.pret.length && place(1)) { const it = a.pret.shift(); ajouter(it, 1); SG.apresCollecte(it); gagnerXP(xpItem(it)); n++; voler(D.icone(it, 40), ec, centre($('pastGrenier')), 1); }
  if (n) { son('parfait', 0.6, 1.1, 600, 1200); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#c8a050' }); FX('poussiereOr', { x: ec.x, y: ec.y, intensite: 0.6 }); flotte(b.x, b.y - 100, '+' + n, '#fff'); }
  if (a.pret.length) toast('Le grenier est plein. Il reste des produits à récupérer.');
}

// ------------------------------------------------------------- sources : verger, ruches, bassin, filets
const srcPret = id => now() >= S.sources[id].t0 + SOURCES[id].temps * 1000;
function toucherSource(id) {
  const d = SOURCES[id], b = BAT[id]; if (d.niv > S.niv) { toast(`${d.nom} : niveau ${d.niv}`); return; }
  const s = S.sources[id], ec = ecran(b.x, b.y - b.h * 0.6), nom = ITEMS[d.donne].nom.toLowerCase();
  if (srcPret(id)) {
    if (!place(d.qte)) { toast('Le grenier est plein ! Vends ou livre pour faire de la place.'); return; }
    s.t0 = now(); s.sec = 1; ajouter(d.donne, d.qte); gagnerXP(Math.max(1, Math.round(d.qte * ITEMS[d.donne].prix / 4)));
    voler(D.icone(d.donne, 40), ec, centre($('pastGrenier')), Math.min(d.qte, 3), () => pulse($('pastGrenier'))); son('cueille', 0.5, 1.05, 500, 800);
    EV('bonne', { x: ec.x, y: ec.y, points: d.qte, couleur: '#ffd24a' }); FX(d.dessin === 'ruche' || d.dessin === 'bassin' || d.dessin === 'filet' ? 'etincelles' : 'feuilles', { x: ec.x, y: ec.y, intensite: 0.5 }); flotte(b.x, b.y - b.h, '+' + d.qte, '#fff');
    return;
  }
  s.sec = 0.6; bulle(b.x, b.y - b.h - 10, `<b>${d.nom}</b><br>${d.qte} ${nom} ${d.verbe} dans ${reste(s.t0 + d.temps * 1000 - now())}`, 2200);
}

// ------------------------------------------------------------- le bateau de pêche
function etatBateau() { const b = S.bateau; if (b.etat === 'mer' && now() >= b.t0 + b.duree * 1000) b.etat = 'retour'; return b.etat; }
function toucherBateau() {
  if (S.niv < BATEAU.niv) { toast(`Le bateau de pêche : niveau ${BATEAU.niv}`); return; }
  const e = etatBateau(), b = S.bateau, pos = BAT.bateau;
  if (e === 'retour') { collecterBateau(); return; }
  if (e === 'mer') { const so = BATEAU.sorties.find(x => x.id === b.sortie); bulle(pos.x + 120, pos.y - 90, `<b>${so ? so.nom : 'Le bateau'}</b><br>revient dans ${reste(b.t0 + b.duree * 1000 - now())}`, 2400); return; }
  let h = `<h2>Le bateau de pêche</h2><p class="sous">Choisis où partir. Le bateau continue même si tu quittes le jeu.</p>`;
  for (const so of BATEAU.sorties) h += `<div class="recette"><div class="sort"><span class="emo">⛵</span><span>${so.nom}<br><small>${reste(so.temps * 1000)} · ${Object.entries(so.prises).map(([k, [a, z]]) => ITEMS[k].nom.toLowerCase() + ' ' + a + (z > a ? '-' + z : '')).join(', ')}</small></span></div><button class="bouton vert petit" data-s="${so.id}">Partir</button></div>`;
  h += `<div class="rangee"><button class="bouton vert" id="peche3">🎣 Pêcher moi-même au large</button></div>`;
  panneau(h); $('panneau').querySelectorAll('[data-s]').forEach(bt => bt.onclick = () => partirPecher(bt.dataset.s)); $('peche3').onclick = () => SG.pecherAuLarge();
}
function partirPecher(id) {
  const so = BATEAU.sorties.find(x => x.id === id), prises = {};
  for (const [k, [a, z]] of Object.entries(so.prises)) prises[k] = a + Math.floor(Math.random() * (z - a + 1));
  S.bateau = { etat: 'mer', sortie: id, t0: now(), duree: so.temps, prises }; fermerPanneau(); son('van', 0.5, 0.9, 300, 420); const ec = ecran(BAT.bateau.x, BAT.bateau.y - 40); FX('poussiere', { x: ec.x, y: ec.y + 20, intensite: 0.4 }); toast(`Le bateau part ! Retour dans ${reste(so.temps * 1000)}.`, 2600);
}
function collecterBateau() {
  const b = S.bateau, n = Object.values(b.prises).reduce((x, y) => x + y, 0), pos = BAT.bateau, ec = ecran(pos.x, pos.y - 60);
  if (!place(n)) { toast('Le grenier est plein ! Fais de la place pour décharger la pêche.'); return; }
  for (const [k, q] of Object.entries(b.prises)) { ajouter(k, q); gagnerXP(Math.max(1, Math.round(q * ITEMS[k].prix / 4))); voler(D.icone(k, 40), ec, centre($('pastGrenier')), Math.min(q, 3), () => pulse($('pastGrenier'))); }
  S.bateau = { etat: 'port' }; son('parfait', 0.6, 1.1, 600, 1200); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#7ad0e8' }); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.6 }); flotte(pos.x, pos.y - 90, '+' + n, '#fff');
}

// ------------------------------------------------------------- stock et marché
function ouvrirStock() {
  const ids = Object.keys(ITEMS).filter(id => avoir(id) > 0);
  let h = `<h2>Le grenier</h2><p class="sous">${total()} sur ${cap()} places utilisées.</p><div class="jauge-gr"><i style="width:${Math.round(total() / cap() * 100)}%"></i></div>`;
  h += ids.length ? `<div class="grille-stock">${ids.map(id => `<div class="stk"><img src="${D.icone(id, 44)}" alt=""><b>${avoir(id)}</b><small>${ITEMS[id].nom}</small></div>`).join('')}</div>` : `<p>Le grenier est vide. Sème, récolte et élève !</p>`;
  h += `<div class="rangee"><button class="bouton or" id="agrandir">Agrandir : +25 places pour ${coutGrenier(S.ameliorations)} <span class="pi"></span></button></div>`;
  panneau(h); $('agrandir').onclick = () => {
    const c = coutGrenier(S.ameliorations); if (S.coins < c) { toast('Pas assez de pièces.'); return; }
    S.coins -= c; S.ameliorations++; majHud(); son('niveau', 0.6, 1.2); EV('bonne', { x: innerWidth / 2, y: innerHeight / 2 }); ouvrirStock();
  };
}
function majMarche() { if (now() >= S.marche.jusqu || !S.marche.item) { const pool = itemsDispo(S.niv); S.marche.item = choix(pool); S.marche.jusqu = now() + rnd(240, 420) * 1000; } }
const prixVente = id => Math.round(ITEMS[id].prix * (S.marche.item === id ? 1.5 : 1) * SG.bonusFete(id));
function ouvrirMarche() {
  majMarche(); const ids = Object.keys(ITEMS).filter(id => avoir(id) > 0);
  let h = `<h2>L'étal du marché</h2><p class="sous">Aujourd'hui, on cherche <b>${ITEMS[S.marche.item].nom.toLowerCase()}</b> : payé 50 % de plus pendant ${reste(S.marche.jusqu - now())}.</p>`;
  if (!ids.length) h += `<p>Tu n'as rien à vendre pour l'instant.</p>`;
  for (const id of ids) {
    h += `<div class="vente ${S.marche.item === id ? 'vedette' : ''}"><img src="${D.icone(id, 44)}" alt=""><span class="nom">${ITEMS[id].nom}<br><small>${avoir(id)} en stock · ${prixVente(id)} <span class="pi"></span> l'unité</small></span><button class="bouton vert petit" data-v="${id}" data-n="1">Vendre 1</button><button class="bouton or petit" data-v="${id}" data-n="all">Tout</button></div>`;
  }
  panneau(h);
  $('panneau').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const id = b.dataset.v, n = b.dataset.n === 'all' ? avoir(id) : 1; vendre(id, n); ouvrirMarche(); });
}
function vendre(id, n) {
  n = Math.min(n, avoir(id)); if (n <= 0) return; const gain = prixVente(id) * n; retirer(id, n);
  const b = BAT.etal, ec = ecran(b.x, b.y - 60); gagnerPieces(gain, ec); FX('poussiereOr', { x: ec.x, y: ec.y, intensite: 0.5 }); flotte(b.x, b.y - 90, '+' + gain, '#ffe27a');
}

// ------------------------------------------------------------- menu, journée, bilan
const SEUILS = [3, 6, 10];
const etoilesJournee = () => SEUILS.filter(s => S.session.livrees >= s).length;
function majJournee() { if (!S) return; const e = etoilesJournee(), prochain = SEUILS.find(s => S.session.livrees < s); $('journee').innerHTML = `<span>${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span> <small>${prochain ? S.session.livrees + '/' + prochain : 'Bravo !'}</small>`; }
function ouvrirMenu() {
  const e = etoilesJournee();
  let h = `<h2>Ta fèrm</h2><p class="sous">${S.mode === 'trankil' ? 'Mi vé zoué trankil' : 'Mi rode problèm'} · niveau ${S.niv}</p>
  <div class="carte-j"><b>Ta journée : ${S.session.livrees} commande${S.session.livrees > 1 ? 's' : ''} livrée${S.session.livrees > 1 ? 's' : ''}</b><div class="etoiles">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div><small>Livre ${SEUILS[0]}, ${SEUILS[1]} et ${SEUILS[2]} commandes pour gagner 1, 2 et 3 étoiles, puis termine ta journée pour recevoir des letchis précieux.</small></div>
  <div class="rangee"><button class="bouton or" id="finJ">Terminer ma journée</button></div>
  ${AM ? AM.menuHtml() : ''}
  <div class="rangee"><button class="bouton" id="bSon">${reglages.son ? 'Son activé' : 'Son coupé'}</button><button class="bouton" id="bMenu">Changer de mode</button></div>
  <p class="astuce">${choix(ASTUCES)}</p>`;
  panneau(h);
  $('finJ').onclick = finDeJournee; if (AM) AM.menuBind();
  $('bSon').onclick = () => { reglages.son = !reglages.son; try { localStorage.setItem(CLE_REGL, JSON.stringify(reglages)); } catch (x) {} if (fx) try { fx.regler({ sons: reglages.son && !window.FERME_AUTONOME }); } catch (x) {} if (reglages.son) lancerAmbiance(); else coupeAmbiance(); $('bSon').textContent = reglages.son ? 'Son activé' : 'Son coupé'; };
  $('bMenu').onclick = () => { fermerPanneau(); sauver(); montrerMenu(); };
}
function finDeJournee() {
  const e = etoilesJournee(), s = S.session;
  let h = `<h2>Fin de journée</h2><div class="etoiles grand">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div>
  <p>${s.livrees} commande${s.livrees > 1 ? 's' : ''} livrée${s.livrees > 1 ? 's' : ''}, ${s.recoltes} récolte${s.recoltes > 1 ? 's' : ''}, ${s.coins} pièces gagnées.</p>
  <div id="bilanGains"></div><div class="rangee"><button class="bouton vert" id="suite">Continuer à jouer</button></div>`;
  panneau(h);
  if (fx) try { fx.finPartie(e * 100 + s.livrees); } catch (x) {}
  if (e >= 2) EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.35 });
  if (window.KwLetchisFin) { try { window.KwLetchisFin.envoyer(e, S.mode === 'trankil' ? 'trankil' : 'probleme', $('bilanGains'), null); } catch (x) {} }
  $('suite').onclick = () => { try { if (window.KwLetchisFin) window.KwLetchisFin.cacher(); } catch (x) {} S.session = { livrees: 0, coins: 0, recoltes: 0 }; majJournee(); fermerPanneau(); sauver(); };
}

// ------------------------------------------------------------- panneaux
function panneau(html) { const p = $('panneau'); p.innerHTML = `<button class="fermer" id="fermer" aria-label="Fermer">✕</button>` + html; p.classList.remove('cache'); $('voile').classList.remove('cache'); p.dataset.id = ''; clearInterval(tuyaux.panneau); $('fermer').onclick = fermerPanneau; p.scrollTop = 0; }
function fermerPanneau() { $('panneau').classList.add('cache'); $('voile').classList.add('cache'); $('panneau').dataset.id = ''; clearInterval(tuyaux.panneau); }
$('voile').onclick = fermerPanneau;
let panneauTouche = false; // on ne reconstruit pas le panneau d'un atelier pendant qu'un doigt est posé dessus
$('panneau').addEventListener('pointerdown', () => { panneauTouche = true; });
addEventListener('pointerup', () => setTimeout(() => { panneauTouche = false; }, 250)); addEventListener('pointercancel', () => { panneauTouche = false; });

// ------------------------------------------------------------- tutoriel
const TUTO = [
  'Bienvenue à la fèrm ! Glisse une graine d’en bas vers une parcelle vide pour la semer. Tu peux aussi toucher la graine, puis balayer les parcelles.',
  'Bravo ! Le maïs pousse en 30 secondes. Quand il est doré, glisse ton doigt dessus pour le récolter.',
  'À gauche, les villageois passent commande. Touche une commande quand tu as tout ce qu\'il faut.',
  'Les poules ont faim : touche le poulailler pour les nourrir au maïs, puis reviens chercher les œufs.',
];
function etapeTuto(n) { if (!S || S.tuto >= n) return; S.tuto = n; majTuto(); }
function majTuto() { const c = $('coach'); if (!S || S.tuto >= TUTO.length) { c.classList.add('cache'); return; } c.querySelector('span').textContent = TUTO[S.tuto]; c.classList.remove('cache'); }
$('coachOk').onclick = () => { if (S) { S.tuto = TUTO.length; majTuto(); } };

// ------------------------------------------------------------- HUD
function majHud() {
  if (!S) return; const need = xpPourNiveau(S.niv);
  $('niv').textContent = S.niv; $('xpFill').style.width = (S.niv >= NIV_MAX ? 100 : Math.round(S.xp / need * 100)) + '%'; $('xpTxt').textContent = S.niv >= NIV_MAX ? 'Niveau max' : S.xp + ' / ' + need;
  majPuces(); $('nbPieces').textContent = S.coins; $('nbStock').textContent = total() + '/' + cap(); $('pastGrenier').classList.toggle('plein', total() >= cap() * 0.92);
}
function majGraines() {
  if (!S) return; let h = '';
  for (const id of ORDRE_CULTURES) {
    const c = CULTURES[id], ok = c.niv <= S.niv;
    h += `<${ok ? 'button' : 'div'} class="graine ${graine === id ? 'actif' : ''} ${ok ? '' : 'verrou'}" data-g="${id}" aria-label="${ITEMS[id].nom}" ${ok ? `aria-pressed="${graine === id}"` : 'aria-disabled="true"'}><img src="${D.icone(id, 46)}" alt="" draggable="false"><small>${ok ? c.graine + ' <span class="pi"></span>' : 'Niv ' + c.niv}</small>${ok && avoir(id) ? `<em>${avoir(id)}</em>` : ''}</${ok ? 'button' : 'div'}>`;
  }
  $('graines').innerHTML = h;
  $('graines').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = b.dataset.g; if (CULTURES[id].niv > S.niv) { toast(`${ITEMS[id].nom} : niveau ${CULTURES[id].niv}`); return; } graine = id; son('tink', 0.4, 1.2); majGraines(); });
}

/* Glisser-déposer d'une graine de la barre vers une parcelle */
let glisse = null, supprimeClic = false, cibleGlisse = -1;
(function () {
  const bar = $('graines'), fant = document.createElement('div'); fant.id = 'fantomeGraine'; document.body.appendChild(fant);
  const fin = () => { fant.style.display = 'none'; document.body.classList.remove('glisse'); glisse = null; };
  bar.addEventListener('dragstart', ev => ev.preventDefault());
  bar.addEventListener('pointerdown', ev => {
    const b = ev.target.closest('[data-g]'); if (!b || phase !== 'jeu') return;
    const id = b.dataset.g; if (CULTURES[id].niv > S.niv) return;
    glisse = { id, x0: ev.clientX, y0: ev.clientY, actif: false, pid: ev.pointerId, src: b.querySelector('img').src };
  });
  addEventListener('pointermove', ev => {
    if (!glisse || ev.pointerId !== glisse.pid) return;
    const dx = ev.clientX - glisse.x0, dy = ev.clientY - glisse.y0;
    if (!glisse.actif) {
      if (Math.hypot(dx, dy) < 10) return;
      if (ev.pointerType !== 'mouse' && Math.abs(dx) > Math.abs(dy) * 1.4) { glisse = null; return; } /* défilement horizontal de la barre */
      glisse.actif = true; graine = glisse.id; son('tink', 0.4, 1.2); audio();
      fant.innerHTML = `<img src="${glisse.src}" alt="">`; fant.style.display = 'block'; document.body.classList.add('glisse');
      try { bar.setPointerCapture(ev.pointerId); } catch (x) {}
    }
    fant.style.transform = `translate(${ev.clientX - 34}px, ${ev.clientY - 74}px)`;
    const p = monde(ev), i = parcelleSous(p.x, p.y); glisse.cible = i >= 0 && i < nbParcelles(S.niv) ? i : -1; cibleGlisse = glisse.cible;
  });
  const lacher = ev => {
    if (!glisse || ev.pointerId !== glisse.pid) return;
    if (glisse.actif) {
      supprimeClic = true; setTimeout(() => { supprimeClic = false; }, 120);
      const p = monde(ev), i = parcelleSous(p.x, p.y);
      if (ev.type === 'pointerup' && i >= 0 && i < nbParcelles(S.niv)) { const r = toucherParcelle(i, false); if (r === 1) FX('etoiles', { x: ev.clientX, y: ev.clientY, intensite: 0.6 }); }
      else if (ev.type === 'pointerup') toast('Dépose la graine sur une parcelle');
      majGraines();
    }
    cibleGlisse = -1; fin();
  };
  addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  bar.addEventListener('click', ev => { if (supprimeClic) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
})();

// ------------------------------------------------------------- météo et événements
function appliquerMeteo(etat) {
  S.meteo.etat = etat; if (!fx) return;
  const nom = { pluie: 'pluie', orage: 'orage', vent: 'alize' }[etat] || null;
  try { fx.meteo(nom, { force: etat === 'pluie' ? 0.9 : 0.8 }); } catch (x) {}
  if (etat === 'orage') jouer('tonnerre', 0.4); else if (etat === 'vent') jouer('vent', 0.3); else if (etat === 'soleil') jouer('oiseau', 0.2);
}
function tickMeteo(dt) {
  if (now() >= S.meteo.fin) {
    const r = Math.random(), pb = S.mode === 'probleme';
    const etat = r < (pb ? 0.4 : 0.55) ? 'soleil' : r < 0.7 ? 'nuages' : r < (pb ? 0.88 : 1) ? 'pluie' : 'orage';
    S.meteo.fin = now() + rnd(60, 150) * 1000; appliquerMeteo(etat);
    if (etat === 'pluie') toast('La pluie arrive : les cultures poussent plus vite !', 2600);
  }
  if (S.meteo.etat === 'pluie' || S.meteo.etat === 'orage') for (const p of S.parcelles) if (p.c && prog(p) < 1) p.t0 -= dt * 300;
}
function tickEvenement() {
  const ev = S.evt; if (S.mode !== 'probleme') return;
  if (!ev.actif && now() >= ev.prochain) {
    ev.actif = true; ev.bache = false; ev.fin = now() + 22000; $('bache').classList.remove('cache');
    const b = $('bandeau'); b.textContent = 'Coup de vent annoncé ! Bâche tes cultures avant qu\'il arrive.'; b.className = 'orange'; appliquerMeteo('vent'); son('vent', 0.5, 1);
  }
  if (ev.actif) {
    const r = Math.ceil((ev.fin - now()) / 1000); $('bacheTxt').textContent = 'Bâcher (' + Math.max(0, r) + ' s)';
    if (now() >= ev.fin) {
      ev.actif = false; ev.prochain = now() + rnd(360, 540) * 1000; $('bache').classList.add('cache'); $('bandeau').className = 'cache';
      if (ev.bache) { toast('Bien protégé ! Le vent est passé sans dégât.'); gagnerXP(4); EV('bonne', { x: innerWidth / 2, y: innerHeight / 2, points: 4 }); appliquerMeteo('nuages'); }
      else {
        const cibles = S.parcelles.map((p, i) => [p, i]).filter(([p]) => p.c); const pert = Math.min(2, cibles.length);
        for (let k = 0; k < pert; k++) { const [p, i] = cibles.splice(Math.floor(Math.random() * cibles.length), 1)[0]; const pos = parcPos(i), ec = ecran(pos.x, pos.y); p.c = null; FX('feuilles', { x: ec.x, y: ec.y, intensite: 1 }); }
        for (const id of ORDRE_ENCLOS) if (S.enclos[id].etat === 'mange') S.enclos[id].t0 += 30000;
        toast(pert ? 'Le vent a abîmé ' + pert + ' parcelle' + (pert > 1 ? 's' : '') + '. Pense à bâcher la prochaine fois.' : 'Le vent est passé : rien à abîmer.', 3200); appliquerMeteo('nuages');
      }
    }
  }
}
$('bache').onclick = () => { if (!S || !S.evt.actif || S.evt.bache) return; S.evt.bache = true; $('bacheTxt').textContent = 'Cultures bâchées'; $('bache').classList.add('fait'); son('van', 0.6, 1.1); for (let i = 0; i < nbParcelles(S.niv); i++) { const p = parcPos(i), ec = ecran(p.x, p.y); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.3 }); } setTimeout(() => $('bache').classList.remove('fait'), 600); };

// ------------------------------------------------------------- animation des bêtes
const betes = {};
function initBetes() {
  for (const id of ORDRE_ENCLOS) {
    const d = ENCLOS[id], n = SG.nbBetes(id), z = BAT[id].zone, liste = betes[id] || (betes[id] = []);
    while (liste.length < n) { const x = rnd(z[0], z[1]), y = rnd(z[2], z[3]); liste.push({ x, y, tx: x, ty: y, dir: Math.random() < 0.5 ? 1 : -1, ph: rnd(0, 6), pause: rnd(0, 2), mange: 0, heureux: 0 }); }
    liste.length = n;
  }
}
function tickBetes(dt) {
  for (const id of ORDRE_ENCLOS) {
    const z = BAT[id].zone, d = ENCLOS[id];
    for (const a of betes[id] || []) {
      if (a.mange > 0) a.mange -= dt; if (a.heureux > 0) a.heureux -= dt * 0.8; if (a.saut > 0) a.saut -= dt * 2.2;
      if (a.pause > 0) { a.pause -= dt; continue; }
      const dx = a.tx - a.x, dy = a.ty - a.y, dist = Math.hypot(dx, dy);
      if (dist < 3) { a.tx = rnd(z[0], z[1]); a.ty = rnd(z[2], z[3]); a.pause = rnd(0.6, 3.2); if (Math.random() < 0.5) a.mange = rnd(0.8, 1.6); }
      else { const v = d.bete === 'vache' ? 14 : d.bete === 'cabri' ? 24 : 30; a.x += dx / dist * v * dt; a.y += dy / dist * v * dt; a.dir = dx >= 0 ? 1 : -1; a.ph += dt * 9; }
    }
  }
}
const passants = [];
function initPassants() { passants.length = 0; for (let i = 0; i < 9; i++) passants.push({ look: VILLAGEOIS[(i * 3 + 1) % VILLAGEOIS.length], x: rnd(100, MW - 100), y: 408 + rnd(0, 26), dir: i % 2 ? -1 : 1, v: rnd(26, 44), ph: rnd(0, 6), pause: 0 }); }
function tickPassants(dt) { for (const p of passants) { if (p.pause > 0) { p.pause -= dt; continue; } p.x += p.dir * p.v * dt; p.ph += dt * 7; if (p.x > MW + 60) { p.x = -60; p.y = 408 + rnd(0, 26); } if (p.x < -60) { p.x = MW + 60; p.y = 408 + rnd(0, 26); } } }

// ------------------------------------------------------------- tick général
let derniereSauv = 0, ancienNiv = 0;
function tick(dt) {
  if (!S || phase !== 'jeu') return;
  SG.tickMeteo(dt); tickEvenement(); SG.tick(dt); tickBetes(dt); tickPassants(dt); tickPepites(dt);
  for (const id of ORDRE_SOURCES) { const so = S.sources[id]; if (so.sec > 0) so.sec -= dt * 1.4; } for (const d of DECOR) if (d.sec > 0) d.sec -= dt * 1.5;
  for (const id of ORDRE_ENCLOS) { const e = S.enclos[id], d = ENCLOS[id]; if (e.etat === 'mange' && now() >= e.t0 + d.temps * 1000) { e.etat = 'pret'; if (d.niv <= S.niv) { const b = BAT[id], ec = ecran(b.x, b.y - b.h); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.3 }); } } }
  for (const id of ORDRE_ATELIERS) { const nb = S.ateliers[id].pret.length; majAtelier(id); if (S.ateliers[id].pret.length > nb) { const b = BAT[id], ec = ecran(b.x, b.y - 100); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.35 }); son('tink', 0.35, 1.3); } }
  majMarche(); if (S.niv !== ancienNiv) { ancienNiv = S.niv; initBetes(); } remplirCommandes();
  if (now() - derniereSauv > 5000) { derniereSauv = now(); sauver(); }
}

// ------------------------------------------------------------- rendu
const toile = $('toile'), ctx = toile.getContext('2d');
const fond = document.createElement('canvas'), FS = PETIT ? 0.5 : 0.65;   // le fond de la carte entière est dessiné une fois, à 75 % de sa taille
let fondFait = false, W = 0, H = 0, DPR = 1, E = 1, ox = 0, oy = 0, T = 0, EF = 1, EMIN = 0.3, EMAX = 3, zr = 1, camOK = false, anim = null, foyer = null;
const vue = { x0: 0, x1: 0, y0: 0, y1: 0 };
const zoneVue = () => { const jeu = phase === 'jeu'; return { pw: jeu ? $('commandes').offsetWidth + 6 : 0, bh: jeu ? $('barre').offsetHeight : 0, topH: jeu ? (H < 520 ? 46 : 60) : 0, rm: jeu ? ($('outils').offsetWidth || 150) + 16 : 0 }; };
function calibrer() {
  const { pw, bh, topH, rm } = zoneVue();
  EF = Math.max(0.2, Math.min((H - bh - topH) / 665, (W - pw - rm) / 1090));            // la ferme d'origine remplit l'écran
  EMIN = Math.max((W - pw) / MW, (H - bh - topH) / (MH - 100)); EMAX = Math.max(EF * 2.4, EMIN * 1.5);
}
function bornerCam(c) {
  const { pw, bh, topH } = zoneVue(), E1 = borne(c.E, EMIN, EMAX), top = 100, lw = MW * E1, vw = W - pw, lh = (MH - top) * E1, vh = H - bh - topH;
  return { E: E1, ox: lw <= vw ? pw + (vw - lw) / 2 : borne(c.ox, W - lw, pw), oy: lh <= vh ? topH + (vh - lh) / 2 - top * E1 : borne(c.oy, H - bh - MH * E1, topH - top * E1) };
}
function poserCam(c) { const b = bornerCam(c); E = b.E; ox = b.ox; oy = b.oy; zr = E / EF; }
function camFerme() { const { pw, topH, rm } = zoneVue(); return { E: EF, ox: pw + ((W - pw - rm) - 1090 * EF) / 2 - 950 * EF, oy: topH - 135 * EF }; }
const centreVue = () => { const { pw, bh, topH, rm } = zoneVue(); return { x: pw + (W - pw - rm) / 2, y: topH + (H - bh - topH) / 2 }; };
function allerA(wx, wy, e1 = E) { const c = centreVue(); e1 = borne(e1, EMIN, EMAX); anim = bornerCam({ E: e1, ox: c.x - wx * e1, oy: c.y - wy * e1 }); }
function centrerSur(wx, wy) { const c = centreVue(); poserCam({ E, ox: c.x - wx * E, oy: c.y - wy * E }); }
function zoomer(k) { const c = centreVue(), wx = (c.x - ox) / E, wy = (c.y - oy) / E, e1 = borne((anim ? anim.E : E) * k, EMIN, EMAX); anim = bornerCam({ E: e1, ox: c.x - wx * e1, oy: c.y - wy * e1 }); }
function animerCam(dt) {
  if (!anim) return; const k = 1 - Math.pow(0.0006, dt); E += (anim.E - E) * k; ox += (anim.ox - ox) * k; oy += (anim.oy - oy) * k; zr = E / EF;
  if (Math.abs(anim.ox - ox) < 0.4 && Math.abs(anim.oy - oy) < 0.4 && Math.abs(anim.E - E) < 0.002) { E = anim.E; ox = anim.ox; oy = anim.oy; anim = null; }
}
function redimensionner() {
  const avant = camOK ? { x: (centreVue().x - ox) / E, y: (centreVue().y - oy) / E } : null;
  W = innerWidth; H = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, PETIT ? 1.5 : 2);
  toile.width = Math.round(W * DPR); toile.height = Math.round(H * DPR); toile.style.width = W + 'px'; toile.style.height = H + 'px';
  calibrer();
  if (!camOK || !avant) { poserCam(camFerme()); camOK = true; }
  else { const c = centreVue(), e1 = EF * zr; poserCam({ E: e1, ox: c.x - avant.x * e1, oy: c.y - avant.y * e1 }); }
  if (!fondFait) { fondFait = true; dessinerFond(); }
  $('tourne').classList.toggle('cache', !(H > W * 1.05 && !tourneVu));
  if (fx && fx.redimensionner) try { fx.redimensionner(); } catch (x) {}
}
function recadrerFerme() { camOK = false; anim = null; redimensionner(); }
let tourneVu = false;
$('tourneOk').onclick = () => { tourneVu = true; $('tourne').classList.add('cache'); };

function dessinerFond() {
  fond.width = Math.round(MW * FS); fond.height = Math.round(MH * FS);
  const c = fond.getContext('2d'); c.setTransform(FS, 0, 0, FS, 0, 0);
  let g = c.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, '#74c4f0'); g.addColorStop(1, '#d4f0fa'); c.fillStyle = g; c.fillRect(0, 0, MW, HOR + 2);
  c.save(); c.scale(MW / 2 / 1280, 1); D.dessinerMontagnes(c, 1280, HOR); c.restore();
  c.save(); c.translate(MW, 0); c.scale(-MW / 2 / 1280, 1); D.dessinerMontagnes(c, 1280, HOR); c.restore();
  g = c.createLinearGradient(0, HOR, 0, MH); g.addColorStop(0, '#a6da62'); g.addColorStop(0.45, '#8cc84c'); g.addColorStop(1, '#6aa83a'); c.fillStyle = g; c.fillRect(0, HOR, MW, MH - HOR);
  // grandes plaques d'herbe plus claires ou plus foncées
  for (let i = 0; i < 130; i++) { const x = D.bruit(i * 1.9 + 5) * MW, y = HOR + 60 + D.bruit(i * 3.3) * (MH - HOR - 80), r = 90 + D.bruit(i * 7.1) * 160; c.fillStyle = i % 2 ? 'rgba(230,250,150,.16)' : 'rgba(40,110,40,.12)'; c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.fill(); }
  // le verger : herbe plus riche
  c.fillStyle = 'rgba(60,140,50,.22)'; c.beginPath(); c.roundRect(40, 470, 840, 380, 120); c.fill();
  // touffes d'herbe et fleurs
  for (let i = 0; i < 2600; i++) { const x = D.bruit(i * 3.1) * MW, y = HOR + 14 + D.bruit(i * 7.7 + 1) * (MH - HOR - 14); c.strokeStyle = i % 3 ? 'rgba(60,120,30,.35)' : 'rgba(210,240,140,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 4, y - 7); c.moveTo(x, y); c.lineTo(x, y - 9); c.moveTo(x + 3, y); c.lineTo(x + 4, y - 7); c.stroke(); }
  for (let i = 0; i < 450; i++) { const x = D.bruit(i * 5.3 + 9) * MW, y = HOR + 30 + D.bruit(i * 2.9 + 4) * (MH - HOR - 30); c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fillStyle = ['#fff', '#ffe27a', '#ff9ab0', '#c8a0ff'][i % 4]; c.fill(); }
  // routes de terre
  const route = (pts, l) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [col, w] of [['#b88e58', l + 8], ['#d8b078', l]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } };
  c.fillStyle = '#d8b078'; c.beginPath(); c.moveTo(0, 388); c.quadraticCurveTo(700, 380, 1400, 392); c.quadraticCurveTo(2100, 404, MW, 392); c.lineTo(MW, 446); c.quadraticCurveTo(2100, 456, 1400, 444); c.quadraticCurveTo(700, 436, 0, 446); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,80,40,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 446); c.quadraticCurveTo(700, 436, 1400, 444); c.quadraticCurveTo(2100, 456, MW, 446); c.stroke(); c.beginPath(); c.moveTo(0, 388); c.quadraticCurveTo(700, 380, 1400, 392); c.quadraticCurveTo(2100, 404, MW, 392); c.stroke();
  route([[1240, 440], [1240, 930], [1240, 2200]], 42);
  route([[1240, 930], [700, 930], [420, 1000]], 32); route([[700, 440], [700, 930]], 30);
  route([[1240, 930], [1800, 930], [2000, 1200], [2100, 1330]], 32);
  route([[1010, 930], [1010, 1250]], 26);
  // les champs de l'est et du sud : clôtures
  for (const z of PARC_ZONES.slice(1)) { const x = z.x0 - 92, y = z.y0 - 60, w = 3 * PARC.dx + 184, h = 2 * PARC.dy + 120; c.fillStyle = 'rgba(190,150,90,.28)'; c.beginPath(); c.roundRect(x, y, w, h, 26); c.fill(); c.strokeStyle = '#8a5a30'; c.lineWidth = 4; c.setLineDash([4, 18]); c.lineCap = 'round'; c.beginPath(); c.roundRect(x, y, w, h, 26); c.stroke(); c.setLineDash([]); }
  // la mer : sable, eau, écume
  c.lineJoin = 'round'; c.beginPath(); MER.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  c.strokeStyle = '#f2dfa8'; c.lineWidth = 70; c.stroke();
  g = c.createLinearGradient(2100, 0, 3600, 0); g.addColorStop(0, '#8ae0e8'); g.addColorStop(0.35, '#4cb6d8'); g.addColorStop(1, '#1f7ab0'); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 8; c.stroke(); c.save(); c.clip(); c.strokeStyle = 'rgba(190,240,246,.5)'; c.lineWidth = 56; c.stroke(); c.restore();
  // ponton
  c.fillStyle = '#a8743a'; c.fillRect(2086, 1318, 230, 28); c.strokeStyle = '#5a3418'; c.lineWidth = 2.4; c.strokeRect(2086, 1318, 230, 28); c.lineWidth = 1.4; c.strokeStyle = 'rgba(60,30,8,.5)'; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(2086 + i * 19.2, 1318); c.lineTo(2086 + i * 19.2, 1346); c.stroke(); }
  for (let i = 0; i < 5; i++) { c.fillStyle = '#6a4220'; c.fillRect(2092 + i * 52, 1346, 8, 16); }
  // sol des enclos
  c.fillStyle = 'rgba(214,176,116,.5)'; for (const id of ORDRE_ENCLOS) { const b = BAT[id]; c.beginPath(); c.ellipse(b.x, (b.zone[2] + b.zone[3]) / 2, (b.zone[1] - b.zone[0]) / 2 + 36, 30, 0, 0, 7); c.fill(); }
  // la cascade et ses rochers, la plage
  D.dessinerCascade(c, 420, 985, 0); D.dessinerPaillote(c, 2020, 1190); D.dessinerPaillote(c, 2030, 1500);
  SG.dessinerFond(c);
}
function nuit() { const h = new Date(now()).getHours() + new Date(now()).getMinutes() / 60; if (h >= 7 && h < 18) return 0; if (h >= 18 && h < 20) return (h - 18) / 2 * 0.3; if (h >= 20 || h < 5) return 0.34; if (h >= 5 && h < 7) return (7 - h) / 2 * 0.3; return 0; }

const nuages = Array.from({ length: 14 }, (_, i) => ({ x: i * 210 + D.bruit(i) * 120, y: 40 + D.bruit(i * 2 + 1) * 90, s: 0.8 + D.bruit(i * 3 + 2) * 0.7, v: 4 + D.bruit(i * 4 + 3) * 4 }));
let nuagesDernier = 0;
const dansVue = (x, y, m = 160) => x > vue.x0 - m && x < vue.x1 + m && y > vue.y0 - 40 && y < vue.y1 + m + 20;
function dessiner(ts) {
  const t = ts / 1000, dtR = Math.min(0.1, t - nuagesDernier || 0.016), dt = dtR * accelere; nuagesDernier = t; T = t;
  if (AM) AM.image();
  if (S) tick(dt);
  animerCam(dtR);
  vue.x0 = -ox / E; vue.x1 = (W - ox) / E; vue.y0 = -oy / E; vue.y1 = (H - oy) / E;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#8cc84c'; ctx.fillRect(0, 0, toile.width, toile.height);
  ctx.setTransform(DPR * E, 0, 0, DPR * E, ox * DPR, oy * DPR); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(fond, 0, 0, MW, MH);
  dessinerVagues(t);
  const couvert = S && (S.meteo.etat === 'pluie' || S.meteo.etat === 'orage' || S.meteo.etat === 'nuages');
  for (const n of nuages) { n.x += n.v * dt * (couvert ? 2 : 1); if (n.x > MW + 200) n.x = -200; if (dansVue(n.x, n.y, 220)) D.dessinerNuage(ctx, n.x, n.y, n.s * (couvert ? 1.25 : 1), couvert ? 0.97 : 0.85); }
  if (S) {
    for (let i = 0; i < NB_PARCELLES_MAX; i++) dessinerParcelle(i, t);
    const objets = [], ajout = (x, y, f) => { if (dansVue(x, y)) objets.push({ y, f }); };
    SG.objets(ajout, t);
    for (const d of DECOR) ajout(d.x, d.y, () => { if (d.sec > 0) { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.sin(t * 30) * 0.05 * d.sec); ctx.translate(-d.x, -d.y); } D.dessinerArbre(ctx, d.t, d.x, d.y, d.s, t); if (d.sec > 0) ctx.restore(); });
    for (const id of ORDRE_ENCLOS) { const b = BAT[id], verrou = ENCLOS[id].niv > S.niv; ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; D.dessinerBatiment(ctx, id, b.x, b.y, t); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y - 40, 'Niv ' + ENCLOS[id].niv); });
      if (!verrou) for (const a of betes[id] || []) ajout(a.x, a.y, () => D.dessinerBete(ctx, ENCLOS[id].bete, a.x, a.y - Math.sin(Math.min(1, a.saut || 0) * Math.PI) * 16, TAILLE_BETE[ENCLOS[id].bete], a.dir, a.ph, a.mange > 0 ? 1 : 0, borne(a.heureux, 0, 1))); }
    for (const id of ORDRE_ATELIERS) { const b = BAT[id], verrou = ATELIERS[id].niv > S.niv; ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; D.dessinerBatiment(ctx, id, b.x, b.y, t, { actif: S.ateliers[id].file.length > 0 }); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y - 40, 'Niv ' + ATELIERS[id].niv); }); }
    ajout(BAT.grenier.x, BAT.grenier.y, () => { D.dessinerBatiment(ctx, 'grenier', BAT.grenier.x, BAT.grenier.y, t); const r = total() / cap(); rr(BAT.grenier.x - 30, BAT.grenier.y + 8, 60, 7, r > 0.92 ? '#e8402a' : '#5fb84a', r); });
    ajout(BAT.etal.x, BAT.etal.y, () => D.dessinerBatiment(ctx, 'etal', BAT.etal.x, BAT.etal.y, t));
    for (const id of ORDRE_SOURCES) { const b = BAT[id], d = SOURCES[id], verrou = d.niv > S.niv, st = S.sources[id];
      ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; const sh = st.sec > 0 ? st.sec : 0; if (sh) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(t * 30) * 0.045 * sh); ctx.translate(-b.x, -b.y); } D.dessinerSource(ctx, d.dessin, b.x, b.y, t, !verrou && srcPret(id)); if (sh) ctx.restore(); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y - 40, 'Niv ' + d.niv); }); }
    ajout(BAT.bateau.x, BAT.bateau.y, () => dessinerBateauJeu(t));
    for (const p of passants) ajout(p.x, p.y, () => D.dessinerPassant(ctx, p.look, p.x, p.y, 26, p.dir, p.pause > 0 ? 0 : p.ph));
    objets.sort((a, b) => a.y - b.y); for (const o of objets) o.f();
    dessinerPepites(t);
    SG.voiles(t);
    dessinerBulles(t);
    dessinerTrace(t);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const n = nuit(); if (n > 0) { ctx.fillStyle = `rgba(14,26,78,${n})`; ctx.fillRect(0, 0, W, H); }
  if (S) SG.overlay();
  requestAnimationFrame(dessiner);
}
function dessinerVagues(t) {
  if (vue.x1 < 2050 || vue.y1 < 980) return; ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const [x, y] of VAGUES) { if (!dansVue(x, y, 40)) continue; const o = Math.sin(t * 1.2 + x * 0.013) * 9, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + y * 0.02)); ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x - 26 + o, y); ctx.quadraticCurveTo(x - 13 + o, y - 6, x + o, y); ctx.quadraticCurveTo(x + 13 + o, y + 6, x + 26 + o, y); ctx.stroke(); }
  ctx.restore();
}
function dessinerBateauJeu(t) {
  const b = BAT.bateau, verrou = S.niv < BATEAU.niv, e = etatBateau();
  if (verrou) { ctx.globalAlpha = 0.5; D.dessinerBateau(ctx, b.x, b.y, t, 1); ctx.globalAlpha = 1; etiquette(b.x, b.y - 60, 'Niv ' + BATEAU.niv); return; }
  if (e === 'mer') { const k = borne((now() - S.bateau.t0) / (S.bateau.duree * 1000), 0, 1), x = b.x + 40 + k * 330, y = b.y - 60 - k * 130; D.dessinerBateau(ctx, x, y, t, 0.55 - k * 0.12); }
  else D.dessinerBateau(ctx, b.x, b.y, t, 1);
}
function rr(x, y, w, h, coul, r) { ctx.fillStyle = 'rgba(60,40,20,.5)'; ctx.beginPath(); ctx.roundRect(x - 1, y - 1, w + 2, h + 2, 4); ctx.fill(); ctx.fillStyle = coul; ctx.beginPath(); ctx.roundRect(x, y, Math.max(2, w * r), h, 3); ctx.fill(); }
function etiquette(x, y, txt) { ctx.save(); ctx.font = '800 15px "Baloo 2", system-ui, sans-serif'; const w = ctx.measureText(txt).width + 22; ctx.fillStyle = 'rgba(251,243,226,.95)'; ctx.strokeStyle = '#7a5232'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 28, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3418'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); }
const PLANTES_POS = [[-44, -14], [0, -14], [44, -14], [-44, 16], [0, 16], [44, 16]];
function dessinerParcelle(i, t) {
  const pos = parcPos(i); if (!dansVue(pos.x, pos.y, 100)) return;
  if (i >= nbParcelles(S.niv)) { D.dessinerParcelleVerrouillee(ctx, pos.x, pos.y, PARC.w, PARC.h, nivParcelle(i)); return; }
  D.dessinerParcelle(ctx, pos.x, pos.y, PARC.w, PARC.h, { arrose: S.meteo.etat === 'pluie' || S.meteo.etat === 'orage' });
  if (cibleGlisse === i) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.fillStyle = 'rgba(142,222,88,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(pos.x - PARC.w / 2, pos.y - PARC.h / 2, PARC.w, PARC.h, 14); ctx.fill(); ctx.stroke(); ctx.restore(); }
  const p = S.parcelles[i]; if (SG.sousParcelle(i, p, pos, t)) return; if (!p.c) return;
  const g = prog(p), mur = g >= 1, s = TAILLE_PLANTE[p.c];
  if (mur) { const a = 0.22 + 0.12 * Math.sin(t * 4 + i); ctx.fillStyle = `rgba(255,226,122,${a})`; ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 4, PARC.w * 0.46, PARC.h * 0.42, 0, 0, 7); ctx.fill(); }
  const seul = p.c === 'letchi' ? [[0, 14]] : p.c === 'vanilie' ? [[-40, 14], [0, 14], [40, 14]] : PLANTES_POS;
  const dec = mur ? Math.abs(Math.sin(t * 5 + i)) * 1.5 : 0;
  seul.forEach(([dx, dy], k) => { const gk = borne(g * (0.94 + 0.12 * D.bruit(i * 7 + k)), 0, 1); D.dessinerPlante(ctx, p.c, gk, pos.x + dx, pos.y + dy - dec, s, t + k, mur); });
  SG.surParcelle(i, p, pos, t);
  if (mur) { const tw = (t * 2 + i) % 2; if (tw < 0.8) { const q = tw / 0.8; ctx.fillStyle = `rgba(255,255,255,${1 - q})`; star(pos.x + Math.sin(i * 3) * 40, pos.y - 20 - q * 14, 4 + 3 * (1 - q)); } }
  else { const bw = 52; ctx.fillStyle = 'rgba(60,40,20,.55)'; ctx.beginPath(); ctx.roundRect(pos.x - bw / 2, pos.y + PARC.h / 2 - 12, bw, 6, 3); ctx.fill(); ctx.fillStyle = '#8ede58'; ctx.beginPath(); ctx.roundRect(pos.x - bw / 2, pos.y + PARC.h / 2 - 12, Math.max(4, bw * g), 6, 3); ctx.fill(); }
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function bullePastille(x, y, id, t, couleur = '#fff') {
  const dy = Math.sin(t * 4 + x) * 3; ctx.save(); ctx.translate(x, y + dy);
  ctx.fillStyle = 'rgba(40,24,8,.25)'; ctx.beginPath(); ctx.ellipse(2, 34, 14, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = couleur; ctx.strokeStyle = '#7a5232'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 25, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, 22); ctx.lineTo(0, 32); ctx.lineTo(7, 22); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 23); ctx.lineTo(0, 32); ctx.lineTo(8, 23); ctx.stroke(); ctx.fillStyle = couleur; ctx.fillRect(-7, 21, 14, 3);
  const im = imgIcone(id); if (im.complete && im.naturalWidth) ctx.drawImage(im, -19, -19, 38, 38);
  ctx.restore();
}
const imgs = {}; const imgIcone = id => imgs[id] || (imgs[id] = Object.assign(new Image(), { src: D.icone(id, 64) }));
const imgCoin = Object.assign(new Image(), { src: iconeCoin });
function jauge(x, y, r) { ctx.fillStyle = 'rgba(60,40,20,.6)'; ctx.beginPath(); ctx.roundRect(x - 34, y, 68, 8, 4); ctx.fill(); ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.roundRect(x - 34, y, Math.max(5, 68 * r), 8, 4); ctx.fill(); }
function dessinerBulles(t) {
  for (const id of ORDRE_ENCLOS) {
    const d = ENCLOS[id], e = S.enclos[id], b = BAT[id]; if (d.niv > S.niv || !dansVue(b.x, b.y)) continue; const n = SG.nbBetes(id);
    const ax = b.x, ay = b.y - b.h - 10;
    if (e.casse || e.malade || (e.bati === false)) bullePastille(ax, ay, 'planche', t, '#ffd8d0');
    else if (e.etat === 'pret') bullePastille(ax, ay, d.donne, t, '#fff6c8');
    else if (e.etat === 'vide') { const k = Object.keys(d.mange)[0], ok = Object.entries(d.mange).every(([kk, v]) => avoir(kk) + (kk === 'fouraj' ? avoir('foin') : 0) >= v * n); bullePastille(ax, ay, k, t, ok ? '#ffffff' : '#ffd8d0'); }
    else jauge(ax, ay + 6, borne((now() - e.t0) / (d.temps * 1000), 0, 1));
  }
  for (const id of ORDRE_ATELIERS) {
    const a = S.ateliers[id], b = BAT[id]; if (ATELIERS[id].niv > S.niv || !dansVue(b.x, b.y)) continue; const ax = b.x, ay = b.y - 126;
    if (a.pret.length) bullePastille(ax, ay, a.pret[0], t, '#fff6c8');
    else if (a.file.length) { const r = ATELIERS[id].recettes.find(x => x.id === a.file[0].r); jauge(ax, ay + 6, borne((now() - (a.file[0].t0 || now())) / (SG.dureeRecette(id, r) * 1000), 0, 1)); }
  }
  for (const id of ORDRE_SOURCES) { const d = SOURCES[id], b = BAT[id]; if (d.niv > S.niv || !dansVue(b.x, b.y) || !srcPret(id)) continue; bullePastille(b.x, b.y - b.h - 8, d.donne, t, '#fff6c8'); }
  if (S.niv >= BATEAU.niv && etatBateau() === 'retour') { const b = BAT.bateau, k = Object.keys(S.bateau.prises)[0]; bullePastille(b.x, b.y - 118, k, t, '#fff6c8'); }
  SG.bulles(t);
  if (S.marche.item) { const b = BAT.etal; ctx.save(); ctx.font = '800 14px "Baloo 2", system-ui, sans-serif'; const txt = '+50 %'; const w = ctx.measureText(txt).width + 14; ctx.translate(b.x + 4, b.y - 112); ctx.fillStyle = '#e8402a'; ctx.beginPath(); ctx.roundRect(-w / 2 - 22, -13, w + 28, 26, 13); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, -w / 2 + 12, 1); const im = imgIcone(S.marche.item); if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2 - 20, -11, 22, 22); ctx.restore(); }
  if (foyer) { const k = (performance.now() - foyer.t0) / 2200; if (k >= 1) foyer = null; else for (let r = 0; r < 2; r++) { const q = (k * 2 + r * 0.5) % 1; ctx.strokeStyle = `rgba(255,226,122,${0.9 * (1 - q)})`; ctx.lineWidth = 6 * (1 - q) + 2; ctx.beginPath(); ctx.arc(foyer.x, foyer.y - 30, 30 + q * 90, 0, 7); ctx.stroke(); } }
}
function dessinerPepites(t) {
  for (const q of pepites) {
    if (!dansVue(q.x, q.y, 60)) continue; const bob = Math.sin(t * 3 + q.ph) * 5, fin = q.vie < 8 && Math.floor(t * 6) % 2 === 0;
    if (fin) continue;
    ctx.save(); ctx.translate(q.x, q.y - 16 + bob);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 40); g.addColorStop(0, 'rgba(255,240,150,.85)'); g.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(40,24,8,.22)'; ctx.beginPath(); ctx.ellipse(0, 26 - bob, 13, 4, 0, 0, 7); ctx.fill();
    if (q.type === 'xp') { ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#8a5a10'; ctx.lineWidth = 2.4; ctx.rotate(Math.sin(t * 2 + q.ph) * 0.25); star(0, 0, 20); ctx.stroke(); }
    else if (imgCoin.complete) ctx.drawImage(imgCoin, -19, -19, 38, 38);
    ctx.fillStyle = '#fff'; star(Math.cos(t * 2 + q.ph) * 24, Math.sin(t * 2.6 + q.ph) * 20, 3.6);
    ctx.restore();
  }
}
function dessinerTrace(t) {
  const maint = performance.now(); trace = trace.filter(p => maint - p.t < 380); if (trace.length < 2) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < trace.length; i++) { const a = trace[i - 1], b = trace[i], k = 1 - (maint - b.t) / 380; ctx.strokeStyle = `rgba(255,248,200,${0.75 * k})`; ctx.lineWidth = 8 * k + 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------- toucher : balayer, se déplacer, zoomer
const ptrs = new Map(); let pinch = null;
function monde(ev) { return { x: (ev.clientX - ox) / E, y: (ev.clientY - oy) / E }; }
function batimentSous(p) {
  for (const id of Object.keys(BAT)) { const b = BAT[id]; if (p.x >= b.x - b.w / 2 && p.x <= b.x + b.w / 2 && p.y >= b.y - b.h && p.y <= b.y + 8) return id; }
  return null;
}
function cibleSous(p) {
  if (!S) return null;
  for (const q of pepites) if (Math.hypot(p.x - q.x, p.y - (q.y - 16)) < 46) return { type: 'pepite', q };
  for (const a of passants) if (Math.abs(p.x - a.x) < 26 && p.y > a.y - 72 && p.y < a.y + 10) return { type: 'passant', a };
  for (const id of ORDRE_ENCLOS) { if (ENCLOS[id].niv > S.niv) continue; const tb = TAILLE_BETE[ENCLOS[id].bete]; for (const a of betes[id] || []) if (Math.abs(p.x - a.x) < tb * 0.45 && p.y > a.y - tb * 0.95 && p.y < a.y + 10) return { type: 'bete', id, a }; }
  const sg = SG.cibleSous(p); if (sg) return sg;
  const id = batimentSous(p); if (id) return { type: 'bat', id };
  for (const d of DECOR) if ((d.t === 'manguier' || d.t === 'cocotier') && Math.abs(p.x - d.x) < 38 * d.s && p.y > d.y - 112 * d.s && p.y < d.y + 8) return { type: 'arbre', d };
  return null;
}
function activerBat(id) {
  if (SG.possede(id)) { SG.activerBat(id); return; }
  if (ENCLOS[id]) toucherEnclos(id); else if (ATELIERS[id]) ouvrirAtelier(id); else if (SOURCES[id]) toucherSource(id); else if (id === 'bateau') toucherBateau(); else if (id === 'grenier') ouvrirStock(); else if (id === 'etal') ouvrirMarche();
}
function activer(c) {
  if (c.type === 'bat') activerBat(c.id);
  else if (c.type === 'bete') { c.a.saut = 1; c.a.heureux = 0.8; son('tink', 0.22, 1.5 + rnd(0, 0.4), 700, 950); toucherEnclos(c.id); }
  else if (c.type === 'pepite') ramasserPepite(c.q);
  else if (c.type === 'passant') parlerPassant(c.a);
  else if (c.type === 'arbre') secouer(c.d);
  else if (c.type === 'sg') SG.activer(c);
  else if (c.type === 'verrou') toast(`Cette parcelle s'ouvre au niveau ${nivParcelle(c.i)}`);
}
toile.addEventListener('pointerdown', ev => {
  if (phase !== 'jeu' || !$('panneau').classList.contains('cache')) return; audio(); try { toile.setPointerCapture(ev.pointerId); } catch (x) {}
  anim = null; ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, E0: E, wx: (mx - ox) / E, wy: (my - oy) / E }; drag = null; trace = []; return; }
  if (ptrs.size > 2) return;
  const p = monde(ev), i = parcelleSous(p.x, p.y);
  if (i >= 0 && i < nbParcelles(S.niv)) { drag = { mode: 'balaye', vus: new Set([i]), recolte: 0, seme: 0, x: p.x, y: p.y, premier: i }; const r = toucherParcelle(i, false); if (r === 2) drag.recolte++; if (r === 1) drag.seme++; trace = [{ x: p.x, y: p.y, t: performance.now() }]; return; }
  drag = { mode: 'tap', cible: i >= 0 ? { type: 'verrou', i } : cibleSous(p), x0: ev.clientX, y0: ev.clientY, ox0: ox, oy0: oy, bouge: false };
  trace = [];
});
toile.addEventListener('pointermove', ev => {
  if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, e1 = borne(pinch.E0 * d / pinch.d0, EMIN, EMAX); poserCam({ E: e1, ox: mx - pinch.wx * e1, oy: my - pinch.wy * e1 }); return; }
  if (!drag) return;
  if (drag.mode === 'tap') { const dxx = ev.clientX - drag.x0, dyy = ev.clientY - drag.y0; if (!drag.bouge && Math.hypot(dxx, dyy) > 9) drag.bouge = true; if (drag.bouge) poserCam({ E, ox: drag.ox0 + dxx, oy: drag.oy0 + dyy }); return; }
  if (drag.mode !== 'balaye') return; const p = monde(ev);
  trace.push({ x: p.x, y: p.y, t: performance.now() });
  const d = Math.hypot(p.x - drag.x, p.y - drag.y), pas = Math.max(1, Math.ceil(d / 14));
  for (let k = 1; k <= pas; k++) {
    const x = drag.x + (p.x - drag.x) * k / pas, y = drag.y + (p.y - drag.y) * k / pas, i = parcelleSous(x, y);
    if (i >= 0 && !drag.vus.has(i)) { drag.vus.add(i); const r = toucherParcelle(i, true); if (r === 2) drag.recolte++; if (r === 1) drag.seme++; }
  }
  drag.x = p.x; drag.y = p.y;
});
const finTouche = ev => {
  ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null;
  if (!drag) return;
  if (drag.mode === 'tap') { if (!drag.bouge && drag.cible) activer(drag.cible); }
  else if (drag.recolte >= 3) { EV('combo', { x: ev.clientX, y: ev.clientY, points: drag.recolte * 2 }); FX('onomatopee', { x: ev.clientX, y: ev.clientY - 40, texte: 'POKk !' }); if (drag.recolte >= 6) FX('etoiles', { x: ev.clientX, y: ev.clientY, intensite: 1 }); }
  drag = null;
};
toile.addEventListener('pointerup', finTouche);
toile.addEventListener('pointercancel', ev => { ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null; drag = null; });
toile.addEventListener('wheel', ev => { if (phase !== 'jeu') return; ev.preventDefault(); anim = null; const k = Math.exp(-ev.deltaY * 0.0016), e1 = borne(E * k, EMIN, EMAX), wx = (ev.clientX - ox) / E, wy = (ev.clientY - oy) / E; poserCam({ E: e1, ox: ev.clientX - wx * e1, oy: ev.clientY - wy * e1 }); }, { passive: false });
{ // les petits boutons de la carte sont regroupés derrière un seul bouton (moins de boutons à l'écran, moins de risque de toucher le mauvais)
  const bv = $('boutonsVue'); let tVue = 0;
  const ouvrirVue = o => { bv.classList.toggle('ferme', !o); $('btnVue').setAttribute('aria-expanded', String(o)); clearTimeout(tVue); if (o) tVue = setTimeout(() => ouvrirVue(false), 7000); };
  $('btnVue').onclick = () => { audio(); ouvrirVue(bv.classList.contains('ferme')); };
  bv.addEventListener('click', ev => { const b = ev.target.closest('.rond'); if (b && b.id !== 'btnVue') { clearTimeout(tVue); tVue = setTimeout(() => ouvrirVue(false), 7000); if (b.id === 'zMaison' || b.id === 'btnPret') ouvrirVue(false); } });
}
$('zPlus').onclick = () => { audio(); zoomer(1.4); }; $('zMoins').onclick = () => { audio(); zoomer(1 / 1.4); };
$('zMaison').onclick = () => { audio(); anim = bornerCam(camFerme()); };
$('btnPret').onclick = () => { audio(); allerPret(); };

// ------------------------------------------------------------- mini-carte, repères et bouton « prêt »
function cibles() {
  if (!S) return []; const l = [], champs = {};
  S.parcelles.forEach((p, i) => { if (i < nbParcelles(S.niv) && p.c && prog(p) >= 1) { const z = Math.floor(i / 12), pos = parcPos(i), c = champs[z] || (champs[z] = { x: 0, y: 0, n: 0 }); c.x += pos.x; c.y += pos.y; c.n++; } });
  for (const z in champs) l.push({ x: champs[z].x / champs[z].n, y: champs[z].y / champs[z].n, type: 'champ' });
  for (const id of ORDRE_ENCLOS) if (ENCLOS[id].niv <= S.niv && S.enclos[id].etat === 'pret') l.push({ x: BAT[id].x, y: BAT[id].y, type: 'enclos' });
  for (const id of ORDRE_ATELIERS) if (ATELIERS[id].niv <= S.niv && S.ateliers[id].pret.length) l.push({ x: BAT[id].x, y: BAT[id].y, type: 'atelier' });
  for (const id of ORDRE_SOURCES) if (SOURCES[id].niv <= S.niv && srcPret(id)) l.push({ x: BAT[id].x, y: BAT[id].y, type: 'source' });
  if (S.niv >= BATEAU.niv && etatBateau() === 'retour') l.push({ x: BAT.bateau.x, y: BAT.bateau.y, type: 'bateau' });
  l.push(...SG.cibles());
  for (const q of pepites) l.push({ x: q.x, y: q.y, type: 'pepite' });
  return l;
}
const mini = $('mini'), mc = mini.getContext('2d');
function dessinerMini() {
  if (phase !== 'jeu' || !S || !fondFait) return; const w = mini.width, h = mini.height, k = w / MW;
  mc.clearRect(0, 0, w, h); mc.drawImage(fond, 0, 0, w, h);
  for (const id in BAT) { const b = BAT[id], niv = (ENCLOS[id] && ENCLOS[id].niv) || (ATELIERS[id] && ATELIERS[id].niv) || (SOURCES[id] && SOURCES[id].niv) || (id === 'bateau' ? BATEAU.niv : nivBatPlus(id)); mc.fillStyle = niv > S.niv ? 'rgba(90,52,24,.35)' : '#5a3418'; mc.fillRect(b.x * k - 3, b.y * k - 3, 6, 6); }
  SG.miniVoiles(mc, k);
  const l = cibles(); for (const c of l) { mc.fillStyle = '#ffd24a'; mc.strokeStyle = '#7a3a10'; mc.lineWidth = 2; mc.beginPath(); mc.arc(c.x * k, c.y * k, 7, 0, 7); mc.fill(); mc.stroke(); }
  mc.strokeStyle = '#fff'; mc.lineWidth = 3; mc.strokeRect(vue.x0 * k, Math.max(0, vue.y0) * k, (vue.x1 - vue.x0) * k, (Math.min(MH, vue.y1) - Math.max(0, vue.y0)) * k);
  mc.strokeStyle = 'rgba(40,24,8,.55)'; mc.lineWidth = 1; mc.strokeRect(vue.x0 * k - 2, Math.max(0, vue.y0) * k - 2, (vue.x1 - vue.x0) * k + 4, (Math.min(MH, vue.y1) - Math.max(0, vue.y0)) * k + 4);
  $('nbPret').textContent = l.length; $('pastPret').textContent = l.length; $('pastPret').style.display = l.length ? 'grid' : 'none'; $('nbPret').style.display = l.length ? '' : 'none'; $('btnPret').classList.toggle('vide', !l.length);
}
setInterval(dessinerMini, 250);
let miniTire = false;
const versMini = ev => { const r = mini.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * MW, y: (ev.clientY - r.top) / r.height * MH }; };
mini.addEventListener('pointerdown', ev => { miniTire = true; try { mini.setPointerCapture(ev.pointerId); } catch (x) {} anim = null; const p = versMini(ev); centrerSur(p.x, p.y); dessinerMini(); });
mini.addEventListener('pointermove', ev => { if (!miniTire) return; const p = versMini(ev); centrerSur(p.x, p.y); });
mini.addEventListener('pointerup', () => { miniTire = false; }); mini.addEventListener('pointercancel', () => { miniTire = false; });
function visibleEcran(x, y) { const { pw, bh, topH, rm } = zoneVue(), sx = ox + x * E, sy = oy + y * E; return sx > pw + 30 && sx < W - rm - 10 && sy > topH + 40 && sy < H - bh - 20; }
function allerPret() {
  const l = cibles(); if (!l.length) { toast('Rien n\'est prêt pour l\'instant. Reviens dans un moment !'); return; }
  const c0 = centreVue(), cx = (c0.x - ox) / E, cy = (c0.y - oy) / E, hors = l.filter(c => !visibleEcran(c.x, c.y - 40)), liste = (hors.length ? hors : l).slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)), c = liste[0];
  allerA(c.x, c.y - 30, Math.max(E, EF * 0.85)); foyer = { x: c.x, y: c.y, t0: performance.now() }; son('tink', 0.3, 1.3);
}

// ------------------------------------------------------------- pépites, village, arbres à secouer
const pepites = []; let proPepite = 14;
function tickPepites(dt) {
  proPepite -= dt; for (const q of pepites) q.vie -= dt; for (let i = pepites.length - 1; i >= 0; i--) if (pepites[i].vie <= 0) pepites.splice(i, 1);
  if (proPepite <= 0) { proPepite = rnd(14, 28); if (pepites.length < 3) for (let k = 0; k < 30; k++) { const x = rnd(60, MW - 60), y = rnd(480, MH - 60); if (libre(x, y) && SG.zoneOuverte(x, y)) { pepites.push({ x, y, vie: 60, ph: rnd(0, 6), type: Math.random() < 0.25 ? 'xp' : 'piece' }); break; } } }
}
function ramasserPepite(q) {
  const i = pepites.indexOf(q); if (i < 0) return; pepites.splice(i, 1); const ec = ecran(q.x, q.y - 16);
  if (q.type === 'xp') { gagnerXP(3 + Math.floor(S.niv / 3)); flotte(q.x, q.y - 50, '+★', '#ffe27a'); }
  else { const n = 6 + S.niv * 2 + Math.floor(rnd(0, 6)); gagnerPieces(n, ec); flotte(q.x, q.y - 50, '+' + n, '#ffe27a'); }
  FX('etoiles', { x: ec.x, y: ec.y, intensite: 0.7 }); son('pieces', 0.5, 1.2, 700, 1100); EV('bonne', { x: ec.x, y: ec.y, points: 3, couleur: '#ffe27a' }); S.stats.pepites = (S.stats.pepites || 0) + 1;
}
function parlerPassant(a) {
  const ec = ecran(a.x, a.y - 70); a.pause = 3; bulle(a.x, a.y - 84, `<b>${a.look.nom}</b><br>${choix(PAROLES)}`, 2300); son('tink', 0.22, 1.1);
  if (now() >= (a.cd || 0)) { a.cd = now() + 45000; if (Math.random() < 0.4) { const n = 3 + Math.floor(rnd(0, 4 + S.niv / 3)); gagnerPieces(n, ec); flotte(a.x, a.y - 96, '+' + n, '#ffe27a'); FX('poussiereOr', { x: ec.x, y: ec.y, intensite: 0.4 }); } }
}
function secouer(d) {
  d.sec = 1; const ec = ecran(d.x, d.y - 80 * d.s); FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.5 }); son('cueille2', 0.3, 1.2, 500, 700);
  if (now() < (d.cd || 0)) { flotte(d.x, d.y - 110, '…', '#fff'); return; } d.cd = now() + 30000;
  const r = Math.random();
  if (r < 0.4) { const n = 2 + Math.floor(rnd(0, 3 + S.niv / 4)); gagnerPieces(n, ec); flotte(d.x, d.y - 110, '+' + n, '#ffe27a'); }
  else if (r < 0.65 && place(1)) { const f = d.t === 'cocotier' ? 'kok' : 'mang'; ajouter(f, 1); voler(D.icone(f, 40), ec, centre($('pastGrenier')), 1, () => pulse($('pastGrenier'))); flotte(d.x, d.y - 110, '+1', '#fff'); }
  else toast('Rien n\'est tombé cette fois. Reviens plus tard.', 1500);
}

// ------------------------------------------------------------- écrans
function montrerMenu() {
  phase = 'menu'; $('menu').classList.remove('cache'); ['hud', 'commandes', 'barre', 'coach', 'bache', 'outils'].forEach(id => $(id).classList.add('cache')); fermerPanneau();
  for (const m of ['trankil', 'probleme']) { const s = lire(m); $('reprise-' + m).textContent = s ? `Reprendre · niveau ${s.niv}` : 'Nouvelle ferme'; }
  S = null; if (fx) try { fx.meteo(null); } catch (x) {} recadrerFerme();
}
function demarrer(mode, neuf = false) {
  audio(); let s = neuf ? null : lire(mode); let retour = false, absent = 0;
  if (s) { retour = true; absent = (Date.now() - s.derniere) / 1000; }
  S = s || nouvellePartie(mode); S.session = S.session || { livrees: 0, coins: 0, recoltes: 0 }; S.attente = S.attente || []; S.commandes = S.commandes || [];
  for (const id of ORDRE_ENCLOS) S.enclos[id] = S.enclos[id] || { etat: 'vide', t0: 0 }; for (const id of ORDRE_ATELIERS) S.ateliers[id] = S.ateliers[id] || { file: [], pret: [] };
  S.sources = S.sources || {}; for (const id of ORDRE_SOURCES) S.sources[id] = S.sources[id] || { t0: now() }; S.bateau = S.bateau || { etat: 'port' };
  while (S.parcelles.length < NB_PARCELLES_MAX) S.parcelles.push({ c: null, t0: 0 });
  SG.migrer(S, absent); if (RG) { RG.init(S); RG.majPuce(); }
  pepites.length = 0; proPepite = rnd(8, 16);
  phase = 'jeu'; ancienNiv = S.niv; $('menu').classList.add('cache'); ['hud', 'commandes', 'barre', 'outils'].forEach(id => $(id).classList.remove('cache'));
  if (fx) try { fx.regler({ mode: mode === 'trankil' ? 'trankil' : 'probleme' }); fx.reinitialiser(); } catch (x) {}
  S.meteo.fin = Math.min(S.meteo.fin, now() + 20000); if (S.meteo.etat === 'orage' || S.meteo.etat === 'vent') S.meteo.etat = 'soleil';
  if (S.evt) { S.evt.actif = false; S.evt.prochain = now() + rnd(240, 360) * 1000; } $('bache').classList.add('cache'); $('bandeau').className = 'cache';
  initBetes(); initPassants(); majMarche(); remplirCommandes(); majHud(); majGraines(); majCommandes(); majTuto(); majJournee(); recadrerFerme(); if (AM) { AM.appliquer(); AM.debut(); }
  if (fx) try { fx.evenement('debut'); } catch (x) {}
  if (!S.vu) { S.vu = true; setTimeout(() => toast('Ta fèrm est devenue grande ! Glisse le doigt sur le fond pour te déplacer, pince pour zoomer.', 5200), 1200); }
  if (retour && absent > 45) setTimeout(() => {
    const mur = S.parcelles.filter(p => p.c && prog(p) >= 1).length, prets = ORDRE_ENCLOS.filter(id => S.enclos[id].etat === 'pret' && ENCLOS[id].niv <= S.niv).length;
    toast(`Bon retour ! ${mur ? mur + ' parcelle' + (mur > 1 ? 's sont mûres' : ' est mûre') : 'Rien n\'est mûr'}${prets ? ', ' + prets + ' enclos ont produit' : ''}.`, 4200);
  }, 700);
}
$('mode-trankil').onclick = () => demarrer('trankil');
$('mode-probleme').onclick = () => demarrer('probleme');
$('neuf-trankil').onclick = ev => { ev.stopPropagation(); if (!lire('trankil') || confirm('Recommencer une nouvelle ferme en mode tranquille ?')) demarrer('trankil', true); };
$('neuf-probleme').onclick = ev => { ev.stopPropagation(); if (!lire('probleme') || confirm('Recommencer une nouvelle ferme en mode problème ?')) demarrer('probleme', true); };
$('btnMenu').onclick = () => { audio(); ouvrirMenu(); };
$('pastGrenier').onclick = () => { audio(); ouvrirStock(); };
$('btnMarche').onclick = () => { audio(); ouvrirMarche(); };
$('journee').onclick = () => { audio(); ouvrirMenu(); };
addEventListener('resize', redimensionner); addEventListener('orientationchange', () => setTimeout(redimensionner, 250));
addEventListener('pagehide', sauver); document.addEventListener('visibilitychange', () => { if (document.hidden) sauver(); });

// ------------------------------------------------------------- la grande saga (zones, sol vivant, eau, forêt, foyers, pêche, météo)
function majPuces() {
  if (!S || !S.eau) return; const e = S.eau, m = METEOS[S.meteo.etat] || METEOS.soleil;
  $('puceEau').innerHTML = `💧<b>${e.seaux}/${EAU.seaux[e.niv].cap}</b>`; $('puceMeteo').innerHTML = `${S.cyc ? '🌀' : m.emo}`; $('puceMeteo').title = S.cyc ? 'Cyclone' : m.nom;
}
const SG = creerSaga({
  S: () => S, now, rnd, choix, borne, toast, bulle, flotte, voler, centre, pulse, son, FX, EV, ecran, ajouter, retirer, avoir, place, gagnerXP, gagnerPieces, majHud, majCommandes, majGraines, majJournee,
  etapeTuto, panneau, fermerPanneau, tuyaux, D, BAT, libre, MW, MH, PARC, parcPos, prog, reste, $, bruit: D.bruit, nbBetes, initBetes, appliquerMeteo, majPuces, etiquette, imgIcone, bullePastille, dansVue, vue,
  drag: () => drag, graine: () => graine, ctx: () => ctx, W: () => W, H: () => H, DPR: () => DPR,
});
SG.init();
RG = creerRegles({
  S: () => S, phase: () => phase, now, rnd, choix, toast, gagnerPieces, gagnerXP, ajouter, flotte, place, parcPos, prog, nbParcelles, FX, ITEMS, CULTURES, graine: () => graine, setGraine: v => { graine = v; majGraines(); },
});
AM = creerAmelio({
  S: () => S, phase: () => phase, reglages, sauverReglages: () => { try { localStorage.setItem(CLE_REGL, JSON.stringify(reglages)); } catch (x) {} }, toile, drag: () => drag, monde,
  cam: () => ({ E, ox, oy, W, H, EF }), allerA, zoomer, graine: () => graine, setGraine: v => { graine = v; }, toucherParcelle, nbParcelles, prog, toast, son, FX,
  panneau, fermerPanneau, majGraines, sauver, now, lancerAmbiance, coupeAmbiance, ouvrirMenu, ASTUCES, MERCI, ORDRE_CULTURES, CULTURES, NIV_MAX, NB_PARCELLES_MAX,
  total, cap, choix, cle: CLE, parcPos, IA,
});
$('bandeau').onclick = () => SG.bandeauClic();
$('puceEau').onclick = () => { audio(); SG.ouvrirEau(); }; $('puceMeteo').onclick = () => { audio(); SG.ouvrirPrevisions(); }; $('btnDomaine').onclick = () => { audio(); SG.ouvrirDomaine(); };

// ------------------------------------------------------------- démarrage
redimensionner(); montrerMenu(); requestAnimationFrame(dessiner);
$('charge').remove(); window.PRET = true;
if (TEST) window.fp = {
  get S() { return S; }, get SG() { return SG; }, get IA() { return IA; }, get AM() { return AM; }, get RG() { return RG; }, parcPos, get E() { return E; }, get ox() { return ox; }, get oy() { return oy; }, get graine() { return graine; }, centrerSur, allerA, placerCam: (e, x, y) => { const c = centreVue(); poserCam({ E: e, ox: c.x - x * e, oy: c.y - y * e }); }, majPuces, get phase() { return phase; }, demarrer, avancer: s => { decalage += s * 1000; }, toucherParcelle, toucherEnclos, ouvrirAtelier, ouvrirMarche, ouvrirStock, ouvrirMenu, livrer, finDeJournee, lancerRecette,
  gagnerXP, gagnerPieces, ajouter, set graine(v) { graine = v; majGraines(); }, majTout: () => { majHud(); majGraines(); majCommandes(); }, remplirCommandes, appliquerMeteo, fond, get E() { return E; }, get ox() { return ox; }, get oy() { return oy; }, get EF() { return EF; }, get EMIN() { return EMIN; }, get vue() { return vue; }, poserCam, allerA, zoomer, cibles, pepites, BAT, parcPos, toucherSource, toucherBateau, partirPecher, collecterBateau, cibleSous, activer, ramasserPepite, secouer, parlerPassant, allerPret, dessinerMini, ecran, fermerPanneau, niveauGagne, DECOR, passants,
};
