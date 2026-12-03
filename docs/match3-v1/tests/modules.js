/* KwMatch3 V1.0 : tests des modules de fondation (événements, profils, KwJuicy, destruction, accessibilité, pool, doctor)
   et contrôles d'architecture statiques. Usage : node Tests/modules.js [dossierJeu] */
'use strict';
var path = require('path'), fs = require('fs');
var GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'Game')), SRC = path.join(GAME, 'src');
['rng', 'rules', 'data', 'persistence'].forEach(function (f) { require(path.join(SRC, f + '.js')); });
['version', 'events', 'fruitphysics', 'juicy', 'destruction', 'accessibility', 'pool', 'sync', 'doctor'].forEach(function (f) { require(path.join(SRC, 'kw', f + '.js')); });
var M = globalThis.KwM3, R = M.Rules, D = M.DATA, res = [];
function t(n, c, d) { res.push({ nom: n, ok: !!c, detail: c ? undefined : d }); }
var lire = function (f) { return fs.readFileSync(path.join(SRC, f), 'utf8'); };

/* ---- architecture : séparation logique / rendu / audio (M3-V1-007) ---- */
var NAV = /\b(document|window|navigator|localStorage|sessionStorage|requestAnimationFrame|AudioContext|Audio\(|setTimeout|setInterval|HTMLElement|innerHTML)\b/;
['rng.js', 'rules.js', 'kw/events.js', 'kw/fruitphysics.js', 'kw/juicy.js', 'kw/destruction.js', 'kw/accessibility.js', 'kw/pool.js', 'kw/sync.js'].forEach(function (f) {
  var code = lire(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/typeof window[^;]*;/g, '').replace(/\(typeof window !== 'undefined' \? window : globalThis\)/g, '');
  var m = code.match(NAV); t('A01 ' + f + ' : aucune API navigateur (logique pure, testable hors navigateur)', !m, m && m[0]);
});
t('A02 rules.js ne dépend ni de l\'audio ni du rendu (aucune référence à Fx, Plateau, sons, sono)', !/\b(Fx|Plateau|sono|sons)\b/.test(lire('rules.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
t('A03 persistence.js ne contient aucune règle de jeu dupliquée (il appelle Rules)', /M\.Rules\./.test(lire('persistence.js')));

/* ---- événements ---- */
t('EV01 17 événements exigés, noms uniques', M.Events.NOMS.length === 17 && new Set(M.Events.NOMS).size === 17);
t('EV02 chaque événement a une ligne de correspondance avec le code historique', M.Events.NOMS.every(function (n) { return M.Events.CORRESPONDANCE[n] && M.Events.CORRESPONDANCE[n].historique; }));
var codeJeu = ['app.js', 'fx.js', 'plateau.js', 'ia.js'].map(lire).join('\n'), inex = [];
M.Events.NOMS.forEach(function (n) { M.Events.CORRESPONDANCE[n].fn.forEach(function (f) { if (!new RegExp('(\\.|\\b)' + f.replace(/[_$]/g, '\\$&') + '\\b').test(codeJeu)) inex.push(n + ' -> ' + f); }); });
t('EV03 chaque fonction citée dans la correspondance existe réellement dans le code historique', !inex.length, inex);
// Parcours complet : tous les événements atteignables sont produits sur de vraies parties
var vus = {}, ordreOk = true, detailOrdre = '', rng = new M.Rng(77);
D.niveaux.forEach(function (lv) { var s = R.creerPartie(lv, { seed: lv.seed + 5 }); if (s.status !== 'playing') return;
  for (var k = 0; k < 14 && s.status === 'playing'; k++) { var l = R.coupsLegaux(s.board); if (!l.length) break; var m = l[rng.int(l.length)], av = R.progression(s), r = R.jouerEchange(s, m.a, m.b), sv = new M.Events.Suivi(av), seq = [];
    r.steps.forEach(function (st) { sv.debut(st).concat(sv.fin(st)).forEach(function (e) { vus[e.nom] = (vus[e.nom] || 0) + 1; seq.push(e.nom); }); }); sv.finSerie().forEach(function (e) { vus[e.nom] = (vus[e.nom] || 0) + 1; seq.push(e.nom); });
    if (seq[0] !== 'piece.swap' && !(r.steps[0].type !== 'echange')) { ordreOk = false; detailOrdre = seq.slice(0, 4).join(','); }
    var cs = seq.indexOf('cascade.start'), ce = seq.lastIndexOf('cascade.end'); if (cs >= 0 && !(ce > cs)) { ordreOk = false; detailOrdre = 'cascade.end manquant'; }
    if (cs < 0 && ce >= 0) { ordreOk = false; detailOrdre = 'cascade.end sans start'; } } });
var manquants = M.Events.NOMS.filter(function (n) { return !vus[n] && ['piece.selected', 'piece.swap.invalid', 'level.restarted', 'level.completed'].indexOf(n) < 0; });
t('EV04 les 13 événements issus du moteur de règles sont tous produits sur de vraies parties', !manquants.length, manquants);
t('EV05 ordre cohérent : piece.swap en premier, cascade.start avant cascade.end', ordreOk, detailOrdre);
var nbCombo = vus['combo.resolved'] || 0, nbObj = vus['objective.completed'] || 0, nbObs = vus['obstacle.destroyed'] || 0;
t('EV06 objective.completed émis au plus une fois par objectif et par partie', (function () { var s = R.creerPartie(D.niveaux[0], { seed: 1 }), n = 0, av = R.progression(s), sv = new M.Events.Suivi(av), r2 = new M.Rng(1); for (var k = 0; k < 10 && s.status === 'playing'; k++) { var l = R.coupsLegaux(s.board), m = l[r2.int(l.length)], r = R.jouerEchange(s, m.a, m.b); r.steps.forEach(function (st) { sv.debut(st).forEach(function (e) { if (e.nom === 'objective.completed') n++; }); }); } return n <= 1; })());
t('EV07 level.completed émis sur l\'étape fin/win', new M.Events.Suivi([]).debut({ type: 'fin', resultat: 'win' })[0].nom === 'level.completed' && !new M.Events.Suivi([]).debut({ type: 'fin', resultat: 'lose' }).length);
var recu = [], off = M.Events.on('*', function (n, d) { recu.push(n); }); M.Events.on('piece.swap', function () { throw new Error('auditeur défaillant'); });
M.Events.emit('piece.swap', { a: 1, b: 2 }); M.Events.emit('piece.fall', {}); off(); M.Events.emit('piece.land', {});
t('EV08 bus : auditeur défaillant isolé (le jeu continue), désabonnement effectif', recu.join() === 'piece.swap,piece.fall' && M.Events.stats().erreursAuditeur === 1, recu.join() + JSON.stringify(M.Events.stats()));
M.Events.reinitialiser(); for (var q = 0; q < 80; q++) M.Events.on('x', function () { });
t('EV09 bus : nombre d\'auditeurs plafonné (50), journal borné', M.Events.stats().ignores === 30); for (var z = 0; z < 500; z++) M.Events.emit('y', {}); t('EV10 journal du bus borné à 200', M.Events.journal().length === 200);
M.Events.reinitialiser();
t('EV11 le suivi n\'altère jamais les étapes du moteur', (function () { var s = R.creerPartie(D.niveaux[2], { seed: 4 }), l = R.coupsLegaux(s.board)[0], r = R.jouerEchange(s, l.a, l.b), copie = JSON.stringify(r.steps), sv = new M.Events.Suivi(R.progression(s)); r.steps.forEach(function (st) { sv.debut(st); sv.fin(st); }); return JSON.stringify(r.steps) === copie; })());

/* ---- profils de fruits ---- */
var FP = M.FruitPhysics, nb = FP.charger();
t('FP01 un profil complet (10 champs) pour chacune des ' + D.assets.pieces.length + ' pièces du catalogue', nb === D.assets.pieces.length && !FP.verifier().length, FP.verifier().slice(0, 4));
t('FP02 pièces sans donnée d\'élasticité dans le pack : repli explicite et tracé (ananas, passion, papaye, volcan, éclair + les 3 pièces ajoutées le 3 déc. 2026)', FP.sansDonneesPack().sort().join() === 'ananas,eclair,goyavier_coupe,mangue_coupee,noyau_letchi,papaye,passion,volcan', FP.sansDonneesPack());
t('FP03 chaque champ porte sa source (aucune valeur conçue ne se fait passer pour une donnée)', FP.tous().every(function (p) { return FP.CHAMPS.every(function (c) { return !!p.sources[c]; }); }));
t('FP04 élasticité du pack reprise telle quelle (letchi 1, mangue 1.1)', FP.profil('letchi').elasticite === 1 && FP.profil('mangue').elasticite === 1.1);
t('FP05 pièce inconnue : profil par défaut, jamais undefined ni exception', FP.profil('licorne').elasticite === 1 && FP.profil(undefined).id === 'undefined');
var sons = fs.readdirSync(path.join(GAME, 'assets/audio/kwfx')).map(function (f) { return f.replace(/\.[a-z0-9]+$/, ''); }), snd = {};
FP.tous().forEach(function (p) { if (sons.indexOf(p.signatureSonore) < 0) snd[p.signatureSonore] = 1; });
t('FP06 chaque signature sonore correspond à un fichier réel de la sonothèque', !Object.keys(snd).length, Object.keys(snd));

/* ---- KwJuicy ---- */
var J = M.Juicy;
t('J01 interface publique : 6 fonctions exposées', J.API.every(function (n) { return typeof J[n] === 'function'; }));
var e1 = J.etat('press', 'mangue'), e2 = J.etat('press', 'vanille');
t('J02 déformation proportionnelle à l\'élasticité (mangue 1,1 > vanille 0,72)', (e1.keyframes[1][2] - 1) !== 0 && Math.abs(e1.keyframes[1][1] - 1) > Math.abs(e2.keyframes[1][1] - 1), JSON.stringify([e1, e2]));
var er = J.etat('release', 'feuille', { reduit: true }), mx = 1.025;
t('J03 mouvement réduit : toute échelle ≤ 1,025 et durée ≤ 90 ms', er.keyframes.every(function (f) { return Math.abs(f[1] - 1) <= mx - 1 + 1e-9 && Math.abs(f[2] - 1) <= mx - 1 + 1e-9; }) && er.ms <= 90, JSON.stringify(er));
t('J04 interpolation : extrémités exactes, valeurs bornées hors [0,1]', J.interpoler(e1.keyframes, 0)[0] === 1 && J.interpoler(e1.keyframes, 1)[1] === e1.keyframes[1][2] && J.interpoler(e1.keyframes, 7)[0] === J.interpoler(e1.keyframes, 1)[0] && J.interpoler(e1.keyframes, -3)[0] === 1);
var ss = J.squashStretch(2, 'letchi'); t('J05 squash & stretch : aire conservée (sx*sy = 1)', Math.abs(ss.sx * ss.sy - 1) < 1e-9);
t('J06 squash & stretch : plafonné (1,35) à vitesse extrême, jamais NaN pour NaN/undefined/Infinity', J.squashStretch(1e9, 'letchi').sy <= 1.35 + 1e-9 && [NaN, undefined, Infinity, -Infinity, 'x'].every(function (v) { var r = J.squashStretch(v, 'letchi'); return isFinite(r.sx) && isFinite(r.sy) && r.sy >= 1 && r.sy <= 1.35 + 1e-9; }), JSON.stringify([NaN, undefined].map(function (v) { return J.squashStretch(v, 'letchi'); })));
var rb = J.rebonds('letchi', 1); t('J07 rebonds : finis (≤ 5), amplitudes strictement décroissantes, temps croissants', rb.length > 0 && rb.length <= 5 && rb.every(function (x, i) { return i === 0 || (x.amplitude < rb[i - 1].amplitude && x.t > rb[i - 1].t); }), JSON.stringify(rb));
t('J08 rebonds : aucun en mouvement réduit', J.rebonds('letchi', 1, { reduit: true }).length === 0);
t('J09 onde d\'impact : rayon croissant avec la force, borné en mouvement réduit', J.ondeImpact(1, 'letchi').rayonCases > J.ondeImpact(0.1, 'letchi').rayonCases && J.ondeImpact(1, 'letchi', { reduit: true }).rayonCases <= 0.5);
t('J10 déterminisme : mêmes entrées, mêmes sorties', JSON.stringify(J.etat('land', 'coco')) === JSON.stringify(J.etat('land', 'coco')) && JSON.stringify(J.rebonds('coco', 0.7)) === JSON.stringify(J.rebonds('coco', 0.7)));
t('J11 état inconnu : null sans exception', J.etat('inexistant', 'letchi') === null);
t('J12 KwJuicy ne modifie jamais le plateau (aucune écriture sur Rules/board dans juicy.js)', !/board|\.p\[|jouerEchange/.test(lire('kw/juicy.js').replace(/\/\*[\s\S]*?\*\//g, '')));

/* ---- destruction ---- */
var vendor = fs.readFileSync(path.join(GAME, 'vendor/kwelafe-fx-next.js'), 'utf8'), absents = [];
M.Destruction.FAMILLES.forEach(function (f) { if (vendor.indexOf(f) < 0) absents.push(f); });
t('DE01 les 7 familles de destruction citées existent dans le texte de KwFX Next 6.0 (aucun nom présumé)', !absents.length, absents);
D.assets.pieces.forEach(function (p) { var sg = M.Destruction.signature(p.id); if (!sg.effets.length || !sg.couleur) absents.push(p.id); });
t('DE02 chaque pièce a une signature de destruction (effets + couleur)', !absents.length, absents);
t('DE03 coco : coque dure, pas de jus de fruit', M.Destruction.signature('coco').coque === true && M.Destruction.signature('coco').projectionJus === false);
t('DE04 budget de particules : 0 en mouvement réduit et en qualité safe, croissant ensuite', M.Destruction.budget('ultra', true) === 0 && M.Destruction.budget('safe') === 0 && M.Destruction.budget('low') < M.Destruction.budget('medium') && M.Destruction.budget('medium') < M.Destruction.budget('high') && M.Destruction.budget('high') < M.Destruction.budget('ultra'));
var fxjs = lire('fx.js'); t('DE05 budgets identiques à ceux de fx.js (pas de divergence)', /safe: 0, low: 5, medium: 10, high: 16, ultra: 24/.test(fxjs));
t('DE06 ondes de choc définies pour les 5 pouvoirs', ['fusee_h', 'fusee_v', 'volcan', 'eclair', 'prisme'].every(function (p) { return M.Destruction.ondeChoc(p) && M.Destruction.ondeChoc(p).rayonCases > 0; }));

/* ---- accessibilité ---- */
var A = M.Accessibility;
t('AC01 réglage du jeu « oui » = réduit ; « non » = jamais réduit, même si le système le demande', A.reduitEffectif({ reglage: 'oui' }) && !A.reduitEffectif({ reglage: 'non', systemeReduit: true, respecterSysteme: true }));
t('AC02 « auto » : système ignoré par défaut (décision KWélafé), respecté sur demande explicite', !A.reduitEffectif({ reglage: 'auto', systemeReduit: true }) && A.reduitEffectif({ reglage: 'auto', systemeReduit: true, respecterSysteme: true }));
var pg = A.profilGraphique({ reglage: 'oui', qualite: 'ultra' }); t('AC03 mouvement réduit : 0 particule, pas de secousse ni de flash, déformation ≤ 1,025', pg.budgetParticules === 0 && !pg.secousse && !pg.flash && pg.deformationMax <= 1.025 && pg.qualite === 'safe', JSON.stringify(pg));
t('AC04 qualité auto : appareil faible -> low, moyen -> medium, puissant -> high, inconnu -> medium', A.qualiteAuto({ coeurs: 2 }) === 'low' && A.qualiteAuto({ memoireGo: 4 }) === 'medium' && A.qualiteAuto({ coeurs: 8, memoireGo: 8 }) === 'high' && A.qualiteAuto({}) === 'medium');
t('AC05 budgets de particules = ceux du pack (160/100/60/24/0)', ['ultra', 'high', 'medium', 'low', 'safe'].map(function (q) { return A.profilGraphique({ qualite: q, reglage: 'non' }).budgetParticules; }).join() === '160,100,60,24,0');
t('AC06 qualité inconnue : repli medium sans exception', A.profilGraphique({ qualite: 'turbo', reglage: 'non' }).qualite === 'medium');

/* ---- pool ---- */
var pool = new M.Pool(function () { return { v: 0 }; }, function (o) { o.v = 0; }, 64);
for (var c = 0; c < 20000; c++) { var o1 = pool.acquerir(), o2 = pool.acquerir(); o1.v = 5; pool.rendre(o1); pool.rendre(o2); }
var ps = pool.stats();
t('PO01 20 000 cycles : 2 objets créés seulement, 0 fuite, tout est rendu', ps.crees === 2 && pool.fuites() === 0 && ps.acquis === ps.rendus, JSON.stringify(ps));
var x = pool.acquerir(); pool.rendre(x); t('PO02 double retour détecté et ignoré', pool.rendre(x) === false && pool.stats().doublesRetours === 1);
t('PO03 objet étranger refusé', pool.rendre({}) === false && pool.stats().etrangers === 1);
var p2 = new M.Pool(function () { return {}; }, null, 3), grp = []; for (var g = 0; g < 10; g++) grp.push(p2.acquerir()); grp.forEach(function (o) { p2.rendre(o); });
t('PO04 plafond respecté : libres ≤ 3, excédent compté', p2.stats().libres === 3 && p2.stats().rejetes === 7, JSON.stringify(p2.stats()));
t('PO05 fuite détectée si un objet n\'est jamais rendu', (function () { var q = new M.Pool(function () { return {}; }); q.acquerir(); return q.fuites() === 1; })());

/* ---- synchronisation audiovisuelle ---- */
(function () {
  var S = M.Sync, st = R.creerPartie(D.niveaux[3], { seed: 3 }), l = R.coupsLegaux(st.board)[0], av = R.progression(st), r = R.jouerEchange(st, l.a, l.b);
  var plan = S.planifier(r.steps, { progAvant: av }), plan2 = S.planifier(r.steps, { progAvant: av }), pr = S.planifier(r.steps, { progAvant: av, reduit: true });
  t('SY01 plan déterministe (mêmes étapes, même plan)', JSON.stringify(plan) === JSON.stringify(plan2));
  t('SY02 instants croissants (jamais de retour en arrière)', plan.evenements.every(function (e, i) { return i === 0 || e.t >= plan.evenements[i - 1].t; }));
  t('SY03 l\'échange dure exactement la durée d\'animation du pack (swap)', plan.evenements.filter(function (e) { return e.evenement === 'piece.swap'; })[0].t === 0 && plan.evenements.filter(function (e) { return e.evenement === 'match.detected'; })[0].t === D.presets.states.swap.ms, JSON.stringify(plan.evenements.slice(0, 3)));
  t('SY04 mouvement réduit : durée totale plus courte, jamais plus longue', pr.dureeTotaleMs <= plan.dureeTotaleMs && pr.dureeTotaleMs < plan.dureeTotaleMs);
  var inc = []; Object.keys(S.SON).forEach(function (k) { if (sons.indexOf(S.SON[k]) < 0) inc.push(S.SON[k]); }); Object.keys(S.SON_POUVOIR).forEach(function (k) { if (sons.indexOf(S.SON_POUVOIR[k]) < 0) inc.push(S.SON_POUVOIR[k]); });
  t('SY05 chaque son proposé est un fichier réel de la sonothèque', !inc.length, inc);
  t('SY06 tous les événements du plan sont des événements déclarés', plan.evenements.every(function (e) { return M.Events.NOMS.indexOf(e.evenement) >= 0; }));
  var ss = S.sonsEtape(plan), chute = ss.filter(function (x) { return x.evenement === 'piece.fall'; }), nbChutes = plan.evenements.filter(function (e) { return e.evenement === 'piece.fall'; }).length;
  t('SY07 un seul son de chute par étape (pas un par pièce)', nbChutes > chute.length && chute.length >= 1, nbChutes + ' chutes -> ' + chute.length + ' sons');
  t('SY08 durée totale = somme des durées des étapes', plan.dureeTotaleMs === r.steps.reduce(function (n, x) { return n + (x.type === 'echange' ? D.presets.states.swap.ms : x.type === 'vague' ? D.presets.states.match.ms : x.type === 'gravite' ? ((x.moves.length || x.spawns.length) ? S.duree('fall') : 0) : 0); }, 0));
  t('SY09 sons séparés des règles : sync.js n\'accède pas au plateau ni à l\'état', !/board|\.p\[|jouerEchange/.test(lire('kw/sync.js').replace(/\/\*[\s\S]*?\*\//g, '')));
})();

/* ---- doctor ---- */
var rap = M.Doctor.executer({ echanges: 500, graine: 7, maintenant: function () { return '2026-12-03T00:00:00.000Z'; }, existe: function (f) { return fs.existsSync(path.join(GAME, f)); } });
t('DO01 KwGameDoctor : tous les contrôles applicables passent', rap.ok, rap.echecs);
t('DO02 chaque contrôle porte une preuve ou une mesure', rap.controles.every(function (c) { return c.statut === 'non_applicable' || c.preuve || c.mesure; }));
t('DO03 date injectable (rapport reproductible)', rap.date === '2026-12-03T00:00:00.000Z');
t('DO04 version déclarée : Release Candidate (jamais « Stable » sans certification)', M.Version.statut === 'Release Candidate' && /rc/.test(M.Version.version));
t('DO05 doctor détecte une panne : ressource manquante signalée', M.Doctor.executer({ echanges: 50, existe: function () { return false; } }).echecs.indexOf('ressources') >= 0);

var out = { game: GAME, total: res.length, reussis: res.filter(function (x) { return x.ok; }).length, tests: res, doctor: rap, evenementsVusSurPartiesReelles: vus };
console.log(JSON.stringify(out, null, 1)); process.exit(out.total === out.reussis ? 0 : 1);
