// La Route du Littoral dans Papang : le relevé du labo (jeux/littoral-labo), posé sur la carte de l'île comme les autres routes relevées.
// ?littoral=0 la retire ; ?littoral=sobre (version légère) garde la falaise, ses plantes et ses cascades avec moins de mémoire ; ?littoral=loin (dernier recours) n'en garde que le modèle allégé de littoral-loin.js, où l'on marche et roule. Données et module copiés par outils/papang-aujourdhui/ranger_littoral.cjs.
import { donnees, paquet } from './lib/octets.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defiltrer } from './lib/defiltrer.js';
import { reduire } from './memoire.js';

const B = './littoral/', E0 = 332000, N0 = 7688000;
// repère de la carte : celui du relevé du Barachois (E 338500, N 7691060), dans le même sens et à la même échelle
const BARA = { E: 338500, N: 7691060, o: [-8.039, -28.021], th: .0097 };

const octets = async n => (await donnees(B + n + '.png')).slice();

// le choca vert cuit du labo des plantes (donnees/flore.*, voir flore.js), sa finesse légère ; rien n'est remodelé ici
async function chocaVert() {
  const [J, G, map] = await Promise.all([fetch('./donnees/flore.json').then(r => r.json()), paquet('./donnees/flore.png'), new T.TextureLoader().loadAsync('./donnees/flore-feuilles.webp')]);
  const [o, n, oi, ni] = J.plantes['choca-vert'].b, P = new Int16Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), I = new Uint16Array(ni);
  for (let i = 0, p = o; i < n; i++, p += 20) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = G.getInt16(p + k * 2, true); N[i * 3 + k] = G.getInt8(p + 16 + k); } U[i * 2] = G.getUint16(p + 8, true); U[i * 2 + 1] = G.getUint16(p + 10, true); for (let k = 0; k < 4; k++) C[i * 4 + k] = G.getUint8(p + 12 + k); }
  for (let i = 0; i < ni; i++) I[i] = G.getUint16(oi + i * 2, true);
  const geometry = new T.BufferGeometry(); geometry.setIndex(new T.BufferAttribute(I, 1));
  geometry.setAttribute('position', new T.BufferAttribute(P, 3, true)); geometry.setAttribute('normal', new T.BufferAttribute(N, 3, true)); geometry.setAttribute('uv', new T.BufferAttribute(U, 2, true)); geometry.setAttribute('aC', new T.BufferAttribute(C, 4, true));
  map.flipY = false; map.anisotropy = 4;
  const material = new T.MeshLambertMaterial({ map, alphaTest: .42, side: T.DoubleSide });
  material.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec4 aC;varying vec4 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;');
    s.fragmentShader = 'varying vec4 vC;\n' + s.fragmentShader.replace('#include <map_fragment>', '{vec4 t=texture2D(map,vMapUv);diffuseColor.a*=t.a;diffuseColor.rgb*=t.rgb*t.rgb*2.2*vC.rgb*vC.rgb;}').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.10*vC.a;');
  };
  material.customProgramCacheKey = () => 'littoral-choca';
  return { geometry, material, metres: 40 * 32767 / 32000 };
}

export async function chargerLittoral(S) {
  const choix = new URLSearchParams(location.search).get('littoral'), leger = choix === 'loin', sobre = choix === 'sobre';
  if (choix === '0' || !window.KwFX_LITTORAL) return null;
  const K = window.KwFX_LITTORAL;
  const J = await (await fetch(B + 'route.json')).json();
  let Z; if (leger) Z = K.lire({ ...J, dalles: [] }, new Int16Array(0), new Int16Array(0), new Uint8Array(0)); // ni relief, ni plantes, ni photos : 0,5 Mo au lieu de 13
  else { const [rel, veg, tei] = await Promise.all(['relief', 'veg', 'veg-teintes'].map(octets)); Z = K.lire(J, new Int16Array(rel.buffer), new Int16Array(veg.buffer), tei); }
  const th = BARA.th, c = Math.cos(th), s = Math.sin(th);
  const dx = E0 - BARA.E, dz = BARA.N - N0, o = [BARA.o[0] + S * (dx * c - dz * s) / 1000, BARA.o[1] + S * (dx * s + dz * c) / 1000];
  const loc = (X, Zz) => { const u = (X - o[0]) * 1000 / S, v = (Zz - o[1]) * 1000 / S; return [u * c + v * s, -u * s + v * c]; };
  const km = (x, y, z) => [o[0] + S * (x * c - z * s) / 1000, S * y / 1000, o[1] + S * (x * s + z * c) / 1000];
  const l = { id: 'littoral', nom: 'Route du Littoral', lit: true, ville: false, o, th, c, s, y0: 0, Z, D: {}, loc, km, portee: 3, leger, sobre };
  // sur la chaussée seulement (à pied ou au volant), même là où la ville dessine son propre sol
  l.chaussee = (X, Zz, haut) => {
    const [x, z] = loc(X, Zz), p = Z.proche(x, z, null, 14); if (!p) { const a = Z.ancienneSol(x, z); return a == null || haut != null && haut < S * a / 1000 - .006 ? null : S * a / 1000; } // l'ancienne route au pied de la falaise
    const r = Z.routes[p.q], lon = (x - r.x[p.i]) * r.tx[p.i] + (z - r.z[p.i]) * r.tz[p.i]; if (p.i === 0 && lon < -.6 || p.i === r.n - 1 && lon > .6) return null; // au-delà de son bout, la route relevée n'existe plus : elle portait encore 14 m plus loin et trouait le giratoire de l'entrée (30 déc. 2026)
    const off = (x - r.x[p.i]) * -r.tz[p.i] + (z - r.z[p.i]) * r.tx[p.i], b = Z.bords(r, p.i); if (off < b[0] - .4 || off > b[1] + .4) return null;
    const y = S * Z.chaussee(p.q, p.i, off)[1] / 1000; return haut != null && haut < y - .006 ? null : y;
  };
  /* la falaise de l'entrée de Saint-Denis (28 déc. 2026) : la ville y garde ses rues et ses maisons, la paroi vient du relevé, bien plus fin que le sol de la ville (6 m).
     entree.json (outils/kwfx-littoral/entree.py) dit où ; ?entree=0 rend l'ancienne falaise */
  const EN = new URLSearchParams(location.search).get('entree') === '0' || leger ? null : await (await fetch(B + 'entree.json')).json().catch(() => null), G = EN && EN.d.map(t => Uint8Array.from(t, c => +c));
  // mètres à l'intérieur du domaine (0 dehors, 18 au plus)
  l.dedans = (x, z) => { if (!G) return 0; const u = (x - EN.x) / EN.pas, v = (z - EN.z) / EN.pas, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= EN.l - 1 || j >= EN.h - 1) return 0; const a = u - i, b = v - j, d = (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - b) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * b; return d < .5 ? 0 : d * 2; };
  const dansCadre = (C, k) => k[0] > C.X0 && k[0] < C.X1 && k[2] > C.Z0 && k[2] < C.Z1, versCadre = (C, k) => Math.hypot(Math.max(C.X0 - k[0], 0, k[0] - C.X1), Math.max(C.Z0 - k[2], 0, k[2] - C.Z1)) * 1000 / S;
  // ce que le relevé dessine : tout hors de la ville, la paroi seule dans la ville
  l.domaine = C => (x, z) => { const d = l.dedans(x, z), k = km(x, 0, z); return dansCadre(C, k) ? d : Math.max(d, versCadre(C, k) + 3); };
  // au bord de ce domaine, la hauteur du relevé rejoint celle de la ville sur 12 m : ni marche ni jour (une fois, avant de fabriquer le relief)
  l.raccorder = (C, solNu) => { if (!G || l.raccordee) return; l.raccordee = true; const f = l.domaine(C), N = Math.round(J.tuile / J.pas) + 1; J.dalles.forEach((d, n) => {
    let touche = false; for (const [a, b] of [[0, 0], [200, 0], [0, 200], [200, 200], [100, 100]]) { const k = km(d.x + a, 0, d.z + b); if (dansCadre(C, k) || versCadre(C, k) < 20) touche = true; } if (!touche) return;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = d.x + i * J.pas, z = d.z + j * J.pas, m = f(x, z); if (m >= 12) continue; const k = km(x, 0, z), o_ = n * N * N + j * N + i, h = solNu(k[0], k[2]) * 1000 / S; if (h < .5) continue; const t = m / 12, w = t * t * (3 - 2 * t); Z.relief[o_] = Math.round((h + (m ? .14 : -.3) + (Z.relief[o_] / 20 - h) * w) * 20); } }); };
  // à pied sur la paroi : le relevé, dès qu'il est dessiné
  l.paroi = (X, Zz) => { if (!G || !l.pret) return null; const [x, z] = loc(X, Zz); if (!l.dedans(x, z)) return null; const t = Z.terrain(x, z); return t == null ? null : S * t / 1000; };
  l.actif = { value: 0 };
  if (!leger) l.choca = await chocaVert().catch(e => { console.warn('choca', e); return null; });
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
  l.proche = (cam, marge = 0) => { const [x, z] = loc(cam.x, cam.z), plus = marge || (l.vu ? 150 : 0); return cam.y * 1000 / S < 2500 + plus && !!Z.proche(x, z, null, 1800 + plus); }; // on la quitte un peu plus loin qu'on ne la trouve : rien ne clignote à la limite
  // l'entrée de la route, côté Saint-Denis : la chaussée 1 va vers La Possession
  l.depart = () => { const a = Z.point(1, 260, 2), b = Z.point(1, 290, 2); return [[a.x, a.y, a.z], [b.x, b.y, b.z]]; };
  l.textures = async () => {
    const m = defiltrer(await donnees(B + 'modeles.png'));
    const gl = (await new GLTFLoader().parseAsync(m.buffer.slice(m.byteOffset, m.byteOffset + m.byteLength), '')).scene;
    const planches = await Promise.all(Array.from({ length: J.planches }, (_, k) => new T.TextureLoader().loadAsync(B + 'ortho' + String(k).padStart(2, '0') + '.webp')));
    const [falaise, roche, rameaux] = await Promise.all([B + 'falaise.webp', B + 'roche.webp', './routes/modeles/rameaux.webp'].map(u => new T.TextureLoader().loadAsync(u))); rameaux.colorSpace = T.SRGBColorSpace;
    if (sobre) { for (const t of [...planches, falaise]) { t.flipY = false; await reduire(t, t === falaise ? .5 : .43); } } // huit photos du sol : 45 Mo au lieu de 245 ; la falaise garde 2048
    planches.forEach(t => { t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; });
    return { gl, planches, falaise, roche, rameaux };
  };
  // là où la ville du jeu passe sous la route, son sol et ses rues s'effacent sous la chaussée (même procédé que les relevés de ville)
  l.masque = dansVille => {
    const P = []; Z.routes.forEach((r, q) => { for (let i = 0; i < r.n; i++) { const k = km(r.x[i], 0, r.z[i]); if (dansVille(k[0], k[2])) P.push([q, i]); } });
    if (!P.length) return null;
    const F = []; if (G) for (let j = 0; j < EN.h; j++) for (let i = 0; i < EN.l; i++) if (G[j][i]) { const x = EN.x + i * EN.pas, z = EN.z + j * EN.pas, k = km(x, 0, z); if (dansVille(k[0], k[2])) F.push([x, z]); }
    const xs = P.map(([q, i]) => Z.routes[q].x[i]).concat(F.map(p => p[0])), zs = P.map(([q, i]) => Z.routes[q].z[i]).concat(F.map(p => p[1])), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const D = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 40, N = leger || sobre ? 1024 : 2048, pas = 2 * D / N, data = new Uint16Array(N * N * 2), dehors = T.DataUtils.toHalfFloat(2), bas = T.DataUtils.toHalfFloat(-1000), dedans = T.DataUtils.toHalfFloat(-2);
    for (let k = 0; k < N * N; k++) { data[k * 2] = dehors; data[k * 2 + 1] = bas; }
    for (const [q, i] of P) { const r = Z.routes[q], b = Z.bords(r, i), h = T.DataUtils.toHalfFloat(r.y[i]);
      for (let a = -1.4; a <= 1.4; a += pas * .5) for (let o_ = b[0] - .4; o_ <= b[1] + .4; o_ += pas * .5) {
        const x = r.x[i] + r.tx[i] * a - r.tz[i] * o_ - cx, z = r.z[i] + r.tz[i] * a + r.tx[i] * o_ - cz, u = Math.floor((x + D) / pas), v = Math.floor((z + D) / pas);
        if (u >= 0 && u < N && v >= 0 && v < N) { const k = v * N + u; data[k * 2] = dedans; data[k * 2 + 1] = h; } } }
    // entre les deux sens, là où le relevé pose son terre-plein de béton, le sol caillouteux de la ville s'efface aussi
    const mettre = (x, z, h) => { const u = Math.floor((x - cx + D) / pas), v = Math.floor((z - cz + D) / pas); if (u < 0 || v < 0 || u >= N || v >= N) return; const k = v * N + u; if (data[k * 2] !== dedans) { data[k * 2] = dedans; data[k * 2 + 1] = h; } };
    for (const [q, i] of P) { if (q) continue; const v = Z.terrePlein(i); if (!v) continue; const [a, b] = v, h = T.DataUtils.toHalfFloat(Math.min(a[1], b[1])), n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / pas * 2) + 1, r = Z.routes[0]; for (let e = -1.4; e <= 1.4; e += pas * .5) for (let t = 0; t <= n; t++) mettre(a[0] + (b[0] - a[0]) * t / n + r.tx[i] * e, a[2] + (b[2] - a[2]) * t / n + r.tz[i] * e, h); }
    // la paroi : à toute hauteur (1000), seulement quand le relevé est dessiné (l.actif)
    const paroi = T.DataUtils.toHalfFloat(1000), cadre = EN && [EN.x, EN.z, EN.x + EN.l * EN.pas, EN.z + EN.h * EN.pas].map((v, k) => Math.max(0, Math.min(N, Math.round((v - (k % 2 ? cz : cx) + D) / pas))));
    if (F.length) for (let v = cadre[1]; v < cadre[3]; v++) for (let u = cadre[0]; u < cadre[2]; u++) { const x = cx - D + (u + .5) * pas, z = cz - D + (v + .5) * pas; if (l.dedans(x, z) > 4.4) { const k = v * N + u; data[k * 2] = dedans; data[k * 2 + 1] = paroi; } }
    const tex = new T.DataTexture(data, N, N, T.RGFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true; // memoire.js rend la copie après l'envoi
    const k = km(cx, 0, cz); return { o: [k[0], k[2]], c, s, y0: 0, raccord: { tex, D, actif: l.actif } };
  };
  // les boîtes où la carte de l'île ne garde ni ses rubans de route ni ses ponts
  l.trous = J.dalles.filter(d => !leger || Z.proche(d.x + 100, d.z + 100, null, 175)).map(d => { const k = km(d.x + 100, 0, d.z + 100); return [k[0], k[2], .105]; });
  return l;
}
