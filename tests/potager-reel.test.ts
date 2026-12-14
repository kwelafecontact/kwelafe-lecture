import { test } from "node:test";
import assert from "node:assert/strict";
import { REEL, facteurSaison, facteurRotation, ajouterHist, saisonDuMois, secheresse, jourReel, MOIS } from "../lib/jeux/commun/potager-reel";
import { QUESTIONS_JARDIN } from "../lib/jeux/commun/potager-questions";

const IDS = ["carotte", "tomate", "brede", "chou", "piment", "chouchou", "patate", "ananas", "songe", "fraise"];

test("saisons : chaude de novembre à avril, fraîche de mai à octobre", () => {
  assert.equal(saisonDuMois(10), "chaude"); assert.equal(saisonDuMois(3), "chaude");
  assert.equal(saisonDuMois(4), "fraiche"); assert.equal(saisonDuMois(9), "fraiche");
  assert.equal(MOIS.length, 12);
});
test("hors saison : 60 %, dans sa saison ou sans saison : 100 %", () => {
  assert.equal(facteurSaison("tomate", 6), 1); assert.equal(facteurSaison("tomate", 0), 0.6);
  assert.equal(facteurSaison("ananas", 0), 1); assert.equal(facteurSaison("chouchou", 0), 1); assert.equal(facteurSaison("chouchou", 6), 1);
});
test("rotation : même légume fatigue, même famille un peu, autre famille repose", () => {
  const i = (n: string) => IDS.indexOf(n);
  assert.equal(facteurRotation([], i("tomate"), IDS).etat, "neuve");
  const a = facteurRotation([i("tomate")], i("tomate"), IDS), b = facteurRotation([i("tomate")], i("piment"), IDS), c = facteurRotation([i("tomate")], i("carotte"), IDS);
  assert.ok(a.f < b.f && b.f < c.f && c.f > 1);
  assert.equal(a.etat, "fatigue"); assert.equal(b.etat, "famille"); assert.equal(c.etat, "repos");
  assert.ok(facteurRotation([i("tomate"), i("carotte"), i("tomate"), i("chou"), i("tomate")].slice(-4), i("tomate"), IDS).f < facteurRotation([i("carotte")], i("tomate"), IDS).f);
});
test("l'historique garde 4 cycles", () => { assert.deepEqual(ajouterHist([1, 2, 3, 4], 5), [2, 3, 4, 5]); });
test("chaque culture a une fiche complète et son niveau de preuve", () => {
  for (const id of IDS) { const r = REEL[id]; assert.ok(r && r.famille && r.fait && r.jours > 0 && ["source", "repère"].includes(r.joursNiv)); }
  assert.equal(jourReel("tomate", 0.5), 95);
});
test("sécheresse : seulement mai à octobre, un niveau sur trois dès le 8", () => {
  assert.equal(secheresse(9, 6), true); assert.equal(secheresse(9, 0), false); assert.equal(secheresse(8, 6), false); assert.equal(secheresse(6, 6), false);
});
test("banque de questions : 44, trois choix, bonne réponse valide, source et niveau de preuve", () => {
  assert.equal(QUESTIONS_JARDIN.length, 44);
  for (const q of QUESTIONS_JARDIN) { assert.equal(q.c.length, 3); assert.ok(q.b >= 0 && q.b < 3 && q.s && q.e && ["source", "repère"].includes(q.niv)); }
});
