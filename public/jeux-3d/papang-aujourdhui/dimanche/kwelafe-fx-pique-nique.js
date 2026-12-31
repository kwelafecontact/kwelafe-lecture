/* KwFX Pique-nique 1.0 · Kwélafé Production · le pique-nique du dimanche à La Réunion
 *
 * Calcul seul, sans image, testé sous Node : qui vient, qui fait quoi et à quelle heure, le cari et le riz qui cuisent sur le feu de bois,
 * l'ombre qui tourne, la fumée qui suit le vent, l'eau qu'il faut pour noyer les braises, ce qu'on rapporte à la maison.
 *
 *   const J = KwFX_PIQUE_NIQUE.journee({ graine: 7, gens: 8 });   // la journée entière
 *   J.gens[1].agenda                    // [{ h, acte, lieu, place, cap, dit }]
 *   J.acte(1, 10.5)                     // ce que fait la personne 1 à 10 h 30
 *   J.cuisine.a(10.5)                   // le feu et les deux marmites à cette heure (demande KwFX_BOUCAN)
 *   J.moment(10.5)                      // { nom, dit }
 *   KwFX_PIQUE_NIQUE.noyer(.3, 5, true) // braises en kilos, litres d'eau, remué ou non : { reste, eteint, dit }
 *   KwFX_PIQUE_NIQUE.dechets(8, { jetable: true })
 *   KwFX_PIQUE_NIQUE.POSES.tailleur(t)  // les poses d'un corps assis ou allongé par terre, pour p.danser de KwFX_PERSONNAGES
 *
 * Règles : on ne fait du feu que dans une place à feu aménagée, jamais au pied d'un arbre ni sur l'herbe ; on ne coupe pas de bois, on l'apporte ;
 * on noie les braises, on remue, on noie encore ; on remporte ses déchets. Ce n'est pas un jeu : ni score, ni récompense, ni minuteur, ni voix.
 * Les heures sont des heures solaires. Les horaires de chacun et les quantités sont des repères, à faire relire. */
(function (global) {
  'use strict';
  const VERSION = '1.0', PI = Math.PI, S = Math.sin, borne = (x, a, b) => x < a ? a : x > b ? b : x, or = (i, k) => ((i * (k || 0.6180339887) + 0.31) % 1 + 1) % 1, mel = (a, b, t) => a + (b - a) * t;

  /* ===== le terrain : x vers l'est, z vers le sud, la mer du côté des z négatifs, au nord (comme sur les photos regardées). En mètres ===== */
  const LIEUX = {
    kiosque: { nom: 'Le kiosque', x: -4.3, z: -2.2 }, feu: { nom: 'La place à feu', x: 3.6, z: -2.6 }, natte: { nom: 'Les nattes', x: 0, z: 0.97 }, sieste: { nom: 'La natte de la sieste', x: -0.9, z: 3.75, cap: 1.35 },
    dominos: { nom: 'La table de dominos', x: 4.7, z: 1.9 }, boules: { nom: 'Le terrain de boules', x: 3.4, z: 5.6 }, dechets: { nom: 'Le fût', x: 7.4, z: -3.4 }, arbre: { nom: 'Le badamier', x: -1.75, z: 1.1 }, entree: { nom: 'Le chemin', x: 10.5, z: 4.4 }
  };
  const DALLE = 0.12, L = LIEUX;
  /* les places, une par personne : [x, z, cap] ; le cap 0 regarde vers les z positifs */
  const PLACES = {
    table: [[-4.75, -1.52, PI], [-3.85, -2.88, 0], [-3.85, -1.52, PI], [-4.75, -2.88, 0]],
    feu: [[3.32, -1.68, PI - 0.08], [4.05, -1.70, PI + 0.12]], autourFeu: [[2.2, -1.35, 2.35], [5.3, -1.5, -2.2], [2.0, -2.5, 1.62]],
    natte: [[-0.78, 0.22, PI / 2 - 0.15], [0.78, 1.74, -PI / 2 - 0.15], [0.78, 0.22, -PI / 2 + 0.15], [-0.78, 1.74, PI / 2 + 0.15], [0.02, 2.34, PI], [0.02, -0.42, 0], [-0.80, 0.98, PI / 2], [0.80, 0.98, -PI / 2]],
    dominos: [[4.42, 2.60, PI], [4.98, 1.20, 0], [4.98, 2.60, PI], [4.42, 1.20, 0]],
    sieste: [[-0.31, -0.02], [0.31, 0.04]], boules: [[0.7, 5.35, PI / 2], [0.55, 6.15, PI / 2 + 0.05], [0.0, 5.75, PI / 2]],
    dechets: [[6.75, -3.15, PI / 2 + 0.25]], debout: [[1.55, 3.3, -2.6], [2.35, 2.5, -1.9], [-3.3, 2.6, 2.2], [2.0, 4.3, 3.0], [-3.9, 1.5, 1.7], [2.9, 3.6, -2.5], [1.15, 4.0, 2.4], [3.4, 4.2, -2.7], [-3.6, 3.7, 2.4], [2.9, 4.7, -2.9]]
  };
  function placeSieste(i) { const c = L.sieste.cap, p = PLACES.sieste[i % 2], C = Math.cos(c), s = S(c); return [L.sieste.x + p[0] * C + p[1] * s, L.sieste.z - p[0] * s + p[1] * C, c]; }

  /* ===== les poses d'un corps par terre : cherchées sur les personnages, bassin baissé à la hauteur d'une natte ===== */
  const POSES = {
    /** assis en tailleur ; geste : 'manger', 'causer', 'rien' */
    tailleur: (t, o) => { o = o || {}; const g = o.geste, k = o.graine || 0, r = 0.02 * S(t * 0.7 + k), p = { bassin: [0, -0.80, -0.12], tronc: [0.14 + r, 0.03 * S(t * 0.31 + k), 0.02 * S(t * 0.43 + k)], tete: [g === 'manger' ? 0.16 : 0.02, 0.10 * S(t * 0.23 + k * 2), 0], pieds: { l: { x: -0.10, z: 0.30, y: 0, cap: 1.0, vers: [0.75, -0.05, 0.55] }, r: { x: 0.10, z: 0.22, y: 0, cap: -1.0, vers: [-0.75, -0.05, 0.55] } } }; if (g === 'manger') { /* l'assiette dans la main gauche, la cuillère va de l'assiette à la bouche toutes les six secondes */ const u = ((t / 6 + or(k)) % 1 + 1) % 1, h = u < 0.16 ? u / 0.16 : u < 0.30 ? 1 : u < 0.46 ? 1 - (u - 0.30) / 0.16 : 0, e = h * h * (3 - 2 * h); p.monte = e; p.g = main('poitrine', [0.055, -0.205, 0.275], [0.85, -0.9, -0.2], [-0.35, 0.02, 0.9], [0, 1, 0], 0.28); p.d = main('poitrine', [mel(0.075, 0.035, e), mel(-0.135, 0.175, e), mel(0.285, 0.165, e)], [0.95, -0.55, 0], [mel(-0.45, -0.75, e), mel(-0.1, 0.5, e), 0.7], [-0.55, -0.6, -0.2], 0.72); p.tete[0] = 0.2 - 0.1 * e; } return p; },
    /** les deux jambes repliées du même côté */
    cote: (t, o) => { const p = POSES.tailleur(t, o); return Object.assign(p, { bassin: [0, -0.80, -0.05], tronc: [p.tronc[0] - 0.04, 0.05 + p.tronc[1], -0.05], pieds: { l: { x: -0.42, z: 0.12, y: 0, cap: -1.2, vers: [0.1, 0, 1] }, r: { x: -0.55, z: -0.10, y: 0, cap: -1.3, vers: [-0.5, 0, 0.9] } } }); },
    /** allongé sur le dos, un genou levé, la tête du côté opposé au cap ; il respire */
    sieste: (t, o) => { const k = (o && o.graine) || 0, r = 0.012 * S(t * 1.35 + k), M = y => main('poitrine', [0.03, y + r * 0.4, 0.185 + r], [1, -0.2, -0.3], [-0.9, -0.1, 0.1], [0, 0, -1], 0.1); return { bassin: [0, -0.845, 0], pivot: [-1.52, 0, 0], renverse: 1, tronc: [-0.27 - r, 0, 0], tete: [0.12, 0.12, 0], cils: 1, d: M(-0.22), g: M(-0.17), pieds: { l: { x: 0.08, z: 0.45, y: 0, vers: [0.05, 1, 0.3] }, r: { x: -0.12, z: 0.82, y: 0.03, q: [-0.6, 0, 0, 0.8], vers: [-0.1, 1, 0.2] } } }; },
    /** debout devant la marmite : la main droite fait tourner la cuillère */
    remuer: (t, o) => { const k = (o && o.graine) || 0, v = o && o.vif != null ? o.vif : 1, a = t * 2.3 * v, r = 0.045 * v; return { tour: a, bassin: [0.012 * S(t * 0.6 + k), -0.03, 0], tronc: [0.24, 0.04 * S(a), 0], tete: [0.22, 0, 0], genoux: 0.03, d: main('poitrine', [0.09 + r * Math.cos(a), -0.265, 0.40 + r * S(a)], [0.95, -0.5, -0.2], [-0.3, -0.75, 0.6], [-0.75, -0.2, -0.3], 0.85), g: main('hanche', [0.17, 0.10, 0.06], [1, 0.1, -0.5], [-0.5, -0.5, 0.4], [-0.6, -0.4, 0], 0.4), pieds: debout() }; },
    /** baissé devant le feu : il souffle dans le kalumé */
    souffler: (t, o) => { const k = (o && o.graine) || 0, s = Math.max(0, S(t * 1.7 + k)); return { souffle: s, bassin: [0, -0.50, -0.10], tronc: [0.55 + 0.05 * s, 0, 0], tete: [-0.12, 0, 0], d: main('poitrine', [0.02, 0.10, 0.27], [0.9, -0.8, -0.2], [-0.5, 0.3, 0.7], [-0.8, 0, -0.2], 0.8), g: main('poitrine', [0.02, 0.04, 0.38], [0.9, -0.8, -0.2], [-0.5, 0.3, 0.7], [-0.8, 0, -0.2], 0.8), pieds: { l: { x: 0.17, z: 0.16, y: 0, cap: 0.35, vers: [0.45, 0.2, 1] }, r: { x: -0.17, z: -0.12, y: 0, cap: -0.35, vers: [-0.45, 0.2, 1] } } }; },
    /** assis sur une chaise à table : il regarde son jeu, puis pose un domino */
    dominos: (t, o) => { const k = (o && o.graine) || 0, i = (o && o.tour) || 0, n = (o && o.sur) || 4, u = ((t / (3.2 * n) - i / n) % 1 + 1) % 1 * n, e = u < 1 ? S(PI * u) : 0; return { pose: e, tronc: [0.16 + 0.10 * e, 0, 0.015 * S(t * 0.5 + k)], tete: [0.24, 0.06 * S(t * 0.4 + k), 0], g: main('poitrine', [0.10, -0.20, 0.30], [0.9, -0.8, -0.2], [-0.4, 0.4, 0.75], [0.1, 0, -1], 0.5), d: main('poitrine', [mel(0.14, 0.05, e), mel(-0.215, -0.235, e), mel(0.29, 0.44, e)], [0.9, -0.7, -0.1], [-0.2, mel(0.2, -0.35, e), 0.9], [-0.2, -0.95, 0], 0.45), pieds: { l: { x: 0.13, z: 0.44, y: 0, cap: 0.12 }, r: { x: -0.13, z: 0.44, y: 0, cap: -0.12 } } }; }
  };
  function main(ancre, p, coude, doigts, paume, ferme) { return { ancre, p, coude, doigts, paume, ferme }; }
  function debout() { return { l: { x: 0.13, z: 0.05, y: 0, cap: 0.15 }, r: { x: -0.13, z: -0.04, y: 0, cap: -0.15 } }; }

  /* ===== la cuisine : le cari puis le riz, minute par minute, avec le vrai calcul du feu de bois (KwFX_BOUCAN) ===== */
  function cuisine(o) {
    o = o || {}; const B = o.boucan || global.KwFX_BOUCAN; if (!B) throw new Error('KwFX_PIQUE_NIQUE : charger kwelafe-fx-boucan.js avant'); const n = o.gens || 8, feu0 = o.feu == null ? 10.3 : o.feu, k = n / 6; let F = B.foyer({ bois: 4 }); const alt = o.altitude || 0, C = B.marmite({ foyer: F, altitude: alt, part: 0.62, masse: 2.6 }), R = B.marmite({ foyer: F, altitude: alt, part: 0.38, masse: 2.0 });
    const base = B.recettes['cari-poulet'].marmite, rec = { nom: 'Le cari poulet', marmite: base.map(e => ({ ...e, kg: e.kg * k * (e.quoi === 'eau' ? 1.2 : 1) })) }, J = []; let dit = '', rizA = null, rizPret = null, cariPret = null, bois = 2.8;
    const X = B.cuisinier({ foyer: F, marmite: C, recette: rec, sur: (q, e) => { if (q === 'bois') bois += 0.7; if (q === 'ajout') { dit = e.dit; J.push({ h: feu0 + F.etat().temps / 3600, dit }); } if (q === 'fini') { dit = 'Le cari est cuit.'; cariPret = feu0 + F.etat().temps / 3600; J.push({ h: cariPret, dit }); } } });
    const T = [], fin = o.fin || 17, pas = 5, cafe = o.cafe == null ? 14.7 : o.cafe; let s = 0, cafeFait = false; C.part_ = 0.62;
    const etat = m => { const e = m.etat(); return { dedans: e.dedans, vapeur: e.vapeur, eau: e.eau, vivres: e.vivres, cuit: e.cuit, couleur: e.couleur, couvert: e.couvert, boue: e.boue, brun: e.brun }; };
    while (feu0 + s / 3600 < fin) {
      const h = feu0 + s / 3600; F.maj(pas); C.maj(pas); R.maj(pas); s += pas; const f = F.etat();
      if (s > 360) { X.maj(pas); /* le cuisinier de BOUCAN écarte la marmite : on garde la place de chacune sur les fers */ }
      /* le riz : lavé, mis à l'eau quand le cari est couvert */
      if (rizA == null && C.etat().couvert) { rizA = h; const kg = 0.11 * n; R.ajouter('huile', 0.02); R.ajouter('riz', kg); R.ajouter('curcuma', 0.003); R.ajouter('eau', kg * 1.75); R.couvrir(true); J.push({ h, dit: 'Le riz jaune, couvert, à côté du cari.' }); }
      if (rizA != null && rizPret == null) { const e = R.etat(); R.ecarter(e.boue ? 0.2 : 0.5); if (e.cuit >= 1 && (h - rizA) * 60 > 22) { rizPret = h; R.ecarter(0.03); J.push({ h, dit: 'Le riz est cuit, il gonfle hors du feu.' }); } else if (cariPret != null && f.bois < 1 && f.buches < 4) { F.bois(0.7); bois += 0.7; } }
      if (cariPret != null) C.ecarter(rizPret == null ? 0.05 : 0.03); if (!cafeFait && h > cafe) { cafeFait = true; /* un petit feu neuf, avec du menu bois, sur la cendre du matin */ F = B.foyer({ bois: 2, braise: 0.14 + F.etat().braise }); bois += 1.4; J.push({ h, dit: 'On rallume un peu, pour le café.' }); }
      if (s % 60 === 0) T.push({ h, flamme: f.flamme, braise: f.braise, kw: f.kw, fumee: f.fumee, souffle: f.souffle, buches: f.buches, bois: f.bois, cari: etat(C), riz: rizA == null ? null : etat(R), dit });
    }
    const pret = Math.max(cariPret || 0, rizPret || 0), vide = { h: 0, flamme: 0, braise: 0, kw: 0, fumee: 0, souffle: 0, buches: 0, bois: 0, cari: null, riz: null, dit: '' };
    const l3 = (a, b, u) => { const r = { ...a }; for (const q in a) if (typeof a[q] === 'number') r[q] = mel(a[q], b[q], u); else if (Array.isArray(a[q])) r[q] = a[q].map((x, i) => mel(x, b[q][i], u)); return r; };
    return { feu: feu0, pret, cariPret, rizA, rizPret, bois, journal: J, table: T, a: h => { if (h < feu0) return vide; const x = borne((h - T[0].h) * 60, 0, T.length - 1), i = Math.min(T.length - 2, Math.floor(x)), A = T[i], Z = T[i + 1], u = borne(x - i, 0, 1); const r = l3(A, Z, u); r.cari = l3(A.cari, Z.cari, u); r.riz = A.riz && Z.riz ? l3(A.riz, Z.riz, u) : null; r.dit = (J.filter(j => j.h <= h).pop() || { dit: 'Le feu prend. On attend de la braise.' }).dit; return r; } };
  }

  /** combien d'eau pour éteindre. Une braise à 700 °C rend environ 680 kJ par kilo, les pierres chaudes en gardent davantage ; un litre qui part en vapeur en prend 2 600. Mais l'eau versée d'un coup glisse à côté : c'est en remuant qu'elle touche tout (parts utiles : repères) */
  function noyer(braise, litres, remue) { const chaud = Math.max(0, braise) * 680 + 1500 * borne(braise / 0.12, 0, 1), pris = Math.max(0, litres) * 2600 * (remue ? 0.42 : 0.16), reste = chaud > 0 ? borne(1 - pris / chaud, 0, 1) : 0, besoin = r => chaud / (2600 * (r ? 0.42 : 0.16)); return { reste, eteint: reste <= 0, besoin: besoin(remue), besoinRemue: besoin(true), braise: braise * reste, vapeur: Math.min(litres, chaud * (1 - reste) / 2600), dit: litres <= 0 ? 'Les braises rougeoient sous la cendre. On ne part pas comme ça.' : reste <= 0 ? 'Plus rien ne rougeoie, la cendre est froide. On peut partir.' : reste > 0.6 ? 'Ça siffle, mais ça couve encore dessous.' : 'Presque : il reste des braises chaudes sous la cendre.' }; }

  /** ce qu'on rapporte, en grammes. Poids d'une assiette, d'un gobelet et de couverts jetables, et des restes : repères */
  function dechets(gens, o) { const j = !!(o && o.jetable), n = Math.max(0, gens), jet = j ? n * (14 + 2 * 4 + 7 + 5) : 0, emb = 60 + n * 12, bio = n * 95; return { jetable: jet, emballages: emb, epluchures: bio, total: jet + emb + bio, sacs: Math.max(1, Math.ceil((jet / 45 + emb / 60 + bio / 420) * 1 / 6)), objets: j ? n * 5 : 0, dit: j ? n * 5 + ' objets jetés après un seul repas.' : 'Les assiettes et les gobelets repartent dans le cabas, on les lave à la maison.' }; }

  /** la fumée part avec le vent : quels lieux sont dans son passage. sens : vers où elle va, en radians (0 = vers les z positifs) ; force en km/h */
  function fumeeVers(sens, force) { const dx = S(sens), dz = Math.cos(sens), T = []; for (const id of ['natte', 'dominos', 'kiosque', 'sieste', 'boules']) { const x = L[id].x - L.feu.x, z = L[id].z - L.feu.z, a = x * dx + z * dz, b = Math.abs(x * dz - z * dx); if (a > 0.5 && a < 14 && b < 0.9 + 0.17 * a) T.push(id); } return { lieux: T, penche: borne(force / 14, 0, 1.4), dit: force < 2 ? 'Pas un souffle : la fumée monte tout droit.' : T.length ? 'La fumée va sur ' + T.map(i => ({ natte: 'les nattes', dominos: 'les dominos', kiosque: 'le kiosque', sieste: 'ceux qui dorment', boules: 'le terrain de boules' })[i]).join(' et ') + '.' : 'La fumée part à côté, elle ne gêne personne.' }; }

  /** où tombe l'ombre de l'arbre : son milieu au sol, pour une ramure à cette hauteur ; dir vient de KwFX_OMBRES.soleil(...).direction (x est, y haut, z sud) */
  function ombre(dir, haut) { const y = Math.max(0.12, dir[1]), h = haut == null ? 3.6 : haut; return { x: L.arbre.x - dir[0] / y * h, z: L.arbre.z - dir[2] / y * h }; }

  /* ===== la journée ===== */
  const NOMS = { arriver: 'Il arrive', garder: 'Il garde la place', decharger: 'Il décharge', allumer: 'Il allume le feu', couper: 'Il prépare les épices et les légumes', cuire: 'Il tourne la marmite', veiller: 'Il surveille le riz', causer: 'Il cause', manger: 'Il mange', dominos: 'Il joue aux dominos', sieste: 'Il fait la sieste', boules: 'Il joue aux boules', regarder: 'Il regarde la mer', cafe: 'Il fait le café', ranger: 'Il ramasse', noyer: 'Il noie les braises', partir: 'Il s’en va' };
  function journee(o) {
    o = o || {}; const g = Math.floor(+o.graine) || 1, n = borne(Math.round(o.gens == null ? 8 : o.gens), 4, 10), K = cuisine({ gens: n, boucan: o.boucan, altitude: o.altitude }), repas = Math.max(11.9, Math.ceil((K.pret + 0.12) * 12) / 12), fin = repas + 0.95, cafe = 14.7, range = 15.75, eau = 16.1, part = 16.45, G = [], r = (i, k) => or(g * 13 + i * 5 + k, 0.7548776662), femme = i => i === 1 ? r(1, 9) < 0.4 : i % 2 === 0 ? r(i, 5) < 0.75 : r(i, 5) < 0.3, at = (h, acte, lieu, p) => ({ h, acte, lieu, place: [p[0], p[1]], cap: p[2] || 0, nom: femme(I) ? NOMS[acte].replace(/^Il/, 'Elle') : NOMS[acte] }), E = (i, a) => at(0, a, 'entree', [L.entree.x + 0.7 * (i % 3), L.entree.z + 0.8 * Math.floor(i / 3), -PI / 2]);
    let I = 0; for (let i = 0; i < n; i++) {
      I = i; const A = [], met = (h, acte, lieu, p) => A.push(at(h, acte, lieu, p)), D = PLACES.debout[i], N = PLACES.natte[i % 8], extra = i >= 8, NN = extra ? [PLACES.table[i - 8][0], PLACES.table[i - 8][1], PLACES.table[i - 8][2]] : N, arr = i === 0 ? 6.6 : 8.05 + 0.03 * i, role = i === 0 ? 'gardien' : i === 1 ? 'cuisinier' : i === 2 ? 'aide' : 'famille', lieuR = extra ? 'table' : 'natte';
      A.push({ ...E(i, 'arriver'), h: 0 });
      if (i === 0) { met(arr, 'garder', 'table', PLACES.table[0]); met(8.2, 'decharger', 'debout', D); met(9.2, 'couper', 'table', PLACES.table[0]); met(K.feu + 0.25, 'causer', lieuR, NN); }
      else if (i === 1) { met(arr, 'decharger', 'debout', D); met(8.9, 'causer', lieuR, NN); met(K.feu - 0.12, 'allumer', 'feu', PLACES.feu[0]); met(K.feu + 0.17, 'cuire', 'feu', PLACES.feu[0]); if (K.cariPret && K.cariPret < repas - 0.2) met(K.cariPret + 0.05, 'causer', 'autourFeu', PLACES.autourFeu[0]); }
      else if (i === 2) { met(arr, 'decharger', 'debout', D); met(9.1, 'couper', 'table', PLACES.table[1]); if (K.rizA) met(K.rizA - 0.05, 'veiller', 'feu', PLACES.feu[1]); }
      else { met(arr, 'decharger', 'debout', D); if (i === 3) { met(9.3, 'couper', 'table', PLACES.table[2]); met(10.4, 'causer', lieuR, NN); } else if (i % 2) { met(8.7 + 0.1 * r(i, 1), 'causer', extra ? 'debout' : lieuR, extra ? D : NN); } else { met(8.7, 'regarder', 'debout', [1.0 + 1.1 * (i - 4), -4.3 - 0.4 * r(i, 2), PI + 0.3 * (r(i, 3) - 0.5)]); met(10.0 + 0.4 * r(i, 4), 'causer', extra ? 'debout' : lieuR, extra ? D : NN); } }
      met(repas + 0.012 * i, 'manger', lieuR, NN);
      /* l'après-midi : quatre aux dominos, deux à la sieste, les autres aux boules ou face à la mer */
      const ap = [0, 3, 5, 7].indexOf(i) >= 0 && (n >= 8 || i < 6) ? 'dominos' : i === 1 || i === 6 ? 'sieste' : 'boules', q = [0, 3, 5, 7].indexOf(i);
      if (ap === 'dominos') { met(fin + 0.05 + 0.02 * i, 'dominos', 'dominos', PLACES.dominos[q]); met(cafe + 0.35, 'causer', 'debout', D); }
      else if (ap === 'sieste') { met(fin + 0.1, 'sieste', 'sieste', placeSieste(i === 1 ? 0 : 1)); met(i === 1 ? cafe - 0.05 : cafe + 0.3, i === 1 ? 'cafe' : 'causer', i === 1 ? 'feu' : 'debout', i === 1 ? PLACES.feu[0] : D); }
      else { const b = [2, 4, 8, 9].indexOf(i); if (b < 3) met(fin + 0.15, 'boules', 'boules', PLACES.boules[b]); else met(fin + 0.15, 'regarder', 'debout', [1.6, -4.5, PI]); met(cafe + 0.3, 'causer', 'debout', D); }
      met(range + 0.02 * i, 'ranger', i === 2 ? 'dechets' : 'debout', i === 2 ? PLACES.dechets[0] : i === 0 ? [1.35, 0.3, -PI / 2] : i % 2 ? [-0.1 + 0.55 * (i - 4), 2.75, PI] : D); if (i === 1) { met(eau, 'noyer', 'feu', PLACES.feu[0]); } A.push({ ...E(i, 'partir'), h: part + 0.02 * i + (i === 1 ? 0.12 : 0) });
      G.push({ i, role, femme: femme(i), graine: g * 11 + i * 17 + 3, pose: r(i, 6) < 0.6 ? 'tailleur' : 'cote', agenda: A.sort((a, b) => a.h - b.h) });
    }
    const M = [[0, 'Le matin tôt', 'Quelqu’un part devant pour garder le kiosque.'], [8.05, 'On arrive', 'On décharge la marmite, le bois, la glacière et les nattes.'], [K.feu - 0.12, 'Le feu', 'On allume dans la place à feu, avec le bois qu’on a apporté.'], [K.feu + 0.17, 'La marmite', 'Le cari cuit doucement. Les autres causent ou préparent.'], [repas - 0.02, 'On mange', 'Riz, grains, cari et rougail, assis sur les nattes, à l’ombre.'], [fin, 'L’après-midi', 'Dominos, boules, sieste : chacun fait comme il veut.'], [cafe, 'Le café', 'On rallume un peu le feu.'], [range, 'On ramasse', 'Tout repart : les restes, les sacs, même les petits bouts.'], [eau, 'On noie les braises', 'De l’eau, on remue, encore de l’eau.'], [part + 0.15, 'On s’en va', 'L’herbe est propre, le feu est froid.']];
    return { graine: g, gens: G, n, cuisine: K, repas, finRepas: fin, cafe, range, eau, part, debut: 6.5, fin: 17, moment: h => { const m = M.filter(x => x[0] <= h).pop(); return { nom: m[1], dit: m[2], h: m[0] }; }, moments: M.map(m => ({ h: m[0], nom: m[1] })), acte: (i, h) => { const A = G[i].agenda; let k = 0; while (k + 1 < A.length && A[k + 1].h <= h) k++; return A[k]; } };
  }
  /** 10.5 → « 10 h 30 » */
  const heure = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };

  const SOURCES = [
    { titre: 'The creole picnic', ou: 'Île de La Réunion Tourisme', url: 'https://en.reunion.fr/discover/the-creole-picnic/', pour: 'En famille ou entre amis, toute l’année, sous les filaos ou les cocotiers ; riz, cari au feu de bois dans de grandes marmites, rougail ; jeux, boules, baignade ; on remporte ses déchets' },
    { titre: 'Sunday picnic, a Reunion institution', ou: 'eTurboNews', url: 'https://eturbonews.com/71038/', pour: 'Partir tôt pour garder un kiosque, la natte tressée qui sert de siège et de table, chacun sa marmite, cartes, dominos, sieste à l’ombre' },
    { titre: 'La Réunion, l’art du pique-nique', ou: 'Film d’Anne-Sophie Levy-Chambon, 2021, Outre-mer La 1ère', pour: 'Le titre et la présentation seulement : le film n’a pas été vu' },
    { titre: 'Guide conseils aux randonneurs', ou: 'Département de La Réunion', pour: 'Ne jamais couper de bois, se servir des places à feu aménagées, éteindre feu et braises en partant' },
    { titre: 'Six photos de rue de places à feu et de kiosques', ou: 'Panoramax, IGN et partenaires, Licence Ouverte 2.0', url: 'https://panoramax.fr', pour: 'La forme du kiosque, de la table sur dés et de la place à feu, regardées et jamais copiées' }
  ];
  const API = { VERSION, LIEUX, PLACES, DALLE, POSES, NOMS, SOURCES, journee, cuisine, noyer, dechets, fumeeVers, ombre, heure, placeSieste };
  const SAVOIR = { sujet: 'pique-nique du dimanche : journée d’un groupe, marmite sur la place à feu, nattes, extinction', version: VERSION, date: '2026-12-29', moduleNom: 'kwelafe-fx-pique-nique.js', resume: 'Une journée de pique-nique : qui fait quoi à chaque heure, cari et riz calculés par KwFX_BOUCAN, poses assises par terre (tailleur, jambes de côté) et sieste, eau pour noyer les braises, déchets, fumée selon le vent. KwFX_PIQUE_NIQUE.journee, POSES, noyer, dechets.', quand: ['pique-nique', 'repas en plein air', 'kiosque', 'gens assis par terre', 'feu de bois dehors'],
    regles: ['Un groupe qui passe la journée quelque part se décrit par des agendas (heure, acte, place), et l’image ne fait que les suivre : on peut alors sauter à n’importe quelle heure.', 'Le repas commence quand la marmite est prête selon le calcul, jamais à une heure écrite à l’avance.', 'Pour asseoir quelqu’un par terre : POSES.tailleur ou POSES.cote dans p.danser, bassin à 80 cm plus bas, genoux donnés par « vers ».', 'Du feu seulement dans une place à feu aménagée ; montrer qu’on noie les braises, qu’on remue et qu’on remporte ses déchets.'] };
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  API.SAVOIR = SAVOIR; global.KwFX_PIQUE_NIQUE = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
