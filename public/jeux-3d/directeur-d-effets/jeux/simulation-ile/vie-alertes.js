/* Le cyclone et l'éruption, vus de haut : calcul pur, se teste sous Node, sans image.
 * Cyclone : les animaux de terre et de l'air rentrent chacun à son moment, attendent, puis ressortent. Ceux de la mer restent dans la mer.
 * Éruption : des témoins, choisis parmi les animaux qui vivent dans les cases voisines de la coulée calculée, s'écartent quand la lave approche ; aucun n'est montré pris par la lave.
 * Sources : des animaux se cachent, d'autres subissent sur place, d'autres partent (Koen et al. 2026, revue mondiale) ; à La Palma en 2021, des lézards sont morts dans leurs abris devant la lave, des chauves-souris restaient actives (Scientific Reports, 2022).
 * Repères : toutes les durées, les distances, le moment de chacun. Aucune observation de ces espèces pendant un cyclone ou une éruption à La Réunion n'a été trouvée. */
export const CYCLONE = { approche: 9, sur: 11, depart: 14 };          // secondes à l'écran
export const ERUPTION = { avant: 4, coule: 24, apres: 9, h0: 9, h1: 72 };          // secondes à l'écran ; h0, h1 : heures de la Simulation
const borne = x => x < 0 ? 0 : x > 1 ? 1 : x, doux = x => { x = borne(x); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
/* u : secondes depuis le début. k : l'ordre de s'abriter (0 ou 1) ; ciel : la force du mauvais temps, de 0 à 1 */
export function cyclone(u) {
  const a = CYCLONE.approche, b = a + CYCLONE.sur, c = b + CYCLONE.depart;
  if (u < a) return { phase: 'approche', k: 1, ciel: .7 * doux(u / a) };
  if (u < b) return { phase: 'sur', k: 1, ciel: .7 + .3 * doux((u - a) / 3) };
  return { phase: u < c ? 'depart' : 'fini', k: 0, ciel: 1 - doux((u - b) / (CYCLONE.depart * .6)) };
}
/* le niveau commun monte ou descend doucement : environ 4 s pour rentrer, 7 s pour ressortir */
export function suivre(k, but, dt) { return but > k ? Math.min(but, k + dt / 4) : Math.max(but, k - dt / 7); }
/* chacun à son moment : u de 0 à 1, propre à la bête */
export function abri(k, u) { return doux((k - (u || 0) * .45) / .55); }
export function recitCyclone(phase) {
  return { approche: 'Le cyclone approche : oiseaux et bêtes cherchent un abri, chacun à son moment.', sur: 'Le cyclone est là. Ils attendent, cachés. Ceux de la mer restent dans la mer.', depart: 'Le cyclone s\'éloigne : chacun ressort, à son rythme.', fini: 'Le calme est revenu.' }[phase];
}
/* u : secondes depuis le début. T : l'heure de la Simulation à montrer (la lave part à l'heure 9) */
export function eruption(u) {
  const E = ERUPTION; if (u < E.avant) return { phase: 'avant', T: E.h0 - 2 + 2 * borne(u / E.avant) };
  if (u < E.avant + E.coule) { const p = (u - E.avant) / E.coule; return { phase: 'coule', T: E.h0 + (E.h1 - E.h0) * p * p }; }          // vite au début, puis on laisse voir la fin
  return { phase: u < E.avant + E.coule + E.apres ? 'apres' : 'fini', T: E.h1 };
}
export function recitEruption(phase) {
  return { avant: 'Le volcan tremble et gonfle.', coule: 'La lave avance : les oiseaux s\'envolent, les bêtes s\'écartent.', apres: 'La coulée s\'arrête. La vie reviendra par les bords, avec le temps.', fini: 'La coulée s\'arrête. La vie reviendra par les bords, avec le temps.' }[phase];
}
/* comment chacun s'écarte : d, jusqu'où (km) ; s, en combien de secondes ; h, à quelle hauteur il vole (km) */
export const FUITES = { papangue: { d: 1.6, s: 5, h: .5 }, tectec: { d: .9, s: 4, h: .15 }, merle: { d: 1.1, s: 4, h: .2 }, 'oiseau-blanc': { d: 1.1, s: 4, h: .15 }, 'oiseau-vert': { d: 1, s: 4, h: .15 }, vierge: { d: .8, s: 4, h: .12 }, 'paille-en-queue': { d: 1.8, s: 5, h: .45 }, salangane: { d: 1.8, s: 4, h: .35 }, tangue: { d: .6, s: 8, h: 0 }, rat: { d: .6, s: 6, h: 0 }, chat: { d: .9, s: 6, h: 0 }, 'lezard-bourbon': { d: .25, s: 8, h: 0 } };
const proche = (l, x, z) => { let m = 1e9, b = -1; for (let i = 0; i < l.length; i++) { const d = (l[i][0] - x) * (l[i][0] - x) + (l[i][1] - z) * (l[i][1] - z); if (d < m) { m = d; b = i; } } return [Math.sqrt(m), b]; };
export const distance = (l, x, z) => proche(l, x, z)[0];
/* coulee : [[x, z]…] dans l'ordre où la lave arrive. V : vie.js ; haut(x, z) en km, sous 0,002 = la mer */
export function temoins(V, coulee, haut, n = 10) {
  if (!coulee.length) return []; const G = V.G, l = [], pris = {};
  for (let k = 0; k < n * 4 && l.length < n; k++) {
    const f = .08 + .9 * ((k * .618034) % 1), i = Math.floor(f * (coulee.length - 1)), a = coulee[Math.max(0, i - 6)], b = coulee[Math.min(coulee.length - 1, i + 6)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const g = Math.hypot(tx, tz) || 1; tx /= g; tz /= g; const cote = k % 2 ? 1 : -1, e = .12 + .3 * ((k * .414214) % 1), x = coulee[i][0] - tz * cote * e, z = coulee[i][1] + tx * cote * e;
    if (haut(x, z) < .002) continue; const [d] = proche(coulee, x, z); if (d < .08 || l.some(w => Math.hypot(w.x - x, w.z - z) < .22)) continue;
    let c = 0, m = 1e9; for (let j = 0; j < G.length; j++) { const q = Math.hypot(G[j].x - x, G[j].z - z); if (q < m && !G[j].mer) { m = q; c = j; } }
    /* seulement une espèce que le modèle de vie met vraiment ici ; on varie */
    const choix = Object.keys(FUITES).filter(id => V.ids.includes(id) && !V.secret(id) && V.occupe(id, c) > .05).sort((p, q) => (pris[p] || 0) - (pris[q] || 0) || V.occupe(q, c) - V.occupe(p, c)); if (!choix.length) continue;
    const id = choix[0]; pris[id] = (pris[id] || 0) + 1; l.push({ id, x, z, nx: -tz * cote, nz: tx * cote, u: (k * .754878) % 1, f: 0, parti: false });
  }
  return l;
}
/* à chaque image : lave = les points déjà couverts ; fini : la coulée est arrêtée. Rend la place du témoin w */
export function fuir(w, lave, dt, fini) {
  const F = FUITES[w.id]; if (!w.parti && lave.length) { const [d, i] = proche(lave, w.x, w.z); if (d < .45 + .15 * w.u) { w.parti = true; const p = lave[i], g = Math.hypot(w.x - p[0], w.z - p[1]); if (g > .02) { w.nx = (w.x - p[0]) / g; w.nz = (w.z - p[1]) / g; } } }
  if (w.parti) w.f = Math.min(1, w.f + dt / F.s); let k = doux(w.f), x = w.x + w.nx * F.d * k, z = w.z + w.nz * F.d * k;
  /* la coulée s'est élargie jusqu'à lui : il continue */
  let pousse = 0; while (lave.length && pousse < 8) { const [d] = proche(lave, x, z); if (d >= .14) break; x += w.nx * .14; z += w.nz * .14; pousse++; }
  const vol = F.h > 0 && w.parti, rond = vol && fini && w.f >= 1 ? 1 : 0; if (rond) { x += Math.cos(w.tour = (w.tour || w.u * TAU) + dt * .8) * .25; z += Math.sin(w.tour) * .25; }
  return { x, z, h: vol ? F.h * Math.min(1, w.f * 3) * (rond ? .7 : 1) : 0, bouge: w.parti && (w.f < 1 || !!rond), vole: vol, dx: w.nx, dz: w.nz };
}
