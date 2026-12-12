/*! KwProgression 1.1 - Kwélafé Production
 * Progression réutilisable pour les jeux Kwélafé : niveaux (150 par défaut), deux modes
 * « Mi vé zoué trankil » / « Mi rode problèm », record, défi du jour, album, letchis.
 * Tout est gardé dans le navigateur (localStorage, avec repli en mémoire). Aucune pression, aucun achat.
 * Les letchis comptés ici sont locaux : le branchement au système de jetons du site reste à faire.
 *
 *   const P = KwProgression.creer({ jeu:'cyclone-alerte', niveaux:150, saisons:5 });
 *   P.mode();  P.regler('probleme');
 *   const n = P.niveau(12);   // { n, saison, difficulte(0..1), seed, debloque, etoiles, record }
 *   const r = P.terminer(12, { pct, etoiles });   // { record, letchis, deverrouille }
 *   P.defi();                 // { cle:'2026-12-07', seed, difficulte, fait, record }
 *   P.album.ajouter('orange-3');  P.album.a('orange-3');  P.album.nombre();
 *   P.grille(conteneur, { onChoix:n=>{...} });  // grille de niveaux tactile (cibles de 52 px)
 * Ajouts 1.1 (KwGameDesign, né de Memory faune péi) : buts visibles, jamais cachés. Le jeu crédite lui-même les letchis rendus.
 *   P.objectifEtoiles({ total, seuil });          // { max, texte } : « ★★★ : au plus N erreurs. » à afficher au départ du niveau
 *   P.bonusSerie(serieMax);                        // { letchis, texte } : 3 réussites de suite +1, 5 de suite +2
 *   P.elementDuJour(liste);  P.elementDuJourFait();  P.elementDuJourTrouve();   // « bête du jour » : +1 letchi, une fois par jour (heure de La Réunion)
 *   P.missions(collections);  P.missionsVerifier(collections);   // collections [{id,nom,ids,prime}] : prime (5 par défaut) une seule fois quand l'album d'une collection est complet
 */
(function (g) {
  'use strict';
  var mem = {};
  function lire(k, d) { try { var v = g.localStorage.getItem(k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } }
  function ecrire(k, v) { mem[k] = v; try { g.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function jourParis() { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Indian/Reunion', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }

  function creer(o) {
    o = o || {};
    var jeu = o.jeu || 'jeu', N = o.niveaux || 150, S = o.saisons || 5, pre = 'kw:' + jeu + ':';
    var P = { jeu: jeu, total: N, saisons: S };

    P.mode = function () { var m = lire(pre + 'mode', 'trankil'); return m === 'probleme' ? 'probleme' : 'trankil'; };
    P.regler = function (m) { ecrire(pre + 'mode', m === 'probleme' ? 'probleme' : 'trankil'); };
    P.nomMode = function (m) { return (m || P.mode()) === 'probleme' ? 'Mi rode problèm' : 'Mi vé zoué trankil'; };

    function etoilesTab() { return lire(pre + 'etoiles', {}); }
    P.etoiles = function (n) { return +(etoilesTab()[n] || 0); };
    P.record = function (n) { return +(lire(pre + 'records', {})[n] || 0); };
    P.maxDebloque = function () { var t = etoilesTab(), m = 1; for (var i = 1; i <= N; i++) { if (t[i] > 0) m = Math.min(N, i + 1); } return m; };
    P.debloque = function (n) { return n >= 1 && n <= N && n <= P.maxDebloque(); };
    P.dernier = function () { return Math.min(N, P.maxDebloque()); };
    P.totalEtoiles = function () { var t = etoilesTab(), s = 0; for (var k in t) s += t[k]; return s; };
    P.meilleur = function () { var t = lire(pre + 'records', {}), m = 0; for (var k in t) if (t[k] > m) m = t[k]; return m; };

    P.niveau = function (n) {
      n = Math.max(1, Math.min(N, n | 0));
      var par = N / S, saison = Math.min(S, Math.floor((n - 1) / par) + 1);
      return { n: n, saison: saison, difficulte: (n - 1) / Math.max(1, N - 1), seed: (hash(jeu + ':' + n) & 0xffffff) + 7, debloque: P.debloque(n), etoiles: P.etoiles(n), record: P.record(n) };
    };

    /* fin de partie : étoiles, record, letchis gagnés (1 de base, +1 par étoile, +1 pour un nouveau record) */
    P.terminer = function (n, r) {
      var et = Math.max(0, Math.min(3, r.etoiles | 0)), pct = r.pct | 0, t = etoilesTab(), rec = lire(pre + 'records', {});
      var nouveauRecord = pct > (rec[n] || 0), avant = t[n] || 0, deverrouille = avant === 0 && et > 0 && n < N;
      if (et > avant) { t[n] = et; ecrire(pre + 'etoiles', t); }
      if (nouveauRecord) { rec[n] = pct; ecrire(pre + 'records', rec); }
      var gain = 1 + et + (nouveauRecord && pct > 0 ? 1 : 0);
      P.letchis.ajouter(gain);
      try { if (g.KwLetchisSite && et > 0) g.KwLetchisSite.partie(et, P.mode()); } catch (e) { /* le jeu continue */ }
      return { record: nouveauRecord, letchis: gain, deverrouille: deverrouille };
    };

    /* défi du jour : un niveau particulier, le même pour tout le monde ce jour-là, sans série ni pression */
    P.defi = function () {
      var cle = jourParis(), h = hash(jeu + ':defi:' + cle), d = lire(pre + 'defi', {});
      return { cle: cle, seed: (h & 0xffffff) + 11, difficulte: 0.25 + (h % 61) / 100, fait: !!(d[cle] && d[cle].fait), record: (d[cle] && d[cle].pct) || 0, etoiles: (d[cle] && d[cle].etoiles) || 0 };
    };
    P.defiTermine = function (r) {
      var cle = jourParis(), d = lire(pre + 'defi', {}), avant = d[cle] || {}, premier = !avant.fait;
      d[cle] = { fait: true, pct: Math.max(avant.pct || 0, r.pct | 0), etoiles: Math.max(avant.etoiles || 0, r.etoiles | 0) };
      ecrire(pre + 'defi', d);
      var gain = premier ? 2 + (r.etoiles | 0) : 0; if (gain) P.letchis.ajouter(gain);
      return { premier: premier, letchis: gain };
    };
    P.defisFaits = function () { var d = lire(pre + 'defi', {}), n = 0; for (var k in d) if (d[k].fait) n++; return n; };

    /* album : une carte par bon réflexe appris */
    P.album = {
      ajouter: function (id) { var a = lire(pre + 'album', {}); if (a[id]) return false; a[id] = 1; ecrire(pre + 'album', a); return true; },
      a: function (id) { return !!lire(pre + 'album', {})[id]; },
      nombre: function () { return Object.keys(lire(pre + 'album', {})).length; }
    };

    /* buts visibles (1.1) : rien ne se gagne en cachette, le texte à afficher est fourni avec le gain */
    P.objectifEtoiles = function (o) {
      o = o || {}; var total = o.total | 0, seuil = o.seuil != null ? o.seuil : (P.mode() === 'probleme' ? 0.4 : 0.6), max = Math.floor(seuil * total);
      return { max: max, texte: '★★★ : ' + (max === 0 ? 'sans erreur' : 'au plus ' + max + ' erreur' + (max > 1 ? 's' : '')) + '.' };
    };
    P.bonusSerie = function (serieMax) { var n = serieMax | 0, l = n >= 5 ? 2 : n >= 3 ? 1 : 0; return { letchis: l, texte: l ? 'série de ' + n + ' : +' + l : '' }; };
    P.elementDuJour = function (liste) { return liste && liste.length ? liste[hash(jeu + ':jour:' + jourParis()) % liste.length] : null; };
    P.elementDuJourFait = function () { return (lire(pre + 'jour', {}) || {}).cle === jourParis(); };
    P.elementDuJourTrouve = function () { if (P.elementDuJourFait()) return { premier: false, letchis: 0 }; ecrire(pre + 'jour', { cle: jourParis() }); return { premier: true, letchis: 1 }; };
    P.missions = function (cols) {
      var f = lire(pre + 'missions', {});
      return (cols || []).map(function (c) { var ids = c.ids || [], n = 0; ids.forEach(function (x) { if (P.album.a(x)) n++; }); return { id: c.id, nom: c.nom, n: n, tot: ids.length, fait: !!f[c.id], prime: c.prime == null ? 5 : c.prime }; });
    };
    P.missionsVerifier = function (cols) {
      var f = lire(pre + 'missions', {}), neuves = [];
      P.missions(cols).forEach(function (m) { if (!m.fait && m.tot && m.n >= m.tot) { f[m.id] = 1; neuves.push({ id: m.id, nom: m.nom, letchis: m.prime }); } });
      if (neuves.length) ecrire(pre + 'missions', f); return neuves;
    };

    /* letchis (le vrai letchi rouge) */
    P.letchis = {
      total: function () { return +lire(pre + 'letchis', 0) || 0; },
      ajouter: function (n) { ecrire(pre + 'letchis', P.letchis.total() + (n | 0)); return P.letchis.total(); }
    };

    /* grille de niveaux : cibles de 52 px, défilement tactile, cases verrouillées grisées */
    P.grille = function (cont, opt) {
      opt = opt || {};
      cont.innerHTML = '';
      var maxd = P.maxDebloque(), frag = document.createDocumentFragment();
      for (var n = 1; n <= N; n++) {
        var b = document.createElement('button'), et = P.etoiles(n), ok = n <= maxd;
        b.type = 'button'; b.className = 'kwp-niv' + (ok ? '' : ' kwp-off') + (n === maxd ? ' kwp-cur' : '');
        b.setAttribute('aria-label', 'Niveau ' + n + (ok ? '' : ', verrouillé') + (et ? ', ' + et + ' étoiles' : ''));
        b.innerHTML = '<b>' + n + '</b><i>' + (ok ? (et ? '★'.repeat(et) : '·') : '🔒') + '</i>';
        b.disabled = !ok; b.dataset.n = n;
        frag.appendChild(b);
      }
      cont.appendChild(frag);
      cont.onclick = function (e) { var b = e.target.closest && e.target.closest('button[data-n]'); if (b && !b.disabled && opt.onChoix) opt.onChoix(+b.dataset.n); };
      var cur = cont.querySelector('.kwp-cur'); if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'center' }); } catch (e) {} }
    };
    return P;
  }
  var savoir = {
    sujet: 'progression', version: '1.1', date: '2026-12-09', moduleNom: 'kwelafe-fx-progression.js',
    resume: 'Niveaux (150 par défaut), deux modes, étoiles, records, défi du jour, album et letchis locaux, grille de niveaux. Né de Cyclone alerte v2.1. 1.1 : objectif d\'étoiles affiché, bonus de série, élément du jour, missions de collection (Memory faune péi).',
    sources: ['jeux/cyclone-alerte/index.html (usage complet)', 'documentation/KWFX-PROGRESSION.md'],
    regles: ['Une étoile ouvre le niveau suivant, jamais de minuteur ni de pression.', 'Afficher l\'objectif d\'étoiles au départ du niveau (objectifEtoiles).', 'Toute récompense est annoncée avant ou pendant le jeu : bonus de série, bête du jour, missions de collection.', 'Défi du jour calculé à l\'heure de La Réunion, le même pour tout le monde.', 'Les letchis du module sont locaux : pour les jetons du site, envoyer les étoiles au serveur (voir documentation/KWFX-PROGRESSION.md).', 'Cibles tactiles de la grille : 46 px au moins.'],
    pieges: ['Ne pas mettre le code zone-interactive d\'Apple Books sur un jeu web : il bloque les clics.', 'La pause pendant une question éclair doit rester possible : fermer d\'abord la question.'],
    module: 'kwelafe-fx-progression.js'
  };
  g.KwProgression = { version: '1.1', creer: creer, savoir: savoir };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.KwProgression;
  if (g.KwFX_SAVOIRS && g.KwFX_SAVOIRS.ajouter) g.KwFX_SAVOIRS.ajouter(savoir, g.KwProgression);
})(typeof window !== 'undefined' ? window : globalThis);
