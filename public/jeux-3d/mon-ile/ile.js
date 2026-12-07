// =====================================================================
// MON ÎLE EN 3D : le village du joueur posé sur la vraie carte de La Réunion
//
// Même île, même relief et même mer que Plas Péi (carte de Letchi Express, issue du studio KwFX).
// La page est affichée dans Mon île (/jeux/ile) : le jeu garde les règles (letchis, chantiers, récolte)
// et envoie l'état ici ; ici on dessine, on anime et on prévient quand le joueur touche un terrain.
//
// Messages (même origine) :
//   page -> jeu : { kw:'ile', type:'pret' } · { kw:'ile', type:'clic', id }
//   jeu -> page : { kw:'ile', type:'etat', batiments:[{ id, nom, etat, points, cible }], recolte }
//                 { kw:'ile', type:'recolte' }
// Ouverte seule avec ?demo=1, la page propose quelques boutons pour voir les trois états.
// =====================================================================
import { THREE, anime, ease, son, ui } from '../commun/kwelafe.js';
import {
  monde, scene, camera, canvas, temps, chargerImage, chargerTexture, construireTerrain, construireMer,
  cam, calculerCadrage, allerVers, majCamera, pointerSol, versEcran, surf, creerBateaux, creerOiseau, majVie,
} from '../plas-pei/monde.js';
import { ll2xz } from '../plas-pei/donnees.js';

const PARAMS = new URLSearchParams(location.search);
const DEMO = PARAMS.has('demo');
const COMMUNE = { lat: -20.9614, lon: 55.65 };            // Saint-André : la commune de départ du tour de l'île
const IDS = ['kaz', 'canne', 'verger'];
const NOMS = { kaz: 'La kaz créole', canne: 'Le champ de canne', verger: 'Le verger de letchis' };
const IMG_LETCHI = '/visuels/letchi-precieux.webp';
const RAYON = 1.0;                                         // rayon d'un terrain (en km du monde : l'île est vue en jouet)

const M = (couleur, rugosite = 0.75, extra = {}) => new THREE.MeshStandardMaterial({ color: couleur, roughness: rugosite, metalness: 0, ...extra });
const MAT = {
  herbe: M(0x86d95a, 0.9), herbeClair: M(0xb8ec86, 0.9), terre: M(0x8a5a36, 0.95), bois: M(0xc98b4e, 0.8), boisSombre: M(0x7a4a26, 0.85),
  mur: M(0xf6dca4, 0.8), toit: M(0xd7352c, 0.55, { metalness: 0.15 }), volet: M(0x2ea36a, 0.7), vitre: M(0x6fd3e8, 0.3), pierre: M(0xb9b2a6, 0.9),
  canne: M(0x9bd23c, 0.7), canneFeuille: M(0x4fae2f, 0.8), tronc: M(0x7b4a2a, 0.9), feuillage: M(0x2f9a45, 0.85), letchi: M(0xe8264f, 0.5, { emissive: 0x7a0a22, emissiveIntensity: 0.35 }),
  casque: M(0xffa31a, 0.5), peau: M(0xc98860, 0.7), gilet: M(0x2f8de0, 0.7), corde: M(0xfff1cf, 0.8), panneau: M(0xffd166, 0.7), rouge: M(0xe63946, 0.7),
};
const geo = {
  boite: (l, h, p) => new THREE.BoxGeometry(l, h, p),
  cyl: (r, h, n = 10) => new THREE.CylinderGeometry(r, r, h, n),
  sph: (r, n = 14) => new THREE.SphereGeometry(r, n, Math.max(8, n - 4)),
  cone: (r, h, n = 8) => new THREE.ConeGeometry(r, h, n),
};
const maille = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = false; return o; };

// ---------------------------------------------------------------------
// L'emplacement des trois terrains : un coin plat de la plaine, près de la côte de Saint-André
// ---------------------------------------------------------------------
const sites = {};                                          // id -> { x, z, haut, groupe, etat, p, ... }
function trouverSites() {
  const base = ll2xz(COMMUNE.lat, COMMUNE.lon), cand = [];
  for (let dx = -5; dx <= 5.01; dx += 0.25) for (let dz = -5; dz <= 5.01; dz += 0.25) {
    const x = base.x + dx, z = base.z + dz, m = hMeters(x, z);
    if (m < 12 || m > 140) continue;
    let mn = 1e9, mx = -1e9, ok = true;
    for (let a = 0; a < 8; a++) {
      const px = x + Math.cos(a * Math.PI / 4) * RAYON * 1.15, pz = z + Math.sin(a * Math.PI / 4) * RAYON * 1.15, mm = hMeters(px, pz);
      if (mm < 6) { ok = false; break; }
      const s = surf(px, pz); mn = Math.min(mn, s); mx = Math.max(mx, s);
    }
    if (ok) cand.push({ x, z, pente: mx - mn });
  }
  cand.sort((a, b) => a.pente - b.pente);
  const choisis = [];
  for (const c of cand) {
    if (Math.hypot(c.x - base.x, c.z - base.z) > 4.6) continue;
    if (choisis.every(o => { const d = Math.hypot(o.x - c.x, o.z - c.z); return d >= 2.3 && d <= 3.4; })) choisis.push(c);
    if (choisis.length === 3) break;
  }
  if (choisis.length < 3) { choisis.length = 0; for (let i = 0; i < 3; i++) choisis.push({ x: base.x - 2.6 + i * 2.6, z: base.z + 0.4 }); }
  choisis.sort((a, b) => a.x - b.x);
  return choisis;
}
const hMeters = (x, z) => {                               // altitude en mètres, d'après la hauteur du relief
  const k = surf(x, z); return k > 0 ? k * 1000 / 1.35 : 0;
};

// ---------------------------------------------------------------------
// Les dessins : plateforme, terrain libre, chantier, bâtiments terminés
// ---------------------------------------------------------------------
function plateforme(site, couleur = MAT.herbe) {
  const g = new THREE.Group();
  let haut = -1e9;
  for (let a = 0; a < 12; a++) haut = Math.max(haut, surf(site.x + Math.cos(a * Math.PI / 6) * RAYON, site.z + Math.sin(a * Math.PI / 6) * RAYON));
  haut = Math.max(haut, surf(site.x, site.z)) + 0.03;
  site.haut = haut;
  const socle = maille(geo.cyl(RAYON, 0.9, 40), couleur, 0, -0.45, 0);
  const bord = maille(new THREE.TorusGeometry(RAYON, 0.035, 8, 40), MAT.herbeClair, 0, 0, 0); bord.rotation.x = Math.PI / 2;
  g.add(socle, bord);
  g.position.set(site.x, haut, site.z);
  return g;
}

function fumee(site, x, y, z) {
  try { monde.particules.jet(new THREE.Vector3(site.x + x, site.haut + y, site.z + z), '#e9e4dc', { n: 2, vitesse: 0.5, haut: 0.7, gravite: -0.25, vie: 2.4, taille: 0.07, dispersion: 0.08 }); } catch (e) { /* jamais bloquant */ }
}

/** Terrain libre : quatre piquets, une corde et le fantôme du futur bâtiment. */
function dessinerLibre(site, id) {
  const g = plateforme(site, MAT.herbeClair);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(maille(geo.cyl(0.035, 0.34, 6), MAT.bois, sx * 0.62, 0.17, sz * 0.62));
  for (const [x, z, r, l] of [[0, -0.62, 0, 1.24], [0, 0.62, 0, 1.24], [-0.62, 0, Math.PI / 2, 1.24], [0.62, 0, Math.PI / 2, 1.24]]) {
    const c = maille(geo.boite(l, 0.012, 0.012), MAT.corde, x, 0.3, z); c.rotation.y = r; g.add(c);
  }
  const fant = { kaz: [0.95, 0.55, 0.7], canne: [1.0, 0.9, 1.0], verger: [1.0, 0.8, 1.0] }[id];
  const f = new THREE.LineSegments(new THREE.EdgesGeometry(geo.boite(...fant)), new THREE.LineBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.8 }));
  f.position.y = fant[1] / 2 + 0.04; g.add(f); site.fantome = f;
  // un petit panneau planté dans le sol, avec un fanion
  const mat = maille(geo.cyl(0.025, 0.6, 6), MAT.boisSombre, 0.85, 0.3, 0.85), plaque = maille(geo.boite(0.28, 0.2, 0.03), MAT.panneau, 0.85, 0.62, 0.85);
  const fan = maille(geo.cone(0.09, 0.2, 3), MAT.rouge, 0.85, 0.82, 0.85); fan.rotation.z = -Math.PI / 2; fan.scale.z = 0.3;
  g.add(mat, plaque, fan);
  return g;
}

/** Chantier : échafaudage, planches, un ouvrier qui travaille et la construction qui avance. */
function dessinerChantier(site, id, p) {
  const g = plateforme(site, MAT.herbeClair);
  const av = 0.18 + 0.82 * Math.max(0, Math.min(1, p));
  if (id === 'kaz') {
    const h = 0.12 + 0.43 * av;
    g.add(maille(geo.boite(0.95, h, 0.7), MAT.mur, 0, h / 2, 0));
    if (av > 0.6) { const c = maille(geo.boite(0.97, 0.03, 0.72), MAT.bois, 0, h + 0.015, 0); g.add(c); }
  } else if (id === 'canne') {
    for (let i = 0; i < 6; i++) g.add(maille(geo.boite(0.9, 0.05, 0.1), MAT.terre, 0, 0.03, -0.5 + i * 0.2));
    const n = Math.round(3 + 20 * av);
    for (let i = 0; i < n; i++) { const r = i % 6, k = Math.floor(i / 6); g.add(maille(geo.cone(0.035, 0.12 + av * 0.2, 5), MAT.canneFeuille, -0.38 + k * 0.25, 0.1 + av * 0.1, -0.5 + r * 0.2)); }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = -0.5 + i * 0.5, z = i === 1 ? -0.1 : 0.15, s = 0.35 + 0.65 * av;
      g.add(maille(geo.cyl(0.03, 0.3 + 0.25 * s, 6), MAT.tronc, x, (0.3 + 0.25 * s) / 2, z));
      g.add(maille(geo.sph(0.12 + 0.14 * s), MAT.feuillage, x, 0.35 + 0.3 * s, z));
    }
  }
  // échafaudage : poteaux et traverses
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(maille(geo.cyl(0.02, 0.85, 6), MAT.bois, sx * 0.62, 0.42, sz * 0.62));
  g.add(maille(geo.boite(1.28, 0.025, 0.04), MAT.bois, 0, 0.6, 0.62), maille(geo.boite(1.28, 0.025, 0.04), MAT.bois, 0, 0.6, -0.62));
  // planches et brouette
  g.add(maille(geo.boite(0.4, 0.04, 0.12), MAT.bois, -0.7, 0.03, 0.8), maille(geo.boite(0.4, 0.04, 0.12), MAT.bois, -0.7, 0.07, 0.8));
  // l'ouvrier : gilet, tête, casque orange
  const o = new THREE.Group();
  o.add(maille(geo.cyl(0.09, 0.22, 10), MAT.gilet, 0, 0.11, 0), maille(geo.sph(0.075), MAT.peau, 0, 0.3, 0));
  const cq = maille(new THREE.SphereGeometry(0.085, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.casque, 0, 0.31, 0); o.add(cq);
  const marteau = maille(geo.boite(0.14, 0.035, 0.035), MAT.boisSombre, 0.12, 0.2, 0.05); o.add(marteau);
  o.position.set(0.55, 0, 0.85); g.add(o); site.ouvrier = { o, marteau };
  // panneau « chantier » à bandes
  const pan = maille(geo.boite(0.34, 0.2, 0.03), MAT.panneau, 0.9, 0.55, -0.8); pan.rotation.y = -0.4;
  const poteau = maille(geo.cyl(0.02, 0.5, 6), MAT.boisSombre, 0.9, 0.25, -0.8);
  g.add(poteau, pan);
  return g;
}

/** La kaz créole terminée : murs de bois, tôle rouge, varangue, volets verts, cheminée qui fume. */
function dessinerKaz(site) {
  const g = plateforme(site);
  g.add(maille(geo.boite(0.95, 0.68, 0.7), MAT.mur, 0, 0.34, -0.05));
  const forme = new THREE.Shape(); forme.moveTo(-0.5, 0); forme.lineTo(0.5, 0); forme.lineTo(0, 0.42); forme.closePath();
  const toitGeo = new THREE.ExtrudeGeometry(forme, { depth: 1.15, bevelEnabled: false }); toitGeo.rotateY(Math.PI / 2); toitGeo.translate(-0.575, 0.68, -0.05);
  g.add(maille(toitGeo, MAT.toit));
  // varangue : plancher, quatre poteaux, petit toit en pente
  g.add(maille(geo.boite(1.05, 0.06, 0.34), MAT.bois, 0, 0.05, 0.47));
  for (const x of [-0.48, -0.16, 0.16, 0.48]) g.add(maille(geo.cyl(0.018, 0.4, 6), MAT.bois, x, 0.26, 0.62));
  const auvent = maille(geo.boite(1.12, 0.03, 0.42), MAT.toit, 0, 0.5, 0.52); auvent.rotation.x = 0.22; g.add(auvent);
  // porte et fenêtres à volets verts
  g.add(maille(geo.boite(0.17, 0.3, 0.02), MAT.boisSombre, 0, 0.2, 0.31));
  for (const x of [-0.3, 0.3]) {
    g.add(maille(geo.boite(0.17, 0.17, 0.02), MAT.vitre, x, 0.32, 0.31));
    g.add(maille(geo.boite(0.06, 0.19, 0.025), MAT.volet, x - 0.12, 0.32, 0.31), maille(geo.boite(0.06, 0.19, 0.025), MAT.volet, x + 0.12, 0.32, 0.31));
  }
  g.add(maille(geo.boite(0.1, 0.28, 0.1), MAT.pierre, 0.28, 0.95, -0.15));
  // un frangipanier à côté, pour le décor
  g.add(maille(geo.cyl(0.03, 0.4, 6), MAT.tronc, -0.82, 0.2, 0.55), maille(geo.sph(0.2), MAT.feuillage, -0.82, 0.5, 0.55), maille(geo.sph(0.06, 8), M(0xffffff), -0.74, 0.62, 0.66));
  site.fume = { x: 0.28, y: 1.15, z: -0.15, t: 0 };
  return g;
}

/** Le champ de canne : des rangs de tiges vert clair qui ondulent avec l'alizé. */
function dessinerCanne(site) {
  const g = plateforme(site);
  const rangs = 7, par = 8, n = rangs * par;
  const tiges = new THREE.InstancedMesh(geo.cyl(0.022, 1, 5), MAT.canne, n);
  const feuilles = new THREE.InstancedMesh(geo.cone(0.06, 0.5, 5), MAT.canneFeuille, n);
  const base = [];
  for (let r = 0; r < rangs; r++) for (let k = 0; k < par; k++) {
    const x = -0.78 + r * 0.26 + (Math.sin(r * 7 + k) * 0.03), z = -0.7 + k * 0.2 + (Math.cos(r * 3 + k * 5) * 0.03);
    if (x * x + z * z > 0.9) { base.push(null); continue; }
    base.push({ x, z, h: 0.85 + 0.35 * (0.5 + 0.5 * Math.sin(r * 12.9898 + k * 78.233)), ph: r * 0.7 + k * 0.4 });
  }
  g.add(tiges, feuilles);
  site.canne = { tiges, feuilles, base };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  site.majCanne = (t) => {
    base.forEach((b, i) => {
      if (!b) { m.makeScale(0, 0, 0); tiges.setMatrixAt(i, m); feuilles.setMatrixAt(i, m); return; }
      const a = Math.sin(t * 1.6 + b.ph) * 0.07 + 0.04;
      e.set(0, 0, -a); q.setFromEuler(e);
      m.compose(new THREE.Vector3(b.x + Math.sin(a) * b.h * 0.5, b.h / 2, b.z), q, new THREE.Vector3(1, b.h, 1)); tiges.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(b.x + Math.sin(a) * b.h, b.h + 0.1, b.z), q, new THREE.Vector3(1, 1, 1)); feuilles.setMatrixAt(i, m);
    });
    tiges.instanceMatrix.needsUpdate = feuilles.instanceMatrix.needsUpdate = true;
  };
  site.majCanne(0);
  return g;
}

/** Le verger de letchis : cinq arbres ronds couverts de fruits rouges. */
function dessinerVerger(site) {
  const g = plateforme(site);
  const arbres = [[-0.55, -0.35], [0.5, -0.4], [0, 0.0], [-0.5, 0.5], [0.52, 0.48]];
  const fruitsPos = [];
  arbres.forEach(([x, z], i) => {
    const s = 0.9 + 0.2 * Math.sin(i * 3.1);
    g.add(maille(geo.cyl(0.05, 0.4 * s, 7), MAT.tronc, x, 0.2 * s, z));
    g.add(maille(geo.sph(0.34 * s, 16), MAT.feuillage, x, 0.55 * s, z));
    g.add(maille(geo.sph(0.26 * s, 14), MAT.feuillage, x + 0.1, 0.78 * s, z - 0.05));
    for (let k = 0; k < 16; k++) {
      const a = k * 2.399, h = Math.acos(1 - ((k % 8) + 0.5) / 8 * 0.9) * 0.9, r = 0.34 * s;
      fruitsPos.push([x + Math.sin(h) * Math.cos(a) * r, 0.55 * s + Math.cos(h) * r * 0.8, z + Math.sin(h) * Math.sin(a) * r]);
    }
  });
  const fruits = new THREE.InstancedMesh(geo.sph(0.045, 8), MAT.letchi, fruitsPos.length), m = new THREE.Matrix4();
  fruitsPos.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); fruits.setMatrixAt(i, m); });
  g.add(fruits);
  // un panier de récolte au pied des arbres
  g.add(maille(geo.cyl(0.11, 0.1, 10), MAT.bois, 0.05, 0.06, 0.82), maille(geo.sph(0.09, 8), MAT.letchi, 0.05, 0.12, 0.82));
  site.fruits = fruits;
  return g;
}

const DESSINS = { kaz: dessinerKaz, canne: dessinerCanne, verger: dessinerVerger };

// ---------------------------------------------------------------------
// L'état : on redessine un terrain quand son état change
// ---------------------------------------------------------------------
const etiquettes = document.getElementById('etiquettes');
let fx = null, premierEtat = true, recolteDispo = 0;
const retirerGroupe = site => {
  if (!site.groupe) return;
  scene.remove(site.groupe);
  site.groupe.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  site.groupe = null; site.ouvrier = null; site.majCanne = null; site.fume = null; site.fantome = null; site.fruits = null;
};
function dessiner(site, etat, points = 0, cible = 2) {
  retirerGroupe(site);
  const p = cible > 0 ? points / cible : 0;
  site.groupe = etat === 'fini' ? DESSINS[site.id](site) : etat === 'chantier' ? dessinerChantier(site, site.id, p) : dessinerLibre(site, site.id);
  site.groupe.userData.id = site.id;
  scene.add(site.groupe);
  site.etat = etat; site.points = points; site.cible = cible;
}
const centreEcran = (site, h = 0.6) => versEcran(site.x, site.z, site.haut + h);

function celebrer(site, grand) {
  const s = centreEcran(site, 0.5);
  try { if (fx) fx.evenement(grand ? 'niveau' : 'bonne', { x: s.x, y: s.y }); } catch (e) { /* jamais bloquant */ }
  try { if (fx) fx.joue(grand ? 'confettis' : 'eclat', { x: s.x, y: s.y }); } catch (e) { /* jamais bloquant */ }
  try { monde.particules.jet(new THREE.Vector3(site.x, site.haut + 0.5, site.z), grand ? '#ffd23f' : '#ffffff', { n: grand ? 36 : 16, vitesse: 3, haut: 1.3, gravite: 3, vie: 1.3, taille: 0.035, eclat: 1.2 }); } catch (e) { /* jamais bloquant */ }
  // petit rebond du bâtiment
  const g = site.groupe; if (!g) return;
  anime(0.7, k => { const r = 1 + Math.sin(k * Math.PI) * 0.22 * (1 - k); g.scale.set(r, 1 / Math.sqrt(r), r); }, ease.lin);
}

function appliquerEtat(liste, recolte) {
  recolteDispo = recolte | 0;
  for (const b of liste) {
    const site = sites[b.id]; if (!site) continue;
    const avant = site.etat, change = avant !== b.etat || site.points !== b.points;
    if (change || !site.groupe) {
      dessiner(site, b.etat, b.points, b.cible);
      if (!premierEtat && avant && avant !== b.etat) celebrer(site, b.etat === 'fini');
    }
    const el = site.el; el.className = 'etiq ' + b.etat + (b.etat === 'fini' && recolteDispo > 0 ? ' pret' : '');
    el.firstChild.textContent = b.nom || NOMS[b.id];
    el.lastChild.textContent = b.etat === 'fini' ? (recolteDispo > 0 ? 'À ramasser' : 'Terminé') : b.etat === 'chantier' ? `Chantier ${b.points}/${b.cible}` : 'À construire';
  }
  premierEtat = false;
}

/** Récolte : des letchis s'envolent de chaque bâtiment terminé. */
function envolerLetchis() {
  for (const id of IDS) {
    const site = sites[id]; if (!site || site.etat !== 'fini') continue;
    const s = centreEcran(site, 0.7);
    for (let i = 0; i < 6; i++) {
      const img = document.createElement('img'); img.src = IMG_LETCHI; img.alt = ''; img.className = 'letchi-vol'; document.body.appendChild(img);
      const dx = (Math.random() - 0.5) * 80, dy = -40 - Math.random() * 40, fin = { x: innerWidth - 40, y: -30 };
      const a = img.animate([
        { transform: `translate(${s.x - 14}px,${s.y - 14}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${s.x + dx - 14}px,${s.y + dy - 14}px) scale(1.1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${fin.x}px,${fin.y}px) scale(.6)`, opacity: 0.3 },
      ], { duration: 1000 + Math.random() * 400, delay: i * 80 + IDS.indexOf(id) * 200, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
      a.onfinish = () => img.remove(); a.oncancel = () => img.remove();
    }
    try { if (fx) fx.joue('pepite', { x: s.x, y: s.y }); } catch (e) { /* jamais bloquant */ }
  }
}

// ---------------------------------------------------------------------
// Communication avec le jeu
// ---------------------------------------------------------------------
const parler = msg => { try { if (window.parent && window.parent !== window) window.parent.postMessage({ kw: 'ile', ...msg }, location.origin); } catch (e) { /* rien */ } };
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.kw !== 'ile') return;
  if (e.data.type === 'etat' && Array.isArray(e.data.batiments)) { etatRecu = e.data; if (pret) appliquerEtat(e.data.batiments, e.data.recolte); }
  else if (e.data.type === 'recolte') envolerLetchis();
});
let etatRecu = null, pret = false;

// ---------------------------------------------------------------------
// Doigts : déplacer la carte, pincer, toucher un terrain
// ---------------------------------------------------------------------
const doigts = new Map();
let geste = null, pince = null;
const rayon = new THREE.Raycaster(), ndc = new THREE.Vector2();
function terrainSous(cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  rayon.setFromCamera(ndc, camera);
  let meilleur = null, dMin = 1e9;
  for (const id of IDS) {
    const s = sites[id]; if (!s) continue;
    const c = new THREE.Vector3(s.x, s.haut + 0.45, s.z), v = new THREE.Vector3().subVectors(c, rayon.ray.origin), t = v.dot(rayon.ray.direction);
    if (t < 0) continue;
    const d = rayon.ray.origin.clone().addScaledVector(rayon.ray.direction, t).distanceTo(c);
    if (d < RAYON * 1.15 && t < dMin) { dMin = t; meilleur = id; }
  }
  return meilleur;
}
const zoomer = f => { allerVers(cam.gx, cam.gz, cam.gd * f); };
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (doigts.size === 2) { const [a, b] = [...doigts.values()]; pince = { dist: Math.hypot(a.x - b.x, a.y - b.y) }; geste = null; }
  else if (doigts.size === 1) geste = { t0: performance.now(), x0: e.clientX, y0: e.clientY, bouge: 0 };
});
canvas.addEventListener('pointermove', e => {
  const d = doigts.get(e.pointerId); if (!d) return;
  const avant = { x: d.x, y: d.y }; d.x = e.clientX; d.y = e.clientY;
  if (doigts.size >= 2 && pince) {
    const [a, b] = [...doigts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (dist > 10 && pince.dist > 10) zoomer(pince.dist / dist);
    pince.dist = dist;
  } else if (geste) {
    geste.bouge += Math.hypot(d.x - avant.x, d.y - avant.y);
    const a = pointerSol(avant.x, avant.y), b = pointerSol(d.x, d.y);
    if (a && b) allerVers(cam.gx + a.x - b.x, cam.gz + a.z - b.z);
  }
});
function finDoigt(e) {
  if (!doigts.has(e.pointerId)) return;
  doigts.delete(e.pointerId);
  if (doigts.size < 2) pince = null;
  if (geste && doigts.size === 0) {
    if (performance.now() - geste.t0 < 400 && geste.bouge < 12 && e.type === 'pointerup') { const id = terrainSous(e.clientX, e.clientY); if (id) toucher(id); }
    geste = null;
  }
}
canvas.addEventListener('pointerup', finDoigt);
canvas.addEventListener('pointercancel', finDoigt);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomer(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
function toucher(id) {
  try { son.pop(); } catch (e) { /* rien */ }
  const s = sites[id]; if (s) { const ec = centreEcran(s, 0.4); try { if (fx) fx.evenement('clic', { x: ec.x, y: ec.y }); } catch (e) { /* rien */ } }
  parler({ type: 'clic', id });
  if (DEMO) demoCycle(id);
}

// ---------------------------------------------------------------------
// Vue sur le village
// ---------------------------------------------------------------------
function vueVillage(rapide = false) {
  const xs = IDS.map(i => sites[i].x), zs = IDS.map(i => sites[i].z), pitch = 0.95;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const ratio = innerWidth / innerHeight, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const largeur = Math.max(...xs) - Math.min(...xs) + 3.4, profondeur = (Math.max(...zs) - Math.min(...zs) + 4.8) * Math.sin(pitch);
  const d = Math.max(largeur / (2 * t * ratio), profondeur / (2 * t), 7);
  allerVers(cx, cz + d * 0.04, d, pitch);
  if (rapide) { cam.d = cam.gd; cam.x = cam.gx; cam.z = cam.gz; cam.pitch = cam.gpitch; }
}
document.getElementById('recentrer').addEventListener('click', () => vueVillage());

// ---------------------------------------------------------------------
// Mode démonstration : ?demo=1
// ---------------------------------------------------------------------
const cycle = { kaz: 'libre', canne: 'libre', verger: 'libre' };
function demoEtat() { return IDS.map(id => ({ id, nom: NOMS[id], etat: cycle[id], points: cycle[id] === 'chantier' ? 1 : 0, cible: 2 })); }
function demoCycle(id) { cycle[id] = cycle[id] === 'libre' ? 'chantier' : cycle[id] === 'chantier' ? 'fini' : 'libre'; appliquerEtat(demoEtat(), Object.values(cycle).filter(v => v === 'fini').length * 2); }
function monterDemo() {
  const bar = document.createElement('div'); bar.id = 'demo';
  const bouton = (txt, f) => { const b = document.createElement('button'); b.textContent = txt; b.onclick = f; bar.appendChild(b); };
  bouton('Tout libre', () => { for (const i of IDS) cycle[i] = 'libre'; appliquerEtat(demoEtat(), 0); });
  bouton('Chantiers', () => { for (const i of IDS) cycle[i] = 'chantier'; appliquerEtat(demoEtat(), 0); });
  bouton('Tout fini', () => { for (const i of IDS) cycle[i] = 'fini'; appliquerEtat(demoEtat(), 6); });
  bouton('Récolter', envolerLetchis);
  document.body.appendChild(bar);
}

// ---------------------------------------------------------------------
// Boucle et démarrage
// ---------------------------------------------------------------------
let tFume = 0;
monde.chaque(dt => {
  temps.value += dt;
  majCamera(dt);
  majVie(dt, null);
  const t = temps.value;
  tFume -= dt;
  for (const id of IDS) {
    const s = sites[id]; if (!s || !s.groupe) continue;
    if (s.majCanne) s.majCanne(t + s.x);
    if (s.ouvrier) { const o = s.ouvrier; o.o.position.y = Math.abs(Math.sin(t * 5 + s.x)) * 0.05; o.marteau.rotation.z = Math.sin(t * 10 + s.x) * 0.9; }
    if (s.fantome) s.fantome.material.opacity = 0.45 + 0.35 * Math.sin(t * 2.4 + s.x);
    if (s.fume && tFume <= 0) fumee(s, s.fume.x, s.fume.y, s.fume.z);
    if (s.fruits && recolteDispo > 0) { const k = 1 + 0.12 * Math.sin(t * 5); s.fruits.scale.setScalar(k); } else if (s.fruits) s.fruits.scale.setScalar(1);
    const ec = centreEcran(s, 1.45);
    s.el.style.transform = `translate3d(${(ec.x - s.el.offsetWidth / 2).toFixed(1)}px,${(ec.y - s.el.offsetHeight).toFixed(1)}px,0)`;
  }
  if (tFume <= 0) tFume = 0.7;
});
window.addEventListener('resize', () => { calculerCadrage(); vueVillage(); });

function demarrerFx() {
  if (fx || !window.KwFX) return;
  try {
    fx = KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web', manga: 0, jeu: 'mon-ile', secousses: false, ambiance: false,
      sons: true, sonsPack: '../commun/kwfx-sons/', sonsEvenements: ['bonne', 'pepite', 'niveau', 'clic'], messages: false });
    if (fx && fx.calque) fx.calque.style.zIndex = '15';
    if (fx && fx.meteo) fx.meteo('alize', { force: innerWidth < 700 ? 0.18 : 0.26, vitre: false });
  } catch (e) { fx = null; }
}
let ambiance = null;
function lancerAmbiance() {
  if (ambiance) return;
  ambiance = new Audio(new URL('../commun/kwfx-sons/pei/lagon.mp3', import.meta.url).href); ambiance.loop = true; ambiance.volume = 0;
  if (son.actif()) ambiance.play().catch(() => { /* attend un geste */ });
  anime(4, k => { if (ambiance) ambiance.volume = 0.16 * k; }, ease.lin);
}
document.addEventListener('pointerdown', lancerAmbiance, { once: true, capture: true });
document.addEventListener('visibilitychange', () => { if (ambiance) { if (document.hidden) ambiance.pause(); else if (son.actif()) ambiance.play().catch(() => {}); } });

async function demarrer() {
  calculerCadrage();
  cam.dMin = 6;
  const base = '../plas-pei/';
  const [imgRelief, texCouleur, texMer] = await Promise.all([chargerImage(base + 'relief.png'), chargerTexture(base + 'couleur.jpg'), chargerTexture(base + 'mer.png')]);
  construireTerrain(imgRelief, texCouleur);
  construireMer(texMer);
  creerBateaux(3); creerOiseau();
  const places = trouverSites();
  IDS.forEach((id, i) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'etiq libre zone-interactive';
    el.innerHTML = '<span></span><small></small>'; el.firstChild.textContent = NOMS[id];
    el.addEventListener('click', () => toucher(id));
    etiquettes.appendChild(el);
    sites[id] = { id, x: places[i].x, z: places[i].z, haut: 0, groupe: null, etat: null, el };
  });
  for (const id of IDS) dessiner(sites[id], 'libre');
  calculerCadrage();
  vueVillage(true);
  cam.d = cam.gd * 1.9; cam.pitch = 1.3;                    // arrivée : on descend sur le village
  demarrerFx();
  pret = true;
  appliquerEtat(etatRecu ? etatRecu.batiments : demoEtat(), etatRecu ? etatRecu.recolte : 0);
  if (!etatRecu) premierEtat = true;
  if (DEMO) monterDemo();
  ui.chargementFini();
  parler({ type: 'pret' });
}
demarrer().catch(err => {
  console.error('Mon île : chargement impossible', err);
  const c = document.querySelector('.k-chargement b'); if (c) c.textContent = 'La carte n’a pas pu charger. Réessaie dans un instant.';
});
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); });
canvas.addEventListener('webglcontextrestored', () => location.reload());
window.__ile = { sites, appliquerEtat, vueVillage, cam, versEcran, envolerLetchis };
