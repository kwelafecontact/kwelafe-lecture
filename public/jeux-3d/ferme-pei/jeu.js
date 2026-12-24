import * as PH from './plantes-photo.js';
import * as BP from './betes-photo.js';
import * as ARP from './arbres-photo.js';
import * as HAB from './habitants-photo.js';
import * as MAINS from './mains-photo.js';
import { reparerCommandes } from './stability.js';
import * as Persist from './persistence.js';
import * as Mobile from './mobile.js';
import * as Imm from './immersive.js';
import * as Env from './environment.js';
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
import * as Eco from './economy.js';
import * as Living from './living-farm.js';
import * as Build from './construction.js';
import * as Heritage from './heritage.js';
import * as Education from './education.js';
import * as Village from './village.js';
import { creerOuvriers } from './ouvriers.js';
import { creerVie, CHAMPS_CANNE, CHAMPS_VIVRIERS, KAZ_X, KAZ_Y, KAZ_DE, MARCHE } from './vie.js';
import { dessinerChampVivrier, EGLISE, MOSQUEE, TEMPLE, BOUTIQUE } from './lieux.js';
import { EMPRISES_COMM, COMM as COMMERCES } from './commerces.js';
import { ROUTES_NEUVES, EMPRISES_PARCS, PARCS as PARCS_FLEURIS, colline, escalier, lueur } from './parcs.js';
import { creerPlacement } from './placement.js';
import * as Workshops from './workshops.js';
import * as Animal from './animal-life.js';
import { creerFXPremium } from './kwfx-premium.js';
import { creerVivant } from './kwfx-vivant.js';
import { creerFizyon } from './kwfx-fizyon.js';
import * as PERF from '../commun/performances.js';
import { normaliser } from './foundation.js';
import { creerAmelio } from './amelio.js';
import { creerRegles } from './regles.js';
import { creerSaga, BAT_PLUS, PARC_ZONES_PLUS, FORET_ZONE, nivBatPlus } from './saga.js';

const $ = id => document.getElementById(id);
const PARAMS = new URLSearchParams(location.search), TEST = PARAMS.has('test');
const PETIT = Math.min(innerWidth, innerHeight) < 500 || /iPhone/.test(navigator.userAgent);
const mobileQuality = Mobile.controller(PETIT || navigator.maxTouchPoints > 1 && Math.min(innerWidth,innerHeight)<900);
const rnd = (a, b) => a + Math.random() * (b - a);
const choix = a => a[Math.floor(Math.random() * a.length)];
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const CLE = mode => 'fermepei_v1_' + mode;
const CLE_REGL = 'fermepei_reglages';

const saveStorage = {getItem: k => window.localStorage.getItem(k), setItem: (k,v) => window.localStorage.setItem(k,v)};
let saveBaseline = null, saveWarning = null;
let decalage = 0; // pour les tests : avance l'horloge du jeu
const now = () => Date.now() + decalage;

// ------------------------------------------------------------- réglages et sons
let reglages = { son: true };
try { Object.assign(reglages, JSON.parse(localStorage.getItem(CLE_REGL) || '{}')); } catch (x) {}
mobileQuality.setMode(reglages.qualiteMobile);
const SONS = {
  pieces: './kwfx-sons/pei/pieces.mp3', cueille: './kwfx-sons/coupe.mp3', cueille2: './kwfx-sons/bonne.mp3', tink: './kwfx-sons/clic.mp3',
  niveau: './kwfx-sons/niveau.mp3', parfait: './kwfx-sons/victoire.mp3', arrosoir: './kwfx-sons/bulles.mp3', bertel: './kwfx-sons/pei/bertel.mp3',
  van: './kwfx-sons/pei/van.mp3', ouvre: './kwfx-sons/menu.mp3', oiseau: './kwfx-sons/oiseau.mp3', tonnerre: './kwfx-sons/tonnerre.mp3',
  vent: './kwfx-sons/vent.mp3', jardin: './kwfx-sons/pei/jardin.mp3',
};
let ac = null; const tampons = {}, enCharge = {}; let ambiance = null;
function audio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) { return; }
  for (const k of ['pieces', 'cueille', 'tink', 'bertel', 'parfait', 'ouvre']) charger(k);
  if (reglages.son) setTimeout(lancerAmbiance, 600);
}
function charger(k) {
  if (!ac || tampons[k] || enCharge[k]) return;
  const url = (window.FERME_SONS && window.FERME_SONS[k]) || SONS[k]; if (!url) return; enCharge[k] = true;
  fetch(url).then(r => { if (!r.ok) throw new Error(`Audio HTTP ${r.status}`); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(t => { tampons[k] = t; if (k === 'jardin') lancerAmbiance(); }).catch(() => {}).finally(() => { delete enCharge[k]; });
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
/* Règle Kwélafé : les animations KwFX ignorent le réglage système « Réduire les animations » (sinon rien ne bouge sur les appareils de KWélafé). */
const mouvementReduit = { matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
const fx = window.KwFX ? KwFX.init({
  theme: 'flore', public: 'enfant', manga: 1, mode: 'trankil', support: 'web', jeu: 'ferme-pei', conteneur: scene,
  sons: reglages.son && !window.FERME_AUTONOME, sonsPack: './kwfx-sons/', sonsEvenements: ['victoire', 'debut', 'presque', 'pepite', 'combo', 'niveau'],
  messages: true, messagesTypes: ['serie', 'record', 'encourage'], echelleMessages: 0.5, hautMessages: '28%',
  reduireAnimations: mouvementReduit.matches, dprMax: PETIT ? 1.5 : 2, secousses: false, vibrations: false,
}) : null;
// Gestionnaire de performances commun : journal de démarrage (distingue rechargement, plantage et perte graphique).
try { window.KwPerf = PERF; PERF.journal('demarrage', 'ferme-pei'); } catch (e) { /* jamais bloquant */ }
// iakwfx : l'IA spécialiste du jeu vidéo de KwFX. Elle observe en silence (images par seconde, erreurs, événements), range les boutons
// et ajoute ou retire de petits effets légers selon le plaisir de jeu. Jamais de voix, d'achat ni de pression. Ne bloque jamais le jeu.
let IA = null, AM = null, RG = null;
try { if (fx && fx.iakwfx) { IA = fx.iakwfx({ jeu: 'ferme-pei' }); if (window.KwFX.iakwfx.maitre) IA.maitre({ auto: true, journal: false, sans: ['relanceCreux', 'etincelleSurprise'] }); } } catch (e) { IA = null; }
if (/[?&]atelier=1/.test(location.search) || (() => { try { return localStorage.getItem('kwfx-atelier') === '1'; } catch (e) { return false; } })()) import('./atelier-sprites.js').then(m => m.brancherAtelier(IA)).catch(() => {});   // iakwfx Atelier : objets 3D détaillés (seulement sur demande)
// KwFX v5.6 : le Gouvèrnèr mesure l'appareil et choisit un palier (0 à 5). Le jeu le suit : relief, résolution et budget d'effets baissent ensemble.
const gouv = () => { try { return fx && fx._gouverneur || null; } catch (e) { return null; } };
const palierKw = () => { try { const g = gouv(); return g ? g.palier() : 5; } catch (e) { return 5; } };
const facteurKw = () => { try { const g = gouv(); return g ? g.facteur() : 1; } catch (e) { return 1; } };
const niveauQ = () => Math.min(mobileQuality.level, palierKw() >= 4 ? 2 : palierKw() >= 2 ? 1 : 0);
let kwBranche = { gouv: false, mixage: false, t: 0, v5: false, rendu: null, champ: null, etal: 'pei' };
// KwFX Rendu (étalonnage, vignette) et Tourbillon (vent dans les particules) : seulement quand l'appareil les supporte (palier 3 ou plus)
function majV5() {
  if (!fx) return; const p = palierKw(), ok = p >= 3;
  if (ok && !kwBranche.v5 && window.KwFX && KwFX.v5) { kwBranche.v5 = true; KwFX.v5(['rendu', 'champs']).then(() => { try { majV5(); } catch (e) { /* jamais bloquant */ } }); return; }
  try {
    if (ok && !kwBranche.rendu && typeof fx.rendu2d === 'function') { kwBranche.rendu = fx.rendu2d({ cible: $('scene'), etalonnage: 'pei', vignette: 0.2, grain: p >= 5 ? 0.04 : 0 }); kwBranche.etal = 'pei'; }
    if (!ok && kwBranche.rendu) { kwBranche.rendu.liberer(); kwBranche.rendu = null; }
    if (ok && !kwBranche.champ && typeof fx.champs === 'function') { const c = fx.champs(); kwBranche.champ = { c, h: [c.turbulence({ force: 55, echelle: 0.008 }), c.souffle({ angle: 0.2, force: 40 })] }; }
    if (!ok && kwBranche.champ) { for (const h of kwBranche.champ.h) { try { h.retirer(); } catch (e) { /* rien */ } } kwBranche.champ = null; }
    if (kwBranche.rendu && S && S.meteo) { const e = S.meteo.etat === 'orage' ? 'cyclone' : 'pei'; if (e !== kwBranche.etal) { kwBranche.etal = e; kwBranche.rendu.etalonnage(e, 1500); } }
  } catch (e) { /* jamais bloquant */ }
}
function brancherKw(dt) {        // les modules KwFX se chargent après le jeu : on les branche dès qu'ils sont là
  kwBranche.t -= dt; if (kwBranche.t > 0) return; kwBranche.t = 1; majV5(); if (kwBranche.gouv && kwBranche.mixage) return;
  try { const g = gouv(); if (g && !kwBranche.gouv) { kwBranche.gouv = true; g.surPalier(() => { try { majV5(); redimensionner(); } catch (e) { /* jamais bloquant */ } }); redimensionner(); } } catch (e) { /* jamais bloquant */ }
  try { if (!kwBranche.mixage && fx && typeof fx.mixage === 'function') { kwBranche.mixage = true; fx.mixage().piece('plein-air'); } } catch (e) { /* jamais bloquant */ }
}
const premiumFX = creerFXPremium(fx, { facteur: facteurKw, mobile: () => PETIT, reduit: () => mouvementReduit.matches, cache: () => document.hidden, intensite: () => AM ? AM.intensite() : 1 });
const FX = premiumFX.joue, EV = premiumFX.evenement, ACTION = premiumFX.action;
// Paysage vivant de nuit (lucioles, grillons) et gouttes sur le sol sous la pluie, par KwFX
const VIV = creerVivant({ fx, heure: () => (S && S.sim ? S.sim.h : 12), meteo: () => (S && S.meteo ? S.meteo.etat : 'soleil'), palier: palierKw, mobile: () => PETIT,
  audio: () => ac, son: () => reglages.son, goutte: () => ACTION('eau', { x: rnd(innerWidth * 0.12, innerWidth * 0.88), y: rnd(innerHeight * 0.32, innerHeight * 0.85) }) });
// KwFX 5.8 Fizyon : étalonnage selon l'heure, acoustique selon la zone regardée, éclair d'orage (voir kwfx-fizyon.js)
const FIZ = creerFizyon({ fx, heure: () => (S && S.sim ? S.sim.h : 12), meteo: () => (S && S.meteo ? S.meteo.etat : 'soleil'), palier: palierKw, rendu: () => kwBranche.rendu,
  centre: () => ({ x: (vue.x0 + vue.x1) / 2, y: (vue.y0 + vue.y1) / 2 }), prochMer: (x, y) => prochMer(x, y) });
if (TEST) { window.fermeVivantDiagnostic = VIV.etat; window.fermeFX = fx; }
if (TEST) window.fermeFizyonDiagnostic = FIZ.diagnostic;
if (TEST) window.fermeFXDiagnostic = premiumFX.diagnostic;
const majMouvement = () => { if (fx) try { fx.regler({ reduireAnimations: mouvementReduit.matches, manga: mouvementReduit.matches ? 0 : 1 }); if (S) premiumFX.meteo({ pluie:'pluie', orage:'orage', vent:'alize' }[S.meteo.etat] || null); } catch (x) {} };
if (mouvementReduit.addEventListener) mouvementReduit.addEventListener('change', majMouvement); else if (mouvementReduit.addListener) mouvementReduit.addListener(majMouvement);

// ------------------------------------------------------------- disposition du monde (3600 x 2600)
// La ferme d'origine (1280 x 800) est au centre en haut. Autour : le verger à l'ouest, les champs à l'est et au sud,
// la rhumerie et la kaz à cari au sud-ouest, le bassin à camarons plus bas, le lagon et son bateau au sud-est.
const MW = 3600, MH = 2600, DX = 760, HOR = 172;
const PARC = { dx: 148, dy: 98, w: 140, h: 84 };
const PARC_ZONES = [{ x0: 590 + DX, y0: 600 }, { x0: 2200, y0: 500 }, { x0: 1330, y0: 1000 }, ...PARC_ZONES_PLUS];
const parcPos = i => { const z = PARC_ZONES[Math.floor(i / 12)], k = i % 12; return { x: z.x0 + (k % 4) * PARC.dx, y: z.y0 + Math.floor(k / 4) * PARC.dy }; };
const BAT = {
  poulailler: { x: 1100 + DX, y: 312, w: 170, h: 135, zone: [1030 + DX, 1170 + DX, 324, 352] },
  etable:     { x: 870 + DX,  y: 316, w: 190, h: 150, zone: [800 + DX, 940 + DX, 326, 352] },
  cabris:     { x: 610 + DX,  y: 312, w: 250, h: 105, zone: [515 + DX, 700 + DX, 276, 302] },
  mare:       { x: 330 + DX,  y: 316, w: 260, h: 95,  zone: [270 + DX, 390 + DX, 276, 304] },
  moulin:     { x: 935,  y: 820, w: 190, h: 125 },
  fournil:    { x: 1115,  y: 820, w: 130, h: 125 },
  fromagerie: { x: 2430,  y: 2010, w: 130, h: 115 },
  pressoir:   { x: 2640,  y: 2010, w: 150, h: 115 },
  grenier:    { x: 1195 + DX, y: 600, w: 100, h: 140 },
  etal:       { x: 1195 + DX, y: 745, w: 140, h: 105 },
  rhumerie:   { x: 880, y: 1070, w: 200, h: 125 },
  kazcari:    { x: 890, y: 1236, w: 190, h: 115 },
  // sources : verger, ruches, bassin, filets
  banan1: { x: 160, y: 640, w: 90, h: 130 }, mang1: { x: 230, y: 1160, w: 100, h: 115 }, kok1: { x: 300, y: 1400, w: 80, h: 150 },
  mang2:  { x: 270, y: 720, w: 100, h: 115 }, banan2: { x: 440, y: 730, w: 90, h: 130 }, kok2: { x: 575, y: 620, w: 80, h: 150 },
  ruche1: { x: 560, y: 740, w: 70, h: 72 },  ruche2: { x: 780, y: 790, w: 70, h: 72 },
  bassin: ARP.actif ? { x: 420, y: 1030, w: 200, h: 60 } : { x: 420, y: 1110, w: 220, h: 80 },      // les camarons vivent dans le bassin de la cascade
  filet1: { x: 2190, y: 1130, w: 120, h: 70 }, filet2: { x: 2215, y: 1520, w: 120, h: 70 },
  bateau: { x: 2350, y: 1330, w: 150, h: 100 },
  ...BAT_PLUS,
};
const TAILLE_BETE = { poule: 46, canard: 44, vache: 74, cabri: 54, cochon: 52, zebu: 78, brebis: 54 };
if (BP.actif) for (const t in TAILLE_BETE) if (Animal.PROFILS[t]) Animal.PROFILS[t].w = Math.PI * 2 * Animal.PROFILS[t].v / BP.foulee(t, TAILLE_BETE[t]);   // la marche suit le chemin fait : la patte posée ne glisse pas
const TAILLE_PLANTE = new Proxy({ mayi: 60, fouraj: 46, patat: 44, kann: 66, frez: 42, anana: 56, letchi: 70, vanilie: 62, tomat: 52, piman: 50 }, { get: (o, k) => o[k] || 52 });
// la mer et ses vagues
const MER = [[3600, 985], [2480, 990], [2300, 1030], [2170, 1110], [2110, 1220], [2090, 1330], [2110, 1450], [2170, 1570], [2290, 1680], [2450, 1760], [2640, 1790], [2900, 1770], [3250, 1710], [3600, 1650]];
function dansPoly(pts, x, y) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; } return d; }
const dansMer = (x, y) => dansPoly(MER, x, y);
const prochMer = (x, y) => dansMer(x, y) || dansMer(x - 70, y) || dansMer(x + 70, y) || dansMer(x, y - 60) || dansMer(x, y + 60);
// RÈGLE D'ESPACE DU MONDE : rien ne se pose sur une emprise (place du village, lieux de culte, boutique, kaz et leur parc).
// Le décor et les pépites évitent ces zones ; deux arbres ne se superposent pas.
const EMPRISES = (() => { const r = [[MARCHE.x - 440, MARCHE.y - 140, MARCHE.x + 440, MARCHE.y + 260], [BOUTIQUE.x - 130, BOUTIQUE.y - 150, BOUTIQUE.x + 160, BOUTIQUE.y + 60]];
  for (const L of [EGLISE, MOSQUEE, TEMPLE]) r.push([L.x - L.w / 2 - 30, L.y - 260, L.x + L.w / 2 + 30, L.y + 60]);
  for (const e of EMPRISES_COMM) r.push(e);
  for (const e of EMPRISES_PARCS) r.push(e);
  KAZ_X.forEach(x => r.push([x - 200, KAZ_Y - 190, x + 230, KAZ_Y + 110])); return r; })();
const dansEmprise = (x, y, m = 0) => EMPRISES.some(([a, b, c, d]) => x > a - m && x < c + m && y > b - m && y < d + m);
// un point est « libre » quand rien d'important n'y est posé : pour le décor et les pépites
function libre(x, y) {
  if (dansEmprise(x, y, 30)) return false;
  if (x < 40 || x > MW - 40 || y < 470 || y > MH - 40) return false;
  for (const f of CHAMPS_VIVRIERS) if (x > f.x0 - 40 && x < f.x1 + 40 && y > f.y0 - 60 && y < f.y1 + 40) return false;
  for (const f of CHAMPS_CANNE) if (x > f.x0 - 50 && x < f.x1 + 50 && y > f.y0 - 90 && y < f.y1 + 50) return false;   // les grands champs de canne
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
  { t: 'flamboyant', x: 300, y: 322, s: 1.05 }, { t: 'flamboyant', x: 2700, y: 322, s: 1.0 }, 
  { t: 'buisson', x: 505 + DX, y: 790, s: 1 }, { t: 'buisson', x: 1110 + DX, y: 790, s: 1 }, { t: 'buisson', x: 235 + DX, y: 450, s: 1 }, { t: 'buisson', x: 190 + DX, y: 760, s: 1 }, { t: 'buisson', x: 1130 + DX, y: 450, s: 0.9 },
];
(() => { // décor du reste de la carte, toujours le même
  let n = 0;
  for (let i = 0; i < 700 && n < 230; i++) {
    const x = 40 + D.bruit(i * 3.7 + 1) * (MW - 80), y = 470 + D.bruit(i * 5.9 + 2) * (MH - 510); if (!libre(x, y)) continue;
    const r = D.bruit(i * 9.1 + 4), pres = x > 1950 ? 0.35 : 0, zz = zoneDe(x, y), haut = zz === 'hauts' || zz === 'foret', t = haut ? (r < 0.3 ? 'buisson' : r < 0.55 ? 'filao' : r < 0.85 ? 'tamarin' : 'eucalyptus') : zz === 'littoral' ? (r < 0.4 ? 'buisson' : r < 0.6 ? 'filao' : 'cocotier') : r < 0.38 ? 'buisson' : r < 0.52 ? 'filao' : r < 0.66 - pres ? 'manguier' : r < 0.78 ? 'flamboyant' : 'cocotier';
    DECOR.push({ t, x, y, s: 0.85 + D.bruit(i * 1.3) * 0.35 }); n++;
  }
})();
(() => { // règle d'espace : pas de décor sur un bâtiment, un champ, une emprise, ni sur un autre arbre
  const ok = [], surBat = (x, y) => { for (const id in BAT) { const b = BAT[id]; if (Math.abs(x - b.x) < b.w / 2 + 30 && y > b.y - b.h - 20 && y < b.y + 40) return true; } return false; };
  const surChamp = (x, y) => CHAMPS_VIVRIERS.some(f => x > f.x0 - 30 && x < f.x1 + 30 && y > f.y0 - 50 && y < f.y1 + 30) || CHAMPS_CANNE.some(f => x > f.x0 - 40 && x < f.x1 + 40 && y > f.y0 - 70 && y < f.y1 + 40) || PARC_ZONES.some(z => x > z.x0 - 60 && x < z.x0 + 3 * PARC.dx + 60 && y > z.y0 - 50 && y < z.y0 + 2 * PARC.dy + 50);
  // en vue isométrique, un arbre planté devant un bâtiment le cache : on compare leurs places à l'écran
  const LARGE = { flamboyant: 95, manguier: 80, cocotier: 45, filao: 45, tamarin: 60, eucalyptus: 55 }, cache = d => ARP.actif && LARGE[d.t] && Object.values(BAT).some(b => { const v = ((d.x + d.y) - (b.x + b.y)) * 0.354; return v > 0 && v < 95 * d.s && Math.abs((d.x - d.y) - (b.x - b.y)) * 0.707 < LARGE[d.t] * d.s + b.w * 0.3; });
  for (const d of DECOR) { if (dansEmprise(d.x, d.y, d.t === 'buisson' ? 20 : 70) || surBat(d.x, d.y) || surChamp(d.x, d.y) || cache(d)) continue; if (ARP.actif && d.t === 'flamboyant' && ok.some(o => o.t === 'flamboyant' && Math.hypot(o.x - d.x, o.y - d.y) < 420)) continue; const pt = d.t === 'buisson' ? 40 : 75; if (ok.some(o => Math.hypot(o.x - d.x, (o.y - d.y) * 1.4) < (o.t === 'buisson' || d.t === 'buisson' ? 40 : pt))) continue; ok.push(d); }
  DECOR.length = 0; DECOR.push(...ok); })();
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
function sauver() {
 if (!S || phase !== 'jeu') return false;
 S.derniere = now(); const result=Persist.commit(saveStorage,S.mode,S,saveBaseline,{clock:now()});
 if(result.ok){saveBaseline=result.baseline;if(!result.backupOK&&saveWarning!=='backup')toast('Partie enregistrée, mais secours incomplet. Exporte une copie.',5000);saveWarning=result.backupOK?null:'backup';if(AM)AM.apresSauvegarde(true);}
 else if(saveWarning!==result.reason){saveWarning=result.reason;toast(result.reason==='conflict'?'Une autre session a modifié cette ferme. Exporte ta progression avant de recharger.':'Sauvegarde impossible. Exporte ta ferme pour la conserver.',5000);}
 return result.ok;
}
function lire(mode) { const j = Persist.recover(saveStorage,mode); if (!j) return null; const s = normaliser(j, nouvellePartie(mode), CULTURES, ITEMS); reparerCommandes(s, ITEMS, VILLAGEOIS.length); return AM ? AM.reparer(s) : s; }
function importerSauvegarde(t){
 const j=Persist.decode(t,S.mode);if(!j){toast('Fichier invalide, incompatible ou destiné à un autre mode.');return;}
 if(!confirm('Remplacer cette ferme par la sauvegarde importée ? La partie actuelle sera conservée en secours.'))return;
 if(!sauver()){toast('Import annulé : sauvegarde actuelle impossible.');return;}
 const r=Persist.commit(saveStorage,S.mode,j,saveBaseline,{forceBackup:true});if(!r.ok){toast('Import annulé : stockage ou sauvegarde de secours indisponible.');return;}
 saveBaseline=r.baseline;phase='menu';location.reload();
}
function ouvrirPersistence(){
 const list=Persist.candidates(saveStorage,S.mode);
 panneau(`<h2>Mes sauvegardes</h2><p>Copie locale : ${list[0].state?'valide':'absente ou illisible'} · Secours valides : ${list.slice(1).filter(x=>x.state).length}/5</p><p>Les sauvegardes restent sur cet appareil. Exporte régulièrement une copie.</p><button class="bouton" id="saveExport">Exporter ma ferme</button><label for="saveFile">Importer un fichier JSON du même mode</label><input id="saveFile" type="file" accept=".json,application/json"><button class="bouton" id="saveBack">Retour</button>`);
 $('saveExport').onclick=()=>{const blob=new Blob([Persist.exportSave(S)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ferme-pei-'+S.mode+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);};
 $('saveFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>Persist.MAX_BYTES){toast('Fichier trop volumineux.');return;}try{importerSauvegarde(await f.text());}catch{toast('Lecture du fichier impossible.');}};
 $('saveBack').onclick=ouvrirMenu;
}

// ------------------------------------------------------------- toasts, bulles, flottants
let toastT = 0;
function toast(msg, ms = 2200) { if (AM && AM.deux && !AM.deux.toastOk(msg)) return; if (AM && AM.deux) ms *= AM.deux.dureeToast(); const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
// Isométrique 2:1 : sol en losange (x vers le bas à droite, y vers le bas à gauche), éléments debout ancrés au sol. ?iso=0 rend l'ancienne vue oblique.
const KI = Math.SQRT1_2;
let canneIso = null;
let ISO = new URLSearchParams(location.search).get('iso') !== '0' && new URLSearchParams(location.search).get('vue') !== '2d';
function ecran(wx, wy, h = 0) { return ISO ? { x: ox + E * KI * (wx - wy), y: oy + E * KI * 0.5 * (wx + wy) - h * E } : { x: ox + wx * E, y: oy + (wy - h) * E }; }
// point du sol sous un point de l'écran
function sousEcran(sx, sy) { if (!ISO) return { x: (sx - ox) / E, y: (sy - oy) / E }; const u = (sx - ox) / (E * KI), v = (sy - oy) / (E * KI * 0.5); return { x: (u + v) / 2, y: (v - u) / 2 }; }
// point (x, y) d'un objet debout, vu depuis le toucher s : l'ancien repère oblique, utilisé par les zones de toucher
function loc(s, x, y) { const e = ecran(x, y); return { x: x + (s.sx - e.x) / E, y: y + (s.sy - e.y) / E }; }
// transformations du dessin : sol à plat ou objet debout ancré en (x, y)
function sol() { if (ISO) ctx.setTransform(DPR * E * KI, DPR * E * KI * 0.5, -DPR * E * KI, DPR * E * KI * 0.5, DPR * ox, DPR * oy); else ctx.setTransform(DPR * E, 0, 0, DPR * E, ox * DPR, oy * DPR); }
function bill(x, y) { if (ISO) { const p = ecran(x, y); ctx.setTransform(DPR * E, 0, 0, DPR * E, DPR * (p.x - x * E), DPR * (p.y - y * E)); } else ctx.setTransform(DPR * E, 0, 0, DPR * E, ox * DPR, oy * DPR); }
let bulleT = 0;
function bulle(wx, wy, html, ms = 1900, h = 0) { const b = $('bulle'), p = ecran(wx, wy, h); b.innerHTML = html; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.classList.add('on'); clearTimeout(bulleT); bulleT = setTimeout(() => b.classList.remove('on'), ms); }
function flotte(wx, wy, texte, coul = '#fff', h = 0) { const p = ecran(wx, wy, h), d = document.createElement('div'); d.className = 'flotte'; d.textContent = texte; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; d.style.color = coul; $('vols').appendChild(d); setTimeout(() => d.remove(), 1200); }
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
  son('niveau', 0.8, 1, 400, 1200); EV('victoire', { x: innerWidth / 2, y: innerHeight * 0.4 }); FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: 1 }); FX('anneau', { x: innerWidth / 2, y: innerHeight * 0.4, intensite: 0.8 }); FX('poussiereOr', { x: innerWidth / 2, y: innerHeight * 0.45, intensite: 0.9 });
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
  const utilises = new Set(S.commandes.filter(Boolean).map(c => c.v)); const libres = VILLAGEOIS.map((_, i) => i).filter(i => !utilises.has(i));
  const client=choix(libres.length?libres:VILLAGEOIS.map((_,i)=>i)); const pref=Village.preference(client,pool); if(pref&&!pris.has(pref)&&Math.random()<.5) lignes[0]={id:pref,n:1};
  let val = 0, xp = 0; for (const l of lignes) { val += ITEMS[l.id].prix * l.n; xp += xpItem(l.id) * l.n; }
  const special = niv >= 4 && Math.random() < 0.12;
  return { v: client, lignes, coins: Math.round(val * (special ? 2.2 : 1.4)) + 2, xp: Math.round(xp * (special ? 1.8 : 1.3)) + 2, special };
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
  const scrollCommandes = zone.scrollTop;
  zone.innerHTML = h; zone.scrollTop = scrollCommandes;
  zone.querySelectorAll('.cmd[data-i]').forEach(el => { el.onclick = ev => { if (ev.target.closest('.jeter')) return; livrer(+el.dataset.i, el); }; });
  zone.querySelectorAll('.jeter').forEach(el => { el.onclick = ev => { ev.stopPropagation(); if (reglages.confirme && !el.dataset.sur) { el.dataset.sur = '1'; toast('Touche encore × pour refuser cette commande.'); setTimeout(() => { delete el.dataset.sur; }, 2500); return; } const i = +el.dataset.x; S.commandes[i] = null; S.attente[i] = now() + 25000; majCommandes(); son('tink', 0.5, 0.8); }; });
}
function livrer(i, el, direct, de0) {
  const c = S.commandes[i]; if (!c) return; const m = manque(c);
  if (m.length) { toast('Il te manque : ' + m.map(l => l.n + ' ' + ITEMS[l.id].nom.toLowerCase()).join(', ')); son('tink', 0.4, 0.7, 300, 220); return; }
  const de = de0 || (el ? centre(el) : { x: 100, y: 200 });
  if (!direct && OUV.peut() && BAT.grenier && passants[c.v]) {   // un villageois prend les produits au grenier et les apporte à celui qui les attend
    const g = BAT.grenier, h = passants[c.v];
    envoyer('cmd' + i, [{ x: g.x, y: g.y + 16, icone: '📦', duree: 0.8 }, { x: h.abri, y: h.y0 + 14, icone: '🎁', duree: 1 }], () => livrer(i, null, true, de), de); return;
  }
  for (const l of c.lignes) { retirer(l.id, l.n); voler(D.icone(l.id, 40), de, centre($('pastGrenier')), 1); }
  S.commandes[i] = null; S.attente[i] = now() + rnd(6, 14) * 1000; S.session.livrees++; S.stats.livrees++; Village.livraison(S,c.v);
  gagnerPieces(c.coins, de); Eco.enregistrer(S,'commande',c.coins); gagnerXP(c.xp);
  son('parfait', 0.7, 1, 600, 1300); EV('bonne', { x: de.x + 90, y: de.y, points: c.coins, couleur: '#f2b632' }); FX('poussiereOr', { x: de.x + 70, y: de.y, intensite: 0.6 }); if (c.special) FX('etoiles', { x: de.x + 70, y: de.y, intensite: 1 });
  { const w = sousEcran(de.x, de.y); flotte(w.x + 60, w.y, choix(MERCI), '#fff'); } majCommandes(); majJournee();
  if (S.tuto === 2) etapeTuto(3);
  sauver(); setTimeout(remplirCommandes, 14500);
}

// ------------------------------------------------------------- parcelles
let drag = null, trace = [];
function parcelleSous(wx, wy) { for (let i = 0; i < NB_PARCELLES_MAX; i++) { const p = parcPos(i); if (Math.abs(wx - p.x) <= PARC.w / 2 && Math.abs(wy - p.y) <= PARC.h / 2) return i; } return -1; }
function deleguerParcelle(i, balayage) {
  const p = S.parcelles[i], pos = parcPos(i), g0 = graine; if (!p || !OUV.peut()) return toucherParcelle(i, balayage);
  let icone;
  if (!p.c && p.zerbaz) icone = '🌾'; else if (!p.c) { if (!g0) return toucherParcelle(i, balayage); icone = '🌱'; } else if (prog(p) >= 1) icone = '🧺'; else icone = '💧';
  envoyer('p' + i, [{ x: pos.x, y: pos.y + PARC.h / 2 + 8, icone, duree: 0.9 }], () => { const avant = graine; graine = g0; try { toucherParcelle(i, balayage); } finally { graine = avant; } }, balayage ? null : ecran(pos.x, pos.y));
  return 0;
}
function toucherParcelle(i, balayage) { const sn = RG ? RG.avant(i, balayage) : null; let r = SG.toucherParcelle(i, balayage); if (RG) r = RG.apres(i, r, sn, balayage); if (r === 2 && AM) { AM.apresRecolte(i); AM.deux.recolteFaite(); } return r; }

// ------------------------------------------------------------- enclos
function carnetAnimal(id) {
  const d=ENCLOS[id], e=S.enclos[id], b=BAT[id];
  if(d.niv>S.niv || SG.enclosEtat(id,e)) return;
  const a=Animal.soins(e), actif=['mange','pret'].includes(e.etat);
  panneau(`<h2>${d.nom}</h2><p class="sous">${SG.nbBetes(id)} animaux · ${Animal.PROFILS[d.bete]?.info || ''}</p><p>Bien-être : ${Math.round(borne(e.bonheur ?? .5,0,1)*100)} %</p><p>Les soins sont facultatifs. Aucun nouveau malus en cas d’absence.</p><div class="rangee"><button class="bouton vert" id="animalEau" ${!actif||a.abreuve||!(S.eau?.seaux>=1)?'disabled':''}>${a.abreuve?'Eau apportée':'Apporter 1 seau d’eau'}</button><button class="bouton vert" id="animalVisite" ${!actif||a.visite?'disabled':''}>${a.visite?'Visite effectuée':'Passer un moment'}</button></div><div class="rangee"><button class="bouton or" id="animalProd">${e.etat==='pret'?'Récolter':e.etat==='vide'?'Nourrir':'Voir la production'}</button><button class="bouton" id="animalAgrandir">Agrandir</button></div>`);
  const soin=action=>{if(!Animal.actionSoin(e,action,S.eau))return;const ec=ecran(b.x,b.y);ACTION(action==='eau'?'eau':'animal',ec);son(action==='eau'?'arrosoir':'tink',.35);for(const animal of betes[id]||[]){animal.heureux=1;if(action==='eau')animal.mange=2;}majHud();sauver();carnetAnimal(id);};
  $('animalEau').onclick=()=>soin('eau');$('animalVisite').onclick=()=>soin('visite');$('animalProd').onclick=()=>{fermerPanneau();toucherEnclos(id);sauver();};$('animalAgrandir').onclick=()=>SG.agrandirEnclos(id);
}
function toucherEnclos(id) {
  const d = ENCLOS[id], b = BAT[id]; if (d.niv > S.niv) { toast(`${d.nom} : niveau ${d.niv}`); return; }
  const e = S.enclos[id], n = SG.nbBetes(id), ec = ecran(b.x, b.y, b.h * 0.6);
  if (SG.enclosEtat(id, e)) return;
  if (e.etat === 'pret') {
    const nn = Animal.quantite(n, SG.bonheurProduit(id));
    if (!place(nn)) { toast('Le grenier est plein ! Vends ou livre pour faire de la place.'); return; }
    e.etat = 'vide'; ajouter(d.donne, nn); SG.collecte(id, nn); gagnerXP(Math.max(1, Math.round(n * ITEMS[d.donne].prix / 4)));
    voler(D.icone(d.donne, 40), ec, centre($('pastGrenier')), Math.min(n, 4), () => pulse($('pastGrenier'))); son('cueille', 0.5, 1.1, 500, 800); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#fff0c0' }); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.5 });
    flotte(b.x, b.y, '+' + nn, '#fff', b.h); (betes[id] || []).forEach(a => a.heureux = 1); if (S.tuto === 3) etapeTuto(4); return;
  }
  if (e.etat === 'vide') {
    const dispo = k => avoir(k) + (k === 'fouraj' ? avoir('foin') : 0), prendre = (k, v) => { if (k === 'fouraj') { const f = Math.min(avoir('fouraj'), v); if (f) retirer('fouraj', f); if (v - f > 0) retirer('foin', v - f); } else retirer(k, v); };
    const besoin = Object.entries(d.mange).map(([k, v]) => [k, v * n]);
    if (besoin.every(([k, v]) => dispo(k) >= v)) { besoin.forEach(([k, v]) => prendre(k, v)); e.etat = 'mange'; e.t0 = now(); Animal.nourri(e); son('van', 0.4, 1.2, 300, 420); FX('poussiere', { x: ec.x, y: ec.y + 30, intensite: 0.3 }); FX('feuilles', { x: ec.x, y: ec.y + 30, intensite: 0.3 }); (betes[id] || []).forEach(a => a.mange = 4); flotte(b.x, b.y, 'Miam !', '#fff', b.h * 0.5); }
    else { const m = besoin.filter(([k, v]) => dispo(k) < v).map(([k, v]) => (v - dispo(k)) + ' ' + ITEMS[k].nom.toLowerCase()); toast(`Les ${d.bete}s ont faim. Il te manque : ${m.join(', ')}`); son('tink', 0.4, 0.7, 300, 220); }
    return;
  }
  bulle(b.x, b.y, `<b>${d.nom}</b><br>${n} ${d.bete}${n > 1 ? 's' : ''} ${d.verbe} dans ${reste(e.t0 + d.temps * 1000 - now())}`, 2200, b.h + 10);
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
function ouvrirCarnetAtelier(id, retour) {
  const g=Workshops.GUIDES[id], n=Workshops.progression(S,id); if(!g)return;
  const fini=n>g.etapes.length;
  panneau(`<h2>Les savoir-faire péi</h2><p class="sous">${id==='vacoa'?'Vannerie en vacoa':ATELIERS[id].nom} · découverte facultative</p><p>Parcours simplifié : les durées du jeu ne représentent pas les durées réelles.</p><ol class="atelier-etapes">${g.etapes.map((e,i)=>`<li class="${i<n?'acquis':''}">${e}</li>`).join('')}</ol>${fini?'<p role="status">Savoir-faire découvert !</p>':n<g.etapes.length?'<button class="bouton vert" id="atelierSuivant">Découvrir cette étape</button>':`<h3>${g.question}</h3>${g.choix.map((c,i)=>`<button class="bouton petit" data-reponse="${i}">${c}</button>`).join('')}<p role="status" id="atelierRetour"></p>`}<div class="rangee"><button class="bouton" id="atelierFermer">Retour à l’atelier</button></div>`);
  $('atelierFermer').onclick=()=>ouvrirAtelier(retour);
  const next=$('atelierSuivant');if(next)next.onclick=()=>{if(Workshops.avancer(S,id)){sauver();ouvrirCarnetAtelier(id,retour);}};
  $('panneau').querySelectorAll('[data-reponse]').forEach(b=>b.onclick=()=>{if(Workshops.repondre(S,id,Number(b.dataset.reponse))){const bat=BAT[retour];ACTION('atelier',ecran(bat.x, bat.y, 50));sauver();ouvrirCarnetAtelier(id,retour);}else $('atelierRetour').textContent='Essaie une autre réponse, à ton rythme.';});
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
  if(Workshops.GUIDES[id]) h += '<button class="bouton vert" id="atelierGuide">Découvrir le savoir-faire</button>';
  if(id==='ebenisterie') h += '<button class="bouton" id="atelierVacoa">Découvrir la vannerie en vacoa</button>';
  if(a.file.length){const f=a.file[0],r=def.recettes.find(x=>x.id===f.r);if(r){const ph=Workshops.phaseRecette(r,f,SG.dureeRecette(id,r),now());h+=`<p class="astuce">Étape simulée : ${ph.etape}</p>`;}}
  if (a.pret.length) h += `<div class="rangee"><button class="bouton or" id="recup">Récupérer ${a.pret.length} produit${a.pret.length > 1 ? 's' : ''}</button></div>`;
  h += `<h3>Recettes</h3>`;
  for (const r of def.recettes) {
    const ok = Object.entries(r.ent).every(([k, v]) => avoir(k) >= v) && a.file.length < FILE_MAX;
    h += `<div class="recette"><div class="ent">${Object.entries(r.ent).map(([k, v]) => `<span class="chip ${avoir(k) >= v ? 'ok' : ''}"><img src="${D.icone(k, 30)}" alt=""><b>${avoir(k)}/${v}</b></span>`).join('')}</div><span class="fleche">→</span><div class="sort"><img src="${D.icone(r.sort, 44)}" alt=""><span>${ITEMS[r.sort].nom}<br><small>${reste(SG.dureeRecette(id, r) * 1000)} · ${ITEMS[r.sort].prix} pièces</small><br>${SG.etapesRecette(r)}</span></div><button class="bouton vert petit" data-r="${r.id}" ${ok ? '' : 'disabled'}>Lancer</button></div>`;
  }
  panneau(h);
  $('panneau').querySelectorAll('[data-r]').forEach(b => b.onclick = () => lancerRecette(id, b.dataset.r));
  if($('atelierGuide')) $('atelierGuide').onclick=()=>ouvrirCarnetAtelier(id,id);
  if($('atelierVacoa')) $('atelierVacoa').onclick=()=>ouvrirCarnetAtelier('vacoa',id);
  const rc = $('recup'); if (rc) rc.onclick = () => { collecterAtelier(id); ouvrirAtelier(id); };
  const rafraichir = () => { const p = $('panneau'); if (p.classList.contains('cache') || p.dataset.id !== 'atelier:' + id || panneauTouche) return; const st = p.scrollTop; majAtelier(id); ouvrirAtelier(id); p.scrollTop = st; };
  $('panneau').dataset.id = 'atelier:' + id; clearInterval(tuyaux.panneau); tuyaux.panneau = setInterval(rafraichir, 1000);
}
function lancerRecette(id, rid) {
  const def = ATELIERS[id], a = S.ateliers[id], r = def.recettes.find(x => x.id === rid);
  if (!r || def.niv > S.niv || a.file.length >= FILE_MAX || !Object.entries(r.ent).every(([k, v]) => avoir(k) >= v) || !SG.peutLancer(id, r)) return;
  for (const [k, v] of Object.entries(r.ent)) retirer(k, v); SG.lancee(id, r);
  a.file.push({ r: rid, t0: a.file.length ? null : now() }); sauver(); son('ouvre', 0.5, 1, 300, 500);
  const b = BAT[id], ec = ecran(b.x, b.y, 50); ACTION('atelier', ec); ouvrirAtelier(id);
}
function collecterAtelier(id) {
  const a = S.ateliers[id], b = BAT[id], ec = ecran(b.x, b.y, 80); let n = 0;
  while (a.pret.length && place(1)) { const it = a.pret.shift(); ajouter(it, 1); SG.apresCollecte(it); gagnerXP(xpItem(it)); n++; voler(D.icone(it, 40), ec, centre($('pastGrenier')), 1); }
  if (n) { son('parfait', 0.6, 1.1, 600, 1200); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#c8a050' }); FX('poussiereOr', { x: ec.x, y: ec.y, intensite: 0.6 }); flotte(b.x, b.y, '+' + n, '#fff', 100); }
  if (n) sauver();
  if (a.pret.length) toast('Le grenier est plein. Il reste des produits à récupérer.');
}

// ------------------------------------------------------------- sources : verger, ruches, bassin, filets
const srcPret = id => now() >= S.sources[id].t0 + SOURCES[id].temps * 1000;
function toucherSource(id) {
  const d = SOURCES[id], b = BAT[id]; if (d.niv > S.niv) { toast(`${d.nom} : niveau ${d.niv}`); return; }
  const s = S.sources[id], ec = ecran(b.x, b.y, b.h * 0.6), nom = ITEMS[d.donne].nom.toLowerCase();
  if (srcPret(id)) {
    if (!place(d.qte)) { toast('Le grenier est plein ! Vends ou livre pour faire de la place.'); return; }
    s.t0 = now(); s.sec = 1; ajouter(d.donne, d.qte); gagnerXP(Math.max(1, Math.round(d.qte * ITEMS[d.donne].prix / 4)));
    voler(D.icone(d.donne, 40), ec, centre($('pastGrenier')), Math.min(d.qte, 3), () => pulse($('pastGrenier'))); son('cueille', 0.5, 1.05, 500, 800);
    EV('bonne', { x: ec.x, y: ec.y, points: d.qte, couleur: '#ffd24a' }); FX(d.dessin === 'ruche' || d.dessin === 'bassin' || d.dessin === 'filet' ? 'etincelles' : 'feuilles', { x: ec.x, y: ec.y, intensite: 0.5 }); flotte(b.x, b.y, '+' + d.qte, '#fff', b.h);
    return;
  }
  s.sec = 0.6; bulle(b.x, b.y, `<b>${d.nom}</b><br>${d.qte} ${nom} ${d.verbe} dans ${reste(s.t0 + d.temps * 1000 - now())}`, 2200, b.h + 10);
}

// ------------------------------------------------------------- le bateau de pêche
function etatBateau() { const b = S.bateau; if (b.etat === 'mer' && now() >= b.t0 + b.duree * 1000) b.etat = 'retour'; return b.etat; }
function toucherBateau() {
  if (S.niv < BATEAU.niv) { toast(`Le bateau de pêche : niveau ${BATEAU.niv}`); return; }
  const e = etatBateau(), b = S.bateau, pos = BAT.bateau;
  if (e === 'retour') { collecterBateau(); return; }
  if (e === 'mer') { const so = BATEAU.sorties.find(x => x.id === b.sortie); bulle(pos.x + 120, pos.y, `<b>${so ? so.nom : 'Le bateau'}</b><br>revient dans ${reste(b.t0 + b.duree * 1000 - now())}`, 2400, 90); return; }
  let h = `<h2>Le bateau de pêche</h2><p class="sous">Choisis où partir. Le bateau continue même si tu quittes le jeu.</p>`;
  for (const so of BATEAU.sorties) h += `<div class="recette"><div class="sort"><span class="emo">⛵</span><span>${so.nom}<br><small>${reste(so.temps * 1000)} · ${Object.entries(so.prises).map(([k, [a, z]]) => ITEMS[k].nom.toLowerCase() + ' ' + a + (z > a ? '-' + z : '')).join(', ')}</small></span></div><button class="bouton vert petit" data-s="${so.id}">Partir</button></div>`;
  h += `<div class="rangee"><button class="bouton vert" id="peche3">🎣 Pêcher moi-même au large</button></div>`;
  panneau(h); $('panneau').querySelectorAll('[data-s]').forEach(bt => bt.onclick = () => partirPecher(bt.dataset.s)); $('peche3').onclick = () => SG.pecherAuLarge();
}
function partirPecher(id) {
  const so = BATEAU.sorties.find(x => x.id === id), prises = {};
  for (const [k, [a, z]] of Object.entries(so.prises)) prises[k] = a + Math.floor(Math.random() * (z - a + 1));
  S.bateau = { etat: 'mer', sortie: id, t0: now(), duree: so.temps, prises }; fermerPanneau(); son('van', 0.5, 0.9, 300, 420); const ec = ecran(BAT.bateau.x, BAT.bateau.y, 40); FX('poussiere', { x: ec.x, y: ec.y + 20, intensite: 0.4 }); toast(`Le bateau part ! Retour dans ${reste(so.temps * 1000)}.`, 2600);
}
function collecterBateau() {
  const b = S.bateau, n = Object.values(b.prises).reduce((x, y) => x + y, 0), pos = BAT.bateau, ec = ecran(pos.x, pos.y, 60);
  if (!place(n)) { toast('Le grenier est plein ! Fais de la place pour décharger la pêche.'); return; }
  for (const [k, q] of Object.entries(b.prises)) { ajouter(k, q); gagnerXP(Math.max(1, Math.round(q * ITEMS[k].prix / 4))); voler(D.icone(k, 40), ec, centre($('pastGrenier')), Math.min(q, 3), () => pulse($('pastGrenier'))); }
  S.bateau = { etat: 'port' }; son('parfait', 0.6, 1.1, 600, 1200); EV('bonne', { x: ec.x, y: ec.y, points: n, couleur: '#7ad0e8' }); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.6 }); flotte(pos.x, pos.y, '+' + n, '#fff', 90);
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
function majMarche() { if (now() >= S.marche.jusqu || !Object.hasOwn(ITEMS,S.marche.item)) { const pool = itemsDispo(S.niv); S.marche.item = choix(pool); S.marche.jusqu = now() + rnd(240, 420) * 1000; } }
const prixVente = id => Eco.tarif(ITEMS[id], S.marche.item === id, SG.bonusFete(id), Eco.demande(S,id));
function ouvrirMarche() {
  majMarche(); const ids = Object.keys(ITEMS).filter(id => avoir(id) > 0);
  let h = `<h2>L'étal du marché</h2><p class="sous">Aujourd'hui, on cherche <b>${ITEMS[S.marche.item].nom.toLowerCase()}</b> : prime de marché de 50 %. Les produits demandés par les habitants bénéficient aussi d’une prime de 15 % (hors vedette). Aucun prix inférieur au tarif de base.</p>`;
  const bilan=Eco.compte(S);
  h += `<div class="carte-j"><b>Mon carnet commercial</b><br>Marché : ${bilan.ventes} pièces · Commandes du village : ${bilan.livraisons} pièces<br>${bilan.unites} produits vendus au marché<br><small>Depuis cette mise à jour · recettes brutes, hors autres revenus et dépenses.</small></div><p class="astuce">Compare les commandes et les prix du marché avant de vendre. Garde des ingrédients pour tes ateliers.</p>`;
  if (!ids.length) h += `<p>Tu n'as rien à vendre pour l'instant.</p>`;
  for (const id of ids) {
    h += `<div class="vente ${S.marche.item === id ? 'vedette' : ''}"><img src="${D.icone(id, 44)}" alt=""><span class="nom">${ITEMS[id].nom}<br><small>${avoir(id)} en stock · ${prixVente(id)} <span class="pi"></span> l'unité</small></span><button class="bouton vert petit" data-v="${id}" data-n="1">Vendre 1</button><button class="bouton or petit" data-v="${id}" data-n="all">Tout</button></div>`;
  }
  panneau(h);
  $('panneau').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const id = b.dataset.v, n = b.dataset.n === 'all' ? avoir(id) : 1; vendre(id, n); ouvrirMarche(); });
}
function vendre(id, n) {
  if (!Object.hasOwn(ITEMS,id)) return; n = Eco.quantite(n, avoir(id)); if (n <= 0) return; const gain = prixVente(id) * n; retirer(id, n);
  const b = BAT.etal, ec = ecran(b.x, b.y, 60); gagnerPieces(gain, ec); Eco.enregistrer(S,'marche',gain,n); sauver(); FX('poussiereOr', { x: ec.x, y: ec.y, intensite: 0.5 }); flotte(b.x, b.y, '+' + gain, '#ffe27a', 90);
}

// ------------------------------------------------------------- menu, journée, bilan
const SEUILS = [3, 6, 10];
const etoilesJournee = () => SEUILS.filter(s => S.session.livrees >= s).length;
function majJournee() { if (!S) return; const e = etoilesJournee(), prochain = SEUILS.find(s => S.session.livrees < s); $('journee').innerHTML = `<span>${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span> <small>${prochain ? S.session.livrees + '/' + prochain : 'Bravo !'}</small>`; }
// Zone d'aménagement volontairement limitée aux terrains libres des Bas.
let buildDraft=null, buildIndex=-1, buildOK=false;
function terrainBuild(b){
  if(b.x<40||b.y<480||b.x+b.w>2080||b.y+b.h>1440)return false;
  for(let x=b.x;x<=b.x+b.w+10;x+=10)for(let y=b.y;y<=b.y+b.h+10;y+=10){
    if(!libre(x,y)||zoneDe(x,y)!=='bas')return false;
    if(Math.abs(x-700)<30&&y<950||Math.abs(y-930)<30&&x>650&&x<1830||Math.abs(x-1010)<30&&y>900&&y<1270||Math.abs(x-780)<30&&y>1220&&y<1420||Math.abs(y-1250)<30&&x>750&&x<1030)return false;
    if(x>390&&x<730&&y>900&&y<1030||x>1760&&x<2080&&y>900&&y<1350)return false;
    if(DECOR.some(d=>Math.abs(d.x-x)<35&&Math.abs(d.y-y)<35))return false;
  }return true;
}
function buildCancel(){buildDraft=null;buildIndex=-1;$('buildBar').hidden=true;}
function buildStatus(){const ok=Build.valid(buildDraft,S.constructions.filter((_,i)=>i!==buildIndex),terrainBuild);buildOK=ok;$('buildConfirm').disabled=!ok||(buildIndex<0&&(S.coins<Build.CATALOG[buildDraft.type].prix||S.constructions.length>=Build.LIMIT));$('buildStatus').textContent=ok?'Terrain libre':'Terrain occupé ou protégé';}
function startBuild(type,i=-1){buildIndex=i;buildDraft=i<0?{type,x:800,y:1160,rot:0}:{...S.constructions[i]};fermerPanneau();centrerSur(buildDraft.x,buildDraft.y);$('buildBar').hidden=false;buildStatus();}
function ouvrirBuild(){buildCancel();panneau(`<h2>Aménager ma ferme</h2><p>Décorations uniquement · ${S.constructions.length}/${Build.LIMIT} · ${S.coins} pièces</p>${Object.entries(Build.CATALOG).map(([k,d])=>`<div class="carte-j">${d.nom} · ${d.prix} pièces <button class="bouton" data-build="${k}">Placer</button></div>`).join('')}${S.constructions.map((o,i)=>`<div class="carte-j">${Build.CATALOG[o.type].nom} <button class="bouton" data-move="${i}">Déplacer</button> <button class="bouton" data-remove="${i}">Retirer</button></div>`).join('')}<button class="bouton" id="buildBack">Retour</button>`);$('buildBack').onclick=ouvrirMenu; $('panneau').querySelectorAll('[data-build]').forEach(e=>e.onclick=()=>startBuild(e.dataset.build));$('panneau').querySelectorAll('[data-move]').forEach(e=>e.onclick=()=>startBuild(S.constructions[+e.dataset.move].type,+e.dataset.move));$('panneau').querySelectorAll('[data-remove]').forEach(e=>e.onclick=()=>{if(confirm('Retirer cette décoration sans remboursement ?')){Build.remove(S,+e.dataset.remove);sauver();ouvrirBuild();}});}
$('buildCancel').onclick=()=>{buildCancel();ouvrirBuild();};$('buildRotate').onclick=()=>{if(buildDraft){buildDraft.rot=1-buildDraft.rot;buildStatus();}};
$('buildConfirm').onclick=()=>{if(!buildDraft)return;const ok=buildIndex<0?Build.place(S,buildDraft,terrainBuild):Build.move(S,buildIndex,buildDraft,terrainBuild);if(ok){buildCancel();majHud();sauver();EV('bonne',{x:innerWidth/2,y:innerHeight/2,points:0});toast('Aménagement enregistré');}else buildStatus();};
function ouvrirMenu() {
  const e = etoilesJournee();
  let h = `<h2>Ta fèrm</h2><p class="sous">${S.mode === 'trankil' ? 'Mi vé zoué trankil' : 'Mi rode problèm'} · niveau ${S.niv}</p>
  <div class="carte-j"><b>Ta journée : ${S.session.livrees} commande${S.session.livrees > 1 ? 's' : ''} livrée${S.session.livrees > 1 ? 's' : ''}</b><div class="etoiles">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div><small>Livre ${SEUILS[0]}, ${SEUILS[1]} et ${SEUILS[2]} commandes pour gagner 1, 2 et 3 étoiles, puis termine ta journée pour recevoir des letchis précieux.</small></div>
  <div class="rangee"><button class="bouton or" id="finJ">Terminer ma journée</button></div>
  <section class="premium-section" aria-labelledby="premium-ferme"><h3 id="premium-ferme">Cultiver et aménager</h3><div class="premium-grid">
  <button class="bouton vert" id="btnLiving">Vue d’ensemble de la ferme</button>
  <button class="bouton" id="btnBuild">Aménager ma ferme</button>
  <button class="bouton" id="btnSeason">Calendrier et météo péi</button>
  <button class="bouton" id="btnEnvironment">Ma ferme écologique</button></div></section>
  <section class="premium-section" aria-labelledby="premium-decouvrir"><h3 id="premium-decouvrir">Découvrir La Réunion</h3><div class="premium-grid">
  <button class="bouton vert" id="btnEducation">Mon carnet pédagogique</button>
  <button class="bouton" id="btnHeritage">Carnet du patrimoine</button>
  <button class="bouton" id="btnVillage">Carnet du village</button></div></section>
  <section class="premium-section" aria-labelledby="premium-reglages"><h3 id="premium-reglages">Réglages et progression</h3><div class="premium-grid">
  <button class="bouton" id="btnMobile">Qualité graphique</button>
  <button class="bouton" id="bVue3d">${V3 ? 'Vue 3D : passer en 2D' : 'Vue 2D : passer en 3D'}</button>
  <button class="bouton" id="btnPersistence">Mes sauvegardes</button>
  <button class="bouton" id="bSon">${reglages.son ? 'Son activé' : 'Son coupé'}</button><button class="bouton" id="bMenu">Changer de mode</button></div></section>
  ${AM ? AM.menuHtml() : ''}
  <p class="astuce">${choix(ASTUCES)}</p>`;
  panneau(h);
  $('btnPersistence').onclick=ouvrirPersistence; $('btnMobile').onclick=ouvrirMobile; $('btnEnvironment').onclick=ouvrirEnvironment; $('btnEducation').onclick=()=>ouvrirEducation(); $('btnBuild').onclick=ouvrirBuild; $('btnHeritage').onclick=()=>ouvrirHeritage(); $('btnLiving').onclick=ouvrirLiving; $('btnSeason').onclick=()=>SG.ouvrirPrevisions(); $('btnVillage').onclick=()=>carnetVillage(); $('finJ').onclick = finDeJournee; if (AM) AM.menuBind();
  $('bSon').onclick = () => { reglages.son = !reglages.son; try { localStorage.setItem(CLE_REGL, JSON.stringify(reglages)); } catch (x) {} if (fx) try { fx.regler({ sons: reglages.son && !window.FERME_AUTONOME }); } catch (x) {} if (reglages.son) lancerAmbiance(); else coupeAmbiance(); $('bSon').textContent = reglages.son ? 'Son activé' : 'Son coupé'; };
  $('bMenu').onclick = () => { fermerPanneau(); sauver(); montrerMenu(); };
 if ($('bVue3d')) $('bVue3d').onclick = () => { const on = vueBasculer(); $('bVue3d').textContent = on ? 'Vue 3D : passer en 2D' : 'Vue 2D : passer en 3D'; };
}
function ouvrirMobile(){
 const q=Mobile.LEVELS[mobileQuality.level];
 panneau(`<h2>Qualité graphique</h2><p>Profil actuel : ${q.nom} · ${mobileQuality.fps===null?'Mesure en cours':Math.round(mobileQuality.fps)+' images/s (rendu local)'}</p><p>Canvas : ${toile.width} × ${toile.height} pixels. La qualité ne change ni les récoltes ni les sauvegardes.</p>${[['auto','Automatique'],['eco','Économie'],['detail','Détaillé']].map(([k,n])=>`<button class="bouton" data-quality="${k}" aria-pressed="${mobileQuality.mode===k}">${n}</button>`).join('')}<button class="bouton" id="mobileBack">Retour</button>`);
 $('panneau').querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{mobileQuality.setMode(b.dataset.quality);reglages.qualiteMobile=mobileQuality.mode;try{localStorage.setItem(CLE_REGL,JSON.stringify(reglages));}catch(e){}redimensionner();ouvrirMobile();});$('mobileBack').onclick=ouvrirMenu;
}
function ouvrirEnvironment(){
 const b=Env.bilan(S,now(),parcPos);
 panneau(`<h2>Ma ferme écologique</h2><p class="sous">Observe les sols, l’eau et les pollinisateurs sans objectif obligatoire.</p><div class="carte-j"><b>Sol vivant</b><p>Fertilité moyenne : ${b.fert}/100 · ${b.paillis} parcelles paillées</p><progress max="100" value="${b.fert}" aria-label="Fertilité moyenne"></progress><p>Compostages : ${b.compost}</p><small>Le compostage utilise ici du foin et du fumier ; la décomposition réelle prend du temps.</small></div><div class="carte-j"><b>Eau</b><p>${b.humides}/${b.actives} cultures sur sol humide</p><button class="bouton" id="envWater">Gestion de l’eau</button></div><div class="carte-j"><b>Pollinisateurs</b><p>${b.jardins} jardinières · ${b.couvertes} cultures bénéficiant du bonus · ${b.pollinisations} récoltes bonifiées</p><small>Dans cette simulation, les jardinières favorisent les fraises, letchis, giraumons et chouchous à proximité. La vanille conserve sa pollinisation manuelle.</small><button class="bouton" id="envBuild">Aménager</button></div><div class="carte-j"><b>De la rivière au lagon</b><p>Limiter le ruissellement et garder les déchets hors des cours d’eau aide à protéger les milieux aquatiques.</p></div><button class="bouton" id="envBack">Retour</button>`);
 $('envWater').onclick=()=>SG.ouvrirEau(); $('envBuild').onclick=ouvrirBuild; $('envBack').onclick=ouvrirMenu;
}
function ouvrirEducation(id=null){
  const r=Education.carnet(S), b=Education.bilan(S);
  if(id===null){
    panneau(`<h2>Mon carnet pédagogique</h2><p class="sous">Découvre à ton rythme · aucun chronomètre ni pénalité.</p><div class="carte-j"><b>${b.acquis}/${b.total} missions découvertes</b><p>${Object.entries(b.domaines).map(([k,v])=>`${k} : ${v.acquis}/${v.total}`).join(' · ')}</p>${b.acquis===b.total?'<p role="status">Badge Découvreur péi obtenu !</p>':''}</div>${Object.entries(Education.MISSIONS).map(([k,m])=>`<div class="carte-j"><small>${m.domaine}</small><p>${m.titre}</p><button class="bouton" data-edu="${k}">${r[k]?'Relire':'Découvrir'}</button></div>`).join('')}<div class="carte-j"><b>Patrimoine : ${b.patrimoine}/${b.patrimoineTotal}</b><p>Ateliers : ${b.ateliers}/${b.ateliersTotal}</p><button class="bouton" id="eduPat">Carnet du patrimoine</button></div><button class="bouton" id="eduBack">Retour</button>`);
    $('eduBack').onclick=ouvrirMenu; $('eduPat').onclick=()=>ouvrirHeritage(); $('panneau').querySelectorAll('[data-edu]').forEach(e=>e.onclick=()=>ouvrirEducation(e.dataset.edu));return;
  }
  if(!Object.hasOwn(Education.MISSIONS,id))return;
  const m=Education.MISSIONS[id];
  panneau(`<h2>${m.titre}</h2><p class="sous">${m.domaine}</p><p>${m.texte}</p><h3>${m.question}</h3>${r[id]?`<p role="status">Découverte enregistrée : ${m.explication}</p>`:m.choix.map((c,i)=>`<button class="bouton" data-edu-answer="${i}">${c}</button>`).join('')+'<p id="eduFeedback" role="status" aria-live="polite"></p>'}<button class="bouton" id="eduBack">Retour au carnet</button>`);
  $('eduBack').onclick=()=>ouvrirEducation(); $('panneau').querySelectorAll('[data-edu-answer]').forEach(e=>e.onclick=()=>{if(Education.repondre(S,id,Number(e.dataset.eduAnswer))){sauver();ouvrirEducation(id);EV('bonne',{x:innerWidth/2,y:innerHeight/2,points:0});}else $('eduFeedback').textContent='Relis la situation et essaie une autre réponse.';});
}
function ouvrirHeritage(id=null, habitant=null) {
  const retour=()=>habitant===null?ouvrirMenu():carnetVillage(habitant);
  const b=Heritage.bilan(S), r=Heritage.carnet(S);
  if(id===null){const jour=Heritage.memoireDuJour(now());panneau(`<h2>Carnet du patrimoine</h2><p class="sous">${b.acquis}/${b.total} découvertes · sans délai</p>${jour?'<p>Le 20 décembre : une journée de mémoire et de liberté.</p>':''}${Object.entries(Heritage.FICHES).map(([k,f])=>`<div class="carte-j"><b>${f.categorie}</b><p>${f.titre}</p><button class="bouton" data-heritage="${k}">${r[k]?'Relire':'Découvrir'}</button></div>`).join('')}<button class="bouton" id="heritageBack">Retour</button>`);$('heritageBack').onclick=retour;$('panneau').querySelectorAll('[data-heritage]').forEach(el=>el.onclick=()=>ouvrirHeritage(el.dataset.heritage,habitant));return;}
  if(!Object.hasOwn(Heritage.FICHES,id))return;
  const f=Heritage.FICHES[id];panneau(`<h2>${f.titre}</h2><p class="sous">${f.categorie}</p><p>${f.texte}</p><p><small>Source : ${f.source}</small></p>${r[id]?'<p>Découverte enregistrée.</p>':`<h3>${f.question}</h3>${f.choix.map((c,i)=>`<button class="bouton" data-hrep="${i}">${c}</button>`).join(' ')}<p id="heritageFeedback" role="status" aria-live="polite"></p>`}<button class="bouton" id="heritageBack">Retour au carnet</button>`);
  $('heritageBack').onclick=()=>ouvrirHeritage(null,habitant);$('panneau').querySelectorAll('[data-hrep]').forEach(el=>el.onclick=()=>{if(Heritage.repondre(S,id,Number(el.dataset.hrep))){sauver();ouvrirHeritage(id,habitant);}else $('heritageFeedback').textContent='Relis la fiche et essaie à ton rythme.';});
}
function ouvrirLiving() {
  const b=Living.bilan(S,now()), actions=Living.priorites(b,cap());
  const labels={commandes:'Voir les commandes prêtes',stock:'Gérer le grenier',collecte:'Localiser une production prête',eau:'Remplir les seaux',atelier:'Ouvrir un atelier utile',culture:'Localiser une parcelle libre'};
  const besoins=Object.entries(b.besoin).slice(0,8).map(([id,q])=>`<li>${ITEMS[id].nom} : ${q}</li>`).join('');
  panneau(`<h2>Ma ferme vivante</h2><p class="sous">Un aperçu de tes activités, sans obligation ni chronomètre.</p>
  <div class="carte-j"><b>Terre et eau</b><p>${b.cultivees} cultures · ${b.mures} mûres · ${b.libres} parcelles libres</p><p>${METEOS[b.meteo]?.nom||"Météo variable"} · Fertilité moyenne : ${b.fertilite}/100 · ${b.humides} cultures humides · ${b.eau} seaux</p></div>
  <div class="carte-j"><b>Productions</b><p>${b.animauxPrets} enclos prêts · ${b.ateliersPrets} produits artisanaux · ${b.sourcesPretes} sources prêtes</p><p>Grenier : ${b.stock}/${cap()}</p></div>
  <div class="carte-j"><b>Village et patrimoine</b><p>${b.rencontres}/${VILLAGEOIS.length} habitants rencontrés · ${b.decouvertes}/7 parcours terminés</p><p>${b.commandesPretes} commandes livrables · ${b.recettesBrutes} pièces de recettes commerciales</p>${besoins?`<details><summary>Produits manquants (par commande)</summary><ul>${besoins}</ul></details>`:''}</div>
  <h3>À ton rythme</h3>${actions.map(k=>`<button class="bouton" data-living="${k}">${labels[k]}</button>`).join(' ')||'<p>Explore la ferme à ton rythme.</p>'}<p><button class="bouton" id="livingRefresh">Actualiser</button> <button class="bouton" id="livingBack">Retour</button></p>`);
  $('livingRefresh').onclick=ouvrirLiving; $('livingBack').onclick=ouvrirMenu;
  $('panneau').querySelectorAll('[data-living]').forEach(el=>el.onclick=()=>{
    const k=el.dataset.living; if(k==='stock')return ouvrirStock(); if(k==='eau')return SG.ouvrirEau();
    if(k==='atelier'){const r=Living.bilan(S,now()).recettes[0];if(r)return ouvrirAtelier(r.id);return ouvrirLiving();}
    fermerPanneau(); if(k==='collecte')allerPret();
    if(k==='commandes'){const e=$('commandes');if(e){e.classList.add('ux-ouvert');$('uxCommandes').setAttribute('aria-expanded','true');e.scrollIntoView({block:'nearest'});}toast('Touche une commande dont tous les produits sont disponibles.');}
    if(k==='culture'){const i=S.parcelles.findIndex((p,i)=>i<nbParcelles(S.niv)&&!p.c);if(i>=0){const p=parcPos(i);allerA(p.x,p.y,Math.max(E,EF*.85));}}
  });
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
let retourFocusPanneau = null;
function panneau(html) { if ($('panneau').classList.contains('cache')) retourFocusPanneau = document.activeElement; const p = $('panneau'); p.innerHTML = `<button class="fermer" id="fermer" aria-label="Fermer">✕</button>` + html; p.classList.remove('cache'); $('voile').classList.remove('cache'); p.dataset.id = ''; clearInterval(tuyaux.panneau); $('fermer').onclick = fermerPanneau; p.scrollTop = 0; p.focus({preventScroll:true}); }
function fermerPanneau() { const ouvert = !$('panneau').classList.contains('cache'); $('panneau').classList.add('cache'); $('voile').classList.add('cache'); $('panneau').dataset.id = ''; clearInterval(tuyaux.panneau); if (ouvert && retourFocusPanneau?.isConnected) retourFocusPanneau.focus({preventScroll:true}); retourFocusPanneau=null; }
$('voile').onclick = fermerPanneau;
document.addEventListener('keydown', e => { const p=$('panneau'); if(p.classList.contains('cache')) return; if(e.key==='Escape'){e.preventDefault();fermerPanneau();} else if(e.key==='Tab'){const a=[...p.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]')].filter(el=>el.getClientRects().length); if(!a.length){e.preventDefault();p.focus();return;} if(!a.includes(document.activeElement)||(e.shiftKey&&document.activeElement===a[0])||(!e.shiftKey&&document.activeElement===a.at(-1))){e.preventDefault();(e.shiftKey?a.at(-1):a[0]).focus();}} });
let panneauTouche = false; // on ne reconstruit pas le panneau d'un atelier pendant qu'un doigt est posé dessus
$('panneau').addEventListener('pointerdown', () => { panneauTouche = true; });
addEventListener('pointerup', () => setTimeout(() => { panneauTouche = false; }, 250)); addEventListener('pointercancel', () => { panneauTouche = false; });

// ------------------------------------------------------------- tutoriel
// Le guide : un seul objectif à la fois, calculé d'après ce que le joueur a vraiment fait (jamais périmé).
function guide() {
  if (!S) return null;
  const E = [
    [S.stats.recoltes >= 1, 'Récolte le maïs doré : glisse ton doigt dessus.'],
    [S.parcelles.slice(0, 4).filter(p => p.c).length >= 4, 'Sème : glisse une graine du bas vers une parcelle vide.'],
    [S.stats.livrees >= 1, 'Touche « Commandes » à gauche, puis livre une commande.'],
    [S.tuto >= 4, 'Nourris les poules : touche le poulailler, puis ramasse les œufs.'],
    [S.session.livrees >= 3, `Livre 3 commandes pour ta première étoile (${S.session.livrees}/3).`],
    [S.niv >= 3, 'Gagne de l’expérience pour monter de niveau : de nouvelles cultures s’ouvrent.'],
  ];
  const i = E.findIndex(q => !q[0]);
  const libre = (i < 0 || i === E.length - 1) && window.FermeSimple && window.FermeSimple.butTxt ? window.FermeSimple.butTxt() : '';
  if (libre) return { n: E.length, total: E.length, txt: libre };
  return i < 0 ? { n: E.length, total: E.length, txt: 'Continue : livre, soigne tes animaux et regarde le village vivre.' } : { n: i + 1, total: E.length, txt: E[i][1] };
}
const AIDE = `<h2>Comment jouer</h2>
<div class="carte-j"><b>1. Cultiver</b><br>Glisse une graine (en bas) sur une parcelle vide. Quand la plante est dorée, glisse ton doigt dessus pour la récolter.</div>
<div class="carte-j"><b>2. Livrer</b><br>Les villageois passent commande (bouton « Commandes »). Touche une commande quand tu as tout : tu gagnes des pièces et de l’expérience.</div>
<div class="carte-j"><b>3. Soigner</b><br>Poules, vaches et autres animaux ont faim : touche leur enclos pour les nourrir, puis récupère les produits.</div>
<div class="carte-j"><b>4. Transformer</b><br>Les ateliers (moulin, usine sucrière, rhumerie…) transforment tes récoltes. La charrette et la brouette apportent la canne à l’usine.</div>
<div class="carte-j"><b>5. Le village vit seul</b><br>Les villageois travaillent, dorment et font la fête. Tu n’interviens que si une alerte ⚠ bloque le village.</div>
<p class="sous">Le menu ☰ contient tout le reste. L’objectif en bas te dit toujours quoi faire ensuite.</p>`;
let guideTxt = '';
function majTuto() {
  const c = $('coach'), g = guide(); if (!S || !g) { c.classList.add('cache'); return; }
  const t = g.n >= g.total && (g.txt.startsWith('Continue') || window.FERME_SIMPLE) ? '🎯 ' + g.txt : `🎯 Étape ${g.n}/${g.total} · ${g.txt}`;
  if (t !== guideTxt) { guideTxt = t; c.querySelector('span').textContent = t; }
  $('coachOk').textContent = 'Aide'; c.classList.remove('cache');
}
function etapeTuto(n) { if (!S || S.tuto >= n) return; S.tuto = n; majTuto(); }
$('coachOk').onclick = () => { panneau(AIDE); };
setInterval(() => { if (S && phase === 'jeu') majTuto(); }, 1000);

// ------------------------------------------------------------- HUD
function majHud() {
  if (!S) return; const need = xpPourNiveau(S.niv);
  $('niv').textContent = S.niv; $('xpFill').style.width = (S.niv >= NIV_MAX ? 100 : Math.round(S.xp / need * 100)) + '%'; $('xpTxt').textContent = S.niv >= NIV_MAX ? 'Niveau max' : S.xp + ' / ' + need;
  majPuces(); $('nbPieces').textContent = S.coins; $('nbStock').textContent = total() + '/' + cap(); $('pastGrenier').classList.toggle('plein', total() >= cap() * 0.92);
}
function majGraines() {
  if (!S) return; let h = ''; PH.preparer(ORDRE_CULTURES.filter(id => CULTURES[id].niv <= S.niv + 1)); if (S.niv) { ARP.preparer(); HAB.preparer(); MAINS.preparer(); } BP.preparer(ORDRE_ENCLOS.filter(id => ENCLOS[id].niv <= S.niv + 1).map(id => ENCLOS[id].bete)); BP.preparerKaz();
  for (const id of ORDRE_CULTURES) {
    const c = CULTURES[id], ok = c.niv <= S.niv;
    h += `<${ok ? 'button' : 'div'} class="graine ${graine === id ? 'actif' : ''} ${ok ? '' : 'verrou'}" data-g="${id}" aria-label="${ITEMS[id].nom}" ${ok ? `aria-pressed="${graine === id}"` : 'aria-disabled="true"'}><img src="${D.icone(id, 46)}" alt="" draggable="false"><span class="nom-graine">${ITEMS[id].nom}</span><small>${ok ? c.graine + ' <span class="pi"></span>' : 'Niv ' + c.niv}</small>${ok && avoir(id) ? `<em>${avoir(id)}</em>` : ''}</${ok ? 'button' : 'div'}>`;
  }
  const scrollGraines = $('graines').scrollLeft;
  $('graines').innerHTML = h; $('graines').scrollLeft = scrollGraines;
  $('graines').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const id = b.dataset.g; if (CULTURES[id].niv > S.niv) { toast(`${ITEMS[id].nom} : niveau ${CULTURES[id].niv}`); return; } graine = id; son('tink', 0.4, 1.2); majGraines(); });
}

/* Glisser-déposer d'une graine de la barre vers une parcelle */
let glisse = null, supprimeClic = false, cibleGlisse = -1;
(function () {
  const bar = $('graines'), fant = document.createElement('div'); fant.id = 'fantomeGraine'; document.body.appendChild(fant);
  const fin = () => { fant.style.display = 'none'; document.body.classList.remove('glisse'); glisse = null; };
  bar.addEventListener('dragstart', ev => ev.preventDefault());
  bar.addEventListener('pointerdown', ev => {
    const b = ev.target.closest('[data-g]'); if (!b || phase !== 'jeu' || buildDraft) return;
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
    const p = monde(ev), i = parcelleSous(p.x, p.y);
    glisse.cible = i >= 0 && i < nbParcelles(S.niv) ? i : -1; cibleGlisse = glisse.cible;
  });
  const lacher = ev => {
    if (!glisse || ev.pointerId !== glisse.pid) return;
    if (glisse.actif) {
      supprimeClic = true; setTimeout(() => { supprimeClic = false; }, 120);
      const p = monde(ev), i = parcelleSous(p.x, p.y);
      if (!buildDraft && phase === 'jeu' && ev.type === 'pointerup' && i >= 0 && i < nbParcelles(S.niv)) { deleguerParcelle(i, false); }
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
  premiumFX.meteo(nom);
  if (etat === 'orage') { jouer('tonnerre', 0.4); FIZ.eclair(); } else if (etat === 'vent') jouer('vent', 0.3); else if (etat === 'soleil') jouer('oiseau', 0.2);
}
function tickMeteo(dt) {
  if (S.cyc) { if (S.meteo.fin < now() + 5000) S.meteo.fin = now() + 5000; }
  else if (now() >= S.meteo.fin) {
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
    const d = ENCLOS[id], e = S.enclos[id];
    if (d.niv > S.niv || e.bati === false) continue;
    for (const a of betes[id] || []) Animal.avancer(a, BAT[id].zone, d.bete, dt, Math.random, S.meteo.etat === 'orage');
  }
}
const passants = [];
function initPassants() { passants.length = 0; VILLAGEOIS.forEach((look,id)=>{const abri=KAZ_X[KAZ_DE[id%KAZ_DE.length]], autre=Math.min(MW-80,abri+160+id%3*70);passants.push({id,look,x:abri,y:KAZ_Y+44+id%3*6,y0:KAZ_Y+40+id%3*6,abri,autre,destination:autre,dir:1,v:26+id%5*4,ph:0,pause:0});}); }
const OUV = creerOuvriers({ passants: () => passants, flotte, son, toast, debut: (e, p) => { const ec = ecran(e.x, e.y, 8); FX('poussiere', { x: ec.x, y: ec.y, intensite: 0.3 }); son('tink', 0.12, 0.9, 300, 420); }, actif: () => reglages.ouvriers !== false && phase === 'jeu' && !!S });
const PLACE = creerPlacement();
const lampeSurObjet = (x, y) => { for (const r of empreintes()) { if (r.k === 'champ') continue; if (r.ell) { if (((x - r.cx) / (r.rx + 16)) ** 2 + ((y - 34 - r.cy) / (r.ry + 45)) ** 2 < 1) return r.id; continue; } if (x > r.x0 - 16 && x < r.x1 + 16 && y > r.y0 - 6 && y < r.y1 + 75) return r.id; } return null; };
const lampeOK = (x, y) => { if (x < 40 || x > MW - 40 || y < 60 || y > MH - 60 || dansMer(x, y) || prochMer(x, y) || lampeSurObjet(x, y)) return false; for (const f of CHAMPS_VIVRIERS) if (x > f.x0 - 20 && x < f.x1 + 20 && y > f.y0 - 30 && y < f.y1 + 20) return false; for (const f of CHAMPS_CANNE) if (x > f.x0 - 20 && x < f.x1 + 20 && y > f.y0 - 60 && y < f.y1 + 20) return false; for (const z of PARC_ZONES) if (x > z.x0 - 70 && x < z.x0 + 3 * PARC.dx + 70 && y > z.y0 - 50 && y < z.y0 + 2 * PARC.dy + 40) return false; for (const id in BAT) { const b = BAT[id]; if (Math.abs(x - b.x) < b.w / 2 + 18 && y > b.y - b.h - 10 && y < b.y + 24) return false; } return true; };
const VIE = creerVie({ sol, bill, loc, lampeOK, S: () => S, passants: () => passants, BAT, betes: () => betes, nbParcelles: () => nbParcelles(S.niv), parcPos, posArbre: i => SG.posArbre(i), place, ajouter, gagner: (n, de) => gagnerPieces(n, de), xp: n => gagnerXP(n), ecran, flotte, toast, FX, son, centrer: (x, y) => centrerSur(x, y), orage: () => !!(S && S.meteo && S.meteo.etat === 'orage'), meteo: () => (S && S.meteo && S.meteo.etat) || 'soleil', cyc: () => !!(S && S.cyc), dansMer });
let tLiv=0;
function tickPassants(dt) { PLACE.maj(dt); brancherKw(dt); if (S && phase === 'jeu') VIV.maj(dt); if (S && phase === 'jeu') FIZ.maj(dt); maitreOeuvre(dt); if (S && phase === 'jeu' && reglages.maitre && VIE.livrerUrgent && (tLiv += dt) > 25) { tLiv = 0; const n = VIE.livrerUrgent(); if (n) toast(`🤝 Le Maître d’œuvre a livré ${n} urgence(s) (faim ou kaz en danger).`, 2600); } if (S && phase === 'jeu') VIE.maj(dt); for(const p of passants) { if (OUV.tick(dt, p)) continue; if (S && phase === 'jeu' && VIE.tick(dt, p)) continue; Village.avancer(p,dt,MW,S.meteo.etat==='orage'); } OUV.majPastille(dt); }

// ------------------------------------------------------------- tick général
let derniereSauv = 0, ancienNiv = 0;
function tick(dt) {
  if (!S || phase !== 'jeu') return;
  SG.tickMeteo(dt); tickEvenement(); SG.tick(dt); tickBetes(dt); tickPassants(dt); tickPepites(dt);
  for (const id of ORDRE_SOURCES) { const so = S.sources[id]; if (so.sec > 0) so.sec -= dt * 1.4; } for (const d of DECOR) if (d.sec > 0) d.sec -= dt * 1.5;
  for (const id of ORDRE_ENCLOS) { const e = S.enclos[id], d = ENCLOS[id]; if (e.etat === 'mange' && now() >= e.t0 + d.temps * 1000) { e.etat = 'pret'; if (d.niv <= S.niv) { const b = BAT[id], ec = ecran(b.x, b.y, b.h); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.3 }); } } }
  for (const id of ORDRE_ATELIERS) { const nb = S.ateliers[id].pret.length; majAtelier(id); if (S.ateliers[id].pret.length > nb) { const b = BAT[id], ec = ecran(b.x, b.y, 100); FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.35 }); son('tink', 0.35, 1.3); } }
  majMarche(); if (S.niv !== ancienNiv) { ancienNiv = S.niv; initBetes(); } remplirCommandes();
  if (now() - derniereSauv > 5000) { derniereSauv = now(); sauver(); }
}

// ------------------------------------------------------------- rendu
const toile = $('toile'), ctx = toile.getContext('2d');
const fond = document.createElement('canvas'), FS = PETIT ? 0.5 : 0.65;   // le fond de la carte entière est dessiné une fois, à 75 % de sa taille
let fondFait = false, W = 0, H = 0, DPR = 1, E = 1, ox = 0, oy = 0, T = 0, EF = 1, EMIN = 0.3, EMAX = 3, zr = 1, camOK = false, anim = null, foyer = null;
const vue = { x0: 0, x1: 0, y0: 0, y1: 0 };
const zoneVue = () => { const jeu = phase === 'jeu', portrait = W <= 760 && H > W; return { pw: jeu && !portrait ? $('commandes').offsetWidth + 6 : 0, bh: jeu ? $('barre').offsetHeight : 0, topH: jeu ? (portrait ? 180 : H < 520 ? 56 : 70) : 0, rm: jeu && !portrait ? ($('outils').offsetWidth || 150) + 16 : 0 }; };
$('uxCommandes').onclick = () => { const ouvert = $('commandes').classList.toggle('ux-ouvert'); $('uxCommandes').setAttribute('aria-expanded', String(ouvert)); };
function calibrer() {
  const { pw, bh, topH, rm } = zoneVue();
  if (ISO) {   // la ferme d'origine (1090 x 665) tient dans l'écran ; EMIN : toute l'île visible
    EF = Math.max(0.2, Math.min((W - pw - rm) / (KI * (1090 + 665)), (H - bh - topH) / (KI * 0.5 * (1090 + 665))));
    const lw = KI * (MW + MH - HOR), lh = KI * 0.5 * (MW + MH - HOR); EMIN = Math.min((W - pw) / lw, (H - bh - topH) / lh); EMAX = Math.max(EF * 2.4, EMIN * 1.5);
  } else {
    EF = Math.max(0.2, Math.min((H - bh - topH) / 665, (W - pw - rm) / 1090));            // la ferme d'origine remplit l'écran
    EMIN = Math.max((W - pw) / MW, (H - bh - topH) / (MH - 100)); EMAX = Math.max(EF * 2.4, EMIN * 1.5);
  }
}
function bornerCam(c) {
  if (ISO) {   // limites : le losange du sol (x de 0 à MW, y de HOR à MH)
    const { pw, bh, topH } = zoneVue(), E1 = borne(c.E, EMIN, EMAX), vw = W - pw, vh = H - bh - topH;
    const gx = KI * E1 * MH, dx = KI * E1 * (MW - HOR), gy = KI * 0.5 * E1 * HOR, dy = KI * 0.5 * E1 * (MW + MH), lw = gx + dx, lh = dy - gy;
    return { E: E1, ox: lw <= vw ? pw + (vw - lw) / 2 + gx : borne(c.ox, W - dx, pw + gx), oy: lh <= vh ? topH + (vh - lh) / 2 - gy : borne(c.oy, H - bh - dy, topH - gy) };
  }
  const { pw, bh, topH } = zoneVue(), E1 = borne(c.E, EMIN, EMAX), top = 100, lw = MW * E1, vw = W - pw, lh = (MH - top) * E1, vh = H - bh - topH;
  return { E: E1, ox: lw <= vw ? pw + (vw - lw) / 2 : borne(c.ox, W - lw, pw), oy: lh <= vh ? topH + (vh - lh) / 2 - top * E1 : borne(c.oy, H - bh - MH * E1, topH - top * E1) };
}
function poserCam(c) { const b = bornerCam(c); E = b.E; ox = b.ox; oy = b.oy; zr = E / EF; }
function camFerme() {
  const { pw, bh, topH, rm } = zoneVue();
  if (ISO) { const cx = pw + (W - pw - rm) / 2, cy = topH + (H - bh - topH) / 2, wx = 1495, wy = 467; return { E: EF, ox: cx - EF * KI * (wx - wy), oy: cy - EF * KI * 0.5 * (wx + wy) }; }
  return { E: EF, ox: pw + ((W - pw - rm) - 1090 * EF) / 2 - 950 * EF, oy: topH - 135 * EF };
}
// camera posée pour que le point du sol (wx, wy) soit sous le point d'écran (sx, sy), à l'échelle e1
const camSur = (wx, wy, sx, sy, e1) => ISO ? { E: e1, ox: sx - e1 * KI * (wx - wy), oy: sy - e1 * KI * 0.5 * (wx + wy) } : { E: e1, ox: sx - wx * e1, oy: sy - wy * e1 };
const centreVue = () => { const { pw, bh, topH, rm } = zoneVue(); return { x: pw + (W - pw - rm) / 2, y: topH + (H - bh - topH) / 2 }; };
function allerA(wx, wy, e1 = E) { const c = centreVue(); e1 = borne(e1, EMIN, EMAX); anim = bornerCam(camSur(wx, wy, c.x, c.y, e1)); }
function centrerSur(wx, wy) { const c = centreVue(); poserCam(camSur(wx, wy, c.x, c.y, E)); }
function zoomer(k) { const c = centreVue(), w = sousEcran(c.x, c.y), e1 = borne((anim ? anim.E : E) * k, EMIN, EMAX); anim = bornerCam(camSur(w.x, w.y, c.x, c.y, e1)); }
function animerCam(dt) {
  if (!anim) return; if (mouvementReduit.matches || reglages.calme) { poserCam(anim); anim=null; return; } const k = 1 - Math.pow(0.0006, dt); E += (anim.E - E) * k; ox += (anim.ox - ox) * k; oy += (anim.oy - oy) * k; zr = E / EF;
  if (Math.abs(anim.ox - ox) < 0.4 && Math.abs(anim.oy - oy) < 0.4 && Math.abs(anim.E - E) < 0.002) { E = anim.E; ox = anim.ox; oy = anim.oy; anim = null; }
}
function redimensionner() {
  const avant = camOK ? sousEcran(centreVue().x, centreVue().y) : null;
  W = innerWidth; H = innerHeight; DPR = Mobile.resolution(W,H,window.devicePixelRatio,niveauQ());
  const pw=Math.max(1,Math.floor(W*DPR)), ph=Math.max(1,Math.floor(H*DPR)); if(toile.width!==pw)toile.width=pw; if(toile.height!==ph)toile.height=ph; toile.style.width = W + 'px'; toile.style.height = H + 'px';
  calibrer();
  if (!camOK || !avant) { poserCam(camFerme()); camOK = true; }
  else { const c = centreVue(), e1 = EF * zr; poserCam(camSur(avant.x, avant.y, c.x, c.y, e1)); }
  if (!fondFait) { fondFait = true; dessinerFond(); }
  $('tourne').classList.add('cache');
  if (fx && fx.redimensionner) try { fx.redimensionner(); } catch (x) {}
}
// vue 3D (lot 1) : couche three.js sous le dessin 2D, même caméra ; ?vue=2d la coupe
let V3 = null, V3off = null;
const vueVoulue = () => { const p = new URLSearchParams(location.search).get('vue'); if (p) return p; try { return localStorage.getItem('kw_ferme_vue') || '3d'; } catch (e) { return '3d'; } };
function vueDemarrer() { if (V3off) { V3 = V3off; V3.canvas.style.display = ''; document.body.classList.add('vue3d'); return; } import('./vue3d.js').then(m => { V3 = m.creer({ parent: $('scene'), avant: toile, MW, MH, fond, decor: DECOR, arbres: !ARP.actif, iso: ISO, HOR }); window.__V3 = V3; V3.taille(W, H, DPR); document.body.classList.add('vue3d'); window.__kaz3d = i => !!(V3 && V3.kazPret(i)); { const kz = new URLSearchParams(location.search).get('kaz'); if (kz !== '2d' && kz !== '3d') { const TYPES_KAZ = ['bois', 'lambrequins', 'pavillon', 'tapenac', 'tomi', 'villa', 'pignon']; V3.chargerKazBlender(new URL('modeles/blender/', import.meta.url).href, KAZ_X.map((_, i) => TYPES_KAZ[i % TYPES_KAZ.length]), KAZ_X.map((x, i) => ({ x, y: KAZ_Y + 6, W: D.KAZ_STYLES[i % D.KAZ_STYLES.length].W * 1.15 })), KAZ_X.map((_, i) => D.KAZ_STYLES[i % D.KAZ_STYLES.length])).then(m => console.info('kaz-blender', JSON.stringify(m))).catch(e => console.warn('Kaz Blender indisponibles, dessin 2D gardé', e)); } } if (new URLSearchParams(location.search).get('kaz') === '3d') V3.chargerKaz(new URL('modeles/Kaz-Creole-Photorealistic-V3.glb', import.meta.url).href, KAZ_X.map((x, i) => ({ x, y: KAZ_Y + 6, W: D.KAZ_STYLES[i % D.KAZ_STYLES.length].W * 1.15 }))).then(m => console.info('kaz3d', JSON.stringify(m))).catch(e => console.warn('Kaz 3D indisponible, dessin 2D gardé', e)); }).catch(e => { console.warn('Vue 3D indisponible, vue 2D gardée', e); V3 = null; }); }
function vueBasculer() { const on = !V3; try { localStorage.setItem('kw_ferme_vue', on ? '3d' : '2d'); } catch (e) {} if (on) vueDemarrer(); else { V3off = V3; V3.canvas.style.display = 'none'; V3 = null; document.body.classList.remove('vue3d'); } return on; }
if (ISO) $('scene').style.background = 'linear-gradient(#bddcc4, #7fae78 60%)';
if (vueVoulue() !== '2d') vueDemarrer();
function recadrerFerme() { camOK = false; anim = null; redimensionner(); }
let tourneVu = false;
$('tourneOk').onclick = () => { tourneVu = true; $('tourne').classList.add('cache'); };

function dessinerFond() {
  fond.width = Math.round(MW * FS); fond.height = Math.round(MH * FS);
  const c = fond.getContext('2d'); c.setTransform(FS, 0, 0, FS, 0, 0);
  let g = c.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, '#91c4d2'); g.addColorStop(1, '#e5eee2'); c.fillStyle = g; c.fillRect(0, 0, MW, HOR + 2);
  c.save(); c.scale(MW / 2 / 1280, 1); D.dessinerMontagnes(c, 1280, HOR); c.restore();
  c.save(); c.translate(MW, 0); c.scale(-MW / 2 / 1280, 1); D.dessinerMontagnes(c, 1280, HOR); c.restore();
  g = c.createLinearGradient(0, HOR, 0, MH); g.addColorStop(0, '#a8c77a'); g.addColorStop(0.45, '#8eaf65'); g.addColorStop(1, '#688b50'); c.fillStyle = g; c.fillRect(0, HOR, MW, MH - HOR);
  // grandes plaques d'herbe plus claires ou plus foncées
  for (let i = 0; i < 130; i++) { const x = D.bruit(i * 1.9 + 5) * MW, y = HOR + 60 + D.bruit(i * 3.3) * (MH - HOR - 80), r = 90 + D.bruit(i * 7.1) * 160; c.fillStyle = i % 2 ? 'rgba(230,250,150,.16)' : 'rgba(40,110,40,.12)'; c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.fill(); }
  // Grain pictural déterministe, mis en cache avec le fond.
  for(let i=0;i<5200;i++){const x=D.bruit(i*2.7+12)*MW,y=HOR+D.bruit(i*6.1+4)*(MH-HOR); c.fillStyle=i%2?'rgba(245,238,193,.13)':'rgba(48,76,45,.11)'; c.fillRect(x,y,2+D.bruit(i+1)*4,1+D.bruit(i+2)*2);}
  // le verger : herbe plus riche
  c.fillStyle = 'rgba(60,140,50,.22)'; c.beginPath(); c.roundRect(40, 470, 840, 380, 120); c.fill();
  // touffes d'herbe et fleurs
  for (let i = 0; i < 2600; i++) { const x = D.bruit(i * 3.1) * MW, y = HOR + 14 + D.bruit(i * 7.7 + 1) * (MH - HOR - 14); c.strokeStyle = i % 3 ? 'rgba(60,120,30,.35)' : 'rgba(210,240,140,.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 4, y - 7); c.moveTo(x, y); c.lineTo(x, y - 9); c.moveTo(x + 3, y); c.lineTo(x + 4, y - 7); c.stroke(); }
  for (let i = 0; i < 450; i++) { const x = D.bruit(i * 5.3 + 9) * MW, y = HOR + 30 + D.bruit(i * 2.9 + 4) * (MH - HOR - 30); c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fillStyle = ['#fff', '#ffe27a', '#ff9ab0', '#c8a0ff'][i % 4]; c.fill(); }
  // herbe peinte : bandes de lumière, touffes à plusieurs lames, trèfles, marguerites
  c.save(); c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 26; i++) { const y = HOR + 40 + i * ((MH - HOR - 60) / 26), a = i % 2 ? 'rgba(255,255,190,.045)' : 'rgba(30,70,30,.04)'; c.fillStyle = a; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(MW * 0.3, y + 26 * ((i % 3) - 1), MW * 0.6, y - 18); c.quadraticCurveTo(MW * 0.85, y + 22, MW, y + 4); c.lineTo(MW, y + 52); c.lineTo(0, y + 52); c.closePath(); c.fill(); }
  const verts = ['#4f8a3c', '#6aa84a', '#8cc45c', '#a6d870'];
  for (let i = 0; i < 1500; i++) {
    const x = D.bruit(i * 4.3 + 31) * MW, y = HOR + 26 + D.bruit(i * 6.9 + 17) * (MH - HOR - 30), h = 9 + D.bruit(i * 1.7) * 13, n = 3 + (i % 3);
    c.fillStyle = 'rgba(30,60,26,.16)'; c.beginPath(); c.ellipse(x + 1, y + 1.5, 5 + n, 1.8, 0, 0, 7); c.fill();
    c.lineCap = 'round';
    for (let b = 0; b < n; b++) { const dx = (b - (n - 1) / 2) * 3.2, lean = dx * 0.55 + (D.bruit(i + b * 2.1) - 0.5) * 4; c.beginPath(); c.moveTo(x + dx * 0.4, y); c.quadraticCurveTo(x + dx + lean * 0.4, y - h * 0.6, x + dx + lean, y - h * (0.8 + D.bruit(i + b) * 0.3)); c.strokeStyle = verts[(i + b) % 4]; c.lineWidth = 1.5; c.stroke(); }
  }
  for (let i = 0; i < 260; i++) { const x = D.bruit(i * 8.1 + 3) * MW, y = HOR + 40 + D.bruit(i * 2.3 + 9) * (MH - HOR - 50); c.fillStyle = 'rgba(70,150,64,.5)'; for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3]]) { c.beginPath(); c.arc(x + dx, y + dy, 2.6, 0, 7); c.fill(); } }
  for (let i = 0; i < 160; i++) { const x = D.bruit(i * 5.7 + 71) * MW, y = HOR + 40 + D.bruit(i * 3.1 + 5) * (MH - HOR - 50); for (let p = 0; p < 6; p++) { const a = p * 1.047; c.fillStyle = 'rgba(255,255,248,.92)'; c.beginPath(); c.ellipse(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2.1, 1.1, a, 0, 7); c.fill(); } c.fillStyle = '#f6c83a'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
  c.restore();
  // routes de terre
  const route = (pts, l) => { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [col, w] of [['#ad8966', l + 8], ['#d3b58a', l]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } };
  c.fillStyle = '#d3b58a'; c.beginPath(); c.moveTo(0, 388); c.quadraticCurveTo(700, 380, 1400, 392); c.quadraticCurveTo(2100, 404, MW, 392); c.lineTo(MW, 446); c.quadraticCurveTo(2100, 456, 1400, 444); c.quadraticCurveTo(700, 436, 0, 446); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,80,40,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 446); c.quadraticCurveTo(700, 436, 1400, 444); c.quadraticCurveTo(2100, 456, MW, 446); c.stroke(); c.beginPath(); c.moveTo(0, 388); c.quadraticCurveTo(700, 380, 1400, 392); c.quadraticCurveTo(2100, 404, MW, 392); c.stroke();
  route([[1240, 440], [1240, 930], [1240, 2200]], 42);
  route([[1240, 930], [700, 930], [575, 972]], 32); route([[700, 440], [700, 930]], 30);
  route([[1240, 930], [1800, 930], [2000, 1200], [2100, 1330]], 32);
  route([[1010, 930], [1010, 1250]], 26);
  for (const r of ROUTES_NEUVES) route(r.pts, r.l);                 // centre-bourg, route sinueuse du sud-est, sentiers en lacets
  colline(c, 1700, 2030, 150, 58); colline(c, 1180, 1640, 120, 46); colline(c, 2860, 760, 130, 50);   // collines : relief
  for (const r of ROUTES_NEUVES) if (r.montee) escalier(c, r.pts);
  // routes vivantes : ornières, bande centrale, cailloux, bords herbeux
  const echant = (pts, pas = 12) => { const o = []; for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / pas)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L; for (let i = 0; i < n; i++) o.push({ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n, nx, ny }); } return o; };
  const decor = (pts, l, gr) => {
    const P = echant(pts), tr = (s, w, col, off) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p.x + p.nx * off, p.y + p.ny * off) : c.moveTo(p.x + p.nx * off, p.y + p.ny * off)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    tr(0, l * 0.34, 'rgba(255,238,200,.20)', 0);
    for (const s of [-1, 1]) { tr(0, 6, 'rgba(112,76,42,.30)', s * l * 0.24); tr(0, 1.8, 'rgba(255,240,208,.30)', s * l * 0.24 + s * 3.4); }
    for (const s of [-1, 1]) tr(0, 7, 'rgba(78,104,44,.22)', s * (l / 2 + 3));
    P.forEach((p, i) => {
      const k = gr * 1000 + i;
      if (i % 2 === 0) { const off = (D.bruit(k * 1.3) - 0.5) * l * 0.8; c.fillStyle = D.bruit(k * 2.1) > 0.5 ? 'rgba(150,118,86,.55)' : 'rgba(246,230,200,.65)'; c.beginPath(); c.ellipse(p.x + p.nx * off, p.y + p.ny * off, 1.6 + D.bruit(k) * 2.2, 1.1 + D.bruit(k + 3) * 1.2, 0, 0, 7); c.fill(); }
      if (i % 3 === 0) for (const s of [-1, 1]) {
        const off = s * (l / 2 + 4 + D.bruit(k * 3.7 + s) * 5), bx = p.x + p.nx * off, by = p.y + p.ny * off, h = 7 + D.bruit(k + s) * 9;
        for (let b = -1; b <= 1; b++) { c.beginPath(); c.moveTo(bx + b * 2, by); c.quadraticCurveTo(bx + b * 3, by - h * 0.6, bx + b * 5 + (D.bruit(k + b) - 0.5) * 4, by - h); c.strokeStyle = (b + i) % 2 ? '#5c9a40' : '#86be56'; c.lineWidth = 1.5; c.stroke(); }
        if (D.bruit(k * 9.1 + s) > 0.86) { c.fillStyle = ['#fff6d8', '#ffd84a', '#ffa0b8'][i % 3]; c.beginPath(); c.arc(bx + 5, by - h, 2.4, 0, 7); c.fill(); }
      }
    });
  };
  const gb = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = 1 - t; gb.push([a * a * 0 + 2 * a * t * 700 + t * t * 1400, a * a * 417 + 2 * a * t * 408 + t * t * 418]); }
  for (let i = 1; i <= 40; i++) { const t = i / 40, a = 1 - t; gb.push([a * a * 1400 + 2 * a * t * 2100 + t * t * MW, a * a * 418 + 2 * a * t * 430 + t * t * 419]); }
  decor(gb, 54, 1);
  for (const r of ROUTES_NEUVES) decor(r.pts, r.l, r.gr);
  decor([[1240, 440], [1240, 930], [1240, 2200]], 42, 2); decor([[1240, 930], [700, 930], [575, 972]], 32, 3); decor([[700, 440], [700, 930]], 30, 4);
  decor([[1240, 930], [1800, 930], [2000, 1200], [2100, 1330]], 32, 5); decor([[1010, 930], [1010, 1250]], 26, 6);
  // les champs de l'est et du sud : clôtures
  // de vrais champs : chaque zone est un seul grand champ labouré, bordé d'un talus d'herbe et de touffes
  for (const z of PARC_ZONES) { const x = z.x0 - PARC.dx / 2 - 11, y = z.y0 - PARC.dy / 2 - 11, w = 4 * PARC.dx + 22, h = 3 * PARC.dy + 22;
    c.fillStyle = 'rgba(30,50,16,.30)'; c.beginPath(); c.roundRect(x - 8, y - 4, w + 16, h + 16, 22); c.fill();
    c.fillStyle = '#6fa23c'; c.beginPath(); c.roundRect(x - 8, y - 8, w + 16, h + 14, 20); c.fill();
    const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#8a6446'); gr.addColorStop(1, '#5e4230'); c.fillStyle = gr; c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill();
    for (let i = 0; i < 26; i++) { const tx = x - 6 + D.bruit(i * 3.7 + z.x0) * (w + 12), ty = D.bruit(i * 5.3 + z.y0) < 0.5 ? y - 8 : y + h + 4; c.fillStyle = i % 2 ? '#4f8a2c' : '#86b84a'; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(tx + k * 4 - 2, ty + 8); c.lineTo(tx + k * 5, ty - 4 - D.bruit(i + k) * 6); c.lineTo(tx + k * 4 + 3, ty + 8); c.fill(); } } }
  for (const z of PARC_ZONES.slice(1)) { const x = z.x0 - 92, y = z.y0 - 60, w = 3 * PARC.dx + 184, h = 2 * PARC.dy + 120; c.fillStyle = 'rgba(190,150,90,.28)'; c.beginPath(); c.roundRect(x, y, w, h, 26); c.fill(); c.lineCap = 'round'; c.beginPath(); c.roundRect(x, y + 3, w, h, 26); c.strokeStyle = 'rgba(40,24,8,.20)'; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.roundRect(x, y - 8, w, h, 26); c.strokeStyle = '#5a3a1c'; c.lineWidth = 5.6; c.stroke(); c.strokeStyle = '#b98a50'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = 'rgba(255,236,190,.4)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.roundRect(x, y - 1, w, h, 26); c.strokeStyle = '#5a3a1c'; c.lineWidth = 4.8; c.stroke(); c.strokeStyle = '#a8743a'; c.lineWidth = 2.8; c.stroke();
    const pts = []; for (let px = x + 30; px <= x + w - 30; px += 46) { pts.push([px, y], [px, y + h]); } for (let py = y + 30; py <= y + h - 30; py += 46) { pts.push([x, py], [x + w, py]); } pts.push([x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + h - 10], [x + w - 10, y + h - 10]);
    pts.sort((a, b) => a[1] - b[1]);
    for (const [px, py] of pts) { c.fillStyle = 'rgba(40,24,8,.24)'; c.beginPath(); c.ellipse(px + 2, py + 2, 5, 2, 0, 0, 7); c.fill(); c.fillStyle = '#7a4f26'; c.fillRect(px - 3, py - 17, 6, 19); c.fillStyle = '#b98a50'; c.fillRect(px - 3, py - 17, 2.6, 19); c.fillStyle = '#d6b078'; c.beginPath(); c.ellipse(px, py - 17, 3, 1.6, 0, 0, 7); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 1; c.strokeRect(px - 3, py - 17, 6, 19); }
  }
  // la mer : sable, eau, écume
  c.lineJoin = 'round'; c.beginPath(); MER.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  c.strokeStyle = '#f2dfa8'; c.lineWidth = 70; c.stroke();
  g = c.createLinearGradient(2100, 0, 3600, 0); g.addColorStop(0, '#a1dfd5'); g.addColorStop(0.35, '#56b7bd'); g.addColorStop(1, '#347f9b'); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 8; c.stroke(); c.save(); c.clip(); c.strokeStyle = 'rgba(190,240,246,.5)'; c.lineWidth = 56; c.stroke(); c.restore();
  // mer peinte : profondeur, crêtes de vagues, éclats de soleil, frange d'écume et sable mouillé
  c.save(); c.beginPath(); MER.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
  g = c.createLinearGradient(0, HOR, 0, MH); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(10,50,110,.16)'); c.fillStyle = g; c.fillRect(2000, HOR, MW - 2000, MH - HOR);
  c.lineCap = 'round';
  for (let i = 0; i < 420; i++) { const x = 2160 + D.bruit(i * 3.7 + 2) * (MW - 2160), y = 330 + D.bruit(i * 5.9 + 8) * (MH - 400), w = 22 + D.bruit(i + 4) * 46; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w * 0.5, y - 6 - D.bruit(i) * 5, x + w, y); c.strokeStyle = i % 4 ? 'rgba(255,255,255,.34)' : 'rgba(30,110,150,.22)'; c.lineWidth = i % 4 ? 2 : 3; c.stroke(); }
  for (let i = 0; i < 140; i++) { const x = 2200 + D.bruit(i * 7.3 + 6) * (MW - 2200), y = 330 + D.bruit(i * 2.9 + 1) * (MH - 400), r = 2 + D.bruit(i) * 4; c.fillStyle = 'rgba(255,255,236,.75)'; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.3, y - r * 0.3); c.lineTo(x + r, y); c.lineTo(x + r * 0.3, y + r * 0.3); c.lineTo(x, y + r); c.lineTo(x - r * 0.3, y + r * 0.3); c.lineTo(x - r, y); c.lineTo(x - r * 0.3, y - r * 0.3); c.closePath(); c.fill(); }
  c.restore();
  c.beginPath(); MER.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  c.setLineDash([26, 14]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(196,164,104,.35)'; c.lineWidth = 96; c.globalCompositeOperation = 'destination-over'; c.stroke(); c.globalCompositeOperation = 'source-over';
  // ponton
  c.fillStyle = '#a8743a'; c.fillRect(2086, 1318, 230, 28); c.strokeStyle = '#5a3418'; c.lineWidth = 2.4; c.strokeRect(2086, 1318, 230, 28); c.lineWidth = 1.4; c.strokeStyle = 'rgba(60,30,8,.5)'; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(2086 + i * 19.2, 1318); c.lineTo(2086 + i * 19.2, 1346); c.stroke(); }
  for (let i = 0; i < 5; i++) { c.fillStyle = '#6a4220'; c.fillRect(2092 + i * 52, 1346, 8, 16); }
  // sol des enclos
  c.fillStyle = 'rgba(214,176,116,.5)'; for (const id of ORDRE_ENCLOS) { const b = BAT[id]; c.beginPath(); c.ellipse(b.x, (b.zone[2] + b.zone[3]) / 2, (b.zone[1] - b.zone[0]) / 2 + 36, 30, 0, 0, 7); c.fill(); }
  // la cascade et ses rochers, la plage
  // en isométrique, ce qui est debout (cascade, paillotes, tiges de canne) n'est pas peint dans le fond : ce sont des objets triés avec les autres
  if (!ISO) { D.dessinerCascade(c, 420, 985, 0); D.dessinerPaillote(c, 2020, 1190); D.dessinerPaillote(c, 2030, 1500); }
  for (const f of CHAMPS_CANNE) D.dessinerChampCanne(c, f.x0, f.y0, f.x1, f.y1, ISO ? 'sol' : 'tout');
  for (const f of CHAMPS_VIVRIERS) dessinerChampVivrier(c, f.c, f.x0, f.y0, f.x1, f.y1);
  SG.dessinerFond(c);
}


const nuages = Array.from({ length: 14 }, (_, i) => ({ x: i * 210 + D.bruit(i) * 120, y: 40 + D.bruit(i * 2 + 1) * 90, s: 0.8 + D.bruit(i * 3 + 2) * 0.7, v: 4 + D.bruit(i * 4 + 3) * 4 }));
let nuagesDernier = 0, frameId = null;
function planifierRendu(){if(frameId===null&&!document.hidden)frameId=requestAnimationFrame(dessiner);}
function suspendreRendu(){if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;mobileQuality.reset();nuagesDernier=0;}
const dansVue = (x, y, m = 160) => x > vue.x0 - m && x < vue.x1 + m && y > vue.y0 - 40 && y < vue.y1 + m + 20;
function dessiner(ts) {
  frameId = null; if (document.hidden) return;
  if (mobileQuality.sample(ts)) redimensionner();
  D.rendu.relief = niveauQ() > 0;
  const t = ts / 1000, dtR = Math.min(0.1, Math.max(0, nuagesDernier ? t - nuagesDernier : 0.016)), dt = dtR * accelere; nuagesDernier = t; T = t;
  if (AM) AM.image();
  if (S) tick(dt);
  animerCam(dtR);
  { const m = [[-120, -60], [W + 120, -60], [-120, H + 300], [W + 120, H + 300]].map(q => sousEcran(q[0], q[1]));
    if (ISO) { vue.poly = [[0, 0], [W, 0], [W, H], [0, H]].map(q => sousEcran(q[0], q[1])); vue.x0 = Math.min(...m.map(q => q.x)); vue.x1 = Math.max(...m.map(q => q.x)); vue.y0 = Math.min(...m.map(q => q.y)); vue.y1 = Math.max(...m.map(q => q.y)); }
    else { vue.x0 = -ox / E; vue.x1 = (W - ox) / E; vue.y0 = -oy / E; vue.y1 = (H - oy) / E; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); if (V3) { ctx.clearRect(0, 0, toile.width, toile.height); V3.rendre(ox, oy, E, W, H, 1 - Math.min(1, Imm.lumiere(VIE.ms(now()), S?.meteo?.etat || 'soleil').nuit * 2), fondFait, S ? { h: S.sim ? S.sim.h : 12, m: S.meteo ? S.meteo.etat : 'soleil', cyc: !!S.cyc } : null); } else { ctx.fillStyle = '#8eaf65'; ctx.fillRect(0, 0, toile.width, toile.height); }
  sol(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = niveauQ()===0?'low':'high'; if (!V3) { if (ISO) ctx.drawImage(fond, 0, HOR, MW, MH - HOR, 0, HOR, MW, MH - HOR); else ctx.drawImage(fond, 0, 0, MW, MH); }
  const reduit = mouvementReduit.matches || !!reglages.calme;
  // petites fleurs sauvages : elles germent au hasard sur la carte, s'ouvrent, vivent quelques minutes puis se fanent
  { const COUL = [['#ff6fa8', '#ffe27a'], ['#ffd23f', '#d2691e'], ['#ffffff', '#f2b705'], ['#b07cff', '#ffe27a'], ['#ff8a3c', '#fff1a8'], ['#5fc8ff', '#ffe27a'], ['#ff4d4d', '#ffe27a'], ['#fff06a', '#e8892b']];
    FLEURS_SAUV.dt = Math.min(0.1, (t - (FLEURS_SAUV.t0 || t)) || 0.016); FLEURS_SAUV.t0 = t;
    const vit = FLEURS_SAUV.dt;
    FLEURS_SAUV.cd = (FLEURS_SAUV.cd || 0) - vit;
    if (FLEURS_SAUV.cd <= 0 && FLEURS_SAUV.length < 170) { FLEURS_SAUV.cd = 0.35 + Math.random() * 0.8;
      for (let e = 0; e < 8; e++) { const x = vue.x0 - 40 + Math.random() * (vue.x1 - vue.x0 + 80), y = vue.y0 + Math.random() * (vue.y1 - vue.y0), mx = Math.max(60, Math.min(MW - 60, x)), my = Math.max(60, Math.min(MH - 60, y));
        if (!libre(mx, my) || dansMer(mx, my)) continue; FLEURS_SAUV.push({ x: mx, y: my, a: 0, vie: 150 + Math.random() * 240, c: COUL[Math.floor(Math.random() * COUL.length)], r: 3.2 + Math.random() * 3, k: Math.floor(Math.random() * 3), ph: Math.random() * 6 }); break; } }
    for (let i = FLEURS_SAUV.length - 1; i >= 0; i--) { const f = FLEURS_SAUV[i]; f.vie -= vit; f.a = f.vie < 0 ? f.a - vit * 0.2 : Math.min(1, f.a + vit * 0.06); if (f.a <= 0 && f.vie < 0) FLEURS_SAUV.splice(i, 1); }
    for (const f of FLEURS_SAUV) { if (!dansVue(f.x, f.y, 20)) continue; const g = Math.min(1, f.a), r = f.r * (0.35 + 0.65 * g), bal = reduit ? 0 : Math.sin(t * 1.6 + f.ph) * 1.4 * g, haut = 6 + 8 * g;
      ctx.save(); bill(f.x, f.y); ctx.globalAlpha = Math.min(1, f.a * 1.4); ctx.strokeStyle = '#3f7a2a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x + bal * 0.4, f.y - haut * 0.5, f.x + bal, f.y - haut); ctx.stroke();
      ctx.fillStyle = '#58a03a'; ctx.beginPath(); ctx.ellipse(f.x - 2.5, f.y - haut * 0.3, 3, 1.3, -0.6, 0, 7); ctx.fill();
      const cx = f.x + bal, cy = f.y - haut; ctx.fillStyle = f.c[0];
      if (f.k === 0) { for (let p = 0; p < 5; p++) { const an = p * 1.2566 + f.ph; ctx.beginPath(); ctx.ellipse(cx + Math.cos(an) * r * 0.8, cy + Math.sin(an) * r * 0.8, r * 0.62, r * 0.45, an, 0, 7); ctx.fill(); } }
      else if (f.k === 1) { for (let p = 0; p < 8; p++) { const an = p * 0.785; ctx.beginPath(); ctx.ellipse(cx + Math.cos(an) * r * 0.9, cy + Math.sin(an) * r * 0.9, r * 0.5, r * 0.22, an, 0, 7); ctx.fill(); } }
      else { ctx.beginPath(); ctx.arc(cx - r * 0.5, cy, r * 0.62, 0, 7); ctx.arc(cx + r * 0.5, cy, r * 0.62, 0, 7); ctx.arc(cx, cy - r * 0.55, r * 0.62, 0, 7); ctx.arc(cx, cy + r * 0.5, r * 0.62, 0, 7); ctx.fill(); }
      ctx.fillStyle = f.c[1]; ctx.beginPath(); ctx.arc(cx, cy, r * 0.38, 0, 7); ctx.fill(); ctx.restore(); } }
  const meteo = S?.meteo?.etat || "soleil";
  const qualite = Imm.profil({mobile:PETIT,reduit,zoom:E});
  qualite.pas=Math.max(qualite.pas,Mobile.LEVELS[niveauQ()].pas); if(niveauQ()<2)qualite.reflets=false;
  dessinerVagues(t,qualite);
  const couvert = S && (S.meteo.etat === 'pluie' || S.meteo.etat === 'orage' || S.meteo.etat === 'nuages');
  for (const n of nuages) { n.x += reduit ? 0 : n.v * dt * (couvert ? 2 : 1); if (n.x > MW + 200) n.x = -200; if (dansVue(n.x, n.y, 220)) { ctx.save(); bill(n.x, n.y); D.dessinerNuage(ctx, n.x, n.y, n.s * (couvert ? 1.25 : 1), couvert ? 0.97 : 0.85); ctx.restore(); } }
  if (S) {
    for (let i = 0; i < NB_PARCELLES_MAX; i++) dessinerParcelle(i, t);
    const objets = [], ajout = (x, y, f, k) => { if (dansVue(x, y, k == null ? undefined : 420)) objets.push({ x, y, k: k != null ? k : ISO ? x + y : y, f }); };
    SG.objets(ajout, t);
    if (ISO) {
      ajout(420, 985, () => D.dessinerCascade(ctx, 420, 985, reduit ? 0 : t)); ajout(2020, 1190, () => D.dessinerPaillote(ctx, 2020, 1190)); ajout(2030, 1500, () => D.dessinerPaillote(ctx, 2030, 1500));
      if (!canneIso) canneIso = CHAMPS_CANNE.flatMap(f => D.champCanneIso(f.x0, f.y0, f.x1, f.y1, KI, 1.5, 100));
      for (const b of canneIso) { const sx = ox + E * b.minX, sy = oy + E * b.minY; if (sx + E * b.w > 0 && sx < W && sy + E * b.h > 0 && sy < H) objets.push({ x: 0, y: 0, k: b.k, f: () => { ctx.setTransform(DPR * E / 1.5, 0, 0, DPR * E / 1.5, DPR * sx, DPR * sy); ctx.drawImage(b.cv, 0, 0); } }); }
    }
    if (!V3 || ARP.actif) for (const d of DECOR) ajout(d.x, d.y, () => { ctx.save(); ctx.translate(d.x,d.y); ctx.rotate(Imm.vent(t,d.x,meteo,reduit)+(reduit?0:Math.sin(t*30)*0.05*(d.sec||0))); ctx.translate(-d.x,-d.y); D.dessinerArbre(ctx,d.t,d.x,d.y,d.s,reduit?0:t,!!V3); ctx.restore(); });
    for (const id of ORDRE_ENCLOS) { const b = BAT[id], verrou = ENCLOS[id].niv > S.niv; ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; D.dessinerBatiment(ctx, id, b.x, b.y, t); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y, 'Niv ' + ENCLOS[id].niv, 40); });
      if (!verrou && S.enclos[id].bati !== false) (betes[id] || []).forEach((a, nb) => ajout(a.x, a.y + (id === 'mare' ? 70 : 0), () => D.dessinerBete(ctx, ENCLOS[id].bete, a.x, a.y - Math.sin(Math.min(1, a.saut || 0) * Math.PI) * 16, TAILLE_BETE[ENCLOS[id].bete], a.dir, a.ph, a.mange > 0 ? 1 : 0, borne(a.heureux, 0, 1), nb))); }
    for (const id of ORDRE_ATELIERS) { const b = BAT[id], verrou = ATELIERS[id].niv > S.niv; ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; D.dessinerBatiment(ctx, id, b.x, b.y, t, { actif: S.ateliers[id].file.length > 0 }); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y, 'Niv ' + ATELIERS[id].niv, 40); }); }
    ajout(BAT.grenier.x, BAT.grenier.y, () => { D.dessinerBatiment(ctx, 'grenier', BAT.grenier.x, BAT.grenier.y, t); const r = total() / cap(); rr(BAT.grenier.x - 30, BAT.grenier.y + 8, 60, 7, r > 0.92 ? '#e8402a' : '#5fb84a', r); });
    ajout(BAT.etal.x, BAT.etal.y, () => D.dessinerBatiment(ctx, 'etal', BAT.etal.x, BAT.etal.y, t));
    for (const id of ORDRE_SOURCES) { const b = BAT[id], d = SOURCES[id], verrou = d.niv > S.niv, st = S.sources[id];
      ajout(b.x, b.y, () => { if (verrou) ctx.globalAlpha = 0.5; const sh = st.sec > 0 ? st.sec : 0; if (sh) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(t * 30) * 0.045 * sh); ctx.translate(-b.x, -b.y); } D.dessinerSource(ctx, d.dessin, b.x, b.y, t, !verrou && srcPret(id)); if (sh) ctx.restore(); ctx.globalAlpha = 1; if (verrou) etiquette(b.x, b.y, 'Niv ' + d.niv, 40); }); }
    ajout(BAT.bateau.x, BAT.bateau.y, () => dessinerBateauJeu(t));
    VIE.dessiner(ctx, ajout, t, D);
    for (const p of passants) if (!((p.dort || p.dedans) && !p.job)) ajout(p.x, p.y, () => { ctx.save(); if ((p.trav > 0 || p.agit || p.danse) && !reduit) ctx.translate(0, -Math.abs(Math.sin(t * (p.danse ? 7 : 9))) * (p.danse ? 6 : HAB.actif ? 1.5 : 3)); ctx.translate(p.x, p.y); const photo = HAB.villageois(ctx, p, t, k => VIE.tenu(ctx, p, t, k, false)); if (photo) VIE.tenu(ctx, p, t, photo, true); ctx.translate(-p.x, -p.y); if (!photo) D.dessinerPassant(ctx, p.look, p.x, p.y, 26, p.dir, p.pause > 0 ? 0 : p.ph); ctx.restore(); OUV.dessiner(ctx, p, t); if (!photo) { VIE.outil(ctx, p, t); VIE.parapluie(ctx, p, t); } VIE.pastille(ctx, p, t, E >= 0.85); VIE.bulle(ctx, p, t, E >= 0.6); });
    for (const m of OUV.marques()) ajout(m.y - 1, () => OUV.dessinerMarque(ctx, m, t));
    for(const o of S.constructions||[]) ajout(o.x,o.y,()=>Build.draw(ctx,o));
    VIE.faune_dessiner(ctx, ajout, t);
    objets.sort((a, b) => a.k - b.k);
    if (V3) { const rv = V3.rangsVisibles(); let ir = 0; const bande = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(V3.bande(rv[ir++].r), 0, 0, toile.width, toile.height); ctx.restore(); }; for (const o of objets) { while (ir < rv.length && rv[ir].y <= o.k) bande(); ctx.save(); bill(o.x, o.y); o.f(); ctx.restore(); } while (ir < rv.length) bande(); }
    else for (const o of objets) { ctx.save(); bill(o.x, o.y); o.f(); ctx.restore(); }
    if(buildDraft){ctx.save();bill(buildDraft.x,buildDraft.y);Build.draw(ctx,buildDraft,true,buildOK);ctx.restore();}
    dessinerPepites(t);
    ctx.save(); sol(); SG.voiles(t); ctx.restore();
    dessinerBulles(t);
    dessinerTrace(t);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  Imm.eclairage(ctx,W,H,Imm.lumiere(VIE.ms(now()),meteo));
  if (VIE.glows && VIE.glows.length) { ctx.save(); ctx.setTransform(DPR * E, 0, 0, DPR * E, ox * DPR, oy * DPR); ctx.globalCompositeOperation = 'lighter'; for (const g of VIE.glows) { bill(g[0], g[1]); lueur(ctx, g[0] + (g[4] || 0), g[1] + (g[5] || 0), g[2], g[3]); } ctx.restore(); VIE.glows.length = 0; }
  if (S) SG.overlay();
  planifierRendu();
}
function dessinerVagues(t,qualite) {
  if (vue.x1 < 2050 || vue.y1 < 980) return;
  ctx.save(); sol(); ctx.beginPath(); MER.forEach((p,k)=>k?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.closePath(); ctx.clip();
  Imm.vagues(ctx,VAGUES,dansVue,t,qualite); ctx.restore();
}
function dessinerBateauJeu(t) {
  const b = BAT.bateau, verrou = S.niv < BATEAU.niv, e = etatBateau();
  if (verrou) { ctx.globalAlpha = 0.5; D.dessinerBateau(ctx, b.x, b.y, t, 1); ctx.globalAlpha = 1; etiquette(b.x, b.y, 'Niv ' + BATEAU.niv, 60); return; }
  if (e === 'mer') { const k = borne((now() - S.bateau.t0) / (S.bateau.duree * 1000), 0, 1), x = b.x + 40 + k * 330, y = b.y - 60 - k * 130; D.dessinerBateau(ctx, x, y, t, 0.55 - k * 0.12); }
  else D.dessinerBateau(ctx, b.x, b.y, t, 1);
}
function rr(x, y, w, h, coul, r) { ctx.fillStyle = 'rgba(60,40,20,.5)'; ctx.beginPath(); ctx.roundRect(x - 1, y - 1, w + 2, h + 2, 4); ctx.fill(); ctx.fillStyle = coul; ctx.beginPath(); ctx.roundRect(x, y, Math.max(2, w * r), h, 3); ctx.fill(); }
function etiquette(x, y, txt, h = 0) { if (window.FERME_SIMPLE && S) { const m = /^Niv (\d+)$/.exec(txt); if (m && +m[1] > S.niv + 2) return; } ctx.save(); bill(x, y); y -= h; ctx.font = '800 15px "Baloo 2", system-ui, sans-serif'; const w = ctx.measureText(txt).width + 22; ctx.fillStyle = 'rgba(251,243,226,.95)'; ctx.strokeStyle = '#7a5232'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 14, w, 28, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3418'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 1); ctx.restore(); }
// un morceau de vrai champ : terre continue, longs sillons alignés d'une parcelle à l'autre, buttes, piquets aux coins
function champParcelle(x, y, i, etat = {}) {
  const w = PARC.dx, h = PARC.dy, m = etat.arrose; ctx.save(); sol(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, m ? '#61493a' : '#a07a58'); g.addColorStop(1, m ? '#3d2e26' : '#7c5a42'); ctx.fillStyle = g; ctx.fillRect(-w / 2 - 0.5, -h / 2 - 0.5, w + 1, h + 1);
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  const n = 7, pas = h / n;
  for (let k = 0; k < n; k++) { const yy = -h / 2 + pas * (k + 0.5);
    ctx.fillStyle = m ? 'rgba(20,10,4,.42)' : 'rgba(46,24,8,.36)'; ctx.fillRect(-w / 2, yy + pas * 0.12, w, pas * 0.3);
    ctx.fillStyle = m ? 'rgba(150,126,108,.30)' : 'rgba(240,206,160,.34)'; ctx.fillRect(-w / 2, yy - pas * 0.38, w, pas * 0.2); }
  for (let k = 0; k < 20; k++) { const px = -w / 2 + D.bruit(k * 2.1 + i * 9) * w, py = -h / 2 + D.bruit(k * 3.3 + i * 4) * h; ctx.fillStyle = k % 2 ? 'rgba(250,224,186,.28)' : 'rgba(34,22,14,.30)'; ctx.fillRect(px, py, 2 + D.bruit(k) * 2, 1.4); }
  ctx.restore();
  ctx.save(); bill(x - w / 2, y - h / 2); ctx.translate(x, y);
  ctx.fillStyle = '#6a4220'; ctx.fillRect(-w / 2 - 1, -h / 2 - 7, 3, 12); ctx.fillStyle = '#d8b070'; ctx.fillRect(-w / 2 - 1, -h / 2 - 7, 3, 3);
  ctx.restore();
}
const FLEURS_SAUV = [];
const PLANTES_POS = [[-44, -14], [0, -14], [44, -14], [-44, 16], [0, 16], [44, 16]];
function dessinerParcelle(i, t) {
  const pos = parcPos(i); if (!dansVue(pos.x, pos.y, 100)) return;
  if (i >= nbParcelles(S.niv)) { ctx.save(); sol(); D.dessinerParcelleVerrouillee(ctx, pos.x, pos.y, PARC.w, PARC.h, window.FERME_SIMPLE && nivParcelle(i) > S.niv + 2 ? null : nivParcelle(i)); ctx.restore(); return; }
  const p = S.parcelles[i];
  champParcelle(pos.x, pos.y, i, { arrose: S.meteo.etat === 'pluie' || S.meteo.etat === 'orage' || !!S.eau?.irrig || (p?.arrose > 0 && now()-p.arrose < 120000) });
  if (cibleGlisse === i) { ctx.save(); sol(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.fillStyle = 'rgba(142,222,88,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(pos.x - PARC.w / 2, pos.y - PARC.h / 2, PARC.w, PARC.h, 14); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.save(); sol(); const fini = SG.sousParcelle(i, p, pos, t); ctx.restore(); if (fini) return; if (!p.c) return;
  const g = prog(p), mur = g >= 1, s = TAILLE_PLANTE[p.c];
  if (mur) { const a = 0.22 + 0.12 * Math.sin(t * 4 + i); ctx.save(); sol(); ctx.fillStyle = `rgba(255,226,122,${a})`; ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 4, PARC.w * 0.46, PARC.h * 0.42, 0, 0, 7); ctx.fill(); ctx.restore(); }
  const seul = PH.actif && PH.SEULES[p.c] ? [[0, 20]] : p.c === 'letchi' ? [[0, 14]] : p.c === 'vanilie' ? [[-40, 14], [0, 14], [40, 14]] : PLANTES_POS;
  const dec = mur ? Math.abs(Math.sin(t * 5 + i)) * 1.5 : 0;
  seul.forEach(([dx, dy], k) => { const gk = borne(g * (0.94 + 0.12 * D.bruit(i * 7 + k)), 0, 1); ctx.save(); bill(pos.x + dx, pos.y + dy); D.dessinerPlante(ctx, p.c, gk, pos.x + dx, pos.y + dy - dec, s, t + k, mur); ctx.restore(); });
  ctx.save(); bill(pos.x, pos.y); SG.surParcelle(i, p, pos, t); ctx.restore();
  ctx.save(); bill(pos.x, pos.y); if (mur) { const tw = (t * 2 + i) % 2; if (tw < 0.8) { const q = tw / 0.8; ctx.fillStyle = `rgba(255,255,255,${1 - q})`; star(pos.x + Math.sin(i * 3) * 40, pos.y - 20 - q * 14, 4 + 3 * (1 - q)); } }
  else { const bw = 52; ctx.fillStyle = 'rgba(60,40,20,.55)'; ctx.beginPath(); ctx.roundRect(pos.x - bw / 2, pos.y + PARC.h / 2 - 12, bw, 6, 3); ctx.fill(); ctx.fillStyle = '#8ede58'; ctx.beginPath(); ctx.roundRect(pos.x - bw / 2, pos.y + PARC.h / 2 - 12, Math.max(4, bw * g), 6, 3); ctx.fill(); }
  ctx.restore();
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function bullePastille(x, y, id, t, couleur = '#fff', h = 0) {
  const dy = Math.sin(t * 4 + x) * 3; ctx.save(); bill(x, y); ctx.translate(x, y - h + dy);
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
  for (const id of ORDRE_SOURCES) { const d = SOURCES[id], b = BAT[id]; if (d.niv > S.niv || !dansVue(b.x, b.y) || !srcPret(id)) continue; bullePastille(b.x, b.y, d.donne, t, '#fff6c8', b.h + 8); }
  if (S.niv >= BATEAU.niv && etatBateau() === 'retour') { const b = BAT.bateau, k = Object.keys(S.bateau.prises)[0]; bullePastille(b.x, b.y, k, t, '#fff6c8', 118); }
  SG.bulles(t);
  if (S.marche.item) { const b = BAT.etal; ctx.save(); ctx.font = '800 14px "Baloo 2", system-ui, sans-serif'; const txt = '+50 %'; const w = ctx.measureText(txt).width + 14; ctx.translate(b.x + 4, b.y - 112); ctx.fillStyle = '#e8402a'; ctx.beginPath(); ctx.roundRect(-w / 2 - 22, -13, w + 28, 26, 13); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, -w / 2 + 12, 1); const im = imgIcone(S.marche.item); if (im.complete && im.naturalWidth) ctx.drawImage(im, -w / 2 - 20, -11, 22, 22); ctx.restore(); }
  if (foyer) { const k = (performance.now() - foyer.t0) / 2200; if (k >= 1) foyer = null; else for (let r = 0; r < 2; r++) { const q = (k * 2 + r * 0.5) % 1; ctx.strokeStyle = `rgba(255,226,122,${0.9 * (1 - q)})`; ctx.lineWidth = 6 * (1 - q) + 2; ctx.beginPath(); ctx.arc(foyer.x, foyer.y - 30, 30 + q * 90, 0, 7); ctx.stroke(); } }
}
function dessinerPepites(t) {
  for (const q of pepites) {
    if (!dansVue(q.x, q.y, 60)) continue; const bob = Math.sin(t * 3 + q.ph) * 5, fin = q.vie < 8 && Math.floor(t * 6) % 2 === 0;
    if (fin) continue;
    ctx.save(); bill(q.x, q.y); ctx.translate(q.x, q.y - 16 + bob);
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
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 1; i < trace.length; i++) { const a = ecran(trace[i - 1].x, trace[i - 1].y), b = ecran(trace[i].x, trace[i].y), k = 1 - (maint - trace[i].t) / 380; ctx.strokeStyle = `rgba(255,248,200,${0.75 * k})`; ctx.lineWidth = (8 * k + 2) * E; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.restore();
}

// ------------------------------------------------------------- toucher : balayer, se déplacer, zoomer
const ptrs = new Map(); let pinch = null;
function monde(ev) { const p = sousEcran(ev.clientX, ev.clientY); p.sx = ev.clientX; p.sy = ev.clientY; return p; }
function batimentSous(p) {
  for (const id of Object.keys(BAT)) { const b = BAT[id], q = loc(p, b.x, b.y); if (q.x >= b.x - b.w / 2 && q.x <= b.x + b.w / 2 && q.y >= b.y - b.h && q.y <= b.y + 8) return id; }
  return null;
}
function cibleSous(p) {
  if (!S) return null;
  { const vo = VIE.volSous(p); if (vo) return { type: 'vol', vo }; }
  { const ev = VIE.evtSous(p); if (ev) return { type: 'evt' }; }
  for (const q of pepites) { const l = loc(p, q.x, q.y); if (Math.hypot(l.x - q.x, l.y - (q.y - 16)) < 46) return { type: 'pepite', q }; }
  for (const a of passants) { const l = loc(p, a.x, a.y); if (Math.abs(l.x - a.x) < 26 && l.y > a.y - 72 && l.y < a.y + 10) return { type: 'passant', a }; }
  for (const id of ORDRE_ENCLOS) { if (ENCLOS[id].niv > S.niv || S.enclos[id].bati === false) continue; const tb = TAILLE_BETE[ENCLOS[id].bete]; for (const a of betes[id] || []) { const l = loc(p, a.x, a.y); if (Math.abs(l.x - a.x) < tb * 0.45 && l.y > a.y - tb * 0.95 && l.y < a.y + 10) return { type: 'bete', id, a }; } }
  const sg = SG.cibleSous(p); if (sg) return sg;
  const id = batimentSous(p); if (id) return { type: 'bat', id };
  for (const d of DECOR) if (d.t === 'manguier' || d.t === 'cocotier') { const l = loc(p, d.x, d.y); if (Math.abs(l.x - d.x) < 38 * d.s && l.y > d.y - 112 * d.s && l.y < d.y + 8) return { type: 'arbre', d }; }
  return null;
}
// ------------------------------------------------------------- les villageois font les gestes (ouvriers.js)
let premierEnvoi = true;
function envoyer(cle, etapes, fin, tap) {
  if (tap) { FX('anneau', { x: tap.x, y: tap.y, intensite: 0.5 }); son('tink', 0.18, 1.3, 600, 900); }   // la réponse au toucher est immédiate, le geste suit à l'arrivée
  const ok = OUV.envoyer({ cle, etapes, fin });
  if (ok && premierEnvoi && OUV.peut()) { premierEnvoi = false; toast('Un villageois s’en occupe. Tu peux continuer à jouer !', 2600); }
}
const aupres = (x, y) => ({ x: x + (Math.round(x) % 2 ? 22 : -22), y: y + 12 });
function deleguerBat(id) {
  const b = BAT[id]; if (!b || !OUV.peut()) return false;
  const tap = ecran(b.x, b.y, 30);
  if (ENCLOS[id]) {
    if (ENCLOS[id].niv > S.niv || S.enclos[id].bati === false) return false;
    envoyer('bat' + id, [{ x: b.x, y: b.y + 16, icone: S.enclos[id].etat === 'pret' ? '🧺' : '🌾', duree: 1.1 }], () => toucherEnclos(id), tap); return true;
  }
  if (SOURCES[id]) {
    if (SOURCES[id].niv > S.niv) return false;
    envoyer('bat' + id, [{ x: b.x, y: b.y + 16, icone: srcPret(id) ? '🧺' : '💧', duree: 1.1 }], () => toucherSource(id), tap); return true;
  }
  if (ATELIERS[id] && ATELIERS[id].niv <= S.niv) {   // un produit est prêt : le villageois va le chercher ; sinon le panneau s'ouvre comme avant
    majAtelier(id); const a = S.ateliers[id];
    if (a && a.pret && a.pret.length) { envoyer('bat' + id, [{ x: b.x, y: b.y + 16, icone: '📦', duree: 1 }], () => collecterAtelier(id), tap); return true; }
    return false;
  }
  if (id === 'bateau' && S.niv >= BATEAU.niv && etatBateau() === 'retour') {
    envoyer('bat' + id, [{ x: b.x, y: b.y + 16, icone: '🐟', duree: 1.2 }], () => collecterBateau(), tap); return true;
  }
  if (['puits', 'citerne', 'ravine', 'riviere'].includes(id)) {
    envoyer('bat' + id, [{ x: b.x, y: b.y + 16, icone: '🪣', duree: 1.2 }], () => SG.activerBat(id), tap); return true;
  }
  if (id.startsWith('foyer') && SG.peutDonner && SG.peutDonner(+id.slice(5))) {
    const n = +id.slice(5), g = BAT.grenier;
    envoyer('bat' + id, [{ x: g.x, y: g.y + 16, icone: '📦', duree: 0.8 }, { x: b.x, y: b.y + 16, icone: '🏠', duree: 0.9 }], () => SG.donner(n), tap); return true;
  }
  return false;
}

// ------------------------------------------------------------- Maître d'œuvre : les villageois s'organisent seuls (réglage facultatif)
let moT = 0;
function maitreOeuvre(dt) {
  if (!reglages.maitre || !OUV.peut() || !S) return;
  moT -= dt; if (moT > 0) return; moT = 1.6;
  if (OUV.file.length >= 3 || OUV.occupes() >= passants.length) return;
  try {
    for (let i = 0; i < nbParcelles(S.niv); i++) { const p = S.parcelles[i]; if (p && p.c && prog(p) >= 1) { if (!OUV.file.some(j => j.cle === 'p' + i)) deleguerParcelle(i, true); return; } }
    for (const id of ORDRE_ENCLOS) { const e = S.enclos[id]; if (e && e.etat === 'pret' && ENCLOS[id].niv <= S.niv && e.bati !== false) { if (deleguerBat(id)) return; } }
    for (const id of Object.keys(SOURCES)) { if (SOURCES[id].niv <= S.niv && srcPret(id)) { if (deleguerBat(id)) return; } }
    for (const id of ORDRE_ATELIERS) { if (ATELIERS[id].niv <= S.niv) { majAtelier(id); if (S.ateliers[id].pret.length && place(1) && deleguerBat(id)) return; } }
    if (S.niv >= BATEAU.niv && etatBateau() === 'retour' && deleguerBat('bateau')) return;
    for (let i = 0; i < S.commandes.length; i++) { const c = S.commandes[i]; if (c && manque(c).length === 0 && !OUV.file.some(j => j.cle === 'cmd' + i)) { livrer(i); return; } }
  } catch (e) { /* le maître d'œuvre ne doit jamais bloquer le jeu */ }
}
function activerBat(id) {
  if (deleguerBat(id)) return;
  if (SG.possede(id)) { SG.activerBat(id); return; }
  if (ENCLOS[id]) toucherEnclos(id); else if (ATELIERS[id]) ouvrirAtelier(id); else if (SOURCES[id]) toucherSource(id); else if (id === 'bateau') toucherBateau(); else if (id === 'grenier') ouvrirStock(); else if (id === 'etal') ouvrirMarche();
}
function deleguerSG(c) {
  if (!OUV.peut()) { SG.activer(c); return; }
  if (c.k === 'arbre' && S.foret && S.foret[c.i] && S.foret[c.i].etat === 'pousse' && SG.posArbre) {
    const p = SG.posArbre(c.i), q = aupres(p.x, p.y);
    envoyer('foret' + c.i, [{ x: q.x, y: q.y, icone: '🪓', duree: 1.6 }], () => SG.activer(c), ecran(p.x, p.y, 60)); return;
  }
  if (c.k === 'herbe' && c.h) { const q = aupres(c.h.x, c.h.y); envoyer('herbe' + Math.round(c.h.x) + '_' + Math.round(c.h.y), [{ x: q.x, y: q.y, icone: '🌾', duree: 0.8 }], () => SG.activer(c), ecran(c.h.x, c.h.y, 20)); return; }
  SG.activer(c);
}
function activer(c) {
  if (c.type === 'bat') activerBat(c.id);
  else if (c.type === 'bete') { c.a.saut = 1; c.a.heureux = 0.8; ACTION('animal', ecran(c.a.x, c.a.y, 20)); son('tink', 0.22, 1.5 + rnd(0, 0.4), 700, 950); carnetAnimal(c.id); }
  else if (c.type === 'pepite') ramasserPepite(c.q);
  else if (c.type === 'passant') parlerPassant(c.a);
  else if (c.type === 'arbre') { if (OUV.peut()) { const q = aupres(c.d.x, c.d.y); envoyer('arbre' + DECOR.indexOf(c.d), [{ x: q.x, y: q.y, icone: '🧺', duree: 1.1 }], () => secouer(c.d), ecran(c.d.x, c.d.y, 60)); } else secouer(c.d); }
  else if (c.type === 'vol') VIE.taper(c.vo);
  else if (c.type === 'evt') VIE.resoudre();
  else if (c.type === 'sg') deleguerSG(c);
  else if (c.type === 'verrou') toast(`Cette parcelle s'ouvre au niveau ${nivParcelle(c.i)}`);
}
toile.addEventListener('pointerdown', ev => {
  if (phase !== 'jeu' || !$('panneau').classList.contains('cache')) return; audio(); try { toile.setPointerCapture(ev.pointerId); } catch (x) {}
  anim = null; ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, E0: E, ...(w => ({ wx: w.x, wy: w.y }))(sousEcran(mx, my)) }; drag = null; trace = []; return; }
  if (ptrs.size > 2) return;
  if(buildDraft){drag={mode:"build",x0:ev.clientX,y0:ev.clientY,ox0:ox,oy0:oy,bouge:false};return;}
  const p = monde(ev), i = parcelleSous(p.x, p.y);
  if (i >= 0 && i < nbParcelles(S.niv)) { drag = { mode: 'balaye', vus: new Set([i]), recolte: 0, seme: 0, x: p.x, y: p.y, premier: i }; const r = deleguerParcelle(i, false); if (r === 2) drag.recolte++; if (r === 1) drag.seme++; trace = [{ x: p.x, y: p.y, t: performance.now() }]; return; }
  drag = { mode: 'tap', cible: i >= 0 ? { type: 'verrou', i } : cibleSous(p), x0: ev.clientX, y0: ev.clientY, ox0: ox, oy0: oy, bouge: false };
  trace = [];
});
toile.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) return;
  ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, e1 = borne(pinch.E0 * d / pinch.d0, EMIN, EMAX); poserCam(camSur(pinch.wx, pinch.wy, mx, my, e1)); return; }
  if (!drag) return;
  if (drag.mode === 'tap' || drag.mode === 'build') { const dxx = ev.clientX - drag.x0, dyy = ev.clientY - drag.y0; if (!drag.bouge && Math.hypot(dxx, dyy) > 9) drag.bouge = true; if (drag.bouge) poserCam({ E, ox: drag.ox0 + dxx, oy: drag.oy0 + dyy }); return; }
  if (drag.mode !== 'balaye') return; const p = monde(ev);
  trace.push({ x: p.x, y: p.y, t: performance.now() });
  const d = Math.hypot(p.x - drag.x, p.y - drag.y), pas = Math.max(1, Math.ceil(d / 14));
  for (let k = 1; k <= pas; k++) {
    const x = drag.x + (p.x - drag.x) * k / pas, y = drag.y + (p.y - drag.y) * k / pas, i = parcelleSous(x, y);
    if (i >= 0 && !drag.vus.has(i)) { drag.vus.add(i); const r = deleguerParcelle(i, true); if (r === 2) drag.recolte++; if (r === 1) drag.seme++; }
  }
  drag.x = p.x; drag.y = p.y;
});
const finTouche = ev => {
  if (!ptrs.has(ev.pointerId)) return;
  ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null;
  if (!drag) return;
  if(drag.mode==='build'){if(!drag.bouge&&buildDraft){const p=monde(ev);buildDraft.x=Build.snap(p.x);buildDraft.y=Build.snap(p.y);buildStatus();}}
  else if (drag.mode === 'tap') { if (!drag.bouge && drag.cible) activer(drag.cible); }
  else if (drag.recolte >= 3) { EV('combo', { x: ev.clientX, y: ev.clientY, n: drag.recolte }); FX('onomatopee', { x: ev.clientX, y: ev.clientY - 40, texte: 'POKk !' }); if (drag.recolte >= 6) FX('etoiles', { x: ev.clientX, y: ev.clientY, intensite: 1 }); }
  drag = null;
};
toile.addEventListener('pointerup', finTouche);
toile.addEventListener('pointercancel', ev => { ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null; drag = null; });
toile.addEventListener('wheel', ev => { if (phase !== 'jeu') return; ev.preventDefault(); anim = null; const k = Math.exp(-ev.deltaY * 0.0016), e1 = borne(E * k, EMIN, EMAX), w = sousEcran(ev.clientX, ev.clientY); poserCam(camSur(w.x, w.y, ev.clientX, ev.clientY, e1)); }, { passive: false });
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
  if (ISO && vue.poly) { const tr = () => { mc.beginPath(); vue.poly.forEach((q, i) => i ? mc.lineTo(q.x * k, q.y * k) : mc.moveTo(q.x * k, q.y * k)); mc.closePath(); };
    mc.save(); mc.beginPath(); mc.rect(0, 0, w, h); mc.clip(); mc.lineJoin = 'round'; tr(); mc.strokeStyle = 'rgba(40,24,8,.55)'; mc.lineWidth = 5; mc.stroke(); tr(); mc.strokeStyle = '#fff'; mc.lineWidth = 2.6; mc.stroke(); mc.restore(); }
  else {
  mc.strokeStyle = '#fff'; mc.lineWidth = 3; mc.strokeRect(vue.x0 * k, Math.max(0, vue.y0) * k, (vue.x1 - vue.x0) * k, (Math.min(MH, vue.y1) - Math.max(0, vue.y0)) * k);
  mc.strokeStyle = 'rgba(40,24,8,.55)'; mc.lineWidth = 1; mc.strokeRect(vue.x0 * k - 2, Math.max(0, vue.y0) * k - 2, (vue.x1 - vue.x0) * k + 4, (Math.min(MH, vue.y1) - Math.max(0, vue.y0)) * k + 4); }
  $('nbPret').textContent = l.length; $('pastPret').textContent = l.length; $('pastPret').style.display = l.length ? 'grid' : 'none'; $('nbPret').style.display = l.length ? '' : 'none'; $('btnPret').classList.toggle('vide', !l.length);
}
setInterval(dessinerMini, 250);
let miniTire = false;
const versMini = ev => { const r = mini.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * MW, y: (ev.clientY - r.top) / r.height * MH }; };
mini.addEventListener('pointerdown', ev => { miniTire = true; try { mini.setPointerCapture(ev.pointerId); } catch (x) {} anim = null; const p = versMini(ev); centrerSur(p.x, p.y); dessinerMini(); });
mini.addEventListener('pointermove', ev => { if (!miniTire) return; const p = versMini(ev); centrerSur(p.x, p.y); });
mini.addEventListener('pointerup', () => { miniTire = false; }); mini.addEventListener('pointercancel', () => { miniTire = false; });
function visibleEcran(x, y) { const { pw, bh, topH, rm } = zoneVue(), { x: sx, y: sy } = ecran(x, y); return sx > pw + 30 && sx < W - rm - 10 && sy > topH + 40 && sy < H - bh - 20; }
function allerPret() {
  const l = cibles(); if (!l.length) { toast('Rien n\'est prêt pour l\'instant. Reviens dans un moment !'); return; }
  const c0 = centreVue(), { x: cx, y: cy } = sousEcran(c0.x, c0.y), hors = l.filter(c => !visibleEcran(c.x, c.y - 40)), liste = (hors.length ? hors : l).slice().sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)), c = liste[0];
  allerA(c.x, c.y - 30, Math.max(E, EF * 0.85)); foyer = { x: c.x, y: c.y, t0: performance.now() }; son('tink', 0.3, 1.3);
}

// ------------------------------------------------------------- pépites, village, arbres à secouer
const pepites = []; let proPepite = 14;
function tickPepites(dt) {
  proPepite -= dt; for (const q of pepites) q.vie -= dt; for (let i = pepites.length - 1; i >= 0; i--) if (pepites[i].vie <= 0) pepites.splice(i, 1);
  if (proPepite <= 0) { proPepite = rnd(14, 28); if (pepites.length < 3) for (let k = 0; k < 30; k++) { const x = rnd(60, MW - 60), y = rnd(480, MH - 60); if (libre(x, y) && SG.zoneOuverte(x, y)) { pepites.push({ x, y, vie: 60, ph: rnd(0, 6), type: Math.random() < 0.25 ? 'xp' : 'piece' }); break; } } }
}
function ramasserPepite(q) {
  const i = pepites.indexOf(q); if (i < 0) return; pepites.splice(i, 1); const ec = ecran(q.x, q.y, 16);
  if (q.type === 'xp') { gagnerXP(3 + Math.floor(S.niv / 3)); flotte(q.x, q.y, '+★', '#ffe27a', 50); }
  else { const n = 6 + S.niv * 2 + Math.floor(rnd(0, 6)); gagnerPieces(n, ec); flotte(q.x, q.y, '+' + n, '#ffe27a', 50); }
  FX('etoiles', { x: ec.x, y: ec.y, intensite: 0.7 }); son('pieces', 0.5, 1.2, 700, 1100); EV('bonne', { x: ec.x, y: ec.y, points: 3, couleur: '#ffe27a' }); S.stats.pepites = (S.stats.pepites || 0) + 1;
}
function ouvrirCommandes(){
  const ds=VIE.demandes?VIE.demandes():[];
  const n=ds.reduce((t,d)=>t+d.liste.length,0);
  panneau(`<h2>📦 Commandes du village</h2><p class="sous">Tu possèdes tous les objets. Les villageois te les demandent et te paient (à crédit s’ils n’ont plus de sous). Sans outil ils ne travaillent pas ; sans nourriture ils ont faim ; sans entretien, la kaz tombe en ruine.</p>${n?`<button class="bouton vert" id="livUrg">Livrer les urgences</button> `:''}<button class="bouton" id="livRet">Le village</button>${ds.length?ds.map(d=>`<h3>${d.urgent?'🚨 ':''}${d.nom}</h3><p class="sous">Faim ${Math.round(d.faim*10)/10} · Kaz ${Math.round(d.kaz*100)}% · ${Math.round(d.argent)} ☆${d.dette>0?' · doit '+Math.round(d.dette)+' ☆':''}</p>${d.liste.map(l=>`<button class="bouton" data-liv="${d.id}|${l.k}">${l.ic} ${l.nom} × ${l.n} · ${l.cout} ☆ <i>(${l.raison})</i></button>`).join(' ')}`).join(''):'<p>Personne ne demande rien pour l’instant. Tout va bien au village !</p>'}`);
  const p=$('panneau'); const fin=()=>{sauver();ouvrirCommandes();};
  p.querySelectorAll('[data-liv]').forEach(b=>b.onclick=()=>{const [i,k]=b.dataset.liv.split('|');if(VIE.livrer(i,k)){toast('📦 Livré, mèrsi !',1400);fin();}});
  const u=$('livUrg');if(u)u.onclick=()=>{const m=VIE.livrerUrgent();toast(m?`📦 ${m} livraison(s) urgente(s) faite(s)`:'Aucune urgence',1800);fin();};
  $('livRet').onclick=()=>carnetVillage();
}
function carnetVillage(id=null) {
  if(id===null){panneau(`<h2>Le village</h2><p class="sous">Des rencontres et de l’entraide, à ton rythme.</p><button class="bouton vert" id="btnCommandes">📦 Commandes du village${(()=>{const n=VIE.demandes?VIE.demandes().length:0;return n?' ('+n+')':'';})()}</button> ${VILLAGEOIS.map((v,i)=>{const r=Village.relation(S,i);return `<button class="bouton" data-village="${i}">${v.nom} · ${Village.PROFILS[i][0]} · ${Village.confiance(r)}/5</button>`;}).join(' ')}`);$('panneau').querySelectorAll('[data-village]').forEach(b=>b.onclick=()=>carnetVillage(+b.dataset.village));$('btnCommandes').onclick=ouvrirCommandes;return;}
  const v=VILLAGEOIS[id], r=Village.relation(S,id);if(!v||!r)return;
  const profil=Village.PROFILS[id]; const commande=S.commandes.find(c=>c&&c.v===id);
  panneau(`<h2>${v.nom}</h2><p class="sous">${profil[0]}</p><p>« Bonzour ! » veut dire Bonjour !</p><p>${profil[1]}</p>${(()=>{const m=VIE.ameDe&&VIE.ameDe(id);if(!m)return '';const e=m.emo,n=x=>Math.round(x*100)+'%';return `<p><b>Caractère :</b> ${m.caractere} · <b>Ressent :</b> ${m.dom.ic} ${m.dom.txt}</p><p class="sous">Joie ${n(e.joie)} · Peur ${n(e.peur)} · Fatigue ${n(e.fatigue)} · Faim ${n(e.faim)}</p>${m.souvenirs[0]?'<p class="sous">Souvenir : '+m.souvenirs[0].txt+'</p>':''}`;})()}${(()=>{const F=VIE.foyerDe&&VIE.foyerDe(id);if(!F)return '';return F.mort?'<p><b>Décédé(e).</b></p>':`<p class="sous">Faim ${Math.round(F.faim*10)/10} · Kaz ${Math.round(F.kaz*100)}% · Riz ${F.stock.riz||0} · ${Math.round(F.argent)} ☆${F.dette>0?' · doit '+Math.round(F.dette)+' ☆':''}</p>`;})()}<p>Confiance : ${Village.confiance(r)}/5 · ${r.livraisons} livraison(s)</p><p>${commande?'Commande actuelle : '+commande.lignes.map(l=>l.n+' × '+ITEMS[l.id].nom).join(', '):'Pas de commande actuellement.'}</p><p>La confiance ne diminue jamais en ton absence.</p><button class="bouton vert" id="salutVillage" ${r.rencontre?'disabled':''}>${r.rencontre?'Déjà rencontré':'Dire bonjour'}</button> <button class="bouton" id="retourVillage">Tous les habitants</button>${Heritage.pourHabitant(id).map(k=>` <button class="bouton" data-habitant-heritage="${k}">${Heritage.FICHES[k].titre}</button>`).join('')}`);
  $('salutVillage').onclick=()=>{if(Village.rencontrer(S,id)){sauver();EV('bonne',{x:innerWidth/2,y:innerHeight/2,points:0});son('tink',.25);carnetVillage(id);}};$('retourVillage').onclick=()=>carnetVillage();$('panneau').querySelectorAll('[data-habitant-heritage]').forEach(el=>el.onclick=()=>ouvrirHeritage(el.dataset.habitantHeritage,id));
}
function parlerPassant(a) { a.pause=3;son('tink',.22);carnetVillage(a.id); }
function secouer(d) {
  d.sec = 1; const ec = ecran(d.x, d.y, 80 * d.s); FX('feuilles', { x: ec.x, y: ec.y, intensite: 0.5 }); son('cueille2', 0.3, 1.2, 500, 700);
  if (now() < (d.cd || 0)) { flotte(d.x, d.y, '…', '#fff', 110); return; } d.cd = now() + 30000;
  const r = Math.random();
  if (r < 0.4) { const n = 2 + Math.floor(rnd(0, 3 + S.niv / 4)); gagnerPieces(n, ec); flotte(d.x, d.y, '+' + n, '#ffe27a', 110); }
  else if (r < 0.65 && place(1)) { const f = d.t === 'cocotier' ? 'kok' : 'mang'; ajouter(f, 1); voler(D.icone(f, 40), ec, centre($('pastGrenier')), 1, () => pulse($('pastGrenier'))); flotte(d.x, d.y, '+1', '#fff', 110); }
  else toast('Rien n\'est tombé cette fois. Reviens plus tard.', 1500);
}

// ------------------------------------------------------------- écrans
function montrerMenu() {
  buildCancel(); phase = 'menu'; $('menu').classList.remove('cache'); ['hud', 'commandes', 'barre', 'coach', 'bache', 'outils'].forEach(id => $(id).classList.add('cache')); fermerPanneau();
  for (const m of ['trankil', 'probleme']) { const s = lire(m); $('reprise-' + m).textContent = s ? `Reprendre · niveau ${s.niv}` : 'Nouvelle ferme'; }
  VIV.liberer();
  S = null; premiumFX.meteo(null); recadrerFerme();
}
function demarrer(mode, neuf = false) {
  audio(); saveBaseline=Persist.snapshot(saveStorage,mode);saveWarning=null; let s = neuf ? null : lire(mode); let retour = false, absent = 0;
  if (s) { retour = true; absent = (Date.now() - s.derniere) / 1000; }
  S = s || nouvellePartie(mode); S.session = S.session || { livrees: 0, coins: 0, recoltes: 0 }; S.attente = S.attente || []; S.commandes = S.commandes || [];
  for (const id of ORDRE_ENCLOS) S.enclos[id] = S.enclos[id] || { etat: 'vide', t0: 0 }; for (const id of ORDRE_ATELIERS) S.ateliers[id] = S.ateliers[id] || { file: [], pret: [] };
  S.sources = S.sources || {}; for (const id of ORDRE_SOURCES) S.sources[id] = S.sources[id] || { t0: now() }; S.bateau = S.bateau || { etat: 'port' };
  while (S.parcelles.length < NB_PARCELLES_MAX) S.parcelles.push({ c: null, t0: 0 });
  Education.carnet(S);
  Build.normalize(S,terrainBuild);
  Living.verifierFiles(S);
  SG.migrer(S, absent); if (RG) { RG.init(S); RG.majPuce(); }
  pepites.length = 0; proPepite = rnd(8, 16);
  phase = 'jeu'; ancienNiv = S.niv; $('menu').classList.add('cache'); ['hud', 'commandes', 'barre', 'outils'].forEach(id => $(id).classList.remove('cache'));
  if (fx) try { fx.regler({ mode: mode === 'trankil' ? 'trankil' : 'probleme' }); fx.reinitialiser(); } catch (x) {}
  S.meteo.fin = Math.min(S.meteo.fin, now() + 20000); if (S.meteo.etat === 'orage' || S.meteo.etat === 'vent') S.meteo.etat = 'soleil';
  if (S.evt) { S.evt.actif = false; S.evt.prochain = now() + rnd(240, 360) * 1000; } $('bache').classList.add('cache'); $('bandeau').className = 'cache';
  initBetes(); initPassants(); majMarche(); remplirCommandes(); majHud(); majGraines(); majCommandes(); majTuto(); majJournee(); recadrerFerme(); if (AM) { AM.appliquer(); AM.debut(); }
  sauver();
  EV('debut'); appliquerMeteo(S.meteo.etat);
  if (!S.vu) { S.vu = true; setTimeout(() => toast('Ta fèrm est devenue grande ! Glisse le doigt sur le fond pour te déplacer, pince pour zoomer.', 5200), 1200); }
  const partieRetour = S;
  if (retour && absent > 45) setTimeout(() => {
    if (phase !== 'jeu' || S !== partieRetour) return;
    const mur = S.parcelles.filter(p => p.c && prog(p) >= 1).length, prets = ORDRE_ENCLOS.filter(id => S.enclos[id].etat === 'pret' && ENCLOS[id].niv <= S.niv).length;
    toast(`Bon retour ! ${mur ? mur + ' parcelle' + (mur > 1 ? 's sont mûres' : ' est mûre') : 'Rien n\'est mûr'}${prets ? ', ' + prets + ' enclos ont produit' : ''}.`, 4200);
  }, 700);
}
$('mode-trankil').onclick = () => demarrer('trankil');
$('mode-probleme').onclick = () => demarrer('probleme');
$('neuf-trankil').onclick = ev => { ev.stopPropagation(); if (!lire('trankil') || confirm('Recommencer une nouvelle ferme en mode tranquille ?')) demarrer('trankil', true); };
$('neuf-probleme').onclick = ev => { ev.stopPropagation(); if (!lire('probleme') || confirm('Recommencer une nouvelle ferme en mode problème ?')) demarrer('probleme', true); };
$('btnMenu').onclick = () => { audio(); buildCancel(); ouvrirMenu(); };
$('pastGrenier').onclick = () => { audio(); ouvrirStock(); };
$('btnMarche').onclick = () => { audio(); ouvrirMarche(); };
$('journee').onclick = () => { audio(); ouvrirMenu(); };
addEventListener('resize', redimensionner); addEventListener('orientationchange', () => setTimeout(redimensionner, 250));
addEventListener('pagehide', () => { sauver(); suspendreRendu(); coupeAmbiance(); }); addEventListener('pageshow', () => { if(!document.hidden){planifierRendu();if(phase==='jeu')lancerAmbiance();} }); document.addEventListener('visibilitychange', () => { if (document.hidden) { sauver(); suspendreRendu(); } else { mobileQuality.reset(); planifierRendu(); } });

// ------------------------------------------------------------- la grande saga (zones, sol vivant, eau, forêt, foyers, pêche, météo)
function majPuces() {
  if (!S || !S.eau) return; const e = S.eau, m = METEOS[S.meteo.etat] || METEOS.soleil;
  $('puceEau').innerHTML = `💧<b>${e.seaux}/${EAU.seaux[e.niv].cap}</b>`; $('puceMeteo').innerHTML = `${S.cyc ? '🌀' : m.emo}`; $('puceMeteo').title = S.cyc ? 'Cyclone' : m.nom;
}
const SG = creerSaga({
  S: () => S, now, rnd, choix, borne, toast, bulle, flotte, voler, centre, pulse, son, FX, EV, ACTION, ecran, ajouter, retirer, avoir, place, gagnerXP, gagnerPieces, majHud, majCommandes, majGraines, majJournee,
  etapeTuto, panneau, fermerPanneau, sauver, tuyaux, D, BAT, libre, MW, MH, PARC, parcPos, prog, reste, $, bruit: D.bruit, nbBetes, initBetes, appliquerMeteo, majPuces, etiquette, imgIcone, bullePastille, dansVue, vue,
  drag: () => drag, graine: () => graine, ctx: () => ctx, W: () => W, H: () => H, DPR: () => DPR,
  loc, sol, bill, get ISO() { return ISO; },
});
SG.init();
RG = creerRegles({
  S: () => S, phase: () => phase, now, rnd, choix, toast, gagnerPieces, gagnerXP, ajouter, flotte, place, parcPos, prog, nbParcelles, FX, ITEMS, CULTURES, graine: () => graine, setGraine: v => { graine = v; majGraines(); },
});
AM = creerAmelio({
  S: () => S, phase: () => phase, reglages, sauverReglages: () => { try { localStorage.setItem(CLE_REGL, JSON.stringify(reglages)); } catch (x) {} }, toile, drag: () => drag, monde,
  cam: () => ({ E, ox, oy, W, H, EF, ISO }), allerA, zoomer, graine: () => graine, setGraine: v => { graine = v; }, toucherParcelle, nbParcelles, prog, toast, son, FX,
  panneau, fermerPanneau, majGraines, sauver, now, lancerAmbiance, coupeAmbiance, ouvrirMenu, ASTUCES, MERCI, ORDRE_CULTURES, CULTURES, NIV_MAX, NB_PARCELLES_MAX,
  total, cap, choix, cle: CLE, parcPos, IA, importerSauvegarde,
});
/* Passerelle publique pour la couche de finition (finition.js) : bouton muet, Lé vré, album. */
window.FermeAPI = {
  etat: () => S, phase: () => phase, toast, panneau, fermerPanneau, ouvrirMenu, choix, now,
  son: () => !!reglages.son,
  basculerSon(v) {
    reglages.son = typeof v === 'boolean' ? v : !reglages.son;
    try { localStorage.setItem(CLE_REGL, JSON.stringify(reglages)); } catch (x) {}
    if (fx) try { fx.regler({ sons: reglages.son && !window.FERME_AUTONOME }); } catch (x) {}
    if (reglages.son) { audio(); lancerAmbiance(); } else coupeAmbiance();
    document.dispatchEvent(new CustomEvent('fp-son', { detail: reglages.son }));
    return reglages.son;
  },
  jouerSon: (k, vol, v) => { try { return jouer(k, vol, v); } catch (x) { return false; } },
  fx: () => fx, EV, FX,
  /* Passerelle pour kwfx-ferme-simple.js : le doigt qui montre, le but du moment, le panier surprise. */
  guide, majTuto, ecran, sousEcran, loc, get iso() { return ISO; }, parcPos, allerA, prog, nbParcelles: () => nbParcelles(S.niv), bat: id => BAT[id], decor: () => DECOR, gagnerPieces, gagnerXP, ajouter, avoir, xpNiveau: () => xpPourNiveau(S.niv), nouveautes, CULTURES, ITEMS, ORDRE_CULTURES, zoom: () => E, zoomFerme: () => EF, glisse: () => !!drag, graine: () => graine, sauver,
};
$('bandeau').onclick = () => SG.bandeauClic();
$('puceEau').onclick = () => { audio(); SG.ouvrirEau(); }; $('puceMeteo').onclick = () => { audio(); SG.ouvrirPrevisions(); }; $('btnDomaine').onclick = () => { audio(); SG.ouvrirDomaine(); };

// ------------------------------------------------------------- démarrage
redimensionner(); montrerMenu(); planifierRendu();
$('charge').remove(); window.PRET = true;
// RÈGLE ROUTES : aucun bâtiment (ni ruche) ne doit recouvrir une route. fp.routesCachees() doit renvoyer [].
const ROUTES_TOUTES = () => [{ pts: [[0, 417], [700, 408], [1400, 418], [2100, 430], [3600, 419]], l: 58 }, { pts: [[1240, 440], [1240, 930], [1240, 2200]], l: 42 }, { pts: [[1240, 930], [700, 930], [575, 972]], l: 32 }, { pts: [[700, 440], [700, 930]], l: 30 }, { pts: [[1240, 930], [1800, 930], [2000, 1200], [2100, 1330]], l: 32 }, { pts: [[1010, 930], [1010, 1250]], l: 26 }, ...ROUTES_NEUVES.map(r => ({ pts: r.pts, l: r.l }))];
function routesCachees(m = 0) {
  const o = [], R = empreintes().filter(e => e.k === 'bat' && !['stands-marche', 'cascade'].includes(e.id) && !e.id.startsWith('parc-') && !e.ell);
  for (const rt of ROUTES_TOUTES()) { const demi = rt.l / 2 - 4 - m; for (let i = 0; i < rt.pts.length - 1; i++) { const [x0, y0] = rt.pts[i], [x1, y1] = rt.pts[i + 1], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 8));
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; for (const r of R) if (x > r.x0 - demi && x < r.x1 + demi && y > r.y0 - demi && y < r.y1 + demi) { const s = r.id + ' sur route'; if (!o.includes(s)) o.push(s); } } } }
  return o;
}
// RÈGLE ANTI-COLLISION : l'emprise visible de chaque bâtiment, lieu, parc et champ. fp.collisions() doit renvoyer [].
function empreintes() {
  const R = [], add = (id, k, x0, y0, x1, y1) => R.push({ id, k, x0, y0, x1, y1 });
  for (const id in BAT) { const b = BAT[id]; if (['mare', 'cabris', 'poulailler', 'etable', 'bassin', 'bateau', 'filet1', 'filet2'].includes(id) && id !== 'poulailler' && id !== 'etable' && id !== 'mare' && id !== 'cabris') continue; add(id, 'bat', b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y + 24); }
  for (const [id, L] of [['eglise', EGLISE], ['mosquee', MOSQUEE], ['temple', TEMPLE]]) add(id, 'bat', L.x - L.w / 2, L.y - 230, L.x + L.w / 2, L.y + 6);
  add('cascade', 'bat', 420 - 150, 985 - 158, 420 + 140, 985 + 34);
  add('boutique', 'bat', BOUTIQUE.x - 100, BOUTIQUE.y - 112, BOUTIQUE.x + 170, BOUTIQUE.y + 4);
  add('stands-marche', 'bat', MARCHE.x - 230, MARCHE.y - 98, MARCHE.x + 230, MARCHE.y + 10);
  R.push({ id: 'place-marche', k: 'bat', ell: true, cx: MARCHE.x, cy: MARCHE.y + 95, rx: 340, ry: 120, x0: MARCHE.x - 340, y0: MARCHE.y - 25, x1: MARCHE.x + 340, y1: MARCHE.y + 215 });
  KAZ_X.forEach((x, i) => { const W = D.KAZ_STYLES[i % D.KAZ_STYLES.length].W; add('kaz' + i, 'bat', x - W / 2, KAZ_Y - 130, x + W / 2, KAZ_Y + 6); });
  for (const id in COMMERCES) { const b = COMMERCES[id]; add(id, 'bat', b.x - b.w / 2, b.y - 190, b.x + b.w / 2, b.y + 6); }
  for (const p of PARCS_FLEURIS) add('parc-' + p.id, 'bat', p.x - p.rx, p.y - p.ry - 10, p.x + p.rx, p.y + p.ry + 20);
  PARC_ZONES.forEach((z, i) => add('champs' + i, 'champ', z.x0 - PARC.w / 2, z.y0 - PARC.h / 2, z.x0 + 3 * PARC.dx + PARC.w / 2, z.y0 + 2 * PARC.dy + PARC.h / 2));
  CHAMPS_VIVRIERS.forEach((f, i) => add('vivrier' + i, 'champ', f.x0, f.y0, f.x1, f.y1));
  CHAMPS_CANNE.forEach((f, i) => add('canne' + i, 'champ', f.x0, f.y0, f.x1, f.y1));
  return R;
}
function collisions(m = 4) {
  const R = empreintes(), o = [];
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.k === 'champ' && b.k === 'champ') continue; const mm = a.k === 'champ' || b.k === 'champ' ? -30 : m;
    if (a.ell || b.ell) { const e = a.ell ? a : b, r = a.ell ? b : a; if (e.id === 'place-marche' && r.id === 'stands-marche') continue; const nx = Math.max(r.x0 - mm, Math.min(e.cx, r.x1 + mm)), ny = Math.max(r.y0 - mm, Math.min(e.cy, r.y1 + mm)); if (((nx - e.cx) / e.rx) ** 2 + ((ny - e.cy) / e.ry) ** 2 < 1) o.push(a.id + ' x ' + b.id); continue; }
    if (a.x0 < b.x1 + mm && a.x1 > b.x0 - mm && a.y0 < b.y1 + mm && a.y1 > b.y0 - mm) o.push(a.id + ' x ' + b.id); }
  return o;
}
if (TEST) window.fp = { collisions, empreintes, routesCachees, routesToutes: ROUTES_TOUTES, lampesSurObjets: () => (VIE.lamp || []).map(l => [Math.round(l.x), Math.round(l.y), lampeSurObjet(l.x, l.y)]).filter(q => q[2] && !String(q[2]).startsWith('parc-')), ouvrirCommandes, carnetVillage, audit: () => { PLACE.passe(); return PLACE.audit(); }, nbDecor: () => DECOR.length,
  get OUV() { return OUV; }, get VIE() { return VIE; }, libre, dansMer, CC: CHAMPS_CANNE, get passants() { return passants; },
  get S() { return S; }, get SG() { return SG; }, get IA() { return IA; }, get AM() { return AM; }, get RG() { return RG; }, parcPos, get E() { return E; }, get ox() { return ox; }, get oy() { return oy; }, get graine() { return graine; }, centrerSur, allerA, placerCam: (e, x, y) => { const c = centreVue(); poserCam(camSur(x, y, c.x, c.y, e)); }, majPuces, get phase() { return phase; }, demarrer, avancer: s => { decalage += s * 1000; }, toucherParcelle, toucherEnclos, ouvrirAtelier, ouvrirMarche, ouvrirStock, ouvrirMenu, livrer, finDeJournee, lancerRecette,
  gagnerXP, gagnerPieces, ajouter, set graine(v) { graine = v; majGraines(); }, majTout: () => { majHud(); majGraines(); majCommandes(); }, remplirCommandes, appliquerMeteo, fond, get E() { return E; }, get ox() { return ox; }, get oy() { return oy; }, get EF() { return EF; }, get EMIN() { return EMIN; }, get vue() { return vue; }, poserCam, allerA, zoomer, cibles, pepites, BAT, parcPos, toucherSource, toucherBateau, partirPecher, collecterBateau, cibleSous, activer, ramasserPepite, secouer, parlerPassant, allerPret, dessinerMini, ecran, sousEcran, loc, bill, sol, get ISO() { return ISO; }, fermerPanneau, niveauGagne, DECOR, passants,
};
