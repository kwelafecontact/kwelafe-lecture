// =====================================================================
// PLAS PÉI : place les villes de La Réunion sur la carte
//
// La carte de l'île (relief, mer, nuages qui passent) est vue un peu de biais. Un nom s'affiche :
// le joueur pose son repère, valide, et voit où se trouve vraiment le lieu.
// Plus on réussit, plus on monte de niveau : grandes villes, 24 communes, cirques et sommets,
// villages et îlets, bords de mer, puis lieux-dits et quartiers. Après le dernier chapitre,
// le Tour de l'île continue sans fin. Un défi du jour, un carnet de lieux, des letchis précieux.
//
// Le moteur d'effets KwFX s'occupe des effets et des sons ; iakwfx veille sur la qualité.
// Deux ambiances : « Mi vé zoué trankil » (zone d'indice, zone de réussite large, pas de vies)
// et « Mi rode problèm » (indice payé, zone étroite, trois vies).
// =====================================================================
import { THREE, anime, ease, son, ui, stock, surAppui, protegerZones } from '../commun/kwelafe.js';
import { brancherLetchis } from '../commun/letchis-jeu.js';
import { cadencePrecieux } from '../commun/letchi-precieux.js';
import { creerMonument, SYMBOLES } from './monuments.js';
import { LIEUX, CHAPITRES, NIVEAUX, TYPES, QUESTIONS, niveauInfini, niveauDuJour, niveauRevision, regionTexte, rangPour } from './donnees.js';
import {
  monde, scene, camera, canvas, PITCH, temps, chargerImage, chargerTexture, construireTerrain, construireMer,
  cam, calculerCadrage, allerVers, vueIle, majCamera, pointerSol, versEcran, distanceKm,
  creerRepere, creerDrapeau, creerZone, creerLigne, poserSurSol, surf, creerLimites, communeSous,
  tracerLigne, altitudeM, disposer, lancerOnde, creerVolcan, creerBateaux, creerOiseau, majVie,
} from './monde.js';

const DEBUG = new URLSearchParams(location.search).has('debug');
const ROUGE = '#ff4d3d', VERT = '#2fd16a', OR = '#ffc928', ORANGE = '#ff9a2e';
const MODES = {
  trankil: { nom: 'Mi vé zoué trankil', texte: 'Zone d’indice, zone de réussite large, pas de vies', tol: 1.25, vies: 0 },
  probleme: { nom: 'Mi rode problèm', texte: 'Indice payé, zone étroite, trois vies', tol: 0.85, vies: 3 },
};
const MAX_PRECIEUX = 3;                            // letchis précieux par niveau
const fmtKm = d => (d < 10 ? d.toFixed(1) : String(Math.round(d))).replace('.', ',') + ' km';

// ---------------------------------------------------------------------
// Sauvegarde (sur l'appareil)
// ---------------------------------------------------------------------
const prog = Object.assign({ mode: 'trankil', etoiles: { trankil: {}, probleme: {} }, trouves: {}, record: { trankil: 0, probleme: 0 }, jour: null, parties: 0, infini: 1, stats: {}, recordNiveau: { trankil: {}, probleme: {} }, serieJours: { dernier: null, n: 0 }, gaucher: false, maitres: 0, limites: true }, stock.lire('plas-prog', {}));
prog.etoiles = Object.assign({ trankil: {}, probleme: {} }, prog.etoiles);
prog.record = Object.assign({ trankil: 0, probleme: 0 }, prog.record);
prog.recordNiveau = Object.assign({ trankil: {}, probleme: {} }, prog.recordNiveau);
prog.stats = prog.stats || {}; prog.serieJours = prog.serieJours || { dernier: null, n: 0 };
const sauver = () => stock.ecrire('plas-prog', prog);
const etoilesDe = (mode, n) => (prog.etoiles[mode] || {})[n] || 0;
const totalEtoiles = mode => Object.values(prog.etoiles[mode] || {}).reduce((s, v) => s + (v | 0), 0);
const maxDebloque = mode => { let n = 1; while (n <= NIVEAUX.length && etoilesDe(mode, n) >= 1) n++; return n; };  // NIVEAUX.length + 1 = Tour de l'île ouvert
const jourReunion = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
const hier = () => new Date(Date.now() + 4 * 3600e3 - 86400e3).toISOString().slice(0, 10);
/** Les lieux que le joueur rate le plus (au moins un essai, moins de 60 % de réussite), du plus difficile au moins difficile. */
const faibles = () => Object.entries(prog.stats).filter(([id, v]) => LIEUX[id] && v[0] >= 1 && v[1] / v[0] < 0.6).sort((a, b) => (b[1][0] - b[1][1]) - (a[1][0] - a[1][1])).map(e => e[0]);
const medaille = n => (n >= 6 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
const nbDecouverts = () => Object.keys(prog.trouves).filter(id => LIEUX[id] && prog.trouves[id] > 0).length;

// ---------------------------------------------------------------------
// État de la partie
// ---------------------------------------------------------------------
let fx = null, IA = null, lt = null;
let phase = 'chargement';                // chargement | menu | jeu | pose | revele | fin
let etat = null;                         // la partie en cours
let modeMain = false;                    // 1 doigt = déplacer la carte
let repere = null, repereSol = null;     // le repère du joueur et sa position {x, z}
let zoneIndice = null, resultat = null;  // objets 3D du tour en cours
const traces = [];                       // drapeaux gardés sur la carte pendant le niveau
const etiquettes = [];                   // noms affichés sur la carte : { el, x, z, h }

function J(nom, opts) { if (fx) try { fx.joue(nom, opts); } catch (e) { /* rien */ } }
function E(type, opts) { if (!fx) return null; try { fx.regler({ sons: son.actif() }); return fx.evenement(type, opts); } catch (e) { return null; } }
const tolerance = l => Math.max(0.9, l.r * etat.niv.echelle * MODES[etat.mode].tol);

// ---------------------------------------------------------------------
// L'interface : feuille de style, panneau du bas, boutons de la carte
// ---------------------------------------------------------------------
const css = document.createElement('style');
css.textContent = `
.pp-bas{position:fixed;z-index:11;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 2*var(--marge) - 12px));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 64px);display:none;flex-direction:column;gap:8px;pointer-events:none}
.pp-bas.on{display:flex}.pp-bas>*{pointer-events:auto}
.pp-carte{background:var(--verre);border:1.5px solid rgba(255,255,255,.2);border-radius:22px;padding:10px 14px 11px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 10px 30px rgba(0,0,0,.35);display:flex;align-items:center;gap:12px}
.pp-qtxt{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.pp-type{font:700 14px var(--corps);opacity:.85;text-transform:uppercase;letter-spacing:.06em}
.pp-nom{font:800 clamp(24px,6vw,32px)/1.05 var(--titre);color:var(--jaune);text-shadow:0 2px 0 rgba(0,0,0,.35)}
.pp-indice{font:600 15px var(--corps);opacity:.92;min-height:0}
.pp-rond{width:48px;height:48px;border-radius:50%;border:1.5px solid rgba(255,255,255,.25);background:var(--verre);color:var(--texte);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:0}
.pp-rond.on{border-color:var(--jaune);box-shadow:0 0 14px rgba(255,201,40,.6);color:var(--jaune)}
.pp-rond svg{width:24px;height:24px}
.pp-rond:active{transform:scale(.94)}
.pp-ligne{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 8px}
.pp-points{display:flex;gap:6px;flex-wrap:wrap}
.pp-pt{width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.4);font:800 12px/16px var(--corps);text-align:center;color:#fff}
.pp-pt.ici{border-color:var(--jaune);box-shadow:0 0 8px var(--jaune);background:rgba(255,201,40,.35)}
.pp-pt.ok{background:#2fd16a;border-color:#b6ffd0}.pp-pt.pile{background:var(--jaune);border-color:#fff3b0;color:#4a3000}.pp-pt.rate{background:#e8402a;border-color:#ffb3a6}
.pp-vies{font-size:22px;letter-spacing:3px;text-shadow:0 2px 6px rgba(0,0,0,.5)}.pp-vies .perdue{opacity:.25;filter:grayscale(1)}
.pp-res{display:none;background:var(--verre);border:1.5px solid rgba(255,255,255,.2);border-radius:22px;padding:10px 14px 12px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 10px 30px rgba(0,0,0,.35)}
.pp-res b{display:block;font:800 22px/1.1 var(--titre);color:var(--jaune)}
.pp-res.pile b,.pp-res.bon b{color:#7dffb0}.pp-res.rate b{color:#ffb09e}
.pp-res span{display:block;font:600 15px/1.35 var(--corps);margin-top:3px}
.pp-res .pp-pts{font:800 18px var(--titre);color:#fff}
.pp-actions{display:flex;justify-content:center}
.pp-grand{font:800 20px var(--titre);color:#1a1200;cursor:pointer;background:linear-gradient(180deg,#ffe066,#ffb703);border:0;border-radius:18px;min-height:54px;min-width:min(100%,260px);padding:0 22px;box-shadow:0 6px 0 #c47f00,0 10px 24px rgba(0,0,0,.3);display:none}
.pp-grand:active{transform:translateY(4px);box-shadow:0 2px 0 #c47f00}
.pp-bas[data-phase=jeu] .pp-qtxt,.pp-bas[data-phase=pose] .pp-qtxt{display:flex}
.pp-bas[data-phase=pose] .pp-valider{display:block}
.pp-bas[data-phase=revele] .pp-suite{display:block}
.pp-bas[data-phase=revele] .pp-res{display:block}
.pp-bas[data-phase=revele] .pp-carte{display:none}
.pp-outils{position:fixed;z-index:11;right:var(--marge);top:50%;transform:translateY(-50%);display:none;flex-direction:column;gap:14px}
.pp-outils.on{display:flex}
.pp-eti{position:fixed;left:0;top:0;z-index:9;pointer-events:none;white-space:nowrap;font:800 15px var(--corps);color:#fff;background:rgba(10,24,50,.78);border:2px solid var(--c,#2fd16a);border-radius:999px;padding:3px 10px;transform:translate(-50%,-130%);text-shadow:0 1px 2px #000;will-change:transform}
.pp-eti.petit{font-size:14px;opacity:.9}
.pp-letchi{position:fixed;z-index:40;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;filter:drop-shadow(0 0 12px rgba(255,90,140,.95));will-change:transform,left,top}
.pp-menu{width:min(480px,100%)}
@media (max-height:760px){.pp-menu .k-boutons{position:static;background:none;padding:0;margin-top:10px}.pp-menu h2{margin:2px 0 6px;font-size:15px}.pp-mode small{display:none}.pp-mode{min-height:48px}}
.pp-modes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 12px}
.pp-mode{font:800 16px var(--titre);color:var(--texte);background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.22);border-radius:16px;min-height:58px;padding:6px 8px;cursor:pointer;line-height:1.1}
.pp-mode small{display:block;font:600 12.5px var(--corps);opacity:.85;margin-top:3px}
.pp-mode.on{border-color:var(--jaune);background:rgba(255,201,40,.18);box-shadow:0 0 16px rgba(255,201,40,.35)}
.pp-sel{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;gap:8px;margin:8px 0}
.pp-sauts{display:flex;justify-content:center;gap:10px;margin:0 0 6px}.pp-saut{border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#fff;border-radius:999px;padding:6px 14px;font:700 13px var(--corps);cursor:pointer}.pp-saut[disabled]{opacity:.28}
.pp-fleche{width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font:800 28px/1 var(--titre);cursor:pointer;padding:0 0 4px}
.pp-fleche[disabled]{opacity:.28}
.pp-niv{background:rgba(255,255,255,.08);border-radius:18px;padding:10px 8px}
.pp-niv small{display:block;font:700 14px var(--corps);opacity:.85}
.pp-niv b{display:block;font:800 30px/1.1 var(--titre);color:var(--jaune)}
.pp-niv .e3{font-size:28px;letter-spacing:5px;color:rgba(255,255,255,.22)}.pp-niv .e3 i{font-style:normal}.pp-niv .e3 i.on{color:var(--jaune);text-shadow:0 0 12px rgba(255,201,40,.8)}
.pp-pied{font:600 14px var(--corps);opacity:.85;margin-top:10px}
.pp-carnet h3{margin:14px 0 6px;font:800 17px var(--titre);color:var(--jaune);text-align:left}
.pp-grille{display:flex;flex-wrap:wrap;gap:6px}
.pp-lieu{font:700 14px var(--corps);padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.2);color:rgba(255,255,255,.55)}
.pp-lieu.m1{color:#fff;border-color:#cd7f32;background:rgba(205,127,50,.22)}.pp-lieu.m2{color:#fff;border-color:#d8dde6;background:rgba(216,221,230,.2)}.pp-lieu.m3{color:#fff;border-color:var(--jaune);background:rgba(255,201,40,.25)}
.pp-recap{font-size:22px;letter-spacing:3px;margin:6px 0}
@media (max-height:520px){.pp-bas{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 60px);width:min(520px,calc(100vw - 150px))}.pp-nom{font-size:22px}.pp-grand{min-height:48px}.pp-outils{gap:12px}.pp-rond{width:46px;height:46px}.pp-res b{font-size:19px}}
@media (max-height:600px){.pp-menu h2{display:none}.pp-menu h1{font-size:26px;margin:0 0 4px}.pp-mode{min-height:46px;font-size:15px}.pp-mode small{display:none}.pp-modes{margin:4px 0 6px}.pp-sel{margin:4px 0}.pp-niv{padding:4px 8px}.pp-niv b{font-size:24px}.pp-niv .e3{font-size:22px}.pp-pied{margin-top:6px;font-size:12.5px}.pp-menu .k-bouton{min-height:44px}}
@media (max-height:520px){.pp-outils.on{display:grid;grid-template-columns:auto auto}}
@media (max-height:600px){.pp-menu .k-boutons{display:grid;grid-template-columns:1fr 1fr;gap:10px;position:static;background:none;padding:0}.pp-menu .k-boutons>:first-child{grid-column:1/-1}.pp-menu .k-bouton{min-height:42px;font-size:15px}.pp-stat,.pp-bascule,.pp-menu p{display:none}.pp-pied{display:none}.pp-menu h1{font-size:22px;margin:0 0 2px}.pp-mode{min-height:40px;padding:4px 6px}.pp-niv .e3,.pp-niv small:last-child,.pp-menu h1{display:none}.pp-sel{margin:10px 0 8px}.pp-modes{margin:4px 0 12px!important}.pp-niv{padding:4px 8px}.k-voile.pp-v{padding-top:56px;padding-bottom:62px}}
@media (max-width:420px){.pp-nom{font-size:24px}}
.pp-bas{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
.pp-outils{right:calc(var(--marge) + env(safe-area-inset-right))}
.pp-outils.gauche{right:auto;left:calc(var(--marge) + env(safe-area-inset-left))}
.pp-grand{min-height:58px}
.pp-valider{animation:pp-respire 1.8s ease-in-out infinite}
@keyframes pp-respire{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}
.pp-nom.neuf{animation:pp-entre .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes pp-entre{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
.pp-annule{display:none;align-self:center;margin-top:12px;font:700 15px var(--corps);color:#fff;background:rgba(10,24,50,.7);border:1.5px solid rgba(255,255,255,.3);border-radius:999px;min-height:44px;padding:0 18px;cursor:pointer}
.pp-bas[data-phase=pose] .pp-annule{display:inline-flex;align-items:center}
.pp-badge{position:absolute;right:-4px;top:-4px;min-width:20px;height:20px;border-radius:10px;background:var(--jaune);color:#4a3000;font:800 12px/20px var(--corps);text-align:center;display:none}
.pp-bi{position:relative}.pp-bi[data-n="1"] .pp-badge,.pp-bi[data-n="2"] .pp-badge,.pp-bi[data-n="3"] .pp-badge{display:block}
.pp-vies .nouvelle{animation:pp-perdre .5s}
@keyframes pp-perdre{0%{transform:scale(1.5)}100%{transform:scale(1)}}
.pp-boussole{position:fixed;z-index:10;left:calc(var(--marge) + env(safe-area-inset-left));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 150px);width:54px;height:54px;pointer-events:none;opacity:.9;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5));display:none}
.pp-boussole.on{display:block}
.pp-echelle{position:fixed;z-index:10;left:calc(var(--marge) + env(safe-area-inset-left));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 120px);display:none;font:700 13px var(--corps);color:#fff;text-shadow:0 1px 3px #000;pointer-events:none}
.pp-echelle.on{display:block}.pp-echelle i{display:block;height:6px;border:2px solid #fff;border-top:0;margin-top:2px;box-shadow:0 2px 4px rgba(0,0,0,.5)}
.pp-eti.mer{background:none;border:0;font-style:italic;font-size:17px;letter-spacing:.18em;color:rgba(255,255,255,.7);text-transform:uppercase;transition:opacity .4s}
.pp-eti.alt{border-color:#9fd3f0;font-size:13px;padding:2px 8px}
.pp-eti.ex{font-size:13px;opacity:.95}
.pp-aide{font:600 14px var(--corps);color:#fff;background:rgba(10,24,50,.72);border-radius:14px;padding:6px 12px;text-align:center}
.pp-bas[data-phase=explorer] .pp-carte,.pp-bas[data-phase=explorer] .pp-ligne,.pp-bas[data-phase=explorer] .pp-actions>.pp-valider,.pp-bas[data-phase=explorer] .pp-suite{display:none}
.pp-bas[data-phase=explorer] .pp-res{display:block}
.pp-bas[data-phase=explorer] .pp-aide{display:block}
.pp-aide{display:none}
.pp-stat{font:600 14px var(--corps);opacity:.9;margin:2px 0}
.pp-lieu.faible{border-style:dashed;border-color:#ff9a8a}
.pp-res:empty{display:none!important}
.pp-bascule{font:700 14px var(--corps);color:#fff;background:none;border:0;text-decoration:underline;cursor:pointer;opacity:.8;margin-top:6px;min-height:40px}
`;
document.head.appendChild(css);

ui.init({ titre: 'Plas Péi' });
const bSon = document.querySelector('.k-btn-rond'); if (bSon) { bSon.setAttribute('aria-label', 'Son'); bSon.title = 'Son'; }
ui.stat('niveau', 'Niveau', '1');
ui.stat('score', 'Points', '0');
ui.stat('serie', 'Série', '0');

const bas = ui.el('div', 'pp-bas');
bas.innerHTML = `
  <div class="pp-carte">
    <div class="pp-qtxt"><small class="pp-type"></small><b class="pp-nom"></b><span class="pp-indice"></span></div>
    <button class="pp-rond pp-bi zone-interactive" aria-label="Indice" title="Indice"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/></svg><span class="pp-badge"></span></button>
  </div>
  <div class="pp-ligne"><div class="pp-points"></div><div class="pp-vies"></div></div>
  <div class="pp-aide"></div>
  <div class="pp-res" role="status" aria-live="polite"></div>
  <div class="pp-actions"><button class="pp-grand pp-valider zone-interactive" aria-label="Valider la position du repère">C’est là !</button><button class="pp-grand pp-suite zone-interactive">Suite</button></div>
  <button class="pp-annule zone-interactive" aria-label="Retirer le repère">Retirer le repère</button>`;
const outils = ui.el('div', 'pp-outils');
const SVG = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  limites: '<path d="M4 8l6-4 8 2 2 7-5 7-8-1-4-6z"/><path d="M10 4l2 8 8-1M12 12l-3 8"/>',
  moins: '<path d="M5 12h14"/>',
  centre: '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  cible: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  main: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v8c0 3.5-2.2 6-5.500 6-2.700 0-4-1.200-5.500-3.500L4.500 13.500a1.500 1.500 0 0 1 2.500-1.700L8 13"/>',
};
const icone = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${SVG[n]}</svg>`;
outils.innerHTML = [['menu', 'Pause et menu'], ['plus', 'Zoom avant'], ['moins', 'Zoom arrière'], ['centre', 'Voir toute l’île'], ['cible', 'Retrouver mon repère'], ['limites', 'Limites des villes'], ['main', 'Déplacer la carte']]
  .map(([n, nom]) => `<button class="pp-rond zone-interactive" data-a="${n}" aria-label="${nom}" title="${nom}">${icone(n)}</button>`).join('');
const eti = ui.el('div', 'pp-etiquettes');
const boussole = ui.el('div', 'pp-boussole', '<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="25" fill="rgba(10,24,50,.6)" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M27 7 32 27 27 24 22 27Z" fill="#ff4d3d"/><path d="M27 47 22 27 27 30 32 27Z" fill="#fff"/><text x="27" y="20" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="sans-serif">N</text></svg>');
const echelle = ui.el('div', 'pp-echelle', '<span></span><i></i>');
document.body.append(bas, outils, eti, boussole, echelle);
outils.classList.toggle('gauche', !!prog.gaucher);
protegerZones();

const $ = s => bas.querySelector(s);
// Limites des villes : visibles pendant que le joueur cherche où poser son repère, la commune sous le repère s'illumine.
let limites = null;
function majLimites() {
  if (!limites) return;
  limites.visible = prog.limites !== false && (phase === 'jeu' || phase === 'pose');
  limites.userData.choisir(repereSol ? communeSous(repereSol.x, repereSol.z) : null);
  const b = outils.querySelector('[data-a=limites]'); if (b) { b.classList.toggle('on', prog.limites !== false); b.setAttribute('aria-pressed', prog.limites !== false ? 'true' : 'false'); }
}
function basculerLimites() { prog.limites = prog.limites === false; sauver(); majLimites(); }
surAppui($('.pp-valider'), () => { J('clic'); valider(); });
surAppui($('.pp-suite'), () => suivant());
surAppui($('.pp-bi'), () => { if (phase === 'jeu' || phase === 'pose') afficherIndice(false); });
surAppui($('.pp-annule'), () => { if (phase === 'pose') { retirerRepere(); phase = 'jeu'; majPhase(); son.clic(); } });
outils.querySelectorAll('button').forEach(b => surAppui(b, () => {
  const a = b.dataset.a;
  if (a === 'menu') { if (phase === 'jeu' || phase === 'pose' || phase === 'revele') ouvrirPause(); else if (phase === 'explorer') ouvrirMenu(); }
  else if (a === 'plus') allerVers(cam.gx, cam.gz, cam.gd / 1.6);
  else if (a === 'moins') allerVers(cam.gx, cam.gz, cam.gd * 1.6);
  else if (a === 'centre') vueIle();
  else if (a === 'cible') {
    if (repereSol) allerVers(repereSol.x, repereSol.z, Math.min(cam.gd, cam.dFit * 0.5), PITCH, true);
    else if (zoneIndice) allerVers(zoneIndice.position.x, zoneIndice.position.z, Math.min(cam.gd, cam.dFit * 0.6), PITCH, true);
    else vueIle();
  }
  else if (a === 'main') { modeMain = !modeMain; b.classList.toggle('on', modeMain); }
  else if (a === 'limites') basculerLimites();
  J('clic');
  if (a !== 'main') son.clic();
}));

// ---------------------------------------------------------------------
// Les gestes : un doigt pose le repère (ou déplace la carte), deux doigts zooment et déplacent
// ---------------------------------------------------------------------
const doigts = new Map();
let geste = null, pince = null;
const decalageDoigt = type => (type === 'mouse' ? 0 : 76);   // le repère se place au-dessus du doigt

function appliquerCameraTout() {                       // positionne la caméra sur les valeurs courantes, sans glisser
  const sp = Math.sin(cam.pitch), cp = Math.cos(cam.pitch);
  camera.position.set(cam.x, cam.d * sp, cam.z + cam.d * cp); camera.lookAt(cam.x, 0, cam.z); camera.updateMatrixWorld();
}
function deplacerCamera(dx, dz) { cam.x += dx; cam.z += dz; cam.gx += dx; cam.gz += dz; allerVers(cam.gx, cam.gz); cam.x = Math.max(Math.min(cam.x, cam.gx + 50), cam.gx - 50); }
function zoomer(facteur) { cam.d *= facteur; cam.gd = Math.max(cam.dMin, Math.min(cam.dFit * 1.08, cam.gd * facteur)); cam.d = Math.max(cam.dMin, Math.min(cam.dFit * 1.08, cam.d)); }
function tirer(avant, apres) {                         // fait glisser la carte pour que le point sous « avant » se retrouve sous « apres »
  const a = pointerSol(avant.x, avant.y), b = pointerSol(apres.x, apres.y);
  if (a && b) deplacerCamera(a.x - b.x, a.z - b.z);
}
let visee = null, etiqAlt = null, attente = null;           // réticule de précision, altitude, mouvement du doigt en attente
function poserRepereSous(e, type) {
  const p = pointerSol(e.clientX, e.clientY, decalageDoigt(type));
  if (!p) return;
  const premier = !repere;
  repereSol = p;
  if (!repere) { repere = creerRepere(ROUGE); scene.add(repere); }
  poserSurSol(repere, p.x, p.z);
  majVisee(); majLimites();
  if (premier) {
    repere.userData.pop = 1;
    J('clic'); son.pose(); celebrer(p, 8, '#ffd0c8');
    lancerOnde(p.x, p.z, 0xffd0c8, Math.max(0.8, cam.d * 0.03), 0.5);
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (err) { /* rien */ } }
  }
}
/** Le réticule montre la largeur de la zone de réussite autour du repère ; l'altitude s'affiche en mode tranquille. */
function majVisee() {
  if (!repereSol || !etat) return;
  if (!visee) { visee = creerZone('#ffffff', 0.06); scene.add(visee); }
  const t = tolerance(etat.lieu); visee.scale.set(t, t, t); poserSurSol(visee, repereSol.x, repereSol.z, 0.12);
  if (etat.mode === 'trankil') {
    if (!etiqAlt) etiqAlt = ajouterEtiquette('', repereSol.x, repereSol.z, '#9fd3f0', true, 'alt');
    etiqAlt.x = repereSol.x; etiqAlt.z = repereSol.z; etiqAlt.h = 0;
    const a = altitudeM(repereSol.x, repereSol.z); etiqAlt.el.textContent = a > 5 ? 'altitude ≈ ' + a.toLocaleString('fr-FR') + ' m' : 'au niveau de la mer';
  }
}
function retirerVisee() {
  if (visee) { scene.remove(visee); disposer(visee); visee = null; }
  if (etiqAlt) { retirerEtiquette(etiqAlt); etiqAlt = null; }
}
canvas.addEventListener('pointerdown', e => {
  if (phase === 'chargement') return;
  canvas.setPointerCapture(e.pointerId);
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
  if (doigts.size === 2) {                            // deux doigts : on annule le repère en cours de glisser, on zoome
    if (geste && geste.mode === 'pin') { if (geste.avant) { repereSol = geste.avant; if (repere) poserSurSol(repere, geste.avant.x, geste.avant.z); } else { retirerRepere(); } }
    geste = null;
    const [a, b] = [...doigts.values()];
    pince = { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  } else if (doigts.size === 1) {
    inertie.x = inertie.z = 0;
    const pose = (phase === 'jeu' || phase === 'pose') && !modeMain && e.button === 0;
    geste = { mode: pose ? 'pin' : 'pan', avant: repereSol ? { ...repereSol } : null, type: e.pointerType, t0: performance.now(), x0: e.clientX, y0: e.clientY, bouge: 0 };
    if (pose) { poserRepereSous(e, e.pointerType); if (phase === 'jeu') { phase = 'pose'; majPhase(); } }
  }
});
canvas.addEventListener('pointermove', e => {
  const d = doigts.get(e.pointerId); if (!d) return;
  const avant = { x: d.x, y: d.y }; d.x = e.clientX; d.y = e.clientY;
  if (doigts.size >= 2 && pince) {
    const [a, b] = [...doigts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (dist > 10 && pince.dist > 10) { zoomer(pince.dist / dist); appliquerCameraTout(); }
    tirer({ x: pince.mx, y: pince.my }, { x: mx, y: my });
    appliquerCameraTout();
    pince = { dist, mx, my };
  } else if (geste && geste.mode === 'pin') attente = { clientX: e.clientX, clientY: e.clientY, type: geste.type };   // traité une seule fois par image
  else if (geste && geste.mode === 'pan') {
    geste.bouge += Math.hypot(d.x - avant.x, d.y - avant.y);
    const a = pointerSol(avant.x, avant.y), b = pointerSol(d.x, d.y);
    if (a && b) { const dx = a.x - b.x, dz = a.z - b.z, dt = Math.max(0.008, (performance.now() - (geste.tm || geste.t0)) / 1000); deplacerCamera(dx, dz); inertie.x = dx / dt * 0.6 + inertie.x * 0.4; inertie.z = dz / dt * 0.6 + inertie.z * 0.4; geste.tm = performance.now(); }
    appliquerCameraTout();
  }
});
function finDoigt(e) {
  const d = doigts.get(e.pointerId); if (!d) return;
  doigts.delete(e.pointerId);
  if (doigts.size < 2) pince = null;
  if (geste && geste.mode === 'pin' && doigts.size === 0) {
    const haut = bas.getBoundingClientRect().top;
    if (e.type === 'pointercancel' || (bas.classList.contains('on') && e.clientY > haut)) {      // relâché sur le panneau : on annule
      if (geste.avant) { repereSol = geste.avant; poserSurSol(repere, geste.avant.x, geste.avant.z); } else { retirerRepere(); phase = 'jeu'; majPhase(); }
    } else if (repereSol) { son.pop(); J('clic'); }
  }
  if (geste && geste.mode === 'pan' && doigts.size === 0) {
    const bref = performance.now() - geste.t0 < 320 && geste.bouge < 10;
    if (bref) {                                         // un simple toucher : double-toucher = zoom, sinon info (mode explorer)
      inertie.x = inertie.z = 0;
      const p = pointerSol(e.clientX, e.clientY), maintenant = performance.now();
      if (dernierToucher && maintenant - dernierToucher.t < 340 && Math.hypot(e.clientX - dernierToucher.x, e.clientY - dernierToucher.y) < 40 && p) { allerVers(p.x, p.z, cam.gd / 2); dernierToucher = null; }
      else { dernierToucher = { t: maintenant, x: e.clientX, y: e.clientY }; if (phase === 'explorer' && p) infoExplorer(p); }
    } else if (performance.now() - (geste.tm || 0) > 90) { inertie.x = inertie.z = 0; }      // le doigt s'est arrêté avant de lâcher : pas d'élan
  }
  if (doigts.size === 0) geste = null;
}
const inertie = { x: 0, z: 0 };
let dernierToucher = null;
canvas.addEventListener('pointerup', finDoigt);
canvas.addEventListener('pointercancel', finDoigt);
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const avant = pointerSol(e.clientX, e.clientY);
  zoomer(Math.exp(e.deltaY * 0.0012)); appliquerCameraTout();
  const apres = pointerSol(e.clientX, e.clientY);
  if (avant && apres) deplacerCamera(avant.x - apres.x, avant.z - apres.z);
  appliquerCameraTout();
}, { passive: false });
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const enJeu = phase === 'jeu' || phase === 'pose' || phase === 'revele' || phase === 'explorer';
  if (e.key === 'Enter' || e.key === ' ') {
    if (phase === 'pose') { e.preventDefault(); valider(); } else if (phase === 'revele') { e.preventDefault(); suivant(); }
  }
  else if (e.key === 'Escape' && (phase === 'jeu' || phase === 'pose' || phase === 'revele')) ouvrirPause();
  else if (e.key === 'Escape' && phase === 'explorer') ouvrirMenu();
  else if ((e.key === 'i' || e.key === 'I') && (phase === 'jeu' || phase === 'pose')) afficherIndice(false);
  else if ((e.key === 'b' || e.key === 'B') && (phase === 'jeu' || phase === 'pose')) basculerLimites();
  else if ((e.key === 'h' || e.key === 'H') && enJeu) { modeMain = !modeMain; const b = outils.querySelector('[data-a=main]'); if (b) b.classList.toggle('on', modeMain); }
  else if (e.key === '+' || e.key === '=') { if (enJeu) allerVers(cam.gx, cam.gz, cam.gd / 1.4); }
  else if (e.key === '-' || e.key === '_') { if (enJeu) allerVers(cam.gx, cam.gz, cam.gd * 1.4); }
  else if (e.key.startsWith('Arrow') && enJeu) {
    e.preventDefault();
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, dz = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (phase === 'pose' && repereSol) {                // affiner la position du repère, à la touche près
      const pas = Math.max(0.12, cam.d * 0.0035) * (e.shiftKey ? 4 : 1);
      repereSol = { x: repereSol.x + dx * pas, z: repereSol.z + dz * pas }; poserSurSol(repere, repereSol.x, repereSol.z); majVisee(); majLimites();
    } else { deplacerCamera(dx * cam.d * 0.06, dz * cam.d * 0.06); }
  }
});

function retirerRepere() { if (repere) { scene.remove(repere); disposer(repere); repere = null; } repereSol = null; attente = null; retirerVisee(); majLimites(); }

// ---------------------------------------------------------------------
// Noms affichés sur la carte
// ---------------------------------------------------------------------
function ajouterEtiquette(texte, x, z, couleur, petit = false, classe = '') {
  const el = ui.el('div', 'pp-eti' + (petit ? ' petit' : '') + (classe ? ' ' + classe : ''), texte); el.style.setProperty('--c', couleur); eti.appendChild(el);
  const o = { el, x, z, h: 2.4, px: -1, py: -1, cache: false, classe }; etiquettes.push(o); return o;
}
function retirerEtiquette(o) { const i = etiquettes.indexOf(o); if (i >= 0) etiquettes.splice(i, 1); o.el.remove(); }
function majEtiquettes() {
  const zoomLoin = cam.d > cam.dFit * 0.95;
  for (const o of etiquettes) {
    if (o.visible === false) { if (!o.cache) { o.el.style.display = 'none'; o.cache = true; } continue; }
    const p = versEcran(o.x, o.z, o.h * Math.max(0.5, cam.d * 0.012));
    const dehors = !(p.x > -120 && p.x < innerWidth + 120 && p.y > -60 && p.y < innerHeight + 80);   // hors écran : on ne dessine pas
    if (dehors) { if (!o.cache) { o.el.style.display = 'none'; o.cache = true; } continue; }
    if (o.cache) { o.el.style.display = ''; o.cache = false; }
    if (Math.abs(p.x - o.px) > 0.4 || Math.abs(p.y - o.py) > 0.4) { o.px = p.x; o.py = p.y; o.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-130%)`; }
    if (o.classe === 'mer') o.el.style.opacity = zoomLoin ? 1 : 0;
    else if (o.el.classList.contains('petit') && o.classe !== 'alt' && o.classe !== 'ex') o.el.style.opacity = zoomLoin ? 0.55 : 0.95;
  }
}

// ---------------------------------------------------------------------
// Une partie : un niveau = une série de lieux à placer
// ---------------------------------------------------------------------
function ligneNiveau(niv) {
  if (niv.chapitre === 'jour') return 'Défi du jour';
  if (niv.chapitre === 'tour') return 'Tour de l’île ' + niv.rang;
  return 'Niveau ' + niv.n;
}
function lancerNiveau(niv, mode) {
  fermerVoile();
  nettoyerCarte();
  const vies = MODES[mode].vies;
  etat = { niv, mode, liste: niv.lieux.slice(), i: -1, hits: 0, rate: 0, score: 0, serie: 0, meilleureSerie: 0, vies, viesMax: vies, precieux: 0, resultats: [], indiceLieu: false, indices: 0, lieu: null, sommeKm: 0, sommeTol: 0, pilesSerie: 0, eclairs: 0, t0: 0, viesGagnees: 0, medailles: [] };
  prog.mode = mode; sauver();
  if (lt) lt.mode(mode);
  ui.maj('niveau', niv.chapitre === 'jour' ? 'Jour' : niv.chapitre === 'tour' ? '∞ ' + niv.rang : niv.chapitre === 'revision' ? 'Rév.' : niv.n);
  ui.maj('score', 0); ui.maj('serie', 0);
  bas.classList.add('on'); outils.classList.add('on'); boussole.classList.add('on'); echelle.classList.add('on');
  majVies();
  E('debut');
  if (typeof niv.n === 'number' && niv.rang === 1) ui.bulle(niv.chapitreNom, OR);          // début d'un nouveau chapitre
  suivantLieu();
}

function nettoyerCarte() {
  retirerRepere(); effacerResultat(); effacerExplorer();
  if (zoneIndice) { scene.remove(zoneIndice); disposer(zoneIndice); zoneIndice = null; }
  traces.splice(0).forEach(t => { scene.remove(t.drapeau); disposer(t.drapeau); retirerEtiquette(t.eti); });
}
function majPhase() { bas.dataset.phase = phase; majLimites(); }
function majPoints() {
  const box = $('.pp-points');
  box.innerHTML = etat.liste.map((id, k) => {
    const r = etat.resultats[k];
    const c = r ? (r.classe === 'pile' ? 'pile' : r.reussi ? 'ok' : 'rate') : (k === etat.i ? 'ici' : '');
    return `<span class="pp-pt ${c}">${r ? (r.classe === 'pile' ? '★' : r.reussi ? '✓' : '×') : ''}</span>`;
  }).join('');
}
function majVies(perte) {
  const v = $('.pp-vies');
  v.innerHTML = etat.viesMax ? Array.from({ length: etat.viesMax }, (_, k) => `<span class="${k < etat.vies ? '' : 'perdue' + (perte && k === etat.vies ? ' nouvelle' : '')}">❤️</span>`).join('') : '';
}
function suivantLieu() {
  etat.i++;
  if (etat.i >= etat.liste.length) return finNiveau(false);
  const l = LIEUX[etat.liste[etat.i]];
  etat.lieu = l; etat.indiceLieu = false; etat.indices = 0; etat.centreIndice = null; etat.t0 = performance.now();
  effacerResultat(); retirerRepere();
  if (zoneIndice) { scene.remove(zoneIndice); disposer(zoneIndice); zoneIndice = null; }
  $('.pp-type').textContent = `${QUESTIONS[l.type]} · ${etat.i + 1}/${etat.liste.length}`;
  const nom = $('.pp-nom'); nom.textContent = l.nom; nom.classList.remove('neuf'); void nom.offsetWidth; nom.classList.add('neuf');
  $('.pp-indice').textContent = prog.parties < 2 ? 'Touche la carte pour poser ton repère, puis « C’est là ! »' : '';
  $('.pp-bi').style.display = ''; $('.pp-bi').dataset.n = '0'; $('.pp-badge').textContent = '';
  phase = 'jeu'; majPhase(); majPoints();
  if (etat.mode === 'trankil') afficherZone(Math.max(6, tolerance(l) * 2.8), 0.4, 1);
  else if (cam.gd < cam.dFit * 0.9) vueIle();
}
/** La zone d'indice : un grand cercle doux qui contient le lieu, mais pas toujours en son centre. */
function afficherZone(R, ecartMax, vers) {
  const l = etat.lieu, tol = tolerance(l);
  if (!etat.centreIndice) {
    const ang = Math.random() * Math.PI * 2, off = Math.max(0, Math.min(R * ecartMax, R - tol * 1.6)) * (0.4 + Math.random() * 0.6);
    etat.centreIndice = { ang, f: off / R };
  }
  const off = etat.centreIndice.f * R, centre = { x: l.x + Math.cos(etat.centreIndice.ang) * off, z: l.z + Math.sin(etat.centreIndice.ang) * off };
  if (zoneIndice) { scene.remove(zoneIndice); disposer(zoneIndice); }
  zoneIndice = creerZone('#ffe08a', 0.07); zoneIndice.scale.set(R, R, R); poserSurSol(zoneIndice, centre.x, centre.z, 0.15); scene.add(zoneIndice);
  zoneIndice.userData.R = R;
  allerVers(centre.x, centre.z, Math.max(cam.dMin + 4, R * 3.4), PITCH, true);
}
/** Le plus proche des autres lieux du jeu : un repère de plus pour le dernier indice. */
function voisinDe(l) {
  let meilleur = null, dm = 1e9;
  for (const id in LIEUX) { const v = LIEUX[id]; if (v.id === l.id || v.type === 'S') continue; const d = Math.hypot(v.x - l.x, v.z - l.z); if (d >= 4 && d < dm) { dm = d; meilleur = v; } }   // pas un voisin collé au lieu : ce serait donner la réponse
  return { lieu: meilleur, d: dm };
}
/** Trois indices, de plus en plus précis (et de plus en plus chers en points) :
 *  1) la région en mots · 2) un cercle plus étroit · 3) l'altitude et le plus proche voisin. */
function afficherIndice(auto) {
  const l = etat && etat.lieu; if (!l) return;
  if (auto) return;
  if (etat.indices >= 3) { ui.bulle('Plus d’indice', ORANGE); return; }
  etat.indices++; etat.indiceLieu = true;
  const n = etat.indices, ind = $('.pp-indice');
  if (n === 1) { ind.textContent = 'Indice : ' + regionTexte(l); if (!zoneIndice) afficherZone(Math.max(6, tolerance(l) * 2.8), 0.4, 1); }
  else if (n === 2) { afficherZone(Math.max(3.5, tolerance(l) * 1.9), 0.5, 1); ind.textContent = 'Indice : ' + regionTexte(l) + ', dans le cercle'; }
  else {
    const alt = altitudeM(l.x, l.z), v = voisinDe(l);
    ind.textContent = (alt > 50 ? `Altitude ≈ ${alt.toLocaleString('fr-FR')} m · ` : 'Au bord de la mer · ') + (v.lieu ? `à ${fmtKm(v.d)} de ${v.lieu.nom}` : '');
  }
  $('.pp-bi').dataset.n = String(n); $('.pp-badge').textContent = String(n);
  E('menu');
}

function effacerResultat() {
  if (!resultat) return;
  resultat.objets.forEach(o => { scene.remove(o); disposer(o); }); if (resultat.eti) retirerEtiquette(resultat.eti); if (resultat.eti2) retirerEtiquette(resultat.eti2);
  resultat = null;
}

function direction(a, b) {
  const ang = (Math.atan2(-(b.z - a.z), b.x - a.x) * 180 / Math.PI + 360) % 360;
  return ['vers l’est', 'vers le nord-est', 'vers le nord', 'vers le nord-ouest', 'vers l’ouest', 'vers le sud-ouest', 'vers le sud', 'vers le sud-est'][Math.round(ang / 45) % 8];
}

async function valider() {
  if (phase !== 'pose' || !repereSol || !etat) return;
  phase = 'revele'; majPhase();
  if (zoneIndice) { scene.remove(zoneIndice); disposer(zoneIndice); zoneIndice = null; }
  retirerVisee();
  const l = etat.lieu, vrai = { x: l.x, z: l.z }, d = distanceKm(repereSol, vrai), tol = tolerance(l);
  const classe = d <= tol * 0.3 ? 'pile' : d <= tol ? 'bon' : d <= tol * 2.2 ? 'presque' : 'rate';
  const reussi = classe === 'pile' || classe === 'bon';
  const couleur = classe === 'pile' ? OR : classe === 'bon' ? VERT : classe === 'presque' ? ORANGE : ROUGE;
  const duree = (performance.now() - etat.t0) / 1000;
  let pts = 0, bonus = [];
  const ancienneMedaille = medaille(prog.trouves[l.id] || 0);
  const st = prog.stats[l.id] = prog.stats[l.id] || [0, 0]; st[0]++;
  if (reussi) {
    const precision = 1 - d / tol, mult = 1 + 0.1 * Math.min(etat.serie, 5);
    pts = (40 + 60 * precision + (classe === 'pile' ? 20 : 0)) * mult;
    // les indices coûtent des points ; sans indice en mode tranquille : petit bonus
    if (etat.mode === 'probleme') pts *= [1, 0.7, 0.5, 0.35][etat.indices];
    else if (etat.indices === 0) { pts *= 1.1; bonus.push('sans indice'); } else pts *= [1, 0.9, 0.8, 0.7][etat.indices];
    pts = Math.round(pts);
    if (classe === 'pile') { etat.pilesSerie++; if (etat.pilesSerie >= 2) { const b = Math.min(40, 10 * (etat.pilesSerie - 1)); pts += b; bonus.push('piles de suite +' + b); } } else etat.pilesSerie = 0;
    if (duree < 8 && etat.indices === 0) { pts += 10; etat.eclairs++; bonus.push('éclair +10'); }
    etat.hits++; etat.serie++; etat.meilleureSerie = Math.max(etat.meilleureSerie, etat.serie); etat.score += pts;
    prog.trouves[l.id] = (prog.trouves[l.id] || 0) + 1; st[1]++;
    if (medaille(prog.trouves[l.id]) > ancienneMedaille) etat.medailles.push({ nom: l.nom, m: medaille(prog.trouves[l.id]) });
    if (etat.viesMax && etat.serie % 3 === 0 && etat.vies < etat.viesMax) { etat.vies++; etat.viesGagnees++; majVies(); bonus.push('+1 vie'); }
  } else {
    etat.pilesSerie = 0;
    if (classe === 'presque' && etat.mode === 'trankil') { pts = 15; etat.score += pts; bonus.push('presque : demi-points'); }   // en mode tranquille, s'approcher compte un peu
    etat.rate++; etat.serie = 0;
    if (etat.viesMax) { etat.vies = Math.max(0, etat.vies - 1); majVies(true); }
  }
  etat.sommeKm += d; etat.sommeTol += tol;
  etat.resultats[etat.i] = { id: l.id, classe, reussi, d };
  ui.maj('score', etat.score); ui.maj('serie', etat.serie);
  if (fx && fx.compteur && ui.valeurs.score) { try { fx.compteur(ui.valeurs.score, etat.score); } catch (e) { /* rien */ } }
  majPoints();
  sauver();

  // la scène du résultat : vrai lieu, zone de réussite, ligne qui se dessine, onde de choc
  const objets = [];
  const drapeau = creerDrapeau(couleur, Math.max(0.6, cam.gd * 0.012)); poserSurSol(drapeau, vrai.x, vrai.z); drapeau.scale.setScalar(0.01); scene.add(drapeau); objets.push(drapeau);
  const zone = creerZone(couleur, 0.22); zone.scale.set(tol, tol, tol); poserSurSol(zone, vrai.x, vrai.z, 0.18); scene.add(zone); objets.push(zone);
  const mx = (repereSol.x + vrai.x) / 2, mz = (repereSol.z + vrai.z) / 2;
  let ligne = null, etiqDist = null;
  if (d > tol * 0.4) {
    ligne = creerLigne(repereSol, vrai, couleur, Math.max(0.15, cam.gd * 0.0035)); tracerLigne(ligne, 0); scene.add(ligne); objets.push(ligne);
    etiqDist = ajouterEtiquette(fmtKm(d), mx, mz, couleur, true, 'alt'); etiqDist.h = 0.6; etiqDist.el.style.opacity = 0;
    anime(0.7, k => tracerLigne(ligne, k), ease.lin).then(() => { if (etiqDist) { etiqDist.el.style.opacity = 1; } if (resultat && resultat.ligne === ligne) celebrer({ x: mx, z: mz }, 10, couleur === ROUGE ? '#ffb09e' : '#ffe08a'); });
  }
  lancerOnde(vrai.x, vrai.z, new THREE.Color(couleur).getHex(), Math.max(tol * 1.3, 3), 1.0);
  const aMonument = reussi && l.type === 'C' && SYMBOLES[l.id];
  if (classe === 'pile') {
    setTimeout(() => lancerOnde(vrai.x, vrai.z, 0xffd84a, Math.max(tol * 1.9, 4.5), 1.2), 260);
    if (!aMonument) {
    const faisceau = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    faisceau.position.set(vrai.x, surf(vrai.x, vrai.z) + 4.5, vrai.z); faisceau.renderOrder = 6; scene.add(faisceau); objets.push(faisceau);
    }
  }
  const etiq = ajouterEtiquette(l.nom, vrai.x, vrai.z, couleur);
  resultat = { objets, eti: etiq, eti2: etiqDist, ligne, zone, drapeau, couleur, tol, t: 0 };
  // le monument de la commune, qui surgit du sol quand elle est trouvée
  let symbole = null;
  if (aMonument) {
    const mon = creerMonument(l.id);
    if (mon) {
      const ech = Math.min(8, Math.max(2.6, (Math.max(cam.dMin + 6, Math.max(d * 1.2, tol * 1.4) * 2.6 + 8)) * 0.2));
      poserSurSol(mon, vrai.x, vrai.z, 0.05); mon.scale.setScalar(0.01); mon.renderOrder = 5; scene.add(mon); objets.push(mon);
      resultat.monument = mon; symbole = SYMBOLES[l.id];
      anime(0.8, k => mon.scale.setScalar(Math.max(0.01, ech * Math.min(1, k * 1.1))), ease.rebond);
    }
  }
  anime(0.55, k => { const s = Math.max(0.6, cam.gd * 0.012) * Math.min(1, k * 1.15); drapeau.scale.setScalar(Math.max(0.01, s)); }, ease.rebond);

  // la caméra cadre le repère et le vrai lieu
  const etendue = Math.max(d * 1.2, tol * 1.4);
  allerVers(mx, mz, Math.max(cam.dMin + 6, etendue * 2.6 + 8), PITCH, true);

  // le texte du résultat
  const titres = { pile: 'Pile au bon endroit !', bon: 'Bravo, c’est dans la zone !', presque: 'Presque !', rate: 'Un peu loin' };
  const icones = { pile: '★', bon: '✓', presque: '≈', rate: '✗' };
  const alt = altitudeM(vrai.x, vrai.z), minutes = d / 45 * 60;
  const vol = d < 1.5 ? '' : ` Un paille-en-queue y vole en ${minutes < 1 ? 'moins d’une minute' : '≈ ' + Math.round(minutes) + ' min'}.`;
  const details = {
    pile: `${fmtKm(d)} d’écart.`, bon: `${fmtKm(d)} d’écart.`,
    presque: `${fmtKm(d)} d’écart. Il fallait aller ${direction(repereSol, vrai)}.${vol}`,
    rate: `${fmtKm(d)} d’écart. ${l.nom} se trouve ${regionTexte(l)}.${vol}`,
  };
  const res = $('.pp-res'); res.className = 'pp-res ' + classe;
  res.innerHTML = `<b>${icones[classe]} ${titres[classe]}</b><span>${details[classe]}</span>` + (l.fiche ? `<span>${l.fiche}</span>` : '')
    + (alt > 50 ? `<span>Altitude : environ ${alt.toLocaleString('fr-FR')} m.</span>` : '')
    + (symbole ? `<span>${symbole[0]} : ${symbole[1]}</span>` : '')
    + (pts ? `<span class="pp-pts">+${pts} points${etat.serie >= 2 && reussi ? ' · série de ' + etat.serie : ''}${bonus.length ? ' · ' + bonus.join(' · ') : ''}</span>` : '');
  const fin = etat.i >= etat.liste.length - 1 || (etat.viesMax && etat.vies === 0);
  $('.pp-suite').textContent = fin ? 'Voir mon résultat' : 'Suite';
  ui.bulle(titres[classe], couleur);
  const m = etat.medailles[etat.medailles.length - 1];
  if (m && reussi && m.nom === l.nom) setTimeout(() => ui.bulle(['', 'Lieu découvert : ', 'Médaille d’argent : ', 'Médaille d’or : '][m.m] + l.nom, m.m === 3 ? OR : '#d8dde6'), 1250);

  // les effets
  const p = versEcran(vrai.x, vrai.z, 1.5);
  if (reussi) {
    E('bonne', { x: p.x, y: p.y, points: pts });
    if (classe === 'pile') E('pepite', { x: p.x, y: p.y });
    if (etat.serie >= 3) { E('combo', { n: etat.serie, x: p.x, y: p.y }); ui.bulle('Série de ' + etat.serie + ' !', OR); }
    celebrer(vrai, classe === 'pile' ? 70 : 36, classe === 'pile' ? '#ffd84a' : '#7dffb0');
    if (classe === 'pile') lancerLetchi(vrai);
    if (navigator.vibrate) { try { navigator.vibrate(classe === 'pile' ? [20, 40, 20] : 15); } catch (e) { /* rien */ } }
  } else if (classe === 'presque') {
    E('presque', { x: p.x, y: p.y });
    celebrer(vrai, 20, '#ffcf8a');
  } else {
    E('erreur', { x: p.x, y: p.y });
    celebrer(vrai, 14, '#ffb09e');
  }
}

function celebrer(point, n, couleur) {
  const y = surf(point.x, point.z) + 0.8, taille = Math.max(0.3, cam.gd * 0.006), vit = Math.max(3, cam.gd * 0.05);
  monde.particules.jet(new THREE.Vector3(point.x, y, point.z), couleur, { n, vitesse: vit, haut: 1.3, gravite: vit * 0.9, vie: 1.3, taille, eclat: 1.5, dispersion: 0.5 });
}
function lancerLetchi(point) {
  if (!etat || etat.precieux >= MAX_PRECIEUX || !cadencePrecieux.demander()) return;
  etat.precieux++;
  const depart = versEcran(point.x, point.z, 2), cible = (lt && lt.positionOnglet()) || { x: innerWidth - 90, y: 46 };
  const img = new Image(); img.src = '/visuels/letchi-precieux.webp'; img.alt = ''; img.className = 'pp-letchi';
  img.style.left = depart.x + 'px'; img.style.top = depart.y + 'px'; document.body.appendChild(img);
  anime(1.5, k => {
    const m = Math.min(1, k * 2.2), v = Math.max(0, (k - 0.35) / 0.65), e = v * v * (3 - 2 * v);
    img.style.left = (depart.x + (cible.x - depart.x) * e) + 'px';
    img.style.top = (depart.y + (cible.y - depart.y) * e - Math.sin(m * Math.PI) * 40 * (1 - e)) + 'px';
    img.style.transform = `scale(${0.4 + 0.8 * Math.min(1, k * 3) - 0.5 * e}) rotate(${k * 360}deg)`;
  }, ease.lin).then(() => {
    img.remove();
    const t = lt && lt.gagnerVisuel ? lt.gagnerVisuel(3) : null;
    if (t) E('letchi', { n: 3, x: t.x, y: t.y });
  });
}

function suivant() {
  if (phase !== 'revele' || !etat) return;
  // on garde un petit drapeau avec le nom sur la carte, pour voir les lieux déjà trouvés
  if (resultat) {
    const { drapeau, eti: etq } = resultat;
    resultat.objets.filter(o => o !== drapeau).forEach(o => { scene.remove(o); disposer(o); });
    if (resultat.eti2) retirerEtiquette(resultat.eti2);
    etq.el.classList.add('petit');
    traces.push({ drapeau, eti: etq });
    resultat = null;
  }
  retirerRepere();
  if (zoneIndice) { scene.remove(zoneIndice); disposer(zoneIndice); zoneIndice = null; }
  if (etat.viesMax && etat.vies === 0) return finNiveau(true);
  vueIle();
  suivantLieu();
}

// ---------------------------------------------------------------------
// La fin du niveau
// ---------------------------------------------------------------------
async function finNiveau(echecVies) {
  phase = 'fin'; majPhase(); bas.classList.remove('on'); outils.classList.remove('on'); boussole.classList.remove('on'); echelle.classList.remove('on');
  const n = etat.liste.length, hits = etat.hits;
  let etoiles = hits === n ? 3 : hits >= Math.ceil(n * 0.75) ? 2 : hits >= Math.ceil(n * 0.5) ? 1 : 0;
  if (echecVies) etoiles = 0;
  const niv = etat.niv, mode = etat.mode;
  const rangAvant = rangPour(totalEtoiles('trankil') + totalEtoiles('probleme'));
  const nouveauRecord = etat.score > (prog.record[mode] || 0);
  const cleRecord = typeof niv.n === 'number' ? niv.n : niv.chapitre;
  const ancienRecordNiveau = (prog.recordNiveau[mode] || {})[cleRecord] || 0;
  const recordNiveau = etat.score > ancienRecordNiveau && etat.score > 0;
  if (recordNiveau) prog.recordNiveau[mode][cleRecord] = etat.score;
  if (typeof niv.n === 'number') prog.etoiles[mode][niv.n] = Math.max(etoilesDe(mode, niv.n), etoiles);
  if (nouveauRecord && etat.score > 0) prog.record[mode] = etat.score;
  const ratioPrecision = etat.sommeKm / Math.max(0.1, etat.sommeTol);
  const maitre = !echecVies && hits === n && ratioPrecision < 0.35;
  if (maitre) prog.maitres = (prog.maitres || 0) + 1;
  if (niv.chapitre === 'jour') {
    prog.jour = { date: jourReunion(), etoiles: Math.max(etoiles, prog.jour && prog.jour.date === jourReunion() ? prog.jour.etoiles : 0), score: etat.score };
    if (etoiles >= 1 && prog.serieJours.dernier !== jourReunion()) { prog.serieJours = { dernier: jourReunion(), n: prog.serieJours.dernier === hier() ? prog.serieJours.n + 1 : 1 }; }
  }
  if (niv.chapitre === 'tour' && etoiles >= 1) prog.infini = Math.max(prog.infini, niv.rang + 1);
  prog.parties++;
  sauver();
  vueIle();
  if (etoiles >= 1) { E(etoiles === 3 ? 'victoire' : 'niveau', { niveau: niv.n }); if (nouveauRecord && etat.score > 0) E('record'); if (navigator.vibrate) { try { navigator.vibrate(etoiles === 3 ? [30, 50, 30, 50, 60] : 25); } catch (e) { /* rien */ } } }
  else E('defaite');
  try { if (fx) fx.finPartie(etat.score); } catch (e) { /* rien */ }

  const carre = r => (r.classe === 'pile' ? '🟨' : r.reussi ? '🟩' : r.classe === 'presque' ? '🟧' : '🟥');
  const recap = etat.resultats.filter(Boolean).map(carre).join('');
  const arevoir = etat.resultats.filter(r => r && !r.reussi).map(r => LIEUX[r.id].nom);
  const titre = echecVies ? 'Plus de vies…' : maitre ? 'Maître cartographe !' : etoiles === 3 ? 'Parfait !' : etoiles === 2 ? 'Très bien !' : etoiles === 1 ? 'Niveau réussi !' : 'Pas encore…';
  const sous = `${ligneNiveau(niv)} · ${niv.chapitreNom}`;
  const precisionMoy = etat.sommeKm / Math.max(1, etat.resultats.filter(Boolean).length);
  const qualite = ratioPrecision < 0.2 ? 'Géomètre de précision' : ratioPrecision < 0.4 ? 'Œil de faucon' : ratioPrecision < 0.7 ? 'Bon sens de l’orientation' : ratioPrecision < 1.2 ? 'Tu t’approches' : 'Continue à explorer';
  let texte = `<div class="pp-recap">${recap}</div>${hits} lieu${hits > 1 ? 'x' : ''} sur ${n}`;
  let info = `Points : <b>${etat.score}</b>${nouveauRecord && etat.score > 0 ? ' (record absolu !)' : recordNiveau ? ' (record du niveau !)' : ''}<br>Meilleure série : <b>${etat.meilleureSerie}</b> · écart moyen : <b>${fmtKm(precisionMoy)}</b><br>Précision : <b>${qualite}</b>`;
  if (etat.eclairs) info += `<br>Éclairs : <b>${etat.eclairs}</b>`;
  if (etat.viesGagnees) info += ` · vies regagnées : <b>${etat.viesGagnees}</b>`;
  if (etat.medailles.length) info += `<br>Médailles : ${etat.medailles.map(m => ['', 'bronze', 'argent', 'or'][m.m] + ' ' + m.nom).join(', ')}.`;
  if (arevoir.length) info += `<br>À revoir : ${arevoir.join(', ')}.`;
  if (etoiles === 0) info += '<br>Pas de souci : tu peux recommencer, les lieux restent les mêmes.';
  const rangApres = rangPour(totalEtoiles('trankil') + totalEtoiles('probleme'));
  if (rangApres !== rangAvant) { info += `<br>Nouveau rang : <b>${rangApres}</b> !`; setTimeout(() => ui.bulle('Nouveau rang : ' + rangApres, OR), 900); }
  if (niv.chapitre === 'jour' && prog.serieJours.n > 1) info += `<br>Défi du jour : <b>${prog.serieJours.n}</b> jours de suite.`;
  const suiv = niv.chapitre === 'tour' ? niveauInfini(prog.infini) : (typeof niv.n === 'number' && niv.n < NIVEAUX.length ? NIVEAUX[niv.n] : (typeof niv.n === 'number' && niv.n === NIVEAUX.length ? niveauInfini(prog.infini) : null));
  const boutons = [];
  if (etoiles >= 1 && suiv) boutons.push({ id: 'suite', texte: suiv.chapitre === 'tour' ? 'Tour de l’île' : suiv.rang === 1 ? 'Suite : ' + suiv.chapitreNom : 'Niveau suivant' });
  boutons.push({ id: 'rejouer', texte: etoiles >= 1 ? 'Rejouer' : 'Réessayer' });
  if (etoiles >= 1) boutons.push({ id: 'partager', texte: 'Partager mon résultat' });
  boutons.push({ id: 'carnet', texte: 'Carnet des lieux' });
  boutons.push({ id: 'menu', texte: 'Menu' });
  if (etoiles === 0 && boutons[0].id !== 'rejouer') boutons.unshift(boutons.splice(boutons.findIndex(b => b.id === 'rejouer'), 1)[0]);
  const envoyer = () => {
    const carte = document.querySelector('.k-voile .k-carte');
    if (lt && carte) {
      carte.insertBefore(lt.boite, carte.querySelector('.k-boutons'));
      if (etoiles >= 1) lt.pret.then(() => lt.envoyerPartie({ score: etat.score, coupes: etoiles, precieux: etat.precieux, multi: etat.meilleureSerie })).catch(() => { /* hors connexion */ });
      else lt.cacherGains();
    }
  };
  let choix;
  for (;;) {
    const p = ui.ecran({ titre, sousTitre: sous, texte, info, etoiles, boutons });
    envoyer();
    choix = await p;
    if (choix !== 'partager') break;
    await partager(niv, etoiles, hits, n, recap);
  }
  if (choix === 'suite') lancerNiveau(suiv, mode);
  else if (choix === 'rejouer') lancerNiveau(niv, mode);
  else if (choix === 'carnet') ouvrirCarnet();
  else ouvrirMenu(typeof niv.n === 'number' ? niv.n : undefined);
}
async function partager(niv, etoiles, hits, n, recap) {
  const t = `Plas Péi · ${niv.chapitre === 'jour' ? 'défi du ' + jourReunion() : ligneNiveau(niv)} : ${'★'.repeat(etoiles)}${'☆'.repeat(3 - etoiles)} ${hits}/${n}\n${recap}\nkwelafeproduction.com`;
  try {
    if (navigator.share) await navigator.share({ text: t });
    else if (navigator.clipboard) { await navigator.clipboard.writeText(t); ui.bulle('Copié !', OR); }
  } catch (e) { /* annulé */ }
}

// ---------------------------------------------------------------------
// Le menu : mode, niveau, défi du jour, carnet
// ---------------------------------------------------------------------
let sel = 1;
const niveauChoisi = () => (sel <= NIVEAUX.length ? NIVEAUX[sel - 1] : niveauInfini(prog.infini));
function fermerVoile() { ui.voile.classList.remove('ouvert'); }
function ouvrirVoile(html, classe) {
  ui.voile.innerHTML = `<div class="k-carte ${classe || ''}" role="dialog" aria-modal="true">${html}</div>`;
  ui.voile.classList.add('ouvert', 'pp-v');
  protegerZones();
  return ui.voile.querySelector('.k-carte');
}
/** La pause : on reprend exactement là où on était, rien n'est perdu. */
let phaseAvantPause = null;
function ouvrirPause() {
  if (!etat || !(phase === 'jeu' || phase === 'pose' || phase === 'revele')) return ouvrirMenu();
  phaseAvantPause = phase; phase = 'pause'; majPhase();
  bas.classList.remove('on'); outils.classList.remove('on');
  const c = ouvrirVoile(`<h1>Pause</h1><h2>${ligneNiveau(etat.niv)} · ${etat.niv.chapitreNom}</h2>
    <p>Lieu ${etat.i + 1} sur ${etat.liste.length} · ${etat.score} points${etat.viesMax ? ' · ' + etat.vies + ' vie' + (etat.vies > 1 ? 's' : '') : ''}</p>
    <div class="k-boutons">
      <button class="k-bouton zone-interactive" data-a="reprendre">Reprendre</button>
      <button class="k-bouton second zone-interactive" data-a="recommencer">Recommencer le niveau</button>
      <button class="k-bouton second zone-interactive" data-a="menu">Quitter vers le menu</button>
    </div>`, 'pp-menu');
  surAppui(c.querySelector('[data-a=reprendre]'), () => { son.clic(); fermerVoile(); phase = phaseAvantPause; majPhase(); bas.classList.add('on'); outils.classList.add('on'); });
  surAppui(c.querySelector('[data-a=recommencer]'), () => { son.clic(); lancerNiveau(etat.niv, etat.mode); });
  surAppui(c.querySelector('[data-a=menu]'), () => { son.clic(); ouvrirMenu(); });
}
function ouvrirMenu(niveau) {
  phase = 'menu'; majPhase(); bas.classList.remove('on'); outils.classList.remove('on'); boussole.classList.remove('on'); echelle.classList.remove('on');
  nettoyerCarte(); vueIle();
  const mode = prog.mode, max = maxDebloque(mode);
  if (niveau) sel = niveau;
  sel = Math.max(1, Math.min(sel, Math.min(max, NIVEAUX.length + 1)));
  const niv = niveauChoisi(), e = niv.chapitre === 'tour' ? Math.min(3, Math.floor(prog.infini / 2)) : etoilesDe(mode, niv.n);
  const jourFait = prog.jour && prog.jour.date === jourReunion();
  const total = NIVEAUX.length * 3, toutesEtoiles = totalEtoiles('trankil') + totalEtoiles('probleme');
  const aPlacer = niv.lieux.slice(0, 4).map(id => LIEUX[id].nom).join(', ') + (niv.lieux.length > 4 ? '…' : '');
  const recNiv = (prog.recordNiveau[mode] || {})[niv.chapitre === 'tour' ? 'tour' : niv.n] || 0;
  const faible = faibles();
  const serie = prog.serieJours && prog.serieJours.dernier && (prog.serieJours.dernier === jourReunion() || prog.serieJours.dernier === hier()) ? prog.serieJours.n : 0;
  const reussites = Object.values(prog.stats).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
  const c = ouvrirVoile(`
    <h1>Plas Péi</h1><h2>Place les villes de La Réunion sur la carte</h2>
    <div class="pp-modes">${Object.entries(MODES).map(([k, m]) => `<button class="pp-mode zone-interactive${k === mode ? ' on' : ''}" data-mode="${k}">${m.nom}<small>${m.texte}</small></button>`).join('')}</div>
    <div class="pp-sel">
      <button class="pp-fleche zone-interactive" data-d="-1" aria-label="Niveau précédent"${sel <= 1 ? ' disabled' : ''}>‹</button>
      <div class="pp-niv"><small>${niv.chapitreNom}</small><b>${niv.chapitre === 'tour' ? 'Niveau ' + niv.rang : 'Niveau ' + niv.n}</b>
        <div class="e3">${[1, 2, 3].map(k => `<i class="${k <= e ? 'on' : ''}">★</i>`).join('')}</div><small>${niv.lieux.length} lieux à placer${recNiv ? ' · record ' + recNiv : ''}</small></div>
      <button class="pp-fleche zone-interactive" data-d="1" aria-label="Niveau suivant"${sel >= Math.min(max, NIVEAUX.length + 1) ? ' disabled' : ''}>›</button>
    </div>
    <div class="pp-sauts"><button class="pp-saut zone-interactive" data-d="-10"${sel <= 1 ? ' disabled' : ''}>« 10 niveaux</button><button class="pp-saut zone-interactive" data-d="10"${sel >= Math.min(max, NIVEAUX.length + 1) ? ' disabled' : ''}>10 niveaux »</button></div>
    <div class="pp-stat">Au programme : ${aPlacer}</div>
    <div class="k-boutons">
      <button class="k-bouton zone-interactive" data-a="jouer">Jouer ${niv.chapitre === 'tour' ? 'le Tour de l’île' : 'le niveau ' + niv.n}</button>
      <button class="k-bouton second zone-interactive" data-a="jour">Défi du jour${jourFait ? ' · ' + '★'.repeat(prog.jour.etoiles) + '☆'.repeat(3 - prog.jour.etoiles) : ''}${serie > 1 ? ' · ' + serie + ' jours de suite' : ''}</button>
      ${faible.length >= 3 ? '<button class="k-bouton second zone-interactive" data-a="revision">Réviser mes points faibles</button>' : ''}
      <button class="k-bouton second zone-interactive" data-a="explorer">Explorer l’île</button>
      <button class="k-bouton second zone-interactive" data-a="carnet">Carnet des lieux · ${nbDecouverts()}/${Object.keys(LIEUX).length}</button>
      <button class="k-bouton second zone-interactive" data-a="album">Mon album péi (communes)</button>
    </div>
    <div class="pp-pied">★ ${totalEtoiles(mode)} sur ${total} · meilleur score ${prog.record[mode] || 0}<br>Rang : <b>${rangPour(toutesEtoiles)}</b>${reussites[0] ? ' · réussite ' + Math.round(100 * reussites[1] / reussites[0]) + ' %' : ''}<br>Gagne une étoile pour ouvrir le niveau suivant.</div>
    <button class="pp-bascule zone-interactive" data-a="gaucher">Boutons de la carte : ${prog.gaucher ? 'à gauche' : 'à droite'} (changer)</button>`, 'pp-menu');
  c.querySelectorAll('[data-mode]').forEach(b => surAppui(b, () => { prog.mode = b.dataset.mode; sauver(); if (lt) lt.mode(prog.mode); son.clic(); ouvrirMenu(); }));
  c.querySelectorAll('[data-d]').forEach(b => surAppui(b, () => { sel += +b.dataset.d; son.clic(); ouvrirMenu(); }));
  surAppui(c.querySelector('[data-a=jouer]'), () => lancerNiveau(niv, mode));
  surAppui(c.querySelector('[data-a=jour]'), () => lancerNiveau(niveauDuJour(jourReunion(), faible), mode));
  const rev = c.querySelector('[data-a=revision]'); if (rev) surAppui(rev, () => lancerNiveau(niveauRevision(faible), mode));
  surAppui(c.querySelector('[data-a=explorer]'), () => { son.clic(); lancerExplorer(); });
  surAppui(c.querySelector('[data-a=carnet]'), () => { son.clic(); ouvrirCarnet(); });
  surAppui(c.querySelector('[data-a=album]'), () => { son.clic(); try { (window.top || window).location.href = '/jeux/album'; } catch (e) { location.href = '/jeux/album'; } });
  surAppui(c.querySelector('[data-a=gaucher]'), () => { prog.gaucher = !prog.gaucher; sauver(); outils.classList.toggle('gauche', prog.gaucher); son.clic(); ouvrirMenu(); });
}
function ouvrirCarnet() {
  const faible = new Set(faibles());
  const groupes = CHAPITRES.map(ch => {
    const liste = ch.lieux.map(id => {
      const l = LIEUX[id], n = prog.trouves[id] || 0, m = medaille(n), st = prog.stats[id];
      const pct = st && st[0] ? ' · ' + Math.round(100 * st[1] / st[0]) + ' %' : '';
      return `<span class="pp-lieu m${m}${faible.has(id) ? ' faible' : ''}">${m ? l.nom + pct : '???'}</span>`;
    }).join('');
    const vus = ch.lieux.filter(id => (prog.trouves[id] || 0) > 0).length;
    return `<h3>${ch.nom} · ${vus}/${ch.lieux.length}</h3><div class="pp-grille">${liste}</div>`;
  }).join('');
  const reussites = Object.values(prog.stats).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
  const c = ouvrirVoile(`<h1>Carnet des lieux</h1><h2>${nbDecouverts()} lieux découverts sur ${Object.keys(LIEUX).length}${reussites[0] ? ' · ' + Math.round(100 * reussites[1] / reussites[0]) + ' % de réussite' : ''}</h2>
    <p style="font-size:14px;opacity:.85">Un lieu trouvé une fois est en bronze, trois fois en argent, six fois en or. Les contours en pointillés sont les lieux à revoir.</p>
    <div class="pp-carnet">${groupes}</div>
    <div class="k-boutons"><button class="k-bouton zone-interactive" data-a="retour">Retour</button></div>`, 'pp-menu pp-carnet');
  surAppui(c.querySelector('[data-a=retour]'), () => { son.clic(); ouvrirMenu(); });
}

// ---------------------------------------------------------------------
// Explorer l'île : on se promène sur la carte, les noms apparaissent en zoomant, un toucher donne la fiche
// ---------------------------------------------------------------------
let exploration = null;
const COULEUR_TYPE = { C: '#7dffb0', S: '#ffb09e', Z: '#ffe08a', V: '#9fd3f0', M: '#7fe0ff', L: '#ffc928', Q: '#d8c4ff' };
function lancerExplorer() {
  fermerVoile(); nettoyerCarte(); etat = null;
  phase = 'explorer'; majPhase();
  bas.classList.add('on'); outils.classList.add('on'); boussole.classList.add('on'); echelle.classList.add('on');
  $('.pp-res').innerHTML = ''; $('.pp-res').className = 'pp-res';
  $('.pp-aide').textContent = 'Touche un lieu pour le découvrir. Zoome pour voir plus de noms.';
  exploration = Object.values(LIEUX).map(l => { const o = ajouterEtiquette(l.nom, l.x, l.z, COULEUR_TYPE[l.type] || '#fff', true, 'ex'); o.visible = false; return { o, l }; });
  vueIle(); ui.maj('niveau', 'Explorer'); ui.maj('score', '–'); ui.maj('serie', '–');
}
function majExplorer() {
  if (!exploration) return;
  for (const { o, l } of exploration) {
    const proche = Math.hypot(l.x - cam.x, l.z - cam.z) < cam.d * 0.6;
    o.visible = (l.type === 'C' && cam.d < cam.dFit * 1.1) || (proche && cam.d < cam.dFit * 0.6);
  }
}
function infoExplorer(p) {
  let meilleur = null, dm = 1e9;
  for (const id in LIEUX) { const l = LIEUX[id], d = Math.hypot(l.x - p.x, l.z - p.z); if (d < dm) { dm = d; meilleur = l; } }
  if (!meilleur || dm > Math.max(2.5, meilleur.r * 0.9)) { $('.pp-res').innerHTML = ''; return; }
  const l = meilleur, alt = altitudeM(l.x, l.z);
  $('.pp-res').className = 'pp-res bon';
  $('.pp-res').innerHTML = `<b>${l.nom}</b><span>${TYPES[l.type]} · ${regionTexte(l)}</span>${l.fiche ? `<span>${l.fiche}</span>` : ''}${alt > 50 ? `<span>Altitude : environ ${alt.toLocaleString('fr-FR')} m.</span>` : ''}`;
  lancerOnde(l.x, l.z, 0x7dffb0, Math.max(1.5, l.r * 0.6), 0.8); J('clic'); son.pop();
  allerVers(l.x, l.z, Math.min(cam.gd, cam.dFit * 0.5), PITCH, true);
}
function effacerExplorer() {
  if (!exploration) return;
  exploration.forEach(({ o }) => retirerEtiquette(o)); exploration = null;
  $('.pp-aide').textContent = '';
}

// ---------------------------------------------------------------------
// KwFX, letchis, iakwfx, ambiance
// ---------------------------------------------------------------------
function demarrerFx() {
  if (fx || !window.KwFX) return;
  try {
    fx = KwFX.init({
      theme: 'reunion', public: 'enfant', mode: prog.mode, support: 'web', manga: 0, jeu: 'plas-pei',
      secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['bonne', 'erreur', 'combo', 'pepite', 'niveau', 'record', 'presque', 'victoire', 'defaite', 'debut', 'letchi', 'menu'],
      messages: true, messagesTypes: ['serie', 'record'], echelleMessages: 0.6, hautMessages: '24%',
      cibleScore: ui.valeurs.score, dprMax: Math.min(2, innerWidth < 700 ? 1.5 : 2),
    });
    if (fx && fx.calque) fx.calque.style.zIndex = '15';
    if (fx && fx.meteo) fx.meteo('alize', { force: innerWidth < 700 ? 0.22 : 0.32, vitre: false });     // un alizé léger : quelques pétales qui passent
  } catch (e) { fx = null; }
  // KwFX Perf : résolution adaptative (?perf=0 la coupe)
  try { if (window.KwFX_PERF) { const perf = window.KwFX_PERF.installer({ renderer: monde.renderer, composer: monde.composer, nom: 'Plas Péi' }); monde.chaque(() => perf.image()); } } catch (e) { console.warn('KwFX Perf absent', e); }
  // iakwfx : l'IA spécialiste du jeu vidéo observe la partie et veille sur la qualité
  try {
    if (fx && fx.iakwfx) {
      IA = fx.iakwfx({ jeu: 'plas-pei', renderer: monde.renderer });
      if (window.KwFX.iakwfx && window.KwFX.iakwfx.maitre) IA.maitre({ auto: true, journal: false, score: () => (etat ? etat.score : 0), sans: ['relanceCreux', 'etincelleSurprise'] });
    }
  } catch (e) { IA = null; }
}
function demarrerLetchis() {
  try { lt = brancherLetchis({ jeu: 'plas-pei', THREE, camera, taille: () => ({ W: innerWidth, H: innerHeight }), boiteFin: null, mode: prog.mode }); } catch (e) { lt = null; }
}
let ambiance = null;
function lancerAmbiance() {
  if (ambiance) return;
  ambiance = new Audio(new URL('../commun/kwfx-sons/pei/lagon.mp3', import.meta.url).href); ambiance.loop = true; ambiance.volume = 0;
  if (son.actif()) ambiance.play().catch(() => { /* attend un geste */ });
  anime(4, k => { if (ambiance) ambiance.volume = 0.2 * k; }, ease.lin);                 // le lagon arrive doucement
}
document.addEventListener('pointerdown', lancerAmbiance, { once: true, capture: true });
const basculerOrigine = son.basculer;
son.basculer = function () { const r = basculerOrigine.apply(son, arguments); if (ambiance) { if (r) ambiance.play().catch(() => {}); else ambiance.pause(); } return r; };
document.addEventListener('visibilitychange', () => { if (ambiance) { if (document.hidden) ambiance.pause(); else if (son.actif()) ambiance.play().catch(() => {}); } });

// ---------------------------------------------------------------------
// La boucle et le démarrage
// ---------------------------------------------------------------------
let tEchelle = 0;
const fumeeVolcan = (x, z) => { try { monde.particules.jet(new THREE.Vector3(x, surf(x, z) + 0.6, z), '#9a948c', { n: 6, vitesse: 1.2, haut: 1.4, gravite: -0.4, vie: 3.2, taille: Math.max(0.5, cam.gd * 0.006), dispersion: 0.25 }); } catch (e) { /* rien */ } };
/** L'échelle graphique : la plus belle longueur « ronde » qui tient entre 60 et 150 pixels. */
function majEchelle() {
  const a = versEcran(cam.x - 5, cam.z, 0), b = versEcran(cam.x + 5, cam.z, 0), pxParKm = Math.abs(b.x - a.x) / 10;
  if (!(pxParKm > 0)) return;
  let km = 1; for (const k of [1, 2, 5, 10, 20, 50]) { km = k; if (k * pxParKm >= 60) break; }
  echelle.firstChild.textContent = km + ' km'; echelle.lastChild.style.width = Math.min(160, km * pxParKm) + 'px';
}
monde.chaque(dt => {
  temps.value += dt;
  if (attente) { const e = attente; attente = null; poserRepereSous(e, e.type); }   // un seul calcul de position par image
  if (inertie.x || inertie.z) {                           // la carte continue de glisser doucement après le geste
    deplacerCamera(inertie.x * dt, inertie.z * dt); const f = Math.exp(-dt * 5); inertie.x *= f; inertie.z *= f;
    if (Math.hypot(inertie.x, inertie.z) < 0.4) inertie.x = inertie.z = 0;
  }
  majCamera(dt);
  majVie(dt, fumeeVolcan);
  if (limites && limites.visible) limites.userData.maj(cam.d, temps.value);
  if (resultat && resultat.monument) resultat.monument.rotation.y += dt * 0.6;
  majExplorer();
  if (phase !== 'menu' && (tEchelle -= dt) < 0) { tEchelle = 0.2; majEchelle(); }
  if (repere) {
    let pop = repere.userData.pop || 0; if (pop > 0) { pop = Math.max(0, pop - dt * 3.5); repere.userData.pop = pop; }
    const s = Math.max(0.55, cam.d * 0.0135) * (1 + 0.5 * Math.sin(pop * Math.PI)); repere.scale.setScalar(s); repere.rotation.y += dt * 1.2;
  }
  if (resultat) {
    resultat.t += dt; const pulse = 0.18 + 0.1 * Math.sin(resultat.t * 4);
    resultat.zone.userData.disque.material.opacity = pulse;
    const f = resultat.drapeau.userData.fanion; if (f) f.rotation.y = Math.sin(resultat.t * 5) * 0.25;
  }
  for (const t of traces) t.drapeau.scale.setScalar(Math.max(0.5, cam.d * 0.008));
  if (zoneIndice) { const R = zoneIndice.userData.R; zoneIndice.userData.bord.material.opacity = 0.6 + 0.3 * Math.sin(temps.value * 3); void R; }
  majEtiquettes();
});
window.addEventListener('resize', () => { calculerCadrage(); if (phase === 'menu') vueIle(); else allerVers(cam.gx, cam.gz); });

async function demarrer() {
  calculerCadrage();
  const [imgRelief, texCouleur, texMer] = await Promise.all([chargerImage('relief.png'), chargerTexture('couleur.jpg'), chargerTexture('mer.png')]);
  construireTerrain(imgRelief, texCouleur);
  construireMer(texMer);
  const cratere = LIEUX['cratere-dolomieu']; creerVolcan(cratere.x, cratere.z);
  creerBateaux(4); creerOiseau();
  limites = creerLimites(); scene.add(limites); majLimites();
  const oceanIndien = ajouterEtiquette('Océan Indien', -46, 40, '#fff', false, 'mer'); oceanIndien.h = 0;
  calculerCadrage();
  cam.d = cam.dFit * 1.6; cam.gd = cam.dFit * 1.02; cam.pitch = 1.32; cam.gpitch = PITCH;
  demarrerFx(); demarrerLetchis();
  sel = maxDebloque(prog.mode);
  ui.chargementFini();
  ouvrirMenu();
  try { if (IA && IA.corrigerBoutons) { IA.corrigerBoutons(); setTimeout(() => IA.corrigerBoutons(), 1500); } } catch (e) { /* jamais bloquant */ }
}
demarrer().catch(err => {
  console.error('Plas Péi : chargement impossible', err);
  const c = document.querySelector('.k-chargement b'); if (c) c.textContent = 'Le jeu n’a pas pu charger. Réessaie dans un instant.';
  const conteneur = document.querySelector('.k-chargement');
  if (conteneur && !conteneur.querySelector('.k-bouton')) { const b = document.createElement('button'); b.className = 'k-bouton zone-interactive'; b.textContent = 'Réessayer'; b.onclick = () => location.reload(); conteneur.appendChild(b); }
});
// si l'iPad libère la mémoire graphique (retour d'une autre appli), on prévient au lieu de laisser un écran noir
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ui.bulle('Image perdue : recharge la page', ORANGE); });
canvas.addEventListener('webglcontextrestored', () => location.reload());

if (DEBUG) {
  window.__plas = {
    IA: () => IA, etat: () => etat, phase: () => phase, prog, LIEUX, NIVEAUX, cam, monde,
    lancer: (n, mode = 'trankil') => lancerNiveau(typeof n === 'number' ? NIVEAUX[n - 1] : n, mode),
    poser: (x, z) => { repereSol = { x, z }; if (!repere) { repere = creerRepere(ROUGE); scene.add(repere); } poserSurSol(repere, x, z); if (phase === 'jeu') { phase = 'pose'; majPhase(); } majLimites(); },
    valider, suivant, menu: ouvrirMenu, versEcran, pointerSol,
  };
}
