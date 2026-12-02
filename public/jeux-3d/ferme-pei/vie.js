// Fèrm Péi : la vie du village d'autrefois (simulation).
// Un jour dure 12 minutes (1 heure de jeu = 30 s). Chaque villageois a son métier : il se réveille, travaille
// (canne, café, girofle, bois, bêtes, marché), déjeune, rend visite à un ami, soupe, danse le samedi soir et dort.
// La charrette à bœufs porte la canne coupée jusqu'à la rhumerie. Le marché vend le café, le girofle et la canne.
// Des événements bloquent la vie du village (arbre tombé, roue cassée) : seul le joueur peut les lever.
import { VILLAGEOIS } from './donnees.js';
import { KAZ_STYLES, kazGeom } from './dessin.js';

export const METIERS = [   // un ou plusieurs métiers par villageois
  { m: ['cafe', 'soins'], nom: 'cueille le café et soigne les bêtes' },
  { m: ['canne', 'charrette'], nom: 'coupe la canne et mène la charrette' },
  { m: ['marche'], nom: 'tient le marché' },
  { m: ['bois'], nom: 'coupe du bois' },
  { m: ['canne'], nom: 'coupe la canne' },
  { m: ['girofle', 'marche'], nom: 'cueille le girofle et vend au marché' },
  { m: ['charrette', 'bois'], nom: 'conduit la charrette et coupe du bois' },
  { m: ['marche', 'cafe'], nom: 'vend le café au marché' },
  { m: ['canne', 'girofle'], nom: 'coupe la canne et cueille le girofle' },
  { m: ['soins'], nom: 'soigne les bêtes' },
];
const ACT = {
  canne: { ic: '🪓', txt: 'Je coupe la canne', d: 13 }, cafe: { ic: '☕', txt: 'Je cueille le café', d: 14 },
  girofle: { ic: '🌿', txt: 'Je cueille le girofle', d: 14 }, bois: { ic: '🪓', txt: 'Je coupe du bois', d: 14 },
  geranium: { ic: '🌸', txt: 'Je coupe le géranium', d: 14 },
  jardin: { ic: '🌺', txt: 'J’arrose mes fleurs', d: 6 },
  gep: { ic: '🐝', txt: 'Rod lo gèp : je cherche un nid de guêpes', d: 16 }, tangue: { ic: '🐕', txt: 'Je chasse le tangue avec mon chien', d: 18 }, peche: { ic: '🎣', txt: 'Je pêche', d: 18 }, soins: { ic: '🌾', txt: 'Je soigne les bêtes', d: 12 }, marche: { ic: '🧺', txt: 'Je vends au marché', d: 18 },
};
// chasse aux guêpes (rod lo gèp), chasse au tangue avec un chien, pêche : étapes par fraction du temps de l'activité
const ETAPES = {
  gep: [[0, 'Je repère le nid de guêpes'], [0.34, 'J’enfume le nid : les guêpes s’éloignent'], [0.7, 'Je prélève le nid et ses larves']],
  tangue: [[0, 'Mon chien cherche la piste'], [0.4, 'Le chien aboie : un tangue !'], [0.72, 'Je prends le tangue à la main']],
  peche: [[0, 'Je lance la ligne'], [0.3, 'J’attends que ça morde'], [0.75, 'Ça mord ! Je remonte le poisson']],
};
// jardins créoles fleuris (plantes des vieux jardins de La Réunion : anthurium, hibiscus, bougainvillier, aloe vera, géranium rosat, basilic, rose ancienne, orchidée)
const FLEURS = ['anthurium', 'hibiscus', 'bougainvillier', 'rose', 'geranium', 'orchidee', 'aloe', 'basilic'];
const NOM_FLEUR = { anthurium: 'anthurium', hibiscus: 'hibiscus', bougainvillier: 'bougainvillier', rose: 'rose ancienne', geranium: 'géranium rosat', orchidee: 'orchidée', aloe: 'aloe vera', basilic: 'basilic' };
const JARDINIERS = [0, 2, 5, 7, 10, 11, 12, 13];
const PRIX = { canne: 3, cafe: 9, girofle: 12, geranium: 14 };
const PRODUIT = ['canne', 'cafe', 'girofle', 'geranium'], NOM_P = { canne: 'canne', cafe: 'café', girofle: 'girofle', geranium: 'géranium' };
const CULT = { canne: 'kann', girofle: 'jirof' };
export const MARCHE = { x: 960, y: 452 }, CHAMP = { x: 1534, y: 1556 };
export const CHAMPS_CANNE = [{ x0: 58, y0: 700, x1: 200, y1: 1800 }, { x0: 70, y0: 2240, x1: 540, y1: 2530 }, { x0: 1560, y0: 1470, x1: 2000, y1: 1630 }, { x0: 1062, y0: 1430, x1: 1190, y1: 1930 }, { x0: 2762, y0: 520, x1: 2990, y1: 840 }, { x0: 712, y0: 2370, x1: 1090, y1: 2540 }];
const JOUR_S = 720, LONG_JOUR = 24;
// les sept kaz du village : chaque kaz a son parc animal avec ses propres animaux (jamais la même quantité d'une kaz à l'autre)
export const KAZ_X = [160, 470, 2120, 2430, 2740, 3050, 3360], KAZ_Y = 374;
export const KAZ_DE = [0, 1, 2, 3, 4, 4, 5, 0, 1, 6, 5, 6, 3, 2];     // Zélie et Maëva, Jo et Kévin, Marcel et Josiane partagent leur kaz
const KAZ_ANIMAUX = [
  { poule: 5, canard: 0, oie: 2, chien: 1, chat: 0 }, { poule: 3, canard: 2, oie: 0, chien: 0, chat: 1 }, { poule: 2, canard: 4, oie: 1, chien: 1, chat: 0 },
  { poule: 0, canard: 3, oie: 3, chien: 0, chat: 1 }, { poule: 4, canard: 1, oie: 0, chien: 1, chat: 1 }, { poule: 6, canard: 0, oie: 1, chien: 0, chat: 0 }, { poule: 1, canard: 2, oie: 2, chien: 1, chat: 1 },
];
const COUL = { poule: ['#f6ecd8', '#b8482a', '#7a4a2a', '#2a2a2a', '#e8c070'], canard: ['#f6f2e6', '#8a6a40', '#3a5a3a'], chien: ['#8a5a2a', '#2a2a2a', '#d8c090'], chat: ['#d89a50', '#4a4a4a', '#e8e0d0', '#2a2a2a'] };
// conversations en créole réunionnais (à valider avec la graphie de l'Académie)
const CAUSERIES = [
  ['Bonzour, koman i lé ?', 'Mi lé byin, mèrsi. È ou ?'], ['Kosa ou i fé zordi ?', 'Mi koup kann pou la sharèt.'], ['Zordi i fé shod !', 'Wi, alon bwar in ti kafé !'],
  ['Mi sava o marshé vann mon kafé.', 'Bonn shans ! Mi artrouv ou la-ba.'], ['Mi donn a manzé bann poul.', 'Mi koné, zot i atann ou.'], ['Samdi swar i ni in bal !', 'Wi, mi sar dansé ziska la nwit !'],
  ['Mi artourn la kaz, i fé nwar.', 'Bonn nwit, a demin !'], ['Mi koup in ti boi pou lo fé.', 'Bon travay, mon zami !'], ['Ou la pa vi mon ti shien ?', 'Wi, i gambade dann lo zardin.'],
  ['Mèrsi pou lo ti kafé !', 'Pa de kwa, i fé plézir.'], ['Boudié i éklèr zordi !', 'Wi, lo tan lé bon pou la kann.'], ['I sa fé in ti kari pou midi.', 'Mmm, mi sant lo bon kari d\'ici !'],
];
const CAUSERIES_PB = [['Lo shemin lé bloké !', 'Fo ède, mi ariv !'], ['In gro pié d\'bwa lé tonbé !', 'Alon ranmas sa vitman !']];
const CAUSERIES_PLUIE = [['I tonm lo lapli, pran out parapli !', 'Mèrsi, mi lé paré.'], ['Lo shemin i vien bouèr !', 'Fé atansion, i glis !']];
const AIDES = ['fann du bois', 'arrozé lo zardin', 'répar la barièr', 'porté de l\'o'];
const fase = (h, jour) => h < 5.5 || h >= 22 ? 'nuit' : h < 7 ? 'reveil' : h < 12 ? 'travail' : h < 13.5 ? 'dej' : h < 17 ? 'travail' : h < 19 ? 'visite' : h < 22 ? (jour % 7 === 6 ? 'fete' : 'soir') : 'nuit';
const NOM_FASE = { nuit: '🌙 Nuit', reveil: '🐓 Réveil', travail: '⚒ Au travail', dej: '🍲 Déjeuner', visite: '🤝 Visites', soir: '🏠 Soirée', fete: '🎶 Bal du samedi' };
const rnd = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)];

function D_plante(c, q, x, y, t, seed) {
  const g = q.g, sc = 0.34 + 0.66 * g, soif = q.w < 0.2, bal = Math.sin(t * 1.4 + seed) * 0.03 + (soif ? 0.22 : 0), fl = g > 0.7 && !soif || g > 0.9;
  c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 1, 14 * sc, 3.4 * sc, 0, 0, 7); c.fill(); c.rotate(bal); c.scale(sc, sc);
  const vert = soif ? '#7a8a3a' : '#2f8a3a', feuille = (a, l, w2) => { c.save(); c.rotate(a); c.fillStyle = vert; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w2, -l * 0.5, 0, -l); c.quadraticCurveTo(-w2, -l * 0.5, 0, 0); c.fill(); c.restore(); };
  const petales = (cx2, cy2, n, r, col, cen) => { c.fillStyle = col; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + seed; c.beginPath(); c.ellipse(cx2 + Math.cos(a) * r * 0.7, cy2 + Math.sin(a) * r * 0.7, r * 0.6, r * 0.4, a, 0, 7); c.fill(); } if (cen) { c.fillStyle = cen; c.beginPath(); c.arc(cx2, cy2, r * 0.3, 0, 7); c.fill(); } };
  switch (q.t) {
    case 'anthurium': feuille(-0.5, 22, 7); feuille(0.5, 22, 7); feuille(0, 26, 8); c.strokeStyle = vert; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(3, -32); c.stroke(); if (fl) { c.fillStyle = '#d82a3a'; c.beginPath(); c.moveTo(3, -26); c.bezierCurveTo(-8, -34, -6, -46, 3, -50); c.bezierCurveTo(12, -46, 14, -34, 3, -26); c.fill(); c.strokeStyle = '#f0c040'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, -34); c.lineTo(8, -44); c.stroke(); } break;
    case 'hibiscus': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -16, 17, 17, 0, 0, 7); c.fill(); c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke(); if (fl) { petales(-6, -22, 5, 9, '#e8203a', '#f0d040'); petales(9, -12, 5, 7, '#ff7a3a', '#f0d040'); } break;
    case 'bougainvillier': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -16, 19, 15, 0, 0, 7); c.fill(); if (fl) for (let k = 0; k < 14; k++) { c.fillStyle = k % 3 ? '#d02a8a' : '#f060b0'; c.beginPath(); c.arc(Math.sin(k * 2.1 + seed) * 15, -16 + Math.cos(k * 1.7) * 11, 3.2, 0, 7); c.fill(); } break;
    case 'rose': c.fillStyle = vert; c.beginPath(); c.ellipse(0, -12, 13, 12, 0, 0, 7); c.fill(); c.strokeStyle = '#4a2a1a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -8); c.stroke(); if (fl) for (const [a, b] of [[-5, -16], [6, -20], [3, -9]]) { c.fillStyle = '#f08aa8'; c.beginPath(); c.arc(a, b, 5, 0, 7); c.fill(); c.strokeStyle = '#c04a70'; c.lineWidth = 1; c.beginPath(); c.arc(a, b, 2.6, 0, 5); c.stroke(); } break;
    case 'geranium': for (let k = -2; k <= 2; k++) feuille(k * 0.5, 15, 6); if (fl) for (let k = 0; k < 5; k++) { c.strokeStyle = vert; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -6); c.lineTo((k - 2) * 5, -24); c.stroke(); petales((k - 2) * 5, -26, 5, 4, '#f08ac0', '#fff'); } break;
    case 'orchidee': c.fillStyle = '#9a6a3a'; c.fillRect(-7, -6, 14, 8); feuille(-0.6, 16, 4); feuille(0.6, 16, 4); c.strokeStyle = '#4a7a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(14, -34, 22, -22); c.stroke(); if (fl) for (let k = 0; k < 5; k++) petales(4 + k * 4, -24 - Math.sin(k) * 8 + k * 0.5, 5, 3.4, k % 2 ? '#fff' : '#d8a0f0', '#f0d040'); break;
    case 'aloe': for (let k = -3; k <= 3; k++) { c.save(); c.rotate(k * 0.35); c.fillStyle = soif ? '#7a9a5a' : '#4a9a6a'; c.beginPath(); c.moveTo(-3, 0); c.lineTo(0, -26 + Math.abs(k) * 2); c.lineTo(3, 0); c.fill(); c.restore(); } if (fl) { c.strokeStyle = '#4a7a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -4); c.lineTo(2, -38); c.stroke(); c.fillStyle = '#ff8a2a'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(2, -34 + k * 3, 2.4, 3.6, 0, 0, 7); c.fill(); } } break;
    default: for (let k = -3; k <= 3; k++) feuille(k * 0.4, 14 + (k % 2) * 3, 5); if (fl) for (let k = 0; k < 4; k++) { c.fillStyle = '#fff'; c.beginPath(); c.arc((k - 1.5) * 4, -18 - (k % 2) * 4, 1.8, 0, 7); c.fill(); }   // basilic
  }
  if (soif) { c.font = '12px serif'; c.textAlign = 'center'; c.fillText('💧', 0, -46); }
  c.restore();
}
export function creerVie(A) {
  const V = { cart: null, cool: 60, evt: null, bubbles: [] };
  const sim = () => { const S = A.S(); if (!S) return null; if (!S.sim) S.sim = { h: 6, jour: 1, stock: { canne: 0, cafe: 0, girofle: 0, geranium: 0 }, vendu: 0, cartes: 0 }; if (S.sim.stock.geranium == null) S.sim.stock.geranium = 0; return S.sim; };
  V.sim = sim;
  V.phase = () => { const s = sim(); return s ? fase(s.h, s.jour) : 'travail'; };
  V.ms = ms => { const s = sim(); return s ? Date.UTC(2026, 0, 1) + ((s.h - 4 + 48) % 24) * 3600000 : ms; };   // éclairage : l'heure du jeu
  const heureTxt = s => { const h = Math.floor(s.h), m = Math.floor((s.h - h) * 60 / 10) * 10; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

  // ------------------------------------------------------------- choix d'une activité
  const epoque = () => { const n = (A.S() || {}).niv || 1; return n < 14 ? 'cafe' : n < 18 ? 'canne' : 'geranium'; };
  const lieu = (cle, p) => {
    const nb = Math.max(1, A.nbParcelles());
    if (cle === 'peche') { const l = rivages(); if (l.length) { const q = choix(l); return { x: q.x, y: q.y }; } cle = 'bois'; }
    if (cle === 'tangue') { const q = A.posArbre((p.id * 5 + Math.floor(Math.random() * 6)) % 8); return { x: q.x - 60, y: q.y + 30 }; }
    if (cle === 'gep') { const q = A.posArbre((p.id * 2 + 1 + Math.floor(Math.random() * 5)) % 8); return { x: q.x + 30, y: q.y + 24, nid: { x: q.x, y: q.y - 70 } }; }
    if (cle === 'bois') { try { const i = (p.id * 3 + Math.floor(Math.random() * 4)) % 8, q = A.posArbre(i); return { x: q.x + 24, y: q.y + 16 }; } catch (e) { /* repli ci-dessous */ } }
    if (cle === 'soins') { const b = A.BAT[choix(['poulailler', 'etable', 'cabris'])]; return { x: b.x + rnd(-40, 40), y: b.y + 26 }; }
    if (cle === 'marche') { const k = p.id % 5; return { x: MARCHE.x - 120 + k * 60, y: MARCHE.y + 34 }; }
    if (cle === 'canne' && Math.random() < 0.55) { const f = choix(CHAMPS_CANNE); return { x: rnd(f.x0 + 30, f.x1 - 30), y: f.y1 + 20 }; }   // dans les grands champs de canne
    let i = Math.floor(Math.random() * nb); const S = A.S();
    if (CULT[cle]) { const l = []; for (let k = 0; k < nb; k++) if (S.parcelles[k] && S.parcelles[k].c === CULT[cle]) l.push(k); if (l.length) i = choix(l); }   // la vraie parcelle de la culture quand il y en a une
    const q = A.parcPos(i); return { x: q.x + rnd(-30, 30), y: q.y + 40 };
  };
  let rivage = null;
  const rivages = () => { if (rivage) return rivage; rivage = []; try { for (let y = 520; y < 2400; y += 60) for (let x = 3560; x > 1500; x -= 20) if (!A.dansMer(x, y)) { if (x < 3540) rivage.push({ x: x - 14, y }); break; } } catch (e) { /* pas de mer */ } return rivage; };
  const mood = (p, d) => { p.humeur = Math.max(0, Math.min(1, (p.humeur ?? 0.6) + d)); };
  const casse = () => { const S = A.S(), sm = sim(); return sm ? (sm.casse = sm.casse || {}) : {}; };
  const home = p => { const c = casse(); let i = KAZ_DE[p.id]; for (let k = 0; k < KAZ_X.length && c[i] != null; k++) i = (i + 1) % KAZ_X.length; return i; };   // une kaz cassée : on dort chez un voisin
  V.casser = (i, n) => { const c = casse(); c[i] = 0; A.toast('🌀 Le cyclone a cassé une kaz !', 2600); };
  const feuPos = i => { const st = KAZ_STYLES[i % KAZ_STYLES.length]; return { x: KAZ_X[i] - st.W / 2 - 20, y: KAZ_Y + 16 }; };
  const choisir0 = (p, fo) => {
    const s = sim(), f = fo || fase(s.h, s.jour), mt = METIERS[p.id % METIERS.length], base = { fase: f, t: 0 };
    const maison = { x: p.abri, y: p.y0 + 14 }, iK = home(p);
    if (f === 'orage' || f === 'pluie') return { ...base, k: 'abri', ...maison, maison: true, ic: '🌧️', txt: 'Je m’abrite de la pluie', d: 1e9 };
    if (V.evt && V.evt.type === 'arbre' && (f === 'travail')) { mood(p, -0.08); return { ...base, k: 'attente', ...near(V.evt, p), ic: '⛔', txt: 'La route est bloquée !', d: 1e9 }; }
    if (f === 'nuit') return { ...base, k: 'dormir', ...maison, maison: true, dort: true, ic: '💤', txt: 'Je dors', d: 1e9 };
    if (f === 'reveil') return { ...base, k: 'reveil', x: KAZ_X[iK], y: KAZ_Y + 34, ic: '🐓', txt: 'Bonjour le jour !', d: 1e9 };
    if (f === 'dej' || f === 'soir') {
      mood(p, 0.12);
      if (p.id % 2 === (f === 'dej' ? 0 : 1) && !(V.evt)) { const fp = feuPos(iK); return { ...base, k: 'cuisine', x: fp.x + 16, y: fp.y + 8, ic: '🍲', txt: 'Je fais le cari au feu de bois', feu: iK, d: 1e9 }; }   // cuisine au feu de bois dans le jardin
      return { ...base, k: 'repas', ...maison, maison: true, ic: '🍛', txt: f === 'dej' ? 'Je déjeune' : 'Je soupe en famille', d: 1e9 };
    }
    if (f === 'visite') { const ami = passantsAutre(p), ik = KAZ_DE[ami.id]; return { ...base, k: 'visite', x: KAZ_X[ik] + 26, y: KAZ_Y + 46, ic: '🤝', txt: 'Je rends visite à ' + VILLAGEOIS[ami.id].nom.split(' ')[0], d: 1e9, ami: ami.id }; }
    if (f === 'fete') mood(p, 0.2);
    if (f === 'fete') return { ...base, k: 'fete', x: MARCHE.x + (p.id % 5 - 2) * 46 + rnd(-8, 8), y: MARCHE.y + 120 + Math.floor(p.id / 5) * 34, ic: '🎶', txt: 'On danse !', danse: true, d: 1e9 };
    if (JARDINIERS.includes(p.id) && Math.random() < 0.55 && !A.orage()) { const pl = PLOTS.find(q => q.owner === p.id); if (pl) { const pts = Array.from({ length: pl.n }, (_, m) => ({ ...pPos(pl, m), y: pl.y + 16, plante: [pl, m] })); const l = pts[pts.length - 1]; return { ...base, k: 'jardin', ...ACT.jardin, pts, x: l.x, y: l.y, d: 7, ic: '🌺', txt: 'J’arrose les fleurs de mon jardin' }; } }
    // le cyclone a cassé des kaz : tout le village aide à reconstruire
    const cs = Object.keys(casse());
    if (cs.length && Math.random() < 0.7) { const j = +choix(cs), st = KAZ_STYLES[j % KAZ_STYLES.length]; return { ...base, k: 'recons', x: KAZ_X[j] + rnd(-st.W / 2, st.W / 2), y: KAZ_Y + 44, ic: '🔨', txt: 'Nous reconstruisons une kaz ensemble', d: 7, kaz: j }; }
    // travail : parfois les courses ou un coup de main aux voisins
    const r = Math.random();
    if (r < 0.14 && (s.h >= 8 && s.h < 12 || s.h >= 14 && s.h < 17)) return { ...base, k: 'courses', x: MARCHE.x + rnd(-110, 110), y: MARCHE.y + 40, ic: '🧺', txt: 'Je fais les courses au marché', d: 9 };
    if (r < 0.27) { const j = (iK + 1 + Math.floor(Math.random() * (KAZ_X.length - 1))) % KAZ_X.length, st = KAZ_STYLES[j % KAZ_STYLES.length]; return { ...base, k: 'aide', x: KAZ_X[j] - st.W / 2 - 4, y: KAZ_Y + 36, ic: '🤲', txt: 'J’aide mon voisin à ' + choix(AIDES), d: 10, voisin: j }; }
    if (r >= 0.27 && r < 0.4 && !A.orage() && (s.h >= 7 && s.h < 17)) { const cle2 = ['gep', 'tangue', 'peche'][(p.id + s.jour) % 3]; const lg = lieu(cle2, p); return { ...base, k: cle2, ...lg, ...ACT[cle2], d: ACT[cle2].d * (1.5 - (p.humeur ?? 0.6)), nid: lg.nid }; }
    let cle = choix(mt.m); const ep = epoque();
    if (ep === 'cafe' && (cle === 'girofle' || (cle === 'canne' && Math.random() < 0.7))) cle = 'cafe';       // 1715 à 1815 : le café domine
    else if (ep === 'canne' && cle === 'cafe' && Math.random() < 0.6) cle = 'canne';
    else if (ep === 'geranium' && (cle === 'girofle' || cle === 'cafe') && Math.random() < 0.6) cle = 'geranium';
    if (cle === 'marche' && !(s.h >= 8 && s.h < 12 || s.h >= 14 && s.h < 17)) cle = mt.m.find(x => x !== 'marche') || 'soins';
    if (cle === 'charrette') {
      if (V.cart || s.stock[cargo()] >= 3 && !V.cart) return { ...base, k: 'charrette', x: CHAMP.x - 40, y: CHAMP.y + 40, ic: '🐂', txt: 'La charrette est prête', d: 1e9 };
      cle = 'canne';
    }
    if (cle === 'soins' && Math.random() < 0.7) {   // le portail du parc s'ouvre, le villageois entre donner à manger
      const j = Math.random() < 0.6 ? iK : Math.floor(Math.random() * KAZ_X.length), g = kazGeom(j), gx = KAZ_X[j] + g.gx, gy = KAZ_Y + g.gy;
      return { ...base, k: 'soins', pen: j, ic: '🌾', txt: 'Je donne à manger aux bêtes', d: 10 * (1.5 - (p.humeur ?? 0.6)),
        pts: [{ x: gx, y: gy + 20 }, { x: gx, y: gy + 6, ouvre: 'g' + j }, { x: gx + 2, y: gy - 10, ouvre: 'g' + j }], out: [{ x: gx, y: gy + 6, ouvre: 'g' + j }, { x: gx, y: gy + 22, ouvre: 'g' + j }], x: gx + 2, y: gy - 10 };
    }
    if (cle === 'marche') return { ...base, k: 'marche', ...lieu(cle, p), ...ACT.marche };
    return { ...base, k: cle, ...lieu(cle, p), ...ACT[cle], d: ACT[cle].d * (1.5 - (p.humeur ?? 0.6)) };
  };
  const decorer = (p, a) => {      // chemins d'entrée et de sortie par la porte
    const iK = home(p), kx = KAZ_X[iK], porteIn = { x: kx, y: KAZ_Y + 2, ouvre: 'p' + iK }, seuil = { x: kx, y: KAZ_Y + 26, ouvre: 'p' + iK }, rue = { x: kx, y: KAZ_Y + 42 };
    const sortie = p.dedans ? [porteIn, seuil, rue] : [];
    if (p.dedans) { p.x = kx; p.y = KAZ_Y + 2; }
    a.i = 0;
    if (a.maison) { a.x = kx; a.y = KAZ_Y + 2; a.pts = p.dedans ? [] : [rue, seuil, porteIn]; }
    else if (a.pts) a.pts = [...sortie, ...a.pts];
    else a.pts = [...sortie, { x: a.x, y: a.y }];
    return a;
  };
  const choisir = (p, fo) => decorer(p, choisir0(p, fo));
  const cargo = () => epoque() === 'cafe' ? 'cafe' : 'canne';
  const near = (e, p) => ({ x: e.x + (p.id % 5 - 2) * 34, y: e.y + 40 + Math.floor(p.id / 5) * 22 });
  const passantsAutre = p => { const l = A.passants().filter(q => q !== p); return l[(p.id + 1 + (sim().jour % 4)) % l.length] || p; };

  const fin = (p, v) => {      // ce que produit un geste de travail terminé
    const s = sim(), ec = A.ecran(p.x, p.y - 70);
    if (PRODUIT.includes(v.k)) { s.stock[v.k]++; A.flotte(p.x, p.y - 96, '+1 ' + NOM_P[v.k], '#e8f8c0'); mood(p, 0.03); }
    else if (v.k === 'bois') { if (A.place(1)) { A.ajouter('boiseuca', 1); A.flotte(p.x, p.y - 96, '+1 bois', '#f0d8b0'); } }
    else if (v.k === 'soins') { if (v.pen == null) for (const id of ['poulailler', 'etable', 'cabris']) (A.betes()[id] || []).forEach(b => b.heureux = 1); A.flotte(p.x, p.y - 96, '♥', '#ffc0d0'); mood(p, 0.04); }
    else if (v.k === 'marche') vendre(p);
    else if (v.k === 'courses') { vendre(p); mood(p, 0.05); A.flotte(p.x, p.y - 96, '🧺 Mèrsi !', '#fff'); }
    else if (v.k === 'aide') { mood(p, 0.08); const q = A.passants().find(o => KAZ_DE[o.id] === v.voisin); if (q) mood(q, 0.1); A.flotte(p.x, p.y - 96, 'Mèrsi voizin !', '#fff'); A.xp(1); }
    else if (v.k === 'cuisine') { mood(p, 0.1); }
    else if (v.k === 'jardin') { mood(p, 0.08); A.flotte(p.x, p.y - 96, '🌺 Mon jardin est beau !', '#ffd0e0'); A.xp(1); }
    else if (v.k === 'gep') { s.vendu += 6; A.gagner(6, A.ecran(p.x, p.y - 60)); A.flotte(p.x, p.y - 96, '+1 nid de guêpes (larves)', '#ffe8a0'); mood(p, 0.06); A.xp(1); }
    else if (v.k === 'tangue') { A.gagner(8, A.ecran(p.x, p.y - 60)); A.flotte(p.x, p.y - 96, '+1 tangue', '#e8d0b0'); mood(p, 0.07); A.xp(1); }
    else if (v.k === 'peche') { A.gagner(5, A.ecran(p.x, p.y - 60)); A.flotte(p.x, p.y - 96, '+1 poisson', '#c0e8ff'); mood(p, 0.05); A.xp(1); }
    else if (v.k === 'recons') { const c = casse(); if (c[v.kaz] != null) { c[v.kaz] += 0.2; mood(p, 0.04); A.flotte(p.x, p.y - 96, '🔨', '#fff'); A.son('tink', 0.14, 0.8, 300, 500); if (c[v.kaz] >= 1) { delete c[v.kaz]; A.toast('🏠 La kaz est reconstruite, mèrsi tout le monde !', 2600); A.xp(4); A.gagner(12, A.ecran(KAZ_X[v.kaz], KAZ_Y - 40)); } } }
    A.son('tink', 0.12, 1.1 + Math.random() * 0.5, 500, 700); void ec;
  };
  const vendre = p => {
    const s = sim(), k = ['geranium', 'girofle', 'cafe', 'canne'].find(c => s.stock[c] >= (c === 'canne' && epoque() !== 'cafe' ? 6 : c === 'canne' ? 4 : 1)); if (!k) return;
    s.stock[k]--; const gain = PRIX[k]; s.vendu += gain; A.gagner(gain, A.ecran(MARCHE.x, MARCHE.y - 40));
    A.flotte(MARCHE.x, MARCHE.y - 70, '+' + gain + ' ☆ ' + NOM_P[k], '#fff2b0');
  };

  // ------------------------------------------------------------- un villageois vit sa vie
  V.tick = (dt, p) => {
    const s = sim(); if (!s) return false;
    if (p.job || p.ret) { p.dort = false; p.agit = false; p.danse = false; return false; }
    if (A.orage()) { p.dort = false; p.agit = false; p.danse = false; p.vie = null; return false; }
    let v = p.vie; const f = fase(s.h, s.jour);
    if (!v || v.fini || v.fase !== f || (V.evt && V.evt.type === 'arbre' && v.k !== 'attente' && v.k !== 'dormir' && f === 'travail')) { if (v && v.dort && f !== 'nuit') p.dort = false; v = p.vie = choisir(p); }
    if (v.k === 'charrette' && V.cart) { const c = V.cart; v.x = c.x - 52 * c.dir; v.y = c.y + 14; }
    const dx = v.x - p.x, dy = v.y - p.y, d = Math.hypot(dx, dy), vit = (v.k === 'charrette' && V.cart ? 60 : 92);
    if (d > 6) { const pas = Math.min(d, vit * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; p.pause = 0; p.agit = false; p.danse = false; return true; }
    p.pause = 1; if (v.k === 'visite' && !v.salue) { v.salue = true; mood(p, 0.1); A.flotte(p.x, p.y - 96, choix(['Bonjour !', 'Ça va ?', 'Un ti café ?', 'Mi arrive !']), '#fff'); }
    v.t += dt; p.agit = v.k !== 'dormir' && v.k !== 'repas' && v.k !== 'reveil' && v.k !== 'attente' && v.k !== 'charrette'; p.danse = !!v.danse;
    if (v.dort) p.dort = true;
    if (v.k === 'repas' || v.k === 'visite') p.agit = false;
    if (v.t >= v.d) { fin(p, v); v.fini = true; }
    return true;
  };

  V.tick = (dt, p) => {
    const s = sim(); if (!s) return false;
    if (p.job || p.ret) { p.dedans = false; p.dort = false; p.agit = false; p.danse = false; return false; }
    const m = A.meteo(), orage = m === 'orage', pluie = m === 'pluie';
    const f = orage || (pluie && !p.para) ? (orage ? 'orage' : 'pluie') : fase(s.h, s.jour);
    if (p.causer > 0 && !p.dedans) { p.causer -= dt; p.pause = 1; p.agit = false; p.danse = false; return true; }
    let v = p.vie;
    const gene = V.evt && V.evt.type === 'arbre' && f === 'travail';
    if (!v || v.fini || v.fase !== f || (gene && v.k !== 'attente' && v.k !== 'dormir')) v = p.vie = choisir(p, f === 'orage' || f === 'pluie' ? f : null);
    if (v.k === 'charrette' && V.cart) { const c = V.cart; v.x = c.x - 52 * c.dir; v.y = c.y + 14; }
    let cur = null, tx = v.x, ty = v.y; if (v.pts && v.i < v.pts.length) { cur = v.pts[v.i]; tx = cur.x; ty = cur.y; }
    v.ouvre = cur && cur.ouvre || null;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), boue = (A.S().boue || 0), vit = (v.k === 'charrette' && V.cart ? 60 : 92) * (1 - 0.18 * boue) * (pluie && !p.para ? 1.25 : 1);
    if (cur && p.dedans) p.dedans = false;
    if (d > 6) { const pas = Math.min(d, vit * dt); p.x += dx / d * pas; p.y += dy / d * pas; if (Math.abs(dx) > 2) p.dir = Math.sign(dx); p.ph += dt * 9; p.pause = 0; p.agit = false; p.danse = false; return true; }
    if (cur) { if (cur.plante) V.arroser(cur.plante[0], cur.plante[1], p); v.i++; return true; }
    p.pause = 1; if (v.maison && !p.dedans) { p.dedans = true; p.x = v.x; p.y = v.y; }
    p.dort = !!(p.dedans && v.k === 'dormir');
    if (v.k === 'visite' && !v.salue) { v.salue = true; mood(p, 0.1); A.flotte(p.x, p.y - 96, choix(['Bonjour !', 'Ça va ?', 'Un ti kafé ?', 'Mi arrive !']), '#fff'); }
    v.t += dt; p.agit = !['dormir', 'repas', 'reveil', 'attente', 'charrette', 'abri', 'visite'].includes(v.k); p.danse = !!v.danse;
    if (ETAPES[v.k]) { const fr = v.t / v.d; let e = ETAPES[v.k][0][1]; for (const [a, tx2] of ETAPES[v.k]) if (fr >= a) e = tx2; v.txt = e; v.etape = ETAPES[v.k].filter(q => fr >= q[0]).length - 1; p.agit = v.k !== 'tangue' || v.etape === 2;
      if (v.k === 'tangue') { const dg = v.dog = v.dog || { x: p.x - 30, y: p.y + 6, dir: 1, ph: 0, tx: p.x, ty: p.y }; dg.ph += dt * 11; const tx3 = v.etape === 0 ? p.x + Math.sin(v.t * 1.3) * 110 : p.x + p.dir * 44, ty3 = v.etape === 0 ? p.y + 10 + Math.cos(v.t * 2.1) * 22 : p.y + 6; const dx3 = tx3 - dg.x, dy3 = ty3 - dg.y, d3 = Math.hypot(dx3, dy3); if (d3 > 3) { dg.x += dx3 / d3 * 78 * dt; dg.y += dy3 / d3 * 78 * dt; dg.dir = Math.sign(dx3) || dg.dir; } if (v.etape === 1 && Math.sin(v.t * 14) > 0.3) v.aboie = true; else v.aboie = false; }
      if (v.k === 'peche') p.agit = false; }
    if (v.k === 'cuisine') { v.t = Math.min(v.t, 1e8); p.agit = true; const kz = V.kz[v.feu]; if (kz) kz.feu = 2; if (v.fase === 'dej' || v.fase === 'soir') { v.mange = v.mange || 0; v.mange += dt; if (v.mange > 18) { v.k = 'repas'; p.agit = false; v.ic = '🍛'; v.txt = 'Je mange le cari'; } } }
    if (v.pen != null && !v.sorti && V.kz[v.pen]) { v.gather = (v.gather || 0) - dt; if (v.gather <= 0) { v.gather = 1.1; const kz = V.kz[v.pen], g = kazGeom(v.pen); for (const a of kz.animaux) if (a.pen) { a.tx = Math.max(KAZ_X[v.pen] + g.px0 + 6, Math.min(KAZ_X[v.pen] + g.px1 - 6, p.x + rnd(-16, 16))); a.ty = Math.max(KAZ_Y + g.py0 + 4, Math.min(KAZ_Y + g.py1 - 3, p.y + rnd(-2, 10))); } } }
    if (v.out) {
      if (!v.sorti) { if (v.t >= v.d) { v.sorti = true; v.pts = v.out; v.i = 0; v.t = 0; fin(p, v); } return true; }
      v.fini = true; return true;
    }
    if (v.t >= v.d) { fin(p, v); v.fini = true; }
    return true;
  };

  // ------------------------------------------------------------- portes, fenêtres, animaux, discussions, faune
  V.kz = KAZ_X.map((x, i) => ({ x, i, porte: 0, fen: 0, portail: 0, tP: -9, tG: -9, feu: 0, lit: false, dedans: 0, animaux: [] }));
  const regionPen = i => { const g = kazGeom(i), x = KAZ_X[i]; return { x0: x + g.px0 + 6, x1: x + g.px1 - 6, y0: KAZ_Y + g.py0 + 5, y1: KAZ_Y + g.py1 - 3 }; };
  V.kz.forEach((kz, i) => {
    const comp = KAZ_ANIMAUX[i], reg = regionPen(i), g = kazGeom(i);
    for (const t of ['poule', 'canard', 'oie', 'chien', 'chat']) for (let n = 0; n < comp[t]; n++) {
      const pen = t === 'poule' || t === 'canard' || t === 'oie';
      const a = { t, c: COUL[t] ? COUL[t][(i * 2 + n) % COUL[t].length] : '#fff', pen, dir: Math.random() < 0.5 ? 1 : -1, ph: Math.random() * 6, w: Math.random() * 2 };
      if (pen) { a.x = rnd(reg.x0, reg.x1); a.y = rnd(reg.y0, reg.y1); }
      else if (t === 'chien') { a.x = KAZ_X[i] + rnd(-g.W / 2, g.W / 2); a.y = KAZ_Y + rnd(32, 38); }
      else { a.x = KAZ_X[i] + g.W / 2 - 8; a.y = KAZ_Y + 4; a.spot = 0; }
      a.tx = a.x; a.ty = a.y; kz.animaux.push(a);
    }
  });
  const PLOTS = []; KAZ_X.forEach((x, i) => { const own = JARDINIERS.filter(id => KAZ_DE[id] === i); own.forEach((id, k) => { const w = 224 / own.length; PLOTS.push({ kaz: i, owner: id, x0: x - 112 + k * w + 6, x1: x - 112 + (k + 1) * w - 6, y: KAZ_Y + 70, n: own.length > 1 ? 4 : 5 }); }); });
  const jardins = () => { const sm = sim(); if (!sm) return []; if (!sm.jardin || sm.jardin.length !== PLOTS.length) sm.jardin = PLOTS.map((pl, j) => Array.from({ length: pl.n }, (_, m) => ({ t: FLEURS[(pl.kaz * 3 + j * 2 + m * 5) % FLEURS.length], g: 0.5 + ((m * 37 + j * 11) % 50) / 100, w: 0.7, r: 0 }))); return sm.jardin; };
  const pPos = (pl, m) => ({ x: pl.x0 + (m + 0.5) * (pl.x1 - pl.x0) / pl.n, y: pl.y });
  V.PLOTS = PLOTS; V.jardins = jardins; V.gouttes = [];
  V.arroser = (pl, m, p) => { const pl2 = jardins()[PLOTS.indexOf(pl)][m], q = pPos(pl, m); pl2.w = 1; pl2.g = Math.min(1, pl2.g + 0.06); for (let k = 0; k < 8; k++) V.gouttes.push({ x: q.x + rnd(-8, 8), y: q.y - 24 - rnd(0, 8), vy: rnd(30, 60), t: 0.5 }); A.son('tink', 0.08, 1.6, 900, 1300); if (p) A.flotte(q.x, q.y - 64, '💧', '#cfe8ff'); };
  const talk = { cool: 6 }, faune = { oiseaux: [], papillons: [], abeilles: [] };
  const fleursPos = () => { const l = []; for (let i = 0; i < KAZ_X.length; i++) { const st = KAZ_STYLES[i % KAZ_STYLES.length], x = KAZ_X[i]; l.push({ x: x - st.W / 2 - 4, y: KAZ_Y + 14 }, { x: x + 30, y: KAZ_Y + 18 }, { x: x - 26, y: KAZ_Y + 18 }); } for (const b of ['ruche1', 'ruche2']) if (A.BAT[b]) l.push({ x: A.BAT[b].x, y: A.BAT[b].y - 30 }); return l; };
  const initFaune = () => {
    const fl = fleursPos();
    for (let i = 0; i < 16; i++) { const f0 = fl[i % fl.length]; faune.papillons.push({ x: f0.x + rnd(-20, 20), y: f0.y - rnd(10, 40), tx: f0.x, ty: f0.y - 20, c: ['#ff8ab0', '#ffd24a', '#7ab8ff', '#fff', '#ff9a3c'][i % 5], ph: rnd(0, 6), f: f0 }); }
    for (let i = 0; i < 14; i++) { const f0 = fl[(i * 3 + 1) % fl.length]; faune.abeilles.push({ x: f0.x, y: f0.y - 10, ph: rnd(0, 6), f: f0, t: rnd(0, 6) }); }
    for (let i = 0; i < 9; i++) faune.oiseaux.push({ k: ['vierge', 'tisserin', 'paille', 'bulbul'][i % 4], x: rnd(100, 3500), y: rnd(120, 330), vx: (Math.random() < 0.5 ? -1 : 1) * rnd(38, 72), ph: rnd(0, 6), pose: null, tPose: rnd(4, 14) });
  };
  let faneInit = false;
  const vivre = (dt, s, f) => {
    V.t = (V.t || 0) + dt; const orage = A.meteo() === 'orage', pluie = A.meteo() === 'pluie', nuit = s.h < 5.8 || s.h >= 19.2;
    for (const kz of V.kz) { kz.demP = false; kz.demG = false; kz.dedans = 0; }
    for (const p of A.passants()) { if (p.dedans) V.kz[home(p)].dedans++; const v = p.vie; if (v && v.ouvre && !p.job) { const k = V.kz[+v.ouvre.slice(1)]; if (k) { if (v.ouvre[0] === 'p') kz_p(k); else kz_g(k); } } if (p.bulle) { if (p.bulle.d > 0) p.bulle.d -= dt; else if ((p.bulle.t -= dt) <= 0) p.bulle = null; } }
    function kz_p(k) { k.demP = true; } function kz_g(k) { k.demG = true; }
    V.kz.forEach((kz, i) => {
      if (kz.demP) kz.tP = V.t; if (kz.demG) kz.tG = V.t;
      const ap = V.t - kz.tP < 1.3 ? 1 : 0, ag = V.t - kz.tG < 1.5 ? 1 : 0, k = Math.min(1, dt * 5); kz.porte += (ap - kz.porte) * k; kz.portail += (ag - kz.portail) * k;
      const ouv = !orage && !pluie && s.h >= 6.3 + i * 0.12 && s.h < 18.2 + i * 0.15 ? 1 : 0; kz.fen += (ouv - kz.fen) * Math.min(1, dt * 1.6);   // les fenêtres s'ouvrent le matin et se ferment le soir ou sous la pluie
      kz.lit = (nuit || orage || pluie || s.h >= 18) && kz.dedans > 0; kz.feu = Math.max(0, kz.feu - dt);
      for (const a of kz.animaux) {    // les animaux vivent leur vie dans le parc et le jardin
        if (a.vole) continue;
        if (nuit && a.t !== 'chien') { a.ph += 0; continue; }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), vit = a.t === 'chien' ? 34 : a.t === 'chat' ? 22 : a.t === 'oie' ? 12 : 14;
        a.w -= dt;
        if (d < 2 || a.w <= 0) {
          a.w = rnd(1.5, 5);
          if (a.pen) { const r = regionPen(i); a.tx = rnd(r.x0, r.x1); a.ty = rnd(r.y0, r.y1); }
          else if (a.t === 'chien') { const g = kazGeom(i); a.tx = KAZ_X[i] + rnd(-g.W / 2 - 14, g.W / 2 + 6); a.ty = KAZ_Y + rnd(32, 40); }
          else { const g = kazGeom(i), sp = [{ x: KAZ_X[i] + g.W / 2 - 8, y: KAZ_Y + 4 }, { x: KAZ_X[i] - g.W / 2 + 4, y: KAZ_Y + 6 }, { x: KAZ_X[i] + 12, y: KAZ_Y + 20 }, { x: KAZ_X[i] - 20, y: KAZ_Y + 12 }]; const q = choix(sp); a.tx = q.x; a.ty = q.y; a.w = rnd(5, 12); }
        } else { const pas = Math.min(d, vit * dt); a.x += dx / d * pas; a.y += dy / d * pas; if (Math.abs(dx) > 1) a.dir = Math.sign(dx); a.ph += dt * (a.t === 'chien' ? 11 : 8); }
      }
    });
    // discussions en créole : deux villageois proches se parlent (bulles)
    talk.cool -= dt;
    if (talk.cool <= 0) {
      talk.cool = rnd(3, 6); const ps = A.passants().filter(p => !p.dedans && !p.bulle && (!p.vie || p.vie.k !== 'dormir'));
      for (let a = 0; a < ps.length; a++) for (let b = a + 1; b < ps.length; b++) {
        const p = ps[a], q = ps[b]; if (Math.hypot(p.x - q.x, p.y - q.y) > 95 || Math.random() > 0.5) continue;
        const l = V.evt ? choix(CAUSERIES_PB) : pluie ? choix(CAUSERIES_PLUIE) : choix(CAUSERIES);
        p.bulle = { txt: l[0], t: 3.4, d: 0 }; q.bulle = { txt: l[1], t: 3.4, d: 2.6 }; mood(p, 0.04); mood(q, 0.04);
        if (!p.job && !q.job) { p.causer = 6; q.causer = 6; p.dir = Math.sign(q.x - p.x) || p.dir; q.dir = Math.sign(p.x - q.x) || q.dir; }
        a = ps.length; break;
      }
    }
    // chiens errants (le jour) et voleurs (à la nuit tombée)
    V.vols = V.vols || []; V.coolVol = (V.coolVol ?? 40) - dt;
    const penAnim = i => V.kz[i].animaux.filter(a => a.pen && !a.vole), cassesV = casse();
    if (V.coolVol <= 0 && V.vols.length < 2 && !orage) {
      const nuitV = s.h >= 20.5 || s.h < 4.5, jourV = s.h >= 7 && s.h < 19;
      const cand = KAZ_X.map((_, i) => i).filter(i => penAnim(i).length && cassesV[i] == null);
      if (cand.length && (nuitV || jourV)) {
        const i = choix(cand), g = kazGeom(i), px = KAZ_X[i] + (g.px0 + g.px1) / 2, py = KAZ_Y + (g.py0 + g.py1) / 2, gauche = Math.random() < 0.5;
        const v = { type: nuitV ? 'voleur' : 'chien', kaz: i, x: gauche ? -40 : 3640, y: KAZ_Y + 62, dir: gauche ? 1 : -1, ph: 0, st: 'entre', tx: px, ty: py, taps: 0, need: nuitV ? 3 : 1, loot: null, sortie: gauche ? -60 : 3660, secousse: 0 };
        if (nuitV && Math.random() < 0.45) { const k = ['canne', 'cafe', 'girofle', 'geranium'].find(c2 => s.stock[c2] > 0); const objets = ['une bêche', 'une lanterne', 'une marmite', 'un panier', 'une machette']; v.cible = 'objet'; v.tx = KAZ_X[i] + 26; v.ty = KAZ_Y + 40; v.objet = k ? { stock: k } : { nom: choix(objets) }; }
        V.vols.push(v); V.coolVol = nuitV ? rnd(70, 130) : rnd(90, 160);
        A.toast(nuitV ? '🌙 Un voleur rôde près des kaz !' : '🐕 Un chien errant s’approche d’un parc !', 2600);
      } else V.coolVol = 20;
    }
    for (const v of V.vols) {
      v.ph += dt * 10; v.secousse = Math.max(0, v.secousse - dt);
      const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy), vit = v.type === 'chien' ? 120 : 76;
      if (v.st === 'entre') {
        if (d > 5) { v.x += dx / d * vit * dt; v.y += dy / d * vit * dt; v.dir = Math.sign(dx) || v.dir; }
        else { const kz = V.kz[v.kaz];
          if (v.cible === 'objet') { v.loot = v.objet; if (v.objet.stock) { s.stock[v.objet.stock]--; v.txt = '1 ' + NOM_P[v.objet.stock]; } else v.txt = v.objet.nom; }
          else { const l = penAnim(v.kaz); if (!l.length) { v.st = 'fuit'; continue; } const a = choix(l); a.vole = true; v.loot = { animal: a }; v.txt = 'un animal'; }
          v.st = 'fuit'; v.tx = v.sortie; v.ty = KAZ_Y + 62; A.flotte(v.x, v.y - 60, v.type === 'chien' ? '🐕 Au voleur !' : '🥷 Au voleur !', '#ffd0d0'); A.son('tink', 0.2, 0.6, 200, 300); }
      } else if (v.st === 'fuit') {
        const vf = vit * (v.secousse > 0 ? 0.3 : 1) * (v.type === 'voleur' ? 1.25 : 1), dx2 = v.tx - v.x; v.x += Math.sign(dx2) * vf * dt; v.y += (KAZ_Y + 62 - v.y) * Math.min(1, dt * 2); v.dir = Math.sign(dx2) || v.dir;
        if (v.loot && v.loot.animal) { const a = v.loot.animal; a.x = v.x + v.dir * 8; a.y = v.y - 2; a.dir = v.dir; a.ph = v.ph; }
        if (Math.abs(dx2) < 6) { v.fini = true; if (v.loot) { if (v.loot.animal) { const kz = V.kz[v.kaz], a = v.loot.animal; kz.animaux.splice(kz.animaux.indexOf(a), 1); kz.perdus = kz.perdus || []; kz.perdus.push({ a, t: V.t + 150 }); A.toast('😢 Un animal a été volé !', 2800); } else if (v.loot.nom) A.toast('😢 On a volé ' + v.loot.nom + ' !', 2800); else A.toast('😢 On a volé du ' + NOM_P[v.loot.stock] + ' !', 2800); } }
      }
    }
    V.vols = V.vols.filter(v => !v.fini);
    for (const kz of V.kz) if (kz.perdus && kz.perdus.length) { const r = kz.perdus.find(q => V.t >= q.t); if (r) { kz.perdus.splice(kz.perdus.indexOf(r), 1); const a = r.a, rg = regionPen(kz.i); a.vole = false; a.x = rnd(rg.x0, rg.x1); a.y = rnd(rg.y0, rg.y1); a.tx = a.x; a.ty = a.y; kz.animaux.push(a); } }   // un voisin ramène un animal plus tard
    // le jardin pousse : l'eau fait grandir, la pluie arrose, les fleurs se renouvellent
    { const J = jardins(); for (let j = 0; j < J.length; j++) for (const q of J[j]) { if (pluie || orage) q.w = 1; if (q.w > 0.05) q.g = Math.min(1, q.g + dt / 140); q.w = Math.max(0, q.w - dt / 80); q.r += dt; if (q.g >= 1 && q.r > 150 + (j * 17) % 40) { q.r = 0; q.g = 0.2; } } }
    for (const g of V.gouttes) { g.y += g.vy * dt; g.t -= dt; } V.gouttes = V.gouttes.filter(g => g.t > 0);
    // la boue : la pluie détrempe les chemins de terre, le soleil les sèche
    const cy = !!A.cyc(); if (V.cycPrev && !cy) { const c = casse(), n = 1 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) { const i = Math.floor(Math.random() * KAZ_X.length); if (c[i] == null) c[i] = 0; } A.toast('🌀 Le cyclone a cassé ' + Object.keys(c).length + ' kaz. Il faut les reconstruire !', 3200); } V.cycPrev = cy;
    const S = A.S(); for (const p of A.passants()) p.para = (pluie || orage) && p.id % 2 === 0; S.boue = Math.max(0, Math.min(1, (S.boue || 0) + dt * (orage ? 0.02 : pluie ? 0.012 : -0.004)));
    // oiseaux, papillons et abeilles
    if (!faneInit) { faneInit = true; initFaune(); }
    for (const o of faune.oiseaux) {
      if (pluie || orage) { o.pose = null; continue; }
      if (o.pose) { o.tPose -= dt; if (o.tPose <= 0) { o.pose = null; o.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(40, 70); o.tPose = rnd(8, 20); } continue; }
      o.x += o.vx * dt; o.ph += dt * (o.k === 'paille' ? 5 : 11); o.y += Math.sin(o.ph * 0.35) * 14 * dt;
      if (o.x < -60) o.x = 3660; if (o.x > 3660) o.x = -60;
      o.tPose -= dt; if (o.tPose <= 0 && o.k !== 'paille') { const i = Math.floor(Math.random() * KAZ_X.length), st = KAZ_STYLES[i % KAZ_STYLES.length]; o.pose = { x: KAZ_X[i] + rnd(-st.W / 4, st.W / 4), y: KAZ_Y - 98 }; o.x = o.pose.x; o.y = o.pose.y; o.tPose = rnd(4, 9); }
    }
    if (!nuit && !pluie && !orage) {
      for (const b of faune.papillons) { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy); b.ph += dt * 12; if (d < 8) { if (Math.random() < 0.02) { const fl = fleursPos(); b.f = choix(fl); b.tx = b.f.x + rnd(-24, 24); b.ty = b.f.y - rnd(8, 34); } else { b.tx = b.f.x + rnd(-24, 24); b.ty = b.f.y - rnd(8, 34); } } else { b.x += dx / d * 26 * dt + Math.sin(b.ph * 0.4) * 18 * dt; b.y += dy / d * 26 * dt + Math.cos(b.ph * 0.5) * 14 * dt; } }
      for (const b of faune.abeilles) { b.t += dt * 3; b.ph += dt * 40; b.x = b.f.x + Math.sin(b.t) * 26 + Math.sin(b.t * 2.3) * 8; b.y = b.f.y - 8 + Math.sin(b.t * 2) * 14; if (Math.random() < 0.004) { b.f = choix(fleursPos()); } }
    }
  };
  V.faune = faune;

  // ------------------------------------------------------------- le temps, les événements, la charrette
  let chipH = null, chipA = null, chipT = 0;
  V.maj = dt => {
    const s = sim(); if (!s) return; dt = Math.max(0, Math.min(0.1, dt));
    const avant = s.h; s.h += dt * LONG_JOUR / JOUR_S;
    if (s.h >= 24) { s.h -= 24; s.jour++; A.toast(`Jour ${s.jour} : le village a gagné ${s.vendu} ☆ au marché hier.`, 3200); s.vendu = 0; }
    const f = fase(s.h, s.jour), fa = fase(avant, s.jour);
    if (f !== fa && f === 'fete') A.toast('Samedi soir : bal au marché, tout le village danse !', 3200);
    if (f === 'fete' && Math.random() < dt * 0.8) { const e = A.ecran(MARCHE.x + rnd(-100, 100), MARCHE.y + 80); A.FX('etincelles', { x: e.x, y: e.y, intensite: 0.4 }); }
    // événement qui bloque la vie du village
    V.cool -= dt;
    if (!V.evt && V.cool <= 0 && f === 'travail') {
      if (V.cart && !V.cart.bloque && Math.random() < 0.5) { V.cart.bloque = true; V.evt = { type: 'roue', x: V.cart.x, y: V.cart.y, ic: '⚙️', txt: 'Roue de charrette cassée !' }; }
      else if (!V.cart) { V.evt = { type: 'arbre', x: rnd(900, 2800), y: 432, ic: '🌳', txt: 'Un arbre bloque la route !' }; }
      if (V.evt) { A.toast('⚠ ' + V.evt.txt + ' Touche-le pour aider.', 3600); A.son('tink', 0.5, 0.6, 300, 200); }
      V.cool = 20;
    }
    if (V.evt && V.evt.type === 'roue' && V.cart) { V.evt.x = V.cart.x; V.evt.y = V.cart.y; }
    // charrette à bœufs
    const c = V.cart;
    if (!c && s.stock[cargo()] >= 3 && f === 'travail' && !V.evt) {
      const cond = A.passants().find(p => !p.job && !p.dort && METIERS[p.id % METIERS.length].m.includes('charrette'));
      if (cond) { const ct = cargo(); s.stock[ct] -= 3; const u = A.BAT.rhumerie; V.cart = { x: CHAMP.x, y: CHAMP.y + 14, dir: -1, wp: [{ x: CHAMP.x, y: 1360 }, { x: 1240, y: 1360 }, { x: 1240, y: u.y + 40 }, { x: u.x + 110, y: u.y + 40 }], i: 0, bloque: false, ph: 0, charge: 3, type: ct }; A.toast(ct === 'cafe' ? 'La charrette à bœufs porte les sacs de café au grenier.' : 'La charrette à bœufs part livrer la canne à la rhumerie.', 2600); }
    } else if (c && !c.bloque && !(V.evt && V.evt.type === 'arbre') && f !== 'nuit') {
      const w = c.wp[c.i], dx = w.x - c.x, dy = w.y - c.y, d = Math.hypot(dx, dy), pas = 62 * dt;
      if (d < 8) { c.i++; if (c.i >= c.wp.length) { if (c.type === 'cafe') { A.gagner(14, A.ecran(c.x, c.y)); A.flotte(c.x, c.y - 90, '3 sacs de café livrés', '#f0d8b0'); } else { A.ajouter('kann', c.charge); A.gagner(10, A.ecran(c.x, c.y)); A.flotte(c.x, c.y - 90, `+${c.charge} canne livrée`, '#e8f8c0'); } A.xp(2); V.cart = null; } }
      else { c.x += dx / d * pas; c.y += dy / d * pas; c.dir = Math.sign(dx) || c.dir; c.ph += dt * 3; }
    }
    vivre(dt, s, f);
    // pastilles de l'écran
    chipT -= dt; if (chipT > 0) return; chipT = 0.5;
    const h = `${heureTxt(s)} · Jour ${s.jour} · ${NOM_FASE[f]}`;
    if (!chipH) { chipH = document.createElement('div'); chipH.id = 'vie-horloge'; chipH.style.cssText = 'position:fixed;right:10px;top:112px;z-index:5;background:rgba(255,252,240,.94);border:2px solid #5a3a1c;border-radius:16px;padding:4px 12px;font:700 13px system-ui,sans-serif;color:#4a2c12;pointer-events:none'; document.body.appendChild(chipH); }
    if (h !== chipH.textContent) chipH.textContent = h;
    const a = V.evt ? '⚠ ' + V.evt.txt : '';
    if (a && !chipA) { chipA = document.createElement('button'); chipA.id = 'vie-alerte'; chipA.style.cssText = 'position:fixed;right:10px;top:146px;z-index:6;background:#fff0e0;border:2px solid #c8402a;border-radius:16px;padding:6px 12px;font:700 13px system-ui,sans-serif;color:#9a2410;cursor:pointer'; chipA.onclick = () => { if (V.evt) A.centrer(V.evt.x, V.evt.y); }; document.body.appendChild(chipA); }
    if (chipA) { chipA.style.display = a ? 'block' : 'none'; if (a) chipA.textContent = a + ' (voir)'; }
  };

  V.evtSous = p => V.evt && Math.hypot(p.x - V.evt.x, p.y - (V.evt.y - 30)) < 70 ? V.evt : null;
  V.volSous = p => V.vols && V.vols.find(v => v.st === 'fuit' && v.loot ? Math.hypot(p.x - v.x, p.y - (v.y - 18)) < 60 : v.st === 'entre' && Math.hypot(p.x - v.x, p.y - (v.y - 18)) < 60);
  V.taper = v => {      // un clic fait lâcher la prise (chien : 1 clic, voleur : 3 clics)
    v.taps++; v.secousse = 0.6; A.son('tink', 0.25, 1.2, 500, 800); A.flotte(v.x, v.y - 56, v.taps >= v.need ? '✋ Lâche !' : '💥 ' + v.taps + '/' + v.need, '#fff');
    if (v.taps < v.need) return;
    if (v.loot) { if (v.loot.animal) { const a = v.loot.animal; a.vole = false; a.x = v.x + v.dir * 10; a.y = KAZ_Y + 60; const rg = regionPen(v.kaz); a.tx = rnd(rg.x0, rg.x1); a.ty = rnd(rg.y0, rg.y1); a.pen = true; a.w = 0.1; } else if (v.loot.stock) sim().stock[v.loot.stock]++; v.loot = null; }
    v.st = 'fuit'; v.tx = v.x < 1800 ? -60 : 3660; v.sortie = v.tx; v.need = 0; v.taps = 99; v.libere = true; A.xp(3); A.toast(v.type === 'chien' ? 'Bravo ! L’animal est sauvé.' : 'Bravo ! Le voleur a tout lâché.', 2400); A.FX('etincelles', { ...A.ecran(v.x, v.y - 30), intensite: 0.7 });
  };
  V.resoudre = () => {
    const e = V.evt; if (!e) return; V.evt = null; V.cool = rnd(45, 90);
    if (e.type === 'roue' && V.cart) V.cart.bloque = false;
    const ec = A.ecran(e.x, e.y - 40); A.FX('etincelles', { x: ec.x, y: ec.y, intensite: 0.8 }); A.son('parfait', 0.5, 1, 600, 1300);
    A.flotte(e.x, e.y - 90, 'Merci ! La vie reprend', '#fff'); A.xp(3); A.toast('Merci ! Le village reprend sa vie.', 2200);
  };

  // ------------------------------------------------------------- dessin
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const dessinerCharrette = (c, x, y, dir, ph, charge, D) => {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(0, 10, 66, 12, 0, 0, 7); c.fill();
    c.save(); c.scale(dir, 1);
    D.dessinerBete(c, 'zebu', 0 - 78, 4, 66, 1, ph, 0, 0);          // les bœufs devant, la charrette derrière
    c.fillStyle = '#7a4a22'; c.fillRect(-46, -2, 40, 5);               // timon
    c.fillStyle = '#9a6a30'; rr(c, 0, -34, 78, 30, 4); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(12 + i * 18, -34); c.lineTo(12 + i * 18, -4); c.stroke(); }
    for (let i = 0; i < Math.max(0, charge); i++) { c.strokeStyle = '#7ea83a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(4 + i * 8, -34); c.lineTo(34 + i * 10, -62 - (i % 2) * 6); c.stroke(); c.strokeStyle = '#a8d060'; c.lineWidth = 2; c.stroke(); }
    for (const wx of [18, 62]) { c.save(); c.translate(wx, 0); c.rotate(ph * 0.9 * (wx > 30 ? 1 : 1)); c.strokeStyle = '#3a2410'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.stroke(); c.lineWidth = 2; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.stroke(); c.rotate(Math.PI / 4); } c.restore(); }
    c.restore(); c.restore();
  };
  V.dessiner = (c, ajout, t, D) => {
    const s = sim(); if (!s) return;
    ajout(MARCHE.x, MARCHE.y, () => {          // le marché lontan
      c.save(); c.translate(MARCHE.x, MARCHE.y);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(0, 40, 190, 20, 0, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) { const x = -135 + i * 135;
        c.fillStyle = '#7a4a22'; c.fillRect(x - 54, -68, 6, 108); c.fillRect(x + 48, -68, 6, 108);
        for (let k = 0; k < 6; k++) { c.fillStyle = (k + i) % 2 ? '#fff6e0' : ['#c8402a', '#e8a020', '#2f9a5a'][i]; c.beginPath(); c.moveTo(x - 60 + k * 20, -70); c.lineTo(x - 40 + k * 20, -70); c.lineTo(x - 40 + k * 20, -44); c.quadraticCurveTo(x - 50 + k * 20, -36, x - 60 + k * 20, -44); c.fill(); }
        c.fillStyle = '#b07a3a'; c.fillRect(x - 52, -4, 104, 14); c.fillStyle = '#8a5a28'; c.fillRect(x - 52, 10, 104, 28);
        c.font = '22px serif'; c.textAlign = 'center'; c.fillText(['☕', '🌿', '🎋'][i], x - 22, -10); c.fillText(['🥭', '🍌', '🍍'][i], x + 22, -10); }
      c.fillStyle = '#fff6e0'; c.strokeStyle = '#5a3a1c'; c.lineWidth = 3; rr(c, -90, -112, 180, 30, 10); c.fill(); c.stroke();
      c.fillStyle = '#5a3a1c'; c.font = '700 17px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Marché lontan', 0, -97); c.restore();
    });
    const hz2 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    // boue sur les chemins de terre quand il pleut
    const bo = A.S().boue || 0;
    if (bo > 0.04) ajout(0, -1e5, () => { c.save(); for (let n = 0; n < 70; n++) { const x = 100 + hz2(n, 1) * 3400, y = 372 + hz2(n, 2) * 92, rx = 18 + hz2(n, 3) * 34; c.globalAlpha = Math.min(0.75, bo * 0.9); c.fillStyle = '#5a3c22'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.32, 0, 0, 7); c.fill(); if (bo > 0.45) { c.globalAlpha = (bo - 0.4) * 0.5; c.fillStyle = '#8fb0c0'; c.beginPath(); c.ellipse(x - 2, y - 1, rx * 0.6, rx * 0.16, 0, 0, 7); c.fill(); } }
      for (const m of [[1240, 0.2], [700, 0.5], [1240, 0.8]]) for (let n = 0; n < 14; n++) { const y = 460 + hz2(n, m[1] * 9) * 460; c.globalAlpha = Math.min(0.7, bo * 0.85); c.fillStyle = '#5a3c22'; c.beginPath(); c.ellipse(m[0] + (hz2(n, 4) - 0.5) * 24, y, 14 + hz2(n, 5) * 14, 5, 0, 0, 7); c.fill(); } c.restore(); });
    for (const v of V.vols || []) ajout(v.x, v.y, () => {
      if (v.type === 'chien') D.dessinerAnimalKaz(c, { t: 'chien', c: '#6a6a58' }, v.x, v.y, v.dir, v.ph, t, 0);
      else { c.save(); c.translate(v.x + (v.secousse > 0 ? Math.sin(t * 60) * 3 : 0), v.y); c.scale(v.dir, 1); const m = Math.sin(v.ph) * 3;
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 1, 11, 3, 0, 0, 7); c.fill();
        c.strokeStyle = '#1a1a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, -12); c.lineTo(-2 + m, 0); c.moveTo(2, -12); c.lineTo(2 - m, 0); c.stroke();
        c.fillStyle = '#22222c'; c.beginPath(); c.moveTo(-9, -12); c.lineTo(-6, -36); c.lineTo(6, -36); c.lineTo(9, -12); c.closePath(); c.fill();
        c.fillStyle = '#c8a07a'; c.beginPath(); c.arc(0, -42, 6, 0, 7); c.fill(); c.fillStyle = '#22222c'; c.beginPath(); c.arc(0, -44, 7, Math.PI, 0); c.fill(); c.fillRect(-9, -45, 18, 2.5);
        c.fillStyle = '#fff'; c.fillRect(2, -43, 2, 1.6); if (v.loot) { c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(-10, -24, 8, 10, 0, 0, 7); c.fill(); c.fillStyle = '#5a3a1a'; c.fillRect(-12, -35, 5, 3); } c.restore(); }
      if (v.loot || v.st === 'entre') { c.save(); c.font = '20px serif'; c.textAlign = 'center'; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 8); c.fillText('⚠️', v.x, v.y - 62); c.restore(); }
      if (v.loot && v.loot.animal) D.dessinerAnimalKaz(c, v.loot.animal, v.loot.animal.x, v.loot.animal.y, v.dir, v.ph, t, 4);
    });
    for (const p of A.passants()) { const v = p.vie; if (!v || p.dedans) continue;
      if (v.k === 'gep' && v.nid) ajout(v.nid.x, v.nid.y + 30, () => { const n = v.nid; c.save(); c.translate(n.x, n.y); if (v.etape < 2) { c.fillStyle = '#c8b090'; c.beginPath(); c.ellipse(0, 0, 11, 14, 0, 0, 7); c.fill(); c.strokeStyle = '#9a8060'; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(0, -8 + k * 5, 10 - Math.abs(k - 1.5) * 1.3, 0.2, Math.PI - 0.2); c.stroke(); } c.fillStyle = '#222'; c.beginPath(); c.arc(0, 12, 3, 0, 7); c.fill(); }
        for (let k = 0; k < (v.etape === 1 ? 3 : 7); k++) { const a = t * 3 + k * 1.9, r2 = v.etape === 1 ? 30 : 16; c.fillStyle = '#f0c020'; c.beginPath(); c.arc(Math.cos(a) * r2 * (v.etape === 1 ? 1 + (t * 0.6 % 1) : 1), Math.sin(a * 1.3) * 10 - 2, 1.8, 0, 7); c.fill(); }
        if (v.etape === 1) for (let k = 0; k < 5; k++) { const a = ((t * 0.7 + k / 5) % 1); c.globalAlpha = (1 - a) * 0.5; c.fillStyle = '#ccc'; c.beginPath(); c.arc(Math.sin(t + k * 2) * 8, 18 - a * 40, 5 + a * 8, 0, 7); c.fill(); } c.restore(); });
      if (v.k === 'tangue' && v.dog) { const dg = v.dog; ajout(dg.x, dg.y, () => { D.dessinerAnimalKaz(c, { t: 'chien', c: '#8a5a2a' }, dg.x, dg.y, dg.dir, dg.ph, t, v.aboie ? 3 : 0); if (v.aboie) { c.save(); c.font = '700 12px system-ui,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#4a2c12'; c.lineWidth = 3; c.strokeText('Ouah !', dg.x, dg.y - 26); c.fillText('Ouah !', dg.x, dg.y - 26); c.restore(); } }); if (v.etape === 1 || v.etape === 2) ajout(dg.x + 40, dg.y - 2, () => { if (v.etape === 2) return; c.save(); c.translate(dg.x + dg.dir * 36, dg.y); c.fillStyle = '#7a5a3a'; c.beginPath(); c.ellipse(0, -5, 10, 6, 0, 0, 7); c.fill(); c.strokeStyle = '#4a3220'; c.lineWidth = 1.2; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 2.6, -9); c.lineTo(k * 3.4, -14); c.stroke(); } c.restore(); }); }
      if (v.k === 'peche' && v.etape >= 1) ajout(p.x + p.dir * 24, p.y + 2, () => { const fx = p.x + p.dir * 24 + p.dir * 24, fy = p.y + 8; c.save(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(fx, fy, 8 + (t * 8 % 8), 3 + (t * 3 % 3), 0, 0, 7); c.stroke(); if (v.etape === 2) { c.font = '16px serif'; c.textAlign = 'center'; c.fillText('🐟', fx, fy - 12 - Math.abs(Math.sin(t * 7)) * 8); } c.restore(); }); }
    { const J = jardins(); PLOTS.forEach((pl, j) => ajout((pl.x0 + pl.x1) / 2, pl.y + 12, () => {
        c.save(); c.fillStyle = '#6a4a2a'; rr(c, pl.x0 - 4, pl.y - 6, pl.x1 - pl.x0 + 8, 30, 8); c.fill(); c.fillStyle = '#4a3220'; rr(c, pl.x0, pl.y - 2, pl.x1 - pl.x0, 22, 6); c.fill();
        c.fillStyle = '#9a9a92'; for (let k = 0; k < 9; k++) { c.beginPath(); c.ellipse(pl.x0 - 3 + k * (pl.x1 - pl.x0 + 6) / 8, pl.y + 24, 4, 2.4, 0, 0, 7); c.fill(); }   // bordure de pierres
        J[j].forEach((q, m) => { const o = pPos(pl, m); D_plante(c, q, o.x, o.y + 10, t, m + j); }); c.restore(); })); }
    for (const g of V.gouttes) ajout(g.x, g.y + 400, () => { c.fillStyle = 'rgba(160,210,255,.85)'; c.beginPath(); c.ellipse(g.x, g.y, 1.4, 2.6, 0, 0, 7); c.fill(); });
    const casses = casse();
    V.kz.forEach((kz, i) => {
      const x = KAZ_X[i], cassee = casses[i] != null, st = KAZ_STYLES[i % KAZ_STYLES.length];
      ajout(x, KAZ_Y + 28, () => { c.save(); c.translate(x, KAZ_Y);
        if (cassee) {
          c.save(); c.beginPath(); c.rect(-300, -44, 700, 200); c.clip(); D.dessinerKaz(c, i); c.restore();          // le toit est arraché : on ne voit plus que les murs
          c.fillStyle = '#6a4a2a'; for (let k = 0; k < 5; k++) { c.save(); c.translate(-st.W / 2 + 20 + k * st.W / 5, -44 + (k % 2) * 3); c.rotate(-0.4 + k * 0.2); c.fillRect(-2, -34, 4, 36); c.restore(); }
          c.fillStyle = '#9aa0a0'; for (let k = 0; k < 4; k++) { c.save(); c.translate(-st.W / 2 - 30 + k * 36 + hz2(k, i) * 20, 24 + (k % 2) * 6); c.rotate(0.3 + k); c.fillRect(-16, -2, 32, 5); c.restore(); }   // tôles et planches au sol
          const pr = casses[i]; if (pr > 0) { c.fillStyle = '#c89a5a'; c.fillRect(-st.W / 2 - 6, -44 - pr * 40, 5, 44 + pr * 40); c.fillRect(st.W / 2 + 1, -44 - pr * 40, 5, 44 + pr * 40); c.fillStyle = '#8a3a2a'; c.fillRect(-st.W / 2 - 6, -44 - pr * 40, st.W + 12, 5); }   // l'échafaudage monte à mesure que la kaz est refaite
          c.fillStyle = '#e8a020'; c.font = '28px serif'; c.textAlign = 'center'; c.fillText('🔨', 0, -62 - Math.abs(Math.sin(t * 4)) * 5);
        } else { D.dessinerKaz(c, i); D.dessinerKazVivant(c, i, { porte: kz.porte, fen: kz.fen, portail: kz.portail, lit: kz.lit }); }
        if (kz.feu > 0 || kz.feuT > 0) { const f0 = feuPos(i), fx = f0.x - x, fy = f0.y - KAZ_Y; c.fillStyle = '#6a6a6a'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(fx + Math.cos(k * 1.05) * 9, fy + Math.sin(k * 1.05) * 4, 3, 0, 7); c.fill(); }
          c.fillStyle = '#3a2a1a'; c.fillRect(fx - 8, fy - 2, 16, 3); const fl = 5 + Math.sin(t * 14 + i) * 2; c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(fx - 5, fy - 1); c.quadraticCurveTo(fx, fy - fl * 2.4, fx + 5, fy - 1); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(fx - 2.5, fy - 1); c.quadraticCurveTo(fx, fy - fl * 1.4, fx + 2.5, fy - 1); c.fill();
          c.fillStyle = '#2a2a2a'; c.beginPath(); c.ellipse(fx, fy - 9, 8, 5, 0, 0, 7); c.fill(); c.fillRect(fx - 8, fy - 14, 16, 5);   // la marmite de cari
          for (let k = 0; k < 4; k++) { const a = ((t * 0.5 + k / 4) % 1); c.globalAlpha = (1 - a) * 0.35; c.fillStyle = '#ddd'; c.beginPath(); c.arc(fx + Math.sin(t + k) * 6 + a * 8, fy - 20 - a * 36, 4 + a * 6, 0, 7); c.fill(); } c.globalAlpha = 1; }
        c.restore(); });
      for (const a of kz.animaux) if (!a.vole) ajout(a.x, a.y, () => D.dessinerAnimalKaz(c, a, a.x, a.y, a.dir, a.ph, t, 0));
    });
    ajout(CHAMP.x, CHAMP.y + 14, () => { if (!V.cart) dessinerCharrette(c, CHAMP.x, CHAMP.y + 14, -1, 0, Math.min(2, s.stock[cargo()]), D); });   // la charrette attend au champ
    if (V.cart) { const k = V.cart; ajout(k.x, k.y, () => dessinerCharrette(c, k.x, k.y, k.dir, k.ph, k.charge, D)); }
    if (V.evt) { const e = V.evt; ajout(e.x, e.y + 2, () => {
      c.save(); c.translate(e.x, e.y);
      if (e.type === 'arbre') { c.fillStyle = '#6a3e1a'; rr(c, -90, -22, 180, 30, 14); c.fill(); c.fillStyle = '#4a8a3a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-80 + i * 32, -26 + (i % 2) * 8, 22, 0, 7); c.fill(); } }
      const a = 0.6 + 0.3 * Math.sin(t * 6); c.globalAlpha = a; c.strokeStyle = '#c8402a'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 105, 34, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
      c.font = '34px serif'; c.textAlign = 'center'; c.fillText('⚠️', 0, -70 - Math.abs(Math.sin(t * 4)) * 8); c.restore(); }); }
  };
  // outils de travail : chaque métier a le sien (pioche pour planter, sabre pour la canne, hache pour le bois...)
  const OUTIL = { jardin: 'arrosoir', gep: 'torche', peche: 'ligne', canne: 'sabre', bois: 'hache', cafe: 'panier', girofle: 'perche', geranium: 'serpette', soins: 'seau', marche: 'balance', courses: 'cabas', recons: 'marteau', cuisine: 'louche', aide: 'beche', charrette: 'aiguillon' };
  V.outilDe = p => { const v = p.vie; if (!v || p.dedans || p.dort) return null; let o = OUTIL[v.k]; if (!o) return null; if ((v.k === 'cafe' || v.k === 'girofle' || v.k === 'geranium') && v.t < v.d * 0.4) o = 'pioche'; return o; };   // on bêche d'abord, on cueille ensuite
  V.outil = (c, p, t) => {
    const o = V.outilDe(p); if (!o) return; const v = p.vie, trav = p.agit && v.k !== 'cuisine' || v.k === 'cuisine';
    const sw = trav ? Math.sin(t * 8 + p.id) : 0, d = p.dir || 1, x = p.x + d * 13, y = p.y - 30;
    c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(-0.5 + sw * 0.9); c.lineCap = 'round'; c.lineJoin = 'round';
    const bois = '#7a4a22', fer = '#aab0b6', manche = (l, w = 3) => { c.strokeStyle = bois; c.lineWidth = w; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -l); c.stroke(); };
    if (o === 'sabre') { manche(8, 3); c.fillStyle = fer; c.beginPath(); c.moveTo(-1.5, -8); c.lineTo(-1.5, -34); c.quadraticCurveTo(7, -36, 5, -26); c.lineTo(1.5, -8); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -32); c.stroke(); }
    else if (o === 'hache') { manche(26); c.fillStyle = fer; c.beginPath(); c.moveTo(0, -26); c.lineTo(11, -30); c.lineTo(11, -16); c.lineTo(0, -19); c.closePath(); c.fill(); }
    else if (o === 'pioche') { manche(28); c.strokeStyle = '#8a9096'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-11, -22); c.quadraticCurveTo(0, -32, 11, -22); c.stroke(); }
    else if (o === 'beche') { manche(26); c.fillStyle = fer; c.fillRect(-5, -34, 10, 9); }
    else if (o === 'perche') { manche(36, 2.4); c.strokeStyle = '#6a8a3a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -38, 5, 0, 5); c.stroke(); }
    else if (o === 'serpette') { manche(8); c.strokeStyle = fer; c.lineWidth = 2.6; c.beginPath(); c.arc(5, -14, 7, Math.PI * 0.9, Math.PI * 2.1); c.stroke(); }
    else if (o === 'marteau') { manche(22); c.fillStyle = '#6a6a72'; c.fillRect(-7, -28, 14, 7); }
    else if (o === 'louche') { manche(20, 2.4); c.fillStyle = '#9a9aa2'; c.beginPath(); c.arc(0, -22, 4.5, 0, 7); c.fill(); }
    else if (o === 'aiguillon') { manche(34, 2.2); c.fillStyle = fer; c.fillRect(-1, -38, 2, 5); }
    else if (o === 'arrosoir') { c.rotate(0.3); c.fillStyle = '#4a8aa8'; c.fillRect(-7, -6, 13, 11); c.strokeStyle = '#3a6a88'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -6, 6, Math.PI, 0); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(6, -1); c.lineTo(15, -9); c.stroke(); c.fillStyle = '#3a6a88'; c.fillRect(13, -12, 5, 4); }
    else if (o === 'torche') { manche(24, 2.6); c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(-4, -24); c.quadraticCurveTo(0, -38 - Math.sin(t * 16) * 3, 4, -24); c.fill(); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-2, -24); c.quadraticCurveTo(0, -32, 2, -24); c.fill(); }
    else if (o === 'ligne') { c.rotate(0.6 - sw * 0.05); manche(40, 2); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(14, -30, 22, -2); c.stroke(); c.fillStyle = '#d83a3a'; c.beginPath(); c.arc(22, -2 + Math.sin(t * 3) * 1.5, 2.4, 0, 7); c.fill(); }
    else if (o === 'panier') { c.rotate(0.5 - sw * 0.9); c.fillStyle = '#c89a4a'; c.beginPath(); c.moveTo(-9, -4); c.lineTo(9, -4); c.lineTo(6, 8); c.lineTo(-6, 8); c.closePath(); c.fill(); c.strokeStyle = '#8a6a2a'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -4, 9, Math.PI, 0); c.stroke(); c.fillStyle = '#7a1a1a'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(-4 + k * 4, -5, 2.2, 0, 7); c.fill(); } }
    else if (o === 'cabas') { c.rotate(0.5); c.fillStyle = '#d8b878'; c.fillRect(-8, -2, 16, 14); c.strokeStyle = '#8a6a2a'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -2, 6, Math.PI, 0); c.stroke(); c.fillStyle = '#4a9a38'; c.beginPath(); c.arc(-3, -3, 3, 0, 7); c.fill(); }
    else if (o === 'seau') { c.rotate(0.4); c.fillStyle = '#9a7a4a'; c.beginPath(); c.moveTo(-7, -2); c.lineTo(7, -2); c.lineTo(5, 10); c.lineTo(-5, 10); c.closePath(); c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -2, 7, Math.PI, 0); c.stroke(); }
    else if (o === 'balance') { c.rotate(0.3); c.strokeStyle = '#6a4a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -8); c.lineTo(10, -8); c.moveTo(0, -8); c.lineTo(0, 6); c.stroke(); c.fillStyle = '#d8b040'; c.beginPath(); c.arc(-10, -4, 4, 0, Math.PI); c.arc(10, -4, 4, 0, Math.PI); c.fill(); }
    c.restore(); };
  V.parapluie = (c, p, t) => {
    if (!p.para || p.dedans || p.dort) return; const x = p.x, y = p.y - 66, col = ['#d83a3a', '#2a6ad8', '#f0b020', '#2a9a5a'][p.id % 4];
    c.save(); c.strokeStyle = '#4a3a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 4, y + 18); c.lineTo(x + 4, y - 14); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 26, y - 12); c.quadraticCurveTo(x + 4, y - 48, x + 34, y - 12); for (let k = 0; k < 4; k++) c.quadraticCurveTo(x - 26 + 15 * (k + 0.5) + k * 0, y - 6, x + 34 - (3 - k) * 15 + 0, y - 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + 4, y - 34); c.lineTo(x - 26 + k * 15, y - 12); c.stroke(); } c.restore(); };
  V.bulle = (c, p, t, zoomOK) => {      // bulle de discussion en créole
    const b = p.bulle; if (!b || b.d > 0 || p.dedans || !zoomOK) return;
    c.save(); c.font = '700 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(b.txt).width + 18, x = p.x, y = p.y - 112;
    c.globalAlpha = Math.min(1, b.t * 2); c.fillStyle = '#fffdf2'; c.strokeStyle = '#6a4a22'; c.lineWidth = 2; rr(c, x - w / 2, y - 14, w, 28, 12); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 6, y + 13); c.lineTo(x, y + 23); c.lineTo(x + 6, y + 13); c.closePath(); c.fillStyle = '#fffdf2'; c.fill(); c.stroke(); c.fillStyle = '#3a2410'; c.fillText(b.txt, x, y + 1); c.restore(); };
  V.faune_dessiner = (c, ajout, t) => {
    for (const o of faune.oiseaux) ajout(o.x, o.pose ? o.y + 4 : o.y + 140, () => { c.save(); c.translate(o.x, o.y); c.scale(o.vx < 0 ? -1 : 1, 1); const col = { vierge: '#c8402a', tisserin: '#f0c020', paille: '#fff', bulbul: '#5a4a3a' }[o.k], ail = o.pose ? 0 : Math.sin(o.ph) * 6;
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 6, 3.4, 0, 0, 7); c.fill(); c.beginPath(); c.arc(5.5, -2, 2.6, 0, 7); c.fill(); c.fillStyle = '#e8a020'; c.beginPath(); c.moveTo(8, -2); c.lineTo(11, -1.4); c.lineTo(8, -0.6); c.fill();
      if (o.k === 'paille') { c.strokeStyle = '#d83030'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-22, 4); c.stroke(); } else { c.fillStyle = col; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-11, 2); c.lineTo(-5, 2); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(-1, -1); c.lineTo(-4, -6 - ail); c.lineTo(3, -1); c.fill(); c.restore(); });
    for (const b of faune.papillons) ajout(b.x, b.y + 30, () => { c.save(); c.translate(b.x, b.y); const w = Math.abs(Math.sin(b.ph)) * 4 + 1; c.fillStyle = b.c; c.beginPath(); c.ellipse(-2.5, 0, w, 3.4, -0.4, 0, 7); c.ellipse(2.5, 0, w, 3.4, 0.4, 0, 7); c.fill(); c.fillStyle = '#333'; c.fillRect(-0.5, -3, 1, 6); c.restore(); });
    for (const b of faune.abeilles) ajout(b.x, b.y + 20, () => { c.save(); c.translate(b.x, b.y); c.fillStyle = '#f0c020'; c.beginPath(); c.ellipse(0, 0, 3, 2, 0, 0, 7); c.fill(); c.fillStyle = '#222'; c.fillRect(-0.8, -2, 1, 4); c.fillRect(1, -2, 1, 4); c.fillStyle = 'rgba(255,255,255,.7)'; const w = Math.sin(b.ph) * 2; c.beginPath(); c.ellipse(-1, -2.5, 2.2, 1 + Math.abs(w) * 0.4, 0, 0, 7); c.fill(); c.restore(); });
  };
  V.pastille = (c, p, t, zoomOK) => {    // petit pictogramme de l'activité au-dessus de chaque villageois
    const v = p.vie; if (!v || p.job || !v.ic) return;
    if (p.dedans) { const x0 = KAZ_X[home(p)] + (p.id % 2 ? 22 : -22), y0 = KAZ_Y - 112; c.save(); c.globalAlpha = 0.92; c.fillStyle = '#fff'; c.beginPath(); c.arc(x0, y0, 12, 0, 7); c.fill(); c.font = '14px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ic, x0, y0 + 1); c.restore(); return; }
    const y = p.y - 76 - Math.sin(t * 3 + p.id) * 1.5;
    c.save(); c.globalAlpha = 0.92; c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, y, 12, 0, 7); c.fill(); c.font = '14px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ic, p.x, y + 1);
    if (zoomOK) { const n = Math.round((p.humeur ?? 0.6) * 3); c.font = '10px serif'; c.fillText('♥'.repeat(n) || '·', p.x, y + 17); }
    if (zoomOK) { c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(v.txt).width + 12; c.fillStyle = 'rgba(255,252,240,.92)'; rr(c, p.x - w / 2, y - 40, w, 20, 8); c.fill(); c.fillStyle = '#4a2c12'; c.fillText(v.txt, p.x, y - 30); }
    c.restore();
  };
  return V;
}
