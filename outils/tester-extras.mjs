#!/usr/bin/env node
// Test du catalogue d'extras payants (règles du 5/12/2026). Usage : node --experimental-strip-types outils/tester-extras.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXTRAS, verifierCatalogue, extrasDuJeu, extraParSku } from "../lib/extras-catalogue.ts";

const base = { id: "koup-koup-decor-nuit", jeux: ["3d:koup-koup"], titre: "Décor de nuit", description: "Un décor de nuit avec lucioles pour couper les fruits sous la lune.", type: "decor", prix: "1,99 €", sku: "KWX-KK-NUIT", handle: "koup-koup-decor-de-nuit", etat: "pret" };
const ids = (f) => new Set([...readFileSync(f, "utf8").matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
const connus = new Set([...ids("lib/jeux/jeux3d.ts")].map((i) => `3d:${i}`).concat([...ids("lib/jeux/catalogue.ts")]));

// 1. Le vrai catalogue respecte les règles (il est vide tant qu'aucun contenu n'existe)
assert.deepEqual(verifierCatalogue(EXTRAS, connus), []);
// 2. Un extra correct passe
assert.deepEqual(verifierCatalogue([base], connus), []);
// 3. Les règles bloquent ce qui ressemble à un avantage ou à un achat de letchis
for (const [nom, e] of [
  ["letchis", { ...base, id: "a", sku: "KWX-A", titre: "Pack de 500 letchis" }],
  ["vies", { ...base, id: "b", sku: "KWX-B", description: "Trois vies en plus pour ne jamais perdre la partie." }],
  ["score", { ...base, id: "c", sku: "KWX-C", description: "Double ton score à chaque partie, automatiquement." }],
  ["sku", { ...base, id: "d", sku: "XYZ-1" }],
  ["prix", { ...base, id: "e", sku: "KWX-E", prix: "2 euros" }],
  ["jeu inconnu", { ...base, id: "f", sku: "KWX-F", jeux: ["3d:nexiste-pas"] }],
  ["type", { ...base, id: "g", sku: "KWX-G", type: "boost" }],
]) assert.ok(verifierCatalogue([e], connus).length > 0, `la règle « ${nom} » devrait bloquer`);
// 4. Doublons
assert.ok(verifierCatalogue([base, { ...base }], connus).length >= 2);
// 5. Visibilité : un projet n'est vu que par les administrateurs
const liste = [base, { ...base, id: "koup-koup-projet", sku: "KWX-KK-P", etat: "projet" }];
assert.equal(extrasDuJeu("3d:koup-koup", false, liste).length, 1);
assert.equal(extrasDuJeu("3d:koup-koup", true, liste).length, 2);
assert.equal(extrasDuJeu("fusion-pei", true, liste).length, 0);
assert.equal(extraParSku("KWX-KK-NUIT", liste)?.id, "koup-koup-decor-nuit");
console.log(`OK : ${EXTRAS.length} extra(s) en vente, ${connus.size} jeux connus, 12 contrôles passés.`);
// 6. Une description légitime qui parle de « vie lontan » ne doit pas être bloquée
assert.deepEqual(verifierCatalogue([{ ...base, id: "h", sku: "KWX-H", description: "Vingt fiches sur la vie lontan : objets, métiers et gestes d'autrefois." }], connus), []);
console.log("OK : faux positif « vie lontan » écarté.");
