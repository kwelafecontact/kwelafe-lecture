// Studio, phase 4 : règles des outils de création (questions, fiches, visuels). Pur, sans base de données :
// le même code valide dans l'éditeur (navigateur) et à l'enregistrement (serveur).
export const THEMES_QUIZ = [["creole", "Mots créoles"], ["devinettes", "Sirandanes"], ["animaux", "Animaux"], ["plantes", "Plantes péi"], ["tradition", "Mots lontan"]] as const;
export const COLLECTIONS_IDS = ["fruits", "legumes", "plantes", "animaux", "lieux", "volcans", "metiers", "objets", "mots", "personnages"] as const;
export type Statut = "brouillon" | "valide";

export type QuizEdit = { id: string; theme: string; public: "enfant" | "tous"; q: string; r: string[]; info: string; source: string; statut: Statut; maj?: number };
export type FicheEdit = { id: string; collection: string; titre: string; texte: string; sources: string[]; jeu: string; parties: number; statut: Statut; maj?: number };
export type SlotVisuel = { nom: string; usage: string; maj?: number };

const EMOJI = /\p{Extended_Pictographic}/u;
const ID = /^[a-z0-9][a-z0-9-]{1,48}$/;
export const sansEmoji = (s: string) => !EMOJI.test(s);

export function validerQuiz(x: QuizEdit): string[] {
  const e: string[] = [];
  if (!ID.test(x.id)) e.push("L'identifiant doit être en minuscules, chiffres et tirets (2 à 49 signes).");
  if (!THEMES_QUIZ.some(([t]) => t === x.theme)) e.push("Thème inconnu.");
  if (x.public !== "enfant" && x.public !== "tous") e.push("Public : enfant ou tous.");
  if (x.q.trim().length < 8 || x.q.length > 200) e.push("La question fait entre 8 et 200 signes.");
  if (!Array.isArray(x.r) || x.r.length !== 4) e.push("Il faut quatre réponses.");
  else {
    const rep = x.r.map((v) => v.trim());
    if (rep.some((v) => !v || v.length > 80)) e.push("Chaque réponse est remplie (80 signes au plus).");
    if (new Set(rep.map((v) => v.toLowerCase())).size !== rep.length) e.push("Les quatre réponses doivent être différentes.");
  }
  if (x.info.trim().length < 5 || x.info.length > 300) e.push("L'explication fait entre 5 et 300 signes.");
  if (x.statut === "valide" && x.source.trim().length < 3) e.push("Une question validée a une source (livre ou site).");
  if (![x.q, ...(x.r || []), x.info, x.source].every(sansEmoji)) e.push("Pas d'emoji dans les textes de Studio.");
  return e;
}

export function validerFiche(x: FicheEdit, jeuxConnus: string[]): string[] {
  const e: string[] = [];
  if (!ID.test(x.id)) e.push("L'identifiant doit être en minuscules, chiffres et tirets (2 à 49 signes).");
  if (!(COLLECTIONS_IDS as readonly string[]).includes(x.collection)) e.push("Collection inconnue.");
  if (x.titre.trim().length < 2 || x.titre.length > 60) e.push("Le titre fait entre 2 et 60 signes.");
  if (x.texte.trim().length < 40 || x.texte.length > 600) e.push("Le texte fait entre 40 et 600 signes.");
  if (x.jeu !== "*" && !jeuxConnus.includes(x.jeu)) e.push("Jeu inconnu : choisis un jeu de Studio ou « parties au total ».");
  if (!Number.isInteger(x.parties) || x.parties < 1 || x.parties > 100) e.push("Le nombre de parties est un entier de 1 à 100.");
  const src = (x.sources || []).map((s) => s.trim()).filter(Boolean);
  if (x.statut === "valide" && src.length === 0) e.push("Une fiche validée a au moins une source.");
  if (![x.titre, x.texte, ...src].every(sansEmoji)) e.push("Pas d'emoji dans les textes de Studio.");
  return e;
}

export function validerSlot(x: SlotVisuel): string[] {
  const e: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]{1,60}\.png$/.test(x.nom)) e.push("Le nom est en minuscules, chiffres et tirets, et finit par .png.");
  if (x.usage.trim().length < 3 || x.usage.length > 120) e.push("Dis à quoi sert ce visuel (3 à 120 signes).");
  if (!sansEmoji(x.usage)) e.push("Pas d'emoji dans les textes de Studio.");
  return e;
}
