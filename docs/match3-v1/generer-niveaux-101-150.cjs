'use strict';
/* Génère les niveaux 101 à 150 (déterministe) et règle le nombre de coups avec un robot glouton.
   Ne touche JAMAIS aux niveaux 1 à 100 : ils sont relus tels quels. Indicateur technique, pas un équilibrage humain.
   Usage : node tools/generer-niveaux-101-150.cjs */
const fs = require('fs'), path = require('path');
require('../src/rng.js'); require('../src/rules.js');
const M = globalThis.KwM3, R = M.Rules;
const racine = path.join(__dirname, '..');
const fichier = path.join(racine, 'data', 'levels.json'), assets = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'assets.json'), 'utf8'));
const doc = JSON.parse(fs.readFileSync(fichier, 'utf8'));
const anciens = doc.levels.filter(l => l.id <= 100);
if (anciens.length !== 100) throw Error('les 100 premiers niveaux sont introuvables');
const ids = assets.pieces.map(p => p.id);
function prng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* chapitres 11 à 15 (voisines de teinte distincte pour la lisibilité) : pièce vedette (les trois nouvelles images) + pièces voisines déjà présentes */
const CH = {
  11: { vedette: 'goyavier_coupe', autres: ['goyave', 'acerola', 'letchi', 'ramboutan', 'pitaya', 'physalis'], decor: 'hauts' },
  12: { vedette: 'mangue_coupee', autres: ['goyave', 'mangoustan', 'banane', 'pitaya', 'acerola'], decor: 'canne' },
  13: { vedette: 'noyau_letchi', autres: ['tamarin', 'avocat', 'pitaya', 'citron', 'longani'], decor: 'cirque' },
  14: { vedette: null, autres: ['goyavier_coupe', 'mangue_coupee', 'noyau_letchi', 'passion', 'combava', 'citron', 'banane', 'physalis'], decor: 'hauts' },
  15: { vedette: null, autres: ['goyavier_coupe', 'mangue_coupee', 'noyau_letchi', 'corossol', 'bibasse', 'mangoustan', 'carambole', 'fruit_pain'], decor: 'lagon' }
};
const TYPES_OBST = [['cagette', 1], ['liane', 1], ['caisse_lagon', 1], ['roche', 1], ['liane', 2], ['caisse_lagon', 2], ['roche', 2], ['cagette', 2], ['cadenas', 1]];

function construire(id) {
  const k = id - 101, ch = 11 + Math.floor(k / 10), t = k % 10, p = k / 49, cfg = CH[ch], rnd = prng(2026120300 + id * 7919);
  let pool;
  if (cfg.vedette) pool = [cfg.vedette].concat(cfg.autres.slice(0, 5));
  else { const a = cfg.autres.slice(), tire = []; while (tire.length < 6) tire.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); pool = tire; if (ch === 14 && pool.indexOf('goyavier_coupe') < 0 && t % 3 === 0) pool[5] = 'goyavier_coupe'; if (ch === 15) ['goyavier_coupe', 'mangue_coupee', 'noyau_letchi'].forEach((n, j) => { if (pool.indexOf(n) < 0 && (t + j) % 2 === 0) pool[5 - j] = n; }); pool = Array.from(new Set(pool)); while (pool.length < 6) { const c = cfg.autres[Math.floor(rnd() * cfg.autres.length)]; if (pool.indexOf(c) < 0) pool.push(c); } }
  const premier = pool[t % 2 === 0 ? 0 : 1], second = pool[t % 2 === 0 ? 2 : 3];
  const n1 = Math.round(20 + 12 * p + (t % 3)), n2 = Math.round(14 + 8 * p + (t % 2));
  const nObst = t < 2 ? 0 : Math.round(3 + 7 * p + (t % 3));
  const objectifs = [{ type: 'collect', piece: premier, count: n1 }, { type: 'collect', piece: second, count: n2 }];
  const obstacles = [], pris = {}, sorte = TYPES_OBST[(k * 3 + t) % TYPES_OBST.length], sorte2 = TYPES_OBST[(k + 5) % TYPES_OBST.length];
  while (obstacles.length < nObst) {
    const r = 1 + Math.floor(rnd() * 6), c = 1 + Math.floor(rnd() * 6), cle = r + ',' + c; if (pris[cle]) continue; pris[cle] = 1;
    const s = (obstacles.length % 3 === 2 && p > 0.4) ? sorte2 : sorte; obstacles.push({ row: r, col: c, type: s[0], hp: s[1] });
  }
  if (nObst) objectifs.push({ type: 'clear_obstacles', count: obstacles.length });
  return { id, chapter: ch, decor: cfg.decor, rows: 8, cols: 8, moves: 36, pool, objectives: objectifs, obstacles, seed: 1000 + id, status: 'candidate_balance_required' };
}
function taux(lv, n) { let w = 0; for (let i = 0; i < n; i++) { const s = R.creerPartie(lv, { seed: lv.seed + 7919 * i }); let c = 0; while (s.status === 'playing' && c++ < 100) { const x = R.indice(s); if (!x) break; if (!R.jouerEchange(s, x.a, x.b).ok) throw Error('coup légal refusé ' + lv.id); } if (s.status === 'win') w++; } return w / n; }
const nouveaux = [], rapport = [];
for (let id = 101; id <= 150; id++) {
  const lv = construire(id), cible = 0.88 - 0.33 * (id - 101) / 49;
  const err = R.validerNiveau(lv, ids); if (err.length) throw Error('niveau ' + id + ' invalide : ' + err.join(', '));
  let lo = 22, hi = 52; // plus petit nombre de coups qui atteint le taux visé
  while (lo < hi) { const m = (lo + hi) >> 1; lv.moves = m; if (taux(lv, 24) >= cible) hi = m; else lo = m + 1; }
  lv.moves = lo; const final = taux(lv, 40);
  rapport.push({ id, chapitre: lv.chapter, coups: lv.moves, cible: +cible.toFixed(2), tauxRobot: +final.toFixed(2), obstacles: lv.obstacles.length });
  nouveaux.push(lv);
}
doc.levels = anciens.concat(nouveaux);
fs.writeFileSync(fichier, JSON.stringify(doc, null, 2) + '\n');
fs.writeFileSync(path.join(racine, 'docs', 'calibrage-101-150.json'), JSON.stringify({ note: 'Robot glouton (R.indice), 40 parties par niveau, sans pouvoir ajouté à la main. Indicateur technique : un équilibrage humain reste nécessaire.', niveaux: rapport }, null, 1));
console.log('niveaux écrits :', doc.levels.length); console.log(rapport.filter((_, i) => i % 7 === 0).map(r => r.id + ': ' + r.coups + ' coups, robot ' + r.tauxRobot + ' (cible ' + r.cible + ')').join('\n'));
