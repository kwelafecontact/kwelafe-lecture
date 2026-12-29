// Les champs de canne d'une ville (29 décembre 2026) : la canne du labo des plantes, dans les vrais champs de l'IGN (BD TOPO, zones « canne à sucre »).
// Un champ coupé, vu nu sur la photo infrarouge, reste nu (outils/papang-aujourdhui/planter.py, cannes.png, une case de 4 m).
// Relevé : la place des champs. Supposé : la place de chaque touffe et sa hauteur (2 à 3,2 m). On la traverse à pied. ?cannes=0 la retire.
const hasard = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export async function creerCannes({ base, octets, FL, solNu, cadre, petit, tablette, pc }) {
  if (new URLSearchParams(location.search).get('cannes') === '0') return null;
  let M; try { M = await octets(base + 'cannes.png'); } catch (e) { return null; }
  const E = FL.ID.indexOf('canne-a-sucre'); if (E < 0) return null;
  const { X0, Z0, X1, Z1 } = cadre, W = M.l, H = M.h, m = new Uint8Array(W * H); let n = 0; for (let i = 0; i < W * H; i++) if (M.p[i * 4] > 127) { m[i] = 1; n++; }
  M = null; const champ = (x, z) => { const a = (x - X0) / (X1 - X0) * W | 0, b = (z - Z0) / (Z1 - Z0) * H | 0; return a >= 0 && b >= 0 && a < W && b < H && m[b * W + a] === 1; };
  const PRES = petit ? .05 : .075, LOIN = petit ? .15 : tablette ? .24 : pc ? .42 : .32, HAUT = petit ? .16 : .3;
  // deux trames fixes dans le monde : une touffe tous les 1,6 m autour du joueur, des touffes plus larges tous les 4,2 m au-delà
  const COUCHES = [{ p: .0016, r0: 0, r1: PRES, pas: .012, kx: .62 }, { p: .0042, r0: PRES - .012, r1: LOIN, pas: .04, kx: 1.5 }].map(c => ({ ...c, x: 1e9, z: 1e9, mesh: null, g: null }));
  const touffe = (c, i, j) => { const x = (i + (hasard(i, j, 1) - .5) * .55) * c.p, z = (j + (hasard(i, j, 2) - .5) * .45) * c.p; if (!champ(x, z)) return null; const q = hasard(i, j, 3); return { x, z, e: E, ky: .44 + .26 * q, kx: c.kx * (.85 + .3 * q), t: .84 + .26 * hasard(i, j, 4) }; };
  function* faire(c, x, z) { const L = [], n = Math.ceil(c.r1 / c.p), i0 = Math.round(x / c.p), j0 = Math.round(z / c.p);
    for (let j = -n; j <= n; j++) { if ((j & 3) === 0) yield; for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j) * c.p; if (d > c.r1 || d < c.r0) continue; const t = touffe(c, i0 + i, j0 + j); if (t) { t.y = solNu(t.x, t.z); L.push(t); } } }
    yield; return FL.semer(L, x, z); }
  // tout près du joueur, la plante en feuilles : les mêmes touffes, données à flore.js
  FL.plus = (x, z, R, L) => { const c = COUCHES[0], n = Math.ceil(R / c.p), i0 = Math.round(x / c.p), j0 = Math.round(z / c.p); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const t = touffe(c, i0 + i, j0 + j); if (!t) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < R) L.push({ ...t, d }); } };
  const jeter = c => { if (c.mesh) FL.ranger(c.mesh); c.mesh = null; };
  return { champ, cases: n, compte: () => COUCHES.map(c => c.mesh ? c.mesh.geometry.instanceCount : 0),
    maj(x, z, h, budget) { // vrai tant qu'il reste du travail ; budget en ms, rien pour tout faire d'un coup
      if (h > HAUT) { for (const c of COUCHES) { if (c.mesh) c.mesh.visible = false; } return false; }
      const fin = budget ? performance.now() + budget : Infinity; let reste = false;
      for (const c of COUCHES) { if (c.mesh) c.mesh.visible = true; if (!c.g && Math.hypot(x - c.x, z - c.z) > c.pas) { c.x = x; c.z = z; c.g = faire(c, x, z); }
        while (c.g) { const r = c.g.next(); if (r.done) { jeter(c); c.mesh = r.value; c.g = null; break; } if (performance.now() > fin) { reste = true; break; } } }
      return reste; } };
}
