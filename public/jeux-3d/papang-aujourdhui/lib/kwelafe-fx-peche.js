/*!
 * KwFX Pêche v1.1 (31 décembre 2026) : la pêche du bord, au lancer (site 'bord', technique 'lancer', E.bord)
 * v1.0 (29 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * La pêche à bord d'un bateau, en calcul pur (testé sous Node) : où l'on a le droit de pêcher, quel poisson mord, comment il tire sur la ligne, ce qu'on en fait.
 *   E.zone({ port, cote, dcp })          en mètres : où l'on est, si l'on peut y pêcher, et pourquoi
 *   E.poisson(site, rang)                le poisson suivant : espèce, longueur, poids, taille de reproduction (suite du nombre d'or, jamais de hasard)
 *   E.poids(id, cm)                      poids d'après la longueur
 *   S = E.seance({ bateau, rang })       S.lancer('traine' | 'main'), S.changer(technique), S.pas(dt, { v, site, mouliner, rendre }), S.ferrer(), S.relacher(), S.garder(), S.ranger(), S.etat
 * Rien ne presse : une touche manquée, une ligne qui casse, et on recommence. Aucun point, aucun chrono. Le poisson n'est jamais montré blessé.
 * Tailles : Ifremer (2024). Poids du thon jaune : FAO. Règles de la pêche de loisir : guide de la DMSOI (2024) ; elles peuvent changer, renvoyer au texte en vigueur.
 */
(function (global) {
  'use strict';
  var PHI = 1.618033988749895, G = 9.81;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; } function or(n, k) { return ((n + 1) * (k || .6180339887498949)) % 1; } function lisse(a, b, x) { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); } function vers(a, b, t) { return a + (b - a) * t; }

  /* a et b : poids (kg) = a x longueur à la fourche (cm) ^ b. min, max : ce qu'on tire ici ; maturite et record en cm. modele : longueur du modèle du Bestiaire en cm. nerf : force par kilo ; saut : aime sauter ; traine, main : goût pour chaque façon de pêcher */
  var ESPECES = {
    'thon-jaune': { nom: 'Thon jaune', sci: 'Thunnus albacares', fichier: ['thon-jaune'], a: 2.243e-5, b: 2.968, pPoids: 'source', maturite: 110, record: 239, min: 55, max: 165, modele: 145, nerf: 1.05, fond: 26, saut: .15, surpeche: true, dit: 'Il descend droit vers le fond, sans se fatiguer.' },
    'bonite': { nom: 'Bonite', sci: 'Katsuwonus pelamis', fichier: ['bonite'], a: 5.32e-6, b: 3.349, pPoids: 'repere', maturite: null, record: null, min: 42, max: 72, modele: 62, nerf: 1.5, fond: 9, saut: .25, dit: 'Petite et nerveuse : la ligne tremble sans arrêt.' },
    'thazard-batard': { nom: 'Thazard bâtard', sci: 'Acanthocybium solandri', fichier: ['thazard'], a: 1.6e-6, b: 3.28, pPoids: 'repere', maturite: 100, record: 238, min: 85, max: 175, modele: 155, nerf: 1.15, fond: 10, saut: .3, dit: 'Une première course très rapide, tout droit.' },
    'dorade-coryphene': { nom: 'Dorade coryphène', sci: 'Coryphaena hippurus', fichier: ['dorade-femelle', 'dorade-male'], a: 1.45e-5, b: 2.87, pPoids: 'repere', maturite: 60, record: 139, min: 48, max: 125, modele: 115, nerf: 1.1, fond: 4, saut: .9, dit: 'Elle saute hors de l\'eau en se tordant.' },
    'marlin-bleu': { nom: 'Marlin bleu', sci: 'Makaira nigricans', fichier: ['marlin-bleu'], a: 3.0e-6, b: 3.24, pPoids: 'repere', maturite: 180, record: 351, min: 150, max: 270, modele: 251, nerf: .62, fond: 14, saut: .8, surpeche: true, dit: 'Il bondit, puis tire longtemps. Il faut lui rendre de la ligne.' }
  };
  /* du bord (v1.1) : poissons de la côte du labo Lagon ; a et b : ordres de grandeur pour des poissons de même forme (repères) */
  var COTE = {
    'carangue-bleue': { nom: 'Carangue bleue', sci: 'Caranx melampygus', fichier: ['caranx-melampygus'], a: 2.0e-5, b: 2.94, pPoids: 'repere', maturite: 35, record: null, min: 24, max: 62, modele: 108, nerf: 1.5, fond: 2.4, saut: .1, dit: 'Elle file droit devant et ne se rend pas vite.' },
    'carangue-gros-yeux': { nom: 'Carangue gros yeux', sci: 'Caranx sexfasciatus', fichier: ['caranx-sexfasciatus'], a: 2.0e-5, b: 2.93, pPoids: 'repere', maturite: null, record: null, min: 22, max: 55, modele: 108, nerf: 1.4, fond: 2.4, saut: .1, menacee: true, dit: 'Elle tourne en rond et tire par à-coups.' },
    'mulet': { nom: 'Mulet boxeur', sci: 'Crenimugil crenilabis', fichier: ['crenimugil-crenilabis'], a: 1.4e-5, b: 3.0, pPoids: 'repere', maturite: null, record: null, min: 20, max: 45, modele: 108, nerf: 1.2, fond: 1.2, saut: .7, dit: 'Il saute hors de l\'eau, puis repart en surface.' },
    'gueule-pavee': { nom: 'Gueule pavée', sci: 'Monotaxis grandoculis', fichier: ['monotaxis-grandoculis'], a: 2.3e-5, b: 3.0, pPoids: 'repere', maturite: null, record: null, min: 20, max: 45, modele: 108, nerf: 1.1, fond: 3, saut: 0, dit: 'Elle cherche à rejoindre les roches du fond.' }
  };
  Object.keys(COTE).forEach(function (k) { ESPECES[k] = COTE[k]; Object.defineProperty(ESPECES, k, { value: COTE[k], enumerable: false }); });
  /* qui mord où : parts d'après les débarquements de 2023 (Ifremer) pour le large, repères ailleurs */
  var SITES = {
    cote: { nom: 'La côte', attente: [9, 20], parts: { bonite: 62, 'thazard-batard': 26, 'dorade-coryphene': 12 } },
    dcp: { nom: 'Le DCP', attente: [6, 14], parts: { 'thon-jaune': 42, 'dorade-coryphene': 30, bonite: 22, 'thazard-batard': 6 } },
    large: { nom: 'Le large', attente: [8, 18], parts: { 'thon-jaune': 42, 'dorade-coryphene': 21, 'marlin-bleu': 15, bonite: 14, 'thazard-batard': 8 } }
  };
  Object.defineProperty(SITES, 'bord', { enumerable: false, value: { nom: 'Le bord de mer', attente: [6, 16], parts: { 'carangue-bleue': 34, mulet: 28, 'gueule-pavee': 22, 'carangue-gros-yeux': 16 } } });
  /* ce que porte chaque bateau : résistance de la ligne (N), vitesse au moulinet (m/s), longueur sortie (m) */
  var BATEAUX = { barque: { ligne: 320, mouline: 1.0, sortie: 34, nom: 'canne et ligne à main' }, vedette: { ligne: 720, mouline: 1.35, sortie: 48, nom: 'canne de pêche au gros' }, palangrier: { ligne: 640, mouline: 1.2, sortie: 42, nom: 'canne à l\'arrière du pont' }, 'kayak-peche': { ligne: 190, mouline: .85, sortie: 26, nom: 'canne légère' } };
  Object.defineProperty(BATEAUX, 'bord', { enumerable: false, value: { ligne: 130, mouline: 1.25, sortie: 32, nom: 'canne à lancer' } });
  var TECH = { traine: { nom: 'La traîne', v: [1.4, 5.2], dit: 'Le leurre suit le bateau. Il avance seul, tu barres.' }, main: { nom: 'La ligne posée', v: [0, 1.4], dit: 'L\'appât descend doucement. On attend.' } };
  Object.defineProperty(TECH, 'lancer', { enumerable: false, value: { nom: 'Le lancer', v: [0, 9], prof: 2.2, dit: 'L\'appât est au fond, juste devant les roches. On attend.' } });

  function poids(id, cm) { var e = ESPECES[id]; return e.a * Math.pow(cm, e.b); }
  /* où pêcher : port = distance au ponton, cote = distance au rivage, dcp = distance à la bouée */
  function zone(o) {
    if (o.port != null && o.port < 90) return { ok: false, site: null, dit: 'Pas dans le port : avance vers le large' };
    if (o.cote != null && o.cote < 70) return { ok: false, site: null, dit: 'Trop près du bord : laisse la place aux baigneurs' };
    if (o.dcp != null && o.dcp < 90) return { ok: true, site: 'dcp', dit: 'Près du DCP : les poissons se rassemblent dessous' };
    return (o.cote == null || o.cote > 330) ? { ok: true, site: 'large', dit: 'Au large' } : { ok: true, site: 'cote', dit: 'Le long de la côte' };
  }
  function poisson(site, rang, bateau) {
    var P = SITES[site].parts, ids = Object.keys(P), tot = 0, u, i, id; ids.forEach(function (k) { if (bateau === 'kayak-peche' && k === 'marlin-bleu') return; tot += P[k]; }); u = or(rang, .6180339887498949) * tot; for (i = 0; i < ids.length; i++) { if (bateau === 'kayak-peche' && ids[i] === 'marlin-bleu') continue; id = ids[i]; u -= P[id]; if (u <= 0) break; }
    var e = ESPECES[id], q = or(rang, .7548776662466927), cm = Math.round(vers(e.min, e.max * (bateau === 'kayak-peche' ? .8 : 1), .18 * q + .82 * Math.pow(q, 1.6))), kg = poids(id, cm);
    return { id: id, nom: e.nom, sci: e.sci, cm: cm, kg: Math.round(kg * 10) / 10, k: cm / e.modele, fichier: e.fichier[Math.floor(or(rang, .5698402909980532) * e.fichier.length)], maturite: e.maturite, adulte: e.maturite == null ? null : cm >= e.maturite, surpeche: !!e.surpeche, menacee: !!e.menacee, dit: e.dit, nerf: e.nerf, fond: e.fond, saut: e.saut, pPoids: e.pPoids };
  }
  /* du bord : reserve = dans la Réserve marine (du Cap La Houssaye à Étang-Salé), lagon, port ; mer = distance à l'eau (m) */
  function bord(o) {
    if (o.port) return { ok: false, site: null, dit: 'On ne pêche pas dans un port.' };
    if (o.reserve) return { ok: false, site: null, dit: 'Ici commence la Réserve marine : la pêche y demande une carte et suit des règles à part. On regarde les poissons.' };
    if (o.lagon) return { ok: false, site: null, dit: 'Pas de pêche dans le lagon : les petits poissons y grandissent.' };
    if (o.mer > 16) return { ok: false, site: null, dit: 'Approche-toi de l\'eau.' };
    return { ok: true, site: 'bord', dit: 'Au bord de la mer' };
  }
  /* ce que dit la règle, au moment de décider */
  function conseil(p) {
    if (p.id === 'marlin-bleu') return { mieux: 'relacher', dit: 'L\'espèce est surpêchée : beaucoup de pêcheurs de loisir le relâchent.' };
    if (p.menacee) return { mieux: 'relacher', dit: 'L\'espèce est presque menacée à La Réunion (Liste rouge) : mieux vaut la relâcher.' };
    if (p.adulte === false) return { mieux: 'relacher', dit: 'Il n\'a pas encore fait de petits (il lui faut ' + mesure(p.maturite) + '). Laisse-le grandir.' };
    if (p.surpeche) return { mieux: 'libre', dit: 'L\'espèce est surpêchée. Garde seulement ce que la famille va manger.' };
    return { mieux: 'libre', dit: 'Garde seulement ce que la famille va manger.' };
  }
  function mesure(cm) { return cm >= 100 ? (cm / 100).toFixed(2).replace('.', ',') + ' m' : Math.round(cm) + ' cm'; }
  function pese(kg) { return kg >= 10 ? Math.round(kg) + ' kg' : String(Math.round(kg * 10) / 10).replace('.', ',') + ' kg'; }

  function seance(o) {
    o = o || {}; var B = BATEAUX[o.bateau] || BATEAUX.barque, rang = o.rang || 0, S = { bateau: B, rang: rang, glaciere: [], relaches: 0, evt: [], reglages: B }, E = S.etat = { phase: 'range', technique: null, t: 0, ligne: 0, az: 0, prof: 0, tension: 0, part: 0, mou: 0, tire: 0, fatigue: 0, poisson: null, saut: 0, dit: '', site: null, tour: 0, touche: 0 };
    function dis(n, x) { S.evt.push([n, x]); } function phase(p) { E.phase = p; E.t = 0; dis(p); }
    S.vider = function () { var L = S.evt; S.evt = []; return L; };
    S.lancer = function (tech) { if (E.phase !== 'range') return false; E.technique = TECH[tech] ? tech : 'main'; E.poisson = null; E.ligne = 2; E.prof = 0; E.tension = 0; E.part = 0; E.saut = 0; E.fatigue = 0; E.trop = 0; E.mouT = 0; E.attendu = null; phase('lance'); return true; };
    /* on repart ou on s'arrête sans rentrer la ligne : elle suit ou elle descend */
    S.changer = function (tech) { if (!TECH[tech] || E.technique === tech || (E.phase !== 'attente' && E.phase !== 'lance')) return false; E.technique = tech; return true; };
    S.ranger = function () { if (E.phase === 'range') return; E.poisson = null; E.ligne = 0; E.tension = E.part = 0; E.saut = 0; phase('range'); };
    S.ferrer = function () { if (E.phase !== 'touche') return false; phase('combat'); E.eff = .8; E.tEff = 0; E.nEff = 0; E.fatigue = 0; E.dMin = 1e9; return true; };
    S.relacher = function () { if (E.phase !== 'bord') return null; var p = E.poisson; S.relaches++; S.rang = ++rang; phase('repart'); return p; };
    S.garder = function () { if (E.phase !== 'bord') return null; var p = E.poisson; S.glaciere.push(p); S.rang = ++rang; phase('garde'); return p; };
    S.pas = function (dt, u) {
      u = u || {}; dt = Math.min(dt, .1); E.t += dt; var v = Math.abs(u.v || 0), T, p = E.poisson, e = E;
      if (e.phase === 'range') return e;
      if (e.phase === 'lance') { var jet = e.technique === 'lancer', but = e.technique === 'traine' || jet ? B.sortie : 6; e.ligne = Math.min(but, e.ligne + (jet ? 21 : e.technique === 'traine' ? 11 : 9) * dt); if (jet && e.ligne >= but) e.prof = Math.min(TECH.lancer.prof, e.prof + 2 * dt); if (e.technique === 'main') e.prof = Math.min(18, e.prof + 6 * dt); if (e.ligne >= but && (e.technique === 'traine' || e.prof >= (jet ? TECH.lancer.prof : 18))) phase('attente'); return e; }
      if (e.phase === 'attente') {
        T = TECH[e.technique].v; var bu = e.technique === 'main' ? 6 : B.sortie, pr = e.technique === 'traine' ? 0 : e.technique === 'lancer' ? TECH.lancer.prof : 18; e.ligne += borne(bu - e.ligne, -6 * dt, 11 * dt); e.prof += borne(pr - e.prof, -8 * dt, 6 * dt); e.bien = v >= T[0] && v <= T[1]; e.site = u.site || null; if (!e.site) { e.dit = 'Ici, on ne pêche pas'; return e; }
        e.dit = e.bien ? TECH[e.technique].dit : e.technique === 'traine' ? (v < T[0] ? 'Avance un peu : le leurre coule' : 'Trop vite : le leurre saute sur l\'eau') : 'Coupe le moteur : la ligne traîne';
        if (e.attendu == null) { var a = SITES[e.site].attente; e.attendu = vers(a[0], a[1], or(rang, .8191725133961645)); e.patience = 0; } if (e.bien) e.patience += dt; e.tension = e.technique === 'traine' ? borne(v * 9, 0, 60) : 6; e.part = e.tension / B.ligne;
        if (e.patience >= e.attendu) { e.poisson = poisson(e.site, rang, o.bateau); e.az = (or(rang, .4502) - .5) * .9; e.prof = e.technique === 'traine' ? .4 : e.technique === 'lancer' ? 2 : 14; e.ligne = Math.max(e.ligne, e.prof + 6); e.attendu = null; phase('touche'); } return e;
      }
      if (e.phase === 'touche') { /* huit secondes pour prendre la canne ; sinon il s'en va, tant pis */ e.tension = 30 + 28 * Math.abs(Math.sin(e.t * 9)); e.part = e.tension / B.ligne; if (e.t > 8) { S.rang = ++rang; e.poisson = null; phase('attente'); dis('parti'); } return e; }
      if (e.phase === 'combat') {
        /* il alterne courses et repos ; chaque course le fatigue. eff : 0 repos, 1 à fond, négatif il revient vers le bateau */
        e.tEff -= dt; if (e.tEff <= 0) { e.nEff++; var h = or(e.nEff + rang * 7, .7548776662466927), vif = 1 - e.fatigue; e.eff = e.nEff === 1 ? 1 : h < .16 ? -.4 : h < .5 ? .25 : vers(.55, 1, h); e.tEff = e.nEff === 1 ? 3.2 : vers(1.6, 4.2, or(e.nEff + rang * 3, .5698402909980532)); e.vire = (or(e.nEff + rang, .3247) - .5) * 2; if (e.eff > .5 && p.saut > or(e.nEff * 3 + rang, .6710436067) && e.prof < 7 && e.ligne > 9) { e.saut = .0001; e.sautV = vers(4.2, 6.4, or(e.nEff, .43)) * Math.min(1, .75 + p.k * .25); dis('saut'); } }
        var frais = 1 - .82 * e.fatigue, F0 = p.nerf * p.kg * G * (p.kg > 40 ? Math.pow(40 / p.kg, .45) : 1), F = Math.max(0, e.eff) * F0 * frais * (e.saut > 0 ? 1.15 : 1), frein = Math.min(B.ligne * .34, F0 * .6) * (u.rendre ? .25 : 1), m = borne(u.mouliner || 0, 0, 1), vL = 0, t;
        if (m > .05) { /* on ramène : la ligne prend la force du poisson, plus celle du moulinet */ t = F + m * B.ligne * .30 * lisse(1.5, 6, e.ligne + 2); vL = -m * B.mouline * borne(1.15 - F / (B.ligne * .62), -.3, 1.15); if (e.eff < 0) { vL = -m * B.mouline * 1.5; t = 25; } }
        else { t = Math.min(F, frein); vL = F > frein ? borne((F - frein) / (p.kg * 1.4 + 22), 0, 3.2) : e.eff < 0 ? 0 : .02; if (e.eff < 0) { t = 0; e.mou += dt; } }
        if (m > .05 || e.eff >= 0) e.mou = Math.max(0, e.mou - dt * 2.5); e.ligne = borne(e.ligne + vL * dt, 1.6, 160); e.vL = vL; e.tension += (t - e.tension) * Math.min(1, dt * 7); e.part = e.tension / B.ligne; e.tire = e.eff;
        e.fatigue = Math.min(1, e.fatigue + dt * (.006 + .055 * Math.min(1.2, e.tension / Math.max(30, F0)) * (e.eff > 0 ? 1 : .4)) * (p.kg > 40 ? .72 : 1.25)); e.az = borne(e.az + (e.vire || 0) * dt * .16 * frais, -1.15, 1.15); e.prof += ((e.saut > 0 ? 0 : e.eff > .4 ? p.fond * frais : e.ligne < 7 ? .5 : p.fond * .35) - e.prof) * Math.min(1, dt * .45); e.prof = Math.min(e.prof, e.ligne * .92);
        if (e.saut > 0) { e.saut += dt; if (e.saut > 2 * e.sautV / G + .3) e.saut = 0; }
        e.trop = e.part > 1 ? e.trop + dt : Math.max(0, e.trop - dt * 1.5); if (e.trop > .9) { S.rang = ++rang; dis('casse', p); e.poisson = null; e.ligne = 0; e.tension = 0; e.part = 0; phase('range'); return e; }
        if (e.mou > 4.5) { S.rang = ++rang; dis('decroche', p); e.poisson = null; e.mou = 0; e.attendu = null; e.tension = 0; e.ligne = 0; e.part = 0; phase('range'); return e; }
        if (e.ligne < 2.4 && e.fatigue > .45 && !(e.saut > 0)) { e.prof = 0; e.saut = 0; e.tension = 20; e.part = 0; S.conseil = conseil(p); phase('bord'); } else if (e.ligne < 2.4) { e.eff = 1; e.tEff = Math.max(e.tEff, 1.6); }
        e.dit = e.part > .86 ? 'Doucement ! Rends-lui de la ligne' : e.eff < 0 ? 'Il revient : mouline vite' : e.eff > .5 ? 'Il tire : laisse filer' : 'Il souffle : ramène'; return e;
      }
      if (e.phase === 'repart' || e.phase === 'garde') { if (e.t > 3.2) S.ranger(); return e; }
      return e;
    };
    return S;
  }
  var REGLES = ['Le bateau est immatriculé, et on ne pêche ni dans le lagon, ni dans un port, ni dans une réserve.', 'On ne vend pas son poisson de loisir : c\'est pour la famille.', 'On coupe le bas de la queue du poisson gardé, pour montrer qu\'il n\'est pas à vendre.', 'Autour d\'un DCP, le loisir pêche le samedi, le dimanche et les jours fériés.', 'Certains requins sont interdits de pêche.', 'Les règles changent : relis celles de la Direction de la mer (DMSOI) avant de sortir.'];

  var API = { version: '1.1', bord: bord, ESPECES: ESPECES, SITES: SITES, BATEAUX: BATEAUX, TECHNIQUES: TECH, REGLES: REGLES, zone: zone, poisson: poisson, poids: poids, conseil: conseil, mesure: mesure, pese: pese, seance: seance };
  var SAVOIR = {
    sujet: 'pêcher à bord d\'un bateau', version: '1.0', date: '2026-12-29', moduleNom: 'kwelafe-fx-peche.js',
    resume: 'Zones permises, poisson qui mord selon le lieu, force et fatigue du poisson, ligne qui file ou qui casse, poisson relâché ou gardé selon sa taille. Calcul pur, cinq poissons du large du Bestiaire.',
    types: [{ id: 'combat', nom: 'Le poisson au bout de la ligne', regle: 'Il alterne courses et repos et se fatigue en tirant. On ramène quand il souffle, on laisse filer quand il tire.' }, { id: 'choix', nom: 'Relâcher ou garder', regle: 'La taille est comparée à celle où l\'espèce se reproduit : un jeune se relâche.' }],
    regles: ['Ni point, ni chrono, ni poisson blessé à l\'écran.', 'Montrer où l\'on n\'a pas le droit de pêcher et pourquoi.', 'Dire qu\'une espèce est surpêchée quand elle l\'est, avec la source.', 'Une règle de pêche peut changer : renvoyer au texte en vigueur.', 'Un poisson pêché vient du Bestiaire : jamais un modèle fait à part.'],
    pieges: ['Un poisson de cent kilos ne tire pas cent fois plus qu\'un poisson d\'un kilo : la force par kilo baisse avec la taille.'],
    sources: ['Ifremer, bilan des grands pélagiques du sud-ouest de l\'océan Indien (octobre 2024) : tailles, maturité, part des espèces en 2023', 'FAO, longueurs et poids des thons tropicaux (T0081E)', 'DMSOI, guide de la pêche de loisir à La Réunion (2024)']
  };
  global.KwFX_PECHE = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
