// Qui a le Pass Studio. Même table que les extras (extras_achetes), avec l'identifiant « studio:pass ».
import { premier, executer } from "./cf";
import { config } from "./config";
import { preparerExtras } from "./extras";
import type { Session } from "./session";
import { PASS, jeuDuPass } from "./studio-prix";

const DROIT = "studio:pass";

/** Ce joueur a-t-il le Pass ? L'éditeur et l'équipe (code test) ont toujours tout. */
export async function aLePass(s: Session | null): Promise<boolean> {
  if (!s || s.visiteur || s.eleve) return false;
  if (s.admin || s.testeur) return true;
  await preparerExtras();
  const email = (s.email || "").trim().toLowerCase();
  return !!(await premier(
    "SELECT 1 AS oui FROM extras_achetes WHERE extra_id = ? AND (client_id = ? OR (client_id IS NULL AND ? != '' AND email = ?)) LIMIT 1",
    DROIT, s.cid, email, email
  ));
}

/** Peut-on jouer à ce jeu ? Vente fermée ou jeu gratuit : oui, sans toucher à la base. */
export async function peutJouer(s: Session | null, id: string): Promise<boolean> {
  if (!config.studioVente || !jeuDuPass(id)) return true;
  return aLePass(s);
}

export type CommandePass = { commande: string; skus: (string | null | undefined)[]; etat: "payee" | "retiree" };

/** Donne ou retire le Pass d'une commande. Sans effet si la commande n'en contient pas ; jamais en double. */
export async function appliquerCommandePass(c: CommandePass, clientId: string | null, email: string | null) {
  if (!c.skus.includes(PASS.sku)) return;
  await preparerExtras();
  if (c.etat === "retiree") await executer("DELETE FROM extras_achetes WHERE commande = ? AND extra_id = ?", c.commande, DROIT);
  else await executer(
    "INSERT OR IGNORE INTO extras_achetes (extra_id, commande, client_id, email, date) VALUES (?, ?, ?, ?, ?)",
    DROIT, c.commande, clientId, email ? email.trim().toLowerCase() : null, new Date().toISOString()
  );
}
