// Fèrm Péi · Kwélafé Production : la vue 3D (lot 1).
// Une couche three.js SOUS le dessin 2D du jeu. Même caméra (ox, oy, E), projection oblique : la hauteur remonte à l'écran
// comme dans le dessin, donc chaque toucher garde ses coordonnées de monde et la logique du jeu n'est pas touchée.
// Contenu du lot 1 : le sol peint du jeu (en texture), les arbres et les fleurs modélisés dans Blender pour les labos du
// Directeur d'effets (ARBRES3D, FLEURS3D), des ombres douces, une lumière qui suit le jour. Le reste (bâtiments, villageois,
// bêtes, parcelles) reste dessiné par-dessus et passe en 3D dans les lots suivants.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ARBRES3D } from './arbres3d-data.js';
import { FLEURS3D } from './fleurs3d-data.js';

const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function geo(D) {
  const P = new Int16Array(b64(D.pos).buffer), N = new Int8Array(b64(D.nor).buffer), C = b64(D.col), I = new Uint16Array(b64(D.idx).buffer);
  const pos = new Float32Array(P.length), nor = new Float32Array(N.length), col = new Float32Array(C.length);
  for (let i = 0; i < P.length; i++) pos[i] = P[i] / 20000;
  for (let i = 0; i < N.length; i++) nor[i] = N[i] / 127;
  for (let i = 0; i < C.length; i++) col[i] = Math.pow(C[i] / 255, 2.2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

// espèce du jeu -> modèle des labos et hauteur voulue (en unités du monde, pour s = 1)
const ESPECES = {
  cocotier: ['a', 'cocotier', 200], manguier: ['a', 'manguier', 125], filao: ['a', 'cryptomeria', 165], tamarin: ['a', 'tamarin', 175],
  eucalyptus: ['a', 'cryptomeria', 210], letchi: ['a', 'letchi', 115], vacoa: ['a', 'vacoa', 105], flamboyant: ['f', 'flamboyant', 150],
  buisson: ['f', 'hibiscus', 48], bananier: ['a', 'vacoa', 95],
};
const CELLULE = 500, RANG = 250;

export function creer({ parent, avant, MW, MH, fond, decor, arbres = true, iso = false, HOR = 0 }) {
  // iso : vraie vue isométrique 2:1 (caméra orthographique à 30°, 45° d'azimut) ; sinon l'ancienne projection oblique
  const KI = Math.SQRT1_2, RG = iso ? 400 : RANG, prof = (x, y) => iso ? x + y : y;
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setClearColor(0x8eaf65, iso ? 0 : 1);
  const cv = R.domElement; cv.id = 'vue3d'; cv.style.cssText = 'position:absolute;inset:0;pointer-events:none;touch-action:none';
  parent.insertBefore(cv, avant);
  const scene = new THREE.Scene(), sceneObj = new THREE.Scene();
  const RB = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); RB.setClearColor(0x000000, 0);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 14000);
  const soleil = new THREE.DirectionalLight(0xfff0d0, 2.1), soleil2 = soleil.clone(); soleil.position.set(-400, 900, -300); soleil2.position.copy(soleil.position); scene.add(soleil); sceneObj.add(soleil2);
  const ciel = new THREE.HemisphereLight(0xcfe8ff, 0x6a8a48, 1.15), ciel2 = ciel.clone(); scene.add(ciel); sceneObj.add(ciel2);

  // sol : le fond peint du jeu, tel quel (même rendu qu'en 2D)
  const tex = new THREE.CanvasTexture(fond); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const haut = iso ? MH - HOR : MH; if (iso) { tex.repeat.set(1, haut / MH); tex.offset.set(0, 0); }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(MW, haut), new THREE.MeshBasicMaterial({ map: tex, depthWrite: false, toneMapped: false }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(MW / 2, 0, iso ? (HOR + MH) / 2 : MH / 2); sol.renderOrder = -2; scene.add(sol);
  let texFaite = false;

  // arbres et fleurs : une pile d'instances par espèce et par cellule de carte (le moteur écarte les cellules hors écran)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  const geos = new Map(), ombres = [];
  const gde = (k, nom) => { const c = k + nom; if (!geos.has(c)) geos.set(c, geo((k === 'a' ? ARBRES3D : FLEURS3D)[nom])); return geos.get(c); };
  const groupes = new Map(); let nb = 0;
  for (const d of decor) {
    if (!arbres) { ombres.push({ x: d.x, y: d.y, r: 36 * d.s * (d.t === 'buisson' ? 0.45 : 1) }); continue; } // les arbres sont des images, seule leur ombre reste ici
    const e = ESPECES[d.t] || ESPECES.manguier, g = gde(e[0], e[1]), H = (e[0] === 'a' ? ARBRES3D : FLEURS3D)[e[1]].H || 1;
    const cle = e[0] + e[1] + ':' + Math.floor(d.x / CELLULE) + ':' + Math.floor(prof(d.x, d.y) / RG);
    if (!groupes.has(cle)) groupes.set(cle, { g, liste: [], rang: Math.floor(prof(d.x, d.y) / RG) });
    groupes.get(cle).liste.push({ d, k: (e[2] * d.s) / H, r: ((d.x * 7.13 + d.y * 3.31) % 6.28) });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const rangs = new Map();
  for (const { g, liste, rang } of groupes.values()) {
    const im = new THREE.InstancedMesh(g, mat, liste.length), vol = new THREE.Box3();
    liste.forEach(({ d, k, r }, i) => { q.setFromAxisAngle(Y, r); s3.set(k, k, k); p3.set(d.x, 0, d.y); m4.compose(p3, q, s3); im.setMatrixAt(i, m4); vol.expandByPoint(p3); ombres.push({ x: d.x, y: d.y, r: 36 * d.s * (d.t === 'buisson' ? 0.45 : 1) }); });
    vol.expandByScalar(260); im.boundingSphere = vol.getBoundingSphere(new THREE.Sphere()); im.frustumCulled = true; sceneObj.add(im); if (!rangs.has(rang)) rangs.set(rang, []); rangs.get(rang).push(im); nb += liste.length;
  }
  // ombres douces au sol (ellipses sombres), décalées à l'opposé du soleil
  const co = document.createElement('canvas'); co.width = co.height = 64; { const c = co.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(20,30,10,.55)'); gr.addColorStop(1, 'rgba(20,30,10,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }
  const tOmbre = new THREE.CanvasTexture(co);
  const ombreMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tOmbre, transparent: true, depthWrite: false, toneMapped: false }), Math.max(1, ombres.length));
  const QX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), QY = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0);
  // ombres : sans KwFX Ombres (ou ?ombres=0), l'ancienne ellipse décalée ; sinon le soleil de La Réunion à l'heure du jeu
  const poserOmbres = (dx, dz, allonge, opa) => {
    const th = -Math.atan2(dz, dx); QY.setFromAxisAngle(YY, th); q.copy(QY).multiply(QX);
    ombres.forEach((o, i) => { s3.set(o.r * (1.5 + 1.1 * allonge), o.r * 1.5, 1); p3.set(o.x + dx * o.r * (0.2 + 0.55 * allonge), 0.5, o.y + dz * o.r * (0.2 + 0.55 * allonge)); m4.compose(p3, q, s3); ombreMesh.setMatrixAt(i, m4); });
    ombreMesh.instanceMatrix.needsUpdate = true; ombreMesh.material.opacity = opa; ombreMesh.visible = opa > 0.02;
  };
  poserOmbres(0.95, 0.31, 0, 1);
  ombreMesh.renderOrder = -1; ombreMesh.frustumCulled = false; scene.add(ombreMesh);

  // KwFX Textures : relief des matières de La Réunion (tôle, enduit, bois) en niveaux de gris normalisés ; la couleur reste celle du style du jeu
  const tuiles = new Map();
  const tuile = (nom, rep) => {
    const KT = non('textures') ? null : window.KwFX_TEXTURES; if (!KT) return null;
    const cle = nom + rep; if (tuiles.has(cle)) return tuiles.get(cle);
    let t = null;
    try {
      const img = KT.generer(nom, { taille: 128, graine: 7 }), d = img.data, n = img.w * img.h, g = new Uint8Array(n * 4); let s = 0;
      for (let i = 0; i < n; i++) s += 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
      const m = s / n || 1, k = 215 / m;
      for (let i = 0; i < n; i++) { const l = Math.max(0, Math.min(255, (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) * k)); g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = l; g[i * 4 + 3] = 255; }
      t = new THREE.DataTexture(g, img.w, img.h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.repeat.set(rep, rep); t.needsUpdate = true;
    } catch (x) { console.warn('KwFX Textures : ' + nom + ' indisponible', x); }
    tuiles.set(cle, t); return t;
  };
  const MATIERES_KAZ = { kw_toit: ['tole-rouge', 5], kw_mur: ['bois-peint-blanc', 3], kw_boiserie: ['bois-vieilli', 3], kw_volet: ['bois-peint-vert', 3], kw_croix: ['bois-vieilli', 3] };
  let w = 0, h = 0, cy0 = 0, vh0 = 0, pr0 = 0, pr1 = 0, nuitKaz = -1; const kazOn = [], vitresKaz = [];
  // ----- Directeur d'effets : KwFX Ombres (soleil de La Réunion), KwFX Météo (une seule météo) et KwFX Textures (matières des kaz)
  // ?ombres=0, ?meteo=0 et ?textures=0 coupent chacun son module. La météo du jeu (S.meteo) reste la maîtresse : KwFX Météo la suit.
  const qp = new URLSearchParams(location.search), non = k => qp.get(k) === '0';
  const KO = non('ombres') ? null : window.KwFX_OMBRES, KM = non('meteo') ? null : window.KwFX_METEO;
  const TEMPS_JEU = { soleil: 'beau', nuages: 'nuageux', pluie: 'pluie', orage: 'orage', vent: 'alize' };
  let M = null, tempsM = null, tM = 0, cleOmbre = '', cleSol = '', info = { ombres: !!KO, meteo: !!KM, textures: 0, soleil: null, temps: null };
  const coulSol = new THREE.Color(), blanc = new THREE.Color(1, 1, 1), sunCol = new THREE.Color(), sunBas = new THREE.Color(0xffb878), sunHaut = new THREE.Color(0xfff0d0);
  function ambiance(a) {
    const heure = a.h == null ? 12 : a.h; let so = null, P = null, e = null;
    if (KM) {
      if (!M) M = KM.creer({ heure, jour: 355, echelle: 60, altitude: 0 });
      const t = a.cyc ? 'cyclone' : (TEMPS_JEU[a.m] || 'beau');
      if (t !== tempsM) { tempsM = t; M.forcer(t, { garder: true }); }
      M.regler({ heure, jour: 355 }); const n = performance.now(); M.avancer(Math.min(0.25, (n - tM) / 1000 || 0.016)); tM = n;
      e = M.etat(); P = KM.pour3d(e); info.temps = t;
    }
    if (KO) {
      so = KO.soleil({ heure, jour: 355 }); const el = so.elevation, dir = so.direction, hz = Math.hypot(dir[0], dir[2]) || 1;
      // le soleil du jeu vient de la direction réelle ; la nuit il reste très haut et faible (la lumière du jeu le baisse déjà)
      const hy = Math.max(dir[1], 0.2); soleil.position.set(dir[0] * 1000, hy * 1000, dir[2] * 1000); soleil2.position.copy(soleil.position);
      sunCol.copy(sunBas).lerp(sunHaut, Math.min(1, Math.max(0, el / 0.7))); soleil.color.copy(sunCol); soleil2.color.copy(sunCol);
      const diffus = P ? P.soleil.ombres : 1, l = Math.min(3, KO.longueur(1, Math.max(el, 0.12), 3)), t = KO.teinte(el);
      const cle = Math.round(heure * 4) + ':' + Math.round(diffus * 4);
      if (cle !== cleOmbre) { cleOmbre = cle; const opa = so.jourPlein ? Math.min(1, (0.35 + 0.9 * t.force) * (0.45 + 0.55 * diffus)) : 0; poserOmbres(-dir[0] / hz, -dir[2] / hz, l, opa); }
      info.soleil = { heure, elevation: +(el * 57.296).toFixed(1), azimut: +(so.azimut * 57.296).toFixed(0), longueur: +l.toFixed(2) };
    }
    if (P) {
      // sol mouillé et ciel couvert : le fond peint s'assombrit et prend une teinte plus froide, jamais plus de 18 %
      const mou = Math.min(1, e.sol), cou = Math.min(1, e.nuages), k = 1 - 0.14 * mou - 0.04 * cou, cle = Math.round(mou * 10) + ':' + Math.round(cou * 10);
      if (cle !== cleSol) { cleSol = cle; coulSol.setRGB(k * (1 - 0.03 * cou), k, k * (1 + 0.04 * cou)); sol.material.color.copy(coulSol); }
    }
    return P;
  }
  const rangsTries = [...rangs.keys()].sort((a, b) => a - b);
  return {
    nb, actif: true, canvas: cv, info: () => info,
    // rangs d'arbres visibles, du fond vers l'avant : seuil de profondeur et numéro de rang
    rangsVisibles() { const y0 = iso ? pr0 : cy0 - 320, y1 = iso ? pr1 : cy0 + vh0 + 80; return rangsTries.filter(r => (r + 1) * RG >= y0 && r * RG <= y1).map(r => ({ y: (r + 0.5) * RG, r })); },
    // dessine seulement ce rang dans le canevas des arbres, à recopier dans le dessin 2D au bon moment
    bande(r) { for (const [k, ms] of rangs) for (const m of ms) m.visible = k === r && (m.userData.kaz == null || kazOn[m.userData.kaz]); RB.render(sceneObj, cam); return RB.domElement; },
    // kaz créole du labo, posée sur les mêmes points que le dessin 2D (x centre, y pied, W largeur) ; l'image 2D n'est plus tracée tant qu'elle est prête
    kazPret: i => !!kazOn[i] && kazOn[i] !== 'attente',
    kazMontrer(i, on) { kazOn[i] = on; },
    async chargerKaz(url, lieux) {
      const gl = new GLTFLoader(); const src = window.__GLB && window.__GLB[url.split('/').pop()];
      const g = await new Promise((ok, ko) => src ? gl.parse(Uint8Array.from(atob(src), c => c.charCodeAt(0)).buffer, '', o => ok(o.scene), ko) : gl.load(url, o => ok(o.scene), undefined, ko));
      g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
      lieux.forEach((L, i) => {
        const k = L.W / sz.x, c = g.clone(true), pivot = new THREE.Group();
        c.position.set(-ct.x, -bb.min.y, -ct.z); pivot.add(c); pivot.scale.setScalar(k); pivot.position.set(L.x, 0, L.y); pivot.userData.kaz = i;
        pivot.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; } });
        sceneObj.add(pivot); const r = Math.floor(prof(L.x, L.y) / RG); if (!rangs.has(r)) { rangs.set(r, []); rangsTries.push(r); rangsTries.sort((p, q) => p - q); } rangs.get(r).push(pivot); kazOn[i] = true;
      });
      return { largeur: sz.x, hauteur: sz.y, profondeur: sz.z };
    },
    // kaz modelées dans Blender (Directeur d'effets, labo Kaz) : un modèle par style du jeu, couleurs du style, vitres allumées la nuit.
    // types[i] = nom du modèle pour la kaz i ; styles[i] = couleurs du dessin 2D ; le jardin et la cour du modèle sont retirés (le jeu les dessine).
    async chargerKazBlender(base, types, lieux, styles) {
      const gl = new GLTFLoader(), memo = {};
      const charger = t => memo[t] || (memo[t] = new Promise((ok, ko) => gl.load(base + 'kaz-' + t + '.glb', o => ok(o.scene), undefined, ko)));
      const vitres = []; let n = 0;
      await Promise.all(lieux.map(async (L, i) => {
        const g0 = await charger(types[i]); const g = g0.clone(true);
        for (const nom of ['jardin', 'vie']) { const x = g.getObjectByName(nom); if (x) x.parent.remove(x); }
        g.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3()), st = styles[i];
        const col = { kw_mur: st.mur, kw_toit: st.toit, kw_boiserie: st.bois, kw_volet: st.volet, kw_croix: st.bois };
        const mats = new Map();
        g.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material], nv = ms.map(m => { if (!mats.has(m)) { const c = m.clone(); c.side = THREE.DoubleSide; if (col[m.name]) { c.color.set(col[m.name]); const mt = MATIERES_KAZ[m.name], tx = mt && tuile(mt[0], mt[1]); if (tx) { c.map = tx; c.needsUpdate = true; info.textures++; } } if (m.name === 'kw_vitre' || m.name === 'kw_vitre_ouvert') { c.emissive = new THREE.Color(0xffc866); c.emissiveIntensity = 0; vitres.push(c); } mats.set(m, c); } return mats.get(m); }); o.material = Array.isArray(o.material) ? nv : nv[0]; });
        const k = L.W / sz.x, pivot = new THREE.Group(); g.position.set(-ct.x, -bb.min.y, -ct.z); pivot.add(g);
        pivot.scale.setScalar(k); pivot.position.set(L.x, 0, L.y); pivot.userData.kaz = i; sceneObj.add(pivot);
        if (KO) { const ct3 = KO.contact3d(THREE, { taille: 1, force: 0.45 }); ct3.scale.set(sz.x * 1.35, sz.z * 1.5, 1); ct3.position.set(0, 0.6 / k, sz.z * 0.04); pivot.add(ct3); }
        const r = Math.floor(prof(L.x, L.y) / RG); if (!rangs.has(r)) { rangs.set(r, []); rangsTries.push(r); rangsTries.sort((p, q) => p - q); } rangs.get(r).push(pivot); kazOn[i] = true; n++;
      }));
      vitresKaz.push(...vitres);
      return { kaz: n, vitres: vitres.length };
    },
    taille(W, H, dpr) { w = W; h = H; R.setPixelRatio(Math.min(dpr, 2)); R.setSize(W, H, false); RB.setPixelRatio(Math.min(dpr, 2)); RB.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px'; },
    // lum : 0 (nuit) à 1 (plein jour), pour teinter la lumière avec le jour
    rendre(ox, oy, E, W, H, lum = 1, fondPret = true, amb = null) {
      if (!texFaite && fondPret) { tex.needsUpdate = true; texFaite = true; }
      if (W !== w || H !== h) this.taille(W, H, R.getPixelRatio());
      const x0 = -ox / E, y0 = -oy / E, vw = W / E, vh = H / E; let cx = x0 + vw / 2, cz = y0 + vh / 2;
      cam.left = -vw / 2; cam.right = vw / 2; cam.top = vh / 2; cam.bottom = -vh / 2;
      if (iso) {
        // isométrique 2:1 : le point du sol sous le centre de l'écran, vu de 30° d'élévation, à 45° d'azimut (x vers la droite et le bas, z vers la gauche et le bas)
        const u = (W / 2 - ox) / (E * KI), v = (H / 2 - oy) / (E * KI * 0.5); cx = (u + v) / 2; cz = (v - u) / 2;
        cam.up.set(0, 1, 0); cam.position.set(cx + 6000 * 0.6124, 6000 * 0.5, cz + 6000 * 0.6124); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        pr0 = (-120 - oy) / (E * KI * 0.5); pr1 = (H + 300 - oy) / (E * KI * 0.5);
      } else {
        cam.up.set(0, 0, -1); cam.position.set(cx, 2000, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        // projection oblique : la hauteur remonte à l'écran (comme les dessins), la profondeur suit le bas de l'écran
        const el = cam.projectionMatrix.elements; el[9] = 1 / (vh / 2); el[13] += 2000 * el[9]; el[6] = 0.9 / (vh / 2);
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      const P = amb ? ambiance(amb) : null, fm = P ? 0.6 + 0.4 * P.soleil.intensite : 1;
      soleil.intensity = soleil2.intensity = (0.5 + 1.6 * lum) * fm; ciel.intensity = ciel2.intensity = (0.55 + 0.6 * lum) * (P ? 0.9 + 0.1 * P.ambiance.intensite : 1);
      const nuit = lum < 0.5 ? Math.round((1 - lum * 2) * 10) / 10 : 0; if (nuit !== nuitKaz && vitresKaz.length) { nuitKaz = nuit; for (const m of vitresKaz) m.emissiveIntensity = 1.5 * nuit; }
      R.render(scene, cam); cy0 = y0; vh0 = vh;
    },
  };
}
