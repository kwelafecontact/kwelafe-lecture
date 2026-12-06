/* KwWalker 0.1 — personnage humain marchant sur l'île KwWorld
 * Kwélafé Production · à intégrer dans KwWorld (RC3.12.x) sans modifier KwFX.
 *
 * RÉFÉRENCES DE VRAI HUMAIN
 *  - Proportions : fractions de la taille H (Drillis & Contini 1966) ; figure d'environ 7,5 têtes ;
 *    le bout des doigts, bras le long du corps, arrive un peu sous le milieu de la cuisse.
 *  - Marche : angles articulaires de la marche normale (hanche +30°/-10°, genou jusqu'à ~60° en phase
 *    d'oscillation, cheville -20° à la poussée), cadence ~115 pas/min à 1,4 m/s, longueur de pas ~0,43 H.
 *  - Pente : fonction de Tobler (1993) pour la vitesse de marche en terrain pentu.
 *  Unités du monde KwWorld : 1 unité = 1 km. Le personnage est construit en mètres puis mis à l'échelle 0,001.
 */
(function () {
  'use strict';
  if (window.KwWalker) return;
  const VERSION = 'KwWalker 0.1';

  // ───────────────────────── Anthropométrie (fractions de la taille H) ─────────────────────────
  const A = {
    hipH: 0.530,      // hauteur de la hanche (grand trochanter)
    kneeH: 0.285,     // hauteur du genou
    ankleH: 0.039,    // hauteur de la cheville
    shoulderH: 0.818, // hauteur de l'acromion
    shoulderW: 0.259, // largeur des épaules
    hipW: 0.191,      // largeur des hanches
    upperArm: 0.186, forearm: 0.146, hand: 0.108,
    thigh: 0.245, shank: 0.246,
    footLen: 0.152, headH: 0.130, chestPivot: 0.600
  };

  // ───────────────────────── Cycle de marche (degrés, % du cycle) ─────────────────────────
  const WALK = {
    hip:   [[0, 30], [0.12, 25], [0.30, 5], [0.50, -10], [0.62, -5], [0.75, 18], [0.87, 32], [1, 30]],
    knee:  [[0, 5], [0.08, 15], [0.15, 18], [0.30, 6], [0.40, 5], [0.50, 20], [0.60, 40], [0.73, 62], [0.85, 30], [0.95, 8], [1, 5]],
    ankle: [[0, 0], [0.07, -6], [0.30, 8], [0.45, 10], [0.55, -5], [0.62, -18], [0.70, -8], [0.85, 0], [1, 0]]
  };
  const RUN = {
    hip:   [[0, 32], [0.15, 15], [0.35, -10], [0.50, -18], [0.65, 5], [0.80, 40], [0.90, 50], [1, 32]],
    knee:  [[0, 18], [0.10, 42], [0.25, 25], [0.40, 12], [0.55, 40], [0.65, 85], [0.75, 105], [0.88, 60], [1, 18]],
    ankle: [[0, 5], [0.10, 10], [0.25, 12], [0.40, -5], [0.50, -25], [0.60, -10], [0.80, 5], [1, 5]]
  };
  // vitesse (m/s) → cadence (pas/s) : ~1,9 pas/s à 1,4 m/s (≈115 pas/min), longueur de pas = v / cadence
  const CADENCE = [[0, 1.2], [0.6, 1.45], [1.0, 1.55], [1.4, 1.9], [2.0, 2.3], [3.0, 2.75], [4.0, 2.95], [5.5, 3.1]];

  const D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapAngle = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  // interpolation d'Hermite périodique (dernier point = premier point)
  function curve(keys, p) {
    p -= Math.floor(p);
    const n = keys.length;
    let i = 0;
    while (i < n - 2 && p >= keys[i + 1][0]) i++;
    const [p0, v0] = keys[i], [p1, v1] = keys[i + 1];
    const pm = i > 0 ? keys[i - 1] : [keys[n - 2][0] - 1, keys[n - 2][1]];
    const pp = i + 2 < n ? keys[i + 2] : [keys[1][0] + 1, keys[1][1]];
    const h = p1 - p0;
    const m0 = (v1 - pm[1]) / (p1 - pm[0]) * h, m1 = (pp[1] - v0) / (pp[0] - p0) * h;
    const t = (p - p0) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * m1;
  }
  function table(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 0; i < tab.length - 1; i++) {
      if (x <= tab[i + 1][0]) return lerp(tab[i][1], tab[i + 1][1], (x - tab[i][0]) / (tab[i + 1][0] - tab[i][0]));
    }
    return tab[tab.length - 1][1];
  }
  const cadence = v => table(CADENCE, v);

  // ───────────────────────── Fabrication du corps ─────────────────────────
  function loftGeometry(T, secs, opt = {}) {
    const seg = opt.seg || 20, res = opt.res || 3;
    const n = secs.length;
    const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    const rings = [];
    for (let i = 0; i < n - 1; i++) {
      const s0 = secs[Math.max(0, i - 1)], s1 = secs[i], s2 = secs[i + 1], s3 = secs[Math.min(n - 1, i + 2)];
      const steps = res;
      for (let k = 0; k < steps; k++) {
        const t = k / steps, o = {};
        for (const key of ['y', 'cx', 'cz', 'rx', 'rz']) o[key] = cr(s0[key] || 0, s1[key] || 0, s2[key] || 0, s3[key] || 0, t);
        rings.push(o);
      }
    }
    const last = secs[n - 1];
    rings.push({ y: last.y, cx: last.cx || 0, cz: last.cz || 0, rx: last.rx, rz: last.rz });
    const pos = [];
    for (const r of rings) for (let j = 0; j < seg; j++) {
      const a = j / seg * Math.PI * 2;
      pos.push(r.cx + r.rx * Math.cos(a), r.y, r.cz + r.rz * Math.sin(a));
    }
    const idx = [];
    const R = rings.length;
    const centers = rings.map(r => [r.cx, r.y, r.cz]);
    const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const addTri = (a, b, c, out) => {
      const pa = P(a), pb = P(b), pc = P(c);
      const u = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], v = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
      const d = nx * out[0] + ny * out[1] + nz * out[2];
      if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg;
      const cen = centers[i];
      const pa = P(a), outv = [pa[0] - cen[0], 0, pa[2] - cen[2]];
      addTri(a, b, c, outv); addTri(b, d, c, outv);
    }
    const capUp = rings[0].y >= rings[R - 1].y ? [0, 1, 0] : [0, -1, 0];
    for (const [ri, dirv] of [[0, capUp], [R - 1, [-capUp[0], -capUp[1], -capUp[2]]]]) {
      if (ri === 0 && opt.capTop === false) continue;
      if (ri === R - 1 && opt.capBot === false) continue;
      const c = pos.length / 3; const cen = centers[ri];
      pos.push(cen[0], cen[1], cen[2]);
      for (let j = 0; j < seg; j++) addTri(c, ri * seg + j, ri * seg + (j + 1) % seg, dirv);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // même chose, mais l'axe du volume devient l'axe Z (pied, chaussure) ; cz = -hauteur du centre
  function loftZ(T, secs, opt) {
    const g = loftGeometry(T, secs, opt);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }

  function buildHuman(T, o) {
    const H = o.height;
    const f = k => k * H;                 // fraction → mètres
    const female = o.sex === 'f';
    const mats = {
      skin: new T.MeshStandardMaterial({ color: o.skin, roughness: 0.62, metalness: 0 }),
      hair: new T.MeshStandardMaterial({ color: o.hair, roughness: 0.55 }),
      top: new T.MeshStandardMaterial({ color: o.top, roughness: 0.85, side: T.DoubleSide }),
      bottom: new T.MeshStandardMaterial({ color: o.bottom, roughness: 0.9, side: T.DoubleSide }),
      sole: new T.MeshStandardMaterial({ color: o.sole, roughness: 0.8 }),
      strap: new T.MeshStandardMaterial({ color: o.strap, roughness: 0.7 }),
      eye: new T.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.3 }),
      iris: new T.MeshStandardMaterial({ color: 0x20140d, roughness: 0.25 }),
      mouth: new T.MeshStandardMaterial({ color: 0x7a3b36, roughness: 0.6 }),
      band: new T.MeshStandardMaterial({ color: o.bottomBand, roughness: 0.9 })
    };
    const geoms = [];
    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
      geoms.push(geo);
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = false;
      parent.add(m);
      return m;
    };
    const sphere = (parent, mat, rx, ry, rz, x, y, z, ws = 16, hs = 12) => {
      const m = mesh(new T.SphereGeometry(1, ws, hs), mat, parent, x, y, z);
      m.scale.set(rx, ry, rz);
      return m;
    };

    const root = new T.Group();
    const pelvis = new T.Group(); root.add(pelvis); pelvis.position.y = f(A.hipH);
    const chest = new T.Group(); pelvis.add(chest); chest.position.y = f(A.chestPivot - A.hipH);

    // — Bassin (loft) —
    const hipRx = female ? 0.101 : 0.093, waistRx = female ? 0.070 : 0.079;
    const pelvisSecs = [
      { y: f(0.075), rx: f(waistRx + 0.004), rz: f(0.057), cz: 0 },
      { y: f(0.040), rx: f(hipRx - 0.006), rz: f(0.062), cz: f(-0.001) },
      { y: f(0.000), rx: f(hipRx), rz: f(0.065), cz: f(-0.004) },
      { y: f(-0.040), rx: f(hipRx - 0.002), rz: f(0.066), cz: f(-0.006) },
      { y: f(-0.075), rx: f(0.075), rz: f(0.058), cz: f(-0.004) }
    ];
    mesh(loftGeometry(T, pelvisSecs, { seg: 24, res: 3 }), mats.skin, pelvis);
    // — Thorax (loft) —
    const chestRx = female ? 0.098 : 0.108;
    const chestSecs = [
      { y: f(-0.012), rx: f(waistRx), rz: f(0.056), cz: 0 },
      { y: f(0.045), rx: f(waistRx + 0.009), rz: f(0.060), cz: 0 },
      { y: f(0.100), rx: f(chestRx - 0.012), rz: f(0.066), cz: f(female ? 0.007 : 0.004) },
      { y: f(0.155), rx: f(chestRx - 0.004), rz: f(0.070), cz: f(female ? 0.010 : 0.006) },
      { y: f(0.198), rx: f(chestRx - 0.004), rz: f(0.062), cz: f(0.002) },
      { y: f(0.222), rx: f(0.088), rz: f(0.049), cz: f(-0.003) },
      { y: f(0.236), rx: f(0.054), rz: f(0.040), cz: f(-0.002) },
      { y: f(0.248), rx: f(0.040), rz: f(0.037), cz: f(-0.002) }
    ];
    mesh(loftGeometry(T, chestSecs, { seg: 24, res: 3 }), mats.skin, chest);

    // — Vêtements : tee-shirt (sur le thorax) et short/bermuda (bassin + cuisses) —
    const teeSecs = [
      { y: f(-0.058), rx: f(waistRx + 0.011), rz: f(0.064), cz: 0 },
      { y: f(-0.012), rx: f(waistRx + 0.008), rz: f(0.062), cz: 0 },
      { y: f(0.045), rx: f(waistRx + 0.016), rz: f(0.066), cz: 0 },
      { y: f(0.100), rx: f(chestRx - 0.005), rz: f(0.072), cz: f(female ? 0.008 : 0.005) },
      { y: f(0.155), rx: f(chestRx + 0.003), rz: f(0.076), cz: f(female ? 0.011 : 0.007) },
      { y: f(0.198), rx: f(chestRx + 0.003), rz: f(0.068), cz: f(0.002) },
      { y: f(0.222), rx: f(0.094), rz: f(0.055), cz: f(-0.003) },
      { y: f(0.234), rx: f(0.057), rz: f(0.046), cz: f(-0.002) }
    ];
    mesh(loftGeometry(T, teeSecs, { seg: 24, res: 3, capTop: false, capBot: false }), mats.top, chest);
    const shortSecs = [
      { y: f(0.040), rx: f(waistRx + 0.008), rz: f(0.064), cz: 0 },
      { y: f(0.000), rx: f(hipRx + 0.007), rz: f(0.072), cz: f(-0.004) },
      { y: f(-0.040), rx: f(hipRx + 0.009), rz: f(0.073), cz: f(-0.006) },
      { y: f(-0.090), rx: f(0.098), rz: f(0.072), cz: f(-0.004) }
    ];
    mesh(loftGeometry(T, shortSecs, { seg: 24, res: 3, capTop: false }), mats.bottom, pelvis);
    const band = mesh(new T.CylinderGeometry(1, 1, f(0.012), 24, 1, true), mats.band, pelvis, 0, f(0.042), 0);
    band.scale.set(f(waistRx + 0.0095), 1, f(0.0655));

    // — Cou et tête —
    const neck = new T.Group(); chest.add(neck); neck.position.set(0, f(0.232), f(-0.002));
    mesh(loftGeometry(T, [
      { y: f(-0.012), rx: f(0.031), rz: f(0.033), cz: 0 },
      { y: f(0.030), rx: f(0.027), rz: f(0.029), cz: f(0.002) },
      { y: f(0.085), rx: f(0.025), rz: f(0.027), cz: f(0.004) }
    ], { seg: 16, res: 2 }), mats.skin, neck);
    const head = new T.Group(); neck.add(head); head.position.set(0, f(0.102), f(0.006));
    const hrx = f(0.0425), hry = f(0.0655), hrz = f(0.0585);
    {                                                                                // crâne en forme d'œuf, mâchoire plus étroite
      const g = new T.SphereGeometry(1, 32, 24), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y < 0 ? Math.pow(-y, 1.4) : 0;
        p.setXYZ(i, x * (1 - 0.30 * t), y, z * (1 - 0.02 * t) + (z > 0 ? 0.13 * t : 0));
      }
      g.computeVertexNormals();
      const sk = mesh(g, mats.skin, head); sk.scale.set(hrx, hry, hrz);
    }
    const surfZ = (x, y) => hrz * Math.sqrt(Math.max(0.02, 1 - (x / hrx) ** 2 - (y / hry) ** 2));
    for (const sx of [-1, 1]) {
      const ex = sx * f(0.0165), ey = f(0.008);
      sphere(head, mats.eye, f(0.0072), f(0.0048), f(0.0035), ex, ey, surfZ(ex, ey) - f(0.001), 10, 8);
      sphere(head, mats.iris, f(0.0037), f(0.0037), f(0.0022), ex, ey, surfZ(ex, ey) + f(0.0010), 10, 8);
      const browMesh = sphere(head, mats.hair, f(0.0105), f(0.0022), f(0.0030), ex, f(0.0245), surfZ(ex, f(0.0245)) - f(0.002), 8, 6);
      browMesh.rotation.z = -sx * 0.12;
      sphere(head, mats.skin, f(0.0055), f(0.0155), f(0.0120), sx * hrx * 0.985, f(-0.006), f(-0.004), 10, 8); // oreilles
    }
    sphere(head, mats.skin, f(0.0062), f(0.0125), f(0.0100), 0, f(-0.0090), surfZ(0, f(-0.0090)) + f(0.0020), 12, 10); // nez
    sphere(head, mats.mouth, f(0.0120), f(0.0026), f(0.0026), 0, f(-0.0380), surfZ(0, f(-0.0380)) * 0.93, 10, 6); // bouche
    // cheveux : calotte
    const hairGeo = new T.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, female ? 2.02 : 1.95); hairGeo.rotateX(-1.0);   // calotte inclinée vers l'arrière : front dégagé
    const hair = mesh(hairGeo, mats.hair, head);
    hair.scale.set(hrx * 1.045, hry * 1.045, hrz * 1.06); hair.position.set(0, f(0.001), f(-0.004));
    let pony = null;
    if (female) {
      sphere(head, mats.hair, hrx * 1.02, hry * 0.78, hrz * 0.75, 0, f(-0.002), f(-0.020), 18, 12); // volume arrière
      pony = new T.Group(); head.add(pony); pony.position.set(0, f(0.020), f(-0.060));
      let py = 0, pr = f(0.017);
      let parent = pony;
      for (let i = 0; i < 3; i++) {
        const seg = new T.Group(); parent.add(seg); seg.position.y = i === 0 ? 0 : -f(0.050);
        sphere(seg, mats.hair, pr, f(0.032), pr * 0.9, 0, -f(0.026), 0, 10, 8);
        parent = seg; pr *= 0.82; seg.userData.i = i;
      }
      pony.userData.chain = pony.children;
    } else {
      sphere(head, mats.hair, hrx * 0.98, hry * 0.45, hrz * 0.55, 0, f(0.012), f(-0.028), 16, 10); // nuque
    }

    // — Bras —
    const arms = [];
    for (const side of [1, -1]) {
      const sh = new T.Group(); chest.add(sh); sh.position.set(side * f(0.100), f(A.shoulderH - A.chestPivot) - f(0.002), 0);
      sphere(sh, mats.skin, f(0.034), f(0.034), f(0.034), 0, 0, 0, 14, 10);
      mesh(loftGeometry(T, [
        { y: 0, rx: f(0.0335), rz: f(0.0335) }, { y: -f(0.045), rx: f(0.0325), rz: f(0.0330) },
        { y: -f(0.105), rx: f(0.0285), rz: f(0.0285) }, { y: -f(A.upperArm), rx: f(0.0225), rz: f(0.0225) }
      ], { seg: 14, res: 2 }), mats.skin, sh);
      // manche courte (épaule arrondie + manchon)
      sphere(sh, mats.top, f(0.0365), f(0.0365), f(0.0365), 0, 0, 0, 14, 10);
      mesh(loftGeometry(T, [
        { y: 0, rx: f(0.0365), rz: f(0.0365) }, { y: -f(0.040), rx: f(0.0365), rz: f(0.0370) },
        { y: -f(0.075), rx: f(0.0355), rz: f(0.0360) }, { y: -f(0.098), rx: f(0.0345), rz: f(0.0350) }
      ], { seg: 14, res: 2, capTop: false, capBot: false }), mats.top, sh);
      const el = new T.Group(); sh.add(el); el.position.y = -f(A.upperArm);
      sphere(el, mats.skin, f(0.0225), f(0.0225), f(0.0225), 0, 0, 0, 12, 8);
      mesh(loftGeometry(T, [
        { y: 0, rx: f(0.0225), rz: f(0.0225) }, { y: -f(0.035), rx: f(0.0245), rz: f(0.0240) },
        { y: -f(0.095), rx: f(0.0195), rz: f(0.0185) }, { y: -f(A.forearm), rx: f(0.0150), rz: f(0.0125) }
      ], { seg: 14, res: 2 }), mats.skin, el);
      const wr = new T.Group(); el.add(wr); wr.position.y = -f(A.forearm);
      mesh(loftGeometry(T, [
        { y: 0, rx: f(0.0160), rz: f(0.0115) }, { y: -f(0.026), rx: f(0.0235), rz: f(0.0090), cz: f(0.001) },
        { y: -f(0.060), rx: f(0.0225), rz: f(0.0080) }, { y: -f(0.095), rx: f(0.0150), rz: f(0.0062) },
        { y: -f(A.hand), rx: f(0.0075), rz: f(0.0050) }
      ], { seg: 12, res: 2 }), mats.skin, wr);
      const thumb = sphere(wr, mats.skin, f(0.0085), f(0.0235), f(0.0085), -side * f(0.0215), -f(0.040), f(0.006), 8, 8);
      thumb.rotation.z = side * 0.35;
      arms.push({ side, sh, el, wr });
    }

    // — Jambes —
    const legs = [];
    for (const side of [1, -1]) {
      const hip = new T.Group(); pelvis.add(hip); hip.position.set(side * f(0.050), 0, 0);   // centre de l'articulation de hanche (~8,7 cm de l'axe)
      sphere(hip, mats.bottom, f(0.0560), f(0.0600), f(0.0650), f(side * 0.003), f(-0.004), f(-0.004), 16, 12);   // articulation de hanche habillée
      const thighSecs = [
        { y: f(0.004), rx: f(0.0525), rz: f(0.0560), cz: f(-0.003) }, { y: -f(0.055), rx: f(0.0510), rz: f(0.0555), cz: f(-0.002) },
        { y: -f(0.150), rx: f(0.0430), rz: f(0.0460), cz: f(0.001) }, { y: -f(A.thigh), rx: f(0.0345), rz: f(0.0365), cz: f(0.002) }
      ];
      mesh(loftGeometry(T, thighSecs, { seg: 18, res: 2 }), mats.skin, hip);
      // jambe du short / bermuda
      const hemY = -f(female ? 0.105 : 0.185);
      mesh(loftGeometry(T, [
        { y: f(0.030), rx: f(0.0575), rz: f(0.0640), cz: f(-0.003) }, { y: -f(0.055), rx: f(0.0575), rz: f(0.0625), cz: f(-0.002) },
        { y: hemY * 0.6, rx: f(0.0535), rz: f(0.0555), cz: f(0.001) }, { y: hemY, rx: f(0.0530), rz: f(0.0545), cz: f(0.001) }
      ], { seg: 18, res: 2, capTop: false, capBot: false }), mats.bottom, hip);
      const knee = new T.Group(); hip.add(knee); knee.position.y = -f(A.thigh);
      sphere(knee, mats.skin, f(0.0345), f(0.0345), f(0.0355), 0, 0, f(0.002), 12, 8);
      mesh(loftGeometry(T, [
        { y: 0, rx: f(0.0345), rz: f(0.0365), cz: f(0.001) }, { y: -f(0.075), rx: f(0.0370), rz: f(0.0415), cz: f(-0.004) },
        { y: -f(0.170), rx: f(0.0250), rz: f(0.0260), cz: f(-0.002) }, { y: -f(A.shank), rx: f(0.0205), rz: f(0.0215) }
      ], { seg: 16, res: 2 }), mats.skin, knee);
      const ankle = new T.Group(); knee.add(ankle); ankle.position.y = -f(A.shank);
      sphere(ankle, mats.skin, f(0.0215), f(0.0215), f(0.0215), 0, 0, 0, 10, 8);
      const foot = new T.Group(); ankle.add(foot);
      const fy = -f(A.ankleH);          // plan de la plante par rapport à la cheville
      mesh(loftZ(T, [
        { y: -f(0.042), rx: f(0.0235), rz: f(0.0185), cz: -(fy + f(0.0185)) }, { y: -f(0.020), rx: f(0.0255), rz: f(0.0195), cz: -(fy + f(0.0195)) },
        { y: f(0.012), rx: f(0.0260), rz: f(0.0165), cz: -(fy + f(0.0165)) }, { y: f(0.062), rx: f(0.0320), rz: f(0.0120), cz: -(fy + f(0.0120)) },
        { y: f(0.100), rx: f(0.0300), rz: f(0.0095), cz: -(fy + f(0.0095)) }, { y: f(0.112), rx: f(0.0200), rz: f(0.0075), cz: -(fy + f(0.0075)) }
      ], { seg: 14, res: 2 }), mats.skin, foot);
      // tong : semelle + brides
      const soleG = loftZ(T, [
        { y: -f(0.048), rx: f(0.0255), rz: f(0.0035), cz: -(fy - f(0.0035)) }, { y: -f(0.020), rx: f(0.0285), rz: f(0.0035), cz: -(fy - f(0.0035)) },
        { y: f(0.050), rx: f(0.0340), rz: f(0.0035), cz: -(fy - f(0.0035)) }, { y: f(0.100), rx: f(0.0340), rz: f(0.0035), cz: -(fy - f(0.0035)) },
        { y: f(0.124), rx: f(0.0210), rz: f(0.0035), cz: -(fy - f(0.0035)) }
      ], { seg: 18, res: 2 });
      mesh(soleG, mats.sole, foot);
      for (const sx of [-1, 1]) {
        const strap = mesh(new T.BoxGeometry(f(0.006), f(0.0045), f(0.075)), mats.strap, foot, sx * f(0.0155), fy + f(0.0245), f(0.040));
        strap.rotation.y = sx * -0.30;
      }
      mesh(new T.BoxGeometry(f(0.006), f(0.0045), f(0.050)), mats.strap, foot, 0, fy + f(0.0215), f(0.082));
      legs.push({ side, hip, knee, ankle, foot });
    }

    // sondes de contact (talon + avant-pied) dans le repère du pied
    const soleY = -f(A.ankleH) - f(0.0070);
    const probes = [new T.Vector3(0, soleY, -f(0.040)), new T.Vector3(0, soleY, f(0.095))];

    // ombre de contact (disque doux)
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const cx = cv.getContext('2d'); const gr = cx.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
    const shTex = new T.CanvasTexture(cv);
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({
      map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    shadow.rotation.x = -Math.PI / 2; shadow.scale.set(f(0.46), f(0.30), 1);
    shadow.renderOrder = 5;
    root.add(shadow);

    function setSkin(hex) { mats.skin.color.setHex(hex); }
    function dispose() {
      geoms.forEach(g => g.dispose());
      Object.values(mats).forEach(m => m.dispose());
      shTex.dispose(); shadow.geometry.dispose(); shadow.material.dispose();
    }
    return { root, pelvis, chest, neck, head, pony, arms, legs, probes, shadow, mats, H, setSkin, dispose, hipH: f(A.hipH) };
  }

  // ───────────────────────── Pose procédurale ─────────────────────────
  function poseHuman(hm, s, groundDelta) {
    // s : { phase, amp, run, speed, t, lean, slope }
    const { pelvis, chest, head, arms, legs, pony } = hm;
    const ph = s.phase, amp = s.amp, run = s.run;
    const walkRunMix = (keysW, keysR, p) => lerp(curve(keysW, p), curve(keysR, p), run);
    const idleHip = 0, idleKnee = 3, idleAnkle = 3;   // pied à plat : cheville = genou - hanche
    const hipDeg = [], kneeDeg = [], ankleDeg = [];
    for (let i = 0; i < 2; i++) {
      const p = ph + (i === 1 ? 0.5 : 0);   // jambe gauche (i=0) puis droite décalée d'un demi-cycle
      hipDeg[i] = lerp(idleHip, walkRunMix(WALK.hip, RUN.hip, p), amp);
      kneeDeg[i] = lerp(idleKnee, walkRunMix(WALK.knee, RUN.knee, p), amp);
      ankleDeg[i] = lerp(idleAnkle, walkRunMix(WALK.ankle, RUN.ankle, p), amp);
    }
    // jambes : i=0 → gauche (côté +x), i=1 → droite
    for (let i = 0; i < 2; i++) {
      const L = legs[i];
      L.hip.rotation.x = -hipDeg[i] * D2R;
      L.hip.rotation.z = (i === 0 ? -1 : 1) * 0.03;
      L.knee.rotation.x = kneeDeg[i] * D2R;
      L.ankle.rotation.x = -ankleDeg[i] * D2R;
      L.foot.rotation.y = (i === 0 ? 1 : -1) * 0.08;      // pieds légèrement ouverts
    }
    // bassin et tronc : rotation, obliquité, ballant latéral
    const c = Math.cos(ph * Math.PI * 2), sn = Math.sin(ph * Math.PI * 2);
    const rotAmp = amp * lerp(0.07, 0.16, run), rollAmp = amp * lerp(0.05, 0.035, run);
    pelvis.rotation.y = -rotAmp * c;
    pelvis.rotation.z = rollAmp * sn + (1 - amp) * 0.012 * Math.sin(s.t * 0.55);
    chest.rotation.y = rotAmp * 1.35 * c;
    chest.rotation.z = -rollAmp * 0.7 * sn;
    const lean = s.lean + amp * (0.035 + run * 0.13);
    chest.rotation.x = lean + (1 - amp) * 0.006 * Math.sin(s.t * 1.6);   // respiration
    pelvis.rotation.x = amp * 0.03 + run * 0.05 + s.pelvisPitch;
    chest.scale.y = 1 + 0.004 * Math.sin(s.t * 1.7) * (1 - amp);
    // tête stabilisée + petit regard
    head.rotation.y = -(pelvis.rotation.y + chest.rotation.y) * 0.9 + (1 - amp) * 0.18 * Math.sin(s.t * 0.37);
    head.rotation.x = -lean * 0.8 + amp * 0.03 * Math.sin(ph * Math.PI * 4);
    head.rotation.z = -(pelvis.rotation.z + chest.rotation.z) * 0.7;
    // bras : balancier opposé aux jambes
    const swingK = lerp(0.55, 0.95, run);
    for (let i = 0; i < 2; i++) {
      const a = arms[i];
      const oppHip = hipDeg[1 - i];
      let sf = amp * swingK * (oppHip - 10) * D2R;                 // flexion d'épaule (avant positif)
      const elbowWalk = (14 + 22 * clamp(sf / 0.35, 0, 1)) * D2R;
      const elbowRun = (88 + 14 * Math.sin(ph * Math.PI * 2 + i * Math.PI)) * D2R;
      const elbow = lerp(lerp(8 * D2R, elbowWalk, amp), elbowRun, run * amp);
      a.sh.rotation.x = -sf;
      a.sh.rotation.z = a.side * (0.07 + 0.03 * Math.sin(s.t * 0.8) * (1 - amp));
      a.el.rotation.x = -elbow;
      a.wr.rotation.x = -0.12 - 0.15 * clamp(sf, 0, 1);
      a.wr.rotation.z = a.side * 0.05;
    }
    if (pony) {
      const swing = amp * (0.35 + 0.30 * Math.sin(ph * Math.PI * 4 + 1.2)) + 0.12 + (1 - amp) * 0.05 * Math.sin(s.t * 1.1);
      pony.rotation.x = 0.10 + swing * 0.9;
      pony.rotation.z = 0.12 * Math.sin(ph * Math.PI * 2 + 0.6) * amp;
      pony.children.forEach((seg, i) => { seg.rotation.x = 0.05 + swing * 0.25; seg.rotation.z = 0.08 * Math.sin(ph * Math.PI * 2 + i * 0.7 + 0.6) * amp; });
    }
    // bascule du bassin latéral (transfert de poids vers la jambe d'appui)
    pelvis.position.x = amp * 0.018 * (hm.H / 1.72) * sn * (1 - run * 0.5);
    // hauteur du bassin : le point le plus bas des deux pieds (compté par rapport au sol local) pose la plante
    pelvis.position.y = hm.hipH;
    hm.root.updateMatrixWorld(true);
    let minY = 1e9;
    const rootMat = hm.root.matrixWorld;
    const inv = hm.__inv || (hm.__inv = rootMat.clone());
    inv.copy(rootMat).invert();
    const v = hm.__v || (hm.__v = hm.probes[0].clone());
    for (let i = 0; i < 2; i++) for (const pr of hm.probes) {
      v.copy(pr);
      legs[i].foot.localToWorld(v);
      let gd = 0;
      if (groundDelta) gd = groundDelta(v.x, v.z);          // dénivelé du sol sous la sonde (mètres)
      v.applyMatrix4(inv);
      minY = Math.min(minY, v.y - gd);
    }
    const flight = run * amp * 0.035 * hm.H * Math.max(0, Math.sin(ph * Math.PI * 4 - 0.5));
    pelvis.position.y = hm.hipH - minY + flight;
  }

  // ───────────────────────── Monde, mouvement, interface ─────────────────────────
  const SKINS = [0xe6b28c, 0xc48f63, 0x9a6a45, 0x6a4430];
  const CHARS = {
    homme: { sex: 'm', height: 1.74, hair: 0x15100d, top: 0x2f6fb0, bottom: 0xcdb98f, bottomBand: 0x8d7b58, sole: 0x24485a, strap: 0xc7443a },
    femme: { sex: 'f', height: 1.63, hair: 0x2a1a12, top: 0xe2ab2f, bottom: 0x3b5a7c, bottomBand: 0x2a425e, sole: 0xf2eee6, strap: 0x2d8a6a }
  };

  let host = null;
  const st = {
    active: false, who: 'homme', skin: 1,
    x: 0, z: 0, y: 0, yaw: 0, speed: 0, phase: 0, t: 0, lastT: -1,
    runMode: false, keys: new Set(), joy: { x: 0, y: 0, on: false }, camDrag: 0,
    camAz: 0, camElev: 0.30, camDist: 4.8, camTarget: null, camInit: false,
    human: null, saved: null, hudOff: [], hudEls: null, buildings: [], bCenter: [1e9, 1e9],
    nearest: '', nearestT: 0, pelvisPitch: 0, lean: 0, slope: 0, altitude: 0, lastGroundY: null,
    placesPx: null
  };

  function ready(fn) {
    if (window.__KwWalkerHost) fn(window.__KwWalkerHost);
    else window.addEventListener('kwworld-host-ready', () => fn(window.__KwWalkerHost), { once: true });
  }

  // — sol —
  function roadOffsetAt(x, z) {
    const edges = host.kwNearbyRoads({ x, z });
    let off = 0;
    for (const e of edges) {
      if (e.kind === 'bridge' || e.kind === 'tunnel') continue;
      const w = (e.width || 0.012) * 0.92;
      const d = host.kwSegDistance(x, z, e[0], e[1]);
      if (d < w + 0.0006) { const k = 1 - smooth(w - 0.0002, w + 0.0006, d); if (k > off) off = k; }
    }
    return off * 0.00035;
  }
  const groundRaw = (x, z) => host.kwGeoGround(x / host.KM + host.W / 2, z / host.KM + host.H / 2);
  const groundAt = (x, z) => groundRaw(x, z) + roadOffsetAt(x, z);
  const landM = (x, z) => host.land(x / host.KM + host.W / 2, z / host.KM + host.H / 2);
  function slopeAlong(x, z, dx, dz) {          // pente (montée/distance) du terrain affiché dans la direction (dx,dz)
    const d = 0.0025, l = Math.hypot(dx, dz) || 1;
    const nx = dx / l * d, nz = dz / l * d;
    return (groundRaw(x + nx, z + nz) - groundRaw(x - nx, z - nz)) / (2 * d);
  }
  const walkable = (x, z) => {
    if (Math.abs(x) > host.W / 2 * host.KM - 0.2 || Math.abs(z) > host.H / 2 * host.KM - 0.2) return false;
    return landM(x, z) >= 0.35;
  };

  // — bâtiments (cercle contre rectangle orienté) —
  function refreshBuildings(x, z) {
    if (Math.hypot(x - st.bCenter[0], z - st.bCenter[1]) < 0.12) return;
    st.bCenter = [x, z];
    const px = x / host.KM + host.W / 2, py = z / host.KM + host.H / 2, tx = Math.floor(px / 32), ty = Math.floor(py / 32);
    const list = [];
    for (let i = tx - 1; i <= tx + 1; i++) for (let j = ty - 1; j <= ty + 1; j++) {
      const tile = host.kwGeoTiles.get(i + ':' + j);
      if (!tile) continue;
      for (const id of tile.ids) {
        const [bx, by, w, d, a] = host.kwGeoRecord(id);
        const cx = (bx - host.W / 2) * host.KM, cz = (by - host.H / 2) * host.KM;
        if (Math.hypot(cx - x, cz - z) < 0.40) list.push([cx, cz, w, d, a, Math.cos(a), Math.sin(a)]);
      }
    }
    st.buildings = list;
  }
  function pushOut(x, z, r) {
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const b of st.buildings) {
        const [cx, cz, w, d, , co, si] = b;
        const dx = x - cx, dz = z - cz;
        if (Math.abs(dx) > w + d + r || Math.abs(dz) > w + d + r) continue;
        const lx = dx * co - dz * si, lz = dx * si + dz * co;
        const hx = w / 2 + r, hz = d / 2 + r;
        if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
          const px = hx - Math.abs(lx), pz = hz - Math.abs(lz);
          let nlx = lx, nlz = lz;
          if (px < pz) nlx = Math.sign(lx || 1) * hx; else nlz = Math.sign(lz || 1) * hz;
          x = cx + nlx * co + nlz * si; z = cz - nlx * si + nlz * co;
          moved = true;
        }
      }
      if (!moved) break;
    }
    return [x, z];
  }

  function nearestRoadPoint(x, z, maxD = 0.5) {
    let best = null, bd = 1e9;
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const edges = host.kwNearbyRoads({ x: x + ix * 0.5, z: z + iz * 0.5 });
      for (const e of edges) {
        if (['motorway', 'trunk', 'motorway_link', 'trunk_link'].includes(e.highway) || e.kind === 'bridge' || e.kind === 'tunnel') continue;
        const [a, b] = e, dx = b.x - a.x, dz = b.z - a.z;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        const px = a.x + t * dx, pz = a.z + t * dz, d = Math.hypot(px - x, pz - z);
        if (d < bd && d < maxD) { bd = d; best = { x: px, z: pz, yaw: Math.atan2(dx, dz) }; }
      }
    }
    return best;
  }

  function placeToWorld(id) {
    const v = host.xyz(...host.geo(id));
    return { x: v.x, z: v.z };
  }
  function teleportTo(x, z, yaw) {
    // trouve de la terre ferme si le point tombe en mer
    if (!walkable(x, z)) {
      let found = false;
      for (let r = 0.1; r < 4 && !found; r += 0.1) for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r;
        if (landM(tx, tz) > 4) { x = tx; z = tz; found = true; break; }
      }
    }
    const rp = nearestRoadPoint(x, z, 0.45);
    if (rp) { x = rp.x; z = rp.z; if (yaw === undefined) yaw = rp.yaw; }
    st.bCenter = [1e9, 1e9]; refreshBuildings(x, z);
    [x, z] = pushOut(x, z, 0.0004);
    st.x = x; st.z = z; st.yaw = yaw === undefined ? st.yaw : yaw; st.speed = 0; st.lastGroundY = null;
    st.y = groundAt(x, z);
    st.camTarget = null; st.camSnap = true;   // la caméra saute au nouvel endroit
    if (!st.camInit || yaw !== undefined) st.camAz = st.yaw;      // caméra derrière le personnage
    place();
  }

  function buildCharacter() {
    if (st.human) { st.human.root.parent && st.human.root.parent.remove(st.human.root); st.human.dispose(); }
    const T = host.T, base = CHARS[st.who];
    st.human = buildHuman(T, { ...base, skin: SKINS[st.skin] });
    st.human.root.scale.setScalar(0.001);           // mètres → unités KwWorld (km)
    st.human.root.frustumCulled = false;
    st.human.root.traverse(o => { o.frustumCulled = false; });
    host.s.add(st.human.root);
    place();
  }
  function place() {
    if (!st.human) return;
    st.human.root.position.set(st.x, st.y, st.z);
    st.human.root.rotation.y = st.yaw;
  }

  // — entrées —
  function inputVector() {
    let ix = 0, iy = 0;
    const k = st.keys;
    if (k.has('KeyW') || k.has('KeyZ') || k.has('ArrowUp')) iy += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iy -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    if (k.has('KeyA') || k.has('KeyQ') || k.has('ArrowLeft')) ix -= 1;
    let m = Math.hypot(ix, iy);
    if (m > 0) { ix /= m; iy /= m; m = 1; }
    if (st.joy.on) { ix = st.joy.x; iy = st.joy.y; m = Math.min(1, Math.hypot(ix, iy)); }
    return { ix, iy, m, run: st.runMode || k.has('ShiftLeft') || k.has('ShiftRight') };
  }

  // — simulation —
  const WALK_V = 1.5, RUN_V = 3.8;
  function step(dt) {
    st.t += dt;
    const inp = inputVector();
    const az = st.camAz;
    const fx = -Math.sin(az), fz = -Math.cos(az), rx = Math.cos(az), rz = -Math.sin(az);
    let wx = rx * inp.ix + fx * inp.iy, wz = rz * inp.ix + fz * inp.iy;
    const wl = Math.hypot(wx, wz);
    let target = 0;
    if (inp.m > 0.08 && wl > 1e-6) {
      wx /= wl; wz /= wl;
      const wantYaw = Math.atan2(wx, wz);
      const err = wrapAngle(wantYaw - st.yaw);
      const rate = lerp(9, 5, clamp(st.speed / 3, 0, 1));
      st.yaw = wrapAngle(st.yaw + clamp(err, -rate * dt, rate * dt));
      const vmax = inp.run ? RUN_V : WALK_V;
      target = vmax * clamp((inp.m - 0.08) / 0.6, 0, 1) * Math.max(0, Math.cos(err)) ** 1.5;
      // fonction de Tobler : vitesse selon la pente dans la direction de marche
      const S = slopeAlong(st.x, st.z, Math.sin(st.yaw), Math.cos(st.yaw));
      st.slope = S;
      target *= clamp(Math.exp(-3.5 * (Math.abs(S + 0.05) - 0.05)), 0.12, 1.12);
      if (S > 1.3) target = 0;
    }
    const acc = target > st.speed ? 2.6 : 4.5;
    st.speed += clamp(target - st.speed, -acc * dt, acc * dt);
    if (st.speed < 0.01 && target === 0) st.speed = 0;
    // déplacement (1 m = 0,001 unité)
    if (st.speed > 0) {
      const d = st.speed * dt * 0.001;
      let nx = st.x + Math.sin(st.yaw) * d, nz = st.z + Math.cos(st.yaw) * d;
      refreshBuildings(nx, nz);
      let blocked = !walkable(nx, nz);
      if (!blocked) {
        const S = slopeAlong(nx, nz, Math.sin(st.yaw), Math.cos(st.yaw));
        if (Math.abs(S) > 1.35) blocked = true;
      }
      if (blocked) {
        // glisse le long du bord : essaie chaque axe
        const tryX = st.x + Math.sin(st.yaw) * d, tryZ = st.z + Math.cos(st.yaw) * d;
        if (walkable(tryX, st.z)) { nx = tryX; nz = st.z; blocked = false; }
        else if (walkable(st.x, tryZ)) { nx = st.x; nz = tryZ; blocked = false; }
        else { nx = st.x; nz = st.z; st.speed *= 0.5; }
      }
      const r = pushOut(nx, nz, 0.0003);
      // si le corps heurte un bâtiment de plein fouet, il ralentit
      const slide = Math.hypot(r[0] - nx, r[1] - nz);
      if (slide > d * 0.5) st.speed *= 0.85;
      st.x = r[0]; st.z = r[1];
    } else refreshBuildings(st.x, st.z);
    // sol (lissé : marches de trottoir, ressauts de maillage)
    const gy = groundAt(st.x, st.z);
    if (st.lastGroundY === null) st.y = gy; else st.y += (gy - st.y) * Math.min(1, 14 * dt);
    st.lastGroundY = gy;
    st.altitude = Math.max(0, groundRaw(st.x, st.z) / host.EX * 1000);
    // cycle de marche : avance avec la cadence réelle
    const cad = cadence(st.speed);
    const amp = smooth(0.05, 0.9, st.speed);
    st.phase = (st.phase + cad * 0.5 * dt * (amp > 0.01 ? 1 : 0.2)) % 1;
    const run = smooth(2.0, 2.9, st.speed);
    const slopeAng = Math.atan(st.slope);
    st.lean = clamp(slopeAng * 0.45, -0.12, 0.28);
    const gy0 = groundRaw(st.x, st.z);
    poseHuman(st.human, {
      phase: st.phase, amp, run, speed: st.speed, t: st.t, lean: st.lean, pelvisPitch: 0
    }, (wx2, wz2) => (groundRaw(wx2, wz2) - gy0) * 1000);
    place();
    // ombre de contact collée au sol
    st.human.shadow.position.y = 0.012;
    updateHUD();
  }

  // — caméra —
  function camGuard() {
    host.az = st.camAz; host.elev = st.camElev; host.dist = st.camDist * 0.001;
    const hh = st.human.H;
    host.worldTarget.set(st.x, st.y + 0.001 * hh * 0.72, st.z);
  }
  function camPlace() {
    const T = host.T, c = host.c, hh = st.human.H;
    const tgt = new T.Vector3(st.x, st.y + 0.001 * hh * 0.72, st.z);
    if (!st.camTarget) st.camTarget = tgt.clone(); else st.camTarget.lerp(tgt, 0.35);
    const d = st.camDist * 0.001;
    const ce = Math.cos(st.camElev), se = Math.sin(st.camElev);
    let px = st.camTarget.x + d * ce * Math.sin(st.camAz), pz = st.camTarget.z + d * ce * Math.cos(st.camAz);
    let py = st.camTarget.y + d * se;
    const g = groundAt(px, pz) + 0.0006;                  // la caméra reste à au moins 60 cm du sol
    if (py < g) py = g;
    c.position.set(px, py, pz);
    c.lookAt(st.camTarget.x, st.camTarget.y + 0.0001, st.camTarget.z);
    if (Math.abs(c.near - 0.0004) > 1e-9 || c.far !== 14 || Math.abs(c.fov - 55) > 1e-6) { c.near = 0.0004; c.far = 14; c.fov = 55; c.updateProjectionMatrix(); }
  }

  // — interface —
  const css = `
  #kwWalkerHud{position:fixed;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;z-index:50;font:600 14px system-ui,sans-serif}
  #kwWalkerHud .bar{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;max-width:min(96vw,720px);padding:8px 10px;border-radius:16px;background:#102b36e8;border:1px solid #ffffff24;box-shadow:0 10px 30px #0006;backdrop-filter:blur(10px);pointer-events:auto}
  #kwWalkerHud button,#kwWalkerHud select{margin:0;padding:10px 14px;min-height:42px;border:0;border-radius:11px;background:#e8f0e9;color:#173b38;font:inherit;touch-action:manipulation}
  #kwWalkerHud button.on{background:#f5c780}
  #kwWalkerHud button.go{background:#2f8a6a;color:#fff}
  #kwWalkerHud button.quit{background:#c2503f;color:#fff}
  #kwWalkerHud .sw{display:flex;gap:6px;align-items:center;padding:0 4px}
  #kwWalkerHud .sw i{width:26px;height:26px;border-radius:50%;border:3px solid #fff3;display:block;cursor:pointer;touch-action:manipulation}
  #kwWalkerHud .sw i.on{border-color:#f5c780}
  #kwWalkerInfo{position:fixed;top:calc(14px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:8px 14px;border-radius:14px;background:#102b36d0;color:#e8f0e9;font:600 13px system-ui,sans-serif;z-index:50;pointer-events:none;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}
  #kwWalkerCredit{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));font:11px system-ui,sans-serif;color:#dfeee9;opacity:.8;z-index:50;pointer-events:none;text-align:right;max-width:34vw}
  #kwWalkerStart{position:fixed;right:calc(10px + env(safe-area-inset-right));top:50%;transform:translateY(-50%);z-index:50;width:76px;min-height:76px;padding:8px 6px;border:0;border-radius:38px;background:#2f8a6a;color:#fff;font:700 13px/1.15 system-ui,sans-serif;box-shadow:0 8px 24px #0006;touch-action:manipulation}
  #kwJoyBase,#kwJoyKnob{position:fixed;border-radius:50%;pointer-events:none;display:none;z-index:49}
  #kwJoyBase{width:124px;height:124px;border:3px solid #ffffff55;background:#ffffff14}
  #kwJoyKnob{width:56px;height:56px;background:#f5c780cc;border:3px solid #fff8}
  @media (max-width:760px){#kwWalkerHud button,#kwWalkerHud select{padding:9px 11px;font-size:13px}#kwWalkerCredit{display:none}#kwWalkerInfo{top:calc(58px + env(safe-area-inset-top));max-width:92vw}}
  `;
  function buildUI() {
    const style = document.createElement('style'); style.textContent = css; document.head.append(style);
    const start = document.createElement('button'); start.id = 'kwWalkerStart'; start.type = 'button';
    start.innerHTML = '<span style="font-size:24px;display:block">🚶</span>Marcher'; start.setAttribute('aria-label','Marcher sur l’île'); start.onclick = () => enter();
    document.body.append(start);
    const hud = document.createElement('div'); hud.id = 'kwWalkerHud'; hud.style.display = 'none';
    hud.innerHTML = '<div class="bar">' +
      '<button type="button" data-a="gait">Marche</button>' +
      '<button type="button" data-a="who">Homme</button>' +
      '<span class="sw" data-a="skin"></span>' +
      '<select data-a="place" aria-label="Aller à"></select>' +
      '<button type="button" data-a="go" class="go">Aller</button>' +
      '<button type="button" data-a="quit" class="quit">Quitter</button></div>';
    document.body.append(hud);
    const info = document.createElement('div'); info.id = 'kwWalkerInfo'; info.style.display = 'none'; document.body.append(info);
    const credit = document.createElement('div'); credit.id = 'kwWalkerCredit'; credit.style.display = 'none';
    credit.textContent = '© OpenStreetMap contributors (ODbL)'; document.body.append(credit);
    const jb = document.createElement('div'); jb.id = 'kwJoyBase'; const jk = document.createElement('div'); jk.id = 'kwJoyKnob';
    document.body.append(jb, jk);
    const sw = hud.querySelector('.sw');
    SKINS.forEach((c, i) => { const e = document.createElement('i'); e.style.background = '#' + c.toString(16).padStart(6, '0'); e.dataset.i = i; e.title = 'Teint ' + (i + 1); sw.append(e); });
    const sel = hud.querySelector('select');
    for (const id of Object.keys(host.places)) { const o = document.createElement('option'); o.value = id; o.textContent = id.replace(/-/g, ' '); sel.append(o); }
    sel.value = 'saint-denis';
    hud.addEventListener('click', e => {
      const t = e.target.closest('[data-a],i'); if (!t) return;
      if (t.tagName === 'I') { st.skin = Number(t.dataset.i); st.human.setSkin(SKINS[st.skin]); syncUI(); return; }
      const a = t.dataset.a;
      if (a === 'gait') { st.runMode = !st.runMode; syncUI(); }
      else if (a === 'who') { st.who = st.who === 'homme' ? 'femme' : 'homme'; buildCharacter(); syncUI(); }
      else if (a === 'go') { const p = placeToWorld(sel.value); teleportTo(p.x, p.z); }
      else if (a === 'quit') exit();
    });
    st.hudEls = { start, hud, info, credit, jb, jk, sel };
  }
  function syncUI() {
    const { hud } = st.hudEls;
    const g = hud.querySelector('[data-a=gait]'); g.textContent = st.runMode ? 'Course' : 'Marche'; g.classList.toggle('on', st.runMode);
    hud.querySelector('[data-a=who]').textContent = st.who === 'homme' ? 'Homme' : 'Femme';
    hud.querySelectorAll('.sw i').forEach(e => e.classList.toggle('on', Number(e.dataset.i) === st.skin));
  }
  function updateHUD() {
    if (!st.hudEls) return;
    const now = performance.now();
    if (now - st.nearestT > 700) {
      st.nearestT = now;
      let best = '', bd = 1e9;
      for (const id of Object.keys(host.places)) {
        if (!st.placesPx) st.placesPx = {};
        const p = st.placesPx[id] || (st.placesPx[id] = placeToWorld(id));
        const d = Math.hypot(p.x - st.x, p.z - st.z); if (d < bd) { bd = d; best = id; }
      }
      st.nearest = best.replace(/-/g, ' ') + (bd > 0.4 ? ' · à ' + (bd < 10 ? bd.toFixed(1) : Math.round(bd)) + ' km' : '');
    }
    st.hudEls.info.textContent = 'Altitude ' + Math.round(st.altitude) + ' m · ' + (st.speed * 3.6).toFixed(1).replace('.', ',') + ' km/h · près de ' + st.nearest;
  }

  // — événements —
  function bindInput() {
    const el = host.el;
    const keyDown = e => { if (!st.active) return; if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Escape') { exit(); return; } if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); st.keys.add(e.code); };
    const keyUp = e => st.keys.delete(e.code);
    window.addEventListener('keydown', keyDown); window.addEventListener('keyup', keyUp); window.addEventListener('blur', () => st.keys.clear());
    const ptr = new Map(); let pinch = 0;
    el.addEventListener('pointerdown', e => {
      if (!st.active) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const rect = el.getBoundingClientRect();
      const left = (e.clientX - rect.left) < rect.width * 0.5;
      const role = e.pointerType === 'touch' && left && !st.joy.on ? 'move' : 'look';
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, role, ox: e.clientX, oy: e.clientY });
      if (role === 'move') { st.joy.on = true; st.joy.x = st.joy.y = 0; const { jb, jk } = st.hudEls; jb.style.display = jk.style.display = 'block'; jb.style.left = (e.clientX - 62) + 'px'; jb.style.top = (e.clientY - 62) + 'px'; jk.style.left = (e.clientX - 28) + 'px'; jk.style.top = (e.clientY - 28) + 'px'; }
      pinch = 0;
    }, { passive: false });
    el.addEventListener('pointermove', e => {
      if (!st.active) return;
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (p.role === 'move') {
        const R = 56; let jx = e.clientX - p.ox, jy = e.clientY - p.oy; const m = Math.hypot(jx, jy);
        if (m > R) { jx *= R / m; jy *= R / m; }
        st.joy.x = jx / R; st.joy.y = -jy / R;                      // glisser vers le haut = avancer
        st.hudEls.jk.style.left = (p.ox + jx - 28) + 'px'; st.hudEls.jk.style.top = (p.oy + jy - 28) + 'px';
      } else {
        const looks = [...ptr.values()].filter(q => q.role === 'look');
        p.x = e.clientX; p.y = e.clientY;
        if (looks.length === 2) { const d = Math.hypot(looks[0].x - looks[1].x, looks[0].y - looks[1].y); if (pinch && d) st.camDist = clamp(st.camDist * pinch / d, 1.8, 40); pinch = d; }
        else { st.camAz -= dx * 0.0065; st.camElev = clamp(st.camElev + dy * 0.0045, 0.04, 1.35); }
        return;
      }
      p.x = e.clientX; p.y = e.clientY;
    }, { passive: true });
    const up = e => {
      const p = ptr.get(e.pointerId); if (!p) return;
      if (p.role === 'move') { st.joy.on = false; st.joy.x = st.joy.y = 0; st.hudEls.jb.style.display = st.hudEls.jk.style.display = 'none'; }
      ptr.delete(e.pointerId); pinch = 0;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('wheel', e => { if (!st.active) return; e.preventDefault(); st.camDist = clamp(st.camDist * Math.exp(e.deltaY * 0.001), 1.8, 40); }, { passive: false });
  }

  // — entrer / sortir —
  function enter(opts = {}) {
    if (st.active) return;
    const T = host.T, c = host.c;
    st.saved = { az: host.az, elev: host.elev, dist: host.dist, target: host.worldTarget.clone(), fov: c.fov, near: c.near, far: c.far };
    st.active = true; host.active = true;
    // interface réduite à ce qui sert au jeu
    st.hudOff = [];
    for (const n of document.body.children) {
      if (n === host.el || ['kwWalkerHud', 'kwWalkerInfo', 'kwWalkerCredit', 'kwWalkerStart', 'kwJoyBase', 'kwJoyKnob'].includes(n.id) || n.tagName === 'STYLE' || n.tagName === 'SCRIPT') continue;
      st.hudOff.push([n, n.style.display]); n.style.display = 'none';
    }
    const { start, hud, info, credit } = st.hudEls;
    start.style.display = 'none'; hud.style.display = 'flex'; info.style.display = 'block'; credit.style.display = 'block';
    if (!st.human) buildCharacter(); else host.s.add(st.human.root);
    // point de départ : là où se trouvait la caméra si c'est sur la terre ferme, sinon la commune choisie
    let sx = host.worldTarget.x, sz = host.worldTarget.z;
    if (opts.place || !(host.dist < 40 && landM(sx, sz) > 3)) { const p = placeToWorld(opts.place || st.hudEls.sel.value); sx = p.x; sz = p.z; }
    st.camInit = false;
    st.camTarget = null;
    teleportTo(sx, sz);
    st.camInit = true;
    st.camElev = 0.30; st.camDist = 4.8;
    st.lastT = -1;
    st.human.shadow.visible = true;
    host.tick = tick; host.guard = camGuard; host.camera = camPlace;
    syncUI();
    host.draw();
  }
  function exit() {
    if (!st.active) return;
    st.active = false; host.active = false;
    for (const [n, d] of st.hudOff) n.style.display = d;
    const { start, hud, info, credit, jb, jk } = st.hudEls;
    start.style.display = 'block'; hud.style.display = 'none'; info.style.display = 'none'; credit.style.display = 'none'; jb.style.display = jk.style.display = 'none';
    st.joy.on = false; st.keys.clear();
    if (st.human) host.s.remove(st.human.root);
    const c = host.c, s = st.saved;
    host.az = s.az; host.elev = s.elev; host.dist = s.dist; host.worldTarget.copy(s.target);
    c.fov = s.fov; c.near = s.near; c.far = s.far; c.updateProjectionMatrix();
    host.draw();
  }
  function tick(elapsed) {
    if (!st.active) return;
    if (st.lastT < 0) { st.lastT = elapsed; return; }
    let dt = elapsed - st.lastT; st.lastT = elapsed;
    if (!(dt > 0)) return;
    step(Math.min(dt, 0.1));
  }

  // — API et banc d'essai —
  const api = {
    version: VERSION, enter, exit, teleport: (id) => { const p = placeToWorld(id); teleportTo(p.x, p.z); },
    setCharacter(who) { if (CHARS[who]) { st.who = who; if (st.human) buildCharacter(); if (st.hudEls) syncUI(); } },
    setSkin(i) { st.skin = clamp(i | 0, 0, SKINS.length - 1); if (st.human) st.human.setSkin(SKINS[st.skin]); if (st.hudEls) syncUI(); },
    setRun(v) { st.runMode = !!v; if (st.hudEls) syncUI(); },
    setInput(ix, iy) { st.joy.on = true; st.joy.x = ix; st.joy.y = iy; },
    clearInput() { st.joy.on = false; st.joy.x = st.joy.y = 0; },
    setCamera(az, elev, dist) { if (az !== undefined) st.camAz = az; if (elev !== undefined) st.camElev = elev; if (dist !== undefined) st.camDist = dist; },
    step(seconds, dt = 1 / 30) { const n = Math.max(1, Math.round(seconds / dt)); for (let i = 0; i < n; i++) step(dt); },
    state: () => ({ active: st.active, who: st.who, x: st.x, z: st.z, y: st.y, yaw: st.yaw, speed: st.speed, altitude: st.altitude, phase: st.phase, slope: st.slope, buildings: st.buildings.length }),
    _buildHuman: buildHuman, _poseHuman: poseHuman, _anthropometry: A, _walk: WALK, _run: RUN, _cadence: cadence, _chars: CHARS, _skins: SKINS
  };
  window.KwWalker = api;
  ready(h => { host = h; buildUI(); bindInput(); });
})();
