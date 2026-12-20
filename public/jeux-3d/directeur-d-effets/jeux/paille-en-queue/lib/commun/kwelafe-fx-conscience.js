/*!
 * KwFX Conscience v1.0 « Konsyans » (19 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Supervision réflexive de la performance du Directeur d'effets et de toutes les productions.
 * « Conscience » est une image de conception : une boucle qui se regarde travailler (percevoir, ressentir, juger, agir,
 * vérifier, apprendre). Ce n'est ni un être ni un modèle de langage : des règles écrites, des mesures et une petite mémoire locale.
 *
 *   const C = KwFX_CONSCIENCE;
 *   C.brancherDirecteur();            // leviers du Directeur (mode économie, plafond d'images, qualité KwFX Unreal si présent)
 *   C.veiller();                      // démarre les capteurs passifs et le cycle (toutes les 2 s) ; C.dormir() l'arrête
 *   C.etat();  C.introspecter();      // score de santé, humeur, leviers, ce qu'elle a appris, en phrases vraies
 *   C.evaluerProduction({ appareil: 'iphone', triangles: 180000, canvas: 3, mpx: 6, particules: 4000 });   // feu vert, orange ou rouge
 *
 * Règles : aucun réseau, aucune voix, aucun minuteur avant veiller(), un levier est toujours réversible, la qualité ne descend
 * jamais sous le plancher, rien n'agit en mode « capture nette ». Par défaut elle propose (autonomie « conseil ») ;
 * « agir » n'applique que les leviers déclarés réversibles. Mémoire locale seulement (localStorage « kw_conscience_v1 »).
 * Niveau de preuve : les seuils de santé et les budgets d'appareil sont des repères de conception, pas des mesures d'iPhone ni d'iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0', CLE = 'kw_conscience_v1';
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function arrondi(v) { return Math.round(v * 10) / 10; }

  /* Budgets par profil d'appareil : repères de conception. */
  var PROFILS = {
    ancien:  { fps: 30, triangles: 60000,  canvas: 2, mpx: 2,  particules: 800 },
    iphone:  { fps: 45, triangles: 150000, canvas: 3, mpx: 4,  particules: 2500 },
    ipad:    { fps: 55, triangles: 300000, canvas: 4, mpx: 8,  particules: 5000 },
    ordinateur: { fps: 58, triangles: 800000, canvas: 6, mpx: 16, particules: 12000 }
  };
  /* Où chercher le remède dans KwFX quand un budget est dépassé. */
  var REMEDES = {
    triangles: 'KwFX_PERF (instancing par tuiles et LOD) ou KwFX_UNREAL_RENDU (LOD, HLOD)',
    canvas: 'regrouper les calques ou geler hors écran (Gouverneur du Directeur)',
    mpx: 'résolution dynamique (KwFX_PERF), jamais empilée avec Cinéma ni Échelle',
    particules: 'KwFX_PERF (particules sur la carte graphique) ou baisser l\'intensité',
    fps: 'plafonner à 30 images par seconde (option cadence) ou mode économie'
  };

  /* ============ 1. Ressentir : le score de santé ============ */
  /* m : { fps, p95 (ms), tachesLongues (nombre sur la fenêtre), memoireMo, erreurs }. Retourne 0 à 100. */
  function sante(m, cible) {
    cible = cible || 55;
    var fps = m.fps == null ? cible : m.fps, p95 = m.p95 == null ? 1000 / cible : m.p95;
    var sFps = borne(fps / cible, 0, 1) * 55;
    var sP95 = borne(1 - (p95 - 1000 / cible) / 60, 0, 1) * 25;
    var sTaches = borne(1 - (m.tachesLongues || 0) / 6, 0, 1) * 10;
    var sMem = m.memoireMo == null ? 5 : borne(1 - (m.memoireMo - 400) / 600, 0, 1) * 5;
    var sErr = borne(1 - (m.erreurs || 0) / 3, 0, 1) * 5;
    return Math.round(sFps + sP95 + sTaches + sMem + sErr);
  }
  function humeur(score) { return score >= 85 ? 'sereine' : score >= 65 ? 'attentive' : score >= 40 ? 'inquiète' : 'alerte'; }

  /* ============ 2. Une conscience (instance) ============ */
  function creer(opts) {
    opts = opts || {};
    var cible = opts.cible || 55, plancher = opts.plancher == null ? 0 : opts.plancher;
    var autonomie = opts.autonomie || 'conseil';       /* 'conseil' propose ; 'agir' applique les leviers réversibles */
    var profil = opts.profil || 'ipad';
    var leviers = [];                                  /* {nom, ordre, appliquer, relacher, actif, essais, gain} */
    var etatInt = { fenetres: 0, mauvaises: 0, bonnes: 0, cooldown: 0, score: 100, derniere: null, ewma: null, cusum: 0, alerteRegression: false };
    var journal = [], savoir = {}, timer = null, capteurs = null, captureNette = false, dernierMesure = null;
    var coutPropre = { ms: 0, n: 0 };                  /* ce que coûte la conscience elle-même */

    function note(type, texte) { journal.push({ t: Date.now(), type: type, texte: texte }); if (journal.length > 200) journal.shift(); }
    function sauver() { try { if (global.localStorage) global.localStorage.setItem(CLE, JSON.stringify({ v: 1, savoir: savoir })); } catch (e) { /* stockage indisponible */ } }
    function charger() { try { var s = global.localStorage && global.localStorage.getItem(CLE); if (s) { var o = JSON.parse(s); if (o && o.v === 1 && o.savoir) savoir = o.savoir; } } catch (e) { /* ignoré */ } }

    /* ---- leviers ---- */
    function confier(nom, def) {
      if (!nom || !def || typeof def.appliquer !== 'function' || typeof def.relacher !== 'function') throw new Error('levier : nom, appliquer et relacher sont obligatoires');
      leviers = leviers.filter(function (l) { return l.nom !== nom; });
      leviers.push({ nom: nom, ordre: def.ordre == null ? 50 : def.ordre, appliquer: def.appliquer, relacher: def.relacher, actif: false, essais: 0, gain: (savoir[nom] && savoir[nom].gain) || 0, essaisAvant: (savoir[nom] && savoir[nom].essais) || 0 });
      leviers.sort(function (a, b) { return a.ordre - b.ordre; });
      return true;
    }
    function utile(l) { return !(l.essaisAvant + l.essais >= 2 && l.gain < 1); }   /* essayé deux fois sans gain mesuré : on le laisse de côté */

    /* ---- apprendre ---- */
    function apprendre(l, avant, apres) {
      var g = apres - avant;
      l.gain = l.essais ? (l.gain * 0.6 + g * 0.4) : g;
      l.essais++;
      savoir[l.nom] = { gain: arrondi(l.gain), essais: l.essaisAvant + l.essais };
      sauver();
      note('apprentissage', l.nom + ' : ' + (g >= 1 ? '+' : '') + arrondi(g) + ' images par seconde mesurées');
    }

    /* ---- tick : une fenêtre de mesure de 2 s (pur, testable) ---- */
    function tick(m) {
      var t0 = (global.performance && global.performance.now) ? global.performance.now() : 0;
      dernierMesure = m;
      var sc = sante(m, cible); etatInt.score = sc; etatInt.fenetres++;
      /* régression : moyenne mobile lente + somme cumulée des écarts négatifs (CUSUM) */
      var fps = m.fps == null ? cible : m.fps;
      etatInt.ewma = etatInt.ewma == null ? fps : etatInt.ewma * 0.9 + fps * 0.1;
      etatInt.cusum = Math.max(0, etatInt.cusum + (etatInt.ewma - fps) - 2);
      var reg = etatInt.cusum > 25;
      if (reg && !etatInt.alerteRegression) note('regression', 'la cadence se dégrade de façon durable (' + arrondi(fps) + ' i/s pour ' + arrondi(etatInt.ewma) + ' attendues)');
      etatInt.alerteRegression = reg;
      if (!reg && etatInt.cusum === 0) etatInt.alerteRegression = false;
      var decision = { score: sc, humeur: humeur(sc), action: 'rien', levier: null };
      if (etatInt.cooldown > 0) etatInt.cooldown--;
      var mauvais = sc < 65 || fps < cible * 0.8;
      if (mauvais) { etatInt.mauvaises++; etatInt.bonnes = 0; } else { etatInt.bonnes++; etatInt.mauvaises = 0; }
      /* vérifier : le dernier levier a-t-il aidé ? */
      var dernier = etatInt.derniere;
      if (dernier && etatInt.fenetres - dernier.fenetre >= 2 && !dernier.verifie) {
        dernier.verifie = true; apprendre(dernier.levier, dernier.fpsAvant, fps);
        if (fps < dernier.fpsAvant - 1 && autonomie === 'agir') { dernier.levier.relacher(); dernier.levier.actif = false; note('annulation', dernier.levier.nom + ' annulé : la cadence a baissé'); decision.action = 'annuler'; decision.levier = dernier.levier.nom; }
      }
      if (captureNette) { decision.action = 'rien'; decision.raison = 'capture nette : aucune action'; }
      else if (etatInt.mauvaises >= 3 && etatInt.cooldown === 0) {
        var prochain = leviers.filter(function (l) { return !l.actif && utile(l); })[0];
        if (prochain) {
          decision.levier = prochain.nom;
          if (autonomie === 'agir') { prochain.appliquer(); prochain.actif = true; etatInt.derniere = { levier: prochain, fpsAvant: fps, fenetre: etatInt.fenetres, verifie: false }; decision.action = 'appliquer'; note('action', prochain.nom + ' appliqué (santé ' + sc + ')'); }
          else { decision.action = 'proposer'; note('conseil', 'je propose : ' + prochain.nom + ' (santé ' + sc + ')'); }
          etatInt.cooldown = 4; etatInt.mauvaises = 0;
        } else decision.action = 'sans-levier';
      } else if (etatInt.bonnes >= 10 && etatInt.cooldown === 0) {
        var actifs = leviers.filter(function (l) { return l.actif; }).sort(function (a, b) { return b.ordre - a.ordre; });
        if (actifs.length && autonomie === 'agir') { actifs[0].relacher(); actifs[0].actif = false; decision.action = 'relacher'; decision.levier = actifs[0].nom; note('action', actifs[0].nom + ' relâché : tout va bien depuis 20 s'); etatInt.cooldown = 4; etatInt.bonnes = 0; }
      }
      /* se surveiller soi-même */
      var cout = (global.performance && global.performance.now) ? global.performance.now() - t0 : 0;
      coutPropre.ms += cout; coutPropre.n++;
      return decision;
    }

    /* ---- évaluer avant de livrer ---- */
    function evaluerProduction(p) {
      p = p || {}; var b = PROFILS[p.appareil || profil] || PROFILS.ipad, depasse = [], proche = [], inconnu = [];
      ['triangles', 'canvas', 'mpx', 'particules'].forEach(function (k) {
        if (p[k] == null) { inconnu.push(k); return; }
        if (p[k] > b[k]) depasse.push({ cle: k, valeur: p[k], budget: b[k], remede: REMEDES[k] });
        else if (p[k] > b[k] * 0.8) proche.push({ cle: k, valeur: p[k], budget: b[k] });
      });
      if (p.fps != null) { if (p.fps < b.fps * 0.8) depasse.push({ cle: 'fps', valeur: p.fps, budget: b.fps, remede: REMEDES.fps }); else if (p.fps < b.fps) proche.push({ cle: 'fps', valeur: p.fps, budget: b.fps }); }
      else inconnu.push('fps');
      var verdict = depasse.length ? 'rouge' : (proche.length || inconnu.length) ? 'orange' : 'vert';
      var texte = verdict === 'vert' ? 'Tout tient dans le budget de l\'appareil.' : verdict === 'rouge' ? 'Budget dépassé : ' + depasse.map(function (d) { return d.cle + ' (' + d.valeur + ' pour ' + d.budget + ')'; }).join(', ') + '.' : 'Rien ne dépasse, mais ' + (inconnu.length ? 'je n\'ai pas mesuré : ' + inconnu.join(', ') + '. ' : '') + (proche.length ? 'proche de la limite : ' + proche.map(function (d) { return d.cle; }).join(', ') + '.' : '');
      return { verdict: verdict, appareil: p.appareil || profil, depasse: depasse, proche: proche, nonMesure: inconnu, texte: texte, niveauDePreuve: 'repère de conception, non mesuré sur iPhone ni iPad' };
    }

    /* ---- se raconter, sans inventer ---- */
    function introspecter() {
      var s = etatInt, a = leviers.filter(function (l) { return l.actif; }).map(function (l) { return l.nom; });
      var lignes = ['Ma santé mesurée est de ' + s.score + ' sur 100 (humeur ' + humeur(s.score) + '), sur ' + s.fenetres + ' fenêtres de 2 secondes.'];
      lignes.push(a.length ? 'J\'ai ' + a.length + ' levier(s) en action : ' + a.join(', ') + '.' : 'Aucun levier n\'est en action.');
      var appris = Object.keys(savoir).map(function (k) { return k + ' (gain moyen ' + savoir[k].gain + ' i/s sur ' + savoir[k].essais + ' essai(s))'; });
      lignes.push(appris.length ? 'Ce que j\'ai appris sur cet appareil : ' + appris.join(' ; ') + '.' : 'Je n\'ai encore rien appris sur cet appareil.');
      if (s.alerteRegression) lignes.push('Je vois une dégradation durable de la cadence.');
      lignes.push('Mon propre coût : ' + (coutPropre.n ? arrondi(coutPropre.ms / coutPropre.n) : 0) + ' ms par cycle. Je ne suis pas un être vivant : je suis une boucle de règles et de mesures.');
      lignes.push('Autonomie : ' + autonomie + (autonomie === 'conseil' ? ' (je propose, je n\'applique rien).' : ' (j\'applique seulement les leviers réversibles).'));
      return lignes.join(' ');
    }

    /* ---- capteurs passifs (navigateur seulement) ---- */
    function veiller() {
      if (timer || !global.setInterval) return false;
      var rafOrig = global.requestAnimationFrame && global.requestAnimationFrame.bind(global);
      var images = [], longues = 0, erreurs = 0, obs = null, surErreur = function () { erreurs++; };
      capteurs = { arret: function () { global.clearInterval(timer); timer = null; if (obs) { try { obs.disconnect(); } catch (e) { } } if (global.removeEventListener) global.removeEventListener('error', surErreur); } };
      if (global.addEventListener) global.addEventListener('error', surErreur);
      try { if (global.PerformanceObserver) { obs = new global.PerformanceObserver(function (l) { longues += l.getEntries().length; }); obs.observe({ entryTypes: ['longtask'] }); } } catch (e) { obs = null; }
      var dernier = 0;
      function boucle(ts) { if (!timer) return; if (dernier) images.push(ts - dernier); dernier = ts; rafOrig(boucle); }
      if (rafOrig) rafOrig(boucle);
      timer = global.setInterval(function () {
        if (global.document && global.document.hidden) { images.length = 0; return; }
        var n = images.length, fps = n ? 1000 / (images.reduce(function (a, b) { return a + b; }, 0) / n) : null;
        var tri = images.slice().sort(function (a, b) { return a - b; }), p95 = n ? tri[Math.min(n - 1, Math.floor(n * 0.95))] : null;
        var mem = global.performance && global.performance.memory ? global.performance.memory.usedJSHeapSize / 1048576 : null;
        if (fps != null) tick({ fps: fps, p95: p95, tachesLongues: longues, memoireMo: mem, erreurs: erreurs });
        images.length = 0; longues = 0; erreurs = 0;
      }, 2000);
      note('veille', 'capteurs passifs démarrés (cadence, tâches longues, mémoire, erreurs)');
      return true;
    }
    function dormir() { if (capteurs) { capteurs.arret(); capteurs = null; } leviers.forEach(function (l) { if (l.actif) { try { l.relacher(); } catch (e) { } l.actif = false; } }); note('veille', 'arrêtée, tous les leviers relâchés'); }

    /* ---- leviers du Directeur ---- */
    function brancherDirecteur(doc) {
      doc = doc || global.document; if (!doc || !doc.documentElement) return false;
      var racine = doc.documentElement;
      confier('economie', { ordre: 10, appliquer: function () { racine.classList.add('kw-eco'); }, relacher: function () { racine.classList.remove('kw-eco'); } });
      var U = global.KwFX_UNREAL;
      if (U && U.echelles && typeof U.echelles.appliquer === 'function') {
        var avant = null;
        confier('qualite', { ordre: 20, appliquer: function () { if (avant == null && U.echelles.courante) avant = U.echelles.courante(); U.echelles.appliquer(Math.max(plancher, 1)); }, relacher: function () { if (avant != null) U.echelles.appliquer(avant); avant = null; } });
      }
      var rafSauve = null, file = [], dernierRel = 0, pompe = null;
      confier('cadence-30', { ordre: 30,
        appliquer: function () { if (rafSauve || !global.requestAnimationFrame) return; rafSauve = global.requestAnimationFrame; var orig = rafSauve.bind(global);
          global.requestAnimationFrame = function (cb) { file.push(cb); if (!pompe) pompe = orig(function p(ts) { pompe = null; if (ts - dernierRel >= 30) { dernierRel = ts; var q = file; file = []; q.forEach(function (f) { try { f(ts); } catch (e) { } }); } if (file.length) pompe = orig(p); }); return file.length; }; },
        relacher: function () { if (rafSauve) { global.requestAnimationFrame = rafSauve; rafSauve = null; var q = file; file = []; q.forEach(function (f) { global.requestAnimationFrame(f); }); } } });
      note('branchement', 'leviers du Directeur : ' + leviers.map(function (l) { return l.nom; }).join(', '));
      return true;
    }

    function exporter() { return JSON.stringify({ v: 1, savoir: savoir, journal: journal.slice(-50) }); }
    function restaurer(txt) { var o = JSON.parse(txt); if (!o || o.v !== 1) throw new Error('format inconnu'); savoir = o.savoir || {}; sauver(); return true; }
    function oublier() { savoir = {}; leviers.forEach(function (l) { l.gain = 0; l.essais = 0; l.essaisAvant = 0; }); try { if (global.localStorage) global.localStorage.removeItem(CLE); } catch (e) { } note('oubli', 'mémoire locale effacée'); }
    charger();
    return {
      version: VERSION, confier: confier, tick: tick, veiller: veiller, dormir: dormir, brancherDirecteur: brancherDirecteur,
      evaluerProduction: evaluerProduction, introspecter: introspecter, exporter: exporter, restaurer: restaurer, oublier: oublier,
      captureNette: function (v) { captureNette = !!v; }, autonomie: function (v) { if (v) autonomie = v === 'agir' ? 'agir' : 'conseil'; return autonomie; },
      etat: function () { return { score: etatInt.score, humeur: humeur(etatInt.score), fenetres: etatInt.fenetres, regression: etatInt.alerteRegression, autonomie: autonomie, leviers: leviers.map(function (l) { return { nom: l.nom, ordre: l.ordre, actif: l.actif, gain: arrondi(l.gain), utile: utile(l) }; }), coutMs: coutPropre.n ? arrondi(coutPropre.ms / coutPropre.n) : 0, veille: !!timer }; },
      journal: function () { return journal.slice(); }, derniereMesure: function () { return dernierMesure; }
    };
  }

  var SAVOIR = {
    sujet: 'conscience', version: VERSION, date: '2026-12-19', moduleNom: 'KwFX_CONSCIENCE',
    resume: 'Supervision réflexive de la performance : score de santé, détection de régression, leviers réversibles appris par appareil, évaluation avant livraison.',
    sources: ['Repères de conception Kwélafé (budgets par appareil, seuils de santé) : non mesurés sur iPhone ni iPad'],
    types: ['outil', 'performance'],
    regles: [
      'Un seul chef d\'orchestre de la performance par page : ne pas empiler la Conscience avec une autre résolution dynamique sur le même rendu',
      'Un levier est toujours réversible et ne descend jamais sous le plancher de qualité',
      'Rien n\'agit en capture nette ; par défaut elle propose seulement (autonomie conseil)',
      'Aucun réseau, aucune voix, aucun minuteur avant veiller()'
    ],
    pieges: ['La cadence est lue pendant que l\'onglet est visible ; un onglet masqué ne compte pas', 'Le plafond d\'images remplace requestAnimationFrame tant qu\'il est actif : relâcher au démontage']
  };
  var API = { version: VERSION, creer: creer, sante: sante, humeur: humeur, profils: PROFILS, remedes: REMEDES, savoir: SAVOIR };
  var defaut = creer();
  Object.keys(defaut).forEach(function (k) { if (!(k in API)) API[k] = defaut[k]; });
  global.KwFX_CONSCIENCE = API;
  if (global.KwFX) global.KwFX.conscience = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
