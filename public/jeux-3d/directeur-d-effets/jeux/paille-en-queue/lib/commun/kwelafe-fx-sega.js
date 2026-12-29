/*! KwFX Séga 1.0 (29 décembre 2026), Kwélafé Production.
 * Un bal la poussière : des couples qui dansent le séga sur la terre battue, quatre musiciens, et la poussière que les pas soulèvent, tous calés sur la même battue.
 * Les figures ont leur nom dans les sources (INA, fiche du patrimoine immatériel) : roulé, piqué, terre à terre, dos à dos, chaloupé. Leur dessin est RECONSTRUIT : ni une capture, ni la chorégraphie d'une troupe. À faire valider par des danseurs de l'île.
 * L'air joué est composé ici pour le labo : ce n'est pas une chanson connue.
 *   const R = KwFX_SEGA.tirer(7, { couples: 3 });                       // calcul pur : qui, où
 *   const c = KwFX_SEGA.couple(lui, elle, R.couples[0]);  c.maj(dt, battue, tempo);  lui.maj(dt); elle.maj(dt);  c.jupe();
 *   const p = KwFX_SEGA.poussiere();  c.appuis().forEach(a => p.lever(a.x, a.z, a.force, secheresse));  p.maj(dt);
 *   KwFX_SEGA.coups(b0, b1)                                             // les notes et les coups entre deux instants, en battues
 * Une battue = un temps, partagé en trois. Mètres, y vers le haut, un corps regarde vers +z quand son cap vaut 0, sa gauche est vers +x. */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_SEGA = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.0', PI = Math.PI, S = Math.sin, C = Math.cos, borne = (x, a, b) => Math.max(a, Math.min(b, x)), doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, vers = (a, b, t) => a + (b - a) * t, tour = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, or = (i, k) => (i * (k || 0.6180339887) + 0.31) % 1, mod = (a, n) => ((a % n) + n) % n;

  /* ===== l'air : seize mesures de quatre battues, en sol, écrites ici. Une mesure = douze places ; « - » tient la note, « . » se tait ===== */
  const NOTES = { 'fa#': 66, sol: 67, la: 69, si: 71, do: 72, re: 74, mi: 76, 'fa#+': 78, 'sol+': 79 };
  const ACCORDS = { G: { nom: 'sol', basse: 43, notes: [55, 59, 62, 67], souffle: -1 }, D: { nom: 'ré septième', basse: 50, notes: [54, 57, 60, 62], souffle: 1 }, C: { nom: 'do', basse: 48, notes: [55, 60, 64, 67], souffle: 1 } };
  const M1 = ['G', 're . si sol . si re - - si - .'], M2 = ['D', 'do . la fa# . la do - - la - .'], M3 = ['D', 'la . si do . re mi - re do - la'], M4 = ['G', 'si - - re - - sol - - - . .'], M3b = ['D', 'la . si do . mi re - do la - fa#'], M4b = ['G', 'sol - - si - re sol+ - - - . .'];
  const AIR = [M1, M2, M3, M4, M1, M2, M3b, M4b, ['C', 'mi - mi sol+ - mi do - - mi - .'], ['G', 're - re si - re sol - - si - .'], ['D', 'la . la do . la fa# - la do - mi'], ['G', 're - - si - - sol - - - . .'], M1, M2, M3b, M4b].map(([accord, t]) => { const p = t.split(' '), L = []; p.forEach((n, i) => { if (n === '.' || n === '-') return; let d = 1; while (p[i + d] === '-') d++; L.push({ i, note: NOTES[n], duree: d }); }); return { accord, melodie: L }; });
  const MESURE = 12, BOUCLE = AIR.length * 4 /* battues */;
  const INSTRUMENTS = {
    accordeon: { nom: 'Ralé-poussé', dit: 'L’accordéon diatonique. On tire et on pousse le soufflet : la même touche ne donne pas la même note dans les deux sens. Ici, il se ferme sur l’accord de sol et s’ouvre sur les autres.' },
    violon: { nom: 'Violon', dit: 'Il tient les notes longues, un coup d’archet dans un sens puis dans l’autre.' },
    banjo: { nom: 'Banjo', dit: 'Souvent fait à la maison, disent les textes. La basse sur le temps, l’accord juste après.' },
    triangle: { nom: 'Triangle', dit: 'Deux coups étouffés par la main, puis un coup qui sonne.' }
  };
  const VIOLON = { G: [71, 74, 67], D: [69, 72, 66], C: [72, 76, 67] };
  /** ce que joue un instrument à la place k (douze par mesure) : { coup, force, note, notes, duree } ou null ; duree en places */
  function place(id, k) {
    const m = AIR[mod(Math.floor(k / MESURE), AIR.length)], i = mod(k, MESURE), a = ACCORDS[m.accord], t = i % 3;
    if (id === 'accordeon') { const n = m.melodie.find(x => x.i === i); return n ? { coup: 'note', force: i % 6 === 0 ? 1 : 0.8, note: n.note, duree: n.duree, sens: a.souffle } : null; }
    if (id === 'violon') { const j = i === 0 ? 0 : i === 6 ? 1 : i === 9 ? 2 : -1; return j < 0 ? null : { coup: j % 2 ? 'pousse' : 'tire', force: 0.7, note: VIOLON[m.accord][j], duree: j ? 3 : 6 }; }
    if (id === 'banjo') { const basse = i % 6 === 0; return t === 1 ? null : basse ? { coup: 'basse', force: 0.85, notes: [a.basse + (i ? 7 : 0)], duree: 2 } : { coup: 'accord', force: t === 0 ? 0.75 : 0.5, notes: a.notes, duree: 1 }; }
    if (id === 'triangle') return t === 2 ? { coup: 'ouvert', force: 0.8, duree: 2 } : { coup: 'ferme', force: t ? 0.35 : 0.55, duree: 0.4 };
    return null;
  }
  /** les coups entre deux instants (en battues), b1 exclu : [{ b, qui, coup, force, ... }] */
  function coups(b0, b1, qui) { const L = []; for (const id of qui || Object.keys(INSTRUMENTS)) for (let k = Math.ceil(b0 * 3 - 1e-7); k / 3 < b1 - 1e-7; k++) { const c = place(id, k); if (c) L.push({ b: k / 3, qui: id, ...c }); } return L.sort((x, y) => x.b - y.b); }
  /** le coup d'avant et le coup d'après, pour placer la main : [avant, après] */
  function autourDe(id, b, filtre) { const k0 = Math.floor(b * 3 + 1e-9); let p = null, n = null; for (let i = 0; i < 26 && !(p && n); i++) { const x = p ? null : place(id, k0 - i), y = n ? null : place(id, k0 + 1 + i); if (x && (!filtre || filtre(x))) p = { b: (k0 - i) / 3, ...x }; if (y && (!filtre || filtre(y))) n = { b: (k0 + 1 + i) / 3, ...y }; } return [p, n]; }
  function levee(id, b, filtre) { const [p, n] = autourDe(id, b, filtre); if (!p || !n) return 0; const g = n.b - p.b, u = (b - p.b) / g; return Math.min(1, 0.35 + g * 0.65) * Math.pow(Math.max(0, S(PI * Math.pow(borne(u, 0, 1), 0.85))), 0.75); }
  /** le soufflet : 0 fermé, 1 grand ouvert. Chaque mesure le ferme ou l'ouvre selon l'accord ; il revient toujours à la même place */
  const OUVERT = (() => { const L = [0.6]; AIR.forEach((m, i) => L.push(L[i] + 0.28 * ACCORDS[m.accord].souffle)); const bas = Math.min(...L), haut = Math.max(...L); return L.map(x => 0.12 + 0.8 * (x - bas) / (haut - bas)); })();
  function soufflet(b) { const m = mod(b, BOUCLE) / 4, i = Math.floor(m), u = m - i; return vers(OUVERT[i], OUVERT[i + 1], u) + 0.012 * S(2 * PI * b); }

  /* ===== les figures. b : battues depuis le début de la figure.
     prise : comment ils se tiennent ; ecart : distance entre les deux corps ; tours : tours du couple par battue ; moi(b) : ce que chacun tourne sur lui-même (en tours) ; pose(b, femme) ===== */
  const roule = (b, a, f, bas) => { const w = C(PI * a * b), v = S(PI * a * b), d = S(2 * PI * a * b - 0.6); return { bassin: [0.040 * f * w, -bas - 0.013 * f * (0.5 + 0.5 * d), 0], pivot: [0, 0.14 * f * v, 0.105 * f * w], tronc: [0.03, -0.12 * f * v, -0.08 * f * w], tete: [0.02 * d, 0.03 * f * v, 0.02 * f * w], w, v, h: d }; };
  const FIGURES = {
    balance: { nom: 'Le balancé', battues: 8, appuis: 1, leve: 0.022, pas: 1, prise: 'fermee', ecart: () => 0.50, tours: 0.028, source: 'reconstruit', vu: 'La fiche du patrimoine : partenaires « proches », déhanchés, pas en avant et en arrière', dit: 'Le pas de repos : le poids passe d’un pied à l’autre, tous les deux du même côté.',
      pose: b => ({ ...roule(b, 1, 1, 0.035), avance: 0.07 * S(PI * b / 2) }) },
    chaloupe: { nom: 'Chaloupé', battues: 8, appuis: 1, leve: 0.02, pas: 1.15, prise: 'fermee', ecart: () => 0.49, tours: 0.03, source: 'nom', vu: 'Figure nommée par l’INA et par la fiche du patrimoine', dit: 'Le grand balancement : tout le corps penche d’un côté puis de l’autre, comme une chaloupe.',
      pose: b => { const r = roule(b, 1, 1.7, 0.075); return { ...r, tronc: [0.03, r.tronc[1], 0.13 * S(PI * b + 1.2)], cote: 0.06 * C(PI * b), genoux: 0.03 }; } },
    roule: { nom: 'Roulé', battues: 8, appuis: 1, leve: 0.014, pas: 1.15, prise: 'hanches', ecart: () => 0.62, tours: 0.012, source: 'nom', vu: 'INA : une « rotation continue du bassin »', dit: 'Le bassin tourne en rond sans s’arrêter ; les épaules, elles, ne bougent presque pas.',
      pose: b => { const r = roule(b, 1, 0.3, 0.085), a = PI * b; return { ...r, bassin: [0.062 * C(a), -0.085 - 0.006 * S(2 * a), 0.05 * S(a)], pivot: [-0.15 * S(a), 0.05 * S(a), 0.16 * C(a)], tronc: [0.13 * S(a) * 0.85 + 0.03, 0, -0.14 * C(a)], tete: [0, 0, 0], genoux: 0.045 }; } },
    pike: { nom: 'Piqué', battues: 8, appuis: 2, leve: 0.062, pas: 1, prise: 'mains', ecart: () => 0.74, tours: 0.03, source: 'nom', vu: 'Figure nommée par l’INA et par la fiche du patrimoine', dit: 'Deux petits appuis secs par temps : le pied monte et pique la terre. C’est lui qui fait le plus de poussière.',
      pose: b => { const r = roule(b, 2, 0.55, 0.045); return { ...r, bassin: [r.bassin[0], -0.045 + 0.018 * Math.abs(S(2 * PI * b)), 0], tete: [0.05, 0, 0] }; } },
    ter_a_ter: { nom: 'Tèr à tèr', battues: 8, appuis: 1, leve: 0.009, pas: 1.5, glisse: 1, prise: 'jupe', ecart: b => 0.72 + 0.34 * descendre(b), tours: 0.02, source: 'nom', vu: 'Figure nommée par l’INA et par la fiche du patrimoine, qui parle aussi de genoux fléchis', dit: 'Ils descendent, genoux ouverts, les pieds glissent sans quitter la terre, puis ils remontent.',
      pose: b => { const k = descendre(b), r = roule(b, 1, 1.15, 0.05 + 0.21 * k); return { ...r, tronc: [0.03 + 0.13 * k, r.tronc[1], r.tronc[2]], tete: [-0.12 * k, 0, 0], genoux: 0.03 + 0.17 * k }; } },
    dos_a_dos: { nom: 'Dos à dos', battues: 8, appuis: 1, leve: 0.03, pas: 1.05, prise: 'jupe', ecart: b => 0.80 - 0.32 * doux((b - 1.6) / 0.9) * (1 - doux((b - 4.6) / 0.9)), tours: 0.012, moi: b => 0.5 * doux(b / 1.9) + 0.5 * doux((b - 5.1) / 1.9), source: 'nom', vu: 'Figure nommée par l’INA et par la fiche du patrimoine', dit: 'Chacun fait un demi-tour, ils dansent dos contre dos sans se voir, puis finissent le tour et se retrouvent.',
      pose: b => { const r = roule(b, 1, 1.25, 0.06); return { ...r, tete: [0, 0.35 * doux((b - 2) / 0.8) * (1 - doux((b - 4.6) / 0.8)), 0], genoux: 0.03 }; } },
    tour: { nom: 'Le tour', battues: 8, appuis: 2, leve: 0.026, pas: 0.9, prise: 'fermee', ecart: () => 0.49, tours: 0.25, source: 'reconstruit', vu: 'La fiche du patrimoine : ils tournent sur eux-mêmes sans se séparer', dit: 'Le couple tourne sur place sans se lâcher, à petits pas, et la jupe s’ouvre.',
      pose: b => ({ ...roule(b, 2, 0.4, 0.03), tronc: [-0.03, 0, 0] }) }
  };
  function descendre(b) { return doux(b / 2.2) * (1 - doux((b - 5.4) / 2.2)); }
  const NOMS = Object.keys(FIGURES);
  /** la figure suivante, tirée de la graine : le balancé revient souvent, jamais deux fois la même de suite */
  function suivante(graine, rang, avant) { if (avant !== 'balance' && rang % 3 === 1) return 'balance'; const L = NOMS.filter(n => n !== avant && n !== 'balance'); return L[Math.floor(or(graine * 7 + rang * 3 + 1, 0.7548776662) * L.length)]; }

  /* ===== la jupe. En tournant, l'étoffe est un pendule qui s'écarte : tan(angle) = vitesse² × rayon ÷ pesanteur (le même calcul que KwFX Maloya) ===== */
  function ouverture(w, L) { let a = 0.1; for (let i = 0; i < 14; i++) a = vers(a, Math.atan(w * w * (0.15 + 0.52 * (L || 0.8) * S(a)) / 9.81), 0.6); return a; }

  /** @param lui, elle personnages de KwFX_PERSONNAGES (ou des doubles pour les tests) ; @param o { angle, rayon, graine, tailles: [1.75, 1.62] } : le couple suit un cercle, dans le sens des aiguilles d'une montre vu d'en haut */
  function couple(lui, elle, o) {
    o = o || {}; const g = o.graine || 0, K = { graine: g, angle: o.angle || 0, rayon: o.rayon == null ? 1.7 : o.rayon, centre: o.centre || [0, 0], figure: 'balance', impose: null, debut: 0, rang: 0, cap: o.cap == null ? or(g + 3) * 2 * PI : o.cap, ecart: 0.5, x: 0, z: 0, w: 0 };
    let bAv = null, avant = null, mele = 1, moi0 = 0, pousse = []; const D = [lui, elle].map((P, i) => ({ P, femme: i === 1, h: ((o.tailles || [])[i] || (i ? 1.62 : 1.75)) / 1.7, moi: 0, x: 0, z: 0, cap: 0, pieds: {}, pose: null, main: {}, w: 0, J: { a: 0.1, va: 0, t: 0, vt: 0, ph: g * 1.7 } }));
    K.lui = D[0]; K.elle = D[1]; K.deux = D;
    const lieu = () => { K.x = K.centre[0] + S(K.angle) * K.rayon; K.z = K.centre[1] + C(K.angle) * K.rayon; }; lieu();
    /* où est chacun : l'homme et la femme de part et d'autre du milieu, face à face, plus ce que la figure ajoute */
    const situer = (d, p) => { const s = d.femme ? 1 : -1, dx = S(K.cap), dz = C(K.cap), lx = C(K.cap), lz = -S(K.cap), a = p.avance || 0, c = p.cote || 0; return [K.x + dx * (s * K.ecart / 2 + a) + lx * c, K.z + dz * (s * K.ecart / 2 + a) + lz * c, K.cap + (d.femme ? PI : 0) + d.moi * 2 * PI]; };
    const station = (d, c, k) => [(c === 'l' ? 1 : -1) * 0.095 * k * d.h, (c === (d.femme ? 'l' : 'r') ? 0.03 : -0.02) * d.h], monde = (d, c, cp, px, pz, k) => { const [a, b] = station(d, c, k); return [px + a * C(cp) + b * S(cp), pz - a * S(cp) + b * C(cp)]; };
    for (const d of D) { [d.x, d.z, d.cap] = situer(d, {}); for (const c of ['l', 'r']) { const [a, b] = monde(d, c, d.cap, d.x, d.z, 1); d.pieds[c] = { x: a, z: b, cap: d.cap, y: 0, vol: null }; } }
    const choisir = b => { const n = K.impose || suivante(g, ++K.rang, K.figure); avant = { f: K.figure, debut: K.debut }; mele = 0; K.figure = n; K.debut = b; moi0 = Math.round(K.elle.moi); };
    /** imposer une figure (ou null pour les laisser choisir) */
    K.imposer = n => { K.impose = n && FIGURES[n] ? n : null; K.force = true; };
    /** les pieds qui viennent de se poser depuis le dernier appel : [{ x, z, force }] */
    K.appuis = () => { const L = pousse; pousse = []; return L; };

    /* ---- les mains. Tout est donné dans le repère du corps, en mètres depuis le sol (ancre « sol ») : on peut ainsi passer d'une prise à l'autre sans saut ---- */
    const loc = (d, x, y, z) => { const dx = x - d.x, dz = z - d.z; return [dx * C(d.cap) - dz * S(d.cap), y, dx * S(d.cap) + dz * C(d.cap)]; }, versMonde = (d, x, y, z) => [d.x + x * C(d.cap) + z * S(d.cap), y, d.z - x * S(d.cap) + z * C(d.cap)];
    const libre = (d, p, c, h, l, z, m) => { const s = c === 'g' ? 1 : -1; return { p: [s * (0.17 + l * 0.54) * d.h + p.bassin[0] * 0.7, (1.41 + h * 0.54) * d.h + p.bassin[1], (z * 0.54 + p.tronc[0] * 0.35) * d.h + (p.bassin[2] || 0)], ...m }; };
    const SUR = { coude: [0.9, -0.55, -0.1], doigts: [-0.75, 0.1, 0.55], paume: [-0.55, -0.55, 0.45], ferme: 0.22 };
    function mains(d, prise, p, q /* le partenaire */, pq) {
      const f = d.femme, autre = f ? 0 : 1, hq = D[autre].h, jupe = (h, l, z) => ['d', 'g'].map(c => libre(d, p, c, h, l, z, { coude: [0.55, -0.5, -0.8], doigts: [0.55, -0.75, 0.2], paume: [-0.2, -0.3, -0.9], ferme: 0.85, jupe: 1 }));
      const surHanche = c => ({ p: [(c === 'g' ? 1 : -1) * 0.205 * d.h + p.bassin[0], 1.03 * d.h + p.bassin[1], (p.bassin[2] || 0) - 0.02], coude: [1, 0.1, -0.7], doigts: [-0.2, -0.5, 0.8], paume: [-1, 0, -0.25], ferme: 0.3 });
      /* le point où deux mains se tiennent, le même pour les deux : du côté gauche de l'homme (s = 1) ou du droit (s = -1) */
      const noeud = (s, dehors, haut) => { const L = K.lui, E_ = K.elle, lx = C(K.cap), lz = -S(K.cap); return [(L.x + E_.x) / 2 + lx * s * dehors, haut, (L.z + E_.z) / 2 + lz * s * dehors]; };
      const tenir = (s, dehors, haut, c) => { const n = loc(d, ...noeud(s, dehors, haut)), l = Math.hypot(n[0] * 0.5, n[2]) || 1, sx = c === 'g' ? 1 : -1; n[0] -= n[0] * 0.5 / l * 0.055; n[2] -= n[2] / l * 0.075; return { p: n, coude: [0.8, -0.9, -0.2], doigts: [sx * n[0] > 0.3 ? 0.35 : -0.1, 0.25, 0.9], paume: f ? [-0.35, -0.85, 0.2] : [-0.35, 0.85, -0.2], ferme: 0.5, tenue: 1 }; };
      if (prise === 'fermee') {
        const haut = 1.24 * (D[0].h + D[1].h) / 2 + 0.03 * S(PI * K.b) + (p.bassin[1] + pq.bassin[1]) / 2;
        if (!f) { /* sa main droite à la taille de sa cavalière, côté dos ; sa gauche tient la main de sa cavalière */ const t = loc(d, ...versMonde(q, 0.185 * hq + pq.bassin[0], 1.075 * hq + pq.bassin[1], -0.015)); return { d: { p: t, coude: [0.95, -0.35, 0.1], doigts: [0.62, 0.12, 0.72], paume: [0.82, -0.1, -0.5], ferme: 0.2 }, g: tenir(1, 0.45, haut, 'g') }; }
        const e = loc(d, ...versMonde(q, -0.175 * hq + pq.bassin[0] * 0.6 - pq.tronc[2] * 0.4, 1.435 * hq + pq.bassin[1], 0.085)); return { g: { p: e, coude: [0.8, -0.6, 0.1], doigts: [-0.1, 0.12, 1], paume: [-0.1, -1, 0.05], ferme: 0.2 }, d: tenir(1, 0.45, haut, 'd') };
      }
      if (prise === 'mains') { const haut = 1.0 * (D[0].h + D[1].h) / 2 + 0.02 * S(2 * PI * K.b); return { d: tenir(f ? 1 : -1, 0.24, haut, 'd'), g: tenir(f ? -1 : 1, 0.24, haut, 'g') }; }
      if (prise === 'hanches') return { d: surHanche('d'), g: surHanche('g') };
      if (f) { const [a, b] = jupe(-0.52 + 0.03 * p.h, 0.52 + 0.05 * p.w, 0.2 + 0.06 * p.v); return { d: a, g: b }; }
      const m = { coude: [0.8, -0.8, -0.3], doigts: [0.45, 0.2, 0.75], paume: [0, -0.9, 0.35], ferme: 0.22 }; return { d: libre(d, p, 'd', -0.42 + 0.05 * p.w, 0.5, 0.42 + 0.05 * p.v, m), g: libre(d, p, 'g', -0.42 - 0.05 * p.w, 0.5, 0.42 - 0.05 * p.v, m) };
    }
    /* une main ne va jamais plus loin que le bras : elle lâche le partenaire au lieu de s'étirer */ const atteint = (p, y) => { const x = p[0] - 0.18, h = p[1] - y, l = Math.hypot(x, h, p[2]), k = l > 0.56 ? 0.56 / l : 1; return [0.18 + x * k, y + h * k, p[2] * k]; };
    const meler = (A, B, k) => { const m = (x, y) => x.map((v, i) => vers(v, y[i], k)); return { ...B, p: m(A.p, B.p), coude: m(A.coude, B.coude), doigts: m(A.doigts, B.doigts), paume: m(A.paume, B.paume), ferme: vers(A.ferme, B.ferme, k) }; }, rendre = (m, d, p) => ({ ancre: 'sol', p: atteint([m.p[0] * m.s / d.h, m.p[1] / d.h, m.p[2] / d.h], 1.41 + p.bassin[1] / d.h), coude: m.coude, doigts: m.doigts, paume: m.paume, ferme: m.ferme });

    K.maj = (dt, b, tempo) => {
      const vb = (tempo || 96) / 60; if (bAv == null || b < bAv - 0.5) K.debut = Math.floor(b); K.b = b; bAv = b; const f0 = FIGURES[K.figure];
      if (K.force || b - K.debut >= f0.battues) { const fini = b - K.debut >= f0.battues; if (!fini && K.impose === K.figure) K.force = false; else { K.force = false; if (fini && K.impose === K.figure) { K.debut += f0.battues * Math.floor((b - K.debut) / f0.battues); moi0 = Math.round(K.elle.moi); } else choisir(fini ? K.debut + f0.battues * Math.floor((b - K.debut) / f0.battues) : b); } }
      mele = Math.min(1, mele + dt * vb / 1.1); const F = FIGURES[K.figure], bl = b - K.debut, k = doux(mele), Fa = avant && k < 1 ? FIGURES[avant.f] : null, l = 1 - Math.exp(-dt * 6);
      /* le couple : il avance doucement sur le cercle, il tourne, il s'écarte et se rapproche */
      K.angle -= dt * vb * (F.tours > 0.1 ? 0.03 : 0.05); lieu(); const wv = -2 * PI * F.tours * vb; K.w += (wv - K.w) * (1 - Math.exp(-dt * 2.6)); K.cap += K.w * dt; K.ecart += (F.ecart(bl) - K.ecart) * l;
      const P2 = D.map(d => { const bb = d.femme ? 1 / F.appuis : 0 /* même côté du monde : l'un est le miroir de l'autre */, A = F.pose(bl, d.femme); if (d.femme) for (const n of ['bassin', 'pivot', 'tronc', 'tete']) A[n] = A[n].map((v, i) => (n === 'bassin' ? i === 0 : i > 0) ? -v : v); void bb; if (d.femme) { A.w = -A.w; A.v = -A.v; } A.cote = (A.cote || 0); A.avance = A.avance || 0; if (!Fa) return A; const Z = Fa.pose(b - avant.debut, d.femme); if (d.femme) for (const n of ['bassin', 'pivot', 'tronc', 'tete']) Z[n] = Z[n].map((v, i) => (n === 'bassin' ? i === 0 : i > 0) ? -v : v); for (const n of ['bassin', 'pivot', 'tronc', 'tete']) A[n] = A[n].map((v, i) => vers(Z[n][i], v, k)); for (const n of ['genoux', 'cote', 'avance']) A[n] = vers(Z[n] || 0, A[n] || 0, k); return A; });
      D.forEach((d, i) => {
        const but = moi0 + (F.moi ? F.moi(bl) : 0), cap0 = d.cap, x0 = d.x, z0 = d.z; d.moi += borne(but - d.moi, -1.2 * vb * dt, 1.2 * vb * dt); [d.x, d.z, d.cap] = situer(d, P2[i]); const h = Math.max(dt, 1e-4), vx = dt ? (d.x - x0) / h : 0, vz = dt ? (d.z - z0) / h : 0; if (dt) { d.w += ((d.cap - cap0) / h - d.w) * (1 - Math.exp(-dt * 14)); d.vx = vers(d.vx || 0, vx, 1 - Math.exp(-dt * 14)); d.vz = vers(d.vz || 0, vz, 1 - Math.exp(-dt * 14)); }
        /* les pieds : l'un porte, planté ; l'autre se pose là où le corps sera */
        const ap = F.appuis, n = Math.floor(b * ap), ph = b * ap - n, c = (n + (d.femme ? 1 : 0)) % 2 ? 'l' : 'r', q = d.pieds[c], VOL = 0.6, durer = VOL / (ap * vb); const poser = m => { const e = d.pieds[m]; const v = e.vol; e.x = v.x1; e.z = v.z1; e.cap = v.c1; e.y = 0; e.vol = null; const L = Math.hypot(v.x1 - v.x0, v.z1 - v.z0); pousse.push({ x: e.x + S(e.cap) * 0.09, z: e.z + C(e.cap) * 0.09, force: borne((v.h / 0.062) * 0.75 + L * 1.1 + (F.glisse ? 0.35 : 0) + Math.min(0.3, Math.abs(d.w) * 0.08), 0.08, 1.2), femme: d.femme }); };
        for (const m of ['l', 'r']) if (m !== c && d.pieds[m].vol) poser(m);
        if (q.rang !== n && ph < VOL) { q.rang = n; q.vol = { x0: q.x, z0: q.z, c0: q.cap, h: F.leve }; }
        if (q.vol) { const v = q.vol, reste = Math.max(0, (VOL - ph) / VOL) * durer, dure = reste + 0.5 / (ap * vb), cp = d.cap + d.w * dure, [ax, az] = monde(d, c, cp, d.x + (d.vx || 0) * dure * 0.8, d.z + (d.vz || 0) * dure * 0.8, F.pas); v.x1 = ax; v.z1 = az; v.c1 = v.c0 + tour(cp + (c === 'l' ? 1 : -1) * (0.13 + (P2[i].genoux || 0)) - v.c0); const u = borne(ph / VOL, 0, 1), s = doux(u); q.x = vers(v.x0, v.x1, s); q.z = vers(v.z0, v.z1, s); q.cap = vers(v.c0, v.c1, s); q.y = v.h * S(PI * u) * d.h; if (u >= 1) poser(c); }
      });
      D.forEach((d, i) => {
        const p = P2[i], q = D[1 - i], pq = P2[1 - i]; let M = mains(d, F.prise, p, q, pq); if (Fa) { const Z = mains(d, Fa.prise, p, q, pq); M = { d: meler(Z.d, M.d, k), g: meler(Z.g, M.g, k) }; } d.main = M; M.d.s = -1; M.g.s = 1;
        const pied = m => { const e = d.pieds[m], dx = e.x - d.x, dz = e.z - d.z; return { x: dx * C(d.cap) - dz * S(d.cap), z: dx * S(d.cap) + dz * C(d.cap), y: e.y, cap: borne(tour(e.cap - d.cap), -0.95, 0.95) - (m === 'l' ? 1 : -1) * 0.1 }; }, L = pied('l'), R = pied('r'), pose = { ...p, bassin: p.bassin.slice(), epaules: 0.02, cils: 0, pieds: { l: L, r: R }, d: rendre(M.d, d, p), g: rendre(M.g, d, p) };
        /* le bassin reste entre les deux pieds, et descend quand ils s'écartent */ pose.bassin[0] += borne((L.x + R.x) / 2, -0.08, 0.08) * 0.5; pose.bassin[2] += borne((L.z + R.z) / 2, -0.08, 0.08) * 0.5; pose.bassin[1] -= 0.35 * Math.max(0, Math.hypot(L.x - R.x, L.z - R.z) - 0.22); d.pose = pose;
        const P = d.P; if (P && P.position) { P.position.x = d.x; P.position.z = d.z; P.cap = tour(d.cap); }
        if (d.femme) { const J = d.J, h = Math.min(dt, 0.05), serre = F.prise === 'fermee' ? 0.42 : 0.88 /* contre son cavalier, l'étoffe n'a pas la place de s'ouvrir en grand */, vj = d.w, but = Math.min(serre, 0.09 + ouverture(vj, K.long || 0.8) * 0.9), raid = 26 + 3 * Math.abs(vj); J.va += ((but - J.a) * raid - J.va * 6.4) * h; J.a = borne(J.a + J.va * h, 0.02, serre + 0.06); const tv = borne(vj * 0.12, -0.8, 0.8) + 0.1 * S(PI * b * F.appuis - 0.9); J.vt += ((tv - J.t) * 42 - J.vt * 7) * h; J.t += J.vt * h; J.ph += (0.9 + 0.5 * Math.abs(vj)) * h; }
      });
    };
    D.forEach(d => { if (d.P && d.P.danser) d.P.danser(() => d.pose); });
    /** à appeler après les deux personnage.maj(dt) : donne à la jupe sa forme et les mains qui la tiennent */
    let mailles = null, tmp = null; const tient = [0, 0]; K.jupe = () => { const P = K.elle.P, J = K.elle.J, M = K.elle.main; if (!P.corps || !P.pretOui) return; if (!mailles || !mailles.length) { mailles = []; P.corps.traverse(m => { if (m.userData && m.userData.kwJupe) mailles.push(m); }); } const part = P.enDanse ? doux(P.enDanse()) : 1; for (const m of mailles) { const U = m.userData.kwJupe; m.updateWorldMatrix(true, false); tmp = tmp || P.place('pelvis').clone(); m.worldToLocal(tmp.copy(P.place('pelvis'))); U.kjA.value.set(tmp.x, tmp.y + 0.075, tmp.z, part); U.kjB.value.set(J.a, J.t, 0, K.long || 0.8); const fin = !m.geometry.attributes.kwD; U.kjC.value.set((0.06 + 0.05 * Math.min(1, J.a)) * (fin ? 1 : 0.42), fin ? 8 : 4, J.ph, 0); [[U.kjD, 'r', M.d], [U.kjE, 'l', M.g]].forEach(([q, c, x], j) => { tient[j] += ((x && x.jupe ? doux((x.ferme - 0.5) / 0.3) : 0) - tient[j]) * 0.12; const v = P.place('middle_01_' + c); if (!v) return; m.worldToLocal(v); q.value.set(v.x, v.y - 0.02, v.z, tient[j] * part * 0.96); }); } };
    K.arreter = () => D.forEach(d => { if (d.P && d.P.danser) d.P.danser(null); });
    return K;
  }

  /* ===== les musiciens : la main arrive sur l'instrument à l'instant du coup ===== */
  const main = (a, p, coude, doigts, paume, ferme) => ({ ancre: a, p, coude, doigts, paume, ferme }), ASSIS = { l: { x: 0.14, z: 0.13, y: 0, cap: 0.1 }, r: { x: -0.14, z: 0.13, y: 0, cap: -0.1 } }, DEBOUT = r => ({ l: { x: 0.12, z: 0.02, y: 0.012 * Math.max(0, -r.w), cap: 0.05 }, r: { x: -0.12, z: -0.02, y: 0.012 * Math.max(0, r.w), cap: -0.05 } });
  const JEU = {
    /* assis : les deux mains sur les deux caisses, le soufflet s'ouvre et se ferme entre elles */
    accordeon: b => { const s = soufflet(b), d = 0.115 + 0.24 * s, t = 0.03 * S(PI * b); return { s, d: main('poitrine', [0.125 + 0.03 * s, -0.12, 0.27], [0.9, -0.7, -0.4], [-0.15, -0.35, 0.8], [-0.95, 0, -0.1], 0.35), g: main('poitrine', [d + 0.05, -0.12 - 0.02 * s, 0.27 - 0.03 * s], [1, -0.6, -0.4], [-0.1, -0.3, 0.85], [-0.95, 0, -0.1], 0.35), tronc: [0.03, 0.05 * (s - 0.5), t], tete: [0.1 + 0.05 * S(2 * PI * b - 0.5), 0.05, t], bassin: [0, 0, 0], genoux: 0.05, pieds: { l: ASSIS.l, r: { ...ASSIS.r, y: 0.02 * Math.pow(Math.max(0, S(2 * PI * b)), 2) } } }; },
    /* assis : la gauche sur le manche, la droite gratte devant la peau */
    banjo: b => { const h = levee('banjo', b, null), t = 0.025 * S(PI * b); return { h, g: main('poitrine', [0.33, -0.10, 0.27], [0.8, -1, 0.1], [-0.5, 0.55, 0.1], [-0.1, 0.35, 0.9], 0.5), d: main('poitrine', [0.055, -0.155 + 0.055 * h, 0.265], [1, -0.35, -0.2], [-0.75, -0.55, 0.2], [0.05, -0.1, -0.95], 0.4), tronc: [0.08, 0.02, t], tete: [0.16 + 0.04 * S(2 * PI * b - 0.5), 0.12, t], bassin: [0, 0, 0], genoux: 0.05, pieds: { r: ASSIS.r, l: { ...ASSIS.l, y: 0.02 * Math.pow(Math.max(0, S(2 * PI * b)), 2) } } }; },
    /* debout : le violon sur la clavicule gauche, l'archet va et vient avec les notes */
    violon: b => { const [p, n] = autourDe('violon', b), u = p && n ? doux((b - p.b) / (n.b - p.b)) : 0, a = p && p.coup === 'tire' ? u : 1 - u, r = roule(b, 1, 0.45, 0.015); return { ...r, arc: a, g: main('poitrine', [0.255, 0.115, 0.405], [0.35, -1, 0.1], [-0.55, 0.65, -0.15], [-0.45, 0.4, -0.8], 0.55), d: main('poitrine', [0.055 + 0.24 * a, 0.055 - 0.1 * a, 0.345 - 0.04 * a], [1, -0.25, 0], [-0.65, -0.1, 0.6], [-0.1, -1, 0.1], 0.6), tronc: [0.02, 0.1 + r.tronc[1] * 0.4, r.tronc[2] * 0.6], tete: [0.1, 0.42, 0.2], pieds: DEBOUT(r) }; },
    /* debout : la gauche tient le triangle et l'étouffe, la droite frappe */
    triangle: b => { const h = levee('triangle', b, null), [p] = autourDe('triangle', b), f = p && p.coup === 'ferme' ? 0.8 : 0.45, r = roule(b, 1, 0.7, 0.02); return { ...r, g: main('poitrine', [0.07, 0.10, 0.33], [0.9, -0.8, -0.1], [-0.45, 0.35, 0.7], [-0.6, -0.65, 0.2], f), d: main('poitrine', [0.115 + 0.05 * h, -0.10 + 0.02 * h, 0.30], [0.95, -0.6, -0.2], [-0.45, 0.15, 0.85], [-0.7, -0.6, 0], 0.75), pieds: DEBOUT(r) }; },
    /* autour : on tape dans ses mains sur le temps, en se balançant */
    autour: (b, o) => { const r = roule(b, 1, 0.6 + 0.3 * (o && o.vif || 0), 0.02), u = b - Math.floor(b), ec = 0.02 + 0.15 * Math.pow(S(PI * u), 0.8), m = { ancre: 'poitrine', p: [0.03 + ec, -0.03, 0.29], coude: [1, -0.9, -0.1], doigts: [-0.15, 0.75, 0.65], paume: [-1, 0, 0], ferme: 0.06 }; return { ...r, ...(o && o.tape === false ? {} : { d: m, g: { ...m, doigts: [-0.02, 0.5, 0.85] } }), pieds: DEBOUT(r) }; },
    /* assis sur le banc, on regarde et on tape du pied */
    banc: (b, o) => { const t = 0.03 * S(PI * b + (o && o.vif || 0) * 3); return { tronc: [0.04, 0, t], tete: [0.04 * S(2 * PI * b - 0.5), 0, t], bassin: [0, 0, 0], pieds: { r: ASSIS.r, l: { ...ASSIS.l, y: 0.018 * Math.pow(Math.max(0, S(2 * PI * b)), 2) } } }; }
  };
  function jouer(P, quoi, o) { const M = { P, quoi, pose: null, maj: b => { M.pose = JEU[quoi](b, o); } }; M.maj(0); if (P.danser) P.danser(() => M.pose); return M; }

  /* ===== la poussière. Chaque pied posé chasse un peu de terre fine ; l'air la freine, la fait monter et tourner, puis elle retombe : les gros grains tout de suite, les fins restent en l'air ===== */
  /** vitesse de chute d'un grain de terre dans l'air (loi de Stokes), d en micromètres : m/s */
  const chute = d => 2650 * 9.81 * Math.pow(d * 1e-6, 2) / (18 * 1.81e-5);
  /** ce qu'une terre humide laisse partir : au-delà d'une certaine humidité, plus rien ne se soulève. s : 1 sèche, 0 arrosée */
  const part = s => Math.pow(doux((s - 0.12) / 0.88), 1.3);
  function poussiere(o) {
    o = o || {}; const N = o.max || 900, d = new Float32Array(N * 10) /* x y z vx vy vz age diametre masse rayon */, G = { n: N, donnees: d, vivants: 0, leves: 0, poses: 0, tas: 0 }; let i0 = 0, rang = 0;
    G.lever = (x, z, force, sec) => { const p = part(sec == null ? 1 : sec) * borne(force, 0, 1.5); if (p <= 0.001) return 0; const n = Math.max(1, Math.round(p * (o.parAppui || 9))); for (let i = 0; i < n; i++) { const q = i0 * 10, r = or(++rang, 0.754877), a = rang * 2.39996, t = or(rang, 0.569840), v = (0.16 + 0.42 * r) * (0.5 + 0.6 * force); i0 = (i0 + 1) % N; if (d[q + 8] > 0) G.poses++; d[q] = x + S(a) * 0.05; d[q + 1] = 0.015; d[q + 2] = z + C(a) * 0.05; d[q + 3] = S(a) * v; d[q + 4] = (0.22 + 0.5 * t) * (0.45 + 0.7 * force); d[q + 5] = C(a) * v; d[q + 6] = 0; d[q + 7] = 12 + 58 * r * r; d[q + 8] = p / n; d[q + 9] = 0.05; G.leves++; } return n; };
    /** remous : [[x, z, vx, vz]...] les danseurs, qui entraînent l'air avec eux ; vent [x, z] en m/s */
    G.maj = (dt, w) => { w = w || {}; const V = w.vent || [0, 0], R = w.remous || [], t = G.t = (G.t || 0) + dt; let n = 0, tas = 0; for (let i = 0; i < N; i++) { const q = i * 10; if (d[q + 8] <= 0) continue; const x = d[q], y = d[q + 1], z = d[q + 2], c = chute(d[q + 7]), f = 1 - Math.exp(-dt * 3.2); let ax = V[0] * Math.min(1, 0.3 + y) + 0.045 * S(z * 2.1 + t * 0.6) + 0.03 * S(x * 3.7 - t), ay = -c + 0.028 * S(x * 1.7 + z * 2.3 + t * 0.7) + 0.02 /* l'air chaud du bal monte un peu */, az = V[1] * Math.min(1, 0.3 + y) + 0.045 * S(x * 1.9 - t * 0.5) + 0.03 * S(z * 3.1 + t * 1.1); for (const [rx, rz, vx, vz, tr] of R) { const dx = x - rx, dz = z - rz, l2 = dx * dx + dz * dz; if (l2 > 1.2) continue; const k = Math.exp(-l2 * 4); ax += k * (vx * 0.7 + dz * (tr || 0) * 0.5); az += k * (vz * 0.7 - dx * (tr || 0) * 0.5); ay += k * 0.05; } d[q + 3] += (ax - d[q + 3]) * f; d[q + 4] += (ay - d[q + 4]) * f; d[q + 5] += (az - d[q + 5]) * f; d[q] += d[q + 3] * dt; d[q + 1] += d[q + 4] * dt; d[q + 2] += d[q + 5] * dt; d[q + 6] += dt; d[q + 9] = 0.05 + 0.16 * Math.sqrt(d[q + 6]); if (d[q + 1] < 0.004 || d[q + 6] > 14) { d[q + 8] = 0; G.poses++; continue; } n++; tas += d[q + 8]; } G.vivants = n; G.tas = tas; };
    /** l'opacité d'une bouffée : la même terre étalée sur une plus grande boule se voit moins */
    G.voile = i => { const q = i * 10, r = d[q + 9]; return d[q + 8] <= 0 ? 0 : borne(d[q + 8] * 0.075 / (r * r), 0, 0.55) * doux(d[q + 6] * 7) * (1 - doux((d[q + 6] - 9) / 5)); };
    G.vider = () => { d.fill(0); G.vivants = 0; G.tas = 0; }; return G;
  }

  /* ===== le bal : les couples sur un cercle, les musiciens au fond, les gens sur les bancs et debout ===== */
  function tirer(graine, o) {
    o = o || {}; const g = Math.floor(+graine) || 1, n = borne(o.couples == null ? 3 : o.couples, 1, 4), na = borne(o.autour == null ? 6 : o.autour, 0, 10), R = { graine: g, couples: [], musiciens: [], autour: [] }, r = (i, k) => or(g * 13 + i * 5 + k, 0.7548776662);
    for (let i = 0; i < n; i++) R.couples.push({ angle: i * 2 * PI / n + 0.5 + r(0, 1), rayon: n === 1 ? 0.35 : n === 2 ? 1.05 : n === 3 ? 1.3 : 1.55, graine: g * 11 + i * 17 + 5, centre: [0, 0.25] });
    [['violon', -1.55, 0.42], ['accordeon', -0.5, 0.1], ['banjo', 0.55, -0.1], ['triangle', 1.6, -0.4]].forEach(([quoi, x, cap], i) => R.musiciens.push({ quoi, place: [x, -2.55 + (i === 0 || i === 3 ? 0.1 : 0)], cap, femme: quoi === 'triangle' && r(i, 3) < 0.6, assis: quoi === 'accordeon' || quoi === 'banjo', graine: g * 11 + 200 + i * 13 }));
    /* les places : deux bancs de trois de chaque côté, puis debout dans les coins */
    const L = [[-3.3, -0.5, 1], [3.3, 0.1, 1], [-3.3, 0.15, 1], [3.3, -0.55, 1], [-3.3, 0.8, 1], [3.3, 0.75, 1], [-3.05, -1.7, 0], [3.05, -1.75, 0], [-3.15, 1.9, 0], [3.15, 1.95, 0]]; for (let i = 0; i < na; i++) { const [x, z, assis] = L[i]; R.autour.push({ place: [x, z], cap: assis ? (x < 0 ? PI / 2 : -PI / 2) : Math.atan2(-x, 0.2 - z), assis: !!assis, femme: r(i, 6) < 0.55, tape: r(i, 7) < 0.7, vif: r(i, 8), graine: g * 11 + 400 + i * 19 }); }
    return R;
  }

  /* ===== les sons, fabriqués par l'appareil : aucun enregistrement, aucune voix ===== */
  function orchestre(c, sortie) {
    const F = m => 440 * Math.pow(2, (m - 69) / 12), cordes = {}, reel = new Float32Array(20), im = new Float32Array(20); for (let i = 1; i < 20; i++) im[i] = (i % 2 ? 1 : 0.55) / Math.pow(i, 1.05); const anche = c.createPeriodicWave(reel, im), bus = {}; for (const [n, v, p] of [['accordeon', 0.26, -0.15], ['violon', 0.15, -0.45], ['banjo', 0.55, 0.25], ['triangle', 0.13, 0.5]]) { const g = c.createGain(); g.gain.value = v; if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = p; g.connect(s); s.connect(sortie); } else g.connect(sortie); bus[n] = g; }
    /* une corde pincée : un bruit court qui tourne en rond dans la longueur de la corde et s'use (Karplus et Strong, 1983) */
    const corde = m => { if (cordes[m]) return cordes[m]; const sr = c.sampleRate, N = Math.max(2, Math.round(sr / F(m) - 0.5)), n = Math.floor(sr * 0.75), B = c.createBuffer(1, n, sr), a = B.getChannelData(0); let s = 7 + m; for (let i = 0; i < N; i++) { s = (s * 16807) % 2147483647; a[i] = (s / 2147483647 * 2 - 1) * (i < N * 0.5 ? 1 : 0.6); } for (let i = N; i < n; i++) a[i] = 0.4965 * (a[i - N] + a[Math.max(0, i - N - 1)]); let pic = 0; for (let i = 0; i < n; i++) pic = Math.max(pic, Math.abs(a[i])); for (let i = 0; i < n; i++) a[i] *= 0.8 / pic * Math.min(1, (n - i) / 2000); return cordes[m] = B; };
    const note = (t, d, v, dest, f) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); f(g, t, d, v); g.connect(dest); return g; };
    /** k : un coup de coups() ; t : l'instant, sur l'horloge du son ; place_ : durée d'une place en secondes */
    return { bus, jouer: (k, t, place_) => { const d = (k.duree || 1) * place_, dest = bus[k.qui];
      if (k.qui === 'accordeon') { for (const [note_, v] of [[k.note, 1], [k.note - (k.duree > 1 ? 3 + (k.note % 2) : 12), 0.38]]) { const g = note(t, d, v, dest, (g, t, d, v) => { g.gain.linearRampToValueAtTime(0.5 * v * k.force, t + 0.025); g.gain.setValueAtTime(0.5 * v * k.force, t + Math.max(0.03, d * 0.82)); g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.06, d * 0.98)); }); for (const e of [-6, 7]) { const s = c.createOscillator(); s.setPeriodicWave(anche); s.frequency.value = F(note_); s.detune.value = e; s.connect(g); s.start(t); s.stop(t + d + 0.05); } } }
      else if (k.qui === 'violon') { const g = note(t, d, 1, dest, (g, t, d) => { g.gain.linearRampToValueAtTime(0.7 * k.force, t + 0.09); g.gain.linearRampToValueAtTime(0.5 * k.force, t + d * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.03); }), f = c.createBiquadFilter(), s = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(); f.type = 'lowpass'; f.frequency.value = 2600; f.Q.value = 1.2; s.type = 'sawtooth'; s.frequency.value = F(k.note); v.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(14, t + 0.25); v.connect(vg); vg.connect(s.detune); s.connect(f); f.connect(g); s.start(t); v.start(t); s.stop(t + d + 0.06); v.stop(t + d + 0.06); }
      else if (k.qui === 'banjo') k.notes.forEach((m, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = corde(m); g.gain.value = k.force * (k.coup === 'basse' ? 0.75 : 0.3); s.connect(g); g.connect(dest); s.start(t + i * 0.009); });
      else if (k.qui === 'triangle') { const T_ = k.coup === 'ouvert' ? 0.9 : 0.07; for (const [f, v] of [[3150, 1], [4870, 0.7], [6920, 0.55], [9240, 0.3]]) { const s = c.createOscillator(), g = c.createGain(); s.frequency.value = f; g.gain.setValueAtTime(k.force * v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.0004, t + T_); s.connect(g); g.connect(dest); s.start(t); s.stop(t + T_ + 0.02); } } } };
  }

  const SOURCES = [
    { titre: 'Le séga, film des années 1950', ou: 'INA, Danses sans visa', url: 'https://fresques.ina.fr/danses-sans-visa-en/fiche-media/Dasavi00605', pour: 'Noms des figures, couples face à face, rotation continue du bassin, sens de la danse' },
    { titre: 'Le séga de l’île de La Réunion', ou: 'Inventaire du patrimoine culturel immatériel, ministère de la Culture', pour: 'Partenaires proches, tours sans se séparer, genoux fléchis, accordéon, violon et banjo au début du vingtième siècle' },
    { titre: 'Jean-Pierre La Selve, cité par Verbaere (2004)', ou: 'Mémoire universitaire', pour: 'L’ensemble accordéon diatonique, violon, banjo et triangle ; le banjo souvent fait à la maison' },
    { titre: 'Noces créoles et mariages lontan', ou: 'Réunionnais du Monde', url: 'https://www.reunionnaisdumonde.com/magazine/actualites/noces-creoles-et-mariages-lontan-20-photos/', pour: 'La salle verte dans la cour, les feuilles tressées, la couronne de fleurs au milieu, les musiciens du voisinage' },
    { titre: 'Salle verte', ou: 'Wikipédia', url: 'https://fr.wikipedia.org/wiki/Salle_verte', pour: 'Poteaux de choka ou de bambou, feuilles de cocotier tressées, guirlandes et fleurs en papier' },
    { titre: 'Trois photos d’une salle verte, par Aure-dzil', ou: 'Wikimedia Commons, CC BY-SA 3.0', url: 'https://commons.wikimedia.org/wiki/File:Toit_de_la_salle_verte.jpg', pour: 'Le tressage à jour, la charpente, les pompons et la frise de papier (regardées, pas copiées)' },
    { titre: 'Deux accordéons diatoniques, par Jpascher et Flickr upload bot', ou: 'Wikimedia Commons, CC BY-SA 2.5 et CC BY 2.0', url: 'https://commons.wikimedia.org/wiki/File:German_button_accordion.jpg', pour: 'Les caisses, les plis du soufflet, les boutons (regardées, pas copiées)' }
  ];
  const API = { VERSION, INSTRUMENTS, FIGURES, ACCORDS, AIR, BOUCLE, JEU, SOURCES, coups, levee, soufflet, suivante, ouverture, couple, jouer, chute, part, poussiere, tirer, orchestre };
  const SAVOIR = { sujet: 'séga : bal la poussière, danse en couple, poussière des pas', version: VERSION, date: '2026-12-29', moduleNom: 'kwelafe-fx-sega.js', resume: 'Un bal la poussière : sept figures de séga en couple, mains qui se tiennent vraiment, quatre musiciens (ralé-poussé, violon, banjo, triangle) sur un air écrit ici, et la poussière levée par chaque appui. KwFX_SEGA.tirer, couple, jouer, poussiere, coups, orchestre.', quand: ['bal', 'mariage lontan', 'danse en couple', 'poussière sous les pas', 'accordéon', 'salle verte'],
    regles: ['Deux mains qui se tiennent visent le même point du monde, calculé une seule fois pour les deux.', 'Un couple se règle comme un seul corps (milieu, cap, écart), puis chacun en déduit sa place : ils ne peuvent ni se traverser ni se lâcher par erreur.', 'La poussière part d’un pied qui se pose, jamais d’une minuterie ; une terre arrosée n’en fait pas.', 'Un grain de terre retombe à la vitesse de Stokes : les gros tout de suite, les fins restent en l’air.', 'Un ralé-poussé se ferme sur un accord et s’ouvre sur l’autre : le soufflet suit la musique.', 'Ne pas copier la chorégraphie d’une troupe ni une chanson connue ; dire que les figures sont reconstruites et les faire valider.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
