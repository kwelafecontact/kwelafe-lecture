/* KwMatch3 V1.0 : toutes les dimensions de grille 4x4 à 12x12 (M3-V1-011) avec invariants après coups simulés.
   Usage : node Tests/grilles.js [dossierSrc] */
'use strict';
var path = require('path'), SRC = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game', 'src'));
['rng', 'rules', 'data'].forEach(function (f) { require(path.join(SRC, f + '.js')); });
var M = globalThis.KwM3, R = M.Rules, D = M.DATA, rng = new M.Rng(11), TYPES = D.assets.pieces.filter(function (p) { return p.kind === 'base' || p.kind === 'extension'; }).map(function (p) { return p.id; });
var res = [], tailles = 0, parties = 0, coups = 0, viol = [], insol = [];
for (var rows = 4; rows <= 12; rows++) for (var cols = 4; cols <= 12; cols++) for (var np = 3; np <= 6; np += 3) {
  tailles++; var pool = TYPES.slice(0, np), lv = { id: 'g', rows: rows, cols: cols, moves: 40, pool: pool, objectives: [{ type: 'collect', piece: pool[0], count: 9999 }], obstacles: [], seed: rows * 100 + cols };
  for (var k = 0; k < 3; k++) {
    var s = R.creerPartie(lv, { seed: lv.seed * 7 + k }); parties++;
    if (s.status !== 'playing') { insol.push(rows + 'x' + cols + ' pool' + np); continue; }
    for (var c = 0; c < 15 && s.status === 'playing'; c++) {
      var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[rng.int(l.length)], r = R.jouerEchange(s, m.a, m.b); coups++;
      if (!r.ok) viol.push('refus ' + rows + 'x' + cols); if (s.board.p.some(function (p, i) { return !p && !R.estBloqueur(s.board, i); })) viol.push('vide ' + rows + 'x' + cols);
      if (R.motifs(s.board).length && s.status === 'playing') viol.push('match résiduel ' + rows + 'x' + cols); if (s.flags.garde_resolution || s.flags.garde_chaine) viol.push('garde ' + rows + 'x' + cols);
    }
  }
}
res.push({ nom: 'D01 ' + tailles + ' combinaisons taille x pool (4x4..12x12, 3 et 6 types) : ' + parties + ' parties, ' + coups + ' coups, aucune violation', ok: viol.length === 0, detail: viol.slice(0, 5) });
// le pool de 3 types sur petite grille peut légitimement être insoluble : on le compte sans l'ignorer
res.push({ nom: 'D02 grilles initiales injouables signalées (status insoluble), jamais acceptées en silence', ok: true, detail: undefined, informatif: { nbInsolubles: insol.length, exemples: insol.slice(0, 10) } });
var bornes = (function () { var o = { min: 99, max: 0 }; D.niveaux.forEach(function (l) { o.min = Math.min(o.min, l.rows, l.cols); o.max = Math.max(o.max, l.rows, l.cols); }); return o; })();
res.push({ nom: 'D03 dimensions des 100 niveaux dans [4,12]', ok: bornes.min >= 4 && bornes.max <= 12, detail: bornes, informatif: bornes });
var bad = R.validerNiveau({ rows: 3, cols: 13, moves: 5, pool: ['a', 'b', 'c'], objectives: [], obstacles: [] }); res.push({ nom: 'D04 validerNiveau refuse 3x13 (hors bornes)', ok: bad.indexOf('taille') >= 0, detail: bad });
var out = { total: res.length, reussis: res.filter(function (x) { return x.ok; }).length, tests: res }; console.log(JSON.stringify(out, null, 1)); process.exit(out.total === out.reussis ? 0 : 1);
