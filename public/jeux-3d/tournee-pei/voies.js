/* Les voies de la tournée : routes rapides à deux chaussées, passages piétons, ralentisseurs, panneaux et vendeurs de bord de route.
   Le calcul (où, quelle hauteur, quelle vitesse) est séparé du dessin. Modèles : labo « Monuments péi » (modeles/vendeurs/), outils/monuments-villes/vendeurs.py. */
const borne = (x, a, b) => x < a ? a : x > b ? b : x, lisse = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;

/* ---------------- la route rapide ----------------
   La chaussée du jeu (6,4 m) devient celle de droite, à deux voies ; la seconde est à gauche, derrière un terre-plein planté.
   Écarts au milieu de notre chaussée, en mètres, positifs à gauche. r (0 à 1) : la route s'élargit peu à peu. */
export const RAPIDE = { v: 110 / 3.6 + .2, face: 12.4, droite: -5.55, gauche: 17.2, separateurs: [4.15, 6.6], arbres: 5.35 };
export const ecartR = (d, r) => Math.sign(d) * (3.1 + (Math.abs(d) - 3.1) * r);
/* la part de route rapide en un point : zone.rapide = [marge au début, marge à la fin] */
export function partRapide(z, s, LONG) { if (!z || !z.rapide) return 0; const a = z.debut * LONG + z.rapide[0], b = Math.min(1, z.fin) * LONG - z.rapide[1]; return lisse(a, a + 70, s) * (1 - lisse(b - 70, b, s)); }
/* le terrain qu'elle occupe, par carrés de 3 m */
export function emprise(TR) {
  const S = new Set(), C = 3; for (let i = 0; i < TR.length; i += 3) { const q = TR[i]; if (!(q.r > .02)) continue; for (let d = -7.5; d <= 19.5; d += 1.4) { const e = Math.abs(d) > 3.1 ? ecartR(d, q.r) : d; S.add(Math.floor((q.x + q.tz * e) / C) + ',' + Math.floor((q.z - q.tx * e) / C)); } }
  return (x, z, m = 0) => S.has(Math.floor(x / C) + ',' + Math.floor(z / C)) || (m > 0 && [[m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => S.has(Math.floor((x + a) / C) + ',' + Math.floor((z + b) / C))));
}
/* la vitesse que la route permet : la voie, les virages et les ralentisseurs qui viennent, avec la distance pour freiner */
export function allure({ TR, i, plus, PASR, choix, ral, normale = 9.5, virage = 2.3 }) {
  let v = 99; for (let m = 0; m <= 270; m += 9) { const a = plus(i, Math.round(m / PASR), choix), b = plus(a, Math.round(18 / PASR), choix), c = Math.abs(Math.atan2(TR[a].tx * TR[b].tz - TR[a].tz * TR[b].tx, TR[a].tx * TR[b].tx + TR[a].tz * TR[b].tz)) / 18, ici = Math.min(lerp(normale, RAPIDE.v, TR[a].r || 0), TR[a].r > .05 && c > .0012 ? Math.max(normale, Math.sqrt(virage / c)) : 99); v = Math.min(v, Math.sqrt(ici * ici + 2 * 1.7 * m)); if (m === 0 && !(TR[i].r > 0) && !(TR[plus(i, 60, choix)].r > 0)) { v = ici; break; } }
  for (let m = 0; m <= 48; m += 4) if (TR[plus(i, Math.round(m / PASR), choix)].rac) { v = Math.min(v, Math.sqrt(5.2 * 5.2 + 2 * 1.5 * m)); break; } /* les raccords de carrefour se prennent à 19 km/h */
  for (const r of ral) if (r.haut) { const d = (r.i - i) * PASR; if (d > -4 && d < 60) v = Math.min(v, Math.sqrt(4.6 * 4.6 + 2 * 1.7 * Math.max(0, d - 3.2))); }
  return v;
}

/* ---------------- passages piétons et ralentisseurs ----------------
   dos : dos d'âne de 4 m ; plateau : passage piéton surélevé ; simple : passage piéton au ras de la chaussée. Hauteur : 10 cm, la limite en France. */
export const HAUT = .10;
export function placerPassages({ TR, PASR, LONG, N, zones, evite }) {
  const L = []; for (const z of zones) {
    const i0 = Math.ceil(z.debut * N), lg = (Math.min(1, z.fin) - z.debut) * LONG, veut = lg < 190 ? [[36, 'dos'], [lg * .42, 'plateau'], [lg * .74, 'simple']] : [[36, 'dos'], [lg * .24, 'plateau'], [lg * .46, 'simple'], [lg * .68, 'plateau'], [lg - 38, 'dos']];
    for (const [m0, type] of veut) for (let e = 0; e < 26; e++) { const m = m0 + (e % 2 ? 1 : -1) * Math.ceil(e / 2) * 1.5, i = i0 + Math.round(m / PASR), q = TR[i]; if (!q || q.g < .95 || q.r > 0 || L.some(o => Math.abs(o.i - i) * PASR < 24) || evite(q, i, type)) continue; L.push({ i, s: q.s, x: q.x, z: q.z, tx: q.tx, tz: q.tz, y: q.y, type, haut: type === 'simple' ? 0 : HAUT, pieton: type !== 'dos', t: q.t, zone: z.id }); break; }
  }
  L.sort((a, b) => a.i - b.i); const p = Math.round(12 / PASR); for (const r of L) for (let k = -p; k <= p; k++) if (TR[r.i + k] && TR[r.i + k].t === r.t) { const o = TR[r.i + k]; if (!o.ral || Math.abs(o.ral.i - r.i - k) > Math.abs(k)) o.ral = r; }
  return L;
}
export function bosse(r, s, d) { if (!r || !r.haut) return 0; const u = Math.abs(s - r.s), h = r.type === 'dos' ? Math.max(0, 1 - (u / 2) ** 2) : borne((3.3 - u) / 1.1, 0, 1); return r.haut * h * (d == null ? 1 : 1 - lisse(2.8, 3, Math.abs(d))); }
export const surPassage = (L, x, z, m = 2.6) => L.some(r => { const dx = x - r.x, dz = z - r.z; return Math.abs(dx * r.tx + dz * r.tz) < m && Math.abs(dx * r.tz - dz * r.tx) < 7; });

/* ---------------- les vendeurs ----------------
   [paysage, place voulue (0 à 1), côté, modèle]. Emprise : u le long de la route, avant (vers la route) et arrière, en mètres. */
export const MODELES = {
  poulet: { f: 'vendeur-poulet', u0: -2.6, u1: 1.8, avant: 1.6, arriere: 1.5, vend: [-.15, -.12], client: [[.35, -1.95], [-.75, -2.1]], fumee: [[-.95, -.8, 1.05], [.08, -.8, 1.05], [1.08, -.8, .95]], nom: 'Le poulet grillé du dimanche', dit: 'Le dimanche, des grils fument au bord des routes. On y prend le poulet entier, en brochettes ou en sarcives.' },
  samoussas: { f: 'vendeur-samoussas', u0: -3.8, u1: 3.2, avant: 2.9, arriere: 1.2, sol: [-2.1, 2.1, -.95, .95, .57], vend: [-.5, -.32], client: [[-.35, -1.75], [.75, -1.8]], nom: 'Le camion à samoussas', dit: 'Un triangle de pâte frite, au fromage, au poisson, aux légumes ou à la viande. Il est arrivé avec des familles venues du Gujarat, en Inde.' },
  kiosque: { f: 'vendeur-kiosque', u0: -3.3, u1: 3.3, avant: 2.3, arriere: 2.3, sol: [-2.5, 2.5, -1.45, 1.45, .14], vend: [-.45, -.72], client: [[-.4, -2.35], [.5, -2.5]], nom: 'Le kiosque péi', dit: 'Samoussas, bouchons et bonbons piment se mangent chauds, debout devant le comptoir.' },
  fruits: { f: 'vendeur-fruits', u0: -2.2, u1: 2.2, avant: 1.4, arriere: 1.4, vend: [-.55, .02], client: [[.3, -1.75], [-1.2, -1.8]], nom: 'Les fruits du bord de route', dit: 'Letchis autour de Noël, mangues l’été, ananas Victoria : l’étal change avec la saison.' }
};
export const STANDS_VOULUS = [['cote', .62, 1, 'samoussas'], ['canne', .3, -1, 'fruits'], ['verger', .3, 1, 'poulet'], ['etang', .74, 1, 'kiosque'], ['faubourg', .4, -1, 'fruits'], ['barachois', .56, -1, 'samoussas'], ['retour', .3, 1, 'poulet'], ['descentesud', .09, 1, 'poulet'], ['saintleu', .97, 1, 'kiosque'], ['cilaosretour', .4, 1, 'fruits'], ['cannesest', .3, -1, 'samoussas'], ['cotesauvage', .2, -1, 'poulet'], ['retourest', .1, 1, 'kiosque'], ['cannesnord', .3, 1, 'fruits'], ['letchinord', .25, 1, 'poulet'], ['retournord', .4, 1, 'samoussas']];
export function placerStands({ TR, N, PASR, milieu, gene }) {
  const L = []; for (const [zid, k, c0, id] of STANDS_VOULUS) {
    const M = MODELES[id], i0 = Math.round(milieu(zid, k) * N); let b = null;
    for (let e = 0; e < 90 && !b; e++) { const c = e % 2 ? -c0 : c0, i = i0 + (Math.floor(e / 2) % 2 ? 1 : -1) * Math.ceil(Math.floor(e / 2) / 2) * 6, q = TR[i], a = TR[i - 14], f = TR[i + 14]; if (!q || !a || !f || q.t !== a.t || q.t !== f.t || q.v > .05 || q.r > 0 || a.tx * f.tx + a.tz * f.tz < .985) continue;
      const d = 4.35 + M.avant, o = { id, M, zid, c, i, x: q.x + q.tz * d * c, z: q.z - q.tx * d * c, y: q.y, u0: M.u0, u1: M.u1, z0: -M.arriere, z1: M.avant }; o.cap = Math.atan2(q.x - o.x, q.z - o.z);
      const A = Math.cos(o.cap), E = Math.sin(o.cap); o.monde = (u, v) => [o.x + u * A + v * E, o.z - u * E + v * A]; let non = L.some(w => Math.hypot(w.x - o.x, w.z - o.z) < 40);
      for (let u = o.u0 - 1; u <= o.u1 + 1.01 && !non; u += (o.u1 - o.u0 + 2) / 4) for (const v of [o.z0 - 1.2, 0, o.z1]) if (gene(...o.monde(u, v), q)) { non = true; break; }
      if (!non) b = o; }
    if (b) L.push(b); else console.warn('vendeur sans place', zid, id);
  }
  return L;
}

/* ---------------- le dessin ---------------- */
export async function dessinerVoies({ THREE, scene, TR, TRONCS, PASR, ZONES, zoneDe, suiv, un, mat, batis, sol0, RAL, qualite, plusLoin }) {
  const S = { bandes: [], n: {} }, Y = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1), BASE = './voisins/monuments-labo/modeles/vendeurs/', G = async n => un(BASE + n + (qualite ? '' : '-loin'));
  const m = new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide }); S.pluie = { value: 0 };
  m.onBeforeCompile = sh => { sh.uniforms.uPluie = S.pluie;
    sh.vertexShader = 'attribute vec3 aV; attribute vec3 aB; varying vec3 vV; varying vec3 vB; varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vV = aV; vB = aB; vM = position;');
    sh.fragmentShader = `varying vec3 vV; varying vec3 vB; varying vec3 vM; uniform float uPluie;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float trait(float d, float a, float l){ return 1. - smoothstep(l, l + .035, abs(d - a)); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float d = vV.y, s = vV.x, g = bruit(vM.xz * 41.) * .34 + bruit(vM.xz * 2.3) * .22;
    vec3 goudron = vec3(.082, .084, .088) * (.72 + g) * (1. - uPluie * .4), terre = vec3(.30, .235, .155) * (.6 + bruit(vM.xz * 9.) * .4 + bruit(vM.xz * 33.) * .3), herbe = vB * (.6 + bruit(vM.xz * 11.) * .5 + bruit(vM.xz * 37.) * .5);
    float rou = smoothstep(-3.7, -3.5, d) * (1. - smoothstep(3.75, 3.95, d + bruit(vM.xz * 4.) * .1)) + smoothstep(6.75, 6.95, d + bruit(vM.xz * 4.) * .1) * (1. - smoothstep(14.5, 14.75, d));
    float bas = smoothstep(-5.75, -5.5, d) * (1. - smoothstep(-3.7, -3.5, d)) + smoothstep(14.5, 14.75, d) * (1. - smoothstep(16., 16.3, d + bruit(vM.xz * 3.) * .3));
    vec3 c = mix(herbe, terre, clamp(bas, 0., 1.)); c = mix(c, goudron, clamp(rou, 0., 1.));
    float l = trait(d, 7.45, .075) + trait(d, 10.8, .06) * step(fract(s / 13.), .235) + trait(d, 14.1, .11) * step(fract(s / 20.), .7);
    diffuseColor.rgb = mix(c, vec3(.62, .61, .58), clamp(l, 0., 1.) * (.62 + .38 * bruit(vM.xz * 17.))); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n { float r = step(-3.6, vV.y) * (1. - step(3.9, vV.y)) + step(6.8, vV.y) * (1. - step(14.6, vV.y)); roughnessFactor = mix(.95, .55 - .3 * uPluie, clamp(r, 0., 1.)); }'); };
  /* deux rubans de chaque côté de notre chaussée ; les bords plongent sous la terre */
  const cote = [[[-7.9, -.95], [-6, -.03], [-5.5, 0], [-3.1, .004]], [[3.1, .004], [4, 0], [5.35, .1], [6.7, 0], [10.8, .012], [14.6, 0], [16.2, -.02], [17.4, -.05], [19.6, -.95]]];
  const pose = (i, d, h = 0) => { const q = TR[i], e = Math.abs(d) > 3.1 ? ecartR(d, q.r) : d; return [q.x + q.tz * e, q.y + h, q.z - q.tx * e]; };
  const RZ = []; for (const T of TRONCS) { let a = -1; for (let i = T.i0; i <= T.i0 + T.n; i++) { const r = i < T.i0 + T.n && TR[i].r > .02; if (r && a < 0) a = i; if (!r && a >= 0) { RZ.push([a, i - 1]); a = -1; } } }
  for (const [a, b] of RZ) for (let d0 = a; d0 < b; d0 += 160) for (const P0 of cote) {
    const P = [], V = [], B = [], I = [], n = P0.length; let k = 0; for (let i = d0; ; i = Math.min(b, i + 6)) { const z = ZONES[zoneDe(TR[i].s)]; for (const [d, h] of P0) { P.push(...pose(i, d, h * (h < -.5 ? 1 : TR[i].r))); V.push(TR[i].s, d, TR[i].r); B.push(...z.bord); } if (k) for (let j = 0; j + 1 < n; j++) { const x = (k - 1) * n + j, y = x + n; I.push(x, y, x + 1, x + 1, y, y + 1); } k++; if (i >= Math.min(b, d0 + 160)) break; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I); g.computeVertexNormals(); { const N3 = g.attributes.normal; if (N3.getY(n) < 0) for (let i = 0; i < N3.array.length; i++) N3.array[i] *= -1; } g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.sol = true; o.kwC = g.boundingSphere.center.clone(); o.kwR = 520; o.name = 'route-rapide'; scene.add(o); batis.push(o); S.bandes.push(o);
  }
  /* une série d'objets : [x, y, z, cap, pente] par lots voisins */
  const serie = (geo, L, R, nom) => { S.n[nom] = L.length; for (let a = 0; a < L.length; a += 16) { const T = L.slice(a, a + 16), im = new THREE.InstancedMesh(geo, mat, T.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), un1 = new THREE.Vector3(1.012, 1, 1); T.forEach(([x, y, z, c, p], k) => im.setMatrixAt(k, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, c).multiply(q2.setFromAxisAngle(Z1, p || 0)), un1))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.kwC = im.boundingSphere.center.clone(); im.kwR = R + im.boundingSphere.radius; im.name = nom; scene.add(im); batis.push(im); } };
  /* glissières, muret de basalte, délinéateurs : tous les quatre mètres. L'avant du modèle (+z) regarde la chaussée */
  const LG = { glissiere: [], 'muret-route': [], delineateur: [] };
  for (const [a, b] of RZ) for (let i = a, k = 0; i + 8 <= b; i += 8, k++) { const j = i + 8, r = TR[i].r; if (r < .55) continue;
    const met = (nom, d, versDroite) => { const A = pose(i, d), Bq = pose(j, d), dx = Bq[0] - A[0], dz = Bq[2] - A[2], l = Math.hypot(dx, dz) || 1, sg = versDroite ? 1 : -1, cap = Math.atan2(-dz * sg / l, dx * sg / l); LG[nom].push([(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2, (A[2] + Bq[2]) / 2, cap, Math.atan2((Bq[1] - A[1]) * sg, l)]); };
    met('glissiere', RAPIDE.separateurs[0], true); met('glissiere', RAPIDE.separateurs[1], false); met('glissiere', 16.1, true); met('muret-route', -5.75, false); if (k % 10 === 5) met('delineateur', -5.2, false); }
  /* les panneaux : [modèle, point, écart, pour qui (1 : nous, -1 : ceux d'en face)] */
  const SG = {}, signe = (nom, i, d, sens, h = 0) => { const q = TR[i]; if (!q) return; const e = Math.abs(d) > 3.1 && q.r > .02 ? ecartR(d, q.r) : d, x = q.x + q.tz * e, z = q.z - q.tx * e; (SG[nom] = SG[nom] || []).push([x, (q.r > .02 ? q.y : Math.max(sol0(x, z), q.y)) + h, z, Math.atan2(-q.tx * sens, -q.tz * sens)]); };
  for (const [a, b] of RZ) { const p = k => Math.round(k / PASR); signe('panneau-rapide', a + p(28), -4.9, 1); signe('panneau-110', a + p(62), -4.9, 1); signe('panneau-110', a + p(64), 5.35, 1); signe('panneau-fin110', b - p(58), -4.9, 1); signe('panneau-rapide-fin', b - p(26), -4.9, 1); signe('panneau-110', b - p(66), 15.4, -1); signe('panneau-fin110', a + p(58), 15.4, -1); if ((b - a) * PASR > 600) { signe('panneau-110', (a + b) >> 1, -4.9, 1); signe('panneau-110', (a + b) >> 1, 15.4, -1); } }
  const zv = new Map(); for (const r of RAL) { const p = Math.round((r.type === 'dos' ? 13 : 5) / PASR), nom = r.type === 'dos' ? 'panneau-dos' : 'panneau-pieton'; signe(nom, r.i - p, -3.5, 1, .12); signe(nom, r.i + p, 3.5, -1, .12); if (!zv.has(r.zone)) zv.set(r.zone, [r, r]); zv.get(r.zone)[1] = r; }
  for (const [a, b] of zv.values()) { signe('panneau-30', a.i - Math.round(20 / PASR), -3.5, 1, .12); signe('panneau-30', b.i + Math.round(20 / PASR), 3.5, -1, .12); }
  for (const nom of Object.keys(LG)) if (LG[nom].length) try { serie(await G(nom), LG[nom], nom === 'delineateur' ? 120 : 260, nom); } catch (e) { console.warn('voie', nom, e.message); }
  for (const nom of Object.keys(SG)) try { serie(await G(nom), SG[nom], 170, nom); } catch (e) { console.warn('panneau', nom, e.message); }
  S.arbres = []; for (const [a, b] of RZ) for (let i = a, k = 0; i < b; i += Math.round(17 / PASR), k++) if (TR[i].r > .9) S.arbres.push([...pose(i, RAPIDE.arbres), .62 + (k * .381966 % 1) * .3, k * 2.39996]);
  S.troncons = RZ.map(([a, b]) => [a, b, Math.round((b - a) * PASR)]);
  return S;
}

/* les stands : la version simple au loin, le détail de près, la fumée des grils */
export async function dessinerStands({ THREE, scene, STANDS, un, mat, batis, cam, qualite }) {
  const BASE = './voisins/monuments-labo/modeles/vendeurs/', loin = {}, pres = {}; let enCours = false; const m2 = mat.clone(); m2.onBeforeCompile = mat.onBeforeCompile; m2.side = THREE.DoubleSide; m2.shadowSide = THREE.BackSide;
  for (const s of STANDS) { try { const g = loin[s.id] || (loin[s.id] = await un(BASE + s.M.f + '-loin')); s.m = new THREE.Mesh(g, m2); s.m.position.set(s.x, s.y, s.z); s.m.rotation.y = s.cap; s.m.castShadow = s.m.receiveShadow = true; s.m.name = s.M.f; s.m.kwR = 300; scene.add(s.m); batis.push(s.m); } catch (e) { console.warn('vendeur', s.id, e.message); } }
  return { maj() { const D = {}; for (const s of STANDS) if (s.m) { s.d = Math.hypot(s.x - cam.position.x, s.z - cam.position.z); D[s.id] = Math.min(D[s.id] ?? 1e9, s.d); }
    for (const id in D) { if (D[id] < (qualite ? 170 : 90) && !pres[id] && !enCours) { enCours = true; un(BASE + MODELES[id].f).then(g => { pres[id] = g; }, e => { pres[id] = loin[id]; console.warn('vendeur', id, e.message); }).then(() => { enCours = false; }); } else if (pres[id] && D[id] > 700 && pres[id] !== loin[id]) { for (const s of STANDS) if (s.id === id && s.m) s.m.geometry = loin[id]; pres[id].dispose(); delete pres[id]; } }
    for (const s of STANDS) if (s.m) s.m.geometry = pres[s.id] && s.d < (qualite ? 85 : 45) ? pres[s.id] : loin[s.id]; }, etat: () => ({ stands: STANDS.length, pres: STANDS.filter(s => s.m && pres[s.id] && s.m.geometry === pres[s.id]).map(s => s.zid) }) };
}
