import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { extrasPourJeu } from "@/lib/extras";

export const dynamic = "force-dynamic";

/** Les extras payants d'un jeu (?jeu=3d:koup-koup ou ?jeu=fusion-pei) et ceux que le joueur possède déjà. */
export async function GET(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({ extras: [], peutAcheter: false }, { status: 401 });
  const jeu = req.nextUrl.searchParams.get("jeu") || "";
  if (!/^[a-z0-9:-]{1,60}$/.test(jeu)) return NextResponse.json({ extras: [], peutAcheter: false }, { status: 400 });
  return NextResponse.json(await extrasPourJeu(session, jeu), { headers: { "Cache-Control": "no-store" } });
}
