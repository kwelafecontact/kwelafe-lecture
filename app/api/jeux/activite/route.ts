import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { noterPartie } from "@/lib/activite";

const IDS = new Set(JEUX_3D.map((j) => j.id));

/** Une partie terminée dans un jeu 3D qui ne passe pas par les letchis (Nouvel an, Bouclier volcan…). */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const corps = await req.json().catch(() => null);
  const jeu = String(corps?.jeu || "");
  if (!IDS.has(jeu)) return NextResponse.json({ ok: false }, { status: 400 });
  await noterPartie(session.cid, jeu);
  return NextResponse.json({ ok: true });
}
