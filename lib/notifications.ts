// Rappel du jour : envoi des notifications web (Web Push).
// Chiffrement et signature VAPID faits avec WebCrypto par webpush-webcrypto (MIT),
// la seule bibliothèque qui tourne telle quelle sur Cloudflare Workers.
import { ApplicationServerKeys, generatePushHTTPRequest } from "webpush-webcrypto";
import { executer, tous } from "./cf";
import { config } from "./config";
import { zordiDuJour } from "./zordi";

export type Abonne = { endpoint: string; p256dh: string; auth: string };

/** Les clés VAPID : la publique est un réglage ordinaire, la privée un secret du Worker. */
export function clesVapid() {
  return {
    publique: process.env.VAPID_CLE_PUBLIQUE || "",
    privee: process.env.VAPID_CLE_PRIVEE || "",
    contact: process.env.VAPID_CONTACT || "kwelafe.contact@gmail.com",
  };
}
export const notificationsPretes = () => !!(clesVapid().publique && clesVapid().privee);

/** Le message du jour, tiré de « Zordi ». Rien d'inventé : ce sont les contenus de l'app. */
export function messageDuJour() {
  const z = zordiDuJour();
  const titres: Record<string, string> = {
    sirandane: "Sirandane du jour",
    mot: "Le mot péi du jour",
    ousuis: "Où suis-je ?",
    savais: "Ou té koné ?",
  };
  return {
    titre: titres[z.type] || "Zordi",
    texte: z.question.length > 110 ? `${z.question.slice(0, 107)}...` : z.question,
    lien: "/",
  };
}

type Charge = { titre: string; texte: string; lien: string };

/** Envoie une notification à un appareil. Renvoie le code HTTP du service de notification. */
export async function envoyerA(abonne: Abonne, charge: Charge): Promise<number> {
  const { publique, privee, contact } = clesVapid();
  const cles = await ApplicationServerKeys.fromJSON({ publicKey: publique, privateKey: privee });
  const { headers, body, endpoint } = await generatePushHTTPRequest({
    applicationServerKeys: cles,
    payload: JSON.stringify(charge),
    target: { endpoint: abonne.endpoint, keys: { p256dh: abonne.p256dh, auth: abonne.auth } },
    adminContact: contact,
    ttl: 20 * 3600,
    urgency: "normal",
  });
  const r = await fetch(endpoint, { method: "POST", headers, body });
  return r.status;
}

/** Envoie à tout le monde. Un appareil qui n'existe plus (404, 410) est retiré de la base. */
export async function envoyerATous(charge = messageDuJour()) {
  const abos = await tous<Abonne>("SELECT endpoint, p256dh, auth FROM notif_abos");
  let envoyes = 0, retires = 0, erreurs = 0;
  for (const a of abos) {
    try {
      const code = await envoyerA(a, charge);
      if (code === 404 || code === 410) {
        await executer("DELETE FROM notif_abos WHERE endpoint = ?", a.endpoint);
        retires++;
      } else if (code >= 200 && code < 300) {
        await executer("UPDATE notif_abos SET dernier_envoi = datetime('now'), echecs = 0 WHERE endpoint = ?", a.endpoint);
        envoyes++;
      } else {
        await executer("UPDATE notif_abos SET echecs = echecs + 1 WHERE endpoint = ?", a.endpoint);
        erreurs++;
      }
    } catch {
      erreurs++;
    }
  }
  return { total: abos.length, envoyes, retires, erreurs, titre: charge.titre, app: config.appUrl };
}
