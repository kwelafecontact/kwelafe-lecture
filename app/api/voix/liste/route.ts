// La liste des enregistrements existants, pour le studio et pour le bouton Écouter.
import { NextRequest, NextResponse } from "next/server";
import { tous } from "@/lib/cf";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const serie = req.nextUrl.searchParams.get("serie");
  const lignes = serie
    ? await tous<{ cle: string; duree: number; taille: number; cree_le: string }>(
        "SELECT cle, duree, taille, cree_le FROM voix WHERE serie = ?", serie)
    : await tous<{ cle: string; duree: number; taille: number; cree_le: string }>(
        "SELECT cle, duree, taille, cree_le FROM voix");
  return NextResponse.json({ cles: lignes });
}
