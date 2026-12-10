// Tap tap moustik : 150 niveaux qui montent doucement, 15 chapitres avec un fait chacun, le jeu est branché au catalogue.
import test from "node:test";
import assert from "node:assert/strict";
import def, { NIVEAUX, PAR_CHAPITRE, SAVOIRS, reglages, savoirDuNiveau } from "../lib/jeux/jeux/tap-tap-moustik";

test("150 niveaux, deux modes, règles en trois lignes", () => {
  assert.equal(NIVEAUX, 150); assert.equal(def.niveaux, 150);
  assert.equal(def.modes!.trankil.length, 3); assert.equal(def.modes!.probleme.length, 3);
  assert.equal(def.id, "tap-tap-moustik");
});
test("la difficulté grandit sans jamais déborder", () => {
  let prev = reglages(1, false);
  for (let n = 1; n <= 150; n++) {
    const r = reglages(n, false), p = reglages(n, true);
    assert.ok(r.cible >= prev.cible && r.cible <= 46, "cible niveau " + n);
    assert.ok(r.gites >= 3 && r.gites <= 12, "gîtes niveau " + n);
    assert.ok(r.apparition >= 0.55 && r.apparition <= 2.3 && r.eclosion >= 5.5 && r.maxVolants <= 9, "rythme niveau " + n);
    assert.ok(r.leurres >= 0 && r.leurres <= 0.3);
    assert.ok(p.vitesse > r.vitesse && p.apparition <= r.apparition, "le mode problème est plus rapide, niveau " + n);
    prev = r;
  }
  assert.equal(reglages(1, false).leurres, 0, "pas d'abeilles au tout début");
  assert.ok(reglages(1, false).pluie > 0, "la pluie remplit les récipients dès le début");
  assert.equal(reglages(150, false).gites, 12, "jusqu'à 12 gîtes");
});
test("15 chapitres, un fait par chapitre, aucun texte vide", () => {
  assert.equal(SAVOIRS.length, NIVEAUX / PAR_CHAPITRE);
  const titres = new Set(SAVOIRS.map((s) => s.titre));
  assert.equal(titres.size, SAVOIRS.length);
  for (const s of SAVOIRS) { assert.ok(s.titre.length > 3 && s.texte.length > 40 && s.texte.length < 260); assert.ok(!s.texte.includes("—"), "pas de tiret long"); }
  assert.equal(savoirDuNiveau(1).titre, SAVOIRS[0].titre);
  assert.equal(savoirDuNiveau(150).titre, SAVOIRS[14].titre);
  assert.equal(reglages(11, false).chapitre, 1);
});
