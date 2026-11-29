// Saisons des jeux : un thème par mois, calé sur le vrai calendrier de La Réunion.
// Pendant la saison, chaque letchi précieux brisé et chaque nouvelle étoile donnent des points de saison.
// Les paliers rapportent des letchis ; le dernier donne un titre qui reste à vie dans « Ma kaz ».
// Une saison finie ne retire rien : les titres et les letchis sont gardés.
import { executer, premier, tous } from "./cf";
import { jourReunion } from "./jour";

export type Palier = { cible: number; gain: number; titre?: string };
export type Saison = { id: string; titre: string; sousTitre: string; debut: string; fin: string; couleur: string; paliers: Palier[] };

export const SAISONS: Saison[] = [
  {
    id: "letchis-2026", titre: "La saison des letchis", couleur: "#d6335e",
    sousTitre: "Le letchi se récolte de la mi-novembre à fin décembre : c'est le fruit des fêtes à La Réunion.",
    debut: "2026-12-01", fin: "2026-12-31",
    paliers: [
      { cible: 5, gain: 10 }, { cible: 12, gain: 15 }, { cible: 25, gain: 25 },
      { cible: 40, gain: 40 }, { cible: 60, gain: 60, titre: "Gramoun letchi" },
    ],
  },
  {
    id: "nouvel-an-2027", titre: "La saison des feux du Nouvel an", couleur: "#3b4fd6",
    sousTitre: "Janvier, le mois des feux d'artifice et des bonnes résolutions péi.",
    debut: "2027-01-01", fin: "2027-01-31",
    paliers: [
      { cible: 5, gain: 10 }, { cible: 12, gain: 15 }, { cible: 25, gain: 25 },
      { cible: 40, gain: 40 }, { cible: 60, gain: 60, titre: "Artificier péi" },
    ],
  },
];

export function saisonEnCours(jour = jourReunion()): Saison | null {
  return SAISONS.find((s) => jour >= s.debut && jour <= s.fin) || null;
}

let tablePrete = false;
async function preparer() {
  if (tablePrete) return;
  await executer(`CREATE TABLE IF NOT EXISTS saisons_jeux (
    client_id TEXT NOT NULL, saison TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, paliers INTEGER NOT NULL DEFAULT 0, maj TEXT NOT NULL,
    PRIMARY KEY (client_id, saison))`);
  tablePrete = true;
}

function vue(s: Saison, points: number) {
  const atteints = s.paliers.filter((p) => points >= p.cible).length;
  const prochain = s.paliers[atteints] || null;
  return {
    id: s.id, titre: s.titre, sousTitre: s.sousTitre, couleur: s.couleur, fin: s.fin, points,
    paliers: s.paliers.map((p) => ({ ...p, atteint: points >= p.cible })),
    prochain: prochain ? { cible: prochain.cible, gain: prochain.gain, manque: prochain.cible - points, titre: prochain.titre || null } : null,
  };
}

/** La saison en cours et l'avancée du joueur (null hors saison). */
export async function etatSaison(cid: string) {
  const s = saisonEnCours();
  if (!s) return null;
  await preparer();
  const r = await premier<{ points: number }>("SELECT points FROM saisons_jeux WHERE client_id = ? AND saison = ?", cid, s.id).catch(() => null);
  return vue(s, r?.points || 0);
}

/** Ajoute des points de saison. Renvoie les letchis à créditer (paliers franchis) et l'état, ou null hors saison. */
export async function ajouterPointsSaison(cid: string, points: number) {
  const s = saisonEnCours();
  if (!s || points <= 0) return null;
  await preparer();
  const r = await premier<{ points: number; paliers: number }>("SELECT points, paliers FROM saisons_jeux WHERE client_id = ? AND saison = ?", cid, s.id);
  const avant = r?.points || 0, apres = avant + Math.min(points, 20);
  const dejaPayes = r?.paliers || 0;
  const atteints = s.paliers.filter((p) => apres >= p.cible).length;
  const nouveaux = s.paliers.slice(dejaPayes, atteints);
  await executer(
    `INSERT INTO saisons_jeux (client_id, saison, points, paliers, maj) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(client_id, saison) DO UPDATE SET points = excluded.points, paliers = MAX(saisons_jeux.paliers, excluded.paliers), maj = excluded.maj`,
    cid, s.id, apres, Math.max(dejaPayes, atteints), new Date().toISOString()
  );
  return { gain: nouveaux.reduce((t, p) => t + p.gain, 0), paliers: nouveaux, ajoutes: apres - avant, etat: vue(s, apres) };
}

/** Titres gagnés dans toutes les saisons (pour « Ma kaz »). */
export async function titresSaisons(cid: string): Promise<{ titre: string; saison: string }[]> {
  await preparer();
  const rs = await tous<{ saison: string; points: number }>("SELECT saison, points FROM saisons_jeux WHERE client_id = ?", cid).catch(() => []);
  const out: { titre: string; saison: string }[] = [];
  for (const r of rs) {
    const s = SAISONS.find((x) => x.id === r.saison);
    for (const p of s?.paliers || []) if (p.titre && r.points >= p.cible) out.push({ titre: p.titre, saison: s!.titre });
  }
  return out;
}
