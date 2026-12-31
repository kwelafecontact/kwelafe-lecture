// Les arrêts de bus de l'île (30 décembre 2026, demande de KWélafé : l'aspect des vrais arrêts, des abris où l'on s'assoit, les vrais réseaux).
// Place, nom et lignes : GTFS des six réseaux (Citalis, Estival, CarSud, Alternéo, Kar'Ouest, Car Jaune), Licence Ouverte 2.0, rangés par
// outils/papang-aujourdhui/reseaux_bus.py et bus_places.py dans donnees/arrets-bus.json. Poteaux et abris : outils/arrets-blender/arrets.py, un modèle par réseau,
// d'après des photos de rue Panoramax en Licence Ouverte, jamais copiées ; rangés dans rue-pei/ par ranger_mobilier.cjs.
// Le GTFS dit où est un arrêt, pas s'il a un abri : l'abri (champ « ab ») n'est posé que là où une photo le montre. Ni logo ni publicité.
// ?arrets=0 retire tout. Longueurs en km, sauf dans ABRIS (mètres, x le long de la rue, y vers l'arrière, la chaussée est devant).
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { donnees } from './lib/octets.js';
import { defiltrer } from './lib/defiltrer.js';

// où s'écrit le nom sur chaque poteau (x, z du milieu, largeur, hauteur, écart au milieu du mât) : zones.json du script Blender
const NOMS = { citalis: [-.285, 2.565, .465, .33, .015], estival: [-.135, 2.46, .41, .40, .0565], alterneo: [0, 2.575, .41, .43, .0485], carsud: [0, 2.63, .325, .40, .0366], karouest: [-.2, 2.7, .46, .36, .0765], carjaune: [0, 2.79, .355, .44, .0154] };
const FOND = { citalis: '#1d3f86', estival: '#f4f3ee', alterneo: '#f6f4f2', carsud: '#f4f5ef', karouest: '#f5f5f2', carjaune: '#15161a' }, ENCRE = { citalis: '#ffffff', estival: '#1f2430', alterneo: '#2a2230', carsud: '#1f2b1c', karouest: '#1d2a30', carjaune: '#f7c613' };
// chaque abri : l, demi-largeur ; p, avant et arrière ; bancs [x, y, longueur, hauteur, profondeur] ; debout [x, y] ; toit [avant, arrière, largeur, hauteur] ; nom : le bandeau, s'il y en a un sur les photos
export const ABRIS = {
  'abri-persiennes': { bancs: [[0, .44, 3.2, .47, .36]], debout: [[-1.2, -.32], [0, -.36], [1.2, -.32]], l: 3.6, p: [-.67, .78], toit: [-1.08, .98, 3.84, 2.3] },
  'abri-kiosque': { bancs: [[0, .46, 2.6, .55, .36]], debout: [[-1, -.4], [.1, -.44], [1.05, -.38]], l: 3.4, p: [-.95, .95], toit: [-1.02, 1.02, 3.54, 2.28], sol: .1 },
  'abri-boulevard': { nom: [1.05, 2.46, 1.3, .17, 1.036], bancs: [[-1.17, .27, 1.52, .46, .36]], debout: [[.62, .02], [1.45, -.05], [-.05, -.36]], l: 4.2, p: [-.46, .61], toit: [-1.12, .72, 4.6, 2.3] },
  'abri-ouest': { nom: [-.42, 2.21, 1.5, .26, .8825], bancs: [[0, .26, 2.9, .475, .36]], debout: [[-1.1, -.4], [0, -.44], [1.1, -.4]], l: 3.45, p: [-.76, .62], toit: [-.84, .6, 3.46, 2] },
  'abri-sud': { nom: [0, 2.535, 2.4, .145, 1.1435], bancs: [[-1.2, .38, 1.04, .46, .4], [1.2, .38, 1.04, .46, .4]], debout: [[0, .05], [-1.15, -.35], [1.15, -.35]], l: 3.7, p: [-.1, .74], toit: [-1.1, 1, 4.1, 2.35] },
  'abri-vert': { nom: [0, 2.5, 1.62, .17, .971], bancs: [[.45, .26, 1.6, .46, .36]], debout: [[-1, .05], [-.35, -.2], [.7, -.36]], l: 3.1, p: [-.55, .6], toit: [-.98, .74, 3.46, 2.34] },
  'abri-est': { bancs: [[-.35, .3, 2.8, .47, .36]], debout: [[-1.35, -.26], [0, -.3], [1.25, -.28]], l: 4, p: [-.53, .67], toit: [-1.06, 1.04, 4.3, 2.2] },
  'abri-bois': { nom: [0, 2.235, 2.2, .13, 1.2145], bancs: [[0, .84, 2.9, .466, .36]], debout: [[-.95, -.2], [.1, -.45], [1, -.15]], l: 4.05, p: [-.75, 1.07], toit: [-1.18, 1.52, 4.6, 2.16] },
  'abri-poteaux': { bancs: [[0, .3, 1.5, .468, .3]], debout: [[-1.05, .1], [1.05, .05], [0, -.35]], l: 3.15, p: [-.1, .46], toit: [-.82, .82, 3.62, 2.12], ouvert: 1 },
  'abri-voute': { bancs: [[.35, .4, 2.4, .46, .4]], debout: [[-1.55, .15], [-.4, -.42], [1.2, -.44]], l: 4.35, p: [-.9, .91], toit: [-.85, .85, 4.4, 2.22] },
  'abri-beton': { bancs: [[0, .27, 2.9, .465, .4]], debout: [[-1.6, -.15], [0, -.35], [1.6, -.15]], l: 4.4, p: [-.55, .62], toit: [-1.18, .78, 4.64, 2.38] }
};
// Un abri photographié depuis la rue prouve qu'aucun mur ni jardin n'est devant lui : clôtures et plantes imaginées s'effacent entre la rue et l'abri.
// Rend (x, z, marge en km) => vrai si le point est dans une de ces ouvertures.
export async function couloirsAbris(base) {
  if (new URLSearchParams(location.search).get('arrets') === '0') return () => false;
  const D = await fetch(base + 'arrets-bus.json').then(r => r.json()).catch(() => null), C = new Map(), P = .02; if (!D) return () => false;
  for (const a of D.arrets) { const F = ABRIS[a.ab]; if (!F) continue; const nx = -a.dz * a.cote, nz = a.dx * a.cote, k = a.cote > 0 ? 1 : -1, tx = k * a.dx, tz = k * a.dz, prof = Math.max(a.w || 0, (a.x - a.ax) * nx + (a.z - a.az) * nz) + (F.p[1] - F.p[0] + .9) / 1000;
    const s = [a.ax, a.az, nx, nz, tx, tz, prof, -(F.l + 1.2) / 1000, .0009]; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const c = (Math.floor(a.ax / P) + u) + ',' + (Math.floor(a.az / P) + v); (C.get(c) || C.set(c, []).get(c)).push(s); } }
  return (x, z, m = 0) => { const L = C.get(Math.floor(x / P) + ',' + Math.floor(z / P)); if (L) for (const [ax, az, nx, nz, tx, tz, p, d, f] of L) { const u = x - ax, v = z - az, n = u * nx + v * nz, t = u * tx + v * tz; if (n > -m && n < p + m && t > d - m && t < f + m) return true; } return false; };
}

const MAX = 28, J = .00022, cle = (x, z) => Math.round(x / .02) + ',' + Math.round(z / .02);

// ---------- ce qui s'écrit : le nom de l'arrêt et ses lignes, dans leurs vraies couleurs
const clair = h => { const n = parseInt(h, 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 150; };
function lignesDe(texte, g, large, n) { const L = []; let c = ''; for (const m of texte.split(/\s+/)) { const t = c ? c + ' ' + m : m; if (c && g.measureText(t).width > large) { L.push(c); c = m; } else c = t; } if (c) L.push(c); return L.length > n ? null : L; }
export function peindreArret(cv, q, D, abri) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, res = q.res; g.fillStyle = abri ? '#f5f5f1' : FOND[res] || '#ffffff'; g.fillRect(0, 0, W, H);
  g.fillStyle = abri ? '#23303a' : ENCRE[res] || '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; const nom = q.nom, hn = abri ? H : H * .52; let t = Math.min(hn * .62, W * .2), L = null;
  for (; t > 8; t -= 1) { g.font = '700 ' + t + 'px "Arial Narrow",Arial,sans-serif'; L = lignesDe(nom, g, W * .92, abri ? 1 : 3); if (L && L.length * t * 1.12 < hn * .94 && L.every(l => g.measureText(l).width < W * .94)) break; }
  (L || [nom]).forEach((l, i, a) => g.fillText(l, W / 2, hn / 2 + (i - (a.length - 1) / 2) * t * 1.12)); if (abri) return;
  // les numéros : sur la couleur de la ligne quand le réseau la publie
  const N = q.l.map(i => D.lignes[i]), n = Math.min(N.length, 12); if (!n) return; const col = Math.min(n, n > 6 ? 6 : n > 4 ? 3 : Math.max(2, n)), ran = Math.ceil(n / col), lc = W * .92 / col, hc = Math.min(H * .44 / ran, lc * .62);
  for (let i = 0; i < n; i++) { const [, num, , c] = N[i], x = W * .04 + (i % col) * lc, y = H * .53 + Math.floor(i / col) * hc; g.fillStyle = c ? '#' + c : res === 'citalis' ? '#ffffff' : '#2c5f9e'; g.fillRect(x + 2, y + 2, lc - 4, hc - 4); g.fillStyle = (c ? clair(c) : res === 'citalis') ? '#14181d' : '#ffffff'; let k = hc * .7; do g.font = '700 ' + k + 'px Arial,sans-serif'; while (g.measureText(num).width > lc - 8 && --k > 6); g.fillText(num, x + lc / 2, y + hc / 2 + 1); }
}

export async function creerArrets({ sc, sol, chaussee, toitEn, cache = null, libre = null, petit = false, tablette = false, base = 'donnees/' }) {
  if (new URLSearchParams(location.search).get('arrets') === '0') return null;
  let D; try { D = await (await fetch(base + 'arrets-bus.json')).json(); } catch (e) { console.warn('arrets', e); return null; }
  const P = [], AB = [], CASES = new Map(), R = petit ? .09 : tablette ? .14 : .24, G = new T.Group(); sc.add(G);
  const range = o => { for (const k of new Set([[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, b]) => cle(o.x + a * o.e, o.z + b * o.e)))) (CASES.get(k) || CASES.set(k, []).get(k)).push(o); };
  const bon = (x, z, m) => !chaussee(x, z, -m) && !(toitEn(x, z) > 0) && !(libre && !libre(x, z)); // hors de la rue, pas sous un toit, pas dans un mur
  for (const a of D.arrets) {
    if (cache && cache(a.x, a.z)) { a.retire = 1; continue; } // une zone de Voirie péi a ses propres arrêts relevés
    const nx = -a.dz * a.cote, nz = a.dx * a.cote, k = a.cote > 0 ? 1 : -1, tx = k * a.dx, tz = k * a.dz; let x = a.x, z = a.z, ok = false; // n : de la rue vers le trottoir ; t : le sens du bus, qui roule à droite
    if ((a.x - a.ax) * nx + (a.z - a.az) * nz < 0) { x = a.ax; z = a.az; } // le point publié est de l'autre côté de l'axe : on repart de l'axe
    for (let g = 0; g <= .007; g += .0003) if (bon(x + nx * g, z + nz * g, .25)) { x += nx * g; z += nz * g; ok = true; break; }
    if (!ok) { a.retire = 1; continue; }
    const p = { x, z, y: null, r: Math.atan2(-tx, -tz), t: 'poteau-' + a.res, nom: a.nom, res: a.res, l: a.l, e: .00025, a };
    const F = ABRIS[a.ab];
    if (F) { // l'abri : derrière le trottoir, ouvert vers la rue ; le poteau reste à son bout, là où s'arrête l'avant du bus
      const r = Math.atan2(-nx, -nz), c = Math.cos(r), s = Math.sin(r); let q = null;
      for (const lo of [0, -1, 1, -2.2, 2.2, -3.5]) { for (let g = -F.p[0] + .1; g < 3.6 && !q; g += .15) { const X = x + (nx * g + tx * (lo - F.l / 2 - .45)) / 1000, Z = z + (nz * g + tz * (lo - F.l / 2 - .45)) / 1000; let b = true; for (const u of [-.5, -.17, .17, .5]) for (const v of [F.p[0], 0, F.p[1]]) if (b && !bon(X + (c * u * F.l - s * v) / 1000, Z + (-s * u * F.l - c * v) / 1000, .1)) b = false; if (b) q = { x: X, z: Z, y: null, r, t: a.ab, F, nom: a.nom, res: a.res, l: a.l, a, e: F.l / 2000, p }; } if (q) break; }
      if (q) { AB.push(q); range(q); p.abri = q; } else p.sansPlace = 1;
    }
    P.push(p); range(p);
  }
  // ---------- les modèles ne se lisent que lorsqu'on approche ; seuls les plus proches se dessinent
  const MOD = {}, IMG = new Map(); let prets = 0;
  async function modele(t) {
    const d = defiltrer(await donnees('rue-pei/' + t + '.png')), scene = (await new GLTFLoader().parseAsync(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength), '')).scene, L = []; scene.updateWorldMatrix(true, true);
    scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (petit) m.normalMap = m.roughnessMap = m.metalnessMap = null;
      for (const c of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) { const i = m[c]; if (!i || !i.name) continue; if (IMG.has(i.name)) { if (IMG.get(i.name) !== i) { i.dispose(); m[c] = IMG.get(i.name); } } else IMG.set(i.name, i); }
      const im = new T.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), m, MAX); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; G.add(im); L.push(im); });
    return L;
  }
  // les écriteaux : quelques toiles seulement, pour les arrêts les plus proches
  const NE = petit ? 3 : tablette ? 5 : 8, ECR = [], plan = new T.PlaneGeometry(1, 1);
  const ecriteau = abri => { const cv = document.createElement('canvas'); cv.width = abri ? 512 : 256; cv.height = abri ? 48 : 230; const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.MeshLambertMaterial({ map: tx }), g = new T.Group(), a = new T.Mesh(plan, m), b = new T.Mesh(plan, m); b.rotation.y = Math.PI; g.add(a, b); g.visible = false; g.scale.setScalar(.001); G.add(g); return { cv, tx, g, a, b, q: null, abri }; };
  const E1 = [], E2 = []; for (let i = 0; i < NE; i++) { E1.push(ecriteau(false)); if (i < 3) E2.push(ecriteau(true)); }
  function ecrire(L, Z) { const libres = Z.filter(e => !L.includes(e.q)); for (const q of L) { if (Z.some(e => e.q === q)) continue; const e = libres.pop(); if (!e) break; const [x, z, l, h, d] = e.abri ? q.F.nom : NOMS[q.res]; e.q = q; e.cv.width = 512; e.cv.height = Math.max(32, Math.round(512 * h / l)); peindreArret(e.cv, q, D, e.abri); e.tx.dispose(); e.tx.needsUpdate = true;
      for (const [o, s] of [[e.a, 1], [e.b, -1]]) { o.scale.set(l, h, 1); o.position.set(x, z, s * (d + .003)); o.visible = s > 0 || !e.abri; } e.g.position.set(q.x, q.y, q.z); e.g.rotation.y = q.r; e.g.visible = true; }
    for (const e of Z) if (!L.includes(e.q)) { e.q = null; e.g.visible = false; } }
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), AY = new T.Vector3(0, 1, 0), V = new T.Vector3(), S = new T.Vector3(.001, .001, .001), TOUS = P.concat(AB); let px = 1e9, pz = 1e9;
  const haut = q => { if (q.y !== null) return; if (!q.F) { q.y = sol(q.x, q.z); return; } const c = Math.cos(q.r), s = Math.sin(q.r), F = q.F; let h = 0; for (const u of [-.42, 0, .42]) for (const v of [F.p[0], F.p[1]]) h += sol(q.x + (c * u * F.l - s * v) / 1000, q.z + (-s * u * F.l - c * v) / 1000); q.y = h / 6 - (F.sol ? .00007 : 0); };
  function proches(x, z, force) { if (!force && Math.hypot(x - px, z - pz) < .005) return; px = x; pz = z; const B = {}, pr = [];
    for (const o of TOUS) { const dx = o.x - x, dz = o.z - z; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dz); if (d < R) { haut(o); (B[o.t] || (B[o.t] = [])).push([d, o]); if (d < .045) pr.push([d, o]); } }
    for (const t of new Set([...Object.keys(MOD), ...Object.keys(B)])) { const L = MOD[t], q = B[t]; if (!L) { if (q && L === undefined) { MOD[t] = null; modele(t).then(l => { MOD[t] = l; prets++; proches(px, pz, true); }).catch(e => console.warn('arrêt', t, e)); } continue; }
      const n = q ? Math.min(MAX, q.length) : 0; if (n) q.sort((a, b) => a[0] - b[0]); for (const im of L) { for (let i = 0; i < n; i++) { const o = q[i][1]; Q.setFromAxisAngle(AY, o.r); im.setMatrixAt(i, M4.compose(V.set(o.x, o.y, o.z), Q, S)); } im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; } }
    pr.sort((a, b) => a[0] - b[0]); ecrire(pr.filter(([, o]) => !o.F && NOMS[o.res]).slice(0, NE).map(q => q[1]), E1); ecrire(pr.filter(([, o]) => o.F && o.F.nom).slice(0, 3).map(q => q[1]), E2); }
  // ---------- ce qui arrête : le mât ; pour l'abri, le fond, les deux joues et le banc, jamais l'ouverture
  const PAN = F => F.pans || (F.pans = [...F.bancs.map(([x, y, l, , p]) => [x, y, l / 2, p / 2]), ...(F.ouvert ? [[-F.l / 2 + .1, .3, .08, .1], [F.l / 2 - .1, .3, .08, .1]] : [[0, F.p[1] - .05, F.l / 2, .05], [-F.l / 2, (F.p[0] + F.p[1]) / 2 + .1, .05, (F.p[1] - F.p[0]) / 2 - .1], [F.l / 2, (F.p[0] + F.p[1]) / 2 + .1, .05, (F.p[1] - F.p[0]) / 2 - .1]])]);
  function bute(x, z) { const i = Math.round(x / .02), j = Math.round(z / .02); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of CASES.get((i + a) + ',' + (j + b)) || []) { const u = x - o.x, v = z - o.z; if (!o.F) { if (u * u + v * v < .00025 * .00025) return true; continue; } if (u * u + v * v > 9e-6) continue; const c = Math.cos(o.r), s = Math.sin(o.r), X = (u * c - v * s) * 1000, Y = -(u * s + v * c) * 1000; for (const [cx, cy, l, p] of PAN(o.F)) if (Math.abs(X - cx) < l + J * 1000 && Math.abs(Y - cy) < p + J * 1000) return true; } return false; }
  // sous le toit d'un abri ? (pluie)
  const sousAbri = (x, z) => AB.some(o => { const u = x - o.x, v = z - o.z; if (u * u + v * v > 9e-6) return false; const c = Math.cos(o.r), s = Math.sin(o.r), X = (u * c - v * s) * 1000, Y = -(u * s + v * c) * 1000, [a, b, l] = o.F.toit; return Math.abs(X) < l / 2 && Y > a && Y < b; });
  // pour les passants (mètres du parc) : les bancs et les places debout sous chaque abri
  const refuges = (mx, mz) => AB.map(o => { haut(o); const c = Math.cos(o.r), s = Math.sin(o.r), M = (x, y) => ({ x: mx(o.x) + x * c - y * s, z: mz(o.z) - x * s - y * c }); return { nom: o.nom, o, x: mx(o.x), z: mz(o.z), cap: o.r, y: o.y * 1000 + (o.F.sol || 0), bancs: o.F.bancs.map(([x, y, l, h, p]) => ({ ...M(x, y), u: [c, -s], l, p, h, y: o.y * 1000 + (o.F.sol || 0) })), debout: o.F.debout.map(([x, y]) => ({ ...M(x, y), cap: o.r })) }; });
  // pour les véhicules conduits : un poteau est rond, un abri est fait de ses parois et de son banc (un rectangle plein empêcherait les passants d'y entrer)
  const obstacles = [...P.map(o => ({ x: o.x, z: o.z, r: o.r, l: .00005, p: .00005, h: 2.7 })), ...AB.flatMap(o => { const c = Math.cos(o.r), s = Math.sin(o.r); return PAN(o.F).map(([x, y, l, p], i) => ({ x: o.x + (x * c - y * s) / 1000, z: o.z + (-x * s - y * c) / 1000, r: o.r, l: l / 1000, p: p / 1000, h: i < o.F.bancs.length ? .5 : 2 })); })];
  return { groupe: G, D, compte: P.length, arrets: P, abris: AB, obstacles, bute, proches, sousAbri, refuges, ecriteaux: E1, modeles: MOD, get prets() { return prets; } };
}
