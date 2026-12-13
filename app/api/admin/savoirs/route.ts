// Espace éditeur : relire, publier, refuser ou supprimer les contributions Savoirs péi.
import { NextRequest, NextResponse } from "next/server";
import { sessionAdmin } from "@/lib/admin";
import { executer, stockage, tous } from "@/lib/cf";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await sessionAdmin())) return NextResponse.json({}, { status: 403 });
  const lignes = await tous<any>("SELECT id, categorie, titre, texte, lieu, nom, contact, statut, note, cree_le FROM savoirs_contrib ORDER BY CASE statut WHEN 'attente' THEN 0 ELSE 1 END, cree_le DESC LIMIT 200");
  const fichiers = lignes.length ? await tous<any>(`SELECT id, contrib_id, nom, type, genre, taille FROM savoirs_fichiers WHERE contrib_id IN (${lignes.map(() => "?").join(",")})`, ...lignes.map((l) => l.id)) : [];
  return NextResponse.json({ contributions: lignes.map((l) => ({ ...l, fichiers: fichiers.filter((f) => f.contrib_id === l.id) })) });
}

export async function POST(req: NextRequest) {
  if (!(await sessionAdmin())) return NextResponse.json({}, { status: 403 });
  const { id, action, note } = await req.json().catch(() => ({}));
  const statut = action === "publier" ? "publie" : action === "refuser" ? "refuse" : action === "attente" ? "attente" : null;
  if (!id || !statut) return NextResponse.json({ erreur: "Action inconnue." }, { status: 400 });
  await executer("UPDATE savoirs_contrib SET statut = ?, note = ?, decide_le = datetime('now') WHERE id = ?", statut, String(note || "").slice(0, 300) || null, String(id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await sessionAdmin())) return NextResponse.json({}, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({}, { status: 400 });
  const fichiers = await tous<{ cle: string }>("SELECT cle FROM savoirs_fichiers WHERE contrib_id = ?", String(id));
  const r2 = await stockage();
  for (const f of fichiers) { try { await r2.delete?.(f.cle); } catch {} }
  await executer("DELETE FROM savoirs_fichiers WHERE contrib_id = ?", String(id));
  await executer("DELETE FROM savoirs_contrib WHERE id = ?", String(id));
  return NextResponse.json({ ok: true });
}
