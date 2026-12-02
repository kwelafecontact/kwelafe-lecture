// Mon île à construire : le long terme des jeux Kwélafé.
// Les letchis gagnés en jouant servent à lancer des chantiers sur une île qui vit toute seule.
// Un chantier se termine en jouant (une partie du jeu lié, ou deux parties de n'importe quel jeu).
// Un bâtiment terminé rapporte quelques letchis chaque jour, à ramasser au retour (3 jours au plus).
// Rien ne se perd, rien ne presse : pas de minuteur, pas d'achat.
import { premier, executer } from "./cf";
import { jourReunion } from "./jour";
import type { Session } from "./session";
import { depenserLetchis, crediterLetchis, letchisActifs } from "./letchis";
import { COMMUNES } from "./objectifs";

export type BatimentDef = {
  id: string; nom: string; texte: string; cout: number; rendement: number;
  /** Jeu lié : une partie suffit à terminer le chantier. */
  jeu: string; jeuTitre: string;
};

/** Lot 1 : une commune de départ (la première du tour de l'île), trois bâtiments. */
export const COMMUNE_DEPART = COMMUNES[0];
export const CIBLE_CHANTIER = 2;      // points à réunir : 2 pour le jeu lié, 1 pour tout autre jeu
export const JOURS_RECOLTE_MAX = 3;   // la récolte s'accumule 3 jours, puis attend sagement

export const BATIMENTS: BatimentDef[] = [
  { id: "kaz", nom: "La kaz créole", cout: 30, rendement: 2, jeu: "blocs-de-kaz", jeuTitre: "Blocs de kaz",
    texte: "La maison de bois sous sa tôle rouge, avec sa varangue où l'on s'assoit pour causer." },
  { id: "canne", nom: "Le champ de canne", cout: 40, rendement: 3, jeu: "koup-kann-v2", jeuTitre: "Koup Kann",
    texte: "La canne à sucre, grande culture de l'île, qui pousse du bord de mer jusqu'aux pentes." },
  { id: "verger", nom: "Le verger de letchis", cout: 50, rendement: 4, jeu: "koup-koup", jeuTitre: "Koup Koup 2 foi",
    texte: "Le letchi est arrivé à La Réunion en 1764, et on le récolte en fin d'année." },
];

type Etat = "libre" | "chantier" | "fini";
type Lot = { etat: Etat; points: number; fini_jour?: string };
type Ligne = { client_id: string; batiments: string; recolte_jour: string | null };

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS ile (
    client_id TEXT PRIMARY KEY, batiments TEXT NOT NULL DEFAULT '{}', recolte_jour TEXT, maj TEXT NOT NULL)`);
  tablePrete = true;
}

const numeroJour = (jour: string) => Math.floor(Date.parse(jour + "T00:00:00Z") / 86400e3);

async function lire(cid: string): Promise<{ lots: Record<string, Lot>; recolteJour: string | null }> {
  await preparer();
  const l = await premier<Ligne>("SELECT * FROM ile WHERE client_id = ?", cid);
  let brut: Record<string, Partial<Lot>> = {};
  try { brut = l ? JSON.parse(l.batiments || "{}") : {}; } catch { /* données illisibles : on repart d'une île vide */ }
  const lots: Record<string, Lot> = {};
  for (const b of BATIMENTS) {
    const x = brut[b.id] || {};
    lots[b.id] = {
      etat: x.etat === "chantier" || x.etat === "fini" ? x.etat : "libre",
      points: Math.max(0, Math.min(CIBLE_CHANTIER, Number(x.points) || 0)),
      ...(x.fini_jour ? { fini_jour: String(x.fini_jour) } : {}),
    };
  }
  return { lots, recolteJour: l?.recolte_jour || null };
}

async function ecrire(cid: string, lots: Record<string, Lot>, recolteJour: string | null) {
  await executer(
    `INSERT INTO ile (client_id, batiments, recolte_jour, maj) VALUES (?, ?, ?, ?)
     ON CONFLICT(client_id) DO UPDATE SET batiments = excluded.batiments, recolte_jour = excluded.recolte_jour, maj = excluded.maj`,
    cid, JSON.stringify(lots), recolteJour, new Date().toISOString());
}

/** Letchis à ramasser : le rendement de chaque bâtiment fini, par jour écoulé depuis sa fin ou la dernière récolte. */
function stockRecolte(lots: Record<string, Lot>, recolteJour: string | null): { dispo: number; max: number } {
  const aujourdhui = numeroJour(jourReunion());
  let dispo = 0, max = 0;
  for (const b of BATIMENTS) {
    const lot = lots[b.id];
    if (lot.etat !== "fini") continue;
    const debut = Math.max(lot.fini_jour ? numeroJour(lot.fini_jour) : aujourdhui, recolteJour ? numeroJour(recolteJour) : 0);
    const jours = Math.max(0, Math.min(JOURS_RECOLTE_MAX, aujourdhui - debut));
    dispo += jours * b.rendement;
    max += JOURS_RECOLTE_MAX * b.rendement;
  }
  return { dispo, max };
}

async function solde(cid: string): Promise<number> {
  return (await premier<{ solde: number }>("SELECT solde FROM letchis WHERE client_id = ?", cid))?.solde ?? 0;
}

async function vue(cid: string, lots: Record<string, Lot>, recolteJour: string | null) {
  return {
    actif: true as const,
    solde: await solde(cid),
    commune: COMMUNE_DEPART,
    batiments: BATIMENTS.map((b) => ({
      id: b.id, nom: b.nom, texte: b.texte, cout: b.cout, rendement: b.rendement,
      jeu: b.jeu, jeuTitre: b.jeuTitre, jeuHref: `/jeux/3d/${b.jeu}`,
      etat: lots[b.id].etat, points: lots[b.id].points, cible: CIBLE_CHANTIER,
    })),
    recolte: stockRecolte(lots, recolteJour),
    finis: BATIMENTS.filter((b) => lots[b.id].etat === "fini").length,
    total: BATIMENTS.length,
    joursMax: JOURS_RECOLTE_MAX,
  };
}

export async function etatIle(session: Session) {
  if (!letchisActifs(session)) return { actif: false as const };
  const { lots, recolteJour } = await lire(session.cid);
  return vue(session.cid, lots, recolteJour);
}

/** Lance un chantier en dépensant des letchis. Opération sûre : si l'écriture échoue, les letchis sont rendus. */
export async function lancerChantier(session: Session, id: string) {
  if (!letchisActifs(session)) return { actif: false as const };
  const def = BATIMENTS.find((b) => b.id === id);
  if (!def) return { ok: false as const, raison: "inconnu" };
  const { lots, recolteJour } = await lire(session.cid);
  if (lots[id].etat !== "libre") return { ok: false as const, raison: "deja", ...(await vue(session.cid, lots, recolteJour)) };
  if (!(await depenserLetchis(session.cid, def.cout))) return { ok: false as const, raison: "solde", ...(await vue(session.cid, lots, recolteJour)) };
  lots[id] = { etat: "chantier", points: 0 };
  try { await ecrire(session.cid, lots, recolteJour); }
  catch { await crediterLetchis(session.cid, def.cout).catch(() => {}); return { ok: false as const, raison: "erreur" }; }
  return { ok: true as const, ...(await vue(session.cid, lots, recolteJour)) };
}

/** Ramasse la récolte de l'île. */
export async function recolterIle(session: Session) {
  if (!letchisActifs(session)) return { actif: false as const };
  const { lots, recolteJour } = await lire(session.cid);
  const { dispo } = stockRecolte(lots, recolteJour);
  if (dispo <= 0) return { ok: false as const, raison: "rien", gain: 0, ...(await vue(session.cid, lots, recolteJour)) };
  const jour = jourReunion();
  await ecrire(session.cid, lots, jour);
  await crediterLetchis(session.cid, dispo);
  return { ok: true as const, gain: dispo, ...(await vue(session.cid, lots, jour)) };
}

/** Appelé après chaque partie : fait avancer les chantiers en cours. Renvoie les bâtiments qui viennent d'être terminés. */
export async function noterPartieIle(cid: string, jeu: string): Promise<{ finis: string[] } | null> {
  await preparer();
  const { lots, recolteJour } = await lire(cid);
  const enCours = BATIMENTS.filter((b) => lots[b.id].etat === "chantier");
  if (!enCours.length) return null;
  const finis: string[] = [];
  const aujourdhui = jourReunion();
  for (const b of enCours) {
    const lot = lots[b.id];
    lot.points = Math.min(CIBLE_CHANTIER, lot.points + (b.jeu === jeu ? 2 : 1));
    if (lot.points >= CIBLE_CHANTIER) { lot.etat = "fini"; lot.fini_jour = aujourdhui; finis.push(b.id); }
  }
  await ecrire(cid, lots, recolteJour);
  return { finis };
}
