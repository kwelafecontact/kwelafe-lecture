/*! KwFX Maloya 1.1 (29 décembre 2026), Kwélafé Production.
 * Une ronde de maloya dans une lakour : des danseurs, des musiciens et des gens autour, tous calés sur la même battue.
 * Les pas sont RECONSTRUITS d'après ce qu'on voit sur des films publics (INA, Danses sans visa) et ce qu'en disent les textes : pieds nus à plat, genoux pliés, bassin qui mène, jupe tenue,
 * danseurs face à face qui se frôlent sans se toucher. Ce n'est ni une capture, ni la chorégraphie d'une troupe, ni une cérémonie (servis kabaré). À faire valider par des danseurs et des musiciens de l'île.
 *   const R = KwFX_MALOYA.tirer(42, { danseurs: 4, autour: 8 });            // calcul pur : qui, où, face à qui
 *   const d = KwFX_MALOYA.danseur(personnage, { place: [0, 1], cap: 3.14, graine: 3 });  d.maj(dt, battue, tempo);  personnage.maj(dt);  d.jupe(dt);
 *   KwFX_MALOYA.coups(b0, b1)                                               // les coups de chaque instrument entre deux instants, en battues
 * Une battue = un temps du roulèr, partagé en trois (rythme ternaire). Longueurs en mètres, y vers le haut, le personnage regarde vers +z. */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_MALOYA = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.1', PI = Math.PI, S = Math.sin, C = Math.cos, borne = (x, a, b) => Math.max(a, Math.min(b, x)), doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, vers = (a, b, t) => a + (b - a) * t, tour = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, or = (i, k) => (i * (k || 0.6180339887) + 0.31) % 1;

  /* ===== la musique : quatre battues de trois, douze places. La force va de 0 à 1. Motifs : repères, pas une transcription ===== */
  const PLACES = 12, INSTRUMENTS = {
    rouler: { nom: 'Roulèr', dit: 'Le tambour couché. Le joueur est assis à califourchon et frappe la peau des deux mains.', motif: [['grave', 1], 0, ['bord', 0.45], ['grave', 0.75], 0, ['bord', 0.6], ['grave', 0.95], ['bord', 0.4], ['grave', 0.7], 0, ['bord', 0.7], ['bord', 0.4]] },
    kayamb: { nom: 'Kayamb', dit: 'Un cadre de tiges de fleurs de canne rempli de graines, balancé de droite à gauche.', motif: [1, 0.35, 0.6, 0.85, 0.35, 0.6, 1, 0.35, 0.6, 0.85, 0.35, 0.6].map(f => ['balance', f]) },
    piker: { nom: 'Pikèr', dit: 'Un bambou couché, frappé avec deux baguettes.', motif: [['d', 0.9], 0, ['g', 0.6], ['d', 0.7], ['g', 0.5], 0, ['d', 0.85], 0, ['g', 0.6], 0, ['d', 0.8], ['g', 0.5]] },
    sati: { nom: 'Sati', dit: 'Une tôle plate, frappée avec deux baguettes.', motif: [['d', 0.8], ['g', 0.35], ['d', 0.55], ['g', 0.75], ['d', 0.35], ['g', 0.55], ['d', 0.8], ['g', 0.35], ['d', 0.55], ['g', 0.75], ['d', 0.35], ['g', 0.55]] },
    bob: { nom: 'Bobre', dit: 'Un arc dont la corde est frappée, avec une calebasse pour résonner.', motif: [['corde', 0.9], 0, 0, ['corde', 0.55], 0, ['corde', 0.6], ['corde', 0.85], 0, 0, ['corde', 0.55], 0, 0] }
  };
  /** les coups entre deux instants (en battues) : [{ b, qui, coup, force }], b1 exclu */
  function coups(b0, b1, qui, motifs) { const L = []; for (const id of qui || Object.keys(INSTRUMENTS)) { const M = motifs && motifs[id] || INSTRUMENTS[id].motif; for (let k = Math.ceil(b0 * 3 - 1e-7); k / 3 < b1 - 1e-7; k++) { const c = M[((k % PLACES) + PLACES) % PLACES]; if (c) L.push({ b: k / 3, qui: id, coup: c[0], force: c[1] }); } } return L.sort((x, y) => x.b - y.b); }
  /** la main qui frappe : 0 à l'instant du coup, 1 au plus haut entre deux coups. filtre(coup, rang) choisit ceux de cette main */
  function levee(id, b, filtre, motifs) { const M = motifs && motifs[id] || INSTRUMENTS[id].motif, k0 = Math.floor(b * 3 + 1e-9); let p = null, n = null; for (let i = 0; i < PLACES * 2 && (p == null || n == null); i++) { const a = k0 - i, c = k0 + 1 + i, ma = M[((a % PLACES) + PLACES) % PLACES], mc = M[((c % PLACES) + PLACES) % PLACES]; if (p == null && ma && filtre(ma, ((a % PLACES) + PLACES) % PLACES)) p = a / 3; if (n == null && mc && filtre(mc, ((c % PLACES) + PLACES) % PLACES)) n = c / 3; } if (p == null || n == null) return 0; const g = n - p, u = (b - p) / g; return Math.min(1, 0.35 + g * 0.65) * Math.pow(Math.max(0, S(PI * Math.pow(borne(u, 0, 1), 0.85))), 0.75); }

  /* ===== les pas. b : battues ; o : { femme, cote (1 ou -1), fort } ; rend la pose (mains, dos, bassin, pivot, genoux).
     appuis : pas par battue ; tours : tours par battue ; ecart : pieds plus ou moins larges ; chemin(b) : où va le corps autour de sa place [de côté, vers l'autre], en mètres ===== */
  const TIENT = (h, l, z) => ({ ancre: 'epaule', p: [l, h, z || 0.1], coude: [0.55, -0.5, -0.8], doigts: [0.55, -0.75, 0.2], paume: [-0.2, -0.3, -0.9], ferme: 0.85 });
  const LIBRE = (h, l, z, o) => ({ ancre: 'epaule', p: [l, h, z], coude: [0.8, -0.8, -0.3], doigts: [0.5, 0.25 + (o || 0), 0.7], paume: [0, -0.9, 0.35], ferme: 0.18 });
  const HAUT = (h, l, z) => ({ ancre: 'epaule', p: [l, h, z], coude: [1, -0.1, 0.1], doigts: [-0.1, 1, 0.05], paume: [-0.7, 0, 0.7], ferme: 0.12 });
  const TETE = { ancre: 'tete', p: [0.145, 0.1, -0.02], coude: [1, 0.15, 0.1], doigts: [-0.45, 0.7, -0.5], paume: [-1, -0.1, 0.1], ferme: 0.2 };
  /** le balancé commun à tous : le poids passe d'un pied à l'autre, le bassin roule, les genoux ne se tendent jamais */
  const roule = (b, a, f, bas) => { const w = S(PI * a * b + PI / 2), v = S(PI * a * b), d = S(2 * PI * a * b - 0.6); return { bassin: [0.042 * f * w, -bas - 0.014 * f * (0.5 + 0.5 * d), 0.022 * f * S(2 * PI * a * b + 0.4)], pivot: [0.05 * f * S(2 * PI * a * b + 1.1), 0.17 * f * v, 0.115 * f * w], tronc: [0.09, -0.15 * f * v, -0.085 * f * w], tete: [0.02 + 0.02 * d, 0.03 * f * v, 0.02 * f * w], epaules: 0.03 + 0.03 * f * d, w, v, h: d }; };
  const PAS = {
    pat_ater: { nom: 'Pat’ atèr', qui: 'tous', battues: 8, appuis: 1, tours: 0, ecart: 1.25, leve: 0.022, vu: 'Pieds nus à plat au sol, genoux pliés (INA, textes sur le maloya)', dit: 'Le balancé de base : pieds à plat, genoux pliés, le bassin mène.',
      chemin: b => [0.05 * S(PI * b / 2), 0.05 * S(PI * b / 4)],
      pose: (b, o) => { const r = roule(b, 1, 1.15, 0.075); return { ...r, genoux: 0.05, ...(o.femme ? { d: TIENT(-0.62 + 0.05 * r.h, 0.42 + 0.05 * r.w, 0.24), g: TIENT(-0.62 - 0.05 * r.h, 0.42 - 0.05 * r.w, 0.24) } : { d: LIBRE(-0.5 + 0.06 * r.w, 0.34, 0.5 + 0.08 * r.v), g: LIBRE(-0.5 - 0.06 * r.w, 0.34, 0.5 - 0.08 * r.v) }) }; } },
    tourne: { nom: 'La jupe qui tourne', qui: 'f', battues: 4, appuis: 2, tours: 0.5, ecart: 1.05, leve: 0.03, jupe: 1, vu: 'Film de 1998 : un tour en une seconde environ, la jupe tenue à deux mains', dit: 'Elle tourne sur place, les deux mains écartent la jupe, qui s’ouvre toute seule avec la vitesse.',
      chemin: () => [0, 0],
      pose: (b, o) => { const r = roule(b, 2, 0.45, 0.045), k = 0.05 * S(PI * b); return { ...r, tronc: [0.02, 0, 0.05 * S(PI * b)], tete: [-0.04, 0.22 * o.cote, 0.05 * o.cote], d: TIENT(-0.44 + k, 0.8, 0.12), g: TIENT(-0.44 - k, 0.8, 0.12), genoux: 0.01 }; } },
    main_tete: { nom: 'La main à la tête', qui: 'f', battues: 8, appuis: 1, tours: 0, ecart: 1.15, leve: 0.025, jupe: 1, vu: 'Film de 1998 : une main près de la tête, l’autre balance la jupe', dit: 'Une main près de la tête, l’autre balance la jupe devant puis de côté.',
      chemin: b => [0.24 * S(PI * b / 2), 0.04 * S(PI * b)],
      pose: (b, o) => { const r = roule(b, 1, 1.25, 0.06), s = S(PI * b), m = TIENT(-0.5 + 0.12 * Math.abs(s), 0.62 - 0.2 * s, 0.3 + 0.28 * s); const haut = { ...TETE, p: [TETE.p[0] + 0.02, TETE.p[1] + 0.02 * r.h, TETE.p[2]] }; return { ...r, tronc: [0.03, r.tronc[1], r.tronc[2] - 0.05 * o.cote], tete: [-0.03, 0.12 * o.cote * s, 0.08 * o.cote], ...(o.cote > 0 ? { d: haut, g: m } : { g: haut, d: m }), genoux: 0.03 }; } },
    face_a_face: { nom: 'Face à face', qui: 'tous', battues: 8, appuis: 1, tours: 0, ecart: 1.3, leve: 0.03, face: 1, vu: 'Textes de l’INA : on se frôle sans jamais se toucher', dit: 'Ils avancent l’un vers l’autre, se frôlent sans se toucher, puis reculent.',
      chemin: b => [0.05 * S(PI * b), 0.24 * (0.5 - 0.5 * C(PI * b / 4))],
      pose: (b, o) => { const r = roule(b, 1, 1.35, 0.095 + 0.035 * (0.5 - 0.5 * C(PI * b / 4))), av = 0.5 - 0.5 * C(PI * b / 4); return { ...r, tronc: [0.13 - 0.12 * av, r.tronc[1], r.tronc[2]], tete: [-0.05, 0, 0.05 * r.w], genoux: 0.06, ...(o.femme ? { d: TIENT(-0.5 + 0.06 * r.v, 0.56 + 0.08 * av, 0.16 + 0.1 * r.w), g: TIENT(-0.5 - 0.06 * r.v, 0.56 + 0.08 * av, 0.16 - 0.1 * r.w) } : { d: LIBRE(-0.2 + 0.05 * r.w, 0.62 + 0.1 * av, 0.34, 0.2), g: LIBRE(-0.2 - 0.05 * r.w, 0.62 + 0.1 * av, 0.34, 0.2) }) }; } },
    bras_leves: { nom: 'Les bras levés', qui: 'tous', battues: 8, appuis: 1, tours: 0, ecart: 1.2, leve: 0.022, vu: 'Film de 1998 : bras levés, buste en arrière, la nuit', dit: 'Les bras montent, le buste part doucement en arrière, les pieds restent au sol.',
      chemin: b => [0.06 * S(PI * b / 2), 0],
      pose: (b, o) => { const r = roule(b, 1, 1.05, 0.085), m = 0.5 - 0.5 * C(PI * b / 4), k = 0.08 * r.w; return { ...r, tronc: [0.05 - 0.24 * m, r.tronc[1], r.tronc[2]], tete: [-0.16 * m, 0.06 * r.v, 0], d: HAUT(vers(0.25, 0.68, m) + k, vers(0.62, 0.42, m), vers(0.4, 0.12, m)), g: HAUT(vers(0.25, 0.68, m) - k, vers(0.62, 0.42, m), vers(0.4, 0.12, m)), genoux: 0.05, cils: 0.35 * m }; } },
    bras_ouverts: { nom: 'Les bras ouverts', qui: 'h', battues: 8, appuis: 1, tours: 0, ecart: 1.55, leve: 0.035, vu: 'Film de 1998 : le danseur, genoux pliés, bras écartés, va d’un côté à l’autre', dit: 'Genoux bien pliés, bras écartés, il passe d’un côté à l’autre.',
      chemin: b => [0.3 * S(PI * b / 2), 0.03 * S(PI * b)],
      pose: (b, o) => { const r = roule(b, 1, 1.3, 0.125); return { ...r, tronc: [0.17, r.tronc[1] * 1.3, r.tronc[2] - 0.05 * S(PI * b / 2)], tete: [-0.1, 0, 0], d: LIBRE(-0.12 + 0.16 * r.w, 0.82, 0.2, 0.1), g: LIBRE(-0.12 - 0.16 * r.w, 0.82, 0.2, 0.1), genoux: 0.09 }; } },
    petits_pas: { nom: 'Les petits pas', qui: 'tous', battues: 4, appuis: 2, tours: 0.125, ecart: 1.2, leve: 0.03, vu: 'Reconstruit : deux appuis par temps, à faire valider', dit: 'Deux petits appuis à plat par temps, en tournant lentement sur place.',
      chemin: () => [0, 0],
      pose: (b, o) => { const r = roule(b, 2, 0.9, 0.11); return { ...r, genoux: 0.07, tronc: [0.15, r.tronc[1], r.tronc[2]], ...(o.femme ? { d: TIENT(-0.55, 0.5, 0.26 + 0.05 * r.v), g: TIENT(-0.55, 0.5, 0.26 - 0.05 * r.v) } : { d: LIBRE(-0.42 + 0.05 * r.w, 0.4, 0.48), g: LIBRE(-0.42 - 0.05 * r.w, 0.4, 0.48) }) }; } }
  };
  const pasDe = femme => Object.keys(PAS).filter(k => PAS[k].qui === 'tous' || PAS[k].qui === (femme ? 'f' : 'h'));
  /** le pas suivant, tiré de la graine : jamais deux fois le même de suite, et la jupe qui tourne revient souvent chez les femmes */
  function suivant(graine, rang, femme, avant) { const L = pasDe(femme).filter(k => k !== avant); if (femme && avant !== 'tourne' && rang % 3 === 2) return 'tourne'; return L[Math.floor(or(graine * 7 + rang * 3 + 1, 0.7548776662) * L.length)]; }

  /* ===== la jupe. En tournant, l'étoffe est un pendule qui s'écarte : tan(angle) = vitesse² × rayon ÷ pesanteur ===== */
  function ouverture(w, L) { let a = 0.1; for (let i = 0; i < 14; i++) a = vers(a, Math.atan(w * w * (0.15 + 0.52 * (L || 0.8) * S(a)) / 9.81), 0.6); return a; }

  /** @param P personnage de KwFX_PERSONNAGES (ou un double pour les tests) ; @param o { place: [x, z], cap, graine, femme, sol } */
  function danseur(P, o) {
    o = o || {}; const femme = o.femme != null ? o.femme : !!P.femme, place = (o.place || [0, 0]).slice(), g = o.graine || 0, cap0 = o.cap || 0, e = o.echelle || 1;
    const D = { P, femme, graine: g, place, cap0, pas: o.pas || 'pat_ater', impose: null, rang: 0, debut: 0, w: 0, voisins: [], glisse: 0 };
    let cap = cap0, x = place[0], z = place[1], vx = 0, vz = 0, avant = null, mele = 1, bAv = null, pose = null; const J = { a: 0.12, va: 0, t: 0, vt: 0, ph: g * 1.7 }, pieds = {}, cote = or(g + 1) < 0.5 ? 1 : -1;
    const station = (c, k) => [(c === 'l' ? 1 : -1) * 0.1 * k * e, (c === (cote > 0 ? 'l' : 'r') ? 0.035 : -0.02) * e], monde = (c, cp, px, pz, k) => { const [a, b] = station(c, k); return [px + a * C(cp) + b * S(cp), pz - a * S(cp) + b * C(cp)]; };
    for (const c of ['l', 'r']) { const [a, b] = monde(c, cap, x, z, 1.2); pieds[c] = { x: a, z: b, cap, y: 0, vol: null }; }
    const choisir = b => { const n = D.impose && (PAS[D.impose].qui === 'tous' || PAS[D.impose].qui === (femme ? 'f' : 'h')) ? D.impose : D.impose ? (femme ? 'main_tete' : 'bras_ouverts') : suivant(g, ++D.rang, femme, D.pas); if (n !== D.pas) { avant = { pas: D.pas, debut: D.debut }; mele = 0; } D.pas = n; D.debut = b; };
    /** imposer un pas (ou null pour les laisser choisir) */
    D.imposer = n => { D.impose = n && PAS[n] ? n : null; D.force = true; };
    const melerMain = (A, B, k) => !A || !B ? B || A : A.ancre !== B.ancre ? (k < 0.5 ? { ...A, _p: 1 } : B) : { ancre: B.ancre, p: A.p.map((v, i) => vers(v, B.p[i], k)), coude: A.coude.map((v, i) => vers(v, B.coude[i], k)), doigts: A.doigts.map((v, i) => vers(v, B.doigts[i], k)), paume: A.paume.map((v, i) => vers(v, B.paume[i], k)), ferme: vers(A.ferme, B.ferme, k) };
    D.maj = (dt, b, tempo) => {
      const vb = (tempo || 100) / 60; if (bAv == null || b < bAv - 0.5) { bAv = b; D.debut = Math.floor(b); } const p0 = PAS[D.pas]; if (D.force || b - D.debut >= p0.battues) { D.force = false; choisir(Math.max(D.debut + (b - D.debut >= p0.battues ? p0.battues * Math.floor((b - D.debut) / p0.battues) : Math.floor(b - D.debut)), 0)); } bAv = b; mele = Math.min(1, mele + dt * vb / 0.9);
      const p = PAS[D.pas], bl = b - D.debut, opt = { femme, cote }, k = doux(mele), A = p.pose(b, opt);
      /* où va le corps : autour de sa place, dans le sens de l'autre ; un ressort lisse les changements de pas */
      const [cx, cz] = p.chemin(bl), fin = doux(Math.min(1, bl * 1.5)), tx = place[0] + (cx * C(cap0) + cz * S(cap0)) * fin, tz = place[1] + (-cx * S(cap0) + cz * C(cap0)) * fin; const K = 60, F = 13; if (dt > 0) { vx += ((tx - x) * K - vx * F) * dt; vz += ((tz - z) * K - vz * F) * dt; }
      /* on se frôle, on ne se touche pas */ for (const q of D.voisins) { const [qx, qz] = q.ou(), dx = x - qx, dz = z - qz, l = Math.hypot(dx, dz) || 1, min = 0.92 + 0.26 * ((p.jupe ? 1 : 0) + (q.D && PAS[q.D.pas].jupe ? 1 : 0)); if (l < min) { vx += dx / l * (min - l) * 40 * dt; vz += dz / l * (min - l) * 40 * dt; } }
      x += vx * dt; z += vz * dt;
      /* le tour : vitesse voulue, puis retour vers l'autre dans le même sens */
      let wv; if (p.tours) wv = 2 * PI * p.tours * vb * cote; else { let d = tour(cap0 - cap); if (Math.abs(D.w) > 2.2 && d * D.w < 0) d += 2 * PI * Math.sign(D.w); wv = borne(d * 4.2, -6.2, 6.2); } D.w += (wv - D.w) * (1 - Math.exp(-dt * (p.tours ? 5 : 7))); cap += D.w * dt;
      /* les pieds : l'un porte, plante au sol ; l'autre se lève à peine et se repose à plat là où le corps sera */
      const i = Math.floor(b * p.appuis), ph = b * p.appuis - i, c = i % 2 ? 'l' : 'r', f = pieds[c], VOL = 0.62, durer = VOL / (p.appuis * vb); for (const n of ['l', 'r']) if (n !== c && pieds[n].vol) { const v = pieds[n].vol; pieds[n].x = v.x1; pieds[n].z = v.z1; pieds[n].cap = v.c1; pieds[n].y = 0; pieds[n].vol = null; }
      if (f.rang !== i && ph < VOL) { f.rang = i; f.vol = { x0: f.x, z0: f.z, c0: f.cap, h: p.leve }; } if (f.vol) { const v = f.vol, reste = Math.max(0, (VOL - ph) / VOL) * durer, avance = reste + 0.5 / (p.appuis * vb) * (p.tours ? 1 : 0), cp = cap + D.w * avance, [ax, az] = monde(c, cp, x + vx * reste, z + vz * reste, p.ecart); v.x1 = ax; v.z1 = az; v.c1 = v.c0 + tour(cp + (c === 'l' ? 1 : -1) * 0.16 - v.c0); const u = borne(ph / VOL, 0, 1), s = doux(u); f.x = vers(v.x0, v.x1, s); f.z = vers(v.z0, v.z1, s); f.cap = vers(v.c0, v.c1, s); f.y = (v.h + 0.02 * Math.min(1, Math.abs(D.w) / 5)) * S(PI * u) * e; if (u >= 1) { f.y = 0; f.vol = null; } }
      const loc = n => { const q = pieds[n], dx = q.x - x, dz = q.z - z; return { x: dx * C(cap) - dz * S(cap), z: dx * S(cap) + dz * C(cap), y: q.y, cap: borne(tour(q.cap - cap), -0.9, 0.9) - (n === 'l' ? 1 : -1) * 0.1 }; };
      /* la pose : fondu depuis le pas d'avant */
      pose = { ...A }; if (avant && k < 1) { const Z = PAS[avant.pas].pose(b, opt); for (const n of ['bassin', 'pivot', 'tronc', 'tete']) pose[n] = Z[n].map((v, j) => vers(v, A[n][j], k)); pose.epaules = vers(Z.epaules || 0, A.epaules || 0, k); pose.genoux = vers(Z.genoux || 0, A.genoux || 0, k); pose.cils = vers(Z.cils || 0, A.cils || 0, k); pose.d = melerMain(Z.d, A.d, k); pose.g = melerMain(Z.g, A.g, k); }
      pose.bassin = pose.bassin.slice(); /* le bassin reste entre les deux pieds */ const L = loc('l'), R = loc('r'); pose.bassin[0] += borne((L.x + R.x) / 2, -0.08, 0.08) * 0.5; pose.bassin[2] += borne((L.z + R.z) / 2, -0.08, 0.08) * 0.5; const ec = Math.hypot(L.x - R.x, L.z - R.z); pose.bassin[1] -= 0.35 * Math.max(0, ec - 0.24); pose.pieds = { l: L, r: R };
      D.x = x; D.z = z; D.cap = cap; D.pieds = pieds; D.pose = pose; if (P.position && P.position.set) { P.position.x = x; P.position.z = z; P.cap = tour(cap); }
      /* la jupe : pendule amorti, en retard sur le corps */
      const h = Math.min(dt, 0.05), but = Math.min(0.88, 0.1 + ouverture(D.w, 0.8) * 0.9 + (p.jupe ? 0.05 : 0)), raid = 26 + 3 * Math.abs(D.w); J.va += ((but - J.a) * raid - J.va * 6.4) * h; J.a = borne(J.a + J.va * h, 0.02, 1); const tv = borne(D.w * 0.12, -0.8, 0.8) + 0.12 * S(PI * b * p.appuis - 0.9) * (p.tours ? 0.3 : 1); J.vt += ((tv - J.t) * 42 - J.vt * 7) * h; J.t += J.vt * h; J.ph += (0.9 + 0.5 * Math.abs(D.w)) * h; D.J = J; return pose;
    };
    D.ou = () => [D.x == null ? place[0] : D.x, D.z == null ? place[1] : D.z];
    if (P.danser) P.danser(() => pose);
    /** à appeler après P.maj(dt) : donne à l'étoffe sa forme et la main qui la tient */
    let mailles = null, tmp = null; D.jupe = () => { if (!P.corps || !P.pretOui) return; if (!mailles || !mailles.length) { mailles = []; P.corps.traverse(m => { if (m.userData && m.userData.kwJupe) mailles.push(m); }); } if (!mailles.length) return; const part = P.enDanse ? doux(P.enDanse()) : 1; for (const m of mailles) { const U = m.userData.kwJupe; m.updateWorldMatrix(true, false); tmp = tmp || P.place('pelvis').clone(); m.worldToLocal(tmp.copy(P.place('pelvis'))); const ty = tmp.y + 0.075; U.kjA.value.set(tmp.x, ty, tmp.z, part); U.kjB.value.set(J.a, J.t, 0, D.long || 0.84); /* la version légère a peu de points : des plis larges et doux, sinon l'ourlet se déchire */ const fin = !m.geometry.attributes.kwD; U.kjC.value.set((0.105 + 0.05 * Math.min(1, J.a)) * (fin ? 1 : 0.42), fin ? 8 : 4, J.ph, 0); const T = pose && pose.d ? [['r', pose.d], ['l', pose.g]] : []; [U.kjD, U.kjE].forEach((q, j) => { const M = T[j], t = M && M[1] && M[1].ferme > 0.6 ? (M[1].ferme - 0.6) / 0.25 : 0; D['t' + j] = (D['t' + j] || 0) + (Math.min(1, t) - (D['t' + j] || 0)) * 0.12; if (!M) return; const v = P.place('middle_01_' + M[0]); if (!v) return; m.worldToLocal(v); q.value.set(v.x, v.y - 0.02, v.z, D['t' + j] * part * 0.96); }); } };
    D.arreter = () => { if (P.danser) P.danser(null); };
    return D;
  }

  /* ===== les musiciens : la main arrive sur l'instrument à l'instant du coup ===== */
  const main = (a, p, coude, doigts, paume, ferme) => ({ ancre: a, p, coude, doigts, paume, ferme });
  const JEU = {
    /* assis sur le tambour couché, une main de chaque côté de la peau, entre les genoux */
    rouler: (b, o) => { const mo = o && o.motifs, gr = levee('rouler', b, c => c[0] === 'grave', mo), bo = levee('rouler', b, c => c[0] === 'bord', mo), t = 0.03 * S(PI * b); return { d: main('hanche', [0.07, -0.13 + 0.30 * gr, 0.335 + 0.05 * gr], [0.9, -0.1, -0.5], [-0.12, -0.95 + 0.6 * gr, 0.25 + 0.4 * gr], [0, -0.25 - 0.4 * gr, -0.95], 0.08), g: main('hanche', [0.12, -0.055 + 0.22 * bo, 0.335 + 0.05 * bo], [0.9, -0.1, -0.5], [-0.2, -0.95 + 0.6 * bo, 0.25 + 0.4 * bo], [0, -0.25 - 0.4 * bo, -0.95], 0.1), tronc: [0.30 - 0.04 * gr, 0.06 * (gr - bo), t], tete: [0.02 + 0.06 * S(2 * PI * b - 0.5), 0.1 * S(PI * b / 4), t], bassin: [0, 0, 0], genoux: 0.34, pieds: { l: { x: 0.34, z: 0.1, y: 0, cap: 0.42 }, r: { x: -0.34, z: 0.1, y: 0, cap: -0.42 } } }; },
    /* debout, le cadre à plat devant le ventre, balancé dans sa largeur */
    kayamb: b => { const s = 0.075 * S(PI * 3 * b + PI / 2) * (0.75 + 0.25 * C(2 * PI * b)), r = roule(b, 1, 0.55, 0.03), m = x => main('poitrine', [0.262 + x, -0.17 + 0.012 * r.h, 0.33], [0.9, -0.7, -0.4], [-0.35, 0.05, 0.9], [-0.55, 0.8, 0], 0.62); return { ...r, d: m(-s), g: m(s), tronc: [0.06, r.tronc[1] * 0.4 + s * 0.5, r.tronc[2]], genoux: 0.02, pieds: { l: { x: 0.13, z: 0.03, y: 0.012 * Math.max(0, -r.w), cap: 0.05 }, r: { x: -0.13, z: -0.02, y: 0.012 * Math.max(0, r.w), cap: -0.05 } } }; },
    piker: (b, o) => baguettes('piker', b, o), sati: (b, o) => baguettes('sati', b, o),
    /* debout : la main gauche tient l'arc et sa calebasse contre le ventre, la droite frappe la corde */
    bob: (b, o) => { const h = levee('bob', b, () => true, o && o.motifs), r = roule(b, 1, 0.5, 0.025); return { ...r, g: main('poitrine', [0.09, -0.13, 0.27], [0.9, -0.6, -0.3], [-0.6, 0.15, 0.55], [-0.6, -0.1, -0.75], 0.85), d: main('poitrine', [0.17 + 0.09 * h, 0.02 + 0.03 * h, 0.36], [0.9, -0.5, -0.2], [-0.5, 0.45, 0.7], [-0.7, -0.5, 0], 0.85), tronc: [0.02, r.tronc[1] * 0.4, r.tronc[2]], pieds: { l: { x: 0.12, z: 0.03, y: 0, cap: 0.05 }, r: { x: -0.12, z: -0.02, y: 0, cap: -0.05 } } }; },
    /* autour : on tape dans ses mains sur le temps, en se balançant */
    autour: (b, o) => { const r = roule(b, 1, 0.6 + 0.3 * (o && o.vif || 0), 0.03), tape = o && o.tape !== false, u = b - Math.floor(b), ec = 0.02 + 0.15 * Math.pow(S(PI * u), 0.8), m = { ancre: 'poitrine', p: [0.03 + ec, -0.03, 0.29], coude: [1, -0.9, -0.1], doigts: [-0.15, 0.75, 0.65], paume: [-1, 0, 0], ferme: 0.06 }; return { ...r, ...(tape ? { d: m, g: { ...m, doigts: [-0.02, 0.5, 0.85] } } : {}), pieds: { l: { x: 0.115, z: 0.02, y: 0.014 * Math.max(0, -r.w), cap: 0.05 }, r: { x: -0.115, z: -0.015, y: 0.014 * Math.max(0, r.w), cap: -0.05 } } }; }
  };
  function baguettes(id, b, o) { const mo = o && o.motifs, d = levee(id, b, c => c[0] === 'd', mo), g = levee(id, b, c => c[0] === 'g', mo), t = 0.03 * S(PI * b), m = h => main('hanche', [0.17, 0.165 + 0.16 * h, 0.30 - 0.03 * h], [0.9, -0.6, -0.4], [-0.32, -0.12 + 0.55 * h, 0.9], [-0.35, -0.9, 0], 0.9); return { d: m(d), g: m(g), tronc: [0.16, 0.04 * (d - g), t], tete: [0.1 + 0.05 * S(2 * PI * b - 0.5), 0, t], bassin: [0.02 * S(PI * b), -0.02, 0], pivot: [0, 0, 0.03 * S(PI * b)], genoux: 0.02, pieds: { l: { x: 0.14, z: 0.03, y: 0, cap: 0.05 }, r: { x: -0.14, z: -0.02, y: 0, cap: -0.05 } } }; }

  /* ===== la ronde : les musiciens en arc, les danseurs par deux au milieu, les gens autour ; une ouverture devant, pour voir ===== */
  function tirer(graine, o) {
    o = o || {}; const g = Math.floor(+graine) || 1, nd = borne(o.danseurs == null ? 4 : o.danseurs, 1, 8), na = borne(o.autour == null ? 8 : o.autour, 0, 16), L = { graine: g, danseurs: [], musiciens: [], autour: [] }, RAY = 2.9 + 0.16 * nd, r = (i, k) => or(g * 13 + i * 5 + k, 0.7548776662);
    const n2 = Math.ceil(nd / 2), centres = n2 === 1 ? [[0, 0.2]] : n2 === 2 ? [[-1.35, 0], [1.35, 0.35]] : n2 === 3 ? [[-1.6, -0.35], [1.6, -0.35], [0, 1.25]] : [[-1.7, -0.7], [1.7, -0.7], [-1.35, 1.35], [1.35, 1.35]];
    for (let i = 0; i < nd; i++) { const c = centres[i >> 1], s = i % 2 ? 1 : -1, a = PI / 2 + (r(i >> 1, 1) - 0.5) * 0.7 + (n2 === 3 && i > 3 ? 0 : 0), seul = i === nd - 1 && nd % 2 === 1, dx = S(a) * 0.76 * s, dz = C(a) * 0.76 * s, x = c[0] + (seul ? 0 : dx), z = c[1] + (seul ? 0 : dz); L.danseurs.push({ place: [x, z], cap: seul ? 0 : Math.atan2(-dx, -dz), femme: i % 4 === 0 || i % 4 === 2 || (i % 4 === 1 && r(i, 2) < 0.35), graine: g * 11 + i * 17 + 5, avec: seul ? -1 : i ^ 1 }); }
    const M = ['bob', 'piker', 'rouler', 'kayamb', 'sati']; M.forEach((id, i) => { const a = PI + (i - 2) * 0.33, d = RAY + (id === 'rouler' ? 0.15 : 0.1); L.musiciens.push({ quoi: id, place: [S(a) * d, C(a) * d], cap: a - PI, femme: id === 'kayamb' || (id === 'sati' && r(i, 3) < 0.5), graine: g * 11 + 200 + i * 13 }); });
    for (let i = 0; i < na; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2), a = s * (PI - 0.98 - k * 0.27 - 0.03 * r(i, 4)), d = RAY + 0.25 + 0.3 * r(i, 5); if (Math.abs(a) < 0.5) continue; L.autour.push({ place: [S(a) * d, C(a) * d], cap: tour(a + PI), femme: r(i, 6) < 0.52, tape: r(i, 7) < 0.7, vif: r(i, 8), graine: g * 11 + 400 + i * 19 }); }
    L.rayon = RAY; return L;
  }

  const SOURCES = [
    { titre: 'The history of maloya, RFO, 19 décembre 1998', ou: 'INA, Danses sans visa', url: 'https://fresques.ina.fr/danses-sans-visa-en/fiche-media/Dasavi00600/the-history-of-maloya.html', pour: 'Postures, tour de jupe, main à la tête, bras levés, place des musiciens, jeu du roulèr et du kayamb' },
    { titre: 'La danse comme marqueur identitaire à la Réunion et aux Antilles', ou: 'INA, Danses sans visa', url: 'https://fresques.ina.fr/danses-sans-visa/parcours/0009/la-danse-comme-marqueur-identitaire-a-la-reunion-et-aux-antilles.html', pour: 'Pieds à plat au sol, aucun contact entre les danseurs' },
    { titre: 'Les instruments du maloya', ou: 'Ethnomusicscape', url: 'https://www.ethnomusicscape.de/reunion-Dateien/MusicalInstrumentsReunion.pdf', pour: 'Tailles du roulèr et du kayamb, façon de jouer, rythme ternaire' }
  ];
  const API = { VERSION, PLACES, INSTRUMENTS, PAS, JEU, SOURCES, coups, levee, pasDe, suivant, ouverture, danseur, tirer, jouer: (P, quoi, o) => { const M = { P, quoi, pose: null, maj: b => { M.pose = JEU[quoi](b, o); } }; M.maj(0); if (P.danser) P.danser(() => M.pose); return M; } };
  const SAVOIR = { sujet: 'maloya : ronde, pas, jupe qui tourne, musiciens', version: VERSION, date: '2026-12-28', moduleNom: 'kwelafe-fx-maloya.js', resume: 'Une ronde de maloya : sept pas reconstruits d\'après des films publics, pieds plantés, jupe qui s\'ouvre selon la vitesse du tour, cinq musiciens calés sur la battue ternaire, gens autour. KwFX_MALOYA.tirer, danseur, jouer, coups.', quand: ['kabar', 'fête dans la kour', 'danse', 'musique réunionnaise', 'jupe longue qui tourne'],
    regles: ['Le maloya se danse pieds nus à plat, genoux pliés, bassin qui mène ; les danseurs se frôlent sans se toucher (INA).', 'Une danse se règle sur la battue de la musique, jamais sur le temps qui passe : musiciens, danseurs et sons lisent la même horloge.', 'Un pied qui porte ne bouge pas dans le monde : on le garde planté et c\'est le corps qui tourne au-dessus, puis le pied libre se pose là où le corps sera.', 'Une jupe qui tourne est un pendule : tan(angle) = vitesse² × rayon ÷ pesanteur ; elle s\'ouvre et retombe en retard, elle ne se dessine pas.', 'Ne pas copier la chorégraphie d\'une troupe, ne pas mettre en scène une cérémonie (servis kabaré) ; dire que les pas sont reconstruits et les faire valider.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
