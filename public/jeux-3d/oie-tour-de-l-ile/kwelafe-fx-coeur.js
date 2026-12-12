/*!
 * KwFX Cœur v1.1 : le chargeur unique des compétences de KwFX (7 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Avant ce fichier, chaque jeu devait lister à la main les modules de KwFX (Perf, Textures, Boucles, Plaisir, Compétences...).
 * Maintenant un seul fichier suffit :
 *
 *   <script src="kwelafe-fx.js"></script>
 *   <script src="kwelafe-fx-coeur.js" data-kw-socle></script>      <!-- charge tout le socle, puis prévient iakwfx -->
 *
 * ou, à la main :
 *   KwFX_COEUR.charger()                    // le socle (Promise, ne rejette jamais)
 *   KwFX_COEUR.charger(['cinema'])          // le socle + des modules en option
 *   KwFX_COEUR.etat()                       // { socle: [{id, global, present, appels}], options: [...], manquants: [...] }
 *   KwFX_COEUR.catalogue()                  // la liste des modules connus (id, fichier, rôle, avertissement)
 *
 * Les modules sont cherchés à côté de ce fichier (même dossier). Un module absent est listé dans « manquants » et le jeu continue.
 * Les modules « en option » ne sont jamais chargés tout seuls, car ils se marchent dessus :
 *   - cinema et echelle : résolution dynamique, à ne pas empiler avec KwFX Perf ni entre eux ;
 *   - ciel, banc, beaute : décor ou mesure à choisir jeu par jeu.
 * Honnêteté : ce chargeur ne fait que charger et compter les appels. Il ne prouve pas qu'un jeu se sert bien d'un module :
 * c'est iakwfx (iakwfx/regles.js) qui compte les appels réels. Aucune récompense cachée, aucune voix.
 */
(function (global) {
  'use strict';
  if (global.KwFX_COEUR) return;
  var VERSION = '1.1';

  /* L'ordre compte : le registre des compétences avant ses lots. */
  var CATALOGUE = [
    { id: 'competences', fichier: 'kwelafe-fx-competences.js', global: 'KwFX_COMPETENCES', socle: true, role: 'Registre des 100 compétences' },
    { id: 'competences-pedagogie', fichier: 'kwelafe-fx-competences-pedagogie.js', global: null, socle: true, role: 'Lot pédagogie', de: 'competences' },
    { id: 'competences-confort', fichier: 'kwelafe-fx-competences-confort.js', global: null, socle: true, role: 'Lot confort', de: 'competences' },
    { id: 'competences-performance', fichier: 'kwelafe-fx-competences-performance.js', global: null, socle: true, role: 'Lot performance', de: 'competences' },
    { id: 'competences-sensation', fichier: 'kwelafe-fx-competences-sensation.js', global: null, socle: true, role: 'Lot sensation', de: 'competences' },
    { id: 'competences-reunion', fichier: 'kwelafe-fx-competences-reunion.js', global: null, socle: true, role: 'Lot La Réunion', de: 'competences' },
    { id: 'competences-savoirs', fichier: 'kwelafe-fx-competences-savoirs.js', global: null, socle: true, role: 'Lot savoirs venus du web', de: 'competences' },
    { id: 'plaisir', fichier: 'kwelafe-fx-plaisir.js', global: 'KwFX_PLAISIR', socle: true, role: 'Écho à chaque toucher, petites victoires' },
    { id: 'drapeau', fichier: 'kwelafe-fx-drapeau.js', global: 'KwFX_DRAPEAU', socle: true, role: 'Drapeau de La Réunion dans le menu' },
    { id: 'perf', fichier: 'kwelafe-fx-perf.js', global: 'KwFX_PERF', socle: true, role: 'Bruit, boids, instancing, résolution dynamique' },
    { id: 'textures', fichier: 'kwelafe-fx-textures.js', global: 'KwFX_TEXTURES', socle: true, role: '13 matières de La Réunion, hex-tiling, atlas' },
    { id: 'boucles', fichier: 'kwelafe-fx-boucles.js', global: 'KwFX_BOUCLES', socle: true, role: 'Boucle de jeu, défis du jour, indices temporisés' },
    { id: 'progression', fichier: 'kwelafe-fx-progression.js', global: 'KwProgression', socle: true, role: '150 niveaux, défi du jour, album' },
    { id: 'effets', fichier: 'kwelafe-fx-effets.js', global: 'KwFX_EFFETS', socle: true, role: 'Faisceaux, cascades, volcans, explosions' },
    { id: 'gardiens', fichier: 'kwelafe-fx-gardiens.js', global: 'KwFX_GARDIENS', socle: true, role: 'Charte Gardiens de l\'île : fiche, gestes de protection, bilan' },
    { id: 'crise', fichier: 'kwelafe-fx-crise.js', global: 'KwFX_CRISE', socle: true, role: 'Étiquettes, vent, eau, phases d\'alerte' },
    { id: 'beaute', fichier: 'kwelafe-fx-beaute.js', global: 'KwFX_BEAUTE', socle: false, role: 'Beauté du décor', avertissement: 'En option : à choisir jeu par jeu.' },
    { id: 'ciel', fichier: 'kwelafe-fx-ciel.js', global: null, socle: false, role: 'Ciel lié à l\'heure de La Réunion', avertissement: 'En option : extension de KwFX.' },
    { id: 'banc', fichier: 'kwelafe-fx-banc.js', global: null, socle: false, role: 'Test de fluidité (?banc=1)', avertissement: 'En option : outil de mesure.' },
    { id: 'cinema', fichier: 'kwelafe-fx-cinema.js', global: null, socle: false, role: 'Rendu cinéma et FXAA', avertissement: 'Ne pas empiler avec KwFX Perf (résolution dynamique) ni avec fx.rendu3d / fx.superRes3d.' },
    { id: 'echelle', fichier: 'kwelafe-fx-echelle.js', global: 'KwFX_ECHELLE', socle: false, role: 'Résolution dynamique three.js', avertissement: 'Ne pas empiler avec KwFX Perf, KwFX Cinéma, fx.superRes3d ni le Gouverneur.' }
  ];

  var enCours = {}, manquants = [], base = '';
  try {
    var cs = global.document && global.document.currentScript;
    if (cs && cs.src) base = cs.src.replace(/[^\/]*(\?.*)?$/, '');
  } catch (e) { base = ''; }

  function trouve(id) { for (var i = 0; i < CATALOGUE.length; i++) if (CATALOGUE[i].id === id) return CATALOGUE[i]; return null; }
  function present(m) {
    if (m.global) return !!global[m.global];
    if (enCours[m.id] && enCours[m.id].ok) return true;
    if (m.de) { var C = global.KwFX_COMPETENCES; return !!(C && C.liste && C.liste(m.id.replace('competences-', '')).length); }
    return false;
  }
  function charge(m) {
    if (enCours[m.id]) return enCours[m.id].p;
    var fiche = enCours[m.id] = { ok: false, p: null };
    if (m.global && global[m.global]) { fiche.ok = true; fiche.p = Promise.resolve(true); return fiche.p; }
    fiche.p = new Promise(function (fin) {
      if (!global.document) { manquants.push(m.fichier); return fin(false); }
      var s = global.document.createElement('script');
      s.src = base + m.fichier; s.async = false;
      s.onload = function () { fiche.ok = true; fin(true); };
      s.onerror = function () { manquants.push(m.fichier); fin(false); };
      global.document.head.appendChild(s);
    });
    return fiche.p;
  }

  /* On compte les appels réels de chaque module (utile à iakwfx) : chaque fonction publique est enveloppée une seule fois. */
  function compter(m) {
    var A = m.global && global[m.global];
    if (!A || A.__kwcoeur) return;
    A._appels = A._appels || 0;
    Object.keys(A).forEach(function (k) {
      var f = A[k];
      if (typeof f !== 'function' || k.charAt(0) === '_' || f.__kwc) return;
      var g = function () { A._appels++; return f.apply(this, arguments); };
      g.__kwc = true;
      try { for (var p in f) if (Object.prototype.hasOwnProperty.call(f, p)) g[p] = f[p]; A[k] = g; } catch (e) { /* objet gelé : on ne compte pas */ }
    });
    try { Object.defineProperty(A, '__kwcoeur', { value: true }); } catch (e) { A.__kwcoeur = true; }
  }

  function prevenirIakwfx() {
    var C = global.KwFX_COMPETENCES;
    try { if (C && typeof C.inscrireSavoirs === 'function') C.inscrireSavoirs(); } catch (e) { /* iakwfx absent : rien à faire */ }
  }

  function charger(options) {
    var ids = CATALOGUE.filter(function (m) { return m.socle; }).map(function (m) { return m.id; });
    (options || []).forEach(function (o) { if (trouve(o) && ids.indexOf(o) < 0) ids.push(o); });
    var avertissements = [];
    ids.forEach(function (id) { var m = trouve(id); if (m && m.avertissement && !m.socle) avertissements.push(id + ' : ' + m.avertissement); });
    var p = Promise.resolve();
    ids.forEach(function (id) { var m = trouve(id); p = p.then(function () { return charge(m); }); });
    return p.then(function () {
      ids.forEach(function (id) { compter(trouve(id)); });
      prevenirIakwfx();
      var r = etat(); r.avertissements = avertissements; return r;
    });
  }

  function ligne(m) { var A = m.global && global[m.global]; return { id: m.id, global: m.global, present: present(m), appels: A && A._appels || 0, role: m.role }; }
  function etat() {
    return {
      version: VERSION,
      base: base,
      socle: CATALOGUE.filter(function (m) { return m.socle; }).map(ligne),
      options: CATALOGUE.filter(function (m) { return !m.socle; }).map(ligne),
      manquants: manquants.slice(),
      complet: CATALOGUE.filter(function (m) { return m.socle; }).every(present)
    };
  }
  function catalogue() { return CATALOGUE.map(function (m) { return { id: m.id, fichier: m.fichier, global: m.global, socle: m.socle, role: m.role, avertissement: m.avertissement || null }; }); }

  var API = { version: VERSION, charger: charger, etat: etat, catalogue: catalogue, compter: function (id) { var m = trouve(id); if (m) compter(m); return !!m; } };
  global.KwFX_COEUR = API;
  if (global.KwFX) global.KwFX.coeur = API;

  /* Chargement automatique : <script src="kwelafe-fx-coeur.js" data-kw-socle> */
  try {
    var c = global.document && global.document.currentScript;
    if (c && c.hasAttribute('data-kw-socle')) {
      var opt = (c.getAttribute('data-kw-options') || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      API.pret = charger(opt);
    }
  } catch (e) { /* hors navigateur */ }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
