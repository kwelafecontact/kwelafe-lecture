// Kwélafé Studio : avis et idées d'amélioration laissés par les joueurs.
import { executer, tous } from "./cf";

export const TYPES_AVIS = [
  { id: "idee", titre: "Une idée pour améliorer" },
  { id: "jeu", titre: "Un jeu que j'aimerais" },
  { id: "probleme", titre: "Un problème" },
  { id: "bravo", titre: "Un compliment" },
] as const;

let prete = false;
async function preparer() {
  if (prete) return;
  await executer(`CREATE TABLE IF NOT EXISTS studio_avis (id INTEGER PRIMARY KEY AUTOINCREMENT, cree_le INTEGER NOT NULL, client_id TEXT, type TEXT NOT NULL, note INTEGER, message TEXT NOT NULL, contact TEXT)`);
  prete = true;
}

export type NouvelAvis = { type: string; note: number | null; message: string; contact: string };

export function nettoyerAvis(b: unknown): NouvelAvis | null {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  const type = TYPES_AVIS.find((t) => t.id === o.type)?.id;
  const message = String(o.message ?? "").trim().slice(0, 1000);
  const n = Math.round(Number(o.note));
  const contact = String(o.contact ?? "").trim().slice(0, 120);
  if (!type || message.length < 5) return null;
  return { type, note: n >= 1 && n <= 5 ? n : null, message, contact };
}

export async function ajouterAvis(cid: string | null, a: NouvelAvis) {
  await preparer();
  await executer("INSERT INTO studio_avis (cree_le, client_id, type, note, message, contact) VALUES (?, ?, ?, ?, ?, ?)", Date.now(), cid, a.type, a.note, a.message, a.contact || null);
}

export async function listerAvis(limite = 200) {
  await preparer();
  return tous<{ id: number; cree_le: number; type: string; note: number | null; message: string; contact: string | null }>(
    "SELECT id, cree_le, type, note, message, contact FROM studio_avis ORDER BY id DESC LIMIT ?", limite);
}
