import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { accesStudio } from "@/lib/studio-acces";
import { lireProfil, ecrireProfil, nettoyerProfil, bilanStudio } from "@/lib/studio-profil";

// Profil joueur de Kwélafé Studio. N'existe que dans l'app Studio.
export async function GET() {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const { session, acces } = await accesStudio();
  if (!session || !acces) return NextResponse.json({}, { status: 401 });
  return NextResponse.json({ profil: await lireProfil(session.cid), bilan: await bilanStudio(session.cid) });
}

export async function POST(req: NextRequest) {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const { session, acces } = await accesStudio();
  if (!session || !acces) return NextResponse.json({}, { status: 401 });
  const p = nettoyerProfil(await req.json().catch(() => null));
  if (!p) return NextResponse.json({ erreur: "Pseudo ou avatar non valable." }, { status: 400 });
  await ecrireProfil(session.cid, p);
  return NextResponse.json({ ok: true, profil: await lireProfil(session.cid) });
}
