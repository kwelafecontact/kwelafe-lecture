// Fèrm Péi : les vraies bêtes du Directeur d'effets (modèles Blender), photographiées en marche, au repos et tête au sol.
// Images fabriquées par outils/plantes-jeux/ (photographier-betes.cjs, ranger-betes.cjs). ?photos=0 rend les anciens dessins.
import { BETES } from './betes-photo-donnees.js';
export const actif = new URLSearchParams(location.search).get('photos') !== '0';
const imgs = new Map(), VERSION = 1, TAU = Math.PI * 2, REPOS = 8, MANGE = 9;
function image(nom) { let im = imgs.get(nom); if (!im) { im = new Image(); im.decoding = 'async'; im.src = new URL('./img/betes/' + nom + '.webp?v=' + VERSION, import.meta.url).href; imgs.set(nom, im); } return im.complete && im.naturalWidth > 0 ? im : null; }
// Dans les enclos : les bêtes de chaque espèce, et le côté de l'image par rapport à la taille du jeu.
const ENCLOS = { poule: [['poule-rousse', 'poule-noire', 'poule-rousse', 'coq-pei'], 1.2], canard: [['kanar-femelle', 'kanar-male'], 1.25], vache: [['vache-holstein'], 1.5], cabri: [['cabri-chevre', 'cabri-chevre', 'cabri-ti'], 1.32], cochon: [['cochon-noir', 'cochon-rose'], 1.42], zebu: [['boeuf-moka'], 1.45], brebis: [['brebis-laine'], 1.32] };
const PETIT = { 'cabri-ti': 0.62, 'coq-pei': 1.22, 'kanar-male': 1.12 };
// Autour des kaz : la couleur tirée par le jeu choisit la bête ; côté de l'image en unités du jeu.
const KAZ = { poule: { t: 25, n: c => ({ '#f6ecd8': 'coq-pei', '#7a4a2a': 'poule-noire', '#2a2a2a': 'poule-noire' })[c] || 'poule-rousse' }, canard: { t: 30, n: c => c === '#3a5a3a' ? 'kanar-male' : 'kanar-femelle' }, oie: { t: 32, n: () => 'zwa-blanche' }, chien: { t: 36, n: c => c === '#2a2a2a' || c === '#6a6a58' ? 'chien-noir' : 'chien-fauve' }, chat: { t: 27, n: c => c === '#4a4a4a' || c === '#2a2a2a' ? 'chat-noir' : 'chat-tigre' } };
const choix = (type, n) => { const l = ENCLOS[type][0]; return l[(n || 0) % l.length]; };
export function preparer(types) { if (!actif) return; for (const t of types) if (ENCLOS[t]) ENCLOS[t][0].forEach(image); }
export function preparerKaz() { if (actif) ['poule-rousse', 'poule-noire', 'coq-pei', 'kanar-femelle', 'kanar-male', 'zwa-blanche', 'chien-fauve', 'chien-noir', 'chat-tigre', 'chat-noir'].forEach(image); }
/** Chemin fait pendant une foulée, en unités du jeu : la patte posée ne glisse pas. s : taille du jeu, seulement pour les enclos. */
export function foulee(type, s) { const e = s ? ENCLOS[type] : KAZ[type]; if (!actif || !e) return 0; return s ? BETES[e[0][0]][3] * e[1] * s : BETES[e.n()][3] * e.t; }
function poser(c, nom, k, cote) { const im = image(nom); if (!im) return false; const [C, px, py] = BETES[nom]; c.drawImage(im, k * C, 0, C, C, -px * cote, -py * cote, cote, cote); return true; }
const vue = ph => Math.floor(((ph / TAU) % 1 + 1) % 1 * 8) % 8;
/** Une bête d'enclos, pieds en (0, 0), tête à droite. n : son numéro dans l'enclos. Rend false si l'image n'est pas là. */
export function bete(c, type, s, ph, mange, n) {
  if (!actif || !ENCLOS[type]) return false; const nom = choix(type, n), t = performance.now() / 1000 + (n || 0) * 0.7;
  return poser(c, nom, mange ? MANGE + (t % 1.6 > 1.15 ? 1 : 0) : ph ? vue(ph) : REPOS, ENCLOS[type][1] * s * (PETIT[nom] || 1));
}
/** Une bête du village. Si elle n'avance plus depuis un instant, elle se tient debout ; le chat s'assoit. */
export function village(c, k, ph) {
  const e = actif && KAZ[k.t]; if (!e) return false; const t = performance.now(); if (k.vuPh !== ph) { k.vuPh = ph; k.vuT = t; }
  return poser(c, e.n(k.c), t - (k.vuT || 0) > 350 ? (k.t === 'chat' ? 10 : REPOS) : vue(ph), e.t);
}
