import { test } from "node:test";
import assert from "node:assert/strict";
import { reconnaitre, controlerChamps } from "../lib/savoirs-contrib";

const oct = (...o: number[]) => Uint8Array.from([...o, ...new Array(16).fill(0)]);
const texte = (s: string, de = 0) => { const a = new Uint8Array(16); for (let i = 0; i < s.length; i++) a[de + i] = s.charCodeAt(i); return a; };

test("reconnaît les vrais formats par leurs premiers octets", () => {
  assert.deepEqual(reconnaitre(oct(0xff, 0xd8, 0xff, 0xe0)), { type: "image/jpeg", genre: "image", ext: "jpg" });
  assert.equal((reconnaitre(texte("%PDF-1.7")) as any).type, "application/pdf");
  assert.equal((reconnaitre(oct(0x1a, 0x45, 0xdf, 0xa3)) as any).genre, "video");
  const mp4 = texte("ftypisom", 4); assert.equal((reconnaitre(mp4) as any).type, "video/mp4");
  const m4a = texte("ftypM4A ", 4); assert.equal((reconnaitre(m4a) as any).genre, "audio");
});

test("refuse HTML, SVG, scripts et HEIC, même renommés", () => {
  for (const s of ["<!doctype html>", "<svg xmlns=...", "<script>alert(1)", "#!/bin/sh\necho"]) assert.ok("refus" in (reconnaitre(texte(s.padEnd(16, " "))) as any));
  const heic = texte("ftypheic", 4); const r = reconnaitre(heic) as any; assert.ok(r.refus.includes("JPEG"));
  assert.ok("refus" in (reconnaitre(new Uint8Array(4)) as any));
});

test("contrôle des champs", () => {
  assert.ok("erreur" in controlerChamps({ categorie: "x", titre: "Un titre", texte: "assez de texte ici" }));
  assert.ok("erreur" in controlerChamps({ categorie: "tisane", titre: "ab", texte: "assez de texte ici" }));
  assert.ok("erreur" in controlerChamps({ categorie: "tisane", titre: "Ayapana", texte: "court" }));
  const ok = controlerChamps({ categorie: "tisane", titre: "  Ayapana  ", texte: "La tisane de ma grand-mère", nom: "Mamie" }) as any;
  assert.equal(ok.champs.titre, "Ayapana"); assert.equal(ok.champs.nom, "Mamie");
});
