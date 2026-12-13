/*!
 * KwFX Survie  v1.0 « Naufragé » : les mécaniques d'un jeu de survie, prêtes à brancher dans n'importe quel jeu Kwélafé
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Marcher sur l'île » (6 décembre 2026). Aucune dépendance : de la logique pure (recettes, outils qui s'usent,
 * torche, pêche, chaleur et ombre, cyclone, stockage). Le jeu garde son propre affichage ; il appelle ce module pour décider.
 * Règle Kwélafé : aucun achat caché, aucun minuteur qui culpabilise ; on peut toujours s'arrêter, rien ne se perd en quittant.
 *
 *   KwFX_SURVIE.RECETTES                            // corde, hache, lance, panier, torche, hutte…
 *   KwFX_SURVIE.peutFabriquer(inv, 'hache', ctx)     // { ok, manque: ['pierre'] }
 *   KwFX_SURVIE.fabriquer(etat, 'hache')             // paie, ajoute l'outil ; etat = { inv, outils }
 *   KwFX_SURVIE.utiliser(etat, 'hache')              // une utilisation : { ok, casse }
 *   KwFX_SURVIE.capacite(etat)                       // 30, ou 45 avec un panier
 *   KwFX_SURVIE.peche({ lance, nuit, pluie, stock }, r)   // { prise, chance }
 *   KwFX_SURVIE.chaleur({ alt, heure, ombre, pluie }) // { soif: multiplicateur, froid: bool, coup: bool }
 *   KwFX_SURVIE.cyclone(jour, graine)                // null ou { debut (heure du jour), alerte, duree } : déterministe
 *   KwFX_SURVIE.phaseCyclone(c, minutes)             // 'aucun' | 'alerte' | 'cyclone' | 'fini'
 *   KwFX_SURVIE.stocker(etat, mode)                  // 'deposer' | 'reprendre' (hors outils)
 *   KwFX_SURVIE.savoir                               // tout ce que KwFX sait de la survie (aussi dans KwFX.iakwfx.savoirs)
 */
(function (global) {
  'use strict';

  var NOMS = { bois: 'Bois', feuille: 'Feuilles de latanier', chou: 'Chou de palmiste', viande: 'Viande crue', cuit: 'Viande cuite', graine: 'Graines',
    pierre: 'Pierre', corde: 'Corde', torche: 'Torche', poisson: 'Poisson cru', poissonCuit: 'Poisson cuit' };

  // coute : matières ; besoin : lieu ou état requis ; outil : usures avant de casser
  var RECETTES = {
    corde:   { nom: 'Corde de latanier', coute: { feuille: 2 }, donne: { corde: 1 }, texte: 'Les feuilles de latanier se tressent en corde.' },
    hache:   { nom: 'Hache de pierre', coute: { bois: 2, pierre: 1, corde: 1 }, outil: 'hache', usures: 25, texte: 'Une pierre attachée à un manche : elle abat les arbres.' },
    lance:   { nom: 'Lance', coute: { bois: 2, pierre: 1, corde: 1 }, outil: 'lance', usures: 14, texte: 'Pour pêcher et attraper de plus loin.' },
    panier:  { nom: 'Panier tressé', coute: { feuille: 4, corde: 1 }, outil: 'panier', usures: 0, texte: 'Porte 15 objets de plus.' },
    torche:  { nom: 'Torche', coute: { bois: 1, feuille: 1 }, donne: { torche: 1 }, texte: 'Un bâton enveloppé de feuilles ; on l\'allume au feu.' },
    hutte:   { nom: 'Hutte solide', coute: { bois: 8, feuille: 8 }, besoin: 'abri', texte: 'Plus solide qu\'un simple abri : elle résiste au cyclone.' }
  };

  var CAPACITE = 30, CAPACITE_PANIER = 45;

  function manque(inv, cout) { var m = [], k; for (k in cout) if ((inv[k] || 0) < cout[k]) m.push(k); return m; }
  function peutFabriquer(inv, id, ctx) {
    var r = RECETTES[id]; if (!r) return { ok: false, manque: [], raison: 'recette inconnue' };
    ctx = ctx || {};
    var m = manque(inv, r.coute);
    if (r.outil && ctx.outils && ctx.outils[r.outil] != null && (ctx.outils[r.outil] > 0 || r.outil === 'panier') && r.outil === 'panier' && ctx.outils.panier) return { ok: false, manque: [], raison: 'déjà fabriqué' };
    if (r.besoin === 'abri' && !ctx.abri) return { ok: false, manque: m, raison: 'il faut d\'abord un abri' };
    if (r.besoin === 'abri' && ctx.abriNiveau >= 2) return { ok: false, manque: m, raison: 'déjà une hutte' };
    return { ok: m.length === 0, manque: m };
  }
  function fabriquer(etat, id, ctx) {
    var p = peutFabriquer(etat.inv, id, { outils: etat.outils, abri: ctx && ctx.abri, abriNiveau: ctx && ctx.abriNiveau }), r = RECETTES[id];
    if (!p.ok) return p;
    for (var k in r.coute) etat.inv[k] -= r.coute[k];
    if (r.donne) for (var d in r.donne) etat.inv[d] = (etat.inv[d] || 0) + r.donne[d];
    if (r.outil) { etat.outils = etat.outils || {}; etat.outils[r.outil] = r.outil === 'panier' ? 1 : r.usures; }
    return { ok: true };
  }
  function utiliser(etat, outil) {
    var o = etat.outils || {}, u = RECETTES[outil] && RECETTES[outil].usures;
    if (!o[outil] || !u) return { ok: !!o[outil], casse: false };
    o[outil]--; var casse = o[outil] <= 0; if (casse) o[outil] = 0;
    return { ok: true, casse: casse, reste: o[outil] };
  }
  function capacite(etat) { return etat && etat.outils && etat.outils.panier ? CAPACITE_PANIER : CAPACITE; }

  /* la pêche à la lance : on prend le poisson, mais la mare s'appauvrit (stock) : pêcher trop vide la mare */
  function peche(o, r) {
    o = o || {}; if (!o.lance || (o.stock != null && o.stock <= 0)) return { prise: false, chance: 0, raison: o.lance ? 'plus de poisson ici' : 'il faut une lance' };
    var c = .55; if (o.nuit) c -= .15; if (o.pluie) c += .08; if (o.stock != null) c *= Math.min(1, .35 + o.stock / 8);
    c = Math.max(.05, Math.min(.85, c));
    return { prise: r < c, chance: c };
  }

  /* chaleur : le soleil de midi au bord de mer assèche ; l'ombre et la pluie aident ; l'altitude de nuit refroidit */
  function chaleur(o) {
    o = o || {}; var alt = o.alt || 0, h = o.heure == null ? 12 : o.heure, nuit = h >= 19 || h < 5;
    var fort = alt < 400 && h >= 11 && h < 16 && !o.pluie && !o.ombre;
    var froid = alt > 1900 || (alt > 1400 && nuit);
    if (o.temp != null) { fort = o.temp >= 29 && !o.pluie && !o.ombre; froid = o.temp <= 8; }   // température réelle (KwClimat) quand le jeu la fournit
    return { soif: fort ? 1.6 : (o.ombre || o.pluie ? .9 : 1), coup: fort, froid: froid };
  }

  /* cyclone : saison chaude, déterministe (même jour et même graine = même cyclone). Aucun avant le jour 3. */
  function hash(a, b) { var h = Math.imul((a | 0) + 374761393, 668265263) ^ Math.imul((b | 0) + 1274126177, 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function cyclone(jour, graine, o) {
    o = o || {}; var minJour = o.minJour == null ? 3 : o.minJour, p = o.proba == null ? .3 : o.proba;
    if (jour < minJour) return null;
    if (hash(jour, graine || 974) >= p) return null;
    return { jour: jour, debut: 9 + Math.floor(hash(jour, (graine || 974) + 7) * 6), alerte: 3, duree: 7, debutMin: (jour - 1) * 1440 + (9 + Math.floor(hash(jour, (graine || 974) + 7) * 6)) * 60 };
  }
  // minutes : temps du jeu en minutes depuis le début (jour 1 à 0 h = 0)
  function phaseCyclone(c, minutes) {
    if (!c) return 'aucun';
    var a = c.debutMin - c.alerte * 60, f = c.debutMin + c.duree * 60;
    return minutes < a ? 'aucun' : minutes < c.debutMin ? 'alerte' : minutes < f ? 'cyclone' : 'fini';
  }
  // ce que fait un cyclone au joueur, par heure de jeu : à découvert, sous un simple abri (peut s'effondrer), sous une hutte
  function degatsCyclone(abri) { return abri >= 2 ? { vieParHeure: 0, effondre: 0 } : abri === 1 ? { vieParHeure: 2, effondre: .6 } : { vieParHeure: 7, effondre: 0 }; }

  function stocker(etat, mode) {
    etat.stock = etat.stock || {}; var k, cap = capacite(etat);
    for (k in NOMS) {
      if (mode === 'deposer') { etat.stock[k] = (etat.stock[k] || 0) + (etat.inv[k] || 0); etat.inv[k] = 0; }
      else { var n = Math.min(etat.stock[k] || 0, Math.max(0, cap - (etat.inv[k] || 0))); etat.inv[k] = (etat.inv[k] || 0) + n; etat.stock[k] = (etat.stock[k] || 0) - n; }
    }
    return etat;
  }

  var SAVOIR = {
    sujet: 'survie', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-survie.js',
    resume: 'Mécaniques de survie réutilisables : fabriquer des outils qui s\'usent, torche, abri puis hutte, stockage, pêche qui épuise la mare, chaleur et ombre, cyclone prévisible.',
    sources: [
      { titre: 'Survival game (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Survival_game', apport: 'boucle de base : besoins, récolte, fabrication, abri' },
      { titre: 'Risque cyclonique à La Réunion (habiter-la-reunion.re)', url: 'https://habiter-la-reunion.re/wp-content/uploads/2019/11/Risque-cyclonique-La-Réunion.pdf', apport: 'cinq niveaux d\'alerte (pré-alerte jaune, orange, rouge, violette, phase de sauvegarde) ; naissance des cyclones de novembre à avril, pic en janvier et février' },
      { titre: 'Météo-France, vigilance La Réunion : conseils par niveau d\'alerte', url: 'https://vigilance.meteofrance.fr/fr/la-reunion/conseils-en-cas-de-vigilance-orange', apport: 'chaque alerte dit quoi faire : s\'informer, se préparer, se confiner' },
      { titre: 'Mémoire de cyclone, travaux d\'élèves (collège des Trois-Mares)', url: 'https://etab.ac-reunion.fr/clg-trois-mares/wp-content/uploads/sites/149/2025/02/Travaux-eleve-Memoire-De-Cyclone-508-dijoux-t.pdf', apport: 'alerte orange : se préparer, 24 h avant l\'arrivée ; faire des réserves, se sécuriser' }
    ],
    types: Object.keys(RECETTES).map(function (k) { return { id: k, nom: RECETTES[k].nom, ou: 'atelier', altitude: '-', regle: JSON.stringify(RECETTES[k].coute) }; }),
    regles: [
      'Chaque besoin (soif, faim, énergie, vie) doit descendre assez lentement pour qu\'on puisse jouer, et remonter par une action claire.',
      'Chaque matière sert à plusieurs choses (la feuille de latanier : abri, corde, panier, torche) : on cherche, on choisit, on fabrique.',
      'Les outils s\'usent (hache 25 coups, lance 14) : ça donne du sens à la récolte sans jamais bloquer ; on peut toujours refaire une hache.',
      'Un danger se prévoit : le cyclone a une alerte (3 h de jeu : jaune, orange, rouge, comme à La Réunion) avant d\'arriver, et une hutte l\'arrête. Jamais de piège sans avertissement.',
      'La pêche épuise la mare : le monde se souvient de ce que le joueur prélève (équilibre de l\'île).',
      'Aucun minuteur qui culpabilise, aucun achat caché : la survie est un jeu d\'observation, pas de pression.'
    ],
    pieges: [
      'Trop de matières : pierre, corde, torche… chaque ajout doit avoir une action visible à l\'écran, sinon on le supprime.',
      'Un cyclone brutal sans alerte dégoûte : toujours alerte, abri possible, perte limitée.',
      'Équilibre non testé sur de vrais joueurs : les durées (hache 25, torche 2 h, cyclone 7 h) sont des réglages de départ.'
    ]
  };
  var API = { version: '1.0', NOMS: NOMS, RECETTES: RECETTES, CAPACITE: CAPACITE, peutFabriquer: peutFabriquer, fabriquer: fabriquer, utiliser: utiliser, capacite: capacite,
    peche: peche, chaleur: chaleur, cyclone: cyclone, phaseCyclone: phaseCyclone, degatsCyclone: degatsCyclone, stocker: stocker, savoir: SAVOIR };
  global.KwFX_SURVIE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
