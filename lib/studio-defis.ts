// Kwélafé Studio : défis du jour et de la semaine.
// Règles de douceur : pas de minuteur, pas de série à ne pas casser, aucune récompense perdue
// si on ne revient pas. Un défi réussi reste compté pour toujours (table studio_defis).
// La progression se calcule à partir des parties déjà enregistrées (activite_jeux).
import { executer, tous, premier } from "./cf";
import { jourRun } from "./activite";
import { jeuStudio } from "./studio-jeu";
import { JEUX_STUDIO } from "./studio";

type Regle = { genre: "jeu"; jeu: string; n: number } | { genre: "differents"; n: number } | { genre: "total"; n: number };
export type Defi = { id: string; periode: "jour" | "semaine"; cle: string; titre: string; regle: Regle };
export type DefiEtat = Defi & { fait: number; cible: number; reussi: boolean };

const nom = (id: string) => jeuStudio(id, true)?.titre || id;
const jeuDefi = (id: string, jeu: string, n: number): Omit<Defi, "periode" | "cle"> => ({
  id, titre: `Jouer ${n} partie${n > 1 ? "s" : ""} à ${nom(jeu)}`, regle: { genre: "jeu", jeu, n },
});

// Jeux utilisés pour les défis du jour et pour le jeu du jour gratuit : uniquement les jeux terminés
// (liste du 1/12/2026). Le 2/12/2026, le jeu du jour est Fusion Péi.
export const JEUX_JOUR = ["koup-kann-v2", "cascade-pei-v2", "kass-koko-v2", "bichik-rush-v2", "route-littoral", "puzzle-pei", "2048-pei", "rekolt-la", "blocs-de-kaz", "zoizodoku", "memory-pei", "kel-fri-sa", "let-melanze", "fusion-pei"];

/** Numéro du jour (compte les jours depuis le 1er janvier 2026, heure de La Réunion). */
const numJour = (jour: string) => Math.floor((Date.parse(jour + "T00:00:00Z") - Date.parse("2026-01-01T00:00:00Z")) / 86400e3);
/** Lundi de la semaine d'un jour AAAA-MM-JJ. */
function lundi(jour: string) { const d = new Date(jour + "T00:00:00Z"); const k = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - k); return d.toISOString().slice(0, 10); }

/** Le jeu du jour : jouable en entier, sans abonnement ni compte (c'est le premier défi du jour). */
export function jeuGratuitDuJour(jour = jourRun()): string {
  return JEUX_JOUR[numJour(jour) % JEUX_JOUR.length];
}

export function defisDuJour(jour = jourRun()): Defi[] {
  const k = numJour(jour);
  const a = JEUX_JOUR[k % JEUX_JOUR.length], b = JEUX_JOUR[(k * 3 + 5) % JEUX_JOUR.length];
  const deux = a === b ? JEUX_JOUR[(k + 1) % JEUX_JOUR.length] : b;
  return [
    { ...jeuDefi(`j-${jour}-a`, a, 2), periode: "jour", cle: jour },
    { ...jeuDefi(`j-${jour}-b`, deux, 1), periode: "jour", cle: jour },
    { id: `j-${jour}-c`, titre: "Essayer un jeu différent aujourd'hui", regle: { genre: "differents", n: 2 }, periode: "jour", cle: jour },
  ];
}

export function defisDeLaSemaine(jour = jourRun()): Defi[] {
  const l = lundi(jour);
  const s = Math.floor(numJour(l) / 7);
  const jeu = JEUX_JOUR[(s * 2) % JEUX_JOUR.length];
  return [
    { id: `s-${l}-a`, titre: "Jouer 4 jeux différents cette semaine", regle: { genre: "differents", n: 4 }, periode: "semaine", cle: l },
    { id: `s-${l}-b`, titre: "Jouer 10 parties cette semaine", regle: { genre: "total", n: 10 }, periode: "semaine", cle: l },
    { ...jeuDefi(`s-${l}-c`, jeu, 5), periode: "semaine", cle: l },
  ];
}

let prete = false;
async function preparer() {
  if (prete) return;
  await executer(`CREATE TABLE IF NOT EXISTS studio_defis (client_id TEXT NOT NULL, defi TEXT NOT NULL, fait_le TEXT NOT NULL, PRIMARY KEY (client_id, defi))`);
  prete = true;
}

async function lignes(cid: string, de: string, a: string) {
  return tous<{ jeu: string; n: number }>("SELECT jeu, SUM(parties) AS n FROM activite_jeux WHERE client_id = ? AND jour >= ? AND jour <= ? GROUP BY jeu", cid, de, a);
}

function evaluer(d: Defi, par: { jeu: string; n: number }[]): DefiEtat {
  const jeux = JEUX_STUDIO.map((j) => j.replace("3d:", ""));
  const utiles = par.filter((p) => jeux.includes(p.jeu));
  let fait = 0;
  if (d.regle.genre === "jeu") { const jeu = d.regle.jeu; fait = utiles.find((p) => p.jeu === jeu)?.n || 0; }
  else if (d.regle.genre === "differents") fait = utiles.filter((p) => p.n > 0).length;
  else fait = utiles.reduce((a, p) => a + p.n, 0);
  const cible = d.regle.n;
  return { ...d, fait: Math.min(fait, cible), cible, reussi: fait >= cible };
}

/** Défis en cours avec leur avancée ; note les défis réussis une fois pour toutes. */
export async function etatDefis(cid: string) {
  await preparer();
  const auj = jourRun();
  const jour = defisDuJour(auj), semaine = defisDeLaSemaine(auj);
  const l = lundi(auj);
  const parJour = await lignes(cid, auj, auj);
  const parSemaine = await lignes(cid, l, auj);
  const etats = [...jour.map((d) => evaluer(d, parJour)), ...semaine.map((d) => evaluer(d, parSemaine))];
  for (const e of etats.filter((x) => x.reussi)) {
    await executer("INSERT OR IGNORE INTO studio_defis (client_id, defi, fait_le) VALUES (?, ?, ?)", cid, e.id, auj).catch(() => {});
  }
  const total = (await premier<{ n: number }>("SELECT COUNT(*) AS n FROM studio_defis WHERE client_id = ?", cid))?.n ?? 0;
  return { jour: etats.filter((e) => e.periode === "jour"), semaine: etats.filter((e) => e.periode === "semaine"), reussisAuTotal: total };
}
export const totalDefisReussis = async (cid: string) => { await preparer(); return (await premier<{ n: number }>("SELECT COUNT(*) AS n FROM studio_defis WHERE client_id = ?", cid))?.n ?? 0; };
