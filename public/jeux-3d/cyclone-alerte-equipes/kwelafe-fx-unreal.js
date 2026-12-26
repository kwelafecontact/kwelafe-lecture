/*!
 * KwFX Unreal v1.0 : les techniques de conception du moteur Unreal Engine, écrites pour KwFX (13 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Ce fichier est le « cadre de jeu ». Son jumeau kwelafe-fx-unreal-rendu.js porte le rendu (LOD, ombres en cascade, ambiance, brouillard).
 * Les idées viennent de pratiques publiées par Epic Games et par la recherche (documentation d'Unreal Engine, conférences, articles) :
 * variables de console et échelles de qualité (Scalability), cadre Acteur / Composant avec groupes de tick et minuteries, étiquettes de
 * gameplay hiérarchiques, courbes à tangentes (FRichCurve), séquenceur, arbres de comportement avec tableau noir et requêtes d'environnement
 * (EQS), machines à états d'animation et espaces de mélange, IK à deux os et FABRIK, ressorts critiques (Holden 2021), bras de ressort de
 * caméra, systèmes de particules à pile de modules (Niagara), entités en structure de tableaux avec LOD de simulation (Mass), « stat unit »,
 * attributs, effets et capacités de jeu (Gameplay Ability System, lot 4), entrées par actions et contextes (Enhanced Input, lot 4),
 * arbres d'états hiérarchiques (State Tree), modèles de vue liés et pile d'écrans (UMG), tests automatiques (Automation) et graphe de
 * matière évalué en JavaScript et compilé en GLSL (Material graph) (lot 6, 15 décembre 2026).
 * AUCUN code, AUCUNE ressource d'Unreal Engine n'est copié (sa licence ne le permet pas) : ce sont des réécritures à partir des principes.
 * Les noms sont français, comme dans tout KwFX.
 *
 *   const U = KwFX_UNREAL;
 *   U.cvars.declarer('fx.Densite', 1, { min: 0, max: 3 });   U.cvars.lire('fx.Densite');   U.cvars.appliquerURL(location.search); // ?q=2&cvar=fx.Densite=0.5
 *   U.echelles.profilAppareil()  → { niveau, nom, raison } ;  U.echelles.appliquer(2)  // écrit sg.vue, sg.ombres, sg.post, sg.effets...
 *   const P = U.profil(); P.debut('jeu'); …; P.fin('jeu'); P.image(dtMs); P.texte()      // « stat unit » : moyenne, 95e et 99e centile
 *   const M = U.monde(); M.acteur({ nom, tags, tick(dt){…} }); M.minuterie(2, f, { boucle: true }); M.tick(dtSecondes)
 *   const c = U.courbe({ cles: [{t:0,v:0},{t:1,v:1,interp:'cubique'}] }); c.evaluer(0.4)
 *   const S = U.sequence({ duree: 4, pistes: [{ courbe: c, cible: v => … }], evenements: [{ t: 2, nom: 'eclair' }] }); S.lire(); S.tick(dt)
 *   const A = U.bt.arbre(U.bt.selecteur(…), { blackboard }); A.tick(dt)          // arbre de comportement ; U.eqs pour choisir un point
 *   U.anim.machine(…) / U.anim.espace1D(…) / U.ik.deuxOs(…) / U.ik.fabrik(…) / U.ressort.critique(…) / U.camera.brasRessort(…)
 *   const E = U.niagara.emetteur({ capacite: 400, debit: 60, init: […], maj: […] }); E.maj(dt); E.ecrire(float32)
 *   const A = U.attributs({ valeurs: { vie: { base: 80, max: 100 } } }); A.appliquer({ type: 'duree', duree: 5, modifs: [{ attr: 'vie', op: 'mult', val: 1.2 }] }); A.tick(dt); A.valeur('vie')
 *   const C = U.capacites({ attributs: A }); C.donner({ nom: 'filet', cout: { endurance: 10 }, recharge: 2 }); C.activer('filet'); C.etat('filet')
 *   const I = U.entrees({ actions: { saut: {} }, contextes: [{ nom: 'jeu', mappages: [{ action: 'saut', source: 'toucher', declencheurs: [{ type: 'tape' }] }] }] }); I.pousser('toucher', 1); I.tick(dt); I.sur('saut', 'declenche', f)
 *   const E = U.etats.arbre({ nom: 'ile', initial: 'jour', etats: [{ nom: 'jour', etats: [{ nom: 'calme' }, { nom: 'averse', transitions: [{ quand: 'delai', delai: 5, vers: 'calme' }] }], transitions: [{ quand: 'evenement', evenement: 'nuit', vers: 'nuit' }] }, { nom: 'nuit' }] }); E.demarrer(); E.tick(dt); E.envoyer('nuit'); E.actif()
 *   const M = U.vues.modele({ valeurs: { vie: 80 }, calculs: { critique: { depend: ['vie'], f: m => m.lire('vie') < 25 } } }); U.vues.lier(M, 'vie', { element: el }); U.vues.pile().pousser('menu', { modal: true })
 *   const T = U.auto.suite('monde'); T.test('le tick avance', (v) => { v.egal(1 + 1, 2); }); T.executer().then(r => console.log(r.texte())); U.auto.simuler(monde, { secondes: 2 })
 *   const G = U.matiere.graphe(); G.noeud('t', 'temps').noeud('s', 'sin', {}, ['t']); G.sortie('s'); G.evaluer({ temps: 1 }); G.glsl({ nom: 'kwMat' }).code
 *   const R = U.masse.creer({ capacite: 2000, fragments: ['x','y','vx','vy'], lod: [20, 60, 140] }); R.processeur(…); R.tick(dt)
 *
 * Honnêteté : tout est vérifié par node (tests/kwfx-unreal.test.cjs) et le labo jeux/kwfx-unreal-labo/ dans Chromium (rendu logiciel).
 * Rien n'a été mesuré sur iPhone ni iPad. Ce n'est PAS Unreal Engine : pas de Blueprint, pas de réseau, pas de physique Chaos.
 * Aucune récompense cachée, aucun minuteur culpabilisant, aucune voix.
 */
(function (global) {
  'use strict';
  if (global.KwFX_UNREAL) return;
  var VERSION = '1.2', DATE = '2026-12-15';
  var EPS = 1e-9;

  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function maintenant() { return global.performance && global.performance.now ? global.performance.now() : Date.now(); }
  function hasard(graine) {                       // mulberry32 : petit, rapide, reproductible
    var a = (graine == null ? 1 : graine) | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function copie(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

  /* ============================== 1. VARIABLES DE CONSOLE (CVars) ============================== */
  var CV = {}, ECOUTEURS = {};
  var cvars = {
    declarer: function (nom, defaut, o) {
      o = o || {};
      if (!CV[nom]) CV[nom] = { nom: nom, defaut: defaut, valeur: defaut, min: o.min, max: o.max, aide: o.aide || '' };
      return CV[nom].valeur;
    },
    existe: function (nom) { return !!CV[nom]; },
    lire: function (nom, repli) { return CV[nom] ? CV[nom].valeur : repli; },
    ecrire: function (nom, v) {
      var c = CV[nom]; if (!c) return false;
      if (typeof c.defaut === 'number') { v = +v; if (!isFinite(v)) return false; if (c.min != null) v = Math.max(c.min, v); if (c.max != null) v = Math.min(c.max, v); }
      else if (typeof c.defaut === 'boolean') v = (v === true || v === 'true' || v === '1' || v === 1);
      if (c.valeur === v) return true;
      var ancien = c.valeur; c.valeur = v;
      (ECOUTEURS[nom] || []).slice().forEach(function (f) { try { f(v, ancien, nom); } catch (e) { /* un écouteur fautif ne casse rien */ } });
      return true;
    },
    reinitialiser: function (nom) { return cvars.ecrire(nom, CV[nom] && CV[nom].defaut); },
    surChange: function (nom, f) {
      (ECOUTEURS[nom] = ECOUTEURS[nom] || []).push(f);
      return function () { var l = ECOUTEURS[nom] || [], i = l.indexOf(f); if (i >= 0) l.splice(i, 1); };
    },
    liste: function () { return Object.keys(CV).sort().map(function (k) { var c = CV[k]; return { nom: c.nom, valeur: c.valeur, defaut: c.defaut, min: c.min, max: c.max, aide: c.aide }; }); },
    /* ?q=2 règle le niveau de qualité ; ?cvar=nom=val,nom2=val2 règle des variables déclarées ; rend { applique:[…], ignore:[…] } */
    appliquerURL: function (recherche) {
      var r = { applique: [], ignore: [] };
      var s = String(recherche == null ? '' : recherche).replace(/^\?/, '');
      s.split('&').forEach(function (kv) {
        var i = kv.indexOf('='), k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i)), v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1));
        if (k === 'q' && /^[0-4]$/.test(v)) { echelles.appliquer(+v); r.applique.push('q=' + v); }
        else if (k === 'cvar') v.split(',').forEach(function (p) {
          var j = p.indexOf('='); if (j < 0) return;
          var n = p.slice(0, j), val = p.slice(j + 1);
          (cvars.ecrire(n, val) ? r.applique : r.ignore).push(n + '=' + val);
        });
      });
      return r;
    }
  };

  /* ============================== 2. ÉCHELLES DE QUALITÉ (Scalability) ============================== */
  var NIVEAUX = ['bas', 'moyen', 'haut', 'epique', 'cinema'];
  var GROUPES = {
    vue:        [0.5, 0.7, 1, 1.4, 2],            // multiplicateur de distance de vue
    ombres:     [0, 1, 2, 3, 4],                  // 0 aucune, 1 ombre de contact, 2 une cascade, 3 deux, 4 trois
    post:       [0, 1, 2, 3, 4],                  // 0 aucun traitement, 4 chaîne complète
    effets:     [0.35, 0.6, 1, 1.4, 1.8],         // multiplicateur de densité des particules
    textures:   [256, 512, 1024, 2048, 4096],     // taille maximale en pixels
    vegetation: [0.3, 0.55, 1, 1.3, 1.6],         // multiplicateur de densité
    resolution: [0.6, 0.75, 0.9, 1, 1]            // échelle de rendu
  };
  Object.keys(GROUPES).forEach(function (g) { cvars.declarer('sg.' + g, GROUPES[g][2], { aide: 'Groupe de qualité ' + g }); });
  cvars.declarer('sg.niveau', 2, { min: 0, max: 4, aide: '0 bas, 1 moyen, 2 haut, 3 épique, 4 cinéma' });
  var echelles = {
    niveaux: NIVEAUX.slice(), groupes: GROUPES,
    valeur: function (groupe, niveau) { var t = GROUPES[groupe]; return t ? t[borne(Math.round(niveau), 0, 4)] : undefined; },
    appliquer: function (niveau) {
      niveau = borne(Math.round(+niveau || 0), 0, 4);
      cvars.ecrire('sg.niveau', niveau);
      Object.keys(GROUPES).forEach(function (g) { cvars.ecrire('sg.' + g, GROUPES[g][niveau]); });
      return niveau;
    },
    /* Comme les profils d'appareils d'Unreal : un mobile ne dépasse jamais « haut ». env facultatif (tests) : { coeurs, memoire, dpr, largeur, hauteur, mobile } */
    profilAppareil: function (env) {
      var nav = global.navigator || {}, e = env || {};
      var coeurs = e.coeurs != null ? e.coeurs : nav.hardwareConcurrency, memoire = e.memoire != null ? e.memoire : nav.deviceMemory;
      var dpr = e.dpr != null ? e.dpr : (global.devicePixelRatio || 1);
      var largeur = e.largeur != null ? e.largeur : (global.innerWidth || 800), hauteur = e.hauteur != null ? e.hauteur : (global.innerHeight || 600);
      var mobile = e.mobile != null ? e.mobile : /iPhone|iPad|iPod|Android|Mobile/i.test(nav.userAgent || '') || (nav.maxTouchPoints > 1 && /Mac/i.test(nav.platform || ''));
      var pixels = largeur * hauteur * dpr * dpr, raisons = [];
      var base = mobile ? 1 : 3, ajust = 0;
      raisons.push(mobile ? 'appareil mobile : départ à « moyen »' : 'ordinateur : départ à « épique »');
      if (coeurs != null) { if (coeurs >= 8) { ajust++; raisons.push('8 cœurs ou plus'); } else if (coeurs <= 4) { ajust--; raisons.push('4 cœurs ou moins'); } }
      if (memoire != null) { if (memoire >= 8) { ajust++; raisons.push('8 Go ou plus'); } else if (memoire <= 2) { ajust--; raisons.push('2 Go ou moins'); } }
      if (pixels > 9e6) { ajust--; raisons.push('très grand nombre de pixels'); }
      var niveau = borne(base + ajust, 0, mobile ? 2 : 4);
      return { niveau: niveau, nom: NIVEAUX[niveau], mobile: !!mobile, raison: raisons.join(' ; ') };
    },
    auto: function (env) { var p = echelles.profilAppareil(env); echelles.appliquer(p.niveau); return p; }
  };

  /* ============================== 3. PROFILEUR « stat unit » ============================== */
  function centile(trie, p) { if (!trie.length) return 0; var i = Math.min(trie.length - 1, Math.max(0, Math.ceil(p * trie.length) - 1)); return trie[i]; }
  function profil(o) {
    o = o || {};
    var N = o.fenetre || 120, images = [], zones = {}, ouvertes = {};
    function zone(n) { return zones[n] || (zones[n] = { ms: [], total: 0 }); }
    return {
      debut: function (n) { ouvertes[n] = maintenant(); },
      fin: function (n) {
        if (ouvertes[n] == null) return 0;
        var d = maintenant() - ouvertes[n]; delete ouvertes[n]; this.mesure(n, d); return d;
      },
      mesure: function (n, ms) { var z = zone(n); z.ms.push(ms); if (z.ms.length > N) z.ms.shift(); z.total += ms; },
      image: function (dtMs) { images.push(dtMs); if (images.length > N) images.shift(); },
      rapport: function () {
        var tri = images.slice().sort(function (a, b) { return a - b; }), somme = 0, i;
        for (i = 0; i < images.length; i++) somme += images[i];
        var moy = images.length ? somme / images.length : 0, r = { images: images.length, moyenneMs: moy, fps: moy > 0 ? 1000 / moy : 0, p95Ms: centile(tri, 0.95), p99Ms: centile(tri, 0.99), pireMs: tri.length ? tri[tri.length - 1] : 0, zones: {} };
        Object.keys(zones).forEach(function (n) {
          var z = zones[n].ms, s = 0, mx = 0; z.forEach(function (v) { s += v; if (v > mx) mx = v; });
          r.zones[n] = { moyenneMs: z.length ? s / z.length : 0, maxMs: mx, mesures: z.length };
        });
        return r;
      },
      texte: function () {
        var r = this.rapport(), t = 'Image ' + r.moyenneMs.toFixed(1) + ' ms (' + Math.round(r.fps) + ' i/s) · 95 % ' + r.p95Ms.toFixed(1) + ' · 99 % ' + r.p99Ms.toFixed(1);
        Object.keys(r.zones).forEach(function (n) { t += ' · ' + n + ' ' + r.zones[n].moyenneMs.toFixed(2); });
        return t;
      },
      vider: function () { images.length = 0; zones = {}; ouvertes = {}; }
    };
  }

  /* ============================== 4. ÉTIQUETTES DE GAMEPLAY (Gameplay Tags) ============================== */
  /* Hiérarchiques : posséder « Etat.Mouille.Pluie » signifie aussi posséder « Etat.Mouille » et « Etat ». */
  function conteneurTags(init) {
    var set = {};
    var C = {
      ajouter: function (t) { set[String(t)] = true; return C; },
      retirer: function (t) { delete set[String(t)]; return C; },
      exact: function (t) { return !!set[t]; },
      a: function (t) { t = String(t); if (set[t]) return true; var p = t + '.'; for (var k in set) if (k.indexOf(p) === 0) return true; return false; },
      aUn: function (l) { for (var i = 0; i < l.length; i++) if (C.a(l[i])) return true; return false; },
      aTous: function (l) { for (var i = 0; i < l.length; i++) if (!C.a(l[i])) return false; return true; },
      liste: function () { return Object.keys(set).sort(); }
    };
    (init || []).forEach(function (t) { C.ajouter(t); });
    return C;
  }

  /* ============================== 5. MONDE : acteurs, composants, groupes de tick, minuteries ============================== */
  function monde(o) {
    o = o || {};
    var GROUPES_TICK = o.groupes || ['avantPhysique', 'physique', 'apresPhysique', 'miseAJour'];
    var acteurs = [], ajouts = [], retraits = [], minuteries = [], evenements = {};
    var W = { temps: 0, tempsReel: 0, image: 0, dilatation: 1, enPause: false, dtMax: o.dtMax || 0.1, groupes: GROUPES_TICK.slice(), tags: conteneurTags() };
    var prochainId = 1;

    function creerActeur(def) {
      var a = {
        id: prochainId++, nom: def.nom || 'acteur', monde: W, tags: conteneurTags(def.tags), composants: [], vivant: true, ignorePause: !!def.ignorePause,
        groupe: GROUPES_TICK.indexOf(def.groupe) >= 0 ? def.groupe : GROUPES_TICK[0], intervalle: def.intervalle || 0, _acc: 0, _tick: def.tick, _debut: def.debut, _fin: def.fin, _demarre: false,
        donnees: def.donnees || {},
        composant: function (nom, c) { c = c || {}; c.nom = nom; c.acteur = a; a.composants.push(c); if (a._demarre && c.debut) c.debut(a); return c; },
        trouver: function (nom) { for (var i = 0; i < a.composants.length; i++) if (a.composants[i].nom === nom) return a.composants[i]; return null; },
        detruire: function () { if (a.vivant) { a.vivant = false; retraits.push(a); } }
      };
      (def.composants || []).forEach(function (c) { a.composant(c.nom, c); });
      return a;
    }
    W.acteur = function (def) { var a = creerActeur(def || {}); ajouts.push(a); return a; };
    W.acteurs = function () { return acteurs.filter(function (a) { return a.vivant; }); };
    W.chercherParTag = function (t) { return acteurs.filter(function (a) { return a.vivant && a.tags.a(t); }); };

    W.minuterie = function (delai, f, opt) {
      opt = opt || {};
      var m = { reste: Math.max(0, delai), delai: Math.max(0, delai), f: f, boucle: !!opt.boucle, nom: opt.nom || '', pause: false, ignorePause: !!opt.ignorePause, active: true,
        annuler: function () { m.active = false; }, mettreEnPause: function () { m.pause = true; }, reprendre: function () { m.pause = false; }, restant: function () { return m.reste; } };
      if (opt.intervalleInitial != null) m.reste = opt.intervalleInitial;
      minuteries.push(m); return m;
    };

    W.sur = function (nom, f) { (evenements[nom] = evenements[nom] || []).push(f); return function () { var l = evenements[nom] || [], i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }; };
    W.emettre = function (nom) { var args = Array.prototype.slice.call(arguments, 1), l = (evenements[nom] || []).slice(); for (var i = 0; i < l.length; i++) { try { l[i].apply(null, args); } catch (e) { /* écouteur fautif */ } } return l.length; };

    W.pause = function (v) { W.enPause = !!v; };
    W.dilater = function (x) { W.dilatation = Math.max(0, +x || 0); };

    function demarrer(a) {
      if (a._demarre) return; a._demarre = true;
      if (a._debut) a._debut(a);
      a.composants.forEach(function (c) { if (c.debut) c.debut(a); });
    }
    function appliquerAjoutsRetraits() {
      var i;
      while (ajouts.length) { var a = ajouts.shift(); acteurs.push(a); demarrer(a); }
      if (retraits.length) {
        for (i = 0; i < retraits.length; i++) {
          var r = retraits[i]; r.composants.forEach(function (c) { if (c.fin) c.fin(r); }); if (r._fin) r._fin(r);
          var k = acteurs.indexOf(r); if (k >= 0) acteurs.splice(k, 1);
        }
        retraits.length = 0;
      }
    }

    /* Un tick : le temps de jeu avance de dt * dilatation (borné par dtMax, comme MaxDeltaTime d'Unreal), le temps réel de dt. */
    W.tick = function (dtReel) {
      dtReel = Math.max(0, +dtReel || 0);
      var dt = Math.min(dtReel, W.dtMax) * W.dilatation;
      W.tempsReel += dtReel; W.image++;
      appliquerAjoutsRetraits();
      var i, j, a, m;
      for (i = 0; i < minuteries.length; i++) {              // minuteries d'abord
        m = minuteries[i]; if (!m.active || m.pause) continue;
        if (W.enPause && !m.ignorePause) continue;
        var dm = m.ignorePause ? Math.min(dtReel, W.dtMax) : dt;
        m.reste -= dm;
        var garde = 0;
        while (m.active && m.reste <= 0 && garde++ < 8) {
          try { m.f(m); } catch (e) { /* minuterie fautive */ }
          if (m.boucle && m.delai > 0) m.reste += m.delai; else { m.active = false; }
        }
        if (m.boucle && m.delai <= 0 && m.active) m.reste = 0;
      }
      minuteries = minuteries.filter(function (x) { return x.active; });
      if (!W.enPause) W.temps += dt;
      for (j = 0; j < GROUPES_TICK.length; j++) {
        var g = GROUPES_TICK[j];
        for (i = 0; i < acteurs.length; i++) {
          a = acteurs[i]; if (!a.vivant || a.groupe !== g) continue;
          if (W.enPause && !a.ignorePause) continue;
          var da = a.ignorePause ? Math.min(dtReel, W.dtMax) : dt;
          if (a.intervalle > 0) { a._acc += da; if (a._acc < a.intervalle) continue; da = a._acc; a._acc = 0; }
          if (a._tick) a._tick(da, a);
          for (var c = 0; c < a.composants.length; c++) { var co = a.composants[c]; if (co.tick && (!co.actif || co.actif !== false)) co.tick(da, a); }
        }
      }
      appliquerAjoutsRetraits();
      return dt;
    };
    return W;
  }

  /* ============================== 6. COURBES (FRichCurve) ============================== */
  function evalHermite(p0, p1, m0, m1, h, u) {     // m0, m1 : tangentes en valeur par seconde ; h : durée du segment
    var u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 * h + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1 * h;
  }
  function courbe(o) {
    o = o || {};
    var cles = (o.cles || []).map(function (k) { return { t: k.t, v: k.v, interp: k.interp || 'lineaire', entree: k.entree, sortie: k.sortie }; }).sort(function (a, b) { return a.t - b.t; });
    var avant = o.avant || 'constante', apres = o.apres || 'constante';
    function pente(i, sens) {                       // tangente automatique : Catmull-Rom non uniforme, aplatie aux extrémités
      var k = cles[i], prec = cles[i - 1], suiv = cles[i + 1];
      if (sens === 'entree' && k.entree != null) return k.entree;
      if (sens === 'sortie' && k.sortie != null) return k.sortie;
      if (!prec || !suiv) return 0;
      var dt = suiv.t - prec.t; return dt > EPS ? (suiv.v - prec.v) / dt : 0;
    }
    function base(t) {
      var n = cles.length;
      if (!n) return 0; if (n === 1) return cles[0].v;
      if (t <= cles[0].t) return cles[0].v;
      if (t >= cles[n - 1].t) return cles[n - 1].v;
      var lo = 0, hi = n - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cles[mid].t <= t) lo = mid; else hi = mid; }
      var a = cles[lo], b = cles[hi], h = b.t - a.t;
      if (h <= EPS) return b.v;
      var u = (t - a.t) / h;
      if (a.interp === 'constante') return a.v;
      if (a.interp === 'cubique') return evalHermite(a.v, b.v, pente(lo, 'sortie'), pente(hi, 'entree'), h, u);
      return lerp(a.v, b.v, u);
    }
    function extra(t, mode, bord) {                 // hors de [premier, dernier]
      var n = cles.length, t0 = cles[0].t, t1 = cles[n - 1].t, d = t1 - t0;
      if (mode === 'boucle' && d > EPS) { var r = (t - t0) % d; if (r < 0) r += d; return base(t0 + r); }
      if (mode === 'lineaire') {
        if (bord === 'debut') { var s0 = n > 1 ? (cles[0].interp === 'cubique' ? pente(0, 'sortie') : (cles[1].v - cles[0].v) / Math.max(EPS, cles[1].t - cles[0].t)) : 0; return cles[0].v + s0 * (t - t0); }
        var s1 = n > 1 ? (cles[n - 1].interp === 'cubique' && cles[n - 1].entree != null ? cles[n - 1].entree : (cles[n - 1].v - cles[n - 2].v) / Math.max(EPS, cles[n - 1].t - cles[n - 2].t)) : 0;
        return cles[n - 1].v + s1 * (t - t1);
      }
      return bord === 'debut' ? cles[0].v : cles[n - 1].v;
    }
    var C = {
      cles: cles,
      debut: function () { return cles.length ? cles[0].t : 0; },
      fin: function () { return cles.length ? cles[cles.length - 1].t : 0; },
      evaluer: function (t) {
        if (!cles.length) return 0;
        if (t < cles[0].t) return extra(t, avant, 'debut');
        if (t > cles[cles.length - 1].t) return extra(t, apres, 'fin');
        return base(t);
      },
      echantillonner: function (n) { var a = C.debut(), b = C.fin(), r = []; n = Math.max(2, n | 0); for (var i = 0; i < n; i++) r.push(C.evaluer(lerp(a, b, i / (n - 1)))); return r; }
    };
    return C;
  }
  /* Courbe de couleur : une courbe par canal. cles : [{ t, c: [r, g, b, a?] }] */
  function courbeCouleur(o) {
    o = o || {}; var cles = o.cles || [], n = 0;
    cles.forEach(function (k) { n = Math.max(n, k.c.length); });
    var canaux = [];
    for (var i = 0; i < n; i++) (function (i) { canaux.push(courbe({ cles: cles.map(function (k) { return { t: k.t, v: k.c[i] != null ? k.c[i] : (i === 3 ? 1 : 0), interp: k.interp || 'lineaire' }; }), avant: o.avant, apres: o.apres })); })(i);
    return { canaux: canaux, evaluer: function (t, sortie) { var r = sortie || []; for (var i = 0; i < canaux.length; i++) r[i] = canaux[i].evaluer(t); return r; } };
  }

  /* ============================== 7. SÉQUENCEUR (Sequencer) ============================== */
  function sequence(o) {
    o = o || {};
    var duree = o.duree || 1, pistes = (o.pistes || []).slice(), evs = (o.evenements || []).slice().sort(function (a, b) { return a.t - b.t; });
    var S = { t: 0, vitesse: o.vitesse || 1, boucle: !!o.boucle, lecture: false, termine: false }, dernier = -Infinity, ecouteursEv = [], ecouteursFin = [];
    function appliquerPistes(t) { for (var i = 0; i < pistes.length; i++) { var p = pistes[i]; if (p.cible) p.cible(p.courbe.evaluer ? p.courbe.evaluer(t) : p.courbe(t), t); } }
    function evsEntre(a, b, inclureA) {            // événements dans (a, b], ou [a, b] si inclureA
      for (var i = 0; i < evs.length; i++) { var e = evs[i]; if ((inclureA ? e.t >= a : e.t > a) && e.t <= b) { ecouteursEv.forEach(function (f) { f(e); }); if (e.appeler) e.appeler(e); } }
    }
    S.lire = function () { if (S.termine && !S.boucle) { S.t = 0; dernier = -Infinity; S.termine = false; } S.lecture = true; return S; };
    S.pause = function () { S.lecture = false; return S; };
    S.arreter = function () { S.lecture = false; S.t = 0; dernier = -Infinity; S.termine = false; return S; };
    S.allerA = function (t) { S.t = borne(t, 0, duree); dernier = S.t - 1e-9; appliquerPistes(S.t); return S; };
    S.surEvenement = function (f) { ecouteursEv.push(f); return S; };
    S.surFin = function (f) { ecouteursFin.push(f); return S; };
    S.duree = function () { return duree; };
    S.tick = function (dt) {
      if (!S.lecture) return S.t;
      var t0 = S.t, t1 = t0 + dt * S.vitesse;
      if (S.vitesse < 0) return S.t;                // la lecture arrière n'existe pas : allerA() suffit
      if (t1 < duree || (S.boucle && t1 <= duree)) {
        evsEntre(dernier === -Infinity ? -Infinity : t0, t1, dernier === -Infinity); S.t = t1; dernier = t1; appliquerPistes(S.t);
        if (!S.boucle && t1 >= duree) { S.t = duree; S.lecture = false; S.termine = true; ecouteursFin.forEach(function (f) { f(S); }); }
        return S.t;
      }
      evsEntre(dernier === -Infinity ? -Infinity : t0, duree, dernier === -Infinity);
      if (S.boucle) {
        var reste = (t1 - duree) % duree; S.t = reste; dernier = -Infinity;
        evsEntre(-Infinity, reste, true); dernier = reste; appliquerPistes(S.t);
        ecouteursFin.forEach(function (f) { f(S); });
      } else {
        S.t = duree; appliquerPistes(S.t); S.lecture = false; S.termine = true; dernier = duree; ecouteursFin.forEach(function (f) { f(S); });
      }
      return S.t;
    };
    return S;
  }

  /* ============================== 8. ARBRES DE COMPORTEMENT, TABLEAU NOIR, EQS ============================== */
  var SUCCES = 'succes', ECHEC = 'echec', EN_COURS = 'enCours';
  function statut(r) { return r === true ? SUCCES : r === false || r == null ? ECHEC : r; }
  function tableauNoir(init) {
    var d = copie(init || {}), obs = {};
    return {
      lire: function (k, repli) { return k in d ? d[k] : repli; },
      ecrire: function (k, v) { var a = d[k], existait = k in d; d[k] = v; if (!existait || a !== v) (obs[k] || []).slice().forEach(function (f) { f(v, a, k); }); return v; },
      effacer: function (k) { var a = d[k]; delete d[k]; (obs[k] || []).slice().forEach(function (f) { f(undefined, a, k); }); },
      observer: function (k, f) { (obs[k] = obs[k] || []).push(f); return function () { var l = obs[k] || [], i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }; },
      instantane: function () { return copie(d); }
    };
  }
  var bt = {
    SUCCES: SUCCES, ECHEC: ECHEC, EN_COURS: EN_COURS,
    tache: function (nom, f) { return { type: 'tache', nom: nom, reinit: function () {}, exec: function (ctx) { return statut(f(ctx)); } }; },
    attendre: function (duree) {
      var t = null;
      return { type: 'attendre', nom: 'attendre', reinit: function () { t = null; }, exec: function (ctx) { if (t == null) t = 0; t += ctx.dt; if (t >= duree) { t = null; return SUCCES; } return EN_COURS; } };
    },
    sequence: function () {
      var enfants = Array.prototype.slice.call(arguments), i = 0;
      return { type: 'sequence', nom: 'sequence', enfants: enfants,
        reinit: function () { i = 0; enfants.forEach(function (e) { e.reinit(); }); },
        exec: function (ctx) {
          while (i < enfants.length) { var s = enfants[i].exec(ctx); if (s === EN_COURS) return EN_COURS; if (s === ECHEC) { this.reinit(); return ECHEC; } i++; }
          this.reinit(); return SUCCES;
        } };
    },
    selecteur: function () {
      var enfants = Array.prototype.slice.call(arguments), i = 0;
      return { type: 'selecteur', nom: 'selecteur', enfants: enfants,
        reinit: function () { i = 0; enfants.forEach(function (e) { e.reinit(); }); },
        exec: function (ctx) {
          while (i < enfants.length) { var s = enfants[i].exec(ctx); if (s === EN_COURS) return EN_COURS; if (s === SUCCES) { this.reinit(); return SUCCES; } i++; }
          this.reinit(); return ECHEC;
        } };
    },
    /* Sélecteur prioritaire (équivalent des « observer aborts: lower priority » d'Unreal) : à chaque tick on repart du premier enfant ;
       si un enfant plus prioritaire reprend la main, celui qui tournait est interrompu et remis à zéro. */
    selecteurPrioritaire: function () {
      var enfants = Array.prototype.slice.call(arguments), actif = -1;
      return { type: 'selecteurPrioritaire', nom: 'selecteurPrioritaire', enfants: enfants,
        reinit: function () { actif = -1; enfants.forEach(function (e) { e.reinit(); }); },
        exec: function (ctx) {
          for (var i = 0; i < enfants.length; i++) {
            var s = enfants[i].exec(ctx);
            if (s === ECHEC) continue;
            if (actif !== -1 && actif !== i && enfants[actif]) enfants[actif].reinit();
            actif = s === EN_COURS ? i : -1;
            return s;
          }
          if (actif !== -1) enfants[actif].reinit();
          actif = -1; return ECHEC;
        } };
    },
    /* politique : 'tous' (réussit quand tous ont réussi, échoue au premier échec) ou 'un' (réussit dès qu'un réussit) */
    parallele: function (enfants, o) {
      var pol = (o && o.politique) || 'tous', fini = [];
      return { type: 'parallele', nom: 'parallele', enfants: enfants,
        reinit: function () { fini = []; enfants.forEach(function (e) { e.reinit(); }); },
        exec: function (ctx) {
          var encore = false, i;
          for (i = 0; i < enfants.length; i++) {
            if (fini[i] === SUCCES) continue;
            var s = enfants[i].exec(ctx);
            if (s === ECHEC) { this.reinit(); return ECHEC; }
            if (s === SUCCES) { fini[i] = SUCCES; if (pol === 'un') { this.reinit(); return SUCCES; } } else encore = true;
          }
          if (!encore) { this.reinit(); return SUCCES; } return EN_COURS;
        } };
    },
    /* abort : 'aucun' ou 'soi' (on réévalue la condition à chaque tick et on interrompt l'enfant si elle tombe) */
    condition: function (nom, test, enfant, o) {
      var abort = (o && o.abort) || 'aucun', enCours = false;
      return { type: 'condition', nom: nom, enfants: [enfant],
        reinit: function () { enCours = false; enfant.reinit(); },
        exec: function (ctx) {
          if (!test(ctx)) { if (enCours) enfant.reinit(); enCours = false; return ECHEC; }
          if (enCours && abort === 'aucun') { /* on continue sans réévaluer */ }
          var s = enfant.exec(ctx); enCours = s === EN_COURS; return s;
        } };
    },
    inverseur: function (enfant) {
      return { type: 'inverseur', nom: 'inverseur', enfants: [enfant], reinit: function () { enfant.reinit(); },
        exec: function (ctx) { var s = enfant.exec(ctx); return s === SUCCES ? ECHEC : s === ECHEC ? SUCCES : EN_COURS; } };
    },
    repeter: function (enfant, n) {
      var k = 0; if (n == null) n = Infinity;
      return { type: 'repeter', nom: 'repeter', enfants: [enfant], reinit: function () { k = 0; enfant.reinit(); },
        exec: function (ctx) {
          var s = enfant.exec(ctx);
          if (s === EN_COURS) return EN_COURS;
          if (s === ECHEC) { k = 0; return ECHEC; }
          k++; enfant.reinit();
          if (k >= n) { k = 0; return SUCCES; } return EN_COURS;
        } };
    },
    refroidissement: function (duree, enfant) {
      var pret = -Infinity;
      return { type: 'refroidissement', nom: 'refroidissement', enfants: [enfant], reinit: function () { enfant.reinit(); },
        exec: function (ctx) {
          if (ctx.temps < pret) return ECHEC;
          var s = enfant.exec(ctx); if (s === SUCCES) pret = ctx.temps + duree; return s;
        } };
    },
    /* service : exécute f(ctx) tous les `intervalle` secondes tant que l'enfant est actif (comme les services d'Unreal) */
    service: function (intervalle, f, enfant) {
      var acc = intervalle;
      return { type: 'service', nom: 'service', enfants: [enfant], reinit: function () { acc = intervalle; enfant.reinit(); },
        exec: function (ctx) { acc += ctx.dt; if (acc >= intervalle) { acc = 0; f(ctx); } return enfant.exec(ctx); } };
    },
    arbre: function (racine, o) {
      o = o || {};
      var A = { bb: o.blackboard || tableauNoir(), temps: 0, dernier: ECHEC, acteur: o.acteur };
      A.tick = function (dt) {
        A.temps += dt;
        var ctx = { bb: A.bb, dt: dt, temps: A.temps, acteur: A.acteur };
        var s = racine.exec(ctx); A.dernier = s; return s;
      };
      A.reinit = function () { racine.reinit(); A.dernier = ECHEC; };
      return A;
    }
  };
  /* EQS : générer des points candidats, filtrer, noter, choisir le meilleur. Points en 2D : { x, y }. */
  var eqs = {
    generer: {
      grille: function (o) {
        var pts = [], pas = o.pas || 1, dx = o.demiX != null ? o.demiX : (o.demi || 5), dy = o.demiY != null ? o.demiY : (o.demi || 5), cx = o.centre ? o.centre.x : 0, cy = o.centre ? o.centre.y : 0;
        for (var y = -dy; y <= dy + 1e-9; y += pas) for (var x = -dx; x <= dx + 1e-9; x += pas) pts.push({ x: cx + x, y: cy + y });
        return pts;
      },
      anneau: function (o) {
        var pts = [], c = o.centre || { x: 0, y: 0 }, rayons = o.rayons || [o.rayon || 5], n = o.n || 12, dep = o.depart || 0;
        rayons.forEach(function (r) { for (var i = 0; i < n; i++) { var a = dep + i / n * Math.PI * 2; pts.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }); } });
        return pts;
      }
    },
    tests: {
      /* score : plus proche (ou plus loin) de la cible = meilleur */
      distanceA: function (cible, o) { o = o || {}; return { nom: 'distance', type: 'score', poids: o.poids != null ? o.poids : 1, prefere: o.prefere || 'proche', valeur: function (p) { return Math.hypot(p.x - cible.x, p.y - cible.y); } }; },
      /* filtre : écarte les points à moins de `rayon` d'une menace */
      loinDe: function (menaces, rayon) { return { nom: 'loinDe', type: 'filtre', ok: function (p) { for (var i = 0; i < menaces.length; i++) if (Math.hypot(p.x - menaces[i].x, p.y - menaces[i].y) < rayon) return false; return true; } }; },
      filtre: function (nom, f) { return { nom: nom, type: 'filtre', ok: f }; },
      score: function (nom, f, o) { o = o || {}; return { nom: nom, type: 'score', poids: o.poids != null ? o.poids : 1, prefere: o.prefere || 'grand', valeur: f }; }
    },
    evaluer: function (points, tests, ctx) {
      var restants = points.filter(function (p) { for (var i = 0; i < tests.length; i++) if (tests[i].type === 'filtre' && !tests[i].ok(p, ctx)) return false; return true; });
      var notes = restants.map(function (p) { return { point: p, score: 0, detail: {} }; });
      tests.forEach(function (t) {
        if (t.type !== 'score') return;
        var vals = restants.map(function (p) { return t.valeur(p, ctx); }), mn = Infinity, mx = -Infinity;
        vals.forEach(function (v) { if (v < mn) mn = v; if (v > mx) mx = v; });
        var etendue = mx - mn;
        notes.forEach(function (n, i) {
          var u = etendue > EPS ? (vals[i] - mn) / etendue : 0.5;      // normalisé entre 0 et 1 sur les candidats restants
          if (t.prefere === 'proche' || t.prefere === 'petit') u = 1 - u;
          n.detail[t.nom] = u; n.score += u * t.poids;
        });
      });
      notes.sort(function (a, b) { return b.score - a.score; });
      return { classement: notes, meilleur: notes.length ? notes[0].point : null };
    }
  };

  /* ============================== 9. ANIMATION : machine à états et espaces de mélange ============================== */
  function lisser(t) { t = borne(t, 0, 1); return t * t * (3 - 2 * t); }
  var anim = {
    /* etats : { nom: { entrer(ctx), tick(dt, ctx), sortir(ctx) } } ; transitions : [{ de, vers, si(ctx), fondu, priorite }] ; de: '*' = depuis n'importe quel état */
    machine: function (o) {
      var etats = o.etats || {}, trans = (o.transitions || []).slice().sort(function (a, b) { return (b.priorite || 0) - (a.priorite || 0); });
      var M = { etat: o.initial, precedent: null, fondu: 0, fonduDuree: 0, temps: 0, tempsDansEtat: 0 };
      function entrer(n, ctx) { if (etats[n] && etats[n].entrer) etats[n].entrer(ctx); }
      M.demarrer = function (ctx) { entrer(M.etat, ctx); return M; };
      M.aller = function (vers, fondu, ctx) {
        if (vers === M.etat || !etats[vers]) return false;
        if (etats[M.etat] && etats[M.etat].sortir) etats[M.etat].sortir(ctx);
        M.precedent = M.etat; M.etat = vers; M.fonduDuree = fondu || 0; M.fondu = M.fonduDuree > 0 ? 0 : 1; M.tempsDansEtat = 0; entrer(vers, ctx);
        return true;
      };
      M.tick = function (dt, ctx) {
        M.temps += dt; M.tempsDansEtat += dt;
        if (M.fondu < 1 && M.fonduDuree > 0) M.fondu = Math.min(1, M.fondu + dt / M.fonduDuree);
        if (M.fondu >= 1) M.precedent = null;
        for (var i = 0; i < trans.length; i++) {
          var t = trans[i];
          if ((t.de === M.etat || t.de === '*') && t.vers !== M.etat && (!t.si || t.si(ctx, M))) { M.aller(t.vers, t.fondu, ctx); break; }
        }
        var e = etats[M.etat]; if (e && e.tick) e.tick(dt, ctx);
        if (M.precedent && etats[M.precedent] && etats[M.precedent].tick) etats[M.precedent].tick(dt, ctx);
        return M;
      };
      /* poids de chaque état pour mélanger les poses pendant un fondu */
      M.poids = function () {
        var p = {}; var w = lisser(M.fondu); p[M.etat] = w; if (M.precedent) p[M.precedent] = 1 - w; return p;
      };
      return M;
    },
    espace1D: function (o) {
      var ech = (o.echantillons || []).slice().sort(function (a, b) { return a.pos - b.pos; });
      return { evaluer: function (x) {
        if (!ech.length) return [];
        if (x <= ech[0].pos) return [{ nom: ech[0].nom, poids: 1 }];
        if (x >= ech[ech.length - 1].pos) return [{ nom: ech[ech.length - 1].nom, poids: 1 }];
        for (var i = 0; i < ech.length - 1; i++) if (x >= ech[i].pos && x <= ech[i + 1].pos) {
          var u = (x - ech[i].pos) / Math.max(EPS, ech[i + 1].pos - ech[i].pos);
          return [{ nom: ech[i].nom, poids: 1 - u }, { nom: ech[i + 1].nom, poids: u }];
        }
        return [];
      } };
    },
    /* 2D : pondération par l'inverse du carré de la distance, aux trois échantillons les plus proches (pas de triangulation de Delaunay comme Unreal) */
    espace2D: function (o) {
      var ech = (o.echantillons || []).slice();
      return { evaluer: function (x, y) {
        var d = ech.map(function (e) { return { nom: e.nom, d2: (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) }; }).sort(function (a, b) { return a.d2 - b.d2; });
        if (!d.length) return [];
        if (d[0].d2 < 1e-12) return [{ nom: d[0].nom, poids: 1 }];
        var top = d.slice(0, 3), somme = 0;
        top.forEach(function (e) { e.w = 1 / e.d2; somme += e.w; });
        return top.map(function (e) { return { nom: e.nom, poids: e.w / somme }; });
      } };
    }
  };

  /* ============================== 10. IK, RESSORTS, CAMÉRA ============================== */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function longueur(a) { return Math.sqrt(dot(a, a)); }
  function norm(a) { var l = longueur(a); return l > EPS ? mul(a, 1 / l) : [0, 0, 0]; }
  function v3(p) { return [p[0], p[1], p[2] || 0]; }
  var ik = {
    /* IK analytique à deux os (loi des cosinus). racine, cible, pole : [x, y, z] ; l1, l2 : longueurs. Rend { genou, bout, atteint, etirement } */
    deuxOs: function (o) {
      var racine = v3(o.racine), cible = v3(o.cible), l1 = o.l1, l2 = o.l2;
      var versCible = sub(cible, racine), d = longueur(versCible), dmax = l1 + l2 - 1e-6, dmin = Math.abs(l1 - l2) + 1e-6;
      var atteint = d <= dmax && d >= dmin, dd = borne(d, dmin, dmax);
      var dir = d > EPS ? mul(versCible, 1 / d) : [1, 0, 0];
      var pole = o.pole ? v3(o.pole) : [0, 1, 0];
      var perp = sub(pole, mul(dir, dot(pole, dir)));
      if (longueur(perp) < 1e-6) { perp = sub([1, 0, 0], mul(dir, dir[0])); if (longueur(perp) < 1e-6) perp = sub([0, 0, 1], mul(dir, dir[2])); }
      perp = norm(perp);
      var a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      var genou = add(add(racine, mul(dir, a)), mul(perp, h));
      var bout = add(racine, mul(dir, dd));
      return { genou: genou, bout: bout, atteint: atteint, etirement: d > dmax ? d / dmax : 1 };
    },
    /* FABRIK (Aristidou et Lasenby 2011) : chaîne de points, la racine peut rester fixe. Rend { points, atteint, iterations, erreur } */
    fabrik: function (o) {
      var pts = o.points.map(v3), n = pts.length, tol = o.tolerance != null ? o.tolerance : 1e-3, maxIt = o.iterations || 16, cible = v3(o.cible), fixe = o.fixerRacine !== false;
      var lg = [], total = 0, i;
      for (i = 0; i < n - 1; i++) { lg[i] = longueur(sub(pts[i + 1], pts[i])); total += lg[i]; }
      var racine = pts[0].slice();
      if (longueur(sub(cible, racine)) > total && fixe) {            // hors de portée : on tend la chaîne vers la cible
        var dir = norm(sub(cible, racine));
        for (i = 1; i < n; i++) pts[i] = add(pts[i - 1], mul(dir, lg[i - 1]));
        return { points: pts, atteint: false, iterations: 0, erreur: longueur(sub(cible, pts[n - 1])) };
      }
      var it = 0, err = longueur(sub(pts[n - 1], cible));
      while (err > tol && it < maxIt) {
        pts[n - 1] = cible.slice();
        for (i = n - 2; i >= 0; i--) { var d1 = norm(sub(pts[i], pts[i + 1])); pts[i] = add(pts[i + 1], mul(d1, lg[i])); }
        if (fixe) pts[0] = racine.slice();
        for (i = 1; i < n; i++) { var d2 = norm(sub(pts[i], pts[i - 1])); pts[i] = add(pts[i - 1], mul(d2, lg[i - 1])); }
        err = longueur(sub(pts[n - 1], cible)); it++;
      }
      return { points: pts, atteint: err <= tol, iterations: it, erreur: err };
    }
  };
  var ressort = {
    /* Ressort critique exact (Daniel Holden, « Spring-It-On », 2021) : stable pour tout dt. demiVie règle la vivacité (l'écart est environ divisé par deux en ce temps, un peu moins vite quand la vitesse de départ est nulle). Rend [x, v]. */
    critique: function (x, v, but, demiVie, dt) {
      var y = (4 * 0.6931471805599453) / (Math.max(demiVie, 1e-5)) / 2, j0 = x - but, j1 = v + j0 * y, e = Math.exp(-y * dt);
      return [e * (j0 + j1 * dt) + but, e * (v - j1 * y * dt)];
    },
    critiqueVec: function (p, v, but, demiVie, dt) {
      var np = [], nv = [];
      for (var i = 0; i < p.length; i++) { var r = ressort.critique(p[i], v[i], but[i], demiVie, dt); np.push(r[0]); nv.push(r[1]); }
      return { p: np, v: nv };
    },
    /* Ressort amorti à raideur et amortissement libres (semi-implicite, sous-pas) pour les effets élastiques qui doivent osciller */
    amorti: function (x, v, but, raideur, amortissement, dt) {
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (var i = 0; i < n; i++) { var a = -raideur * (x - but) - amortissement * v; v += a * h; x += v * h; }
      return [x, v];
    }
  };
  var camera = {
    /* Bras de ressort (SpringArm) : la caméra suit l'ancre avec du retard, recule si un obstacle gêne.
       sonde(origine, fin) rend la fraction (0..1] de la distance libre, ou null si rien ne gêne. */
    brasRessort: function (o) {
      o = o || {};
      var B = { longueur: o.longueur || 6, retard: o.retard != null ? o.retard : 0.12, sonde: o.sonde || null, marge: o.marge != null ? o.marge : 0.15,
        ancre: null, vAncre: [0, 0, 0], longueurActuelle: o.longueur || 6, vLongueur: 0, position: null, vitesseRetour: o.vitesseRetour || 0.6 };
      B.maj = function (dt, ancre, dirVisee) {
        ancre = v3(ancre); dirVisee = norm(v3(dirVisee));
        if (!B.ancre) B.ancre = ancre.slice();
        var r = ressort.critiqueVec(B.ancre, B.vAncre, ancre, Math.max(B.retard, 1e-4), dt); B.ancre = r.p; B.vAncre = r.v;
        var souhaitee = add(B.ancre, mul(dirVisee, -B.longueur)), cible = B.longueur;
        if (B.sonde) { var f = B.sonde(B.ancre, souhaitee); if (f != null) cible = Math.max(0.2, B.longueur * borne(f, 0, 1) - B.marge); }
        // reculer vite devant un obstacle, revenir doucement : la caméra ne « clignote » pas
        if (cible < B.longueurActuelle) { B.longueurActuelle = cible; B.vLongueur = 0; }
        else { var rl = ressort.critique(B.longueurActuelle, B.vLongueur, cible, B.vitesseRetour, dt); B.longueurActuelle = rl[0]; B.vLongueur = rl[1]; }
        B.position = add(B.ancre, mul(dirVisee, -B.longueurActuelle));
        return B.position;
      };
      return B;
    }
  };

  /* ============================== 11. NIAGARA : systèmes de particules à pile de modules ============================== */
  var CHAMPS_PARTICULE = ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'vie', 'duree', 'taille', 'r', 'g', 'b', 'a', 'graine'];
  function aleaDans(rnd, a, b) { return a + (b - a) * rnd(); }
  var modules = {
    /* --- initialisation (à la naissance) : f(E, i, rnd, params) --- */
    positionBoite: function (demi) { demi = demi || [1, 1, 1]; return function (E, i, rnd) { E.px[i] += (rnd() * 2 - 1) * demi[0]; E.py[i] += (rnd() * 2 - 1) * demi[1]; E.pz[i] += (rnd() * 2 - 1) * demi[2]; }; },
    positionDisque: function (rayon) { return function (E, i, rnd) { var a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * rayon; E.px[i] += Math.cos(a) * r; E.pz[i] += Math.sin(a) * r; }; },
    positionSphere: function (rayon) { return function (E, i, rnd) { var u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = Math.cbrt(rnd()) * rayon; E.px[i] += s * Math.cos(a) * r; E.py[i] += u * r; E.pz[i] += s * Math.sin(a) * r; }; },
    /* cône autour de dir (unitaire), demi-angle en radians, vitesse entre min et max */
    vitesseCone: function (o) {
      var dir = norm(o.dir || [0, 1, 0]), ang = o.angle != null ? o.angle : 0.3, vmin = o.min != null ? o.min : 1, vmax = o.max != null ? o.max : 2;
      var tmp = Math.abs(dir[1]) < 0.99 ? [0, 1, 0] : [1, 0, 0], u = norm([dir[1] * tmp[2] - dir[2] * tmp[1], dir[2] * tmp[0] - dir[0] * tmp[2], dir[0] * tmp[1] - dir[1] * tmp[0]]);
      var w = [dir[1] * u[2] - dir[2] * u[1], dir[2] * u[0] - dir[0] * u[2], dir[0] * u[1] - dir[1] * u[0]];
      return function (E, i, rnd) {
        var c = Math.cos(ang), cz = c + (1 - c) * rnd(), sz = Math.sqrt(Math.max(0, 1 - cz * cz)), phi = rnd() * Math.PI * 2, v = aleaDans(rnd, vmin, vmax);
        var dx = dir[0] * cz + (u[0] * Math.cos(phi) + w[0] * Math.sin(phi)) * sz, dy = dir[1] * cz + (u[1] * Math.cos(phi) + w[1] * Math.sin(phi)) * sz, dz = dir[2] * cz + (u[2] * Math.cos(phi) + w[2] * Math.sin(phi)) * sz;
        E.vx[i] += dx * v; E.vy[i] += dy * v; E.vz[i] += dz * v;
      };
    },
    vitesseAlea: function (min, max) { return function (E, i, rnd) { E.vx[i] += aleaDans(rnd, min, max); E.vy[i] += aleaDans(rnd, min, max); E.vz[i] += aleaDans(rnd, min, max); }; },
    dureeVie: function (min, max) { return function (E, i, rnd) { E.duree[i] = aleaDans(rnd, min, max); E.vie[i] = 0; }; },
    taille: function (min, max) { return function (E, i, rnd) { E.taille[i] = aleaDans(rnd, min, max); }; },
    couleur: function (c1, c2) { return function (E, i, rnd) { var t = rnd(); E.r[i] = lerp(c1[0], c2[0], t); E.g[i] = lerp(c1[1], c2[1], t); E.b[i] = lerp(c1[2], c2[2], t); E.a[i] = c1[3] != null ? lerp(c1[3], c2[3] != null ? c2[3] : c1[3], t) : 1; }; },
    /* --- mise à jour (à chaque pas) : f(E, i, dt, p) où p = u = vie normalisée (0..1) --- */
    gravite: function (g) { g = g || [0, -9.8, 0]; return function (E, i, dt) { E.vx[i] += g[0] * dt; E.vy[i] += g[1] * dt; E.vz[i] += g[2] * dt; }; },
    frottement: function (k) { return function (E, i, dt) { var f = Math.exp(-k * dt); E.vx[i] *= f; E.vy[i] *= f; E.vz[i] *= f; }; },
    vent: function (f) { return function (E, i, dt, u, t) { var w = f(E.px[i], E.py[i], E.pz[i], t); E.vx[i] += w[0] * dt; E.vy[i] += w[1] * dt; E.vz[i] += w[2] * dt; }; },
    /* Remous sans divergence : rotationnel d'un potentiel analytique (aucune dépendance, aucune table) */
    curl: function (amp, echelle, vitesse) {
      amp = amp || 1; echelle = echelle || 1; vitesse = vitesse || 0.5;
      return function (E, i, dt, u, t) {
        var x = E.px[i] * echelle, y = E.py[i] * echelle, z = E.pz[i] * echelle, s = t * vitesse + E.graine[i] * 6.2831853;
        // potentiel vectoriel A = (sin(y+s)cos(z), sin(z+s)cos(x), sin(x+s)cos(y)) ; v = rot A, divergence nulle par construction
        var dAz_dy = -Math.sin(x + s) * Math.sin(y), dAy_dz = Math.cos(z + s) * Math.cos(x);
        var dAx_dz = -Math.sin(y + s) * Math.sin(z), dAz_dx = Math.cos(x + s) * Math.cos(y);
        var dAy_dx = -Math.sin(z + s) * Math.sin(x), dAx_dy = Math.cos(y + s) * Math.cos(z);
        E.vx[i] += (dAz_dy - dAy_dz) * amp * dt; E.vy[i] += (dAx_dz - dAz_dx) * amp * dt; E.vz[i] += (dAy_dx - dAx_dy) * amp * dt;
      };
    },
    attracteur: function (pt, force) { return function (E, i, dt) { var dx = pt[0] - E.px[i], dy = pt[1] - E.py[i], dz = pt[2] - E.pz[i], d2 = dx * dx + dy * dy + dz * dz + 0.05, f = force * dt / d2; E.vx[i] += dx * f; E.vy[i] += dy * f; E.vz[i] += dz * f; }; },
    collisionSol: function (ySol, rebond) { rebond = rebond != null ? rebond : 0.4; return function (E, i) { if (E.py[i] < ySol) { E.py[i] = ySol; if (E.vy[i] < 0) E.vy[i] = -E.vy[i] * rebond; E.vx[i] *= 0.9; E.vz[i] *= 0.9; } }; },
    tailleSurVie: function (c, base) { return function (E, i, dt, u) { E.taille[i] = (base != null ? base : E.taille[i]) * c.evaluer(u); }; },
    alphaSurVie: function (c) { return function (E, i, dt, u) { E.a[i] = c.evaluer(u); }; },
    couleurSurVie: function (cc) { var tmp = []; return function (E, i, dt, u) { cc.evaluer(u, tmp); E.r[i] = tmp[0]; E.g[i] = tmp[1]; E.b[i] = tmp[2]; if (tmp.length > 3) E.a[i] = tmp[3]; }; }
  };
  /* Un émetteur : tampon en structure de tableaux, naissances au débit ou en rafales, mort par échange avec le dernier (aucune allocation par image) */
  function emetteur(o) {
    o = o || {};
    var cap = o.capacite || 256, graine = o.graine != null ? o.graine : 1, rnd = hasard(graine);
    var E = { n: 0, capacite: cap, temps: 0, actif: o.actif !== false, debit: o.debit != null ? o.debit : 20, origine: o.origine ? v3(o.origine) : [0, 0, 0], boucle: o.boucle !== false, duree: o.duree || 0, densite: 1, parametres: copie(o.parametres || {}), naissances: 0, morts: 0, refusees: 0 };
    CHAMPS_PARTICULE.forEach(function (c) { E[c] = new Float32Array(cap); });
    var init = (o.init || []).slice(), maj = (o.maj || []).slice(), rafales = (o.rafales || []).slice().sort(function (a, b) { return a.t - b.t; }), acc = 0, prochaineRafale = 0, tEmission = 0;
    function naitre() {
      if (E.n >= cap) { E.refusees++; return -1; }
      var i = E.n++;
      for (var k = 0; k < CHAMPS_PARTICULE.length; k++) E[CHAMPS_PARTICULE[k]][i] = 0;
      E.px[i] = E.origine[0]; E.py[i] = E.origine[1]; E.pz[i] = E.origine[2]; E.taille[i] = 1; E.r[i] = E.g[i] = E.b[i] = E.a[i] = 1; E.duree[i] = 1; E.graine[i] = rnd();
      for (var m = 0; m < init.length; m++) init[m](E, i, rnd, E.parametres);
      E.naissances++; return i;
    }
    E.rafale = function (n) { var c = 0; for (var i = 0; i < n; i++) if (naitre() >= 0) c++; return c; };
    E.maj = function (dt) {
      var i, m;
      if (E.actif) {
        tEmission += dt;
        if (E.duree > 0 && tEmission > E.duree) { if (E.boucle) { tEmission -= E.duree; prochaineRafale = 0; } else E.actif = false; }
      }
      if (E.actif) {
        acc += E.debit * E.densite * dt;
        while (acc >= 1) { acc -= 1; if (naitre() < 0) { acc = 0; break; } }
        while (prochaineRafale < rafales.length && rafales[prochaineRafale].t <= tEmission) { E.rafale(Math.round(rafales[prochaineRafale].n * E.densite)); prochaineRafale++; }
      }
      E.temps += dt;
      for (i = E.n - 1; i >= 0; i--) {
        E.vie[i] += dt;
        if (E.vie[i] >= E.duree[i]) {                         // mort : le dernier prend la place
          var dernier = E.n - 1;
          if (i !== dernier) for (var k = 0; k < CHAMPS_PARTICULE.length; k++) { var arr = E[CHAMPS_PARTICULE[k]]; arr[i] = arr[dernier]; }
          E.n--; E.morts++; continue;
        }
        var u = E.vie[i] / E.duree[i];
        for (m = 0; m < maj.length; m++) maj[m](E, i, dt, u, E.temps);
        E.px[i] += E.vx[i] * dt; E.py[i] += E.vy[i] * dt; E.pz[i] += E.vz[i] * dt;
      }
      return E.n;
    };
    /* Écrit [x, y, z, taille, r, g, b, a] par particule dans un Float32Array : prêt pour un tampon d'instances. Rend le nombre écrit. */
    E.ecrire = function (tampon, decalage) {
      var o2 = decalage || 0, n = Math.min(E.n, Math.floor((tampon.length - o2) / 8));
      for (var i = 0; i < n; i++) { var j = o2 + i * 8; tampon[j] = E.px[i]; tampon[j + 1] = E.py[i]; tampon[j + 2] = E.pz[i]; tampon[j + 3] = E.taille[i]; tampon[j + 4] = E.r[i]; tampon[j + 5] = E.g[i]; tampon[j + 6] = E.b[i]; tampon[j + 7] = E.a[i]; }
      return n;
    };
    E.param = function (nom, v) { if (v !== undefined) E.parametres[nom] = v; return E.parametres[nom]; };
    E.vider = function () { E.n = 0; acc = 0; tEmission = 0; prochaineRafale = 0; };
    return E;
  }
  var niagara = { emetteur: emetteur, modules: modules, champs: CHAMPS_PARTICULE.slice() };

  /* ============================== 12. MASSE : entités en tableaux et LOD de simulation (Mass Entity) ============================== */
  function masse(o) {
    o = o || {};
    var cap = o.capacite || 1024, noms = (o.fragments || ['x', 'y']).slice(), seuils = o.lod || [20, 60, 140];
    var R = { n: 0, capacite: cap, image: 0, observateurs: [], ids: new Int32Array(cap), lod: new Uint8Array(cap), nbLOD: seuils.length + 1, stats: { misesAJour: [], parLOD: [] } };
    noms.forEach(function (f) { R[f] = new Float32Array(cap); });
    var indiceDeId = {}, prochainId = 1, procs = [];
    R.creer = function (init) {
      if (R.n >= cap) return -1;
      var i = R.n++, id = prochainId++;
      R.ids[i] = id; indiceDeId[id] = i; R.lod[i] = 0;
      noms.forEach(function (f) { R[f][i] = init && init[f] != null ? init[f] : 0; });
      return id;
    };
    R.indice = function (id) { var i = indiceDeId[id]; return i == null ? -1 : i; };
    R.existe = function (id) { return indiceDeId[id] != null; };
    R.detruire = function (id) {
      var i = indiceDeId[id]; if (i == null) return false;
      var dernier = R.n - 1;
      if (i !== dernier) { noms.forEach(function (f) { R[f][i] = R[f][dernier]; }); R.ids[i] = R.ids[dernier]; R.lod[i] = R.lod[dernier]; indiceDeId[R.ids[i]] = i; }
      delete indiceDeId[id]; R.n--; return true;
    };
    R.definirObservateurs = function (liste) { R.observateurs = liste; };
    /* LOD de simulation : proche = 0 … hors de portée = seuils.length. Nécessite les fragments x et y. */
    R.calculerLOD = function () {
      var obs = R.observateurs, nb = seuils.length, i, k;
      for (i = 0; i < R.n; i++) {
        if (!obs.length) { R.lod[i] = 0; continue; }
        var best = Infinity;
        for (k = 0; k < obs.length; k++) { var dx = R.x[i] - obs[k][0], dy = R.y[i] - obs[k][1]; var d = Math.sqrt(dx * dx + dy * dy); if (d < best) best = d; }
        var l = 0; while (l < nb && best > seuils[l]) l++;
        R.lod[i] = l;
      }
    };
    /* processeur : { nom, lodMax, cadence:[1,2,4,0], maj(R, i, dt) } ; cadence[l] = une mise à jour toutes les N images pour le LOD l (0 = jamais) */
    R.processeur = function (p) { procs.push({ nom: p.nom || 'processeur', lodMax: p.lodMax != null ? p.lodMax : seuils.length, cadence: p.cadence || [], maj: p.maj, avant: p.avant, apres: p.apres }); return R; };
    var accDt = new Float32Array(cap);
    R.tick = function (dt) {
      R.image++; R.calculerLOD();
      var compte = new Array(R.nbLOD).fill(0), i, p, misesAJour = {};
      for (i = 0; i < R.n; i++) compte[R.lod[i]]++;
      for (p = 0; p < procs.length; p++) {
        var pr = procs[p], fait = 0;
        if (pr.avant) pr.avant(R, dt);
        for (i = 0; i < R.n; i++) {
          var l = R.lod[i];
          if (l > pr.lodMax) continue;
          var cad = pr.cadence[l] != null ? pr.cadence[l] : 1;
          if (cad <= 0) continue;
          if (cad > 1) { accDt[i] += dt; if ((R.image + i) % cad !== 0) continue; var dtEff = accDt[i]; accDt[i] = 0; pr.maj(R, i, dtEff); }
          else pr.maj(R, i, dt);
          fait++;
        }
        if (pr.apres) pr.apres(R, dt);
        misesAJour[pr.nom] = fait;
      }
      R.stats = { misesAJour: misesAJour, parLOD: compte, entites: R.n };
      return R.stats;
    };
    return R;
  }

  /* ============================== 9. ATTRIBUTS ET CAPACITÉS (Gameplay Ability System, lot 4) ============================== */
  /* Un jeu a des jauges (vie, endurance, calme, eau, énergie…). Chaque jauge a une valeur de base et des effets qui la modifient :
   *  - instantané : change la base pour de bon (guérir, dépenser) ;
   *  - durée / infini : modifie la valeur courante tant qu'il dure (un bonus de vitesse, un gel) ;
   *  - périodique : applique une modification instantanée toutes les « periode » secondes.
   * Les modifications s'agrègent toujours dans le même ordre : (base + somme des ajouts) × produit des multiplicateurs, puis « écrase » en dernier.
   * Un effet peut donner des étiquettes tant qu'il dure, exiger des étiquettes pour s'appliquer, ou être bloqué par d'autres. */
  function attributs(o) {
    o = o || {};
    var defs = {}, base = {}, effets = [], suivant = 1, ecoute = [];
    var etiquettes = o.etiquettes || conteneurTags();
    var A = { etiquettes: etiquettes };
    Object.keys(o.valeurs || {}).forEach(function (nom) {
      var d = o.valeurs[nom]; defs[nom] = { min: d.min != null ? d.min : -Infinity, max: d.max != null ? d.max : Infinity };
      base[nom] = borne(d.base != null ? d.base : 0, defs[nom].min, defs[nom].max);
    });
    function connu(nom) { if (!defs[nom]) throw new Error('attribut inconnu : ' + nom); }
    function agreger(nom) {
      var ajout = 0, mult = 1, ecrase = null;
      effets.forEach(function (e) { e.modifs.forEach(function (m) {
        if (m.attr !== nom) return;
        var v = m.val * (e.niveau || 1);
        if (m.op === 'mult') mult *= Math.pow(m.val, e.pile); else if (m.op === 'ecrase') ecrase = m.val; else ajout += v * e.pile;
      }); });
      var r = (base[nom] + ajout) * mult; if (ecrase != null) r = ecrase;
      return borne(r, defs[nom].min, defs[nom].max);
    }
    function prevenir(nom, avant) { var apres = agreger(nom); if (apres !== avant) ecoute.forEach(function (f) { f(nom, apres, avant); }); }
    function valeursToutes() { var r = {}; Object.keys(defs).forEach(function (n) { r[n] = agreger(n); }); return r; }
    A.base = function (nom) { connu(nom); return base[nom]; };
    A.valeur = function (nom) { connu(nom); return agreger(nom); };
    A.regler = function (nom, v) { connu(nom); var av = agreger(nom); base[nom] = borne(v, defs[nom].min, defs[nom].max); prevenir(nom, av); return A; };
    A.surChangement = function (f) { ecoute.push(f); return function () { var i = ecoute.indexOf(f); if (i >= 0) ecoute.splice(i, 1); }; };
    A.noms = function () { return Object.keys(defs); };
    A.tout = valeursToutes;
    function modifInstantane(m, niveau) {
      connu(m.attr); var av = agreger(m.attr), v = m.val * (niveau || 1);
      if (m.op === 'mult') base[m.attr] *= v; else if (m.op === 'ecrase') base[m.attr] = m.val; else base[m.attr] += v;
      base[m.attr] = borne(base[m.attr], defs[m.attr].min, defs[m.attr].max); prevenir(m.attr, av);
    }
    /* Applique un effet. Renvoie son identifiant (ou null s'il est refusé : étiquette manquante ou bloquante). */
    A.appliquer = function (spec) {
      var t = spec.etiquettes || {};
      if (t.exige && !etiquettes.aTous(t.exige)) return null;
      if (t.bloquePar && etiquettes.aUn(t.bloquePar)) return null;
      (spec.modifs || []).forEach(function (m) { connu(m.attr); });
      var type = spec.type || 'instant';
      if (type === 'instant') { (spec.modifs || []).forEach(function (m) { modifInstantane(m, spec.niveau); }); return 0; }
      var cle = spec.cle || spec.nom || null, existant = null;
      if (cle) effets.forEach(function (e) { if (e.cle === cle) existant = e; });
      if (existant) {
        var emp = spec.empilement || { mode: 'rafraichit', max: 1 };
        if (emp.mode === 'ignore') return existant.id;
        if (emp.mode === 'cumul' && existant.pile < (emp.max || 1)) { var avs = {}; existant.modifs.forEach(function (m) { avs[m.attr] = agreger(m.attr); }); existant.pile++; if (spec.duree != null) existant.reste = spec.duree; Object.keys(avs).forEach(function (n) { prevenir(n, avs[n]); }); return existant.id; }
        if (spec.duree != null) existant.reste = spec.duree; return existant.id;
      }
      var e = { id: suivant++, cle: cle, nom: spec.nom || 'effet', type: type, reste: type === 'duree' ? (spec.duree != null ? spec.duree : 1) : Infinity,
        periode: spec.periode || 0, prochain: spec.periode || 0, modifs: (spec.modifs || []).map(function (m) { return { attr: m.attr, op: m.op || 'ajout', val: m.val }; }),
        modifsPeriodiques: spec.periodique || [], niveau: spec.niveau || 1, pile: 1, donne: (t.donne || []).slice() };
      var avant = {}; e.modifs.forEach(function (m) { avant[m.attr] = agreger(m.attr); });
      effets.push(e); e.donne.forEach(function (x) { etiquettes.ajouter(x); });
      Object.keys(avant).forEach(function (n) { prevenir(n, avant[n]); });
      return e.id;
    };
    function enlever(e) {
      var i = effets.indexOf(e); if (i < 0) return false;
      var avant = {}; e.modifs.forEach(function (m) { avant[m.attr] = agreger(m.attr); });
      effets.splice(i, 1);
      e.donne.forEach(function (x) { var encore = effets.some(function (f) { return f.donne.indexOf(x) >= 0; }); if (!encore) etiquettes.retirer(x); });
      Object.keys(avant).forEach(function (n) { prevenir(n, avant[n]); });
      return true;
    }
    A.retirer = function (id) { for (var i = 0; i < effets.length; i++) if (effets[i].id === id) return enlever(effets[i]); return false; };
    A.retirerParEtiquette = function (tag) { var n = 0; effets.slice().forEach(function (e) { if (e.donne.indexOf(tag) >= 0 && enlever(e)) n++; }); return n; };
    A.effets = function () { return effets.map(function (e) { return { id: e.id, nom: e.nom, reste: e.reste, pile: e.pile }; }); };
    A.tick = function (dt) {
      effets.slice().forEach(function (e) {
        if (e.periode > 0) { e.prochain -= dt; while (e.prochain <= 0 && e.reste > 0) { e.modifsPeriodiques.forEach(function (m) { modifInstantane(m, e.niveau * e.pile); }); e.prochain += e.periode; } }
        if (e.type === 'duree') { e.reste -= dt; if (e.reste <= 0) enlever(e); }
      });
    };
    return A;
  }

  /* Capacités : une action de jeu (sauter, soigner, lancer un filet) qui coûte des jauges, se recharge, exige ou interdit des étiquettes.
   * Rien de caché : le coût et le temps de recharge sont lisibles par le joueur avec « etat(nom) ». */
  function capacites(o) {
    var A = o.attributs, liste = {}, C = {};
    C.donner = function (spec) { liste[spec.nom] = { spec: spec, recharge: 0 }; return C; };
    C.retirer = function (nom) { delete liste[nom]; return C; };
    C.etat = function (nom) {
      var c = liste[nom]; if (!c) return { ok: false, raison: 'inconnue' };
      var s = c.spec;
      if (c.recharge > 0) return { ok: false, raison: 'recharge', reste: c.recharge };
      if (s.exige && !A.etiquettes.aTous(s.exige)) return { ok: false, raison: 'etiquette-manquante' };
      if (s.bloquePar && A.etiquettes.aUn(s.bloquePar)) return { ok: false, raison: 'bloquee' };
      var cout = s.cout || {};
      for (var k in cout) if (A.valeur(k) < cout[k]) return { ok: false, raison: 'cout', manque: k };
      return { ok: true };
    };
    C.peutActiver = function (nom) { return C.etat(nom).ok; };
    C.activer = function (nom, contexte) {
      var e = C.etat(nom); if (!e.ok) return e;
      var c = liste[nom], s = c.spec, cout = s.cout || {};
      for (var k in cout) A.appliquer({ type: 'instant', modifs: [{ attr: k, op: 'ajout', val: -cout[k] }] });
      c.recharge = s.recharge || 0;
      (s.effets || []).forEach(function (ef) { A.appliquer(ef); });
      if (s.activer) s.activer(contexte || {});
      return { ok: true };
    };
    C.tick = function (dt) { for (var n in liste) if (liste[n].recharge > 0) liste[n].recharge = Math.max(0, liste[n].recharge - dt); };
    C.noms = function () { return Object.keys(liste); };
    return C;
  }

  /* ============================== 10. ENTRÉES PAR ACTIONS ET CONTEXTES (Enhanced Input, lot 4) ============================== */
  /* Le jeu ne lit pas « la touche Espace » : il lit l'action « sauter ». Des contextes de mappage (jeu, menu, carte) relient des sources
   * brutes (touche, toucher, glisser, manette) à des actions, avec des modificateurs (zone morte, échelle, inversion) et des déclencheurs
   * (appui, tape, tenue, double tape, glisser). Les contextes ont une priorité ; un mappage « consomme » sa source pour ceux du dessous.
   * Pensé pour le tactile : le glisser est un déclencheur de première classe (préférence de KWélafé : glisser plutôt que toucher). */
  function entrees(o) {
    o = o || {};
    var actions = {}, contextes = [], brut = {}, ecouteurs = {}, temps = 0;
    var I = {};
    Object.keys(o.actions || {}).forEach(function (n) { actions[n] = { type: o.actions[n].type || 'bool', valeur: o.actions[n].type === 'axe2D' ? [0, 0] : 0, actif: false }; });
    function mag(v) { return typeof v === 'number' ? Math.abs(v) : Math.sqrt(v[0] * v[0] + v[1] * v[1]); }
    function appliquerModifs(v, mods) {
      (mods || []).forEach(function (m) {
        if (m.type === 'zoneMorte') {
          var min = m.min != null ? m.min : 0.2;
          if (typeof v === 'number') v = Math.abs(v) < min ? 0 : v;
          else { var l = mag(v); v = l < min ? [0, 0] : [v[0], v[1]]; }
        } else if (m.type === 'echelle') {
          var k = m.v != null ? m.v : 1;
          if (typeof v === 'number') v = v * (typeof k === 'number' ? k : k[0]);
          else v = [v[0] * (typeof k === 'number' ? k : k[0]), v[1] * (typeof k === 'number' ? k : k[1])];
        } else if (m.type === 'inverser') {
          if (typeof v === 'number') v = -v; else if (m.axe === 'x') v = [-v[0], v[1]]; else if (m.axe === 'y') v = [v[0], -v[1]]; else v = [-v[0], -v[1]];
        } else if (m.type === 'normaliser') {
          if (typeof v !== 'number') { var ll = mag(v); v = ll > EPS ? [v[0] / ll, v[1] / ll] : [0, 0]; } else v = v === 0 ? 0 : (v > 0 ? 1 : -1);
        }
      });
      return v;
    }
    function emettre(action, evt, valeur) { (ecouteurs[action + ':' + evt] || []).forEach(function (f) { f(valeur, action); }); (ecouteurs['*:' + evt] || []).forEach(function (f) { f(valeur, action); }); }
    I.actions = actions;
    I.ajouterContexte = function (c) {
      var ctx = { nom: c.nom, priorite: c.priorite || 0, actif: c.actif !== false, mappages: (c.mappages || []).map(function (m) {
        return { action: m.action, source: m.source, consomme: !!m.consomme, modifs: m.modificateurs || [], declencheurs: (m.declencheurs && m.declencheurs.length ? m.declencheurs : [{ type: 'appui' }]).map(function (d) {
          return { d: d, actifPrec: false, tenu: 0, tenuFait: false, dernierTape: -Infinity }; }) }; }) };
      contextes = contextes.filter(function (x) { return x.nom !== ctx.nom; }); contextes.push(ctx);
      contextes.sort(function (a, b) { return b.priorite - a.priorite; });
      return I;
    };
    I.activerContexte = function (nom, oui) { contextes.forEach(function (c) { if (c.nom === nom) c.actif = oui !== false; }); return I; };
    I.pousser = function (source, valeur) { brut[source] = valeur; return I; };   // valeur : nombre (0 / 1 pour un bouton) ou [x, y]
    I.lacher = function (source) { delete brut[source]; return I; };
    I.sur = function (action, evt, f) { var k = action + ':' + evt; (ecouteurs[k] = ecouteurs[k] || []).push(f); return function () { var a = ecouteurs[k], i = a.indexOf(f); if (i >= 0) a.splice(i, 1); }; };
    I.valeur = function (action) { var a = actions[action]; return a ? a.valeur : 0; };
    I.actif = function (action) { var a = actions[action]; return !!(a && a.actif); };
    I.tick = function (dt) {
      temps += dt;
      var consommees = {}, resultat = {};
      Object.keys(actions).forEach(function (n) { resultat[n] = { actif: false, valeur: actions[n].type === 'axe2D' ? [0, 0] : 0 }; });
      contextes.forEach(function (ctx) {
        if (!ctx.actif) return;
        var priseDansCeContexte = {};
        ctx.mappages.forEach(function (m) {
          if (consommees[m.source]) return;
          var brutV = brut[m.source], v = brutV == null ? 0 : brutV;
          if (typeof v === 'number' && m.declencheurs.length && actions[m.action] && actions[m.action].type === 'axe2D') v = [v, 0];
          v = appliquerModifs(v, m.modifs);
          var actif = mag(v) > EPS;
          m.declencheurs.forEach(function (T) {
            var d = T.d, type = d.type, prec = T.actifPrec, evt = null;
            if (actif && !prec) { T.tenu = 0; T.tenuFait = false; }
            if (actif) T.tenu += dt;
            if (type === 'appui') { if (actif && !prec) evt = 'demarre'; else if (actif) evt = 'continue'; else if (prec) evt = 'termine'; if (actif) { emettre(m.action, 'declenche', v); } }
            else if (type === 'relache') { if (!actif && prec) { evt = 'termine'; emettre(m.action, 'declenche', v); } }
            else if (type === 'tape') { if (!actif && prec && T.tenu <= (d.seuil != null ? d.seuil : 0.25)) { emettre(m.action, 'declenche', v); evt = 'termine'; } }
            else if (type === 'tenue') {
              if (actif && !T.tenuFait && T.tenu >= (d.seuil != null ? d.seuil : 0.5)) { T.tenuFait = true; emettre(m.action, 'declenche', v); evt = 'demarre'; }
              else if (!actif && prec && T.tenuFait) evt = 'termine';
            } else if (type === 'double') {
              if (!actif && prec && T.tenu <= (d.seuil != null ? d.seuil : 0.25)) {
                if (temps - T.dernierTape <= (d.fenetre != null ? d.fenetre : 0.3)) { emettre(m.action, 'declenche', v); T.dernierTape = -Infinity; evt = 'termine'; } else T.dernierTape = temps;
              }
            } else if (type === 'glisser') {
              var seuil = d.seuil != null ? d.seuil : 12;
              if (actif && mag(v) >= seuil) { emettre(m.action, 'declenche', v); evt = prec && T.glisse ? 'continue' : 'demarre'; T.glisse = true; }
              else if (T.glisse && !actif) { evt = 'termine'; T.glisse = false; }
            }
            if (evt) emettre(m.action, evt, v);
            T.actifPrec = actif;
            if (actif && (type === 'appui' || (type === 'glisser' && T.glisse) || (type === 'tenue' && T.tenuFait))) { priseDansCeContexte[m.action] = v; }
          });
          if (actif && m.consomme) consommees[m.source] = true;
        });
        Object.keys(priseDansCeContexte).forEach(function (a) { if (!resultat[a].actif) { resultat[a].actif = true; resultat[a].valeur = priseDansCeContexte[a]; } });
      });
      Object.keys(actions).forEach(function (n) { actions[n].actif = resultat[n].actif; actions[n].valeur = resultat[n].valeur; });
    };
    I.contextes = function () { return contextes.map(function (c) { return { nom: c.nom, priorite: c.priorite, actif: c.actif }; }); };
    (o.contextes || []).forEach(function (c) { I.ajouterContexte(c); });
    return I;
  }

  /* ============================== 11. ARBRES D'ÉTATS (State Tree, lot 6) ============================== */
  // États hiérarchiques : un état peut contenir des sous-états ; l'état actif est un chemin de la racine à une feuille.
  // Les transitions se lisent de la feuille vers la racine (la plus proche gagne). Quand : 'evenement', 'condition' (testée à chaque tick),
  // 'delai' (secondes passées dans l'état), 'succes' / 'echec' (la tâche de la feuille se termine).
  function etatsArbre(def, o) {
    o = o || {};
    var contexte = o.contexte || {}, noeuds = {}, chemin = [], tempsDans = {}, histo = [], MAX = o.maxTransitions || 8, demarre = false;
    function lire(n, parent) {
      if (!n || !n.nom) throw new Error('état sans nom');
      if (noeuds[n.nom]) throw new Error('nom d\'état en double : ' + n.nom);
      var s = { nom: n.nom, parent: parent, def: n, enfants: [], initial: n.initial };
      noeuds[n.nom] = s;
      (n.etats || []).forEach(function (e) { s.enfants.push(lire(e, s)); });
      return s;
    }
    var racine = lire(def, null);
    function descendre(s) { var p = [s]; while (s.enfants.length) { s = (s.initial && noeuds[s.initial] && noeuds[s.initial].parent && noeuds[s.initial].parent === s) ? noeuds[s.initial] : s.enfants[0]; p.push(s); } return p; }
    function cheminVers(nom) { var s = noeuds[nom], p = []; while (s) { p.unshift(s); s = s.parent; } return p; }
    function entrer(s) { tempsDans[s.nom] = 0; s.fini = null; histo.push('+' + s.nom); if (s.def.entrer) s.def.entrer(contexte, E); }
    function sortir(s) { histo.push('-' + s.nom); if (s.def.sortir) s.def.sortir(contexte, E); delete tempsDans[s.nom]; }
    function aller(nom) {
      if (!noeuds[nom]) throw new Error('état inconnu : ' + nom);
      var vers = cheminVers(nom), complet = vers.slice(0, -1).concat(descendre(noeuds[nom]));
      var k = 0; while (k < chemin.length && k < complet.length && chemin[k] === complet[k]) k++;
      k = Math.min(k, vers.length - 1);                       // l'état visé est toujours quitté puis réentré, même s'il est déjà actif
      for (var i = chemin.length - 1; i >= k; i--) sortir(chemin[i]);
      chemin = complet;
      for (var j = k; j < chemin.length; j++) entrer(chemin[j]);
    }
    function essayer(quand, evenement, donnees) {
      for (var i = chemin.length - 1; i >= 0; i--) {
        var ts = chemin[i].def.transitions || [];
        for (var j = 0; j < ts.length; j++) {
          var t = ts[j];
          if (t.quand !== quand) continue;
          if (quand === 'evenement' && t.evenement !== evenement) continue;
          if (quand === 'delai' && !(tempsDans[chemin[i].nom] >= t.delai)) continue;
          if ((quand === 'succes' || quand === 'echec') && chemin[chemin.length - 1].fini !== quand) continue;
          if (t.condition && !t.condition(contexte, donnees, E)) continue;
          if (quand === 'condition' && !t.condition) continue;
          return t;
        }
      }
      return null;
    }
    function resoudre(quand, evenement, donnees) {
      var n = 0, t, fait = false;
      while (n++ < MAX && (t = essayer(quand, evenement, donnees))) { if (t.action) t.action(contexte, donnees, E); aller(t.vers); fait = true; if (quand === 'evenement') break; }
      if (n > MAX) E.alertes.push('boucle de transitions coupée (' + MAX + ')');
      return fait;
    }
    var E = {
      alertes: [], contexte: contexte,
      demarrer: function () { if (demarre) return E; demarre = true; chemin = []; aller(def.initial && noeuds[def.initial] ? def.initial : racine.nom); return E; },
      actif: function () { return chemin.map(function (s) { return s.nom; }); },
      dans: function (nom) { for (var i = 0; i < chemin.length; i++) if (chemin[i].nom === nom) return true; return false; },
      historique: function () { return histo.slice(); },
      tempsDans: function (nom) { return tempsDans[nom]; },
      envoyer: function (evenement, donnees) { if (!demarre) E.demarrer(); return resoudre('evenement', evenement, donnees); },
      tick: function (dt) {
        if (!demarre) E.demarrer();
        for (var i = 0; i < chemin.length; i++) tempsDans[chemin[i].nom] += dt;
        var f = chemin[chemin.length - 1];
        if (f.def.tick && !f.fini) { var r = f.def.tick(contexte, dt, E); if (r === true || r === 'succes') f.fini = 'succes'; else if (r === false || r === 'echec') f.fini = 'echec'; }
        if (f.fini) resoudre(f.fini); resoudre('delai'); resoudre('condition');
        return E;
      }
    };
    return E;
  }

  /* ============================== 12. VUES LIÉES (UMG : modèle de vue, liaisons, pile d'écrans, lot 6) ============================== */
  function modeleVue(o) {
    o = o || {};
    var v = copie(o.valeurs || {}), obs = {}, calculs = o.calculs || {}, deps = {}, cle;
    function prevenir(k, nv, an) { (obs[k] || []).slice().forEach(function (f) { f(nv, an, k); }); }
    function recalculer(k) { var nv = calculs[k].f(M), an = v[k]; if (nv !== an) { v[k] = nv; prevenir(k, nv, an); propager(k); } }
    function propager(k) { (deps[k] || []).forEach(recalculer); }
    for (cle in calculs) (function (k) { (calculs[k].depend || []).forEach(function (d) { (deps[d] = deps[d] || []).push(k); }); })(cle);
    var M = {
      lire: function (k, repli) { return k in v ? v[k] : repli; },
      ecrire: function (k, nv) {
        if (calculs[k]) throw new Error('« ' + k + ' » est une valeur calculée : on ne l\'écrit pas');
        var an = v[k], ex = k in v; v[k] = nv;
        if (!ex || an !== nv) { prevenir(k, nv, an); propager(k); } return nv;
      },
      observer: function (k, f) { (obs[k] = obs[k] || []).push(f); return function () { var l = obs[k] || [], i = l.indexOf(f); if (i >= 0) l.splice(i, 1); }; },
      instantane: function () { return copie(v); }
    };
    for (cle in calculs) v[cle] = calculs[cle].f(M);
    return M;
  }
  // lier(modele, 'vie', cible, { format }) : cible = fonction(valeur) ou { element, propriete } (textContent par défaut) ; renvoie la fonction qui délie.
  function lierVue(M, k, cible, o) {
    o = o || {};
    var fmt = o.format || function (x) { return x; };
    var appliquer = typeof cible === 'function' ? cible : function (x) { var e = cible.element; if (e) e[cible.propriete || 'textContent'] = x; };
    appliquer(fmt(M.lire(k)));
    return M.observer(k, function (nv) { appliquer(fmt(nv)); });
  }
  // Pile d'écrans : l'écran du haut reçoit les touches ; un écran modal bloque ceux du dessous ; « fermer » dépile.
  function pileEcrans() {
    var pile = [];
    var P = {
      pousser: function (nom, o) { o = o || {}; pile.push({ nom: nom, modal: !!o.modal, ouvrir: o.ouvrir, fermer: o.fermer }); if (o.ouvrir) o.ouvrir(); return P; },
      retirer: function (nom) { for (var i = pile.length - 1; i >= 0; i--) if (pile[i].nom === nom) { var e = pile.splice(i, 1)[0]; if (e.fermer) e.fermer(); return true; } return false; },
      fermerHaut: function () { return pile.length ? P.retirer(pile[pile.length - 1].nom) : false; },
      haut: function () { return pile.length ? pile[pile.length - 1].nom : null; },
      visibles: function () { return pile.map(function (e) { return e.nom; }); },
      recoitLesEntrees: function () { var r = []; for (var i = pile.length - 1; i >= 0; i--) { r.unshift(pile[i].nom); if (pile[i].modal) break; } return r; },
      acceptePourEcran: function (nom) { return P.recoitLesEntrees().indexOf(nom) >= 0; }
    };
    return P;
  }

  /* ============================== 13. TESTS AUTOMATIQUES (Automation, lot 6) ============================== */
  function ecart(msg) { var e = new Error(msg); e.kwEchec = true; return e; }
  var verifier = {
    vrai: function (c, m) { if (!c) throw ecart(m || 'condition fausse'); },
    egal: function (a, b, m) { if (a !== b) throw ecart((m || 'pas égal') + ' : ' + String(a) + ' ≠ ' + String(b)); },
    proche: function (a, b, tol, m) { if (!(Math.abs(a - b) <= (tol == null ? 1e-6 : tol))) throw ecart((m || 'pas proche') + ' : ' + a + ' ≠ ' + b); },
    lance: function (f, m) { var a = false; try { f(); } catch (e) { a = true; } if (!a) throw ecart(m || 'aucune erreur levée'); }
  };
  function suiteTests(nom, o) {
    o = o || {};
    var tests = [], S = {
      nom: nom,
      test: function (n, f, opt) { opt = opt || {}; tests.push({ nom: n, f: f, tags: opt.tags || o.tags || [], delai: opt.delai || o.delai || 2000, ignore: !!opt.ignore }); return S; },
      executer: function (filtre) {
        filtre = filtre || {};
        var t0 = maintenant(), details = [], chaine = Promise.resolve();
        tests.forEach(function (t) {
          chaine = chaine.then(function () {
            if (t.ignore || (filtre.tags && !filtre.tags.some(function (g) { return t.tags.indexOf(g) >= 0; })) || (filtre.nom && t.nom.indexOf(filtre.nom) < 0)) { details.push({ nom: t.nom, etat: 'ignore', ms: 0 }); return; }
            var d0 = maintenant(), minut;
            var essai = new Promise(function (ok, ko) { try { Promise.resolve(t.f(verifier)).then(ok, ko); } catch (e) { ko(e); } });
            var limite = new Promise(function (ok, ko) { minut = setTimeout(function () { ko(ecart('délai dépassé (' + t.delai + ' ms)')); }, t.delai); });
            return Promise.race([essai, limite]).then(function () { clearTimeout(minut); details.push({ nom: t.nom, etat: 'reussi', ms: maintenant() - d0 }); },
              function (e) { clearTimeout(minut); details.push({ nom: t.nom, etat: 'echoue', message: String(e && e.message || e), ms: maintenant() - d0 }); });
          });
        });
        return chaine.then(function () {
          var n = function (s) { return details.filter(function (d) { return d.etat === s; }).length; };
          return { suite: nom, total: details.length, reussis: n('reussi'), echoues: n('echoue'), ignores: n('ignore'), ms: maintenant() - t0, details: details,
            ok: n('echoue') === 0,
            texte: function () { return nom + ' : ' + n('reussi') + ' réussis, ' + n('echoue') + ' échoués, ' + n('ignore') + ' ignorés' + details.filter(function (d) { return d.etat === 'echoue'; }).map(function (d) { return '\n  ✗ ' + d.nom + ' : ' + d.message; }).join(''); } };
        });
      }
    };
    return S;
  }
  // Fait avancer un monde (ou toute fonction tick) à pas fixe, sans horloge réelle : même résultat à chaque lancement.
  function simuler(cible, o) {
    o = o || {};
    var pas = o.pas || 1 / 60, n = Math.round((o.secondes || 1) / pas), f = typeof cible === 'function' ? cible : function (dt) { cible.tick(dt); };
    for (var i = 0; i < n; i++) { f(pas, i); if (o.jusqua && o.jusqua(i, pas)) return { images: i + 1, arretAnticipe: true }; }
    return { images: n, arretAnticipe: false };
  }

  /* ============================== 14. GRAPHE DE MATIÈRE (Material graph, lot 6) ============================== */
  // Nœuds à valeur réelle, évalués en JavaScript et compilés en GLSL ES 3.00 : le même graphe donne la même matière sur le processeur
  // (aperçu, tests) et sur la carte graphique. Sortie : un nombre ou une couleur (trois nombres).
  var OPS = {
    constante: { n: 0, js: function (p) { return p.valeur; }, glsl: function (p) { return fl(p.valeur); } },
    param:     { n: 0, js: function (p, c) { var q = c.params || {}; return q[p.nom] != null ? q[p.nom] : (p.defaut != null ? p.defaut : 0); }, glsl: function (p) { return 'u_' + ident(p.nom); } },
    temps:     { n: 0, js: function (p, c) { return c.temps || 0; }, glsl: function () { return 'kwT'; } },
    u:         { n: 0, js: function (p, c) { return (c.uv || [0, 0])[0]; }, glsl: function () { return 'kwUV.x'; } },
    v:         { n: 0, js: function (p, c) { return (c.uv || [0, 0])[1]; }, glsl: function () { return 'kwUV.y'; } },
    ajouter:   { n: 2, js: function (p, a) { return a[0] + a[1]; }, glsl: function (p, a) { return '(' + a[0] + ' + ' + a[1] + ')'; } },
    soustraire:{ n: 2, js: function (p, a) { return a[0] - a[1]; }, glsl: function (p, a) { return '(' + a[0] + ' - ' + a[1] + ')'; } },
    multiplier:{ n: 2, js: function (p, a) { return a[0] * a[1]; }, glsl: function (p, a) { return '(' + a[0] + ' * ' + a[1] + ')'; } },
    diviser:   { n: 2, js: function (p, a) { return Math.abs(a[1]) < 1e-6 ? 0 : a[0] / a[1]; }, glsl: function (p, a) { return '(abs(' + a[1] + ') < 1e-6 ? 0.0 : ' + a[0] + ' / ' + a[1] + ')'; } },
    min:       { n: 2, js: function (p, a) { return Math.min(a[0], a[1]); }, glsl: function (p, a) { return 'min(' + a[0] + ', ' + a[1] + ')'; } },
    max:       { n: 2, js: function (p, a) { return Math.max(a[0], a[1]); }, glsl: function (p, a) { return 'max(' + a[0] + ', ' + a[1] + ')'; } },
    puissance: { n: 2, js: function (p, a) { return Math.pow(Math.max(a[0], 0), a[1]); }, glsl: function (p, a) { return 'pow(max(' + a[0] + ', 0.0), ' + a[1] + ')'; } },
    sin:       { n: 1, js: function (p, a) { return Math.sin(a[0]); }, glsl: function (p, a) { return 'sin(' + a[0] + ')'; } },
    cos:       { n: 1, js: function (p, a) { return Math.cos(a[0]); }, glsl: function (p, a) { return 'cos(' + a[0] + ')'; } },
    abs:       { n: 1, js: function (p, a) { return Math.abs(a[0]); }, glsl: function (p, a) { return 'abs(' + a[0] + ')'; } },
    frac:      { n: 1, js: function (p, a) { return a[0] - Math.floor(a[0]); }, glsl: function (p, a) { return 'fract(' + a[0] + ')'; } },
    borner:    { n: 1, js: function (p, a) { return borne(a[0], p.min != null ? p.min : 0, p.max != null ? p.max : 1); }, glsl: function (p, a) { return 'clamp(' + a[0] + ', ' + fl(p.min != null ? p.min : 0) + ', ' + fl(p.max != null ? p.max : 1) + ')'; } },
    melanger:  { n: 3, js: function (p, a) { return a[0] + (a[1] - a[0]) * a[2]; }, glsl: function (p, a) { return 'mix(' + a[0] + ', ' + a[1] + ', ' + a[2] + ')'; } },
    marche:    { n: 3, js: function (p, a) { var t = borne((a[2] - a[0]) / ((a[1] - a[0]) || 1e-6), 0, 1); return t * t * (3 - 2 * t); }, glsl: function (p, a) { return 'smoothstep(' + a[0] + ', ' + a[1] + ', ' + a[2] + ')'; } }
  };
  function fl(x) { var s = String(+x); return /[.e]/.test(s) ? s : s + '.0'; }
  function ident(s) { return String(s).replace(/[^A-Za-z0-9_]/g, '_'); }
  function grapheMatiere() {
    var N = {}, ordre = [], sortie = null, G = {
      noeud: function (id, op, p, entrees) {
        if (!OPS[op]) throw new Error('opération inconnue : ' + op);
        if (N[id]) throw new Error('nœud en double : ' + id);
        N[id] = { id: id, op: op, p: p || {}, e: entrees || [] }; ordre.push(id); return G;
      },
      sortie: function (s) { sortie = s; return G; },          // 'id' (nombre) ou ['idR','idG','idB'] (couleur)
      valider: function () {
        var er = [], etat = {};
        if (sortie == null) er.push('aucune sortie');
        (Array.isArray(sortie) ? sortie : [sortie]).forEach(function (s) { if (s != null && !N[s]) er.push('sortie inconnue : ' + s); });
        ordre.forEach(function (id) {
          var n = N[id];
          if (n.e.length !== OPS[n.op].n) er.push(id + ' : ' + n.op + ' veut ' + OPS[n.op].n + ' entrée(s), en reçoit ' + n.e.length);
          n.e.forEach(function (e) { if (!N[e]) er.push(id + ' : entrée inconnue « ' + e + ' »'); });
        });
        function visiter(id, pile) {
          if (!N[id] || etat[id] === 2) return;
          if (etat[id] === 1) { er.push('cycle : ' + pile.concat(id).join(' → ')); return; }
          etat[id] = 1; N[id].e.forEach(function (e) { visiter(e, pile.concat(id)); }); etat[id] = 2;
        }
        ordre.forEach(function (id) { visiter(id, []); });
        return er.filter(function (x, i, a) { return a.indexOf(x) === i; });
      },
      evaluer: function (ctx) {
        ctx = ctx || {};
        var er = G.valider(); if (er.length) throw new Error(er[0]);
        var cache = {};
        function valeur(id) {
          if (id in cache) return cache[id];
          var n = N[id], op = OPS[n.op], r;
          if (op.n === 0) r = op.js(n.p, ctx); else r = op.js(n.p, n.e.map(valeur));
          return (cache[id] = r);
        }
        return Array.isArray(sortie) ? sortie.map(valeur) : valeur(sortie);
      },
      // Renvoie { code, uniforms, parametres } : une fonction GLSL « <nom>(vec2 kwUV, float kwT) » qui rend float ou vec3.
      glsl: function (o) {
        o = o || {};
        var er = G.valider(); if (er.length) throw new Error(er[0]);
        var nom = ident(o.nom || 'kwMatiere'), utiles = {}, prof = {}, uniforms = [];
        function marquer(id) { if (utiles[id]) return; utiles[id] = true; N[id].e.forEach(marquer); }
        (Array.isArray(sortie) ? sortie : [sortie]).forEach(marquer);
        function profondeur(id) { if (id in prof) return prof[id]; var m = 0; N[id].e.forEach(function (e) { m = Math.max(m, profondeur(e) + 1); }); return (prof[id] = m); }
        function nomDe(id) { return 'n_' + ident(id); }
        var tri = ordre.filter(function (id) { return utiles[id]; }).sort(function (a, b) { return profondeur(a) - profondeur(b); });
        var lignes = tri.map(function (id) {
          var n = N[id];
          if (n.op === 'param') { var u = 'u_' + ident(n.p.nom); if (uniforms.indexOf(u) < 0) uniforms.push(u); }
          return '  float ' + nomDe(id) + ' = ' + OPS[n.op].glsl(n.p, n.e.map(nomDe)) + ';';
        });
        var couleur = Array.isArray(sortie), type = couleur ? 'vec3' : 'float';
        var retour = couleur ? 'vec3(' + sortie.map(nomDe).join(', ') + ')' : nomDe(sortie);
        var code = uniforms.map(function (u) { return 'uniform float ' + u + ';'; }).join('\n') + (uniforms.length ? '\n' : '')
          + type + ' ' + nom + '(vec2 kwUV, float kwT) {\n' + lignes.join('\n') + '\n  return ' + retour + ';\n}\n';
        return { code: code, uniforms: uniforms, fonction: nom, type: type };
      },
      operations: function () { return Object.keys(OPS); }
    };
    return G;
  }

  /* ============================== Savoir pour la mémoire d'iakwfx ============================== */
  var SAVOIR = {
    sujet: 'techniques-unreal-cadre', version: VERSION, date: DATE, moduleNom: 'kwelafe-fx-unreal.js',
    resume: 'Cadre de jeu à la manière d\'Unreal Engine, écrit pour KwFX : variables de console et échelles de qualité, monde (acteurs, groupes de tick, minuteries, étiquettes), courbes et séquenceur, arbres de comportement avec tableau noir et EQS, machine à états d\'animation et espaces de mélange, IK à deux os et FABRIK, ressorts critiques et bras de ressort de caméra, particules à pile de modules (Niagara), entités avec LOD de simulation (Mass), profileur « stat unit », attributs et capacités de jeu (Gameplay Ability System), entrées par actions et contextes (Enhanced Input), arbres d\'états (State Tree), modèles de vue et pile d\'écrans (UMG), tests automatiques (Automation), graphe de matière compilé en GLSL (Material graph).',
    types: [
      { id: 'cvars', nom: 'Variables de console et échelles', regle: 'Tout réglage de qualité passe par KwFX_UNREAL.cvars (?q=0..4, ?cvar=nom=val) ; un mobile ne dépasse jamais « haut ».' },
      { id: 'monde', nom: 'Monde, tick et minuteries', regle: 'Les acteurs avancent par groupes de tick ; le temps de jeu se dilate ou se met en pause sans toucher au temps réel ; les minuteries ne se perdent pas.' },
      { id: 'comportement', nom: 'Arbres de comportement et EQS', regle: 'Un animal décide par un arbre (sélecteur, séquence, conditions) et choisit où aller par une requête (points candidats, filtres, scores).' },
      { id: 'animation', nom: 'Animation procédurale', regle: 'Machine à états avec fondu, espaces de mélange, IK à deux os et FABRIK pour les pattes et les tiges, ressorts critiques exacts pour tout ce qui doit suivre en douceur.' },
      { id: 'niagara', nom: 'Particules par modules', regle: 'Un émetteur = initialisations + mises à jour empilées, tampon en tableaux typés, aucune allocation par image.' },
      { id: 'attributs', nom: 'Attributs, effets et capacités', regle: 'Chaque jauge (vie, endurance, calme) a une base et des effets (instantané, durée, périodique) agrégés dans un ordre fixe : (base + ajouts) x multiplicateurs, puis écrase. Une capacité affiche son coût et sa recharge ; rien n\'est caché au joueur.' },
      { id: 'entrees', nom: 'Entrées par actions et contextes', regle: 'Le jeu lit des actions (sauter, déplacer), pas des touches. Des contextes avec priorité relient des sources brutes (toucher, glisser, manette) à des actions, avec déclencheurs (appui, tape, tenue, double, glisser) et modificateurs (zone morte, échelle, inversion). Préférer le glisser au simple toucher.' },
      { id: 'etats', nom: 'Arbres d\'états', regle: 'Pour une conduite longue (météo, tour de jeu, phase d\'un cyclone), des états hiérarchiques avec entrer, tick, sortir et transitions (événement, condition, délai, succès) : la transition de la feuille gagne sur celle du parent ; une boucle de transitions est coupée et signalée.' },
      { id: 'vues', nom: 'Vues liées et pile d\'écrans', regle: 'L\'interface lit un modèle de vue (valeurs et valeurs calculées) par des liaisons, jamais l\'état du jeu directement ; un écran modal bloque les entrées de ceux du dessous.' },
      { id: 'auto', nom: 'Tests automatiques et simulation', regle: 'Chaque règle de jeu a une suite de tests avec filtre par étiquettes ; la simulation à pas fixe donne le même résultat à chaque lancement.' },
      { id: 'matiere-graphe', nom: 'Graphe de matière', regle: 'Une matière simple se décrit en nœuds (temps, uv, sin, mélanger...) ; le même graphe s\'évalue en JavaScript et se compile en GLSL ES 3.00 ; un cycle ou une entrée manquante est refusé avant de compiler.' },
      { id: 'masse', nom: 'Foules en tableaux', regle: 'Beaucoup d\'entités : fragments en tableaux typés et LOD de simulation (proche à chaque image, loin une image sur N).' }
    ],
    regles: [
      'Aucun code ni aucune ressource d\'Unreal Engine n\'est repris : seulement les principes publiés. Citer la source dans la doc de chaque nouveau module.',
      'Une capacité n\'est terminée que si un jeu ou un labo s\'en sert pour de vrai et qu\'un test la prouve.',
      'Garder un repli : sans WebGL2 ni tableaux typés, le jeu reste jouable.',
      'Aucune récompense cachée, aucun minuteur culpabilisant, aucune voix.'
    ],
    pieges: [
      'Les chiffres des échelles de qualité sont des points de départ, pas des mesures sur iPhone ou iPad.',
      'L\'espace de mélange 2D pondère par l\'inverse de la distance : ce n\'est pas la triangulation de Delaunay d\'Unreal.',
      'Le LOD de simulation de masse() suppose les fragments x et y ; sans observateur, tout est au LOD 0.',
      'Les effets de durée se retirent seuls dans tick(dt) : sans tick, ils restent. Un effet instantané ne laisse aucune trace à retirer.',
      'Un mappage "consomme" sa source pour les contextes de priorité plus basse seulement quand il est actif.',
      'Un arbre d\'états est évalué à chaque tick : garder les conditions peu coûteuses ; les noms d\'états sont uniques dans l\'arbre.',
      'Le GLSL du graphe de matière est vérifié en texte par node et compilé par la carte dans le labo ; seuls les nombres réels existent (pas de vecteurs entre nœuds).',
      'Une suite de tests ne remplace pas un essai sur iPhone ou iPad.',
      'Pas de réseau, pas de physique Chaos, pas de Blueprint : ce n\'est pas Unreal Engine.'
    ],
    sources: ['Documentation d\'Unreal Engine : Scalability, Gameplay Tags, Behavior Trees, EQS, Niagara, Mass Entity, Sequencer, Spring Arm, State Tree, UMG et View Models, Automation System, Material Editor', 'Holden, « Spring-It-On », 2021', 'Aristidou et Lasenby, FABRIK, 2011']
  };

  var API = {
    version: VERSION, hasard: hasard, borne: borne, lerp: lerp,
    cvars: cvars, echelles: echelles, profil: profil, tags: conteneurTags, monde: monde,
    courbe: courbe, courbeCouleur: courbeCouleur, sequence: sequence,
    tableauNoir: tableauNoir, bt: bt, eqs: eqs, anim: anim, ik: ik, ressort: ressort, camera: camera,
    niagara: niagara, masse: { creer: masse }, attributs: attributs, capacites: capacites, entrees: entrees,
    etats: { arbre: etatsArbre }, vues: { modele: modeleVue, lier: lierVue, pile: pileEcrans },
    auto: { suite: suiteTests, verifier: verifier, simuler: simuler }, matiere: { graphe: grapheMatiere, operations: Object.keys(OPS) }, savoir: SAVOIR
  };
  global.KwFX_UNREAL = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* mémoire absente : rien à faire */ } }
})(typeof window !== 'undefined' ? window : globalThis);
