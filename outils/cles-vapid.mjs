// Génère la paire de clés VAPID du rappel du jour.
// À lancer une seule fois, depuis le dossier du projet :   node outils/cles-vapid.mjs
// La clé publique est un réglage ordinaire (wrangler.jsonc, vars).
// La clé privée est un secret : npx wrangler secret put VAPID_CLE_PRIVEE
// Ne la collez nulle part ailleurs, et ne la mettez pas dans le dépôt.
import { webcrypto } from "node:crypto";

const b64url = (buf) =>
  Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const paire = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
const publique = b64url(await webcrypto.subtle.exportKey("raw", paire.publicKey));
const privee = b64url(await webcrypto.subtle.exportKey("pkcs8", paire.privateKey));

console.log("\nVAPID_CLE_PUBLIQUE (à mettre dans wrangler.jsonc, section vars) :\n");
console.log(publique);
console.log("\nVAPID_CLE_PRIVEE (secret, à coller dans : npx wrangler secret put VAPID_CLE_PRIVEE) :\n");
console.log(privee);
console.log("");
