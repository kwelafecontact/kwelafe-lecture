/*! KwFX Compétences, lot 5 : La Réunion et le monde (20 compétences). Kwélafé Production · kwelafeproduction.com */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'reunion', RAD = Math.PI / 180, DEG = 180 / Math.PI, DECALAGE = 4 * 3600000; // La Réunion est à UTC+4, sans heure d'été
  var LAT = -21.115, LON = 55.536;
  var BOITE = { latMin: -21.39, latMax: -20.87, lonMin: 55.21, lonMax: 55.84 };
  var COMMUNES = ['Saint-Denis', 'Sainte-Marie', 'Sainte-Suzanne', 'Saint-André', 'Bras-Panon', 'Saint-Benoît', 'La Plaine-des-Palmistes', 'Sainte-Rose', 'Salazie', 'Saint-Philippe', 'Le Tampon', 'Saint-Joseph', 'Petite-Île', 'Saint-Pierre', 'Les Avirons', 'L\'Étang-Salé', 'Saint-Louis', 'Cilaos', 'Entre-Deux', 'Saint-Leu', 'Les Trois-Bassins', 'Saint-Paul', 'Le Port', 'La Possession'];
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var FETES = [[1, 1, 'Jour de l\'An'], [5, 1, 'Fête du Travail'], [5, 8, 'Victoire de 1945'], [7, 14, 'Fête nationale'], [8, 15, 'Assomption'], [11, 1, 'Toussaint'], [11, 11, 'Armistice'], [12, 20, 'Abolition de l\'esclavage (20 décembre)'], [12, 25, 'Noël']];
  var ROSE = ['nord', 'nord-nord-est', 'nord-est', 'est-nord-est', 'est', 'est-sud-est', 'sud-est', 'sud-sud-est', 'sud', 'sud-sud-ouest', 'sud-ouest', 'ouest-sud-ouest', 'ouest', 'ouest-nord-ouest', 'nord-ouest', 'nord-nord-ouest'];
  var CIEL = [[0, '#0b1d3a', '#14305c'], [5, '#14305c', '#3a4a7a'], [6, '#4a6fa5', '#f2a65a'], [7.5, '#5aa0e0', '#bfe3f5'], [12, '#2f86d6', '#8ecbf0'], [17, '#4a90d9', '#a6d3ee'], [18.5, '#3b5ea8', '#f28c4a'], [20, '#1b2b5a', '#4a3f7a'], [24, '#0b1d3a', '#14305c']];
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function local(date) { var d = new Date((date || new Date()).getTime() + DECALAGE); return { annee: d.getUTCFullYear(), mois: d.getUTCMonth() + 1, jour: d.getUTCDate(), h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), jourSemaine: d.getUTCDay() }; }
  function normaliser(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hexRgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function rgbHex(a) { return '#' + a.map(function (v) { v = Math.round(v); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function melange(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return rgbHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function soleil(date, lat, lon) {
    lat = lat == null ? LAT : lat; lon = lon == null ? LON : lon; var l = local(date), jd = Date.UTC(l.annee, l.mois - 1, l.jour, 8, 0, 0) / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
    var L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var Mr = M * RAD, Cc = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
    var om = (125.04 - 1934.136 * T) * RAD, lam = (L0 + Cc - 0.00569 - 0.00478 * Math.sin(om)) * RAD;
    var eps = (23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om)) * RAD, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var y = Math.pow(Math.tan(eps / 2), 2), L0r = L0 * RAD, eq = 4 * DEG * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));
    var cosH = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(dec)) - Math.tan(lat * RAD) * Math.tan(dec); if (cosH > 1 || cosH < -1) return null;
    var ha = Math.acos(cosH) * DEG, lever = 720 - 4 * (lon + ha) - eq + 240, coucher = 720 - 4 * (lon - ha) - eq + 240;
    function hm(min) { min = Math.round(min); return { h: Math.floor(min / 60) % 24, m: min % 60 }; }
    return { lever: hm(lever), coucher: hm(coucher), dureeMin: Math.round(coucher - lever), leverDecimal: lever / 60, coucherDecimal: coucher / 60 };
  }
  function distanceKm(a, b) { var p1 = a.lat * RAD, p2 = b.lat * RAD, dp = p2 - p1, dl = (b.lon - a.lon) * RAD, h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2); return 2 * 6371.0088 * Math.asin(Math.sqrt(h)); }
  function projection(rect) {
    var latM = (BOITE.latMin + BOITE.latMax) / 2, k = Math.cos(latM * RAD), W = (BOITE.lonMax - BOITE.lonMin) * k, H = BOITE.latMax - BOITE.latMin, s = Math.min(rect.l / W, rect.h / H), ox = rect.x + (rect.l - W * s) / 2, oy = rect.y + (rect.h - H * s) / 2;
    return { echelle: s, versEcran: function (lat, lon) { return { x: ox + (lon - BOITE.lonMin) * k * s, y: oy + (BOITE.latMax - lat) * s }; },
      depuisEcran: function (x, y) { return { lat: BOITE.latMax - (y - oy) / s, lon: BOITE.lonMin + (x - ox) / (k * s) }; } };
  }

  C.ajouter([
    { id: 'heure-reunion', famille: F, titre: 'Heure de La Réunion', quand: 'Caler le jeu sur l\'heure réelle de l\'île (ciel, lumière, ambiance), où que soit le joueur.',
      resume: 'heureReunion(date) renvoie { annee, mois, jour, h, m, s, jourSemaine (0 = dimanche), decimale } à l\'heure de La Réunion (UTC+4, pas de changement d\'heure).',
      appliquer: function (d) { var l = local(d); l.decimale = l.h + l.m / 60 + l.s / 3600; return l; } },
    { id: 'lever-coucher-soleil', famille: F, titre: 'Lever et coucher du soleil', quand: 'Faire se lever et se coucher le soleil du jeu aux vraies heures de l\'île, qui changent avec les saisons.',
      resume: 'soleil(date, lat, lon) (par défaut le centre de l\'île) renvoie { lever: { h, m }, coucher: { h, m }, dureeMin, leverDecimal, coucherDecimal } en heure de La Réunion (formules NOAA, précision de quelques minutes).',
      appliquer: soleil },
    { id: 'phase-de-la-lune', famille: F, titre: 'Phase de la lune', quand: 'Une nuit de jeu avec la vraie lune du jour : croissant, quartier, pleine lune.',
      resume: 'phaseLune(date) renvoie { age (jours depuis la nouvelle lune, 0 à 29,5), illuminee (0 à 1), nom }. Noms : nouvelle lune, premier croissant, premier quartier, gibbeuse croissante, pleine lune, gibbeuse décroissante, dernier quartier, dernier croissant.',
      appliquer: function (date) {
        var P = 29.530588861, jd = (date || new Date()).getTime() / 86400000 + 2440587.5, age = (((jd - 2451550.1) % P) + P) % P, nom = age < 1.84566 ? 'nouvelle lune' : age < 5.53699 ? 'premier croissant' : age < 9.22831 ? 'premier quartier' : age < 12.91963 ? 'gibbeuse croissante' : age < 16.61096 ? 'pleine lune' : age < 20.30228 ? 'gibbeuse décroissante' : age < 23.99361 ? 'dernier quartier' : age < 27.68493 ? 'dernier croissant' : 'nouvelle lune';
        return { age: age, illuminee: (1 - Math.cos(2 * Math.PI * age / P)) / 2, nom: nom };
      } },
    { id: 'saison-reunionnaise', famille: F, titre: 'Saison chaude ou fraîche', quand: 'Adapter décor, météo et vêtements des personnages à la saison réelle de l\'île.',
      resume: 'saison(date) renvoie { nom, austral } : de novembre à avril "saison chaude et humide" (été austral) ; de mai à octobre "saison fraîche et sèche" (hiver austral).',
      appliquer: function (d) { var m = local(d).mois, chaud = m >= 11 || m <= 4; return { nom: chaud ? 'saison chaude et humide' : 'saison fraîche et sèche', austral: chaud ? 'été austral' : 'hiver austral' }; } },
    { id: 'saison-cyclonique', famille: F, titre: 'Saison cyclonique', quand: 'Un jeu sur les cyclones : savoir si l\'on est dans la saison officielle et au maximum de la menace.',
      resume: 'saisonCyclonique(date) renvoie { dansSaison, menaceMax, officielle } : la saison officielle va du 15 novembre au 30 avril ; la menace est maximale de janvier à mars (source : Météo-France à La Réunion).',
      appliquer: function (d) { var l = local(d), dans = (l.mois === 11 && l.jour >= 15) || l.mois === 12 || l.mois <= 3 || l.mois === 4; return { dansSaison: dans, menaceMax: l.mois >= 1 && l.mois <= 3, officielle: 'du 15 novembre au 30 avril' }; } },
    { id: 'communes-de-la-reunion', famille: F, titre: 'Les 24 communes', quand: 'Un jeu de géographie ou de placement : liste officielle et reconnaissance d\'un nom, avec ou sans accent.',
      resume: 'communes(nom) : sans argument renvoie les 24 communes ; avec un nom renvoie true si c\'est une commune (accents, majuscules, tirets et apostrophes ignorés).',
      appliquer: function (nom) { if (nom === undefined) return COMMUNES.slice(); var n = normaliser(nom); return COMMUNES.some(function (c) { return normaliser(c) === n; }); } },
    { id: 'etage-selon-altitude', famille: F, titre: 'Étage de végétation selon l\'altitude', quand: 'Placer les bonnes plantes au bon endroit sur la carte : canne en bas, brandes en haut.',
      resume: 'etage(altitudeM) renvoie { nom, exemples } : moins de 600 m "littoral et bas" (canne à sucre, letchi, manguier) ; 600 à 1200 "mi-pentes" (géranium) ; 1200 à 2000 "Hauts" (tamarin des Hauts) ; au-delà "haute montagne" (brandes). Repères de jeu : à faire valider pour un contenu pédagogique.',
      appliquer: function (alt) { return alt < 600 ? { nom: 'littoral et bas', exemples: ['canne à sucre', 'letchi', 'manguier'] } : alt < 1200 ? { nom: 'mi-pentes', exemples: ['géranium'] } : alt < 2000 ? { nom: 'Hauts', exemples: ['tamarin des Hauts'] } : { nom: 'haute montagne', exemples: ['brandes'] }; } },
    { id: 'temperature-selon-altitude', famille: F, titre: 'Température selon l\'altitude', quand: 'Plus on monte, plus il fait frais : de la plage au Piton des Neiges.',
      resume: 'temperatureAltitude(tempAuNiveauDeLaMer, altitudeM) renvoie la température en degrés : on perd 0,65 degré par 100 mètres (gradient standard).',
      appliquer: function (t0, alt) { return t0 - 0.0065 * alt; } },
    { id: 'sommets-de-l-ile', famille: F, titre: 'Les sommets de l\'île', quand: 'Quiz et cartes : les deux grands volcans et leurs altitudes.',
      resume: 'sommets() renvoie [{ nom, altitude, note }] : Piton des Neiges 3070 m (3069 à 3071 m selon les sources) et Piton de la Fournaise 2632 m (2631 m selon l\'INSEE). Le plus haut est le premier.',
      appliquer: function () { return [{ nom: 'Piton des Neiges', altitude: 3070, note: '3 069 à 3 071 m selon les sources, 3 070 m le plus courant' }, { nom: 'Piton de la Fournaise', altitude: 2632, note: '2 631 m selon l\'INSEE, 2 632 m le plus courant' }]; } },
    { id: 'fetes-et-jours-feries', famille: F, titre: 'Fêtes et jours fériés fixes', quand: 'Décor et événements du jeu qui suivent le calendrier (20 décembre, Noël, fête nationale).',
      resume: 'prochaineFete(date) renvoie { nom, jour, mois, dansJours } pour la prochaine fête à date fixe (jours fériés français dont l\'abolition de l\'esclavage le 20 décembre). Les fêtes mobiles ne sont pas incluses.',
      appliquer: function (d) {
        var l = local(d), auj = Date.UTC(l.annee, l.mois - 1, l.jour), best = null;
        FETES.forEach(function (f) { var t = Date.UTC(l.annee, f[0] - 1, f[1]); if (t < auj) t = Date.UTC(l.annee + 1, f[0] - 1, f[1]); var j = Math.round((t - auj) / 86400000); if (!best || j < best.dansJours) best = { nom: f[2], jour: f[1], mois: f[0], dansJours: j }; });
        return best;
      } },
    { id: 'jour-de-la-semaine', famille: F, titre: 'Jour de la semaine', quand: 'Un défi du jour ou un marché forain qui change selon le jour réel.',
      resume: 'jourSemaine(date) renvoie le nom français du jour à l\'heure de La Réunion : "lundi", "mardi", ...',
      appliquer: function (d) { return JOURS[local(d).jourSemaine]; } },
    { id: 'moment-de-la-journee', famille: F, titre: 'Moment de la journée', quand: 'Choisir ambiance et musique selon l\'aube, le matin, l\'après-midi, le soir ou la nuit.',
      resume: 'periodeJour(heureDecimale, leverDecimal, coucherDecimal) (6 et 18 par défaut) renvoie "aube", "matin", "midi", "apres-midi", "soir" ou "nuit".',
      appliquer: function (h, lev, cou) { lev = lev == null ? 6 : lev; cou = cou == null ? 18 : cou; return h >= lev - 0.75 && h < lev + 0.5 ? 'aube' : h >= lev + 0.5 && h < 11.5 ? 'matin' : h >= 11.5 && h < 14 ? 'midi' : h >= 14 && h < cou - 1 ? 'apres-midi' : h >= cou - 1 && h < cou + 0.75 ? 'soir' : 'nuit'; } },
    { id: 'couleurs-du-ciel', famille: F, titre: 'Couleurs du ciel selon l\'heure', quand: 'Un ciel qui passe de la nuit bleue à l\'aube dorée, au plein jour et au coucher orangé.',
      resume: 'couleurCiel(heureDecimale) renvoie { haut, bas } en "#rrggbb" : dégradé du ciel interpolé entre des repères horaires. 0 h et 24 h donnent les mêmes couleurs.',
      appliquer: function (h) { h = ((h % 24) + 24) % 24; var i = 0; while (i < CIEL.length - 2 && h > CIEL[i + 1][0]) i++; var a = CIEL[i], b = CIEL[i + 1], t = (h - a[0]) / (b[0] - a[0]); return { haut: melange(a[1], b[1], t), bas: melange(a[2], b[2], t) }; } },
    { id: 'vent-dominant', famille: F, titre: 'Vent dominant : l\'alizé', quand: 'Orienter les nuages, les palmes et les vagues dans le sens habituel du vent.',
      resume: 'ventDominant() renvoie { de, degres } : l\'alizé souffle le plus souvent de l\'est à l\'est-sud-est (110 degrés). Repère de jeu, pas une prévision.',
      appliquer: function () { return { de: 'est-sud-est', degres: 110 }; } },
    { id: 'maree-simple', famille: F, titre: 'Marée simple', quand: 'Un lagon dont le niveau monte et descend doucement au fil de la journée.',
      resume: 'maree(date, amplitudeM) renvoie le niveau en mètres autour de 0 (amplitude 0,25 m par défaut) avec la période de 12,42 heures de la marée lunaire principale. Approximation de jeu, pas une annonce de marée.',
      appliquer: function (d, amp) { var h = (d || new Date()).getTime() / 3600000; return (amp == null ? 0.25 : amp) * Math.sin(2 * Math.PI * h / 12.4206012); } },
    { id: 'distance-en-km', famille: F, titre: 'Distance entre deux lieux', quand: 'Mesurer à vol d\'oiseau entre deux communes, deux sommets, deux points de la carte.',
      resume: 'distanceKm({ lat, lon }, { lat, lon }) renvoie la distance en kilomètres sur la sphère terrestre (formule de haversine, rayon moyen 6371 km).',
      appliquer: distanceKm },
    { id: 'cap-et-rose-des-vents', famille: F, titre: 'Direction d\'un lieu à l\'autre', quand: 'Une boussole ou un indice « le lagon est au nord-ouest d\'ici ».',
      resume: 'cap(a, b) avec { lat, lon } renvoie { degres (0 = nord, sens des aiguilles), rose } où rose est l\'un des 16 noms français (nord, nord-nord-est, ..., nord-nord-ouest).',
      appliquer: function (a, b) { var p1 = a.lat * RAD, p2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD, y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl), d = (Math.atan2(y, x) * DEG + 360) % 360; return { degres: d, rose: ROSE[Math.round(d / 22.5) % 16] }; } },
    { id: 'carte-de-l-ile', famille: F, titre: 'Latitude et longitude vers l\'écran', quand: 'Placer une commune, un sommet ou un joueur au bon endroit sur une carte dessinée de l\'île.',
      resume: 'p = projection({ x, y, l, h }) ; p.versEcran(lat, lon) renvoie { x, y } ; p.depuisEcran(x, y) fait l\'inverse. Le nord est en haut, les proportions de l\'île sont respectées et centrées dans le rectangle. Cadre de l\'île : latitudes -21,39 à -20,87 et longitudes 55,21 à 55,84 (repère de rendu).',
      appliquer: projection },
    { id: 'echelle-de-la-carte', famille: F, titre: 'Échelle de la carte', quand: 'Afficher une petite règle « 5 km » exacte sur la carte.',
      resume: 'echelleKm(rect, largeurSouhaiteePx) (120 px par défaut) renvoie { kmParPixel, barre: { km, px } } : la plus grande longueur ronde (1, 2, 5, 10, 20 km) qui tient dans la largeur souhaitée, avec sa largeur en pixels.',
      appliquer: function (rect, souhaite) {
        var p = projection(rect), kmPx = 111.195 / p.echelle, cible = kmPx * (souhaite || 120), nets = [1, 2, 5, 10, 20, 50], km = nets[0];
        nets.forEach(function (n) { if (n <= cible) km = n; }); return { kmParPixel: kmPx, barre: { km: km, px: km / kmPx } };
      } },
    { id: 'nom-de-lieu-normalise', famille: F, titre: 'Reconnaître un nom de lieu écrit de plusieurs façons', quand: 'Une réponse tapée « saint pierre », « SAINT-PIERRE » ou « Saint-Pierre » doit compter pareil.',
      resume: 'normaliser(nom) renvoie le nom sans accents, en minuscules, avec tirets et apostrophes remplacés par des espaces. "Saint-Pierre", "saint pierre" et "SAINT–PIERRE" donnent la même chose. (Les abréviations comme "St" ne sont pas développées.)',
      appliquer: normaliser }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
