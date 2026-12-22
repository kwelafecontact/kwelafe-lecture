/*!
 * iakwfx « Règles du cœur » v1.0 : drapeau de La Réunion, satisfaction 100/100, toutes les compétences
 * Kwélafé Production · kwelafeproduction.com
 *
 * Trois règles permanentes de KwFX (7 décembre 2026), appliquées par iakwfx à CHAQUE jeu :
 *   1. DRAPEAU      : le drapeau de La Réunion est toujours dans le menu du jeu (module kwelafe-fx-drapeau.js, KwFX_DRAPEAU).
 *   2. SATISFACTION : un jeu n'est « prêt à sortir » qu'à 100/100. La note est la plus basse de quatre mesures : porte AAA, plaisir de jeu
 *                     du Maître de jeu, drapeau, compétences. Une seule mesure à 99 et la porte reste fermée.
 *   3. COMPÉTENCES  : iakwfx doit utiliser toutes les compétences de KwFX et d'iakwfx (Gardien, Maître de jeu, Maître d'œuvre, Mécaniques,
 *                     Références, Plaisir). Chacune est comptée « utilisée » seulement quand le jeu l'appelle vraiment.
 *
 * À charger APRÈS iakwfx.js et maitre.js :
 *   const s = await ia.maitre().satisfaction();   // { score, sur: 100, ok, parties, manques, message }
 *   const p = await ia.maitre().porte();          // la porte « prêt à sortir » exige désormais satisfaction 100/100
 *   ia.competences();                             // [{ id, nom, charge, utilise }]
 *   ia.drapeau();                                 // pose le drapeau si besoin et dit s'il est bien dans le menu
 *
 * Honnêteté : la note mesure des signes de plaisir (réponse, rythme, variété), pas le plaisir d'un vrai enfant ; elle ne remplace pas
 * un essai avec de vrais joueurs. Aucune récompense cachée n'est ajoutée pour atteindre 100.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX, IA = KwFX && KwFX.iakwfx;
  if (!IA || !IA.PROTO) { if (global.console) console.error('Règles du cœur : chargez kwelafe-fx.js puis kwelafe-fx-iakwfx.js avant ce fichier.'); return; }
  if (IA.regles) return;
  var P = IA.PROTO, VERSION = '1.0', SEUIL = 100;
  var M = IA.maitre && IA.maitre.etendre && IA.maitre.etendre.PROTO;   /* le Maître de jeu : c'est lui qui porte les Mécaniques */
  function essaye(f, d) { try { return f(); } catch (e) { return d; } }

  /* les compétences : « charge » = le module est là ; « utilise » = le jeu s'en est servi pour de vrai */
  var COMPETENCES = [
    { id: 'gardien', nom: 'Gardien AAA (audit des boutons, des effets, du letchi)', charge: function () { return !!IA.porte; } },
    { id: 'maitre', nom: 'Maître de jeu (plaisir de jeu, remèdes)', charge: function () { return !!IA.maitre; } },
    { id: 'oeuvre', nom: 'Maître d\'œuvre (de la conception à la livraison)', charge: function () { return !!IA.oeuvre; } },
    { id: 'mecaniques', nom: 'Mécaniques (analyse et ajouts inspirés de jeux existants)', charge: function () { return !!(M && typeof M.mecaniques === 'function'); } },
    { id: 'references', nom: 'Références (images du net, copie fidèle si la licence le permet)', charge: function () { return !!IA.references; } },
    { id: 'plaisir', nom: 'KwFX Plaisir (écho, petites victoires, décor vivant)', charge: function () { return !!global.KwFX_PLAISIR; } },
    /* ajoutées le 7 déc. 2026 : les modules du socle de kwelafe-fx-coeur.js ; « utilisée » = au moins un appel réel (compté par le Cœur) */
    { id: 'perf', nom: 'KwFX Perf (bruit, boids, instancing, résolution dynamique)', module: 'KwFX_PERF', charge: function () { return !!global.KwFX_PERF; } },
    { id: 'textures', nom: 'KwFX Textures (matières de La Réunion, hex-tiling, atlas)', module: 'KwFX_TEXTURES', charge: function () { return !!global.KwFX_TEXTURES; } },
    { id: 'boucles', nom: 'KwFX Boucles (boucle de jeu, défis sans pression, indices)', module: 'KwFX_BOUCLES', charge: function () { return !!global.KwFX_BOUCLES; } },
    { id: 'savoirfaire', nom: 'KwFX Compétences (les 100 savoirfaire)', module: 'KwFX_COMPETENCES', charge: function () { return !!global.KwFX_COMPETENCES; } },
    /* 10 déc. 2026 : charte « Gardiens de l'île ». Comptée seulement quand le jeu a déclaré sa fiche (jeu reconstruit) : un jeu pas encore repris n'est pas pénalisé.
       Utilisée = fiche complète (6 piliers) ET au moins un vrai geste de protection fait par le joueur. */
    { id: 'gardiens', nom: 'KwFX Gardiens de l\'île (préserver, valoriser, transmettre)', module: 'KwFX_GARDIENS', optIn: true,
      charge: function () { return !!global.KwFX_GARDIENS; },
      actif: function () { var G = global.KwFX_GARDIENS; return !!(G && G.fiche && G.fiche()); },
      verifie: function () { var G = global.KwFX_GARDIENS; return !!(G && G.fiche() && G.evaluer(G.fiche()).ok && G.bilan().total > 0); } },
    /* 12 déc. 2026 : KwFX WebGPU. Comptée seulement pour un jeu qui a demandé son rendu ou sa mer au module (un jeu 2D sans three.js n'est pas pénalisé).
       Utilisée = le module a bel et bien choisi le rendu (WebGPU ou repli WebGL2 : les deux sont bons). Ne dit rien de la vitesse réelle sur iPhone/iPad. */
    { id: 'webgpu', nom: 'KwFX WebGPU (rendu WebGPU avec repli WebGL2, mer à particules)', module: 'KwFX_WEBGPU', optIn: true,
      charge: function () { return !!global.KwFX_WEBGPU; },
      actif: function () { var W = global.KwFX_WEBGPU; return !!(W && W.etat && W.etat().choix > 0); },
      verifie: function () { var W = global.KwFX_WEBGPU; if (!W || !W.etat) return false; var e = W.etat(); return e.choix > 0 && (e.mode !== null || !e.disponible || !e.voulu); } }
    ,
    /* 12 déc. 2026 : Profésèr Péi, le professeur de La Réunion. Comptée seulement quand la page a chargé le module (outil de création : un jeu qui ne le charge pas n'est pas pénalisé).
       Utilisée = au moins une consultation de conseiller, relire ou verifierJeu. */
    { id: 'professeur', nom: 'KwFX Professeur (Profésèr Péi : faits sourcés, pièges, relecture, fiche de jeu)', module: 'KwFX_PROFESSEUR', optIn: true,
      charge: function () { return !!global.KwFX_PROFESSEUR; },
      actif: function () { return !!global.KwFX_PROFESSEUR; },
      verifie: function () { var P = global.KwFX_PROFESSEUR; return !!(P && P.utilise && P.utilise()); } },
    /* 15 déc. 2026 : l'Agent KwFX. Comptée seulement quand le jeu lui a confié un levier (KwFX_AGENT.confier) : un jeu qui ne s'en sert pas n'est pas pénalisé.
       Utilisée = l'agent a observé la page au moins une fois (mission, observer ou cycle). Ne dit rien de la qualité de ses décisions. */
    { id: 'agent', nom: 'KwFX Agent (comprendre, planifier, observer, décider, agir, vérifier, retenir)', module: 'KwFX_AGENT', optIn: true,
      charge: function () { return !!global.KwFX_AGENT; },
      actif: function () { var A = global.KwFX_AGENT; return !!(A && A.etat && A.etat().leviers.length); },
      verifie: function () { var A = global.KwFX_AGENT; return !!(A && A.utilise && A.utilise()); } }
  ];
  /* compte les appels réels d'un module du socle, même chargé sans kwelafe-fx-coeur.js */
  function moduleUtilise(c) {
    var A = c.module && global[c.module];
    if (!A) return false;
    if (!A.__kwcoeur && global.KwFX_COEUR) essaye(function () { global.KwFX_COEUR.compter(c.id === 'savoirfaire' ? 'competences' : c.id); });
    return (A._appels || 0) > 0;
  }
  function marque(ia, id) { if (!ia._regles) ia._regles = { utilise: {} }; ia._regles.utilise[id] = true; }
  function utilise(ia, id) {
    if (ia._regles && ia._regles.utilise[id]) return true;
    if (id === 'maitre') return !!ia._maitre;
    if (id === 'oeuvre') return !!ia._oeuvre;
    if (id === 'plaisir') return !!(global.KwFX_PLAISIR && global.KwFX_PLAISIR._appels > 0);
    for (var i = 0; i < COMPETENCES.length; i++) if (COMPETENCES[i].id === id && COMPETENCES[i].verifie) return !!essaye(COMPETENCES[i].verifie, false);
    for (var j = 0; j < COMPETENCES.length; j++) if (COMPETENCES[j].id === id && COMPETENCES[j].module) return moduleUtilise(COMPETENCES[j]);
    return false;
  }

  P.competences = function () {
    var ia = this;
    return COMPETENCES.filter(function (c) { return !c.optIn || !!essaye(c.actif, false); }).map(function (c) { var ch = !!essaye(c.charge, false); return { id: c.id, nom: c.nom, charge: ch, utilise: ch && utilise(ia, c.id) }; });
  };
  /* le jeu (ou un module) déclare qu'il s'est servi d'une compétence */
  P.utiliser = function (id) { marque(this, id); return this; };

  /* le drapeau : posé si besoin, puis vérifié dans le vrai menu */
  P.drapeau = function () {
    var D = global.KwFX_DRAPEAU;
    if (!D) return { ok: false, menus: 0, avec: 0, sans: [], message: 'Module kwelafe-fx-drapeau.js absent : le drapeau de La Réunion n\'est pas dans le menu.' };
    essaye(function () { D.placer(); });
    var v = D.verifier();
    v.message = v.ok ? 'Drapeau de La Réunion présent dans le menu (' + v.avec + ' menu' + (v.avec > 1 ? 's' : '') + ').' : v.menus === 0 ? 'Aucun menu reconnu à l\'écran : ajouter data-kw-menu sur l\'écran de menu du jeu.' : 'Drapeau absent de : ' + v.sans.join(', ') + '.';
    return v;
  };

  /* instruments : chaque appel réel d'une compétence la compte comme utilisée */
  ['mecaniques', '_mecaniqueSuivante', 'appliquer'].forEach(function (n) {
    var f = M && M[n]; if (typeof f !== 'function' || f.__kwr) return;
    var g = function () { var ia = this && this.ia; if (ia && (n !== 'appliquer' || /^(defi|serie|record|collection|etoiles|maitrise|partage)/.test(String(arguments[0] || '')))) marque(ia, 'mecaniques'); return f.apply(this, arguments); };
    g.__kwr = true; M[n] = g;
  });
  (function () { var f = P.rapport; if (typeof f === 'function' && !f.__kwr) { var g = function () { marque(this, 'gardien'); essaye(function () { global.KwFX_DRAPEAU && global.KwFX_DRAPEAU.placer(); }); return f.apply(this, arguments); }; g.__kwr = true; P.rapport = g; } })();
  if (IA.references && IA.references.creer && !IA.references.creer.__kwr) {
    var creerRefs = IA.references.creer;
    IA.references.creer = function () { var ia = global.kwiakwfx || (KwFX._derniere && KwFX._derniere._iakwfx); if (ia) marque(ia, 'references'); return creerRefs.apply(this, arguments); };
    IA.references.creer.__kwr = true;
  }
  var KP = global.KwFX_PLAISIR;
  if (KP && !KP._appels && KP._appels !== 0) {
    KP._appels = 0;
    ['echoToucher', 'celebrer', 'refletsMer', 'ombresNuages', 'papillons', 'pailleEnQueue'].forEach(function (n) { var f = KP[n]; if (typeof f === 'function') KP[n] = function () { KP._appels++; return f.apply(this, arguments); }; });
  }

  /* la satisfaction : la plus basse des quatre mesures, jamais une moyenne qui cacherait un manque */
  function noteCompetences(liste) {
    var ch = liste.filter(function (c) { return c.charge; }), nonCharges = liste.filter(function (c) { return !c.charge; });
    var ok = liste.filter(function (c) { return c.utilise; }).length;
    return { note: Math.round(100 * ok / liste.length), manques: liste.filter(function (c) { return !c.utilise; }).map(function (c) { return c.charge ? 'Compétence non utilisée : ' + c.nom : 'Compétence non chargée : ' + c.nom; }), chargees: ch.length, nonChargees: nonCharges.length };
  }
  function satisfaction(maitre, o) {
    var ia = maitre.ia;
    var d = ia.drapeau();
    return maitre._porteSansRegles(o).then(function (p) {
      var comp = noteCompetences(ia.competences());   /* après la porte AAA : l'audit du Gardien vient d'avoir lieu */
      var r = p.plaisir, aaa = p.aaa;
      var parties = {
        aaa: Math.min(100, aaa.total == null ? 0 : aaa.total), plaisir: Math.min(100, r.mesureInsuffisante ? 0 : r.plaisir),
        drapeau: d.ok ? 100 : 0, competences: comp.note
      };
      var score = Math.min(parties.aaa, parties.plaisir, parties.drapeau, parties.competences);
      var manques = [];
      if (!aaa.ok || parties.aaa < SEUIL) manques.push('Porte AAA à ' + parties.aaa + '/100' + (aaa.bloquants && aaa.bloquants.length ? ' : ' + aaa.bloquants.join(' · ') : ''));
      if (r.mesureInsuffisante) manques.push('Mesure du plaisir encore trop courte : jouer une minute.');
      else if (parties.plaisir < SEUIL) manques.push('Plaisir de jeu à ' + parties.plaisir + '/100' + (r.faiblesses && r.faiblesses[0] ? ' : ' + r.faiblesses[0].constat : ''));
      if (!d.ok) manques.push(d.message);
      comp.manques.forEach(function (m) { manques.push(m); });
      var ok = score >= SEUIL && manques.length === 0;
      return { ok: ok, score: ok ? 100 : Math.min(score, 99), sur: 100, parties: parties, manques: manques, drapeau: d, competences: ia.competences(), aaa: aaa, plaisir: r,
        message: ok ? 'Satisfaction 100/100 : le jeu peut sortir.' : 'Satisfaction ' + Math.min(score, 99) + '/100 : porte fermée. ' + manques[0] };
    });
  }

  /* branchement sur le Maître de jeu : la porte « prêt à sortir » exige maintenant 100/100 */
  if (M && !M._porteSansRegles) {
    M._porteSansRegles = function (o) { o = o || {}; o.seuil = Math.min(o.seuil || SEUIL, SEUIL); return M._porteOrigine.call(this, o); };
    M._porteOrigine = M.porte;
    M.satisfaction = function (o) { return satisfaction(this, o); };
    M.porte = function (o) {
      return satisfaction(this, o).then(function (s) { return { ok: s.ok, message: s.message, aaa: s.aaa, plaisir: s.plaisir, satisfaction: s }; });
    };
  }
  IA.regles = { version: VERSION, seuil: SEUIL, competences: COMPETENCES.map(function (c) { return { id: c.id, nom: c.nom }; }), satisfaction: function (ia, o) { return satisfaction(ia.maitre(), o); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = IA.regles;
})(typeof window !== 'undefined' ? window : this);
