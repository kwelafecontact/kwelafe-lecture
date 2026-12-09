import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Le verrou des jeux en chantier (scripts/chantier.ts) doit être à jour : si on ouvre ou ajoute un jeu sans relancer
// le script, un jeu en chantier pourrait rester accessible (ou un jeu ouvert se verrouiller). `npm run build` le relance.
test("chantier.json et les règles wrangler sont à jour", () => {
  execFileSync("node", ["--import", "tsx", "scripts/chantier.ts", "--verifier"], { stdio: "pipe" });
});

test("moins de 100 règles run_worker_first par application", () => {
  for (const f of ["wrangler.jsonc", "wrangler.studio.jsonc"]) {
    const n = (readFileSync(f, "utf8").match(/"\/(jeux-3d\/[^"]+\*|hors-ligne|studio-hors-ligne)"/g) || []).length;
    assert.ok(n > 0 && n <= 100, `${f} : ${n} règles`);
  }
});
