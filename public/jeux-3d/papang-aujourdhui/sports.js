// Les équipements sportifs dans Papang : le relevé et les modèles du labo (jeux/sports-labo), à leur vraie place, dans Saint-Denis et sur toute l'île.
// On marche sur les terrains, on monte dans les tribunes, on entre dans les gymnases et on descend dans les skateparks. ?sports=0 les retire. Copiés par outils/papang-aujourdhui/ranger_sports.cjs.
import { donnees } from './lib/octets.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defiltrer } from './lib/defiltrer.js';
const B = './sports/', H = Math.hypot;
export async function chargerSports(cad) {
  const K = window.KwFX_SPORTS; if (!K || new URLSearchParams(location.search).get('sports') === '0') return null;
  const [J, LI, GR] = await Promise.all([donnees(B + 'terrains.png').then(b => JSON.parse(new TextDecoder().decode(b))), fetch(B + 'lieux.json').then(r => r.json()), donnees(B + 'relief.png')]);
  { const n = GR.length >> 1, o = new Int16Array(n); let p = 0; for (let i = 0; i < n; i++) { const z = GR[i] | GR[n + i] << 8; o[i] = p = p + (z >>> 1 ^ -(z & 1)) << 16 >> 16; } J.relief = o; } const L = K.lire(J, { echelle: .001 });
  const ville = (x, z) => x > cad.X0 && x < cad.X1 && z > cad.Z0 && z < cad.Z1; let E = null; const l = { K, J, L, pret: false };
  l.suivre = e => { E = e; };
  // ---- ce que la ville laisse à sa place ; le relief passe sous les terrains et les tribunes
  l.vide = (x, z) => L.vide(x, z, .9);
  l.batiment = (x, z) => !!L.tribune(x, z) || !!L.gymnase(x, z);
  l.salles = L.Y.filter(q => ville(q.x, q.z)).map(q => Array.from({ length: 25 }, (_, i) => q.monde(q.hx * (i % 5 - 2) * .4, q.hy * ((i / 5 | 0) - 2) * .4)));
  l.zones = [...L.T, ...L.S, ...L.Y].filter(q => ville(q.x, q.z)).map(q => [q.x, q.z, q.ray + .009]);
  // la même chose pour une autre ville entière (cites.js) : ce qu'elle laisse aux terrains et aux salles
  l.pour = c => { const la = q => q.x > c.X0 && q.x < c.X1 && q.z > c.Z0 && q.z < c.Z1; return { ...l, zones: [...L.T, ...L.S, ...L.Y].filter(la).map(q => [q.x, q.z, q.ray + .009]), salles: L.Y.filter(la).map(q => Array.from({ length: 25 }, (_, i) => q.monde(q.hx * (i % 5 - 2) * .4, q.hy * ((i / 5 | 0) - 2) * .4))) }; };
  l.creux = (x, z) => { let m = null; for (const q of L.pres(x, z)) { const [u, v] = q.loc(x, z); if (Math.abs(u) > q.r + 9 || Math.abs(v) > q.r + 9) continue; let y = null;
      if (q.sort === 't') { if (K.dedans(q.e.p, u, v)) y = q.rel ? q.fond(u, v, 7) - .25 : q.plan(u, v) - .16; else { const b = K.bord(q.e.p, u, v); if (b < 6.6) y = q.rel ? q.fond(u, v, 5) - .1 : q.plan(u, v) - .07; } } else if (q.sort === 'g') { const w = q.mur(u, v); if (w.d < 9) y = q.e.h - (w.d < 0 ? .22 : .07); } else { const g = L.gradin(q, u, v); if (g && g.v > 1 && g.v < g.v1 - .5) y = q.e.h - .2; }
      if (y != null) m = m == null ? y : Math.min(m, y); } return m == null ? null : m / 1000; };
  l.sol = (x, z, haut) => L.sol(x, z, haut);
  l.bute = (x, z, oeil) => !!E && L.bute(x, z, E.y, oeil);
  // hauteur du toit d'une tribune (vol), ou -1
  l.toit = (x, z) => { for (const q of L.pres(x, z)) if (q.sort === 'g') { const [u, v] = q.loc(x, z); if (q.mur(u, v).d < .5) return (q.e.h + q.d + q.zr(u, v)) / 1000; const a = q.annexe(u, v, .2); if (a) return (q.e.h + q.d + a.h[0] + a.h[1] * u + a.h[2] * v) / 1000; } else if (q.sort === 's') { const [u, v] = q.loc(x, z), g = L.gradin(q, u, v); if (!g || g.v < 0 || g.v > g.dep + .5) continue; const r = q.e.r && q.e.r[g.i]; return (q.e.h + q.d + (r ? Math.max(...r.map(p => p[1])) : g.h || 0)) / 1000; } return -1; };
  // dans une tribune, la caméra se rapproche un peu et passe au-dessus des gradins, sous le toit
  l.voir = (c, e, hv) => { const g = L.gymnase(e.x, e.z, true), gl = g && g.loc(e.x, e.z);
    // dans une salle : la caméra reste entre les murs, sous la charpente et au-dessus des gradins
    if (g && g.mur(...gl).d < -.35) { const [u, v] = g.loc(c.x, c.z), mu = g.hx - .8, mv = g.hy - .8, k = Math.max(-mu, Math.min(mu, u)), w = Math.max(-mv, Math.min(mv, v)), [X, Z] = g.monde(k, w), y0 = g.e.h + g.d; c.x = X; c.z = Z; c.y = Math.max(e.y + .0009, Math.min(c.y, (y0 + g.zr(k, w) - 1.3) / 1000)); const b = g.banc(k, w); if (b) c.y = Math.max(c.y, (y0 + b + .5) / 1000); return; }
    // dehors, elle ne recule pas dans un mur
    const mur = f => { const x = e.x + (c.x - e.x) * f, z = e.z + (c.z - e.z) * f, y = (e.y + hv + (c.y - e.y - hv) * f) * 1000; for (const q of L.pres(x, z)) if (q.sort === 'g') { const [u, v] = q.loc(x, z), a = q.annexe(u, v, .2), h = y - q.e.h - q.d; if (q.mur(u, v).d < .3 && h < q.zr(u, v) + .5 || a && h < a.h[0] + a.h[1] * u + a.h[2] * v + .4) return true; } return false; };
    if (!g) for (let i = 1; i <= 10; i++) if (mur(i / 10)) { const f = Math.max(.22, (i - 1.4) / 10); c.x = e.x + (c.x - e.x) * f; c.z = e.z + (c.z - e.z) * f; c.y = e.y + hv + (c.y - e.y - hv) * f + (1 - f) * .0004; break; }
    const q = L.tribune(e.x, e.z); if (!q) { const s = L.sol(c.x, c.z, 9); if (s > c.y - .0005) c.y = s + .0005; return; } const k = q.e.r ? .62 : .8; c.x = e.x + (c.x - e.x) * k; c.z = e.z + (c.z - e.z) * k; c.y = e.y + hv + (c.y - e.y - hv) * k; const s = L.sol(c.x, c.z, 9); if (s > 0) c.y = Math.max(c.y, s + .00125); };
  // ce qui arrête un véhicule dans un rectangle (km) : poteaux [x, z, rayon m, haut] et pans [ax, az, bx, bz, demi-épaisseur m, haut]
  l.fixes = (x0, z0, x1, z1) => { const R = [], P = [], dans = (x, z) => x > x0 - .001 && x < x1 + .001 && z > z0 - .001 && z < z1 + .001, vu = new Set(); const pan = (q, a, b, e, h) => { const A = q.monde(...a), C = q.monde(...b); if (Math.max(A[0], C[0]) > x0 && Math.min(A[0], C[0]) < x1 && Math.max(A[1], C[1]) > z0 && Math.min(A[1], C[1]) < z1) P.push([...A, ...C, e, h]); };
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) for (const q of L.pres(x, z)) { if (vu.has(q)) continue; vu.add(q);
      if (q.sort === 'g') { const y = q.e.h + q.d, o = [[-q.hx, -q.hy], [q.hx, -q.hy], [q.hx, q.hy], [-q.hx, q.hy]]; for (let i = 0; i < 4; i++) { if (!q.e.ouv[i]) { pan(q, o[i], o[(i + 1) % 4], .15, y + 6); continue; } const [n, d] = q.pot[i], c = q.cot[i]; for (let j = 0; j <= n; j++) { const s = -c[5] + j * d, k = q.monde(c[0] * c[4] + c[2] * s, c[1] * c[4] + c[3] * s); if (dans(...k)) R.push([...k, .25, y + 6]); } } for (const a of q.e.ann) a.p.forEach((p, i) => pan(q, p, a.p[(i + 1) % a.p.length], .1, y + 3)); continue; }
      const y = q.sort === 't' ? q.e.h[0] + q.d : q.e.h + q.d;
      if (q.sort === 't') { const po = (u, v, r, h) => { const k = q.monde(u, v); if (dans(...k)) R.push([...k, r, q.plan(u, v) + q.d + h]); }; q.mats.forEach(m => po(m.x, m.y, m.r, m.h)); q.paniers.forEach(p => po(p.x - Math.cos(p.a) * 1.25, p.y - Math.sin(p.a) * 1.25, .16, 3)); q.clot.forEach(c => pan(q, [c[0], c[1]], [c[2], c[3]], .06, y + c[4] + (c.pied ? Math.max(...c.pied) : 0))); q.cages.forEach(c => pan(q, [c.x - Math.sin(c.a) * c.demi, c.y + Math.cos(c.a) * c.demi], [c.x + Math.sin(c.a) * c.demi, c.y - Math.cos(c.a) * c.demi], .12, y + 1.6)); q.e.t.forEach(t => { if (t[0] === 'tennis') pan(q, [t[1] - Math.sin(t[3]) * 6.4, t[2] + Math.cos(t[3]) * 6.4], [t[1] + Math.sin(t[3]) * 6.4, t[2] - Math.cos(t[3]) * 6.4], .06, y + 1.05); });
        if (q.genre === 'bassin') q.e.p.forEach((p, i) => pan(q, p, q.e.p[(i + 1) % q.e.p.length], .1, y + .8)); }
      else { const S = q.e.s, en = (s, v) => [s[0] + s[2] * v, s[1] + s[3] * v]; for (let i = 0; i < S.length - 1; i++) { pan(q, en(S[i], S[i][6] > .8 ? Math.min(0, S[i][4]) : S[i][4]), en(S[i + 1], S[i + 1][6] > .8 ? Math.min(0, S[i + 1][4]) : S[i + 1][4]), .1, y + S[i][7]); pan(q, en(S[i], S[i][5]), en(S[i + 1], S[i + 1][5]), .1, y + S[i][7]); } for (const s of [S[0], S[S.length - 1]]) pan(q, en(s, 0), en(s, s[5]), .1, y + s[7]); } }
    return [R, P]; };
  // ---- les lieux : une installation du recensement par nom, et quelques stades du reste de l'île
  const G = new Map(); for (const q of L.T) { if (!ville(q.x, q.z) || !q.e.f || !q.e.f.inst) continue; const n = q.e.f.inst; if (!G.has(n)) G.set(n, []); G.get(n).push(q); }
  const beau = n => { let s = n.replace(/\s+/g, ' ').trim().replace('Jean IVOULA', 'Jean-Ivoula').replace('Raoul BEDIER', 'Raoul-Bédier').replace('AQUANOR', 'Aquanor').replace(/^Quai Ouest$/, 'Plateau sportif du quai ouest').replace('du Bois des Nèfles', 'de Bois-de-Nèfles'); return s[0].toUpperCase() + s.slice(1).replace(/^(omplexe) Sportif/, '$1 sportif'); };
  l.lieux = [...G].filter(([n, Q]) => /stade|complexe|tennis|piscine|centre sportif|aquanor|quai ouest|coul|ascac|mail/i.test(n) && !/^(école|ecole|coll|lyc)/i.test(n)).map(([n, Q]) => { const q = Q.reduce((a, b) => b.r > a.r ? b : a); return { nom: beau(n), q, x: q.x, z: q.z, n: Q.length }; });
  for (const o of LI) { const q = L.T.find(q => q.e.i === o.i); if (q && !ville(q.x, q.z)) l.lieux.push({ nom: o.nom + ', ' + o.com, q, x: q.x, z: q.z, loin: 1, n: 1 }); }
  // les salles : toutes celles de la ville, la plus grande de chaque autre commune ; et tous les skateparks
  const salle = q => { if (q.e.us) return q.nom; const n = q.nom, g = /\(gymnase ([^)]+)\)/.exec(n); return g ? 'Gymnase ' + g[1] : /^Coll/.test(n) ? 'Gymnase du c' + n.slice(1) : /^Lyc/.test(n) ? 'Gymnase du l' + n.slice(1) : /^Complexe/.test(n) ? 'Gymnase du c' + n.slice(1) : n; }, prises = new Set(l.lieux.map(o => o.nom)), plus = (nom, q, loin) => { if (prises.has(nom)) nom += ', petite salle'; if (prises.has(nom)) return; prises.add(nom); l.lieux.push({ nom, q, x: q.x, z: q.z, loin, n: 1 }); }, com = {}, avec = (n, c) => !c || c === 'Saint-Denis' || n.includes(c.replace(/^L[ae’'s]+ ?/, '')) ? n : n + ', ' + c;
  const aire = q => q.e.L * q.e.W; for (const q of L.Y.slice().sort((a, b) => aire(b) - aire(a))) if (ville(q.x, q.z)) plus(salle(q), q); else if (q.com && q.com !== 'Saint-Denis' && !com[q.com]) { com[q.com] = 1; plus(avec(salle(q), q.com), q, 1); }
  for (const q of L.T) if (q.genre === 'glisse') plus(avec(q.nom.replace(/ \(.*/, ''), q.com), q, ville(q.x, q.z) ? 0 : 1);
  const DIT = { grand: 'un grand terrain', petit: 'un plateau de jeux', tennis: 'des courts de tennis', bassin: 'un bassin', piste: 'une piste', carriere: 'une carrière équestre', boules: 'un boulodrome', glisse: 'une aire de glisse' };
  l.fait = o => { if (o.q.sort === 'g') { const e = o.q.e; return `Une salle de ${Math.round(Math.max(e.L, e.W))} m sur ${Math.round(Math.min(e.L, e.W))}, où l’on entre. Place, toit et hauteur d’après le laser de l’IGN${e.vu ? ', façade d’après des photos de rue libres' : ' ; la couleur des murs est supposée'}. L’intérieur est supposé, d’après le recensement des équipements sportifs.`; }
    if (o.q.genre === 'glisse') { const e = o.q.e; return `Ici, ${/pump/i.test(e.f.type) ? 'une piste de bosses' : /bicross/i.test(e.f.type) ? 'une piste de bicross' : 'un skatepark'} de ${Math.round(Math.max(e.L, e.W))} m sur ${Math.round(Math.min(e.L, e.W))}. ${e.r && e.r.neuf ? 'Il a été construit après le passage du laser : ses formes sont lues sur la photo aérienne de 2025, ses hauteurs estimées d’après les ombres.' : 'Le relief vient du laser de l’IGN, les couleurs de la photo aérienne.'}`; }
    const e = o.q.e, t = Math.round(Math.max(e.L, e.W)) + ' m sur ' + Math.round(Math.min(e.L, e.W)); return `Ici, ${DIT[e.g]} de ${t}${o.n > 1 ? ', et ' + (o.n - 1) + ' autre' + (o.n > 2 ? 's' : '') + ' terrain' + (o.n > 2 ? 's' : '') + ' à côté' : ''}. Place, lignes, mâts et clôtures d’après la photo aérienne et le laser de l’IGN ; les filets et les portillons sont supposés.`; };
  // une place libre au bord du terrain, tourné vers lui
  l.arrivee = o => { if (o.q.sort === 'g') { const q = o.q; for (const d of [3.2, 2.4, 1.7, -1.5]) for (const p of q.e.pt.slice().sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))) { const k = q.cot[p[0]], [x, z] = q.monde(k[0] * (k[4] + d) + k[2] * p[1], k[1] * (k[4] + d) + k[3] * p[1]), [a, b] = q.monde(0, 0), y = (q.e.h + q.d) / 1000, [mx, mz] = q.monde(k[0] * (k[4] - 1) + k[2] * p[1], k[1] * (k[4] - 1) + k[3] * p[1]); if (L.bute(x, z, y) || d > 0 && l.murs && l.murs(x, z)) continue; return { x, z, y, cap: Math.atan2(mx - x, mz - z) }; } return { x: q.x, z: q.z, y: (q.e.h + q.d) / 1000, cap: 0 }; }
    const q = o.q, y0 = E ? E.y : null; let b = null; for (const f of q.genre === 'bassin' ? [1.25, 1.4, 1.6] : [.72, .6, .5, .4, .2]) { for (const p of q.e.p) { const u = p[0] * f, v = p[1] * f; if (q.genre !== 'bassin' && !K.dedans(q.e.p, u, v)) continue; const [x, z] = q.monde(u, v), y = (q.haut(u, v) + q.d) / 1000; if ([[0, 0], [.0008, 0], [-.0008, 0], [0, .0008], [0, -.0008]].some(([a, c]) => L.bute(x + a, z + c, y))) continue; b = { x, z, y, cap: Math.atan2(q.x - x, q.z - z) }; break; } if (b) break; } return b || { x: q.x, z: q.z, y: (q.e.h[0] + q.d) / 1000, cap: 0 }; };
  // ---- le rendu
  l.monter = async ({ scene, ville: V, qualite, solIle }) => {
    const lire = async n => { const m = defiltrer(await donnees(B + n + '.png')), g = (await new GLTFLoader().parseAsync(m.buffer.slice(m.byteOffset, m.byteOffset + m.byteLength), '')).scene; g.traverse(o => { if (o.isMesh && !o.geometry.attributes.normal) o.geometry.computeVertexNormals(); }); return g; };
    const pieces = await lire('pieces'), tribunes = await lire('tribunes'), gymnases = await lire('gymnases'), glisse = await lire('glisse'), parent = new T.Group(); scene.add(parent);
    // les portillons cherchent l'endroit de plain-pied ; sinon des marches
    const solHote = (x, z) => V.dans(x, z) ? V.sol(x, z) : solIle(x, z), buteHote = (x, z) => V.dans(x, z) && V.interne.BO.bute(x, z); l.murs = buteHote;
    l.R = K.creer({ THREE: T, parent, L, pieces, tribunes, gymnases, glisse, air: V.outils.air, U: V.outils.U, qualite, cartes: z => donnees(B + 'cartes/' + z + '.png'), aniso: qualite ? 8 : 4, clarte: .86, sol0: q => ville(q.x, q.z) ? null : solIle, sol: solHote, bute: buteHote });
    for (const q of L.T) if (ville(q.x, q.z)) L.passages(q, solHote, buteHote); for (const q of L.Y) if (ville(q.x, q.z)) L.seuils(q, solHote); l.pret = true; return l; };
  l.maj = (cam, haut) => { if (l.pret) l.R.maj(cam); };
  l.recaler = () => { if (l.pret) l.R.recaler(); };
  return l;
}
