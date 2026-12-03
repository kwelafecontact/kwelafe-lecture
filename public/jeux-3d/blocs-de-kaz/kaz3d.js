// =====================================================================
// KAZ EN 3D pour « Blocs de kaz » : une vraie kaz créole construite en pièces 3D.
// construireKaz3D(n, style, cible) renvoie la kaz découpée en `cible` pièces (environ), dans l'ordre
// de construction : fondations, murs, portes et fenêtres, varangue, toit, lambrequins, jardin.
// Les parties « élastiques » (murs, toit, plancher...) se découpent en tranches pour atteindre le
// nombre de pièces voulu : plus on monte de niveau, plus la kaz a de pièces à poser.
// =====================================================================
import { THREE } from '../commun/kwelafe.js';
import { texPlanches, texBasalte, texLambrequin, cocotier, bananier } from '../commun/decor.js';

// Les 8 styles (même ordre que les 8 photos : du plus simple au plus riche)
export const STYLES = [
  { T: 2, E: 1, mur: '#d9b88a', toit: '#9c3b2e', volets: '#2f8f5b', varangue: false },
  { T: 2, E: 1, mur: '#f28db2', toit: '#2f7fb5', volets: '#ffffff' },
  { T: 3, E: 1, mur: '#f4c95d', toit: '#b8352a', volets: '#2f8f5b' },
  { T: 3, E: 1, mur: '#8fd3e8', toit: '#b8352a', volets: '#ffffff', pilotis: true },
  { T: 4, E: 1, mur: '#7bc96f', toit: '#6b4a2f', volets: '#ffffff', bardeaux: true },
  { T: 4, E: 2, mur: '#f7f2e6', toit: '#a8372b', volets: '#2f8f5b' },
  { T: 5, E: 2, mur: '#f4efe0', toit: '#a8372b', volets: '#2f6f8f' },
  { T: 6, E: 2, mur: '#f7e9b0', toit: '#7a2f25', volets: '#2f8f5b' },
];

const cacheTex = new Map();
const tex = (cle, f) => { if (!cacheTex.has(cle)) cacheTex.set(cle, f()); return cacheTex.get(cle); };
const Std = o => new THREE.MeshStandardMaterial(o);

// Répartit `extra` pièces entre des groupes selon leurs poids (méthode du plus grand reste)
function repartir(groupes, extra) {
  const total = groupes.reduce((s, g) => s + g.poids, 0) || 1;
  const parts = groupes.map(g => { const v = extra * g.poids / total; return { g, k: Math.floor(v), r: v - Math.floor(v) }; });
  let reste = extra - parts.reduce((s, p) => s + p.k, 0);
  parts.sort((a, b) => b.r - a.r);
  for (let i = 0; reste > 0; i = (i + 1) % parts.length, reste--) parts[i].k++;
  parts.forEach(p => { p.g.k = p.g.min + p.k; });
}

export function construireKaz3D(n, style, cible) {
  const { T, E, mur, toit, volets, pilotis, varangue = true, bardeaux } = style;
  const L = 2 * T, P = 3.6, H = 2.5, rh = 1.4, deb = 0.45, run = P / 2 + deb;
  const bas = pilotis ? 1.0 : 0.45;
  const haut = bas + E * H;
  const prof = 1.7;
  const libs = [], mats = [];
  const G = g => { libs.push(g); return g; };
  const M = m => m;
  const matCadre = Std({ color: 0xfaf7ef, roughness: 0.6 });
  const matBlanc = Std({ color: 0xffffff, roughness: 0.5 });
  const matVolet = Std({ map: tex('bois-blanc', () => texPlanches('#ffffff', [1, 1])), color: volets, roughness: 0.7 });
  const matToit = bardeaux
    ? Std({ map: tex('bardeaux', () => texPlanches('#ffffff', [6, 5])), color: toit, roughness: 0.85, side: THREE.DoubleSide })
    : Std({ color: toit, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide });
  const vitres = [];

  // Un « part » : un groupe centré sur (cx, cy, cz) ; les maillages sont donnés en coordonnées de la kaz
  const part = (groupe, [cx, cy, cz], meshes) => {
    const w = new THREE.Group();
    w.position.set(cx, cy, cz);
    for (const m of meshes) { m.position.x -= cx; m.position.y -= cy; m.position.z -= cz; w.add(m); }
    return { groupe, w, x: cx, y: cy, z: cz };
  };
  const boite = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  // Tranches d'un volume le long de l'axe x
  const tranches = (groupe, k, Lx, Hy, Pz, y, z, mat, extra = 0) => {
    const w = Lx / k, geo = G(new THREE.BoxGeometry(w, Hy, Pz));
    return Array.from({ length: k }, (_, i) => {
      const x = -Lx / 2 + (i + 0.5) * w;
      return part(groupe, [x, y, z], [boite(geo, mat, x, y, z)]);
    });
  };

  // ---------- Les groupes, dans l'ordre de construction ----------
  const defs = [];
  if (pilotis) {
    defs.push({ id: 'Piliers', fixe: true, gen: () => {
      const geo = G(new THREE.CylinderGeometry(0.13, 0.15, bas, 10)), mat = Std({ color: 0x7a5a3a, roughness: 0.9 }), out = [];
      for (const z of [-P / 2 + 0.2, P / 2 - 0.2]) for (let i = 0; i <= T; i++) { const x = -L / 2 + 0.2 + i * (L - 0.4) / T; out.push(part('Piliers', [x, bas / 2, z], [boite(geo, mat, x, bas / 2, z)])); }
      return out;
    } });
    defs.push({ id: 'Plancher', poids: 1.5, min: 1, gen: k => tranches('Plancher', k, L + 0.3, 0.16, P + 0.3, bas - 0.08, 0, Std({ map: tex('pl-sol-' + k, () => texPlanches('#9a6b3f', [2, 1])), roughness: 0.8 })) });
  } else {
    defs.push({ id: 'Fondations', poids: 3, min: 1, gen: k => tranches('Fondations', k, L + 0.3, 0.45, P + 0.3, 0.225, 0, Std({ map: tex('basalte', () => texBasalte([2, 0.4])), roughness: 0.95 })) });
  }
  for (let e = 0; e < E; e++) {
    const y = bas + e * H + H / 2;
    defs.push({ id: e ? 'Étage' : 'Murs', poids: 6, min: 1, gen: k => tranches(e ? 'Étage' : 'Murs', k, L, H, P, y, 0, Std({ map: tex('planches-' + k, () => texPlanches('#ffffff', [1, 1])), color: mur, roughness: 0.82 })) });
    defs.push({ id: 'Portes et fenêtres', fixe: true, gen: () => {
      const out = [], zf = P / 2 + 0.035, porte = Math.floor(T / 2);
      const geoPorte = G(new THREE.BoxGeometry(1.25, 2.05, 0.05)), geoBat = G(new THREE.BoxGeometry(0.54, 1.9, 0.06));
      const geoFen = G(new THREE.BoxGeometry(1.0, 1.2, 0.05)), geoVitre = G(new THREE.PlaneGeometry(0.8, 1.0)), geoVolet = G(new THREE.BoxGeometry(0.46, 1.12, 0.05));
      for (let i = 0; i < T; i++) {
        const x = -L / 2 + (i + 0.5) * 2;
        if (!e && i === porte) {
          const y0 = bas + 1.02;
          const bats = [-1, 1].map(s => boite(geoBat, matVolet, x + s * 0.29, bas + 0.98, zf + 0.02));
          out.push(part('Portes et fenêtres', [x, y0, zf], [boite(geoPorte, matCadre, x, y0, zf - 0.01), ...bats]));
        } else {
          const y0 = bas + e * H + 1.35;
          const vitre = new THREE.Mesh(geoVitre, new THREE.MeshPhysicalMaterial({ color: 0x1d2b33, roughness: 0.05, metalness: 0.2, clearcoat: 1, emissive: 0xffc36b, emissiveIntensity: 0 }));
          vitre.position.set(x, y0, zf + 0.02); vitre.userData.vitre = true;
          const vs = [-1, 1].map(s => { const v = boite(geoVolet, matVolet, x + s * 0.74, y0, zf + 0.04); v.rotation.y = s * 0.25; return v; });
          out.push(part('Portes et fenêtres', [x, y0, zf], [boite(geoFen, matCadre, x, y0, zf - 0.01), vitre, ...vs]));
        }
      }
      return out;
    } });
    if (e === 0 && varangue) {
      defs.push({ id: 'Varangue', poids: 1.5, min: 1, gen: k => {
        const w = (L + 0.3) / k, geo = G(new THREE.BoxGeometry(w, 0.12, prof)), mat = Std({ map: tex('pl-var', () => texPlanches('#9a6b3f', [1, 1])), roughness: 0.8 }), z = P / 2 + prof / 2 + 0.15;
        return Array.from({ length: k }, (_, i) => { const x = -L / 2 - 0.15 + (i + 0.5) * w; return part('Varangue', [x, bas - 0.02, z], [boite(geo, mat, x, bas - 0.02, z)]); });
      } });
      defs.push({ id: 'Varangue', fixe: true, gen: () => {
        const geo = G(new THREE.BoxGeometry(0.13, H - 0.55, 0.13)), z = P / 2 + prof + 0.05, out = [];
        for (let i = 0; i <= T; i++) { const x = -L / 2 + 0.2 + i * (L - 0.4) / T, y = bas + (H - 0.55) / 2; out.push(part('Varangue', [x, y, z], [boite(geo, matBlanc, x, y, z)])); }
        const gar = boite(G(new THREE.BoxGeometry(L, 0.06, 0.06)), matBlanc, 0, bas + 0.8, z);
        out.push(part('Varangue', [0, bas + 0.8, z], [gar]));
        return out;
      } });
      defs.push({ id: 'Varangue', fixe: true, trunc: true, gen: () => {
        const geo = G(new THREE.BoxGeometry(1.2, 0.14, 0.4)), out = [], x = -L / 2 + (Math.floor(T / 2) + 0.5) * 2;
        for (let i = 0; i < 2; i++) { const z = P / 2 + prof + 0.45 + i * 0.4, y = bas - 0.07 - i * 0.16 - (pilotis ? 0.3 * i : 0); out.push(part('Varangue', [x, y, z], [boite(geo, Std({ color: 0x8a5a30, roughness: 0.85 }), x, y, z)])); }
        return out;
      } });
      // auvent (tôle) au-dessus de la varangue
      defs.push({ id: 'Varangue', poids: 2, min: 1, gen: k => {
        const w = (L + 0.6) / k, len = Math.hypot(prof + 0.25, 0.5);
        const seg = Math.min(60, Math.max(3, Math.ceil(w / 0.19 * 4)));
        const geo = G(new THREE.PlaneGeometry(w, len, seg, 1)), pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * Math.PI * 2 / 0.19) * 0.026);
        geo.computeVertexNormals(); geo.rotateX(-Math.PI / 2);
        const y = bas + H - 0.35, z = P / 2 + (prof + 0.25) / 2;
        return Array.from({ length: k }, (_, i) => {
          const x = -(L + 0.6) / 2 + (i + 0.5) * w, m = boite(geo, matToit, x, y, z);
          m.rotation.x = Math.atan2(0.5, prof + 0.25); return part('Varangue', [x, y, z], [m]);
        });
      } });
    }
  }
  // Pignons
  defs.push({ id: 'Toit', fixe: true, gen: () => {
    const forme = new THREE.Shape();
    forme.moveTo(-P / 2, 0); forme.lineTo(P / 2, 0); forme.lineTo(0, rh * (P / 2) / run); forme.closePath();
    const geo = G(new THREE.ShapeGeometry(forme)), mat = Std({ map: tex('planches-1', () => texPlanches('#ffffff', [1, 1])), color: mur, roughness: 0.82, side: THREE.DoubleSide });
    return [-1, 1].map(s => { const m = boite(geo, mat, s * L / 2, haut, 0); m.rotation.y = s * Math.PI / 2; return part('Toit', [s * L / 2, haut + 0.4, 0], [m]); });
  } });
  // Toit : tranches de tôle (deux pans par tranche)
  defs.push({ id: 'Toit', poids: 5, min: 2, gen: k => {
    const w = (L + 0.9) / k, longPente = Math.hypot(run, rh), angle = Math.atan2(rh, run);
    const seg = Math.min(60, Math.max(3, Math.ceil(w / 0.19 * 4)));
    const geo = G(new THREE.PlaneGeometry(w, longPente, seg, 1)), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, bardeaux ? 0 : Math.sin(pos.getX(i) * Math.PI * 2 / 0.19) * 0.028);
    geo.computeVertexNormals(); geo.rotateX(-Math.PI / 2);
    return Array.from({ length: k }, (_, i) => {
      const x = -(L + 0.9) / 2 + (i + 0.5) * w, ms = [];
      for (const s of [0, 1]) {
        const piv = new THREE.Group(); piv.rotation.y = s * Math.PI; piv.position.set(x, 0, 0);
        const m = new THREE.Mesh(geo, matToit); m.rotation.x = angle; m.position.set(0, haut + rh / 2, run / 2);
        piv.add(m); ms.push(piv);
      }
      return part('Toit', [x, haut + rh / 2, 0], ms);
    });
  } });
  defs.push({ id: 'Toit', fixe: true, gen: () => {
    const m = boite(G(new THREE.CylinderGeometry(0.07, 0.07, L + 0.9, 8)), matToit, 0, haut + rh + 0.02, 0); m.rotation.z = Math.PI / 2;
    return [part('Toit', [0, haut + rh + 0.02, 0], [m])];
  } });
  // Lambrequins (frise de bois blanche, devant)
  defs.push({ id: 'Lambrequins', poids: 2, min: 1, gen: k => {
    const total = L + 0.9, w = total / k, zf = varangue ? P / 2 + prof + 0.2 : run, yb = varangue ? bas + H - 0.35 : haut;
    return Array.from({ length: k }, (_, i) => {
      const x = -total / 2 + (i + 0.5) * w;
      const t = texLambrequin('#ffffff').clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(w, 1); t.needsUpdate = true;
      const m = new THREE.Mesh(G(new THREE.PlaneGeometry(w, 0.42)), Std({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }));
      m.position.set(x, yb - 0.21, zf); mats.push(m.material);
      return part('Lambrequins', [x, yb - 0.21, zf], [m]);
    });
  } });
  // Jardin
  defs.push({ id: 'Jardin', fixe: true, trunc: true, gen: () => {
    const hib = x => {
      const g = new THREE.Group();
      g.add(boite(G(new THREE.SphereGeometry(0.55, 12, 9)), Std({ color: 0x2f7d3a, roughness: 0.9 }), 0, 0.45, 0));
      const fl = G(new THREE.SphereGeometry(0.09, 6, 5)), mf = Std({ color: 0xe8213a, roughness: 0.6 });
      for (let i = 0; i < 7; i++) { const a = i * 2.4; g.add(boite(fl, mf, Math.cos(a) * 0.42, 0.45 + Math.sin(i * 1.7) * 0.25, Math.sin(a) * 0.42)); }
      g.position.set(x, 0, P / 2 + (varangue ? prof + 1.0 : 1.0)); return g;
    };
    const c = cocotier(3.2, 0.5); c.position.set(-L / 2 - 2.9, 0, -0.8);
    const b = bananier(2.2); b.position.set(L / 2 + 2.4, 0, 0.2);
    const h1 = hib(-L / 2 + 0.8), h2 = hib(L / 2 - 0.8);
    return [c, b, h1, h2].map(o => { const p = part('Jardin', [o.position.x, 0.8, o.position.z], []); o.position.set(0, -0.8, 0); p.w.add(o); return p; });
  } });

  // ---------- Répartition du nombre de pièces ----------
  const elast = defs.filter(d => !d.fixe);
  const fixes = defs.filter(d => d.fixe && !d.trunc);
  const tronq = defs.filter(d => d.trunc);
  // on génère d'abord les fixes pour connaître leur nombre
  const nbFixes = fixes.reduce((s, d) => s + d.gen().length, 0);
  const minElast = elast.reduce((s, d) => s + d.min, 0);
  const base = nbFixes + minElast;
  let libre = Math.max(0, cible - base);
  const slotTronq = tronq.map(d => d.gen().length);
  const maxTronq = slotTronq.reduce((a, b) => a + b, 0);
  const prisTronq = Math.min(maxTronq, libre);   // marches puis jardin : seulement s'il reste de la place
  libre -= prisTronq;
  elast.forEach(d => { d.k = d.min; });
  repartir(elast, libre);

  // ---------- Assemblage dans l'ordre ----------
  let restantTronq = prisTronq;
  const kaz = new THREE.Group(), ghostMat = new THREE.MeshBasicMaterial({ color: 0xbfd6ee, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
  const ghost = new THREE.Group();
  const parts = [], matsPart = [];
  for (const d of defs) {
    let liste = d.fixe ? d.gen() : d.gen(d.k);
    if (d.trunc) { const k = Math.min(liste.length, restantTronq); restantTronq -= k; liste = liste.slice(0, k); }
    for (const p of liste) parts.push(p);
  }
  // dernière pièce de chaque groupe : le jeu félicite l'étape terminée
  const dernierDe = {};
  parts.forEach((p, i) => { dernierDe[p.groupe] = i; });
  parts.forEach((p, i) => { p.dernier = dernierDe[p.groupe] === i; p.cle = i; });
  for (const p of parts) {
    const g = p.w.clone(true);
    g.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = o.receiveShadow = false; } });
    g.position.copy(p.w.position); p.ghost = g; ghost.add(g);
    p.w.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.material = o.material.clone(); matsPart.push(o.material);
      if (o.userData.vitre) vitres.push(o.material);
    });
    p.w.visible = false;
    kaz.add(p.w);
  }
  kaz.add(ghost);
  // lampe douce qui s'allume à la fin (créée dès le départ : pas de recompilation de la scène)
  const lampe = new THREE.PointLight(0xffc36b, 0, L * 1.6, 1.6);
  lampe.position.set(0, bas + 1.8, P / 2 + (varangue ? 1.2 : 0.8));
  kaz.add(lampe);
  const dims = { L, haut: haut + rh, zmax: varangue ? P / 2 + prof + 0.3 : run, bas };
  return { kaz, ghost, ghostMat, parts, libs, matsPart: matsPart.concat(mats), vitres, lampe, dims };
}
