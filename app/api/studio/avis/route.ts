import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { ajouterAvis, nettoyerAvis, listerAvis } from "@/lib/studio-avis";

// Avis et idées des joueurs de Studio : tout le monde peut en laisser, seuls les éditeurs les lisent.
export async function POST(req: NextRequest) {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const corps = await req.json().catch(() => null);
  if (corps && typeof corps === "object" && (corps as Record<string, unknown>).site) return NextResponse.json({ ok: true }); // champ piège rempli : robot
  const a = nettoyerAvis(corps);
  if (!a) return NextResponse.json({ erreur: "Choisis un thème et écris au moins quelques mots." }, { status: 400 });
  const session = await lireSession();
  await ajouterAvis(session?.cid ?? null, a);
  return NextResponse.json({ ok: true });
}

export async function GET() {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const session = await lireSession();
  if (!session?.admin) return NextResponse.json({}, { status: 401 });
  return NextResponse.json({ avis: await listerAvis() });
}
