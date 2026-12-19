import test from "node:test";
import assert from "node:assert/strict";
import { SESSION_VISITEUR_ANONYME, clientAnonyme } from "../lib/visiteur";
import { aAcces } from "../lib/donnees";

const livre = (o: Record<string, unknown>) => ({ id: "l", slug: "l", titre: "L", resume: null, univers: null, type: "epub_texte", shopify_product_id: "123", url_boutique: null, inclus_abonnement: false, mystere_du_mois: false, couverture: null, manifeste: {}, publie: true, gratuit: false, cree_le: "", ...o }) as any;

test("le visiteur anonyme ne lit jamais un livre payant", () => {
  assert.equal(aAcces(clientAnonyme(), livre({}), SESSION_VISITEUR_ANONYME), false);
  assert.equal(aAcces(clientAnonyme(), livre({ inclus_abonnement: true }), SESSION_VISITEUR_ANONYME), false);
});
test("le visiteur anonyme lit un livre gratuit", () => {
  assert.equal(aAcces(clientAnonyme(), livre({ gratuit: true }), SESSION_VISITEUR_ANONYME), true);
});
test("le visiteur anonyme n'est ni administrateur, ni élève, ni testeur", () => {
  const s = SESSION_VISITEUR_ANONYME;
  assert.ok(s.visiteur && !s.admin && !s.eleve && !s.testeur);
});
