import test from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, THEMES, tirerQuestion, marquerVue, nbVues } from "../lib/jeux/commun/apiculture-questions";
import { PLANCHES } from "../lib/jeux/commun/apiculture-schemas";
import { FAITS_API, nouvelEtat, jourSuivant, compterVarroas, traiterVarroa, declarerColeoptere, installerEssaim, importer, exporter } from "../lib/jeux/commun/apiculture-sim";

test("au moins 150 questions, chacune avec 3 réponses différentes et une explication", () => {
  assert.ok(QUESTIONS.length >= 150);
  for (const q of QUESTIONS) {
    assert.equal(new Set([q.bonne, ...q.fausses]).size, 3, q.q);
    assert.ok(q.expl.length > 10 && q.q.endsWith("?"), q.q);
    assert.ok((THEMES as readonly string[]).includes(q.theme));
    assert.ok(!q.q.includes("—") && !q.expl.includes("—"), "pas de tiret long : " + q.q);
  }
  assert.equal(new Set(QUESTIONS.map((q) => q.q)).size, QUESTIONS.length, "pas de doublon");
});
test("le tirage privilégie les questions jamais réussies et marque les vues", () => {
  let vu: number[] = [];
  for (const q of QUESTIONS.slice(0, QUESTIONS.length - 1)) vu = marquerVue(vu, q.id);
  assert.equal(nbVues(vu), QUESTIONS.length - 1);
  assert.equal(tirerQuestion(vu, () => 0.3, -1).id, QUESTIONS.length - 1);
});
test("chaque planche renvoie des faits qui existent dans le carnet", () => {
  assert.ok(PLANCHES.length >= 10);
  for (const p of PLANCHES) for (const f of p.faits) assert.ok(FAITS_API[f], `${p.id} : fait « ${f} » manquant`);
});
test("le varroa progresse, se compte et se traite sans hausse en place", () => {
  const E = nouvelEtat(); const c = E.colonies[0]; installerEssaim(c, 1, 0.9); c.cagette = null;
  const a0 = c.acar; for (let i = 0; i < 90; i++) jourSuivant(E, () => 0.5);
  assert.ok(c.acar > a0, "le varroa augmente sans traitement");
  const v = compterVarroas(c, E, () => 0.5); assert.ok(Math.abs(v - c.acar) < c.acar * 0.2 + 0.1);
  c.hausses.push({ kg: 1, mat: 0.5, src: { foret: 1, baies: 0, letchi: 0, tan: 0 } });
  assert.equal(traiterVarroa(c, E).ok, false, "refusé avec une hausse");
  installerEssaim(c, 1, 0.9); c.cagette = null; c.acar = 8; c.hausses = []; E.argent = 50; const avant = c.acar, ok = traiterVarroa(c, E);
  assert.equal(ok.ok, true); for (let i = 0; i < 14; i++) jourSuivant(E, () => 0.5); assert.ok(c.acar < avant);
});
test("le petit coléoptère se déclare, et un ancien état se recharge", () => {
  const E = nouvelEtat(); const c = E.colonies[0]; installerEssaim(c, 1, 0.9); c.coleo = 1.2;
  assert.equal(declarerColeoptere(c, E), true); assert.equal(c.coleo, 0); assert.equal(declarerColeoptere(c, E), false);
  const vieux = JSON.parse(exporter(E)); delete vieux.colonies[0].acar; delete vieux.colonies[0].coleo;
  const r = importer(JSON.stringify(vieux)); assert.ok(r && typeof r.colonies[0].acar === "number" && r.colonies[0].coleo === 0);
});
