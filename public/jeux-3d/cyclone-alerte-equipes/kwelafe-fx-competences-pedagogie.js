/*! KwFX Compétences, lot 1 : apprendre en jouant (20 compétences). Kwélafé Production · kwelafeproduction.com */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'pedagogie', JOUR = 86400000, MIN = 60000;
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function melanger(t, rng) { var a = t.slice(), i, j, x; rng = rng || Math.random; for (i = a.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function mediane(t) { var a = t.slice().sort(function (x, y) { return x - y; }), n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : 0; }
  var LETTRE = /[A-Za-z0-9À-ɏ]/;

  C.ajouter([
    { id: 'boite-leitner', famille: F, titre: 'Boîte de révision espacée', quand: 'Un jeu avec des questions qui reviennent sur plusieurs jours.',
      resume: 'boite = appliquer(o) : { ajouter(id, now), repondre(id, ok, now), dues(now), etat() }. Une bonne réponse monte d\'une boîte, une erreur redescend d\'une seule (jamais à zéro). Intervalles en jours : [0, 1, 3, 7, 14] (0 = dans 10 minutes).',
      appliquer: function (o) {
        o = o || {}; var inter = o.intervallesJours || [0, 1, 3, 7, 14], cartes = {};
        function delai(b) { return inter[b] === 0 ? 10 * MIN : inter[b] * JOUR; }
        return {
          ajouter: function (id, now) { if (!cartes[id]) cartes[id] = { boite: 0, prochaine: now || 0 }; },
          repondre: function (id, ok, now) { var c = cartes[id]; if (!c) return null; c.boite = ok ? Math.min(c.boite + 1, inter.length - 1) : Math.max(0, c.boite - 1); c.prochaine = (now || 0) + delai(c.boite); return c.boite; },
          dues: function (now) { return Object.keys(cartes).filter(function (k) { return cartes[k].prochaine <= now; }).sort(function (a, b) { return cartes[a].boite - cartes[b].boite; }); },
          etat: function () { var r = inter.map(function () { return 0; }); Object.keys(cartes).forEach(function (k) { r[cartes[k].boite]++; }); return r; }
        };
      } },
    { id: 'indice-progressif', famille: F, titre: 'Indice qui se dévoile par étapes', quand: 'Un joueur bloqué sur une réponse écrite : l\'aider sans donner la solution d\'un coup.',
      resume: 'indice(reponse, niveau) : niveau 0 = tout caché, 1 = première lettre de chaque mot, 2 = une lettre sur deux, 3 = tout. Garde espaces, apostrophes et tirets. Exemple : indice("bonbon coco", 1) donne "b_____ c___".',
      appliquer: function (reponse, niveau) {
        var s = String(reponse), n = borne(niveau | 0, 0, 3), out = '', i, debut = true, pos = 0;
        for (i = 0; i < s.length; i++) {
          var ch = s.charAt(i);
          if (!LETTRE.test(ch)) { out += ch; debut = true; pos = 0; continue; }
          var montre = n === 3 || (n === 1 && debut) || (n === 2 && (debut || pos % 2 === 0));
          out += montre ? ch : '_'; debut = false; pos++;
        }
        return out;
      } },
    { id: 'difficulte-elo', famille: F, titre: 'Niveau du joueur et difficulté des questions', quand: 'Ajuster le défi : une question réussie par tous devient facile, une question ratée par tous devient difficile.',
      resume: 'elo(joueur, question, reussi, k) renvoie { joueur, question } mis à jour (échelle de 1000 par défaut, k = 24). Le joueur monte s\'il réussit une question difficile, plus que s\'il réussit une facile.',
      appliquer: function (joueur, question, reussi, k) {
        k = k == null ? 24 : k; var attendu = 1 / (1 + Math.pow(10, (question - joueur) / 400)), d = k * ((reussi ? 1 : 0) - attendu);
        return { joueur: joueur + d, question: question - d };
      } },
    { id: 'question-adaptee', famille: F, titre: 'Choisir la question juste au-dessus du niveau', quand: 'Garder le joueur dans la zone où il apprend sans s\'ennuyer ni se décourager.',
      resume: 'choisir(questions, niveau, o) avec questions [{ id, diff }], o = { recents: [ids à éviter], rng, delta: 25 }. Prend l\'une des trois questions les plus proches de niveau + delta, jamais une question récente.',
      appliquer: function (questions, niveau, o) {
        o = o || {}; var rec = o.recents || [], rng = o.rng || Math.random, cible = niveau + (o.delta == null ? 25 : o.delta);
        var cand = questions.filter(function (q) { return rec.indexOf(q.id) < 0; }); if (!cand.length) cand = questions.slice(); if (!cand.length) return null;
        cand.sort(function (a, b) { return Math.abs(a.diff - cible) - Math.abs(b.diff - cible); });
        return cand[Math.floor(rng() * Math.min(3, cand.length))];
      } },
    { id: 'tirage-sans-repetition', famille: F, titre: 'Pioche qui ne répète jamais deux fois de suite', quand: 'Poser toutes les questions avant de recommencer, sans enchaîner la même au changement de paquet.',
      resume: 'pioche = appliquer(items, rng) : pioche.suivant() renvoie un élément ; chaque élément sort une fois par tour, et le premier du tour suivant n\'est jamais le dernier du tour précédent.',
      appliquer: function (items, rng) {
        var pile = [], dernier;
        return { suivant: function () {
          if (!items.length) return null;
          if (!pile.length) { pile = melanger(items, rng); if (items.length > 1 && pile[pile.length - 1] === dernier) { var t = pile[0]; pile[0] = pile[pile.length - 1]; pile[pile.length - 1] = t; } }
          dernier = pile.pop(); return dernier;
        } };
      } },
    { id: 'reponses-melangees', famille: F, titre: 'Choix de réponses bien mélangés', quand: 'Un quiz à choix multiples : une seule bonne réponse parmi des fausses plausibles.',
      resume: 'reponsesPossibles(bonne, autres, n, rng) renvoie { choix: [...], index } avec n choix (4 par défaut), la bonne réponse et des fausses distinctes, dans un ordre mélangé ; index est la place de la bonne.',
      appliquer: function (bonne, autres, n, rng) {
        n = n || 4; var uniques = []; autres.forEach(function (a) { if (a !== bonne && uniques.indexOf(a) < 0) uniques.push(a); });
        var choix = melanger([bonne].concat(melanger(uniques, rng).slice(0, n - 1)), rng); return { choix: choix, index: choix.indexOf(bonne) };
      } },
    { id: 'position-equilibree', famille: F, titre: 'Bonne réponse jamais toujours au même endroit', quand: 'Éviter que le joueur devine « c\'est toujours la deuxième ».',
      resume: 'positionBonne(historique, n, rng) : historique = positions déjà utilisées (0 à n-1). Choisit la place la moins utilisée et jamais la même trois fois de suite.',
      appliquer: function (historique, n, rng) {
        rng = rng || Math.random; var c = [], i, min = Infinity, h = historique || [];
        for (i = 0; i < n; i++) c[i] = 0; h.forEach(function (p) { if (c[p] != null) c[p]++; });
        var l = h.length, bloque = l >= 2 && h[l - 1] === h[l - 2] ? h[l - 1] : -1;
        for (i = 0; i < n; i++) if (i !== bloque && c[i] < min) min = c[i];
        var cand = []; for (i = 0; i < n; i++) if (i !== bloque && c[i] === min) cand.push(i);
        return cand[Math.floor(rng() * cand.length)];
      } },
    { id: 'jours-joues-sans-perte', famille: F, titre: 'Compteur de jours joués qui ne se perd jamais', quand: 'Encourager la régularité sans punir une absence (règle Kwélafé : aucune perte de série).',
      resume: 'compteur = appliquer() : compteur.jouer(numeroDeJour) enregistre un jour ; compteur.etat() renvoie { joursJoues (ne baisse jamais), afilee, meilleure }. Le numéro de jour est un entier (par exemple Math.floor(Date.now() / 86400000)).',
      appliquer: function () {
        var dernier = null, total = 0, afilee = 0, meilleure = 0;
        return {
          jouer: function (jour) { if (jour === dernier) return; afilee = dernier != null && jour === dernier + 1 ? afilee + 1 : 1; dernier = jour; total++; if (afilee > meilleure) meilleure = afilee; },
          etat: function () { return { joursJoues: total, afilee: afilee, meilleure: meilleure }; }
        };
      } },
    { id: 'maitrise-par-theme', famille: F, titre: 'Maîtrise par thème', quand: 'Montrer au joueur ce qu\'il connaît bien et ce qu\'il découvre, thème par thème.',
      resume: 'maitrise(historique, maintenant) avec historique [{ theme, ok, t }] (t en ms) renvoie { theme: { score 0 à 1, essais, niveau } }. Les réponses récentes comptent plus (demi-vie de 7 jours). Niveaux : à découvrir (moins de 3 essais), en route, solide, maître.',
      appliquer: function (historique, maintenant) {
        var T = {}, now = maintenant == null ? Date.now() : maintenant;
        historique.forEach(function (h) { var p = Math.pow(0.5, Math.max(0, now - h.t) / (7 * JOUR)), o = T[h.theme] || (T[h.theme] = { s: 0, w: 0, n: 0 }); o.s += (h.ok ? 1 : 0) * p; o.w += p; o.n++; });
        var r = {}; Object.keys(T).forEach(function (k) { var o = T[k], sc = o.w ? o.s / o.w : 0; r[k] = { score: sc, essais: o.n, niveau: o.n < 3 ? 'à découvrir' : sc < 0.5 ? 'en route' : sc < 0.8 ? 'solide' : 'maître' }; });
        return r;
      } },
    { id: 'revision-du-jour', famille: F, titre: 'Révision du jour', quand: 'Proposer chaque jour quelques questions à revoir, sans liste interminable.',
      resume: 'revisionDuJour(items, now, n) avec items [{ id, prochaine, score }] renvoie au plus n identifiants : d\'abord ceux dont la date est arrivée, puis les moins bien réussis (n = 5 par défaut).',
      appliquer: function (items, now, n) {
        n = n || 5; var dues = items.filter(function (i) { return i.prochaine <= now; }).sort(function (a, b) { return a.score - b.score; });
        var autres = items.filter(function (i) { return i.prochaine > now; }).sort(function (a, b) { return a.score - b.score; });
        return dues.concat(autres).slice(0, n).map(function (i) { return i.id; });
      } },
    { id: 'explication-bienveillante', famille: F, titre: 'Explication douce après une erreur', quand: 'Une mauvaise réponse : corriger sans dire « faux », en expliquant pourquoi.',
      resume: 'explication(item, reponseDonnee) avec item { bonne, pourquoi, astuce } renvoie { titre, correction, pourquoi, astuce }. Le titre est doux (« Presque ! », « Bien essayé ! »), jamais « Faux ».',
      appliquer: function (item, donnee) {
        var titres = ['Presque !', 'Bien essayé !', 'On y est presque !', 'Bonne tentative !'], h = String(donnee || '').length + String(item.bonne).length;
        return { titre: titres[h % titres.length], correction: 'La bonne réponse : ' + item.bonne + '.', pourquoi: item.pourquoi || '', astuce: item.astuce || '' };
      } },
    { id: 'felicitations-variees', famille: F, titre: 'Félicitations qui changent', quand: 'Éviter le même « Bravo ! » à chaque bonne réponse.',
      resume: 'f = appliquer(rng) ; f.suivant(serie) renvoie un texte adapté à la série (petite, moyenne, grande) et différent du précédent.',
      appliquer: function (rng) {
        rng = rng || Math.random; var T = [['Bravo !', 'Bien joué !', 'Très bien !', 'Exact !'], ['Quelle belle série !', 'Tu es en forme !', 'Continue comme ça !'], ['Incroyable série !', 'Quel champion !', 'Magnifique !']], dernier = '';
        return { suivant: function (serie) {
          var t = T[serie >= 8 ? 2 : serie >= 3 ? 1 : 0], c = t.filter(function (x) { return x !== dernier; }); dernier = c[Math.floor(rng() * c.length)]; return dernier;
        } };
      } },
    { id: 'niveau-de-lecture', famille: F, titre: 'Niveau de lecture d\'un texte', quand: 'Vérifier qu\'un texte de jeu est lisible par l\'âge visé.',
      resume: 'niveauLecture(texte) renvoie { score, niveau, mots, phrases } (formule de Kandel et Moles adaptée au français : 207 - 1,015 x mots par phrase - 73,6 x syllabes par mot). Niveaux : CP, CE1, CE2, CM1, CM2, collège, lycée. Estimation, pas une mesure exacte.',
      appliquer: function (texte) {
        var phrases = String(texte).split(/[.!?]+/).filter(function (p) { return p.trim(); }), mots = String(texte).match(/[A-Za-zÀ-ɏ'-]+/g) || [];
        if (!mots.length || !phrases.length) return { score: 0, niveau: 'lycée', mots: 0, phrases: 0 };
        var syl = mots.reduce(function (s, m) { var v = m.toLowerCase().replace(/e$/, '').match(/[aeiouyàâäéèêëîïôöùûü]+/g); return s + Math.max(1, v ? v.length : 1); }, 0);
        var sc = 207 - 1.015 * (mots.length / phrases.length) - 73.6 * (syl / mots.length);
        return { score: Math.round(sc * 10) / 10, niveau: sc >= 90 ? 'CP' : sc >= 80 ? 'CE1' : sc >= 70 ? 'CE2' : sc >= 60 ? 'CM1' : sc >= 50 ? 'CM2' : sc >= 40 ? 'collège' : 'lycée', mots: mots.length, phrases: phrases.length };
      } },
    { id: 'glossaire-au-toucher', famille: F, titre: 'Mots expliqués au toucher', quand: 'Un texte avec des mots difficiles ou créoles à expliquer en un geste.',
      resume: 'balises(texte, dico) renvoie du HTML sûr où chaque mot du dico (objet mot -> définition) est entouré de <span class="kw-mot" data-def="...">. Le reste du texte est protégé contre l\'injection de HTML.',
      appliquer: function (texte, dico) {
        function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
        var cles = Object.keys(dico || {}).sort(function (a, b) { return b.length - a.length; });
        if (!cles.length) return esc(texte);
        var re = new RegExp('(?<![\\p{L}])(' + cles.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![\\p{L}])', 'giu'), out = '', last = 0, m, t = String(texte);
        var bas = {}; cles.forEach(function (k) { bas[k.toLowerCase()] = dico[k]; });
        while ((m = re.exec(t))) { out += esc(t.slice(last, m.index)) + '<span class="kw-mot" data-def="' + esc(bas[m[1].toLowerCase()]) + '">' + esc(m[1]) + '</span>'; last = m.index + m[0].length; }
        return out + esc(t.slice(last));
      } },
    { id: 'fiche-souvenir', famille: F, titre: 'Fiche souvenir de ce qu\'on a appris', quand: 'Fin de partie : rappeler au joueur les belles choses découvertes.',
      resume: 'fiche(faits, titre) renvoie { titre, lignes, texte } avec au plus 8 faits uniques, numérotés.',
      appliquer: function (faits, titre) {
        var vus = {}, l = []; (faits || []).forEach(function (f) { var k = String(f).trim(); if (k && !vus[k.toLowerCase()]) { vus[k.toLowerCase()] = 1; l.push(k); } });
        l = l.slice(0, 8); return { titre: titre || 'Ce que j\'ai appris', lignes: l, texte: (titre || 'Ce que j\'ai appris') + '\n' + l.map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n') };
      } },
    { id: 'score-ordre', famille: F, titre: 'Remettre dans l\'ordre, avec points partiels', quand: 'Un jeu de frise chronologique ou de recette à remettre en ordre.',
      resume: 'scoreOrdre(attendu, donne) renvoie { score 0 à 1, bonnesPaires, total, bonnesPlaces } : le score est la part des paires d\'éléments rangées dans le bon sens, donc un presque bon ordre vaut presque tout.',
      appliquer: function (attendu, donne) {
        var rang = {}; attendu.forEach(function (x, i) { rang[x] = i; });
        var n = donne.length, bonnes = 0, total = 0, i, j, places = 0;
        for (i = 0; i < n; i++) { if (donne[i] === attendu[i]) places++; for (j = i + 1; j < n; j++) { total++; if (rang[donne[i]] < rang[donne[j]]) bonnes++; } }
        return { score: total ? bonnes / total : 1, bonnesPaires: bonnes, total: total, bonnesPlaces: places };
      } },
    { id: 'score-appariement', famille: F, titre: 'Relier des paires, avec points partiels', quand: 'Un jeu qui associe un mot à son image ou une plante à son nom.',
      resume: 'scoreAppariement(paires, reponses) avec deux objets { a: b } renvoie { bonnes, total, score, erreurs: [a] }.',
      appliquer: function (paires, reponses) {
        var cles = Object.keys(paires), err = [], b = 0; cles.forEach(function (k) { if (reponses && reponses[k] === paires[k]) b++; else err.push(k); });
        return { bonnes: b, total: cles.length, score: cles.length ? b / cles.length : 1, erreurs: err };
      } },
    { id: 'quiz-eclair', famille: F, titre: 'Quiz éclair équilibré', quand: 'Une manche courte qui touche tous les thèmes, pas seulement le premier.',
      resume: 'quizEclair(questions, nb, rng) avec questions [{ id, theme }] renvoie nb questions réparties à tour de rôle entre les thèmes, dans un ordre mélangé.',
      appliquer: function (questions, nb, rng) {
        var th = {}, ordreT = []; melanger(questions, rng).forEach(function (q) { if (!th[q.theme]) { th[q.theme] = []; ordreT.push(q.theme); } th[q.theme].push(q); });
        var out = []; while (out.length < nb && ordreT.some(function (t) { return th[t].length; })) ordreT.forEach(function (t) { if (out.length < nb && th[t].length) out.push(th[t].shift()); });
        return out;
      } },
    { id: 'delai-indice', famille: F, titre: 'Quand proposer un indice, sans presser', quand: 'Offrir de l\'aide après une pause adaptée au rythme du joueur, jamais un compte à rebours.',
      resume: 'delaiIndice(tempsDeReponseEnMs) renvoie un délai en ms : deux fois la médiane des temps du joueur, entre 8 et 30 secondes (15 secondes sans historique). L\'indice est proposé, jamais imposé.',
      appliquer: function (temps) { return temps && temps.length ? borne(2 * mediane(temps), 8000, 30000) : 15000; } },
    { id: 'tours-parent-enfant', famille: F, titre: 'Tours à deux, parent et enfant', quand: 'Jouer ensemble : chacun reçoit des questions à sa mesure.',
      resume: 'tours(joueurs, questions) avec joueurs [{ nom, niveau }] et questions [{ id, diff }] renvoie [{ pour, question }] : les joueurs se relaient et chacun reçoit la question restante la plus proche de son niveau.',
      appliquer: function (joueurs, questions) {
        var reste = questions.slice(), out = [], i = 0;
        while (reste.length && joueurs.length) {
          var j = joueurs[i % joueurs.length], best = 0, k;
          for (k = 1; k < reste.length; k++) if (Math.abs(reste[k].diff - j.niveau) < Math.abs(reste[best].diff - j.niveau)) best = k;
          out.push({ pour: j.nom, question: reste.splice(best, 1)[0] }); i++;
        }
        return out;
      } }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
