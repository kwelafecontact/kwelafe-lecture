// La Route du Littoral dans Papang : le relevé du labo (jeux/littoral-labo), posé sur la carte de l'île comme les autres routes relevées.
// ?littoral=0 la retire. Données et module copiés par outils/papang-aujourdhui/ranger_littoral.cjs.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defiltrer } from './lib/defiltrer.js';

const B = './littoral/', E0 = 332000, N0 = 7688000;
// repère de la carte : celui du relevé du Barachois (E 338500, N 7691060), dans le même sens et à la même échelle
const BARA = { E: 338500, N: 7691060, o: [-8.039, -28.021], th: .0097 };

async function octets(n) {
  const im = new Image(); im.src = B + n + '.png'; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const p = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height * 3); for (let i = 0, j = 0; j < o.length; i += 4) { o[j++] = p[i]; o[j++] = p[i + 1]; o[j++] = p[i + 2]; }
  return o.slice(4, 4 + new DataView(o.buffer).getUint32(0, true));
}

export async function chargerLittoral(S) {
  if (new URLSearchParams(location.search).get('littoral') === '0' || !window.KwFX_LITTORAL) return null;
  const K = window.KwFX_LITTORAL;
  const J = await (await fetch(B + 'route.json')).json();
  const [rel, veg, tei] = await Promise.all(['relief', 'veg', 'veg-teintes'].map(octets));
  const Z = K.lire(J, new Int16Array(rel.buffer), new Int16Array(veg.buffer), tei);
  const th = BARA.th, c = Math.cos(th), s = Math.sin(th);
  const dx = E0 - BARA.E, dz = BARA.N - N0, o = [BARA.o[0] + S * (dx * c - dz * s) / 1000, BARA.o[1] + S * (dx * s + dz * c) / 1000];
  const loc = (X, Zz) => { const u = (X - o[0]) * 1000 / S, v = (Zz - o[1]) * 1000 / S; return [u * c + v * s, -u * s + v * c]; };
  const km = (x, y, z) => [o[0] + S * (x * c - z * s) / 1000, S * y / 1000, o[1] + S * (x * s + z * c) / 1000];
  const l = { id: 'littoral', nom: 'Route du Littoral', lit: true, ville: false, o, th, c, s, y0: 0, Z, D: {}, loc, km, portee: 3 };
  // sur la chaussée seulement (à pied ou au volant), même là où la ville dessine son propre sol
  l.chaussee = (X, Zz, haut) => {
    const [x, z] = loc(X, Zz), p = Z.proche(x, z, null, 14); if (!p) return null;
    const r = Z.routes[p.q], off = (x - r.x[p.i]) * -r.tz[p.i] + (z - r.z[p.i]) * r.tx[p.i], b = Z.bords(r, p.i); if (off < b[0] - .4 || off > b[1] + .4) return null;
    const y = S * Z.chaussee(p.q, p.i, off)[1] / 1000; return haut != null && haut < y - .006 ? null : y;
  };
  l.sol = (X, Zz, haut) => { const y = l.chaussee(X, Zz, haut); if (y != null) return y; const [x, z] = loc(X, Zz), t = Z.terrain(x, z); return t == null || t < -1 ? null : S * t / 1000; };
  // conduire : la voie de droite du sens qui va vers où l'on regarde
  l.piste = (X, Zz, cap) => {
    const [x, z] = loc(X, Zz); let best = null;
    for (let q = 0; q < Z.routes.length; q++) { const p = Z.proche(x, z, q, 40); if (!p) continue; const r = Z.routes[q];
      const a = km(r.x[p.i], 0, r.z[p.i]), b = km(r.x[p.i] + r.tx[p.i], 0, r.z[p.i] + r.tz[p.i]), axe = Math.atan2(b[0] - a[0], b[2] - a[2]), note = Math.cos(cap - axe) * 20 - p.d;
      if (!best || note > best.note) best = { q, p, r, axe, note }; }
    if (!best) return null;
    const { p, r } = best, w = r.voies[p.i], voie = w * K.VOIE / 2 - K.VOIE / 2, P = Z.chaussee(best.q, p.i, voie), k = km(P[0], P[1], P[2]);
    const off = (x - r.x[p.i]) * -r.tz[p.i] + (z - r.z[p.i]) * r.tx[p.i], bd = Z.bords(r, p.i), bout = p.i < 3 || p.i > r.n - 4;
    return { id: 'littoral', x: k[0], y: k[1], z: k[2], cap: best.axe, dedans: !bout && off > bd[0] && off < bd[1] };
  };
  l.proche = cam => { const [x, z] = loc(cam.x, cam.z); return cam.y * 1000 / S < 2500 && !!Z.proche(x, z, null, 1800); };
  // l'entrée de la route, côté Saint-Denis : la chaussée 1 va vers La Possession
  l.depart = () => { const a = Z.point(1, 260, 2), b = Z.point(1, 290, 2); return [[a.x, a.y, a.z], [b.x, b.y, b.z]]; };
  l.textures = async () => {
    const im = new Image(); im.src = B + 'modeles.png'; await im.decode();
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const p = g.getImageData(0, 0, cv.width, cv.height).data, oc = new Uint8Array(cv.width * cv.height * 3); for (let i = 0, j = 0; j < oc.length; i += 4) { oc[j++] = p[i]; oc[j++] = p[i + 1]; oc[j++] = p[i + 2]; }
    const L = new DataView(oc.buffer).getUint32(0, true), m = defiltrer(oc.subarray(4, 4 + L));
    const gl = (await new GLTFLoader().parseAsync(m.buffer.slice(m.byteOffset, m.byteOffset + m.byteLength), '')).scene;
    const planches = await Promise.all(Array.from({ length: J.planches }, (_, k) => new T.TextureLoader().loadAsync(B + 'ortho' + String(k).padStart(2, '0') + '.jpg')));
    planches.forEach(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; });
    return { gl, planches };
  };
  // là où la ville du jeu passe sous la route, son sol et ses rues s'effacent sous la chaussée (même procédé que les relevés de ville)
  l.masque = dansVille => {
    const P = []; Z.routes.forEach((r, q) => { for (let i = 0; i < r.n; i++) { const k = km(r.x[i], 0, r.z[i]); if (dansVille(k[0], k[2])) P.push([q, i]); } });
    if (!P.length) return null;
    const xs = P.map(([q, i]) => Z.routes[q].x[i]), zs = P.map(([q, i]) => Z.routes[q].z[i]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const D = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 40, N = 2048, pas = 2 * D / N, data = new Uint16Array(N * N * 2), dehors = T.DataUtils.toHalfFloat(2), bas = T.DataUtils.toHalfFloat(-1000), dedans = T.DataUtils.toHalfFloat(-2);
    for (let k = 0; k < N * N; k++) { data[k * 2] = dehors; data[k * 2 + 1] = bas; }
    for (const [q, i] of P) { const r = Z.routes[q], b = Z.bords(r, i), h = T.DataUtils.toHalfFloat(r.y[i]);
      for (let a = -1.4; a <= 1.4; a += pas * .5) for (let o_ = b[0] - .4; o_ <= b[1] + .4; o_ += pas * .5) {
        const x = r.x[i] + r.tx[i] * a - r.tz[i] * o_ - cx, z = r.z[i] + r.tz[i] * a + r.tx[i] * o_ - cz, u = Math.floor((x + D) / pas), v = Math.floor((z + D) / pas);
        if (u >= 0 && u < N && v >= 0 && v < N) { const k = v * N + u; data[k * 2] = dedans; data[k * 2 + 1] = h; } } }
    const tex = new T.DataTexture(data, N, N, T.RGFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
    const k = km(cx, 0, cz); return { o: [k[0], k[2]], c, s, y0: 0, raccord: { tex, D } };
  };
  // les boîtes où la carte de l'île ne garde ni ses rubans de route ni ses ponts
  l.trous = J.dalles.map(d => { const k = km(d.x + 100, 0, d.z + 100); return [k[0], k[2], .105]; });
  return l;
}
