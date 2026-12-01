import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { JEUX_STUDIO } from "@/lib/studio";
import { validerQuiz, validerFiche, validerSlot, type QuizEdit, type FicheEdit, type SlotVisuel } from "@/lib/studio-editeur-regles";
import { listerQuiz, listerFiches, bibliothequeVisuels, ecrireQuiz, ecrireFiche, ecrireSlot, supprimer } from "@/lib/studio-editeur";

// Outils de création de Studio : réservés à l'éditeur (code administrateur). N'existe que dans l'app Studio.
const JEUX = [...new Set(JEUX_STUDIO.map((j) => j.replace("3d:", "")))];

async function editeur() {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const s = await lireSession();
  if (!s?.admin) return NextResponse.json({ erreur: "Réservé à l'éditeur." }, { status: 401 });
  return null;
}

export async function GET(req: NextRequest) {
  const refus = await editeur(); if (refus) return refus;
  const type = req.nextUrl.searchParams.get("type");
  if (type === "quiz") return NextResponse.json({ liste: await listerQuiz() });
  if (type === "fiches") return NextResponse.json({ liste: await listerFiches(), jeux: JEUX });
  if (type === "visuels") return NextResponse.json({ liste: await bibliothequeVisuels() });
  return NextResponse.json({ erreur: "Type inconnu." }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const refus = await editeur(); if (refus) return refus;
  const { type, item } = (await req.json().catch(() => ({}))) as { type?: string; item?: unknown };
  if (type === "quiz") {
    const x = item as QuizEdit; const e = validerQuiz(x);
    if (e.length) return NextResponse.json({ erreurs: e }, { status: 400 });
    await ecrireQuiz(x); return NextResponse.json({ ok: true });
  }
  if (type === "fiches") {
    const x = item as FicheEdit; const e = validerFiche(x, JEUX);
    if (e.length) return NextResponse.json({ erreurs: e }, { status: 400 });
    await ecrireFiche(x); return NextResponse.json({ ok: true });
  }
  if (type === "visuels") {
    const x = item as SlotVisuel; const e = validerSlot(x);
    if (e.length) return NextResponse.json({ erreurs: e }, { status: 400 });
    await ecrireSlot(x); return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ erreur: "Type inconnu." }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const refus = await editeur(); if (refus) return refus;
  const type = req.nextUrl.searchParams.get("type"), id = req.nextUrl.searchParams.get("id") || "";
  if (!id || (type !== "quiz" && type !== "fiches" && type !== "visuels")) return NextResponse.json({ erreur: "Demande incomplète." }, { status: 400 });
  await supprimer(type === "visuels" ? "slots" : type, id);
  return NextResponse.json({ ok: true });
}
