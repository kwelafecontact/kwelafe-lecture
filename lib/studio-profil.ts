// Kwélafé Studio : profil du joueur (pseudo, avatar) et bilan de progression commune.
// Le pseudo et l'avatar sont les seules données rangées ici. Tout le reste est calculé à partir
// des parties déjà enregistrées (scores_jeux, activite_jeux) : rien à synchroniser, rien à perdre.
import { executer, premier, tous } from "./cf";
import { AVATARS } from "./avatars";
import { partiesParJeu } from "./activite";
import { etoilesTotales, communesDebloquees } from "./objectifs";
import { FICHES, COLLECTIONS, reste } from "./studio-carnet-donnees";
import { BADGES, debloque, type Stats } from "./studio-badges";
import { titreOuvert } from "./studio-jeu";
import { JEUX_STUDIO } from "./studio";

let prete = false;
async function preparer() {
  if (prete) return;
  await executer(`CREATE TABLE IF NOT EXISTS studio_profil (client_id TEXT PRIMARY KEY, pseudo TEXT NOT NULL, avatar TEXT NOT NULL, maj INTEGER NOT NULL)`);
  prete = true;
}

export type ProfilStudio = { pseudo: string; avatar: string; maj: number };
const PSEUDO = /^[\p{L}\p{N} _'-]{1,20}$/u;

export function nettoyerProfil(b: unknown): ProfilStudio | null {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  const pseudo = String(o.pseudo ?? "").trim().replace(/\s+/g, " ");
  const avatar = String(o.avatar ?? "");
  if (!PSEUDO.test(pseudo) || !AVATARS.some((a) => a.id === avatar)) return null;
  return { pseudo, avatar, maj: Math.min(Date.now() + 86400e3, Math.max(0, Math.round(Number(o.maj) || Date.now()))) };
}

export async function lireProfil(cid: string): Promise<ProfilStudio | null> {
  await preparer();
  return premier<ProfilStudio>("SELECT pseudo, avatar, maj FROM studio_profil WHERE client_id = ?", cid);
}

/** Enregistre seulement si plus récent que l'existant : un appareil en retard n'efface rien. */
export async function ecrireProfil(cid: string, p: ProfilStudio) {
  await preparer();
  await executer(
    `INSERT INTO studio_profil (client_id, pseudo, avatar, maj) VALUES (?, ?, ?, ?)
     ON CONFLICT(client_id) DO UPDATE SET pseudo = excluded.pseudo, avatar = excluded.avatar, maj = excluded.maj WHERE excluded.maj >= studio_profil.maj`,
    cid, p.pseudo, p.avatar, p.maj);
}

/** Tout ce que Studio affiche sur la progression d'un joueur. */
export async function bilanStudio(cid: string, admin = false) {
  const parJeu = await partiesParJeu(cid);
  const etoiles = await etoilesTotales(cid).catch(() => 0);
  // Seuls les jeux ouverts au public comptent : un jeu en chantier n'apparaît jamais dans un profil.
  const ouverts = JEUX_STUDIO.filter((j) => titreOuvert(j) !== null);
  const total = ouverts.reduce((a, j) => a + (parJeu[j.replace("3d:", "")] || 0), 0);
  const stats: Stats = { etoiles, parJeu, total, communes: communesDebloquees(etoiles) };
  const fiches = FICHES.filter((f) => reste(f, parJeu, total) === 0).map((f) => f.id);
  const badges = BADGES.filter((b) => debloque(b, stats)).map((b) => b.id);
  const records = await tous<{ jeu: string; record: number }>("SELECT jeu, record FROM scores_jeux WHERE client_id = ? AND record > 0 ORDER BY record DESC", cid).catch(() => []);
  const meilleurs = records.map((r) => ({ jeu: r.jeu, titre: titreOuvert(r.jeu) || "", record: r.record })).filter((r) => r.titre && ouverts.some((j) => j.replace("3d:", "") === r.jeu)).slice(0, 6);
  const points = etoiles * 3 + total + fiches.length * 2 + badges.length * 5;
  const niveau = 1 + Math.floor(Math.sqrt(points / 4));
  const suivant = 4 * niveau * niveau;
  const debut = 4 * (niveau - 1) * (niveau - 1);
  const jeuxJoues = ouverts.filter((j) => parJeu[j.replace("3d:", "")]).length;
  const progression = Math.round((100 * (fiches.length + badges.length)) / (FICHES.length + BADGES.length));
  const par = COLLECTIONS.map((c) => ({ id: c.id, titre: c.titre, faites: FICHES.filter((f) => f.collection === c.id && fiches.includes(f.id)).length, total: FICHES.filter((f) => f.collection === c.id).length }));
  void admin;
  return { stats, fiches, badges, meilleurs, niveau, pointsNiveau: [points - debut, suivant - debut] as [number, number], etoiles, parties: total, jeuxJoues, progression, collections: par };
}
