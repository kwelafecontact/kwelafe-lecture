/* « L'île lontan », première partie : le chemin du sucre. Les règles, en calcul pur, sans image (tests/ile-lontan.test.cjs).
   Les marchandises : le sac de sucre, la caisse de vanille (légère, toujours dessus), la balle de riz (tournées à La Mare). Cinq gestes : ranger les sacs dans le wagon, conduire le petit train, guider la charrette, remplir la chaloupe, hisser les sacs à bord du navire. Un sac perdu à une étape manque à la suivante.
   VRAI : sac de 75 kg (Maillard, 1862), trains de marchandises à 25 km/h (1889), voie de la gare à la marine, 170 m jusqu'au quai. RÉGLAGES DE JEU : tout le reste (freins, roulis, houle, cailloux, nombre de sacs, allure des bœufs). */
(function (hote) {
  'use strict';
  const KG = 75, OR = .6180339887, borne = (x, a, b) => Math.max(a, Math.min(b, x)), h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  /* ---- les vingt voyages : cinq années, quatre voyages par année ---- */
  const VOYAGES = []; for (let n = 1; n <= 20; n++) {
    const k = (n - 1) / 19, r = q => h(n * 7 + q);
    const v = { n, an: 1882 + Math.floor((n - 1) / 4), sacs: Math.round(6 + 6 * k + (n % 4 === 0 ? 1 : 0)), deja: [], voie: Math.round(210 + 130 * k), passages: n < 2 ? 0 : n < 9 ? 1 : 2, marge: 3 - 1.2 * k, depart: Math.round(78 - 52 * k), cailloux: [], flaques: [], porteurs: n < 5 ? 0 : n < 13 ? 1 : 2, houle: .25 + .75 * k };
    /* des sacs déjà là, d'un seul côté : il faut rééquilibrer */
    if (n > 3) { const c = r(1) > .5 ? 0 : 4, m = 1 + (n > 8 ? 1 : 0) + (n > 14 ? 1 : 0); for (let i = 0; i < m; i++) v.deja.push([c, i % 3]); }
    const nc = 2 + Math.round(6 * k), lon = 168 - v.depart; for (let i = 0; i < nc; i++) { const s = v.depart + 10 + (lon - 22) * (i + .5) / nc; (n > 2 && i % 3 === 2 ? v.flaques : v.cailloux).push([s, ((i * OR + r(2)) % 1 - .5) * 3.4]); }
    /* des bottes de choux de canne au bord du chemin, entre les pierres : les bœufs en attrapent une bouchée et pressent le pas */
    v.choux = []; const D = [...v.cailloux, ...v.flaques].map(q => q[0]).sort((a, b) => a - b); for (let i = 0; i < D.length; i++) { const a = D[i], b = i + 1 < D.length ? D[i + 1] : 166; if (b - a > 6.5) v.choux.push([(a + b) / 2 + .6, ((i * OR + r(5)) % 1 - .5) * 2.8]); }
    /* des gens au bord de la voie : on les salue d'un coup de sifflet, si l'on veut */
    v.saluts = (n < 9 ? [.20, .62] : [.17, .52, .80]).map(q => Math.round(v.voie * q));
    /* la vanille : des caisses légères et fragiles, tous les trois voyages ; rien ne se pose dessus */
    v.caisses = n >= 6 && n % 3 === 0 ? (n > 11 ? 2 : 1) : 0;
    VOYAGES.push(v);
  }
  /* ---- les huit tournées à La Mare, à l'est de Saint-Denis : le train apporte du riz à l'usine et repart avec son sucre ---- */
  const TOURNEES = []; for (let n = 1; n <= 8; n++) {
    const k = (n - 1) / 7, t = { n, an: 1882 + Math.floor((n - 1) / 2), riz: 5 + Math.round(4 * k), sacs: 5 + Math.round(5 * k), caisses: n < 3 ? 0 : n < 6 ? 1 : 2, deja: [], voie: Math.round(190 + 110 * k), passages: n < 2 ? 0 : 1, marge: 3 - k, cailloux: [], flaques: [], choux: [], porteurs: 0, houle: .3, depart: 78 };
    t.saluts = (n < 5 ? [.30, .66] : [.18, .52, .80]).map(q => Math.round(t.voie * q)); TOURNEES.push(t);
  }
  /* l'ordre où les colis se présentent : les caisses arrivent en cours de route, il faut leur garder une place en haut */
  const file = (sacs, caisses) => { const F = Array(sacs).fill('sac'); for (let i = 0; i < caisses; i++) F.splice(Math.round(F.length * (caisses > 1 ? .38 + .34 * i : .5)), 0, 'caisse'); return F; };
  /* le riz, rangé d'avance dans le wagon : des deux côtés, jusqu'au dernier */
  const wagonRiz = n => { const H = Array.from({ length: 5 }, () => [0, 0, 0]), O = [[2, 1], [1, 0], [1, 2], [3, 0], [3, 2], [2, 0], [2, 2], [1, 1], [3, 1], [0, 0], [0, 2], [4, 0], [4, 2]]; for (let i = 0; i < n; i++) { const [a, b] = O[i % O.length]; H[a][b]++; } return H; };
  /* on décharge : si un côté garde trois balles de plus que l'autre, le wagon penche et une balle roule */
  const bascule = H => H.reduce((a, c) => a + c[2] - c[0], 0);
  function prendre(H, i, j) { if (!H[i] || !H[i][j]) return null; H[i][j]--; const d = bascule(H); if (Math.abs(d) < 3) return { d }; const c = d > 0 ? 2 : 0; let m = 0; for (let q = 1; q < 5; q++) if (H[q][c] > H[m][c]) m = q; H[m][c]--; return { d, roule: [m, c] }; }
  /* ---- 1. le wagon : cinq rangs de trois sacs, trois hauteurs ; x vers l'avant du train ---- */
  const W = { nx: 5, nz: 3, nh: 3, dx: .93, dz: .56, dh: .255 };
  const wagon = deja => { const H = Array.from({ length: W.nx }, () => [0, 0, 0]); for (const [i, j] of deja || []) H[i][j]++; return H; };
  const compte = H => H.reduce((a, c) => a + c.reduce((x, y) => x + y, 0), 0);
  function equilibre(H, Q) { let n = 0, x = 0, z = 0; H.forEach((c, i) => c.forEach((v, j) => { if (Q && Q[i + ',' + j]) v -= LEGER; n += v; x += v * (i - 2) / 2; z += v * (j - 1); })); return n ? { x: x / n, z: z / n, e: Math.hypot(x / n, z / n * .8) } : { x: 0, z: 0, e: 0 }; }
  /* Q : les cases dont le dessus est une caisse de vanille. Rien ne se pose sur une caisse ; elle pèse bien moins qu'un sac (réglage de jeu) */
  const LEGER = .65, poser = (H, i, j, Q, caisse) => i >= 0 && i < W.nx && j >= 0 && j < W.nz && H[i][j] < W.nh && !(Q && Q[i + ',' + j]) ? (H[i][j]++, caisse && (Q[i + ',' + j] = 1), true) : false;
  /* un sac du dessus est calé si le rang devant lui est aussi haut, ou s'il touche le bout du wagon */
  function libres(H) { const L = []; for (let i = 0; i < W.nx - 1; i++) for (let j = 0; j < W.nz; j++) if (H[i][j] > 1 && H[i + 1][j] < H[i][j]) L.push([i, j]); return L; }
  /* ---- 2. le train ---- */
  const T = { vmax: 25 / 3.6, vap: .55, fr: .95, roul: .035, brusque: .78 };
  const train = (v, e) => ({ s: 0, v: 0, lon: v.voie, commande: 0, a: 0, choc: 0, perdus: 0, siffle: 0, vite: 0, fini: false, repos: 0, passages: Array.from({ length: v.passages }, (_, i) => ({ s: v.voie * (.38 + .27 * i), libre: false, vu: false })), saluts: (v.saluts || []).map(s => ({ s, ok: false })), e });
  function pasTrain(t, dt, H, Q) {   /* commande de -1 (frein) à 1 (vapeur) */
    if (t.fini) return null; let ev = null; const c = borne(t.commande, -1, 1), vise = t.urgence > 0 ? -1.15 : c > 0 ? T.vap * c * (1 - .85 * Math.pow(t.v / (T.vmax * 1.25), 3)) : T.fr * c; t.urgence = Math.max(0, (t.urgence || 0) - dt);
    t.a += (vise - (t.v > .05 ? T.roul : 0) - t.a) * Math.min(1, dt * 3.2); t.siffle = Math.max(0, t.siffle - dt); const v0 = t.v; t.v = Math.max(0, t.v + t.a * dt); if (t.v < .06 && c <= 0) t.v = t.a = 0; t.s += (v0 + t.v) / 2 * dt;
    if (t.v > T.vmax * 1.06) t.vite += dt;
    /* on siffle avant le passage : les gens s'écartent ; sinon le mécanicien freine fort, personne n'est jamais touché */
    for (const p of t.passages) { const d = p.s - t.s; if (!p.libre && d < 95 && d > 0 && t.siffle > 0) { p.libre = true; ev = ev || { k: 'ecarte' }; } if (!p.libre && d < 26 && d > 0 && t.v > .5) { p.libre = true; p.rate = true; t.urgence = 2.6; ev = { k: 'urgence' }; } }
    if (!ev && t.siffle > 0) for (const p of t.saluts) { const d = p.s - t.s; if (!p.ok && d < 48 && d > -3) { p.ok = true; ev = { k: 'salue' }; break; } }
    /* un freinage brusque fait glisser les sacs mal calés */
    if (t.a < -T.brusque && t.v > .3) { t.choc += dt; if (t.choc > .55) { t.choc = 0; const L = H ? libres(H) : []; if (L.length) { const [i, j] = L[0]; const caisse = !!(Q && Q[i + ',' + j]); if (caisse) delete Q[i + ',' + j]; H[i][j]--; t.perdus++; ev = { k: 'glisse', i, j, caisse }; } } } else t.choc = Math.max(0, t.choc - dt);
    const reste = t.lon - t.s; if (t.v < .02 && t.s > 5 && Math.abs(reste) < 30) { t.repos += dt; if (t.repos > .7) { t.fini = true; t.ecart = Math.abs(reste); ev = { k: 'arret' }; } } else t.repos = 0; if (reste < -29) { t.fini = true; t.ecart = 30; ev = { k: 'arret' }; }
    return ev;
  }
  /* ---- 3. la charrette : s le long du chemin, o de côté, r le roulis ---- */
  const C = { vmax: 1.9, large: 2.3, roue: .885, seuil: .125, k: 26, c: 2.6, museau: 2.3, elan: 7 };
  const charrette = (v, n) => ({ s: v.depart, o: 0, vo: 0, v: 0, sacs: n, perdus: 0, r: 0, vr: 0, tenu: 0, cap: 0, allure: 0, dit: 0, attend: 0, fini: false, vus: new Set(), P: Array.from({ length: v.porteurs }, (_, i) => ({ s: v.depart + (166 - v.depart) * (.36 + .33 * i), t: null })), cailloux: v.cailloux, flaques: v.flaques, choux: (v.choux || []).filter(q => q[0] > v.depart + 5).map(q => ({ s: q[0], o: q[1], pris: false })), elan: 0, manges: 0 });
  function pasCharrette(c, dt, pente) {   /* cap de -1 (gauche) à 1, allure de -1 (retenir) à 1 (presser) */
    if (c.fini) return null; let ev = null; c.tenu = Math.max(0, c.tenu - dt); let vise = borne(.95 + .95 * c.allure, .12, C.vmax); vise *= 1 + borne((pente || 0) * 3, -.25, .35); c.elan = Math.max(0, c.elan - dt); if (c.elan > 0 && c.allure > -.3 && !c.cailloux.some(q => q[0] + 1.7 > c.s && q[0] - c.s < 3.5)) vise *= 1.4;   /* près d'une pierre, ils ralentissent d'eux-mêmes */ let mou = false; for (const [s, o] of c.flaques) if (Math.abs(c.s - .9 - s) < 1.1 && Math.abs(c.o - o) < 1.5) mou = true; if (mou) vise = Math.min(vise, .62);
    /* un porteur traverse : les bœufs s'arrêtent d'eux-mêmes, on attend qu'il passe */
    for (const p of c.P) { const d = p.s - c.s; if (p.t === null && d < 15) p.t = 0; if (p.t !== null && p.t < 9) { p.t += dt; if (d > 1.5 && d < 5.4 && p.t > 1 && p.t < 6.6) { vise = 0; if (!p.dit) { p.dit = true; ev = { k: 'attend' }; } } } }
    c.v += (vise - c.v) * Math.min(1, dt * (vise < c.v ? 2.2 : 1.1)); c.vo += (c.cap * .95 * Math.min(1, c.v / .8) - c.vo) * Math.min(1, dt * 3); const o0 = c.o; c.o = borne(c.o + c.vo * dt, -C.large, C.large); if (Math.abs(c.o) >= C.large) c.vo = 0; const s0 = c.s; c.s += c.v * dt; for (const [i, q] of c.choux.entries()) if (!q.pris && s0 + C.museau < q.s && c.s + C.museau >= q.s && Math.abs(q.o - c.o) < 1.05) { q.pris = true; c.manges++; c.elan = C.elan; ev = { k: 'mange', i }; }
    c.cailloux.forEach(([s, o], i) => { const S = s + 1.66; if (s0 < S && c.s >= S) for (const q of [-1, 1]) { const d = Math.abs(o - (c.o + q * C.roue)); if (d < .42) { const f = (1 - d / .84) * (.30 + .55 * c.v); c.vr += q * f * 1.15; ev = { k: 'cahot', f, i }; } } });
    c.vr += (-C.k * c.r - C.c * c.vr - (c.o - o0) / dt * 0) * dt; c.r += c.vr * dt;
    if (Math.abs(c.r) > C.seuil && !c.tenu && c.sacs > 0) { const caisse = c.sacs <= (c.caisses || 0); if (caisse) c.caisses--; c.sacs--; c.perdus++; c.tenu = 1.1; ev = { k: 'tombe', cote: Math.sign(c.r), caisse }; }
    if (c.s >= 168) { c.fini = true; ev = { k: 'quai' }; } return ev;
  }
  /* ---- 4. la chaloupe : quatre rangs de quatre, trois hauteurs ; x vers l'avant, z à tribord ---- */
  const B = { nx: 4, nz: 4, nh: 3, dx: .83, dz: .475, x0: -2.85, y0: -.38, dh: .255, seuil: .20, k: 5.2, c: 1.5 };
  const chaloupe = v => ({ Q: {}, H: Array.from({ length: 4 }, () => [0, 0, 0, 0]), houle: v.houle, t: 0, g: 0, vg: 0, tg: 0, y: 0, vy: 0, sacs: 0, mouilles: 0, eau: 0, tenu: 0, beaux: 0 });
  const vague = (b, t) => .20 * b.houle * (Math.sin(t * 1.25) + .45 * Math.sin(t * .77 + 1.3)), roulis = (b, t) => .055 * b.houle * Math.sin(t * 1.02 + .6);
  function moment(b) { let z = 0, x = 0, n = 0; b.H.forEach((c, i) => c.forEach((v, j) => { if (b.Q && b.Q[i + ',' + j]) v -= LEGER; n += v; z += v * (j - 1.5); x += v * (i - 1.5); })); return { n, z, x }; }
  function pasChaloupe(b, dt) {
    b.t += dt; const y = vague(b, b.t); b.vy = (y - b.y) / Math.max(1e-3, dt); b.y = y; const m = moment(b), but = m.z * .028 + roulis(b, b.t); b.vg += (B.k * (but - b.g) - B.c * b.vg) * dt; b.g += b.vg * dt; b.tg += (m.x * .010 - b.tg) * Math.min(1, dt * 2); b.tenu = Math.max(0, b.tenu - dt);
    if (Math.abs(b.g) > B.seuil && !b.tenu) { b.tenu = 2.4; const j = b.g > 0 ? 3 : 0; for (let i = 0; i < 4; i++) for (const q of [j, j + (j ? -1 : 1)]) if (b.H[i][q]) { const caisse = !!(b.Q && b.Q[i + ',' + q]); if (caisse) delete b.Q[i + ',' + q]; b.H[i][q]--; b.sacs--; b.mouilles++; b.vg -= Math.sign(b.g) * .12; return { k: 'mouille', i, j: q, caisse }; } }
    return null;
  }
  /* le bon moment : la chaloupe est haute, elle vient au-devant du sac */
  const haute = b => b.y > .02 * b.houle;
  function poserChaloupe(b, i, j, caisse) { if (i < 0 || i > 3 || j < 0 || j > 3 || b.H[i][j] >= B.nh || b.Q[i + ',' + j]) return null; const bon = haute(b); b.H[i][j]++; if (caisse) b.Q[i + ',' + j] = 1; b.sacs++; b.vg += (j - 1.5) * (bon ? .03 : .115); if (bon) b.beaux++; return { bon, h: b.H[i][j] - 1 }; }
  /* ---- 5. le palan : le croc suit le doigt, la charge se balance dessous. x de l'axe du navire vers la chaloupe, y la hauteur du croc sur l'eau ---- */
  const P = { x0: -1.4, x1: 5.7, y1: 4.75, ch: 4.72, prise: 1.62, l: 1.2, g: 9.8, c: .62, vx: 1.5, vy: 1.25, sac: 1.46, max: 5, seuil: .46, lisse: 3.44, bord0: 2.0, bord1: 3.35, cale: .62, surbau: 2.86, pont: 2.44, fond: .42, dh: .255 };
  const palan = (v, n) => ({ x: 3.9, y: 4.2, cx: 3.9, cy: 4.2, vx: 0, vy: 0, th: 0, vth: 0, t: 0, houle: v.houle, reste: n, n: 0, bord: 0, perdus: 0, beaux: 0, prise: 0, tenu: 0, repos: 0, fini: false, touche: 0 });
  const fondCale = p => P.fond + P.dh * Math.floor(p.bord / 9) + P.sac, charge = p => p.x + P.l * Math.sin(p.th);
  /* le croc ne descend pas plus bas que ce qu'il y a dessous */
  const sousCroc = (p, x) => { const a = Math.abs(x); if (!p.n) return x > P.bord1 - .25 ? P.prise : a < 2.05 ? 2.05 : 2.75; return x > P.bord1 ? P.prise : a > P.bord0 ? P.lisse : a < P.cale ? fondCale(p) : a < 1.35 ? P.surbau : P.pont; };
  function pasPalan(p, dt) {
    if (p.fini) return null; let ev = null; p.t += dt; p.tenu = Math.max(0, p.tenu - dt); p.touche = Math.max(0, p.touche - dt);
    if (p.prise > 0) { p.prise -= dt; p.vx = p.vy = 0; p.cx = p.x; if (p.prise <= 0) { p.n = Math.min(P.max, p.reste); p.reste -= p.n; p.vth = p.th = 0; p.passe = false; return { k: 'croche', n: p.n }; } return null; }
    const suit = Math.min(1, dt * 4), wx = borne((p.cx - p.x) * 2.4, -P.vx, P.vx), wy = borne((p.cy - p.y) * 3, -P.vy, P.vy), v0 = p.vx; p.vx += (wx - p.vx) * suit; p.vy += (wy - p.vy) * Math.min(1, dt * 6);
    /* le pavois et le surbau arrêtent la charge ; heurtés fort, ils font tomber un sac */
    let x = borne(p.x + p.vx * dt, P.x0, P.x1); const c0 = charge(p), c1 = c0 + x - p.x, haut = sousCroc(p, c1); if (p.n && haut > p.y + .06 && haut > sousCroc(p, c0) + .05) { const f = Math.abs(p.vx); x = p.x; p.vx *= -.35; if (f > .55 && !p.tenu && c1 > 1.8) { p.tenu = 1.6; p.n--; p.perdus++; ev = { k: 'choc', c: c0, f }; } else if (!p.touche) { p.touche = 2; ev = { k: 'touche', c: c0 }; } }
    const ax = (p.vx - v0) / Math.max(1e-3, dt); p.x = x; const m = p.n ? 1 : .45; p.vth += (-P.g / P.l * Math.sin(p.th) - P.c * p.vth - borne(ax, -6, 6) * Math.cos(p.th) / P.l * m + (p.n ? .75 : .3) * p.houle * Math.sin(p.t * 1.35 + .4)) * dt; p.th = borne(p.th + p.vth * dt, -.9, .9);
    if (p.n && p.y < P.lisse - .06) { const c = charge(p), q = c > P.bord1 - .6 && c < P.bord1 ? P.bord1 : c > P.bord0 && c <= P.bord1 - .6 ? P.bord0 : 0; if (q) { p.x += q - c; if ((q - c) * p.vth < 0) p.vth *= -.3; } }   /* balancée contre le bord, elle rebondit */
    p.y = borne(p.y + p.vy * dt, 1, P.y1); const bas = sousCroc(p, charge(p)); if (p.y < bas) { if (p.y < bas - .35) p.y = Math.min(bas, p.y + dt * 2.2); else p.y = bas; if (p.vy < 0) p.vy = 0; }
    if (p.n && !ev && !p.passe && charge(p) < P.bord0) { p.passe = true; ev = { k: 'passe' }; }
    /* trop de balancement : un sac se dégage ; au-dessus du pont il n'est pas perdu */
    if (p.n && Math.abs(p.th) > P.seuil && !p.tenu) { p.tenu = 2.2; p.n--; const c = charge(p), sec = c < 2.2; if (sec) p.bord++; else p.perdus++; ev = { k: 'glisse', c, sec }; }
    if (!p.n && p.reste > 0 && Math.abs(p.x - P.ch) < .75 && p.y < P.prise + .10) { p.prise = .8; return { k: 'prend' }; }
    if (p.n && Math.abs(charge(p)) < P.cale && p.y <= fondCale(p) + .05) { const n = p.n, beau = Math.abs(p.th) < .16; p.n = 0; p.bord += n; if (beau) p.beaux++; p.cy = Math.max(p.cy, p.y); ev = { k: 'pose', n, beau }; }
    if (!p.n && p.reste <= 0) { p.repos += dt; if (p.repos > .5) { p.fini = true; return { k: 'plein' }; } } return ev;
  }
  /* ---- les étoiles : ce qui compte, c'est le sucre arrivé sec à bord ---- */
  const etoiles = (bord, total) => { const p = total ? bord / total : 0; return p >= .95 ? 3 : p >= .75 ? 2 : 1; };
  const note = t => t.ecart <= t.marge ? 2 : t.ecart <= 8 ? 1 : 0;
  hote.KwLontan = { KG, VOYAGES, TOURNEES, file, wagonRiz, bascule, prendre, W, wagon, compte, equilibre, poser, libres, T, train, pasTrain, C, charrette, pasCharrette, B, chaloupe, vague, moment, pasChaloupe, haute, poserChaloupe, P, palan, pasPalan, sousCroc, fondCale, charge, etoiles, note, borne, h };
  if (typeof module !== 'undefined') module.exports = hote.KwLontan;
})(typeof window !== 'undefined' ? window : globalThis);
