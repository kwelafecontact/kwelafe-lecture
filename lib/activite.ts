// Activité dans les jeux (29/11/2026) : une ligne par joueur, par jeu et par jour.
// Sert à deux choses : mesurer le retour des joueurs (lendemain, semaine suivante, jeux préférés)
// et connaître les jeux les plus joués.
// Pas de traqueur extérieur : tout reste dans la base du site.
import { executer, tous, premier } from "./cf";

/** Jour en cours à l'heure de La Réunion (UTC+4), sous la forme AAAA-MM-JJ. */
export function jourRun(decalage = 0): string {
  return new Date(Date.now() + 4 * 3600e3 + decalage * 86400e3).toISOString().slice(0, 10);
}

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS activite_jeux (
    jour TEXT NOT NULL, jeu TEXT NOT NULL, client_id TEXT NOT NULL, parties INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (jour, jeu, client_id))`);
  await executer("CREATE INDEX IF NOT EXISTS idx_activite_client ON activite_jeux (client_id, jeu)");
  tablePrete = true;
}

/** Compte une partie terminée. Ne bloque jamais le jeu : une erreur est ignorée. */
export async function noterPartie(cid: string, jeu: string): Promise<void> {
  try {
    await preparer();
    await executer(
      `INSERT INTO activite_jeux (jour, jeu, client_id, parties) VALUES (?, ?, ?, 1)
       ON CONFLICT(jour, jeu, client_id) DO UPDATE SET parties = parties + 1`,
      jourRun(), jeu, cid
    );
  } catch { /* la mesure ne doit jamais gêner la partie */ }
}

/** Parties jouées par ce joueur, jeu par jeu (activité notée + parties des jeux 2D déjà enregistrées). */
export async function partiesParJeu(cid: string): Promise<Record<string, number>> {
  await preparer();
  const r: Record<string, number> = {};
  for (const l of await tous<{ jeu: string; n: number }>("SELECT jeu, SUM(parties) AS n FROM activite_jeux WHERE client_id = ? GROUP BY jeu", cid)) r[l.jeu] = l.n;
  try {
    for (const l of await tous<{ jeu: string; parties: number }>("SELECT jeu, parties FROM scores_jeux WHERE client_id = ?", cid)) r[l.jeu] = Math.max(r[l.jeu] || 0, l.parties);
  } catch { /* table absente : rien à ajouter */ }
  return r;
}

const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : null);

/** Tableau de bord de l'éditeur : retour des joueurs et jeux les plus joués. */
export async function mesureJeux() {
  await preparer();
  const auj = jourRun();
  const n = async (sql: string, ...p: unknown[]) => (await premier<{ n: number }>(sql, ...p))?.n ?? 0;
  const joueursJour = await n("SELECT COUNT(DISTINCT client_id) AS n FROM activite_jeux WHERE jour = ?", auj);
  const joueurs7 = await n("SELECT COUNT(DISTINCT client_id) AS n FROM activite_jeux WHERE jour >= ?", jourRun(-6));
  const parties7 = await n("SELECT COALESCE(SUM(parties), 0) AS n FROM activite_jeux WHERE jour >= ?", jourRun(-6));
  const joursJoueur7 = await n("SELECT COUNT(*) AS n FROM (SELECT DISTINCT client_id, jour FROM activite_jeux WHERE jour >= ?)", jourRun(-6));

  // Retour au lendemain (J1) : parmi ceux qui ont joué pour la première fois entre J-15 et J-1,
  // combien sont revenus le jour suivant. Retour à 7 jours (J7) : même calcul, 7 jours après.
  const cohorte = (ecart: number) => `
    WITH premiers AS (SELECT client_id, MIN(jour) AS j0 FROM activite_jeux GROUP BY client_id)
    SELECT COUNT(*) AS total,
      SUM(CASE WHEN EXISTS (SELECT 1 FROM activite_jeux a WHERE a.client_id = p.client_id AND a.jour = date(p.j0, '+${ecart} day')) THEN 1 ELSE 0 END) AS revenus
    FROM premiers p WHERE p.j0 BETWEEN ? AND ?`;
  const j1 = await premier<{ total: number; revenus: number }>(cohorte(1), jourRun(-15), jourRun(-1));
  const j7 = await premier<{ total: number; revenus: number }>(cohorte(7), jourRun(-30), jourRun(-7));

  const parJeu = await tous<{ jeu: string; parties: number; joueurs: number }>(
    "SELECT jeu, SUM(parties) AS parties, COUNT(DISTINCT client_id) AS joueurs FROM activite_jeux WHERE jour >= ? GROUP BY jeu ORDER BY parties DESC", jourRun(-6)
  );
  const parJour = await tous<{ jour: string; joueurs: number; parties: number }>(
    "SELECT jour, COUNT(DISTINCT client_id) AS joueurs, SUM(parties) AS parties FROM activite_jeux WHERE jour >= ? GROUP BY jour ORDER BY jour DESC", jourRun(-13)
  );
  return {
    joueursJour, joueurs7, parties7,
    partiesParVisite: joursJoueur7 ? Math.round((10 * parties7) / joursJoueur7) / 10 : 0,
    j1: { total: j1?.total ?? 0, pct: pct(j1?.revenus ?? 0, j1?.total ?? 0) },
    j7: { total: j7?.total ?? 0, pct: pct(j7?.revenus ?? 0, j7?.total ?? 0) },
    parJeu, parJour,
  };
}
