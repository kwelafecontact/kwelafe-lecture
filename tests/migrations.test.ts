import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

test("les migrations D1 sont numérotées sans trou et sans nouveau doublon", () => {
  const f = readdirSync("migrations").filter((n) => n.endsWith(".sql")).sort();
  const nums = [...new Set(f.map((n) => Number(n.slice(0, 4))))]; // deux fichiers 0003 existent depuis le début : D1 les applique par nom
  nums.forEach((n, i) => assert.equal(n, nums[0] + i, `numéro attendu ${nums[0] + i}, trouvé ${n}`));
  const doublons = f.map((n) => n.slice(0, 4)).filter((n, i, t) => t.indexOf(n) !== i);
  assert.deepEqual(doublons, ["0003"], "un nouveau numéro de migration est en double");
  for (const n of f) assert.ok(readFileSync(`migrations/${n}`, "utf8").trim().length > 0, `${n} est vide`);
});
