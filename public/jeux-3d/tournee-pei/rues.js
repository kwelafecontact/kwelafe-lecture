/* Les rues des villes : façades, clôtures et objets de trottoir, posés des deux côtés de la route.
   Les façades viennent du labo « Monuments péi » (jeux/monuments-labo/rues.js), modelées d'après de vraies vues de rue de chaque ville.
   Leur ordre dans la rue est imaginé. Le placement est du calcul : deux bâtiments ne se touchent pas, rien ne déborde sur la chaussée. */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* largeur du trottoir (m depuis le milieu de la route), clôtures, objets du trottoir [objet, un tous les n mètres, début, côté], places [objet, combien], poteaux de bois */
export const VILLES = {
  saintpierre: { l: 5.9, clot: ['grille', 'basalte'], long: [['potelet', 3, 8, 1], ['bac', 31, 22, -1], ['banc', 47, 30, 1], ['poubelles', 58, 12, -1], ['chevalet', 64, 40, 1]], places: [['letchis', 1], ['parasol', 3]] },
  saintleu: { l: 5.2, clot: ['balustres', 'haie'], long: [['banc', 38, 18, -1], ['bac', 44, 30, 1], ['poubelles', 60, 10, 1], ['chevalet', 70, 44, -1]], places: [['parasol', 3], ['letchis', 1], ['pirogue', 1]], bois: 1 },
  cilaos: { l: 5.6, clot: ['basalte', 'palis'], long: [['borne', 4, 6, 1], ['bac', 27, 14, -1], ['banc', 52, 33, 1], ['poubelles', 66, 20, -1]], places: [['parasol', 2], ['vannerie', 1]], bois: 1 },
  sainterose: { l: 5, clot: ['basalte', 'haie'], long: [['banc', 55, 25, 1], ['poubelles', 50, 12, -1]], places: [['letchis', 1], ['vannerie', 1]], bois: 1 },
  sainteanne: { l: 5.2, clot: ['grille', 'palis'], long: [['bac', 36, 16, 1], ['poubelles', 54, 26, -1], ['banc', 60, 38, 1]], places: [['letchis', 1], ['parasol', 1]], bois: 1 },
  bourgrose: { l: 5, clot: ['basalte', 'balustres'], long: [['banc', 46, 20, 1], ['bac', 40, 33, -1], ['poubelles', 62, 10, 1]], places: [['pirogue', 1], ['letchis', 1]], bois: 1 },
  saintbenoit: { l: 5.4, clot: ['grille', 'haie'], long: [['barriere', 6, 24, -1], ['bac', 34, 14, 1], ['poubelles', 57, 30, 1], ['banc', 64, 44, 1]], places: [['letchis', 2], ['parasol', 1]], bois: 1 },
  plaine: { l: 5.2, clot: ['balustres', 'haie'], long: [['bac', 33, 18, 1], ['banc', 48, 30, -1], ['poubelles', 70, 12, 1]], places: [['parasol', 2], ['vannerie', 1]], bois: 1 },
  hellbourg: { l: 4.5, nu: 1, clot: ['basalte', 'palis'], long: [['bac', 40, 20, 1]], places: [['fontaine', 1], ['vannerie', 1], ['parasol', 3]] },
  saintpaul: { l: 5.6, clot: ['grille', 'balustres'], long: [['potelet', 3, 9, -1], ['bac', 37, 20, 1], ['banc', 44, 32, 1], ['poubelles', 61, 14, 1]], places: [['letchis', 2], ['vannerie', 1], ['parasol', 2]] },
  saintemarie: { l: 5.2, clot: ['grille', 'haie'], long: [['barriere', 6, 30, 1], ['bac', 39, 16, -1], ['poubelles', 59, 28, -1]], places: [['pirogue', 1], ['parasol', 2]], bois: 1 },
  saintesuzanne: { l: 5.2, clot: ['balustres', 'basalte'], long: [['banc', 42, 22, -1], ['bac', 45, 34, 1], ['poubelles', 63, 10, 1]], places: [['letchis', 1], ['parasol', 1]], bois: 1 },
  saintandre: { l: 5.6, clot: ['grille', 'palis'], long: [['barriere', 6, 20, 1], ['bac', 35, 15, -1], ['chevalet', 53, 40, -1], ['poubelles', 60, 27, -1]], places: [['letchis', 2], ['parasol', 1]], bois: 1 },
  denis: { l: 5.9, clot: ['grille', 'balustres'], long: [['potelet', 3, 34, 1], ['bac', 33, 44, -1], ['banc', 49, 52, 1], ['chevalet', 71, 60, -1], ['poubelles', 83, 40, -1]], places: [['parasol', 4]] }
};
const PLACE = { letchis: [2, -1.6, 1.4], vannerie: [1.4, -.9, .9], parasol: [1.9, -1.9, 1.9], fontaine: [2.3, -2.3, 2.3], pirogue: [3.4, -1.2, 1.2] };

/* deux rectangles posés au sol se touchent-ils ? {x, z, cap, u0, u1, v0, v1} : u le long de la façade, v vers la route */
const coins = (b, m) => { const a = Math.cos(b.cap), e = Math.sin(b.cap); return [[b.u0 - m, b.v0 - m], [b.u1 + m, b.v0 - m], [b.u1 + m, b.v1 + m], [b.u0 - m, b.v1 + m]].map(([u, v]) => [b.x + u * a + v * e, b.z - u * e + v * a]); };
export function touche(A, B, m = 0) {
  const P = coins(A, m), Q = coins(B, 0);
  for (const cap of [A.cap, B.cap]) for (const [ax, az] of [[Math.cos(cap), -Math.sin(cap)], [Math.sin(cap), Math.cos(cap)]]) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { const k = p[0] * ax + p[1] * az; a = Math.min(a, k); b = Math.max(b, k); } for (const p of Q) { const k = p[0] * ax + p[1] * az; c = Math.min(c, k); d = Math.max(d, k); } if (b < c || d < a) return false; }
  return true;
}

/* le placement. o : { TR, N, PASR, zoneId, pres, enMer, evite (rectangles déjà pris), gene(x, z) } */
export function placer(o) {
  const { TR, N, PASR, pres } = o, F = window.KwRues, bat = [], clot = [], objets = {}, places = [], fils = [];
  const pt = (b, u, v) => [b.x + u * Math.cos(b.cap) + v * Math.sin(b.cap), b.z - u * Math.sin(b.cap) + v * Math.cos(b.cap)], loin = (x, z) => { const p = pres(x, z); return p ? Math.abs(p.d) : 9; };
  const pose = (i, c, d) => { const q = TR[i], x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; return { x, z, y: q.y, cap: Math.atan2(q.x - x, q.z - z) }; };
  const poserObjet = (nom, p, t) => (objets[nom] || (objets[nom] = [])).push([p.x, p.y + t, p.z, p.cap]);
  for (const zid in VILLES) {
    const V = VILLES[zid], z = o.zoneId(zid), i0 = Math.ceil(z.debut * N), i1 = Math.floor(z.fin * N), lg = (i1 - i0) * PASR, haut = V.nu ? .02 : .14, pris = o.evite.filter(b => Math.hypot(b.x - TR[(i0 + i1) >> 1].x, b.z - TR[(i0 + i1) >> 1].z) < lg / 2 + 90).map(b => Object.assign({}, b, { v1: b.v1 + (b.front == null ? 0 : Math.max(0, b.front - V.l)) }));
    const libre = (b, m) => !pris.some(p => touche(b, p, m)) && coins(b, 1).every(([x, z2]) => !o.enMer(x, z2, 4) && !o.gene(x, z2));
    const L = F.de(zid), compte = new Map(L.map(f => [f, 0])), ou = [], cur = { 1: 20, '-1': 20 }, tours = lg > 480 || L.length < 4 ? 3 : 2, ecart = L.length < 4 ? 85 : 120; let essai = 0;
    /* les façades : on avance des deux côtés à la fois ; la moins montrée d'abord, jamais deux fois la même à moins de 120 m */
    while (Math.min(cur[1], cur[-1]) < lg - 20 && essai++ < 4000) {
      const c = cur[1] <= cur[-1] ? 1 : -1, m = cur[c]; let ok = null;
      for (const f of L.slice().sort((a, b) => compte.get(a) - compte.get(b) || L.indexOf(a) - L.indexOf(b))) {
        const l = f.x1 - f.x0, k = m + l / 2, i = i0 + Math.round(k / PASR); if (k + l / 2 > lg - 16 || compte.get(f) >= tours || ou.some(q => q.f === f && Math.abs(q.m - k) < ecart)) continue; if (TR[i].p < .9 && zid !== 'denis') continue;
        let d = V.l + .06, b = null; for (let t = 0; t < 14; t++) { b = Object.assign(pose(i, c, d), { u0: f.x0, u1: f.x1, v0: -f.fond, v1: .05 }); let e = 0; for (let n = 0; n <= 8; n++) { const u = f.x0 + l * n / 8, A = pt(b, u, 0), B = pt(b, u, f.avant); e = Math.max(e, V.l + .05 - loin(...A), (f.avant > 1.3 ? 4.5 : 3.9) - loin(...B)); } if (e <= 0) break; d += Math.max(.1, e); if (d > 13) { b = null; break; } }
        if (!b || !libre(b, .35)) continue; ok = { f, b, k, l }; break;
      }
      if (ok) { pris.push(ok.b); compte.set(ok.f, compte.get(ok.f) + 1); ou.push({ f: ok.f, m: ok.k }); bat.push(Object.assign(ok.b, { f: ok.f, y: ok.b.y + haut, zone: zid })); const n = ou.length; cur[c] = m + ok.l + (n % 4 === 3 ? 7 + (n * .618 % 1) * 6 : .8 + (n * .618 % 1) * 1.6); } else cur[c] = m + 1.5;
    }
    /* les étals, les parasols, la fontaine : dans les trous, sur le bord du trottoir */
    V.places.forEach(([nom, nb], e) => { const [w, v0, v1] = PLACE[nom]; for (let n = 0, t = 0; t < 90 && n < nb; t++) { const m = 22 + ((t * .618034 + e * .29 + .13) % 1) * (lg - 44), c = t % 2 ? 1 : -1, b = Object.assign(pose(i0 + Math.round(m / PASR), c, V.l + .35 + v1), { u0: -w, u1: w, v0, v1 }); if (!libre(b, .7)) continue; pris.push(b); places.push(Object.assign(b, { nom, y: b.y + haut })); poserObjet('objet-' + nom, b, V.nu ? .02 : .1); n++; } });
    /* les clôtures, par morceaux de 6 m ; elles changent d'un jardin à l'autre */
    for (const c of [1, -1]) { let suite = 0, jardin = c > 0 ? 0 : 1; for (let m = 18; m < lg - 18;) { const b = Object.assign(pose(i0 + Math.round((m + 3) / PASR), c, V.l + .12), { u0: -3, u1: 3, v0: -1.5, v1: .05 }); if (libre(b, .05) && coins(b, 0).every(([x, z2]) => loin(x, z2) > V.l - .1)) { const nom = 'cloture-' + V.clot[jardin % V.clot.length]; poserObjet(nom, b, haut - .06); clot.push(b); m += 6; if (++suite >= 4) { suite = 0; jardin++; } } else { m += 1; if (suite) { suite = 0; jardin++; } } } }
    /* le long du trottoir, au ras de la chaussée : à trois mètres et demi du milieu de la route */
    if (!V.nu) for (const [nom, pas, de, c] of V.long) for (let m = de; m < lg - 24; m += pas) { const i = i0 + Math.round(m / PASR), b = pose(i, c, nom === 'potelet' || nom === 'borne' ? 3.36 : nom === 'barriere' ? 3.3 : 3.62); if (nom === 'barriere' && Math.floor(m / 24) % 3) continue; if ((nom === 'potelet' || nom === 'borne') && Math.floor(m / 21) % 3 === 2) continue; if (o.occupe(b.x, b.z, nom)) continue; b.cap += nom === 'banc' ? Math.PI : 0; poserObjet('objet-' + nom, b, .15); }
    if (V.bois) { let av = null; for (let m = 33; m < lg - 20; m += 26) { const i = i0 + Math.round(m / PASR), b = pose(i, -1, 3.5); poserObjet('objet-poteau', Object.assign({}, b, { cap: b.cap }), .1); if (av) fils.push([av, b]); av = b; } }
  }
  return { bat, clot, objets, places, fils };
}

/* le dessin : la version de loin de toutes les façades tient dans un seul fichier ; le détail d'une ville se charge quand on en approche */
export async function dessiner({ THREE, scene, cam, charger, mat: mat0, P, qualite, batis, base = './voisins/monuments-labo/' }) {
  const mat = mat0.clone(); mat.onBeforeCompile = mat0.onBeforeCompile; mat.side = THREE.DoubleSide; mat.shadowSide = THREE.BackSide; /* les toiles et les feuilles se voient des deux côtés */
  const nue = o => { const A = []; o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrixWorld); const n = q.attributes.position.count, k = new Float32Array(n * 3), c = m.material.color, cs = q.attributes.color; for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); for (let i = 0; i < n; i++) { const f = cs ? cs.getX(i) * 1.5 : 1; k[i * 3] = c.r * f; k[i * 3 + 1] = c.g * f; k[i * 3 + 2] = c.b * f; } q.setAttribute('color', new THREE.BufferAttribute(k, 3)); if (window.KwFX_VITRAUX) window.KwFX_VITRAUX.marquer(q, m.material, { id: m.name }, THREE.BufferAttribute); A.push(q); }); const G = mergeGeometries(A); G.computeBoundingSphere(); return G; };
  const lire = async u => { const g = (await charger(base + u)).scene, M = new Map(); g.updateMatrixWorld(true); for (const o of [...g.children]) M.set(o.name, o); return M; };
  const F = window.KwRues, loins = await lire(F.loin), GL = new Map(), lots = new Map(), Y = new THREE.Vector3(0, 1, 0);
  for (const b of P.bat) { const id = b.f.id; if (!GL.has(id)) GL.set(id, nue(loins.get(id + '-loin'))); const m = new THREE.Mesh(GL.get(id), mat); m.position.set(b.x, b.y, b.z); m.rotation.y = b.cap; m.castShadow = m.receiveShadow = true; m.name = id; m.kwR = 330; scene.add(m); batis.push(m); b.m = m; }
  /* objets et clôtures : en série, par petits groupes voisins ; leur version simple sur les appareils modestes */
  const OB = await lire('modeles/rues/objets' + (qualite ? '' : '-loin') + '.glb'), M4 = new THREE.Matrix4(), un = new THREE.Vector3(1, 1, 1);
  for (const nom in P.objets) { const o = OB.get(nom + (qualite ? '' : '-loin')); if (!o) { console.warn('objet de rue', nom); continue; } const G = nue(o), L = P.objets[nom], lot = /cloture/.test(nom) ? 6 : 8, r = /poteau|cloture/.test(nom) ? 230 : 110;
    for (let a = 0; a < L.length;) { const T = [L[a++]]; while (a < L.length && T.length < lot && Math.hypot(L[a][0] - T[0][0], L[a][2] - T[0][2]) < 70) T.push(L[a++]); const im = new THREE.InstancedMesh(G, mat, T.length); T.forEach(([x, y, z, cap], k) => im.setMatrixAt(k, M4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, cap), un))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.kwC = im.boundingSphere.center.clone(); im.kwR = r + im.boundingSphere.radius; im.name = nom; im.kwHaut = /poteau/.test(nom); scene.add(im); batis.push(im); } }
  /* les fils entre les poteaux */
  if (P.fils.length) { const S = []; for (const [a, b] of P.fils) for (const e of [-.65, -.25, .25, .65]) { const A = [a.x + Math.cos(a.cap) * 0 + Math.sin(a.cap) * e, a.y + 7.25, a.z + Math.cos(a.cap) * e], B = [b.x + Math.sin(b.cap) * e, b.y + 7.25, b.z + Math.cos(b.cap) * e], l = Math.hypot(A[0] - B[0], A[2] - B[2]); for (let k = 0; k < 8; k++) for (const t of [k / 8, (k + 1) / 8]) S.push(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - l * .028 * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x23262a })); m.frustumCulled = false; m.userData.sol = true; scene.add(m); }
  let enCours = false; const PRES = qualite > 1 ? 95 : 70;
  /* le détail : chargé à 170 m, montré de près, rendu quand la ville est loin */
  function maj() {
    if (!qualite) return; const d = new Map(); for (const b of P.bat) { b.d = Math.hypot(b.x - cam.position.x, b.z - cam.position.z); d.set(b.f.lot, Math.min(d.get(b.f.lot) ?? 1e9, b.d)); }
    for (const [v, e] of d) { const l = lots.get(v); if (!l && e < 170 && !enCours) { enCours = true; const R = P.bat.find(b => b.f.lot === v).f; lire(F.lot(R)).then(M => lots.set(v, { M, G: new Map() }), er => { lots.set(v, { M: new Map(), G: new Map() }); console.warn('rue', v, er.message); }).then(() => { enCours = false; }); } else if (l && e > 520) { for (const b of P.bat) if (b.f.lot === v) b.m.geometry = GL.get(b.f.id); for (const g of l.G.values()) g.dispose(); lots.delete(v); } }
    let fait = false; for (const b of P.bat) { const l = lots.get(b.f.lot); if (!l) continue; let g = l.G.get(b.f.id); if (!g && b.d < PRES + 35 && !fait && l.M.has(b.f.id)) { g = nue(l.M.get(b.f.id)); l.G.set(b.f.id, g); fait = true; } b.m.geometry = g && b.d < PRES + (b.m.geometry === g ? 8 : 0) ? g : GL.get(b.f.id); }
  }
  return { maj, etat: () => ({ facades: P.bat.length, lots: [...lots.keys()], pres: P.bat.filter(b => b.m.geometry !== GL.get(b.f.id)).length }) };
}

/* quelques passants sur les trottoirs des villes, près de la camionnette ; ils marchent, s'arrêtent, repartent, et ne descendent jamais sur la chaussée */
export function creerPassants({ gens, TR, N, PASR, zone, avant, apres, nb }) {
  const L = [], M = ['femme', 'homme', 'tantine', 'granmoun', 'femme', 'homme', 'tantine', 'homme'];
  function naitre(i, d) { const n = L.length, h = k => ((n + 1) * k) % 1, p = gens.personne({ x: 0, z: 0, modele: M[n % M.length], graine: n * 5 + 2 }); if (!p) return; const c = n % 2 ? 1 : -1; L.push({ p, f: 0, c, s: h(.618) > .45 ? 1 : -1, v: .85 + h(.7549) * .45, t: h(.5698) * 9, n }); replacer(L[n], i, d); }
  function replacer(u, i, d) { u.f = d > 0 ? apres(i, Math.round(d / PASR)) : avant(i, Math.round(-d / PASR)); const q = TR[u.f], l = zone(u.f); u.vu = !!l; if (!l) { u.p.visible = false; return; } u.p.visible = true; u.p.x = q.x + q.tz * 4.25 * u.c; u.p.z = q.z - q.tx * 4.25 * u.c; u.p.y = 0; u.p.cap = Math.atan2(q.tx * u.s, q.tz * u.s); u.p.v = 0; }
  return { maj(i, dt, x, z) {
    if (L.length < nb && (zone(i) || zone(apres(i, 160)))) naitre(i, 14 + L.length * 15);
    for (const u of L) {
      const q = TR[u.f], tx = q.x - x, tz = q.z - z, d = Math.hypot(u.p.x - x, u.p.z - z), a = TR[i], derriere = tx * a.tx + tz * a.tz < 0;
      if (!u.vu || (derriere && d > 32) || d > 150) { u.essai = (u.essai || 0) - dt; if (u.essai <= 0) { u.essai = .8 + (u.n % 5) * .3; replacer(u, i, 72 + ((u.n * .618 + (u.k = (u.k || 0) + 1) * .381966) % 1) * 55); } continue; }
      u.t += dt; const pause = Math.sin(u.t * .21 + u.n * 1.7) > .82, but = TR[u.s > 0 ? apres(u.f, 6) : avant(u.f, 6)], bx = but.x + but.tz * 4.25 * u.c, bz = but.z - but.tx * 4.25 * u.c, n = Math.hypot(bx - u.p.x, bz - u.p.z) || 1;
      gens.marcher(u.p, (bx - u.p.x) / n, (bz - u.p.z) / n, pause ? 0 : u.v, dt); u.p.regarde = pause ? 1 : 0;
      /* le point de la route à sa hauteur */
      for (let k = 0; k < 4; k++) { const j = u.s > 0 ? apres(u.f, 1) : avant(u.f, 1), w = TR[j], v = TR[u.f]; if ((w.x - u.p.x) ** 2 + (w.z - u.p.z) ** 2 < (v.x - u.p.x) ** 2 + (v.z - u.p.z) ** 2) u.f = j; else break; }
      if (!zone(u.f)) u.vu = false, u.p.visible = false;
    }
  }, liste: L };
}

/* un poteau ou un réverbère ne passe pas devant l'œil : celui qui est à moins de sept mètres de la caméra s'efface le temps de passer */
export function creerEcran(THREE) {
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  return (batis, cam) => { for (const im of batis) { if (!im.kwHaut || !im.visible) continue; const A = im.kwBase || (im.kwBase = im.instanceMatrix.array.slice()); for (let k = 0; k < im.count; k++) { const pres = Math.hypot(A[k * 16 + 12] - cam.position.x, A[k * 16 + 14] - cam.position.z) < 7, cache = im.instanceMatrix.array[k * 16 + 5] === 0; if (pres !== cache) { im.setMatrixAt(k, pres ? Z : M.fromArray(A, k * 16)); im.instanceMatrix.needsUpdate = true; } } } };
}
