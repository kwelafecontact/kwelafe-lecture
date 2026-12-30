import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JEUX_DU_PASS, PASS, jeuDuPass } from "../lib/studio-prix";
import { cheminSur } from "../lib/chemin-sur";

test("une partie gratuite, les grands jeux dans le Pass", () => {
  assert.ok(JEUX_DU_PASS.length >= 15);
  for (const id of ["2048-pei", "let-melanze", "mariaz-la-vanille-v2", "3d:mariaz-la-vanille-v2", "quiz", "coulee-de-lave"]) assert.equal(jeuDuPass(id), false, id);
  for (const id of ["koup-koup", "3d:kar-pei"]) assert.equal(jeuDuPass(id), true, id);
  assert.match(PASS.variante, /^\d+$/);
});
test("le verrou du worker connaît les jeux du Pass", () => {
  assert.deepEqual(JSON.parse(readFileSync("chantier.json", "utf8")).pass, [...JEUX_DU_PASS].sort());
});
test("après la connexion, on ne part jamais vers un autre site", () => {
  assert.equal(cheminSur("/studio/pass"), "/studio/pass");
  for (const x of ["//mal.com", "https://mal.com", "/a/../b", "/\\mal.com", null, undefined]) assert.equal(cheminSur(x), "");
});
