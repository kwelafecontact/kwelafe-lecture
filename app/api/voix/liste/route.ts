// La liste des enregistrements existants, pour le studio et pour le bouton Écouter.
import { NextRequest, NextResponse } from "next/server";
import { tous } from "@/lib/cf";
import { voixPretes } from "@/lib/voix-pretes";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const serie = req.nextUrl.searchParams.get("serie");
  const lignes = serie
    ? await tous<{ cle: string; duree: number; taille: number; cree_le: string }>(
        "SELECT cle, duree, taille, cree_le FROM voix WHERE serie = ?", serie)
    : await tous<{ cle: string; duree: number; taille: number; cree_le: string }>(
        "SELECT cle, duree, taille, cree_le FROM voix");
  // Les voix prêtes complètent la liste ; une prise du studio garde la priorité.
  const vues = new Set(lignes.map((l) => l.cle));
  const pretes = voixPretes(serie).filter((v) => !vues.has(v.cle)).map((v) => ({ ...v, cree_le: "" }));
  return NextResponse.json({ cles: [...lignes, ...pretes] });
}
