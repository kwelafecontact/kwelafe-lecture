import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { debloquerCarte, cartesObtenues } from "@/lib/album";

export const dynamic = "force-dynamic";

/** Les cartes de l'album déjà obtenues par le joueur. */
export async function GET() {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  return NextResponse.json({ obtenues: await cartesObtenues(session) });
}

/** Débloquer une carte avec des letchis précieux. */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  const corps = await req.json().catch(() => null);
  return NextResponse.json(await debloquerCarte(session, String(corps?.carte || "")));
}
