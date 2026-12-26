// La gare de Saint-Denis et le Ti train, sur le vrai passage de l'ancienne voie (labo jeux/gare-labo, « La gare renaît »).
// Aujourd'hui, la gare est là, ses volets clos. On la reconstruit pierre par pierre, les rails et le train d'autrefois reviennent, on monte à bord ; au bout de la voie,
// le tunnel : on en ressort dans le Saint-Denis des années 1950, où l'on peut marcher.
// Relevé (IGN, Licence Ouverte) : place de la gare, tracé de la voie sur la photo aérienne des années 1950, relief, place et taille des toits d'autrefois.
// Imaginé : façades, couleurs et hauteurs d'autrefois, dessin du pont et de la bouche du tunnel. ?gare=0 le retire. Fichiers copiés du labo par outils/papang-aujourdhui/ranger_gare.cjs.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { donnees } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';
const B = './gare/';
// du labo (mètres, x le long de la rue, z vers la rue, zéro au milieu de la gare) à la carte du jeu (km) : application affine calculée par pyproj, juste à 6 cm près sur toute la ligne
const A = [.63296921948153, -.7717987711133487, -7.303420792961944], D = [.7763397953901968, .6366934163343245, -27.83888166881386], Y0 = 8.58, DET = A[0] * D[1] - A[1] * D[0], ANG = Math.atan2(-D[0], A[0]);
const km = (x, z) => [(A[0] * x + A[1] * z) / 1000 + A[2], (D[0] * x + D[1] * z) / 1000 + D[2]];
const loc = (X, Z) => { const u = (X - A[2]) * 1000, v = (Z - D[2]) * 1000; return [(u * D[1] - v * A[1]) / DET, (v * A[0] - u * D[0]) / DET]; };
const MAT = new T.Matrix4().set(A[0] / 1000, 0, A[1] / 1000, A[2], 0, .001, 0, Y0 / 1000, D[0] / 1000, 0, D[1] / 1000, D[2], 0, 0, 0, 1), INV = MAT.clone().invert(), QK = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -ANG);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lisse = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const script = u => new Promise((ok, non) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => non(new Error(u)); document.head.append(s); });
const glb = async n => { const m = defiltrer(await donnees(B + n + '.png')); return new GLTFLoader().parseAsync(m.buffer.slice(m.byteOffset, m.byteOffset + m.byteLength), ''); };
const QUAI = .45, ENVOL = 3, RECOUV = .9, DUREE = 10, ARRET = -16, ZV = -14.79, IDS = ['locomotive', 'voiture', 'voiture', 'voiture'];
// le soleil de Saint-Denis dans le repère du labo (la façade regarde l'azimut 230°)
function soleil(h) { const la = -20.876 * Math.PI / 180, de = -23.37 * Math.PI / 180, H = (h - 12.31) * Math.PI / 12, se = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), el = Math.asin(se), n = clamp((Math.sin(de) - Math.sin(la) * se) / (Math.cos(la) * Math.cos(el)), -1, 1), az = Math.sin(H) > 0 ? 2 * Math.PI - Math.acos(n) : Math.acos(n), a = az - 230 * Math.PI / 180; return [-Math.sin(a) * Math.cos(el), se, Math.cos(a) * Math.cos(el)]; }

export async function chargerGare() {
  if (new URLSearchParams(location.search).get('gare') === '0') return null;
  const J = await (await fetch(B + 'ligne.json')).json(), V = J.voie, CO = new Map(); // le couloir de la voie, rangé par cases de 8 m
  for (let i = 1; i < V.length; i++) { const a = V[i - 1], b = V[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 2); for (let k = 0; k < n; k++) { const f = k / n, x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, c = Math.floor(x / 8) + '_' + Math.floor(z / 8); if (!CO.has(c)) CO.set(c, []); CO.get(c).push([x, z]); } }
  const pres = (x, z, r) => { const i = Math.floor(x / 8), j = Math.floor(z / 8); let m = 1e9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of CO.get((i + a) + '_' + (j + b)) || []) m = Math.min(m, Math.hypot(q[0] - x, q[1] - z)); return m < r ? m : null; };
  let E = null; const g = { J, km, loc, abord: false, passe: false, voie: false, phase: 'jour', pret: false, T: 0, va: 0, erreur: null };
  g.suivre = e => { E = e; };
  // ---- ce que la ville laisse à sa place
  const c0 = km(0, -4); g.zones = [[c0[0], c0[1], .062]]; g.x = c0[0]; g.z = c0[1];
  g.creux = (X, Z) => { const [x, z] = loc(X, Z); return Math.abs(x) < 46 && z > -17 && z < 5.6 ? (Y0 - .10) / 1000 : null; };
  g.batiment = (X, Z) => { const [x, z] = loc(X, Z); return Math.abs(x) < 23 && z > -11 && z < 2.5; };
  g.vide = (X, Z) => { const [x, z] = loc(X, Z); if (Math.abs(x) < 45 && z > -17.5 && z < 5) return true; return false; };
  // ---- marcher aujourd'hui : trottoir et quai de la gare de 1905, lit de la voie
  g.sol = (X, Z) => { if (!g.voie && g.phase === 'jour') return 0; const [x, z] = loc(X, Z); let y = 0; if (g.phase !== 'jour') y = plancher(x, z); if (g.voie && L) { const d = pres(x, z, 2.6); if (d !== null) y = Math.max(y, railEn(x, z) - .2 - Math.max(0, d - 1.18) * .627); } return y / 1000; };
  const plancher = (x, z) => Math.abs(x) < 43.2 && z < -8.5 && z > -13.27 ? Y0 + QUAI : Math.abs(x) < 21.6 && z > -.1 && z < 4.45 ? Y0 + .105 : 0;
  const murs = (x, z, e = .3) => Math.abs(x) < 21.1 + e && z > -8.45 - e && z < .02 + e || g.phase !== 'jour' && Math.abs(Math.abs(x) - 27.9) < 6.75 + e && z > -1.36 - e && z < -.8 + e;
  const train = (x, z, tn, vs, e = .3) => vs.some(v => { const u = x - v.x, w = z - v.z, s = Math.sin(v.cap), c = Math.cos(v.cap); return Math.abs(u * s + w * c) < 3.1 + e && Math.abs(u * c - w * s) < 1.15 + e; });
  g.bute = (X, Z) => { const [x, z] = loc(X, Z); if (x < 70 && x > -70 && z < 12 && z > -25 && murs(x, z)) return true; return !!L && (L.la || L.etat === 'conduit') && train(L.mx(X), L.mz(Z), L.tn, L.vs); };
  g.toit = (X, Z) => { const [x, z] = loc(X, Z); if (Math.abs(x) > 21.5 || z < -9 || z > .6) return -1; const h = g.phase === 'jour' ? 9.4 : Math.abs(x) > 7.6 ? 11.6 : 8.4; return (Y0 + h) / 1000; };
  g.uniformes = { uVT: { value: null }, uVB: { value: new T.Vector4(0, 0, 1, 1) }, uVOn: { value: 0 } }; { const t = new T.DataTexture(new Float32Array([99, 0]), 1, 1, T.RGFormat, T.FloatType); t.needsUpdate = true; g.uniformes.uVT.value = t; }
  const parvis = (x, z) => Math.abs(x) < 45 && z > -17.5 && z < 10.5;
  g.efface = (X, Z) => { if (!g.voie) return false; const [x, z] = loc(X, Z); return parvis(x, z) || pres(x, z, 2.7) !== null; };
  let L = null, railEn = () => 0;   // L : la ligne d'aujourd'hui, dans la carte du jeu (mètres du parc de véhicules)

  // ---- la gare : aujourd'hui, puis pierre par pierre
  let sc, ren, cam, ville, petit, PARC, HM, sonOui, info, fini, AU, G05, modele, chantier = 0;
  g.monter = async o => {
    ({ sc, ren, cam, ville, petit, HM, sonOui, info, fini } = o); if (ST) ville.interne.sonsTrain = ST; if (!window.KwFX_CHANTIER) await script(B + 'kwelafe-fx-chantier.js'); modele = (await glb('gare')).scene; modele.updateMatrixWorld(true); const N = n => modele.getObjectByName(n), C = window.KwFX_CHANTIER;
    AU = C.creer({ THREE: T, scene: sc, maille: N('aujourdhui'), table: N('aujourdhui-table'), duree: ENVOL - 1.3, chute: 1.1, hauteur: 34, sens: 's-envole', patine: .7 }).repere(MAT, sc, .001);
    G05 = C.creer({ THREE: T, scene: sc, maille: N('gare1905'), table: N('gare1905-table'), duree: DUREE, chute: 1.75, hauteur: 34 }).repere(MAT, sc, .001); g.fin = ENVOL - RECOUV + G05.fin; poser(0); g.pret = true; return g;
  };
  function poser(t) { g.T = clamp(t, 0, g.fin); const u = g.T - (ENVOL - RECOUV); AU.aller(g.T); G05.aller(Math.max(0, u)); G05.taille(innerHeight * ren.getPixelRatio()); g.phase = g.T <= 0 ? 'jour' : g.T >= g.fin ? 'lontan' : 'chantier'; if (L) { const a = lisse(2.2, 3.4, u); L.rails.visible = a > 0; L.rails.position.y = -.5 * (1 - a); } ren.shadowMap.needsUpdate = true; }
  g.poser = f => { if (f > 0) { ligne(); couloir(true); } poser(f * g.fin); if (g.T <= 0) couloir(false); };
  g.reconstruire = () => { ouvrirSon(); if (g.va || !g.pret) return; if (g.phase === 'lontan') { ranger(); g.va = -1.7; } else { ligne(); couloir(true); g.va = 1; if (PARC && !g.p) preparer().catch(() => {}); } };
  // les bâtiments, murs et arbres d'aujourd'hui posés sur l'ancienne voie s'effacent tant que la voie est là
  let bats = null; function couloir(v) { if (g.voie === v) return; g.voie = v; const I = ville.interne; if (!bats) { bats = []; I.BAT.forEach((l, k) => { const X = I.X0 + (k % I.DX) * I.LX, Z = I.Z0 + Math.floor(k / I.DX) * I.LZ, [cx, cz] = loc(X + I.LX / 2, Z + I.LZ / 2); if (cx > 140 || cx < -2300 || cz > 1500 || cz < -260) return; for (const b of l) { const e = b.a[0]; if (!e || e.length < 6 || b.cache) continue; let t = false; for (let i = 0; i < e.length && !t; i += 2) { const j = (i + 2) % e.length, n = Math.max(1, Math.ceil(Math.hypot(e[j] - e[i], e[j + 1] - e[i + 1]) / 1.5)); for (let q = 0; q < n && !t; q++) { const f = q / n, [x, z] = loc(X + (e[i] + (e[j] - e[i]) * f) / 1000, Z + (e[i + 1] + (e[j + 1] - e[i + 1]) * f) / 1000); t = pres(x, z, 2.1) !== null; } } if (t) bats.push(b); } }); }
    if (PARC && PARC.L) PARC.L.absente(v); if (v && L) peindre(); g.uniformes.uVOn.value = v && L ? 1 : 0;
    bats.forEach(b => { b.cache = v; b.absent = v; /* ni murs de près (kit.js), ni toit */ }); const r = Math.hypot(I.LX, I.LZ) * 500 + 5; ville.rafraichir(d => { const [x, z] = loc(d.x + I.LX / 2, d.z + I.LZ / 2); for (let i = 0; i < V.length; i++) if (Math.hypot(V[i][0] - x, V[i][2] - z) < r + 30) return true; return false; }); }
  // une carte de la voie pour le dessin de la ville : distance à l'axe et hauteur du rail, un point tous les 2 m
  let peinte = false; function peindre() { if (peinte) return; peinte = true; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const W = L.W, P = []; for (let i = 0; i < W.points; i++) { const X = L.kx(W.X[i]), Z = L.kz(W.Z[i]); P.push([X, Z, W.Y[i]]); x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); } x0 -= .06; z0 -= .06; x1 += .06; z1 += .06; const n = Math.ceil((x1 - x0) / .002), m = Math.ceil((z1 - z0) / .002), F = new Float32Array(n * m * 2).fill(99);
    for (const [X, Z, y] of P) { const u = (X - x0) / .002, v = (Z - z0) / .002; for (let j = Math.floor(v) - 5; j <= v + 5; j++) for (let i = Math.floor(u) - 5; i <= u + 5; i++) { const d = Math.hypot(i + .5 - u, j + .5 - v) * 2, k = (j * n + i) * 2; if (d < F[k]) { F[k] = d; F[k + 1] = y; } } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [x, z] = loc(x0 + (i + .5) * .002, z0 + (j + .5) * .002); if (parvis(x, z)) { const k = (j * n + i) * 2; F[k] = -1; F[k + 1] = Y0 + .1; } }
    const H = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) H[i] = T.DataUtils.toHalfFloat(F[i]); const t = new T.DataTexture(H, n, m, T.RGFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; g.uniformes.uVT.value = t; g.uniformes.uVB.value.set(x0, z0, 1 / (n * .002), 1 / (m * .002)); }
  g.effaces = () => bats ? bats.length : 0;

  // ---- la vraie voie dans la ville d'aujourd'hui : elle suit le sol du jeu
  g.parc = p => { PARC = p; };
  function ligne() {
    if (L || !PARC || !PARC.L) return L; const Cd = window.KwFX_CONDUITE, { P, K, mx, mz, kx, kz } = PARC, WL = Cd.voieFerree(V.map(p => [p[0], p[1] + .08, p[2]]), { boucle: false }), pA = WL.proche(...J.pont[0]).s, pB = WL.proche(...J.pont[1]).s, sB = WL.proche(J.bouche[0], J.bouche[2]).s, sG = WL.proche(0, ZV).s, n = Math.floor(WL.longueur / 4), q = [], S = [], a = {};
    for (let i = 0; i <= n; i++) { const s = Math.min(WL.longueur - .1, i * 4); WL.a(s, a); const c = Math.cos(a.cap), si = Math.sin(a.cap); let h = -1e9; for (const d of [-1.3, 0, 1.3]) h = Math.max(h, ville.sol(...km(a.x + c * d, a.z - si * d)) * 1000); const fixe = Math.max(1 - lisse(60, 120, Math.abs(s - sG)), lisse(pA - 45, pA - 12, s) * (1 - lisse(pB + 12, pB + 45, s)), lisse(sB - 60, sB - 15, s)); q.push([a.x, a.y + Y0, a.z]); S.push([h + .24, fixe]); }
    let y = q.map((p, i) => p[1] * S[i][1] + Math.max(S[i][0], 0) * (1 - S[i][1])); for (let k = 0; k < 3; k++) { const z = y.slice(); y = y.map((v, i) => { let t = 0, w = 0; for (let d = -5; d <= 5; d++) { const j = clamp(i + d, 0, n), e = Math.exp(-d * d / 9); t += z[j] * e; w += e; } const m = t / w; return S[i][1] > .98 ? q[i][1] : Math.max(m, S[i][1] < .5 ? S[i][0] : -1e9); }); }
    const G = new T.Group(), O = km(0, 0); G.scale.setScalar(.001); G.position.set(kx(0), 0, kz(0)); G.renderOrder = 3; sc.add(G); const W = Cd.voieFerree(q.map((p, i) => { const [X, Z] = km(p[0], p[2]); return [mx(X), y[i], mz(Z)]; }), { boucle: false }), rails = new T.Group(), sur = p => { const [X, Z] = km(p[0], p[p.length - 1]); return W.proche(mx(X), mz(Z)).s; }, bout = (u, v) => ({ longueur: v - u, ecart: W.ecart, a: (s, o) => W.a(s + u, o) });
    const kA = sur(J.pont[0]), kB = sur(J.pont[1]), kM = sur(J.bouche), kD = sur([ARRET, ZV]); for (const [u, v, l] of [[0, kA, true], [kA, kB, false], [kB, kM + 1, true]]) rails.add(P.rails(bout(u, v), l ? { ballast: true, traverses: true, talus: 1 } : { ballast: false, traverses: true }).groupe); G.add(rails); rails.visible = false;
    { // là où la terre d'aujourd'hui est plus haute que le rail (devant le tunnel), une tranchée : la terre s'efface (ville.js), deux murets de basalte la tiennent
      const nu = ville.interne.solNu, p = [], ix = [], o = {}; for (const c of [-1, 1]) { let av = -1; for (let s = 6; s < kM + .6; s += 1.5) { W.a(s, o); const X = o.x + Math.cos(o.cap) * 1.92 * c, Z = o.z - Math.sin(o.cap) * 1.92 * c, h = nu(kx(X), kz(Z)) * 1000, [lx, lz] = loc(kx(X), kz(Z)); if (h < o.y + .08 || Math.abs(lx) < 46 && Math.abs(lz) < 18) { av = -1; continue; } const n = p.length / 3, e = .32 * c, C = Math.cos(o.cap) * e, S_ = -Math.sin(o.cap) * e; p.push(X, o.y - .75, Z, X, h + .16, Z, X + C, h + .16, Z + S_, X + C, h - .5, Z + S_); if (av >= 0) for (let k = 0; k < 3; k++) ix.push(av + k, av + k + 1, n + k, n + k, av + k + 1, n + k + 1); av = n; } }
      if (ix.length) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); const g2 = q.toNonIndexed(); g2.computeVertexNormals(); const m = new T.MeshStandardMaterial({ color: 0x55524f, roughness: .95, side: T.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 kP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nkP=position;'); s.fragmentShader = 'varying vec3 kP;float kh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec2 u=vec2((kP.x+kP.z)*1.7,kP.y*3.4);float r=floor(u.y);u.x+=.5*mod(r,2.)+.3*kh(vec2(r,3.));vec2 i=floor(u),f=fract(u);float j=smoothstep(.0,.07,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));diffuseColor.rgb*=mix(1.5,.72+.55*kh(i),mix(.6,j,1.-smoothstep(.1,.5,fwidth(u.y))));'); }; const w = new T.Mesh(g2, m); w.receiveShadow = true; rails.add(w); } }
    const tn = Cd.train({ voie: W, compo: IDS, monde: { sol: (x, z, o) => { o.y = 0; return o; } }, aide: 1, s: 40 }), vs = IDS.map(id => { const v = P.ajouter(id, { couleur: K.VEHICULES[id].couleur }); v.rail = true; return v; }), vap = P.vapeur({ n: petit ? 80 : 150 }); G.add(vap.points);
    L = { P, K, G, W, rails, tn, vs, vap, mx, mz, kx, kz, kA, kB, kM, kD, la: false, etat: 'loin', b: 0 }; offrirConduite(); railEn = (x, z) => { const [X, Z] = km(x, z); return W.a(W.proche(mx(X), mz(Z)).s, a).y; }; ranger();
    // le pont et la bouche du tunnel, ceux du labo, à leur place
    const po = new T.Group(); po.matrixAutoUpdate = false; po.matrix.copy(MAT); rails.add(po); L.ouvrages = Promise.all([import('./gare/voyage.js'), glb('voyage')]).then(async ([M, gl]) => { L.M = M; L.gl = gl; const r = await M.creerVille({ THREE: T, scene: po, GLTFLoader, renderer: ren, US: { onde: { value: -1 }, t: { value: 0 }, coupe: { value: 0 } }, V: { W: WL }, ouvrages: true, adresse: B, voyage: gl }); po.removeFromParent(); sc.add(po); L.po = po; po.visible = rails.visible; po.updateMatrixWorld(true);
      const no = new T.Mesh(new T.PlaneGeometry(4.6, 5), new T.MeshBasicMaterial({ color: 0x050607, side: T.DoubleSide })); no.position.set(r.bouche[0] + Math.sin(r.capBouche) * 1.2, r.yBouche + 2.1, r.bouche[2] + Math.cos(r.capBouche) * 1.2); no.rotation.y = r.capBouche; po.add(no); no.updateMatrixWorld(true); });
    L.ouvrages.catch(e => console.warn('pont du Ti train', e)); return L;
  }
  // conduire ce train : vehicules.js le prend ici ; il ne quitte pas sa voie, s'arrête devant les gens, et la bouche du tunnel mène au voyage
  const conduit = () => !!(PARC && PARC.J.c && L && PARC.J.c === L.tn);
  function offrirConduite() { const O = {}; ville.interne.gareTrain = { get vs() { return L.vs; }, get T() { return L.tn; }, la: () => g.voie && L.etat !== 'loin' && !g.passe, pret: () => !g.abord && !g.passe && (L.etat === 'la' || L.etat === 'conduit') && Math.abs(L.tn.vf) < .3, remettre: () => { g.aLaGare(); if (conduit()) L.tn.commande.frein = 0; },
    libre() { const t = L.tn, D = t.vf * t.vf / 1.55 + Math.abs(t.vf) * .8 + 8, m = t.poses[0], s = Math.sin(m.cap) * (t.etat.arriere ? -1 : 1), c = Math.cos(m.cap) * (t.etat.arriere ? -1 : 1), q = t.etat.arriere ? t.poses[t.poses.length - 1] : m; for (const p of PARC.O.liste) { if (p.vehicule || p === PARC.J.p) continue; const x = p.x - q.x, z = p.z - q.z, f = x * s + z * c; if (f < 0 || f > D + 4 || Math.abs(x * c - z * s) > 6) continue; const w = L.W.proche(p.x, p.z); if (w.d < 1.9) return false; } return true; } }; return O; }
  function garer(s) { const { tn, vs } = L; tn.commande.marche = 1; tn.etat.arriere = false; tn.aide = 1; tn.sens = 1; tn.s = s; tn.vf = 0; tn.pas(.005); tn.poserTrain(vs); }
  function ranger() { if (!L) return; garer(40); L.etat = 'loin'; L.la = false; L.vs.forEach(v => { v.y = -900; }); }
  function arriver() { garer(L.kD - 130); L.etat = 'arrive'; L.tn.vf = 11; siffler('sifflet', .42); }
  g.aLaGare = () => { ligne(); if (!L) return; garer(L.kD); L.etat = 'la'; L.la = true; L.tn.commande.gaz = 0; L.tn.commande.frein = 1; };

  // ---- le Saint-Denis d'autrefois : une scène à part, en mètres, chargée quand on reconstruit la gare
  let PS = null, PC, US, V2, tn2, vs2, W2, P2, vap2, plat, tj, tj1, faux, sRet, b2 = 0; const pont = new T.Group();
  function preparer() { if (g.p) return g.p; return g.p = (async () => {
    if (!ligne()) throw new Error('le train n\'est pas chargé'); await L.ouvrages; await Promise.all([window.KwFX_PLANTES_LOIN || script(B + 'kwelafe-fx-plantes-loin.js'), window.KwFX_PLATEAU || script(B + 'kwelafe-fx-plateau.js')]); const { Sky } = await import('three/addons/objects/Sky.js'), K = L.K, Cd = window.KwFX_CONDUITE;
    PS = new T.Scene(); PC = new T.PerspectiveCamera(62, 1, .12, 30000); US = { onde: { value: 1e4 }, t: { value: 0 }, coupe: { value: 0 } };
    W2 = Cd.voieFerree(V.map(p => [p[0], p[1] + .08, p[2]]), { boucle: false }); P2 = K.creer({ THREE: T, scene: PS, modeles: await K.charger({ THREE: T, GLTFLoader: PARC.Modele, base: 'donnees/vehicules/', ids: ['locomotive', 'voiture'] }), qualite: petit ? 0 : 1 });
    const pA = W2.proche(...J.pont[0]).s, pB = W2.proche(...J.pont[1]).s, bout = (u, v) => ({ longueur: v - u, ecart: W2.ecart, a: (s, o) => W2.a(s + u, o) }); for (const [u, v, l] of [[0, pA, true], [pA, pB, false], [pB, W2.longueur, true]]) P2.groupe.add(P2.rails(bout(u, v), { ballast: l, traverses: true }).groupe);
    vap2 = P2.vapeur({ n: petit ? 80 : 150 }); PS.add(vap2.points); sRet = W2.proche(-ARRET, ZV).s; tn2 = Cd.train({ voie: W2, compo: IDS, monde: { sol: (x, z, o) => { o.y = 0; return o; } }, aide: 1, s: 40 }); vs2 = IDS.map(id => { const v = P2.ajouter(id, { couleur: K.VEHICULES[id].couleur }); v.rail = true; return v; }); P2.regler({ nuit: 0, mouille: 0, poussiere: .2 });
    const r = await donnees(B + 'relief.png'), n = r.length / 2, h = new Int16Array(n); let p = 0; for (let i = 0; i < n; i++) { p = (p + (r[i] | r[n + i] << 8)) & 65535; h[i] = p << 16 >> 16; } const fiches = await (await fetch(B + 'arbres.json')).json(), tr = { P: P2, W: W2, tn: tn2, vs: vs2, sRetour: sRet };
    V2 = await L.M.creerVille({ THREE: T, scene: PS, GLTFLoader, renderer: ren, US, V: tr, qualite: petit ? 0 : 1, jour: false, adresse: B, voyage: L.gl, sol16: h.buffer, reduire: petit ? 2048 : 0, solsBase: 'sols/', arbresBase: B, fiches }); await L.M.creerHorizon({ THREE: T, scene: PS, US, adresse: B + 'montagne.json' });
    const N = i => modele.getObjectByName(i), G2 = window.KwFX_CHANTIER.creer({ THREE: T, scene: PS, maille: N('gare1905'), table: N('gare1905-table'), duree: DUREE, chute: 1.75, hauteur: 34 }); G2.aller(G2.fin + 9); pont.matrixAutoUpdate = false; pont.matrix.copy(INV); PS.add(pont);
    plat = window.KwFX_PLATEAU.creer({ THREE: T, renderer: ren, scene: PS, Sky, heure: 15.5, exposition: .34, sol: false, nuages: .35, rayon: 38, carte: petit ? 1024 : 2048, biaisNormal: .03, brume: [900, 16000], profil: petit ? 'bas' : undefined }); if (plat) { plat.regler({ soleil: { direction: soleil(15.5) } }); plat.pause(true); PS.environmentIntensity *= .45; PS.traverse(l => { if (l.isHemisphereLight) l.color.lerp(new T.Color(1, 1, 1), .55); }); PS.add(new T.HemisphereLight(0xffeedd, 0xa08a6c, 2.4)); /* à l'ombre, la terre et les murs renvoient aussi une lumière chaude */ } else { PS.background = new T.Color(0xa9c8dd); const s = new T.DirectionalLight(0xfff2dc, 3); s.position.set(-40, 70, 60); PS.add(new T.HemisphereLight(0xe4eef6, 0x6b7450, 1.6), s); }
    tj = L.M.creerTrajet({ THREE: T, ville: V2, train: tr, cam: PC, scene: PS, coup: trainCoup, boucle: trainBoucle, dire, fin: () => descendre() }); g.voyage = true; return g; })().catch(e => { g.erreur = String(e && e.stack || e); console.warn('voyage du Ti train', e); throw e; }); }
  g.preparer = preparer;

  // ---- à bord : dans la ville d'aujourd'hui d'abord ; la place assise et le regard sont ceux du labo
  g.offre = () => { if (!E || !g.pret || g.abord || g.passe) return null; const [x, z] = loc(E.x, E.z); if (Math.abs(x) > 75 || z > 70 || z < -45 || E.y * 1000 > 75) return null; if (g.va) return null; if (g.phase === 'jour') return 'construire'; if (z < -7 && L && L.etat === 'arrive') return 'arrive'; if (z < -7 && L && L.la && Math.abs(E.y * 1000 - Y0) < 3) return g.voyage ? 'monter' : g.erreur ? 'defaire' : 'attendre'; return 'defaire'; };
  function camPose() { const p = faux.position; cam.position.set(L.kx(p.x), p.y / 1000, L.kz(p.z)); cam.quaternion.copy(faux.quaternion); cam.up.set(0, 1, 0); const f = cam.aspect < 1 ? 74 : 62; if (Math.abs(cam.near - .00009) > 1e-6 || cam.fov !== f) { cam.near = .00009; cam.fov = f; cam.updateProjectionMatrix(); } }
  let auTunnel = () => {}; g.surTunnel = f => { auTunnel = f; };
  g.monterBord = enRoute => { ouvrirSon(); L.tn.commande.marche = 1; L.tn.etat.arriere = false; L.tn.aide = 1; faux = faux || new T.PerspectiveCamera(); g.abord = true; g.ici = 'jour'; const vk = { sB: L.kM, pA: L.kA, pB: L.kB, epoque: 0, epoque_() {} }; tj1 = L.M.creerTrajet({ THREE: T, ville: vk, train: { tn: L.tn, vs: L.vs, W: L.W, sRetour: 0 }, cam: faux, scene: { add() {} }, coup: trainCoup, boucle: trainBoucle, dire, fin() {} }); L.etat = 'bord'; L.la = false; tj1.monter(enRoute); if (enRoute) L.tn.vf = enRoute; };
  const actif = () => g.ici === 'jour' ? tj1 : tj;
  g.texte = () => actif() ? actif().texte() : ''; g.etape = () => g.abord ? actif().etat : 'dehors'; g.changer = () => actif().changer(); g.regarder = (a, b) => actif().tourner(a, b);
  g.sauter = () => actif().sauter(); g.placeTexte = () => actif().place();
  const voile = () => { let e = document.getElementById('noirTunnel'); if (!e) { e = document.createElement('div'); e.id = 'noirTunnel'; e.style.cssText = 'position:fixed;inset:0;background:#050607;opacity:0;pointer-events:none;z-index:1'; document.getElementById('hud').before(e); } return e; };
  g.fondu = f => { const e = voile(); e.style.transition = 'opacity .35s'; e.style.opacity = 1; setTimeout(() => { f(); setTimeout(() => { e.style.opacity = 0; }, 180); }, g.vite ? 0 : 380); };
  function entrerPasse() { // on franchit la bouche : la scène change dans le noir
    g.passe = true; g.ici = 'passe'; if (plat) plat.pause(false); V2.epoque_(0); tn2.sens = 1; tn2.s = V2.sB + (L.tn.s - L.kM); tn2.vf = L.tn.vf; tn2.pas(.005); tn2.poserTrain(vs2); pont.add(HM.mesh); tj.entrer(tj1.regard()); ranger(); g.aLaGare(); PC.near = .12; taillePC(); }
  function taillePC() { PC.aspect = cam.aspect; PC.fov = g.abord ? cam.aspect < 1 ? 74 : 62 : cam.fov; PC.updateProjectionMatrix(); }
  // descendre : aujourd'hui, on revient au quai ; autrefois, on descend au quai de la gare de 1905
  g.descendre = () => { if (g.ici === 'jour') g.fondu(() => { tj1.descendre(); g.abord = false; g.aLaGare(); fini(poseQuai(-6)); }); else tj.descendre(); };
  function descendre() { const f = () => { g.abord = false; if (tn2.s - sRet > 2 || tj.etat !== 'arrive') { if (!V2.epoque) V2.epoque_(1); tn2.sens = -1; tn2.s = sRet; tn2.vf = 0; tn2.pas(.005); tn2.poserTrain(vs2); } PC.near = .3; taillePC(); fini(poseQuai(clamp(vs2[2].x, -30, 30))); }; if (tn2.s - sRet > 2) g.fondu(f); else f(); }
  const poseQuai = x => { const [X, Z] = km(x, -10.6), [a, b] = km(x - 1, -10.9); return { x: X, z: Z, y: (Y0 + QUAI) / 1000, cap: Math.atan2(a - X, b - Z) }; };
  g.poseQuai = poseQuai; g.arrivee = () => { const [x, z] = km(-9, 27), [a, b] = km(0, 0); return { x, z, cap: Math.atan2(a - x, b - z) }; };
  g.revenir = f => g.fondu(() => { g.passe = false; g.ici = 'jour'; if (plat) plat.pause(true); sc.add(HM.mesh); trainBoucle(null); cam.fov = 0; f(); });

  // ---- marcher dans le Saint-Denis d'autrefois
  g.solPasse = (X, Z) => { const [x, z] = loc(X, Z); let y = V2.haut(1, x, z) + Y0; y = Math.max(y, plancher(x, z)); const d = pres(x, z, 2.6); if (d !== null) y = Math.max(y, W2.a(W2.proche(x, z).s, TMP).y + Y0 - .2 - Math.max(0, d - 1.18) * .627); return Math.max(0, y / 1000); }; const TMP = {};
  g.butePasse = (X, Z) => { const [x, z] = loc(X, Z); return !V2.dedans(x, z, 12) || V2.gene(x, z) || Math.abs(x) < 70 && z < 12 && z > -25 && murs(x, z) || train(x, z, tn2, vs2) || V2.haut(1, x, z) < -8.2 && pres(x, z, 2.2) === null; };
  g.oeilPasse = (X, Z) => { const [x, z] = loc(X, Z); return V2.gene(x, z, .5) || murs(x, z, .5) || train(x, z, tn2, vs2, .5); };

  // ---- les sons du labo Véhicules, déjà dans le jeu
  let ac = null; const TP = {}, ouvrirSon = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } if (ac.state === 'suspended') ac.resume(); if (ST) ST.ouvrir(); }, tampon = n => TP[n] || (TP[n] = fetch('sons/vehicules/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null));
  async function coup(n, vol, vit, coupe) { if (!ac || !sonOui()) return; const b = await tampon(n); if (!b) return; const q = ac.createBufferSource(), v = ac.createGain(), f = ac.createBiquadFilter(); q.buffer = b; q.playbackRate.value = vit || 1; v.gain.value = vol; f.type = 'lowpass'; f.frequency.value = coupe || 18000; q.connect(f); f.connect(v); v.connect(ac.destination); q.start(); }
  // le train a son propre moteur de sons, celui du labo (gare/sons-train.js) : bouffées, joints de rail, freins, pont, tunnel
  let ST = null; const stP = import('./gare/sons-train.js').then(M => { ST = M.creerSonsTrain({ adresse: B + 'train.mp3', actif: () => sonOui() }); if (ac) ST.ouvrir(); g.sons = ST; if (ville) ville.interne.sonsTrain = ST; }).catch(e => console.warn('sons du Ti train', e)), trainCoup = (...a) => ST && ST.coup(...a), trainBoucle = o => { if (ST) o ? ST.maj(o.dt, o) : ST.silence(); }, DV = new T.Vector3();
  const siffler = (n, vol) => trainCoup(n, vol * Math.min(1, 60 / Math.max(60, loin())), 1, Math.max(1800, 9000 * Math.exp(-loin() / 500)));
  // entendu de dehors : la distance à la locomotive et à la voiture la plus proche, et de quel côté
  function dehors(dt, tn, vs, kx, kz) { if (!ST) return; const u = kx ? 1000 : 1, c = kx ? cam.position : PC.position, q = kx ? cam.quaternion : PC.quaternion, X = v => (kx ? kx(v.x) : v.x) * u - c.x * u, Z = v => (kx ? kz(v.z) : v.z) * u - c.z * u; let m = 1e9; for (const v of vs) m = Math.min(m, Math.hypot(X(v), Z(v))); const x = X(vs[0]), z = Z(vs[0]), l = Math.hypot(x, z) || 1; if (l > 1200) return; DV.set(1, 0, 0).applyQuaternion(q); ST.maj(dt, { tn, dist: l, voiture: m, cote: (DV.x * x + DV.z * z) / l }); }
  g.silence = () => trainBoucle(null);
  let dire = () => {}; g.surDire = f => { dire = f; };
  let posAv = 0, tP = 0; const loin = () => Math.hypot(E.x - g.x, E.z - g.z) * 1000; const loinVoie = () => { const [x, z] = loc(E.x, E.z); let m = 1e12; for (let i = 0; i < V.length; i += 4) { const a = V[i][0] - x, b = V[i][2] - z, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };

  // ---- à chaque image
  g.maj = dt => {
    if (!g.pret) return; if (g.passe) return majPasse(dt);
    if (g.va) { const n = g.T + g.va * dt; if (n >= g.fin || n <= 0) { const m = g.va; g.va = 0; poser(n); if (m < 0) couloir(false); else if (L) arriver(); dire(); } else { poser(n); tP += dt; const k = G05.posees(Math.max(0, g.T - (ENVOL - RECOUV))); if (k !== posAv && tP > .075 && loin() < 400) { const f = Math.min(1, Math.abs(k - posAv) / 220); coup('choc', (.05 + .13 * f) * Math.min(1, 60 / loin()), .5 + .55 * ((k * .618) % 1), 900 + 900 * ((k * .377) % 1)); tP = 0; posAv = k; } } }
    // le petit train du bord de mer, celui que l'on conduit, s'entend avec le même moteur
    if (!g.voie && PARC && PARC.L && PARC.L.R.nom === 'locomotive' && ST && ST.pret) dehors(dt, PARC.L.R.T, PARC.L.R.vs, PARC.kx, PARC.kz);
    if (!L) return; const pr = g.abord || loinVoie() < 1500; L.G.visible = pr; if (L.po) L.po.visible = L.rails.visible; const { tn, vs } = L;
    if (conduit()) { L.etat = 'conduit'; L.la = false; const v = tn.vf; if (tn.s > L.kM - 7) { if (g.voyage && v > .2) { auTunnel(Math.max(5, v)); return; } if (!g.voyage) { tn.s = L.kM - 7; tn.vf = 0; if (!g.ditT) { g.ditT = 1; info('Le tunnel se prépare, encore un instant.'); } } } }
    else if (L.etat === 'conduit' && !g.abord) { const m = tn.poses[0]; if (Math.abs(tn.s - L.kD) < 14) { L.etat = 'la'; L.la = true; dire(); } else if (Math.hypot(L.kx(m.x) - E.x, L.kz(m.z) - E.z) > .35) g.aLaGare(); } // laissé en route, il rentre à la gare dès qu'on est loin
    if (g.abord) { tj1.maj(dt); camPose(); const v = vs[2]; E.x = L.kx(v.x); E.z = L.kz(v.z); E.y = v.y / 1000; E.cap = v.cap; const s = L.W.proche(faux.position.x, faux.position.z).s, r = L.kM - s; const e = voile(); if (r < 16) { e.style.transition = 'none'; e.style.opacity = clamp((16 - r) / 12, 0, 1); } if (r < 1.5) { if (g.voyage) { entrerPasse(); setTimeout(() => { e.style.transition = 'opacity .8s'; e.style.opacity = 0; }, g.vite ? 0 : 120); } } }
    else if (L.etat === 'arrive') { const d = L.kD - tn.s, v = Math.min(11, Math.sqrt(Math.max(0, 1.6 * d))); if (d < .03 || v < .05) { tn.vf = 0; L.etat = 'la'; L.la = true; tn.commande.gaz = 0; tn.commande.frein = 1; dire(); } else { tn.vf = v; tn.commande.gaz = d > 70 ? .55 : .16; tn.commande.frein = 0; } tn.pas(dt); tn.poserTrain(vs); }
    const vu = L.etat !== 'loin'; if (vu && pr && !g.abord) dehors(dt, tn, vs, x => L.kx(x), z => L.kz(z)); L.vap.points.visible = vu; if (vu && pr) { L.vap.machine(vs[0], tn, dt); L.vap.maj(dt); }
  };
  const PT = new T.Vector3();
  function majPasse(dt) { US.t.value += dt; if (g.abord) { tj.maj(dt); const v = vs2[2], [X, Z] = km(v.x, v.z); E.x = X; E.z = Z; E.y = (v.y + Y0) / 1000; }
    else { PC.position.copy(cam.position).applyMatrix4(INV); PC.quaternion.copy(QK).multiply(cam.quaternion); if (PC.fov !== cam.fov || PC.aspect !== cam.aspect) taillePC(); PC.updateMatrixWorld(); dehors(dt, tn2, vs2, null); }
    if (PC.aspect !== cam.aspect) taillePC(); vap2.machine(vs2[0], tn2, dt); vap2.maj(dt); P2.maj(dt, PC); V2.maj(dt, W2.proche(PC.position.x, PC.position.z).s, PC, soleil(15.5)); if (plat) { if (g.abord) PT.set(0, 0, -14).applyQuaternion(PC.quaternion).add(PC.position); else { const [x, z] = loc(E.x, E.z); PT.set(x, E.y * 1000 - Y0, z); } plat.cadrer([PT.x, PT.y, PT.z], g.abord ? 40 : 26); plat.maj(dt); } }
  // sous la roche : on baisse le soleil, le ciel et leur reflet, il ne reste que la lampe de la voiture
  g.rendre = () => { if (!g.passe) return false; ren.shadowMap.needsUpdate = true; const k = g.abord ? tj.sombre : 0; if (k < .002) { ren.render(PS, PC); return true; } const M = [], q = 1 - .965 * k, e = PS.environmentIntensity; PS.traverse(o => { if (o.isLight && o !== tj.lampe) { M.push([o, o.intensity]); o.intensity *= q; } }); PS.environmentIntensity = e * q; ren.render(PS, PC); M.forEach(([o, i]) => { o.intensity = i; }); PS.environmentIntensity = e; return true; };
  g.essai = { get L() { return L; }, get V2() { return V2; }, get tn2() { return tn2; }, get tj() { return actif(); }, get PS() { return PS; }, get PC() { return PC; }, ligne, couloir, preparer, get plat() { return plat; } };
  return g;
}
