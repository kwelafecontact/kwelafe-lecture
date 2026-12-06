#!/usr/bin/env node
// Rejoue les tests natifs de KwFX V7.6 (KwUnreal Bridge RC5.2) sur les fichiers RÉELLEMENT déployés
// dans public/jeux-3d/commun/kwfx-v76 : on reconstruit la disposition attendue par les tests (native/, KwFX/, moteur/) dans un dossier temporaire.
import { mkdtempSync, mkdirSync, symlinkSync, copyFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
const RACINE = new URL("..", import.meta.url).pathname;
const V = join(RACINE, "public/jeux-3d/commun/kwfx-v76");
const T = join(RACINE, "outils/kwfx-v76/tests");
const tmp = mkdtempSync(join(tmpdir(), "kwfx76-"));
mkdirSync(join(tmp, "native")); mkdirSync(join(tmp, "moteur"));
for (const f of readdirSync(join(V, "native"))) symlinkSync(join(V, "native", f), join(tmp, "native", f));
symlinkSync(join(V, "KwFX"), join(tmp, "KwFX"));
symlinkSync(join(RACINE, "public/jeux-3d/commun/kwfx-v75/kwfx-v73.browser.js"), join(tmp, "kwfx-v73.browser.js"));
symlinkSync(join(RACINE, "public/jeux-3d/commun/kwfx-unified.js"), join(tmp, "moteur/kwfx-unified.js"));
symlinkSync(join(RACINE, "public/jeux-3d/commun/kwelafe-fx.js"), join(tmp, "moteur/kwelafe-fx.js"));
for (const f of readdirSync(T)) copyFileSync(join(T, f), join(f === "unified.test.cjs" ? join(tmp, "moteur") : join(tmp, "native"), f));
const r = spawnSync("node", ["--test", ...readdirSync(join(tmp, "native")).filter((f) => /\.test\.cjs$|^test\.cjs$/.test(f)).map((f) => join(tmp, "native", f)), join(tmp, "moteur/unified.test.cjs")], { encoding: "utf8", cwd: tmp });
process.stdout.write(r.stdout.split("\n").filter((l) => /^# (tests|pass|fail|cancelled|skipped)|^not ok/.test(l)).join("\n") + "\n");
if (r.status) { process.stderr.write(r.stderr.slice(-2000)); process.exit(1); }
