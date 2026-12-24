// Ma fèrm péi · Kwélafé Production : tous les modèles 3D sont construits ici, en code, puis fusionnés (une seule pièce par modèle,
// couleurs dans les sommets) pour tenir sur iPhone et iPad. Aucun fichier d'image : tout est dessiné.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), P = new THREE.Vector3();
const col = new THREE.Color();

export function alea(graine) { let s = (graine * 9301 + 49297) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

const cache = {};
const base = nom => cache[nom] || (cache[nom] = ({
  sph0: () => new THREE.IcosahedronGeometry(1, 0),
  sph1: () => new THREE.IcosahedronGeometry(1, 1),
  sph2: () => new THREE.IcosahedronGeometry(1, 2),
  cyl: () => new THREE.CylinderGeometry(1, 1, 1, 7).translate(0, 0.5, 0),
  cyl3: () => new THREE.CylinderGeometry(1, 1, 1, 3),
  cyl12: () => new THREE.CylinderGeometry(1, 1, 1, 14).translate(0, 0.5, 0),
  cone: () => new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
  box: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  leaf: () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
  tor: () => new THREE.TorusGeometry(1, 0.2, 5, 12),
}[nom])());
export const geo = nom => base(nom);

// Un « lot » : on ajoute des pièces (forme, couleur, position, taille, rotation) puis fin() donne une seule géométrie.
export class Lot {
  constructor() { this.l = []; }
  add(forme, couleur, x = 0, y = 0, z = 0, o = {}) {
    const g0 = typeof forme === 'string' ? base(forme) : forme;
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    E.set(o.rx || 0, o.ry || 0, o.rz || 0);
    Q.setFromEuler(E);
    S.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
    P.set(x, y, z);
    M.compose(P, Q, S);
    g.applyMatrix4(M);
    col.set(couleur);
    const v = 1 + (o.v ?? 0.05) * ((((x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1 + 1) % 1 - 0.5) * 2;
    const nrm = g.attributes.normal, n = nrm.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const ny = nrm.getY(i), k = (0.74 + 0.26 * (ny * 0.5 + 0.5)) * v;
      c[i * 3] = Math.min(1, col.r * k); c[i * 3 + 1] = Math.min(1, col.g * k); c[i * 3 + 2] = Math.min(1, col.b * k);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.l.push(g);
    return this;
  }
  fin() {
    const g = mergeGeometries(this.l, false);
    this.l.forEach(x => x.dispose());
    this.l = [];
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// ---------- petits assistants ----------
const boite = (L, c, x, y, z, w, h, d, o) => L.add('box', c, x, y, z, Object.assign({ sx: w, sy: h, sz: d }, o));
const tige = (L, c, x, y, z, r, h, o) => L.add('cyl', c, x, y, z, Object.assign({ sx: r, sy: h, sz: r }, o));
const boule = (L, c, x, y, z, rx, ry = rx, rz = rx, o, fin) => L.add(fin ? 'sph1' : 'sph0', c, x, y, z, Object.assign({ sx: rx, sy: ry, sz: rz }, o));
const feuille = (L, c, x, y, z, long, large, yaw, tilt, o) => L.add('leaf', c, x, y, z, Object.assign({ sx: large, sy: 0.02, sz: long, ry: yaw, rx: tilt }, o));
const toit = (L, c, cx, cy, cz, w, d, h) => L.add('cyl3', c, cx, cy + 0.5 * h / 1.5, cz, { sx: w / 1.732, sy: d, sz: h / 1.5, rx: -Math.PI / 2, v: 0.03 });

// =====================================================================
// CULTURES : trois stades (0 pousse, 1 grandit, 2 mûr), repère local centré sur la parcelle (demi-largeur 0.9)
// =====================================================================
const VERT = '#4f9a32', VERT2 = '#6cb53c', VERT3 = '#3d8230', BOIS = '#9a6a38';

function mais(s) {
  const L = new Lot(), h = [0.3, 0.85, 1.4][s];
  [[-0.48, -0.42], [0.4, -0.5], [-0.42, 0.4], [0.5, 0.36], [0.02, -0.02], [0.05, 0.66], [-0.7, -0.02], [0.72, -0.1]].forEach(([x, z], i) => {
    tige(L, s === 2 ? '#8fb23a' : VERT2, x, 0, z, 0.045, h);
    const nf = s === 0 ? 2 : 4;
    for (let k = 0; k < nf; k++) feuille(L, k % 2 ? VERT : VERT2, x, h * (0.35 + 0.15 * k), z, 0.22 + h * 0.22, 0.09, k * 1.7 + i, -0.55 + k * 0.12);
    if (s >= 1) boule(L, '#d8c78a', x, h + 0.03, z, 0.035, 0.1, 0.035);
    if (s === 2) {
      boule(L, '#f2c230', x + 0.08, h * 0.62, z, 0.075, 0.2, 0.075, { rz: -0.18 });
      feuille(L, '#7fb04a', x + 0.08, h * 0.5, z, 0.3, 0.1, 0.4, -1.2);
    }
  });
  return L.fin();
}

function tomate(s) {
  const L = new Lot();
  [[-0.5, -0.45], [0.45, -0.4], [-0.45, 0.45], [0.5, 0.42], [0, 0]].forEach(([x, z], i) => {
    const h = [0.22, 0.6, 0.95][s];
    tige(L, BOIS, x, 0, z, 0.025, h + 0.12);
    const nb = [2, 4, 6][s];
    for (let k = 0; k < nb; k++) {
      const a = k * 2.4 + i, r = 0.12 + (k % 3) * 0.04;
      boule(L, k % 2 ? VERT3 : VERT, x + Math.cos(a) * r, h * (0.3 + 0.7 * (k / nb)), z + Math.sin(a) * r, 0.12 + 0.03 * s, 0.1 + 0.02 * s, 0.12 + 0.03 * s);
    }
    if (s >= 1) for (let k = 0; k < (s === 2 ? 5 : 2); k++) {
      const a = k * 1.9 + i * 3;
      boule(L, s === 2 ? '#d8392a' : '#9bc04a', x + Math.cos(a) * 0.19, h * (0.25 + 0.13 * k), z + Math.sin(a) * 0.19, 0.075, 0.07, 0.075, null, true);
    }
  });
  return L.fin();
}

function chouchou(s) {
  const L = new Lot();
  [[-0.78, -0.7], [0.78, -0.7], [-0.78, 0.7], [0.78, 0.7]].forEach(([x, z]) => tige(L, '#8a5a2c', x, 0, z, 0.05, 1.15));
  boite(L, '#8a5a2c', 0, 1.1, -0.7, 1.7, 0.06, 0.06); boite(L, '#8a5a2c', 0, 1.1, 0.7, 1.7, 0.06, 0.06);
  boite(L, '#8a5a2c', -0.78, 1.1, 0, 0.06, 0.06, 1.46); boite(L, '#8a5a2c', 0.78, 1.1, 0, 0.06, 0.06, 1.46);
  const R = alea(7 + s);
  const n = [3, 10, 24][s];
  for (let k = 0; k < n; k++) {
    const x = (R() - 0.5) * 1.5, z = (R() - 0.5) * 1.3, y = s === 0 ? 0.1 + R() * 0.2 : 0.75 + R() * 0.4;
    boule(L, k % 3 ? VERT : VERT2, x, y, z, 0.22, 0.09, 0.22, null, false);
  }
  if (s === 0) [[-0.5, -0.4], [0.4, 0.3]].forEach(([x, z]) => { tige(L, VERT, x, 0, z, 0.02, 0.3); boule(L, VERT2, x, 0.32, z, 0.1, 0.05, 0.1); });
  if (s === 2) for (let k = 0; k < 11; k++) {
    const x = (R() - 0.5) * 1.4, z = (R() - 0.5) * 1.1;
    L.add('cone', '#b8dc78', x, 0.78, z, { sx: 0.09, sy: -0.26, sz: 0.07 });
    boule(L, '#a8d068', x, 0.56, z, 0.1, 0.11, 0.08, null, true);
  }
  return L.fin();
}

function patate(s) {
  const L = new Lot();
  boule(L, '#6e4a2a', 0, 0, 0, 0.82, 0.13, 0.62, null, true);
  const R = alea(11);
  const n = [3, 9, 16][s];
  for (let k = 0; k < n; k++) {
    const x = (R() - 0.5) * 1.3, z = (R() - 0.5) * 1.1;
    boule(L, k % 3 ? '#4d8a34' : '#6bb040', x, 0.12 + (s * 0.04), z, 0.17 + s * 0.04, 0.07 + s * 0.02, 0.17 + s * 0.04, null, true);
  }
  if (s === 2) for (let k = 0; k < 6; k++) boule(L, '#a2509c', (R() - 0.5) * 1.2, 0.07, (R() - 0.5) * 0.95, 0.16, 0.09, 0.1, { ry: R() * 3 }, true);
  return L.fin();
}

function bringelle(s) {
  const L = new Lot();
  [[-0.45, -0.4], [0.45, -0.38], [-0.4, 0.42], [0.46, 0.4]].forEach(([x, z], i) => {
    const h = [0.22, 0.55, 0.8][s];
    tige(L, '#5a7a3a', x, 0, z, 0.03, h);
    for (let k = 0; k < [2, 5, 7][s]; k++) { const a = k * 2.1 + i; boule(L, k % 2 ? VERT3 : VERT, x + Math.cos(a) * 0.15, h * (0.4 + 0.6 * k / 7), z + Math.sin(a) * 0.15, 0.17, 0.09, 0.17, { ry: a }); }
    if (s === 2) for (let k = 0; k < 3; k++) { const a = k * 2.2 + i * 2; boule(L, '#5a2a82', x + Math.cos(a) * 0.2, h * 0.5, z + Math.sin(a) * 0.2, 0.065, 0.17, 0.065, { rx: 0.2 }, true); L.add('cone', '#5f9a3a', x + Math.cos(a) * 0.2, h * 0.5 + 0.15, z + Math.sin(a) * 0.2, { sx: 0.07, sy: 0.05, sz: 0.07 }); }
    if (s === 1 && i % 2) boule(L, '#b080d0', x + 0.1, h * 0.8, z, 0.04, 0.04, 0.04);
  });
  return L.fin();
}

function canne(s) {
  const L = new Lot(), h = [0.5, 1.2, 1.85][s];
  const R = alea(21);
  for (let k = 0; k < 9; k++) {
    const x = ((k % 3) - 1) * 0.56 + (R() - 0.5) * 0.2, z = (Math.floor(k / 3) - 1) * 0.56 + (R() - 0.5) * 0.2;
    const hh = h * (0.85 + R() * 0.3);
    for (let j = 0; j < 4; j++) tige(L, j % 2 ? (s === 2 ? '#a8c04a' : '#78b038') : (s === 2 ? '#8a6aa8' : '#5a9a2e'), x, hh * j / 4, z, 0.055, hh / 4 + 0.01);
    for (let j = 0; j < 5; j++) feuille(L, j % 2 ? VERT : VERT2, x, hh * (0.72 + j * 0.05), z, 0.5 + hh * 0.18, 0.1, j * 1.3 + k, -0.35 + j * 0.05);
  }
  return L.fin();
}

function ananas(s) {
  const L = new Lot(), sc = [0.55, 0.85, 1.05][s];
  [[-0.46, -0.42], [0.46, -0.4], [-0.42, 0.44], [0.46, 0.42]].forEach(([x, z], i) => {
    for (let k = 0; k < 9; k++) feuille(L, k % 2 ? '#5a9a44' : '#7ab04c', x, 0.1, z, 0.46 * sc, 0.09 * sc, k * 0.7 + i, -0.5 + (k % 3) * 0.12);
    if (s === 2) {
      boule(L, '#f0a82c', x, 0.3, z, 0.15, 0.2, 0.15, null, true);
      for (let k = 0; k < 6; k++) feuille(L, '#4a8a36', x, 0.46, z, 0.2, 0.05, k * 1.05, -1.1);
    } else if (s === 1 && i % 2 === 0) boule(L, '#9cc050', x, 0.2, z, 0.08, 0.1, 0.08);
  });
  return L.fin();
}

function geranium(s) {
  const L = new Lot(), R = alea(31);
  const n = [4, 11, 17][s];
  for (let k = 0; k < n; k++) {
    const a = k * 2.399, r = 0.1 + 0.6 * Math.sqrt(k / n);
    boule(L, k % 3 ? '#4f9a46' : '#6eb85a', Math.cos(a) * r, 0.1 + 0.16 * s + (k % 4) * 0.08 * s, Math.sin(a) * r * 0.9, 0.2 + s * 0.05, 0.14 + s * 0.04, 0.2 + s * 0.05, null, true);
  }
  if (s === 1) for (let k = 0; k < 5; k++) boule(L, '#f0a8c8', (R() - 0.5) * 1.1, 0.48, (R() - 0.5) * 1.0, 0.04);
  if (s === 2) for (let k = 0; k < 15; k++) boule(L, k % 2 ? '#e8589a' : '#f08cc0', (R() - 0.5) * 1.2, 0.5 + R() * 0.25, (R() - 0.5) * 1.1, 0.075, 0.06, 0.075);
  return L.fin();
}

function vanille(s) {
  const L = new Lot();
  [[-0.5, 0], [0.5, 0]].forEach(([x, z], j) => {
    tige(L, BOIS, x, 0, z, 0.06, 1.35);
    const n = [3, 9, 15][s];
    for (let k = 0; k < n; k++) {
      const y = 0.1 + k * (1.2 / n), a = k * 1.1 + j;
      boule(L, k % 2 ? '#3f8a3a' : '#5ab048', x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, 0.17, 0.09, 0.12, { ry: a });
    }
    if (s === 2) for (let k = 0; k < 5; k++) { const a = k * 1.9 + j; tige(L, '#a8b848', x + Math.cos(a) * 0.2, 0.95 - k * 0.14, z + Math.sin(a) * 0.2, 0.025, 0.3, { rx: 3.14 }); }
    if (s === 1) boule(L, '#f4ecb8', x + 0.1, 0.9, z, 0.05, 0.04, 0.05);
  });
  boite(L, BOIS, 0, 1.3, 0, 1.2, 0.05, 0.05);
  const R = alea(5); for (let k = 0; k < 10; k++) boule(L, '#4a7a30', (R() - 0.5) * 1.6, 0.04, (R() - 0.5) * 1.5, 0.1, 0.04, 0.1);
  return L.fin();
}

function arbre(L, x, z, sc, fruit, nuance) {
  const R = alea(Math.floor(x * 7 + z * 13 + 3));
  tige(L, '#7a4e28', x, 0, z, 0.1 * sc, 0.8 * sc, { sx: 0.1 * sc });
  const cc = nuance === 'mangue' ? ['#2f7a3a', '#3f9446'] : ['#2f7a34', '#3f9a42'];
  for (let k = 0; k < 7; k++) {
    const a = k * 2.2, r = k === 0 ? 0 : 0.42 * sc;
    boule(L, cc[k % 2], x + Math.cos(a) * r, (1.05 + (k % 3) * 0.2) * sc, z + Math.sin(a) * r, 0.5 * sc, 0.38 * sc, 0.5 * sc, null, true);
  }
  if (fruit) for (let k = 0; k < 16; k++) {
    const a = R() * 6.28, b = R() * 1.2, r = 0.8 * sc;
    boule(L, nuance === 'mangue' ? (k % 2 ? '#f09a28' : '#e0602a') : (k % 2 ? '#d8283a' : '#b81c30'), x + Math.cos(a) * r * 0.95, (1.0 + b * 0.5) * sc, z + Math.sin(a) * r * 0.95, 0.06 * sc, nuance === 'mangue' ? 0.1 * sc : 0.06 * sc, 0.06 * sc);
  }
}
function letchi(s) { const L = new Lot(); arbre(L, 0, 0, [0.5, 0.78, 0.95][s], s === 2, 'letchi'); return L.fin(); }
function mangue(s) { const L = new Lot(); arbre(L, 0, 0, [0.55, 0.85, 1.05][s], s === 2, 'mangue'); return L.fin(); }

function cafe(s) {
  const L = new Lot();
  [[-0.42, -0.35], [0.45, -0.3], [-0.38, 0.42], [0.42, 0.4]].forEach(([x, z], i) => {
    tige(L, '#6a4a2a', x, 0, z, 0.04, [0.25, 0.5, 0.7][s]);
    for (let k = 0; k < [3, 6, 8][s]; k++) { const a = k * 2.2 + i; boule(L, k % 2 ? '#2f7a34' : '#3f9a42', x + Math.cos(a) * 0.15, 0.12 + k * 0.08, z + Math.sin(a) * 0.15, 0.17, 0.11, 0.17, null, true); }
    if (s === 1) for (let k = 0; k < 3; k++) boule(L, '#fff', x + (k - 1) * 0.1, 0.45, z + 0.12, 0.03);
    if (s === 2) for (let k = 0; k < 7; k++) boule(L, '#c02a30', x + Math.cos(k * 2.6) * 0.22, 0.2 + k * 0.07, z + Math.sin(k * 2.6) * 0.22, 0.04);
  });
  return L.fin();
}

const FABRIQUES = { mais, tomate, chouchou, patate, bringelle, canne, ananas, geranium, vanille, letchi, cafe, mangue };
const cacheCultures = {};
export function modeleCulture(id, stade) {
  const k = id + stade;
  return cacheCultures[k] || (cacheCultures[k] = FABRIQUES[id](stade));
}

// =====================================================================
// OBJETS (icônes de la barre et du sac) : un objet de ~1 unité centré sur l'origine
// =====================================================================
function objet(id) {
  const L = new Lot();
  switch (id) {
    case 'mais': boule(L, '#f2c230', 0, 0, 0, 0.26, 0.62, 0.26, { rz: -0.5 }, true); feuille(L, '#6cb53c', 0, -0.5, 0.1, 0.9, 0.34, 0, -2.2, { rz: -0.5 }); feuille(L, '#4f9a32', 0.05, -0.5, -0.1, 0.8, 0.3, 3.1, -2.3, { rz: -0.5 }); break;
    case 'tomate': boule(L, '#e03a2a', 0, 0, 0, 0.55, 0.5, 0.55, null, true); for (let k = 0; k < 5; k++) feuille(L, '#3f8a30', 0, 0.45, 0, 0.26, 0.1, k * 1.26, -0.2); break;
    case 'chouchou': boule(L, '#a8d868', 0, 0, 0, 0.42, 0.6, 0.34, { rz: 0.25 }, true); boule(L, '#8cc05a', 0.1, 0.42, 0, 0.14, 0.16, 0.12); break;
    case 'patate': boule(L, '#9a4a98', 0, -0.05, 0, 0.62, 0.36, 0.4, { rz: 0.35 }, true); boule(L, '#7a3a7a', -0.3, -0.12, 0.2, 0.18, 0.1, 0.1); break;
    case 'bringelle': boule(L, '#5a2a82', 0, -0.05, 0, 0.3, 0.62, 0.3, { rz: 0.35 }, true); L.add('cone', '#5f9a3a', 0.18, 0.55, 0, { sx: 0.2, sy: 0.14, sz: 0.2, rz: 0.35 }); break;
    case 'canne': for (let k = 0; k < 2; k++) { tige(L, '#78b038', -0.15 + k * 0.3, -0.7, 0, 0.12, 0.55); tige(L, '#8a6aa8', -0.15 + k * 0.3, -0.18, 0, 0.12, 0.5); tige(L, '#78b038', -0.15 + k * 0.3, 0.3, 0, 0.12, 0.5); } for (let k = 0; k < 4; k++) feuille(L, '#5a9a2e', 0, 0.78, 0, 0.5, 0.1, k * 1.57, -0.5); break;
    case 'ananas': boule(L, '#f0a82c', 0, -0.12, 0, 0.42, 0.52, 0.42, null, true); for (let k = 0; k < 8; k++) feuille(L, k % 2 ? '#4a8a36' : '#6aa844', 0, 0.35, 0, 0.5, 0.09, k * 0.785, -1.0); break;
    case 'geranium': for (let k = 0; k < 6; k++) boule(L, '#4f9a46', Math.cos(k) * 0.3, -0.2 + (k % 2) * 0.2, Math.sin(k) * 0.3, 0.3, 0.12, 0.3, { ry: k }, true); for (let k = 0; k < 5; k++) boule(L, '#ec5a9c', Math.cos(k * 2) * 0.3, 0.2 + (k % 2) * 0.1, Math.sin(k * 2) * 0.3, 0.12); break;
    case 'vanille': for (let k = 0; k < 3; k++) tige(L, k % 2 ? '#7a5a28' : '#6a4a22', -0.3 + k * 0.3, -0.6, 0, 0.07, 1.2, { rz: (k - 1) * 0.15 }); boule(L, '#f4ecb8', 0, 0.55, 0.1, 0.1); break;
    case 'letchi': boule(L, '#d8283a', 0, -0.05, 0, 0.5, 0.52, 0.5, null, true); for (let k = 0; k < 14; k++) { const a = k * 2.4, b = Math.acos(1 - 2 * (k + 0.5) / 14); boule(L, '#f05060', Math.cos(a) * Math.sin(b) * 0.5, -0.05 + Math.cos(b) * 0.52, Math.sin(a) * Math.sin(b) * 0.5, 0.07); } tige(L, '#5a8a3a', 0, 0.42, 0, 0.04, 0.25); feuille(L, '#4f9a32', 0, 0.55, 0, 0.35, 0.16, 0.6, -0.3); break;
    case 'mangue': boule(L, '#f09a28', 0, -0.05, 0, 0.55, 0.45, 0.4, { rz: 0.4 }, true); boule(L, '#e0602a', 0.18, 0.05, 0.2, 0.3, 0.2, 0.16, { rz: 0.4 }); feuille(L, '#3f8a30', 0.1, 0.38, 0, 0.4, 0.14, 0.6, -0.2); break;
    case 'cafe': boule(L, '#c02a30', -0.1, 0, 0, 0.3, 0.3, 0.3, null, true); boule(L, '#a82028', 0.28, 0.1, 0.1, 0.24, 0.24, 0.24, null, true); feuille(L, '#2f7a34', 0, 0.3, 0, 0.5, 0.2, 0.5, -0.1); break;
    case 'oeuf': boule(L, '#f6efe0', 0, 0, 0, 0.36, 0.48, 0.36, null, true); break;
    case 'oeufc': boule(L, '#cfe8d0', 0, 0, 0, 0.38, 0.5, 0.38, null, true); break;
    case 'lait': tige(L, '#f4f4f4', 0, -0.55, 0, 0.32, 0.8); tige(L, '#eaeaea', 0, 0.2, 0, 0.16, 0.3); tige(L, '#4a90d0', 0, 0.5, 0, 0.19, 0.12); break;
    case 'laitc': tige(L, '#f6ecd0', 0, -0.55, 0, 0.32, 0.8); tige(L, '#eadcb8', 0, 0.2, 0, 0.16, 0.3); tige(L, '#d8a040', 0, 0.5, 0, 0.19, 0.12); break;
    case 'sirop': tige(L, '#c8782a', 0, -0.55, 0, 0.4, 0.85); tige(L, '#a85a18', 0, 0.3, 0, 0.3, 0.14); boite(L, '#f4ecd8', -0.2, -0.3, 0.38, 0.4, 0.3, 0.05); break;
    case 'farine': boule(L, '#ead8a8', 0, -0.2, 0, 0.55, 0.6, 0.45, null, true); tige(L, '#a8783a', 0, 0.3, 0, 0.22, 0.12); boite(L, '#f8f0d8', -0.15, -0.3, 0.4, 0.3, 0.25, 0.05); break;
    case 'rougail': L.add('cyl12', '#f0e4c8', 0, -0.35, 0, { sx: 0.6, sy: 0.5, sz: 0.6 }); L.add('cyl12', '#d8452a', 0, 0.1, 0, { sx: 0.5, sy: 0.07, sz: 0.5 }); for (let k = 0; k < 5; k++) boule(L, '#f06a30', Math.cos(k * 1.3) * 0.25, 0.2, Math.sin(k * 1.3) * 0.25, 0.08); break;
    case 'gateau': L.add('cyl12', '#a85a28', 0, -0.4, 0, { sx: 0.62, sy: 0.4, sz: 0.62 }); L.add('cyl12', '#f4e0b0', 0, 0, 0, { sx: 0.6, sy: 0.07, sz: 0.6 }); boule(L, '#e8c060', 0, 0.15, 0, 0.2, 0.1, 0.2); break;
    case 'huile': tige(L, '#e87aa8', 0, -0.6, 0, 0.3, 0.7); tige(L, '#e87aa8', 0, 0.1, 0, 0.12, 0.35); tige(L, '#6a3a1a', 0, 0.45, 0, 0.15, 0.14); break;
    case 'vanseche': for (let k = 0; k < 4; k++) tige(L, '#3f2a18', -0.3 + k * 0.2, -0.6, 0, 0.06, 1.1, { rz: (k - 1.5) * 0.08 }); boite(L, '#d8b060', -0.45, -0.05, -0.12, 0.9, 0.12, 0.24); break;
    case 'confiture': tige(L, '#c01c3a', 0, -0.5, 0, 0.38, 0.75); tige(L, '#e8d8a8', 0, 0.25, 0, 0.4, 0.14); boule(L, '#f4ecd8', 0, -0.15, 0.4, 0.18, 0.18, 0.04); break;
    case 'cafetor': for (let k = 0; k < 9; k++) boule(L, k % 2 ? '#5a3a20' : '#6a4628', (k % 3 - 1) * 0.28, -0.3 + Math.floor(k / 3) * 0.2 - (k % 3 === 1 ? 0 : 0.05), (Math.floor(k / 3) - 1) * 0.2, 0.2, 0.14, 0.14, { ry: k }); break;
    case 'arrosoir': L.add('cyl12', '#3a8ad0', 0, -0.5, 0, { sx: 0.5, sy: 0.75, sz: 0.5 }); tige(L, '#2a6ab0', 0.55, -0.3, 0, 0.07, 0.7, { rz: -0.9 }); L.add('cone', '#2a6ab0', 1.0, 0.0, 0, { sx: 0.2, sy: 0.26, sz: 0.2, rz: -1.9 }); L.add('tor', '#2a6ab0', -0.2, 0.3, 0, { s: 0.45, rx: 0 }); break;
    case 'graine': boule(L, '#c89a52', 0, -0.2, 0, 0.5, 0.6, 0.3, null, true); boule(L, '#a8783a', 0, 0.35, 0, 0.38, 0.15, 0.22); boule(L, '#6cb53c', 0, 0.02, 0.28, 0.17, 0.17, 0.05); break;
    default: boule(L, '#cccccc', 0, 0, 0, 0.4);
  }
  return L.fin();
}
const cacheObjets = {};
export function modeleObjet(id) { return cacheObjets[id] || (cacheObjets[id] = objet(id)); }

// =====================================================================
// ANIMAUX (une seule pièce chacun, l'animation se fait sur l'ensemble)
// =====================================================================
export function modeleAnimal(type) {
  const L = new Lot();
  if (type === 'poule') {
    boule(L, '#f8f4ea', 0, 0.24, 0, 0.2, 0.17, 0.26, { rx: -0.2 }, true);
    boule(L, '#f8f4ea', 0, 0.42, 0.2, 0.1, 0.12, 0.1, null, true);
    boule(L, '#d8302a', 0, 0.56, 0.2, 0.03, 0.06, 0.07);
    L.add('cone', '#f0a020', 0, 0.42, 0.32, { sx: 0.035, sy: 0.08, sz: 0.035, rx: 1.57 });
    feuille(L, '#e8e0cc', 0, 0.28, -0.22, 0.17, 0.12, 0, 0.7);
    for (const x of [-0.07, 0.07]) tige(L, '#f0a020', x, 0, 0.02, 0.012, 0.14);
    boule(L, '#222', 0.07, 0.45, 0.27, 0.014); boule(L, '#222', -0.07, 0.45, 0.27, 0.014);
  } else if (type === 'canard') {
    boule(L, '#fdf6e0', 0, 0.26, 0, 0.2, 0.17, 0.28, null, true);
    tige(L, '#fdf6e0', 0, 0.3, 0.2, 0.06, 0.26, { rx: 0.1 });
    boule(L, '#4a9a50', 0, 0.58, 0.24, 0.1, 0.1, 0.1, null, true);
    boule(L, '#f0a020', 0, 0.55, 0.36, 0.055, 0.03, 0.09);
    feuille(L, '#e8dcc0', 0, 0.3, -0.26, 0.14, 0.12, 0, 0.6);
    for (const x of [-0.07, 0.07]) tige(L, '#f08a20', x, 0, 0.02, 0.014, 0.12);
    boule(L, '#222', 0.07, 0.6, 0.31, 0.014); boule(L, '#222', -0.07, 0.6, 0.31, 0.014);
  } else if (type === 'cabri') {
    boule(L, '#f0e8d8', 0, 0.55, 0, 0.2, 0.2, 0.42, null, true);
    boule(L, '#a86a3a', 0, 0.6, -0.15, 0.21, 0.19, 0.22);
    for (const [x, z] of [[-0.12, 0.28], [0.12, 0.28], [-0.12, -0.28], [0.12, -0.28]]) tige(L, '#e0d4c0', x, 0, z, 0.03, 0.4);
    tige(L, '#f0e8d8', 0, 0.58, 0.4, 0.06, 0.3, { rx: -0.5 });
    boule(L, '#f0e8d8', 0, 0.84, 0.54, 0.1, 0.1, 0.15, null, true);
    for (const x of [-0.05, 0.05]) L.add('cone', '#6a5a4a', x, 0.9, 0.5, { sx: 0.025, sy: 0.18, sz: 0.025, rx: -0.5 });
    boule(L, '#f0e8d8', 0, 0.74, 0.65, 0.04, 0.06, 0.03);
    for (const x of [-0.1, 0.1]) boule(L, '#e0d0b8', x, 0.86, 0.5, 0.07, 0.025, 0.04, { rz: x * 4 });
    boule(L, '#222', 0.07, 0.88, 0.62, 0.014); boule(L, '#222', -0.07, 0.88, 0.62, 0.014);
  } else { // vache
    boule(L, '#faf6ee', 0, 0.78, 0, 0.3, 0.3, 0.55, null, true);
    boule(L, '#7a4a2a', 0.1, 0.9, 0.05, 0.22, 0.2, 0.22); boule(L, '#7a4a2a', -0.15, 0.8, -0.28, 0.18, 0.2, 0.2);
    for (const [x, z] of [[-0.16, 0.38], [0.16, 0.38], [-0.16, -0.38], [0.16, -0.38]]) tige(L, '#f0e8da', x, 0, z, 0.06, 0.5);
    tige(L, '#faf6ee', 0, 0.82, 0.5, 0.11, 0.35, { rx: -0.6 });
    boule(L, '#faf6ee', 0, 1.0, 0.7, 0.15, 0.15, 0.2, null, true);
    boule(L, '#f0b0a8', 0, 0.94, 0.88, 0.1, 0.08, 0.06);
    boule(L, '#7a4a2a', 0.1, 1.08, 0.66, 0.08, 0.1, 0.06);
    for (const x of [-0.15, 0.15]) { L.add('cone', '#f0e0b0', x, 1.12, 0.62, { sx: 0.03, sy: 0.14, sz: 0.03, rz: x * 3 }); boule(L, '#e0d4c0', x * 1.4, 1.02, 0.62, 0.09, 0.04, 0.05); }
    boule(L, '#f0b0a8', 0, 0.54, -0.2, 0.09, 0.08, 0.1);
    boule(L, '#222', 0.1, 1.04, 0.84, 0.02); boule(L, '#222', -0.1, 1.04, 0.84, 0.02);
    tige(L, '#faf6ee', 0, 0.55, -0.52, 0.025, 0.3, { rx: 0.3 });
  }
  return L.fin();
}

// Le paille-en-queue, assistant de la ferme : il arrose pour toi
export function modelePaille() {
  const L = new Lot();
  boule(L, '#fbf8f2', 0, 0, 0, 0.12, 0.1, 0.26, null, true);
  boule(L, '#fbf8f2', 0, 0.04, 0.24, 0.09, 0.09, 0.1, null, true);
  boule(L, '#161616', 0.0, 0.07, 0.3, 0.1, 0.018, 0.04);
  L.add('cone', '#e83a30', 0, 0.03, 0.36, { sx: 0.03, sy: 0.12, sz: 0.03, rx: 1.57 });
  feuille(L, '#fbf8f2', -0.07, 0.02, 0.05, 0.42, 0.22, 0, 0.1, { rz: 0.15 });
  feuille(L, '#fbf8f2', 0.07, 0.02, 0.05, 0.42, 0.22, 0, 0.1, { rz: -0.15 });
  feuille(L, '#161616', -0.07, 0.025, 0.28, 0.1, 0.1, 0, 0.1);
  L.add('cone', '#fbf8f2', 0, 0, -0.26, { sx: 0.08, sy: 0.3, sz: 0.02, rx: -1.57 });
  feuille(L, '#e83a30', -0.012, 0, -0.5, 0.45, 0.014, 0, 0.1); feuille(L, '#e83a30', 0.012, 0, -0.5, 0.42, 0.014, 0.04, 0.1);
  return L.fin();
}

// =====================================================================
// DÉCOR (bâtiments, clôtures, arbres, lanternes...) : un lot par famille
// =====================================================================
export function decorKaz(L, x, z, ry = 0, sc = 1) {
  // une petite kaz créole : varangue, toit de tôle rouge, lambrequins blancs, volets verts
  const l = new Lot();
  boite(l, '#c8a870', 0, 0, 0, 3.4, 0.35, 2.6);                    // soubassement
  boite(l, '#f2e2b8', 0, 0.35, -0.1, 3.0, 1.25, 2.1);              // murs
  boite(l, '#e4cf9a', 0, 0.35, 1.05, 3.0, 0.08, 0.05);
  toit(l, '#c63a2a', 0, 1.6, -0.1, 3.5, 2.9, 1.25);
  boite(l, '#d84a36', 0, 1.62, 1.35, 3.62, 0.06, 0.06);
  boite(l, '#a82c20', 0, 2.78, -0.1, 0.1, 0.08, 3.0);
  // varangue
  for (const px of [-1.4, -0.45, 0.45, 1.4]) tige(l, '#fff6e4', px, 0.35, 1.35, 0.05, 1.3);
  boite(l, '#c8a870', 0, 0.35, 1.38, 3.0, 0.06, 0.55);
  boite(l, '#fff6e4', 0, 1.55, 1.38, 3.0, 0.06, 0.1);
  for (let k = 0; k < 15; k++) boite(l, '#fff6e4', -1.4 + k * 0.2, 1.3, 1.38, 0.1, 0.25, 0.04);
  // porte et fenêtres
  boite(l, '#6a8a3a', -0.0, 0.38, 1.04, 0.62, 1.0, 0.04);
  boite(l, '#e8d8a8', -0.0, 0.7, 1.07, 0.5, 0.5, 0.03);
  for (const px of [-1.0, 1.0]) { boite(l, '#8ac0e0', px, 0.7, 1.04, 0.55, 0.55, 0.04); boite(l, '#4a8a3a', px - 0.38, 0.65, 1.06, 0.2, 0.64, 0.04); boite(l, '#4a8a3a', px + 0.38, 0.65, 1.06, 0.2, 0.64, 0.04); }
  // cheminée
  boite(l, '#b84a30', 0.9, 1.6, -0.5, 0.35, 1.3, 0.35); boite(l, '#8a3220', 0.9, 2.88, -0.5, 0.45, 0.12, 0.45);
  // fleurs devant
  for (let k = 0; k < 9; k++) boule(l, ['#f05a8a', '#f8c030', '#ff7a30', '#fff'][k % 4], -1.5 + k * 0.38, 0.12, 1.85, 0.12, 0.1, 0.1);
  const g = l.fin();
  g.rotateY(ry); g.scale(sc, sc, sc); g.translate(x, 0, z);
  L.l.push(g);
}

export function decorCase(L, x, z, ry = 0, sc = 1, couleur = '#b8452c') {
  const l = new Lot();
  boite(l, '#8a6a42', 0, 0, 0, 3.0, 0.2, 2.4);
  boite(l, couleur, 0, 0.2, 0, 2.8, 1.35, 2.2);
  boite(l, '#fff6e4', 0, 0.2, 1.1, 2.8, 0.06, 0.04); boite(l, '#fff6e4', 0, 1.5, 1.1, 2.8, 0.06, 0.04);
  boite(l, '#fff6e4', -1.4, 0.2, 1.1, 0.06, 1.35, 0.04); boite(l, '#fff6e4', 1.4, 0.2, 1.1, 0.06, 1.35, 0.04);
  boite(l, '#7a3a20', 0, 0.2, 1.11, 1.1, 1.05, 0.04);
  boite(l, '#fff6e4', -0.55, 0.2, 1.12, 0.05, 1.05, 0.03); boite(l, '#fff6e4', 0.55, 0.2, 1.12, 0.05, 1.05, 0.03);
  toit(l, '#6a4a3a', 0, 1.5, 0, 3.2, 2.7, 1.0);
  boule(l, '#f8e8b0', 0, 1.2, 1.12, 0.18, 0.18, 0.04);
  const g = l.fin(); g.rotateY(ry); g.scale(sc, sc, sc); g.translate(x, 0, z); L.l.push(g);
}

export function decorMagasin(L, x, z, ry = 0) {
  const l = new Lot();
  boite(l, '#9a7448', 0, 0, 0, 2.6, 1.5, 2.2);
  for (let k = 0; k < 7; k++) boite(l, k % 2 ? '#8a6438' : '#a88050', -1.15 + k * 0.38, 0, 1.11, 0.36, 1.5, 0.03);
  toit(l, '#6a6a72', 0, 1.5, 0, 3.0, 2.6, 0.9);
  boite(l, '#d8b878', 0, 0.9, 1.15, 1.7, 0.45, 0.06); boite(l, '#6a3a1a', 0, 0.95, 1.19, 1.5, 0.3, 0.03);
  for (const k of [-0.5, 0, 0.5]) boite(l, '#f4ecd8', k, 0.99, 1.22, 0.3, 0.2, 0.02);
  boite(l, '#7a4a2a', 0, 0, 1.12, 0.9, 1.0, 0.05);
  // caisses devant
  boite(l, '#c89a52', -1.5, 0, 1.3, 0.5, 0.45, 0.5); boite(l, '#c89a52', -1.5, 0.45, 1.3, 0.4, 0.35, 0.4); boite(l, '#b88a42', -1.0, 0, 1.55, 0.5, 0.4, 0.45);
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}

export function decorUsine(L, x, z, ry = 0) {
  // l'atelier : petite usine de briques avec sa cheminée (clin d'œil aux sucreries de l'île)
  const l = new Lot();
  boite(l, '#b86a4a', 0, 0, 0, 2.6, 1.7, 2.0);
  for (let k = 0; k < 4; k++) boite(l, k % 2 ? '#a85a3c' : '#c87a58', -1.1 + k * 0.7, 0.2, 1.01, 0.5, 0.05, 0.04);
  toit(l, '#5a5a62', 0, 1.7, 0, 2.9, 2.3, 0.7);
  boite(l, '#6a3a20', 0, 0, 1.0, 0.8, 1.1, 0.05); boite(l, '#8ac0e0', -0.9, 0.7, 1.0, 0.5, 0.5, 0.05); boite(l, '#8ac0e0', 0.9, 0.7, 1.0, 0.5, 0.5, 0.05);
  L2cyl(l, '#b0583c', 1.5, 0, -0.5, 0.3, 3.4);
  L2cyl(l, '#e8d8c0', 1.5, 3.0, -0.5, 0.33, 0.12);
  boite(l, '#c8a060', -1.7, 0, 0.6, 0.9, 0.7, 0.9); boule(l, '#e8d070', -1.7, 0.8, 0.6, 0.25, 0.12, 0.25);
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}
const L2cyl = (l, c, x, y, z, r, h) => l.add('cyl12', c, x, y, z, { sx: r, sy: h, sz: r });

// les fruits de l'étal sont ceux de la réserve commune (monde.js, etal) ; ces boules ne servent que si elle manque
export function fruitsEtal(l) { for (let k = 0; k < 4; k++) boule(l, ['#d8392a', '#f2c230', '#6cb53c', '#f09a28'][k], -0.7 + k * 0.46, 0.7, 0.1, 0.17, 0.12, 0.17); }
export function decorMarche(L, x, z, ry = 0) {
  const l = new Lot();
  for (const [px, pz] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]]) tige(l, '#8a5a2c', px, 0, pz, 0.05, 1.5);
  for (let k = 0; k < 6; k++) boite(l, k % 2 ? '#f4efe4' : '#d8402a', -1.0 + k * 0.4, 1.4, -0.7, 0.4, 0.06, 1.6, { rx: 0.3 });
  boite(l, '#b88a52', 0, 0, 0.1, 2.0, 0.6, 0.7);
  boite(l, '#f4ecd8', 0, 1.02, 0.48, 0.8, 0.22, 0.03);
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}

export function decorGrenier(L, x, z) {
  const l = new Lot();
  L2cyl(l, '#e8dcc0', 0, 0, 0, 0.7, 1.7);
  l.add('cone', '#c63a2a', 0, 1.7, 0, { sx: 0.95, sy: 0.9, sz: 0.95 });
  boite(l, '#7a4a2a', 0, 0.0, 0.66, 0.4, 0.7, 0.04);
  const g = l.fin(); g.translate(x, 0, z); L.l.push(g);
}

export function decorCloture(L, pts, couleur = '#a8743a') {
  // pts : liste de segments [x1,z1,x2,z2] ; poteaux + deux lisses
  const l = new Lot();
  for (const [x1, z1, x2, z2] of pts) {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.9)), ang = Math.atan2(x2 - x1, z2 - z1);
    for (let k = 0; k <= n; k++) { const t = k / n; tige(l, couleur, x1 + (x2 - x1) * t, 0, z1 + (z2 - z1) * t, 0.05, 0.62); }
    for (const hh of [0.22, 0.44]) l.add('box', '#b88a52', (x1 + x2) / 2, hh, (z1 + z2) / 2, { sx: 0.05, sy: 0.07, sz: len, ry: ang });
  }
  L.l.push(l.fin());
}

export function decorChemin(L, rects, couleur = '#c9a06a') {
  const l = new Lot();
  for (const [cx, cz, w, d] of rects) l.add('box', couleur, cx, 0, cz, { sx: w, sy: 0.04, sz: d, v: 0.07 });
  L.l.push(l.fin());
}

export function decorLampadaire(L, x, z) {
  const l = new Lot();
  tige(l, '#3a3a40', x, 0, z, 0.04, 1.3);
  boite(l, '#3a3a40', x - 0.06, 1.28, z - 0.06, 0.12, 0.05, 0.12);
  boite(l, '#2a2a30', x - 0.07, 1.33, z - 0.07, 0.14, 0.05, 0.14);
  L.l.push(l.fin());
}

export function modeleLampeLueur() { const L = new Lot(); boule(L, '#ffd878', 0, 0, 0, 0.1, 0.12, 0.1, null, true); return L.fin(); }

export function decorPalmier(L, x, z, h = 2.4, ry = 0, courbe = 0.15) {
  const l = new Lot();
  for (let k = 0; k < 6; k++) tige(l, k % 2 ? '#9a7448' : '#8a6438', Math.sin(k * 0.4) * courbe * 0.4 * (k / 6), k * h / 6, 0, 0.1 - k * 0.008, h / 6 + 0.02);
  for (let k = 0; k < 9; k++) feuille(l, k % 2 ? '#3f9a3a' : '#58b248', courbe * 0.5, h, 0, 1.2, 0.26, k * 0.7 + ry, -0.45 + (k % 3) * 0.35);
  boule(l, '#7a5a30', 0.05, h - 0.08, 0.05, 0.09); boule(l, '#6a4a28', -0.08, h - 0.1, 0.03, 0.08);
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}

export function decorBananier(L, x, z, sc = 1) {
  const l = new Lot();
  for (let j = 0; j < 3; j++) {
    const a = j * 2.1, ox = Math.cos(a) * 0.25, oz = Math.sin(a) * 0.25, h = 1.2 + j * 0.3;
    tige(l, '#8aa850', ox, 0, oz, 0.09, h);
    for (let k = 0; k < 5; k++) feuille(l, k % 2 ? '#58a838' : '#6cc044', ox, h, oz, 1.1, 0.42, k * 1.26 + j, -0.35 + (k % 2) * 0.2);
    if (j === 0) { boule(l, '#7a2a40', ox + 0.15, h - 0.25, oz, 0.09, 0.14, 0.09); for (let m = 0; m < 5; m++) tige(l, '#e8d048', ox + 0.15 + (m % 2) * 0.07, h - 0.55 - Math.floor(m / 2) * 0.02, oz + (m - 2) * 0.05, 0.03, 0.18, { rz: 0.3 }); }
  }
  const g = l.fin(); g.scale(sc, sc, sc); g.translate(x, 0, z); L.l.push(g);
}

export function decorArbreFeuillu(L, x, z, sc = 1, nuance = 0) {
  const l = new Lot();
  tige(l, '#7a4e28', 0, 0, 0, 0.12, 0.9);
  const cs = [['#2f8a3a', '#3fa045'], ['#3a7a30', '#4c9a3c'], ['#3f9a50', '#52b060']][nuance % 3];
  for (let k = 0; k < 7; k++) { const a = k * 2.2, r = k === 0 ? 0 : 0.46; boule(l, cs[k % 2], Math.cos(a) * r, 1.15 + (k % 3) * 0.22, Math.sin(a) * r, 0.55, 0.42, 0.55, null, true); }
  const g = l.fin(); g.scale(sc, sc, sc); g.translate(x, 0, z); L.l.push(g);
}

export function decorBuisson(L, x, z, couleurFleur = '#f05a8a', sc = 1) {
  const l = new Lot(), R = alea(Math.floor(x * 5 + z * 11 + 9));
  for (let k = 0; k < 4; k++) boule(l, k % 2 ? '#3f9a3a' : '#58b248', (R() - 0.5) * 0.5, 0.18, (R() - 0.5) * 0.5, 0.3, 0.22, 0.3, null, true);
  for (let k = 0; k < 10; k++) boule(l, couleurFleur, (R() - 0.5) * 0.7, 0.3 + R() * 0.18, (R() - 0.5) * 0.7, 0.06);
  const g = l.fin(); g.scale(sc, sc, sc); g.translate(x, 0, z); L.l.push(g);
}

export function decorRocher(L, x, z, sc = 1, ry = 0) {
  const l = new Lot();
  boule(l, '#8a8a92', 0, 0.1, 0, 0.5, 0.36, 0.42, { ry }); boule(l, '#9a9aa2', 0.3, 0.05, 0.1, 0.28, 0.22, 0.26); boule(l, '#7a7a82', -0.28, 0.04, -0.1, 0.24, 0.18, 0.22);
  const g = l.fin(); g.scale(sc, sc, sc); g.translate(x, 0, z); L.l.push(g);
}

export function decorPont(L, x, z, ry = 0) {
  const l = new Lot();
  for (let k = 0; k < 9; k++) boite(l, k % 2 ? '#a8743a' : '#9a6a32', 0, 0.2 + Math.sin(k / 8 * Math.PI) * 0.18, -1.6 + k * 0.4, 1.1, 0.06, 0.38);
  for (const sx of [-0.55, 0.55]) { boite(l, '#8a5a2c', sx, 0.1, -1.6, 0.06, 0.4, 0.06); boite(l, '#8a5a2c', sx, 0.1, 1.6, 0.06, 0.4, 0.06); boite(l, '#8a5a2c', sx, 0.42, 0, 0.06, 0.05, 3.3); }
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}

export function decorCheminee(L, x, z) { const l = new Lot(); L2cyl(l, '#b0583c', 0, 0, 0, 0.5, 4.5); L2cyl(l, '#e8d8c0', 0, 4.1, 0, 0.55, 0.2); const g = l.fin(); g.translate(x, 0, z); L.l.push(g); }

export function decorMontagne(L, x, z, h, r, couleur, neige = false, volcan = false) {
  const l = new Lot(), R = alea(Math.floor(Math.abs(x) + Math.abs(z)));
  l.add('cone', couleur, 0, 0, 0, { sx: r, sy: h, sz: r, v: 0.1 });
  for (let k = 0; k < 4; k++) { const a = k * 1.7; l.add('cone', couleur, Math.cos(a) * r * 0.6, 0, Math.sin(a) * r * 0.6, { sx: r * 0.55, sy: h * (0.45 + R() * 0.25), sz: r * 0.55, v: 0.12 }); }
  if (volcan) l.add('cone', '#4a3a36', 0, h * 0.62, 0, { sx: r * 0.4, sy: h * 0.38, sz: r * 0.4 });
  const g = l.fin(); g.translate(x, -0.2, z); L.l.push(g);
}

export function decorVoilier(L, x, z, ry = 0) {
  const l = new Lot();
  boite(l, '#f4efe4', 0, 0, 0, 0.5, 0.22, 1.3);
  tige(l, '#8a6a42', 0, 0.2, 0, 0.03, 1.8);
  l.add('cyl3', '#fbf8f2', 0, 0.45, 0.05, { sx: 0.5, sy: 0.02, sz: 0.9, rx: -Math.PI / 2 });
  const g = l.fin(); g.rotateY(ry); g.translate(x, 0, z); L.l.push(g);
}

// Boule de lueur douce pour lampes et étoiles (sprite)
export function textureLueur(THREE_, taille = 64) {
  const c = document.createElement('canvas'); c.width = c.height = taille;
  const x = c.getContext('2d'), g = x.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, taille, taille);
  const t = new THREE_.CanvasTexture(c); t.colorSpace = THREE_.SRGBColorSpace; return t;
}
