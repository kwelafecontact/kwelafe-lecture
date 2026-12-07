/*! KwFX Compétences, lot 3 : fluidité et légèreté (20 compétences). Kwélafé Production · kwelafeproduction.com */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'performance';
  function percentile(a, p) {
    if (!a || !a.length) return 0; var t = a.slice().sort(function (x, y) { return x - y; }), k = (t.length - 1) * p / 100, f = Math.floor(k), c = Math.ceil(k);
    return t[f] + (t[c] - t[f]) * (k - f);
  }
  function djb2(s) { var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16); }

  C.ajouter([
    { id: 'budget-images', famille: F, titre: 'Budget de temps par image', quand: 'Savoir si le jeu tient ses 60 images par seconde et à quel point il saccade.',
      resume: 'b = appliquer(cibleMs, taille) (16,7 ms et 120 images par défaut) ; b.noter(dtMs) enregistre une image ; b.stats() renvoie { moyenne, p50, p95, depassement (part des images au-dessus de la cible), n }.',
      appliquer: function (cible, taille) {
        cible = cible || 16.7; taille = taille || 120; var v = [];
        return { noter: function (dt) { v.push(dt); if (v.length > taille) v.shift(); },
          stats: function () { var s = v.reduce(function (a, b) { return a + b; }, 0); return { moyenne: v.length ? s / v.length : 0, p50: percentile(v, 50), p95: percentile(v, 95), depassement: v.length ? v.filter(function (x) { return x > cible; }).length / v.length : 0, n: v.length }; } };
      } },
    { id: 'reserve-d-objets', famille: F, titre: 'Réserve d\'objets réutilisables', quand: 'Particules, balles, feuilles : réutiliser plutôt que recréer, pour éviter les à-coups du ramasse-miettes.',
      resume: 'pool = creerPool(fabrique, reinit, max) ; pool.prendre() sort un objet (neuf ou recyclé), pool.rendre(objet) le remet, pool.taille() donne { libres, creees }. Au-delà de max (200 par défaut), prendre() renvoie null.',
      appliquer: function (fabrique, reinit, max) {
        max = max || 200; var libres = [], creees = 0;
        return { prendre: function () { var o; if (libres.length) o = libres.pop(); else if (creees < max) { o = fabrique(); creees++; } else return null; if (reinit) reinit(o); return o; },
          rendre: function (o) { libres.push(o); }, taille: function () { return { libres: libres.length, creees: creees }; } };
      } },
    { id: 'taches-en-tranches', famille: F, titre: 'Travail découpé en petites tranches', quand: 'Un gros calcul (génération de carte, chargement) à répartir sur plusieurs images sans figer l\'écran.',
      resume: 'file = appliquer(budgetMs, maintenant) (8 ms ; maintenant par défaut performance.now) ; file.ajouter(fonction) ; file.executer() lance les tâches tant que le budget n\'est pas dépassé et renvoie le nombre restant. À appeler une fois par image.',
      appliquer: function (budget, maintenant) {
        budget = budget || 8; var now = maintenant || function () { return (g.performance || Date).now(); }, q = [];
        return { ajouter: function (f) { q.push(f); }, executer: function () { var t0 = now(); while (q.length && now() - t0 < budget) q.shift()(); return q.length; } };
      } },
    { id: 'chargement-progressif', famille: F, titre: 'Chargement par petits paquets', quand: 'Images et sons à charger sans saturer un vieux téléphone, avec une barre de progression honnête.',
      resume: 'charger(taches, o) avec taches = tableau de fonctions qui renvoient une promesse, o = { parallele: 3, surProgres(fait, total) } renvoie une promesse de tableau de résultats ; une tâche en échec donne { erreur } sans arrêter les autres.',
      appliquer: function (taches, o) {
        o = o || {}; var par = o.parallele || 3, res = new Array(taches.length), prochain = 0, fait = 0;
        function un() { var i = prochain++; if (i >= taches.length) return Promise.resolve(); return Promise.resolve().then(taches[i]).then(function (r) { res[i] = r; }, function (e) { res[i] = { erreur: e }; }).then(function () { fait++; if (o.surProgres) o.surProgres(fait, taches.length); return un(); }); }
        var piste = []; for (var k = 0; k < Math.min(par, taches.length); k++) piste.push(un());
        return Promise.all(piste).then(function () { return res; });
      } },
    { id: 'profil-appareil', famille: F, titre: 'Reconnaître la puissance de l\'appareil', quand: 'Choisir au départ le niveau d\'effets : léger, moyen ou fort.',
      resume: 'profilAppareil(navigator) renvoie "leger" (4 coeurs ou moins, ou 2 Go de mémoire ou moins), "fort" (8 coeurs ou plus et mémoire inconnue ou 4 Go ou plus) ou "moyen". Safari ne donne pas la mémoire : sans information, "moyen".',
      appliquer: function (nav) { nav = nav || {}; var c = nav.hardwareConcurrency, m = nav.deviceMemory; if ((c && c <= 4) || (m && m <= 2)) return 'leger'; if (c && c >= 8 && (!m || m >= 4)) return 'fort'; return 'moyen'; } },
    { id: 'cache-recent', famille: F, titre: 'Mémoire des éléments récents (LRU)', quand: 'Garder en mémoire les dernières images ou calculs utilisés, et oublier les plus anciens.',
      resume: 'c = creerLRU(max) ; c.get(cle), c.set(cle, valeur), c.has(cle), c.taille(). Quand max est dépassé, l\'élément le moins récemment utilisé est retiré.',
      appliquer: function (max) {
        var m = new Map();
        return { get: function (k) { if (!m.has(k)) return undefined; var v = m.get(k); m.delete(k); m.set(k, v); return v; },
          set: function (k, v) { if (m.has(k)) m.delete(k); m.set(k, v); if (m.size > max) m.delete(m.keys().next().value); },
          has: function (k) { return m.has(k); }, taille: function () { return m.size; } };
      } },
    { id: 'limite-particules', famille: F, titre: 'Nombre de particules adapté', quand: 'Réduire poussière, pluie ou étincelles quand l\'appareil peine, sans les supprimer.',
      resume: 'nombreParticules(base, facteur, plancher) renvoie le nombre à dessiner : base x facteur (facteur de 0 à 1), jamais en dessous de plancher (10) ni au-dessus de base.',
      appliquer: function (base, facteur, plancher) { var n = Math.floor(base * Math.max(0, Math.min(1, facteur))); return Math.min(base, Math.max(plancher == null ? 10 : plancher, n)); } },
    { id: 'objet-visible', famille: F, titre: 'Ne dessiner que ce qui se voit', quand: 'Une grande carte : ignorer ce qui est hors de l\'écran.',
      resume: 'visible({ x, y, l, h }, vue, marge) renvoie true si le rectangle touche la vue { x, y, l, h } agrandie de marge pixels (0 par défaut).',
      appliquer: function (r, v, m) { m = m || 0; return r.x + r.l >= v.x - m && r.x <= v.x + v.l + m && r.y + r.h >= v.y - m && r.y <= v.y + v.h + m; } },
    { id: 'percentile', famille: F, titre: 'Percentile d\'une série de mesures', quand: 'Mesurer le « pire 5 % » des images plutôt que la moyenne, qui cache les saccades.',
      resume: 'percentile(valeurs, p) avec p de 0 à 100 renvoie la valeur sous laquelle se trouvent p % des mesures (interpolation linéaire). Série vide : 0.',
      appliquer: percentile },
    { id: 'detecteur-saccades', famille: F, titre: 'Compter les saccades', quand: 'Repérer les images trop lentes qui se voient, même si la moyenne est bonne.',
      resume: 'saccades(dts, seuilMs) (seuil 33 ms par défaut) renvoie { n, part, serieMax } : nombre d\'images lentes, leur part, et la plus longue suite d\'images lentes d\'affilée.',
      appliquer: function (dts, seuil) { seuil = seuil || 33; var n = 0, s = 0, m = 0; dts.forEach(function (d) { if (d > seuil) { n++; s++; if (s > m) m = s; } else s = 0; }); return { n: n, part: dts.length ? n / dts.length : 0, serieMax: m }; } },
    { id: 'limiteur-images', famille: F, titre: 'Limiter le nombre d\'images par seconde', quand: 'Économiser la batterie : dessiner à 30 images par seconde un jeu qui n\'a pas besoin de plus.',
      resume: 'l = appliquer(fps) ; l.doitDessiner(tempsEnMs) renvoie true quand il est temps de dessiner une nouvelle image (à appeler dans requestAnimationFrame).',
      appliquer: function (fps) { var p = 1000 / fps, dernier = -Infinity; return { doitDessiner: function (t) { if (t - dernier >= p - 1) { dernier = t; return true; } return false; } }; } },
    { id: 'temps-borne', famille: F, titre: 'Durée d\'image bornée', quand: 'Après une pause ou un retour d\'onglet, éviter que tout « saute » d\'un coup.',
      resume: 'dtBorne(dtMs, max) renvoie dtMs limité à max (50 ms par défaut) et à 0 au minimum.',
      appliquer: function (dt, max) { return Math.max(0, Math.min(dt, max || 50)); } },
    { id: 'pas-fixe', famille: F, titre: 'Simulation à pas fixe', quand: 'Une physique ou une logique qui doit se comporter pareil sur un téléphone lent et un iPad rapide.',
      resume: 's = appliquer(hz, maj, maxPas) (60 hz, 5 pas maximum) ; s.avancer(dtMs) appelle maj(1/hz) autant de fois que nécessaire et renvoie { pas, alpha } (alpha de 0 à 1 pour lisser le dessin entre deux pas).',
      appliquer: function (hz, maj, maxPas) {
        var pas = 1000 / hz, reste = 0; maxPas = maxPas || 5;
        return { avancer: function (dt) { reste += Math.min(dt, pas * maxPas); var n = 0; while (reste >= pas) { maj(1 / hz); reste -= pas; n++; } return { pas: n, alpha: reste / pas }; } };
      } },
    { id: 'lissage-duree', famille: F, titre: 'Moyenne glissante des durées', quand: 'Afficher des images par seconde stables au lieu d\'un chiffre qui saute.',
      resume: 'lisser(valeur, precedent, k) (k = 0,1 par défaut) renvoie precedent + k x (valeur - precedent) ; sans precedent, renvoie valeur.',
      appliquer: function (v, prec, k) { return prec == null ? v : prec + (k == null ? 0.1 : k) * (v - prec); } },
    { id: 'profileur-de-sections', famille: F, titre: 'Mesurer où passe le temps', quand: 'Trouver quelle partie du jeu (dessin, logique, sons) ralentit.',
      resume: 'p = appliquer(maintenant) ; p.debut("dessin") puis p.fin("dessin") ; p.resume() renvoie { nom: { n, total, moyenne, max } } en millisecondes.',
      appliquer: function (maintenant) {
        var now = maintenant || function () { return (g.performance || Date).now(); }, ouv = {}, T = {};
        return { debut: function (n) { ouv[n] = now(); }, fin: function (n) { if (ouv[n] == null) return; var d = now() - ouv[n], o = T[n] || (T[n] = { n: 0, total: 0, max: 0 }); o.n++; o.total += d; if (d > o.max) o.max = d; ouv[n] = null; },
          resume: function () { var r = {}; Object.keys(T).forEach(function (k) { r[k] = { n: T[k].n, total: T[k].total, moyenne: T[k].total / T[k].n, max: T[k].max }; }); return r; } };
      } },
    { id: 'ecouteurs-propres', famille: F, titre: 'Écouteurs retirés proprement', quand: 'Éviter les fuites : tout ce qu\'on branche sur la page doit pouvoir se débrancher à la fermeture du jeu.',
      resume: 'e = appliquer() ; e.ajouter(cible, type, fonction, options) branche ; e.toutRetirer() débranche tout ; e.nombre() compte les écouteurs actifs.',
      appliquer: function () { var l = []; return { ajouter: function (c, t, f, o) { c.addEventListener(t, f, o); l.push([c, t, f, o]); }, toutRetirer: function () { l.forEach(function (e) { e[0].removeEventListener(e[1], e[2], e[3]); }); l = []; }, nombre: function () { return l.length; } }; } },
    { id: 'sauvegarde-verifiee', famille: F, titre: 'Sauvegarde avec contrôle d\'intégrité', quand: 'Détecter une sauvegarde abîmée ou d\'une ancienne version au lieu de planter.',
      resume: 'empaqueter(objet, version) renvoie un texte "v<version>.<controle>.<json>" ; depaqueter(texte, version) renvoie l\'objet, ou null si le texte est abîmé ou d\'une autre version.',
      appliquer: function (obj, version, texte) {
        if (texte === undefined && typeof obj !== 'string') { var j = JSON.stringify(obj); return 'v' + (version || 1) + '.' + djb2(j) + '.' + j; }
        var s = String(texte != null ? texte : obj), m = /^v(\d+)\.([0-9a-f]+)\.([\s\S]*)$/.exec(s);
        if (!m || (version && +m[1] !== version) || djb2(m[3]) !== m[2]) return null; try { return JSON.parse(m[3]); } catch (e) { return null; }
      } },
    { id: 'limiter-appels', famille: F, titre: 'Limiter la fréquence d\'un appel', quand: 'Un redimensionnement ou un défilement qui déclenche trop de calculs.',
      resume: 'limiterAppels(fonction, ms, mode, maintenant) : mode "throttle" (au plus un appel par ms, par défaut) ; mode "debounce" (un seul appel, ms après le dernier déclenchement).',
      appliquer: function (f, ms, mode, maintenant) {
        var now = maintenant || function () { return Date.now(); };
        if (mode === 'debounce') { var id; return function () { var a = arguments, s = this; clearTimeout(id); id = setTimeout(function () { f.apply(s, a); }, ms); }; }
        var dernier = -Infinity; return function () { var t = now(); if (t - dernier >= ms) { dernier = t; return f.apply(this, arguments); } };
      } },
    { id: 'alerte-memoire', famille: F, titre: 'Surveiller la mémoire', quand: 'Prévenir avant que le navigateur ne ferme le jeu faute de mémoire (Chrome seulement).',
      resume: 'alerteMemoire(performance) renvoie { part, niveau } avec niveau "ok", "haut" (plus de 60 %) ou "critique" (plus de 85 %), ou null si le navigateur ne donne pas cette information (Safari).',
      appliquer: function (perf) { var m = perf && perf.memory; if (!m || !m.jsHeapSizeLimit) return null; var p = m.usedJSHeapSize / m.jsHeapSizeLimit; return { part: p, niveau: p > 0.85 ? 'critique' : p > 0.6 ? 'haut' : 'ok' }; } },
    { id: 'grille-spatiale', famille: F, titre: 'Grille pour chercher les voisins vite', quand: 'Beaucoup d\'objets (papillons, voitures, ennemis) : trouver ceux qui sont proches sans tout comparer.',
      resume: 'g = appliquer(tailleCase) ; g.inserer(id, x, y) ; g.proches(x, y, rayon) renvoie les identifiants à moins de rayon (distance exacte) ; g.vider(). À vider et remplir à chaque image.',
      appliquer: function (taille) {
        var cases = {}, pos = {};
        return { inserer: function (id, x, y) { var k = Math.floor(x / taille) + ',' + Math.floor(y / taille); (cases[k] || (cases[k] = [])).push(id); pos[id] = [x, y]; },
          proches: function (x, y, r) { var out = [], a = Math.floor((x - r) / taille), b = Math.floor((x + r) / taille), c = Math.floor((y - r) / taille), d = Math.floor((y + r) / taille), i, j;
            for (i = a; i <= b; i++) for (j = c; j <= d; j++) (cases[i + ',' + j] || []).forEach(function (id) { var p = pos[id], dx = p[0] - x, dy = p[1] - y; if (dx * dx + dy * dy <= r * r) out.push(id); });
            return out; },
          vider: function () { cases = {}; pos = {}; } };
      } }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
