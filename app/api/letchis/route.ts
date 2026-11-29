import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { etatLetchis, partieLetchis, ouvrirBertel, JEUX_LETCHIS } from "@/lib/letchis";

export const dynamic = "force-dynamic";

/** Le portefeuille du joueur : solde, série de jours, missions du jour, bertel disponible. */
export async function GET(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  return NextResponse.json(await etatLetchis(session, req.nextUrl.searchParams.get("jeu") || undefined));
}

/** action « partie » : une partie terminée dans un jeu branché ; action « bertel » : ouvrir le bertel du jour. */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  const corps = await req.json().catch(() => null);
  const action = String(corps?.action || "");
  if (action === "bertel") return NextResponse.json(await ouvrirBertel(session));
  if (action === "partie") {
    if (!JEUX_LETCHIS.has(String(corps?.jeu || ""))) return NextResponse.json({ erreur: "Jeu inconnu" }, { status: 400 });
    return NextResponse.json(await partieLetchis(session, corps));
  }
  return NextResponse.json({ erreur: "Action inconnue" }, { status: 400 });
}
