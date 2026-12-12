/*!
 * iakwfx v3.1 « Gestion » : le Maître de jeu apprend les mécaniques des jeux de gestion de ville, de ferme et de village
 * Kwélafé Production · kwelafeproduction.com
 *
 * À charger APRÈS kwelafe-fx-iakwfx-mecaniques.js. Ce fichier ajoute une bibliothèque de 18 principes de gestion (économie, chaînes de production,
 * besoins des habitants, placement, routes, saisons, événements, commandes, progression, marché, améliorations, files d'attente, entretien,
 * automatisation, bien-être, partage), chacun avec ce qu'il apporte, un conseil de conception et un garde-fou Kwélafé.
 *
 *   const g = KwFX.iakwfx.gestion;
 *   g.savoir                                  // la bibliothèque (id, titre, vuChez, principe, conseil, garde-fou)
 *   g.analyser({ a: ['recoltes', 'commandes'], texte: '...' })   // ce que le jeu a déjà, ce qui lui manque, dans l'ordre utile
 *   g.conseiller({ a: [...] }, 3)             // les 3 prochains ajouts les plus rentables, en phrases douces
 *   g.apprendre({ id, titre, principe, conseil, a: ['mot-cle'] })  // enseigner un nouveau principe (gardé sur l'appareil)
 *   g.texte(ctx)                              // rapport lisible
 *
 * Règle Kwélafé : aucun achat caché, aucun minuteur qui culpabilise, aucune perte, aucune voix, rien qui change un score déjà gagné.
 * Les principes sont paraphrasés à partir de conventions courantes du genre (ferme, village, ville) ; aucun texte ni élément visuel n'est recopié.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  var IA = KwFX && KwFX.iakwfx;
  if (!IA || !IA.maitre) { if (global.console) console.error('Gestion : chargez kwelafe-fx-iakwfx-maitre.js avant ce fichier.'); return; }
  if (IA.gestion) return;
  var VERSION = '3.1', CLE = 'kwfx-gestion-apprises';
  var GARDE = 'Aucun achat caché, aucune perte, aucun minuteur qui culpabilise.';

  function lire(d) { try { var t = global.localStorage.getItem(CLE); return t ? JSON.parse(t) : d; } catch (e) { return d; } }
  function ecrire(v) { try { global.localStorage.setItem(CLE, JSON.stringify(v)); } catch (e) { /* jamais bloquant */ } }

  /* mots-clés : ce que le jeu déclare (a: [...]) ou ce qu'on trouve dans son texte */
  var SAVOIR = [
    { id: 'boucle-courte', titre: 'Une boucle courte et claire', vuChez: 'jeux de ferme sur mobile, jeux de village', gain: 3, a: ['semer', 'recolter', 'livrer'],
      principe: 'Semer, attendre, récolter, livrer : la boucle tient en quelques secondes d\'attention et donne un résultat visible à chaque tour.',
      conseil: 'Montrer à chaque étape ce qui vient ensuite (pousse, prêt, à livrer) par une icône et une lumière douce.' },
    { id: 'chaines', titre: 'Des chaînes de production', vuChez: 'fermes qui transforment (lait, farine, confiture), villes à ressources', gain: 3, a: ['transformer', 'chaine', 'atelier', 'moulin', 'transforme'],
      principe: 'Une matière brute devient un produit plus précieux dans un atelier : le joueur comprend d\'où vient chaque valeur.',
      conseil: 'Afficher la recette en une ligne (canne puis sucre, letchi puis confiture) et la valeur gagnée.' },
    { id: 'besoins', titre: 'Les besoins des habitants', vuChez: 'jeux de village et de ville', gain: 3, a: ['habitants', 'besoins', 'bonheur', 'villageois'],
      principe: 'Chaque habitant a des besoins simples (manger, se reposer, se divertir). Les voir satisfaits donne un but qui n\'est pas que l\'argent.',
      conseil: 'Une jauge de bien-être douce par habitant ou pour le village, qui monte quand on s\'occupe d\'eux, sans jamais punir.' },
    { id: 'placement', titre: 'Placer avec sens', vuChez: 'jeux de ville et de ferme à terrain libre', gain: 2, a: ['placer', 'placement', 'construire', 'terrain'],
      principe: 'Où l\'on pose un bâtiment compte : proximité de l\'eau, des routes, des voisins. Un bon emplacement se voit et se ressent.',
      conseil: 'Aperçu fantôme vert ou orange avant de poser, et un petit bonus lisible pour les bons voisinages.' },
    { id: 'routes', titre: 'Routes et trajets', vuChez: 'jeux de ville et de logistique', gain: 2, a: ['route', 'chemin', 'trajet', 'livraison'],
      principe: 'Relier les lieux par des chemins raccourcit les trajets et rend la ville vivante, car on voit les gens circuler.',
      conseil: 'Des passants et des charrettes sur les chemins, et un gain de temps affiché quand deux lieux sont reliés.' },
    { id: 'saisons', titre: 'Saisons et météo', vuChez: 'jeux de ferme avec calendrier', gain: 2, a: ['saison', 'meteo', 'pluie', 'cyclone', 'calendrier'],
      principe: 'Le calendrier et la météo donnent un rythme : chaque saison ouvre des cultures et des fêtes différentes.',
      conseil: 'Saison chaude et saison fraîche à La Réunion, cultures adaptées, pluie qui arrose, alerte cyclone qui se prépare et ne détruit pas tout.' },
    { id: 'evenements', titre: 'Des événements qui surprennent doucement', vuChez: 'jeux de ville et de ferme', gain: 2, a: ['evenement', 'visite', 'fete', 'marche', 'surprise'],
      principe: 'Une visite, une fête ou un marché de passage casse la routine et donne envie de revenir voir.',
      conseil: 'Un événement court par jour de jeu, annoncé à l\'avance, avec une récompense douce même si on le manque.' },
    { id: 'commandes', titre: 'Des commandes à livrer', vuChez: 'fermes à commandes, jeux de comptoir', gain: 3, a: ['commande', 'livrer', 'client'],
      principe: 'Une demande précise donne un but immédiat et un vrai sens à la récolte : quoi, combien, pour qui.',
      conseil: 'Un client avec un visage, une quantité, une récompense visible. Les commandes se renouvellent, rien ne disparaît en punition.' },
    { id: 'marche', titre: 'Un marché qui réagit', vuChez: 'jeux de commerce et de ferme', gain: 2, a: ['marche', 'prix', 'offre', 'demande', 'vendre'],
      principe: 'Un prix qui bouge doucement selon l\'offre et la demande invite à choisir quand vendre, sans que ce soit un piège.',
      conseil: 'Une flèche de tendance et un prix du jour lisible. Les fluctuations restent petites et jamais ruineuses.' },
    { id: 'progression', titre: 'Des déblocages annoncés', vuChez: 'jeux de gestion à niveaux', gain: 3, a: ['niveau', 'debloquer', 'deblocage', 'progression'],
      principe: 'Voir à l\'avance ce que le prochain niveau ouvre (une culture, un animal, un bâtiment) donne un but qui tire en avant.',
      conseil: 'Afficher dans la barre de niveau le prochain déblocage, avec son icône.' },
    { id: 'ameliorations', titre: 'Améliorer plutôt que seulement agrandir', vuChez: 'jeux de ville et de ferme', gain: 2, a: ['ameliorer', 'amelioration', 'niveau du batiment', 'upgrade'],
      principe: 'Faire monter un bâtiment d\'un niveau donne un progrès sans demander de la place, et se voit sur son dessin.',
      conseil: 'Le bâtiment change d\'allure à chaque niveau et indique ce qu\'il produit en plus.' },
    { id: 'files', titre: 'Des files d\'attente de production', vuChez: 'fermes à ateliers', gain: 2, a: ['file', 'attente', 'lot', 'production en cours'],
      principe: 'Lancer plusieurs lots à la suite permet de s\'absenter et de retrouver le travail fait, ce qui récompense le retour.',
      conseil: 'Une petite file de 3 lots, avec un compte à rebours doux et un « prêt » qui scintille.' },
    { id: 'entretien', titre: 'Un entretien sans corvée', vuChez: 'jeux de ferme et de ville', gain: 1, a: ['entretien', 'arroser', 'nourrir', 'soigner'],
      principe: 'Soigner ses plantes et ses animaux crée un lien. Cela reste agréable quand rien ne meurt ni ne pourrit.',
      conseil: 'Un soin oublié ralentit la pousse, il ne détruit jamais. Les bêtes sont contentes et le montrent.' },
    { id: 'automatisation', titre: 'Un peu d\'aide qui se débloque', vuChez: 'jeux de gestion à longue durée', gain: 2, a: ['ouvrier', 'aide', 'automatique', 'automatiser'],
      principe: 'Engager un ouvrier ou installer un arrosage allège les gestes répétitifs et ouvre la place pour penser plus grand.',
      conseil: 'Les aides se gagnent, se voient travailler, et ne remplacent jamais le plaisir des premiers gestes.' },
    { id: 'bien-etre', titre: 'Le plaisir de voir vivre son village', vuChez: 'jeux de village', gain: 2, a: ['ambiance', 'vie', 'animation', 'animaux', 'habitants'],
      principe: 'Des gens qui bougent, des animaux, de la musique et des lumières du soir donnent envie de regarder sans rien faire.',
      conseil: 'Heures du jour visibles, lumières qui s\'allument, ambiance sonore douce avec un bouton muet bien visible.' },
    { id: 'objectifs-retour', titre: 'Des raisons de revenir demain', vuChez: 'jeux de ferme à rendez-vous', gain: 3, a: ['defi du jour', 'etoile', 'letchi', 'album', 'quotidien'],
      principe: 'Un petit défi du jour, des étoiles et une collection donnent un rendez-vous agréable.',
      conseil: 'Les étoiles de fin de journée alimentent les letchis, et une page album garde les trouvailles. ' + GARDE },
    { id: 'culture-locale', titre: 'Un ancrage local vrai', vuChez: 'jeux de village qui racontent un lieu', gain: 3, a: ['reunion', 'creole', 'le vre', 'patrimoine', 'letchi', 'vanille'],
      principe: 'Cultures, animaux, noms et petites histoires vraies du lieu rendent le jeu unique et font apprendre sans le dire.',
      conseil: 'Un fait vérifié par une source, court, jamais répété trop vite. Le créole suit la graphie de l\'Académie de La Réunion.' },
    { id: 'partage', titre: 'Montrer son village', vuChez: 'jeux de ville et de ferme', gain: 1, a: ['partager', 'capture', 'photo'],
      principe: 'Pouvoir montrer sa ferme ou son village en un geste donne de la fierté, sans rien imposer.',
      conseil: 'Un seul bouton, jamais obligatoire, avec le lien kwelafeproduction.com.' }
  ];

  var APPRIS = lire([]);
  function integrer(e) {
    if (!e || !e.id || !e.titre || SAVOIR.some(function (s) { return s.id === e.id; })) return false;
    SAVOIR.push({ id: e.id, titre: e.titre, vuChez: e.vuChez || '', gain: Math.max(1, Math.min(3, +e.gain || 1)), a: (e.a || []).map(String),
      principe: e.principe || '', conseil: e.conseil || '', appris: true });
    return true;
  }
  APPRIS.forEach(integrer);

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function present(s, ctx) {
    var declares = (ctx.a || []).map(norm), texte = norm(ctx.texte);
    return s.a.some(function (k) { k = norm(k); return declares.indexOf(k) >= 0 || (texte && texte.indexOf(k) >= 0); });
  }
  function analyser(ctx) {
    ctx = ctx || {};
    var pres = [], manq = [];
    SAVOIR.forEach(function (s) { (present(s, ctx) ? pres : manq).push(s); });
    manq.sort(function (a, b) { return b.gain - a.gain; });
    var total = SAVOIR.reduce(function (n, s) { return n + s.gain; }, 0), acquis = pres.reduce(function (n, s) { return n + s.gain; }, 0);
    return { couverture: total ? Math.round(100 * acquis / total) : 0, presentes: pres, manquantes: manq };
  }
  function conseiller(ctx, n) {
    return analyser(ctx).manquantes.slice(0, n || 3).map(function (s) { return s.titre + ' : ' + s.conseil; });
  }
  function texte(ctx) {
    var r = analyser(ctx), l = ['GESTION (ville, ferme, village) · couverture ' + r.couverture + ' %', ''];
    l.push('DÉJÀ LÀ'); r.presentes.forEach(function (s) { l.push('  + ' + s.titre); });
    l.push('', 'À AJOUTER, DANS L\'ORDRE'); r.manquantes.forEach(function (s) { l.push('  - ' + s.titre + ' : ' + s.conseil); });
    return l.join('\n');
  }

  IA.gestion = {
    version: VERSION, savoir: SAVOIR, garde: GARDE,
    analyser: analyser, conseiller: conseiller, texte: texte,
    apprendre: function (e) { if (!integrer(e)) return false; APPRIS.push(e); ecrire(APPRIS); return true; },
    oublier: function (id) {
      var i = SAVOIR.findIndex(function (s) { return s.id === id && s.appris; }); if (i < 0) return false;
      SAVOIR.splice(i, 1); APPRIS = APPRIS.filter(function (e) { return e.id !== id; }); ecrire(APPRIS); return true;
    }
  };

  /* le Maître le sait aussi : chaque principe apparaît dans sa liste « à concevoir » (sans remède automatique, c'est un conseil de conception) */
  var M = IA.maitre.mecaniques;
  if (M && typeof M.apprendre === 'function') {
    SAVOIR.forEach(function (s) {
      if (s.appris) return;
      try { M.apprendre({ id: 'gestion-' + s.id, titre: s.titre, vuChez: s.vuChez, source: 'principes courants des jeux de gestion', principe: s.principe, gain: s.gain, conseil: s.conseil,
        detecte: s.a.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') }); } catch (e) { /* jamais bloquant */ }
    });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = IA.gestion;
})(typeof window !== 'undefined' ? window : this);
