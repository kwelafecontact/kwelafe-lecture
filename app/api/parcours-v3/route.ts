import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { synchroniserParcours } from "@/lib/v2/parcours";

/** Rejoint les parcours de l'appareil et ceux du compte, et renvoie l'état commun. */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({ actif: false }, { status: 401 });
  const corps = await req.json().catch(() => ({}));
  try {
    return NextResponse.json(await synchroniserParcours(session, corps));
  } catch {
    return NextResponse.json({ actif: false }, { status: 503 });
  }
}
