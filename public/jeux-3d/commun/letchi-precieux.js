// =====================================================================
// Kwélafé Production - le Letchi précieux
// Le jeton des jeux Kwélafé : un letchi taillé comme un diamant.
// Chaque petite bosse de la peau du letchi devient une facette de rubis
// poli miroir ; la petite branche est en or. Les reflets viennent
// d'une lumière de bijoutier (pièce sombre, rampes très vives).
//
//   import { creerLetchiPrecieux, environnementBijoutier } from '../commun/letchi-precieux.js';
//   const letchi = creerLetchiPrecieux(THREE, { qualite: 2, envMap: environnementBijoutier(THREE, renderer) });   // 0 léger, 1 moyen, 2 beau
//   scene.add(letchi.objet);  ...  letchi.maj(dt);  ...  letchi.liberer();
// =====================================================================

/** Géométrie : sphère à facettes, chaque face relevée en petite pyramide (les bosses du letchi). */
function geometrieLetchi(THREE, detail, relief) {
  const base = new THREE.IcosahedronGeometry(1, detail).toNonIndexed();
  const p = base.attributes.position;
  const pts = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  // forme du letchi : un peu plus haut que large, épaules rondes, pointe douce en bas
  const forme = v => {
    const y = v.y;
    const large = 1 + 0.07 * y - 0.1 * Math.max(0, -y) * Math.max(0, -y);
    v.x *= large; v.z *= large; v.y *= 1.1;
    if (y > 0.82) v.y -= (y - 0.82) * 0.5; // petit creux autour de la queue
    return v;
  };
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    m.copy(a).add(b).add(c).divideScalar(3).normalize().multiplyScalar(1 + relief);
    const A = forme(a.clone()), B = forme(b.clone()), C = forme(c.clone()), M = forme(m.clone());
    pts.push(A.x, A.y, A.z, B.x, B.y, B.z, M.x, M.y, M.z);
    pts.push(B.x, B.y, B.z, C.x, C.y, C.z, M.x, M.y, M.z);
    pts.push(C.x, C.y, C.z, A.x, A.y, A.z, M.x, M.y, M.z);
  }
  base.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  // chaque facette a sa propre profondeur de rouge, comme dans une pierre taillée
  const teintes = [];
  for (let i = 0; i < pts.length / 9; i++) {
    const h = Math.sin(i * 12.9898) * 43758.5453, k = h - Math.floor(h);
    const r = 0.5 + k * 0.62, v = 0.42 + k * 0.7, bl = 0.5 + k * 0.75;
    for (let j = 0; j < 3; j++) teintes.push(r, v, bl);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(teintes, 3));
  g.computeVertexNormals(); // non indexée : une normale par facette, donc des reflets francs
  return g;
}

/**
 * Lumière de bijoutier : une pièce sombre avec quelques rampes très lumineuses.
 * C'est ce contraste (facettes noires, facettes blanches) qui fait briller une pierre taillée.
 * Renvoie une texture d'environnement à donner à la matière (envMap). À libérer avec .dispose().
 */
export function environnementBijoutier(THREE, renderer) {
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ color: 0x5a1230, side: THREE.BackSide })));
  const rampe = (couleur, force, l, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).multiplyScalar(force), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m);
  };
  rampe(0xffffff, 9, 9, 2.4, 0, 16, 5);       // grande rampe blanche au-dessus
  rampe(0xfff0d0, 7, 2.2, 12, 14, 4, 8);      // rampe chaude à droite
  rampe(0xbfe0ff, 6, 2.2, 12, -14, 3, 7);     // rampe froide à gauche
  rampe(0xff5f96, 5, 12, 4, 0, -12, 6);       // rebond rose par en dessous
  rampe(0xffffff, 7, 6, 1.4, -4, 10, -14);    // contre-jour
  rampe(0xff9ac0, 4, 3, 9, 12, -2, -10);
  // une couronne de petits points très vifs : ce sont les « feux » de la pierre
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.3, h = Math.sin(i * 2.4) * 9;
    const teinte = [0xffffff, 0xfff1c8, 0xffd0e0, 0xd8ecff][i % 4];
    rampe(teinte, 16 + (i % 3) * 6, 0.9 + (i % 2) * 0.5, 0.9, Math.cos(a) * 15, h, Math.sin(a) * 15);
  }
  const gen = new THREE.PMREMGenerator(renderer);
  const tex = gen.fromScene(sc, 0).texture;
  gen.dispose();
  sc.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
  return tex;
}

/**
 * Matière de pierre précieuse (rubis profond, poli miroir). envMap : la lumière de bijoutier.
 * couleursFacettes : false pour un modèle 3D qui n'a pas de couleur par facette (ex. le letchi GLB de Koup Koup).
 */
export function matiereLetchiPrecieux(THREE, qualite = 1, envMap = null, { couleursFacettes = true } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: 0xf02a5c,
    metalness: 0.72,
    roughness: 0.035,
    flatShading: true, vertexColors: couleursFacettes,
    envMap, envMapIntensity: envMap ? 1.25 : 2.6,
    clearcoat: 1, clearcoatRoughness: 0.0,
    iridescence: qualite >= 1 ? 0.5 : 0, iridescenceIOR: 2.0, iridescenceThicknessRange: [220, 560],
    specularIntensity: 1, specularColor: new THREE.Color(0xffffff),
    emissive: new THREE.Color(0xe01a52), emissiveIntensity: 0.2,
  });
}

/** Texture d'éclat en étoile à 4 branches, dessinée une fois. */
function textureEclat(THREE) {
  const t = 128, c = document.createElement('canvas'); c.width = c.height = t;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,240,245,.85)'); g.addColorStop(0.4, 'rgba(255,160,190,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, t, t);
  x.globalCompositeOperation = 'lighter';
  for (const [l, h] of [[t, 5], [5, t]]) {
    const r = x.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = r; x.fillRect((t - l) / 2, (t - h) / 2, l, h);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ajoute des éclats scintillants à n'importe quel objet (sert aussi au letchi lancé dans Koup Koup). */
export function ajouterEclats(THREE, cible, { nombre = 6, rayon = 1, taille = 0.5 } = {}) {
  const tex = textureEclat(THREE);
  const eclats = [];
  for (let i = 0; i < nombre; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    s.userData = { t: Math.random() * 3, duree: 0.5 + Math.random() * 0.6, pause: Math.random() * 1.6, taille: taille * (0.6 + Math.random() * 0.8) };
    s.renderOrder = 20;
    cible.add(s); eclats.push(s);
  }
  const placer = s => {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    s.position.set(r * Math.cos(a) * rayon, u * rayon * 1.05, r * Math.sin(a) * rayon);
  };
  eclats.forEach(placer);
  return {
    maj(dt) {
      for (const s of eclats) {
        const d = s.userData; d.t += dt;
        const k = (d.t - d.pause) / d.duree;
        if (k < 0) { s.material.opacity = 0; continue; }
        if (k >= 1) { d.t = 0; d.pause = 0.3 + Math.random() * 1.8; placer(s); s.material.opacity = 0; continue; }
        const f = Math.sin(k * Math.PI);
        s.material.opacity = f; s.scale.setScalar(d.taille * (0.4 + f)); s.material.rotation += dt * 1.5;
      }
    },
    liberer() { tex.dispose(); for (const s of eclats) { s.material.dispose(); s.removeFromParent(); } },
  };
}

/**
 * Le letchi précieux complet.
 * opts : qualite (0, 1, 2), eclats (nombre), tourne (vitesse de rotation en rad/s),
 *        envMap (texture de environnementBijoutier, conseillée)
 */
export function creerLetchiPrecieux(THREE, opts = {}) {
  const qualite = opts.qualite ?? 1;
  const objet = new THREE.Group();
  const pierre = new THREE.Mesh(geometrieLetchi(THREE, qualite >= 1 ? 2 : 1, qualite >= 1 ? 0.085 : 0.11), matiereLetchiPrecieux(THREE, qualite, opts.envMap || null));
  objet.add(pierre);

  // queue en or
  const or = new THREE.MeshPhysicalMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0x8a5a00, emissiveIntensity: 0.5, envMap: opts.envMap || null, envMapIntensity: 1.3 });
  const calice = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.12, 8), or); calice.position.y = 1.02; calice.rotation.x = Math.PI;
  const queue = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6), or); queue.position.set(0.03, 1.24, 0); queue.rotation.z = -0.16;
  // petite branche : un rameau court qui se sépare en deux brindilles, sans feuille
  const brin = (l, r1, r2, x, y, z, rz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 6), or); m.position.set(x, y, z); m.rotation.z = rz; return m; };
  const brin1 = brin(0.24, 0.022, 0.032, 0.14, 1.5, 0, -0.95);
  const brin2 = brin(0.18, 0.018, 0.026, -0.04, 1.52, 0.02, 0.55);
  objet.add(calice, queue, brin1, brin2);

  // halo rose qui pulse : on repère le letchi précieux du premier coup d'oeil (opts.halo: false pour l'enlever)
  let halo = null;
  if (opts.halo !== false) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,120,170,.75)'); g.addColorStop(0.35, 'rgba(255,70,130,.32)'); g.addColorStop(1, 'rgba(255,40,110,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
    halo.scale.setScalar(3.4); halo.renderOrder = -1; objet.add(halo);
  }
  const eclats = ajouterEclats(THREE, objet, { nombre: opts.eclats ?? (qualite >= 1 ? 7 : 4), rayon: 1.05, taille: opts.tailleEclats ?? 0.55 });
  let t = 0;
  const tourne = opts.tourne ?? 0.7;
  return {
    objet, pierre,
    maj(dt) {
      t += dt;
      objet.rotation.y += dt * tourne;
      pierre.material.emissiveIntensity = 0.2 + Math.sin(t * 2.2) * 0.06;
      if (halo) { const k = 0.5 + 0.5 * Math.sin(t * 3); halo.material.opacity = 0.45 + k * 0.35; halo.scale.setScalar(3.1 + k * 0.6); }
      eclats.maj(dt);
    },
    liberer() {
      eclats.liberer();
      if (halo) { halo.material.map.dispose(); halo.material.dispose(); }
      objet.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
      objet.removeFromParent();
    },
  };
}

// =====================================================================
// Diamant brisé : quand on coupe (ou touche) le letchi précieux
// =====================================================================

/**
 * Éclats de rubis et de cristal en 3D qui partent dans tous les sens, tournent, retombent et s'effacent.
 * briserLetchi(THREE, scene, centre (Vector3), { envMap, echelle, qualite, direction (Vector3 du geste) })
 * Option retour : cible () => Vector3 (position du compteur de letchis dans la scène) et
 * onArrivee(arrives, total) : après l'explosion, tous les éclats filent vers le compteur.
 * Renvoie { maj(dt) -> true tant que l'effet vit, liberer() }.
 */
export function briserLetchi(THREE, scene, centre, opts = {}) {
  const qualite = opts.qualite ?? 1, echelle = opts.echelle ?? 1;
  const geo = new THREE.TetrahedronGeometry(1, 0);
  const rubis = matiereLetchiPrecieux(THREE, qualite, opts.envMap || null, { couleursFacettes: false });
  const cristal = new THREE.MeshPhysicalMaterial({ color: 0xffeef4, metalness: 0.85, roughness: 0.02, flatShading: true, envMap: opts.envMap || null, envMapIntensity: 1.6, clearcoat: 1, emissive: 0xff9cc0, emissiveIntensity: 0.25, transparent: true, opacity: 0.9 });
  const groupes = [[rubis, qualite > 0 ? 40 : 20], [cristal, qualite > 0 ? 20 : 10]].map(([mat, n]) => {
    const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.renderOrder = 15; scene.add(im);
    const morceaux = [];
    for (let i = 0; i < n; i++) {
      // direction au hasard, un peu plus vers le haut ; les éclats suivent aussi le sens du geste
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const v = new THREE.Vector3(r * Math.cos(a), u * 0.8 + 0.35, r * Math.sin(a) * 0.6).normalize().multiplyScalar(echelle * (3.5 + Math.random() * 6.5));
      if (opts.direction) v.addScaledVector(opts.direction, echelle * (Math.random() * 3));
      morceaux.push({
        p: centre.clone().add(v.clone().multiplyScalar(0.05)), v,
        q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)),
        axe: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), tour: 6 + Math.random() * 14,
        s: echelle * (0.1 + Math.random() * Math.random() * 0.22), vie: 0.9 + Math.random() * 0.8, t: 0,
        retour: 0.45 + Math.random() * 0.35, arrive: false,
      });
    }
    return { im, morceaux };
  });
  // étoiles d'éclat qui jaillissent
  const tex = textureEclat(THREE), etoiles = [];
  for (let i = 0; i < (qualite > 0 ? 12 : 6); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, color: i % 3 ? 0xffffff : 0xff8ab4 }));
    const a = Math.random() * Math.PI * 2;
    s.position.copy(centre); s.renderOrder = 22; scene.add(s);
    etoiles.push({ s, v: new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(echelle * (2 + Math.random() * 5)), vie: 0.35 + Math.random() * 0.4, t: 0, taille: echelle * (0.5 + Math.random() * 0.9) });
  }
  // grand éclair blanc rosé au point d'impact
  const eclair = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, color: 0xffd6e6 }));
  eclair.position.copy(centre); eclair.renderOrder = 23; scene.add(eclair);
  let te = 0;
  const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), dq = new THREE.Quaternion();
  let fini = false;
  const cible = opts.cible || null, total = groupes.reduce((n, g) => n + g.morceaux.length, 0);
  let arrives = 0;
  const vers = new THREE.Vector3();
  const effet = {
    maj(dt) {
      if (fini) return false;
      let vivant = false;
      for (const { im, morceaux } of groupes) {
        morceaux.forEach((m, i) => {
          m.t += dt;
          if (m.arrive) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); return; }
          let taille;
          if (cible && m.t > m.retour) {
            // retour vers le compteur : le morceau est aspiré de plus en plus vite
            vivant = true;
            vers.copy(cible()).sub(m.p);
            const d = vers.length(), vitesse = echelle * (6 + (m.t - m.retour) * 60);
            m.v.lerp(vers.normalize().multiplyScalar(vitesse), Math.min(1, dt * 7));
            m.p.addScaledVector(m.v, dt);
            m.q.multiply(dq.setFromAxisAngle(m.axe, m.tour * 1.6 * dt));
            taille = m.s * Math.max(0.35, Math.min(1, d / (echelle * 2.5)));
            if (d < echelle * 0.35 || m.t > m.retour + 2.2) { m.arrive = true; arrives++; if (opts.onArrivee) opts.onArrivee(arrives, total); }
          } else {
            const k = m.t / m.vie;
            if (!cible && k >= 1) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); return; }
            vivant = true;
            m.v.y -= 14 * echelle * dt; m.v.multiplyScalar(1 - 0.6 * dt);
            m.p.addScaledVector(m.v, dt);
            m.q.multiply(dq.setFromAxisAngle(m.axe, m.tour * dt));
            taille = cible ? m.s : m.s * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
          }
          m4.compose(m.p, m.q, sc.setScalar(taille)); im.setMatrixAt(i, m4);
        });
        im.instanceMatrix.needsUpdate = true;
      }
      cristal.emissiveIntensity = 0.25 + Math.random() * 0.5; // les éclats de cristal scintillent
      for (const e of etoiles) {
        e.t += dt; const k = e.t / e.vie;
        if (k >= 1) { e.s.visible = false; continue; }
        vivant = true;
        e.s.position.addScaledVector(e.v, dt);
        e.s.material.opacity = 1 - k; e.s.scale.setScalar(e.taille * (1 - k * 0.5)); e.s.material.rotation += dt * 4;
      }
      te += dt;
      if (te < 0.28) { vivant = true; const k = te / 0.28; eclair.material.opacity = 1 - k; eclair.scale.setScalar(echelle * (1.5 + k * 6)); } else eclair.visible = false;
      if (!vivant) effet.liberer();
      return vivant;
    },
    liberer() {
      if (fini) return; fini = true;
      for (const { im } of groupes) { scene.remove(im); im.dispose(); }
      geo.dispose(); rubis.dispose(); cristal.dispose(); tex.dispose();
      for (const e of etoiles) { scene.remove(e.s); e.s.material.dispose(); }
      scene.remove(eclair); eclair.material.dispose();
    },
  };
  return effet;
}

/**
 * Fissure de verre brisé dessinée sur l'écran, au point touché, qui s'efface en une seconde.
 * fissureEcran(x, y, { taille, parent })
 */
export function fissureEcran(x, y, opts = {}) {
  const taille = Math.round(opts.taille ?? 380), dpr = Math.min(2, window.devicePixelRatio || 1);
  const c = document.createElement('canvas');
  c.width = c.height = taille * dpr;
  c.style.cssText = `position:fixed;left:${x - taille / 2}px;top:${y - taille / 2}px;width:${taille}px;height:${taille}px;pointer-events:none;z-index:15`;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const cx = taille / 2, cy = taille / 2, R = taille / 2;
  const branches = 10 + Math.floor(Math.random() * 5), angles = [];
  for (let i = 0; i < branches; i++) angles.push((i + Math.random() * 0.6) / branches * Math.PI * 2);
  const trait = (largeur, couleur, flou) => { g.lineWidth = largeur; g.strokeStyle = couleur; g.shadowColor = couleur; g.shadowBlur = flou; };
  const chemins = [];
  // rayons en zigzag depuis le centre
  for (const a of angles) {
    const pts = [[cx, cy]]; let r = 0, ang = a;
    while (r < R * (0.6 + Math.random() * 0.4)) { r += R * (0.08 + Math.random() * 0.12); ang += (Math.random() - 0.5) * 0.35; pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); }
    chemins.push(pts);
  }
  // deux anneaux brisés qui relient les rayons
  for (const k of [0.22, 0.45]) {
    for (let i = 0; i < angles.length; i++) {
      if (Math.random() < 0.3) continue;
      const a1 = angles[i], a2 = angles[(i + 1) % angles.length] + (i + 1 === angles.length ? Math.PI * 2 : 0);
      const r1 = R * k * (0.85 + Math.random() * 0.3), r2 = R * k * (0.85 + Math.random() * 0.3);
      chemins.push([[cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1], [cx + Math.cos((a1 + a2) / 2) * (r1 + r2) / 2 * 1.04, cy + Math.sin((a1 + a2) / 2) * (r1 + r2) / 2 * 1.04], [cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2]]);
    }
  }
  const dessiner = () => { for (const pts of chemins) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); } };
  g.lineJoin = 'miter';
  trait(4, 'rgba(255,120,170,.55)', 14); dessiner();   // lueur rose
  trait(1.6, 'rgba(255,255,255,.95)', 4); dessiner();  // fêlure blanche
  // impact étoilé au centre
  const rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.18);
  rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(1, 'rgba(255,200,220,0)');
  g.shadowBlur = 0; g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 0.18, 0, Math.PI * 2); g.fill();
  (opts.parent || document.body).appendChild(c);
  const anim = c.animate([{ opacity: 1, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)', offset: 0.12 }, { opacity: 0, transform: 'scale(1.06)' }], { duration: opts.duree ?? 1000, easing: 'ease-out' });
  anim.onfinish = () => c.remove();
  return c;
}

const bruitsBlancs = new WeakMap();
/**
 * Son du diamant brisé, propre au letchi précieux (fabriqué en direct, aucune voix) :
 * craquement de cristal, éclats qui tintent en retombant, puis trois petites notes de trésor.
 * sonDiamantBrise(contexteAudio, destination, force 0..1)
 */
export function sonDiamantBrise(ctx, dest, force = 1) {
  if (!ctx || !dest) return;
  const t0 = ctx.currentTime + 0.005;
  let bb = bruitsBlancs.get(ctx);
  if (!bb) { bb = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = bb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; bruitsBlancs.set(ctx, bb); }
  const enveloppe = (g, t, pic, attaque, duree) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pic, t + attaque); g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + duree); };
  const souffle = (t, freq, q, type, pic, duree) => {
    const s = ctx.createBufferSource(); s.buffer = bb; s.playbackRate.value = 0.9 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); enveloppe(g, t, pic * force, 0.002, duree);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + duree + 0.05);
  };
  // 1. le craquement : un claquement sec puis le corps vitreux
  souffle(t0, 2600, 0.7, 'highpass', 0.9, 0.14);
  souffle(t0 + 0.01, 5200, 4, 'bandpass', 0.6, 0.35);
  souffle(t0 + 0.03, 8800, 6, 'bandpass', 0.35, 0.5);
  // 2. le choc sourd de la lame
  const o = ctx.createOscillator(), go = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(170, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.14);
  enveloppe(go, t0, 0.35 * force, 0.003, 0.15); o.connect(go); go.connect(dest); o.start(t0); o.stop(t0 + 0.2);
  // 3. les éclats qui tintent en retombant (sons de cloche à partiels non harmoniques)
  const nb = Math.round(10 + 8 * force);
  for (let i = 0; i < nb; i++) {
    const t = t0 + 0.02 + Math.pow(Math.random(), 1.8) * 0.75;
    const f = 2400 + Math.random() * 5600, vol = (0.05 + Math.random() * 0.09) * force * (1 - (t - t0) / 1.1);
    for (const [mult, part] of [[1, 1], [2.76, 0.4], [5.4, 0.18]]) {
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = 'sine'; os.frequency.value = f * mult;
      enveloppe(g, t, Math.max(0.0002, vol * part), 0.001, 0.06 + Math.random() * 0.2 / mult);
      os.connect(g); g.connect(dest); os.start(t); os.stop(t + 0.35);
    }
  }
  // 4. la signature du letchi précieux : trois notes cristallines qui montent (mi, sol dièse, si)
  if (force >= 0.8) [1318.5, 1661.2, 1975.5].forEach((f, i) => {
    const t = t0 + 0.16 + i * 0.075;
    for (const [mult, part, type] of [[1, 1, 'triangle'], [2, 0.3, 'sine'], [3.01, 0.12, 'sine']]) {
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = type; os.frequency.value = f * mult;
      enveloppe(g, t, 0.13 * part * force, 0.004, 0.55 + i * 0.15);
      os.connect(g); g.connect(dest); os.start(t); os.stop(t + 0.9);
    }
  });
}
