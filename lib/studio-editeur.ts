// Studio, phase 4 : stockage des brouillons de l'éditeur et préparation des exports.
// Tables nouvelles, créées à la demande. Rien n'est lu par les jeux ni par le mode famille : les contenus
// validés sont EXPORTÉS pour être relus puis ajoutés au code, jamais publiés automatiquement.
import { executer, tous } from "./cf";
import { FICHES, visuelFiche } from "./studio-carnet-donnees";
import { AVATAR_PNG, VISUELS_PRETS } from "./studio-visuels";
import type { FicheEdit, QuizEdit, SlotVisuel } from "./studio-editeur-regles";

let prete = false;
async function preparer() {
  if (prete) return;
  await executer(`CREATE TABLE IF NOT EXISTS studio_quiz_edit (id TEXT PRIMARY KEY, donnees TEXT NOT NULL, statut TEXT NOT NULL, maj INTEGER NOT NULL)`);
  await executer(`CREATE TABLE IF NOT EXISTS studio_fiches_edit (id TEXT PRIMARY KEY, donnees TEXT NOT NULL, statut TEXT NOT NULL, maj INTEGER NOT NULL)`);
  await executer(`CREATE TABLE IF NOT EXISTS studio_slots_visuels (nom TEXT PRIMARY KEY, usage TEXT NOT NULL, maj INTEGER NOT NULL)`);
  prete = true;
}

type Ligne = { donnees: string };
const lire = <T>(l: Ligne[]): T[] => l.flatMap((x) => { try { return [JSON.parse(x.donnees) as T]; } catch { return []; } });

export async function listerQuiz(): Promise<QuizEdit[]> { await preparer(); return lire<QuizEdit>(await tous<Ligne>(`SELECT donnees FROM studio_quiz_edit ORDER BY maj DESC`)); }
export async function listerFiches(): Promise<FicheEdit[]> { await preparer(); return lire<FicheEdit>(await tous<Ligne>(`SELECT donnees FROM studio_fiches_edit ORDER BY maj DESC`)); }
export async function listerSlots(): Promise<SlotVisuel[]> { await preparer(); return await tous<SlotVisuel>(`SELECT nom, usage, maj FROM studio_slots_visuels ORDER BY maj DESC`); }

export async function ecrireQuiz(x: QuizEdit) {
  await preparer();
  const maj = Date.now();
  await executer(`INSERT INTO studio_quiz_edit (id, donnees, statut, maj) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET donnees = excluded.donnees, statut = excluded.statut, maj = excluded.maj`, x.id, JSON.stringify({ ...x, maj }), x.statut, maj);
}
export async function ecrireFiche(x: FicheEdit) {
  await preparer();
  const maj = Date.now();
  await executer(`INSERT INTO studio_fiches_edit (id, donnees, statut, maj) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET donnees = excluded.donnees, statut = excluded.statut, maj = excluded.maj`, x.id, JSON.stringify({ ...x, maj }), x.statut, maj);
}
export async function ecrireSlot(x: SlotVisuel) {
  await preparer();
  await executer(`INSERT INTO studio_slots_visuels (nom, usage, maj) VALUES (?, ?, ?) ON CONFLICT(nom) DO UPDATE SET usage = excluded.usage, maj = excluded.maj`, x.nom, x.usage, Date.now());
}
export async function supprimer(type: "quiz" | "fiches" | "slots", id: string) {
  await preparer();
  const t = type === "quiz" ? "studio_quiz_edit" : type === "fiches" ? "studio_fiches_edit" : "studio_slots_visuels";
  await executer(`DELETE FROM ${t} WHERE ${type === "slots" ? "nom" : "id"} = ?`, id);
}

/** Bibliothèque des visuels : tous les emplacements attendus, avec leur état (prêt = fichier déclaré dans VISUELS_PRETS). */
export async function bibliothequeVisuels() {
  const slots = new Map<string, string>();
  for (const [id, nom] of Object.entries(AVATAR_PNG)) slots.set(nom, `Avatar « ${id} »`);
  for (const f of FICHES) slots.set(visuelFiche(f), `Fiche du carnet : ${f.titre}`);
  for (const s of await listerSlots()) slots.set(s.nom, s.usage);
  return [...slots.entries()].map(([nom, usage]) => ({ nom, usage, chemin: `public/studio/visuels/${nom}`, statut: VISUELS_PRETS.has(nom) ? "pret" : "temporaire" }));
}

// --- Exports -------------------------------------------------------------------------------
/** Même forme que lib/quiz/banque.ts : la bonne réponse est r[0] (le jeu mélange l'ordre). */
export function exporterQuiz(l: QuizEdit[]) {
  return l.map((x) => ({ q: x.q.trim(), r: x.r.map((v) => v.trim()), info: x.info.trim(), theme: x.theme, source: x.source.trim(), public: x.public }));
}
/** Même forme que Fiche dans lib/studio-carnet-donnees.ts. */
export function exporterFiches(l: FicheEdit[]) {
  return l.map((x) => ({ id: x.id, collection: x.collection, titre: x.titre.trim(), texte: x.texte.trim(), sources: x.sources.map((s) => s.trim()).filter(Boolean), jeu: x.jeu, parties: x.parties, ...(x.sources.some((s) => s.trim()) ? {} : { aVerifier: true }) }));
}
export const csv = (lignes: Record<string, string>[]) => {
  if (!lignes.length) return "";
  const cles = Object.keys(lignes[0]);
  const cel = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  return [cles.join(","), ...lignes.map((l) => cles.map((c) => cel(l[c])).join(","))].join("\n");
};
