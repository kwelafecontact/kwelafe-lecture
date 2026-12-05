// Ma kaz, ma liberté : le monde 3D (maison en 5 époques, décor, objets iakwfx, personnages).
import * as THREE from 'three';
import { toile, grain } from '../commun/kwelafe.js';
import { texBasalte, texLambrequin, texPlanches, cocotier, bananier, flamboyant, personnage, grappeLetchis, ananas, piment, ombrer, bruit2 } from '../commun/decor.js';

const Std = o => new THREE.MeshStandardMaterial(o);
const mur = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
const poser = (o, x, y, z) => { o.position.set(x, y, z); return o; };

// ---------------------------------------------------------------- textures procédurales
const memo = {};
const tex = (cle, f) => memo[cle] || (memo[cle] = f());
const texTresse = () => tex('tresse', () => toile(256, 256, (c, w, h) => {
  c.fillStyle = '#c9a85a'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const a = ((x + y) / 16) % 2; c.fillStyle = a ? '#b88f45' : '#dcc07a'; c.fillRect(x + 1, y + 1, 14, 14); c.fillStyle = 'rgba(70,40,10,.25)'; c.fillRect(x + 1, y + (a ? 7 : 3), 14, 2); }
  grain(c, w, h, 14, 2);
}, { repeter: [3, 1.5] }));
const texChaume = () => tex('chaume', () => toile(256, 256, (c, w, h) => {
  c.fillStyle = '#a8883c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) { const x = Math.random() * w, y = Math.random() * h, l = 14 + Math.random() * 28; c.strokeStyle = ['#c8aa58', '#8a6c2c', '#d6bc72', '#6e5524'][i % 4]; c.globalAlpha = .55; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 4, y + l); c.stroke(); }
  c.globalAlpha = 1; for (let y = 0; y < h; y += 42) { c.fillStyle = 'rgba(60,40,10,.35)'; c.fillRect(0, y, w, 3); }
}, { repeter: [3, 2] }));
const texBardeau = () => tex('bardeau', () => toile(256, 256, (c, w, h) => {
  c.fillStyle = '#6b4a2c'; c.fillRect(0, 0, w, h); const lw = 20, lh = 64;
  for (let r = 0; r < 8; r++) for (let q = -1; q < 14; q++) { const x = q * lw + (r % 2) * (lw / 2), y = r * 32; const t = 80 + ((q * 37 + r * 11) % 50); c.fillStyle = `rgb(${t + 40},${t + 8},${t - 26})`; c.fillRect(x + 1, y, lw - 2, lh); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x + 1, y + 28, lw - 2, 4); }
  grain(c, w, h, 12, 2);
}, { repeter: [3, 1.5] }));
const texTole = (couleur, c2) => tex('tole' + couleur, () => toile(256, 256, (c, w, h) => {
  for (let x = 0; x < w; x += 16) { const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, c2); g.addColorStop(.5, couleur); g.addColorStop(1, c2); c.fillStyle = g; c.fillRect(x, 0, 16, h); }
  grain(c, w, h, 10, 2);
}, { repeter: [4, 2] }));
const texParpaing = () => tex('parpaing', () => toile(256, 128, (c, w, h) => {
  c.fillStyle = '#9b9a93'; c.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let q = -1; q < 5; q++) { const x = q * 64 + (r % 2) * 32, y = r * 32; c.fillStyle = `rgb(${150 + (q * 13 + r * 7) % 24},${150 + (q * 9) % 20},${142 + (r * 5) % 18})`; c.fillRect(x + 2, y + 2, 60, 28); }
  grain(c, w, h, 14, 2);
}, { repeter: [3, 1] }));
const texCrepi = couleur => tex('crepi' + couleur, () => toile(256, 256, (c, w, h) => { c.fillStyle = couleur; c.fillRect(0, 0, w, h); grain(c, w, h, 12, 3); }, { repeter: [2, 1] }));
const texTerre = () => tex('terre', () => toile(256, 256, (c, w, h) => { c.fillStyle = '#8a5f3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${60 + Math.random() * 80},${40 + Math.random() * 40},20,.35)`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 0, 7); c.fill(); } }, { repeter: [4, 3] }));
const texCarreaux = () => tex('carreaux', () => toile(128, 128, (c, w, h) => { c.fillStyle = '#e9e2cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9ae92'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.strokeRect(0, 0, w / 2, h / 2); c.strokeRect(w / 2, h / 2, w / 2, h / 2); }, { repeter: [6, 4] }));

// ---------------------------------------------------------------- dimensions communes
export const DIM = { L: 6, D: 4, H: 2.5 };
const BASE = [0.1, 0.45, 0.4, 0.3, 0.3];       // hauteur du sol selon l'époque
const COUL_MUR = ['#c9a85a', '#f2c94c', '#8fd3e8', '#f5efe0', '#fde7b0'];
const COUL_TOIT = ['#a8883c', '#6b4a2c', '#b8352a', '#c0392b', '#2f8f5b'];
const COUL_VOLET = ['#8a5a2b', '#2f8f5b', '#c0392b', '#1f6fd1', '#2f8f5b'];

// ---------------------------------------------------------------- la maison, en pièces
/** ei : indice de l'époque (0 à 4). Renvoie { groupe, parties, ancres, hauteurToit } */
export function construireMaison(ei) {
  const { L, D, H } = DIM, hb = BASE[ei];
  const g = new THREE.Group(), P = {};
  const part = nom => { const q = new THREE.Group(); q.name = nom; g.add(q); P[nom] = q; return q; };
  const Y0 = hb;                                    // dessus du sol = bas des murs

  // SOL
  const sol = part('sol');
  const matSol = [Std({ map: texTerre(), roughness: 1 }), Std({ map: texBasalte([3, 0.4]), roughness: 0.95 }), Std({ map: texBasalte([3, 0.4]), roughness: 0.9, color: 0xdddddd }), Std({ color: 0xb8b6ae, roughness: 0.9 }), Std({ map: texCarreaux(), roughness: 0.6 })][ei];
  sol.add(poser(mur(L + 1, hb, D + 2.6, matSol), 0, hb / 2, 0.7));
  if (ei >= 1) for (let k = 0; k < 3; k++) sol.add(poser(mur(1.6 - k * 0.2, 0.12, 0.34, matSol), 0, 0.06 + k * 0.02, D / 2 + 1.5 + (2 - k) * 0.3));

  // MURS
  const murs = part('murs');
  const matMur = [Std({ map: texTresse(), roughness: 1 }), Std({ map: texPlanches('#ffffff', [L / 1.6, 1]), color: COUL_MUR[1], roughness: 0.82 }), Std({ map: texPlanches('#ffffff', [L / 1.6, 1]), color: COUL_MUR[2], roughness: 0.8 }), Std({ map: texPlanches('#ffffff', [L / 1.6, 1]), color: COUL_MUR[3], roughness: 0.8 }), Std({ map: texCrepi(COUL_MUR[4]), roughness: 0.85 })][ei];
  if (ei === 3) {                                    // case Tomi : parpaings en bas, bois en haut
    murs.add(poser(mur(L, H * 0.45, D, Std({ map: texParpaing(), roughness: 0.95 })), 0, Y0 + H * 0.225, 0));
    murs.add(poser(mur(L + 0.02, H * 0.55, D + 0.02, matMur), 0, Y0 + H * 0.45 + H * 0.275, 0));
  } else murs.add(poser(mur(L, H, D, matMur), 0, Y0 + H / 2, 0));

  // TOIT
  const toit = part('toit');
  const rh = ei === 3 ? 2.1 : ei === 0 ? 2.1 : 1.5, deb = 0.5, haut = Y0 + H;
  if (ei === 3) {                                    // toit conique « Carrousel »
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.9, rh + 0.4, 28, 1, false), Std({ map: texTole('#b8352a', '#8a2219'), roughness: 0.5, metalness: 0.2 }));
    cone.position.set(0, haut + (rh + 0.5) / 2 - 0.05, 0); cone.castShadow = true; toit.add(cone);
    const pointe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), Std({ color: 0x802018, metalness: 0.3, roughness: 0.4 })); pointe.position.set(0, haut + rh + 0.45, 0); toit.add(pointe);
  } else {
    const run = D / 2 + deb, long = Math.hypot(run, rh), ang = Math.atan2(rh, run);
    const matT = ei === 0 ? Std({ map: texChaume(), roughness: 1 }) : ei === 1 ? Std({ map: texBardeau(), roughness: 0.9 }) : ei === 2 ? Std({ map: texTole('#9aa6ad', '#6e7a82'), roughness: 0.45, metalness: 0.35 }) : Std({ map: texTole('#2f8f5b', '#1f6a42'), roughness: 0.45, metalness: 0.3 });
    const ep = ei === 0 ? 0.32 : 0.1;
    for (const s of [-1, 1]) { const pan = mur(L + 0.9, ep, long, matT); pan.position.set(0, haut + rh / 2 + 0.04, s * run / 2); pan.rotation.x = s * ang; toit.add(pan); }
    const faite = mur(L + 0.95, 0.12, 0.3, Std({ color: ei === 0 ? 0x7a5a24 : 0x4a3a2c, roughness: 0.9 })); faite.position.set(0, haut + rh + 0.08, 0); toit.add(faite);
    for (const s of [-1, 1]) {                       // pignons triangulaires (fermés par les murs)
      const f = new THREE.Shape(); f.moveTo(-D / 2, 0); f.lineTo(D / 2, 0); f.lineTo(0, rh * (D / 2) / run); f.closePath();
      const p = new THREE.Mesh(new THREE.ShapeGeometry(f), matMur); p.rotation.y = s * Math.PI / 2; p.position.set(s * (L / 2 + 0.01), haut, 0); p.castShadow = true; toit.add(p);
    }
    if (ei === 4) {                                  // chauffe-eau solaire
      const pan = mur(1.5, 0.06, 1.0, Std({ color: 0x1b2f55, roughness: 0.25, metalness: 0.6 })); pan.position.set(-1.1, haut + 0.95, run * 0.5 - 0.1); pan.rotation.x = ang; toit.add(pan);
      const cuve = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 14), Std({ color: 0xeeeeee, roughness: 0.4, metalness: 0.4 })); cuve.rotation.z = Math.PI / 2; cuve.position.set(-1.1, haut + 1.3, run * 0.35); toit.add(cuve);
    }
  }

  // PORTE
  const porte = part('porte');
  const cp = ei === 0 ? 0x8a6a3a : ei === 1 ? 0x7a4a24 : ei === 2 ? 0x6a3a1c : ei === 3 ? 0x8a4a1c : 0x5a3a24;
  porte.add(poser(mur(1.1, 1.95, 0.08, Std({ color: 0x2a1c10, roughness: 1 })), 0, Y0 + 0.98, D / 2 + 0.01));
  porte.add(poser(mur(0.92, 1.85, 0.06, Std({ map: ei === 0 ? texTresse() : texPlanches('#ffffff', [1, 1]), color: ei === 0 ? 0xffffff : cp, roughness: 0.8 })), 0, Y0 + 0.95, D / 2 + 0.05));
  porte.add(poser(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), Std({ color: 0xd9b23c, metalness: 0.8, roughness: 0.3 })), 0.32, Y0 + 0.95, D / 2 + 0.1));

  // FENÊTRE avec volets
  const fen = part('fenetre');
  const cv = COUL_VOLET[ei];
  fen.add(poser(mur(1.2, 1.1, 0.08, Std({ color: 0xf4efe0, roughness: 0.7 })), -1.9, Y0 + 1.5, D / 2 + 0.01));
  fen.add(poser(mur(0.98, 0.88, 0.05, Std({ color: 0x1c3a5c, roughness: 0.1, metalness: 0.2, emissive: 0x0a2a4a, emissiveIntensity: 0.6 })), -1.9, Y0 + 1.5, D / 2 + 0.05));
  for (const s of [-1, 1]) { const v = mur(0.52, 1.04, 0.05, Std({ map: texPlanches('#ffffff', [1, 1]), color: cv, roughness: 0.8 })); v.position.set(-1.9 + s * 0.88, Y0 + 1.5, D / 2 + 0.2); v.rotation.y = -s * 0.9; fen.add(v); }

  // VARANGUE (terrasse couverte)
  const var_ = part('varangue');
  if (ei >= 1) {
    const vz = D / 2 + 0.85, vp = ei === 1 ? 0xc89a5a : 0xc9a46c;
    var_.add(poser(mur(L - 0.4, 0.1, 1.7, Std({ map: texPlanches('#ffffff', [3, 1]), color: vp, roughness: 0.85 })), 0, Y0 + 0.05, vz));
    for (const x of [-L / 2 + 0.3, -L / 4, L / 4, L / 2 - 0.3]) var_.add(poser(mur(0.12, H * 0.85, 0.12, Std({ color: 0xf1e7d0, roughness: 0.7 })), x, Y0 + H * 0.425, vz + 0.75));
    const av = mur(L + 0.3, 0.1, 2.0, ei === 1 ? Std({ map: texBardeau(), roughness: 0.9 }) : Std({ map: texTole(ei === 2 ? '#9aa6ad' : '#2f8f5b', ei === 2 ? '#6e7a82' : '#1f6a42'), roughness: 0.5, metalness: 0.3 }));
    av.position.set(0, Y0 + H * 0.85 + 0.1, vz + 0.4); av.rotation.x = 0.2; var_.add(av);
    if (ei === 4) {                                  // la varangue devenue salon
      var_.add(poser(mur(1.6, 0.35, 0.6, Std({ color: 0xc0504d, roughness: 0.8 })), -1.4, Y0 + 0.28, vz + 0.2));
      var_.add(poser(mur(0.7, 0.28, 0.5, Std({ color: 0x8a5a2b, roughness: 0.7 })), 1.2, Y0 + 0.24, vz + 0.2));
    } else if (ei === 1) var_.add(poser(mur(1.2, 0.08, 0.5, Std({ color: 0x8a5a2b, roughness: 0.8 })), 1.4, Y0 + 0.38, vz + 0.2));
  }

  // LAMBREQUIN
  const lam = part('lambrequin');
  if (ei >= 1) {
    const couleur = ei === 1 ? '#fff3d0' : ei === 2 ? '#e3edf5' : ei === 3 ? '#ffffff' : '#fdf0d8';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.3, 0.8), new THREE.MeshStandardMaterial({ map: texLambrequin(couleur), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6, metalness: ei === 2 ? 0.4 : 0 }));
    m.position.set(0, Y0 + H * 0.85 - 0.26, D / 2 + 0.85 + 1.35 + 0.02); m.castShadow = true;
    const rep = ei === 3 ? 4.4 : 1; if (ei === 3) { m.position.set(0, haut - 0.1, 0); m.visible = false; }
    lam.add(m);
    if (ei === 3) { const r = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.5, 0.5), m.material); r.position.set(0, Y0 + H * 0.85 - 0.14, D / 2 + 0.85 + 1.38); lam.add(r); }
  }

  // CUISINE (petite cabane à côté ; annexe attachée pour la case Tomi)
  const cui = part('cuisine');
  if (ei <= 3) {
    const cx = ei === 3 ? L / 2 + 1.1 : L / 2 + 1.9, cz = ei === 3 ? -0.6 : -1.2, cw = ei === 3 ? 2.0 : 1.9, cd = ei === 3 ? 2.6 : 1.8, ch = 1.9;
    const mc = ei === 0 ? Std({ map: texTresse(), roughness: 1 }) : ei === 3 ? Std({ map: texParpaing(), roughness: 0.95 }) : Std({ map: texPlanches('#ffffff', [2, 1]), color: ei === 1 ? '#c9a46c' : '#a8c2cf', roughness: 0.85 });
    cui.add(poser(mur(cw, ch, cd, mc), cx, Y0 + ch / 2, cz));
    const toitC = mur(cw + 0.5, 0.1, cd + 0.5, ei === 0 ? Std({ map: texChaume(), roughness: 1 }) : ei === 1 ? Std({ map: texBardeau(), roughness: 0.9 }) : Std({ map: texTole('#9aa6ad', '#6e7a82'), roughness: 0.5, metalness: 0.3 }));
    toitC.position.set(cx, Y0 + ch + 0.12, cz); toitC.rotation.z = 0.12; cui.add(toitC);
    cui.add(poser(mur(0.4, 0.9, 0.6, Std({ color: 0x2a2220, roughness: 1 })), cx, Y0 + 0.45, cz + cd / 2 + 0.2));
    const ch0 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.8, 8), Std({ color: 0x5a4a40, roughness: 1 })); ch0.position.set(cx + 0.4, Y0 + ch + 0.5, cz - 0.3); cui.add(ch0);
    cui.userData.fumee = new THREE.Vector3(cx + 0.4, Y0 + ch + 0.95, cz - 0.3);
  }

  // BARO (clôture côté rue)
  const baro = part('baro');
  if (ei >= 1) {
    const z = 7.4, hb2 = ei === 3 ? 0.9 : 0.8;
    for (let x = -5.2; x <= 5.2; x += 0.65) { if (Math.abs(x) < 0.7) continue; baro.add(poser(mur(0.1, hb2, 0.08, Std({ color: ei === 1 ? 0xf6efe0 : 0xf2f2ee, roughness: 0.7 })), x, hb2 / 2, z)); }
    baro.add(poser(mur(4.2, 0.08, 0.1, Std({ color: 0xf6efe0, roughness: 0.7 })), -3.1, hb2 - 0.12, z)); baro.add(poser(mur(4.2, 0.08, 0.1, Std({ color: 0xf6efe0, roughness: 0.7 })), 3.1, hb2 - 0.12, z));
    for (const s of [-1, 1]) baro.add(poser(mur(0.22, hb2 + 0.3, 0.22, Std({ color: 0xc8b898, roughness: 0.9 })), s * 0.75, (hb2 + 0.3) / 2, z));
  }

  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const yMur = Y0 + 1.0, vz = D / 2;
  const ancres = {
    sol: new THREE.Vector3(-3.7, 0.25, vz + 1.0), murs: new THREE.Vector3(1.9, Y0 + 1.1, vz + 0.1), toit: new THREE.Vector3(0, haut + rh * 0.6, 0.9),
    porte: new THREE.Vector3(0.35, Y0 + 0.9, vz + 0.12), fenetre: new THREE.Vector3(-2.35, Y0 + 1.5, vz + 0.2), varangue: new THREE.Vector3(1.4, Y0 + 0.5, vz + 1.6),
    lambrequin: new THREE.Vector3(-1.2, Y0 + H * 0.85 - 0.15, vz + 2.2), cuisine: new THREE.Vector3(ei === 3 ? L / 2 + 1.1 : L / 2 + 1.9, Y0 + 1.0, ei === 3 ? 0.9 : 0.1),
    baro: new THREE.Vector3(2.6, 0.7, 7.4), etabli: new THREE.Vector3(-5.1, 0.95, 0.4),
    somin: new THREE.Vector3(0, 0.1, 5.5), zardin: new THREE.Vector3(3.4, 0.3, 6.4), zanfan: new THREE.Vector3(-2.4, 0.9, 4.3), momon: new THREE.Vector3(2.5, 0.95, 4.2),
  };
  return { groupe: g, parties: P, ancres, hauteurToit: haut + rh };
}

// ---------------------------------------------------------------- objets iakwfx : recettes enseignées à l'Atelier
function batiObjet(id, graine = 1) {
  const g = new THREE.Group();
  if (id === 'botte-vakoa') {
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 12), Std({ map: texChaume(), roughness: 1 })); b.rotation.z = Math.PI / 2; b.position.set(0, 0.18 + (k === 2 ? 0.28 : 0), (k % 2) * 0.3 - 0.15 + (k === 2 ? 0.15 : 0)); g.add(b); }
    const lien = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16), Std({ color: 0x5a3a1c, roughness: 1 })); lien.rotation.y = Math.PI / 2; lien.position.set(0.3, 0.18, 0); g.add(lien);
  } else if (id === 'bardeau') {
    for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) { const b = mur(0.2, 0.025, 0.55, Std({ map: texBardeau(), roughness: 0.9 })); b.position.set(q * 0.215 - 0.54 + (r % 2) * 0.1, 0.02 + r * 0.03, r * 0.22 - 0.3); b.rotation.x = -0.12; g.add(b); }
  } else if (id === 'lanbrekin-tole') {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.62), new THREE.MeshStandardMaterial({ map: texLambrequin('#e3edf5'), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 })); m.position.y = 0.4; g.add(m);
  } else if (id === 'mur-tomi') {
    g.add(poser(mur(1.5, 0.45, 0.3, Std({ map: texParpaing(), roughness: 0.95 })), 0, 0.23, 0));
    g.add(poser(mur(1.52, 0.5, 0.3, Std({ map: texPlanches('#ffffff', [2, 1]), color: '#f5efe0', roughness: 0.8 })), 0, 0.72, 0));
  } else if (id === 'volet') {
    for (const s of [-1, 1]) g.add(poser(mur(0.55, 1.0, 0.06, Std({ map: texPlanches('#ffffff', [1, 1]), color: '#2f8f5b', roughness: 0.6, metalness: 0.15 })), s * 0.32, 0.55, 0));
    g.add(poser(mur(0.12, 0.05, 0.1, Std({ color: 0x3a3a3a, metalness: 0.8, roughness: 0.4 })), 0, 0.55, 0.06));
  }
  return g;
}
let atelier = null;
/** enseigne à iakwfx les recettes d'objets historiques de ce jeu, puis renvoie l'atelier (ou null) */
export function enseignerAtelier() {
  try {
    const A = window.KwFX && KwFX.atelier; if (!A || !A.ajouterRecette || !A.creer) return null;
    for (const [id, nom] of [['botte-vakoa', 'Botte de vakoa (chaume des paillotes)'], ['bardeau', 'Bardeaux taillés à la main (8 sur 30 cm)'], ['lanbrekin-tole', 'Lanbrekin de tôle découpée'], ['mur-tomi', 'Mur mixte bois et parpaings (case Tomi)'], ['volet', 'Volets de kaz']])
      A.ajouterRecette(id, { nom, role: 'decor', defaut: [{}, {}, {}], grille: () => [], construire: (T, P, graine) => batiObjet(id, graine) });
    atelier = A.creer({ THREE });
    return atelier;
  } catch (e) { return null; }
}
export function fabriquerObjet(id, graine = 1) {
  try { if (atelier) { const o = atelier.fabriquer(id, { graine, qualite: 2 }); if (o) return o; } } catch (e) { /* repli ci-dessous */ }
  return batiObjet(id, graine);
}
/** plante du zardin : iakwfx si possible, sinon le décor commun. Stade 0 (graine) à 3 (adulte). */
export function fabriquerPlante(id, stade = 3, graine = 1) {
  try {
    if (atelier) {
      const fl = KwFX.atelier.flore;
      if (id === 'bananier' || id === 'cocotier') return atelier.fabriquer('arbre', { graine, qualite: 1, reglages: { type: id }, taille: id === 'cocotier' ? 0.9 : 0.8 });
      const esp = { letchi: 'letchi', ananas: 'anana', piment: 'piman' }[id];
      if (esp && fl && fl.reglagesPlante) { const r = fl.reglagesPlante(esp, stade); if (r) return atelier.fabriquer('plante', { graine, qualite: 1, reglages: r, taille: 1.4 }); }
    }
  } catch (e) { /* repli */ }
  if (id === 'bananier') return bananier(2.2);
  if (id === 'cocotier') return cocotier(3, 0.5);
  if (id === 'flamboyant') return flamboyant(0.2);
  if (id === 'ananas') { const a = ananas(); a.scale.setScalar(0.9); return a; }
  if (id === 'piment') { const a = piment(); a.scale.setScalar(1.2); return a; }
  const g = new THREE.Group(); const t = mur(0.12, 0.7, 0.12, Std({ color: 0x5a3a1c })); t.position.y = 0.35; g.add(t);
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), Std({ color: 0x2f7d36, roughness: 0.9 })); f.position.y = 1.0; g.add(f);
  const gr = grappeLetchis(6); gr.scale.setScalar(0.5); gr.position.set(0.3, 0.8, 0.3); g.add(gr); return g;
}

// ---------------------------------------------------------------- décor autour de la maison
export function construireDecor(monde) {
  const { scene } = monde, d = new THREE.Group(); scene.add(d);
  // sol d'herbe + chemin de terre
  const herbe = new THREE.Mesh(new THREE.CircleGeometry(60, 48), Std({ color: 0x4f9a3c, roughness: 1 })); herbe.rotation.x = -Math.PI / 2; herbe.position.y = -0.01; herbe.receiveShadow = true; d.add(herbe);
  const clair = new THREE.Mesh(new THREE.CircleGeometry(9, 40), Std({ color: 0x69ad47, roughness: 1 })); clair.rotation.x = -Math.PI / 2; clair.position.y = 0.0; clair.receiveShadow = true; d.add(clair);
  const somin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 14), Std({ map: texTerre(), roughness: 1, color: 0xe0c8a0 })); somin.rotation.x = -Math.PI / 2; somin.position.set(0, 0.01, 7.5); somin.receiveShadow = true; d.add(somin);
  const route = new THREE.Mesh(new THREE.PlaneGeometry(60, 3.2), Std({ color: 0x8a6a48, roughness: 1 })); route.rotation.x = -Math.PI / 2; route.position.set(0, 0.012, 9.4); route.receiveShadow = true; d.add(route);
  // plots du zardin (4 carrés de terre)
  const plots = [], pos = [[-2.9, 4.3], [-2.9, 5.7], [2.9, 4.3], [2.9, 5.7]];
  pos.forEach(([x, z], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.1), Std({ map: texTerre(), roughness: 1, color: 0xb59070 })); b.position.set(x, 0.06, z); b.receiveShadow = true; b.castShadow = true; b.userData.plot = i; d.add(b); plots.push({ i, x, z, mesh: b, plante: null }); });
  // arbres : cocotiers, bananiers, flamboyant, letchi, au loin
  const arbre = (o, x, z, ry = 0) => { o.position.set(x, 0, z); o.rotation.y = ry; d.add(o); return o; };
  const sways = [];
  [[-9, -4, 8], [9.5, -3.5, 6.5], [-12, 5, 7.2], [13, 4, 7.6]].forEach(([x, z, h], i) => sways.push(arbre(cocotier(h, 0.8), x, z, i)));
  [[-7, -2], [-7.8, -0.5], [-6.6, 0.4], [8.5, 3.2]].forEach(([x, z]) => sways.push(arbre(bananier(3 + Math.random()), x, z, Math.random() * 6)));
  arbre(flamboyant(1.1), -10, -7, 0.4); arbre(flamboyant(0.8), 12, -8, 1.2);
  const letchiArbre = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.4, 10), Std({ color: 0x4a3322, roughness: 1 })); tr.position.y = 1.2; letchiArbre.add(tr);
  const feuil = Std({ color: 0x2a6a2c, roughness: 0.85 });
  [[0, 3.3, 0, 1.6], [-1.1, 2.9, 0.4, 1.2], [1.2, 3.0, -0.3, 1.25], [0.2, 3.9, 0.2, 1.0]].forEach(([x, y, z, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), feuil); s.position.set(x, y, z); s.castShadow = true; letchiArbre.add(s); });
  for (const [x, y, z] of [[1.2, 2.55, 1.0], [-1.1, 2.4, 1.1], [0.2, 2.2, 1.45]]) { const gr = grappeLetchis(8); gr.position.set(x, y, z); gr.scale.setScalar(0.62); letchiArbre.add(gr); }
  letchiArbre.position.set(-6.2, 0, 5.4); d.add(letchiArbre); sways.push(letchiArbre);
  // paille-en-queue : petit oiseau blanc à longue queue qui tourne dans le ciel
  const oiseau = new THREE.Group(), blanc = Std({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), blanc); corps.scale.set(1.8, 0.8, 0.8); oiseau.add(corps);
  const queue = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.8), new THREE.MeshBasicMaterial({ color: 0xff3a2a, side: THREE.DoubleSide })); queue.rotation.x = Math.PI / 2; queue.rotation.z = Math.PI / 2; queue.position.set(-0.7, 0, 0); oiseau.add(queue);
  const ailes = []; for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), blanc); a.position.set(0, 0.02, s * 0.3); a.rotation.x = Math.PI / 2; oiseau.add(a); ailes.push([a, s]); }
  d.add(oiseau);
  // nuages
  const nuages = []; const mn = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, fog: false });
  for (let i = 0; i < 6; i++) { const n = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 1.5, 10, 8), mn); s.position.set(k * 2.2, Math.random(), Math.random() * 1.5); s.scale.y = 0.55; n.add(s); } n.position.set(-70 + i * 28, 28 + Math.random() * 10, -50 - Math.random() * 25); d.add(n); nuages.push(n); }
  // fumée de la cuisine
  const fumee = []; const mf = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.4, depthWrite: false });
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mf.clone()); s.visible = false; d.add(s); fumee.push({ s, t: i / 8 }); }
  return { groupe: d, plots, oiseau, ailes, nuages, fumee, sways };
}

// ---------------------------------------------------------------- personnages (la famille)
export function construireFamille(couleurs) {
  const f = new THREE.Group(), res = {};
  const momon = personnage(couleurs[0], false); momon.position.set(2.5, 0.02, 4.2); momon.rotation.y = -0.4; f.add(momon);
  const zan1 = personnage(couleurs[1], false); zan1.scale.setScalar(0.72); zan1.position.set(-2.4, 0.02, 4.3); zan1.rotation.y = 0.5; f.add(zan1);
  const zan2 = personnage(0xf0ad4e, false); zan2.scale.setScalar(0.62); zan2.position.set(-1.7, 0.02, 4.9); zan2.rotation.y = 0.2; f.add(zan2);
  res.groupe = f; res.momon = momon; res.zanfan = [zan1, zan2];
  return res;
}
