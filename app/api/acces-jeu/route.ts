import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { jeuPublie } from "@/lib/jeux/publies";
import { peutJouer } from "@/lib/pass-studio";

export const dynamic = "force-dynamic";

/** Appelé par worker-jeux.js avant de servir les fichiers d'un jeu en chantier : 200 si l'éditeur est connecté
 *  (ou si le jeu est finalement ouvert), 403 sinon. Rien d'autre n'est révélé. */
export async function GET(req: NextRequest) {
  const id = String(req.nextUrl.searchParams.get("id") || "");
  const session = await lireSession();
  // Vente ouverte : un jeu du Pass ne s'ouvre qu'à celui qui a le Pass.
  const ok = !!id && (!!session?.admin || (jeuPublie(id, true) && (await peutJouer(session, id))));
  return new NextResponse(null, { status: ok ? 200 : 403, headers: { "cache-control": "no-store" } });
}
