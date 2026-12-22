/* KwBestiaire : insectes de La Réunion fabriqués par le code, avec vol et marche d'après le vrai mouvement.
 * Kwélafé Production · kwelafeproduction.com
 *
 *   import { creer, ESPECES } from '../bestiaire-labo/kwelafe-bestiaire.js';
 *   const b = creer('papillon-pature-m', { graine: 3, echelle: 1 });   // 1 unité = 1 cm
 *   scene.add(b.objet);
 *   b.zone = { cx: 0, cz: 0, r: 200, ymin: 30, ymax: 160 };           // où il peut aller
 *   b.maj(dt);                                                         // chaque image
 *   b.regler({ ralenti: 0.25, etat: 'vol' | 'pose' | 'marche' });
 *
 * Les battements d'ailes suivent la fréquence réelle de la fiche (hz) multipliée par `ralenti`.
 * Au-dessus d'environ 14 battements par seconde affichés, l'œil et l'écran ne les suivent plus : le modèle montre
 * alors un flou de mouvement (ailes fantômes) au lieu de faire semblant. Aucun moteur modifié.
 *
 * Version 2 (22 décembre 2026) : creer() répond tout de suite avec le modèle fabriqué par le code, puis le modèle de Blender
 * (kwelafe-insectes.js, modeles/) prend sa place dès qu'il est chargé. `?blender=0` ou l'option { blender: false } garde l'ancien.
 * Options : sexe ('m', 'f'), stade ('chenille', 'larve', 'nymphe'), niveau ('haut', 'moyen', 'loin'). b.pret est une promesse.
 * Pour les supports, les atterrissages et l'arbre de comportement : insectes-vie.js (le labo s'en sert).
 */
import * as THREE from '../commun/three.module.js';
import { ESPECES, GROUPES, parId } from './bestiaire-donnees.js';
export { ESPECES, GROUPES, parId };
export const VERSION = '2.2';

const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => t * t * (3 - 2 * t);
const rnd = s => { let a = (s | 0) >>> 0; return () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296); };
const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const col = c => new THREE.Color(c);
const angdiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

/* ---------- matières ---------- */
const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, metalness: 0.05 }, o || {}));
const matLuisant = c => mat(c, { roughness: 0.28, metalness: 0.35 });
const matLuisantV = () => mat(0xffffff, { roughness: 0.28, metalness: 0.35, vertexColors: true });

/* ---------- corps : solide de révolution le long de X (tête vers +X), couleurs par sommet ---------- */
function lathe(pts, colFn, seg, aplati) {
  const P = [], n = pts.length, sub = 5;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    P.push([lerp(p1[0], p2[0], t), Math.max(0.0001, cr(p0[1], p1[1], p2[1], p3[1], t))]);
  }
  P.push([pts[n - 1][0], Math.max(0.0001, pts[n - 1][1])]);
  const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[1], p[0])), seg || 16);
  g.rotateZ(-PI / 2);
  if (aplati) g.scale(1, aplati, 1);
  const pos = g.attributes.position, c = new Float32Array(pos.count * 3), cc = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { cc.set(colFn ? colFn(pos.getX(i), pos.getY(i), pos.getZ(i)) : '#888'); c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const meshV = (g, m) => new THREE.Mesh(g, m || mat(0xffffff, { vertexColors: true }));
function boule(r, c, sx, sy, sz, luisant) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), luisant ? matLuisant(c) : mat(c));
  m.scale.set(sx || 1, sy || 1, sz || 1); return m;
}
function tige(a, b, r0, r1, c) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, 6); g.translate(0, L / 2, 0);
  const m = new THREE.Mesh(g, mat(c));
  m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}

/* ---------- ailes ---------- */
const PTS = {
  papilioFore: [[0, 0.02], [0.15, 0.17], [0.45, 0.21], [0.75, 0.15], [1, 0.05], [0.98, -0.04], [0.85, -0.12], [0.6, -0.16], [0.3, -0.14], [0.08, -0.08]],
  papilioHind: [[0, 0.1], [0.25, 0.1], [0.55, 0.08], [0.8, 0.02], [0.95, -0.08], [0.99, -0.16], [0.92, -0.2], [0.95, -0.27], [0.86, -0.29], [0.86, -0.36], [0.76, -0.34], [0.72, -0.27], [0.6, -0.27], [0.4, -0.22], [0.2, -0.16], [0, -0.1]],
  nymphFore: [[0, 0.02], [0.2, 0.2], [0.55, 0.24], [0.85, 0.18], [1, 0.06], [0.92, -0.02], [0.97, -0.1], [0.75, -0.17], [0.4, -0.17], [0.1, -0.1]],
  nymphHind: [[0, 0.1], [0.3, 0.13], [0.6, 0.05], [0.85, -0.1], [0.97, -0.3], [0.86, -0.36], [0.72, -0.42], [0.5, -0.4], [0.25, -0.3], [0, -0.15]],
  danaideFore: [[0, 0.03], [0.2, 0.17], [0.55, 0.19], [0.88, 0.13], [1, 0.03], [0.93, -0.08], [0.65, -0.16], [0.3, -0.15], [0.05, -0.08]],
  danaideHind: [[0, 0.1], [0.3, 0.12], [0.62, 0.08], [0.88, -0.02], [0.99, -0.16], [0.94, -0.3], [0.78, -0.4], [0.55, -0.4], [0.3, -0.3], [0.08, -0.16]],
  pieridFore: [[0, 0.03], [0.2, 0.17], [0.55, 0.2], [0.88, 0.13], [1, 0.03], [0.9, -0.07], [0.6, -0.14], [0.3, -0.13], [0.05, -0.07]],
  pieridHind: [[0, 0.08], [0.35, 0.08], [0.7, 0], [0.8, -0.12], [0.55, -0.22], [0.28, -0.2], [0, -0.1]],
  lyceneHind: [[0, 0.08], [0.35, 0.07], [0.7, 0], [0.8, -0.1], [0.78, -0.3], [0.74, -0.3], [0.62, -0.16], [0.3, -0.18], [0, -0.1]],
  odoFore: [[0, 0.04], [0.3, 0.07], [0.7, 0.06], [1, 0.02], [0.98, -0.02], [0.7, -0.05], [0.3, -0.04], [0, -0.03]],
  odoHind: [[0, 0.06], [0.2, 0.09], [0.6, 0.07], [1, 0.02], [0.98, -0.02], [0.6, -0.07], [0.2, -0.15], [0, -0.08]],
  demoiselle: [[0, 0.008], [0.25, 0.04], [0.6, 0.05], [1, 0.025], [0.98, -0.02], [0.6, -0.04], [0.25, -0.03], [0.05, -0.005]],
  hymFore: [[0, 0], [0.2, 0.07], [0.6, 0.1], [0.9, 0.06], [1, 0.02], [0.9, -0.03], [0.5, -0.05], [0.15, -0.04]],
  mouche: [[0, 0], [0.2, 0.1], [0.55, 0.15], [0.9, 0.1], [1, 0.05], [0.85, -0.05], [0.5, -0.1], [0.2, -0.08]],
  moustique: [[0, 0.01], [0.3, 0.05], [0.8, 0.05], [1, 0.02], [0.9, -0.02], [0.4, -0.04], [0.1, -0.03]],
  membrane: [[0, 0.02], [0.3, 0.06], [0.8, 0.05], [1, 0], [0.8, -0.04], [0.3, -0.05]]
};
function contour(nom) {
  const raw = PTS[nom].map(p => new THREE.Vector3(p[0], p[1], 0));
  const cv = new THREE.CatmullRomCurve3(raw, true, 'centripetal');
  return cv.getPoints(48).map(v => [v.x, v.y]);
}
/* aile : racine à l'origine, envergure vers +Z, bord d'attaque vers +X. Longueur L en cm. */
function geoAile(nom, L, stretch) {
  const pts = contour(nom), sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ShapeGeometry(sh, 2), pos = g.attributes.position;
  let minc = 9, maxc = -9;
  for (let i = 0; i < pos.count; i++) { const c = pos.getY(i); if (c < minc) minc = c; if (c > maxc) maxc = c; }
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getX(i), c = pos.getY(i);
    uv[i * 2] = s; uv[i * 2 + 1] = (c - minc) / (maxc - minc);
    pos.setXYZ(i, c * L * (stretch || (/^(papilio|nymph|danaide|pierid|lycene)/.test(nom) ? 1.5 : 1.15)), 0, s * L);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
function toile(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function veines(x, w, h, r, coul, n, alpha) {
  x.strokeStyle = coul; x.globalAlpha = alpha; x.lineWidth = 1.4;
  for (let i = 0; i < n; i++) { const y1 = h * (0.12 + 0.76 * i / (n - 1)); x.beginPath(); x.moveTo(0, h * 0.5); x.quadraticCurveTo(w * 0.5, lerp(h * 0.5, y1, 0.5) + (r() - 0.5) * 6, w * 0.98, y1); x.stroke(); }
  x.globalAlpha = 1;
}
function texAile(spec, role, seed) {
  const a = spec.ailes, r = rnd(seed + (role === 'post' ? 7 : 1));
  return toile(256, 256, (x, w, h) => {
    const tex = a.tex;
    if (tex === 'transparent' || tex === 'bandes' || tex === 'membrane') {
      x.clearRect(0, 0, w, h);
      const teinte = col(a.teinte || '#ddd'), cs = '#' + teinte.getHexString();
      x.fillStyle = cs; x.globalAlpha = tex === 'membrane' ? 0.75 : 0.28; x.fillRect(0, 0, w, h); x.globalAlpha = 1;
      if (a.baseAmbre) { const g = x.createLinearGradient(0, 0, w * 0.4, 0); g.addColorStop(0, 'rgba(210,140,30,.7)'); g.addColorStop(1, 'rgba(210,140,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w * 0.4, h); }
      if (tex === 'bandes') { x.fillStyle = 'rgba(150,100,40,.55)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(w * (0.25 + i * 0.22), 0); x.lineTo(w * (0.38 + i * 0.22), 0); x.lineTo(w * (0.33 + i * 0.22), h); x.lineTo(w * (0.2 + i * 0.22), h); x.fill(); } }
      veines(x, w, h, r, '#2a2218', 9, tex === 'membrane' ? 0.7 : 0.8);
      x.strokeStyle = '#2a2218'; x.globalAlpha = 0.5; x.lineWidth = 1;
      for (let i = 1; i < 12; i++) { const px = w * i / 12; x.beginPath(); x.moveTo(px, h * (0.1 + r() * 0.1)); x.lineTo(px + (r() - 0.5) * 8, h * (0.8 - r() * 0.2)); x.stroke(); }
      x.globalAlpha = 1; x.fillStyle = '#3a2a14'; x.fillRect(w * 0.82, h * 0.02, w * 0.1, h * 0.07);
      x.strokeStyle = '#1c140c'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 2); x.lineTo(w, 2); x.stroke();
      return;
    }
    const base = a.base || '#444', tache = a.tache || '#fff', bord = a.bord || '#111';
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    if (tex === 'nacre') { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#b9c8ee'); g.addColorStop(0.5, '#f4e6f2'); g.addColorStop(1, '#a8d0e6'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    if (tex === 'plein') { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, a.depart || '#5a4ab8'); g.addColorStop(1, base); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = bord; x.lineWidth = 14; x.strokeRect(-2, -2, w + 4, h + 4); }
    if (tex === 'monarque') { x.fillStyle = base; x.fillRect(0, 0, w, h); }
    if (tex === 'vanesse') { x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = tache; x.beginPath(); x.moveTo(w * 0.35, 0); x.lineTo(w * 0.75, 0); x.lineTo(w * 0.55, h); x.lineTo(w * 0.2, h); x.fill(); }
    veines(x, w, h, r, 'rgba(0,0,0,0.5)', 9, 0.35);
    if (tex === 'euremaB') {
      // Relevé sur un spécimen CC0 (NSG group, Lund) : jaune vif, bordure sombre large à l'apex de l'aile avant, bord fin à l'aile arrière.
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#f7ea6a'); g.addColorStop(1, base); x.fillStyle = g; x.fillRect(0, 0, w, h);
      veines(x, w, h, r, 'rgba(150,120,0,0.3)', 9, 0.3);
      x.fillStyle = bord;
      if (role !== 'post') { x.beginPath(); x.moveTo(w * 0.80, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w * 0.93, h); x.quadraticCurveTo(w * 0.86, h * 0.4, w * 0.80, 0); x.fill(); }
      else { x.fillRect(w * 0.96, 0, w * 0.04, h); x.fillRect(w * 0.9, h * 0.97, w * 0.1, h * 0.03); }
      return;
    }
    if (tex === 'monarqueB') {
      // Relevé sur une photo de Commons (Jee et Rani Nature Photography, CC BY-SA 4.0) : orange, apex noir à bande blanche, bords noirs à points blancs.
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d8731c'); g.addColorStop(1, base); x.fillStyle = g; x.fillRect(0, 0, w, h);
      veines(x, w, h, r, 'rgba(120,50,10,0.45)', 9, 0.4);
      x.fillStyle = bord;
      if (role !== 'post') {
        x.beginPath(); x.moveTo(w * 0.70, 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(w * 0.80, h); x.quadraticCurveTo(w * 0.72, h * 0.5, w * 0.70, 0); x.fill();
        x.fillRect(0, 0, w, h * 0.05); x.fillRect(0, h * 0.93, w, h * 0.07);
        x.fillStyle = tache; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * (0.12 + i * 0.1), h * 0.965, 3.2, 0, TAU); x.fill(); }
        x.beginPath(); x.ellipse(w * 0.84, h * 0.20, w * 0.09, h * 0.07, 0.5, 0, TAU); x.fill();
        for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w * (0.86 + i * 0.02), h * (0.45 + i * 0.09), 4, 0, TAU); x.fill(); }
      } else {
        x.fillRect(w * 0.9, 0, w * 0.1, h); x.fillRect(0, 0, w, h * 0.06); x.fillRect(0, h * 0.92, w, h * 0.08);
        x.strokeStyle = 'rgba(40,18,8,0.6)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, h * (0.2 + i * 0.07)); x.lineTo(w * 0.9, h * (0.08 + i * 0.12)); x.stroke(); }
        x.fillStyle = tache; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(w * 0.95, h * (0.08 + i * 0.09), 3.6, 0, TAU); x.fill(); }
        for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(w * (0.2 + i * 0.1), h * 0.96, 3.2, 0, TAU); x.fill(); }
        x.fillStyle = bord; for (const [a, b] of [[0.55, 0.5], [0.45, 0.36], [0.65, 0.62]]) { x.beginPath(); x.arc(w * a, h * b, 7, 0, TAU); x.fill(); }
      }
      return;
    }
    if (tex === 'danaideG') {
      // Relevé sur un spécimen de Commons (Hue et Kergourlay, CC BY-SA 4.0) : brun chaud, sombre vers le corps, points crème au bord.
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#2a1a0e'); g.addColorStop(0.35, '#4a2a10'); g.addColorStop(1, base); x.fillStyle = g; x.fillRect(0, 0, w, h);
      veines(x, w, h, r, 'rgba(0,0,0,0.35)', 9, 0.35);
      x.fillStyle = tache;
      if (role !== 'post') { for (const [a, b] of [[0.62, 0.30], [0.50, 0.62], [0.78, 0.22], [0.70, 0.42]]) { x.beginPath(); x.arc(w * a, h * b, 3.5, 0, TAU); x.fill(); } }
      else { for (let i = 0; i < 8; i++) { const b = 0.12 + i * 0.105; x.beginPath(); x.ellipse(w * (0.9 - Math.abs(b - 0.5) * 0.12), h * b, 8, 6, 0, 0, TAU); x.fill(); } }
      return;
    }
    if (tex === 'vanesseB') {
      // Motif relevé sur une photo prise à La Réunion (J. Berger, CC BY 4.0) : brun, bande orange en biais, bord orange festonné, ocelles rouges.
      const P = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(w * a, h * b) : x.moveTo(w * a, h * b))); x.closePath(); x.fill(); };
      x.fillStyle = tache;
      if (role !== 'post') {
        P([[0.38, 0.02], [0.56, 0.02], [0.72, 0.98], [0.52, 0.98]]);
        x.fillStyle = '#f3efe4'; for (const [a, b, r2] of [[0.80, 0.14, 5], [0.86, 0.22, 4], [0.90, 0.10, 3], [0.74, 0.20, 3]]) { x.beginPath(); x.arc(w * a, h * b, r2, 0, TAU); x.fill(); }
      } else {
        P([[0.74, 0.02], [1, 0.02], [1, 0.98], [0.74, 0.98]]);
        x.fillStyle = '#7a1a10'; for (const b of [0.3, 0.68]) { x.beginPath(); x.arc(w * 0.84, h * b, 9, 0, TAU); x.fill(); }
        x.fillStyle = '#1d1410'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(w * 0.96, h * (0.1 + i * 0.16), 5, 0, TAU); x.fill(); }
      }
      return;
    }
    if (tex === 'phorbantaM' || tex === 'phorbantaF') {
      // Motif relevé sur la planche Iconographia Zoologica (domaine public) : mâle noir à plages turquoise, femelle brune à petites taches crème.
      const E = (cx, cy, rx, ry, rot) => { x.beginPath(); x.ellipse(w * cx, h * cy, w * rx, h * ry, rot || 0, 0, TAU); x.fill(); };
      x.fillStyle = tache;
      const P = (pts) => { x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(w * q[0], h * q[1]) : x.moveTo(w * q[0], h * q[1])); x.closePath(); x.fill(); };
      const patchAr = [[0.14, 0.25], [0.4, 0.2], [0.56, 0.4], [0.8, 0.68], [0.75, 0.78], [0.5, 0.62], [0.2, 0.52]];
      const margeAr = (n, rx, ry) => { for (let i = 0; i < n; i++) E(0.9 - i * 0.012 - (i >= n - 2 ? 0.05 : 0), 0.4 + i * (0.5 / n), rx, ry, 0.2); };
      if (tex === 'phorbantaM') {
        if (role !== 'post') {
          /* bande de 6 cases empilées au milieu de l'aile (photos) + deux petites taches vers la pointe */
          P([[0.41, 0.12], [0.43, 0.25], [0.40, 0.38], [0.43, 0.5], [0.40, 0.63], [0.43, 0.76], [0.41, 0.88], [0.53, 0.86], [0.51, 0.72], [0.54, 0.6], [0.51, 0.48], [0.54, 0.36], [0.51, 0.24], [0.54, 0.1]]);
          x.strokeStyle = base; x.lineWidth = 3; for (const yy of [0.25, 0.37, 0.5, 0.62, 0.74]) { x.beginPath(); x.moveTo(w * 0.39, h * yy); x.lineTo(w * 0.56, h * yy - 3); x.stroke(); }
          E(0.80, 0.10, 0.03, 0.022); E(0.89, 0.07, 0.018, 0.016);
        } else { P(patchAr); margeAr(7, 0.022, 0.03); }
      } else if (role === 'post') { P(patchAr); margeAr(8, 0.026, 0.036); }
      else {
        E(0.43, 0.17, 0.04, 0.05, 0.2); E(0.46, 0.34, 0.045, 0.06, 0.2); E(0.45, 0.53, 0.04, 0.06, 0.1); E(0.42, 0.72, 0.035, 0.06, 0);
        E(0.80, 0.10, 0.02, 0.02); E(0.88, 0.07, 0.015, 0.015);
      }
    }
    if (tex === 'taches') { x.fillStyle = tache; for (let i = 0; i < (role === 'post' ? 7 : 6); i++) { x.beginPath(); x.ellipse(w * (0.28 + i * 0.1), h * (0.3 + (i % 3) * 0.2), 14 + (i % 3) * 5, 10 + (i % 2) * 6, 0.4, 0, TAU); x.fill(); } }
    if (tex === 'bordure' || tex === 'monarque' || tex === 'vanesse' || tex === 'nacre') {
      x.strokeStyle = bord; x.lineWidth = tex === 'monarque' ? 36 : 22; x.strokeRect(-4, -4, w + 8, h + 8);
      if (tex === 'monarque' && role !== 'post') { x.fillStyle = bord; x.fillRect(w * 0.7, 0, w * 0.3, h); x.fillStyle = tache; x.fillRect(w * 0.76, h * 0.2, 14, 14); x.fillRect(w * 0.84, h * 0.4, 14, 14); }
      x.fillStyle = tache; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(w * (0.12 + i * 0.11), h * 0.06 + (i % 2) * 4, 5, 0, TAU); x.fill(); x.beginPath(); x.arc(w * (0.12 + i * 0.11), h * 0.94 - (i % 2) * 4, 5, 0, TAU); x.fill(); }
      if (tex === 'monarque' && role === 'post') { x.fillStyle = bord; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(w * (0.35 + i * 0.16), h * 0.5, 8, 0, TAU); x.fill(); } }
    }
  });
}

const pv0 = (w, v) => { for (let k = 0; k < w.pivots.length; k++) if (k === 0) w.pivots[k].visible = v; };
/* ---------- classe principale ---------- */
class Bestiole {
  constructor(spec, o) {
    o = o || {};
    this.spec = spec; this.graine = o.graine || 1; this.r = rnd(this.graine * 977);
    this.echelle = o.echelle || 1;
    this.objet = new THREE.Group(); this.corps = new THREE.Group(); this.objet.add(this.corps);
    this.ailes = []; this.pattes = []; this.antennes = []; this.balanciers = []; this.parts = {};
    this.t = this.r() * 20; this.ralenti = 'auto'; this.etat = 'vol'; this.fVol = 1; this.zone = { cx: 0, cz: 0, r: 220, ymin: 25, ymax: 160 };
    this.cap = this.r() * TAU; this.v = 0; this.pitch = 0; this.roll = 0; this.bob = 0; this.compteurPas = 0; this.mode = null;
    this.ia = { t: 0, capCible: this.cap, vCible: 80, yCible: 80, plane: 0, pause: 0, perch: null, perchT: 0, pivotT: 0, sacT: 0, wob: this.r() * 10 };
    this.statsVol = { battements: 0 };
    this.visHz = 0; this.blur = 0; this.hzReel = (spec.hz && spec.hz.v) || 0;
    construire(this);
    this.objet.scale.setScalar(this.echelle);
    this.objet.position.set(0, spec.mv.kind === 'marche' || spec.type === 'cafard' ? 0 : 80, 0);
    this.sol = !!(['marche', 'coccinelle', 'hanneton'].indexOf(spec.mv.kind) > -1 && spec.mv.kind === 'marche');
    if (this.sol) { this.etat = 'marche'; this.fVol = 0; }
    this.fixerAilesRepos();
    this.hSol = 0; for (const p of this.pattes) this.hSol = Math.max(this.hSol, -p.rest.y);          /* de combien le corps est au-dessus de ses pieds */
    this.modele = null; this.vie = null; this.auSol = this.sol; this.omega = 0; this.niveauVoulu = o.niveau || 'moyen'; this.options = o; this.fini = false;
    this.pret = o.blender === false ? Promise.resolve(null) : this.habiller(o);
  }
  /* le modèle de Blender remplace l'ancien quand il est prêt ; s'il manque un fichier ou la bibliothèque de lecture, l'ancien reste */
  async habiller(o) { try { const K = await import('./kwelafe-insectes.js'); return await K.habiller(this, o); } catch (e) { return null; } }
  tailleCm() { return this.spec.L.v; }
  regler(o) { for (const k in o) this[k] = o[k]; if (o.etat === 'pose' && this.spec.mv.kind !== 'marche') this.ia.perch = null; if (o.etat) { this.veutPose = o.etat === 'pose'; if (this.veutPose && !this.vie && this.objet.position.y <= 0.5) { this.auSol = true; this.fVol = 0; } if (o.etat === 'vol' && this.elytres) this.ia.phase = 'vol'; } return this; }
  /* ralenti effectif : 'auto' choisit pour que les battements restent lisibles */
  facteurTemps() {
    if (typeof this.ralenti === 'number') return this.ralenti;
    return 1; /* « réel » : les ailes trop rapides pour l'œil sont montrées en flou de mouvement */
  }
  fixerAilesRepos() { this.majAiles(0, 0); }
  /* ---- ailes ---- */
  majAiles(dt, tVis) {
    const s = this.spec, c = s.cin, rp = s.repos, f = this.fVol;
    const visHz = (this.hzReel || 0) * this.facteurTemps();
    this.visHz = visHz;
    /* au-delà de 14 battements affichés par seconde : on affiche à 7 Hz et on ajoute du flou de mouvement */
    const aff = visHz > 14 ? 7 + 0.0 : visHz;
    this.blur = visHz > 14 ? clamp((visHz - 14) / 40, 0.25, 1) : 0;
    this.affHz = aff;
    this.phaseVis = (this.phaseVis || 0) + dt * TAU * aff;
    const ph = this.phaseVis;
    const plane = this.ia.plane;
    for (const w of this.ailes) {
      const lag = w.role === 'post' ? c.dephase : 0;
      const amp = c.flap * (1 - 0.8 * plane) * (w.ech || 1);
      for (let k = 0; k < w.pivots.length; k++) {
        const pv = w.pivots[k], ghost = k > 0;
        const dph = ghost ? (k % 2 ? 1 : -1) * 0.35 * k * this.blur : 0;
        const p = ph + lag + dph;
        const volFlap = c.off + amp * (Math.sin(p) + c.asym * 0.3 * Math.sin(2 * p + 0.8));
        const volSweep = c.sweep * Math.cos(p) * (1 - 0.7 * plane);
        const volTwist = 0.5 * Math.cos(p + 0.6) * (this.spec.type === 'papillon' ? 0.3 : 1);
        let rf = rp.flap, rs = rp.sweep;
        if (this.etat === 'pose' && (this.spec.type === 'papillon')) rf = rp.flap - 0.5 * (1 + Math.sin(this.t * 0.9 + w.dec)) * 0.45;
        const flap = lerp(rf, volFlap, f), sweep = lerp(rs, volSweep, f);
        pv.rotation.set(-flap * w.sgn, sweep * w.sgn, volTwist * f * 0.5 * w.sgn * 0 + (f > 0 ? volTwist * f * 0.3 : 0), 'YXZ');
        if (ghost) pv.visible = this.blur > 0 && f > 0.1;
        if (ghost && pv.children[0]) pv.children[0].material.opacity = 0.22 * this.blur;
      }
      if (this.elytres) pv0(w, f > 0.12);
      if (w.principal && w.principal.material.transparent) w.principal.material.opacity = this.blur > 0 && f > 0.1 ? 0.5 : 1;
    }
    for (const bl of this.balanciers) bl.rotation.z = Math.sin(ph * 2) * 0.6 * f;
    this.statsVol.battements += (this.hzReel || 0) * dt * this.facteurTemps() * f;
  }
  /* ---- maj ---- */
  maj(dt) {
    dt = Math.min(dt, 0.05);
    const ft = this.facteurTemps(), d = dt * ft;
    this.t += d;
    if (this.vie) { this.vie.maj(d, dt); if (this.modele) this.modele.maj(dt); return; }
    const cap0 = this.cap;
    if (this.etat !== 'marche') this.fVol += (((this.etat === 'vol') ? 1 : 0) - this.fVol) * clamp(dt * 8, 0, 1);
    else this.fVol = 0;
    this.comportement(d);
    if (this.modele) {
      this.omega = d > 0 ? angdiff(cap0, this.cap) / d : 0; this.auSol = this.etat === 'marche' || (this.etat === 'pose' && this.objet.position.y <= ((this.zone && this.zone.sol) || 0) + 0.02);
      this.vMarche = this.spec.mv.v ? this.spec.mv.v[1] : 10; this.objet.rotation.set(0, -this.cap, 0); this.modele.maj(dt); return;
    }
    this.majAiles(dt, 0);
    this.majPattes(d);
    for (const a of this.antennes) { a.g.rotation.z = a.rz + Math.sin(this.t * a.f) * 0.12; a.g.rotation.y = a.ry + Math.sin(this.t * a.f * 0.7 + 1) * 0.15; }
    const o = this.objet;
    o.rotation.set(0, -this.cap, 0);
    this.corps.rotation.set(this.roll, 0, this.pitch);
    this.corps.position.y = (this.baseY || (this.etat === 'pose' ? this.hSol * (1 - this.fVol) : 0)) + this.bob;
  }
  /* ---- pattes ---- */
  majPattes(d) {
    if (!this.pattes.length) return;
    const marche = this.etat === 'marche';
    const v = this.v;
    const pasMax = (this.spec.mv.pas || 0.05) * 100;
    if (marche) this.compteurPas += (v > 0.5 ? v / Math.max(0.3, this.stride * 4) : 0) * d;
    for (const p of this.pattes) {
      let tx, ty, tz;
      if (marche) {
        const ph = (this.compteurPas + p.groupe * 0.5) % 1;
        const stance = ph < 0.5;
        const u = stance ? ph * 2 : (ph - 0.5) * 2;
        const along = stance ? lerp(1, -1, u) : lerp(-1, 1, u);
        const haut = stance ? 0 : Math.sin(u * PI) * p.lev;
        const mov = v > 0.5 ? 1 : 0;
        tx = p.rest.x + along * this.stride * mov; ty = p.rest.y + haut * mov; tz = p.rest.z;
      } else {
        const sw = Math.sin(this.t * 3 + p.dec), pose = this.etat === 'pose' ? 1 - this.fVol : 0;       /* posé : les pieds vont au sol au lieu de pendre */
        tx = lerp(p.pend.x + sw * 0.05 * this.spec.L.v, p.rest.x, pose); ty = lerp(p.pend.y + Math.cos(this.t * 2.3 + p.dec) * 0.04 * this.spec.L.v, p.rest.y, pose); tz = lerp(p.pend.z, p.rest.z, pose);
      }
      ik(p, tx, ty, tz);
    }
  }
  comportement(d) { comportement(this, d); }
  dispose() { this.fini = true; if (this.modele) { this.modele.liberer(); this.modele = null; } this.objet.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); }
}

/* ---------- pattes : chaîne à deux segments résolue par cinématique inverse ---------- */
function creerPatte(b, hanche, a, bb, rest, pend, groupe, lev, epais, coul, dec) {
  const g = new THREE.Group(); g.position.copy(hanche);
  const haut = new THREE.Group(), bas = new THREE.Group(); g.add(haut); haut.add(bas); bas.position.x = a;
  const ep = epais || 0.03 * b.spec.L.v;
  const mh = tige(new THREE.Vector3(0, 0, 0), new THREE.Vector3(a, 0, 0), ep, ep * 0.8, coul);
  const mb = tige(new THREE.Vector3(0, 0, 0), new THREE.Vector3(bb, 0, 0), ep * 0.8, ep * 0.35, coul);
  haut.add(mh); bas.add(mb);
  b.corps.add(g);
  b.pattes.push({ g, haut, bas, a, b: bb, hanche: hanche.clone(), rest, pend, groupe, lev, dec: dec || 0 });
}
const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);
function ik(p, tx, ty, tz) {
  const dx = tx - p.hanche.x, dy = ty - p.hanche.y, dz = tz - p.hanche.z;
  let L = Math.hypot(dx, dy, dz); const mn = Math.abs(p.a - p.b) + 1e-4, mx = p.a + p.b - 1e-4;
  const Lc = clamp(L, mn, mx);
  _bx.set(dx, dy, dz).normalize();
  _bz.crossVectors(_bx, _up); if (_bz.lengthSq() < 1e-6) _bz.set(0, 0, 1); _bz.normalize();
  _by.crossVectors(_bz, _bx);
  _m.makeBasis(_bx, _by, _bz); p.g.quaternion.setFromRotationMatrix(_m);
  const ca = clamp((p.a * p.a + Lc * Lc - p.b * p.b) / (2 * p.a * Lc), -1, 1), al = Math.acos(ca);
  const ck = clamp((p.a * p.a + p.b * p.b - Lc * Lc) / (2 * p.a * p.b), -1, 1), ka = Math.acos(ck);
  p.haut.rotation.z = al; p.bas.rotation.z = -(PI - ka);
}

/* ---------- constructeurs de modèles ---------- */
function ajouterAile(b, nom, L, role, coulMat, dec, hanche, plan, sgnList, nbFantomes, ech, stretch) {
  const geo = geoAile(nom, L, stretch);
  const trans = coulMat.transparent;
  for (const sgn of sgnList || [1, -1]) {
    const w = { role, sgn, pivots: [], dec: dec + (sgn < 0 ? 0.3 : 0), ech: ech || 1 };
    const nF = trans ? (nbFantomes || 2) : (nbFantomes || 2);
    for (let k = 0; k <= nF; k++) {
      const pv = new THREE.Group(); pv.position.copy(hanche); pv.scale.z = sgn;
      const m = new THREE.Mesh(geo, k === 0 ? coulMat : coulMat.clone());
      if (k > 0) { m.material.transparent = true; m.material.opacity = 0.2; m.material.depthWrite = false; }
      pv.add(m); if (plan) pv.rotation.order = 'YXZ';
      b.corps.add(pv); w.pivots.push(pv); if (k === 0) w.principal = m;
    }
    b.ailes.push(w);
  }
}
const matAile = tex => new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.7, metalness: 0, transparent: true, alphaTest: 0.05 });
const matAileOpaque = tex => new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.65, metalness: 0.02, transparent: false, alphaTest: 0.05 });

function antennes(b, base, L, c, fil, ecart, f) {
  for (const sgn of [1, -1]) {
    const g = new THREE.Group(); g.position.copy(base);
    g.add(tige(new THREE.Vector3(0, 0, 0), new THREE.Vector3(L, 0.15 * L, 0), fil, fil * 0.5, c));
    b.corps.add(g);
    b.antennes.push({ g, rz: 0.15, ry: sgn * ecart, f: f || 2, });
    g.rotation.y = sgn * ecart;
  }
}

function construire(b) {
  const s = b.spec, T = s.type, L = s.L.v, cs = s.corps, seed = b.graine;
  if (T === 'papillon') {
    const env = s.ailes.env, ech = env / 8;
    const bodyL = L, rb = bodyL * 0.07;
    const col1 = col(cs.couleur), col2 = col(cs.ventre);
    const g = lathe([[-bodyL * 0.5, rb * 0.15], [-bodyL * 0.38, rb * 0.55], [-bodyL * 0.1, rb * 0.75], [bodyL * 0.05, rb * 1.2], [bodyL * 0.28, rb * 1.35], [bodyL * 0.42, rb * 0.9], [bodyL * 0.5, rb * 0.15]],
      (x, y) => (y < -rb * 0.1 ? col2 : col1), 12);
    b.corps.add(meshV(g));
    { const tt = boule(rb * 1.2, 0x141414, 1, 1, 1.1, true); tt.position.set(bodyL * 0.53, rb * 0.1, 0); b.corps.add(tt); }
    antennes(b, new THREE.Vector3(bodyL * 0.55, rb * 0.5, 0), bodyL * 0.8, '#1a1a1a', rb * 0.12, 0.25, 1.6);
    const spanF = env * 0.5 * 0.92, spanH = env * 0.5 * 0.86;
    const mf = matAileOpaque(texAile(s, 'ant', seed)), mh = matAileOpaque(texAile(s, 'post', seed));
    ajouterAile(b, s.ailes.ant, spanF, 'ant', mf, 0, new THREE.Vector3(bodyL * 0.2, rb * 0.5, rb * 0.5), true, null, 2, 1);
    ajouterAile(b, s.ailes.post, spanH, 'post', mh, 0.4, new THREE.Vector3(bodyL * 0.1, rb * 0.3, rb * 0.5), true, null, 2, 1);
    /* pattes fines repliées */
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      const hip = new THREE.Vector3(bodyL * (0.3 - i * 0.12), -rb * 0.5, sg * rb * 0.5);
      creerPatte(b, hip, bodyL * 0.28, bodyL * 0.3, { x: hip.x + (i - 1) * 0.1 * bodyL, y: -bodyL * 0.3, z: sg * bodyL * 0.15 }, { x: hip.x - bodyL * 0.12, y: -bodyL * 0.18, z: sg * bodyL * 0.1 }, (i + (sg > 0 ? 0 : 1)) % 2, 0.1, rb * 0.15, '#2a2a2a', i);
    }
    b.stride = bodyL * 0.1;
  }
  else if (T === 'libellule' || T === 'demoiselle') {
    const dem = T === 'demoiselle', env = s.ailes.env;
    const tot = L, rb = tot * (dem ? 0.035 : 0.06);
    const abL = tot * (dem ? 0.68 : 0.58), thL = tot * 0.17, hdL = tot * 0.08;
    const cA = col(cs.abdo), cT = col(cs.thorax), cH = col(cs.tete), cR = col(cs.raie);
    /* abdomen segmenté : 10 segments avec bague plus sombre */
    const ab = lathe([[-abL, rb * 0.25], [-abL * 0.9, rb * 0.55], [-abL * 0.6, rb * 0.5], [-abL * 0.35, rb * 0.55], [-abL * 0.05, rb * (dem ? 0.6 : 0.95)], [0, rb * 0.9]],
      (x, y, z) => { const u = (-x) / abL, seg = Math.floor(u * 10), rt = (u * 10 - seg); const baque = rt > 0.88; const c = baque ? cR.clone() : cA.clone(); if (y > rb * 0.2) c.lerp(cR, 0.45); return c; }, 12);
    b.corps.add(meshV(ab, matLuisantV()));
    const th = lathe([[0, rb * 0.9], [thL * 0.3, rb * 1.7], [thL * 0.7, rb * 1.8], [thL, rb * 1.2]], (x, y) => cT, 14);
    b.corps.add(meshV(th, matLuisantV()));
    const tete = new THREE.Group(); tete.position.set(thL + hdL * 0.5, 0, 0);
    tete.add(boule(rb * 1.3, cH, 0.9, 0.9, 1.2, true));
    for (const sg of [1, -1]) { const oeil = boule(rb * (dem ? 1.35 : 1.7), cs.tete, 0.9, 1, 1, true); oeil.position.set(rb * 0.1, rb * 0.25, sg * rb * (dem ? 1.2 : 1.1)); tete.add(oeil); }
    b.corps.add(tete);
    b.corps.position.x = 0;
    const hs = new THREE.Vector3(thL * 0.55, rb * 1.4, rb * 0.6), hs2 = new THREE.Vector3(thL * 0.3, rb * 1.4, rb * 0.6);
    const etro = !!s.ailes.etroites, span = env * 0.5;
    const tf = texAile(s, 'ant', seed), mf = matAile(tf);
    if (dem) { ajouterAile(b, 'demoiselle', span, 'ant', mf, 0, hs, true, null, 2); ajouterAile(b, 'demoiselle', span, 'post', matAile(texAile(s, 'post', seed)), 1, hs2, true, null, 2); }
    else { ajouterAile(b, 'odoFore', span, 'ant', mf, 0, hs, true, null, 2); ajouterAile(b, 'odoHind', span * 0.97, 'post', matAile(texAile(s, 'post', seed)), 1, hs2, true, null, 2); }
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      const hip = new THREE.Vector3(thL * (0.8 - i * 0.28), -rb * 1.2, sg * rb * 0.8);
      creerPatte(b, hip, tot * 0.1, tot * 0.1, { x: hip.x, y: -tot * 0.12, z: sg * tot * 0.05 }, { x: hip.x - tot * 0.05, y: -tot * 0.12, z: sg * tot * 0.05 }, (i + (sg > 0 ? 0 : 1)) % 2, 0.05, rb * 0.12, '#1c1c1c', i);
    }
    b.stride = tot * 0.05; b.corps.position.x = -thL * 0.4;
  }
  else if (T === 'guepe' || T === 'abeille') {
    const guepe = T === 'guepe', tot = L, rb = tot * (guepe ? 0.11 : 0.15);
    const cT = col(cs.thorax), cA = col(cs.abdo), cR = col(cs.raie);
    const th = lathe([[0, rb * 0.5], [tot * 0.07, rb * 1.1], [tot * 0.2, rb * 1.15], [tot * 0.3, rb * 0.6]], () => cT, 14);
    b.corps.add(meshV(th));
    const pet = guepe ? tot * 0.12 : tot * 0.02;
    const ab = lathe([[-tot * 0.45 - pet, rb * 0.15], [-tot * 0.38 - pet, rb * (guepe ? 0.7 : 1.1)], [-tot * 0.22 - pet, rb * (guepe ? 1.0 : 1.25)], [-tot * 0.06 - pet, rb * (guepe ? 0.55 : 1.1)], [-pet * 0.3, rb * (guepe ? 0.18 : 0.6)], [0, rb * 0.4]],
      (x, y, z) => { const u = (-x) / (tot * 0.45 + pet); const band = Math.floor(u * (guepe ? 6 : 8)) % 2 === 0; if (!guepe) { const f = u * 6 - Math.floor(u * 6); return (u > 0.82 || (u > 0.3 && f > 0.62)) ? cR : cA; } return (u > 0.05 && band) ? cR : cA; }, 14);
    b.corps.add(meshV(ab));
    const hd = new THREE.Group(); hd.position.set(tot * 0.36, 0, 0);
    hd.add(boule(rb * 0.9, cs.tete, 1, 1, 1.05)); for (const sg of [1, -1]) { const oe = boule(rb * 0.55, '#2a1a10', 1, 1.2, 0.8, true); oe.position.set(rb * 0.2, rb * 0.15, sg * rb * 0.65); hd.add(oe); }
    b.corps.add(hd);
    antennes(b, new THREE.Vector3(tot * 0.42, rb * 0.3, 0), tot * 0.3, '#1a1a1a', rb * 0.07, 0.35, 2.2);
    const span = s.ailes.env * 0.5;
    const hs = new THREE.Vector3(tot * 0.15, rb * 1.1, rb * 0.5);
    ajouterAile(b, 'hymFore', span, 'ant', matAile(texAile(s, 'ant', seed)), 0, hs, true, null, 2);
    ajouterAile(b, 'hymFore', span * 0.7, 'post', matAile(texAile(s, 'post', seed)), 0, hs.clone().add(new THREE.Vector3(-tot * 0.02, 0, 0)), true, null, 2, 0.8);
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      const hip = new THREE.Vector3(tot * (0.24 - i * 0.07), -rb * 0.9, sg * rb * 0.5);
      const pend = guepe && i === 2 ? { x: hip.x - tot * 0.25, y: -tot * 0.32, z: sg * tot * 0.08 } : { x: hip.x - tot * 0.04, y: -tot * 0.22, z: sg * tot * 0.08 };
      creerPatte(b, hip, tot * (guepe ? 0.26 : 0.14), tot * (guepe ? 0.28 : 0.14), { x: hip.x, y: -tot * 0.18, z: sg * tot * 0.12 }, pend, (i + (sg > 0 ? 0 : 1)) % 2, 0.06, rb * 0.15, guepe ? '#d9951f' : '#1c1c1c', i);
    }
    b.stride = tot * 0.06; b.corps.position.x = -tot * 0.05;
  }
  else if (T === 'moustique' || T === 'mouche') {
    const mous = T === 'moustique', tot = L, rb = tot * (mous ? 0.1 : 0.2);
    const cT = col(cs.thorax), cA = col(cs.abdo), cR = col(cs.raie);
    const th = lathe([[0, rb * 0.5], [tot * 0.07, rb * 1.1], [tot * 0.2, rb * (mous ? 1.15 : 1.4)], [tot * 0.32, rb * 0.7]],
      (x, y, z) => { if (mous && Math.abs(z) < rb * 0.18 && y > 0) return cR; if (!mous && T === 'mouche' && s.id === 'mouche-fruits' && y > 0 && Math.abs(z) > rb * 0.4 && Math.abs(z) < rb * 0.8) return cR; if (!mous && s.id === 'mouche-domestique' && y > 0 && [0.12, 0.38, 0.64].some(c => Math.abs(Math.abs(z) / rb - c) < 0.07)) return cR; return cT; }, 14);
    b.corps.add(meshV(th));
    const ab = lathe([[-tot * (mous ? 0.5 : 0.4), rb * 0.2], [-tot * (mous ? 0.4 : 0.32), rb * (mous ? 0.55 : 0.9)], [-tot * 0.16, rb * (mous ? 0.6 : 1.1)], [-tot * 0.02, rb * 0.7], [0, rb * 0.4]],
      (x, y, z) => { const u = (-x) / (tot * 0.5); const band = Math.floor(u * 7) % 2 === 1; return (mous && band && Math.abs(z) > rb * 0.22) ? cR : cA; }, 14);
    b.corps.add(meshV(ab));
    const hd = new THREE.Group(); hd.position.set(tot * 0.37, 0, 0);
    hd.add(boule(rb * 0.8, cs.tete, 1, 1, 1));
    for (const sg of [1, -1]) { const oe = boule(rb * 0.7, mous ? '#25161c' : '#8a1c14', 0.9, 1.1, 0.9, true); oe.position.set(rb * 0.2, rb * 0.15, sg * rb * 0.6); hd.add(oe); }
    if (mous) hd.add(tige(new THREE.Vector3(rb * 0.5, -rb * 0.1, 0), new THREE.Vector3(tot * 0.36, -rb * 0.45, 0), rb * 0.14, rb * 0.05, '#222'));
    b.corps.add(hd);
    antennes(b, new THREE.Vector3(tot * 0.42, rb * 0.3, 0), tot * (mous ? 0.3 : 0.18), '#222', rb * 0.07, 0.3, 3);
    const span = s.ailes.env * 0.5, hs = new THREE.Vector3(tot * 0.15, rb * 1.0, rb * 0.5);
    ajouterAile(b, mous ? 'moustique' : 'mouche', span, 'ant', matAile(texAile(s, 'ant', seed)), 0, hs, true, null, 2);
    for (const sg of [1, -1]) { const bl = new THREE.Group(); bl.position.set(tot * 0.06, rb * 0.5, sg * rb * 0.5); bl.add(tige(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, sg * tot * 0.06), rb * 0.05, rb * 0.04, '#ddd')); const kn = boule(rb * 0.1, '#eee'); kn.position.z = sg * tot * 0.06; bl.add(kn); b.corps.add(bl); b.balanciers.push(bl); }
    const lg = mous ? 0.28 : 0.15;
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      const hip = new THREE.Vector3(tot * (0.22 - i * 0.07), -rb * 0.9, sg * rb * 0.4);
      const pend = mous ? { x: hip.x - tot * (0.1 + 0.18 * i), y: -tot * 0.28, z: sg * tot * 0.14 } : { x: hip.x - tot * 0.03, y: -tot * 0.2, z: sg * tot * 0.1 };
      creerPatte(b, hip, tot * lg, tot * lg * 1.1, { x: hip.x, y: -tot * 0.2, z: sg * tot * 0.2 }, pend, (i + (sg > 0 ? 0 : 1)) % 2, 0.06, rb * 0.08, mous ? '#1a1a1a' : '#222', i);
    }
    b.stride = tot * 0.08; b.corps.position.x = -tot * 0.05;
  }
  else if (T === 'hanneton' || T === 'coccinelle') {
    const coc = T === 'coccinelle', tot = L, rb = tot * (coc ? 0.4 : 0.3), cE = col(cs.elytres), cT = col(cs.tete);
    /* corps */
    const dessous = lathe([[-tot * 0.45, rb * 0.2], [-tot * 0.3, rb * 0.85], [0, rb], [tot * 0.25, rb * 0.8], [tot * 0.4, rb * 0.25]], () => col(coc ? '#1a1a1a' : '#6a4824'), 16, 0.55);
    b.corps.add(meshV(dessous));
    const pron = lathe([[tot * 0.2, rb * 0.5], [tot * 0.3, rb * 0.72], [tot * 0.42, rb * 0.55], [tot * 0.48, rb * 0.25]], (x, y, z) => coc ? (Math.abs(z) > rb * 0.3 && x > tot * 0.35 && y > -rb * 0.1 ? '#efe6c8' : '#141414') : cT, 14, 0.7);
    b.corps.add(meshV(pron));
    const hd = boule(rb * 0.45, cs.tete, 1.05, 0.7, 0.95); hd.position.set(tot * 0.52, 0, 0); b.corps.add(hd);
    antennes(b, new THREE.Vector3(tot * 0.58, 0, 0), tot * 0.2, '#2a1a10', rb * 0.05, 0.5, 1.8);
    /* élytres : deux demi-coques articulées, tournent pour s'ouvrir */
    const elTex = toile(256, 256, (x, w, h) => {
      x.fillStyle = cs.elytres; x.fillRect(0, 0, w, h);
      if (coc) { x.fillStyle = '#111'; [[0.04, 0.2, 13], [0.4, 0.3, 21], [0.72, 0.28, 20], [0.42, 0.7, 21]].forEach(p => { x.beginPath(); x.arc(w * p[0], h * p[1], p[2], 0, TAU); x.fill(); }); }
      else { x.globalAlpha = 0.25; x.fillStyle = '#4a3010'; for (let i = 0; i < 160; i++) x.fillRect(Math.random() * w, Math.random() * h, 3, 1.5); x.globalAlpha = 0.6; x.strokeStyle = '#6a4818'; x.lineWidth = 2; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, h * i / 5); x.lineTo(w, h * i / 5); x.stroke(); } }
    });
    const elMat = new THREE.MeshStandardMaterial({ map: elTex, roughness: coc ? 0.25 : 0.7, metalness: coc ? 0.3 : 0 });
    b.elytres = [];
    for (const sg of [1, -1]) {
      const pv = new THREE.Group(); pv.position.set(tot * 0.2, rb * 0.5, sg * rb * 0.85);
      const g = new THREE.SphereGeometry(1, 20, 14, 0, TAU, 0, PI / 2); g.scale(tot * 0.36, rb * 0.62, rb * 0.5 * (coc ? 1.1 : 1)); g.translate(-tot * 0.34, 0, -sg * rb * 0.35);
      const m = new THREE.Mesh(g, elMat); pv.add(m); b.corps.add(pv); b.elytres.push({ pv, sgn: sg });
    }
    const span = s.ailes.env * 0.5, hs = new THREE.Vector3(tot * 0.15, rb * 0.5, rb * 0.3);
    ajouterAile(b, 'membrane', span, 'ant', matAile(texAile(s, 'ant', seed)), 0, hs, true, null, 2);
    for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
      const hip = new THREE.Vector3(tot * (0.3 - i * 0.2), -rb * 0.35, sg * rb * 0.45);
      creerPatte(b, hip, tot * 0.28, tot * 0.28, { x: hip.x, y: -tot * 0.25, z: sg * tot * 0.4 }, { x: hip.x - tot * 0.05, y: -tot * 0.18, z: sg * tot * 0.25 }, (i + (sg > 0 ? 0 : 1)) % 2, tot * 0.08, rb * (coc ? 0.15 : 0.09), coc ? '#1a1a1a' : '#4a2412', i);
    }
    b.stride = tot * 0.25; b.baseY = tot * 0.25;
  }
  else if (T === 'cafard' || T === 'fourmi' ) {
    const tot = L, cB = cs.couleur;
    if (T === 'cafard') {
      const rb = tot * 0.23, g = lathe([[-tot * 0.45, rb * 0.3], [-tot * 0.3, rb * 1.0], [0, rb * 1.1], [tot * 0.15, rb * 0.95], [tot * 0.3, rb * 0.6]], (x, y) => y > 0 ? col(cs.elytres) : col('#3a2210'), 16, 0.38);
      b.corps.add(meshV(g));
      const pron = lathe([[tot * 0.15, rb * 0.5], [tot * 0.26, rb * 0.95], [tot * 0.38, rb * 0.8], [tot * 0.44, rb * 0.4]], (x, y) => col(Math.abs(x - tot * 0.3) < tot * 0.07 ? '#b0481e' : '#c98a40'), 14, 0.35); b.corps.add(meshV(pron));
      const hd = boule(rb * 0.55, cs.tete, 1.1, 0.5, 0.9); hd.position.set(tot * 0.48, -rb * 0.1, 0); b.corps.add(hd);
      antennes(b, new THREE.Vector3(tot * 0.54, 0, 0), tot * 1.2, '#6a3a1c', rb * 0.04, 0.35, 5);
      for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
        const hip = new THREE.Vector3(tot * (0.28 - i * 0.2), -rb * 0.3, sg * rb * 0.8);
        creerPatte(b, hip, tot * 0.22, tot * 0.25, { x: hip.x + (i === 0 ? 0.08 : i === 2 ? -0.05 : 0) * tot, y: -rb * 1.1 - tot * 0.05, z: sg * tot * 0.36 }, { x: hip.x, y: -tot * 0.15, z: sg * tot * 0.26 }, (i + (sg > 0 ? 0 : 1)) % 2, tot * 0.07, rb * 0.15, '#2a1608', i);
      }
      b.stride = tot * 0.15; b.baseY = rb * 1.1 + tot * 0.05;
    } else if (T === 'fourmi') {
      const rb = tot * 0.14;
      const ab = lathe([[-tot * 0.5, rb * 0.2], [-tot * 0.4, rb * 1.0], [-tot * 0.22, rb * 1.1], [-tot * 0.12, rb * 0.5]], () => col(cB), 12); b.corps.add(meshV(ab));
      const th = lathe([[-tot * 0.1, rb * 0.3], [0, rb * 0.55], [tot * 0.12, rb * 0.5], [tot * 0.2, rb * 0.3]], () => col(cB), 10); b.corps.add(meshV(th));
      const hd = boule(rb * 0.75, cs.tete, 1.1, 0.9, 0.9); hd.position.set(tot * 0.3, 0, 0); b.corps.add(hd);
      antennes(b, new THREE.Vector3(tot * 0.36, 0, 0), tot * 0.4, '#2a1c10', rb * 0.07, 0.4, 6);
      for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
        const hip = new THREE.Vector3(tot * (0.12 - i * 0.07), -rb * 0.2, sg * rb * 0.3);
        creerPatte(b, hip, tot * 0.3, tot * 0.33, { x: hip.x, y: -rb * 0.8 - tot * 0.12, z: sg * tot * 0.3 }, { x: hip.x, y: -tot * 0.2, z: sg * tot * 0.2 }, (i + (sg > 0 ? 0 : 1)) % 2, tot * 0.08, rb * 0.15, '#2a1c10', i);
      }
      b.stride = tot * 0.15; b.baseY = rb * 0.8 + tot * 0.12;
    } else {
      const rb = tot * 0.09;
      const g = lathe([[-tot * 0.45, rb * 0.05], [-tot * 0.3, rb * 0.4], [-tot * 0.05, rb * 0.9], [tot * 0.18, rb * 1.0], [tot * 0.35, rb * 0.6], [tot * 0.45, rb * 0.4]], (x) => { const e = (x / tot) * 40; return col(cB).lerp(col('#e6e8ee'), 0.3 + 0.2 * Math.sin(e)); }, 14, 0.7);
      b.corps.add(meshV(g, mat(0xffffff, { vertexColors: true, roughness: 0.25, metalness: 0.5 })));
      for (let i = 0; i < 3; i++) { const dy = (i - 1) * 0.35; b.corps.add(tige(new THREE.Vector3(-tot * 0.43, 0, 0), new THREE.Vector3(-tot * (0.43 + (i === 1 ? 0.3 : 0.22)), 0, dy * tot * 0.2), rb * 0.07, rb * 0.02, '#bbb')); }
      antennes(b, new THREE.Vector3(tot * 0.44, rb * 0.2, 0), tot * 0.6, '#999', rb * 0.04, 0.45, 5);
      for (const sg of [1, -1]) for (let i = 0; i < 3; i++) {
        const hip = new THREE.Vector3(tot * (0.2 - i * 0.12), -rb * 0.3, sg * rb * 0.6);
        creerPatte(b, hip, tot * 0.17, tot * 0.17, { x: hip.x, y: -rb * 0.6 - tot * 0.1, z: sg * tot * 0.2 }, { x: hip.x, y: -tot * 0.1, z: sg * tot * 0.15 }, (i + (sg > 0 ? 0 : 1)) % 2, tot * 0.05, rb * 0.1, '#888', i);
      }
      b.stride = tot * 0.1; b.baseY = rb * 0.6 + tot * 0.1;
    }
  }
}

/* ---------- comportements ---------- */
function poserElytres(b, f) {
  if (!b.elytres) return;
  const t = b.spec.type;
  for (const e of b.elytres) e.pv.rotation.set(0, 0, 0), e.pv.rotation.x = e.sgn * f * 1.0, e.pv.rotation.z = f * 0.12;
}
function comportement(b, d) {
  const sp = b.spec, mv = sp.mv, ia = b.ia, Z = b.zone, o = b.objet, px = o.position;
  const kind = mv.kind;
  ia.t += d;
  const vmin = (mv.v[0]) * 1, vmax = mv.v[1];
  /* marche au sol */
  if (kind === 'marche') {
    if (b.veutPose) { b.v += (0 - b.v) * clamp(d * 10, 0, 1); }   /* « au repos » : il s'arrête */
    else if (ia.pause > 0) { ia.pause -= d; b.v += (0 - b.v) * clamp(d * 10, 0, 1); }
    else {
      if (ia.t > ia.pivotT) {
        ia.pivotT = ia.t + 0.4 + b.r() * 1.2; ia.capCible = b.cap + (b.r() - 0.5) * (sp.id === 'fourmi' ? 0.8 : 1.2);
        ia.vCible = lerp(vmin, vmax, b.r());
        if (b.r() < 0.28) ia.pause = 0.3 + b.r() * 1.4;
      }
      b.v += (ia.vCible - b.v) * clamp(d * 6, 0, 1);
    }
    b.cap += clamp(angdiff(b.cap, ia.capCible), -d * 5, d * 5);
    avancer(b, d, Z); px.y = 0; b.pitch = 0;
    /* démarche en tripode : le corps tangue de côté à chaque pas et monte légèrement, seulement quand l'insecte avance */
    ia.wp = (ia.wp || 0) + b.v * d / Math.max(b.stride || 1, 0.001) * PI;
    const mar = clamp(b.v / Math.max(vmax * 0.5, 1), 0, 1);
    b.roll = Math.sin(ia.wp) * 0.05 * mar; b.bob = Math.abs(Math.sin(ia.wp)) * 0.015 * sp.L.v * mar; return;
  }
  /* poses : coccinelle et hanneton marchent d'abord, puis s'envolent */
  if ((kind === 'coccinelle' || kind === 'hanneton') && b.veutPose) {        /* « au repos » : il descend, se pose, referme ses élytres et ne repart pas */
    const bas = Z.sol || 0;
    if (px.y > bas + 0.02) { b.etat = 'vol'; poserElytres(b, 1); const y0 = px.y; volLibre(b, d, 0.2, 10, 25); px.y = Math.max(bas, Math.min(y0, px.y) - Math.max(8, (y0 - bas) * 2.2) * d); }
    else { px.y = bas; b.etat = 'pose'; b.v = 0; b.pitch = b.roll = b.bob = 0; poserElytres(b, clamp(b.fVol, 0, 1)); }
    return;
  }
  if (kind === 'coccinelle' || kind === 'hanneton') {
    ia.cycleT = (ia.cycleT || 0) + d;
    const marcheD = kind === 'coccinelle' ? 6 : 4;
    if (b.etat !== 'pose' && ia.phase === undefined) { ia.phase = 'vol'; }
    if (b.forcerEtat === undefined) {
      if (ia.phase === 'marche') { if (ia.cycleT > marcheD) { ia.phase = 'ouvre'; ia.cycleT = 0; } }
      else if (ia.phase === 'ouvre') { if (ia.cycleT > 1.2) { ia.phase = 'vol'; ia.cycleT = 0; ia.vCible = lerp(vmin, vmax, b.r()); ia.capCible = b.r() * TAU; } }
      else if (ia.phase === 'vol') { if (ia.cycleT > 7 + b.r() * 4 && px.y < 40) { ia.phase = 'pose'; ia.cycleT = 0; } }
      else if (ia.phase === 'pose') { if (ia.cycleT > 0.8 && px.y <= 2) { ia.phase = 'marche'; ia.cycleT = 0; } }
      else ia.phase = 'marche';
    }
    if (b.etat === 'marche' || ia.phase === 'marche') {
      b.etat = 'marche'; if (ia.phase === 'marche' && b.fVol > 0.05) {}
      b.fVol = 0; poserElytres(b, 0);
      if (px.y > 0.5 && ia.phase !== 'vol') px.y = Math.max(0, px.y - 80 * d);
      if (ia.t > ia.pivotT) { ia.pivotT = ia.t + 0.5 + b.r() * 1.5; ia.capCible = b.cap + (b.r() - 0.5) * 1.4; ia.vCible = lerp(2, 6, b.r()); if (b.r() < 0.25) ia.pause = 0.4; }
      if (ia.pause > 0) { ia.pause -= d; b.v *= 0.9; } else b.v += (ia.vCible - b.v) * clamp(d * 5, 0, 1);
      b.cap += clamp(angdiff(b.cap, ia.capCible), -d * 4, d * 4); avancer(b, d, Z); b.pitch = 0; b.roll = 0; b.bob = 0;
    }
    if (ia.phase === 'ouvre') { b.etat = 'marche'; b.fVol = 0; const u = clamp(ia.cycleT / 1.2, 0, 1); poserElytres(b, sm(u)); b.v = 0; b.pitch = 0; }
    if (ia.phase === 'vol') { b.etat = 'vol'; poserElytres(b, 1); volLibre(b, d, kind === 'hanneton' ? 0.43 : 0.2, vmin, vmax); }
    if (ia.phase === 'pose') { b.etat = 'vol'; poserElytres(b, 1); volLibre(b, d, 0, 20, 40); px.y = Math.max(0, px.y - 60 * d); if (px.y <= 0.5) { b.etat = 'marche'; poserElytres(b, 0); } }
    return;
  }
  /* vol */
  b.etat = b.etat === 'marche' ? 'vol' : b.etat;
  if (b.etat === 'pose' && (kind === 'papillon' || kind === 'demoiselle' || kind === 'guepe' || kind === 'abeille' || kind === 'mouche' || kind === 'libellule' || kind === 'moustique')) {
    const bas = Z.sol || 0;                                                       /* il se pose vraiment (avant : suspendu à 12 cm) */
    b.v += (0 - b.v) * clamp(d * 8, 0, 1); px.y = Math.max(px.y - Math.max(10, (px.y - bas) * 2.2) * d, bas); b.pitch += (0 - b.pitch) * 0.1; b.roll *= 0.9; b.bob *= 0.9; return;
  }
  if (b.etat === 'pose') return;
  volLibre(b, d, 0, vmin, vmax);
}
function avancer(b, d, Z) {
  const o = b.objet, p = o.position;
  const vx = Math.cos(b.cap) * b.v * d, vz = Math.sin(b.cap) * b.v * d;
  p.x += vx; p.z += vz;
  const dx = p.x - Z.cx, dz = p.z - Z.cz, dist = Math.hypot(dx, dz);
  if (dist > Z.r) { const ang = Math.atan2(-dz, -dx); b.ia.capCible = ang; b.cap += clamp(angdiff(b.cap, ang), -d * 3, d * 3); }
}
/* vol libre : une IA par famille d'insectes d'après la façon dont ils volent vraiment */
function volLibre(b, d, tilt, vmin, vmax) {
  const sp = b.spec, kind = sp.mv.kind, ia = b.ia, Z = b.zone, p = b.objet.position, r = b.r;
  const hz = b.visHz, w = b.t;
  let turnMax = 2.5, acc = 3, vzP = 0;
  ia.plane = 0;
  const choix = (dtn, fn) => { if (ia.t > ia.pivotT) { ia.pivotT = ia.t + dtn; fn(); } };
  if (kind === 'papillon') {
    choix(0.8 + r() * 1.8, () => { ia.capCible = b.cap + (r() - 0.5) * 2.0; ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin, Z.ymax, r()); ia.plane = (sp.mv.plane && r() < 0.4) ? 1 : 0; ia.planeT = ia.t + 0.5 + r() * 0.6; });
    if (ia.planeT && ia.t < ia.planeT) ia.plane = sp.mv.plane ? 1 : 0;
    turnMax = 1.7; acc = 1.8;
    /* montée à chaque battement, chute entre deux */
    const phase = b.phaseVis || 0;
    b.bob = Math.sin(phase) * 0.5 * sp.L.v * (1 - 0.8 * ia.plane);
    b.pitch = 0.12 * Math.sin(phase - 0.6) * (1 - ia.plane) + (ia.plane ? -0.12 : 0);
    b.roll = clamp(angdiff(b.cap, ia.capCible) * 0.35, -0.5, 0.5);
  } else if (kind === 'libellule') {
    choix(3 + r() * 5, () => { ia.capCible = r() < 0.7 ? b.cap + PI + (r() - 0.5) * 0.5 : b.cap + (r() - 0.5) * 1.6; ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin + 40, Z.ymax, r()); if (sp.mv.hover && r() < 0.6) ia.pause = 0.5 + r() * 1.2; });
    if (ia.pause > 0) { ia.pause -= d; ia.vCible = 0; }
    turnMax = 4.5; acc = 2.2;
    b.bob = Math.sin((b.phaseVis || 0) * 0.5) * 0.12; b.pitch = 0.06 - clamp(b.v / 800, 0, 0.1) + (ia.pause > 0 ? 0.2 : 0);
    b.roll = clamp(angdiff(b.cap, ia.capCible) * 0.5, -0.8, 0.8);
  } else if (kind === 'demoiselle') {
    choix(0.6 + r() * 1.4, () => { ia.capCible = b.cap + (r() - 0.5) * 2.4; ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin * 0.4, Z.ymin + 40, r()); if (r() < 0.3) { ia.pause = 0.6 + r() * 1.5; } });
    if (ia.pause > 0) { ia.pause -= d; ia.vCible = 0; if (ia.pause < d) { /* se pose sur une tige */ } }
    turnMax = 3; acc = 3; b.bob = Math.sin((b.phaseVis || 0)) * 0.3; b.pitch = 0.05 * Math.sin(w * 3); b.roll = 0;
  } else if (kind === 'guepe' || kind === 'abeille') {
    choix(0.3 + r() * 0.5, () => { ia.capCible = b.cap + (r() - 0.5) * (kind === 'guepe' ? 1.4 : 0.7); ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin, Z.ymax * 0.7, r()); if (r() < 0.25) ia.pause = 0.4 + r() * 0.8; });
    if (ia.pause > 0) { ia.pause -= d; ia.vCible = 0; }
    turnMax = 3.5; acc = 4; b.bob = Math.sin(w * 20) * 0.04 * sp.L.v; b.pitch = 0.3 * (b.v < 20 ? 1 : 0.2); b.roll = clamp(angdiff(b.cap, ia.capCible) * 0.4, -0.5, 0.5);
  } else if (kind === 'moustique') {
    choix(0.5 + r() * 1.2, () => { ia.capCible = b.cap + (r() - 0.5) * 2.2; ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin, Z.ymax * 0.8, r()); if (r() < 0.35) ia.pause = 0.5 + r() * 1.2; });
    if (ia.pause > 0) { ia.pause -= d; ia.vCible = 0; }
    turnMax = 2.2; acc = 2; b.bob = Math.sin(w * 4) * 0.5 * sp.L.v + Math.sin(w * 9 + ia.wob) * 0.25 * sp.L.v; b.pitch = 0.35 + 0.1 * Math.sin(w * 3); b.roll = Math.sin(w * 2.3) * 0.2;
  } else if (kind === 'mouche') {
    if (ia.t > ia.sacT) { ia.sacT = ia.t + 0.25 + r() * 0.9; ia.capCible = b.cap + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 1.2); ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin, Z.ymax * 0.8, r()); if (r() < 0.2) ia.pause = 0.3 + r() * 0.6; }
    if (ia.pause > 0) { ia.pause -= d; ia.vCible = 0; }
    turnMax = 18; acc = 8; b.bob = Math.sin(w * 30) * 0.02; b.pitch = 0.12; b.roll = clamp(angdiff(b.cap, ia.capCible) * 0.8, -0.9, 0.9);
  } else if (kind === 'hanneton' || kind === 'coccinelle') {
    choix(1 + r() * 2, () => { ia.capCible = b.cap + (r() - 0.5) * 1.2; ia.vCible = lerp(vmin, vmax, r()); ia.yCible = lerp(Z.ymin * 0.5, Z.ymax * 0.6, r()); });
    turnMax = 1.4; acc = 1.4; b.bob = Math.sin((b.phaseVis || 0)) * 0.1 * sp.L.v; b.pitch = tilt; b.roll = clamp(angdiff(b.cap, ia.capCible) * 0.3, -0.4, 0.4);
  }
  if (kind === 'moustique') b.cap += Math.sin(w * 5 + (ia.wob || 0)) * 0.7 * d;
  if (kind === 'abeille' && b.v > 20) b.cap += Math.sin(w * 3) * 0.4 * d;
  const cap0 = b.cap, v0 = b.v;
  b.cap += clamp(angdiff(b.cap, ia.capCible), -d * turnMax, d * turnMax);
  b.v += (ia.vCible - b.v) * clamp(d * acc, 0, 1);
  if (d > 0) {
    /* virage : on s'incline du côté où l'on tourne, en proportion de la vitesse de lacet mesurée */
    const yaw = clamp(angdiff(cap0, b.cap) / d, -8, 8);
    ia.yawL = (ia.yawL || 0) + (yaw - (ia.yawL || 0)) * clamp(d * 6, 0, 1);
    const banc = clamp(-ia.yawL * 0.12, -0.6, 0.6) * (kind === 'mouche' ? 0.6 : 1);
    if (kind !== 'moustique' && kind !== 'demoiselle') b.roll = b.roll * 0.4 + banc * 0.6;
    /* accélération : le nez plonge quand on accélère, se relève quand on freine */
    ia.accL = (ia.accL || 0) + (clamp((b.v - v0) / d, -200, 200) - (ia.accL || 0)) * clamp(d * 5, 0, 1);
    b.pitch -= clamp(ia.accL * 0.0006, -0.12, 0.12);
  }
  const rd = Z.cx; const dx = p.x - Z.cx, dz = p.z - Z.cz, dist = Math.hypot(dx, dz);
  if (dist > Z.r) { ia.capCible = Math.atan2(-dz, -dx); b.cap += clamp(angdiff(b.cap, ia.capCible), -d * 5, d * 5); }
  p.x += Math.cos(b.cap) * b.v * d; p.z += Math.sin(b.cap) * b.v * d;
  const dy = clamp(ia.yCible - p.y, -1, 1) * Math.min(Math.abs(ia.yCible - p.y), 60);
  p.y += dy * clamp(d * 1.5, 0, 1);
  p.y = clamp(p.y, 1, Z.ymax + 40);
}

export function creer(id, o) {
  const spec = typeof id === 'string' ? parId(id) : id;
  if (!spec) throw new Error('Espèce inconnue : ' + id);
  return new Bestiole(spec, o);
}
export function describe(id) { const s = parId(id); return s ? { id: s.id, nom: s.nom, sci: s.sci, hz: s.hz, L: s.L, env: s.env, vitesse: s.vitesse } : null; }
