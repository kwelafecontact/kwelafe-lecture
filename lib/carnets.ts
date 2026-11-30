// Enregistrement des carnets de mémoire (Nout Léritaz) : un enregistrement par carnet et par compte.
import { executer, tous } from "./cf";
import { nettoyer, ID_VALIDE, LIMITES, type Carnet } from "./carnets-types";

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS carnets_memoire (
    client_id TEXT NOT NULL, carnet TEXT NOT NULL, donnees TEXT NOT NULL, maj INTEGER NOT NULL, PRIMARY KEY (client_id, carnet))`);
  tablePrete = true;
}

export async function lireCarnets(cid: string): Promise<Record<string, Carnet>> {
  await preparer();
  const lignes = await tous<{ donnees: string }>("SELECT donnees FROM carnets_memoire WHERE client_id = ? LIMIT ?", cid, LIMITES.carnets);
  const sortie: Record<string, Carnet> = {};
  for (const l of lignes) {
    try {
      const c = nettoyer(JSON.parse(l.donnees));
      if (c) sortie[c.id] = c;
    } catch { /* enregistrement illisible : ignoré */ }
  }
  return sortie;
}

/** Enregistre un carnet seulement s'il est plus récent que celui déjà rangé (un appareil en retard n'efface rien). */
export async function ecrireCarnet(cid: string, brut: unknown): Promise<"ok" | "invalide" | "plein"> {
  const c = nettoyer(brut);
  if (!c) return "invalide";
  await preparer();
  const [n] = await tous<{ n: number }>("SELECT COUNT(*) AS n FROM carnets_memoire WHERE client_id = ? AND carnet != ?", cid, c.id);
  if ((n?.n ?? 0) >= LIMITES.carnets) return "plein";
  await executer(
    `INSERT INTO carnets_memoire (client_id, carnet, donnees, maj) VALUES (?, ?, ?, ?)
     ON CONFLICT(client_id, carnet) DO UPDATE SET donnees = excluded.donnees, maj = excluded.maj WHERE excluded.maj >= carnets_memoire.maj`,
    cid, c.id, JSON.stringify(c), c.maj
  );
  return "ok";
}

export async function effacerCarnet(cid: string, id: string): Promise<boolean> {
  if (!ID_VALIDE.test(id)) return false;
  await preparer();
  await executer("DELETE FROM carnets_memoire WHERE client_id = ? AND carnet = ?", cid, id);
  return true;
}
