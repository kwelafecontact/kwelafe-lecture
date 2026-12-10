// Coulée de lave : 150 niveaux, chaque niveau a une solution, savoirs et chapitres cohérents, letchi précieux toutes les 3 à 5 minutes.
import test from "node:test";
import assert from "node:assert/strict";
import def, { TAILLES, generer, pageAOuvrir, savoirDuChapitre, delaiLetchi } from "../lib/jeux/jeux/coulee-de-lave";

const OUV: Record<string, number[]> = { I: [0, 2], L: [0, 1], T: [0, 1, 2], V: [] };
const ouvert = (t: string, r: number, d: number) => OUV[t].some((o) => (o + r) % 4 === d);

/** La lave arrive-t-elle à la mer avec ces rotations ? (même règle que le jeu) */
function relie(g: ReturnType<typeof generer>, rot: (k: number) => number) {
  const { w, h } = g, vu = new Set<number>();
  if (!ouvert(g.cases[g.sx].t, rot(g.sx), 0)) return false;
  const file = [g.sx]; vu.add(g.sx);
  for (let i = 0; i < file.length; i++) {
    const k = file[i], x = k % w, y = Math.floor(k / w);
    for (let d = 0; d < 4; d++) {
      if (!ouvert(g.cases[k].t, rot(k), d)) continue;
      const nx = x + (d === 1 ? 1 : d === 3 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 0 ? -1 : 0);
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (!vu.has(n) && ouvert(g.cases[n].t, rot(n), (d + 2) % 4)) { vu.add(n); file.push(n); }
    }
  }
  const fin = (h - 1) * w + g.ex;
  return vu.has(fin) && ouvert(g.cases[fin].t, rot(fin), 2);
}

test("150 niveaux, des plateaux qui grandissent sans dépasser 9 x 10", () => {
  assert.equal(TAILLES.length, 150);
  assert.equal(def.niveaux, 150);
  for (let i = 1; i < TAILLES.length; i++) assert.ok(TAILLES[i][0] * TAILLES[i][1] >= TAILLES[i - 1][0] * TAILLES[i - 1][1], `niveau ${i + 1} plus petit que le précédent`);
  for (const [w, h] of TAILLES) { assert.ok(w <= 9 && h <= 10); }
});

test("chaque niveau a une solution, et n'est jamais résolu au départ", () => {
  for (let n = 1; n <= 150; n++) {
    const [w, h] = TAILLES[n - 1];
    const g = generer(w, h, 1000 + n, 0.06 + 0.002 * n);
    assert.ok(relie(g, (k) => (g.cible[k] >= 0 ? g.cible[k] : g.cases[k].r)), `niveau ${n} sans solution`);
    assert.ok(g.par > 0, `niveau ${n} déjà résolu (par = 0)`);
    assert.ok(!g.cases.some((c, k) => c.t === "V" && g.cible[k] >= 0), `niveau ${n} : une kaz sur le chemin`);
  }
});

test("savoirs : un par chapitre, tous valides, album complet possible", () => {
  const vus = new Set<number>();
  for (let n = 1; n <= 150; n++) { const i = savoirDuChapitre(n); assert.ok(Number.isInteger(i) && i >= 0, `niveau ${n}`); vus.add(i); }
  assert.ok(vus.size >= 12, `peu de savoirs montrés (${vus.size})`);
  const album: number[] = [];
  for (let n = 1; n <= 150; n++) { const p = pageAOuvrir(n, album); if (p >= 0) { assert.ok(!album.includes(p)); album.push(p); } }
  assert.equal(album.length, 18, "l'album doit pouvoir se remplir en entier (18 pages)");
  assert.equal(pageAOuvrir(150, album), -1);
});

test("letchi précieux : prochain entre 3 et 5 minutes de jeu", () => {
  const { prochainLt } = delaiLetchi();
  assert.ok(prochainLt >= 180 && prochainLt <= 300, `délai ${prochainLt}`);
});
