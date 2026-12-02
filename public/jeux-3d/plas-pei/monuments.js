// Plas Péi : un monument ou objet 3D par commune, qui apparaît quand la commune est trouvée.
// Tout est fabriqué avec des formes simples (aucun modèle ni image externe), base posée à y = 0, hauteur proche de 1.
// Choix des symboles : blasons, monuments classés, sites les plus connus de chaque commune.
import { THREE } from '../commun/kwelafe.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0, ...o });
const mesh = (geo, c, x = 0, y = 0, z = 0, o) => { const m = new THREE.Mesh(geo, typeof c === 'object' && c.isMaterial ? c : M(c, o)); m.position.set(x, y, z); return m; };
const cyl = (rh, rb, h, c, x, y, z, seg = 14, o) => mesh(new THREE.CylinderGeometry(rh, rb, h, seg), c, x, y + h / 2, z, o);
const box = (w, h, d, c, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
const cone = (r, h, c, x, y, z, seg = 14) => mesh(new THREE.ConeGeometry(r, h, seg), c, x, y + h / 2, z);
const sph = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 14, 10), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
const groupe = (...parts) => { const g = new THREE.Group(); parts.flat().forEach(p => g.add(p)); return g; };
const toit = (w, d, h, c, x, y, z) => { // toit à deux pans
  const f = new THREE.Shape(); f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(0, h); f.closePath();
  const m = mesh(new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false }), c, x, y, z - d / 2); return m;
};
const socle = (r = 0.55, c = 0x6b5b4b) => cyl(r, r * 1.1, 0.06, c, 0, 0, 0, 20);

const BLANC = 0xf6f1e6, ROUGE = 0xc23a2e, BRIQUE = 0xa6482f, PIERRE = 0x8c857a, NOIR = 0x2a2623, VERT = 0x3f9a4d, EAU = 0xbfe9f5;

function canon() {
  const bois = 0x6b4426, fer = 0x2f3236;
  const tube = cyl(0.11, 0.15, 0.95, fer, 0, 0, 0, 16); tube.rotation.z = Math.PI / 2 - 0.35; tube.position.set(0.05, 0.4, 0);
  const g = groupe(socle(0.7), tube, box(0.7, 0.12, 0.28, bois, 0, 0.18, 0), sph(0.14, fer, -0.42, 0.52, 0));
  for (const z of [-0.18, 0.18]) { const r = cyl(0.26, 0.26, 0.07, bois, 0, 0, 0, 16); r.rotation.x = Math.PI / 2; r.position.set(0, 0.26, z); g.add(r); }
  [[0.5, 0.14, 0.3], [0.62, 0.14, 0.2], [0.56, 0.14, 0.4]].forEach(p => g.add(sph(0.075, fer, ...p)));
  return g;
}
function phare() {
  const g = groupe(socle(0.5), cyl(0.2, 0.3, 0.8, BLANC, 0, 0.05, 0, 20), cyl(0.27, 0.27, 0.05, ROUGE, 0, 0.78, 0),
    cyl(0.13, 0.13, 0.14, 0xfff3b0, 0, 0.83, 0, 12, { emissive: 0xffd84a, emissiveIntensity: 0.9 }), cone(0.22, 0.2, ROUGE, 0, 0.97, 0, 16));
  g.add(cyl(0.2, 0.2, 0.04, BLANC, 0, 0.4, 0, 20), cyl(0.31, 0.31, 0.03, ROUGE, 0, 0.3, 0, 20));
  return g;
}
function croix() { // cimetière marin de Saint-Paul : stèle, croix, frangipanier
  const tronc = cyl(0.04, 0.06, 0.4, 0x6e5a48, -0.35, 0, 0.05, 8);
  const fleurs = [[-0.35, 0.5, 0.05, 0.22], [-0.5, 0.42, 0.1, 0.14], [-0.22, 0.44, 0, 0.14]].map(p => sph(p[3], 0xf6e7a8, p[0], p[1], p[2], 1, 0.7, 1));
  return groupe(socle(0.65), box(0.5, 0.14, 0.32, PIERRE, 0.12, 0.05, 0), box(0.3, 0.12, 0.2, 0xb4ada0, 0.12, 0.19, 0),
    box(0.06, 0.55, 0.06, BLANC, 0.12, 0.31, 0), box(0.3, 0.06, 0.06, BLANC, 0.12, 0.62, 0), tronc, fleurs);
}
function navire() {
  const coque = box(0.8, 0.16, 0.26, 0x7a3b22, 0, 0.1, 0); const proue = cone(0.13, 0.22, 0x7a3b22, 0.5, 0.1, 0, 4); proue.rotation.z = -Math.PI / 2; proue.position.set(0.48, 0.18, 0); proue.scale.set(1, 1, 1.0);
  const voile = (x, h, w) => { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(w, 0); f.lineTo(0, h); f.closePath(); return mesh(new THREE.ShapeGeometry(f), M(BLANC, { side: THREE.DoubleSide }), x, 0.26, 0); };
  const eau = cyl(0.62, 0.62, 0.05, 0x4aa8d8, 0, 0, 0, 24, { transparent: true, opacity: 0.8 });
  return groupe(eau, coque, proue, cyl(0.025, 0.025, 0.9, 0x5a3b22, -0.02, 0.18, 0, 8), voile(0, 0.8, 0.4), voile(-0.05, 0.6, -0.3));
}
function geranium() {
  const g = groupe(socle(0.55), cyl(0.2, 0.15, 0.22, 0xc9683c, 0, 0.05, 0, 14));
  const feuilles = sph(0.34, 0x3c8a3f, 0, 0.42, 0, 1, 0.55, 1); g.add(feuilles);
  [[0, 0.78, 0], [0.18, 0.7, 0.1], [-0.17, 0.72, -0.08], [0.05, 0.66, -0.2], [-0.1, 0.66, 0.18]].forEach(p => { g.add(cyl(0.012, 0.012, 0.3, 0x3c8a3f, p[0], p[1] - 0.3, p[2], 6)); g.add(sph(0.11, 0xe8467c, p[0], p[1], p[2])); });
  return g;
}
function temple() { // gopuram du temple tamoul
  const g = groupe(socle(0.6), box(0.8, 0.14, 0.5, 0xf2e3c4, 0, 0.05, 0));
  const cols = [0xd9483a, 0xf2b632, 0x3f9a4d, 0x3a79c4, 0xd9483a, 0xf2b632];
  cols.forEach((c, i) => g.add(box(0.7 - i * 0.1, 0.1, 0.4 - i * 0.045, c, 0, 0.19 + i * 0.1, 0)));
  g.add(cyl(0.05, 0.05, 0.1, 0xf2b632, 0, 0.79, 0, 10), sph(0.05, 0xf2b632, 0, 0.93, 0));
  return g;
}
function cheminee(double = false) { // sucrerie du Gol (Saint-Louis)
  const g = groupe(socle(0.7), box(0.8, 0.22, 0.4, 0xc9a98a, 0, 0.05, 0.15), toit(0.86, 0.46, 0.14, 0x8c4a35, 0, 0.27, 0.15));
  g.add(cyl(0.07, 0.12, 0.85, BRIQUE, -0.2, 0.05, -0.12, 14), cyl(0.09, 0.07, 0.05, 0x7a3a26, -0.2, 0.9, -0.12, 14));
  if (double) g.add(cyl(0.05, 0.09, 0.6, BRIQUE, 0.2, 0.05, -0.12, 14));
  return g;
}
function cheminee2() { // Monjol-Mondon (Les Avirons) : une seule haute cheminée
  const g = groupe(socle(0.5), box(0.5, 0.12, 0.5, 0x8a8174, 0, 0.05, 0), cyl(0.08, 0.14, 0.9, BRIQUE, 0, 0.15, 0, 14), cyl(0.1, 0.08, 0.05, 0x7a3a26, 0, 1.0, 0, 14));
  [0.4, 0.7].forEach(y => g.add(cyl(0.1, 0.1, 0.025, 0x7a3a26, 0, y, 0, 14)));
  return g;
}
function grue() { // port de Le Port
  const jaune = 0xe8b01f, g = groupe(socle(0.7), box(0.9, 0.04, 0.5, 0x555a60, 0, 0.05, 0));
  for (const x of [-0.3, 0.3]) for (const z of [-0.18, 0.18]) g.add(box(0.05, 0.6, 0.05, jaune, x, 0.07, z));
  g.add(box(0.7, 0.07, 0.46, jaune, 0, 0.62, 0), box(1.1, 0.06, 0.1, jaune, 0.15, 0.78, 0), box(0.05, 0.3, 0.05, jaune, -0.35, 0.64, 0));
  const cont = [[0x2f6fb5, -0.15], [0xc23a2e, 0.1], [0x3f9a4d, 0.34]].map(([c, x]) => box(0.22, 0.12, 0.12, c, x, 0.07, 0.0));
  g.add(...cont, box(0.2, 0.1, 0.1, 0xe07a2e, 0.55, 0.52, 0), cyl(0.004, 0.004, 0.2, 0x222222, 0.55, 0.62, 0, 4));
  return g;
}
function avion() {
  const g = groupe(socle(0.7, 0x55595e));
  const f = cyl(0.09, 0.09, 0.85, BLANC, 0, 0, 0, 16); f.rotation.z = Math.PI / 2; f.position.set(0, 0.3, 0);
  const nez = sph(0.09, BLANC, 0.43, 0.3, 0, 1.4, 1, 1), aile = box(0.3, 0.025, 0.95, 0xdfe5ea, 0.02, 0.28, 0), dérive = box(0.16, 0.2, 0.025, ROUGE, -0.38, 0.33, 0), plan = box(0.12, 0.02, 0.3, 0xdfe5ea, -0.38, 0.32, 0);
  g.add(f, nez, aile, dérive, plan, cyl(0.045, 0.045, 0.12, 0x444a50, 0.05, 0.2, 0.25, 10), cyl(0.045, 0.045, 0.12, 0x444a50, 0.05, 0.2, -0.25, 10));
  g.rotation.y = 0; g.children.forEach(c => { if (c !== g.children[0]) c.position.y += 0.05; });
  return g;
}
function vanille() {
  const g = groupe(socle(0.5), cyl(0.03, 0.04, 0.9, 0x6a4a2c, 0, 0.05, 0, 8), box(0.5, 0.04, 0.04, 0x6a4a2c, 0, 0.85, 0));
  g.add(sph(0.25, 0x3a8a40, 0, 0.72, 0, 1, 0.5, 1));
  [[-0.17, 0.1], [-0.08, -0.08], [0.02, 0.1], [0.11, -0.05], [0.2, 0.08]].forEach(([x, z], i) => {
    const gousse = cyl(0.018, 0.012, 0.3 + (i % 2) * 0.08, 0x4a5a22, x, 0, z, 6); gousse.position.y = 0.6 - (0.15 + (i % 2) * 0.04); g.add(gousse); });
  g.add(sph(0.06, 0xf4efd0, 0.1, 0.74, 0.18, 1, 0.5, 1));
  return g;
}
function cascade(large = false) { // Voile de la Mariée (Salazie) ou Grand Galet (Saint-Joseph)
  const roche = 0x5a5448, g = groupe(socle(0.7), cone(0.55, 0.95, roche, 0, 0.04, -0.12, 7), cone(0.4, 0.7, 0x4b463c, -0.3, 0.04, -0.08, 6));
  const w = large ? 0.34 : 0.14, h = large ? 0.62 : 0.82;
  g.add(mesh(new THREE.BoxGeometry(w, h, 0.05), M(0xffffff, { transparent: true, opacity: 0.85, emissive: 0xaadfff, emissiveIntensity: 0.3 }), 0.12, 0.08 + h / 2, 0.2));
  g.add(cyl(0.34, 0.34, 0.03, large ? 0x39c6c0 : 0x6ec3e8, 0.12, 0.04, 0.42, 22, { transparent: true, opacity: 0.85 }));
  g.add(sph(0.2, 0x3a7d3e, -0.45, 0.14, 0.3, 1, 0.8, 1), sph(0.16, 0x4b9448, 0.55, 0.12, 0.25, 1, 0.8, 1));
  return g;
}
function palmiste() {
  const g = groupe(socle(0.5), cyl(0.04, 0.07, 0.7, 0x8a7a5e, 0, 0.05, 0, 10));
  g.add(cyl(0.06, 0.06, 0.12, 0x5fae52, 0, 0.72, 0, 10));
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const f = cone(0.05, 0.6, 0x3f9a4d, 0, 0, 0, 5);
    f.position.set(Math.cos(a) * 0.22, 0.88, Math.sin(a) * 0.22); f.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); f.scale.set(1, 1, 0.35); g.add(f); }
  return g;
}
function eglise(v = 'rose') {
  const mur = v === 'benoit' ? 0xf3c9c4 : BLANC, toitC = v === 'cilaos' ? 0x5a7ea6 : v === 'benoit' ? 0xb24a3a : 0xb8452f;
  const g = groupe(socle(0.7), box(0.5, 0.3, 0.7, mur, 0, 0.05, 0), toit(0.56, 0.74, 0.18, toitC, 0, 0.35, 0), box(0.2, 0.55, 0.2, mur, 0, 0.05, 0.32),
    cone(0.16, 0.28, toitC, 0, 0.6, 0.32, 4));
  g.add(box(0.05, 0.1, 0.012, 0x4b3a2a, 0, 0.1, 0.43));
  if (v === 'benoit') { [-0.2, -0.1, 0.1, 0.2].forEach(x => g.add(cone(0.035, 0.12, 0xf2b632, x, 0.35, 0.33, 4))); g.add(box(0.46, 0.04, 0.02, 0xf2b632, 0, 0.3, 0.36)); }
  if (v === 'rose') { [[-0.5, 0.12, 0.2, 0.2], [0.52, 0.1, -0.1, 0.17], [-0.38, 0.1, -0.35, 0.14], [0.35, 0.1, 0.4, 0.15]].forEach(p => g.add(sph(p[3], NOIR, p[0], p[1], p[2], 1.3, 0.55, 1.2))); }
  if (v === 'cilaos') { g.add(cone(0.3, 0.45, 0x7a8a96, -0.6, 0.02, -0.25, 6), cone(0.2, 0.3, 0x93a1ab, 0.6, 0.02, -0.3, 6)); }
  return g;
}
function cap() { // Cap Méchant (Saint-Philippe) : falaise basaltique et puits de pierre
  const g = groupe(socle(0.7, 0x3b3733));
  [[0, 0.1, 0.62, 0.3, 0.5], [0.32, 0.05, 0.45, 0.22, 0.4], [-0.3, 0.05, 0.38, 0.2, 0.35]].forEach(([x, y, h, w, d]) => g.add(box(w * 2, h, d, 0x2c2926, x, y, -0.05)));
  g.add(cyl(0.13, 0.13, 0.14, 0xa59c8d, 0.3, 0.05, 0.42, 14), cyl(0.13, 0.13, 0.015, 0x2a4a6a, 0.3, 0.17, 0.42, 14), cyl(0.5, 0.5, 0.012, 0xffffff, 0, 0.05, 0.2, 26, { transparent: true, opacity: 0.35 }));
  return g;
}
function carotte() {
  const g = groupe(socle(0.45)); const c = cone(0.18, 0.75, 0xf08a1c, 0, 0, 0, 16); c.rotation.x = Math.PI; c.position.set(0, 0.45, 0); g.add(c);
  for (let i = 0; i < 5; i++) { const f = cone(0.03, 0.3, 0x3f9a4d, 0, 0, 0, 5); const a = i / 5 * Math.PI * 2; f.position.set(Math.cos(a) * 0.05, 0.95, Math.sin(a) * 0.05); f.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(f); }
  return g;
}
function maison() { // case créole avec varangue et lambrequins (Entre-Deux)
  const g = groupe(socle(0.7), box(0.55, 0.28, 0.4, 0xf4ecd8, 0, 0.05, 0), toit(0.66, 0.46, 0.22, ROUGE, 0, 0.33, 0), box(0.55, 0.03, 0.2, 0xb88a5a, 0, 0.05, 0.28));
  [-0.24, 0, 0.24].forEach(x => g.add(box(0.025, 0.28, 0.025, BLANC, x, 0.05, 0.37)));
  g.add(box(0.58, 0.05, 0.22, 0x3a8fb5, 0, 0.3, 0.28), box(0.12, 0.17, 0.012, 0x3a8fb5, 0, 0.07, 0.205), box(0.1, 0.1, 0.012, 0x3a8fb5, -0.18, 0.15, 0.205), box(0.1, 0.1, 0.012, 0x3a8fb5, 0.18, 0.15, 0.205));
  [-0.2, -0.1, 0, 0.1, 0.2].forEach(x => g.add(cone(0.035, 0.07, BLANC, x, 0.255, 0.4, 4)));
  return g;
}
function dune() { // Étang-Salé : sable noir, filao et vague
  const g = groupe(socle(0.7, 0x1e1b19)); g.add(sph(0.6, 0x1c1a19, 0, 0.0, 0, 1, 0.3, 0.9), cyl(0.7, 0.7, 0.02, 0x4aa8d8, 0.1, 0, 0.35, 24, { transparent: true, opacity: 0.55 }));
  g.add(cyl(0.03, 0.04, 0.5, 0x7a5a3a, -0.1, 0.1, -0.05, 8));
  [[0.52, 0.2], [0.42, 0.28], [0.3, 0.36]].forEach(([y, r], i) => g.add(cone(r, 0.22, 0x3b8a52, -0.1, y + 0.1, -0.05, 12)));
  return g;
}
function tortue() { // Kélonia, Saint-Leu
  const g = groupe(socle(0.7), sph(0.38, 0x6b8a3a, 0, 0.2, 0, 1.15, 0.55, 0.9), sph(0.1, 0x8aa84a, 0.5, 0.2, 0, 1.2, 0.9, 0.9));
  [[0.28, 0.22, 0.2, 0.4], [0.28, 0.22, -0.2, -0.4], [-0.3, 0.16, 0.18, 0.4], [-0.3, 0.16, -0.18, -0.4]].forEach(([x, y, z, r]) => { const n = sph(0.12, 0x8aa84a, x, y, z, 1.7, 0.25, 0.7); n.rotation.y = r; g.add(n); });
  [[0.1, 0.4, 0], [-0.15, 0.36, 0.1], [-0.15, 0.36, -0.1], [0.28, 0.32, 0.1], [0.28, 0.32, -0.1]].forEach(p => g.add(sph(0.07, 0x4f6a2a, p[0], p[1], p[2], 1.2, 0.4, 1.2)));
  return g;
}
function kiosque() { // blason de Trois-Bassins
  const g = groupe(socle(0.6), cyl(0.5, 0.5, 0.06, 0xb5a487, 0, 0.05, 0, 6));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(cyl(0.025, 0.025, 0.5, BLANC, Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4, 8)); }
  g.add(cone(0.62, 0.3, ROUGE, 0, 0.6, 0, 6), sph(0.04, 0xf2b632, 0, 0.93, 0));
  return g;
}
function lazaret() { // Grande Chaloupe : longs bâtiments de pierre
  const g = groupe(socle(0.7, 0x4c4741));
  g.add(box(0.8, 0.2, 0.3, 0xc9b99a, 0, 0.05, 0.1), toit(0.86, 0.34, 0.14, 0x8a4a35, 0, 0.25, 0.1).rotateY(0), box(0.35, 0.18, 0.28, 0xc9b99a, -0.3, 0.05, -0.22), toit(0.4, 0.32, 0.12, 0x8a4a35, -0.3, 0.23, -0.22));
  g.add(box(0.9, 0.12, 0.03, 0x8c857a, 0, 0.05, -0.5), box(0.1, 0.1, 0.012, 0x3a2a1a, 0.15, 0.1, 0.255), box(0.1, 0.1, 0.012, 0x3a2a1a, -0.15, 0.1, 0.255));
  return g;
}

const MODELES = {
  'saint-denis': canon, 'sainte-suzanne': phare, 'saint-paul': croix, 'saint-pierre': navire, 'le-tampon': geranium,
  'saint-andre': temple, 'saint-louis': () => cheminee(true), 'les-avirons': cheminee2, 'le-port': grue, 'sainte-marie': avion,
  'bras-panon': vanille, 'salazie': () => cascade(false), 'saint-joseph': () => cascade(true), 'la-plaine-des-palmistes': palmiste,
  'sainte-rose': () => eglise('rose'), 'cilaos': () => eglise('cilaos'), 'saint-benoit': () => eglise('benoit'),
  'saint-philippe': cap, 'petite-ile': carotte, 'entre-deux': maison, 'l-etang-sale': dune, 'saint-leu': tortue,
  'trois-bassins': kiosque, 'la-possession': lazaret,
};

/** Nom du symbole et petite phrase affichée avec le monument. */
export const SYMBOLES = {
  'saint-denis': ['Un canon', 'les canons du Barachois veillent sur la ville depuis le front de mer.'],
  'sainte-suzanne': ['Un phare', 'le phare de Bel-Air, blanc au toit rouge, guide les bateaux sur la côte Nord-Est.'],
  'saint-paul': ['Une croix du cimetière marin', 'face à l’océan, entre les frangipaniers, reposent Leconte de Lisle et le pirate La Buse.'],
  'saint-pierre': ['Un voilier', 'la ville du Sud vit de son port et de son front de mer.'],
  'le-tampon': ['Un géranium', 'la commune se dit capitale du géranium, cultivé pour son huile essentielle.'],
  'saint-andre': ['Un temple tamoul', 'ses temples colorés racontent l’héritage indien de la ville.'],
  'saint-louis': ['Les cheminées du Gol', 'celles de l’ancienne sucrerie rappellent le temps de la canne.'],
  'les-avirons': ['Une cheminée', 'la cheminée Monjol-Mondon, classée, domine encore le paysage.'],
  'le-port': ['Une grue du port', 'le Port est la porte d’entrée des marchandises de l’île.'],
  'sainte-marie': ['Un avion', 'l’aéroport Roland-Garros est tout proche, c’est la porte de l’île.'],
  'bras-panon': ['De la vanille', 'la commune produit l’essentiel de la vanille Bourbon.'],
  'salazie': ['La cascade du Voile de la Mariée', 'Salazie est le cirque le plus vert, plein de cascades.'],
  'saint-joseph': ['Une cascade', 'la rivière Langevin et sa cascade de Grand Galet font la fierté du Sud sauvage.'],
  'la-plaine-des-palmistes': ['Un palmiste', 'le palmiste a donné son nom à ce haut plateau humide.'],
  'sainte-rose': ['L’église Notre-Dame-des-Laves', 'en 1977, la lave s’est arrêtée au pied de l’église.'],
  'cilaos': ['L’église Notre-Dame-des-Neiges', 'au cœur du cirque, entre thermes, lentilles et broderie.'],
  'saint-benoit': ['L’église Sainte-Anne', 'sa façade sculptée et colorée est un joyau de l’Est.'],
  'saint-philippe': ['Le Cap Méchant', 'falaises de lave et vagues puissantes, au bout du Sud sauvage.'],
  'petite-ile': ['Une carotte', 'la carotte figure sur le blason de la commune.'],
  'entre-deux': ['Une case créole', 'village de cases à lambrequins, au pied du Dimitile.'],
  'l-etang-sale': ['Le sable noir', 'sa plage volcanique et sa forêt de filaos font son charme.'],
  'saint-leu': ['Une tortue marine', 'Kélonia veille sur les tortues de la côte Ouest.'],
  'trois-bassins': ['Un kiosque', 'le kiosque du blason rappelle la vocation touristique des Hauts.'],
  'la-possession': ['Les lazarets de la Grande Chaloupe', 'ces bâtiments de pierre accueillaient les quarantaines d’autrefois.'],
};

/** Crée le monument d'une commune (ou null), posé à y = 0, orienté, prêt à être mis à l'échelle. */
export function creerMonument(id) {
  const f = MODELES[id]; if (!f) return null;
  const g = f(); // dessinés après la zone lumineuse du résultat pour ne pas être délavés par elle
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 20; o.material.transparent = true; } });
  return g;
}
