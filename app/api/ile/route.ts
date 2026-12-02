import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { etatIle, lancerChantier, recolterIle } from "@/lib/ile";

export const dynamic = "force-dynamic";

/** Mon île : les bâtiments, le solde de letchis et la récolte à ramasser. */
export async function GET() {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  return NextResponse.json(await etatIle(session));
}

/** action « lancer » (id du bâtiment) : démarre un chantier avec des letchis ; action « recolter » : ramasse la récolte. */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  const corps = await req.json().catch(() => null);
  const action = String(corps?.action || "");
  if (action === "lancer") return NextResponse.json(await lancerChantier(session, String(corps?.id || "")));
  if (action === "recolter") return NextResponse.json(await recolterIle(session));
  return NextResponse.json({ erreur: "Action inconnue" }, { status: 400 });
}
