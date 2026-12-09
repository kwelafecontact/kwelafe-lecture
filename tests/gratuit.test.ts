import { test } from "node:test";
import assert from "node:assert/strict";
import { quizDuJour, activiteSemaine, coloriageSemaine, ficheSemaine, ACTIVITES } from "../lib/gratuit";

const JOUR = Date.UTC(2026, 11, 8, 8);

test("le quiz du jour donne 5 questions complètes", () => {
  const q = quizDuJour(JOUR);
  assert.equal(q.length, 5);
  for (const x of q) {
    assert.ok(x.q && x.choix.length >= 2 && x.ok >= 0 && x.ok < x.choix.length, x.q);
  }
});

test("le quiz du jour est le même toute la journée et change le lendemain", () => {
  const a = JSON.stringify(quizDuJour(JOUR));
  assert.equal(a, JSON.stringify(quizDuJour(JOUR + 3600_000)));
  assert.notEqual(a, JSON.stringify(quizDuJour(JOUR + 86_400_000)));
});

test("chaque semaine propose une activité, un coloriage et une fiche", () => {
  assert.ok(activiteSemaine(JOUR).titre);
  assert.ok(coloriageSemaine(JOUR));
  assert.ok(ficheSemaine(JOUR));
  assert.ok(ACTIVITES.every((a) => a.titre && a.texte));
});
