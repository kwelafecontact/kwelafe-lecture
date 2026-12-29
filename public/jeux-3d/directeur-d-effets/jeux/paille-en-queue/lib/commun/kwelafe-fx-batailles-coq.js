/*! KwFX Batailles coq 1.0 (29 décembre 2026), Kwélafé Production.
 * Une bataille de coqs dans un rond de La Réunion : deux coqs de force égale, leurs jockeys, l'arbitre et les gradins.
 * Ce que disent les textes et une photo de presse : sable noir, stade couvert, gradins en bois ; coqs comparés puis pesés, moins de 100 g d'écart ; jockey à un mètre derrière son coq, sans le toucher ;
 * pause dès qu'un coq touche le bord ; un coq qui quitte le rond perd ; pas de lutte à mort ni d'éperons ajoutés. Choix de ce module : ni sang, ni blessure, ni argent.
 * Les mouvements sont CALCULÉS, pas capturés ; une vraie bataille peut durer plus d'une heure, celle-ci est resserrée. À faire relire par des éleveurs et des patrons de rond.
 *   const plan = KwFX_BATAILLES_COQ.tirer(42, { autour: 14 });                       // calcul pur : qui, où, quels coqs, quel déroulé
 *   KwFX_BATAILLES_COQ.preparer(KwFX_BASSE_COUR);                                   // apporte les gestes des coqs
 *   const D = KwFX_BATAILLES_COQ.conduire(coqA, coqB, plan);  D.maj(dt); monde.maj(dt);   // coqs créés par KwFX_BASSE_COUR.creer
 * Mètres, y vers le haut ; le côté ouvert du rond est vers +z. */
(function (racine, usine) { if (typeof module === 'object' && module.exports) module.exports = usine(); else racine.KwFX_BATAILLES_COQ = usine(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = '1.0', PI = Math.PI, G = 9.81, S = Math.sin, C = Math.cos, borne = (x, a, b) => Math.max(a, Math.min(b, x)), doux = x => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, vers = (a, b, t) => a + (b - a) * t, tour = a => Math.atan2(S(a), C(a)), or = (i, k) => (i * (k || 0.6180339887) + 0.31) % 1;

  /* ===== le lieu : mêmes cotes que outils/batailles-coq-blender/rond.py ===== */
  const ROND = { cote: 4.4, bordure: 0.48, d0: 0.75, pas: 0.75, monte: 0.40, rangs: 4, long: 5.7, siege: 0.45 };
  /** la hauteur du plancher : le sable, puis les marchepieds des gradins */
  function sol(x, z) { const h = ROND.cote / 2, dx = Math.abs(x) - h, dz = -z - h, d = Math.max(dx, dz); if (d < ROND.d0 + ROND.pas * 0.55 || (dz <= 0 && Math.abs(z) > ROND.long / 2) || (dx <= 0 && Math.abs(x) > ROND.long / 2)) return 0; return ROND.monte * borne(Math.floor((d - ROND.d0 + 0.25) / ROND.pas), 0, ROND.rangs - 1); }

  /* ===== les coqs ===== */
  const ROBES = { rouge: { nom: 'Rouge', fichier: 'coqbatay-rouge' }, noir: { nom: 'Noir', fichier: 'coqbatay-noir' }, blanc: { nom: 'Blanc', fichier: 'coqbatay-blanc' } };
  /* les quatre façons de se battre nommées par les éleveurs du Tampon (Carnets de recherches de l'océan Indien, 2020). Les nombres sont des repères */
  const STYLES = {
    defileur: { nom: 'Défileur', dit: 'Il tourne autour du rond pour fatiguer l’autre.', tourne: 1.8, haut: 0.34, recule: 0, cote: 0 },
    cogneur: { nom: 'Cogneur', dit: 'Il va droit sur l’autre et frappe de face.', tourne: 0.6, haut: 0.42, recule: 0, cote: 0 },
    croiseur: { nom: 'Croiseur', dit: 'Il passe de côté et frappe en croisant.', tourne: 1, haut: 0.38, recule: 0, cote: 0.20 },
    deculeur: { nom: 'Déculeur', dit: 'Il recule d’abord, pour frapper plus fort.', tourne: 0.9, haut: 0.50, recule: 0.5, cote: 0 }
  };
  const MOMENTS = {
    presenter: { nom: 'La présentation', dit: 'Les deux coqs sont face à face, chacun a son jockey derrière lui. Avant, on a comparé leur taille et on les a pesés : moins de 100 grammes d’écart.' },
    toiser: { nom: 'Ils se toisent', dit: 'Plumes du cou dressées, tête basse, l’un monte quand l’autre descend. Le premier qui saute prend l’avantage.' },
    tourner: { nom: 'Ils se tournent autour', dit: 'Chacun marche de côté et garde l’autre à l’œil, en cherchant l’ouverture.' },
    assaut: { nom: 'Le saut', dit: 'Ils bondissent en battant des ailes, les pattes en avant. Sur l’île, un coup d’ergot s’appelle un « coup de bouton ».' },
    bec: { nom: 'Au corps à corps', dit: 'Cou contre cou, ils poussent de l’épaule et donnent du bec. Le jockey reste à un mètre et n’a pas le droit de toucher son coq.' },
    pause: { nom: 'La pause', dit: 'Dès qu’un coq touche le bord, on arrête. Le jockey s’accroupit, donne à boire avec une éponge et laisse son coq souffler.' },
    fin: { nom: 'La fin', dit: 'Ici, pas de lutte à mort : un coq qui s’en va a perdu, et les jockeys peuvent aussi tout arrêter.' }
  };
  /** le déroulé d'une bataille, tiré de la graine : toujours présentation, face à face, échanges, au moins une pause, puis une fin. Durées en secondes, resserrées */
  function derouler(graine, sa, sb) {
    const r = (i, k) => or(graine * 7 + i * 3 + 1, k || 0.7548776662), a = STYLES[sa] || STYLES.cogneur, b = STYLES[sb] || STYLES.cogneur, t = (a.tourne + b.tourne) / 2, L = [{ quoi: 'presenter', d: 4.5 }, { quoi: 'toiser', d: 5 }]; let n = 0;
    for (let reprise = 0; reprise < 3; reprise++) { const e = 2 + Math.floor(r(reprise, 0.5698402910) * 2.99); for (let i = 0; i < e; i++) { n++; if (i || reprise) L.push({ quoi: r(n) < 0.3 ? 'toiser' : 'tourner', d: (2.2 + 2.2 * r(n + 9)) * t }); L.push({ quoi: 'assaut', d: 3.2, sauts: 1 + Math.floor(r(n + 21) * 2.6), qui: r(n + 5) < 0.45 ? 2 : r(n + 5) < 0.73 ? 0 : 1 }); if (r(n + 33) < 0.75) L.push({ quoi: 'bec', d: 2.4 + 2.6 * r(n + 40) }); } if (reprise < 2) L.push({ quoi: 'pause', d: 10, coq: r(reprise + 60) < 0.5 ? 0 : 1 }); }
    const f = r(77); L.push({ quoi: 'fin', d: 11, issue: f < 0.34 ? 'nul' : 'part', perd: f < 0.67 ? 0 : 1 }); return L;
  }
  /** calcul pur : la même graine redonne toujours la même bataille. o : { autour, robes: [a, b], styles: [a, b] } */
  function tirer(graine, o) {
    o = o || {}; const g = Math.floor(+graine) || 1, r = (i, k) => or(g * 13 + i * 5 + (k || 0), 0.7548776662), na = borne(o.autour == null ? 14 : o.autour, 0, 40), LR = Object.keys(ROBES), LS = Object.keys(STYLES), h = ROND.cote / 2;
    let ra = LR[Math.floor(r(1) * 3)], rb = LR[(LR.indexOf(ra) + 1 + Math.floor(r(2) * 2)) % 3]; if (o.robes) [ra, rb] = o.robes; let sa = LS[Math.floor(r(3) * 4)], sb = LS[(LS.indexOf(sa) + 1 + Math.floor(r(4) * 3)) % 4]; if (o.styles) [sa, sb] = o.styles;
    const m = Math.round(2450 + 500 * r(5)), ecart = Math.round((r(6) - 0.5) * 190), coqs = [[ra, sa, m, -1], [rb, sb, m + ecart, 1]].map(([robe, style, masse, s]) => ({ robe, style, masse, fichier: ROBES[robe].fichier, taille: Math.cbrt(masse / 2600), place: [s * 0.62, 0.1], cap: -s * PI / 2 }));
    const P = { graine: g, coqs, jockeys: [-1, 1].map((s, i) => ({ place: [s * 1.6, 0.1], cap: -s * PI / 2, coq: i, graine: g * 11 + 31 + i * 17 })), arbitre: { place: [0, -1.55], cap: 0, graine: g * 11 + 77 }, autour: [], deroule: derouler(g, sa, sb) };
    /* les gradins se remplissent du premier rang vers le haut ; une place tous les 57 cm au moins, jamais deux fois la même */
    const parRang = 8, places = []; for (let i = 0; i < ROND.rangs; i++) for (let c = 0; c < 3; c++) for (let k = 0; k < parRang; k++) places.push({ i, c, k, n: i * 0.62 + r(i * 40 + c * 9 + k, 11) }); places.sort((x, y) => x.n - y.n);
    places.slice(0, na).forEach((p, n) => { const u = (p.k + 0.5) / parRang * (ROND.long - 0.5) - (ROND.long - 0.5) / 2 + (r(n, 50) - 0.5) * 0.09, d = h + ROND.d0 + ROND.pas * p.i, x = p.c === 0 ? -d : p.c === 1 ? u : d, z = p.c === 1 ? -d : u; P.autour.push({ place: [x, z], y: ROND.monte * p.i, cap: p.c === 0 ? PI / 2 : p.c === 1 ? 0 : -PI / 2, rang: p.i, femme: r(n, 60) < 0.12, pour: r(n, 70) < 0.5 ? 0 : 1, vif: r(n, 80), graine: g * 11 + 400 + n * 19 }); });
    return P;
  }
  /** un saut : la hauteur donne le temps en l'air (chute libre), un dixième de plus pour le battement des ailes */
  const dureeSaut = h => 2 * Math.sqrt(2 * h / G) * 1.1;

  /* ===== les gestes des coqs, apportés à KwFX_BASSE_COUR. s.bat = { adv, camail, sens, style, ... } ===== */
  const angleVers = (s, o) => Math.atan2(o.p.x - s.p.x, o.p.z - s.p.z), dist = (s, o) => Math.hypot(o.p.x - s.p.x, o.p.z - s.p.z);
  function fixer(s, o, k) { s.saccade = 1; s.curieux = 0; s.regLb = borne(tour(angleVers(s, o) - s.cap), -1.45, 1.45) * (k == null ? 1 : k); }
  const relacher = s => { s.cible = null; s.recule = 0; s.teteD = null; s.vite = 0; s.regRb = 0; s.becBut = 0; };
  const pas = (s, vn) => vn * Math.sqrt(G * s.h);
  /** les pattes en avant : l'une puis l'autre, ergot vers l'avant */
  function frapper(s, p, t) { const dec = p.sg > 0 ? 0 : 0.10, k = doux((t - 0.12 - dec) / 0.22) * (1 - doux((t - 0.60 - dec * 0.6) / 0.28)); p.F.x += S(s.cap) * 0.62 * s.h * k; p.F.z += C(s.cap) * 0.62 * s.h * k; p.haut = Math.max(p.haut * (1 - k), s.h * 0.50 * k); p.tuck *= 1 - k; }
  function bondir(s, x, z, haut) { s.vol = { a: s.p.clone(), b: s.p.clone(), t: 0, d: dureeSaut(haut), haut, cap0: angleVers(s, s.bat.adv), capF: angleVers(s, s.bat.adv), etage: null, libre: true, tang: t => vers(-0.10, -0.62, doux(t / 0.3)) * (1 - 0.75 * doux((t - 0.7) / 0.3)), pattes: frapper }; s.vol.b.set(x, 0, z); s.v = 0; s.vBut = 0; s.elanT = 0.35; if (s.monde.poussiere) s.monde.poussiere(s.p.x, s.p.z, 1, s); if (s.monde.surBruit) s.monde.surBruit('ailes', s, 0.8); }
  const GESTES = {
    /* debout, l'œil sur l'autre */
    kok_attendre: { tick: s => { const b = s.bat, o = b.adv; s.vBut = 0; s.capBut = angleVers(s, o); fixer(s, o); b.camBut = 0.15; s.portBut.y = 0.04 * S(s.t * 1.7); return false; }, fin: relacher },
    /* camail dressé, tête basse : l'un monte quand l'autre descend */
    kok_toiser: { tick: s => { const b = s.bat, o = b.adv, d = dist(s, o), w = S(s.et.t * 2.6 + (b.cote ? PI : 0)); s.capBut = angleVers(s, o); s.vBut = d > 0.60 ? pas(s, 0.16) * doux((d - 0.56) / 0.2) : 0; s.recule = d < 0.50 ? 0.12 : 0; fixer(s, o); b.camBut = 1; s.teteD = 0.05; s.portBut.y = -0.40 + 0.30 * w; s.portBut.z = 0.40 - 0.26 * w; s.tangBut = 0.16 - 0.16 * w; s.regTb = 0.05; s.queueB = 0; return false; }, fin: relacher },
    /* en rond, de côté, autour du milieu de la paire ; le milieu revient doucement au centre du rond */
    kok_tourner: { tick: s => { const b = s.bat, o = b.adv, mx = (s.p.x + o.p.x) / 2 * 0.985, mz = (s.p.z + o.p.z) / 2 * 0.985, dx = s.p.x - mx, dz = s.p.z - mz, d = Math.hypot(dx, dz) || 1e-3, ry = 0.40, k = borne((ry - d) * 4, -1.1, 1.1), tx = b.sens * dz / d + dx / d * k, tz = -b.sens * dx / d + dz / d * k; s.capBut = Math.atan2(tx, tz); s.vBut = pas(s, 0.21 + 0.03 * S(s.t * 1.3 + b.cote)); fixer(s, o); b.camBut = 0.7; s.portBut.y = -0.08; s.portBut.z = 0.10; s.tangBut = 0.05; return false; }, fin: relacher },
    /* prendre du champ si c'est sa façon, viser, bondir, retomber */
    kok_sauter: {
      debut: s => { s.et.ph = 0; s.et.n = 0; }, tick: (s, dt) => {
        const b = s.bat, o = b.adv, e = s.et, d = dist(s, o), a = angleVers(s, o), st = STYLES[b.style] || STYLES.cogneur; b.camBut = 1; if (s.vol) { s.regLb = 0; s.saccade = 1; s.regTb = 0.25; s.portBut.y = 0.02; s.portBut.z = 0.10; e.air = 1; return false; } if (e.air) { e.air = 0; e.n++; e.ph = 0; e.t2 = 0; b.sauts = (b.sauts || 0) + 1; s.recule = 0; if (e.n >= (b.aSauter || 1)) return b.fini = true; }
        e.t2 = (e.t2 || 0) + dt; s.capBut = a; fixer(s, o); s.tangBut = 0.16; s.portBut.y = -0.42; s.portBut.z = 0.34;
        if (e.ph === 0) { const but = st.recule && !e.n ? 0.62 + st.recule * 0.35 : 0.52; if (d < but - 0.04 && e.t2 < 1.4) { s.recule = Math.min(0.38, (s.recule || 0) + dt * 1.6); s.vBut = 0; } else { s.recule = 0; if (d > 0.95) s.vBut = pas(s, 0.42); else { s.vBut = 0; if (Math.abs(tour(a - s.cap)) < 0.30 && e.t2 > 0.22) e.ph = 1; } } }
        else { s.recule = 0; /* s'ils sautent tous les deux, ils se rencontrent au milieu ; sinon il va jusqu'à l'autre, à une longueur de cou */ const l = Math.max(0.05, o.comp === 'kok_sauter' ? d / 2 - 0.22 : d - 0.42), cx = S(a), cz = C(a), q = st.cote * (b.cote ? 1 : -1), R = b.demi - 0.25; bondir(s, borne(s.p.x + cx * l + cz * q, -R, R), borne(s.p.z + cz * l - cx * q, -R, R), st.haut * (0.92 + 0.16 * or(e.n + s.n * 3 + (b.sauts || 0)))); } return false;
      }, fin: relacher
    },
    /* esquiver : on se baisse quand l'autre saute */
    kok_parer: { tick: s => { const b = s.bat, o = b.adv, h = o.vol ? 1 : 0; s.capBut = angleVers(s, o); fixer(s, o); b.camBut = 1; s.vBut = 0; s.recule = h && o.vol.t < 0.45 ? 0.14 : 0; s.accBut = 0.35 * h; s.portBut.y = -0.12 - 0.44 * h; s.portBut.z = 0.05 + 0.40 * h; s.tangBut = 0.12 * h; s.ailes.but = h ? 0.35 : 0; s.ailes.f = 9; return false; }, fin: s => { relacher(s); s.accBut = 0; s.ailes.but = 0; } },
    /* cou contre cou : on pousse de l'épaule, le bec vise le camail de l'autre et s'arrête à la plume */
    kok_bec: { tick: s => { const b = s.bat, o = b.adv, e = s.et, d = dist(s, o), a = angleVers(s, o), c = 0.62, u = (e.t / c + (b.cote ? 0.5 : 0)) % 1; s.capBut = a + 0.28 * b.sens; s.vBut = d > 0.46 ? pas(s, 0.16) : 0; s.recule = d < 0.36 ? 0.10 : 0; s.saccade = 1; s.curieux = 0; b.camBut = 1; s.tangBut = 0.10 + 0.05 * S(e.t * 5); s.regLb = borne(tour(a - s.cap), -1.2, 1.2);
      if (u < 0.34 && d < 0.62 && s.pts && o.pts) { if (!s.cible) { const q = o.pts[2 + ((e.n++ + s.n) % 2)], x = s.p.x - q[0], z = s.p.z - q[2], l = Math.hypot(x, z) || 1; const p = s.p.clone(); p.set(q[0] + x / l * 0.052, q[1] + 0.012, q[2] + z / l * 0.052); s.cible = { p, t: 0.35, dur: 0.11 }; s.regTb = 0.35; if (s.monde.surBruit) s.monde.surBruit('bec', s, 0.9); } s.becBut = 0.30; } else { s.cible = null; s.becBut = 0.05; s.teteD = 0.035; s.regTb = 0.10; s.portBut.y = 0.05 + 0.12 * S(e.t * 4 + b.cote * 2); s.portBut.z = -0.02; } return false; }, fin: relacher },
    /* la pause : bec entrouvert, il souffle, puis il boit à l'éponge si elle est à portée */
    kok_souffler: { tick: s => { const b = s.bat, e = s.et; b.camBut = 0; s.curieux = 0.2; s.vBut = 0; if (b.jockey) s.capBut = Math.atan2(b.jockey.x - s.p.x, b.jockey.z - s.p.z); const h = 0.5 + 0.5 * S(e.t * 2 * PI * 2.4), E_ = b.eponge; s.tangBut = 0.03 * h; if (E_ && e.t > 2.5 && Math.hypot(E_.x - s.p.x, E_.z - s.p.z) < 0.42 && (e.t % 2.6) < 1.7) { if (!s.cible) { s.cible = { p: s.p.clone(), t: 0.3, dur: 0.35 }; s.regTb = 0.3; if (s.monde.surBruit) s.monde.surBruit('eau', s, 0.6); } { const x = s.p.x - E_.x, z = s.p.z - E_.z, l = Math.hypot(x, z) || 1; s.cible.p.set(E_.x + x / l * 0.05, E_.y - 0.01, E_.z + z / l * 0.05); } s.regLb = borne(tour(Math.atan2(E_.x - s.p.x, E_.z - s.p.z) - s.cap), -1, 1); s.becBut = 0.12 + 0.08 * S(e.t * 16); } else { s.cible = null; s.becBut = 0.16 + 0.10 * h; s.portBut.y = -0.06; s.regTb = -0.10; } return false; }, fin: relacher },
    /* rejoindre un point, puis se tenir face à l'autre */
    kok_rejoindre: { tick: s => { const b = s.bat, p = b.ou || [0, 0]; b.camBut = 0.2; s.curieux = 0.5; /* rentré par le portillon */ if (s.p.z > b.demi - 0.45) { b.la = false; s.aller(0, b.demi - 0.6, 0.42, 0.05); return false; } if (s.aller(p[0], p[1], 0.30, 0.07)) { s.capBut = angleVers(s, b.adv); b.la = true; } else b.la = false; return false; }, fin: relacher },
    /* il en a assez : il se détourne, trotte jusqu'au portillon et quitte le rond, sans être poursuivi */
    kok_partir: { debut: s => { s.et.n = 0; }, tick: s => { const b = s.bat, p = s.et.n ? [0, b.demi + 0.75] : [0, b.demi - 0.55]; b.camBut = 0; s.curieux = 0.1; s.portBut.y = 0.05; s.portBut.z = 0.10; s.queueB = 0; if (s.aller(p[0], p[1], 0.52, 0.10)) { if (!s.et.n) s.et.n = 1; else { s.vBut = 0; b.la = true; } } return false; }, fin: relacher }
  };
  function preparer(B) { if (!B || !B.gestes) throw new Error('KwFX_BASSE_COUR 1.4 ou plus demandé'); B.gestes(GESTES); return B; }

  /** le camail se dresse : les plumes du cou s'écartent de la peau. À appeler une fois par coq ; rend une fonction (0 à 1) */
  function camail(s, T, force) {
    const u = { value: 0 }; s.objet.traverse(m => { if (!m.isSkinnedMesh) return; const g = m.geometry; if (g.attributes.kwCamail) return;
      const P = g.attributes.position, n = P.count, a = new Float32Array(n), J = g.attributes.skinIndex, W = g.attributes.skinWeight, os = m.skeleton.bones, pere = new Int32Array(n), haut = new Float32Array(n).fill(-1e9), bas = new Float32Array(n).fill(1e9), plume = [].concat(m.material).some(x => x.name === 'plumes'), v = new T.Vector3();
      /* chaque plume est un morceau à part : la racine (en haut) reste sur la peau, la pointe s'écarte */ for (let i = 0; i < n; i++) pere[i] = i; const chef = i => { while (pere[i] !== i) { pere[i] = pere[pere[i]]; i = pere[i]; } return i; }; if (g.index) { const I = g.index; for (let i = 0; i < I.count; i += 3) { const p = chef(I.getX(i)); pere[chef(I.getX(i + 1))] = p; pere[chef(I.getX(i + 2))] = p; } }
      m.skeleton.update(); const Y = new Float32Array(n); for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); Y[i] = v.y; const c = chef(i); haut[c] = Math.max(haut[c], v.y); bas[c] = Math.min(bas[c], v.y); }
      for (let i = 0; i < n; i++) { let p = 0; for (let k = 0; k < 4; k++) { const b = /^cou([1-4])/.exec(os[J.getComponent(i, k)].name); if (b) p += W.getComponent(i, k) * [0.55, 1, 1, 0.7][b[1] - 1]; } if (!p) continue; const c = chef(i), l = haut[c] - bas[c], t = l > 1e-6 ? (haut[c] - Y[i]) / l : 0; a[i] = p * (plume ? Math.pow(t, 1.5) * (0.72 + 0.56 * or(c, 0.7548776662)) : 0.10); } g.setAttribute('kwCamail', new T.BufferAttribute(a, 1)); });
    s.mats.forEach(m => { const av = m.onBeforeCompile, cle = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = h => { if (av) av(h); h.uniforms.uCamail = u; h.vertexShader = 'uniform float uCamail; attribute float kwCamail;\n' + h.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal) * kwCamail * uCamail;'); }; m.customProgramCacheKey = () => cle + '-camail'; m.needsUpdate = true; });
    return k => { u.value = k * (force || 0.058); };
  }

  /* ===== la conduite de la bataille ===== */
  function conduire(A, B, plan, o) {
    o = o || {}; const L = plan.deroule, K = [A, B], h = ROND.cote / 2, D = { plan, i: 0, t: 0, moment: null, temps: 0, clameur: 0, impose: null, bords: 0, sauts: 0, fini: false, issue: null, coqs: K };
    K.forEach((s, i) => { s.bat = { adv: K[1 - i], cote: i, sens: 1, style: plan.coqs[i].style, camail: 0, camBut: 0, demi: h, eponge: null, jockey: null }; s.p.set(plan.coqs[i].place[0], 0, plan.coqs[i].place[1]); s.cap = s.capBut = plan.coqs[i].cap; });
    const faire = (n, x) => { const l = Array.isArray(n) ? n : [n, n]; K.forEach((s, i) => { if (x || s.comp !== l[i]) s.demander(l[i]); }); };
    function commencer(m) {
      D.moment = m; D.t = 0; const q = m.quoi, sens = or(D.i * 3 + plan.graine) < 0.5 ? 1 : -1; K.forEach(s => { s.bat.sens = sens; s.bat.fini = false; s.bat.la = false; });
      if (q === 'presenter') faire('kok_attendre'); if (q === 'toiser') faire('kok_toiser'); if (q === 'tourner') faire('kok_tourner'); if (q === 'bec') faire('kok_bec');
      if (q === 'assaut') { const n = m.sauts || 1; K.forEach(s => { s.bat.aSauter = n; }); D.qui = m.qui == null ? 2 : m.qui; faire(D.qui === 2 ? 'kok_sauter' : D.qui ? ['kok_parer', 'kok_sauter'] : ['kok_sauter', 'kok_parer'], true); }
      if (q === 'pause') { K.forEach((s, i) => { s.bat.ou = [(i ? 1 : -1) * 1.05, borne(s.p.z, -0.7, 0.7)]; }); D.souffle = false; faire('kok_rejoindre'); }
      if (q === 'fin') { D.issue = { quoi: m.issue, perd: m.issue === 'part' ? m.perd : null }; if (m.issue === 'part') { faire(m.perd ? ['kok_attendre', 'kok_partir'] : ['kok_partir', 'kok_attendre']); } else { K.forEach((s, i) => { s.bat.ou = [(i ? 1 : -1) * 1.2, 0.1]; }); faire('kok_rejoindre'); } D.clameur = 1; }
      if (D.surMoment) D.surMoment(m);
    }
    const suite = () => { if (D.impose) { D.i++; commencer({ quoi: D.impose, d: D.impose === 'assaut' ? 3.2 : D.impose === 'fin' ? 11 : D.impose === 'pause' ? 12 : 8, sauts: 1, qui: [2, 0, 1][D.i % 3], issue: D.i % 2 ? 'nul' : 'part', perd: D.i % 4 < 2 ? 0 : 1 }); return; } D.i++; if (D.i >= L.length) { D.fini = true; if (o.boucle === false) return; D.i = 0; D.fini = false; } commencer(L[D.i]); };
    /** montrer un moment en boucle ; null pour laisser la bataille suivre son cours */
    D.montrer = q => { if (K.some(s => s.p.z > h - 0.17)) K.forEach((s, i) => { s.vol = null; s.p.set(plan.coqs[i].place[0], 0, plan.coqs[i].place[1]); s.cap = s.capBut = plan.coqs[i].cap; s.v = 0; s.pas.forEach(p => { p.vol = true; p.q = 0.99; p.a.copy(s.p); p.yaw0 = s.cap; }); s.pret = false; }); D.impose = q && MOMENTS[q] ? q : null; const i = L.findIndex(m => m.quoi === D.impose); if (D.impose) { D.i = Math.max(0, i); commencer({ ...(L[i] || { d: 8 }), quoi: D.impose }); } else { D.i = 1; commencer(L[1]); } };
    D.maj = dt => {
      if (!D.moment) commencer(L[0]); if (dt <= 0 || D.fini) return; D.t += dt; D.temps += dt; const m = D.moment, q = m.quoi; D.clameur = Math.max(0, D.clameur - dt / 1.8); let loin = 0;
      K.forEach((s, i) => { const b = s.bat; b.camail += (b.camBut - b.camail) * (1 - Math.exp(-dt / (b.camBut > b.camail ? 0.10 : 0.45))); if (b.lever) b.lever(b.camail); if (s.vol && !b.air) { b.air = true; D.sauts++; D.clameur = Math.max(D.clameur, 0.75); } if (!s.vol) b.air = false; { const l = h - 0.17; if (s.p.z > l && Math.abs(s.p.x) < 0.45 && (q === 'fin' || q === 'retour')) s.p.x = borne(s.p.x, -0.26, 0.26); else if (Math.abs(s.p.x) > l || Math.abs(s.p.z) > l) { s.p.x = borne(s.p.x, -l, l); s.p.z = borne(s.p.z, -l, l); loin = 1; } } });
      if (q === 'assaut') { const saute = K.filter((s, i) => D.qui === 2 || D.qui === i); if (saute.every(s => s.bat.fini) || D.t > 9) { if (D.t > 0.8 && K.every(s => !s.vol)) { suite(); return; } } else { saute.forEach(s => { if (s.bat.fini && !s.vol && s.comp !== 'kok_toiser') s.demander('kok_toiser'); }); return; } }
      if (q === 'pause') { if (!D.souffle && (K.every(s => s.bat.la) || D.t > 5)) { D.souffle = true; D.t = Math.max(D.t, 0); D.debutSouffle = D.t; faire('kok_souffler'); } if (D.souffle && D.t - D.debutSouffle > m.d) suite(); return; }
      if (q === 'fin') { if (D.issue.quoi === 'part' && D.t > 3.2 && !D.chante) { D.chante = true; K[1 - m.perd].demander('chanter'); } if (D.t > m.d) { D.chante = false; if (o.boucle === false && !D.impose) { D.fini = true; return; } K.forEach((s, i) => { s.bat.ou = plan.coqs[i].place; }); faire('kok_rejoindre'); D.moment = { quoi: 'retour', d: 9 }; D.t = 0; } return; }
      if (q === 'retour') { if (K.every(s => s.bat.la) && D.t > 1 || D.t > 9 && K.every(s => s.p.z < h - 0.3)) { if (D.impose) suite(); else { D.i = L.length; suite(); } } return; }
      /* la règle du bord : on arrête, une fois la bataille lancée depuis un moment */
      if (loin && !D.impose && D.temps - (D.bordT || 0) > 15 && K.every(s => !s.vol)) { D.bords++; D.bordT = D.temps; commencer({ quoi: 'pause', d: 8, bord: true }); return; }
      if (D.t >= m.d && K.every(s => !s.vol)) suite();
    };
    D.etat = () => ({ moment: D.moment && D.moment.quoi, i: D.i, t: D.t, temps: D.temps, sauts: D.sauts, bords: D.bords, clameur: D.clameur, issue: D.issue, fini: D.fini });
    return D;
  }

  /* ===== les gens. mains, dos, tête : poses pour P.danser (KwFX_PERSONNAGES) ===== */
  const main = (a, p, coude, doigts, paume, ferme) => ({ ancre: a, p, coude, doigts, paume, ferme });
  /** au gradin : penché vers le rond, coudes aux genoux ; à la clameur, le buste se dresse et une main se lève. c : clameur, t : temps, o : la personne */
  function gradin(c, t, o) {
    const v = o && o.vif || 0, k = doux((c - 0.25 * (1 - v)) * 1.5) * (0.35 + 0.65 * v), w = 0.02 * S(t * (0.7 + v) + v * 9), leve = v > 0.35, bat = 0.05 * S(t * 11 + v * 20) * k;
    const repos = x => main('genou', [0.0, 0.10, -0.13], [1, 0.05, -0.5], [-0.35, -0.25, 1], [0, -1, 0], 0.25), haut = main('epaule', [0.22, 0.32 + bat, 0.26], [1, -0.4, 0.2], [0, 1, 0.1], [0, 0.1, 1], v > 0.7 ? 0.9 : 0.12), mel = (A, B, q) => q < 0.02 ? A : B;
    return { tronc: [0.34 - 0.26 * k + w, 0.05 * S(t * 0.4 + v * 7), 0.02 * S(t * 0.6 + v * 5)], tete: [-0.12 + 0.08 * k, 0, 0], bassin: [0, 0, 0], d: leve && k > 0.12 ? mel(repos(1), haut, k) : repos(1), g: v > 0.8 && k > 0.2 ? haut : repos(-1) };
  }
  /** où doit être un jockey : à un mètre derrière son coq, de l'autre côté de l'adversaire, sans quitter le rond */
  function derriere(s, o, demi) { const a = angleVers(o, s), R = demi - 0.38; return [borne(s.p.x + S(a) * 1.0, -R, R), borne(s.p.z + C(a) * 1.0, -R, R)]; }
  /** l'arbitre se déplace pour voir les deux coqs de côté */
  function arbitre(A, B, demi, cote) { const a = angleVers(A, B) + (cote || 1) * PI / 2, mx = (A.p.x + B.p.x) / 2, mz = (A.p.z + B.p.z) / 2, R = demi - 0.35; return [borne(mx + S(a) * 1.35, -R, R), borne(mz + C(a) * 1.35, -R, R)]; }

  const SOURCES = [
    { titre: 'Le système de paris et la réputation des hommes-coqs', ou: 'Carnets de recherches de l’océan Indien, 2020', url: 'https://carnets-oi.univ-reunion.fr/574', pour: 'Arène carrée et gradins, pesée, règles affichées, place du jockey et de l’arbitre, façons de se battre, croisements de coqs' },
    { titre: 'Les combats de coqs, tradition toujours vivace à La Réunion', ou: 'AFP, Les Nouvelles Calédoniennes, 9 novembre 2024', url: 'https://www.lnc.nc/article/france/societe/les-combats-de-coqs-tradition-toujours-vivace-a-la-reunion', pour: 'Sable noir, stade couvert, gradins en bois, éponge, « coup de bouton », pas de lutte à mort ni d’éperons, cadre légal' },
    { titre: 'Les combats de coqs', ou: 'Pierre Pélissier, avocat, blog du barreau', url: 'https://consultation.avocat.fr/blog/pierre-pelissier/article-2975556-les-combats-de-coqs.html', pour: 'Article 521-1 du code pénal' }
  ];
  const API = { VERSION, ROND, ROBES, STYLES, MOMENTS, GESTES, SOURCES, sol, derouler, tirer, dureeSaut, preparer, camail, conduire, gradin, derriere, arbitre };
  const SAVOIR = { sujet: 'batailles coq : rond de coqs, sauts, jockeys, gradins', version: VERSION, date: '2026-12-29', moduleNom: 'kwelafe-fx-batailles-coq.js', resume: 'Une bataille de coqs dans un rond de La Réunion : deux coqs de bataille faits dans Blender, face à face, tours, sauts calculés, corps à corps, pause au bord, fin sans lutte à mort ; jockeys, arbitre, gradins qui réagissent. KwFX_BATAILLES_COQ.tirer, preparer, conduire.', quand: ['rond de coqs', 'bataille coq', 'gallodrome', 'tradition populaire'],
    regles: ['Ni sang, ni blessure, ni mort, ni argent à l\'écran : on montre une tradition, pas une cruauté ; jamais dans un jeu pour enfants.', 'Dire le cadre : autorisé là où la tradition est ininterrompue (article 521-1 du code pénal), créer un nouveau rond est interdit.', 'Un saut se calcule : la hauteur donne le temps en l\'air ; le corps bascule en arrière, les pattes passent devant, l\'une après l\'autre.', 'Deux coqs qui se tournent autour tournent autour du milieu de la paire, de côté, la tête vers l\'autre.', 'Le bec s\'arrête à la plume : la cible est posée à cinq centimètres du cou de l\'autre.', 'Le jockey se tient à un mètre derrière son coq et ne le touche que pendant la pause (règles affichées au Tampon).', 'Les façons de se battre portent les mots des éleveurs ; les durées et les hauteurs sont des repères à faire relire.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
