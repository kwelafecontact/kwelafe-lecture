// Extras payants des jeux : droits des joueurs (base D1). Le catalogue est dans extras-catalogue.ts.
import { premier, tous, executer } from "./cf";
import { config } from "./config";
import type { Session } from "./session";
import { EXTRAS, extraParSku, extrasDuJeu, type Extra } from "./extras-catalogue";

let tablePrete = false;
/** Comme pour les letchis : la table est créée à la première utilisation, aucune manipulation au déploiement. */
export async function preparerExtras() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS extras_achetes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, extra_id TEXT NOT NULL, commande TEXT NOT NULL,
    client_id TEXT, email TEXT, date TEXT NOT NULL, UNIQUE (commande, extra_id))`);
  await executer("CREATE INDEX IF NOT EXISTS idx_extras_client ON extras_achetes (client_id)");
  await executer("CREATE INDEX IF NOT EXISTS idx_extras_email ON extras_achetes (email)");
  tablePrete = true;
}

/** Un vrai compte (client Shopify) peut acheter ; un visiteur ou un élève de classe ne le peut pas. */
export function peutAcheter(s: Session): boolean {
  return !s.visiteur && !s.eleve && s.cid.startsWith("gid://shopify/Customer/");
}

/** Identifiants des extras possédés. Un administrateur ou un testeur les a tous (pour les essayer). */
export async function extrasPossedes(s: Session): Promise<Set<string>> {
  if (s.admin || s.testeur) return new Set(EXTRAS.map((e) => e.id));
  if (s.visiteur || s.eleve) return new Set();
  await preparerExtras();
  const email = (s.email || "").trim().toLowerCase();
  const lignes = await tous<{ extra_id: string }>(
    "SELECT DISTINCT extra_id FROM extras_achetes WHERE client_id = ? OR (? != '' AND email = ?)",
    s.cid, email, email
  );
  return new Set(lignes.map((l) => l.extra_id));
}

export type ExtraPourClient = Pick<Extra, "id" | "titre" | "description" | "type" | "prix"> & { url: string; possede: boolean; projet: boolean };

/** Les extras d'un jeu, avec « déjà acheté ou non » et l'adresse d'achat. */
export async function extrasPourJeu(s: Session, jeu: string): Promise<{ extras: ExtraPourClient[]; peutAcheter: boolean }> {
  const liste = extrasDuJeu(jeu, !!s.admin);
  if (!liste.length) return { extras: [], peutAcheter: peutAcheter(s) };
  const possedes = await extrasPossedes(s);
  return {
    peutAcheter: peutAcheter(s),
    extras: liste.map((e) => ({
      id: e.id, titre: e.titre, description: e.description, type: e.type, prix: e.prix,
      url: `${config.shopUrl}/products/${encodeURIComponent(e.handle)}`,
      possede: possedes.has(e.id), projet: e.etat !== "pret",
    })),
  };
}

type Ligne = { sku?: string | null; quantite?: number };

/** Commande payée : un droit par extra acheté (jamais en double pour une même commande). */
export async function accorderPourCommande(commande: string, lignes: Ligne[], clientId: string | null, email: string | null) {
  const ajoutes: string[] = [];
  for (const l of lignes) {
    const e = l.sku ? extraParSku(l.sku) : undefined;
    if (!e || e.etat !== "pret") continue;
    await preparerExtras();
    const n = await executer(
      "INSERT OR IGNORE INTO extras_achetes (extra_id, commande, client_id, email, date) VALUES (?, ?, ?, ?, ?)",
      e.id, commande, clientId, email ? email.trim().toLowerCase() : null, new Date().toISOString()
    );
    if (n) ajoutes.push(e.id);
  }
  return ajoutes;
}

/** Commande annulée ou remboursée : on retire les droits de cette commande (ou seulement de certains SKU). */
export async function retirerPourCommande(commande: string, skus?: string[]) {
  await preparerExtras();
  if (!skus) return executer("DELETE FROM extras_achetes WHERE commande = ?", commande);
  let n = 0;
  for (const sku of skus) {
    const e = extraParSku(sku);
    if (e) n += await executer("DELETE FROM extras_achetes WHERE commande = ? AND extra_id = ?", commande, e.id);
  }
  return n;
}

/** Pour l'administration : combien de joueurs ont chaque extra. */
export async function comptesExtras() {
  await preparerExtras();
  return tous<{ extra_id: string; n: number }>("SELECT extra_id, COUNT(*) AS n FROM extras_achetes GROUP BY extra_id");
}

export { premier };
