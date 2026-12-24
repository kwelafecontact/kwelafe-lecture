/* KwFX Voyages 1.0 (KwFX_VOYAGES, 23 décembre 2026) : le voyage des graines et du pollen de La Réunion.
   Calcul pur, testé sous Node, même tirage = même voyage. Cinq porteurs : le vent, les oiseaux, la roussette noire, la mer, les visiteurs des fleurs.
     KwFX_VOYAGES.vent({ graine: 'spore', force: 4, haut: 5, toit: 11.4, feuilles: 5.1 })   // chaque graine : { x, z, d, t, piste }
     KwFX_VOYAGES.oiseau({ qui: 'merle' })  ;  .roussette({ taille: 3 })  ;  .mer({ de: 'maurice', graine: 'patate' })  ;  .pollen({ qui: 'oiseau' | 'grillon' | 'personne' })
     KwFX_VOYAGES.porteurs(diametre)        // qui peut encore porter un fruit de cette taille, et qui le pouvait avant
     KwFX_VOYAGES.controle()                // chaque mesure publiée à côté du calcul
   Chaque valeur est « source », « calcul » ou « repère ». Ce n'est pas une prévision. Aucun lieu précis n'est donné pour une plante rare. */
(function (global) {
  'use strict';
  var VERSION = '1.0', PI = Math.PI, G = 9.81, AIR = 1.17;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function alea(g) { var s = g | 0; return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function normale(r) { return Math.sqrt(-2 * Math.log(1 - r() * .9999999)) * Math.cos(2 * PI * r()); }
  function autour(r, mediane, etale) { return mediane * Math.exp(etale * normale(r)); }
  function rang(L, p) { if (!L.length) return 0; var q = L.slice().sort(function (a, b) { return a - b; }), i = p * (q.length - 1), k = Math.floor(i); return q[k] + (q[Math.min(q.length - 1, k + 1)] - q[k]) * (i - k); }
  function resume(L) { return { n: L.length, mediane: rang(L, .5), dixieme: rang(L, .1), neuf: rang(L, .9), rare: rang(L, .99), max: L.length ? Math.max.apply(null, L) : 0 }; }

  var SRC = {
    fougere: 'Vitesse de chute de spores de fougères, American Journal of Botany, 2022', orchidee: 'Vitesse de chute de 45 orchidées, Seed Science Research, 2016', wald: 'Katul et al., The American Naturalist, 2005',
    bulbul: 'Bulbuls suivis à Hong Kong, Plant Ecology, 2006', caledonie: 'Bulbul à ventre rouge en Nouvelle-Calédonie, 2018', zost: 'Oiseaux à lunettes d\'Australie et d\'Hawaï (plusieurs études)', albert: 'Albert, Flores et Strasberg, Journal of Ecology, 2020 (La Réunion)', albert2: 'Albert et al., 2021 (La Réunion et Maurice)',
    rufus: 'Roussette de Madagascar, PLoS ONE, 2017', pterop: 'Chauves-souris frugivores, Frontiers in Ecology and Evolution, 2021', bouche: 'Graines portées en bouche, Functional Ecology, 2024', niger: 'Roussette noire suivie à Maurice, Movement Ecology, 2019',
    ipomoea: 'Graines de patate à Durand, PLoS ONE, 2014', scaevola: 'Fruits de manioc marron bord de mer, Ecology, 1969', courant: 'Bouées dérivantes, Lumpkin et Johnson, 2013', strie: 'Micheneau, Fournel et Pailler, Annals of Botany, 2006 (La Réunion)', cadet: 'Micheneau et al., Annals of Botany, 2010 (La Réunion)', repere: 'repère, à faire relire'
  };

  /* ================================================================ le vent ================================================================ */
  /* vitesse de chute dans l'air calme (m/s) ; pour les gros, elle vient du poids et de la taille */
  function chute(masse, aire, cx) { return Math.sqrt(2 * masse * G / (AIR * cx * aire)); }
  var GRAINES = {
    spore: { nom: 'Spore de fanjan', latin: 'Alsophila', v: .047, preuve: 'source', src: SRC.fougere, taille: 'environ 0,04 mm', haut: 5, dit: 'Une poussière. Un fanjan en lâche des millions. La vitesse de chute est celle d\'une cousine d\'Amérique.' },
    orchidee: { nom: 'Graine d\'orchidée', latin: 'Angraecum', v: .2, preuve: 'source', src: SRC.orchidee, taille: 'moins d\'un millimètre', haut: 4, dit: 'Un filet d\'air autour d\'un embryon minuscule. Sans réserve de nourriture, elle a besoin d\'un champignon pour lever.' },
    aile: { nom: 'Capsule ailée du bois d\'arnette', latin: 'Dodonaea viscosa', v: chute(3e-5, PI * .009 * .009, 1.3), preuve: 'repere', src: SRC.repere, taille: 'environ 18 mm', haut: 3, dit: 'Trois ailes de papier. Elle tourne en tombant et roule sur le sol. Son poids est un repère.' },
    natte: { nom: 'Fruit du petit natte', latin: 'Labourdonnaisia calophylloides', v: chute(.012, PI * .0125 * .0125, .5), preuve: 'calcul', src: SRC.repere, taille: 'environ 25 mm', haut: 14, dit: 'Trop lourd pour le vent. Il tombe au pied de l\'arbre et attend un animal. Son poids est un repère.' }
  };
  /* l'air de la forêt : lent sous les feuilles, rapide au-dessus, plein de tourbillons */
  function air(o) {
    var H = o.toit || 11.4, F = o.feuilles || 5.1, U = o.force == null ? 4 : o.force, us = .335 * U, a = .5 * F, d = .67 * H, z0 = .1 * H, uH = us / .4 * Math.log((H - d) / z0);
    return { H: H, vent: function (z) { return z >= H ? us / .4 * Math.log((z - d) / z0) : uH * Math.exp(-a * (1 - Math.max(0, z) / H)); },
      agite: function (z) { return z >= H ? 1.25 * us : Math.max(.04 * us + .004, 1.25 * us * Math.exp(-2.4 * (1 - Math.max(0, z) / H))); },
      memoire: function (z) { return z >= H ? .4 * (z - d) / Math.max(.02, 1.25 * us) : .4 * (H - d) / Math.max(.02, 1.25 * us) * (.35 + .65 * Math.max(0, z) / H); } };
  }
  function vent(o) {
    o = o || {}; var g = GRAINES[o.graine || 'spore'], v = o.v || g.v, r = alea(o.tirage || 11), n = o.n || 600, h0 = o.haut || g.haut, A = o.air || air(o), L = [], LOIN = o.loin || 20000, i;
    for (i = 0; i < n; i++) {
      var x = 0, y = h0, z = 0, w = A.agite(h0) * normale(r), u2 = 0, l2 = 0, t = 0, P = i < (o.pistes == null ? 60 : o.pistes) ? [[0, h0, 0, 0]] : null, pas = 0, sort = false, top = h0, lourd = v > 2, tau = v / G, hx = 0;
      while (y > 0 && x * x + z * z < LOIN * LOIN && pas < 40000) {
        var T = A.memoire(y), dt = Math.min(.1 * T, .25 * Math.max(.4, y) / (v + A.agite(y) + .01), 4), s = A.agite(y), e = .05 * A.H * .2, s2 = A.agite(y + e), s1 = A.agite(Math.max(0, y - e)), ds = (s2 * s2 - s1 * s1) / (y - e < 0 ? y + e : 2 * e), k = Math.sqrt(2 * dt / T), Um = A.vent(y);
        w += -w * dt / T + .5 * ds * (1 + w * w / (s * s)) * dt + s * k * normale(r); w = borne(w, -4 * s, 4 * s); u2 += -u2 * dt / T + 1.7 * s * k * normale(r); l2 += -l2 * dt / T + 1.5 * s * k * normale(r);
        if (lourd) dt = Math.min(dt, .04); hx = lourd ? hx + (Um + u2 - hx) * Math.min(1, dt / tau) : Um + u2;   /* un gros fruit a de l'élan : il lui faut du temps pour prendre la vitesse du vent et celle de sa chute */
        var dy = (w * (lourd ? Math.min(1, dt / tau) : 1) - (lourd ? v * Math.tanh((t + dt) / tau) : v)) * dt, f = y + dy < 0 ? y / -dy : 1; x += hx * dt * f; z += l2 * dt * f; y += dy * f; t += dt * f; pas++; if (y > A.H && y > h0 + .5) sort = true; if (y > top) top = y; if (f < 1) y = 0;
        if (P && t - P[P.length - 1][3] > (P.length < 200 ? .35 : 4) && P.length < 900) P.push([x, Math.max(0, y), z, t]);
      }
      if (P) P.push([x, Math.max(0, y), z, t]); L.push({ x: x, z: z, d: Math.hypot(x, z), t: t, sort: sort, top: top, vole: y > 0, piste: P });
    }
    var D = L.map(function (q) { return q.d; }); return { quoi: 'vent', graine: g, v: v, haut: h0, voyages: L, distances: D, resume: resume(D), sortent: L.filter(function (q) { return q.sort; }).length / n, pied: D.filter(function (d) { return d < 5; }).length / n, air: A };
  }

  /* ================================================================ les oiseaux ================================================================ */
  /* il mange, il va de perchoir en perchoir, la graine sort au bout d'un moment. gosier : le plus gros fruit avalé (mm) */
  var OISEAUX = {
    merle: { nom: 'Merle péi', latin: 'Hypsipetes borbonicus', gosier: 13, garde: 28, etale: .50, pause: 2.6, saut: 20, chez: 105, preuve: 'source', src: SRC.albert, dit: 'Avec ses 55 grammes, c\'est le plus gros mangeur de fruits qui reste parmi les oiseaux de l\'île. Il avale un fruit de 13 mm au plus.' },
    lunettes: { nom: 'Zoizo blanc', latin: 'Zosterops borbonicus', gosier: 6, garde: 16, etale: .45, pause: .8, saut: 11, chez: 85, preuve: 'repere', src: SRC.zost, dit: 'Il vit en petites bandes et prend les plus petites baies. La taille qu\'il avale est un repère.' }
  };
  function oiseau(o) {
    o = o || {}; var q = OISEAUX[o.qui || 'merle'], r = alea(o.tirage || 23), n = o.n || 600, L = [], i, fr = o.fruit || 7; if (fr > q.gosier) return { quoi: 'oiseau', qui: q, fruit: fr, refuse: true, voyages: [], distances: [], resume: resume([]), pied: 1 };
    for (i = 0; i < n; i++) {
      var cx = normale(r) * q.chez * .45, cz = normale(r) * q.chez * .45, x = 0, z = 0, t = 0, garde = autour(r, q.garde, q.etale), P = [[0, 0, 0]], a, s, ok = false;
      while (t < garde) { t += -Math.log(1 - r()) * q.pause; if (t >= garde) break; var tx = cx - x, tz = cz - z, l = Math.hypot(tx, tz) || 1, tire = Math.min(1.6, l / q.chez); a = Math.atan2(normale(r) + tz / l * tire, normale(r) + tx / l * tire); s = autour(r, q.saut, .7); x += Math.cos(a) * s; z += Math.sin(a) * s; t += s / 7 / 60; P.push([x, z, t]); }
      L.push({ x: x, z: z, d: Math.hypot(x, z), t: garde, piste: P });
    }
    var D = L.map(function (w) { return w.d; }); return { quoi: 'oiseau', qui: q, fruit: fr, voyages: L, distances: D, resume: resume(D), pied: D.filter(function (d) { return d < 5; }).length / n, garde: resume(L.map(function (w) { return w.t; })) };
  }

  /* ================================================================ la roussette noire ================================================================ */
  var AVALE = 4.5;   /* mm : au-delà, la graine est recrachée ou portée en bouche */
  function roussette(o) {
    o = o || {}; var r = alea(o.tirage || 37), n = o.n || 600, taille = o.taille || 3, L = [], i, avale = taille <= AVALE;
    for (i = 0; i < n; i++) { var d, t, a = 2 * PI * r(), quoi;
      if (avale) { t = r() < .04 ? 300 + 1100 * r() : autour(r, 27, .8); var x = 0, z = 0, m = -Math.log(1 - r()) * 34, b0 = 2 * PI * r(), cx = Math.cos(b0) * 3000, cz = Math.sin(b0) * 3000; /* elle tourne entre quelques arbres, dans un rayon de quelques kilomètres */ while (m < t) { var b = 2 * PI * r(), l = 1400 + 3400 * r(); x = cx + Math.cos(b) * l; z = cz + Math.sin(b) * l; m += 9 + -Math.log(1 - r()) * 55; } if (!x) { d = 9 * Math.sqrt(r()); x = Math.cos(a) * d; z = Math.sin(a) * d; } L.push({ x: x, z: z, d: Math.hypot(x, z), t: t, quoi: 'avalée' }); }
      else { if (r() < .70) { d = 7 * Math.sqrt(r()); quoi = 'sous l\'arbre'; } else { d = Math.min(1800, 7 + autour(r, 22, 1.45)); quoi = 'emportée'; } L.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, d: d, t: 2 + d / 480, quoi: quoi }); } }
    var D = L.map(function (w) { return w.d; }); return { quoi: 'roussette', avale: avale, taille: taille, voyages: L, distances: D, resume: resume(D), pied: D.filter(function (w) { return w < 10; }).length / n };
  }
  /* qui peut porter un fruit de ce diamètre ? */
  var PORTEURS = [
    { id: 'lunettes', nom: 'Zoizo blanc et zoizo vert', max: 6, vit: 'oui', preuve: 'repere' }, { id: 'merle', nom: 'Merle péi', max: 13, vit: 'oui', preuve: 'source' },
    { id: 'roussette', nom: 'Roussette noire', max: 70, vit: 'peu', preuve: 'source', dit: 'Disparue de l\'île vers 1800, revenue en petit nombre. Son dortoir reste secret.' },
    { id: 'pigeons', nom: 'Pigeons et founingo', max: 30, vit: 'non', preuve: 'repere' }, { id: 'perroquets', nom: 'Perroquets', max: 35, vit: 'non', preuve: 'repere' }, { id: 'tortue', nom: 'Tortue terrestre géante', max: 60, vit: 'non', preuve: 'repere' }];
  function porteurs(mm) { return PORTEURS.map(function (p) { return Object.assign({ peut: mm <= p.max }, p); }); }

  /* ================================================================ la mer ================================================================ */
  var FLOTTE = {
    patate: { nom: 'Patate à Durand', latin: 'Ipomoea pes-caprae', jours: 90, preuve: 'source', src: SRC.ipomoea, prise: .010, dit: 'Une petite bille de velours brun, creuse à l\'intérieur. Elle flotte plus de quatre-vingt-dix jours.' },
    manioc: { nom: 'Manioc marron bord de mer', latin: 'Scaevola taccada', jours: 120, preuve: 'source', src: SRC.scaevola, prise: .008, dit: 'Un fruit blanc à l\'écorce de liège. Après cent vingt jours en mer, la graine lève encore.' },
    coco: { nom: 'Coco', latin: 'Cocos nucifera', jours: 110, preuve: 'repere', src: SRC.repere, prise: .022, dit: 'Sa bourre garde l\'air. Il dépasse de l\'eau et prend le vent. Les études ne s\'accordent pas sur la durée. Sur nos plages, presque tous ont été plantés.' },
    letchi: { nom: 'Letchi', latin: 'Litchi chinensis', jours: 2, preuve: 'repere', src: SRC.repere, prise: .004, dit: 'Il coule ou pourrit en quelques jours. Aucun letchi n\'est venu tout seul : ce sont des hommes qui l\'ont apporté.' }
  };
  var ILE = [55.53, -21.12], KM = 111.2, DEPARTS = { maurice: ['Maurice', 57.35, -20.45], rodrigues: ['Rodrigues', 63.30, -19.75], chagos: ['Chagos', 72.2, -7.4], madagascar: ['Madagascar', 49.9, -18.2], java: ['Java', 109.0, -8.8], reunion: ['La Réunion', 55.25, -21.2] };
  /* le courant moyen, en mètres par seconde : large tapis vers l'ouest, le plus rapide vers 12° sud, retour vers l'est tout au sud */
  function courant(lon, lat) { var c = Math.exp(-Math.pow((lat + 12) / 5, 2)), m = Math.exp(-Math.pow((lat + 19) / 5, 2)), s = 1 / (1 + Math.exp((lat + 29) / 1.5)); return [-.22 * c - .085 * m + .06 * s, -.022]; }
  function alize(lon, lat) { var k = Math.exp(-Math.pow((lat + 17) / 9, 2)); return [-5.8 * k, 2.4 * k]; }
  function mer(o) {
    o = o || {}; var f = FLOTTE[o.graine || 'patate'], D0 = DEPARTS[o.de || 'maurice'], r = alea(o.tirage || 51), n = o.n || 1500, J = o.jours || f.jours, PAS = .5, S = PAS * 86400, m = Math.round(J / PAS), terre = o.terre, L = [], arr = 0, tps = [], i, k, part = o.de === 'reunion', plus = Infinity, touche = {};
    for (i = 0; i < n; i++) { var x = D0[1] + (r() - .5) * .3, y = D0[2] + (r() - .5) * .3, a = .12 * normale(r), b = .12 * normale(r), P = i < 90 ? [[x, y]] : null, fin = null, q = Math.exp(-PAS / 4), v = .12 * Math.sqrt(1 - q * q);
      for (k = 1; k <= m; k++) { var c = courant(x, y), w = alize(x, y); a = a * q + v * normale(r); b = b * q + v * normale(r); x += (c[0] + a + f.prise * w[0]) * S / 1000 / (KM * Math.cos(y * PI / 180)); y += (c[1] + b + f.prise * w[1]) * S / 1000 / KM; if (P && k % 4 === 0) P.push([x, y]);
        var d = Math.hypot((x - ILE[0]) * KM * .933, (y - ILE[1]) * KM); if (d < plus) plus = d; if (!part && d < 45) { fin = 'ile'; arr++; tps.push(k * PAS); break; } if (terre && k > 8 && terre(x, y)) { fin = 'terre'; touche[x < 51 && x > 43 && y < -11.5 && y > -26 ? 'Madagascar' : 'une autre côte'] = (touche[x < 51 && x > 43 && y < -11.5 && y > -26 ? 'Madagascar' : 'une autre côte'] || 0) + 1; break; } }
      if (P) P.push([x, y]); L.push({ x: x, y: y, fin: fin || 'coule', jours: k * PAS, piste: P }); }
    return { quoi: 'mer', graine: f, de: D0, voyages: L, arrivent: arr / n, jours: resume(tps), pres: plus, distance: Math.hypot((D0[1] - ILE[0]) * KM * .933, (D0[2] - ILE[1]) * KM), touche: touche, n: n };
  }

  /* ================================================================ le pollen ================================================================ */
  /* une saison de fleurs, jour par jour : le visiteur entre dans une fleur, repart avec le pollen, en laisse dans une autre */
  var VISITEURS = {
    oiseau: { nom: 'Le zoizo blanc', plante: 'Angrec strié', latin: 'Angraecum striatum', bete: 'Zosterops borbonicus', heure: 9, visites: .28, sonde: 3.0, prend: .70, pose: .45, loin: 9, sec: [9, 27], preuve: 'source', src: SRC.strie, dit: 'Il se perche sur la tige des fleurs et boit le nectar, surtout entre 8 h 30 et 9 h 30. Le pollen, collé en deux petites boules, repart sur lui.' },
    grillon: { nom: 'Le grillon des orchidées', plante: 'Angrec de Cadet', latin: 'Angraecum cadetii', bete: 'Glomeremus orchidophilus', heure: 21, visites: .28, sonde: 2.6, prend: .50, pose: .25, loin: 2.2, sec: [3, 41], preuve: 'source', src: SRC.cadet, dit: 'Il grimpe la nuit le long des feuilles, guidé par ses longues antennes. Il enfonce la tête dans la fleur. C\'est le premier grillon au monde que l\'on ait vu porter du pollen.' },
    personne: { nom: 'Personne', plante: 'Une fleur protégée par un filet', latin: '', bete: '', heure: 9, visites: 0, sonde: 0, prend: 0, pose: 0, loin: 1, sec: [0, 0], preuve: 'source', src: SRC.strie, dit: 'Les chercheurs ont enfermé des fleurs dans un filet. Aucune n\'a donné de fruit : cette orchidée ne se débrouille pas seule.' }
  };
  function pollen(o) {
    o = o || {}; var q = VISITEURS[o.qui || 'oiseau'], r = alea(o.tirage || 71), N = o.plantes || 60, J = 56, P = [], F = [], i, j, k, V = [], C = 32;
    for (i = 0; i < N; i++) P.push({ x: C * r() - C / 2, z: C * r() - C / 2, fl: [] });
    P.forEach(function (p, a) { var nb = 3 + Math.floor(5 * r()), s = 6 + 26 * r(); for (var b = 0; b < nb; b++) { var f = { p: a, ouvre: s + b * 1.6 + 2 * r(), dure: 14, pris: 0, recu: 0, de: null }; p.fl.push(f); F.push(f); } });
    var charge = [], ici = null, D = [], freq = q.visites * N / 7;
    for (j = 0; j < J; j++) { var nv = Math.floor(freq * 2.0 + r()); for (k = 0; k < nv; k++) {
      var best = null, bn = 1e9; P.forEach(function (p, a) { var ouv = p.fl.filter(function (f) { return j >= f.ouvre && j < f.ouvre + f.dure; }).length; if (!ouv || a === ici) return; var d = ici == null ? 10 * r() : Math.hypot(p.x - P[ici].x, p.z - P[ici].z); d = -Math.log(1 - r()) * (1 + Math.pow(d / q.loin, 2)) / ouv; if (d < bn) { bn = d; best = a; } }); if (best == null) continue; ici = best;
      var fl = P[best].fl.filter(function (f) { return j >= f.ouvre && j < f.ouvre + f.dure; }), ns = Math.max(1, Math.min(fl.length, Math.round(q.sonde + normale(r)))); V.push({ jour: j, plante: best, fleurs: ns });
      for (var s2 = 0; s2 < ns; s2++) { var f = fl[Math.floor(r() * fl.length)]; if (charge.length && !f.recu && r() < q.pose) { var c = charge.shift(); f.recu = 1; f.de = c; D.push(Math.hypot(P[c].x - P[best].x, P[c].z - P[best].z)); } if (!f.pris && r() < q.prend) { f.pris = 1; charge.push(best); if (charge.length > 4) charge.shift(); } } } }
    var nf = F.length, fr = 0; F.forEach(function (f) { f.fruit = f.recu && r() < .80; if (f.fruit) fr++; });
    return { quoi: 'pollen', qui: q, plantes: P, fleurs: F, visites: V, distances: D, resume: resume(D), pris: F.filter(function (f) { return f.pris; }).length / nf, recu: F.filter(function (f) { return f.recu; }).length / nf, fruits: fr / nf, meme: D.length ? D.filter(function (d) { return d < .01; }).length / D.length : 0 };
  }

  /* ================================================================ les mesures en face ================================================================ */
  function controle() {
    var L = [], m = oiseau({ qui: 'merle', n: 1500 }), z = oiseau({ qui: 'lunettes', n: 1500, fruit: 5 }), p = roussette({ taille: 3, n: 1500 }), b = roussette({ taille: 20, n: 1500 }), loin = p.voyages.filter(function (v) { return v.t > 24 && v.t < 280; }), so = moyenne('oiseau'), sg = moyenne('grillon');
    function moyenne(q) { var s = { pris: 0, recu: 0, fruits: 0 }, i; for (i = 0; i < 12; i++) { var x = pollen({ qui: q, tirage: 100 + i * 7 }); s.pris += x.pris / 12; s.recu += x.recu / 12; s.fruits += x.fruits / 12; } return s; }
    function met(quoi, unite, min, max, calcul, de, usage) { L.push({ quoi: quoi, unite: unite, min: min, max: max, calcul: calcul, de: de, usage: usage, dedans: calcul >= min && calcul <= max }); }
    met('Merle : distance de la moitié des graines', 'm', 40, 131, m.resume.mediane, SRC.bulbul + ' ; ' + SRC.caledonie, 'réglage'); met('Merle : temps dans le ventre', 'min', 15, 41, m.garde.mediane, SRC.caledonie, 'réglage'); met('Zoizo blanc : temps dans le ventre', 'min', 6, 33, z.garde.mediane, SRC.zost, 'réglage');
    met('Roussette : grosses graines laissées sous l\'arbre', '%', .70, 1, b.pied, SRC.pterop, 'réglage'); met('Roussette : graines portées en bouche, le plus loin', 'm', 400, 1800, b.resume.max, SRC.bouche, 'contrôle'); met('Roussette : petites graines, le plus loin', 'km', 3, 24, p.resume.max / 1000, SRC.pterop, 'contrôle');
    met('Angrec strié : fleurs dont le pollen est parti', '%', .55, .67, so.pris, SRC.strie, 'réglage'); met('Angrec strié : fleurs qui ont reçu du pollen', '%', .41, .52, so.recu, SRC.strie, 'réglage');
    met('Angrec de Cadet : pollen parti', '%', .42, .51, sg.pris, SRC.cadet, 'réglage'); met('Angrec de Cadet : pollen reçu', '%', .24, .31, sg.recu, SRC.cadet, 'réglage'); met('Angrec de Cadet : fleurs devenues fruits', '%', .187, .247, sg.fruits, SRC.cadet, 'réglage');
    met('Courant le plus rapide, vers 12° sud', 'cm/s', 20, 24, -courant(70, -12)[0] * 100, SRC.courant, 'réglage'); return L;
  }
  function voulu() { try { return new URLSearchParams(location.search).get('voyages') !== '0'; } catch (e) { return true; } }
  var SAVOIR = {
    sujet: 'le voyage des graines et du pollen', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-voyages.js',
    resume: 'Comment les plantes de La Réunion se déplacent : le vent suivi tourbillon par tourbillon, le merle et le zoizo blanc de perchoir en perchoir, la roussette, la mer et ses courants, le pollen porté par le zoizo blanc et par le grillon des orchidées. Calcul pur, chaque mesure publiée à côté.',
    quand: ['graine', 'pollen', 'pollinisation', 'dispersion', 'fruits et oiseaux', 'flottaison en mer', 'colonisation de l\'île', 'orchidée'],
    regles: ['Un fruit de plus de 13 mm n\'entre pas dans le bec du merle : dire qui portait les gros fruits avant, et qui reste.', 'Une spore se compte en centimètres par seconde, un gros fruit en mètres : la vitesse de chute décide du voyage.', 'La moitié des graines reste près de l\'arbre ; ce sont les rares voyages lointains qui changent une île.', 'Le courant moyen va vers l\'ouest : une graine arrive de Maurice ou de Rodrigues, presque jamais de Madagascar.', 'Ne jamais donner le lieu d\'une orchidée rare ni du dortoir de la roussette.', 'Dire quand une mesure vient d\'une espèce cousine ou d\'une autre île.'],
    pieges: ['Un marcheur au hasard dans un air inégal s\'entasse au sol sans la correction de Thomson.', 'La distance moyenne est tirée par quelques voyages : montrer la médiane et le plus loin.', 'Dans le calcul de la mer, vérifier le sens du courant avant de choisir les départs.']
  };
  var API = { version: VERSION, voulu: voulu, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, SOURCES: SRC, GRAINES: GRAINES, OISEAUX: OISEAUX, FLOTTE: FLOTTE, DEPARTS: DEPARTS, VISITEURS: VISITEURS, ILE: ILE, AVALE: AVALE, chute: chute, air: air, vent: vent, oiseau: oiseau, roussette: roussette, porteurs: porteurs, courant: courant, mer: mer, pollen: pollen, controle: controle, resume: resume, rang: rang, alea: alea };
  global.KwFX_VOYAGES = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
