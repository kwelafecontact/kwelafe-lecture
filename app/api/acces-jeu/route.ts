import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { jeuPublie } from "@/lib/jeux/publies";

export const dynamic = "force-dynamic";

/** Appelé par worker-jeux.js avant de servir les fichiers d'un jeu en chantier : 200 si l'éditeur est connecté
 *  (ou si le jeu est finalement ouvert), 403 sinon. Rien d'autre n'est révélé. */
export async function GET(req: NextRequest) {
  const id = String(req.nextUrl.searchParams.get("id") || "");
  const session = await lireSession();
  const ok = !!id && (!!session?.admin || jeuPublie(id, true));
  return new NextResponse(null, { status: ok ? 200 : 403, headers: { "cache-control": "no-store" } });
}
