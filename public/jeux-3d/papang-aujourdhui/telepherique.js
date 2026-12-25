// Le téléphérique de Saint-Denis dans Papang : le relevé et les modèles du labo (jeux/telepherique-labo), posés à leur vraie place sur la ville.
// On marche dans les cinq gares, on monte dans une cabine qui passe et on descend à la gare que l'on veut.
// ?telepherique=0 le retire. Données et module copiés par outils/papang-aujourdhui/ranger_telepherique.cjs.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defiltrer } from './lib/defiltrer.js';
const B = './telepherique/';
// du relevé (mètres, RGR92 / UTM 40 S) à la carte du jeu (km) : application affine calculée par pyproj, juste à 7 cm près sur toute la ligne
const A = [.9983135877, -.0094349277, -4.3776384296], D = [.0094904194, 1.0041851406, -24.6115265950], DET = A[0] * D[1] - A[1] * D[0];
const km = (x, z) => [(A[0] * x + A[1] * z) / 1000 + A[2], (D[0] * x + D[1] * z) / 1000 + D[2]];
const loc = (X, Z) => { const u = (X - A[2]) * 1000, v = (Z - D[2]) * 1000; return [(u * D[1] - v * A[1]) / DET, (v * A[0] - u * D[0]) / DET]; };
const dans = (q, x, z) => { let o = false; for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > z) !== (q[b][1] > z) && x < (q[b][0] - q[a][0]) * (z - q[a][1]) / (q[b][1] - q[a][1]) + q[a][0]) o = !o; return o; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export async function chargerTelepherique() {
  const K = window.KwFX_TELEPHERIQUE; if (!K || new URLSearchParams(location.search).get('telepherique') === '0') return null;
  const J = await (await fetch(B + 'ligne.json')).json(), L = K.lire(J), P = L.pylones.map(p => { const q = L.point(p.i, p.t, 0); return { p, x: q[0], z: q[1], r: p.comp ? 1.0 : 1.35, y: p.sol }; });
  const G = K.NOMS.map(n => { const g = J.gares[n], q = L.quai(n), tous = [...g.toits.map(t => t[0]), ...g.sols.map(s => s[0]), ...g.fosses], xs = tous.flat().map(p => p[0]), zs = tous.flat().map(p => p[1]);
    return { n, g, q, x: g.o[0], z: g.o[1], b: [Math.min(...xs) - 6, Math.min(...zs) - 6, Math.max(...xs) + 6, Math.max(...zs) + 6] }; });
  const gareEn = (x, z) => { for (const g of G) { const u = x - g.x, v = z - g.z; if (u > g.b[0] && v > g.b[1] && u < g.b[2] && v < g.b[3]) return [g, u, v]; } return null; };
  let E = null, H = null;      // E : où est le joueur ; H : sa hauteur (m), ses pieds
  const l = { K, J, L, G, km, loc, t: 0, vite: 1, abord: false, i: 0, pret: false, distance: 1e9 };
  l.suivre = e => { E = e; };
  // ---- ce que la ville laisse à sa place
  l.vide = (X, Z) => { const [x, z] = loc(X, Z); const s = gareEn(x, z); if (s) { const [g, u, v] = s; for (const q of [...g.g.fosses, ...g.g.toits.map(t => t[0]), ...g.g.sols.map(t => t[0]), ...g.g.rampes.map(t => t[0])]) if (dans(q, u, v) || dans(q, u + 1.2, v) || dans(q, u - 1.2, v) || dans(q, u, v + 1.2) || dans(q, u, v - 1.2)) return true; }
    for (const p of P) if (Math.abs(x - p.x) < 4 && Math.abs(z - p.z) < 4) return true; return false; };
  // un arbre sous la ligne ne monte pas dans le gabarit des cabines : hauteur permise (m), ou null
  l.gabarit = (X, Z, sol) => { const [x, z] = loc(X, Z); let m = null; for (const c of L.cables) { const s = J.sections[c.i], u = x - s.a[0], v = z - s.a[1], t = u * s.u[0] + v * s.u[1], w = Math.abs(v * s.u[0] - u * s.u[1]); if (w < 8.5 && t > c.tb && t < c.th) m = c.haute(t)[0] - 11 - sol * 1000; } return m; };
  l.batiment = (X, Z, h, aire) => { const [x, z] = loc(X, Z), s = gareEn(x, z); if (!s) return false; const [g, u, v] = s; return g.g.toits.some(t => dans(t[0], u, v)) || g.g.fosses.some(q => dans(q, u, v)); };
  l.zones = G.map(g => { const c = km(g.x, g.z); return [c[0], c[1], .07]; });
  // le relief passe sous les dalles
  l.creux = (X, Z) => { const [x, z] = loc(X, Z), s = gareEn(x, z); if (!s) return null; const [g, u, v] = s; let m = null; const plus = y => { m = m == null ? y : Math.min(m, y); };
    for (const q of g.g.fosses) if (dans(q, u, v)) plus(g.q - 1); for (const [q, y] of g.g.sols) if (dans(q, u, v)) plus(g.q + y - .6); else if ([[3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]].some(([a, b]) => dans(q, u + a, v + b))) plus(g.q + y - .06); return m == null ? null : m / 1000; };
  // ---- marcher : quais, trottoirs et escalier, seulement quand on est à leur hauteur
  l.sol = (X, Z, haut) => { if (haut == null) return 0; const [x, z] = loc(X, Z), s = gareEn(x, z); if (!s) return 0; const [g, u, v] = s, h = haut * 1000 - g.q; let m = -1e9;
    for (const [q, y] of g.g.sols) if (y > m && h > y - .5 && dans(q, u, v)) m = y;
    for (const [q, a, b] of g.g.rampes) if (dans(q, u, v)) { const p = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], r = [(q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2], d = [r[0] - p[0], r[1] - p[1]], f = clamp(((u - p[0]) * d[0] + (v - p[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]), 0, 1), y = a + (b - a) * f; if (y > m && h > y - .7) m = y; }
    return m < -1e8 ? 0 : (g.q + m) / 1000; };
  // sur le quai ou sous le toit d'une gare : la gare où l'on est, sinon null
  l.ici = () => { if (!E) return null; const [x, z] = loc(E.x, E.z), s = gareEn(x, z); return s && l.sol(E.x, E.z, E.y) && Math.abs(E.y * 1000 - s[0].q) < 1.3 ? s[0] : null; };
  l.toit = (X, Z) => { const [x, z] = loc(X, Z), s = gareEn(x, z); if (!s) return -1; const [g, u, v] = s; let m = -1; for (const q of g.g.fosses) if (dans(q, u, v)) m = g.q + 5.5; for (const [q, y] of g.g.toits) if (g.q + y > m && dans(q, u, v)) m = g.q + y; return m < 0 ? -1 : m / 1000; };
  l.bute = (X, Z) => { if (!E || l.abord) return false; const [x, z] = loc(X, Z), y = E.y * 1000;
    for (const p of P) if (Math.abs(x - p.x) < p.r + .35 && Math.abs(z - p.z) < p.r + .35 && y < p.y + 3.4) return true;
    const s = gareEn(x, z); if (!s) return false; const [g, u, v] = s, h = y - g.q;
    if (!l.oeil && h > -1.2 && h < 2) for (const q of g.g.fosses) if (dans(q, u, v)) return true;
    if (l.oeil && l.R) for (const c of l.R.etats) if (c.gare === g.n && Math.hypot(c.x - x, c.z - z) < 1.55) return true; // la caméra n'entre pas dans une cabine
    for (const [a, b, c, d, y0, y1] of g.g.murs) { if (h + 1.7 < y0 || h + (l.oeil ? 1.9 : .32) > y1) continue; const e = c - a, f = d - b, n = e * e + f * f || 1e-6; if (l.oeil && n < 2.2) continue; const k = clamp(((u - a) * e + (v - b) * f) / n, 0, 1); if (Math.hypot(u - a - e * k, v - b - f * k) < (l.oeil ? .5 : .30)) return true; } return false; };
  // ---- les modèles, chargés pendant que le jeu a commencé
  l.monter = async ({ scene, ville, qualite }) => {
    const im = new Image(); im.src = B + 'modeles.png'; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const p = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height * 3); for (let i = 0, j = 0; j < o.length; i += 4) { o[j++] = p[i]; o[j++] = p[i + 1]; o[j++] = p[i + 2]; }
    const m = defiltrer(o.subarray(4, 4 + new DataView(o.buffer).getUint32(0, true))), gl = (await new GLTFLoader().parseAsync(m.buffer.slice(m.byteOffset, m.byteOffset + m.byteLength), '')).scene;
    const parent = new T.Group(); parent.matrixAutoUpdate = false; parent.matrix.set(A[0] / 1000, 0, A[1] / 1000, A[2], 0, .001, 0, 0, D[0] / 1000, 0, D[1] / 1000, D[2], 0, 0, 0, 1); scene.add(parent); parent.updateMatrixWorld(true);
    l.R = K.creer({ THREE: T, parent, L, modele: gl, air: ville.outils.air, U: ville.outils.U, echelle: .001, qualite, clarte: .80 }); l.parent = parent; l.pret = true; return l;
  };
  const cm = new T.Vector3(), M = new T.Matrix4(), v3 = new T.Vector3();
  l.voirDehors = () => l.dehors && !l.R.etats[l.i].gare; // dans une gare, on garde la vue du dedans : dehors, un toit cacherait tout
  l.maj = (dt, cam, pixel) => { l.t += dt * (l.abord ? l.vite : 1); if (!l.pret) return; const [x, z] = loc(cam.position.x, cam.position.z); cm.set(x, cam.position.y * 1000, z); l.R.dedans = l.abord && !l.voirDehors() ? l.i : null; l.R.maj(l.t, cm, { pixel }); l.distance = l.R.distance; };
  // ---- voyager : la cabine ouverte la plus proche, à quai
  l.pres = () => { if (!l.pret || !E || l.abord) return null; const [x, z] = loc(E.x, E.z), s = gareEn(x, z); if (!s || Math.abs(E.y * 1000 - s[0].q) > 1.2) return null; let b = null; for (const c of l.R.etats) { if (c.gare !== s[0].n || c.porte < .55 || c.reste < 2.6) continue; const px = c.x - Math.cos(c.cap) * 1.4, pz = c.z + Math.sin(c.cap) * 1.4, d = Math.hypot(px - x, pz - z); if (d < 3.4 && (!b || d < b.d)) b = { c, d }; } return b && b.c; };
  l.embarquer = i => { l.abord = true; l.i = i; l.vite = 1; l.la = 0; l.ta = 0; l.dehors = false; l.arret = false; l.depuis = L.cabine(i, l.t, {}).gare; };
  l.etat = () => l.R ? l.R.etats[l.i] : L.cabine(l.i, l.t, {});
  l.prochaine = () => L.prochaine(l.i, l.t);
  l.aQuai = () => { const c = l.etat(); return c.quai && c.porte > .6 && c.reste > 1.2; };
  // de quel côté la caméra a le plus de place derrière le personnage
  const tourner = (X, Z, caps) => { l.oeil = true; let b = caps[0], m = -1; for (const a of caps) { let n = 0; while (n < 17 && !l.bute(X - Math.sin(a) * n * .00027, Z - Math.cos(a) * n * .00027)) n++; if (n > m + 1) { m = n; b = a; } } l.oeil = false; return b; };
  // descendre : la place libre du quai, à côté de la porte
  l.descendre = () => { const c = l.etat(), g = G.find(q => q.n === c.gare); if (!g) return null; l.abord = false; const y = E.y; E.y = g.q / 1000; for (const d of [3, 2.6, 3.5, 2.1, 4.4]) for (const a of [0, .4, -.4, .8, -.8, 1.2, -1.2]) { const w = c.cap + a, x = c.x - Math.cos(w) * d, z = c.z + Math.sin(w) * d, k = km(x, z); if (l.sol(k[0], k[1], g.q / 1000) && !l.bute(k[0], k[1])) { l.vite = 1; return { x: k[0], z: k[1], y: g.q / 1000, cap: tourner(k[0], k[1], [c.cap + .3, c.cap + Math.PI - .3, c.cap + .8, c.cap + Math.PI - .8, c.cap + 1.57]) }; } } l.abord = true; E.y = y; return null; };
  l.placer = () => { const c = l.etat(), k = km(c.x, c.z); return { x: k[0], y: (c.y - K.PLANCHER) / 1000, z: k[1], cap: c.cap }; };
  l.regarder = (dx, dy) => { l.la -= dx * .0045; l.ta = clamp(l.ta + dy * .0036, l.dehors ? -.5 : -.9, l.dehors ? .9 : .7); };
  l.camera = cam => { if (!l.R) return; l.R.matrice(l.i, M); M.premultiply(l.parent.matrixWorld); const c = l.etat();
    const deh = l.voirDehors(); if (deh) { const a = c.cap + Math.PI + .6 + l.la, e = .18 + l.ta, r = cam.aspect < 1 ? .015 : .0115, k = km(c.x, c.z), y = (c.y - 3) / 1000; cam.position.set(k[0] + Math.sin(a) * Math.cos(e) * r, y + Math.sin(e) * r, k[1] + Math.cos(a) * Math.cos(e) * r); cam.up.set(0, 1, 0); cam.lookAt(k[0], y, k[1]); }
    else { cam.position.set(.20, -2.60, .10).applyMatrix4(M); const a = c.cap + l.la, e = (cam.aspect < 1 ? -.24 : -.13) - l.ta; v3.set(cam.position.x + Math.sin(a) * Math.cos(e), cam.position.y + Math.sin(e) + Math.sin(c.pente) * Math.cos(l.la) * .45, cam.position.z + Math.cos(a) * Math.cos(e)); cam.up.set(0, 1, 0); cam.lookAt(v3); }
    const n = deh ? .0006 : .00007; if (Math.abs(n - cam.near) / cam.near > .12) { cam.near = n; cam.updateProjectionMatrix(); } };
  // une place sur le quai de chaque gare, pour « Y aller » : là où les portes s'ouvrent, à deux pas du bord
  l.arrivee = n => { const g = G.find(q => q.n === n), y = g.q / 1000, e = E.y, c = {}; E.y = y; let b = null;
    for (let t = 0; t < L.total; t += .7) { L.cabine(0, t, c); if (c.gare !== n || c.porte < .9) continue; for (const d of [3, 2.6, 3.4]) { const x = c.x - Math.cos(c.cap) * d, z = c.z + Math.sin(c.cap) * d, k = km(x, z); if (Math.abs(l.sol(k[0], k[1], y) - y) > 1e-6 || [[0, 0], [.0007, 0], [-.0007, 0], [0, .0007], [0, -.0007]].some(([u, v]) => l.bute(k[0] + u, k[1] + v))) continue; const note = Math.abs(c.reste - 12) + d; if (!b || note < b.note) b = { note, x: k[0], y, z: k[1], cap: Math.atan2(Math.cos(c.cap), -Math.sin(c.cap)) }; } }
    E.y = e; const k = km(g.x, g.z); if (b) b.cap = tourner(b.x, b.z, [b.cap, b.cap + .5, b.cap - .5, b.cap + 1, b.cap - 1]); return b || { x: k[0], y, z: k[1], cap: 0 }; };
  l.lieux = G.map(g => { const k = km(g.x, g.z); return { nom: 'Téléphérique, gare ' + (g.n === 'campus' ? 'du Campus' : g.n === 'chaudron' ? 'du Chaudron' : g.n === 'bdn' ? 'de Bois-de-Nèfles' : 'de ' + K.TITRES[g.n]), id: g.n, x: k[0], z: k[1] }; });
  return l;
}
