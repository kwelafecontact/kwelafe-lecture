// Bisik rush se figeait à la vague 3 (28 décembre 2026) : la boucle appelait riv.ambiance(), fonction de l'ancienne eau.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("public/jeux-3d/bichik-rush-v2/index.html", "utf8");
const scene = readFileSync("public/jeux-3d/bichik-rush-v2/scene-embouchure.js", "utf8");

test("la rivière et la scène ne sont appelées que par des fonctions qui existent", () => {
  const riv = page.split("\n").find((l) => l.startsWith("const riv = "))!;
  for (const [, nom] of page.matchAll(/(?<![.\w])riv\.(\w+)\(/g)) assert.match(riv, new RegExp(`\\b${nom}\\(`), `riv.${nom}`);
  const api = scene.slice(scene.indexOf("const S = {"));
  for (const [, nom] of page.matchAll(/(?<![.\w])S3\.(\w+)\(/g)) assert.match(api, new RegExp(`\\b${nom}\\b`), `S3.${nom}`);
});

test("une erreur dans une image n'arrête pas le jeu", () => {
  const boucle = page.slice(page.indexOf("function boucle(auto)"), page.indexOf("function image(auto)"));
  assert.ok(boucle.indexOf("requestAnimationFrame(boucle)") > 0 && boucle.indexOf("requestAnimationFrame(boucle)") < boucle.indexOf("image(auto); } catch"));
});
